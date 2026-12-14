import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { CharacterId } from '../three/buildBlackDogModel';

export type MultiplayerMode = 'solo' | 'local' | 'online';
export type MultiplayerGameId =
  | 'free'
  | 'window_duel'
  | 'manzanotas'
  | 'floor_lava'
  | 'jump_rope'
  | 'kart_race'
  | 'find_rabbit';

export interface GameSessionConfig {
  mode: MultiplayerMode;
  gameMode?: MultiplayerGameId;
  p1Name: string;
  p1Character: CharacterId;
  p2Name: string;
  p2Character: CharacterId;
  roomCode: string;
  createNewRoom?: boolean;
  serverUrl?: string;
}

export const DEFAULT_GAME_SESSION: GameSessionConfig = {
  mode: 'solo',
  gameMode: 'free',
  p1Name: 'Nubelle',
  p1Character: 'nubelle',
  p2Name: 'Perrito',
  p2Character: 'perrito',
  roomCode: 'SOL1',
};

export interface RemotePlayerState {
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

export type OnlineStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export function getDefaultWsUrl(): string {
  if (typeof window === 'undefined') return '';
  const { protocol, host } = window.location;
  if (!host) return '';
  const wsProto = protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProto}//${host}/ws`;
}

export function getApiBaseUrl(wsUrl?: string): string {
  const target = (wsUrl || getDefaultWsUrl()).trim();
  if (target.startsWith('wss://')) {
    return 'https://' + target.slice(6).replace(/\/ws\/?$/, '');
  }
  if (target.startsWith('ws://')) {
    return 'http://' + target.slice(5).replace(/\/ws\/?$/, '');
  }
  return '';
}

export interface OnlineClientCallbacks {
  onStatusChange?: (status: OnlineStatus) => void;
  onRoomError?: (message: string) => void;
  onP2PChange?: (connectedCount: number) => void;
  onInit?: (payload: {
    selfId: string;
    code: string;
    players: RemotePlayerState[];
    doors: Record<string, boolean>;
    broken: Record<string, boolean>;
    chalkboards: Record<string, number>;
  }) => void;
  onPlayerJoined?: (player: RemotePlayerState) => void;
  onPlayerState?: (player: RemotePlayerState) => void;
  onPlayerLeft?: (id: string) => void;
  onWorldDoor?: (id: string, isOpen: boolean) => void;
  onWorldChalkboard?: (id: string, chalkIndex: number) => void;
  onWorldBreak?: (id: string, destroyed: boolean) => void;
  onWorldRepair?: () => void;
  onPlayerHit?: (payload: {
    fromId: string;
    fromName: string;
    knockX: number;
    knockZ: number;
  }) => void;
  onPlayerPunched?: (payload: {
    fromId: string;
    targetId: string;
    x: number;
    z: number;
  }) => void;
  onChatMsg?: (msg: { id: string; name: string; text: string }) => void;
  onDuelInvite?: (payload: { fromId: string; fromName: string }) => void;
  onDuelStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    durationSec: number;
  }) => void;
  onDuelDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onDuelPoint?: (payload: { fromId: string }) => void;
  onAppleThrow?: (payload: {
    fromId: string;
    fromName: string;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rainbow: boolean;
    isMatchThrow: boolean;
  }) => void;
  onManzanotasInvite?: (payload: { fromId: string; fromName: string }) => void;
  onManzanotasStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    targetScore: number;
    scores: Record<string, number>;
  }) => void;
  onManzanotasDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onManzanotasScore?: (payload: {
    scorerId: string;
    scorerName: string;
    victimId: string;
    scores: Record<string, number>;
  }) => void;
  onManzanotasWin?: (payload: {
    winnerId: string;
    winnerName: string;
    scores: Record<string, number>;
  }) => void;
  onManzanotasAction?: (payload: {
    fromId: string;
    kind: 'slash' | 'dodge';
    yaw: number;
  }) => void;
  onManzanotasEnded?: (payload: { byName: string }) => void;
  onLavaInvite?: (payload: { fromId: string; fromName: string }) => void;
  onLavaStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    countdownSec: number;
  }) => void;
  onLavaDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onLavaPhase?: (payload: {
    phase: 'seek' | 'lava';
    round: number;
    boardColors: number[];
    targetColor: number;
    durationMs: number;
  }) => void;
  onLavaWin?: (payload: {
    loserId: string;
    loserName: string;
    winnerId: string;
    winnerName: string;
    round: number;
  }) => void;
  onLavaEnded?: (payload: { byName: string }) => void;
  onRopeInvite?: (payload: { fromId: string; fromName: string }) => void;
  onRopeStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    countdownSec: number;
  }) => void;
  onRopeDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onRopeGo?: (payload: { level: number; radPerSec: number }) => void;
  onRopeSpeed?: (payload: { level: number; radPerSec: number }) => void;
  onRopeWin?: (payload: {
    loserId: string;
    loserName: string;
    winnerId: string;
    winnerName: string;
    level: number;
    survivedSec: number;
  }) => void;
  onRopeEnded?: (payload: { byName: string }) => void;
  onRaceInvite?: (payload: { fromId: string; fromName: string }) => void;
  onRaceStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    countdownSec: number;
    targetLaps: number;
  }) => void;
  onRaceDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onRaceGo?: () => void;
  onRaceKart?: (payload: {
    fromId: string;
    x: number;
    z: number;
    yaw: number;
    speed: number;
    turboTimer: number;
    spinTimer: number;
    lap: number;
    applesLeft: number;
  }) => void;
  onRaceApple?: (payload: {
    fromId: string;
    fromName: string;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
  }) => void;
  onRaceAppleHit?: (payload: {
    attackerId: string;
    attackerName: string;
    victimId: string;
  }) => void;
  onRaceLap?: (payload: {
    playerId: string;
    playerName: string;
    lap: number;
    laps: Record<string, number>;
  }) => void;
  onRaceWin?: (payload: {
    winnerId: string;
    winnerName: string;
    laps: Record<string, number>;
  }) => void;
  onRaceEnded?: (payload: { byName: string }) => void;
  onRabbitInvite?: (payload: { fromId: string; fromName: string }) => void;
  onRabbitStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    targetScore: number;
    scores: Record<string, number>;
    spotIndex: number;
  }) => void;
  onRabbitDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onRabbitPoint?: (payload: {
    finderId: string;
    finderName: string;
    scores: Record<string, number>;
    nextSpotIndex: number;
  }) => void;
  onRabbitWin?: (payload: {
    winnerId: string;
    winnerName: string;
    scores: Record<string, number>;
  }) => void;
  onRabbitEnded?: (payload: { byName: string }) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

function sanitizeCode(raw?: string): string {
  const clean = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  return clean.length >= 2 ? clean : 'SOL1';
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function sanitizeName(raw: string): string {
  const s = String(raw || '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, 20);
  return s || 'Jugador';
}

function normalizeYaw(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0;
  let a = yaw % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return Number(a.toFixed(3));
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(min, Math.min(max, Number(val.toFixed(3))));
}

function sanitizeEquipped(eq: Record<string, boolean> | undefined): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!eq || typeof eq !== 'object') return out;
  const entries = Object.entries(eq).slice(0, 20);
  for (const [k, v] of entries) {
    if (k && typeof k === 'string') {
      out[k.slice(0, 32)] = Boolean(v);
    }
  }
  return out;
}

function cleanMap(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  let count = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (count >= 24) break;
    out[k] = v;
    count++;
  }
  return out;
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

interface PeerConnectionEntry {
  pc: RTCPeerConnection;
  fastChannel: RTCDataChannel | null;
  reliableChannel: RTCDataChannel | null;
  pendingIce: RTCIceCandidateInit[];
  makingOffer: boolean;
}

