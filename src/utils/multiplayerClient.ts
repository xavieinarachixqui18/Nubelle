import { normalizeCharacterId, type CharacterId } from '../three/buildBlackDogModel';
import { normalizeTurnoColorMode } from '../three/buildTurnoManModel';
import {
  generateRandomTrackSequence,
  type KartTrackChoice,
  type KartTrackTheme,
} from '../three/buildKartTrack';
import { LOBBY_TOPIC_PREFIX, MqttWsClient } from './mqttWsClient';

export type MultiplayerMode = 'solo' | 'local' | 'online';
export type MultiplayerGameId =
  | 'free'
  | 'window_duel'
  | 'manzanotas'
  | 'floor_lava'
  | 'jump_rope'
  | 'kart_race'
  | 'find_rabbit'
  | 'mini_scream'
  | 'tag'
  | 'parkour'
  | 'tomato_soccer'
  | 'equilibrion'
  | 'street_fight';

export interface GameSessionConfig {
  mode: MultiplayerMode;
  gameMode?: MultiplayerGameId;
  kartTrackTheme?: KartTrackChoice;
  p1Name: string;
  p1Character: CharacterId;
  p1TurnoColor?: string;
  p2Name: string;
  p2Character: CharacterId;
  p2TurnoColor?: string;
  roomCode: string;
  createNewRoom?: boolean;
  serverUrl?: string;
  screamRoleChoice?: 'choose_self' | 'choose_other' | 'roulette';
}

export const DEFAULT_GAME_SESSION: GameSessionConfig = {
  mode: 'solo',
  gameMode: 'free',
  p1Name: 'Inara',
  p1Character: 'inara',
  p2Name: 'Perrito',
  p2Character: 'perrito',
  roomCode: 'SOL1',
};

export type EmoteId =
  | 'saludo'
  | 'adios'
  | 'six_seven'
  | 'baile_feliz'
  | 'burla'
  | 'sigueme'
  | 'te_ganare';

const VALID_EMOTES = new Set<string>([
  'saludo',
  'adios',
  'six_seven',
  'baile_feliz',
  'burla',
  'sigueme',
  'te_ganare',
]);

export function sanitizeEmoteId(raw: unknown): EmoteId | '' {
  if (typeof raw === 'string' && VALID_EMOTES.has(raw)) {
    return raw as EmoteId;
  }
  return '';
}

export interface RemotePlayerState {
  id: string;
  name: string;
  character: CharacterId;
  turnoColor?: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  isMoving: boolean;
  isSitting: boolean;
  isSliding: boolean;
  isLying?: boolean;
  isSleeping?: boolean;
  punchTimer: number;
  emote?: EmoteId | '';
  emoteSeq?: number;
  equipped: Record<string, boolean>;
  isDwarf?: boolean;
  isSheep?: boolean;
  carryingId?: string;
  carriedById?: string;
}

export type OnlineStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface VoiceChatState {
  enabled: boolean;
  connecting: boolean;
  muted: boolean;
  deafened: boolean;
  connectedPeers: number;
  speakingPeers: string[];
  error: string | null;
}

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
  onVoiceState?: (state: VoiceChatState) => void;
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
  onLobbyReady?: (payload: { playerId: string; ready: boolean }) => void;
  onLobbyCountdown?: (payload: { seconds: number }) => void;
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
  onDuelAction?: (payload: {
    fromId: string;
    fromName: string;
    kind: 'break' | 'stinky_throw' | 'stinky_hit' | 'pet_dog' | 'arrested' | 'weapon';
    winIndex?: number;
    weapon?: string;
    targetId?: string;
    x?: number;
    y?: number;
    z?: number;
    vx?: number;
    vy?: number;
    vz?: number;
  }) => void;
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
  onEquilibrionInvite?: (payload: { fromId: string; fromName: string }) => void;
  onEquilibrionDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onEquilibrionStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    participantIds: string[];
    participantNames: Record<string, string>;
    countdownSec: number;
  }) => void;
  onEquilibrionGo?: () => void;
  onEquilibrionProgress?: (payload: {
    playerId: string;
    playerName: string;
    progressPct: number;
    falls: number;
    left?: boolean;
  }) => void;
  onEquilibrionWin?: (payload: {
    winnerId: string;
    winnerName: string;
    falls: number;
    standings: Array<{ id: string; name: string; progressPct: number; falls: number }>;
  }) => void;
  onEquilibrionEnded?: (payload: { byName: string }) => void;
  onFightInvite?: (payload: { fromId: string; fromName: string; stage: string }) => void;
  onFightDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onFightStart?: (payload: {
    challengerId: string;
    challengerName: string;
    challengerChar: CharacterId;
    opponentId: string;
    opponentName: string;
    opponentChar: CharacterId;
    stage: string;
  }) => void;
  onFightState?: (payload: { fromId: string; state: Record<string, unknown> }) => void;
  onFightAction?: (payload: { fromId: string; action: Record<string, unknown> }) => void;
  onFightEnded?: (payload: { byName: string }) => void;
  onCorreMamaInvite?: (payload: { fromId: string; fromName: string }) => void;
  onCorreMamaStart?: (payload: { hostId: string; hostName: string }) => void;
  onCorreMamaState?: (payload: {
    fromId: string;
    fromName: string;
    character?: CharacterId;
    progress: number;
    y: number;
    hp: number;
    ducking: boolean;
    boosted: boolean;
    botCount?: 0 | 1 | 2;
    botCountUpdatedAt?: number;
    floor?: 1 | 2;
  }) => void;
  onCorreMamaWin?: (payload: { winnerName: string }) => void;
  onCorreMamaEnded?: (payload: { byId: string; byName: string }) => void;
  onChairsInvite?: (payload: { fromId: string; fromName: string }) => void;
  onChairsStart?: (payload: {
    matchId: string;
    hostId: string;
    hostName: string;
    botCount: number;
    orbitDir: 1 | -1;
    musicDurationSec: number;
  }) => void;
  onChairsState?: (payload: {
    fromId: string;
    fromName: string;
    matchId: string;
    character?: CharacterId;
    equipped?: Record<string, boolean>;
    x: number;
    y: number;
    z: number;
    yaw: number;
    seatedChairIdx: number;
    isHostSnapshot?: boolean;
    phase?: 'countdown' | 'music' | 'scramble' | 'round_result' | 'finished';
    round?: number;
    chairsLeft?: number;
    orbitDir?: 1 | -1;
    orbitRadius?: number;
    phaseTimer?: number;
    bannerText?: string;
    winnerName?: string;
    winnerId?: string;
    eliminatedIds?: string[];
    chairClaims?: Record<string, string>;
    botStates?: Array<{
      id: string;
      name: string;
      character: CharacterId;
      x: number;
      y: number;
      z: number;
      yaw: number;
      seatedChairIdx: number;
      eliminated: boolean;
    }>;
  }) => void;
  onChairsClaim?: (payload: {
    matchId: string;
    playerId: string;
    chairIdx: number;
    ts: number;
  }) => void;
  onChairsEnded?: (payload: { byId: string; byName: string; matchId: string }) => void;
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
    phase: 'white' | 'seek' | 'lava';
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
  onRopeRound?: (payload: {
    finishedRound: number;
    nextRound: number;
    loserId: string;
    loserName: string;
    winnerId: string;
    winnerName: string;
    level: number;
    survivedSec: number;
    scores?: Record<string, number>;
  }) => void;
  onRopeWin?: (payload: {
    loserId: string;
    loserName: string;
    winnerId: string;
    winnerName: string;
    level: number;
    survivedSec: number;
    scores?: Record<string, number>;
    totalRounds?: number;
  }) => void;
  onRopeEnded?: (payload: { byName: string }) => void;
  onPlayerSlap?: (payload: {
    fromId: string;
    fromName: string;
    targetId: string;
    dirX: number;
    dirZ: number;
  }) => void;
  onParkLobbyUpdate?: (payload: {
    fromId: string;
    fromName: string;
    character: CharacterId;
    seatIndex: number;
    ready: boolean;
    selectedGame: MultiplayerGameId;
    botCount: number;
  }) => void;
  onParkLaunch?: (payload: {
    fromId: string;
    fromName: string;
    selectedGame: MultiplayerGameId;
    botCount: number;
    participants: string[];
  }) => void;
  onRaceInvite?: (payload: {
    fromId: string;
    fromName: string;
    trackTheme?: KartTrackChoice;
  }) => void;
  onRaceStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    participantIds?: string[];
    participantNames?: Record<string, string>;
    countdownSec: number;
    targetLaps: number;
    trackTheme?: KartTrackTheme;
    trackSequence?: KartTrackTheme[];
    seriesIndex?: number;
    totalTracks?: number;
    seriesWins?: Record<string, number>;
    seriesHistory?: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
  }) => void;
  onRaceNextTrack?: (payload: {
    trackWinnerId: string;
    trackWinnerName: string;
    finishedTrack: KartTrackTheme;
    nextTrackTheme: KartTrackTheme;
    seriesIndex: number;
    totalTracks: number;
    seriesWins: Record<string, number>;
    seriesHistory: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
    countdownSec: number;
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
    shieldTimer?: number;
    shieldsLeft?: number;
    hasGiantPurple?: boolean;
    missileTimer?: number;
    hasRottenTomato?: boolean;
    hasMissileTomato?: boolean;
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
    isGiantPurple?: boolean;
  }) => void;
  onRaceAppleHit?: (payload: {
    attackerId: string;
    attackerName: string;
    victimId: string;
  }) => void;
  onRaceRottenDrop?: (payload: {
    hazardId: string;
    ownerId: string;
    ownerName: string;
    x: number;
    z: number;
  }) => void;
  onRaceRottenClear?: (payload: { hazardId: string }) => void;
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
    seriesWins?: Record<string, number>;
    seriesHistory?: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
    isGrandPrixCup?: boolean;
    totalTracks?: number;
    participantNames?: Record<string, string>;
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
  onMiniInvite?: (payload: {
    fromId: string;
    fromName: string;
    screamRoleChoice?: 'choose_self' | 'choose_other' | 'roulette';
    screamPlayerId?: string;
  }) => void;
  onMiniStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    countdownSec: number;
    stomps: Record<string, number>;
    screamPlayerId?: string;
    roleMode?: 'choose' | 'roulette';
    screamHp?: number;
  }) => void;
  onMiniDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onMiniState?: (payload: {
    gx: number;
    gz: number;
    gyaw: number;
    footTier: number;
    moving: boolean;
    screamHp?: number;
  }) => void;
  onMiniDamage?: (payload: {
    damage: number;
    screamHp: number;
    byId: string;
    byName: string;
  }) => void;
  onMiniMaskThrow?: (payload: {
    sx: number;
    sz: number;
    tx: number;
    tz: number;
  }) => void;
  onMiniStomp?: (payload: {
    victimId: string;
    victimName: string;
    sx: number;
    sz: number;
    stomps: Record<string, number>;
  }) => void;
  onMiniWin?: (payload: {
    loserId: string;
    loserName: string;
    winnerId: string;
    winnerName: string;
    stomps: Record<string, number>;
    reason?: 'hp_zero' | 'stomps';
  }) => void;
  onMiniEnded?: (payload: { byName: string }) => void;
  onTagInvite?: (payload: { fromId: string; fromName: string }) => void;
  onTagDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onTagStart?: (payload: {
    challengerId: string;
    challengerName: string;
    opponentId: string;
    opponentName: string;
    itPlayerId: string;
    durationSec: number;
  }) => void;
  onTagSwap?: (payload: {
    itPlayerId: string;
    itName: string;
    taggerId: string;
    taggerName: string;
  }) => void;
  onTagDash?: (payload: { fromId: string }) => void;
  onTagHandPull?: (payload: {
    fromId: string;
    fromName: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
    tx: number;
    tz: number;
  }) => void;
  onTagHandHit?: (payload: {
    victimId: string;
    fromId: string;
    fromName: string;
    pullX: number;
    pullZ: number;
  }) => void;
  onSheepCast?: (payload: {
    targetId: string;
    fromId: string;
    fromName: string;
    durationSec: number;
  }) => void;
  onTagWin?: (payload: {
    winnerId: string;
    winnerName: string;
    loserId: string;
    loserName: string;
  }) => void;
  onTagEnded?: (payload: { byName: string }) => void;
  onSoccerInvite?: (payload: { fromId: string; fromName: string }) => void;
  onSoccerDeclined?: (payload: { fromId: string; fromName: string }) => void;
  onSoccerStart?: (payload: {
    teamAIds: string[];
    teamBIds: string[];
    names: Record<string, string>;
    scoreA: number;
    scoreB: number;
    targetGoals: number;
  }) => void;
  onSoccerBall?: (payload: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    ownerId: string;
    ultimateShot: boolean;
  }) => void;
  onSoccerBotState?: (payload: {
    bots: Array<{
      id: string;
      team: 'A' | 'B';
      x: number;
      z: number;
      yaw: number;
      moving: boolean;
      sprint: boolean;
    }>;
  }) => void;
  onSoccerGoal?: (payload: {
    team: 'A' | 'B';
    scorerName: string;
    scoreA: number;
    scoreB: number;
    ultimateA: boolean;
    ultimateB: boolean;
  }) => void;
  onSoccerWin?: (payload: {
    winnerTeam: 'A' | 'B';
    scoreA: number;
    scoreB: number;
  }) => void;
  onSoccerEnded?: (payload: { byName: string }) => void;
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

