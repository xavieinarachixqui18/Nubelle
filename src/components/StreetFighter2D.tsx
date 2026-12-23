import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import type { CharacterId } from '../three/buildBlackDogModel';
import type { KartTrackTheme } from '../three/buildKartTrack';
import {
  CHAR_COMBO_SEQUENCES,
  drawEnergyOrb32,
  drawFighterSprite32,
  FIGHTER_META,
  FIGHTER_ROSTER,
  STRIKE_SPECS,
  type FighterPose,
  type StrikeMoveKind,
} from '../utils/fighterSprites32';
import {
  drawFighterStage32,
  FIGHTER_STAGES,
} from '../utils/fighterStages32';

export interface FightSyncPayload {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  ultra: number;
  facing: 1 | -1;
  pose: FighterPose;
  comboStep: number;
  blocking: boolean;
  seq: number;
}

export interface FightActionPayload {
  kind: 'strike' | 'grab' | 'energy' | 'ultra' | 'throw_hit';
  step?: number;
  x?: number;
  y?: number;
  facing?: 1 | -1;
}

interface StreetFighter2DProps {
  p1Character: CharacterId;
  p1Name: string;
  p2Character?: CharacterId;
  p2Name?: string;
  initialStage?: KartTrackTheme;
  isOnline?: boolean;
  localIsP1?: boolean;
  sfxEnabled?: boolean;
  volume?: number;
  onSendState?: (state: FightSyncPayload) => void;
  onSendAction?: (action: FightActionPayload) => void;
  remoteStateRef?: React.MutableRefObject<FightSyncPayload | null>;
  remoteActionQueueRef?: React.MutableRefObject<FightActionPayload[]>;
  onWinReward?: () => void;
  onClose: () => void;
}

const LOGICAL_W = 1024;
const LOGICAL_H = 576;
const GROUND_Y = 468;
const STAGE_MIN_X = 76;
const STAGE_MAX_X = LOGICAL_W - 76;
const GRAVITY = 2150;
const MAX_HP = 1000;

interface FighterState {
  char: CharacterId;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  trailHp: number;
  ultra: number; // 0..100
  pose: FighterPose;
  poseTimer: number;
  comboStep: number; // 0, 1, 2, 3
  comboWindow: number;
  hitConfirmed: boolean;
  hitstun: number;
  blockstun: number;
  blocking: boolean;
  invuln: number;
  flash: number;
  roundsWon: number;
  comboCount: number;
  comboDisplayTimer: number;
  isBotGray: boolean;
  ultraFirePending: boolean;
  energyCd: number;
  grabThrowTimer: number;
  wallBouncePending: boolean;
}

interface EnergyOrb {
  id: number;
  ownerIsP1: boolean;
  char: CharacterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  radius: number;
  damage: number;
  isUltra: boolean;
  life: number;
  age: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  age: number;
  shape: 'circle' | 'spark' | 'ring';
}

interface Afterimage {
  char: CharacterId;
  pose: FighterPose;
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  alpha: number;
}

function createFighter(
  char: CharacterId,
  name: string,
  x: number,
  facing: 1 | -1,
  isBotGray: boolean
): FighterState {
  return {
    char,
    name,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: MAX_HP,
    trailHp: MAX_HP,
    ultra: 25,
    pose: 'idle',
    poseTimer: 0,
    comboStep: 0,
    comboWindow: 0,
    hitConfirmed: false,
    hitstun: 0,
    blockstun: 0,
    blocking: false,
    invuln: 0,
    flash: 0,
    roundsWon: 0,
    comboCount: 0,
    comboDisplayTimer: 0,
    isBotGray,
    ultraFirePending: false,
    energyCd: 0,
    grabThrowTimer: 0,
    wallBouncePending: false,
  };
}

class ArcadeFightAudio {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmVol = 0.75;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private playPianoNote(
    ctx: AudioContext,
    freq: number,
    when: number,
    dur: number,
    gainLevel: number,
    bright = true
  ) {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    // Rock-piano tone: percussive hammered attack with warm + bright harmonics
    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 1.003, when);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright ? 3600 : 1500, when);
    filter.frequency.exponentialRampToValueAtTime(bright ? 950 : 420, when + dur);

    const amp = Math.max(0.0005, gainLevel);
    g.gain.setValueAtTime(0.0005, when);
    g.gain.linearRampToValueAtTime(amp, when + 0.008);
    g.gain.exponentialRampToValueAtTime(amp * 0.35, when + Math.min(0.09, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);

    osc1.start(when);
    osc2.start(when);
    osc1.stop(when + dur + 0.02);
    osc2.stop(when + dur + 0.02);
  }

  private playRockDrum(ctx: AudioContext, isKick: boolean, when: number, gainLevel: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (isKick) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, when);
      osc.frequency.exponentialRampToValueAtTime(46, when + 0.11);
      g.gain.setValueAtTime(Math.max(0.0005, gainLevel * 1.15), when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, when);
      osc.frequency.exponentialRampToValueAtTime(110, when + 0.055);
      g.gain.setValueAtTime(Math.max(0.0005, gainLevel * 0.55), when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.06);
    }
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + 0.13);
  }

  startRockPianoBgm(vol: number) {
    this.bgmVol = vol;
    if (this.bgmTimer !== null) return;
    const ctx = this.ensure();
    if (!ctx) return;

    // Energetic 160 BPM rock-'n'-roll piano progression (Am -> F -> G -> E7)
    const bassProg = [
      110, 220, 110, 220, 130.81, 261.63, 146.83, 293.66, // Am boogie walk
      87.31, 174.61, 87.31, 174.61, 98.0, 196.0, 110, 220, // F -> G lift
      98.0, 196.0, 98.0, 196.0, 110, 220, 123.47, 246.94, // G rock drive
      82.41, 164.81, 98.0, 196.0, 103.83, 207.65, 123.47, 246.94, // E7 turnaround
    ];
    const chordProg: (number[] | null)[] = [
      [440, 523.25, 659.25], null, [440, 523.25, 659.25], [440, 523.25, 659.25],
      null, [523.25, 659.25, 783.99], [440, 523.25, 659.25], null,
      [349.23, 440, 523.25], null, [349.23, 440, 523.25], [392.0, 493.88, 587.33],
      null, [392.0, 493.88, 587.33], [440, 523.25, 659.25], null,
      [392.0, 493.88, 587.33], null, [392.0, 493.88, 587.33], [392.0, 493.88, 587.33],
      null, [493.88, 587.33, 783.99], [392.0, 493.88, 587.33], null,
      [329.63, 415.3, 493.88, 659.25], null, [415.3, 493.88, 659.25], null,
      [523.25, 659.25, 830.61], [493.88, 587.33, 783.99], [440, 523.25, 659.25], [415.3, 493.88, 659.25],
    ];
    const leadRiff = [
      880, 0, 1046.5, 987.77, 880, 783.99, 880, 0,
      698.46, 0, 880, 783.99, 698.46, 659.25, 783.99, 0,
      783.99, 987.77, 1174.66, 0, 1046.5, 987.77, 880, 783.99,
      659.25, 830.61, 987.77, 1318.51, 1174.66, 1046.5, 987.77, 830.61,
    ];

    this.bgmStep = 0;
    const stepMs = 108;
    const tickStep = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      const idx = this.bgmStep % 32;
      const t = this.ctx.currentTime + 0.02;
      const master = Math.max(0.01, this.bgmVol * 0.14);

      // Driving left-hand rock piano octave bass
      this.playPianoNote(this.ctx, bassProg[idx], t, 0.16, master * 0.65, false);

      // Syncopated hammered rock-piano chords
      const chord = chordProg[idx];
      if (chord) {
        chord.forEach((f) => {
          this.playPianoNote(this.ctx!, f, t, 0.19, master * 0.34, true);
        });
      }

      // High energetic rock-piano lead licks
      const lead = leadRiff[idx];
      if (lead > 0) {
        this.playPianoNote(this.ctx, lead, t, 0.14, master * 0.32, true);
      }

      // Kick on 1 & 3, crisp snare pulse on 2 & 4
      if (idx % 4 === 0) this.playRockDrum(this.ctx, true, t, master * 0.6);
      else if (idx % 4 === 2) this.playRockDrum(this.ctx, false, t, master * 0.55);

      this.bgmStep = (this.bgmStep + 1) % 32;
    };

    tickStep();
    this.bgmTimer = window.setInterval(tickStep, stepMs);
  }

  setRockPianoVolume(vol: number) {
    this.bgmVol = vol;
  }

  stopRockPianoBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  playUltraShout(powerLabel: string, enabled: boolean, vol: number) {
    if (!enabled) return;
    const ctx = this.ensure();
    if (ctx) {
      const now = ctx.currentTime;
      // High-pitched energetic anime battle cry formant sweep
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(1280, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.55);

      mod.type = 'sine';
      mod.frequency.setValueAtTime(28, now);
      modG.gain.setValueAtTime(42, now);
      mod.connect(modG);
      modG.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.Q.setValueAtTime(2.6, now);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(Math.max(0.002, 0.13 * vol), now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      mod.start(now);
      osc.stop(now + 0.64);
      mod.stop(now + 0.64);
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(`¡${powerLabel}!`);
        utter.lang = 'es-MX';
        utter.pitch = 2.0;
        utter.rate = 1.18;
        utter.volume = Math.min(1, Math.max(0.2, vol));
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis failures on restricted devices
      }
    }
  }

  playHit(heavy: boolean, enabled: boolean, vol: number) {
    if (!enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 185 : 290, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 48 : 80, now + (heavy ? 0.19 : 0.1));
    g.gain.setValueAtTime(Math.max(0.001, (heavy ? 0.18 : 0.11) * vol), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.2 : 0.11));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }
  playGrabThrow(enabled: boolean, vol: number) {
    if (!enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.34);
    g.gain.setValueAtTime(Math.max(0.001, 0.16 * vol), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }
  playEnergy(isUltra: boolean, enabled: boolean, vol: number) {
    if (!enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = isUltra ? [220, 330, 440, 660, 880] : [360, 540, 720];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = isUltra ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + (isUltra ? 0.45 : 0.22));
      g.gain.setValueAtTime(Math.max(0.001, (isUltra ? 0.085 : 0.065) * vol), now + idx * 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (isUltra ? 0.48 : 0.24));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + (isUltra ? 0.5 : 0.26));
    });
  }
  playBlock(enabled: boolean, vol: number) {
    if (!enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.07);
    g.gain.setValueAtTime(Math.max(0.001, 0.08 * vol), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
  playKO(enabled: boolean, vol: number) {
    if (!enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 330, 220, 110].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(Math.max(0.001, 0.14 * vol), now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.44);
    });
  }
}