export class OnlineRoomClient {
  private closedByUser = false;
  private callbacks: OnlineClientCallbacks;
  private joinPayload: {
    createNewRoom?: boolean;
    code?: string;
    gameMode?: MultiplayerGameId;
    name: string;
    character: CharacterId;
    x: number;
    y: number;
    z: number;
    yaw: number;
    equipped: Record<string, boolean>;
  };
  public selfId = '';
  public roomCode = '';
  private hostUid = '';
  private participantUids: string[] = [];
  private isHost = false;
  private joinedAtMs = Date.now();
  private seqCounter = 1;

  private unsubRoom: (() => void) | null = null;
  private unsubPlayers: (() => void) | null = null;
  private unsubEvents: (() => void) | null = null;

  private knownPlayers = new Map<string, RemotePlayerState>();
  private seenEvents = new Set<string>();
  private seenFastIds = new Set<string>();
  private peers = new Map<string, PeerConnectionEntry>();

  private lastPlayerFirestoreWriteMs = 0;
  private lastRaceFirestoreWriteMs = 0;
  private lastSittingFlag = false;
  private lastSlidingFlag = false;
  private lastCharacter: CharacterId = 'nubelle';
  private initialized = false;

  private currentDoors: Record<string, boolean> = {};
  private currentBroken: Record<string, boolean> = {};
  private currentChalkboards: Record<string, number> = {};

  // Host-authoritative minigame states
  private manzanotasMatch: {
    active: boolean;
    targetScore: number;
    scores: Record<string, number>;
    names: Record<string, string>;
  } | null = null;

