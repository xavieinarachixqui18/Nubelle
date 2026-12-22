import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

type CharacterId = 'nubelle' | 'perrito' | 'turnoman' | 'robotina' | 'alfa5';

interface PlayerState {
  id: string;
  name: string;
  character: CharacterId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  isSitting: boolean;
  isSliding: boolean;
  punchTimer: number;
  equipped: Record<string, boolean>;
}

interface ManzanotasMatchState {
  active: boolean;
  targetScore: number;
  scores: Record<string, number>;
  names: Record<string, string>;
}

interface LavaMatchState {
  active: boolean;
  round: number;
  phase: 'countdown' | 'seek' | 'lava';
  boardColors: number[];
  targetColor: number;
  participants: string[];
  names: Record<string, string>;
  timer: ReturnType<typeof setTimeout> | null;
}

interface RopeMatchState {
  active: boolean;
  phase: 'countdown' | 'playing';
  round: number;
  level: number;
  radPerSec: number;
  startedAtMs: number;
  participants: string[];
  names: Record<string, string>;
  wins: Record<string, number>;
  countdownTimer: ReturnType<typeof setTimeout> | null;
  speedInterval: ReturnType<typeof setInterval> | null;
}

interface RaceMatchState {
  active: boolean;
  phase: 'countdown' | 'racing';
  targetLaps: number;
  participants: string[];
  names: Record<string, string>;
  laps: Record<string, number>;
  timer: ReturnType<typeof setTimeout> | null;
}

interface RabbitMatchState {
  active: boolean;
  targetScore: number;
  spotIndex: number;
  spotCount: number;
  participants: string[];
  names: Record<string, string>;
  scores: Record<string, number>;
}

interface EquilibrionMatchState {
  active: boolean;
  phase: 'countdown' | 'playing';
  participants: string[];
  names: Record<string, string>;
  progress: Record<string, number>;
  falls: Record<string, number>;
  timer: ReturnType<typeof setTimeout> | null;
}

interface RoomState {
  code: string;
  createdAt: number;
  players: Map<string, { ws: WebSocket; state: PlayerState }>;
  doors: Record<string, boolean>;
  broken: Record<string, boolean>;
  chalkboards: Record<string, number>;
  manzanotas: ManzanotasMatchState | null;
  lavaMatch: LavaMatchState | null;
  ropeMatch: RopeMatchState | null;
  raceMatch: RaceMatchState | null;
  equilibrionMatch: EquilibrionMatchState | null;
  rabbitMatch: RabbitMatchState | null;
}

const rooms = new Map<string, RoomState>();

function sanitizeCode(raw: unknown): string {
  const s = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  return s || 'SOL1';
}

function sanitizeName(raw: unknown): string {
  const s = String(raw || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 16);
  return s || 'Jugador';
}

function sanitizeCharacter(raw: unknown): CharacterId {
  if (raw === 'perrito') return 'perrito';
  if (raw === 'turnoman') return 'turnoman';
  if (raw === 'robotina') return 'robotina';
  if (raw === 'alfa5') return 'alfa5';
  return 'nubelle';
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function createBalancedLavaBoard(): number[] {
  const total = 48;
  const board: number[] = [];
  for (let i = 0; i < total; i++) {
    board.push(i % 6);
  }
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = board[i];
    board[i] = board[j];
    board[j] = tmp;
  }
  return board;
}

function stopLavaMatch(room: RoomState) {
  if (room.lavaMatch?.timer) {
    clearTimeout(room.lavaMatch.timer);
    room.lavaMatch.timer = null;
  }
  room.lavaMatch = null;
}

function stopRopeMatch(room: RoomState) {
  if (room.ropeMatch?.countdownTimer) {
    clearTimeout(room.ropeMatch.countdownTimer);
    room.ropeMatch.countdownTimer = null;
  }
  if (room.ropeMatch?.speedInterval) {
    clearInterval(room.ropeMatch.speedInterval);
    room.ropeMatch.speedInterval = null;
  }
  room.ropeMatch = null;
}

function stopRaceMatch(room: RoomState) {
  if (room.raceMatch?.timer) {
    clearTimeout(room.raceMatch.timer);
    room.raceMatch.timer = null;
  }
  room.raceMatch = null;
}

function stopEquilibrionMatch(room: RoomState) {
  if (room.equilibrionMatch?.timer) {
    clearTimeout(room.equilibrionMatch.timer);
    room.equilibrionMatch.timer = null;
  }
  room.equilibrionMatch = null;
}

function getOrCreateRoom(code: string): RoomState {
  let room = rooms.get(code);
  if (!room) {
    room = {
      code,
      createdAt: Date.now(),
      players: new Map(),
      doors: {},
      broken: {},
      chalkboards: {},
      manzanotas: null,
      lavaMatch: null,
      ropeMatch: null,
      raceMatch: null,
      equilibrionMatch: null,
      rabbitMatch: null,
    };
    rooms.set(code, room);
  }
  return room;
}

