// Lightweight, zero-dependency MQTT 3.1.1 over WebSocket (WSS) client
// Enables instant serverless real-time multiplayer & WebRTC signaling across APK, 4G, and Wi-Fi.
import { CharacterId, normalizeCharacterId } from '../three/buildBlackDogModel';

export const MQTT_BROKERS = [
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
] as const;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function encodeRemainingLength(len: number): number[] {
  const bytes: number[] = [];
  let x = len;
  do {
    let b = x % 128;
    x = Math.floor(x / 128);
    if (x > 0) b |= 0x80;
    bytes.push(b);
  } while (x > 0);
  return bytes;
}

function encodeUtf8Field(str: string): Uint8Array<ArrayBuffer> {
  const bytes = textEncoder.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function buildConnectPacket(
  clientId: string,
  keepAliveSec: number
): Uint8Array<ArrayBuffer> {
  const vh = new Uint8Array([
    0x00,
    0x04,
    0x4d,
    0x51,
    0x54,
    0x54, // "MQTT"
    0x04, // Protocol level 4 (3.1.1)
    0x02, // Clean session
    (keepAliveSec >> 8) & 0xff,
    keepAliveSec & 0xff,
  ]);
  const pl = encodeUtf8Field(clientId);
  const rem = new Uint8Array(encodeRemainingLength(vh.length + pl.length));
  return concatBytes(new Uint8Array([0x10]), rem, vh, pl);
}

function buildSubscribePacket(
  packetId: number,
  topic: string
): Uint8Array<ArrayBuffer> {
  const vh = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
  const pl = concatBytes(encodeUtf8Field(topic), new Uint8Array([0x00]));
  const rem = new Uint8Array(encodeRemainingLength(vh.length + pl.length));
  return concatBytes(new Uint8Array([0x82]), rem, vh, pl);
}

function buildPublishPacket(
  topic: string,
  payload: string,
  retain: boolean
): Uint8Array<ArrayBuffer> {
  const t = encodeUtf8Field(topic);
  const m = textEncoder.encode(payload);
  const headerByte = retain ? 0x31 : 0x30;
  const rem = new Uint8Array(encodeRemainingLength(t.length + m.length));
  return concatBytes(new Uint8Array([headerByte]), rem, t, m);
}

export interface MqttWsCallbacks {
  onConnect?: () => void;
  onMessage?: (topic: string, payload: string) => void;
  onStatus?: (connected: boolean) => void;
}

export class MqttWsClient {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private connected = false;
  private brokerIndex = 0;
  private packetId = 1;
  private clientId: string;
  private callbacks: MqttWsCallbacks;
  private subscriptions = new Set<string>();
  private rxBuffer = new Uint8Array(0);
  private rxOffset = 0;
  private pingTimer = 0;
  private reconnectTimer = 0;
  private connectTimeoutTimer = 0;

  constructor(callbacks: MqttWsCallbacks) {
    this.callbacks = callbacks;
    this.clientId = `ph_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    this.openSocket();
  }

  public isConnected(): boolean {
    return this.connected && Boolean(this.ws && this.ws.readyState === WebSocket.OPEN);
  }

  public subscribe(topic: string) {
    this.subscriptions.add(topic);
    if (this.isConnected() && this.ws) {
      try {
        this.ws.send(buildSubscribePacket(this.packetId++, topic));
      } catch {
        // Will resubscribe on reconnect
      }
    }
  }

  public publish(topic: string, payload: string, retain = false): boolean {
    if (!this.isConnected() || !this.ws) return false;
    // Drop volatile (non-retained) position updates if network queue is backed up to stop lag buildup
    if (!retain && topic.includes('/pos/') && this.ws.bufferedAmount > 24576) {
      return false;
    }
    try {
      this.ws.send(buildPublishPacket(topic, payload, retain));
      return true;
    } catch {
      return false;
    }
  }

  private openSocket() {
    if (this.closedByUser) return;
    window.clearTimeout(this.connectTimeoutTimer);
    window.clearInterval(this.pingTimer);

    const attemptIdx = this.brokerIndex % MQTT_BROKERS.length;
    const url = MQTT_BROKERS[attemptIdx];
    let rotated = false;
    const rotateBrokerOnce = () => {
      if (rotated) return;
      rotated = true;
      this.brokerIndex = (attemptIdx + 1) % MQTT_BROKERS.length;
    };

    try {
      const ws = new WebSocket(url, 'mqtt');
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      this.rxBuffer = new Uint8Array(0);
      this.rxOffset = 0;

      this.connectTimeoutTimer = window.setTimeout(() => {
        if (!this.connected && !this.closedByUser) {
          rotateBrokerOnce();
          try {
            ws.close();
          } catch {
            // Ignore close failure
          }
        }
      }, 3500);

      ws.onopen = () => {
        if (this.closedByUser) {
          ws.close();
          return;
        }
        try {
          ws.send(buildConnectPacket(this.clientId, 20));
        } catch {
          // Handled by onclose
        }
      };

      ws.onmessage = (ev) => {
        if (this.closedByUser) return;
        const chunk = new Uint8Array(ev.data as ArrayBuffer);
        const remaining = this.rxBuffer.length - this.rxOffset;
        if (remaining <= 0) {
          // Common fast path: zero extra copy!
          this.rxBuffer = chunk;
          this.rxOffset = 0;
        } else if (remaining + chunk.length > 131072) {
          this.rxBuffer = chunk;
          this.rxOffset = 0;
        } else {
          const unread = this.rxBuffer.subarray(this.rxOffset);
          this.rxBuffer = concatBytes(unread, chunk);
          this.rxOffset = 0;
        }
        this.processRxBuffer();
      };

      ws.onerror = () => {
        // onclose will trigger failover/reconnect
      };

      ws.onclose = () => {
        window.clearTimeout(this.connectTimeoutTimer);
        window.clearInterval(this.pingTimer);
        const wasConnected = this.connected;
        this.connected = false;
        if (wasConnected) {
          this.callbacks.onStatus?.(false);
        }
        if (this.closedByUser) return;
        if (!wasConnected) {
          rotateBrokerOnce();
        }
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
          this.openSocket();
        }, 650);
      };
    } catch {
      rotateBrokerOnce();
      this.reconnectTimer = window.setTimeout(() => {
        this.openSocket();
      }, 850);
    }
  }

  private processRxBuffer() {
    while (this.rxBuffer.length - this.rxOffset >= 2) {
      const start = this.rxOffset;
      const header = this.rxBuffer[start];
      const pktType = header >> 4;
      const flags = header & 0x0f;

      let multiplier = 1;
      let remLen = 0;
      let idx = start + 1;
      let encodedByte = 0;
      let completeHeader = true;

      do {
        if (idx >= this.rxBuffer.length) {
          completeHeader = false;
          break;
        }
        encodedByte = this.rxBuffer[idx++];
        remLen += (encodedByte & 127) * multiplier;
        multiplier *= 128;
      } while ((encodedByte & 128) !== 0);

      if (!completeHeader || this.rxBuffer.length < idx + remLen) {
        break;
      }

      const body = this.rxBuffer.subarray(idx, idx + remLen);
      this.rxOffset = idx + remLen;

      if (pktType === 2) {
        // CONNACK
        window.clearTimeout(this.connectTimeoutTimer);
        if (body.length >= 2 && body[1] === 0) {
          this.connected = true;
          this.callbacks.onStatus?.(true);
          this.subscriptions.forEach((topic) => {
            try {
              this.ws?.send(buildSubscribePacket(this.packetId++, topic));
            } catch {
              // Ignore
            }
          });
          window.clearInterval(this.pingTimer);
          this.pingTimer = window.setInterval(() => {
            if (this.isConnected() && this.ws) {
              try {
                this.ws.send(new Uint8Array([0xc0, 0x00]));
              } catch {
                // Ignore ping fail
              }
            }
          }, 16000);
          this.callbacks.onConnect?.();
        }
      } else if (pktType === 3) {
        // PUBLISH
        if (body.length >= 2) {
          const topicLen = (body[0] << 8) | body[1];
          let pos = 2 + topicLen;
          if (pos <= body.length) {
            const topic = textDecoder.decode(body.subarray(2, pos));
            const qos = (flags >> 1) & 0x03;
            if (qos > 0) pos += 2;
            const payload =
              pos <= body.length ? textDecoder.decode(body.subarray(pos)) : '';
            this.callbacks.onMessage?.(topic, payload);
          }
        }
      }
    }
    if (this.rxOffset >= this.rxBuffer.length) {
      this.rxBuffer = new Uint8Array(0);
      this.rxOffset = 0;
    } else if (this.rxOffset > 32768) {
      this.rxBuffer = this.rxBuffer.slice(this.rxOffset);
      this.rxOffset = 0;
    }
  }

  public close() {
    if (this.closedByUser) return;
    this.closedByUser = true;
    this.connected = false;
    window.clearTimeout(this.connectTimeoutTimer);
    window.clearTimeout(this.reconnectTimer);
    window.clearInterval(this.pingTimer);
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(new Uint8Array([0xe0, 0x00])); // DISCONNECT
        }
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
  }
}

export interface OpenLobbyRoom {
  code: string;
  hostId: string;
  hostName: string;
  hostCharacter: CharacterId;
  gameMode: string;
  playerCount: number;
  ts: number;
}

export const LOBBY_TOPIC_PREFIX = 'pixelheart/v2/lobby/';

export function subscribeMqttOpenRooms(
  onRooms: (rooms: OpenLobbyRoom[]) => void,
  onStatus?: (connected: boolean) => void
): () => void {
  const roomMap = new Map<string, OpenLobbyRoom>();
  let active = true;

  const emitSorted = () => {
    if (!active) return;
    const now = Date.now();
    const list: OpenLobbyRoom[] = [];
    roomMap.forEach((r, code) => {
      if (now - r.ts > 45000) {
        roomMap.delete(code);
        return;
      }
      list.push(r);
    });
    list.sort((a, b) => b.ts - a.ts);
    onRooms(list);
  };

  const client = new MqttWsClient({
    onStatus,
    onMessage: (topic, payload) => {
      if (!active || !topic.startsWith(LOBBY_TOPIC_PREFIX)) return;
      const code = topic.slice(LOBBY_TOPIC_PREFIX.length).trim().toUpperCase();
      if (!code) return;
      if (!payload) {
        roomMap.delete(code);
        emitSorted();
        return;
      }
      try {
        const d = JSON.parse(payload) as Partial<OpenLobbyRoom>;
        if (!d.hostId || !d.ts) return;
        roomMap.set(code, {
          code,
          hostId: String(d.hostId),
          hostName: String(d.hostName || 'Anfitrión'),
          hostCharacter: normalizeCharacterId(d.hostCharacter),
          gameMode: String(d.gameMode || 'free'),
          playerCount: Number(d.playerCount || 1),
          ts: Number(d.ts),
        });
        emitSorted();
      } catch {
        // Ignore invalid lobby payload
      }
    },
  });

  client.subscribe(`${LOBBY_TOPIC_PREFIX}+`);
  const pruneTimer = window.setInterval(emitSorted, 5000);

  return () => {
    active = false;
    window.clearInterval(pruneTimer);
    client.close();
  };
}

