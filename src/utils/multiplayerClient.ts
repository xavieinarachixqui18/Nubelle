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

export const FALLBACK_REMOTE_WS_URL =
  'wss://ais-pre-zhcgu4wcrchm27kpear43c-583892127829.us-west1.run.app/ws';

export function getDefaultWsUrl(): string {
  if (typeof window === 'undefined') return FALLBACK_REMOTE_WS_URL;
  const { protocol, host } = window.location;
  if (!host) return FALLBACK_REMOTE_WS_URL;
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

export class OnlineRoomClient {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private reconnectTimer = 0;
  private callbacks: OnlineClientCallbacks;
  private joinPayload: {
    createNewRoom?: boolean;
    code?: string;
    name: string;
    character: CharacterId;
    x: number;
    y: number;
    z: number;
    yaw: number;
    equipped: Record<string, boolean>;
  };
  private wsUrl: string;
  public selfId = '';
  public roomCode = '';
  private pollTimer = 0;
  private lastPlayerState: Omit<RemotePlayerState, 'id'> | null = null;

  constructor(
    wsUrl: string,
    joinPayload: OnlineRoomClient['joinPayload'],
    callbacks: OnlineClientCallbacks
  ) {
    this.wsUrl = wsUrl || getDefaultWsUrl();
    this.joinPayload = joinPayload;
    this.callbacks = callbacks;
    this.connect();
    this.startPollingFallback();
  }

  private startPollingFallback() {
    window.clearTimeout(this.pollTimer);
    this.pollTimer = window.setTimeout(async () => {
      if (this.closedByUser) return;
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        await this.pollSync(this.lastPlayerState);
      }
      this.startPollingFallback();
    }, 1200);
  }

  private async pollSync(st?: Omit<RemotePlayerState, 'id'> | null) {
    const apiBase = getApiBaseUrl(this.wsUrl);
    if (!apiBase) return;
    try {
      const payload = {
        code: this.roomCode || this.joinPayload.code || 'SOL1',
        clientId: this.selfId || undefined,
        name: this.joinPayload.name,
        character: this.joinPayload.character,
        ...(st || {
          x: this.joinPayload.x,
          y: this.joinPayload.y,
          z: this.joinPayload.z,
          yaw: this.joinPayload.yaw,
          isMoving: false,
          isSitting: false,
          isSliding: false,
          punchTimer: 0,
          equipped: this.joinPayload.equipped,
        }),
      };
      const res = await fetch(`${apiBase}/api/room/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          selfId: string;
          code: string;
          players: RemotePlayerState[];
          doors: Record<string, boolean>;
          broken: Record<string, boolean>;
          chalkboards: Record<string, number>;
        };
        if (!this.selfId) {
          this.selfId = data.selfId;
          this.roomCode = data.code;
          this.callbacks.onStatusChange?.('connected');
          this.callbacks.onInit?.({
            selfId: data.selfId,
            code: data.code,
            players: data.players || [],
            doors: data.doors || {},
            broken: data.broken || {},
            chalkboards: data.chalkboards || {},
          });
        } else if (Array.isArray(data.players)) {
          data.players.forEach((rp) => {
            this.callbacks.onPlayerState?.(rp);
          });
        }
      }
    } catch {
      // Ignore polling network failures
    }
  }

  private connect() {
    if (this.closedByUser) return;
    this.callbacks.onStatusChange?.('connecting');
    try {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (this.closedByUser) {
          ws.close();
          return;
        }
        this.callbacks.onStatusChange?.('connected');
        const useCreate = Boolean(this.joinPayload.createNewRoom && !this.roomCode);
        ws.send(
          JSON.stringify({
            type: useCreate ? 'room:create' : 'room:join',
            code: this.roomCode || (useCreate ? '' : this.joinPayload.code || 'SOL1'),
            name: this.joinPayload.name,
            character: this.joinPayload.character,
            x: this.joinPayload.x,
            y: this.joinPayload.y,
            z: this.joinPayload.z,
            yaw: this.joinPayload.yaw,
            equipped: this.joinPayload.equipped,
          })
        );
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        const type = String(msg.type || '');
        if (type === 'room:init') {
          this.selfId = String(msg.selfId || '');
          this.roomCode = String(msg.code || 'SOL1');
          this.callbacks.onInit?.({
            selfId: this.selfId,
            code: this.roomCode,
            players: Array.isArray(msg.players)
              ? (msg.players as RemotePlayerState[])
              : [],
            doors: (msg.doors as Record<string, boolean>) || {},
            broken: (msg.broken as Record<string, boolean>) || {},
            chalkboards: (msg.chalkboards as Record<string, number>) || {},
          });
        } else if (type === 'player:joined' && msg.player) {
          this.callbacks.onPlayerJoined?.(msg.player as RemotePlayerState);
        } else if (type === 'player:state' && msg.player) {
          this.callbacks.onPlayerState?.(msg.player as RemotePlayerState);
        } else if (type === 'player:left' && msg.id) {
          this.callbacks.onPlayerLeft?.(String(msg.id));
        } else if (type === 'world:door' && msg.id) {
          this.callbacks.onWorldDoor?.(String(msg.id), Boolean(msg.isOpen));
        } else if (type === 'world:chalkboard' && msg.id) {
          this.callbacks.onWorldChalkboard?.(
            String(msg.id),
            Number(msg.chalkIndex || 0)
          );
        } else if (type === 'world:break' && msg.id) {
          this.callbacks.onWorldBreak?.(String(msg.id), Boolean(msg.destroyed));
        } else if (type === 'world:repair') {
          this.callbacks.onWorldRepair?.();
        } else if (type === 'player:hit' && msg.fromId) {
          this.callbacks.onPlayerHit?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
            knockX: Number(msg.knockX || 0),
            knockZ: Number(msg.knockZ || 0),
          });
        } else if (type === 'player:punched' && msg.targetId) {
          this.callbacks.onPlayerPunched?.({
            fromId: String(msg.fromId || ''),
            targetId: String(msg.targetId),
            x: Number(msg.x || 0),
            z: Number(msg.z || 0),
          });
        } else if (type === 'chat:msg' && msg.text) {
          this.callbacks.onChatMsg?.({
            id: String(msg.id || ''),
            name: String(msg.name || 'Jugador'),
            text: String(msg.text),
          });
        } else if (type === 'duel:invite' && msg.fromId) {
          this.callbacks.onDuelInvite?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'duel:start') {
          this.callbacks.onDuelStart?.({
            challengerId: String(msg.challengerId || ''),
            challengerName: String(msg.challengerName || 'Jugador'),
            opponentId: String(msg.opponentId || ''),
            opponentName: String(msg.opponentName || 'Jugador'),
            durationSec: Number(msg.durationSec || 45),
          });
        } else if (type === 'duel:declined' && msg.fromId) {
          this.callbacks.onDuelDeclined?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'duel:point' && msg.fromId) {
          this.callbacks.onDuelPoint?.({ fromId: String(msg.fromId) });
        } else if (type === 'apple:throw' && msg.fromId) {
          this.callbacks.onAppleThrow?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
            x: Number(msg.x || 0),
            y: Number(msg.y || 1.2),
            z: Number(msg.z || 0),
            vx: Number(msg.vx || 0),
            vy: Number(msg.vy || 5),
            vz: Number(msg.vz || 0),
            rainbow: Boolean(msg.rainbow),
            isMatchThrow: Boolean(msg.isMatchThrow),
          });
        } else if (type === 'manzanotas:invite' && msg.fromId) {
          this.callbacks.onManzanotasInvite?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'manzanotas:start') {
          this.callbacks.onManzanotasStart?.({
            challengerId: String(msg.challengerId || ''),
            challengerName: String(msg.challengerName || 'Jugador'),
            opponentId: String(msg.opponentId || ''),
            opponentName: String(msg.opponentName || 'Jugador'),
            targetScore: Number(msg.targetScore || 10),
            scores: (msg.scores as Record<string, number>) || {},
          });
        } else if (type === 'manzanotas:declined' && msg.fromId) {
          this.callbacks.onManzanotasDeclined?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'manzanotas:score') {
          this.callbacks.onManzanotasScore?.({
            scorerId: String(msg.scorerId || ''),
            scorerName: String(msg.scorerName || 'Jugador'),
            victimId: String(msg.victimId || ''),
            scores: (msg.scores as Record<string, number>) || {},
          });
        } else if (type === 'manzanotas:win') {
          this.callbacks.onManzanotasWin?.({
            winnerId: String(msg.winnerId || ''),
            winnerName: String(msg.winnerName || 'Jugador'),
            scores: (msg.scores as Record<string, number>) || {},
          });
        } else if (type === 'manzanotas:action' && msg.fromId) {
          this.callbacks.onManzanotasAction?.({
            fromId: String(msg.fromId),
            kind: msg.kind === 'dodge' ? 'dodge' : 'slash',
            yaw: Number(msg.yaw || 0),
          });
        } else if (type === 'manzanotas:ended') {
          this.callbacks.onManzanotasEnded?.({
            byName: String(msg.byName || 'Jugador'),
          });
        } else if (type === 'lava:invite' && msg.fromId) {
          this.callbacks.onLavaInvite?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'lava:start') {
          this.callbacks.onLavaStart?.({
            challengerId: String(msg.challengerId || ''),
            challengerName: String(msg.challengerName || 'Jugador'),
            opponentId: String(msg.opponentId || ''),
            opponentName: String(msg.opponentName || 'Jugador'),
            countdownSec: Number(msg.countdownSec || 3),
          });
        } else if (type === 'lava:declined' && msg.fromId) {
          this.callbacks.onLavaDeclined?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'lava:phase') {
          this.callbacks.onLavaPhase?.({
            phase: msg.phase === 'lava' ? 'lava' : 'seek',
            round: Number(msg.round || 1),
            boardColors: Array.isArray(msg.boardColors)
              ? msg.boardColors.map((n) => Number(n))
              : [],
            targetColor: Number(msg.targetColor ?? 0),
            durationMs: Number(msg.durationMs || 5000),
          });
        } else if (type === 'lava:win') {
          this.callbacks.onLavaWin?.({
            loserId: String(msg.loserId || ''),
            loserName: String(msg.loserName || 'Jugador'),
            winnerId: String(msg.winnerId || ''),
            winnerName: String(msg.winnerName || 'Jugador'),
            round: Number(msg.round || 1),
          });
        } else if (type === 'lava:ended') {
          this.callbacks.onLavaEnded?.({
            byName: String(msg.byName || 'Jugador'),
          });
        } else if (type === 'rope:invite' && msg.fromId) {
          this.callbacks.onRopeInvite?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'rope:start') {
          this.callbacks.onRopeStart?.({
            challengerId: String(msg.challengerId || ''),
            challengerName: String(msg.challengerName || 'Jugador'),
            opponentId: String(msg.opponentId || ''),
            opponentName: String(msg.opponentName || 'Jugador'),
            countdownSec: Number(msg.countdownSec || 3),
          });
        } else if (type === 'rope:declined' && msg.fromId) {
          this.callbacks.onRopeDeclined?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'rope:go') {
          this.callbacks.onRopeGo?.({
            level: Number(msg.level || 1),
            radPerSec: Number(msg.radPerSec || 3.1),
          });
        } else if (type === 'rope:speed') {
          this.callbacks.onRopeSpeed?.({
            level: Number(msg.level || 1),
            radPerSec: Number(msg.radPerSec || 3.75),
          });
        } else if (type === 'rope:win') {
          this.callbacks.onRopeWin?.({
            loserId: String(msg.loserId || ''),
            loserName: String(msg.loserName || 'Jugador'),
            winnerId: String(msg.winnerId || ''),
            winnerName: String(msg.winnerName || 'Jugador'),
            level: Number(msg.level || 1),
            survivedSec: Number(msg.survivedSec || 0),
          });
        } else if (type === 'rope:ended') {
          this.callbacks.onRopeEnded?.({
            byName: String(msg.byName || 'Jugador'),
          });
        } else if (type === 'race:invite' && msg.fromId) {
          this.callbacks.onRaceInvite?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'race:start') {
          this.callbacks.onRaceStart?.({
            challengerId: String(msg.challengerId || ''),
            challengerName: String(msg.challengerName || 'Jugador'),
            opponentId: String(msg.opponentId || ''),
            opponentName: String(msg.opponentName || 'Jugador'),
            countdownSec: Number(msg.countdownSec || 3),
            targetLaps: Number(msg.targetLaps || 3),
          });
        } else if (type === 'race:declined' && msg.fromId) {
          this.callbacks.onRaceDeclined?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'race:go') {
          this.callbacks.onRaceGo?.();
        } else if (type === 'race:kart' && msg.fromId) {
          this.callbacks.onRaceKart?.({
            fromId: String(msg.fromId),
            x: Number(msg.x || 0),
            z: Number(msg.z || 0),
            yaw: Number(msg.yaw || 0),
            speed: Number(msg.speed || 0),
            turboTimer: Number(msg.turboTimer || 0),
            spinTimer: Number(msg.spinTimer || 0),
            lap: Number(msg.lap || 1),
            applesLeft: Number(msg.applesLeft ?? 3),
          });
        } else if (type === 'race:apple' && msg.fromId) {
          this.callbacks.onRaceApple?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
            x: Number(msg.x || 0),
            y: Number(msg.y || 1),
            z: Number(msg.z || 0),
            vx: Number(msg.vx || 0),
            vy: Number(msg.vy || 4),
            vz: Number(msg.vz || 0),
          });
        } else if (type === 'race:apple_hit') {
          this.callbacks.onRaceAppleHit?.({
            attackerId: String(msg.attackerId || ''),
            attackerName: String(msg.attackerName || 'Jugador'),
            victimId: String(msg.victimId || ''),
          });
        } else if (type === 'race:lap') {
          this.callbacks.onRaceLap?.({
            playerId: String(msg.playerId || ''),
            playerName: String(msg.playerName || 'Jugador'),
            lap: Number(msg.lap || 1),
            laps: (msg.laps as Record<string, number>) || {},
          });
        } else if (type === 'race:win') {
          this.callbacks.onRaceWin?.({
            winnerId: String(msg.winnerId || ''),
            winnerName: String(msg.winnerName || 'Jugador'),
            laps: (msg.laps as Record<string, number>) || {},
          });
        } else if (type === 'race:ended') {
          this.callbacks.onRaceEnded?.({
            byName: String(msg.byName || 'Jugador'),
          });
        } else if (type === 'rabbit:invite' && msg.fromId) {
          this.callbacks.onRabbitInvite?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'rabbit:start') {
          this.callbacks.onRabbitStart?.({
            challengerId: String(msg.challengerId || ''),
            challengerName: String(msg.challengerName || 'Jugador'),
            opponentId: String(msg.opponentId || ''),
            opponentName: String(msg.opponentName || 'Jugador'),
            targetScore: Number(msg.targetScore || 3),
            scores: (msg.scores as Record<string, number>) || {},
            spotIndex: Number(msg.spotIndex || 0),
          });
        } else if (type === 'rabbit:declined' && msg.fromId) {
          this.callbacks.onRabbitDeclined?.({
            fromId: String(msg.fromId),
            fromName: String(msg.fromName || 'Jugador'),
          });
        } else if (type === 'rabbit:point') {
          this.callbacks.onRabbitPoint?.({
            finderId: String(msg.finderId || ''),
            finderName: String(msg.finderName || 'Jugador'),
            scores: (msg.scores as Record<string, number>) || {},
            nextSpotIndex: Number(msg.nextSpotIndex || 0),
          });
        } else if (type === 'rabbit:win') {
          this.callbacks.onRabbitWin?.({
            winnerId: String(msg.winnerId || ''),
            winnerName: String(msg.winnerName || 'Jugador'),
            scores: (msg.scores as Record<string, number>) || {},
          });
        } else if (type === 'rabbit:ended') {
          this.callbacks.onRabbitEnded?.({
            byName: String(msg.byName || 'Jugador'),
          });
        }
      };

      ws.onerror = () => {
        this.callbacks.onStatusChange?.('error');
      };

      ws.onclose = () => {
        if (this.closedByUser) return;
        this.callbacks.onStatusChange?.('disconnected');
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
          this.connect();
        }, 2500);
      };
    } catch {
      this.callbacks.onStatusChange?.('error');
    }
  }

  private send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public sendPlayerUpdate(state: Omit<RemotePlayerState, 'id'>) {
    this.lastPlayerState = state;
    this.send({ type: 'player:update', ...state });
  }

  public sendDoor(id: string, isOpen: boolean) {
    this.send({ type: 'world:door', id, isOpen });
  }

  public sendChalkboard(id: string, chalkIndex: number) {
    this.send({ type: 'world:chalkboard', id, chalkIndex });
  }

  public sendBreak(id: string, destroyed: boolean) {
    this.send({ type: 'world:break', id, destroyed });
  }

  public sendRepair() {
    this.send({ type: 'world:repair' });
  }

  public sendHitPlayer(targetId: string, knockX: number, knockZ: number) {
    this.send({ type: 'player:hit', targetId, knockX, knockZ });
  }

  public sendChat(text: string) {
    this.send({ type: 'chat:send', text });
  }

  public sendDuelInvite(targetId: string) {
    this.send({ type: 'duel:invite', targetId });
  }

  public sendDuelResponse(targetId: string, accepted: boolean) {
    this.send({ type: 'duel:response', targetId, accepted });
  }

  public sendDuelPoint() {
    this.send({ type: 'duel:point' });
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
    this.send({ type: 'apple:throw', x, y, z, vx, vy, vz, rainbow, isMatchThrow });
  }

  public sendManzanotasInvite(targetId: string) {
    this.send({ type: 'manzanotas:invite', targetId });
  }

  public sendManzanotasResponse(targetId: string, accepted: boolean) {
    this.send({ type: 'manzanotas:response', targetId, accepted });
  }

  public sendManzanotasHit(victimId: string) {
    this.send({ type: 'manzanotas:hit', victimId });
  }

  public sendManzanotasAction(kind: 'slash' | 'dodge', yaw: number) {
    this.send({ type: 'manzanotas:action', kind, yaw });
  }

  public sendManzanotasStop() {
    this.send({ type: 'manzanotas:stop' });
  }

  public sendLavaInvite(targetId: string) {
    this.send({ type: 'lava:invite', targetId });
  }

  public sendLavaResponse(targetId: string, accepted: boolean) {
    this.send({ type: 'lava:response', targetId, accepted });
  }

  public sendLavaBurned() {
    this.send({ type: 'lava:burned' });
  }

  public sendLavaStop() {
    this.send({ type: 'lava:stop' });
  }

  public sendRopeInvite(targetId: string) {
    this.send({ type: 'rope:invite', targetId });
  }

  public sendRopeResponse(targetId: string, accepted: boolean) {
    this.send({ type: 'rope:response', targetId, accepted });
  }

  public sendRopeHit() {
    this.send({ type: 'rope:hit' });
  }

  public sendRopeStop() {
    this.send({ type: 'rope:stop' });
  }

  public sendRaceInvite(targetId: string) {
    this.send({ type: 'race:invite', targetId });
  }

  public sendRaceResponse(targetId: string, accepted: boolean) {
    this.send({ type: 'race:response', targetId, accepted });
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
    this.send({ type: 'race:kart', ...payload });
  }

  public sendRaceApple(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number
  ) {
    this.send({ type: 'race:apple', x, y, z, vx, vy, vz });
  }

  public sendRaceAppleHit(victimId: string) {
    this.send({ type: 'race:apple_hit', victimId });
  }

  public sendRaceLap(lap: number) {
    this.send({ type: 'race:lap', lap });
  }

  public sendRaceStop() {
    this.send({ type: 'race:stop' });
  }

  public sendRabbitInvite(targetId: string) {
    this.send({ type: 'rabbit:invite', targetId });
  }

  public sendRabbitResponse(targetId: string, accepted: boolean) {
    this.send({ type: 'rabbit:response', targetId, accepted });
  }

  public sendRabbitClaim(spotIndex: number) {
    this.send({ type: 'rabbit:claim', spotIndex });
  }

  public sendRabbitStop() {
    this.send({ type: 'rabbit:stop' });
  }

  public close() {
    this.closedByUser = true;
    window.clearTimeout(this.reconnectTimer);
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
  }
}