const fightAudio = new ArcadeFightAudio();

export const StreetFighter2D: React.FC<StreetFighter2DProps> = ({
  p1Character,
  p1Name,
  p2Character = 'perrito',
  p2Name = 'Rival IA',
  initialStage = 'volcano',
  isOnline = false,
  localIsP1 = true,
  sfxEnabled = true,
  volume = 0.75,
  onSendState,
  onSendAction,
  remoteStateRef,
  remoteActionQueueRef,
  onWinReward,
  onClose,
}) => {
  const [phase, setPhase] = useState<'select' | 'playing' | 'match_end'>(
    isOnline ? 'playing' : 'select'
  );
  const [myChar, setMyChar] = useState<CharacterId>(p1Character);
  const [rivalChar, setRivalChar] = useState<CharacterId>(
    p2Character === p1Character
      ? FIGHTER_ROSTER[(FIGHTER_ROSTER.indexOf(p1Character) + 1) % FIGHTER_ROSTER.length]
      : p2Character
  );
  const [stageTheme, setStageTheme] = useState<KartTrackTheme>(initialStage);
  const [muted, setMuted] = useState(!sfxEnabled);
  const [matchBanner, setMatchBanner] = useState<{
    winnerName: string;
    iWon: boolean;
    p1Rounds: number;
    p2Rounds: number;
  } | null>(null);
  const [hudUltra, setHudUltra] = useState({ p1: 25, p2: 25 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const viewportSizeRef = useRef<{ w: number; h: number; dpr: number }>({
    w: LOGICAL_W,
    h: LOGICAL_H,
    dpr: 1,
  });
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const joystickKnobRef = useRef<HTMLDivElement | null>(null);
  const joystickJumpLockRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchMoveRef = useRef<{ left: boolean; right: boolean; down: boolean }>({
    left: false,
    right: false,
    down: false,
  });
  const [joyActive, setJoyActive] = useState(false);
  const orbIdRef = useRef(1);
  const netSeqRef = useRef(0);
  const netSendTimerRef = useRef(0);

  const gameRef = useRef<{
    p1: FighterState;
    p2: FighterState;
    orbs: EnergyOrb[];
    particles: Particle[];
    afterimages: Afterimage[];
    round: number;
    roundTimer: number;
    roundBanner: string;
    roundBannerTimer: number;
    phase: 'intro' | 'fight' | 'ko' | 'end';
    koTimer: number;
    hitstop: number;
    shake: number;
    ultraFreeze: number;
    speedLinesTimer: number;
    speedLinesColor: string;
    animTime: number;
    aiThinkTimer: number;
    aiIntent: 'approach' | 'retreat' | 'idle' | 'block';
    rewarded: boolean;
  } | null>(null);

  const audioOn = !muted;

  // Rock-piano arcade BGM lifecycle
  useEffect(() => {
    if (phase === 'playing' && audioOn) {
      fightAudio.setRockPianoVolume(volume);
      fightAudio.startRockPianoBgm(volume);
    } else {
      fightAudio.stopRockPianoBgm();
    }
    return () => {
      fightAudio.stopRockPianoBgm();
    };
  }, [audioOn, phase, volume]);

  // Keep canvas buffer synced edge-to-edge with full viewport without aspect distortion
  useEffect(() => {
    if (phase === 'select') return;
    const box = canvasBoxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const updateSize = () => {
      const rect = box.getBoundingClientRect();
      const cw = Math.max(320, Math.round(rect.width));
      const ch = Math.max(240, Math.round(rect.height));
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      viewportSizeRef.current = { w: cw, h: ch, dpr };
      const targetW = Math.floor(cw * dpr);
      const targetH = Math.floor(ch * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(box);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [phase]);

  const initRound = useCallback(
    (roundNum: number, prevP1Wins = 0, prevP2Wins = 0) => {
      const f1 = createFighter(
        localIsP1 ? myChar : rivalChar,
        localIsP1 ? p1Name : p2Name,
        250,
        1,
        false
      );
      const f2 = createFighter(
        localIsP1 ? rivalChar : myChar,
        localIsP1 ? p2Name : p1Name,
        LOGICAL_W - 250,
        -1,
        !isOnline && (rivalChar === 'robotina' || rivalChar === 'alfa5')
      );
      f1.roundsWon = prevP1Wins;
      f2.roundsWon = prevP2Wins;
      if (gameRef.current) {
        f1.ultra = Math.min(100, gameRef.current.p1.ultra);
        f2.ultra = Math.min(100, gameRef.current.p2.ultra);
      }
      gameRef.current = {
        p1: f1,
        p2: f2,
        orbs: [],
        particles: [],
        afterimages: [],
        round: roundNum,
        roundTimer: 99,
        roundBanner: roundNum === 3 ? '¡RONDA FINAL!' : `¡RONDA ${roundNum}!`,
        roundBannerTimer: 1.55,
        phase: 'intro',
        koTimer: 0,
        hitstop: 0,
        shake: 0,
        ultraFreeze: 0,
        speedLinesTimer: 0,
        speedLinesColor: '#ffffff',
        animTime: gameRef.current?.animTime || 0,
        aiThinkTimer: 0.3,
        aiIntent: 'approach',
        rewarded: false,
      };
    },
    [isOnline, localIsP1, myChar, p1Name, p2Name, rivalChar]
  );

  useEffect(() => {
    if (phase === 'playing') {
      initRound(1, 0, 0);
      setMatchBanner(null);
    }
  }, [phase, initRound]);

  const spawnBurst = (
    x: number,
    y: number,
    color: string,
    count: number,
    speed = 320,
    withRing = true
  ) => {
    const g = gameRef.current;
    if (!g) return;
    if (withRing) {
      g.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 16,
        color,
        life: 0.28,
        age: 0,
        shape: 'ring',
      });
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      g.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 4 + Math.random() * 6,
        color: i % 3 === 0 ? '#ffffff' : color,
        life: 0.24 + Math.random() * 0.28,
        age: 0,
        shape: i % 2 === 0 ? 'spark' : 'circle',
      });
    }
  };

  const triggerStrike = useCallback(
    (attacker: FighterState, isLocalActor: boolean, forcedStep?: number) => {
      const g = gameRef.current;
      if (!g || g.phase !== 'fight' || attacker.hitstun > 0 || attacker.blockstun > 0) return;
      if (attacker.pose === 'ultra_charge' || attacker.pose === 'throw' || attacker.pose === 'grab') return;

      // Per-character 4-hit varied combo: golpe corto, golpe largo, patada, giro y patada!
      if (forcedStep === undefined && attacker.poseTimer > 0.09 && attacker.comboWindow <= 0) return;
      const seq = CHAR_COMBO_SEQUENCES[attacker.char];
      const nextStep =
        forcedStep !== undefined
          ? Math.max(1, Math.min(seq.length, forcedStep))
          : attacker.comboWindow > 0
            ? (attacker.comboStep % seq.length) + 1
            : 1;
      const moveKind: StrikeMoveKind = seq[nextStep - 1] || 'short_punch';
      const spec = STRIKE_SPECS[moveKind];

      attacker.comboStep = nextStep;
      attacker.hitConfirmed = false;
      attacker.pose = moveKind;
      attacker.poseTimer = spec.duration;
      attacker.comboWindow = nextStep < seq.length ? 0.54 : 0;
      attacker.vx = attacker.facing * spec.lungeVx;
      if (spec.launchVy > 0 && attacker.y <= 6) {
        attacker.vy = spec.launchVy;
      }
      if (isLocalActor && isOnline) {
        onSendAction?.({ kind: 'strike', step: nextStep });
      }
    },
    [isOnline, onSendAction]
  );

  const triggerGrab = useCallback(
    (attacker: FighterState, isLocalActor: boolean) => {
      const g = gameRef.current;
      if (!g || g.phase !== 'fight' || attacker.hitstun > 0 || attacker.blockstun > 0) return;
      if (attacker.poseTimer > 0.06 || attacker.y > 16) return;
      attacker.pose = 'grab';
      attacker.poseTimer = 0.3;
      attacker.hitConfirmed = false;
      attacker.vx = attacker.facing * 440;
      if (isLocalActor && isOnline) {
        onSendAction?.({ kind: 'grab' });
      }
    },
    [isOnline, onSendAction]
  );

  const fireEnergyOrb = useCallback(
    (owner: FighterState, ownerIsP1: boolean, isUltra: boolean) => {
      const g = gameRef.current;
      if (!g) return;
      const meta = FIGHTER_META[owner.char];
      const chestY = GROUND_Y - owner.y - 104;
      g.orbs.push({
        id: orbIdRef.current++,
        ownerIsP1,
        char: owner.char,
        x: owner.x + owner.facing * (isUltra ? 82 : 68),
        y: chestY,
        vx: owner.facing * (isUltra ? 820 : 560),
        vy: 0,
        facing: owner.facing,
        radius: isUltra ? 92 : 31,
        damage: isUltra ? 345 : 108,
        isUltra,
        life: 2.5,
        age: 0,
      });
      spawnBurst(
        owner.x + owner.facing * 72,
        chestY,
        isUltra ? meta.ultraColor : meta.auraColor,
        isUltra ? 48 : 14,
        isUltra ? 680 : 300,
        true
      );
      if (isUltra) {
        spawnBurst(
          owner.x + owner.facing * 72,
          chestY,
          '#ffffff',
          24,
          520,
          true
        );
      }
      fightAudio.playEnergy(isUltra, audioOn, volume);
    },
    [audioOn, volume]
  );

  const triggerEnergy = useCallback(
    (attacker: FighterState, isLocalActor: boolean) => {
      const g = gameRef.current;
      if (!g || g.phase !== 'fight' || attacker.hitstun > 0 || attacker.blockstun > 0) return;
      if (attacker.poseTimer > 0.06 || attacker.energyCd > 0) return;
      attacker.pose = 'energy';
      attacker.poseTimer = 0.28;
      attacker.energyCd = 0.62;
      attacker.vx = -attacker.facing * 90;
      const ownerIsP1 = attacker === g.p1;
      fireEnergyOrb(attacker, ownerIsP1, false);
      if (isLocalActor && isOnline) {
        onSendAction?.({
          kind: 'energy',
          x: attacker.x,
          y: attacker.y,
          facing: attacker.facing,
        });
      }
    },
    [fireEnergyOrb, isOnline, onSendAction]
  );

  const triggerUltra = useCallback(
    (attacker: FighterState, isLocalActor: boolean) => {
      const g = gameRef.current;
      if (!g || g.phase !== 'fight' || attacker.hitstun > 0 || attacker.ultra < 100) return;
      const meta = FIGHTER_META[attacker.char];
      attacker.ultra = 0;
      attacker.pose = 'ultra_charge';
      attacker.poseTimer = 1.25;
      attacker.ultraFirePending = true;
      attacker.invuln = 1.3;
      attacker.vx = 0;
      g.ultraFreeze = 1.25;
      g.speedLinesTimer = 1.55;
      g.speedLinesColor = meta.ultraColor;
      g.shake = 22;
      spawnBurst(attacker.x, GROUND_Y - attacker.y - 102, meta.ultraColor, 42, 620, true);
      spawnBurst(attacker.x, GROUND_Y - attacker.y - 102, '#fff59e', 20, 440, true);
      fightAudio.playEnergy(true, audioOn, volume);
      fightAudio.playUltraShout(meta.energyName, audioOn, volume);
      if (isLocalActor && isOnline) {
        onSendAction?.({ kind: 'ultra' });
      }
    },
    [audioOn, isOnline, onSendAction, volume]
  );

  // Keyboard bindings
  useEffect(() => {
    if (phase !== 'playing') return;
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)
      ) {
        e.preventDefault();
      }
      keysRef.current[k] = true;
      const g = gameRef.current;
      if (!g) return;
      const me = localIsP1 ? g.p1 : g.p2;
      if (e.repeat) return;
      if (k === 'w' || k === 'arrowup') {
        if (me.y <= 2 && me.hitstun <= 0 && me.blockstun <= 0 && g.phase === 'fight') {
          me.vy = 860;
          me.pose = 'jump';
        }
      } else if (k === 'j' || k === 'z') {
        triggerStrike(me, true);
      } else if (k === 'k' || k === 'x') {
        triggerGrab(me, true);
      } else if (k === 'l' || k === 'c') {
        triggerEnergy(me, true);
      } else if (k === 'u' || k === 'v' || (k === ' ' && me.ultra >= 100)) {
        triggerUltra(me, true);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [localIsP1, phase, triggerEnergy, triggerGrab, triggerStrike, triggerUltra]);

  // Main 60fps Fighting Game Loop
  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncTimer = 0;

    const applyHit = (
      attacker: FighterState,
      defender: FighterState,
      damage: number,
      knockVx: number,
      knockVy: number,
      heavy: boolean,
      ultraGainAtk: number,
      ultraGainDef: number,
      hitX: number,
      hitY: number,
      color: string
    ) => {
      const g = gameRef.current;
      if (!g || defender.invuln > 0) return;

      if (defender.blocking && defender.y <= 4 && !heavy) {
        defender.hp = Math.max(1, defender.hp - Math.round(damage * 0.14));
        defender.blockstun = 0.16;
        defender.vx = Math.sign(knockVx) * 160;
        defender.ultra = Math.min(100, defender.ultra + ultraGainDef * 0.5);
        attacker.ultra = Math.min(100, attacker.ultra + ultraGainAtk * 0.35);
        spawnBurst(hitX, hitY, '#8ef6ff', 8, 180, true);
        fightAudio.playBlock(audioOn, volume);
        return;
      }

      defender.hp = Math.max(0, defender.hp - damage);
      defender.hitstun = heavy ? 0.52 : 0.28;
      defender.flash = 0.14;
      defender.vx = knockVx;
      defender.vy = knockVy;
      defender.pose = heavy ? 'knockdown' : 'hurt';
      defender.poseTimer = heavy ? 0.6 : 0.28;
      defender.ultra = Math.min(100, defender.ultra + ultraGainDef);

      attacker.ultra = Math.min(100, attacker.ultra + ultraGainAtk);
      attacker.comboCount += 1;
      attacker.comboDisplayTimer = 1.4;

      g.hitstop = heavy ? 0.09 : 0.04;
      g.shake = Math.max(g.shake, heavy ? 16 : 6);
      spawnBurst(hitX, hitY, color, heavy ? 22 : 10, heavy ? 460 : 250, true);
      fightAudio.playHit(heavy, audioOn, volume);

      if (defender.hp <= 0 && g.phase === 'fight') {
        g.phase = 'ko';
        g.koTimer = 2.1;
        g.roundBanner = '¡K.O.!';
        g.roundBannerTimer = 2.1;
        g.hitstop = 0.22;
        g.shake = 22;
        attacker.roundsWon += 1;
        attacker.pose = 'victory';
        defender.pose = 'knockdown';
        defender.vy = 620;
        defender.vx = attacker.facing * 420;
        fightAudio.playKO(audioOn, volume);
      }
    };

    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const g = gameRef.current;
      if (!g) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      g.animTime += rawDt;

      // Consume remote actions in online mode
      if (isOnline && remoteActionQueueRef?.current?.length) {
        const opp = localIsP1 ? g.p2 : g.p1;
        while (remoteActionQueueRef.current.length > 0) {
          const act = remoteActionQueueRef.current.shift()!;
          if (act.kind === 'strike') triggerStrike(opp, false, act.step);
          else if (act.kind === 'grab') triggerGrab(opp, false);
          else if (act.kind === 'energy') {
            opp.pose = 'energy';
            opp.poseTimer = 0.28;
            fireEnergyOrb(opp, opp === g.p1, false);
          } else if (act.kind === 'ultra') {
            opp.ultra = 100;
            triggerUltra(opp, false);
          }
        }
      }

      // Super-freeze animation phase for growing Ultra sphere in hands!
      let dt = rawDt;
      if (g.ultraFreeze > 0) {
        g.ultraFreeze = Math.max(0, g.ultraFreeze - rawDt);
        dt = 0;
        // Advance poseTimer on charging fighter so in-hand orb swells smoothly 0 -> 1!
        [g.p1, g.p2].forEach((f) => {
          if (f.pose === 'ultra_charge' && f.poseTimer > 0) {
            f.poseTimer = Math.max(0, f.poseTimer - rawDt);
          }
        });
        if (g.ultraFreeze <= 0) {
          // Fire pending Giant Ultra energy blast!
          [g.p1, g.p2].forEach((f, idx) => {
            if (f.ultraFirePending) {
              f.ultraFirePending = false;
              f.pose = 'energy';
              f.poseTimer = 0.28;
              fireEnergyOrb(f, idx === 0, true);
              g.shake = 28;
            }
          });
        }
      } else if (g.hitstop > 0) {
        g.hitstop = Math.max(0, g.hitstop - rawDt);
        dt = 0;
      }

      if (g.speedLinesTimer > 0) g.speedLinesTimer = Math.max(0, g.speedLinesTimer - rawDt);
      g.shake = Math.max(0, g.shake - rawDt * 42);

      // Round intro & KO flow
      if (g.roundBannerTimer > 0) {
        g.roundBannerTimer = Math.max(0, g.roundBannerTimer - rawDt);
      }
      if (g.phase === 'intro' && g.roundBannerTimer <= 0.25) {
        g.phase = 'fight';
        g.roundBanner = '¡LUCHA!';
        g.roundBannerTimer = 0.7;
      } else if (g.phase === 'ko') {
        g.koTimer -= rawDt;
        if (g.koTimer <= 0) {
          const matchOver = g.p1.roundsWon >= 2 || g.p2.roundsWon >= 2;
          if (matchOver) {
            const p1Won = g.p1.roundsWon >= 2;
            const iWon = localIsP1 ? p1Won : !p1Won;
            g.phase = 'end';
            setMatchBanner({
              winnerName: p1Won ? g.p1.name : g.p2.name,
              iWon,
              p1Rounds: g.p1.roundsWon,
              p2Rounds: g.p2.roundsWon,
            });
            setPhase('match_end');
            if (iWon && !g.rewarded) {
              g.rewarded = true;
              onWinReward?.();
            }
          } else {
            initRound(g.round + 1, g.p1.roundsWon, g.p2.roundsWon);
          }
        }
      }

      if (dt > 0) {
        const me = localIsP1 ? g.p1 : g.p2;
        const opp = localIsP1 ? g.p2 : g.p1;

        // Round timer countdown
        if (g.phase === 'fight') {
          g.roundTimer = Math.max(0, g.roundTimer - dt);
          if (g.roundTimer <= 0) {
            g.phase = 'ko';
            g.koTimer = 2.0;
            g.roundBanner = '¡TIEMPO!';
            g.roundBannerTimer = 2.0;
            if (g.p1.hp >= g.p2.hp) g.p1.roundsWon += 1;
            else g.p2.roundsWon += 1;
          }
        }

        // Auto-facing when grounded & neutral
        if (me.y <= 4 && me.poseTimer <= 0 && me.hitstun <= 0) {
          me.facing = opp.x >= me.x ? 1 : -1;
        }
        if (opp.y <= 4 && opp.poseTimer <= 0 && opp.hitstun <= 0) {
          opp.facing = me.x >= opp.x ? 1 : -1;
        }

        // Local player movement & auto-block when walking back
        const keys = keysRef.current;
        const moveL = Boolean(keys['a'] || keys['arrowleft'] || touchMoveRef.current.left);
        const moveR = Boolean(keys['d'] || keys['arrowright'] || touchMoveRef.current.right);
        const crouch = Boolean(keys['s'] || keys['arrowdown'] || touchMoveRef.current.down);

        if (g.phase === 'fight' && me.hitstun <= 0 && me.blockstun <= 0 && me.poseTimer <= 0) {
          if (crouch && me.y <= 4) {
            me.vx = 0;
            me.pose = 'crouch';
            me.blocking = true;
          } else if (moveL && !moveR) {
            me.vx = -360;
            me.pose = me.y > 4 ? 'jump' : 'walk';
            me.blocking = me.facing === 1;
          } else if (moveR && !moveL) {
            me.vx = 360;
            me.pose = me.y > 4 ? 'jump' : 'walk';
            me.blocking = me.facing === -1;
          } else {
            me.vx *= 0.7;
            me.blocking = false;
            if (me.y <= 4) me.pose = 'idle';
          }
        } else {
          me.blocking = false;
        }

        // Online sync OR smart CPU AI opponent!
        if (isOnline && remoteStateRef?.current) {
          const rs = remoteStateRef.current;
          opp.x += (rs.x - opp.x) * Math.min(1, dt * 16);
          opp.y += (rs.y - opp.y) * Math.min(1, dt * 16);
          opp.facing = rs.facing;
          opp.blocking = rs.blocking;
          opp.hp = Math.min(opp.hp, rs.hp);
        } else if (!isOnline && g.phase === 'fight') {
          g.aiThinkTimer -= dt;
          const dist = Math.abs(me.x - opp.x);
          if (g.aiThinkTimer <= 0) {
            g.aiThinkTimer = 0.24 + Math.random() * 0.25;
            if (opp.ultra >= 100 && Math.random() < 0.65) {
              triggerUltra(opp, false);
            } else if (dist > 330 && Math.random() < 0.45) {
              triggerEnergy(opp, false);
            } else if (dist < 138 && Math.random() < 0.34) {
              triggerGrab(opp, false);
            } else if (dist < 185 && Math.random() < 0.72) {
              triggerStrike(opp, false);
            } else if (me.poseTimer > 0 && dist < 195 && Math.random() < 0.5) {
              g.aiIntent = 'block';
            } else {
              g.aiIntent = dist > 155 ? 'approach' : Math.random() < 0.35 ? 'retreat' : 'approach';
            }
          }
          if (opp.hitstun <= 0 && opp.blockstun <= 0 && opp.poseTimer <= 0) {
            if (g.aiIntent === 'approach') {
              opp.vx = opp.facing * 265;
              opp.pose = opp.y > 4 ? 'jump' : 'walk';
              opp.blocking = false;
            } else if (g.aiIntent === 'retreat') {
              opp.vx = -opp.facing * 210;
              opp.pose = opp.y > 4 ? 'jump' : 'walk';
              opp.blocking = true;
            } else if (g.aiIntent === 'block') {
              opp.vx = 0;
              opp.pose = 'block';
              opp.blocking = true;
            } else {
              opp.vx *= 0.8;
              opp.pose = 'idle';
              opp.blocking = false;
            }
          }
        }

        // Step physics & hitboxes for both fighters
        [g.p1, g.p2].forEach((f, idx) => {
          const other = idx === 0 ? g.p2 : g.p1;
          f.trailHp += (f.hp - f.trailHp) * Math.min(1, dt * 4.5);
          if (f.flash > 0) f.flash = Math.max(0, f.flash - dt);
          if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
          if (f.energyCd > 0) f.energyCd = Math.max(0, f.energyCd - dt);
          if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
          if (f.comboDisplayTimer > 0) {
            f.comboDisplayTimer = Math.max(0, f.comboDisplayTimer - dt);
            if (f.comboDisplayTimer <= 0) f.comboCount = 0;
          }
          if (f.hitstun > 0) {
            f.hitstun = Math.max(0, f.hitstun - dt);
            if (f.hitstun <= 0 && f.y <= 4 && g.phase === 'fight') f.pose = 'idle';
          }
          if (f.blockstun > 0) f.blockstun = Math.max(0, f.blockstun - dt);
          if (f.poseTimer > 0) {
            f.poseTimer = Math.max(0, f.poseTimer - dt);
            if (f.poseTimer <= 0 && f.hitstun <= 0 && f.y <= 4 && g.phase === 'fight') {
              f.pose = 'idle';
            }
          }

          // Active strike hitboxes (Per-character 4-hit varied combo: short_punch, long_punch, kick, spin_kick!)
          const isStrikePose =
            f.pose === 'short_punch' ||
            f.pose === 'long_punch' ||
            f.pose === 'kick' ||
            f.pose === 'spin_kick';
          if (g.phase === 'fight' && !f.hitConfirmed && isStrikePose) {
            const spec = STRIKE_SPECS[f.pose as StrikeMoveKind];
            const dx = (other.x - f.x) * f.facing;
            const dy = Math.abs(other.y - f.y);
            if (dx > 6 && dx < spec.reach && dy < 135) {
              f.hitConfirmed = true;
              applyHit(
                f,
                other,
                spec.damage,
                f.facing * spec.knockVx,
                spec.knockVy,
                spec.heavy,
                spec.ultraAtk,
                spec.ultraDef,
                (f.x + other.x) * 0.5,
                GROUND_Y - other.y - 102,
                FIGHTER_META[f.char].accentColor
              );
            }
          }

          // Active anime-style GRAB & THROW!
          if (g.phase === 'fight' && !f.hitConfirmed && f.pose === 'grab') {
            const dx = (other.x - f.x) * f.facing;
            if (dx > -12 && dx < 134 && other.y < 44) {
              f.hitConfirmed = true;
              f.pose = 'throw';
              f.poseTimer = 0.56;
              f.vx = 0;
              // Dramatic manga speed-lines + huge full-screen anime throw!
              g.speedLinesTimer = 0.65;
              g.speedLinesColor = FIGHTER_META[f.char].ultraColor;
              g.hitstop = 0.14;
              g.shake = 22;
              other.wallBouncePending = true;
              fightAudio.playGrabThrow(audioOn, volume);
              applyHit(
                f,
                other,
                148,
                f.facing * 980,
                620,
                true,
                18,
                14,
                (f.x + other.x) * 0.5,
                GROUND_Y - 106,
                '#ffffff'
              );
            }
          }

          // Motion afterimages during high-speed throws, long punches, spin kicks & ultra dashes
          if (
            Math.abs(f.vx) > 460 ||
            f.pose === 'throw' ||
            f.pose === 'spin_kick' ||
            f.pose === 'long_punch' ||
            f.pose === 'ultra_charge'
          ) {
            if (Math.random() < 0.65) {
              g.afterimages.push({
                char: f.char,
                pose: f.pose,
                x: f.x,
                y: f.y,
                facing: f.facing,
                color: FIGHTER_META[f.char].ultraColor,
                alpha: 0.45,
              });
            }
          }

          // Integrate velocity & gravity
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.y > 0) {
            f.vy -= GRAVITY * dt;
          } else {
            f.y = 0;
            f.vy = 0;
          }
          if (f.hitstun > 0 || f.poseTimer > 0) {
            f.vx *= Math.pow(0.08, dt);
          }

          // Stage boundaries & dramatic wall bounce from anime throw!
          if (f.x < STAGE_MIN_X) {
            f.x = STAGE_MIN_X;
            if (f.wallBouncePending) {
              f.wallBouncePending = false;
              f.vx = 420;
              f.vy = 420;
              g.shake = 18;
              spawnBurst(STAGE_MIN_X, GROUND_Y - f.y - 50, '#ffffff', 16, 360, true);
              fightAudio.playHit(true, audioOn, volume);
            }
          }
          if (f.x > STAGE_MAX_X) {
            f.x = STAGE_MAX_X;
            if (f.wallBouncePending) {
              f.wallBouncePending = false;
              f.vx = -420;
              f.vy = 420;
              g.shake = 18;
              spawnBurst(STAGE_MAX_X, GROUND_Y - f.y - 50, '#ffffff', 16, 360, true);
              fightAudio.playHit(true, audioOn, volume);
            }
          }
        });

        // Prevent taller fighter overlap
        const overlap = 82 - Math.abs(g.p2.x - g.p1.x);
        if (overlap > 0 && Math.abs(g.p2.y - g.p1.y) < 110) {
          const push = overlap * 0.5;
          if (g.p1.x <= g.p2.x) {
            g.p1.x -= push;
            g.p2.x += push;
          } else {
            g.p1.x += push;
            g.p2.x -= push;
          }
        }

        // Update Energy Orbs & collisions
        for (let i = g.orbs.length - 1; i >= 0; i--) {
          const o = g.orbs[i];
          o.age += dt;
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          // Trailing particle stream
          if (Math.random() < (o.isUltra ? 1 : 0.65)) {
            g.particles.push({
              x: o.x - o.facing * o.radius * 0.45,
              y: o.y + (Math.random() - 0.5) * o.radius * 1.15,
              vx: -o.facing * (60 + Math.random() * 140),
              vy: (Math.random() - 0.5) * 110,
              size: o.isUltra ? 14 : 5,
              color: o.isUltra
                ? FIGHTER_META[o.char].ultraColor
                : FIGHTER_META[o.char].auraColor,
              life: o.isUltra ? 0.36 : 0.25,
              age: 0,
              shape: o.isUltra && Math.random() < 0.45 ? 'spark' : 'circle',
            });
          }
          const target = o.ownerIsP1 ? g.p2 : g.p1;
          const shooter = o.ownerIsP1 ? g.p1 : g.p2;
          const tcy = GROUND_Y - target.y - 98;
          if (
            g.phase === 'fight' &&
            Math.hypot(o.x - target.x, o.y - tcy) < o.radius + 54
          ) {
            applyHit(
              shooter,
              target,
              o.damage,
              o.facing * (o.isUltra ? 760 : 280),
              o.isUltra ? 560 : 120,
              o.isUltra,
              o.isUltra ? 0 : 11,
              o.isUltra ? 22 : 9,
              o.x,
              o.y,
              o.isUltra
                ? FIGHTER_META[o.char].ultraColor
                : FIGHTER_META[o.char].auraColor
            );
            spawnBurst(
              o.x,
              o.y,
              o.isUltra ? FIGHTER_META[o.char].ultraColor : FIGHTER_META[o.char].accentColor,
              o.isUltra ? 58 : 16,
              o.isUltra ? 740 : 320,
              true
            );
            if (o.isUltra) {
              g.shake = 28;
              g.hitstop = 0.16;
              g.speedLinesTimer = 0.75;
              spawnBurst(o.x, o.y, '#ffffff', 28, 560, true);
            }
            g.orbs.splice(i, 1);
            continue;
          }
          if (o.age >= o.life || o.x < -140 || o.x > LOGICAL_W + 140) {
            g.orbs.splice(i, 1);
          }
        }

        // Send network state at ~20Hz
        if (isOnline && onSendState) {
          netSendTimerRef.current += dt;
          if (netSendTimerRef.current >= 0.05) {
            netSendTimerRef.current = 0;
            onSendState({
              x: Math.round(me.x),
              y: Math.round(me.y),
              vx: Math.round(me.vx),
              vy: Math.round(me.vy),
              hp: me.hp,
              ultra: Math.round(me.ultra),
              facing: me.facing,
              pose: me.pose,
              comboStep: me.comboStep,
              blocking: me.blocking,
              seq: ++netSeqRef.current,
            });
          }
        }
      }

      // Particles & afterimages update even during brief hitstop feel
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const p = g.particles[i];
        p.age += rawDt;
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        if (p.age >= p.life) g.particles.splice(i, 1);
      }
      for (let i = g.afterimages.length - 1; i >= 0; i--) {
        const ai = g.afterimages[i];
        ai.alpha -= rawDt * 2.2;
        if (ai.alpha <= 0) g.afterimages.splice(i, 1);
      }

      hudSyncTimer += rawDt;
      if (hudSyncTimer >= 0.1) {
        hudSyncTimer = 0;
        const me = localIsP1 ? g.p1 : g.p2;
        const opp = localIsP1 ? g.p2 : g.p1;
        setHudUltra({ p1: Math.round(me.ultra), p2: Math.round(opp.ultra) });
      }

      // ==================== RENDER FULL-SCREEN 32-BIT ARCADE FRAME ====================
      const { w: cw, h: ch, dpr } = viewportSizeRef.current;
      const span = Math.max(600, Math.abs(g.p1.x - g.p2.x) + 280);
      const worldScale = Math.min(ch / LOGICAL_H, cw / span);
      const viewW = cw / worldScale;
      const viewH = ch / worldScale;
      const worldOffsetY = (viewH - LOGICAL_H) * 0.56;
      const groundScreenY = GROUND_Y + worldOffsetY;
      const midX = (g.p1.x + g.p2.x) * 0.5;
      const worldOffsetX =
        viewW >= LOGICAL_W
          ? (viewW - LOGICAL_W) * 0.5
          : Math.max(viewW - LOGICAL_W, Math.min(0, viewW * 0.5 - midX));
      const camOffsetX = (midX - LOGICAL_W * 0.5) * 0.28;
      const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 1.4 : 0;
      const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 1.4 : 0;

      ctx.save();
      ctx.setTransform(dpr * worldScale, 0, 0, dpr * worldScale, 0, 0);
      ctx.translate(shakeX, shakeY);

      // 1. Full-bleed Parallax 32-bit race-track stage
      drawFighterStage32(
        ctx,
        stageTheme,
        viewW,
        viewH,
        groundScreenY,
        g.animTime,
        camOffsetX
      );

      // 2. Super-freeze dramatic dark vignette & anime speed lines
      if (g.ultraFreeze > 0) {
        ctx.fillStyle = 'rgba(10, 4, 24, 0.62)';
        ctx.fillRect(-30, -30, viewW + 60, viewH + 60);
      }
      if (g.speedLinesTimer > 0) {
        ctx.save();
        ctx.strokeStyle = g.speedLinesColor;
        ctx.globalAlpha = Math.min(0.6, g.speedLinesTimer * 0.8);
        const cx = viewW * 0.5;
        const cy = viewH * 0.5;
        const rMax = Math.hypot(viewW, viewH) * 0.65;
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + g.animTime * 4;
          const r0 = 180 + (i % 3) * 40;
          ctx.lineWidth = i % 2 === 0 ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          ctx.lineTo(cx + Math.cos(a) * rMax, cy + Math.sin(a) * rMax);
          ctx.stroke();
        }
        ctx.restore();
      }

      // World-space entities (fighters, shadows, afterimages, energy orbs, particles)
      ctx.save();
      ctx.translate(worldOffsetX, worldOffsetY);

      // 3. Contact Shadows on floor
      [g.p1, g.p2].forEach((f) => {
        const sc = Math.max(0.45, 1 - f.y / 360);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(f.x, GROUND_Y + 6, 42 * sc, 10 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Clean translucent motion afterimages (NEVER flashWhite!)
      g.afterimages.forEach((ai) => {
        ctx.save();
        ctx.globalAlpha = ai.alpha * 0.65;
        ctx.translate(ai.x, GROUND_Y - ai.y);
        drawFighterSprite32(ctx, ai.char, ai.pose, 0, g.animTime, ai.facing, false, false, false, 0);
        ctx.restore();
      });

      // 5. Detailed 32-Bit Fighters (with growing in-hand Ultra charge!)
      [g.p1, g.p2].forEach((f) => {
        const chargeProgress =
          f.pose === 'ultra_charge' ? Math.max(0.05, Math.min(1, 1 - f.poseTimer / 1.25)) : 0;
        ctx.save();
        ctx.translate(f.x, GROUND_Y - f.y);
        drawFighterSprite32(
          ctx,
          f.char,
          f.pose,
          f.poseTimer,
          g.animTime,
          f.facing,
          f.isBotGray,
          f.flash > 0,
          f.ultra >= 100 || f.pose === 'ultra_charge',
          chargeProgress
        );
        ctx.restore();
      });

      // 6. Signature Energy Orbs & Altered Ultra Blasts
      g.orbs.forEach((o) => {
        drawEnergyOrb32(ctx, o.char, o.x, o.y, o.radius, g.animTime, o.facing, o.isUltra);
      });

      // 7. Particles & Shockwave Rings
      g.particles.forEach((p) => {
        const k = 1 - p.age / p.life;
        ctx.save();
        ctx.globalAlpha = Math.max(0, k);
        if (p.shape === 'ring') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 6 * k;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + (1 - k) * 90, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.shape === 'spark') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - p.size * 1.4);
          ctx.lineTo(p.x + p.size * 0.8, p.y);
          ctx.lineTo(p.x, p.y + p.size * 1.4);
          ctx.lineTo(p.x - p.size * 0.8, p.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * k, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      ctx.restore(); // End world-space transform

      // 8. Top Classic Arcade HUD (adapted cleanly to full-screen viewW/viewH!)
      const marginX = Math.max(20, viewW * 0.032);
      const timerW = 78;
      const barW = Math.min(370, Math.max(150, (viewW - marginX * 2 - timerW - 36) * 0.5));
      const drawHealthBar = (f: FighterState, isLeft: boolean) => {
        const bx = isLeft ? marginX : viewW - marginX - barW;
        const by = 48;
        ctx.fillStyle = 'rgba(24, 16, 36, 0.82)';
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 3.5;
        ctx.fillRect(bx - 3, by - 3, barW + 6, 26);
        ctx.strokeRect(bx - 3, by - 3, barW + 6, 26);

        const trailW = (Math.max(0, f.trailHp) / MAX_HP) * barW;
        const hpW = (Math.max(0, f.hp) / MAX_HP) * barW;
        ctx.fillStyle = '#ff3655';
        ctx.fillRect(isLeft ? bx + barW - trailW : bx, by, trailW, 20);
        const hg = ctx.createLinearGradient(bx, by, bx, by + 20);
        hg.addColorStop(0, f.hp > 250 ? '#ffe659' : '#ff6b52');
        hg.addColorStop(1, f.hp > 250 ? '#f59e0b' : '#dc2626');
        ctx.fillStyle = hg;
        ctx.fillRect(isLeft ? bx + barW - hpW : bx, by, hpW, 20);

        // Name & Round victory gems
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = isLeft ? 'left' : 'right';
        ctx.fillStyle = '#fff7d6';
        ctx.fillText(f.name.toUpperCase(), isLeft ? bx : bx + barW, by + 44);

        for (let r = 0; r < 2; r++) {
          const rx = isLeft ? bx + barW - 12 - r * 22 : bx + 12 + r * 22;
          ctx.fillStyle = r < f.roundsWon ? '#ffe04d' : '#2a2238';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, by + 39, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Ultra Power Gauge cleanly under name so bottom controls never overlap it!
        const uy = by + 56;
        const uw = Math.min(240, barW * 0.85);
        const ux = isLeft ? bx : bx + barW - uw;
        ctx.fillStyle = 'rgba(18, 10, 33, 0.78)';
        ctx.strokeStyle = f.ultra >= 100 ? '#fff066' : '#7a52a8';
        ctx.lineWidth = 2.5;
        ctx.fillRect(ux, uy, uw, 14);
        ctx.strokeRect(ux, uy, uw, 14);
        const uFill = (f.ultra / 100) * (uw - 4);
        const ug = ctx.createLinearGradient(ux, uy, ux + uw, uy);
        if (f.ultra >= 100) {
          ug.addColorStop(0, '#ff3b7a');
          ug.addColorStop(0.5, '#ffe04d');
          ug.addColorStop(1, '#4bf0ff');
        } else {
          ug.addColorStop(0, '#5ec8ff');
          ug.addColorStop(1, '#a855f7');
        }
        ctx.fillStyle = ug;
        ctx.fillRect(isLeft ? ux + 2 : ux + uw - 2 - uFill, uy + 2, uFill, 10);
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = isLeft ? 'left' : 'right';
        ctx.fillStyle = f.ultra >= 100 ? '#ffe66d' : '#e2d9ff';
        ctx.fillText(
          f.ultra >= 100 ? '¡ULTRA LISTO!' : `ULTRA ${Math.round(f.ultra)}%`,
          isLeft ? ux : ux + uw,
          uy + 28
        );

        // Combo counter
        if (f.comboCount >= 2) {
          ctx.font = '900 30px sans-serif';
          ctx.textAlign = isLeft ? 'left' : 'right';
          ctx.fillStyle = '#ffe04d';
          ctx.strokeStyle = '#1a0612';
          ctx.lineWidth = 5;
          const label = `${f.comboCount} HITS!`;
          ctx.strokeText(label, isLeft ? marginX + 6 : viewW - marginX - 6, uy + 62);
          ctx.fillText(label, isLeft ? marginX + 6 : viewW - marginX - 6, uy + 62);
        }
      };

      drawHealthBar(g.p1, true);
      drawHealthBar(g.p2, false);

      // Center Arcade Timer Box
      ctx.fillStyle = 'rgba(28, 16, 46, 0.88)';
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(viewW * 0.5 - timerW * 0.5, 38, timerW, 48, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = g.roundTimer <= 15 ? '#ff4d6d' : '#fff7c2';
      ctx.fillText(String(Math.ceil(g.roundTimer)).padStart(2, '0'), viewW * 0.5, 62);

      // Round / FIGHT / K.O. Banner
      if (g.roundBannerTimer > 0 && g.roundBanner) {
        ctx.font = '900 68px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = g.roundBanner === '¡K.O.!' ? '#ff3b5c' : '#ffe659';
        ctx.strokeStyle = '#16061a';
        ctx.lineWidth = 11;
        ctx.strokeText(g.roundBanner, viewW * 0.5, viewH * 0.42);
        ctx.fillText(g.roundBanner, viewW * 0.5, viewH * 0.42);
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    audioOn,
    fireEnergyOrb,
    initRound,
    isOnline,
    localIsP1,
    onSendState,
    onWinReward,
    phase,
    remoteActionQueueRef,
    remoteStateRef,
    stageTheme,
    triggerEnergy,
    triggerGrab,
    triggerStrike,
    triggerUltra,
    volume,
  ]);

  const handleTouchAction = (action: 'strike' | 'grab' | 'energy' | 'ultra' | 'jump') => {
    const g = gameRef.current;
    if (!g) return;
    const me = localIsP1 ? g.p1 : g.p2;
    if (action === 'jump') {
      if (me.y <= 2 && me.hitstun <= 0 && g.phase === 'fight') {
        me.vy = 860;
        me.pose = 'jump';
      }
    } else if (action === 'strike') triggerStrike(me, true);
    else if (action === 'grab') triggerGrab(me, true);
    else if (action === 'energy') triggerEnergy(me, true);
    else if (action === 'ultra') triggerUltra(me, true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0d0718] flex flex-col items-center justify-center select-none overflow-hidden">
      {/* Top Bar (Floating translucent during fight so canvas fills 100% of screen!) */}
      <div
        className={
          phase === 'select'
            ? 'w-full max-w-[1060px] px-3 py-1.5 flex items-center justify-between text-white shrink-0'
            : 'pointer-events-none absolute top-1.5 left-0 right-0 z-30 px-3 flex items-center justify-between text-white'
        }
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-pixel text-[11px] sm:text-xs text-[#ffe066] truncate bg-[#140b26]/45 px-2.5 py-1 border border-white/20">
            🥊 {FIGHTER_STAGES.find((s) => s.id === stageTheme)?.label}
          </span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label="Silenciar audio"
            className="w-8 h-8 bg-[#231438]/55 hover:bg-[#231438]/80 border border-white/30 flex items-center justify-center text-white"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir de Lucha 32-Bit"
            className="h-8 px-2.5 bg-[#47162a]/60 hover:bg-[#66203c]/85 border border-[#ff4d7d]/70 font-pixel text-[10px] flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Salir</span>
          </button>
        </div>
      </div>

      {/* CHARACTER & STAGE SELECT */}
      {phase === 'select' && (
        <div className="w-full max-w-[920px] p-4 bg-[#1a0f2e] border-4 border-[#ffd966] shadow-[0_12px_40px_rgba(0,0,0,0.65)] space-y-4 overflow-y-auto max-h-[86dvh]">
          <h2 className="font-pixel text-center text-lg sm:text-xl text-[#ffe066]">
            Elige tu Luchador y Escenario
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="font-pixel text-xs text-[#9ae6ff]">Tu Personaje ({p1Name})</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {FIGHTER_ROSTER.map((cid) => {
                  const m = FIGHTER_META[cid];
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setMyChar(cid)}
                      className={`p-2 border-2 text-center transition-all ${
                        myChar === cid
                          ? 'bg-[#ffe66d] border-[#ff528a] text-[#240a18]'
                          : 'bg-[#2a1947] border-[#6b48a8] text-[#efe8ff]'
                      }`}
                    >
                      <span className="block font-pixel text-[10px] truncate">{m.name}</span>
                      <span className="block text-[9px] opacity-80 truncate">{m.energyName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-pixel text-xs text-[#ff99b8]">Rival ({p2Name})</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {FIGHTER_ROSTER.map((cid) => {
                  const m = FIGHTER_META[cid];
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setRivalChar(cid)}
                      className={`p-2 border-2 text-center transition-all ${
                        rivalChar === cid
                          ? 'bg-[#ff7096] border-[#ffe066] text-[#240a18]'
                          : 'bg-[#2a1947] border-[#6b48a8] text-[#efe8ff]'
                      }`}
                    >
                      <span className="block font-pixel text-[10px] truncate">{m.name}</span>
                      <span className="block text-[9px] opacity-80 truncate">{m.energyName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-pixel text-xs text-[#ffe066]">
              Escenario (basado en las pistas de carreras):
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {FIGHTER_STAGES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStageTheme(st.id)}
                  className={`px-2 py-2 border-2 text-center transition-all ${
                    stageTheme === st.id
                      ? 'bg-[#fff2b8] border-[#ff8c24] text-[#2b1400]'
                      : 'bg-[#251640] border-[#6b48a8] text-[#f2ecff]'
                  }`}
                >
                  <span className="font-pixel text-[10px] whitespace-nowrap">
                    {st.emoji} {st.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-body text-[#e2d4ff] bg-[#130a24] p-2.5 border border-[#523585]">
            <span>Mover / Palanca: <b>A / D / ← / →</b></span>
            <span>Saltar: <b>W / ↑</b></span>
            <span>Agachar: <b>S / ↓</b></span>
            <span>Combo Variado (x4): <b>J / Z</b></span>
            <span>Agarre Anime: <b>K / X</b></span>
            <span>Energía: <b>L / C</b></span>
            <span>ULTRA: <b>U / Espacio</b></span>
          </div>

          <button
            type="button"
            onClick={() => setPhase('playing')}
            className="w-full py-3.5 bg-[#ffe04d] hover:bg-[#ffcf24] border-4 border-[#b86b00] font-pixel text-sm sm:text-base text-[#361b00] shadow-[0_4px_0_#704000] active:translate-y-0.5"
          >
            ¡COMENZAR DUELO!
          </button>
        </div>
      )}

      {/* FULL-SCREEN ACTIVE FIGHTING CANVAS (Edge-to-edge, never squashed!) */}
      {phase !== 'select' && (
        <div ref={canvasBoxRef} className="relative w-full h-full flex-1 overflow-hidden">
          <canvas
            ref={canvasRef}
            className="block w-full h-full bg-black"
          />

          {/* Match End Overlay */}
          {phase === 'match_end' && matchBanner && (
            <div className="absolute inset-0 z-40 bg-[#0d061a]/75 flex flex-col items-center justify-center p-4 space-y-4">
              <p className="font-pixel text-3xl sm:text-4xl text-[#ffe04d] text-center">
                {matchBanner.iWon ? '🏆 ¡VICTORIA! 🏆' : '💥 ¡DERROTA! 💥'}
              </p>
              <p className="font-body text-sm sm:text-base text-white">
                Ganador: <b>{matchBanner.winnerName}</b> ({matchBanner.p1Rounds} - {matchBanner.p2Rounds})
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setMatchBanner(null);
                    initRound(1, 0, 0);
                    setPhase('playing');
                  }}
                  className="px-5 py-2.5 bg-[#ffe04d] border-2 border-[#b86b00] font-pixel text-xs text-[#2b1500]"
                >
                  Revancha
                </button>
                {!isOnline && (
                  <button
                    type="button"
                    onClick={() => setPhase('select')}
                    className="px-5 py-2.5 bg-[#7cdbff] border-2 border-[#1c6ca8] font-pixel text-xs text-[#0b253d]"
                  >
                    Cambiar Personaje / Pista
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#47162a] border-2 border-[#ff4d7d] font-pixel text-xs text-white"
                >
                  Salir
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Translucent Floating Arcade Joystick ("Palanca") & Action Buttons */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute bottom-2 sm:bottom-3 left-0 right-0 z-30 px-3 sm:px-5 flex items-end justify-between gap-2">
          {/* Translucent Interactive Arcade Stick ("Palanca") */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div
              ref={joystickBaseRef}
              role="slider"
              aria-label="Palanca de movimiento"
              aria-valuetext="Control direccional"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setJoyActive(true);
                const rect = e.currentTarget.getBoundingClientRect();
                const cx = rect.left + rect.width * 0.5;
                const cy = rect.top + rect.height * 0.5;
                const maxR = rect.width * 0.36;
                const dx = e.clientX - cx;
                const dy = e.clientY - cy;
                const dist = Math.hypot(dx, dy);
                const clampDist = Math.min(maxR, dist);
                const ang = Math.atan2(dy, dx);
                const kx = dist > 0.001 ? Math.cos(ang) * clampDist : 0;
                const ky = dist > 0.001 ? Math.sin(ang) * clampDist : 0;
                const nx = kx / maxR;
                const ny = ky / maxR;
                if (joystickKnobRef.current) {
                  joystickKnobRef.current.style.transform = `translate(${kx}px, ${ky}px)`;
                }
                touchMoveRef.current.left = nx < -0.28;
                touchMoveRef.current.right = nx > 0.28;
                touchMoveRef.current.down = ny > 0.48;
                if (ny < -0.45 && !joystickJumpLockRef.current) {
                  joystickJumpLockRef.current = true;
                  handleTouchAction('jump');
                }
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const cx = rect.left + rect.width * 0.5;
                const cy = rect.top + rect.height * 0.5;
                const maxR = rect.width * 0.36;
                const dx = e.clientX - cx;
                const dy = e.clientY - cy;
                const dist = Math.hypot(dx, dy);
                const clampDist = Math.min(maxR, dist);
                const ang = Math.atan2(dy, dx);
                const kx = dist > 0.001 ? Math.cos(ang) * clampDist : 0;
                const ky = dist > 0.001 ? Math.sin(ang) * clampDist : 0;
                const nx = kx / maxR;
                const ny = ky / maxR;
                if (joystickKnobRef.current) {
                  joystickKnobRef.current.style.transform = `translate(${kx}px, ${ky}px)`;
                }
                touchMoveRef.current.left = nx < -0.28;
                touchMoveRef.current.right = nx > 0.28;
                touchMoveRef.current.down = ny > 0.48;
                if (ny < -0.45 && !joystickJumpLockRef.current) {
                  joystickJumpLockRef.current = true;
                  handleTouchAction('jump');
                } else if (ny >= -0.25) {
                  joystickJumpLockRef.current = false;
                }
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                setJoyActive(false);
                joystickJumpLockRef.current = false;
                touchMoveRef.current.left = false;
                touchMoveRef.current.right = false;
                touchMoveRef.current.down = false;
                if (joystickKnobRef.current) {
                  joystickKnobRef.current.style.transform = 'translate(0px, 0px)';
                }
              }}
              onPointerCancel={() => {
                setJoyActive(false);
                joystickJumpLockRef.current = false;
                touchMoveRef.current.left = false;
                touchMoveRef.current.right = false;
                touchMoveRef.current.down = false;
                if (joystickKnobRef.current) {
                  joystickKnobRef.current.style.transform = 'translate(0px, 0px)';
                }
              }}
              className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full touch-none select-none cursor-grab active:cursor-grabbing flex items-center justify-center border-2 transition-colors ${
                joyActive
                  ? 'border-[#4bf0ff]/80 bg-[#1a1033]/45 shadow-[0_0_18px_rgba(75,240,255,0.4)]'
                  : 'border-white/30 bg-[#140b26]/30 shadow-[0_4px_14px_rgba(0,0,0,0.4)]'
              }`}
            >
              <div className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-white/20" />
              <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-pixel text-[#9fe8ff]/65">
                ▲
              </span>
              <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-pixel text-white/50">
                ▼
              </span>
              <span className="pointer-events-none absolute left-1.5 top-1/2 -translate-y-1/2 text-[9px] font-pixel text-white/55">
                ◀
              </span>
              <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-pixel text-white/55">
                ▶
              </span>

              <div className="pointer-events-none w-8 h-8 rounded-full bg-[#090412]/50 border border-white/25" />

              <div
                ref={joystickKnobRef}
                className="pointer-events-none absolute w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-white/75 opacity-80 shadow-[0_4px_12px_rgba(0,0,0,0.55)] transition-transform duration-75"
                style={{
                  background:
                    'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.9) 0%, rgba(255,107,157,0.8) 32%, rgba(217,27,92,0.75) 75%, rgba(110,6,43,0.8) 100%)',
                }}
              />
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            <button
              type="button"
              onPointerDown={() => handleTouchAction('strike')}
              className="px-3 sm:px-3.5 h-11 bg-[#ff4d7d]/55 hover:bg-[#ff4d7d]/75 border-2 border-[#ffd966]/75 font-pixel text-[10px] sm:text-[11px] text-white active:scale-95"
            >
              Golpe
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouchAction('grab')}
              className="px-3 sm:px-3.5 h-11 bg-[#ff8c24]/55 hover:bg-[#ff8c24]/75 border-2 border-[#fff2a6]/75 font-pixel text-[10px] sm:text-[11px] text-white active:scale-95"
            >
              Agarre
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouchAction('energy')}
              className="px-3 sm:px-3.5 h-11 bg-[#29b8ff]/55 hover:bg-[#29b8ff]/75 border-2 border-[#d4f4ff]/75 font-pixel text-[10px] sm:text-[11px] text-white active:scale-95"
            >
              Energía
            </button>
            <button
              type="button"
              disabled={hudUltra.p1 < 100}
              onPointerDown={() => handleTouchAction('ultra')}
              className={`px-3.5 h-11 border-2 font-pixel text-[10px] sm:text-[11px] active:scale-95 transition-all ${
                hudUltra.p1 >= 100
                  ? 'bg-gradient-to-r from-[#ff2e6e]/80 via-[#ffe04d]/85 to-[#3df4ff]/80 border-white text-[#240a18] animate-pulse shadow-[0_0_16px_rgba(255,224,77,0.75)]'
                  : 'bg-[#2a2238]/40 border-white/25 text-white/60'
              }`}
            >
              {hudUltra.p1 >= 100 ? '¡ULTRA!' : `Ultra ${hudUltra.p1}%`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