function broadcastRoom(room: RoomState, payload: unknown, exceptId?: string) {
  const msg = JSON.stringify(payload);
  room.players.forEach((entry, pid) => {
    if (pid === exceptId) return;
    if (entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(msg);
    }
  });
}

function startNextLavaRound(room: RoomState) {
  const match = room.lavaMatch;
  if (!match || !match.active) return;
  match.round += 1;
  match.phase = 'seek';
  match.boardColors = createBalancedLavaBoard();
  match.targetColor = Math.floor(Math.random() * 6);
  const durationMs = Math.max(3800, 6800 - (match.round - 1) * 450);

  broadcastRoom(room, {
    type: 'lava:phase',
    phase: 'seek',
    round: match.round,
    boardColors: match.boardColors,
    targetColor: match.targetColor,
    durationMs,
  });

  match.timer = setTimeout(() => {
    triggerLavaPhase(room);
  }, durationMs);
}

function triggerLavaPhase(room: RoomState) {
  const match = room.lavaMatch;
  if (!match || !match.active) return;
  match.phase = 'lava';
  const durationMs = 3200;

  broadcastRoom(room, {
    type: 'lava:phase',
    phase: 'lava',
    round: match.round,
    boardColors: match.boardColors,
    targetColor: match.targetColor,
    durationMs,
  });

  match.timer = setTimeout(() => {
    startNextLavaRound(room);
  }, durationMs);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list: Array<{ code: string; players: number }> = [];
    rooms.forEach((room) => {
      if (room.players.size > 0) {
        list.push({ code: room.code, players: room.players.size });
      }
    });
    res.json({ rooms: list });
  });

  app.post('/api/room/sync', (req, res) => {
    const { code, clientId, name, character, x, y, z, yaw, isMoving, isSitting, isSliding, punchTimer, equipped, action } = req.body || {};
    const roomCode = sanitizeCode(code);
    const id = String(clientId || '').slice(0, 40) || `hp-${Math.random().toString(36).slice(2, 8)}`;
    const room = getOrCreateRoom(roomCode);

    let entry = room.players.get(id);
    const playerState: PlayerState = {
      id,
      name: sanitizeName(name),
      character: sanitizeCharacter(character),
      x: typeof x === 'number' ? x : -19.0,
      y: typeof y === 'number' ? y : 0,
      z: typeof z === 'number' ? z : 4.2,
      yaw: typeof yaw === 'number' ? yaw : Math.PI / 2,
      isMoving: Boolean(isMoving),
      isSitting: Boolean(isSitting),
      isSliding: Boolean(isSliding),
      punchTimer: typeof punchTimer === 'number' ? punchTimer : 0,
      equipped: equipped && typeof equipped === 'object' ? equipped : {},
    };

    if (!entry) {
      room.players.set(id, { ws: null as any, state: playerState });
    } else {
      entry.state = playerState;
    }

    if (action) {
      if (action.type === 'door') {
        room.doors[action.id] = Boolean(action.isOpen);
      } else if (action.type === 'break') {
        if (action.destroyed) room.broken[action.id] = true;
      } else if (action.type === 'repair') {
        room.broken = {};
        room.doors = {};
      }
    }

    const otherPlayers: PlayerState[] = [];
    room.players.forEach((p, pid) => {
      if (pid !== id) otherPlayers.push(p.state);
    });

    res.json({
      selfId: id,
      code: room.code,
      players: otherPlayers,
      doors: room.doors,
      broken: room.broken,
      chalkboards: room.chalkboards,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws: WebSocket & { isAlive?: boolean }) => {
      if (ws.isAlive === false) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  let nextClientNum = 1;

  wss.on('connection', (ws: WebSocket & { isAlive?: boolean }) => {
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });
    const clientId = `p-${Date.now().toString(36)}-${nextClientNum++}`;
    let currentRoom: RoomState | null = null;

    const leaveCurrentRoom = () => {
      if (!currentRoom) return;
      const room = currentRoom;
      currentRoom = null;
      const leavingEntry = room.players.get(clientId);
      if (room.players.has(clientId)) {
        room.players.delete(clientId);
        broadcastRoom(room, { type: 'player:left', id: clientId });
      }
      if (room.lavaMatch?.active && room.lavaMatch.participants.includes(clientId)) {
        stopLavaMatch(room);
        broadcastRoom(room, {
          type: 'lava:ended',
          byName: leavingEntry?.state.name || 'Rival',
        });
      }
      if (room.ropeMatch?.active && room.ropeMatch.participants.includes(clientId)) {
        stopRopeMatch(room);
        broadcastRoom(room, {
          type: 'rope:ended',
          byName: leavingEntry?.state.name || 'Rival',
        });
      }
      if (room.raceMatch?.active && room.raceMatch.participants.includes(clientId)) {
        stopRaceMatch(room);
        broadcastRoom(room, {
          type: 'race:ended',
          byName: leavingEntry?.state.name || 'Rival',
        });
      }
      if (room.equilibrionMatch?.active && room.equilibrionMatch.participants.includes(clientId)) {
        const remaining = room.equilibrionMatch.participants.filter((pid) => pid !== clientId && room.players.has(pid));
        room.equilibrionMatch.participants = remaining;
        if (remaining.length < 1) {
          stopEquilibrionMatch(room);
          broadcastRoom(room, {
            type: 'equilibrion:ended',
            byName: leavingEntry?.state.name || 'Rival',
          });
        } else {
          broadcastRoom(room, {
            type: 'equilibrion:progress',
            playerId: clientId,
            playerName: leavingEntry?.state.name || 'Rival',
            progressPct: room.equilibrionMatch.progress[clientId] || 0,
            falls: room.equilibrionMatch.falls[clientId] || 0,
            left: true,
          });
        }
      }
      if (room.rabbitMatch?.active && room.rabbitMatch.participants.includes(clientId)) {
        room.rabbitMatch = null;
        broadcastRoom(room, {
          type: 'rabbit:ended',
          byName: leavingEntry?.state.name || 'Rival',
        });
      }
      if (room.players.size === 0) {
        stopLavaMatch(room);
        stopRopeMatch(room);
        stopRaceMatch(room);
        stopEquilibrionMatch(room);
        room.rabbitMatch = null;
        rooms.delete(room.code);
      }
    };

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:join' || type === 'room:create') {
        leaveCurrentRoom();
        const code =
          type === 'room:create' && !msg.code
            ? generateRoomCode()
            : sanitizeCode(msg.code);
        const room = getOrCreateRoom(code);

        const initialState: PlayerState = {
          id: clientId,
          name: sanitizeName(msg.name),
          character: sanitizeCharacter(msg.character),
          x: typeof msg.x === 'number' ? msg.x : -19.0,
          y: typeof msg.y === 'number' ? msg.y : 0,
          z: typeof msg.z === 'number' ? msg.z : 4.2,
          yaw: typeof msg.yaw === 'number' ? msg.yaw : Math.PI / 2,
          isMoving: false,
          isSitting: false,
          isSliding: false,
          punchTimer: 0,
          equipped:
            msg.equipped && typeof msg.equipped === 'object'
              ? (msg.equipped as Record<string, boolean>)
              : {},
        };

        room.players.set(clientId, { ws, state: initialState });
        currentRoom = room;

        const existingPlayers: PlayerState[] = [];
        room.players.forEach((entry, pid) => {
          if (pid !== clientId) existingPlayers.push(entry.state);
        });

        ws.send(
          JSON.stringify({
            type: 'room:init',
            selfId: clientId,
            code: room.code,
            players: existingPlayers,
            doors: room.doors,
            broken: room.broken,
            chalkboards: room.chalkboards,
          })
        );

        broadcastRoom(
          room,
          { type: 'player:joined', player: initialState },
          clientId
        );
        return;
      }

      if (!currentRoom) return;
      const entry = currentRoom.players.get(clientId);
      if (!entry) return;

      if (type === 'player:update') {
        const s = entry.state;
        if (typeof msg.x === 'number' && Number.isFinite(msg.x)) s.x = msg.x;
        if (typeof msg.y === 'number' && Number.isFinite(msg.y)) s.y = msg.y;
        if (typeof msg.z === 'number' && Number.isFinite(msg.z)) s.z = msg.z;
        if (typeof msg.yaw === 'number' && Number.isFinite(msg.yaw)) s.yaw = msg.yaw;
        s.isMoving = Boolean(msg.isMoving);
        s.isSitting = Boolean(msg.isSitting);
        s.isSliding = Boolean(msg.isSliding);
        s.punchTimer = typeof msg.punchTimer === 'number' ? msg.punchTimer : 0;
        if (msg.character) s.character = sanitizeCharacter(msg.character);
        if (msg.name) s.name = sanitizeName(msg.name);
        if (msg.equipped && typeof msg.equipped === 'object') {
          s.equipped = msg.equipped as Record<string, boolean>;
        }

        broadcastRoom(
          currentRoom,
          { type: 'player:state', player: s },
          clientId
        );
      } else if (type === 'world:door') {
        const id = String(msg.id || '').slice(0, 80);
        if (!id) return;
        const isOpen = Boolean(msg.isOpen);
        currentRoom.doors[id] = isOpen;
        broadcastRoom(
          currentRoom,
          { type: 'world:door', id, isOpen, by: clientId },
          clientId
        );
      } else if (type === 'world:chalkboard') {
        const id = String(msg.id || '').slice(0, 80);
        if (!id) return;
        const chalkIndex = Number(msg.chalkIndex || 0) % 4;
        currentRoom.chalkboards[id] = chalkIndex;
        broadcastRoom(
          currentRoom,
          { type: 'world:chalkboard', id, chalkIndex, by: clientId },
          clientId
        );
      } else if (type === 'world:break') {
        const id = String(msg.id || '').slice(0, 80);
        if (!id) return;
        const destroyed = Boolean(msg.destroyed);
        if (destroyed) {
          currentRoom.broken[id] = true;
        }
        broadcastRoom(
          currentRoom,
          { type: 'world:break', id, destroyed, by: clientId },
          clientId
        );
      } else if (type === 'world:repair') {
        currentRoom.broken = {};
        currentRoom.doors = {};
        broadcastRoom(currentRoom, { type: 'world:repair', by: clientId }, clientId);
      } else if (type === 'player:hit') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const knockX = typeof msg.knockX === 'number' && Number.isFinite(msg.knockX) ? msg.knockX : 0;
        const knockZ = typeof msg.knockZ === 'number' && Number.isFinite(msg.knockZ) ? msg.knockZ : 0;
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'player:hit',
              fromId: clientId,
              fromName: entry.state.name,
              knockX,
              knockZ,
            })
          );
        }
        broadcastRoom(
          currentRoom,
          {
            type: 'player:punched',
            fromId: clientId,
            targetId,
            x: entry.state.x,
            z: entry.state.z,
          },
          clientId
        );
      } else if (type === 'duel:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'duel:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'duel:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          currentRoom.broken = {};
          currentRoom.doors = {};
          const startPayload = {
            type: 'duel:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            durationSec: 45,
          };
          if (targetEntry.ws.readyState === WebSocket.OPEN) {
            targetEntry.ws.send(JSON.stringify(startPayload));
          }
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(startPayload));
          }
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'duel:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'duel:point') {
        broadcastRoom(
          currentRoom,
          { type: 'duel:point', fromId: clientId },
          clientId
        );
      } else if (type === 'apple:throw') {
        const x = typeof msg.x === 'number' && Number.isFinite(msg.x) ? msg.x : entry.state.x;
        const y = typeof msg.y === 'number' && Number.isFinite(msg.y) ? msg.y : entry.state.y + 1.1;
        const z = typeof msg.z === 'number' && Number.isFinite(msg.z) ? msg.z : entry.state.z;
        const vx = typeof msg.vx === 'number' && Number.isFinite(msg.vx) ? msg.vx : 0;
        const vy = typeof msg.vy === 'number' && Number.isFinite(msg.vy) ? msg.vy : 6;
        const vz = typeof msg.vz === 'number' && Number.isFinite(msg.vz) ? msg.vz : 0;
        const rainbow = Boolean(msg.rainbow);
        const isMatchThrow = Boolean(msg.isMatchThrow);
        broadcastRoom(
          currentRoom,
          {
            type: 'apple:throw',
            fromId: clientId,
            fromName: entry.state.name,
            x,
            y,
            z,
            vx,
            vy,
            vz,
            rainbow,
            isMatchThrow,
          },
          clientId
        );
      } else if (type === 'manzanotas:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'manzanotas:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'manzanotas:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          const scores: Record<string, number> = {
            [targetId]: 0,
            [clientId]: 0,
          };
          const names: Record<string, string> = {
            [targetId]: targetEntry.state.name,
            [clientId]: entry.state.name,
          };
          currentRoom.manzanotas = {
            active: true,
            targetScore: 10,
            scores,
            names,
          };
          const startPayload = {
            type: 'manzanotas:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            targetScore: 10,
            scores,
          };
          if (targetEntry.ws.readyState === WebSocket.OPEN) {
            targetEntry.ws.send(JSON.stringify(startPayload));
          }
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(startPayload));
          }
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'manzanotas:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'manzanotas:hit') {
        const victimId = String(msg.victimId || '').slice(0, 80);
        const match = currentRoom.manzanotas;
        if (!match || !match.active || victimId === clientId) return;
        match.scores[clientId] = (match.scores[clientId] || 0) + 1;
        const nextScore = match.scores[clientId];
        broadcastRoom(currentRoom, {
          type: 'manzanotas:score',
          scorerId: clientId,
          scorerName: entry.state.name,
          victimId,
          scores: match.scores,
        });
        if (nextScore >= match.targetScore) {
          match.active = false;
          broadcastRoom(currentRoom, {
            type: 'manzanotas:win',
            winnerId: clientId,
            winnerName: entry.state.name,
            scores: match.scores,
          });
        }
      } else if (type === 'manzanotas:action') {
        const kind = msg.kind === 'dodge' ? 'dodge' : 'slash';
        const yaw = typeof msg.yaw === 'number' && Number.isFinite(msg.yaw) ? msg.yaw : entry.state.yaw;
        broadcastRoom(
          currentRoom,
          {
            type: 'manzanotas:action',
            fromId: clientId,
            kind,
            yaw,
          },
          clientId
        );
      } else if (type === 'manzanotas:stop') {
        if (currentRoom.manzanotas?.active) {
          currentRoom.manzanotas.active = false;
          broadcastRoom(currentRoom, {
            type: 'manzanotas:ended',
            byName: entry.state.name,
          });
        }
      } else if (type === 'lava:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'lava:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'lava:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          stopLavaMatch(currentRoom);
          const lavaMatch = {
            active: true,
            round: 0,
            phase: 'countdown' as const,
            boardColors: [] as number[],
            targetColor: -1,
            participants: [targetId, clientId],
            names: {
              [targetId]: targetEntry.state.name,
              [clientId]: entry.state.name,
            },
            timer: null as ReturnType<typeof setTimeout> | null,
          };
          currentRoom.lavaMatch = lavaMatch;
          const startPayload = {
            type: 'lava:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            countdownSec: 3,
          };
          if (targetEntry.ws.readyState === WebSocket.OPEN) {
            targetEntry.ws.send(JSON.stringify(startPayload));
          }
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(startPayload));
          }
          const roomRef = currentRoom;
          lavaMatch.timer = setTimeout(() => {
            startNextLavaRound(roomRef);
          }, 3000);
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'lava:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'lava:burned') {
        const match = currentRoom.lavaMatch;
        if (!match || !match.active || match.phase !== 'lava') return;
        const winnerId =
          match.participants.find((pid) => pid !== clientId) || clientId;
        const winnerName = match.names[winnerId] || 'Rival';
        const loserName = entry.state.name;
        const round = match.round;
        stopLavaMatch(currentRoom);
        broadcastRoom(currentRoom, {
          type: 'lava:win',
          loserId: clientId,
          loserName,
          winnerId,
          winnerName,
          round,
        });
      } else if (type === 'lava:stop') {
        if (currentRoom.lavaMatch?.active) {
          stopLavaMatch(currentRoom);
          broadcastRoom(currentRoom, {
            type: 'lava:ended',
            byName: entry.state.name,
          });
        }
      } else if (type === 'rope:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'rope:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'rope:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          const roomRef = currentRoom;
          stopRopeMatch(roomRef);
          const roomEntries = Array.from(roomRef.players.entries()).slice(0, 4);
          const participants = roomEntries.map(([id]) => id);
          if (!participants.includes(targetId)) participants[0] = targetId;
          if (!participants.includes(clientId) && participants.length < 4) participants.push(clientId);
          const names: Record<string, string> = {};
          const wins: Record<string, number> = {};
          participants.forEach((pid) => {
            const pEnt = roomRef.players.get(pid);
            names[pid] = pEnt?.state.name || 'Jugador';
            wins[pid] = 0;
          });
          const ropeMatch: RopeMatchState = {
            active: true,
            phase: 'countdown',
            round: 1,
            level: 1,
            radPerSec: 3.1,
            startedAtMs: 0,
            participants,
            names,
            wins,
            countdownTimer: null,
            speedInterval: null,
          };
          roomRef.ropeMatch = ropeMatch;
          const startPayload = {
            type: 'rope:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            participantIds: participants,
            participantNames: names,
            countdownSec: 3,
          };
          participants.forEach((pid) => {
            const pEnt = roomRef.players.get(pid);
            if (pEnt && pEnt.ws.readyState === WebSocket.OPEN) {
              pEnt.ws.send(JSON.stringify(startPayload));
            }
          });
          ropeMatch.countdownTimer = setTimeout(() => {
            if (!roomRef.ropeMatch || !roomRef.ropeMatch.active) return;
            roomRef.ropeMatch.phase = 'playing';
            roomRef.ropeMatch.startedAtMs = Date.now();
            broadcastRoom(roomRef, {
              type: 'rope:go',
              level: roomRef.ropeMatch.level,
              radPerSec: roomRef.ropeMatch.radPerSec,
            });
            roomRef.ropeMatch.speedInterval = setInterval(() => {
              const rm = roomRef.ropeMatch;
              if (!rm || !rm.active) return;
              rm.level += 1;
              rm.radPerSec = Math.min(8.6, 3.1 + (rm.level - 1) * 0.65);
              broadcastRoom(roomRef, {
                type: 'rope:speed',
                level: rm.level,
                radPerSec: rm.radPerSec,
              });
            }, 5000);
          }, 3000);
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'rope:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'rope:hit') {
        const match = currentRoom.ropeMatch;
        if (!match || !match.active || match.phase !== 'playing') return;
        const winnerId =
          match.participants.find((pid) => pid !== clientId) || clientId;
        const winnerName = match.names[winnerId] || 'Rival';
        const loserName = entry.state.name;
        const level = match.level;
        const survivedSec = match.startedAtMs
          ? Math.max(0, Math.round((Date.now() - match.startedAtMs) / 1000))
          : 0;
        match.wins[winnerId] = (match.wins[winnerId] || 0) + 1;
        const winnerWins = match.wins[winnerId];
        const scoresCopy = { ...match.wins };

        if (match.countdownTimer) {
          clearTimeout(match.countdownTimer);
          match.countdownTimer = null;
        }
        if (match.speedInterval) {
          clearInterval(match.speedInterval);
          match.speedInterval = null;
        }

        if (winnerWins >= 2) {
          const totalRounds = match.round;
          stopRopeMatch(currentRoom);
          broadcastRoom(currentRoom, {
            type: 'rope:win',
            loserId: clientId,
            loserName,
            winnerId,
            winnerName,
            level,
            survivedSec,
            scores: scoresCopy,
            totalRounds,
          });
        } else {
          const finishedRound = match.round;
          match.round += 1;
          match.phase = 'countdown';
          match.level = 1;
          match.radPerSec = 3.1;
          match.startedAtMs = 0;
          broadcastRoom(currentRoom, {
            type: 'rope:round',
            finishedRound,
            nextRound: match.round,
            loserId: clientId,
            loserName,
            winnerId,
            winnerName,
            level,
            survivedSec,
            scores: scoresCopy,
          });
          const roomRef = currentRoom;
          match.countdownTimer = setTimeout(() => {
            if (!roomRef.ropeMatch || !roomRef.ropeMatch.active) return;
            roomRef.ropeMatch.phase = 'playing';
            roomRef.ropeMatch.startedAtMs = Date.now();
            broadcastRoom(roomRef, {
              type: 'rope:go',
              level: roomRef.ropeMatch.level,
              radPerSec: roomRef.ropeMatch.radPerSec,
            });
            roomRef.ropeMatch.speedInterval = setInterval(() => {
              const rm = roomRef.ropeMatch;
              if (!rm || !rm.active) return;
              rm.level += 1;
              rm.radPerSec = Math.min(8.6, 3.1 + (rm.level - 1) * 0.65);
              broadcastRoom(roomRef, {
                type: 'rope:speed',
                level: rm.level,
                radPerSec: rm.radPerSec,
              });
            }, 5000);
          }, 4200);
        }
      } else if (type === 'rope:stop') {
        if (currentRoom.ropeMatch?.active) {
          stopRopeMatch(currentRoom);
          broadcastRoom(currentRoom, {
            type: 'rope:ended',
            byName: entry.state.name,
          });
        }
      } else if (type === 'player:slap') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const rawDx = Number(msg.dirX) || 0;
        const rawDz = Number(msg.dirZ) || 0;
        const mag = Math.hypot(rawDx, rawDz) || 1;
        broadcastRoom(currentRoom, {
          type: 'player:slap',
          fromId: clientId,
          fromName: entry.state.name,
          targetId,
          dirX: rawDx / mag,
          dirZ: rawDz / mag,
        });
      } else if (type === 'park:lobby') {
        broadcastRoom(currentRoom, {
          type: 'park:lobby',
          fromId: clientId,
          fromName: entry.state.name,
          character: entry.state.character,
          seatIndex: typeof msg.seatIndex === 'number' ? msg.seatIndex : -1,
          ready: Boolean(msg.ready),
          selectedGame: String(msg.selectedGame || 'jump_rope').slice(0, 32),
          botCount: Math.max(0, Math.min(2, Number(msg.botCount) || 0)),
        });
      } else if (type === 'park:launch') {
        broadcastRoom(currentRoom, {
          type: 'park:launch',
          fromId: clientId,
          fromName: entry.state.name,
          selectedGame: String(msg.selectedGame || 'jump_rope').slice(0, 32),
          botCount: Math.max(0, Math.min(2, Number(msg.botCount) || 0)),
          participants: Array.isArray(msg.participants) ? msg.participants.slice(0, 4) : [],
        });
      } else if (type === 'race:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'race:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'race:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          const roomRef = currentRoom;
          stopRaceMatch(roomRef);
          const roomEntries = Array.from(roomRef.players.entries()).slice(0, 4);
          const participants = roomEntries.map(([id]) => id);
          if (!participants.includes(targetId)) participants[0] = targetId;
          if (!participants.includes(clientId) && participants.length < 4) participants.push(clientId);
          const names: Record<string, string> = {};
          const laps: Record<string, number> = {};
          participants.forEach((pid) => {
            const pEnt = roomRef.players.get(pid);
            names[pid] = pEnt?.state.name || 'Corredor';
            laps[pid] = 1;
          });
          const raceMatch: RaceMatchState = {
            active: true,
            phase: 'countdown',
            targetLaps: 3,
            participants,
            names,
            laps,
            timer: null,
          };
          roomRef.raceMatch = raceMatch;
          const startPayload = {
            type: 'race:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            participantIds: participants,
            participantNames: names,
            countdownSec: 3,
            targetLaps: 3,
          };
          participants.forEach((pid) => {
            const pEnt = roomRef.players.get(pid);
            if (pEnt && pEnt.ws.readyState === WebSocket.OPEN) {
              pEnt.ws.send(JSON.stringify(startPayload));
            }
          });
          raceMatch.timer = setTimeout(() => {
            if (!roomRef.raceMatch || !roomRef.raceMatch.active) return;
            roomRef.raceMatch.phase = 'racing';
            broadcastRoom(roomRef, { type: 'race:go' });
          }, 3000);
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'race:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'race:kart') {
        broadcastRoom(
          currentRoom,
          {
            type: 'race:kart',
            fromId: clientId,
            x: typeof msg.x === 'number' ? msg.x : 0,
            z: typeof msg.z === 'number' ? msg.z : 0,
            yaw: typeof msg.yaw === 'number' ? msg.yaw : 0,
            speed: typeof msg.speed === 'number' ? msg.speed : 0,
            turboTimer: typeof msg.turboTimer === 'number' ? msg.turboTimer : 0,
            spinTimer: typeof msg.spinTimer === 'number' ? msg.spinTimer : 0,
            lap: typeof msg.lap === 'number' ? msg.lap : 1,
            applesLeft: typeof msg.applesLeft === 'number' ? msg.applesLeft : 3,
          },
          clientId
        );
      } else if (type === 'race:apple') {
        broadcastRoom(
          currentRoom,
          {
            type: 'race:apple',
            fromId: clientId,
            fromName: entry.state.name,
            x: typeof msg.x === 'number' ? msg.x : 0,
            y: typeof msg.y === 'number' ? msg.y : 1,
            z: typeof msg.z === 'number' ? msg.z : 0,
            vx: typeof msg.vx === 'number' ? msg.vx : 0,
            vy: typeof msg.vy === 'number' ? msg.vy : 4,
            vz: typeof msg.vz === 'number' ? msg.vz : 0,
          },
          clientId
        );
      } else if (type === 'race:apple_hit') {
        const victimId = String(msg.victimId || '').slice(0, 80);
        if (!currentRoom.raceMatch?.active || victimId === clientId) return;
        broadcastRoom(currentRoom, {
          type: 'race:apple_hit',
          attackerId: clientId,
          attackerName: entry.state.name,
          victimId,
        });
      } else if (type === 'race:lap') {
        const match = currentRoom.raceMatch;
        if (!match || !match.active || match.phase !== 'racing') return;
        const nextLap = Math.max(1, Math.min(match.targetLaps + 1, Number(msg.lap || 1)));
        match.laps[clientId] = nextLap;
        if (nextLap > match.targetLaps) {
          stopRaceMatch(currentRoom);
          broadcastRoom(currentRoom, {
            type: 'race:win',
            winnerId: clientId,
            winnerName: entry.state.name,
            laps: match.laps,
          });
        } else {
          broadcastRoom(currentRoom, {
            type: 'race:lap',
            playerId: clientId,
            playerName: entry.state.name,
            lap: nextLap,
            laps: match.laps,
          });
        }
      } else if (type === 'race:stop') {
        if (currentRoom.raceMatch?.active) {
          stopRaceMatch(currentRoom);
          broadcastRoom(currentRoom, {
            type: 'race:ended',
            byName: entry.state.name,
          });
        }
      } else if (type === 'equilibrion:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'equilibrion:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'equilibrion:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          const roomRef = currentRoom;
          stopEquilibrionMatch(roomRef);
          const roomEntries = Array.from(roomRef.players.entries()).slice(0, 4);
          const participants = roomEntries.map(([id]) => id);
          if (!participants.includes(targetId)) participants[0] = targetId;
          if (!participants.includes(clientId) && participants.length < 4) participants.push(clientId);
          const names: Record<string, string> = {};
          const progress: Record<string, number> = {};
          const falls: Record<string, number> = {};
          participants.forEach((pid) => {
            const pEnt = roomRef.players.get(pid);
            names[pid] = pEnt?.state.name || 'Retador';
            progress[pid] = 0;
            falls[pid] = 0;
          });
          const eqMatch: EquilibrionMatchState = {
            active: true,
            phase: 'countdown',
            participants,
            names,
            progress,
            falls,
            timer: null,
          };
          roomRef.equilibrionMatch = eqMatch;
          const startPayload = {
            type: 'equilibrion:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            participantIds: participants,
            participantNames: names,
            countdownSec: 3,
          };
          participants.forEach((pid) => {
            const pEnt = roomRef.players.get(pid);
            if (pEnt && pEnt.ws.readyState === WebSocket.OPEN) {
              pEnt.ws.send(JSON.stringify(startPayload));
            }
          });
          eqMatch.timer = setTimeout(() => {
            if (!roomRef.equilibrionMatch || !roomRef.equilibrionMatch.active) return;
            roomRef.equilibrionMatch.phase = 'playing';
            broadcastRoom(roomRef, { type: 'equilibrion:go' });
          }, 3000);
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'equilibrion:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'equilibrion:progress') {
        const match = currentRoom.equilibrionMatch;
        if (!match || !match.active) return;
        const pct = Math.max(0, Math.min(100, Number(msg.progressPct || 0)));
        const fCount = Math.max(0, Math.floor(Number(msg.falls || 0)));
        match.progress[clientId] = pct;
        match.falls[clientId] = fCount;
        broadcastRoom(
          currentRoom,
          {
            type: 'equilibrion:progress',
            playerId: clientId,
            playerName: entry.state.name,
            progressPct: pct,
            falls: fCount,
          },
          clientId
        );
      } else if (type === 'equilibrion:finish') {
        const match = currentRoom.equilibrionMatch;
        if (!match || !match.active || match.phase !== 'playing') return;
        match.progress[clientId] = 100;
        const fCount = Math.max(0, Math.floor(Number(msg.falls ?? match.falls[clientId] ?? 0)));
        match.falls[clientId] = fCount;
        const standings = match.participants
          .map((pid) => ({
            id: pid,
            name: match.names[pid] || 'Retador',
            progressPct: pid === clientId ? 100 : Math.round(match.progress[pid] || 0),
            falls: pid === clientId ? fCount : match.falls[pid] || 0,
          }))
          .sort((a, b) => b.progressPct - a.progressPct || a.falls - b.falls);
        stopEquilibrionMatch(currentRoom);
        broadcastRoom(currentRoom, {
          type: 'equilibrion:win',
          winnerId: clientId,
          winnerName: entry.state.name,
          falls: fCount,
          standings,
        });
      } else if (type === 'equilibrion:stop') {
        if (currentRoom.equilibrionMatch?.active) {
          stopEquilibrionMatch(currentRoom);
          broadcastRoom(currentRoom, {
            type: 'equilibrion:ended',
            byName: entry.state.name,
          });
        }
      } else if (type === 'rabbit:invite') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const targetEntry = currentRoom.players.get(targetId);
        if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'rabbit:invite',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'rabbit:response') {
        const targetId = String(msg.targetId || '').slice(0, 80);
        const accepted = Boolean(msg.accepted);
        const targetEntry = currentRoom.players.get(targetId);
        if (accepted && targetEntry) {
          const spotCount = 12;
          const spotIndex = Math.floor(Math.random() * spotCount);
          const scores: Record<string, number> = {
            [targetId]: 0,
            [clientId]: 0,
          };
          currentRoom.rabbitMatch = {
            active: true,
            targetScore: 3,
            spotIndex,
            spotCount,
            participants: [targetId, clientId],
            names: {
              [targetId]: targetEntry.state.name,
              [clientId]: entry.state.name,
            },
            scores,
          };
          const startPayload = {
            type: 'rabbit:start',
            challengerId: targetId,
            challengerName: targetEntry.state.name,
            opponentId: clientId,
            opponentName: entry.state.name,
            targetScore: 3,
            scores,
            spotIndex,
          };
          if (targetEntry.ws.readyState === WebSocket.OPEN) {
            targetEntry.ws.send(JSON.stringify(startPayload));
          }
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(startPayload));
          }
        } else if (targetEntry && targetEntry.ws.readyState === WebSocket.OPEN) {
          targetEntry.ws.send(
            JSON.stringify({
              type: 'rabbit:declined',
              fromId: clientId,
              fromName: entry.state.name,
            })
          );
        }
      } else if (type === 'rabbit:claim') {
        const match = currentRoom.rabbitMatch;
        const spotIndex = Number(msg.spotIndex ?? -1);
        if (!match || !match.active || spotIndex !== match.spotIndex) return;
        match.scores[clientId] = (match.scores[clientId] || 0) + 1;
        const nextScore = match.scores[clientId];
        if (nextScore >= match.targetScore) {
          match.active = false;
          broadcastRoom(currentRoom, {
            type: 'rabbit:win',
            winnerId: clientId,
            winnerName: entry.state.name,
            scores: match.scores,
          });
        } else {
          let nextSpot = Math.floor(Math.random() * match.spotCount);
          if (nextSpot === match.spotIndex) {
            nextSpot = (nextSpot + 1) % match.spotCount;
          }
          match.spotIndex = nextSpot;
          broadcastRoom(currentRoom, {
            type: 'rabbit:point',
            finderId: clientId,
            finderName: entry.state.name,
            scores: match.scores,
            nextSpotIndex: nextSpot,
          });
        }
      } else if (type === 'rabbit:stop') {
        if (currentRoom.rabbitMatch?.active) {
          currentRoom.rabbitMatch.active = false;
          broadcastRoom(currentRoom, {
            type: 'rabbit:ended',
            byName: entry.state.name,
          });
        }
      } else if (type === 'chat:send') {
        const text = String(msg.text || '')
          .replace(/[<>]/g, '')
          .trim()
          .slice(0, 64);
        if (!text) return;
        broadcastRoom(currentRoom, {
          type: 'chat:msg',
          id: clientId,
          name: entry.state.name,
          text,
        });
      }
    });

    ws.on('close', leaveCurrentRoom);
    ws.on('error', leaveCurrentRoom);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Pixel Heart server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
