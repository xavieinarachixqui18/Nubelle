import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

type CharacterId = 'nubelle' | 'perrito';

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

interface RoomState {
  code: string;
  createdAt: number;
  players: Map<string, { ws: WebSocket; state: PlayerState }>;
  doors: Record<string, boolean>;
  broken: Record<string, boolean>;
  chalkboards: Record<string, number>;
  manzanotas: ManzanotasMatchState | null;
  lavaMatch: LavaMatchState | null;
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
  return raw === 'perrito' ? 'perrito' : 'nubelle';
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

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  let nextClientNum = 1;

  wss.on('connection', (ws: WebSocket) => {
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
      if (room.players.size === 0) {
        stopLavaMatch(room);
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
          currentRoom.lavaMatch = {
            active: true,
            round: 0,
            phase: 'countdown',
            boardColors: [],
            targetColor: -1,
            participants: [targetId, clientId],
            names: {
              [targetId]: targetEntry.state.name,
              [clientId]: entry.state.name,
            },
            timer: null,
          };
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
          roomRef.lavaMatch.timer = setTimeout(() => {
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