function sanitizeEquipped(
  eq: Record<string, boolean> | undefined
): Record<string, boolean> {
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
  ignoreOffer: boolean;
  pendingRenegotiate: boolean;
  audioSenders: RTCRtpSender[];
  remoteStream: MediaStream | null;
  remoteAudio: HTMLAudioElement | null;
  fallbackAudioSource: MediaStreamAudioSourceNode | null;
  fallbackAudioGain: GainNode | null;
  needsAudioUnlock: boolean;
  audioConnected: boolean;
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
    turnoColor?: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
    equipped: Record<string, boolean>;
  };

  public selfId: string;
  public roomCode: string;
  private hostUid = '';
  private isHost: boolean;
  private seqCounter = 1;
  private initialized = false;

  private mqtt: MqttWsClient | null = null;
  private eventsTopic = '';
  private posPrefix = '';
  private lobbyTopic = '';

  private knownPlayers = new Map<string, RemotePlayerState>();
  private lastSeenByPeer = new Map<string, number>();
  private seenEvents = new Set<string>();
  private peers = new Map<string, PeerConnectionEntry>();

  private lastSelfState: Omit<RemotePlayerState, 'id'>;
  private lastMqttPosSentMs = 0;
  private lastP2pPosSentMs = 0;
  private lastMqttRaceSentMs = 0;
  private lastSittingFlag = false;
  private lastSlidingFlag = false;
  private lastCharacter: CharacterId = 'nubelle';
  private lastDwarfFlag = false;
  private lastSheepFlag = false;
  private lastCarryingId = '';
  private lastCarriedById = '';
  private lastPunchActive = false;
  private lastSentX = NaN;
  private lastSentY = NaN;
  private lastSentZ = NaN;
  private lastSentYaw = NaN;

  private lobbyHeartbeatTimer = 0;
  private helloRetryTimer = 0;
  private prunePeersTimer = 0;

  private currentDoors: Record<string, boolean> = {};
  private currentBroken: Record<string, boolean> = {};
  private currentChalkboards: Record<string, number> = {};
  private readyByPlayer = new Map<string, boolean>();
  private lastLyingFlag = false;
  private lastSleepingFlag = false;
  private lastEmoteSeqSent = 0;

  // WebRTC Voice Chat state
  private localAudioStream: MediaStream | null = null;
  private voiceEnabled = false;
  private voiceConnecting = false;
  private voiceMuted = false;
  private voiceDeafened = false;
  private voiceError: string | null = null;
  private audioCtx: AudioContext | null = null;
  private selfAnalyser: AnalyserNode | null = null;
  private selfSource: MediaStreamAudioSourceNode | null = null;
  private selfMeterData: Uint8Array<ArrayBuffer> | null = null;
  private peerAnalysers = new Map<
    string,
    {
      analyser: AnalyserNode;
      source: MediaStreamAudioSourceNode;
      data: Uint8Array<ArrayBuffer>;
    }
  >();
  private voiceMeterTimer = 0;
  private speakingPeersSet = new Set<string>();
  private gestureListenersAttached = false;
  private handleGestureUnlock = () => {
    this.unlockAllAudio();
  };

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
    phase: 'countdown' | 'white' | 'seek' | 'lava';
    boardColors: number[];
    targetColor: number;
    participants: string[];
    names: Record<string, string>;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;

  private ropeMatch: {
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
  } | null = null;

  private raceMatch: {
    active: boolean;
    phase: 'countdown' | 'racing';
    targetLaps: number;
    trackTheme: KartTrackTheme;
    trackSequence: KartTrackTheme[];
    seriesIndex: number;
    totalTracks: number;
    seriesWins: Record<string, number>;
    seriesHistory: Array<{
      track: KartTrackTheme;
      winnerId: string;
      winnerName: string;
    }>;
    participants: string[];
    names: Record<string, string>;
    laps: Record<string, number>;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;

  private equilibrionMatch: {
    active: boolean;
    phase: 'countdown' | 'playing';
    participants: string[];
    names: Record<string, string>;
    progress: Record<string, number>;
    falls: Record<string, number>;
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

  private miniMatch: {
    active: boolean;
    phase: 'countdown' | 'playing';
    footTier: number;
    participants: string[];
    names: Record<string, string>;
    stomps: Record<string, number>;
    screamPlayerId: string;
    screamHp: number;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;
  private lastMqttMiniSentMs = 0;

  private tagMatch: {
    active: boolean;
    participants: string[];
    names: Record<string, string>;
    itPlayerId: string;
    timer: ReturnType<typeof setTimeout> | null;
  } | null = null;

  private soccerMatch: {
    active: boolean;
    teamAIds: string[];
    teamBIds: string[];
    names: Record<string, string>;
    scoreA: number;
    scoreB: number;
    targetGoals: number;
  } | null = null;
  private lastMqttSoccerSentMs = 0;

  constructor(
    _wsUrl: string,
    joinPayload: OnlineRoomClient['joinPayload'],
    callbacks: OnlineClientCallbacks
  ) {
    this.joinPayload = joinPayload;
    this.callbacks = callbacks;
    this.selfId = `p-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;

    const useCreate = Boolean(joinPayload.createNewRoom);
    this.roomCode =
      useCreate && !joinPayload.code
        ? generateRoomCode()
        : sanitizeCode(joinPayload.code);
    this.isHost = useCreate;
    this.hostUid = useCreate ? this.selfId : '';

    this.eventsTopic = `pixelheart/v2/rooms/${this.roomCode}/events`;
    this.posPrefix = `pixelheart/v2/rooms/${this.roomCode}/pos/`;
    this.lobbyTopic = `${LOBBY_TOPIC_PREFIX}${this.roomCode}`;

    this.lastCharacter = normalizeCharacterId(joinPayload.character);
    this.lastSelfState = {
      name: sanitizeName(joinPayload.name),
      character: normalizeCharacterId(joinPayload.character),
      turnoColor: normalizeTurnoColorMode(joinPayload.turnoColor),
      x: clampNum(joinPayload.x, -950, 950),
      y: clampNum(joinPayload.y, -90, 450),
      z: clampNum(joinPayload.z, -950, 950),
      yaw: normalizeYaw(joinPayload.yaw),
      isMoving: false,
      isSitting: false,
      isSliding: false,
      isLying: false,
      isSleeping: false,
      punchTimer: 0,
      emote: '',
      emoteSeq: 0,
      equipped: sanitizeEquipped(joinPayload.equipped),
    };

    this.attachAudioUnlockListeners();
    this.connect();
  }

  private attachAudioUnlockListeners() {
    if (this.gestureListenersAttached || typeof window === 'undefined') return;
    this.gestureListenersAttached = true;
    window.addEventListener('pointerdown', this.handleGestureUnlock, {
      passive: true,
    });
    window.addEventListener('touchstart', this.handleGestureUnlock, {
      passive: true,
    });
    window.addEventListener('keydown', this.handleGestureUnlock, {
      passive: true,
    });
  }

  private detachAudioUnlockListeners() {
    if (!this.gestureListenersAttached || typeof window === 'undefined') return;
    this.gestureListenersAttached = false;
    window.removeEventListener('pointerdown', this.handleGestureUnlock);
    window.removeEventListener('touchstart', this.handleGestureUnlock);
    window.removeEventListener('keydown', this.handleGestureUnlock);
  }

  private connect() {
    if (this.closedByUser) return;
    this.callbacks.onStatusChange?.('connecting');

    this.mqtt = new MqttWsClient({
      onStatus: (ok) => {
        if (this.closedByUser) return;
        this.callbacks.onStatusChange?.(ok ? 'connected' : 'disconnected');
      },
      onConnect: () => {
        if (this.closedByUser) return;
        this.callbacks.onStatusChange?.('connected');
        if (!this.initialized) {
          this.initialized = true;
          this.callbacks.onInit?.({
            selfId: this.selfId,
            code: this.roomCode,
            players: [],
            doors: this.currentDoors,
            broken: this.currentBroken,
            chalkboards: this.currentChalkboards,
          });
        }
        this.publishLobbyPresence();
        this.emitEvent('room:hello', {
          isHost: this.isHost,
          state: this.lastSelfState,
        });
        this.publishSelfPos();
      },
      onMessage: (topic, payload) => {
        if (this.closedByUser || !payload) return;
        if (topic === this.eventsTopic) {
          this.onMqttEventMessage(payload);
        } else if (topic.startsWith(this.posPrefix)) {
          const senderId = topic.slice(this.posPrefix.length);
          if (senderId && senderId !== this.selfId) {
            this.onMqttPosMessage(senderId, payload);
          }
        }
      },
    });

    this.mqtt.subscribe(this.eventsTopic);
    this.mqtt.subscribe(`${this.posPrefix}+`);

    // Keep lobby open for 1-click joining while Host is active
    this.lobbyHeartbeatTimer = window.setInterval(() => {
      if (this.closedByUser) return;
      this.publishLobbyPresence();
      this.publishSelfPos();
    }, 8000);

    // Discover peers quickly if joining right around the same second
    this.helloRetryTimer = window.setInterval(() => {
      if (this.closedByUser) return;
      if (this.knownPlayers.size === 0) {
        this.emitEvent('room:hello', {
          isHost: this.isHost,
          state: this.lastSelfState,
        });
      }
    }, 1800);

    // Prune disconnected players after 14s silence
    this.prunePeersTimer = window.setInterval(() => {
      if (this.closedByUser) return;
      const now = Date.now();
      this.lastSeenByPeer.forEach((ts, pid) => {
        if (now - ts > 14000) {
          this.removePeerPlayer(pid);
        }
      });
    }, 3000);
  }

  private publishLobbyPresence() {
    if (!this.isHost || !this.mqtt?.isConnected() || this.closedByUser) return;
    this.mqtt.publish(
      this.lobbyTopic,
      JSON.stringify({
        code: this.roomCode,
        hostId: this.selfId,
        hostName: this.lastSelfState.name,
        hostCharacter: this.lastSelfState.character,
        gameMode: this.joinPayload.gameMode || 'free',
        playerCount: Math.min(4, 1 + this.knownPlayers.size),
        ts: Date.now(),
      }),
      true
    );
  }

  private publishSelfPos() {
    if (!this.mqtt?.isConnected() || this.closedByUser) return;
    this.lastMqttPosSentMs = Date.now();
    this.mqtt.publish(
      `${this.posPrefix}${this.selfId}`,
      JSON.stringify(this.lastSelfState),
      false
    );
  }

  private removePeerPlayer(pid: string) {
    this.lastSeenByPeer.delete(pid);
    if (this.knownPlayers.has(pid)) {
      this.knownPlayers.delete(pid);
      this.closePeer(pid);
      this.callbacks.onPlayerLeft?.(pid);
      this.publishLobbyPresence();
    }
  }

  private onMqttPosMessage(senderId: string, raw: string) {
    try {
      const msg = JSON.parse(raw) as Partial<RemotePlayerState>;
      this.lastSeenByPeer.set(senderId, Date.now());
      const existing = this.knownPlayers.get(senderId);
      const rp: RemotePlayerState = {
        id: senderId,
        name: String(msg.name || existing?.name || 'Jugador'),
        character: normalizeCharacterId(msg.character),
        turnoColor: normalizeTurnoColorMode(msg.turnoColor ?? existing?.turnoColor),
        x: Number(msg.x ?? existing?.x ?? -19),
        y: Number(msg.y ?? existing?.y ?? 0),
        z: Number(msg.z ?? existing?.z ?? 4.2),
        yaw: Number(msg.yaw ?? existing?.yaw ?? Math.PI / 2),
        isMoving: Boolean(msg.isMoving),
        isSitting: Boolean(msg.isSitting),
        isSliding: Boolean(msg.isSliding),
        isLying: Boolean(msg.isLying),
        isSleeping: Boolean(msg.isSleeping),
        punchTimer: Number(msg.punchTimer ?? 0),
        emote: sanitizeEmoteId(msg.emote),
        emoteSeq: Number(msg.emoteSeq ?? existing?.emoteSeq ?? 0) || 0,
        equipped:
          msg.equipped && typeof msg.equipped === 'object'
            ? (msg.equipped as Record<string, boolean>)
            : existing?.equipped || {},
        isDwarf: Boolean(msg.isDwarf),
        isSheep: Boolean(msg.isSheep),
        carryingId: typeof msg.carryingId === 'string' ? msg.carryingId.slice(0, 60) : '',
        carriedById: typeof msg.carriedById === 'string' ? msg.carriedById.slice(0, 60) : '',
      };
      this.knownPlayers.set(senderId, rp);

      if (!existing) {
        this.callbacks.onPlayerJoined?.(rp);
        this.ensurePeerConnection(senderId);
        this.publishLobbyPresence();
      } else if (!this.isPeerFastOpen(senderId)) {
        this.callbacks.onPlayerState?.(rp);
      }
    } catch {
      // Ignore malformed pos message
    }
  }

  private recordSeenEvent(id: string): boolean {
    if (this.seenEvents.has(id)) return false;
    this.seenEvents.add(id);
    if (this.seenEvents.size > 600) {
      const first = this.seenEvents.values().next().value;
      if (first) this.seenEvents.delete(first);
    }
    return true;
  }

  private onMqttEventMessage(raw: string) {
    try {
      const ev = JSON.parse(raw) as {
        id?: string;
        from?: string;
        target?: string;
        kind?: string;
        msg?: Record<string, unknown>;
      };
      if (!ev.id || !ev.from || !ev.kind) return;
      if (!this.recordSeenEvent(ev.id)) return;
      if (ev.from !== this.selfId) {
        this.lastSeenByPeer.set(ev.from, Date.now());
      }
      this.handleIncomingEvent(
        ev.from,
        ev.target || '',
        ev.kind,
        ev.msg || {}
      );
    } catch {
      // Ignore malformed event message
    }
  }

  private emitEvent(
    kind: string,
    msg: Record<string, unknown>,
    targetUid = ''
  ) {
    if (!this.mqtt || this.closedByUser) return;
    const envelope = {
      id: `${this.selfId}-${this.seqCounter++}`,
      from: this.selfId,
      target: targetUid,
      kind,
      msg,
    };
    this.mqtt.publish(this.eventsTopic, JSON.stringify(envelope), false);
  }

  // --- WebRTC Peer-to-Peer DataChannel Signaling & Transport ---
  private isPeerFastOpen(peerUid: string): boolean {
    const entry = this.peers.get(peerUid);
    return Boolean(
      entry?.fastChannel && entry.fastChannel.readyState === 'open'
    );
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
    if (this.selfId < peerUid) {
      void this.createPeerAndOffer(peerUid);
    }
  }

  private setupPeerDataChannel(
    peerUid: string,
    dc: RTCDataChannel,
    entry: PeerConnectionEntry
  ) {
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
      // Seamless MQTT fallback stays active
    };
    dc.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          kind: string;
          payload: Record<string, unknown>;
          fid?: string;
        };
        if (msg.fid) {
          if (!this.recordSeenEvent(msg.fid)) return;
        }
        this.lastSeenByPeer.set(peerUid, Date.now());
        this.handleIncomingEvent(
          peerUid,
          this.selfId,
          msg.kind,
          msg.payload || {}
        );
      } catch {
        // Ignore malformed P2P packet
      }
    };
  }

  private getVoiceConnectedPeersCount(): number {
    let count = 0;
    this.peers.forEach((p) => {
      if (
        p.audioConnected ||
        p.pc.connectionState === 'connected' ||
        p.pc.iceConnectionState === 'connected' ||
        p.pc.iceConnectionState === 'completed'
      ) {
        count++;
      }
    });
    return count;
  }

  public getVoiceState(): VoiceChatState {
    return {
      enabled: this.voiceEnabled,
      connecting: this.voiceConnecting,
      muted: this.voiceMuted,
      deafened: this.voiceDeafened,
      connectedPeers: this.getVoiceConnectedPeersCount(),
      speakingPeers: Array.from(this.speakingPeersSet),
      error: this.voiceError,
    };
  }

  private emitVoiceState() {
    if (this.closedByUser) return;
    this.callbacks.onVoiceState?.(this.getVoiceState());
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.audioCtx = new Ctor();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private teardownPeerPlaybackFallback(entry: PeerConnectionEntry) {
    try {
      entry.fallbackAudioSource?.disconnect();
      entry.fallbackAudioGain?.disconnect();
    } catch {
      // Ignore audio fallback cleanup error
    }
    entry.fallbackAudioSource = null;
    entry.fallbackAudioGain = null;
  }

  private attachPeerPlaybackFallback(entry: PeerConnectionEntry) {
    if (!entry.remoteStream || entry.fallbackAudioGain) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(entry.remoteStream);
      const gain = ctx.createGain();
      gain.gain.value = this.voiceDeafened ? 0 : 1;
      source.connect(gain);
      gain.connect(ctx.destination);
      entry.fallbackAudioSource = source;
      entry.fallbackAudioGain = gain;
    } catch {
      // Ignore fallback audio graph failure
    }
  }

  private tryPlayRemoteAudio(entry: PeerConnectionEntry) {
    if (!entry.remoteAudio) return;
    entry.remoteAudio.volume = 1;
    entry.remoteAudio.muted = this.voiceDeafened;
    if (this.voiceDeafened) {
      if (entry.fallbackAudioGain) entry.fallbackAudioGain.gain.value = 0;
      return;
    }
    try {
      const p = entry.remoteAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          entry.needsAudioUnlock = false;
          // <audio> playback succeeded; disconnect Web Audio destination fallback to avoid double audio
          this.teardownPeerPlaybackFallback(entry);
        }).catch(() => {
          entry.needsAudioUnlock = true;
          this.attachPeerPlaybackFallback(entry);
        });
      }
    } catch {
      entry.needsAudioUnlock = true;
      this.attachPeerPlaybackFallback(entry);
    }
  }

  private unlockAllAudio() {
    if (this.closedByUser) return;
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    this.peers.forEach((entry) => {
      if (entry.fallbackAudioGain) {
        entry.fallbackAudioGain.gain.value = this.voiceDeafened ? 0 : 1;
      }
      if (
        entry.remoteAudio &&
        (entry.needsAudioUnlock || entry.remoteAudio.paused)
      ) {
        this.tryPlayRemoteAudio(entry);
      }
    });
  }

  private setupSelfAnalyser() {
    this.teardownSelfAnalyser();
    if (!this.localAudioStream) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(this.localAudioStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      this.selfSource = source;
      this.selfAnalyser = analyser;
      this.selfMeterData = new Uint8Array(
        new ArrayBuffer(analyser.frequencyBinCount)
      );
      this.ensureVoiceMeterTimer();
    } catch {
      // Optional visual meter
    }
  }

  private teardownSelfAnalyser() {
    try {
      this.selfSource?.disconnect();
      this.selfAnalyser?.disconnect();
    } catch {
      // Ignore audio graph cleanup error
    }
    this.selfSource = null;
    this.selfAnalyser = null;
    this.selfMeterData = null;
    this.speakingPeersSet.delete(this.selfId);
  }

  private setupPeerAnalyser(peerUid: string, stream: MediaStream) {
    this.teardownPeerAnalyser(peerUid);
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      this.peerAnalysers.set(peerUid, {
        analyser,
        source,
        data: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
      });
      this.ensureVoiceMeterTimer();
    } catch {
      // Optional visual meter
    }
  }

  private teardownPeerAnalyser(peerUid: string) {
    const rec = this.peerAnalysers.get(peerUid);
    if (rec) {
      try {
        rec.source.disconnect();
        rec.analyser.disconnect();
      } catch {
        // Ignore
      }
      this.peerAnalysers.delete(peerUid);
    }
    this.speakingPeersSet.delete(peerUid);
  }

  private ensureVoiceMeterTimer() {
    if (this.voiceMeterTimer || typeof window === 'undefined') return;
    this.voiceMeterTimer = window.setInterval(() => {
      if (this.closedByUser) return;
      if (!this.selfAnalyser && this.peerAnalysers.size === 0) {
        this.stopVoiceMeterTimer();
        return;
      }
      const next = new Set<string>();
      const readLevel = (
        analyser: AnalyserNode,
        buf: Uint8Array<ArrayBuffer>
      ): number => {
        analyser.getByteTimeDomainData(buf);
        let maxDev = 0;
        for (let i = 0; i < buf.length; i++) {
          const dev = Math.abs(buf[i] - 128);
          if (dev > maxDev) maxDev = dev;
        }
        return maxDev;
      };
      if (
        this.voiceEnabled &&
        !this.voiceMuted &&
        this.selfAnalyser &&
        this.selfMeterData
      ) {
        if (readLevel(this.selfAnalyser, this.selfMeterData) >= 7) {
          next.add(this.selfId);
        }
      }
      if (!this.voiceDeafened) {
        this.peerAnalysers.forEach((rec, pid) => {
          if (readLevel(rec.analyser, rec.data) >= 6) {
            next.add(pid);
          }
        });
      }
      let changed = next.size !== this.speakingPeersSet.size;
      if (!changed) {
        next.forEach((id) => {
          if (!this.speakingPeersSet.has(id)) changed = true;
        });
      }
      if (changed) {
        this.speakingPeersSet = next;
        this.emitVoiceState();
      }
    }, 160);
  }

  private stopVoiceMeterTimer() {
    if (this.voiceMeterTimer) {
      window.clearInterval(this.voiceMeterTimer);
      this.voiceMeterTimer = 0;
    }
  }

  private attachLocalAudioToPeer(entry: PeerConnectionEntry) {
    if (!this.voiceEnabled || !this.localAudioStream) return;
    const tracks = this.localAudioStream.getAudioTracks();
    const transceivers = entry.pc.getTransceivers();
    for (const track of tracks) {
      try {
        track.enabled = !this.voiceMuted;
        // Reuse existing audio sender/transceiver if already present on the PC
        const existingSender = entry.audioSenders[0];
        if (existingSender) {
          void existingSender.replaceTrack(track).catch(() => {});
          const matchT = transceivers.find((t) => t.sender === existingSender);
          if (matchT && matchT.direction !== 'sendrecv') {
            matchT.direction = 'sendrecv';
          }
          continue;
        }
        const recvTransceiver = transceivers.find(
          (t) =>
            (t.receiver.track?.kind === 'audio' ||
              t.sender.track?.kind === 'audio') &&
            !entry.audioSenders.includes(t.sender)
        );
        if (recvTransceiver) {
          recvTransceiver.direction = 'sendrecv';
          void recvTransceiver.sender.replaceTrack(track).catch(() => {});
          entry.audioSenders.push(recvTransceiver.sender);
          continue;
        }
        const sender = entry.pc.addTrack(track, this.localAudioStream);
        entry.audioSenders.push(sender);
      } catch {
        // Ignore duplicate track error
      }
    }
  }

  private async renegotiatePeer(peerUid: string) {
    if (this.closedByUser) return;
    const entry = this.peers.get(peerUid);
    if (!entry) {
      if (this.knownPlayers.has(peerUid)) {
        await this.createPeerAndOffer(peerUid);
      }
      return;
    }
    if (this.voiceEnabled && this.localAudioStream) {
      this.attachLocalAudioToPeer(entry);
    }
    if (entry.makingOffer || entry.pc.signalingState !== 'stable') {
      entry.pendingRenegotiate = true;
      return;
    }
    entry.pendingRenegotiate = false;
    try {
      entry.makingOffer = true;
      const offer = await entry.pc.createOffer();
      if (entry.pc.signalingState !== 'stable') {
        entry.pendingRenegotiate = true;
        return;
      }
      await entry.pc.setLocalDescription(offer);
      this.emitEvent(
        'rtc:offer',
        { sdp: JSON.stringify(entry.pc.localDescription) },
        peerUid
      );
    } catch {
      // Ignore transient renegotiation failure
    } finally {
      entry.makingOffer = false;
      if (
        entry.pendingRenegotiate &&
        !this.closedByUser &&
        entry.pc.signalingState === 'stable'
      ) {
        entry.pendingRenegotiate = false;
        void this.renegotiatePeer(peerUid);
      }
    }
  }

  private createBasePeerEntry(peerUid: string): PeerConnectionEntry {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const entry: PeerConnectionEntry = {
      pc,
      fastChannel: null,
      reliableChannel: null,
      pendingIce: [],
      makingOffer: false,
      ignoreOffer: false,
      pendingRenegotiate: false,
      audioSenders: [],
      remoteStream: null,
      remoteAudio: null,
      fallbackAudioSource: null,
      fallbackAudioGain: null,
      needsAudioUnlock: false,
      audioConnected: false,
    };
    this.peers.set(peerUid, entry);

    pc.onicecandidate = (event) => {
      if (event.candidate && !this.closedByUser) {
        this.emitEvent(
          'rtc:ice',
          { candidate: JSON.stringify(event.candidate.toJSON()) },
          peerUid
        );
      }
    };

    pc.ondatachannel = (event) => {
      this.setupPeerDataChannel(peerUid, event.channel, entry);
    };

    pc.ontrack = (event) => {
      if (this.closedByUser || event.track.kind !== 'audio') return;
      const stream =
        (event.streams && event.streams[0]) || new MediaStream([event.track]);
      entry.remoteStream = stream;
      entry.audioConnected = true;

      if (typeof document !== 'undefined') {
        if (!entry.remoteAudio) {
          const audio = document.createElement('audio');
          audio.autoplay = true;
          (audio as HTMLAudioElement & { playsInline: boolean }).playsInline =
            true;
          audio.style.position = 'fixed';
          audio.style.left = '-9999px';
          audio.style.top = '0';
          audio.style.width = '1px';
          audio.style.height = '1px';
          audio.style.opacity = '0.01';
          audio.style.pointerEvents = 'none';
          document.body.appendChild(audio);
          entry.remoteAudio = audio;
        }
        entry.remoteAudio.srcObject = stream;
        this.tryPlayRemoteAudio(entry);
      }

      this.setupPeerAnalyser(peerUid, stream);
      this.emitVoiceState();

      event.track.onunmute = () => {
        if (this.closedByUser) return;
        this.tryPlayRemoteAudio(entry);
        this.emitVoiceState();
      };

      event.track.onended = () => {
        if (this.closedByUser) return;
        entry.audioConnected = false;
        this.teardownPeerPlaybackFallback(entry);
        this.teardownPeerAnalyser(peerUid);
        this.emitVoiceState();
      };
    };

    pc.oniceconnectionstatechange = () => {
      if (
        pc.iceConnectionState === 'connected' ||
        pc.iceConnectionState === 'completed'
      ) {
        this.emitVoiceState();
      } else if (
        pc.iceConnectionState === 'failed' ||
        pc.iceConnectionState === 'closed'
      ) {
        entry.audioConnected = false;
        this.teardownPeerPlaybackFallback(entry);
        this.teardownPeerAnalyser(peerUid);
        this.emitVoiceState();
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        this.emitVoiceState();
      } else if (
        pc.connectionState === 'failed' ||
        pc.connectionState === 'closed' ||
        pc.connectionState === 'disconnected'
      ) {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          entry.audioConnected = false;
          this.teardownPeerPlaybackFallback(entry);
          this.teardownPeerAnalyser(peerUid);
        }
        this.callbacks.onP2PChange?.(this.getOpenP2PCount());
        this.emitVoiceState();
      }
    };

    return entry;
  }

  private async createPeerAndOffer(peerUid: string) {
    if (this.closedByUser || this.peers.has(peerUid)) return;
    const entry = this.createBasePeerEntry(peerUid);
    const fast = entry.pc.createDataChannel('fast', {
      ordered: false,
      maxRetransmits: 0,
    });
    const reliable = entry.pc.createDataChannel('reliable', { ordered: true });
    this.setupPeerDataChannel(peerUid, fast, entry);
    this.setupPeerDataChannel(peerUid, reliable, entry);

    if (this.voiceEnabled && this.localAudioStream) {
      this.attachLocalAudioToPeer(entry);
    }

    try {
      entry.makingOffer = true;
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      this.emitEvent(
        'rtc:offer',
        { sdp: JSON.stringify(entry.pc.localDescription) },
        peerUid
      );
    } catch {
      // MQTT relay remains active
    } finally {
      entry.makingOffer = false;
      if (
        entry.pendingRenegotiate &&
        !this.closedByUser &&
        entry.pc.signalingState === 'stable'
      ) {
        entry.pendingRenegotiate = false;
        void this.renegotiatePeer(peerUid);
      }
    }
  }

  private async handleRtcSignal(
    senderUid: string,
    kind: string,
    payload: Record<string, unknown>
  ) {
    if (senderUid === this.selfId || this.closedByUser) return;
    let entry = this.peers.get(senderUid);
    const polite = this.selfId > senderUid;

    if (kind === 'rtc:offer') {
      if (!entry) {
        entry = this.createBasePeerEntry(senderUid);
      }
      try {
        const sdp = JSON.parse(
          String(payload.sdp || '')
        ) as RTCSessionDescriptionInit;
        const offerCollision =
          entry.makingOffer || entry.pc.signalingState !== 'stable';
        entry.ignoreOffer = !polite && offerCollision;
        if (entry.ignoreOffer) return;

        await entry.pc.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const cand of entry.pendingIce) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
        }
        entry.pendingIce = [];

        const hasAudioSection = Boolean(sdp.sdp && sdp.sdp.includes('m=audio'));
        if (hasAudioSection && this.voiceEnabled && this.localAudioStream) {
          this.attachLocalAudioToPeer(entry);
        }

        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        this.emitEvent(
          'rtc:answer',
          { sdp: JSON.stringify(entry.pc.localDescription) },
          senderUid
        );

        if (
          this.voiceEnabled &&
          this.localAudioStream &&
          entry.audioSenders.length === 0
        ) {
          void this.renegotiatePeer(senderUid);
        } else if (entry.pendingRenegotiate) {
          void this.renegotiatePeer(senderUid);
        }
      } catch {
        // Ignore stale offer
      }
    } else if (kind === 'rtc:answer' && entry) {
      try {
        const sdp = JSON.parse(
          String(payload.sdp || '')
        ) as RTCSessionDescriptionInit;
        if (entry.pc.signalingState === 'have-local-offer') {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(sdp));
          for (const cand of entry.pendingIce) {
            await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          entry.pendingIce = [];
          if (entry.pendingRenegotiate) {
            void this.renegotiatePeer(senderUid);
          }
        }
      } catch {
        // Ignore answer mismatch
      }
    } else if (kind === 'rtc:ice') {
      if (!entry) {
        entry = this.createBasePeerEntry(senderUid);
      }
      try {
        const cand = JSON.parse(
          String(payload.candidate || '')
        ) as RTCIceCandidateInit;
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
        } else {
          entry.pendingIce.push(cand);
        }
      } catch {
        if (!entry.ignoreOffer) {
          // Ignore invalid ICE candidate
        }
      }
    }
  }

  private closePeer(peerUid: string) {
    const entry = this.peers.get(peerUid);
    if (!entry) return;
    this.teardownPeerPlaybackFallback(entry);
    this.teardownPeerAnalyser(peerUid);
    try {
      if (entry.remoteAudio) {
        entry.remoteAudio.pause();
        entry.remoteAudio.srcObject = null;
        entry.remoteAudio.remove();
        entry.remoteAudio = null;
      }
      entry.remoteStream = null;
      entry.fastChannel?.close();
      entry.reliableChannel?.close();
      entry.pc.close();
    } catch {
      // Ignore close error
    }
    this.peers.delete(peerUid);
    this.callbacks.onP2PChange?.(this.getOpenP2PCount());
    this.emitVoiceState();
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
    let sentCount = 0;
    this.peers.forEach((entry) => {
      const ch = useReliable ? entry.reliableChannel : entry.fastChannel;
      if (ch && ch.readyState === 'open') {
        // Drop stale unreliable frames when DataChannel buffer is backed up
        if (!useReliable && ch.bufferedAmount > 16384) {
          sentCount += 1;
          return;
        }
        try {
          ch.send(packet);
          sentCount += 1;
        } catch {
          // Ignore send failure
        }
      }
    });
    // Only skip MQTT fallback when ALL connected players (up to 4) have an open P2P channel
    return this.knownPlayers.size > 0 && sentCount >= this.knownPlayers.size;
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

  private stopEquilibrionTimers() {
    if (this.equilibrionMatch?.timer) {
      clearTimeout(this.equilibrionMatch.timer);
      this.equilibrionMatch.timer = null;
    }
    this.equilibrionMatch = null;
  }

  private stopMiniTimers() {
    if (this.miniMatch?.timer) {
      clearTimeout(this.miniMatch.timer);
      this.miniMatch.timer = null;
    }
    this.miniMatch = null;
  }

  private stopTagTimers() {
    if (this.tagMatch?.timer) {
      clearTimeout(this.tagMatch.timer);
      this.tagMatch.timer = null;
    }
    this.tagMatch = null;
  }

  private stopSoccerMatch() {
    this.soccerMatch = null;
  }

  private hostStartNextLavaRound() {
    const match = this.lavaMatch;
    if (!this.isHost || !match || !match.active || this.closedByUser) return;
    match.round += 1;
    match.phase = 'white';
    match.boardColors = createBalancedLavaBoard();
    match.targetColor = Math.floor(Math.random() * 6);
    const spinMs = 2600;

    this.emitEvent('lava:phase', {
      phase: 'white',
      round: match.round,
      boardColors: match.boardColors,
      targetColor: match.targetColor,
      durationMs: spinMs,
    });

    match.timer = setTimeout(() => {
      this.hostRevealLavaColors();
    }, spinMs);
  }

  private hostRevealLavaColors() {
    const match = this.lavaMatch;
    if (!this.isHost || !match || !match.active || this.closedByUser) return;
    match.phase = 'seek';
    const durationMs = Math.max(3800, 6800 - (match.round - 1) * 450);

    this.emitEvent('lava:phase', {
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

    this.emitEvent('lava:phase', {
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
    // 1. WebRTC signaling
    if (kind === 'rtc:offer' || kind === 'rtc:answer' || kind === 'rtc:ice') {
      if (targetUid === this.selfId) {
        void this.handleRtcSignal(senderUid, kind, msg);
      }
      return;
    }

    // 2. Peer presence & snapshot discovery
    if (kind === 'room:hello') {
      if (senderUid === this.selfId) return;
      const st = (msg.state || {}) as Partial<RemotePlayerState>;
      const rp: RemotePlayerState = {
        id: senderUid,
        name: String(st.name || 'Jugador'),
        character: normalizeCharacterId(st.character),
        turnoColor: normalizeTurnoColorMode(st.turnoColor),
        x: Number(st.x ?? -19),
        y: Number(st.y ?? 0),
        z: Number(st.z ?? 4.2),
        yaw: Number(st.yaw ?? Math.PI / 2),
        isMoving: Boolean(st.isMoving),
        isSitting: Boolean(st.isSitting),
        isSliding: Boolean(st.isSliding),
        isLying: Boolean(st.isLying),
        isSleeping: Boolean(st.isSleeping),
        punchTimer: Number(st.punchTimer ?? 0),
        emote: sanitizeEmoteId(st.emote),
        emoteSeq: Number(st.emoteSeq ?? 0) || 0,
        equipped:
          st.equipped && typeof st.equipped === 'object'
            ? (st.equipped as Record<string, boolean>)
            : {},
      };

      const existed = this.knownPlayers.has(senderUid);
      this.knownPlayers.set(senderUid, rp);
      if (typeof msg.ready === 'boolean') {
        this.readyByPlayer.set(senderUid, msg.ready);
      }

      if (msg.isHost) {
        this.hostUid = senderUid;
        if (this.selfId !== senderUid) this.isHost = false;
      } else if (!this.hostUid && !this.isHost && this.selfId < senderUid) {
        // Deterministic election if both joined manually with Unirse
        this.isHost = true;
        this.hostUid = this.selfId;
      }

      if (!existed) {
        this.callbacks.onPlayerJoined?.(rp);
        this.ensurePeerConnection(senderUid);
        this.publishLobbyPresence();
      }
      if (typeof msg.ready === 'boolean') {
        this.callbacks.onLobbyReady?.({ playerId: senderUid, ready: msg.ready });
      }

      this.emitEvent(
        'room:snapshot',
        {
          hostId: this.isHost ? this.selfId : this.hostUid,
          state: this.lastSelfState,
          ready: Boolean(this.readyByPlayer.get(this.selfId)),
          doors: this.isHost ? this.currentDoors : undefined,
          broken: this.isHost ? this.currentBroken : undefined,
          chalkboards: this.isHost ? this.currentChalkboards : undefined,
        },
        senderUid
      );
      return;
    }

    if (kind === 'room:snapshot') {
      if (senderUid === this.selfId || (targetUid && targetUid !== this.selfId)) {
        return;
      }
      if (msg.hostId) {
        this.hostUid = String(msg.hostId);
      }
      const st = (msg.state || {}) as Partial<RemotePlayerState>;
      const rp: RemotePlayerState = {
        id: senderUid,
        name: String(st.name || 'Jugador'),
        character: normalizeCharacterId(st.character),
        turnoColor: normalizeTurnoColorMode(st.turnoColor),
        x: Number(st.x ?? -19),
        y: Number(st.y ?? 0),
        z: Number(st.z ?? 4.2),
        yaw: Number(st.yaw ?? Math.PI / 2),
        isMoving: Boolean(st.isMoving),
        isSitting: Boolean(st.isSitting),
        isSliding: Boolean(st.isSliding),
        isLying: Boolean(st.isLying),
        isSleeping: Boolean(st.isSleeping),
        punchTimer: Number(st.punchTimer ?? 0),
        emote: sanitizeEmoteId(st.emote),
        emoteSeq: Number(st.emoteSeq ?? 0) || 0,
        equipped:
          st.equipped && typeof st.equipped === 'object'
            ? (st.equipped as Record<string, boolean>)
            : {},
      };
      const existed = this.knownPlayers.has(senderUid);
      this.knownPlayers.set(senderUid, rp);
      if (typeof msg.ready === 'boolean') {
        this.readyByPlayer.set(senderUid, msg.ready);
      }
      if (!existed) {
        this.callbacks.onPlayerJoined?.(rp);
        this.ensurePeerConnection(senderUid);
      }
      if (typeof msg.ready === 'boolean') {
        this.callbacks.onLobbyReady?.({ playerId: senderUid, ready: msg.ready });
      }

      if (msg.doors && typeof msg.doors === 'object') {
        Object.entries(msg.doors as Record<string, boolean>).forEach(([id, open]) => {
          this.currentDoors[id] = Boolean(open);
          this.callbacks.onWorldDoor?.(id, Boolean(open));
        });
      }
      if (msg.broken && typeof msg.broken === 'object') {
        Object.entries(msg.broken as Record<string, boolean>).forEach(([id, brk]) => {
          if (brk) {
            this.currentBroken[id] = true;
            this.callbacks.onWorldBreak?.(id, true);
          }
        });
      }
      if (msg.chalkboards && typeof msg.chalkboards === 'object') {
        Object.entries(msg.chalkboards as Record<string, number>).forEach(([id, idx]) => {
          this.currentChalkboards[id] = Number(idx);
          this.callbacks.onWorldChalkboard?.(id, Number(idx));
        });
      }
      return;
    }

    if (kind === 'player:left') {
      if (senderUid !== this.selfId) {
        this.removePeerPlayer(senderUid);
      }
      return;
    }

    // 3. High-frequency peer-to-peer player state
    if (kind === 'p2p:player') {
      if (senderUid === this.selfId) return;
      const existing = this.knownPlayers.get(senderUid);
      const rp: RemotePlayerState = {
        id: senderUid,
        name: String(msg.name || existing?.name || 'Jugador'),
        character: normalizeCharacterId(msg.character),
        turnoColor: normalizeTurnoColorMode(msg.turnoColor ?? existing?.turnoColor),
        x: Number(msg.x ?? existing?.x ?? -19),
        y: Number(msg.y ?? existing?.y ?? 0),
        z: Number(msg.z ?? existing?.z ?? 4.2),
        yaw: Number(msg.yaw ?? existing?.yaw ?? Math.PI / 2),
        isMoving: Boolean(msg.isMoving),
        isSitting: Boolean(msg.isSitting),
        isSliding: Boolean(msg.isSliding),
        isLying: Boolean(msg.isLying),
        isSleeping: Boolean(msg.isSleeping),
        punchTimer: Number(msg.punchTimer ?? 0),
        emote: sanitizeEmoteId(msg.emote),
        emoteSeq: Number(msg.emoteSeq ?? existing?.emoteSeq ?? 0) || 0,
        equipped:
          msg.equipped && typeof msg.equipped === 'object'
            ? (msg.equipped as Record<string, boolean>)
            : existing?.equipped || {},
        isDwarf: Boolean(msg.isDwarf),
        isSheep: Boolean(msg.isSheep),
        carryingId: typeof msg.carryingId === 'string' ? msg.carryingId.slice(0, 60) : '',
        carriedById: typeof msg.carriedById === 'string' ? msg.carriedById.slice(0, 60) : '',
      };
      this.knownPlayers.set(senderUid, rp);
      if (!existing) {
        this.callbacks.onPlayerJoined?.(rp);
      } else {
        this.callbacks.onPlayerState?.(rp);
      }
      return;
    }

    if (kind === 'lobby:ready') {
      const ready = Boolean(msg.ready);
      this.readyByPlayer.set(senderUid, ready);
      this.callbacks.onLobbyReady?.({ playerId: senderUid, ready });
      return;
    }

    if (kind === 'lobby:countdown') {
      this.callbacks.onLobbyCountdown?.({ seconds: Number(msg.seconds ?? -1) });
      return;
    }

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
        kind === 'equilibrion:response' ||
        kind === 'equilibrion:progress' ||
        kind === 'equilibrion:finish' ||
        kind === 'equilibrion:stop' ||
        kind === 'rabbit:response' ||
        kind === 'rabbit:claim' ||
        kind === 'rabbit:stop' ||
        kind === 'mini:response' ||
        kind === 'mini:stomp' ||
        kind === 'mini:damage' ||
        kind === 'mini:mask_throw' ||
        kind === 'mini:stop' ||
        kind === 'fight:response' ||
        kind === 'fight:stop');

    if (targetUid && targetUid !== this.selfId && !isHostCoordinatorCommand) {
      return;
    }

    const senderName = this.getPlayerName(senderUid);

    // 4. Host Authoritative Coordinator
    if (this.isHost) {
      if (kind === 'duel:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          this.currentBroken = {};
          this.currentDoors = {};
          this.emitEvent('duel:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            durationSec: 65,
          });
        } else if (challengerId) {
          this.emitEvent(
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
          this.emitEvent('manzanotas:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            targetScore: 10,
            scores,
          });
        } else if (challengerId) {
          this.emitEvent(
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
        this.emitEvent('manzanotas:score', {
          scorerId: senderUid,
          scorerName: senderName,
          victimId,
          scores: { ...m.scores },
        });
        if (nextScore >= m.targetScore) {
          m.active = false;
          this.emitEvent('manzanotas:win', {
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
          this.emitEvent('lava:start', {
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
          this.emitEvent(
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
        this.emitEvent('lava:win', {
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
            round: 1,
            level: 1,
            radPerSec: 3.1,
            startedAtMs: 0,
            participants: [challengerId, senderUid],
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
            wins: {
              [challengerId]: 0,
              [senderUid]: 0,
            },
            countdownTimer: null,
            speedInterval: null,
          };
          this.emitEvent('rope:start', {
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
            this.emitEvent('rope:go', {
              level: this.ropeMatch.level,
              radPerSec: this.ropeMatch.radPerSec,
            });
            this.ropeMatch.speedInterval = setInterval(() => {
              const rm = this.ropeMatch;
              if (!rm || !rm.active || this.closedByUser) return;
              rm.level += 1;
              rm.radPerSec = Math.min(8.6, 3.1 + (rm.level - 1) * 0.65);
              this.emitEvent('rope:speed', {
                level: rm.level,
                radPerSec: rm.radPerSec,
              });
            }, 5000);
          }, 3000);
        } else if (challengerId) {
          this.emitEvent(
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
        m.wins[winnerId] = (m.wins[winnerId] || 0) + 1;
        const winnerWins = m.wins[winnerId];
        const scoresCopy = { ...m.wins };
        if (m.countdownTimer) {
          clearTimeout(m.countdownTimer);
          m.countdownTimer = null;
        }
        if (m.speedInterval) {
          clearInterval(m.speedInterval);
          m.speedInterval = null;
        }
        if (winnerWins >= 2) {
          const totalRounds = m.round;
          this.stopRopeTimers();
          this.emitEvent('rope:win', {
            loserId: senderUid,
            loserName: senderName,
            winnerId,
            winnerName,
            level,
            survivedSec,
            scores: scoresCopy,
            totalRounds,
          });
        } else {
          const finishedRound = m.round;
          m.round += 1;
          m.phase = 'countdown';
          m.level = 1;
          m.radPerSec = 3.1;
          m.startedAtMs = 0;
          this.emitEvent('rope:round', {
            finishedRound,
            nextRound: m.round,
            loserId: senderUid,
            loserName: senderName,
            winnerId,
            winnerName,
            level,
            survivedSec,
            scores: scoresCopy,
          });
          m.countdownTimer = setTimeout(() => {
            if (!this.ropeMatch || !this.ropeMatch.active || this.closedByUser) return;
            this.ropeMatch.phase = 'playing';
            this.ropeMatch.startedAtMs = Date.now();
            this.emitEvent('rope:go', {
              level: this.ropeMatch.level,
              radPerSec: this.ropeMatch.radPerSec,
            });
            this.ropeMatch.speedInterval = setInterval(() => {
              const rm = this.ropeMatch;
              if (!rm || !rm.active || this.closedByUser) return;
              rm.level += 1;
              rm.radPerSec = Math.min(8.6, 3.1 + (rm.level - 1) * 0.65);
              this.emitEvent('rope:speed', {
                level: rm.level,
                radPerSec: rm.radPerSec,
              });
            }, 5000);
          }, 4200);
        }
        return;
      }

      if (kind === 'race:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        const rawChoice = String(msg.trackTheme || '');
        const trackChoice = (
          [
            'random',
            'volcano',
            'ocean',
            'dessert',
            'cemetery',
            'sky',
            'jelly',
            'snow_recta',
            'lava_fire',
            'autumn_jump',
            'party_park',
            'crimson_night',
          ].includes(rawChoice)
            ? rawChoice
            : 'random'
        ) as KartTrackChoice;
        const allShuffled = generateRandomTrackSequence(12);
        const trackSequence: KartTrackTheme[] =
          trackChoice === 'random'
            ? allShuffled.slice(0, 3)
            : [
                trackChoice as KartTrackTheme,
                ...allShuffled.filter((t) => t !== trackChoice).slice(0, 2),
              ];
        const initialTheme: KartTrackTheme = trackSequence[0] || 'volcano';
        if (accepted && challengerId) {
          this.stopRaceTimers();
          const participantIds = Array.from(
            new Set<string>([
              challengerId,
              senderUid,
              this.selfId,
              ...Array.from(this.knownPlayers.keys()),
            ])
          ).slice(0, 4);
          const participantNames: Record<string, string> = {};
          const participantLaps: Record<string, number> = {};
          const seriesWins: Record<string, number> = {};
          participantIds.forEach((pid) => {
            participantNames[pid] =
              pid === senderUid ? senderName : this.getPlayerName(pid);
            participantLaps[pid] = 1;
            seriesWins[pid] = 0;
          });
          this.raceMatch = {
            active: true,
            phase: 'countdown',
            targetLaps: 3,
            trackTheme: initialTheme,
            trackSequence,
            seriesIndex: 0,
            totalTracks: 3,
            seriesWins,
            seriesHistory: [],
            participants: participantIds,
            names: participantNames,
            laps: participantLaps,
            timer: null,
          };
          this.emitEvent('race:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            participantIds,
            participantNames,
            countdownSec: 3,
            targetLaps: 3,
            trackTheme: initialTheme,
            trackSequence,
            seriesIndex: 0,
            totalTracks: 3,
            seriesWins: { ...seriesWins },
            seriesHistory: [],
          });
          this.raceMatch.timer = setTimeout(() => {
            if (!this.raceMatch || !this.raceMatch.active || this.closedByUser) return;
            this.raceMatch.phase = 'racing';
            this.emitEvent('race:go', {});
          }, 3000);
        } else if (challengerId) {
          this.emitEvent(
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
          const finishedTrack = m.trackTheme;
          const winnerName = m.names[senderUid] || senderName;
          m.seriesWins[senderUid] = (m.seriesWins[senderUid] || 0) + 1;
          m.seriesHistory.push({
            track: finishedTrack,
            winnerId: senderUid,
            winnerName,
          });
          if (m.seriesIndex + 1 < m.totalTracks) {
            m.seriesIndex += 1;
            const nextTheme = m.trackSequence[m.seriesIndex] || 'volcano';
            m.trackTheme = nextTheme;
            m.phase = 'countdown';
            m.participants.forEach((pid) => {
              m.laps[pid] = 1;
            });
            if (m.timer) {
              clearTimeout(m.timer);
              m.timer = null;
            }
            this.emitEvent('race:next_track', {
              trackWinnerId: senderUid,
              trackWinnerName: winnerName,
              finishedTrack,
              nextTrackTheme: nextTheme,
              seriesIndex: m.seriesIndex,
              totalTracks: m.totalTracks,
              seriesWins: { ...m.seriesWins },
              seriesHistory: [...m.seriesHistory],
              countdownSec: 4,
            });
            m.timer = setTimeout(() => {
              if (!this.raceMatch || !this.raceMatch.active || this.closedByUser) return;
              this.raceMatch.phase = 'racing';
              this.emitEvent('race:go', {});
            }, 4000);
          } else {
            const finalLaps = { ...m.laps };
            const finalWins = { ...m.seriesWins };
            const finalHistory = [...m.seriesHistory];
            const finalNames = { ...m.names };
            const totalTracks = m.totalTracks;
            let cupWinnerId = senderUid;
            let bestWins = finalWins[senderUid] || 0;
            m.participants.forEach((pid) => {
              const w = finalWins[pid] || 0;
              if (w > bestWins) {
                bestWins = w;
                cupWinnerId = pid;
              }
            });
            const cupWinnerName = finalNames[cupWinnerId] || winnerName;
            this.stopRaceTimers();
            this.emitEvent('race:win', {
              winnerId: cupWinnerId,
              winnerName: cupWinnerName,
              laps: finalLaps,
              seriesWins: finalWins,
              seriesHistory: finalHistory,
              isGrandPrixCup: true,
              totalTracks,
              participantNames: finalNames,
            });
          }
        } else {
          this.emitEvent('race:lap_sync', {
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
          this.emitEvent('rabbit:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            targetScore: 3,
            scores,
            spotIndex,
          });
        } else if (challengerId) {
          this.emitEvent(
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
          this.emitEvent('rabbit:win', {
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
          this.emitEvent('rabbit:point', {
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
        this.emitEvent('manzanotas:ended', { byName: senderName });
        return;
      }
      if (kind === 'lava:stop' && this.lavaMatch?.active) {
        this.stopLavaTimers();
        this.emitEvent('lava:ended', { byName: senderName });
        return;
      }
      if (kind === 'rope:stop' && this.ropeMatch?.active) {
        this.stopRopeTimers();
        this.emitEvent('rope:ended', { byName: senderName });
        return;
      }
      if (kind === 'race:stop' && this.raceMatch?.active) {
        this.stopRaceTimers();
        this.emitEvent('race:ended', { byName: senderName });
        return;
      }
      if (kind === 'equilibrion:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          this.stopEquilibrionTimers();
          const allIds = Array.from(this.peers.keys());
          if (!allIds.includes(this.selfId)) allIds.unshift(this.selfId);
          const participants = allIds.slice(0, 4);
          if (!participants.includes(challengerId)) participants[0] = challengerId;
          if (!participants.includes(senderUid) && participants.length < 4) participants.push(senderUid);
          const names: Record<string, string> = {};
          const progress: Record<string, number> = {};
          const falls: Record<string, number> = {};
          participants.forEach((pid) => {
            names[pid] = this.getPlayerName(pid);
            progress[pid] = 0;
            falls[pid] = 0;
          });
          this.equilibrionMatch = {
            active: true,
            phase: 'countdown',
            participants,
            names,
            progress,
            falls,
            timer: null,
          };
          this.emitEvent('equilibrion:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            participantIds: participants,
            participantNames: names,
            countdownSec: 3,
          });
          this.equilibrionMatch.timer = setTimeout(() => {
            if (!this.equilibrionMatch || !this.equilibrionMatch.active || this.closedByUser) return;
            this.equilibrionMatch.phase = 'playing';
            this.emitEvent('equilibrion:go', {});
          }, 3000);
        } else if (challengerId) {
          this.emitEvent('equilibrion:declined', { fromId: senderUid, fromName: senderName }, challengerId);
        }
        return;
      }
      if (kind === 'equilibrion:progress' && this.equilibrionMatch?.active) {
        const m = this.equilibrionMatch;
        const pct = clampNum(Number(msg.progressPct || 0), 0, 100);
        const fCount = Math.max(0, Math.floor(Number(msg.falls || 0)));
        m.progress[senderUid] = pct;
        m.falls[senderUid] = fCount;
        return;
      }
      if (kind === 'equilibrion:finish' && this.equilibrionMatch?.active && this.equilibrionMatch.phase === 'playing') {
        const m = this.equilibrionMatch;
        const fCount = Math.max(0, Math.floor(Number(msg.falls ?? m.falls[senderUid] ?? 0)));
        m.progress[senderUid] = 100;
        m.falls[senderUid] = fCount;
        const standings = m.participants
          .map((pid) => ({
            id: pid,
            name: m.names[pid] || this.getPlayerName(pid),
            progressPct: pid === senderUid ? 100 : Math.round(m.progress[pid] || 0),
            falls: pid === senderUid ? fCount : m.falls[pid] || 0,
          }))
          .sort((a, b) => b.progressPct - a.progressPct || a.falls - b.falls);
        this.stopEquilibrionTimers();
        this.emitEvent('equilibrion:win', {
          winnerId: senderUid,
          winnerName: senderName,
          falls: fCount,
          standings,
        });
        return;
      }
      if (kind === 'equilibrion:stop' && this.equilibrionMatch?.active) {
        this.stopEquilibrionTimers();
        this.emitEvent('equilibrion:ended', { byName: senderName });
        return;
      }
      if (kind === 'fight:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          const challengerChar =
            challengerId === this.selfId
              ? this.lastCharacter
              : this.knownPlayers.get(challengerId)?.character || 'nubelle';
          const oppChar =
            senderUid === this.selfId
              ? this.lastCharacter
              : this.knownPlayers.get(senderUid)?.character || 'perrito';
          this.emitEvent('fight:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            challengerChar: normalizeCharacterId(challengerChar),
            opponentId: senderUid,
            opponentName: senderName,
            opponentChar: normalizeCharacterId(oppChar),
            stage: String(msg.stage || 'volcano'),
          });
        } else if (challengerId) {
          this.emitEvent('fight:declined', { fromId: senderUid, fromName: senderName }, challengerId);
        }
        return;
      }
      if (kind === 'fight:stop') {
        this.emitEvent('fight:ended', { byName: senderName });
        return;
      }
      if (kind === 'rabbit:stop' && this.rabbitMatch?.active) {
        this.rabbitMatch.active = false;
        this.emitEvent('rabbit:ended', { byName: senderName });
        return;
      }

      if (kind === 'mini:response') {
        const challengerId = String(msg.targetId || '');
        const accepted = Boolean(msg.accepted);
        if (accepted && challengerId) {
          this.stopMiniTimers();
          const stomps: Record<string, number> = {
            [challengerId]: 0,
            [senderUid]: 0,
          };
          const roleChoice = String(msg.screamRoleChoice || 'choose_self');
          const requestedScreamId = String(msg.screamPlayerId || '');
          let screamPlayerId = challengerId;
          let roleMode: 'choose' | 'roulette' = 'choose';
          if (roleChoice === 'roulette') {
            roleMode = 'roulette';
            const pool = [challengerId, senderUid];
            screamPlayerId = pool[Math.floor(Math.random() * pool.length)];
          } else if (roleChoice === 'choose_other') {
            screamPlayerId = senderUid;
          } else if (requestedScreamId) {
            screamPlayerId = requestedScreamId;
          }
          this.miniMatch = {
            active: true,
            phase: 'countdown',
            footTier: 0,
            participants: [challengerId, senderUid],
            names: {
              [challengerId]: this.getPlayerName(challengerId),
              [senderUid]: senderName,
            },
            stomps,
            screamPlayerId,
            screamHp: 100,
            timer: null,
          };
          this.emitEvent('mini:start', {
            challengerId,
            challengerName: this.getPlayerName(challengerId),
            opponentId: senderUid,
            opponentName: senderName,
            countdownSec: roleMode === 'roulette' ? 5 : 3,
            stomps,
            screamPlayerId,
            roleMode,
            screamHp: 100,
          });
          this.miniMatch.timer = setTimeout(() => {
            if (this.miniMatch && this.miniMatch.active) {
              this.miniMatch.phase = 'playing';
            }
          }, roleMode === 'roulette' ? 5000 : 3000);
        } else if (challengerId) {
          this.emitEvent(
            'mini:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'mini:damage') {
        const m = this.miniMatch;
        if (!m || !m.active) return;
        const dmg = Math.max(1, Math.min(50, Number(msg.damage || 15)));
        m.screamHp = Math.max(0, m.screamHp - dmg);
        this.emitEvent('mini:damage_sync', {
          damage: dmg,
          screamHp: m.screamHp,
          byId: senderUid,
          byName: senderName,
        });
        if (m.screamHp <= 0) {
          const loserId = m.screamPlayerId || senderUid;
          const winnerId = m.participants.find((pid) => pid !== loserId) || senderUid;
          const finalStomps = { ...m.stomps };
          const loserName = m.names[loserId] || 'Scream';
          const winnerName = m.names[winnerId] || senderName;
          this.stopMiniTimers();
          this.emitEvent('mini:win', {
            loserId,
            loserName,
            winnerId,
            winnerName,
            stomps: finalStomps,
            reason: 'hp_zero',
          });
        }
        return;
      }

      if (kind === 'mini:mask_throw') {
        this.emitEvent('mini:mask_sync', {
          sx: clampNum(Number(msg.sx || 520), -950, 950),
          sz: clampNum(Number(msg.sz || -320), -950, 950),
          tx: clampNum(Number(msg.tx || 520), -950, 950),
          tz: clampNum(Number(msg.tz || -320), -950, 950),
        });
        return;
      }

      if (kind === 'mini:stomp') {
        const m = this.miniMatch;
        const victimId = String(msg.victimId || senderUid);
        if (!m || !m.active) return;
        m.stomps[victimId] = (m.stomps[victimId] || 0) + 1;
        const nextCount = m.stomps[victimId];
        this.emitEvent('mini:stomp_sync', {
          victimId,
          victimName: m.names[victimId] || senderName,
          sx: Number(msg.sx || 520),
          sz: Number(msg.sz || -320),
          stomps: { ...m.stomps },
        });
        if (nextCount >= 3) {
          const winnerId =
            m.participants.find((pid) => pid !== victimId) || victimId;
          const winnerName = m.names[winnerId] || 'Rival';
          const finalStomps = { ...m.stomps };
          this.stopMiniTimers();
          this.emitEvent('mini:win', {
            loserId: victimId,
            loserName: m.names[victimId] || senderName,
            winnerId,
            winnerName,
            stomps: finalStomps,
            reason: 'stomps',
          });
        }
        return;
      }

      if (kind === 'mini:stop' && this.miniMatch?.active) {
        this.stopMiniTimers();
        this.emitEvent('mini:ended', { byName: senderName });
        return;
      }

      if (kind === 'tag:response') {
        const challengerId = String(msg.targetId || '');
        if (msg.accepted && challengerId) {
          this.stopTagTimers();
          const cName =
            challengerId === this.selfId
              ? this.lastSelfState.name
              : this.knownPlayers.get(challengerId)?.name || 'Jugador';
          const participants = [challengerId, senderUid];
          const names: Record<string, string> = {
            [challengerId]: cName,
            [senderUid]: senderName,
          };
          const itPlayerId = challengerId;
          this.tagMatch = {
            active: true,
            participants,
            names,
            itPlayerId,
            timer: setTimeout(() => {
              const tm = this.tagMatch;
              if (!tm || !tm.active) return;
              const loserId = tm.itPlayerId;
              const winnerId =
                tm.participants.find((pid) => pid !== loserId) || tm.participants[0];
              const winnerName = tm.names[winnerId] || 'Ganador';
              const loserName = tm.names[loserId] || 'Jugador';
              this.stopTagTimers();
              this.emitEvent('tag:win', {
                winnerId,
                winnerName,
                loserId,
                loserName,
              });
            }, 60000),
          };
          this.emitEvent('tag:start', {
            challengerId,
            challengerName: cName,
            opponentId: senderUid,
            opponentName: senderName,
            itPlayerId,
            durationSec: 60,
          });
        } else if (challengerId) {
          this.emitEvent(
            'tag:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'tag:hit') {
        const tm = this.tagMatch;
        const taggedId = String(msg.taggedId || '');
        if (!tm || !tm.active || !taggedId) return;
        if (tm.itPlayerId === taggedId) return;
        tm.itPlayerId = taggedId;
        this.emitEvent('tag:swap', {
          itPlayerId: taggedId,
          itName: tm.names[taggedId] || 'Jugador',
          taggerId: senderUid,
          taggerName: tm.names[senderUid] || senderName,
        });
        return;
      }

      if (kind === 'tag:stop' && this.tagMatch?.active) {
        this.stopTagTimers();
        this.emitEvent('tag:ended', { byName: senderName });
        return;
      }

      if (kind === 'soccer:response') {
        const challengerId = String(msg.targetId || '');
        if (msg.accepted && challengerId) {
          this.stopSoccerMatch();
          const allIds: string[] = Array.from(
            new Set<string>([
              challengerId,
              senderUid,
              this.selfId,
              ...Array.from(this.knownPlayers.keys()),
            ])
          ).slice(0, 4);
          const teamAIds: string[] = [];
          const teamBIds: string[] = [];
          const names: Record<string, string> = {};
          allIds.forEach((pid, idx) => {
            names[pid] =
              pid === this.selfId
                ? this.lastSelfState.name
                : this.knownPlayers.get(pid)?.name || 'Jugador';
            if (idx % 2 === 0 && teamAIds.length < 2) teamAIds.push(pid);
            else if (teamBIds.length < 2) teamBIds.push(pid);
            else teamAIds.push(pid);
          });
          this.soccerMatch = {
            active: true,
            teamAIds,
            teamBIds,
            names,
            scoreA: 0,
            scoreB: 0,
            targetGoals: 10,
          };
          this.emitEvent('soccer:start', {
            teamAIds,
            teamBIds,
            names,
            scoreA: 0,
            scoreB: 0,
            targetGoals: 10,
          });
        } else if (challengerId) {
          this.emitEvent(
            'soccer:declined',
            { fromId: senderUid, fromName: senderName },
            challengerId
          );
        }
        return;
      }

      if (kind === 'soccer:goal_claim') {
        const sm = this.soccerMatch;
        const team = msg.team === 'B' ? 'B' : 'A';
        if (!sm || !sm.active) return;
        if (team === 'A') sm.scoreA += 1;
        else sm.scoreB += 1;
        const scorerName = String(msg.scorerName || senderName || 'Jugador');
        const scoreA = sm.scoreA;
        const scoreB = sm.scoreB;
        this.emitEvent('soccer:goal', {
          team,
          scorerName,
          scoreA,
          scoreB,
          ultimateA: scoreA >= 6,
          ultimateB: scoreB >= 6,
        });
        if (scoreA >= sm.targetGoals || scoreB >= sm.targetGoals) {
          const winnerTeam: 'A' | 'B' = scoreA >= sm.targetGoals ? 'A' : 'B';
          this.stopSoccerMatch();
          this.emitEvent('soccer:win', {
            winnerTeam,
            scoreA,
            scoreB,
          });
        }
        return;
      }

      if (kind === 'soccer:stop' && this.soccerMatch?.active) {
        this.stopSoccerMatch();
        this.emitEvent('soccer:ended', { byName: senderName });
        return;
      }
    }

    // 5. Client Callback Dispatch
    const fromOther = senderUid !== this.selfId;

    if (kind === 'world:door' && fromOther) {
      const id = String(msg.id || '');
      const isOpen = Boolean(msg.isOpen);
      this.currentDoors[id] = isOpen;
      this.callbacks.onWorldDoor?.(id, isOpen);
    } else if (kind === 'world:chalkboard' && fromOther) {
      const id = String(msg.id || '');
      const idx = Number(msg.chalkIndex || 0) % 4;
      this.currentChalkboards[id] = idx;
      this.callbacks.onWorldChalkboard?.(id, idx);
    } else if (kind === 'world:break' && fromOther) {
      const id = String(msg.id || '');
      const destroyed = Boolean(msg.destroyed);
      if (destroyed) this.currentBroken[id] = true;
      this.callbacks.onWorldBreak?.(id, destroyed);
    } else if (kind === 'world:repair' && fromOther) {
      this.currentBroken = {};
      this.currentDoors = {};
      this.callbacks.onWorldRepair?.();
    } else if (kind === 'player:hit') {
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
    } else if (kind === 'duel:action' && fromOther) {
      const kRaw = String(msg.kind || 'break');
      const validKind =
        kRaw === 'stinky_throw' ||
        kRaw === 'stinky_hit' ||
        kRaw === 'pet_dog' ||
        kRaw === 'arrested' ||
        kRaw === 'weapon'
          ? kRaw
          : 'break';
      this.callbacks.onDuelAction?.({
        fromId: senderUid,
        fromName: senderName,
        kind: validKind,
        winIndex: typeof msg.winIndex === 'number' ? msg.winIndex : undefined,
        weapon: typeof msg.weapon === 'string' ? msg.weapon : undefined,
        targetId: typeof msg.targetId === 'string' ? msg.targetId : undefined,
        x: typeof msg.x === 'number' ? msg.x : undefined,
        y: typeof msg.y === 'number' ? msg.y : undefined,
        z: typeof msg.z === 'number' ? msg.z : undefined,
        vx: typeof msg.vx === 'number' ? msg.vx : undefined,
        vy: typeof msg.vy === 'number' ? msg.vy : undefined,
        vz: typeof msg.vz === 'number' ? msg.vz : undefined,
      });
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
        phase:
          msg.phase === 'lava'
            ? 'lava'
            : msg.phase === 'white'
              ? 'white'
              : 'seek',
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
    } else if (kind === 'rope:round') {
      this.callbacks.onRopeRound?.({
        finishedRound: Number(msg.finishedRound || 1),
        nextRound: Number(msg.nextRound || 2),
        loserId: String(msg.loserId || ''),
        loserName: String(msg.loserName || 'Jugador'),
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        level: Number(msg.level || 1),
        survivedSec: Number(msg.survivedSec || 0),
        scores:
          msg.scores && typeof msg.scores === 'object'
            ? (msg.scores as Record<string, number>)
            : undefined,
      });
    } else if (kind === 'rope:win') {
      this.callbacks.onRopeWin?.({
        loserId: String(msg.loserId || ''),
        loserName: String(msg.loserName || 'Jugador'),
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        level: Number(msg.level || 1),
        survivedSec: Number(msg.survivedSec || 0),
        scores:
          msg.scores && typeof msg.scores === 'object'
            ? (msg.scores as Record<string, number>)
            : undefined,
        totalRounds: Number(msg.totalRounds || 0) || undefined,
      });
    } else if (kind === 'rope:ended') {
      this.callbacks.onRopeEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'player:slap' && fromOther) {
      this.callbacks.onPlayerSlap?.({
        fromId: senderUid,
        fromName: String(msg.fromName || senderName),
        targetId: String(msg.targetId || ''),
        dirX: Number(msg.dirX) || 0,
        dirZ: Number(msg.dirZ) || 0,
      });
    } else if (kind === 'park:lobby' && fromOther) {
      this.callbacks.onParkLobbyUpdate?.({
        fromId: senderUid,
        fromName: String(msg.fromName || senderName),
        character: normalizeCharacterId(msg.character),
        seatIndex: typeof msg.seatIndex === 'number' ? msg.seatIndex : -1,
        ready: Boolean(msg.ready),
        selectedGame: String(msg.selectedGame || 'jump_rope') as MultiplayerGameId,
        botCount: Math.max(0, Math.min(2, Number(msg.botCount) || 0)),
      });
    } else if (kind === 'park:launch' && fromOther) {
      this.callbacks.onParkLaunch?.({
        fromId: senderUid,
        fromName: String(msg.fromName || senderName),
        selectedGame: String(msg.selectedGame || 'jump_rope') as MultiplayerGameId,
        botCount: Math.max(0, Math.min(2, Number(msg.botCount) || 0)),
        participants: Array.isArray(msg.participants)
          ? msg.participants.map((x) => String(x)).slice(0, 4)
          : [],
      });
    } else if (kind === 'race:invite' && fromOther) {
      const trackTheme = [
        'random',
        'volcano',
        'ocean',
        'dessert',
        'cemetery',
        'sky',
        'jelly',
        'snow_recta',
        'lava_fire',
        'autumn_jump',
        'party_park',
        'crimson_night',
      ].includes(String(msg.trackTheme || ''))
        ? (String(msg.trackTheme) as KartTrackChoice)
        : undefined;
      this.callbacks.onRaceInvite?.({
        fromId: senderUid,
        fromName: senderName,
        trackTheme,
      });
    } else if (kind === 'race:start') {
      const validThemes = ['volcano', 'ocean', 'dessert', 'cemetery', 'sky', 'jelly', 'snow_recta', 'lava_fire', 'autumn_jump', 'party_park', 'crimson_night'];
      const trackTheme = validThemes.includes(String(msg.trackTheme || ''))
        ? (String(msg.trackTheme) as KartTrackTheme)
        : undefined;
      const trackSequence = Array.isArray(msg.trackSequence)
        ? (msg.trackSequence
            .map((t) => String(t))
            .filter((t) => validThemes.includes(t)) as KartTrackTheme[])
        : undefined;
      const participantIds = Array.isArray(msg.participantIds)
        ? msg.participantIds.map((id) => String(id)).filter(Boolean).slice(0, 4)
        : undefined;
      const participantNames: Record<string, string> = {};
      if (msg.participantNames && typeof msg.participantNames === 'object') {
        Object.entries(msg.participantNames as Record<string, unknown>).forEach(([k, v]) => {
          participantNames[String(k)] = String(v || 'Jugador');
        });
      }
      const seriesWins: Record<string, number> = {};
      if (msg.seriesWins && typeof msg.seriesWins === 'object') {
        Object.entries(msg.seriesWins as Record<string, unknown>).forEach(([k, v]) => {
          seriesWins[String(k)] = Number(v || 0);
        });
      }
      const seriesHistory = Array.isArray(msg.seriesHistory)
        ? (msg.seriesHistory as Array<{ track: KartTrackTheme; winnerId: string; winnerName: string }>)
        : [];
      this.callbacks.onRaceStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        participantIds,
        participantNames: Object.keys(participantNames).length > 0 ? participantNames : undefined,
        countdownSec: Number(msg.countdownSec || 3),
        targetLaps: Number(msg.targetLaps || 3),
        trackTheme,
        trackSequence: trackSequence && trackSequence.length > 0 ? trackSequence : undefined,
        seriesIndex: Number(msg.seriesIndex || 0),
        totalTracks: Number(msg.totalTracks || 3),
        seriesWins: Object.keys(seriesWins).length > 0 ? seriesWins : undefined,
        seriesHistory,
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
        applesLeft: Number(msg.applesLeft ?? 0),
        shieldTimer: Number(msg.shieldTimer ?? 0),
        shieldsLeft: Number(msg.shieldsLeft ?? 0),
        hasGiantPurple: Boolean(msg.hasGiantPurple),
        missileTimer: Number(msg.missileTimer ?? 0),
        hasRottenTomato: Boolean(msg.hasRottenTomato),
        hasMissileTomato: Boolean(msg.hasMissileTomato),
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
        isGiantPurple: Boolean(msg.isGiantPurple),
      });
    } else if (kind === 'race:apple_hit') {
      this.callbacks.onRaceAppleHit?.({
        attackerId: String(msg.attackerId || senderUid),
        attackerName: String(msg.attackerName || senderName),
        victimId: String(msg.victimId || ''),
      });
    } else if (kind === 'race:rotten_drop' && fromOther) {
      this.callbacks.onRaceRottenDrop?.({
        hazardId: String(msg.hazardId || ''),
        ownerId: String(msg.ownerId || senderUid),
        ownerName: String(msg.ownerName || senderName),
        x: Number(msg.x || 0),
        z: Number(msg.z || 0),
      });
    } else if (kind === 'race:rotten_clear' && fromOther) {
      this.callbacks.onRaceRottenClear?.({
        hazardId: String(msg.hazardId || ''),
      });
    } else if (kind === 'race:lap_sync') {
      this.callbacks.onRaceLap?.({
        playerId: String(msg.playerId || ''),
        playerName: String(msg.playerName || 'Jugador'),
        lap: Number(msg.lap || 1),
        laps: (msg.laps as Record<string, number>) || {},
      });
    } else if (kind === 'race:next_track') {
      const validThemes = ['volcano', 'ocean', 'dessert', 'cemetery', 'sky', 'jelly', 'snow_recta', 'lava_fire', 'autumn_jump', 'party_park', 'crimson_night'];
      const finishedTrack = validThemes.includes(String(msg.finishedTrack || ''))
        ? (String(msg.finishedTrack) as KartTrackTheme)
        : 'volcano';
      const nextTrackTheme = validThemes.includes(String(msg.nextTrackTheme || ''))
        ? (String(msg.nextTrackTheme) as KartTrackTheme)
        : 'volcano';
      const seriesWins: Record<string, number> = {};
      if (msg.seriesWins && typeof msg.seriesWins === 'object') {
        Object.entries(msg.seriesWins as Record<string, unknown>).forEach(([k, v]) => {
          seriesWins[String(k)] = Number(v || 0);
        });
      }
      const seriesHistory = Array.isArray(msg.seriesHistory)
        ? (msg.seriesHistory as Array<{ track: KartTrackTheme; winnerId: string; winnerName: string }>)
        : [];
      this.callbacks.onRaceNextTrack?.({
        trackWinnerId: String(msg.trackWinnerId || ''),
        trackWinnerName: String(msg.trackWinnerName || 'Jugador'),
        finishedTrack,
        nextTrackTheme,
        seriesIndex: Number(msg.seriesIndex || 0),
        totalTracks: Number(msg.totalTracks || 3),
        seriesWins,
        seriesHistory,
        countdownSec: Number(msg.countdownSec || 4),
      });
    } else if (kind === 'race:win') {
      const seriesWins: Record<string, number> = {};
      if (msg.seriesWins && typeof msg.seriesWins === 'object') {
        Object.entries(msg.seriesWins as Record<string, unknown>).forEach(([k, v]) => {
          seriesWins[String(k)] = Number(v || 0);
        });
      }
      const seriesHistory = Array.isArray(msg.seriesHistory)
        ? (msg.seriesHistory as Array<{ track: KartTrackTheme; winnerId: string; winnerName: string }>)
        : [];
      const participantNames: Record<string, string> = {};
      if (msg.participantNames && typeof msg.participantNames === 'object') {
        Object.entries(msg.participantNames as Record<string, unknown>).forEach(([k, v]) => {
          participantNames[String(k)] = String(v || 'Jugador');
        });
      }
      this.callbacks.onRaceWin?.({
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        laps: (msg.laps as Record<string, number>) || {},
        seriesWins: Object.keys(seriesWins).length > 0 ? seriesWins : undefined,
        seriesHistory,
        isGrandPrixCup: Boolean(msg.isGrandPrixCup),
        totalTracks: Number(msg.totalTracks || 3),
        participantNames: Object.keys(participantNames).length > 0 ? participantNames : undefined,
      });
    } else if (kind === 'race:ended') {
      this.callbacks.onRaceEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'equilibrion:invite' && fromOther) {
      this.callbacks.onEquilibrionInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'equilibrion:declined' && fromOther) {
      this.callbacks.onEquilibrionDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'equilibrion:start') {
      const pIds = Array.isArray(msg.participantIds)
        ? (msg.participantIds as unknown[]).map((v) => String(v || '')).filter(Boolean)
        : [String(msg.challengerId || ''), String(msg.opponentId || '')].filter(Boolean);
      const pNames = (msg.participantNames as Record<string, string>) || {
        [String(msg.challengerId || '')]: String(msg.challengerName || 'Jugador'),
        [String(msg.opponentId || '')]: String(msg.opponentName || 'Jugador'),
      };
      this.callbacks.onEquilibrionStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        participantIds: pIds,
        participantNames: pNames,
        countdownSec: Number(msg.countdownSec || 3),
      });
    } else if (kind === 'equilibrion:go') {
      this.callbacks.onEquilibrionGo?.();
    } else if (kind === 'equilibrion:progress') {
      const pid = String(msg.playerId || senderUid);
      if (pid && pid !== this.selfId) {
        this.callbacks.onEquilibrionProgress?.({
          playerId: pid,
          playerName: String(msg.playerName || this.getPlayerName(pid)),
          progressPct: clampNum(Number(msg.progressPct || 0), 0, 100),
          falls: Math.max(0, Math.floor(Number(msg.falls || 0))),
          left: Boolean(msg.left),
        });
      }
    } else if (kind === 'equilibrion:win') {
      const rawStandings = Array.isArray(msg.standings) ? (msg.standings as Array<Record<string, unknown>>) : [];
      this.callbacks.onEquilibrionWin?.({
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        falls: Math.max(0, Math.floor(Number(msg.falls || 0))),
        standings: rawStandings.map((s) => ({
          id: String(s.id || ''),
          name: String(s.name || 'Jugador'),
          progressPct: clampNum(Number(s.progressPct || 0), 0, 100),
          falls: Math.max(0, Math.floor(Number(s.falls || 0))),
        })),
      });
    } else if (kind === 'equilibrion:ended') {
      this.callbacks.onEquilibrionEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'fight:invite' && fromOther) {
      this.callbacks.onFightInvite?.({
        fromId: senderUid,
        fromName: senderName,
        stage: String(msg.stage || 'volcano'),
      });
    } else if (kind === 'fight:declined' && fromOther) {
      this.callbacks.onFightDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'fight:start') {
      this.callbacks.onFightStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        challengerChar: normalizeCharacterId(msg.challengerChar),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        opponentChar: normalizeCharacterId(msg.opponentChar),
        stage: String(msg.stage || 'volcano'),
      });
    } else if (kind === 'fight:state' && fromOther) {
      this.callbacks.onFightState?.({
        fromId: senderUid,
        state: (msg.state as Record<string, unknown>) || {},
      });
    } else if (kind === 'fight:action' && fromOther) {
      this.callbacks.onFightAction?.({
        fromId: senderUid,
        action: (msg.action as Record<string, unknown>) || {},
      });
    } else if (kind === 'fight:ended') {
      this.callbacks.onFightEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'corre_mama:invite' && fromOther) {
      this.callbacks.onCorreMamaInvite?.({
        fromId: senderUid,
        fromName: senderName,
      });
    } else if (kind === 'corre_mama:start') {
      this.callbacks.onCorreMamaStart?.({
        hostId: String(msg.hostId || senderUid),
        hostName: String(msg.hostName || senderName),
      });
    } else if (kind === 'corre_mama:state' && fromOther) {
      this.callbacks.onCorreMamaState?.({
        fromId: senderUid,
        fromName: senderName,
        character: msg.character ? normalizeCharacterId(msg.character) : undefined,
        progress: Number(msg.progress) || 0,
        y: Number(msg.y) || 0,
        hp: Number(msg.hp) || 100,
        ducking: Boolean(msg.ducking),
        boosted: Boolean(msg.boosted),
        botCount:
          msg.botCount === 0 || msg.botCount === 1 || msg.botCount === 2
            ? msg.botCount
            : undefined,
        botCountUpdatedAt:
          typeof msg.botCountUpdatedAt === 'number'
            ? msg.botCountUpdatedAt
            : undefined,
        floor: msg.floor === 2 ? 2 : msg.floor === 1 ? 1 : undefined,
      });
    } else if (kind === 'corre_mama:win') {
      this.callbacks.onCorreMamaWin?.({
        winnerName: String(msg.winnerName || senderName),
      });
    } else if (kind === 'corre_mama:ended') {
      this.callbacks.onCorreMamaEnded?.({
        byId: String(msg.byId || senderUid),
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'chairs:invite' && fromOther) {
      this.callbacks.onChairsInvite?.({
        fromId: senderUid,
        fromName: senderName,
      });
    } else if (kind === 'chairs:start') {
      this.callbacks.onChairsStart?.({
        matchId: String(msg.matchId || ''),
        hostId: String(msg.hostId || senderUid),
        hostName: String(msg.hostName || senderName),
        botCount: typeof msg.botCount === 'number' ? msg.botCount : 2,
        orbitDir: msg.orbitDir === -1 ? -1 : 1,
        musicDurationSec: typeof msg.musicDurationSec === 'number' ? msg.musicDurationSec : 7,
      });
    } else if (kind === 'chairs:state' && fromOther) {
      this.callbacks.onChairsState?.({
        fromId: senderUid,
        fromName: senderName,
        matchId: String(msg.matchId || ''),
        character: msg.character ? normalizeCharacterId(msg.character) : undefined,
        equipped:
          msg.equipped && typeof msg.equipped === 'object'
            ? (msg.equipped as Record<string, boolean>)
            : undefined,
        x: Number(msg.x) || 0,
        y: Number(msg.y) || 0,
        z: Number(msg.z) || 0,
        yaw: Number(msg.yaw) || 0,
        seatedChairIdx: typeof msg.seatedChairIdx === 'number' ? msg.seatedChairIdx : -1,
        isHostSnapshot: Boolean(msg.isHostSnapshot),
        phase:
          msg.phase === 'countdown' ||
          msg.phase === 'music' ||
          msg.phase === 'scramble' ||
          msg.phase === 'round_result' ||
          msg.phase === 'finished'
            ? msg.phase
            : undefined,
        round: typeof msg.round === 'number' ? msg.round : undefined,
        chairsLeft: typeof msg.chairsLeft === 'number' ? msg.chairsLeft : undefined,
        orbitDir: msg.orbitDir === -1 ? -1 : msg.orbitDir === 1 ? 1 : undefined,
        orbitRadius: typeof msg.orbitRadius === 'number' ? msg.orbitRadius : undefined,
        phaseTimer: typeof msg.phaseTimer === 'number' ? msg.phaseTimer : undefined,
        bannerText: typeof msg.bannerText === 'string' ? msg.bannerText : undefined,
        winnerName: typeof msg.winnerName === 'string' ? msg.winnerName : undefined,
        winnerId: typeof msg.winnerId === 'string' ? msg.winnerId : undefined,
        eliminatedIds: Array.isArray(msg.eliminatedIds)
          ? msg.eliminatedIds.map((id) => String(id))
          : undefined,
        chairClaims:
          msg.chairClaims && typeof msg.chairClaims === 'object'
            ? (msg.chairClaims as Record<string, string>)
            : undefined,
        botStates: Array.isArray(msg.botStates)
          ? (msg.botStates as Array<{
              id: string;
              name: string;
              character: CharacterId;
              x: number;
              y: number;
              z: number;
              yaw: number;
              seatedChairIdx: number;
              eliminated: boolean;
            }>)
          : undefined,
      });
    } else if (kind === 'chairs:claim' && fromOther) {
      this.callbacks.onChairsClaim?.({
        matchId: String(msg.matchId || ''),
        playerId: String(msg.playerId || senderUid),
        chairIdx: Number(msg.chairIdx) || 0,
        ts: Number(msg.ts) || Date.now(),
      });
    } else if (kind === 'chairs:ended') {
      this.callbacks.onChairsEnded?.({
        byId: String(msg.byId || senderUid),
        byName: String(msg.byName || senderName),
        matchId: String(msg.matchId || ''),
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
    } else if (kind === 'mini:invite' && fromOther) {
      this.callbacks.onMiniInvite?.({
        fromId: senderUid,
        fromName: senderName,
        screamRoleChoice:
          msg.screamRoleChoice === 'roulette' || msg.screamRoleChoice === 'choose_other'
            ? msg.screamRoleChoice
            : 'choose_self',
        screamPlayerId: msg.screamPlayerId ? String(msg.screamPlayerId) : undefined,
      });
    } else if (kind === 'mini:start') {
      this.callbacks.onMiniStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        countdownSec: Number(msg.countdownSec || 3),
        stomps: (msg.stomps as Record<string, number>) || {},
        screamPlayerId: msg.screamPlayerId ? String(msg.screamPlayerId) : undefined,
        roleMode: msg.roleMode === 'roulette' ? 'roulette' : 'choose',
        screamHp: typeof msg.screamHp === 'number' ? msg.screamHp : 100,
      });
    } else if (kind === 'mini:declined' && fromOther) {
      this.callbacks.onMiniDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'mini:state' && fromOther) {
      this.callbacks.onMiniState?.({
        gx: Number(msg.gx || 520),
        gz: Number(msg.gz || -320),
        gyaw: Number(msg.gyaw || 0),
        footTier: Number(msg.footTier || 0),
        moving: Boolean(msg.moving),
        screamHp: typeof msg.screamHp === 'number' ? msg.screamHp : undefined,
      });
    } else if (kind === 'mini:damage_sync') {
      this.callbacks.onMiniDamage?.({
        damage: Number(msg.damage || 15),
        screamHp: Number(msg.screamHp ?? 100),
        byId: String(msg.byId || senderUid),
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'mini:mask_sync') {
      this.callbacks.onMiniMaskThrow?.({
        sx: Number(msg.sx || 520),
        sz: Number(msg.sz || -320),
        tx: Number(msg.tx || 520),
        tz: Number(msg.tz || -320),
      });
    } else if (kind === 'mini:stomp_sync') {
      this.callbacks.onMiniStomp?.({
        victimId: String(msg.victimId || ''),
        victimName: String(msg.victimName || 'Jugador'),
        sx: Number(msg.sx || 520),
        sz: Number(msg.sz || -320),
        stomps: (msg.stomps as Record<string, number>) || {},
      });
    } else if (kind === 'mini:win') {
      this.callbacks.onMiniWin?.({
        loserId: String(msg.loserId || ''),
        loserName: String(msg.loserName || 'Jugador'),
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        stomps: (msg.stomps as Record<string, number>) || {},
        reason: msg.reason === 'hp_zero' ? 'hp_zero' : 'stomps',
      });
    } else if (kind === 'mini:ended') {
      this.callbacks.onMiniEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'tag:invite' && fromOther) {
      this.callbacks.onTagInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'tag:start') {
      this.callbacks.onTagStart?.({
        challengerId: String(msg.challengerId || ''),
        challengerName: String(msg.challengerName || 'Jugador'),
        opponentId: String(msg.opponentId || ''),
        opponentName: String(msg.opponentName || 'Jugador'),
        itPlayerId: String(msg.itPlayerId || ''),
        durationSec: Number(msg.durationSec || 60),
      });
    } else if (kind === 'tag:declined' && fromOther) {
      this.callbacks.onTagDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'tag:swap') {
      this.callbacks.onTagSwap?.({
        itPlayerId: String(msg.itPlayerId || ''),
        itName: String(msg.itName || 'Jugador'),
        taggerId: String(msg.taggerId || ''),
        taggerName: String(msg.taggerName || 'Jugador'),
      });
    } else if (kind === 'tag:dash' && fromOther) {
      this.callbacks.onTagDash?.({ fromId: senderUid });
    } else if (kind === 'tag:hand' && fromOther) {
      this.callbacks.onTagHandPull?.({
        fromId: senderUid,
        fromName: senderName,
        x: Number(msg.x || 0),
        y: Number(msg.y || 1),
        z: Number(msg.z || 0),
        yaw: Number(msg.yaw || 0),
        tx: Number(msg.tx || 0),
        tz: Number(msg.tz || 0),
      });
    } else if (kind === 'tag:hand_hit') {
      this.callbacks.onTagHandHit?.({
        victimId: String(msg.victimId || ''),
        fromId: senderUid,
        fromName: senderName,
        pullX: Number(msg.pullX || 0),
        pullZ: Number(msg.pullZ || 0),
      });
    } else if (kind === 'sheep:cast') {
      this.callbacks.onSheepCast?.({
        targetId: String(msg.targetId || ''),
        fromId: senderUid,
        fromName: senderName,
        durationSec: clampNum(Number(msg.durationSec || 20), 1, 60),
      });
    } else if (kind === 'tag:win') {
      this.callbacks.onTagWin?.({
        winnerId: String(msg.winnerId || ''),
        winnerName: String(msg.winnerName || 'Jugador'),
        loserId: String(msg.loserId || ''),
        loserName: String(msg.loserName || 'Jugador'),
      });
    } else if (kind === 'tag:ended') {
      this.callbacks.onTagEnded?.({
        byName: String(msg.byName || senderName),
      });
    } else if (kind === 'soccer:invite' && fromOther) {
      this.callbacks.onSoccerInvite?.({ fromId: senderUid, fromName: senderName });
    } else if (kind === 'soccer:declined' && fromOther) {
      this.callbacks.onSoccerDeclined?.({
        fromId: String(msg.fromId || senderUid),
        fromName: String(msg.fromName || senderName),
      });
    } else if (kind === 'soccer:start') {
      this.callbacks.onSoccerStart?.({
        teamAIds: Array.isArray(msg.teamAIds)
          ? msg.teamAIds.map((id) => String(id))
          : [],
        teamBIds: Array.isArray(msg.teamBIds)
          ? msg.teamBIds.map((id) => String(id))
          : [],
        names: (msg.names as Record<string, string>) || {},
        scoreA: Number(msg.scoreA || 0),
        scoreB: Number(msg.scoreB || 0),
        targetGoals: Number(msg.targetGoals || 10),
      });
    } else if (kind === 'soccer:ball' && fromOther) {
      this.callbacks.onSoccerBall?.({
        x: Number(msg.x || 218),
        y: Number(msg.y || 0.45),
        z: Number(msg.z || 0),
        vx: Number(msg.vx || 0),
        vy: Number(msg.vy || 0),
        vz: Number(msg.vz || 0),
        ownerId: String(msg.ownerId || ''),
        ultimateShot: Boolean(msg.ultimateShot),
      });
    } else if (kind === 'soccer:bot_state' && fromOther) {
      const botsRaw = Array.isArray(msg.bots) ? msg.bots : [];
      this.callbacks.onSoccerBotState?.({
        bots: botsRaw.map((b: Record<string, unknown>) => ({
          id: String(b.id || ''),
          team: b.team === 'B' ? 'B' : 'A',
          x: Number(b.x || 218),
          z: Number(b.z || 0),
          yaw: Number(b.yaw || 0),
          moving: Boolean(b.moving),
          sprint: Boolean(b.sprint),
        })),
      });
    } else if (kind === 'soccer:goal') {
      this.callbacks.onSoccerGoal?.({
        team: msg.team === 'B' ? 'B' : 'A',
        scorerName: String(msg.scorerName || 'Jugador'),
        scoreA: Number(msg.scoreA || 0),
        scoreB: Number(msg.scoreB || 0),
        ultimateA: Boolean(msg.ultimateA),
        ultimateB: Boolean(msg.ultimateB),
      });
    } else if (kind === 'soccer:win') {
      this.callbacks.onSoccerWin?.({
        winnerTeam: msg.winnerTeam === 'B' ? 'B' : 'A',
        scoreA: Number(msg.scoreA || 0),
        scoreB: Number(msg.scoreB || 0),
      });
    } else if (kind === 'soccer:ended') {
      this.callbacks.onSoccerEnded?.({
        byName: String(msg.byName || senderName),
      });
    }
  }

  // --- Public Methods ---
  public setCallbacks(nextCallbacks: OnlineClientCallbacks) {
    this.callbacks = nextCallbacks;
    this.emitVoiceState();
  }

  public async enableVoiceChat(): Promise<boolean> {
    if (this.closedByUser) return false;
    // Unlock AudioContext and any queued remote <audio> elements synchronously inside user gesture
    this.ensureAudioContext();
    this.unlockAllAudio();

    if (this.voiceEnabled && this.localAudioStream) {
      this.setVoiceMuted(false);
      this.unlockAllAudio();
      return true;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      this.voiceError = 'Tu navegador o dispositivo no soporta micrófono';
      this.voiceConnecting = false;
      this.emitVoiceState();
      return false;
    }

    this.voiceConnecting = true;
    this.voiceError = null;
    this.emitVoiceState();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      if (this.closedByUser) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      this.localAudioStream = stream;
      this.voiceEnabled = true;
      this.voiceConnecting = false;
      this.voiceMuted = false;
      this.voiceError = null;
      stream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });

      this.setupSelfAnalyser();

      // Resume remote audio elements & hook analysers if peers already sent audio
      this.peers.forEach((entry, pid) => {
        if (entry.remoteAudio) {
          this.tryPlayRemoteAudio(entry);
        }
        if (entry.remoteStream && !this.peerAnalysers.has(pid)) {
          this.setupPeerAnalyser(pid, entry.remoteStream);
        }
      });

      // Attach audio to existing peers and connect any peers missing a PeerConnection
      const peerIds = new Set<string>([
        ...Array.from(this.peers.keys()),
        ...Array.from(this.knownPlayers.keys()),
      ]);
      peerIds.forEach((pid) => {
        if (pid !== this.selfId) {
          void this.renegotiatePeer(pid);
        }
      });

      this.emitVoiceState();
      return true;
    } catch {
      this.voiceConnecting = false;
      this.voiceEnabled = false;
      this.voiceError = 'Permiso de micrófono denegado o no disponible';
      this.emitVoiceState();
      return false;
    }
  }

  public disableVoiceChat() {
    this.teardownSelfAnalyser();
    if (this.localAudioStream) {
      this.localAudioStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore stop error
        }
      });
      this.localAudioStream = null;
    }
    this.voiceEnabled = false;
    this.voiceConnecting = false;
    this.voiceMuted = false;
    this.voiceError = null;

    this.peers.forEach((entry, pid) => {
      if (entry.audioSenders.length > 0) {
        const transceivers = entry.pc.getTransceivers();
        for (const sender of entry.audioSenders) {
          try {
            void sender.replaceTrack(null).catch(() => {});
            const tr = transceivers.find((t) => t.sender === sender);
            if (tr && tr.direction === 'sendrecv') {
              tr.direction = 'recvonly';
            }
          } catch {
            // Ignore replaceTrack error
          }
        }
        void this.renegotiatePeer(pid);
      }
    });

    if (this.peerAnalysers.size === 0) {
      this.stopVoiceMeterTimer();
    }
    this.emitVoiceState();
  }

  public setVoiceMuted(muted: boolean) {
    this.voiceMuted = Boolean(muted);
    if (!this.voiceMuted) {
      this.ensureAudioContext();
      this.unlockAllAudio();
    }
    if (this.localAudioStream) {
      this.localAudioStream.getAudioTracks().forEach((t) => {
        t.enabled = !this.voiceMuted;
      });
    }
    if (this.voiceMuted) {
      this.speakingPeersSet.delete(this.selfId);
    }
    this.emitVoiceState();
  }

  public setVoiceDeafened(deafened: boolean) {
    this.voiceDeafened = Boolean(deafened);
    if (!this.voiceDeafened) {
      this.ensureAudioContext();
    }
    this.peers.forEach((entry, pid) => {
      if (entry.fallbackAudioGain) {
        entry.fallbackAudioGain.gain.value = this.voiceDeafened ? 0 : 1;
      }
      if (entry.remoteAudio) {
        entry.remoteAudio.muted = this.voiceDeafened;
        if (!this.voiceDeafened) {
          this.tryPlayRemoteAudio(entry);
        }
      }
      if (this.voiceDeafened) {
        this.speakingPeersSet.delete(pid);
      }
    });
    this.emitVoiceState();
  }

  public clearVoiceError() {
    if (this.voiceError) {
      this.voiceError = null;
      this.emitVoiceState();
    }
  }

  public isConnected(): boolean {
    return Boolean(this.mqtt?.isConnected());
  }

  public getP2PCount(): number {
    return this.getOpenP2PCount();
  }

  public getIsHost(): boolean {
    return this.isHost;
  }

  public getReadyMap(): Record<string, boolean> {
    const out: Record<string, boolean> = {};
    this.readyByPlayer.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }

  public getSnapshotForGame() {
    return {
      selfId: this.selfId,
      code: this.roomCode,
      players: Array.from(this.knownPlayers.values()),
      doors: { ...this.currentDoors },
      broken: { ...this.currentBroken },
      chalkboards: { ...this.currentChalkboards },
    };
  }

  public sendLobbyReady(ready: boolean) {
    this.readyByPlayer.set(this.selfId, Boolean(ready));
    this.emitEvent('lobby:ready', { ready: Boolean(ready) });
  }

  public sendLobbyCountdown(seconds: number) {
    this.emitEvent('lobby:countdown', { seconds: Math.round(seconds) });
  }

  public sendPlayerUpdate(state: Omit<RemotePlayerState, 'id'>) {
    if (this.closedByUser) return;

    const qx = Math.round(clampNum(state.x, -950, 950) * 100) / 100;
    const qy = Math.round(clampNum(state.y, -90, 450) * 100) / 100;
    const qz = Math.round(clampNum(state.z, -950, 950) * 100) / 100;
    const qyaw = Math.round(normalizeYaw(state.yaw) * 100) / 100;
    const isDwarf = Boolean(state.isDwarf);
    const isSheep = Boolean(state.isSheep);
    const carryingId = state.carryingId ? String(state.carryingId).slice(0, 60) : '';
    const carriedById = state.carriedById ? String(state.carriedById).slice(0, 60) : '';
    const punchActive = state.punchTimer > 0.18;

    const cleanPayload: Omit<RemotePlayerState, 'id'> = {
      name: sanitizeName(state.name),
      character: normalizeCharacterId(state.character),
      turnoColor: normalizeTurnoColorMode(state.turnoColor),
      x: qx,
      y: qy,
      z: qz,
      yaw: qyaw,
      isMoving: Boolean(state.isMoving),
      isSitting: Boolean(state.isSitting),
      isSliding: Boolean(state.isSliding),
      isLying: Boolean(state.isLying),
      isSleeping: Boolean(state.isSleeping),
      punchTimer: Math.round(clampNum(state.punchTimer, 0, 5) * 100) / 100,
      emote: sanitizeEmoteId(state.emote),
      emoteSeq: Math.max(0, Math.round(Number(state.emoteSeq || 0))),
      equipped: sanitizeEquipped(state.equipped),
      ...(isDwarf ? { isDwarf: true } : {}),
      ...(isSheep ? { isSheep: true } : {}),
      ...(carryingId ? { carryingId } : {}),
      ...(carriedById ? { carriedById } : {}),
    };
    this.lastSelfState = cleanPayload;

    const now = Date.now();
    const moved =
      !Number.isFinite(this.lastSentX) ||
      Math.abs(qx - this.lastSentX) > 0.03 ||
      Math.abs(qy - this.lastSentY) > 0.03 ||
      Math.abs(qz - this.lastSentZ) > 0.03 ||
      Math.abs(qyaw - this.lastSentYaw) > 0.04;
    const stateChanged =
      cleanPayload.isSitting !== this.lastSittingFlag ||
      cleanPayload.isSliding !== this.lastSlidingFlag ||
      Boolean(cleanPayload.isLying) !== this.lastLyingFlag ||
      Boolean(cleanPayload.isSleeping) !== this.lastSleepingFlag ||
      cleanPayload.character !== this.lastCharacter ||
      isDwarf !== this.lastDwarfFlag ||
      isSheep !== this.lastSheepFlag ||
      carryingId !== this.lastCarryingId ||
      carriedById !== this.lastCarriedById ||
      (punchActive && !this.lastPunchActive) ||
      (cleanPayload.emoteSeq || 0) !== this.lastEmoteSeqSent;

    // Rate-limit P2P updates (18 Hz moving, 1.5 Hz idle heartbeat) to eliminate mobile lag spikes!
    const p2pMinMs = moved ? 55 : 680;
    let p2pActive = this.knownPlayers.size > 0 && this.getOpenP2PCount() >= this.knownPlayers.size;
    if (stateChanged || now - this.lastP2pPosSentMs >= p2pMinMs) {
      this.lastP2pPosSentMs = now;
      p2pActive = this.broadcastP2P('p2p:player', cleanPayload, false);
      this.lastSentX = qx;
      this.lastSentY = qy;
      this.lastSentZ = qz;
      this.lastSentYaw = qyaw;
    }

    const mqttMinMs = p2pActive ? 2800 : moved ? 105 : 1200;
    if (!stateChanged && now - this.lastMqttPosSentMs < mqttMinMs) {
      this.lastPunchActive = punchActive;
      return;
    }

    this.lastSittingFlag = cleanPayload.isSitting;
    this.lastSlidingFlag = cleanPayload.isSliding;
    this.lastLyingFlag = Boolean(cleanPayload.isLying);
    this.lastSleepingFlag = Boolean(cleanPayload.isSleeping);
    this.lastCharacter = cleanPayload.character;
    this.lastDwarfFlag = isDwarf;
    this.lastSheepFlag = isSheep;
    this.lastCarryingId = carryingId;
    this.lastCarriedById = carriedById;
    this.lastPunchActive = punchActive;
    this.lastEmoteSeqSent = cleanPayload.emoteSeq || 0;
    this.publishSelfPos();
  }

  public sendDoor(id: string, isOpen: boolean) {
    const cleanId = String(id || '').slice(0, 80);
    if (!cleanId) return;
    this.currentDoors[cleanId] = Boolean(isOpen);
    this.emitEvent('world:door', { id: cleanId, isOpen: Boolean(isOpen) });
  }

  public sendChalkboard(id: string, chalkIndex: number) {
    const cleanId = String(id || '').slice(0, 80);
    if (!cleanId) return;
    const idx = Number(chalkIndex || 0) % 4;
    this.currentChalkboards[cleanId] = idx;
    this.emitEvent('world:chalkboard', { id: cleanId, chalkIndex: idx });
  }

  public sendBreak(id: string, destroyed: boolean) {
    const cleanId = String(id || '').slice(0, 80);
    if (!cleanId) return;
    if (destroyed) this.currentBroken[cleanId] = true;
    this.emitEvent('world:break', { id: cleanId, destroyed: Boolean(destroyed) });
  }

  public sendRepair() {
    this.currentBroken = {};
    this.currentDoors = {};
    this.emitEvent('world:repair', {});
  }

  public sendHitPlayer(targetId: string, knockX: number, knockZ: number) {
    this.emitEvent(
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
    this.emitEvent('chat:send', { text: clean });
  }

  public sendDuelInvite(targetId: string) {
    this.emitEvent('duel:invite', {}, targetId);
  }

  public sendDuelResponse(targetId: string, accepted: boolean) {
    this.emitEvent('duel:response', { targetId, accepted });
  }

  public sendDuelPoint() {
    this.emitEvent('duel:point', {});
  }

  public sendDuelAction(payload: {
    kind: 'break' | 'stinky_throw' | 'stinky_hit' | 'pet_dog' | 'arrested' | 'weapon';
    winIndex?: number;
    weapon?: string;
    targetId?: string;
    x?: number;
    y?: number;
    z?: number;
    vx?: number;
    vy?: number;
    vz?: number;
  }) {
    if (!this.broadcastP2P('duel:action', payload, true)) {
      this.emitEvent('duel:action', payload);
    }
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
      this.emitEvent('apple:throw', payload);
    }
  }

  public sendManzanotasInvite(targetId: string) {
    this.emitEvent('manzanotas:invite', {}, targetId);
  }

  public sendManzanotasResponse(targetId: string, accepted: boolean) {
    this.emitEvent('manzanotas:response', { targetId, accepted });
  }

  public sendManzanotasHit(victimId: string) {
    this.emitEvent('manzanotas:hit', { victimId });
  }

  public sendManzanotasAction(kind: 'slash' | 'dodge', yaw: number) {
    const payload = { kind, yaw: normalizeYaw(yaw) };
    if (!this.broadcastP2P('manzanotas:action', payload, true)) {
      this.emitEvent('manzanotas:action', payload);
    }
  }

  public sendManzanotasStop() {
    this.emitEvent('manzanotas:stop', {});
  }

  public sendLavaInvite(targetId: string) {
    this.emitEvent('lava:invite', {}, targetId);
  }

  public sendLavaResponse(targetId: string, accepted: boolean) {
    this.emitEvent('lava:response', { targetId, accepted });
  }

  public sendLavaBurned() {
    this.emitEvent('lava:burned', {});
  }

  public sendLavaStop() {
    this.emitEvent('lava:stop', {});
  }

  public sendRopeInvite(targetId: string) {
    this.emitEvent('rope:invite', {}, targetId);
  }

  public sendRopeResponse(targetId: string, accepted: boolean) {
    this.emitEvent('rope:response', { targetId, accepted });
  }

  public sendRopeHit() {
    this.emitEvent('rope:hit', {});
  }

  public sendRopeStop() {
    this.emitEvent('rope:stop', {});
  }

  public sendPlayerSlap(targetId: string, dirX: number, dirZ: number) {
    this.emitEvent('player:slap', { targetId, dirX, dirZ });
  }

  public sendParkLobbyState(payload: {
    seatIndex: number;
    ready: boolean;
    selectedGame: MultiplayerGameId;
    botCount: number;
    character: CharacterId;
  }) {
    this.emitEvent('park:lobby', payload);
  }

  public sendParkLaunch(payload: {
    selectedGame: MultiplayerGameId;
    botCount: number;
    participants: string[];
  }) {
    this.emitEvent('park:launch', payload);
  }

  public sendRaceInvite(targetId: string, trackTheme?: KartTrackChoice) {
    this.emitEvent('race:invite', { trackTheme: trackTheme || 'volcano' }, targetId);
  }

  public sendRaceResponse(
    targetId: string,
    accepted: boolean,
    trackTheme?: KartTrackChoice
  ) {
    this.emitEvent('race:response', {
      targetId,
      accepted,
      trackTheme: trackTheme || 'volcano',
    });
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
    shieldTimer?: number;
    shieldsLeft?: number;
    hasGiantPurple?: boolean;
    missileTimer?: number;
    hasRottenTomato?: boolean;
    hasMissileTomato?: boolean;
  }) {
    const clean = {
      x: clampNum(payload.x, -950, 950),
      z: clampNum(payload.z, -950, 950),
      yaw: normalizeYaw(payload.yaw),
      speed: clampNum(payload.speed, -100, 150),
      turboTimer: clampNum(payload.turboTimer, 0, 20),
      spinTimer: clampNum(payload.spinTimer, 0, 20),
      lap: Math.max(1, Math.min(10, Math.round(payload.lap || 1))),
      applesLeft: Math.max(0, Math.min(3, Math.round(payload.applesLeft ?? 0))),
      shieldTimer: clampNum(payload.shieldTimer ?? 0, 0, 5),
      shieldsLeft: Math.max(0, Math.min(2, Math.round(payload.shieldsLeft ?? 0))),
      hasGiantPurple: Boolean(payload.hasGiantPurple),
      missileTimer: clampNum(payload.missileTimer ?? 0, 0, 10),
      hasRottenTomato: Boolean(payload.hasRottenTomato),
      hasMissileTomato: Boolean(payload.hasMissileTomato),
    };
    const p2pOk = this.broadcastP2P('race:kart', clean, false);
    if (!p2pOk) {
      const now = Date.now();
      if (now - this.lastMqttRaceSentMs >= 90) {
        this.lastMqttRaceSentMs = now;
        this.emitEvent('race:kart', clean);
      }
    }
  }

  public sendRaceApple(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    isGiantPurple = false
  ) {
    const clean = {
      x: clampNum(x, -950, 950),
      y: clampNum(y, -90, 450),
      z: clampNum(z, -950, 950),
      vx: clampNum(vx, -120, 120),
      vy: clampNum(vy, -120, 120),
      vz: clampNum(vz, -120, 120),
      isGiantPurple: Boolean(isGiantPurple),
    };
    if (!this.broadcastP2P('race:apple', clean, true)) {
      this.emitEvent('race:apple', clean);
    }
  }

  public sendRaceAppleHit(victimId: string) {
    this.emitEvent('race:apple_hit', {
      attackerId: this.selfId,
      attackerName: sanitizeName(this.joinPayload.name),
      victimId,
    });
  }

  public sendRaceRottenDrop(hazardId: string, x: number, z: number) {
    this.emitEvent('race:rotten_drop', {
      hazardId,
      ownerId: this.selfId,
      ownerName: sanitizeName(this.joinPayload.name),
      x: clampNum(x, -950, 950),
      z: clampNum(z, -950, 950),
    });
  }

  public sendRaceRottenClear(hazardId: string) {
    this.emitEvent('race:rotten_clear', { hazardId });
  }

  public sendRaceLap(lap: number) {
    this.emitEvent('race:lap', { lap });
  }

  public sendRaceStop() {
    this.emitEvent('race:stop', {});
  }

  public sendEquilibrionInvite(targetId: string) {
    this.emitEvent('equilibrion:invite', {}, targetId);
  }

  public sendEquilibrionResponse(targetId: string, accepted: boolean) {
    this.emitEvent('equilibrion:response', { targetId, accepted });
  }

  public sendEquilibrionProgress(progressPct: number, falls: number) {
    this.emitEvent('equilibrion:progress', {
      playerId: this.selfId,
      playerName: sanitizeName(this.joinPayload.name),
      progressPct: clampNum(Math.round(progressPct), 0, 100),
      falls: Math.max(0, Math.floor(falls)),
    });
  }

  public sendEquilibrionFinish(falls: number) {
    this.emitEvent('equilibrion:finish', {
      falls: Math.max(0, Math.floor(falls)),
    });
  }

  public sendEquilibrionStop() {
    this.emitEvent('equilibrion:stop', {});
  }

  public sendFightInvite(targetId: string, stage = 'volcano') {
    this.emitEvent('fight:invite', { stage }, targetId);
  }

  public sendFightResponse(targetId: string, accepted: boolean, stage = 'volcano') {
    this.emitEvent('fight:response', { targetId, accepted, stage });
  }

  public sendFightState(state: Record<string, unknown>) {
    this.emitEvent('fight:state', { state });
  }

  public sendFightAction(action: Record<string, unknown>) {
    this.emitEvent('fight:action', { action });
  }

  public sendFightStop() {
    this.emitEvent('fight:stop', {});
  }

  public sendCorreMamaInvite(targetId?: string) {
    this.emitEvent('corre_mama:invite', {}, targetId);
  }

  public sendCorreMamaStart() {
    this.emitEvent('corre_mama:start', {
      hostId: this.selfId,
      hostName: this.lastSelfState?.name || 'Jugador',
    });
  }

  public sendCorreMamaState(state: {
    character?: CharacterId;
    progress: number;
    y: number;
    hp: number;
    ducking: boolean;
    boosted: boolean;
    botCount?: 0 | 1 | 2;
    botCountUpdatedAt?: number;
    floor?: 1 | 2;
  }) {
    this.emitEvent('corre_mama:state', state);
  }

  public sendCorreMamaWin() {
    this.emitEvent('corre_mama:win', {
      winnerName: this.lastSelfState?.name || 'Equipo',
    });
  }

  public sendCorreMamaStop() {
    this.emitEvent('corre_mama:ended', {
      byId: this.selfId,
      byName: this.lastSelfState?.name || 'Jugador',
    });
  }

  public sendChairsInvite(targetId?: string) {
    this.emitEvent('chairs:invite', {}, targetId);
  }

  public sendChairsStart(payload: {
    matchId: string;
    botCount: number;
    orbitDir: 1 | -1;
    musicDurationSec: number;
  }) {
    this.emitEvent('chairs:start', {
      ...payload,
      hostId: this.selfId,
      hostName: this.lastSelfState?.name || 'Jugador',
    });
  }

  public sendChairsState(state: Record<string, unknown>) {
    this.emitEvent('chairs:state', state);
  }

  public sendChairsClaim(matchId: string, chairIdx: number) {
    this.emitEvent('chairs:claim', {
      matchId,
      playerId: this.selfId,
      chairIdx,
      ts: Date.now(),
    });
  }

  public sendChairsStop(matchId: string) {
    this.emitEvent('chairs:ended', {
      matchId,
      byId: this.selfId,
      byName: this.lastSelfState?.name || 'Jugador',
    });
  }

  public sendRabbitInvite(targetId: string) {
    this.emitEvent('rabbit:invite', {}, targetId);
  }

  public sendRabbitResponse(targetId: string, accepted: boolean) {
    this.emitEvent('rabbit:response', { targetId, accepted });
  }

  public sendRabbitClaim(spotIndex: number) {
    this.emitEvent('rabbit:claim', { spotIndex });
  }

  public sendRabbitStop() {
    this.emitEvent('rabbit:stop', {});
  }

  public sendMiniInvite(
    targetId: string,
    screamRoleChoice: 'choose_self' | 'choose_other' | 'roulette' = 'choose_self',
    screamPlayerId?: string
  ) {
    this.emitEvent(
      'mini:invite',
      { screamRoleChoice, screamPlayerId: screamPlayerId || this.selfId },
      targetId
    );
  }

  public sendMiniResponse(
    targetId: string,
    accepted: boolean,
    screamRoleChoice: 'choose_self' | 'choose_other' | 'roulette' = 'choose_self',
    screamPlayerId?: string
  ) {
    this.emitEvent('mini:response', {
      targetId,
      accepted,
      screamRoleChoice,
      screamPlayerId,
    });
  }

  public sendMiniState(payload: {
    gx: number;
    gz: number;
    gyaw: number;
    footTier: number;
    moving: boolean;
    screamHp?: number;
  }) {
    const clean = {
      gx: clampNum(payload.gx, -950, 950),
      gz: clampNum(payload.gz, -950, 950),
      gyaw: normalizeYaw(payload.gyaw),
      footTier: Math.max(0, Math.min(20, Math.round(payload.footTier || 0))),
      moving: Boolean(payload.moving),
      screamHp:
        typeof payload.screamHp === 'number'
          ? Math.max(0, Math.min(100, Math.round(payload.screamHp)))
          : undefined,
    };
    const p2pOk = this.broadcastP2P('mini:state', clean, false);
    if (!p2pOk) {
      const now = Date.now();
      if (now - this.lastMqttMiniSentMs >= 100) {
        this.lastMqttMiniSentMs = now;
        this.emitEvent('mini:state', clean);
      }
    }
  }

  public sendMiniDamage(damage: number) {
    this.emitEvent('mini:damage', {
      damage: Math.max(1, Math.min(50, Math.round(damage))),
    });
  }

  public sendMiniMaskThrow(sx: number, sz: number, tx: number, tz: number) {
    this.emitEvent('mini:mask_throw', {
      sx: clampNum(sx, -950, 950),
      sz: clampNum(sz, -950, 950),
      tx: clampNum(tx, -950, 950),
      tz: clampNum(tz, -950, 950),
    });
  }

  public sendMiniStomp(victimId: string, sx: number, sz: number) {
    this.emitEvent('mini:stomp', {
      victimId,
      sx: clampNum(sx, -950, 950),
      sz: clampNum(sz, -950, 950),
    });
  }

  public sendMiniStop() {
    this.emitEvent('mini:stop', {});
  }

  public sendTagInvite(targetId: string) {
    this.emitEvent('tag:invite', {}, targetId);
  }

  public sendTagResponse(targetId: string, accepted: boolean) {
    this.emitEvent('tag:response', { targetId, accepted });
  }

  public sendTagHit(taggedId: string) {
    this.emitEvent('tag:hit', { taggedId });
  }

  public sendTagDash() {
    if (!this.broadcastP2P('tag:dash', {}, true)) {
      this.emitEvent('tag:dash', {});
    }
  }

  public sendTagHandPull(
    x: number,
    y: number,
    z: number,
    yaw: number,
    tx: number,
    tz: number
  ) {
    const clean = {
      x: clampNum(x, -950, 950),
      y: clampNum(y, -90, 450),
      z: clampNum(z, -950, 950),
      yaw: normalizeYaw(yaw),
      tx: clampNum(tx, -950, 950),
      tz: clampNum(tz, -950, 950),
    };
    if (!this.broadcastP2P('tag:hand', clean, true)) {
      this.emitEvent('tag:hand', clean);
    }
  }

  public sendTagHandHit(victimId: string, pullX: number, pullZ: number) {
    this.emitEvent('tag:hand_hit', {
      victimId,
      pullX: clampNum(pullX, -950, 950),
      pullZ: clampNum(pullZ, -950, 950),
    });
  }

  public sendSheepCast(targetId: string, durationSec = 20) {
    const clean = {
      targetId: String(targetId || '').slice(0, 80),
      durationSec: clampNum(durationSec, 1, 60),
    };
    this.broadcastP2P('sheep:cast', clean, true);
    this.emitEvent('sheep:cast', clean);
  }

  public sendTagStop() {
    this.emitEvent('tag:stop', {});
  }

  public sendSoccerInvite(targetId: string) {
    this.emitEvent('soccer:invite', {}, targetId);
  }

  public sendSoccerResponse(targetId: string, accepted: boolean) {
    this.emitEvent('soccer:response', { targetId, accepted });
  }

  public sendSoccerBall(payload: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    ownerId: string;
    ultimateShot: boolean;
  }) {
    const clean = {
      x: clampNum(payload.x, -950, 950),
      y: clampNum(payload.y, -20, 120),
      z: clampNum(payload.z, -950, 950),
      vx: clampNum(payload.vx, -120, 120),
      vy: clampNum(payload.vy, -120, 120),
      vz: clampNum(payload.vz, -120, 120),
      ownerId: String(payload.ownerId || '').slice(0, 48),
      ultimateShot: Boolean(payload.ultimateShot),
    };
    const p2pOk = this.broadcastP2P('soccer:ball', clean, false);
    if (!p2pOk) {
      const now = Date.now();
      if (now - this.lastMqttSoccerSentMs >= 75) {
        this.lastMqttSoccerSentMs = now;
        this.emitEvent('soccer:ball', clean);
      }
    }
  }

  public sendSoccerBotState(
    bots: Array<{
      id: string;
      team: 'A' | 'B';
      x: number;
      z: number;
      yaw: number;
      moving: boolean;
      sprint: boolean;
    }>
  ) {
    const clean = {
      bots: bots.slice(0, 4).map((b) => ({
        id: String(b.id).slice(0, 24),
        team: b.team,
        x: clampNum(b.x, -950, 950),
        z: clampNum(b.z, -950, 950),
        yaw: normalizeYaw(b.yaw),
        moving: Boolean(b.moving),
        sprint: Boolean(b.sprint),
      })),
    };
    if (!this.broadcastP2P('soccer:bot_state', clean, false)) {
      this.emitEvent('soccer:bot_state', clean);
    }
  }

  public sendSoccerGoalClaim(team: 'A' | 'B', scorerName: string) {
    this.emitEvent('soccer:goal_claim', {
      team,
      scorerName: sanitizeName(scorerName),
    });
  }

  public sendSoccerStop() {
    this.emitEvent('soccer:stop', {});
  }

  public close() {
    if (this.closedByUser) return;
    this.closedByUser = true;
    this.detachAudioUnlockListeners();
    this.stopLavaTimers();
    this.stopRopeTimers();
    this.stopRaceTimers();
    this.stopEquilibrionTimers();
    this.stopMiniTimers();
    this.stopTagTimers();
    this.stopSoccerMatch();
    this.stopVoiceMeterTimer();
    this.teardownSelfAnalyser();
    if (this.localAudioStream) {
      this.localAudioStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      });
      this.localAudioStream = null;
    }

    window.clearInterval(this.lobbyHeartbeatTimer);
    window.clearInterval(this.helloRetryTimer);
    window.clearInterval(this.prunePeersTimer);

    if (this.mqtt?.isConnected()) {
      this.emitEvent('player:left', {});
      if (this.isHost) {
        this.mqtt.publish(this.lobbyTopic, '', true);
      }
    }

    Array.from(this.peers.keys()).forEach((pid) => this.closePeer(pid));
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      void this.audioCtx.close().catch(() => {});
    }
    this.audioCtx = null;
    this.mqtt?.close();
    this.mqtt = null;
  }
}
