import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import type { CharacterId } from '../three/buildBlackDogModel';
import type { KartTrackTheme } from '../three/buildKartTrack';
import {
  drawEnergyOrb32,
  drawFighterSprite32,
  FIGHTER_META,
  FIGHTER_ROSTER,
  type FighterPose,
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
  const keysRef = useRef<Record<string, boolean>>({});
  const touchMoveRef = useRef<{ left: boolean; right: boolean; down: boolean }>({
    left: false,
    right: false,
    down: false,
  });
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
    ultraBanner: { char: CharacterId; name: string; isP1: boolean } | null;
    speedLinesTimer: number;
    speedLinesColor: string;
    animTime: number;
    aiThinkTimer: number;
    aiIntent: 'approach' | 'retreat' | 'idle' | 'block';
    rewarded: boolean;
  } | null>(null);

  const audioOn = !muted;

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
        ultraBanner: null,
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
    (attacker: FighterState, isLocalActor: boolean) => {
      const g = gameRef.current;
      if (!g || g.phase !== 'fight' || attacker.hitstun > 0 || attacker.blockstun > 0) return;
      if (attacker.pose === 'ultra_charge' || attacker.pose === 'throw' || attacker.pose === 'grab') return;

      // Chain up to 3 distinct fast strikes!
      if (attacker.poseTimer > 0.08 && attacker.comboWindow <= 0) return;
      const nextStep = attacker.comboWindow > 0 ? Math.min(3, attacker.comboStep + 1) : 1;
      attacker.comboStep = nextStep;
      attacker.hitConfirmed = false;
      attacker.pose =
        nextStep === 1 ? 'jab1' : nextStep === 2 ? 'hook2' : 'finisher3';
      attacker.poseTimer = nextStep === 1 ? 0.19 : nextStep === 2 ? 0.23 : 0.34;
      attacker.comboWindow = nextStep < 3 ? 0.48 : 0;
      attacker.vx = attacker.facing * (nextStep === 3 ? 310 : 165);
      if (nextStep === 3 && attacker.y <= 4) {
        attacker.vy = 520;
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
      attacker.vx = attacker.facing * 430;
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
      g.orbs.push({
        id: orbIdRef.current++,
        ownerIsP1,
        char: owner.char,
        x: owner.x + owner.facing * 64,
        y: GROUND_Y - owner.y - 68,
        vx: owner.facing * (isUltra ? 760 : 540),
        vy: 0,
        facing: owner.facing,
        radius: isUltra ? 52 : 28,
        damage: isUltra ? 265 : 105,
        isUltra,
        life: 2.3,
        age: 0,
      });
      spawnBurst(
        owner.x + owner.facing * 60,
        GROUND_Y - owner.y - 68,
        isUltra ? meta.ultraColor : meta.auraColor,
        isUltra ? 26 : 12,
        isUltra ? 480 : 280,
        true
      );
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
      attacker.poseTimer = 1.05;
      attacker.ultraFirePending = true;
      attacker.invuln = 0.9;
      attacker.vx = 0;
      g.ultraFreeze = 0.85;
      g.speedLinesTimer = 1.05;
      g.speedLinesColor = meta.ultraColor;
      g.shake = 18;
      g.ultraBanner = {
        char: attacker.char,
        name: meta.ultraName,
        isP1: attacker === g.p1,
      };
      spawnBurst(attacker.x, GROUND_Y - attacker.y - 68, meta.ultraColor, 34, 520, true);
      fightAudio.playEnergy(true, audioOn, volume);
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
          if (act.kind === 'strike') triggerStrike(opp, false);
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

      // Super-freeze animation phase for Ultra cut-in!
      let dt = rawDt;
      if (g.ultraFreeze > 0) {
        g.ultraFreeze = Math.max(0, g.ultraFreeze - rawDt);
        dt = 0;
        if (g.ultraFreeze <= 0) {
          g.ultraBanner = null;
          // Fire pending Ultra energy blast!
          [g.p1, g.p2].forEach((f, idx) => {
            if (f.ultraFirePending) {
              f.ultraFirePending = false;
              fireEnergyOrb(f, idx === 0, true);
              g.shake = 20;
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
            } else if (dist > 310 && Math.random() < 0.45) {
              triggerEnergy(opp, false);
            } else if (dist < 130 && Math.random() < 0.34) {
              triggerGrab(opp, false);
            } else if (dist < 155 && Math.random() < 0.68) {
              triggerStrike(opp, false);
            } else if (me.poseTimer > 0 && dist < 175 && Math.random() < 0.5) {
              g.aiIntent = 'block';
            } else {
              g.aiIntent = dist > 140 ? 'approach' : Math.random() < 0.35 ? 'retreat' : 'approach';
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

          // Active strike hitboxes (3-hit combo!)
          if (
            g.phase === 'fight' &&
            !f.hitConfirmed &&
            (f.pose === 'jab1' || f.pose === 'hook2' || f.pose === 'finisher3')
          ) {
            const dx = (other.x - f.x) * f.facing;
            const dy = Math.abs(other.y - f.y);
            const reach = f.pose === 'finisher3' ? 148 : f.pose === 'hook2' ? 132 : 118;
            if (dx > 8 && dx < reach && dy < 102) {
              f.hitConfirmed = true;
              const isFinisher = f.pose === 'finisher3';
              applyHit(
                f,
                other,
                f.pose === 'jab1' ? 52 : f.pose === 'hook2' ? 74 : 118,
                f.facing * (isFinisher ? 540 : 195),
                isFinisher ? 520 : 110,
                isFinisher,
                isFinisher ? 15 : 9,
                isFinisher ? 11 : 6,
                (f.x + other.x) * 0.5,
                GROUND_Y - other.y - 68,
                FIGHTER_META[f.char].accentColor
              );
            }
          }

          // Active anime-style GRAB & THROW!
          if (g.phase === 'fight' && !f.hitConfirmed && f.pose === 'grab') {
            const dx = (other.x - f.x) * f.facing;
            if (dx > -10 && dx < 118 && other.y < 36) {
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
                GROUND_Y - 76,
                '#ffffff'
              );
            }
          }

          // Motion afterimages during high-speed throws, finishers & ultra dashes
          if (
            Math.abs(f.vx) > 460 ||
            f.pose === 'throw' ||
            f.pose === 'finisher3' ||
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

        // Prevent fighter overlap
        const overlap = 68 - Math.abs(g.p2.x - g.p1.x);
        if (overlap > 0 && Math.abs(g.p2.y - g.p1.y) < 76) {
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
          if (Math.random() < (o.isUltra ? 0.95 : 0.65)) {
            g.particles.push({
              x: o.x - o.facing * o.radius * 0.4,
              y: o.y + (Math.random() - 0.5) * o.radius * 0.9,
              vx: -o.facing * (40 + Math.random() * 90),
              vy: (Math.random() - 0.5) * 80,
              size: o.isUltra ? 9 : 5,
              color: o.isUltra
                ? FIGHTER_META[o.char].ultraColor
                : FIGHTER_META[o.char].auraColor,
              life: 0.25,
              age: 0,
              shape: 'circle',
            });
          }
          const target = o.ownerIsP1 ? g.p2 : g.p1;
          const shooter = o.ownerIsP1 ? g.p1 : g.p2;
          const tcy = GROUND_Y - target.y - 62;
          if (
            g.phase === 'fight' &&
            Math.hypot(o.x - target.x, o.y - tcy) < o.radius + 42
          ) {
            applyHit(
              shooter,
              target,
              o.damage,
              o.facing * (o.isUltra ? 680 : 280),
              o.isUltra ? 480 : 120,
              o.isUltra,
              o.isUltra ? 0 : 11,
              o.isUltra ? 18 : 9,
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
              o.isUltra ? 36 : 16,
              o.isUltra ? 580 : 320,
              true
            );
            g.orbs.splice(i, 1);
            continue;
          }
          if (o.age >= o.life || o.x < -100 || o.x > LOGICAL_W + 100) {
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

      // ==================== RENDER 32-BIT ARCADE FRAME ====================
      const camOffsetX = ((g.p1.x + g.p2.x) * 0.5 - LOGICAL_W * 0.5) * 0.25;
      const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 1.4 : 0;
      const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 1.4 : 0;

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // 1. Parallax 32-bit race-track stage
      drawFighterStage32(
        ctx,
        stageTheme,
        LOGICAL_W,
        LOGICAL_H,
        GROUND_Y,
        g.animTime,
        camOffsetX
      );

      // 2. Super-freeze dramatic dark vignette & anime speed lines
      if (g.ultraFreeze > 0) {
        ctx.fillStyle = 'rgba(10, 4, 24, 0.72)';
        ctx.fillRect(-30, -30, LOGICAL_W + 60, LOGICAL_H + 60);
      }
      if (g.speedLinesTimer > 0) {
        ctx.save();
        ctx.strokeStyle = g.speedLinesColor;
        ctx.globalAlpha = Math.min(0.65, g.speedLinesTimer * 0.85);
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + g.animTime * 4;
          const r0 = 180 + (i % 3) * 40;
          ctx.lineWidth = i % 2 === 0 ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(LOGICAL_W * 0.5 + Math.cos(a) * r0, LOGICAL_H * 0.5 + Math.sin(a) * r0);
          ctx.lineTo(LOGICAL_W * 0.5 + Math.cos(a) * 680, LOGICAL_H * 0.5 + Math.sin(a) * 680);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Contact Shadows on floor
      [g.p1, g.p2].forEach((f) => {
        const sc = Math.max(0.45, 1 - f.y / 360);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(f.x, GROUND_Y + 6, 42 * sc, 10 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Afterimages
      g.afterimages.forEach((ai) => {
        ctx.save();
        ctx.globalAlpha = ai.alpha;
        ctx.translate(ai.x, GROUND_Y - ai.y);
        drawFighterSprite32(ctx, ai.char, ai.pose, 0, g.animTime, ai.facing, false, true, false);
        ctx.restore();
      });

      // 5. Detailed 32-Bit Fighters
      [g.p1, g.p2].forEach((f) => {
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
          f.ultra >= 100 || f.pose === 'ultra_charge'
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

      // 8. Top Classic Arcade HUD (Health bars, delayed damage trail, timer, Ultra bars, rounds!)
      const barW = 376;
      const drawHealthBar = (f: FighterState, isLeft: boolean) => {
        const bx = isLeft ? 44 : LOGICAL_W - 44 - barW;
        const by = 30;
        ctx.fillStyle = '#181024';
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 4;
        ctx.fillRect(bx - 3, by - 3, barW + 6, 30);
        ctx.strokeRect(bx - 3, by - 3, barW + 6, 30);

        const trailW = (Math.max(0, f.trailHp) / MAX_HP) * barW;
        const hpW = (Math.max(0, f.hp) / MAX_HP) * barW;
        ctx.fillStyle = '#ff3655';
        ctx.fillRect(isLeft ? bx + barW - trailW : bx, by, trailW, 24);
        const hg = ctx.createLinearGradient(bx, by, bx, by + 24);
        hg.addColorStop(0, f.hp > 250 ? '#ffe659' : '#ff6b52');
        hg.addColorStop(1, f.hp > 250 ? '#f59e0b' : '#dc2626');
        ctx.fillStyle = hg;
        ctx.fillRect(isLeft ? bx + barW - hpW : bx, by, hpW, 24);

        // Name & Round victory gems
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = isLeft ? 'left' : 'right';
        ctx.fillStyle = '#fff7d6';
        ctx.fillText(f.name.toUpperCase(), isLeft ? bx : bx + barW, by + 48);

        for (let r = 0; r < 2; r++) {
          const rx = isLeft ? bx + barW - 14 - r * 26 : bx + 14 + r * 26;
          ctx.fillStyle = r < f.roundsWon ? '#ffe04d' : '#2a2238';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, by + 42, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Ultra Power Gauge at bottom corners!
        const uy = LOGICAL_H - 42;
        const uw = 280;
        const ux = isLeft ? 44 : LOGICAL_W - 44 - uw;
        ctx.fillStyle = '#120a21';
        ctx.strokeStyle = f.ultra >= 100 ? '#fff066' : '#7a52a8';
        ctx.lineWidth = 3;
        ctx.fillRect(ux, uy, uw, 20);
        ctx.strokeRect(ux, uy, uw, 20);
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
        ctx.fillRect(isLeft ? ux + 2 : ux + uw - 2 - uFill, uy + 2, uFill, 16);
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = isLeft ? 'left' : 'right';
        ctx.fillStyle = f.ultra >= 100 ? '#ffe66d' : '#e2d9ff';
        ctx.fillText(
          f.ultra >= 100 ? '¡ULTRA LISTO! (U / Espacio)' : `ULTRA ${Math.round(f.ultra)}%`,
          isLeft ? ux : ux + uw,
          uy - 7
        );

        // Combo counter
        if (f.comboCount >= 2) {
          ctx.font = '900 32px sans-serif';
          ctx.textAlign = isLeft ? 'left' : 'right';
          ctx.fillStyle = '#ffe04d';
          ctx.strokeStyle = '#1a0612';
          ctx.lineWidth = 5;
          const label = `${f.comboCount} HITS!`;
          ctx.strokeText(label, isLeft ? 54 : LOGICAL_W - 54, 154);
          ctx.fillText(label, isLeft ? 54 : LOGICAL_W - 54, 154);
        }
      };

      drawHealthBar(g.p1, true);
      drawHealthBar(g.p2, false);

      // Center Arcade Timer Box
      ctx.fillStyle = '#1c102e';
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(LOGICAL_W * 0.5 - 48, 18, 96, 58, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = g.roundTimer <= 15 ? '#ff4d6d' : '#fff7c2';
      ctx.fillText(String(Math.ceil(g.roundTimer)).padStart(2, '0'), LOGICAL_W * 0.5, 48);

      // Ultra Cut-In Banner!
      if (g.ultraBanner) {
        const meta = FIGHTER_META[g.ultraBanner.char];
        ctx.fillStyle = meta.ultraColor;
        ctx.globalAlpha = 0.88;
        ctx.fillRect(0, LOGICAL_H * 0.5 - 66, LOGICAL_W, 118);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.strokeRect(-4, LOGICAL_H * 0.5 - 66, LOGICAL_W + 8, 118);
        ctx.font = '900 44px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff9d6';
        ctx.strokeStyle = '#18051a';
        ctx.lineWidth = 8;
        ctx.strokeText(`⚡ ${g.ultraBanner.name} ⚡`, LOGICAL_W * 0.5, LOGICAL_H * 0.5 - 4);
        ctx.fillText(`⚡ ${g.ultraBanner.name} ⚡`, LOGICAL_W * 0.5, LOGICAL_H * 0.5 - 4);
      }

      // Round / FIGHT / K.O. Banner
      if (g.roundBannerTimer > 0 && g.roundBanner) {
        ctx.font = '900 72px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = g.roundBanner === '¡K.O.!' ? '#ff3b5c' : '#ffe659';
        ctx.strokeStyle = '#16061a';
        ctx.lineWidth = 12;
        ctx.strokeText(g.roundBanner, LOGICAL_W * 0.5, LOGICAL_H * 0.42);
        ctx.fillText(g.roundBanner, LOGICAL_W * 0.5, LOGICAL_H * 0.42);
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
      {/* Top Bar */}
      <div className="w-full max-w-[1060px] px-3 py-1.5 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-pixel text-xs sm:text-sm text-[#ffe066] truncate">
            🥊 Lucha 32-Bit · {FIGHTER_STAGES.find((s) => s.id === stageTheme)?.label}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label="Silenciar audio"
            className="w-9 h-9 bg-[#231438] border-2 border-[#7e54bd] flex items-center justify-center text-white"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Salir de Lucha 32-Bit"
            className="h-9 px-3 bg-[#47162a] hover:bg-[#66203c] border-2 border-[#ff4d7d] font-pixel text-[11px] flex items-center gap-1"
          >
            <X className="w-4 h-4" />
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
            <span>Mover: <b>A / D / ← / →</b></span>
            <span>Saltar: <b>W / ↑</b></span>
            <span>Golpe (x3): <b>J / Z</b></span>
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

      {/* ACTIVE FIGHTING CANVAS */}
      {phase !== 'select' && (
        <div className="relative w-full max-w-[1040px] flex-1 flex items-center justify-center px-2 min-h-0">
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            className="w-full h-auto max-h-full aspect-video border-4 border-[#ffd966] bg-black shadow-[0_12px_40px_rgba(0,0,0,0.75)]"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Match End Overlay */}
          {phase === 'match_end' && matchBanner && (
            <div className="absolute inset-0 bg-[#0d061a]/78 flex flex-col items-center justify-center p-4 space-y-4">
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

      {/* Arcade Touch & Quick Action Buttons */}
      {phase === 'playing' && (
        <div className="w-full max-w-[1040px] px-3 py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => (touchMoveRef.current.left = true)}
              onPointerUp={() => (touchMoveRef.current.left = false)}
              onPointerLeave={() => (touchMoveRef.current.left = false)}
              className="w-12 h-12 bg-[#23153a] border-2 border-[#8c64cc] font-pixel text-base text-white active:bg-[#3f256b]"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => (touchMoveRef.current.right = true)}
              onPointerUp={() => (touchMoveRef.current.right = false)}
              onPointerLeave={() => (touchMoveRef.current.right = false)}
              className="w-12 h-12 bg-[#23153a] border-2 border-[#8c64cc] font-pixel text-base text-white active:bg-[#3f256b]"
            >
              ▶
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouchAction('jump')}
              className="w-12 h-12 bg-[#23153a] border-2 border-[#8c64cc] font-pixel text-base text-white active:bg-[#3f256b]"
            >
              ▲
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <button
              type="button"
              onPointerDown={() => handleTouchAction('strike')}
              className="px-3 h-12 bg-[#ff4d7d] border-2 border-[#ffd966] font-pixel text-[11px] text-white active:scale-95"
            >
              Golpe
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouchAction('grab')}
              className="px-3 h-12 bg-[#ff8c24] border-2 border-[#fff2a6] font-pixel text-[11px] text-white active:scale-95"
            >
              Agarre
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouchAction('energy')}
              className="px-3 h-12 bg-[#29b8ff] border-2 border-[#d4f4ff] font-pixel text-[11px] text-[#05243b] active:scale-95"
            >
              Energía
            </button>
            <button
              type="button"
              disabled={hudUltra.p1 < 100}
              onPointerDown={() => handleTouchAction('ultra')}
              className={`px-3.5 h-12 border-2 font-pixel text-[11px] active:scale-95 transition-all ${
                hudUltra.p1 >= 100
                  ? 'bg-gradient-to-r from-[#ff2e6e] via-[#ffe04d] to-[#3df4ff] border-white text-[#240a18] animate-pulse'
                  : 'bg-[#2a2238] border-[#52436e] text-[#9b8cb8] opacity-70'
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