  private lavaMatch: {
    active: boolean;
    round: number;
    phase: 'countdown' | 'seek' | 'lava';
    boardColors: number[];
    targetColor: number;
    participants: string[];
    names: Record<string, string>;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;

  private ropeMatch: {
    active: boolean;
    phase: 'countdown' | 'playing';
    level: number;
    radPerSec: number;
    startedAtMs: number;
    participants: string[];
    names: Record<string, string>;
    countdownTimer: ReturnType<typeof setTimeout> | null;
    speedInterval: ReturnType<typeof setInterval> | null;
  } | null = null;

  private raceMatch: {
    active: boolean;
    phase: 'countdown' | 'racing';
    targetLaps: number;
    participants: string[];
    names: Record<string, string>;
    laps: Record<string, number>;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;

  private rabbitMatch: {
    active: boolean;
    targetScore: number;
    spotIndex: number;
    spotCount: number;
    participants: string[];
    names: Record<string, string>;
    scores: Record<string, number>;
  } | null = null;

  constructor(
    _wsUrl: string,
    joinPayload: OnlineRoomClient['joinPayload'],
    callbacks: OnlineClientCallbacks
  ) {
    this.joinPayload = joinPayload;
    this.callbacks = callbacks;
    this.lastCharacter = joinPayload.character;
    void this.connect();
  }

  private async connect() {
    if (this.closedByUser) return;
    this.callbacks.onStatusChange?.('connecting');

    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      this.callbacks.onStatusChange?.('error');
      this.callbacks.onRoomError?.(
        'Debes iniciar sesión con Google para jugar Multijugador en Línea.'
      );
      return;
    }

    this.selfId = user.uid;
    this.joinedAtMs = Date.now();

    try {
      const requestedCode =
        this.joinPayload.createNewRoom && !this.joinPayload.code
          ? generateRoomCode()
          : sanitizeCode(this.joinPayload.code);

      if (this.joinPayload.createNewRoom) {
        await this.createRoomAsHost(requestedCode, user.uid);
      } else {
        await this.joinRoomAsGuest(requestedCode, user.uid);
      }

      if (this.closedByUser) return;

      await this.upsertSelfPlayerDoc();
      this.attachRoomListeners();
    } catch (err) {
      if (this.closedByUser) return;
      this.callbacks.onStatusChange?.('error');
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo conectar a la sala multijugador.';
      this.callbacks.onRoomError?.(msg);
    }
  }

  private async createRoomAsHost(preferredCode: string, uid: string) {
    let targetCode = preferredCode;
    let roomRef = doc(db, 'rooms', targetCode);

    try {
      const existing = await getDoc(roomRef);
      if (existing.exists()) {
        const d = existing.data();
        if (d.hostUid === uid) {
          await deleteDoc(roomRef);
        } else if (d.status !== 'ended') {
          targetCode = generateRoomCode();
          roomRef = doc(db, 'rooms', targetCode);
        }
      }
    } catch {
      targetCode = generateRoomCode();
      roomRef = doc(db, 'rooms', targetCode);
    }

    this.roomCode = targetCode;
    this.hostUid = uid;
    this.isHost = true;
    this.participantUids = [uid];

    const roomPath = `rooms/${this.roomCode}`;
    try {
      await setDoc(roomRef, {
        code: this.roomCode,
        hostUid: uid,
        hostName: sanitizeName(this.joinPayload.name),
        hostCharacter:
          this.joinPayload.character === 'perrito' ? 'perrito' : 'nubelle',
        gameMode: this.joinPayload.gameMode || 'free',
        isOpen: true,
        status: 'waiting',
        participantUids: [uid],
        playerCount: 1,
        doors: {},
        broken: {},
        chalkboards: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, roomPath);
    }
  }

  private async joinRoomAsGuest(code: string, uid: string) {
    const roomRef = doc(db, 'rooms', code);
    const roomPath = `rooms/${code}`;
    let snap = null;

    // Retry briefly in case the Host clicked Create 1 second later
    for (let attempt = 0; attempt < 4; attempt++) {
      if (this.closedByUser) return;
      try {
        const res = await getDoc(roomRef);
        if (res.exists() && res.data().status !== 'ended') {
          snap = res;
          break;
        }
      } catch (error) {
        if (attempt === 3) {
          handleFirestoreError(error, OperationType.GET, roomPath);
        }
      }
      await new Promise((r) => setTimeout(r, 750));
    }

    if (!snap || !snap.exists()) {
      throw new Error(
        `No existe la sala "${code}". Pide al Anfitrión que la cree primero.`
      );
    }

    const data = snap.data();
    const participants: string[] = Array.isArray(data.participantUids)
      ? data.participantUids.map(String)
      : [];

    if (!participants.includes(uid)) {
      if (participants.length >= 4) {
        throw new Error(`La sala "${code}" ya está llena (máximo 4 jugadores).`);
      }
      if (!data.isOpen) {
        throw new Error(`La sala "${code}" no está abierta para nuevos jugadores.`);
      }
      const nextParticipants = [...participants, uid];
      try {
        await updateDoc(roomRef, {
          participantUids: nextParticipants,
          playerCount: nextParticipants.length,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, roomPath);
      }
      this.participantUids = nextParticipants;
    } else {
      this.participantUids = participants;
    }

    this.roomCode = code;
    this.hostUid = String(data.hostUid || '');
    this.isHost = this.hostUid === uid;
    this.currentDoors =
      data.doors && typeof data.doors === 'object' ? { ...data.doors } : {};
    this.currentBroken =
      data.broken && typeof data.broken === 'object' ? { ...data.broken } : {};
    this.currentChalkboards =
      data.chalkboards && typeof data.chalkboards === 'object'
        ? { ...data.chalkboards }
        : {};
  }

  private async upsertSelfPlayerDoc() {
    if (!this.roomCode || !this.selfId) return;
    const playerPath = `rooms/${this.roomCode}/players/${this.selfId}`;
    const playerRef = doc(db, 'rooms', this.roomCode, 'players', this.selfId);
    try {
      await setDoc(playerRef, {
        uid: this.selfId,
        name: sanitizeName(this.joinPayload.name),
        character:
          this.joinPayload.character === 'perrito' ? 'perrito' : 'nubelle',
        x: clampNum(this.joinPayload.x, -950, 950),
        y: clampNum(this.joinPayload.y, -90, 450),
        z: clampNum(this.joinPayload.z, -950, 950),
        yaw: normalizeYaw(this.joinPayload.yaw),
        isMoving: false,
        isSitting: false,
        isSliding: false,
        punchTimer: 0,
        equipped: sanitizeEquipped(this.joinPayload.equipped),
        updatedAt: serverTimestamp(),
      });
      this.lastPlayerFirestoreWriteMs = Date.now();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, playerPath);
    }
  }

  private attachRoomListeners() {
    if (!this.roomCode || !this.selfId || this.closedByUser) return;

    const roomPath = `rooms/${this.roomCode}`;
    const roomRef = doc(db, 'rooms', this.roomCode);

    this.unsubRoom = onSnapshot(
      roomRef,
      (snap) => {
        if (this.closedByUser) return;
        if (!snap.exists()) {
          this.callbacks.onStatusChange?.('disconnected');
          this.callbacks.onRoomError?.('El anfitrión cerró la sala.');
          return;
        }
        const d = snap.data();
        if (d.status === 'ended') {
          this.callbacks.onStatusChange?.('disconnected');
          this.callbacks.onRoomError?.('La partida en sala terminó.');
          return;
        }
        this.hostUid = String(d.hostUid || '');
        this.isHost = this.hostUid === this.selfId;
        this.participantUids = Array.isArray(d.participantUids)
          ? d.participantUids.map(String)
          : [];

        // Sync world state diffs
        const nextDoors =
          d.doors && typeof d.doors === 'object' ? (d.doors as Record<string, boolean>) : {};
        for (const [id, open] of Object.entries(nextDoors)) {
          if (this.currentDoors[id] !== Boolean(open)) {
            this.currentDoors[id] = Boolean(open);
            if (this.initialized) {
              this.callbacks.onWorldDoor?.(id, Boolean(open));
            }
          }
        }

        const nextBroken =
          d.broken && typeof d.broken === 'object'
            ? (d.broken as Record<string, boolean>)
            : {};
        if (
          Object.keys(this.currentBroken).length > 0 &&
          Object.keys(nextBroken).length === 0 &&
          this.initialized
        ) {
          this.currentBroken = {};
          this.callbacks.onWorldRepair?.();
        } else {
          for (const [id, brk] of Object.entries(nextBroken)) {
            if (this.currentBroken[id] !== Boolean(brk)) {
              this.currentBroken[id] = Boolean(brk);
              if (this.initialized) {
                this.callbacks.onWorldBreak?.(id, Boolean(brk));
              }
            }
          }
        }

        const nextBoards =
          d.chalkboards && typeof d.chalkboards === 'object'
            ? (d.chalkboards as Record<string, number>)
            : {};
        for (const [id, idx] of Object.entries(nextBoards)) {
          if (this.currentChalkboards[id] !== Number(idx)) {
            this.currentChalkboards[id] = Number(idx);
            if (this.initialized) {
              this.callbacks.onWorldChalkboard?.(id, Number(idx));
            }
          }
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, roomPath);
        } catch {
          this.callbacks.onStatusChange?.('error');
        }
      }
    );

    const playersPath = `rooms/${this.roomCode}/players`;
    const playersQ = query(collection(db, 'rooms', this.roomCode, 'players'), limit(4));

    let firstPlayersSnap = true;
    this.unsubPlayers = onSnapshot(
      playersQ,
      (snapshot) => {
        if (this.closedByUser) return;
        const presentIds = new Set<string>();
        const initialOthers: RemotePlayerState[] = [];

        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const pid = String(d.uid || docSnap.id);
          presentIds.add(pid);
          if (pid === this.selfId) return;

          const rp: RemotePlayerState = {
            id: pid,
            name: String(d.name || 'Jugador'),
            character: d.character === 'perrito' ? 'perrito' : 'nubelle',
            x: Number(d.x ?? -19),
            y: Number(d.y ?? 0),
            z: Number(d.z ?? 4.2),
            yaw: Number(d.yaw ?? Math.PI / 2),
            isMoving: Boolean(d.isMoving),
            isSitting: Boolean(d.isSitting),
            isSliding: Boolean(d.isSliding),
            punchTimer: Number(d.punchTimer ?? 0),
            equipped:
              d.equipped && typeof d.equipped === 'object'
                ? (d.equipped as Record<string, boolean>)
                : {},
          };

          const existed = this.knownPlayers.has(pid);
          this.knownPlayers.set(pid, rp);

          if (firstPlayersSnap) {
            initialOthers.push(rp);
          } else if (!existed) {
            this.callbacks.onPlayerJoined?.(rp);
          } else if (!this.isPeerFastOpen(pid)) {
            // Only apply Firestore coordinates when WebRTC fast channel isn't streaming at 25Hz
            this.callbacks.onPlayerState?.(rp);
          }

          // Initiate WebRTC P2P connection deterministically
          this.ensurePeerConnection(pid);
        });

        // Detect players who left
        Array.from(this.knownPlayers.keys()).forEach((pid) => {
          if (!presentIds.has(pid)) {
            this.knownPlayers.delete(pid);
            this.closePeer(pid);
            this.callbacks.onPlayerLeft?.(pid);
          }
        });

        if (firstPlayersSnap) {
          firstPlayersSnap = false;
          this.initialized = true;
          this.callbacks.onStatusChange?.('connected');
          this.callbacks.onInit?.({
            selfId: this.selfId,
            code: this.roomCode,
            players: initialOthers,
            doors: this.currentDoors,
            broken: this.currentBroken,
            chalkboards: this.currentChalkboards,
          });
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, playersPath);
        } catch {
          this.callbacks.onStatusChange?.('error');
        }
      }
    );

    const eventsPath = `rooms/${this.roomCode}/events`;
    const eventsQ = query(
      collection(db, 'rooms', this.roomCode, 'events'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );

    let firstEventsSnap = true;
    this.unsubEvents = onSnapshot(
      eventsQ,
      (snapshot) => {
        if (this.closedByUser) return;
        const batch: Array<{
          id: string;
          senderUid: string;
          targetUid: string;
          kind: string;
          payload: Record<string, unknown>;
          createdAtMs: number;
        }> = [];

        snapshot.forEach((docSnap) => {
          if (this.seenEvents.has(docSnap.id)) return;
          this.seenEvents.add(docSnap.id);
          const d = docSnap.data();
          const createdAtMs =
            d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
          // On initial attach, skip stale historical events older than 4s
          if (firstEventsSnap && createdAtMs < this.joinedAtMs - 4000) {
            return;
          }
          batch.push({
            id: docSnap.id,
            senderUid: String(d.senderUid || ''),
            targetUid: String(d.targetUid || ''),
            kind: String(d.kind || ''),
            payload:
              d.payload && typeof d.payload === 'object'
                ? (d.payload as Record<string, unknown>)
                : {},
            createdAtMs,
          });
        });

        firstEventsSnap = false;
        // Process chronologically (oldest first)
        batch.reverse();
        for (const ev of batch) {
          this.handleIncomingEvent(ev.senderUid, ev.targetUid, ev.kind, ev.payload);
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, eventsPath);
        } catch {
          // Listener failure logged cleanly
        }
      }
    );
  }

  // --- WebRTC Peer-to-Peer DataChannel Signaling & Transport ---
  private isPeerFastOpen(peerUid: string): boolean {
    const entry = this.peers.get(peerUid);
    return Boolean(entry?.fastChannel && entry.fastChannel.readyState === 'open');
  }

  private getOpenP2PCount(): number {
    let count = 0;
    this.peers.forEach((p) => {
      if (p.fastChannel?.readyState === 'open') count++;
    });
    return count;
  }

  private ensurePeerConnection(peerUid: string) {
    if (this.closedByUser || peerUid === this.selfId) return;
    if (this.peers.has(peerUid)) return;
    // Deterministic initiator: smaller UID sends offer
    if (this.selfId < peerUid) {
      void this.createPeerAndOffer(peerUid);
    }
  }

  private setupPeerDataChannel(peerUid: string, dc: RTCDataChannel, entry: PeerConnectionEntry) {
    if (dc.label === 'fast') {
      entry.fastChannel = dc;
    } else {
      entry.reliableChannel = dc;
    }

    dc.onopen = () => {
      this.callbacks.onP2PChange?.(this.getOpenP2PCount());
    };
    dc.onclose = () => {
      this.callbacks.onP2PChange?.(this.getOpenP2PCount());
    };
    dc.onerror = () => {
      // Fall back transparently to Firestore sync
    };
    dc.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          kind: string;
          payload: Record<string, unknown>;
          fid?: string;
        };
        if (msg.fid) {
          if (this.seenFastIds.has(msg.fid)) return;
          this.seenFastIds.add(msg.fid);
          if (this.seenFastIds.size > 400) {
            const first = this.seenFastIds.values().next().value;
            if (first) this.seenFastIds.delete(first);
          }
        }
        this.handleIncomingEvent(peerUid, this.selfId, msg.kind, msg.payload || {});
      } catch {
        // Ignore malformed P2P packet
      }
    };
  }

  private createBasePeerEntry(peerUid: string): PeerConnectionEntry {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const entry: PeerConnectionEntry = {
      pc,
      fastChannel: null,
      reliableChannel: null,
      pendingIce: [],
      makingOffer: false,
    };
    this.peers.set(peerUid, entry);

    pc.onicecandidate = (event) => {
      if (event.candidate && !this.closedByUser) {
        void this.emitFirestoreEvent(
          'rtc:ice',
          { candidate: JSON.stringify(event.candidate.toJSON()) },
          peerUid
        );
      }
    };

    pc.ondatachannel = (event) => {
      this.setupPeerDataChannel(peerUid, event.channel, entry);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.callbacks.onP2PChange?.(this.getOpenP2PCount());
      }
    };

    return entry;
  }

  private async createPeerAndOffer(peerUid: string) {
    const entry = this.createBasePeerEntry(peerUid);
    const fast = entry.pc.createDataChannel('fast', {
      ordered: false,
      maxRetransmits: 0,
    });
    const reliable = entry.pc.createDataChannel('reliable', { ordered: true });
    this.setupPeerDataChannel(peerUid, fast, entry);
    this.setupPeerDataChannel(peerUid, reliable, entry);

    try {
      entry.makingOffer = true;
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      await this.emitFirestoreEvent(
        'rtc:offer',
        { sdp: JSON.stringify(entry.pc.localDescription) },
        peerUid
      );
    } catch {
      // Firestore fallback stays active automatically
    } finally {
      entry.makingOffer = false;
    }
  }

  private async handleRtcSignal(
    senderUid: string,
    kind: string,
    payload: Record<string, unknown>
  ) {
    if (senderUid === this.selfId || this.closedByUser) return;
    let entry = this.peers.get(senderUid);

    if (kind === 'rtc:offer') {
      if (!entry) {
        entry = this.createBasePeerEntry(senderUid);
      }
      try {
        const sdp = JSON.parse(String(payload.sdp || '')) as RTCSessionDescriptionInit;
        await entry.pc.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const cand of entry.pendingIce) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
        }
        entry.pendingIce = [];
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        await this.emitFirestoreEvent(
          'rtc:answer',
          { sdp: JSON.stringify(entry.pc.localDescription) },
          senderUid
        );
      } catch {
        // Ignore stale offer
      }
    } else if (kind === 'rtc:answer' && entry) {
      try {
        const sdp = JSON.parse(String(payload.sdp || '')) as RTCSessionDescriptionInit;
        if (entry.pc.signalingState === 'have-local-offer') {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(sdp));
          for (const cand of entry.pendingIce) {
            await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          entry.pendingIce = [];
        }
      } catch {
        // Ignore answer mismatch
      }
    } else if (kind === 'rtc:ice') {
      if (!entry) {
        entry = this.createBasePeerEntry(senderUid);
      }
      try {
        const cand = JSON.parse(String(payload.candidate || '')) as RTCIceCandidateInit;
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
        } else {
          entry.pendingIce.push(cand);
        }
      } catch {
        // Ignore invalid ICE candidate
      }
    }
  }

  private closePeer(peerUid: string) {
    const entry = this.peers.get(peerUid);
    if (!entry) return;
    try {
      entry.fastChannel?.close();
      entry.reliableChannel?.close();
      entry.pc.close();
    } catch {
      // Ignore close error
    }
    this.peers.delete(peerUid);
    this.callbacks.onP2PChange?.(this.getOpenP2PCount());
  }

  private broadcastP2P(
    kind: string,
    payload: Record<string, unknown>,
    useReliable = false
  ): boolean {
    const packet = JSON.stringify({
      kind,
      payload,
      fid: `${this.selfId}-${this.seqCounter++}`,
    });
    let sentToAny = false;
    this.peers.forEach((entry) => {
      const ch = useReliable ? entry.reliableChannel : entry.fastChannel;
      if (ch && ch.readyState === 'open') {
        try {
          ch.send(packet);
          sentToAny = true;
        } catch {
          // Ignore send failure
        }
      }
    });
    return sentToAny;
  }

  private async emitFirestoreEvent(
    kind: string,
    payload: Record<string, unknown>,
    targetUid = ''
  ) {
    if (!this.roomCode || !this.selfId || this.closedByUser) return;
    const eventsPath = `rooms/${this.roomCode}/events`;
    try {
      await addDoc(collection(db, 'rooms', this.roomCode, 'events'), {
        senderUid: this.selfId,
        targetUid: targetUid || '',
        kind: kind.slice(0, 40),
        payload: cleanMap(payload),
        seq: this.seqCounter++,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      if (!this.closedByUser) {
        try {
          handleFirestoreError(error, OperationType.CREATE, eventsPath);
        } catch {
          // Logged for diagnostics
        }
      }
    }
  }

  // --- Host-Authoritative Minigame Helpers ---
  private stopLavaTimers() {
    if (this.lavaMatch?.timer) {
      clearTimeout(this.lavaMatch.timer);
      this.lavaMatch.timer = null;
    }
    this.lavaMatch = null;
  }

  private stopRopeTimers() {
    if (this.ropeMatch?.countdownTimer) {
      clearTimeout(this.ropeMatch.countdownTimer);
      this.ropeMatch.countdownTimer = null;
    }
    if (this.ropeMatch?.speedInterval) {
      clearInterval(this.ropeMatch.speedInterval);
      this.ropeMatch.speedInterval = null;
    }
    this.ropeMatch = null;
  }

  private stopRaceTimers() {
    if (this.raceMatch?.timer) {
      clearTimeout(this.raceMatch.timer);
      this.raceMatch.timer = null;
    }
    this.raceMatch = null;
  }

  private hostStartNextLavaRound() {
    const match = this.lavaMatch;
    if (!this.isHost || !match || !match.active || this.closedByUser) return;
    match.round += 1;
    match.phase = 'seek';
    match.boardColors = createBalancedLavaBoard();
    match.targetColor = Math.floor(Math.random() * 6);
    const durationMs = Math.max(3800, 6800 - (match.round - 1) * 450);

    void this.emitFirestoreEvent('lava:phase', {
      phase: 'seek',
      round: match.round,
      boardColors: match.boardColors,
      targetColor: match.targetColor,
      durationMs,
    });

    match.timer = setTimeout(() => {
      this.hostTriggerLavaPhase();
    }, durationMs);
  }

  private hostTriggerLavaPhase() {
    const match = this.lavaMatch;
    if (!this.isHost || !match || !match.active || this.closedByUser) return;
    match.phase = 'lava';
    const durationMs = 3200;

    void this.emitFirestoreEvent('lava:phase', {
      phase: 'lava',
      round: match.round,
      boardColors: match.boardColors,
      targetColor: match.targetColor,
      durationMs,
    });

    match.timer = setTimeout(() => {
      this.hostStartNextLavaRound();
    }, durationMs);
  }

  private getPlayerName(uid: string): string {
    if (uid === this.selfId) return sanitizeName(this.joinPayload.name);
    return this.knownPlayers.get(uid)?.name || 'Jugador';
  }

  private handleIncomingEvent(
    senderUid: string,
    targetUid: string,
    kind: string,
    msg: Record<string, unknown>
  ) {
    // 1. WebRTC signaling (targeted)
    if (kind === 'rtc:offer' || kind === 'rtc:answer' || kind === 'rtc:ice') {
      if (targetUid === this.selfId) {
        void this.handleRtcSignal(senderUid, kind, msg);
      }
      return;
    }

    // 2. High-frequency peer-to-peer player state
    if (kind === 'p2p:player') {
      if (senderUid === this.selfId) return;
      const existing = this.knownPlayers.get(senderUid);
      const rp: RemotePlayerState = {
        id: senderUid,
        name: String(msg.name || existing?.name || 'Jugador'),
        character: msg.character === 'perrito' ? 'perrito' : 'nubelle',
        x: Number(msg.x ?? existing?.x ?? -19),
        y: Number(msg.y ?? existing?.y ?? 0),
        z: Number(msg.z ?? existing?.z ?? 4.2),
        yaw: Number(msg.yaw ?? existing?.yaw ?? Math.PI / 2),
        isMoving: Boolean(msg.isMoving),
        isSitting: Boolean(msg.isSitting),
        isSliding: Boolean(msg.isSliding),
        punchTimer: Number(msg.punchTimer ?? 0),
        equipped:
          msg.equipped && typeof msg.equipped === 'object'
            ? (msg.equipped as Record<string, boolean>)
            : existing?.equipped || {},
      };
      this.knownPlayers.set(senderUid, rp);
      this.callbacks.onPlayerState?.(rp);
      return;
    }

    // Ignore events targeted specifically at someone else (except when Host coordinates responses)
    const isHostCoordinatorCommand =
      this.isHost &&
      (kind === 'duel:response' ||
        kind === 'manzanotas:response' ||
        kind === 'manzanotas:hit' ||
        kind === 'manzanotas:stop' ||
        kind === 'lava:response' ||
        kind === 'lava:burned' ||
        kind === 'lava:stop' ||
        kind === 'rope:response' ||
        kind === 'rope:hit' ||
        kind === 'rope:stop' ||
        kind === 'race:response' ||
        kind === 'race:lap' ||
        kind === 'race:stop' ||
        kind === 'rabbit:response' ||
        kind === 'rabbit:claim' ||
        kind === 'rabbit:stop');

    if (
      targetUid &&
      targetUid !== this.selfId &&
      !isHostCoordinatorCommand
    ) {
      return;
    }

    const senderName = this.getPlayerName(senderUid);

    // 3. Host Coordinator Event Processing (runs on Host for ALL participants)
    if (this.isHost) {
      if (kind === 'duel:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          void this.resetWorldForDuel();
          void this.emitFirestoreEvent('duel:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            durationSec: 45,
          });
        } else if (challengerId) {
          void this.emitFirestoreEvent(
            'duel:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'manzanotas:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          const scores: Record<string, number> = {
            [challengerId]: 0,
            [senderUid]: 0,
          };
          this.manzanotasMatch = {
            active: true,
            targetScore: 10,
            scores,
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
          };
          void this.emitFirestoreEvent('manzanotas:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            targetScore: 10,
            scores,
          });
        } else if (challengerId) {
          void this.emitFirestoreEvent(
            'manzanotas:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'manzanotas:hit') {
        const victimId = String(msg.victimId || '');
        const m = this.manzanotasMatch;
        if (!m || !m.active || victimId === senderUid) return;
        m.scores[senderUid] = (m.scores[senderUid] || 0) + 1;
        const nextScore = m.scores[senderUid];
        void this.emitFirestoreEvent('manzanotas:score', {
          scorerId: senderUid,
          scorerName: senderName,
          victimId,
          scores: { ...m.scores },
        });
        if (nextScore >= m.targetScore) {
          m.active = false;
          void this.emitFirestoreEvent('manzanotas:win', {
            winnerId: senderUid,
            winnerName: senderName,
            scores: { ...m.scores },
          });
        }
        return;
      }

      if (kind === 'lava:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          this.stopLavaTimers();
          this.lavaMatch = {
            active: true,
            round: 0,
            phase: 'countdown',
            boardColors: [],
            targetColor: -1,
            participants: [challengerId, senderUid],
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
            timer: null,
          };
          void this.emitFirestoreEvent('lava:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            countdownSec: 3,
          });
          this.lavaMatch.timer = setTimeout(() => {
            this.hostStartNextLavaRound();
          }, 3000);
        } else if (challengerId) {
          void this.emitFirestoreEvent(
            'lava:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'lava:burned') {
        const m = this.lavaMatch;
        if (!m || !m.active || m.phase !== 'lava') return;
        const winnerId =
          m.participants.find((pid) => pid !== senderUid) || senderUid;
        const winnerName = m.names[winnerId] || 'Rival';
        const round = m.round;
        this.stopLavaTimers();
        void this.emitFirestoreEvent('lava:win', {
          loserId: senderUid,
          loserName: senderName,
          winnerId,
          winnerName,
          round,
        });
        return;
      }

      if (kind === 'rope:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          this.stopRopeTimers();
          this.ropeMatch = {
            active: true,
            phase: 'countdown',
            level: 1,
            radPerSec: 3.1,
            startedAtMs: 0,
            participants: [challengerId, senderUid],
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
            countdownTimer: null,
            speedInterval: null,
          };
          void this.emitFirestoreEvent('rope:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            countdownSec: 3,
          });
          this.ropeMatch.countdownTimer = setTimeout(() => {
            if (!this.ropeMatch || !this.ropeMatch.active || this.closedByUser) return;
            this.ropeMatch.phase = 'playing';
            this.ropeMatch.startedAtMs = Date.now();
            void this.emitFirestoreEvent('rope:go', {
              level: this.ropeMatch.level,
              radPerSec: this.ropeMatch.radPerSec,
            });
            this.ropeMatch.speedInterval = setInterval(() => {
              const rm = this.ropeMatch;
              if (!rm || !rm.active || this.closedByUser) return;
              rm.level += 1;
              rm.radPerSec = Math.min(8.6, 3.1 + (rm.level - 1) * 0.65);
              void this.emitFirestoreEvent('rope:speed', {
                level: rm.level,
                radPerSec: rm.radPerSec,
              });
            }, 5000);
          }, 3000);
        } else if (challengerId) {
          void this.emitFirestoreEvent(
            'rope:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'rope:hit') {
        const m = this.ropeMatch;
        if (!m || !m.active || m.phase !== 'playing') return;
        const winnerId =
          m.participants.find((pid) => pid !== senderUid) || senderUid;
        const winnerName = m.names[winnerId] || 'Rival';
        const level = m.level;
        const survivedSec = m.startedAtMs
          ? Math.max(0, Math.round((Date.now() - m.startedAtMs) / 1000))
          : 0;
        this.stopRopeTimers();
        void this.emitFirestoreEvent('rope:win', {
          loserId: senderUid,
          loserName: senderName,
          winnerId,
          winnerName,
          level,
          survivedSec,
        });
        return;
      }

      if (kind === 'race:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          this.stopRaceTimers();
          this.raceMatch = {
            active: true,
            phase: 'countdown',
            targetLaps: 3,
            participants: [challengerId, senderUid],
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
            laps: {
              [challengerId]: 1,
              [senderUid]: 1,
            },
            timer: null,
          };
          void this.emitFirestoreEvent('race:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            countdownSec: 3,
            targetLaps: 3,
          });
          this.raceMatch.timer = setTimeout(() => {
            if (!this.raceMatch || !this.raceMatch.active || this.closedByUser) return;
            this.raceMatch.phase = 'racing';
            void this.emitFirestoreEvent('race:go', {});
          }, 3000);
        } else if (challengerId) {
          void this.emitFirestoreEvent(
            'race:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'race:lap') {
        const m = this.raceMatch;
        if (!m || !m.active || m.phase !== 'racing') return;
        const nextLap = Math.max(
          1,
          Math.min(m.targetLaps + 1, Number(msg.lap || 1))
        );
        m.laps[senderUid] = nextLap;
        if (nextLap > m.targetLaps) {
          const finalLaps = { ...m.laps };
          this.stopRaceTimers();
          void this.emitFirestoreEvent('race:win', {
            winnerId: senderUid,
            winnerName: senderName,
            laps: finalLaps,
          });
        } else {
          void this.emitFirestoreEvent('race:lap_sync', {
            playerId: senderUid,
            playerName: senderName,
            lap: nextLap,
            laps: { ...m.laps },
          });
        }
        return;
      }

      if (kind === 'rabbit:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          const spotCount = 12;
          const spotIndex = Math.floor(Math.random() * spotCount);
          const scores: Record<string, number> = {
            [challengerId]: 0,
            [senderUid]: 0,
          };
          this.rabbitMatch = {
            active: true,
            targetScore: 3,
            spotIndex,
            spotCount,
            participants: [challengerId, senderUid],
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
            scores,
          };
          void this.emitFirestoreEvent('rabbit:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            targetScore: 3,
            scores,
            spotIndex,
          });
        } else if (challengerId) {
          void this.emitFirestoreEvent(
            'rabbit:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'rabbit:claim') {
        const m = this.rabbitMatch;
        const spotIndex = Number(msg.spotIndex ?? -1);
        if (!m || !m.active || spotIndex !== m.spotIndex) return;
        m.scores[senderUid] = (m.scores[senderUid] || 0) + 1;
        const nextScore = m.scores[senderUid];
        if (nextScore >= m.targetScore) {
          m.active = false;
          void this.emitFirestoreEvent('rabbit:win', {
            winnerId: senderUid,
            winnerName: senderName,
            scores: { ...m.scores },
          });
        } else {
          let nextSpot = Math.floor(Math.random() * m.spotCount);
          if (nextSpot === m.spotIndex) {
            nextSpot = (nextSpot + 1) % m.spotCount;
          }
          m.spotIndex = nextSpot;
          void this.emitFirestoreEvent('rabbit:point', {
            finderId: senderUid,
            finderName: senderName,
            scores: { ...m.scores },
            nextSpotIndex: nextSpot,
          });
        }
        return;
      }

      if (kind === 'manzanotas:stop' && this.manzanotasMatch?.active) {
        this.manzanotasMatch.active = false;
        void this.emitFirestoreEvent('manzanotas:ended', { byName: senderName });
        return;
      }
      if (kind === 'lava:stop' && this.lavaMatch?.active) {
        this.stopLavaTimers();
        void this.emitFirestoreEvent('lava:ended', { byName: senderName });
        return;
      }
      if (kind === 'rope:stop' && this.ropeMatch?.active) {
        this.stopRopeTimers();
        void this.emitFirestoreEvent('rope:ended', { byName: senderName });
        return;
      }
      if (kind === 'race:stop' && this.raceMatch?.active) {
        this.stopRaceTimers();
        void this.emitFirestoreEvent('race:ended', { byName: senderName });
        return;
      }
      if (kind === 'rabbit:stop' && this.rabbitMatch?.active) {
        this.rabbitMatch.active = false;
        void this.emitFirestoreEvent('rabbit:ended', { byName: senderName });
        return;
      }
    }

    // 4. Client Callback Dispatch
    const fromOther = senderUid !== this.selfId;

    if (kind === 'player:hit') {
      if (targetUid === this.selfId) {
        this.callbacks.onPlayerHit?.({
          fromId: senderUid,
          fromName: senderName,
          knockX: Number(msg.knockX || 0),
          knockZ: Number(msg.knockZ || 0),
        });
      } else if (fromOther) {
        this.callbacks.onPlayerPunched?.({
          fromId: senderUid,
          targetId: targetUid,
          x: Number(msg.x || 0),
          z: Number(msg.z || 0),
        });
      }
    } else if (kind === 'chat:send' && msg.text) {
      this.callbacks.onChatMsg?.({
        id: senderUid,
        name: senderName,
        text: String(msg.text),
      });
    } else if (kind === 'duel:invite' && fromOther) {
      this.callbacks.onDuelInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'duel:start') {
      this.callbacks.onDuelStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        durationSec: Number(msg.durationSec || 45),
      });
    } else if (kind === 'duel:declined' && fromOther) {
      this.callbacks.onDuelDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'duel:point' && fromOther) {
      this.callbacks.onDuelPoint?.({ fromId: senderUid });
    } else if (kind === 'apple:throw' && fromOther) {
      this.callbacks.onAppleThrow?.({
        fromId: senderUid,
        fromName: senderName,
        x: Number(msg.x || 0),
        y: Number(msg.y || 1.2),
        z: Number(msg.z || 0),
        vx: Number(msg.vx || 0),
        vy: Number(msg.vy || 5),
        vz: Number(msg.vz || 0),
        rainbow: Boolean(msg.rainbow),
        isMatchThrow: Boolean(msg.isMatchThrow),
      });
    } else if (kind === 'manzanotas:invite' && fromOther) {
      this.callbacks.onManzanotasInvite?.({
        fromId: senderUid,
        fromName: senderName,
      });
    } else if (kind === 'manzanotas:start') {
      this.callbacks.onManzanotasStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        targetScore: Number(msg.targetScore || 10),
        scores: (msg.scores as Record<string, number>) || {},
      });
    } else if (kind === 'manzanotas:declined' && fromOther) {
      this.callbacks.onManzanotasDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'manzanotas:score') {
      this.callbacks.onManzanotasScore?.({
        scorerId: String(msg.scorerId || ''),
        scorerName: String(msg.scorerName || 'Jugador'),
        victimId: String(msg.victimId || ''),
        scores: (msg.scores as Record<string, number>) || {},
      });
    } else if (kind === 'manzanotas:win') {
      this.callbacks.onManzanotasWin?.({
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        scores: (msg.scores as Record<string, number>) || {},
      });
    } else if (kind === 'manzanotas:action' && fromOther) {
      this.callbacks.onManzanotasAction?.({
        fromId: senderUid,
        kind: msg.kind === 'dodge' ? 'dodge' : 'slash',
        yaw: Number(msg.yaw || 0),
      });
    } else if (kind === 'manzanotas:ended') {
      this.callbacks.onManzanotasEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'lava:invite' && fromOther) {
      this.callbacks.onLavaInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'lava:start') {
      this.callbacks.onLavaStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        countdownSec: Number(msg.countdownSec || 3),
      });
    } else if (kind === 'lava:declined' && fromOther) {
      this.callbacks.onLavaDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'lava:phase') {
      this.callbacks.onLavaPhase?.({
        phase: msg.phase === 'lava' ? 'lava' : 'seek',
        round: Number(msg.round || 1),
        boardColors: Array.isArray(msg.boardColors)
          ? msg.boardColors.map((n) => Number(n))
          : [],
        targetColor: Number(msg.targetColor ?? 0),
        durationMs: Number(msg.durationMs || 5000),
      });
    } else if (kind === 'lava:win') {
      this.callbacks.onLavaWin?.({
        loserId: String(msg.loserId || ''),
        loserName: String(msg.loserName || 'Jugador'),
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        round: Number(msg.round || 1),
      });
    } else if (kind === 'lava:ended') {
      this.callbacks.onLavaEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'rope:invite' && fromOther) {
      this.callbacks.onRopeInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'rope:start') {
      this.callbacks.onRopeStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        countdownSec: Number(msg.countdownSec || 3),
      });
    } else if (kind === 'rope:declined' && fromOther) {
      this.callbacks.onRopeDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'rope:go') {
      this.callbacks.onRopeGo?.({
        level: Number(msg.level || 1),
        radPerSec: Number(msg.radPerSec || 3.1),
      });
    } else if (kind === 'rope:speed') {
      this.callbacks.onRopeSpeed?.({
        level: Number(msg.level || 1),
        radPerSec: Number(msg.radPerSec || 3.75),
      });
    } else if (kind === 'rope:win') {
      this.callbacks.onRopeWin?.({
        loserId: String(msg.loserId || ''),
        loserName: String(msg.loserName || 'Jugador'),
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        level: Number(msg.level || 1),
        survivedSec: Number(msg.survivedSec || 0),
      });
    } else if (kind === 'rope:ended') {
      this.callbacks.onRopeEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'race:invite' && fromOther) {
      this.callbacks.onRaceInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'race:start') {
      this.callbacks.onRaceStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        countdownSec: Number(msg.countdownSec || 3),
        targetLaps: Number(msg.targetLaps || 3),
      });
    } else if (kind === 'race:declined' && fromOther) {
      this.callbacks.onRaceDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'race:go') {
      this.callbacks.onRaceGo?.();
    } else if (kind === 'race:kart' && fromOther) {
      this.callbacks.onRaceKart?.({
        fromId: senderUid,
        x: Number(msg.x || 0),
        z: Number(msg.z || 0),
        yaw: Number(msg.yaw || 0),
        speed: Number(msg.speed || 0),
        turboTimer: Number(msg.turboTimer || 0),
        spinTimer: Number(msg.spinTimer || 0),
        lap: Number(msg.lap || 1),
        applesLeft: Number(msg.applesLeft ?? 3),
      });
    } else if (kind === 'race:apple' && fromOther) {
      this.callbacks.onRaceApple?.({
        fromId: senderUid,
        fromName: senderName,
        x: Number(msg.x || 0),
        y: Number(msg.y || 1),
        z: Number(msg.z || 0),
        vx: Number(msg.vx || 0),
        vy: Number(msg.vy || 4),
        vz: Number(msg.vz || 0),
      });
    } else if (kind === 'race:apple_hit') {
      this.callbacks.onRaceAppleHit?.({
        attackerId: String(msg.attackerId || senderUid),
        attackerName: String(msg.attackerName || senderName),
        victimId: String(msg.victimId || ''),
      });
    } else if (kind === 'race:lap_sync') {
      this.callbacks.onRaceLap?.({
        playerId: String(msg.playerId || ''),
        playerName: String(msg.playerName || 'Jugador'),
        lap: Number(msg.lap || 1),
        laps: (msg.laps as Record<string, number>) || {},
      });
    } else if (kind === 'race:win') {
      this.callbacks.onRaceWin?.({
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        laps: (msg.laps as Record<string, number>) || {},
      });
    } else if (kind === 'race:ended') {
      this.callbacks.onRaceEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'rabbit:invite' && fromOther) {
      this.callbacks.onRabbitInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'rabbit:start') {
      this.callbacks.onRabbitStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        targetScore: Number(msg.targetScore || 3),
        scores: (msg.scores as Record<string, number>) || {},
        spotIndex: Number(msg.spotIndex || 0),
      });
    } else if (kind === 'rabbit:declined' && fromOther) {
      this.callbacks.onRabbitDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'rabbit:point') {
      this.callbacks.onRabbitPoint?.({
        finderId: String(msg.finderId || ''),
        finderName: String(msg.finderName || 'Jugador'),
        scores: (msg.scores as Record<string, number>) || {},
        nextSpotIndex: Number(msg.nextSpotIndex || 0),
      });
    } else if (kind === 'rabbit:win') {
      this.callbacks.onRabbitWin?.({
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        scores: (msg.scores as Record<string, number>) || {},
      });
    } else if (kind === 'rabbit:ended') {
      this.callbacks.onRabbitEnded?.({
        byName: String(msg.byName || senderName),
      });
    }
  }

  private async resetWorldForDuel() {
    if (!this.roomCode) return;
    this.currentBroken = {};
    this.currentDoors = {};
    try {
      await updateDoc(doc(db, 'rooms', this.roomCode), {
        broken: {},
        doors: {},
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore transient update errors
    }
  }

  // --- Public Methods ---
  public sendPlayerUpdate(state: Omit<RemotePlayerState, 'id'>) {
    if (!this.roomCode || !this.selfId || this.closedByUser) return;

    const cleanPayload = {
      name: sanitizeName(state.name),
      character: (state.character === 'perrito' ? 'perrito' : 'nubelle') as CharacterId,
      x: clampNum(state.x, -950, 950),
      y: clampNum(state.y, -90, 450),
      z: clampNum(state.z, -950, 950),
      yaw: normalizeYaw(state.yaw),
      isMoving: Boolean(state.isMoving),
      isSitting: Boolean(state.isSitting),
      isSliding: Boolean(state.isSliding),
      punchTimer: clampNum(state.punchTimer, 0, 5),
      equipped: sanitizeEquipped(state.equipped),
    };

    const p2pActive = this.broadcastP2P('p2p:player', cleanPayload, false);

    const now = Date.now();
    const stateChanged =
      cleanPayload.isSitting !== this.lastSittingFlag ||
      cleanPayload.isSliding !== this.lastSlidingFlag ||
      cleanPayload.character !== this.lastCharacter ||
      cleanPayload.punchTimer > 0.18;

    const minIntervalMs = p2pActive ? 3000 : 480;
    if (!stateChanged && now - this.lastPlayerFirestoreWriteMs < minIntervalMs) {
      return;
    }

    this.lastPlayerFirestoreWriteMs = now;
    this.lastSittingFlag = cleanPayload.isSitting;
    this.lastSlidingFlag = cleanPayload.isSliding;
    this.lastCharacter = cleanPayload.character;

    const playerRef = doc(db, 'rooms', this.roomCode, 'players', this.selfId);
    void updateDoc(playerRef, {
      ...cleanPayload,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  public sendDoor(id: string, isOpen: boolean) {
    if (!this.roomCode || this.closedByUser) return;
    const cleanId = String(id || '').slice(0, 80);
    if (!cleanId) return;
    this.currentDoors[cleanId] = Boolean(isOpen);
    void updateDoc(doc(db, 'rooms', this.roomCode), {
      doors: this.currentDoors,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  public sendChalkboard(id: string, chalkIndex: number) {
    if (!this.roomCode || this.closedByUser) return;
    const cleanId = String(id || '').slice(0, 80);
    if (!cleanId) return;
    this.currentChalkboards[cleanId] = Number(chalkIndex || 0) % 4;
    void updateDoc(doc(db, 'rooms', this.roomCode), {
      chalkboards: this.currentChalkboards,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  public sendBreak(id: string, destroyed: boolean) {
    if (!this.roomCode || this.closedByUser) return;
    const cleanId = String(id || '').slice(0, 80);
    if (!cleanId) return;
    if (destroyed) {
      this.currentBroken[cleanId] = true;
      void updateDoc(doc(db, 'rooms', this.roomCode), {
        broken: this.currentBroken,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  }

  public sendRepair() {
    if (!this.roomCode || this.closedByUser) return;
    this.currentBroken = {};
    this.currentDoors = {};
    void updateDoc(doc(db, 'rooms', this.roomCode), {
      broken: {},
      doors: {},
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  public sendHitPlayer(targetId: string, knockX: number, knockZ: number) {
    void this.emitFirestoreEvent(
      'player:hit',
      {
        knockX: clampNum(knockX, -60, 60),
        knockZ: clampNum(knockZ, -60, 60),
      },
      targetId
    );
  }

  public sendChat(text: string) {
    const clean = String(text || '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 64);
    if (!clean) return;
    void this.emitFirestoreEvent('chat:send', { text: clean });
  }

  public sendDuelInvite(targetId: string) {
    void this.emitFirestoreEvent('duel:invite', {}, targetId);
  }

  public sendDuelResponse(targetId: string, accepted: boolean) {
    void this.emitFirestoreEvent('duel:response', { targetId, accepted });
  }

  public sendDuelPoint() {
    void this.emitFirestoreEvent('duel:point', {});
  }

  public sendAppleThrow(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    rainbow = false,
    isMatchThrow = false
  ) {
    const payload = {
      x: clampNum(x, -950, 950),
      y: clampNum(y, -90, 450),
      z: clampNum(z, -950, 950),
      vx: clampNum(vx, -100, 100),
      vy: clampNum(vy, -100, 100),
      vz: clampNum(vz, -100, 100),
      rainbow: Boolean(rainbow),
      isMatchThrow: Boolean(isMatchThrow),
    };
    if (!this.broadcastP2P('apple:throw', payload, true)) {
      void this.emitFirestoreEvent('apple:throw', payload);
    }
  }

  public sendManzanotasInvite(targetId: string) {
    void this.emitFirestoreEvent('manzanotas:invite', {}, targetId);
  }

  public sendManzanotasResponse(targetId: string, accepted: boolean) {
    void this.emitFirestoreEvent('manzanotas:response', { targetId, accepted });
  }

  public sendManzanotasHit(victimId: string) {
    void this.emitFirestoreEvent('manzanotas:hit', { victimId });
  }

  public sendManzanotasAction(kind: 'slash' | 'dodge', yaw: number) {
    const payload = { kind, yaw: normalizeYaw(yaw) };
    if (!this.broadcastP2P('manzanotas:action', payload, true)) {
      void this.emitFirestoreEvent('manzanotas:action', payload);
    }
  }

  public sendManzanotasStop() {
    void this.emitFirestoreEvent('manzanotas:stop', {});
  }

  public sendLavaInvite(targetId: string) {
    void this.emitFirestoreEvent('lava:invite', {}, targetId);
  }

  public sendLavaResponse(targetId: string, accepted: boolean) {
    void this.emitFirestoreEvent('lava:response', { targetId, accepted });
  }

  public sendLavaBurned() {
    void this.emitFirestoreEvent('lava:burned', {});
  }

  public sendLavaStop() {
    void this.emitFirestoreEvent('lava:stop', {});
  }

  public sendRopeInvite(targetId: string) {
    void this.emitFirestoreEvent('rope:invite', {}, targetId);
  }

  public sendRopeResponse(targetId: string, accepted: boolean) {
    void this.emitFirestoreEvent('rope:response', { targetId, accepted });
  }

  public sendRopeHit() {
    void this.emitFirestoreEvent('rope:hit', {});
  }

  public sendRopeStop() {
    void this.emitFirestoreEvent('rope:stop', {});
  }

  public sendRaceInvite(targetId: string) {
    void this.emitFirestoreEvent('race:invite', {}, targetId);
  }

  public sendRaceResponse(targetId: string, accepted: boolean) {
    void this.emitFirestoreEvent('race:response', { targetId, accepted });
  }

  public sendRaceKart(payload: {
    x: number;
    z: number;
    yaw: number;
    speed: number;
    turboTimer: number;
    spinTimer: number;
    lap: number;
    applesLeft: number;
  }) {
    const clean = {
      x: clampNum(payload.x, -950, 950),
      z: clampNum(payload.z, -950, 950),
      yaw: normalizeYaw(payload.yaw),
      speed: clampNum(payload.speed, -100, 150),
      turboTimer: clampNum(payload.turboTimer, 0, 20),
      spinTimer: clampNum(payload.spinTimer, 0, 20),
      lap: Math.max(1, Math.min(10, Math.round(payload.lap || 1))),
      applesLeft: Math.max(0, Math.min(10, Math.round(payload.applesLeft ?? 3))),
    };
    const p2pOk = this.broadcastP2P('race:kart', clean, false);
    if (!p2pOk) {
      const now = Date.now();
      if (now - this.lastRaceFirestoreWriteMs >= 320) {
        this.lastRaceFirestoreWriteMs = now;
        void this.emitFirestoreEvent('race:kart', clean);
      }
    }
  }

  public sendRaceApple(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number
  ) {
    const clean = {
      x: clampNum(x, -950, 950),
      y: clampNum(y, -90, 450),
      z: clampNum(z, -950, 950),
      vx: clampNum(vx, -120, 120),
      vy: clampNum(vy, -120, 120),
      vz: clampNum(vz, -120, 120),
    };
    if (!this.broadcastP2P('race:apple', clean, true)) {
      void this.emitFirestoreEvent('race:apple', clean);
    }
  }

  public sendRaceAppleHit(victimId: string) {
    void this.emitFirestoreEvent('race:apple_hit', {
      attackerId: this.selfId,
      attackerName: sanitizeName(this.joinPayload.name),
      victimId,
    });
  }

  public sendRaceLap(lap: number) {
    void this.emitFirestoreEvent('race:lap', { lap });
  }

  public sendRaceStop() {
    void this.emitFirestoreEvent('race:stop', {});
  }

  public sendRabbitInvite(targetId: string) {
    void this.emitFirestoreEvent('rabbit:invite', {}, targetId);
  }

  public sendRabbitResponse(targetId: string, accepted: boolean) {
    void this.emitFirestoreEvent('rabbit:response', { targetId, accepted });
  }

  public sendRabbitClaim(spotIndex: number) {
    void this.emitFirestoreEvent('rabbit:claim', { spotIndex });
  }

  public sendRabbitStop() {
    void this.emitFirestoreEvent('rabbit:stop', {});
  }

  public close() {
    if (this.closedByUser) return;
    this.closedByUser = true;
    this.stopLavaTimers();
    this.stopRopeTimers();
    this.stopRaceTimers();

    this.unsubRoom?.();
    this.unsubPlayers?.();
    this.unsubEvents?.();
    this.unsubRoom = null;
    this.unsubPlayers = null;
    this.unsubEvents = null;

    Array.from(this.peers.keys()).forEach((pid) => this.closePeer(pid));

    if (this.roomCode && this.selfId) {
      const code = this.roomCode;
      const uid = this.selfId;
      void deleteDoc(doc(db, 'rooms', code, 'players', uid)).catch(() => {});
      if (this.isHost) {
        void updateDoc(doc(db, 'rooms', code), {
          status: 'ended',
          isOpen: false,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } else if (this.participantUids.includes(uid)) {
        const remaining = this.participantUids.filter((id) => id !== uid);
        if (remaining.length >= 1) {
          void updateDoc(doc(db, 'rooms', code), {
            participantUids: remaining,
            playerCount: remaining.length,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
    }
  }
}
