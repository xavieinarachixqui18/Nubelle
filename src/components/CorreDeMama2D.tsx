import React, { useEffect, useRef, useState } from 'react';
import { X, Volume2, VolumeX } from 'lucide-react';
import type { CharacterId } from '../three/buildBlackDogModel';
import { drawFighterSprite32, type FighterPose } from '../utils/fighterSprites32';

export interface CorreMamaRemotePeer {
  id: string;
  name: string;
  character?: CharacterId;
  progress: number;
  y: number;
  hp: number;
  ducking: boolean;
  boosted: boolean;
  updatedAt: number;
}

export interface CorreDeMama2DProps {
  playerName: string;
  p1Character: CharacterId;
  p2Character: CharacterId;
  p2Name?: string;
  isOnline: boolean;
  sfxEnabled: boolean;
  volume: number;
  remotePeersRef: React.MutableRefObject<Record<string, CorreMamaRemotePeer>>;
  onSendState?: (state: {
    character?: CharacterId;
    progress: number;
    y: number;
    hp: number;
    ducking: boolean;
    boosted: boolean;
  }) => void;
  onSendWin?: () => void;
  onWinReward?: () => void;
  onClose: () => void;
}

interface ZoneDef {
  id: string;
  name: string;
  start: number;
  end: number;
  skyTop: string;
  skyBottom: string;
  buildingColor: string;
  accentColor: string;
  lampColor: string;
  groundColor: string;
  signText: string;
  signBg: string;
  signFg: string;
}

const PHASE_LEN = 7000;
const TRACK_LEN = PHASE_LEN * 3; // 3x longer for 3 full epic phases!

const ZONES: ZoneDef[] = [
  {
    id: 'habitacion',
    name: 'Habitación',
    start: 0,
    end: 1000,
    skyTop: '#0d1024',
    skyBottom: '#1c203d',
    buildingColor: '#2c2238',
    accentColor: '#f5b041',
    lampColor: '#ffd27d',
    groundColor: '#3a2b2e',
    signText: 'HABITACIÓN',
    signBg: '#4a304d',
    signFg: '#ffe4b5',
  },
  {
    id: 'calle',
    name: 'Calle',
    start: 1000,
    end: 2000,
    skyTop: '#090d1f',
    skyBottom: '#16213e',
    buildingColor: '#1f293d',
    accentColor: '#60a5fa',
    lampColor: '#ffdfa0',
    groundColor: '#222630',
    signText: 'CALLE NOCTURNA',
    signBg: '#1d4ed8',
    signFg: '#ffffff',
  },
  {
    id: 'escuela',
    name: 'Escuela',
    start: 2000,
    end: 3000,
    skyTop: '#0b1026',
    skyBottom: '#1d2744',
    buildingColor: '#3b2429',
    accentColor: '#34d399',
    lampColor: '#ffe79e',
    groundColor: '#2b2d38',
    signText: 'ESCUELA',
    signBg: '#166534',
    signFg: '#fef08a',
  },
  {
    id: 'hospital',
    name: 'Hospital',
    start: 3000,
    end: 4000,
    skyTop: '#081224',
    skyBottom: '#142942',
    buildingColor: '#203247',
    accentColor: '#38bdf8',
    lampColor: '#b3e5fc',
    groundColor: '#26323d',
    signText: '+ HOSPITAL',
    signBg: '#f8fafc',
    signFg: '#dc2626',
  },
  {
    id: 'bomberos',
    name: 'Bomberos',
    start: 4000,
    end: 5000,
    skyTop: '#120b1c',
    skyBottom: '#2d1420',
    buildingColor: '#42191c',
    accentColor: '#ef4444',
    lampColor: '#ff8a80',
    groundColor: '#292226',
    signText: 'BOMBEROS',
    signBg: '#b91c1c',
    signFg: '#fde047',
  },
  {
    id: 'tortilleria',
    name: 'Tortillería',
    start: 5000,
    end: 6000,
    skyTop: '#120e21',
    skyBottom: '#2b2029',
    buildingColor: '#3d2c1e',
    accentColor: '#f59e0b',
    lampColor: '#ffe082',
    groundColor: '#2e2621',
    signText: 'TORTILLERÍA',
    signBg: '#d97706',
    signFg: '#fff8e1',
  },
  {
    id: 'oxxo',
    name: 'OXXO',
    start: 6000,
    end: 7000,
    skyTop: '#0a0f22',
    skyBottom: '#261420',
    buildingColor: '#2f1a1f',
    accentColor: '#facc15',
    lampColor: '#fff099',
    groundColor: '#23242b',
    signText: 'OXXO',
    signBg: '#dc2626',
    signFg: '#fde047',
  },
];

interface ObstacleItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
  zoneId: string;
  high: boolean;
  hit: boolean;
  pickedByMom: boolean;
  label: string;
  color: string;
  accent: string;
}

interface PowerUpItem {
  id: number;
  x: number;
  y: number;
  kind: 'soda' | 'pizza';
  collected: boolean;
}

interface ThrownProp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  kind: string;
  color: string;
  accent: string;
  label: string;
  hit: boolean;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'smoke' | 'spark' | 'heart' | 'dust' | 'fizz';
}

function getZoneAt(worldX: number): ZoneDef {
  const localX = ((worldX % PHASE_LEN) + PHASE_LEN) % PHASE_LEN;
  for (let i = 0; i < ZONES.length; i++) {
    if (localX < ZONES[i].end) return ZONES[i];
  }
  return ZONES[ZONES.length - 1];
}

function getBossPhase(worldX: number): 1 | 2 | 3 {
  if (worldX >= PHASE_LEN * 2) return 3;
  if (worldX >= PHASE_LEN) return 2;
  return 1;
}

function makeSoundPlayer() {
  let ctx: AudioContext | null = null;
  const ensure = () => {
    if (!ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };
  const tone = (
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    gainVal: number,
    enabled: boolean,
    vol: number
  ) => {
    if (!enabled || vol <= 0.01) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    g.gain.setValueAtTime(gainVal * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };
  return {
    jump: (en: boolean, v: number) => tone(260, 560, 0.14, 'triangle', 0.16, en, v),
    hurt: (en: boolean, v: number) => tone(210, 72, 0.24, 'sawtooth', 0.22, en, v),
    throwProp: (en: boolean, v: number) => tone(420, 170, 0.18, 'square', 0.12, en, v),
    soda: (en: boolean, v: number) => {
      tone(440, 880, 0.18, 'triangle', 0.16, en, v);
      setTimeout(() => tone(660, 1180, 0.16, 'sine', 0.14, en, v), 85);
    },
    pizza: (en: boolean, v: number) => {
      tone(523, 659, 0.14, 'sine', 0.15, en, v);
      setTimeout(() => tone(659, 784, 0.16, 'sine', 0.15, en, v), 90);
    },
    momAngry: (en: boolean, v: number) => {
      tone(150, 480, 0.36, 'sawtooth', 0.18, en, v);
      setTimeout(() => tone(520, 110, 0.42, 'sawtooth', 0.2, en, v), 180);
    },
    // Wild Cat + Godzilla hybrid scream telegraph before Mom throws something!
    catZillaScream: (en: boolean, v: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;

      // Layer 1: Godzilla low booming resonant roar (sawtooth sweep + bandpass)
      const roarOsc = ac.createOscillator();
      const roarSub = ac.createOscillator();
      const roarFilter = ac.createBiquadFilter();
      const roarGain = ac.createGain();
      roarOsc.type = 'sawtooth';
      roarSub.type = 'square';
      roarOsc.frequency.setValueAtTime(145, now);
      roarOsc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
      roarOsc.frequency.exponentialRampToValueAtTime(72, now + 0.68);
      roarSub.frequency.setValueAtTime(72, now);
      roarSub.frequency.exponentialRampToValueAtTime(118, now + 0.18);
      roarSub.frequency.exponentialRampToValueAtTime(42, now + 0.68);
      roarFilter.type = 'bandpass';
      roarFilter.frequency.setValueAtTime(460, now);
      roarFilter.frequency.exponentialRampToValueAtTime(980, now + 0.18);
      roarFilter.frequency.exponentialRampToValueAtTime(240, now + 0.68);
      roarFilter.Q.value = 3.2;
      roarGain.gain.setValueAtTime(0.001, now);
      roarGain.gain.linearRampToValueAtTime(0.24 * v, now + 0.06);
      roarGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      roarOsc.connect(roarFilter);
      roarSub.connect(roarFilter);
      roarFilter.connect(roarGain);
      roarGain.connect(ac.destination);
      roarOsc.start(now);
      roarSub.start(now);
      roarOsc.stop(now + 0.74);
      roarSub.stop(now + 0.74);

      // Layer 2: Crazy angry cat yowl / screech with fast vibrato!
      const catOsc = ac.createOscillator();
      const catVib = ac.createOscillator();
      const catVibGain = ac.createGain();
      const catGain = ac.createGain();
      catOsc.type = 'sawtooth';
      catOsc.frequency.setValueAtTime(690, now);
      catOsc.frequency.exponentialRampToValueAtTime(1640, now + 0.14);
      catOsc.frequency.exponentialRampToValueAtTime(580, now + 0.34);
      catOsc.frequency.exponentialRampToValueAtTime(1320, now + 0.48);
      catOsc.frequency.exponentialRampToValueAtTime(360, now + 0.68);
      catVib.frequency.setValueAtTime(28, now);
      catVibGain.gain.setValueAtTime(65, now);
      catVib.connect(catVibGain);
      catVibGain.connect(catOsc.frequency);
      catGain.gain.setValueAtTime(0.001, now);
      catGain.gain.linearRampToValueAtTime(0.14 * v, now + 0.05);
      catGain.gain.setValueAtTime(0.13 * v, now + 0.36);
      catGain.gain.exponentialRampToValueAtTime(0.001, now + 0.70);
      catOsc.connect(catGain);
      catGain.connect(ac.destination);
      catOsc.start(now);
      catVib.start(now);
      catOsc.stop(now + 0.72);
      catVib.stop(now + 0.72);
    },
    // Phase 2 constant "INARAAAAA" roar: aggressive Dog bark/growl + wild Cat screech!
    catDogInaraRoar: (en: boolean, v: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;

      // Aggressive Dog bark punch -> deep snarling growl
      const dogOsc = ac.createOscillator();
      const dogGain = ac.createGain();
      const dogFilter = ac.createBiquadFilter();
      dogOsc.type = 'sawtooth';
      dogOsc.frequency.setValueAtTime(220, now);
      dogOsc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
      dogOsc.frequency.linearRampToValueAtTime(128, now + 0.34);
      dogOsc.frequency.exponentialRampToValueAtTime(64, now + 0.88);
      dogFilter.type = 'lowpass';
      dogFilter.frequency.setValueAtTime(1250, now);
      dogFilter.frequency.exponentialRampToValueAtTime(340, now + 0.88);
      dogGain.gain.setValueAtTime(0.001, now);
      dogGain.gain.linearRampToValueAtTime(0.24 * v, now + 0.03);
      dogGain.gain.setValueAtTime(0.18 * v, now + 0.42);
      dogGain.gain.exponentialRampToValueAtTime(0.001, now + 0.90);
      dogOsc.connect(dogFilter);
      dogFilter.connect(dogGain);
      dogGain.connect(ac.destination);
      dogOsc.start(now);
      dogOsc.stop(now + 0.92);

      // Fierce Cat hiss/yowl slicing right on top!
      const catOsc = ac.createOscillator();
      const catVib = ac.createOscillator();
      const catVibG = ac.createGain();
      const catGain = ac.createGain();
      catOsc.type = 'triangle';
      catOsc.frequency.setValueAtTime(560, now + 0.05);
      catOsc.frequency.exponentialRampToValueAtTime(1480, now + 0.24);
      catOsc.frequency.linearRampToValueAtTime(1180, now + 0.56);
      catOsc.frequency.exponentialRampToValueAtTime(420, now + 0.88);
      catVib.frequency.setValueAtTime(34, now);
      catVibG.gain.setValueAtTime(55, now);
      catVib.connect(catVibG);
      catVibG.connect(catOsc.frequency);
      catGain.gain.setValueAtTime(0.001, now + 0.05);
      catGain.gain.linearRampToValueAtTime(0.16 * v, now + 0.14);
      catGain.gain.setValueAtTime(0.14 * v, now + 0.54);
      catGain.gain.exponentialRampToValueAtTime(0.001, now + 0.90);
      catOsc.connect(catGain);
      catGain.connect(ac.destination);
      catOsc.start(now + 0.05);
      catVib.start(now + 0.05);
      catOsc.stop(now + 0.92);
      catVib.stop(now + 0.92);
    },
    endingSweet: (en: boolean, v: number) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => tone(n, n * 1.01, 0.45, 'sine', 0.13, en, v), idx * 140);
      });
    },
  };
}

function buildCourseData(): { obstacles: ObstacleItem[]; powerUps: PowerUpItem[] } {
  const obstacles: ObstacleItem[] = [];
  const powerUps: PowerUpItem[] = [];
  let oid = 1;
  let pid = 1;

  const zoneCatalog: Record<
    string,
    Array<{ kind: string; label: string; w: number; h: number; high: boolean; color: string; accent: string }>
  > = {
    habitacion: [
      { kind: 'chair', label: 'Silla', w: 46, h: 56, high: false, color: '#9a5b2c', accent: '#d6a46f' },
      { kind: 'toys', label: 'Juguetes', w: 50, h: 42, high: false, color: '#ec4899', accent: '#fde047' },
      { kind: 'laundry', label: 'Ropa', w: 52, h: 46, high: false, color: '#8b5cf6', accent: '#e9d5ff' },
      { kind: 'pillow', label: 'Almohada', w: 62, h: 32, high: true, color: '#f8fafc', accent: '#93c5fd' },
    ],
    calle: [
      { kind: 'cone', label: 'Cono', w: 36, h: 48, high: false, color: '#f97316', accent: '#ffffff' },
      { kind: 'trash', label: 'Bote', w: 46, h: 54, high: false, color: '#475569', accent: '#94a3b8' },
      { kind: 'cable', label: 'Rama', w: 68, h: 28, high: true, color: '#334155', accent: '#22c55e' },
    ],
    escuela: [
      { kind: 'desk', label: 'Pupitre', w: 58, h: 46, high: false, color: '#b45309', accent: '#d97706' },
      { kind: 'backpack', label: 'Mochila', w: 42, h: 40, high: false, color: '#2563eb', accent: '#facc15' },
      { kind: 'banner', label: 'Bandera', w: 66, h: 30, high: true, color: '#16a34a', accent: '#ffffff' },
    ],
    hospital: [
      { kind: 'stretcher', label: 'Camilla', w: 72, h: 46, high: false, color: '#e2e8f0', accent: '#38bdf8' },
      { kind: 'wetfloor', label: 'Piso mojado', w: 38, h: 44, high: false, color: '#facc15', accent: '#1e293b' },
      { kind: 'lamp', label: 'Lámpara', w: 66, h: 28, high: true, color: '#bae6fd', accent: '#ef4444' },
    ],
    bomberos: [
      { kind: 'hydrant', label: 'Hidrante', w: 36, h: 52, high: false, color: '#dc2626', accent: '#fde047' },
      { kind: 'hose', label: 'Manguera', w: 58, h: 36, high: false, color: '#eab308', accent: '#7f1d1d' },
      { kind: 'ladder', label: 'Escalera', w: 74, h: 28, high: true, color: '#cbd5e1', accent: '#ef4444' },
    ],
    tortilleria: [
      { kind: 'sack', label: 'Maíz', w: 48, h: 46, high: false, color: '#d6b180', accent: '#92400e' },
      { kind: 'crate', label: 'Huacal', w: 56, h: 42, high: false, color: '#a16207', accent: '#fef08a' },
      { kind: 'tarp', label: 'Lona', w: 70, h: 28, high: true, color: '#f59e0b', accent: '#fef3c7' },
    ],
    oxxo: [
      { kind: 'basket', label: 'Canasta', w: 46, h: 38, high: false, color: '#dc2626', accent: '#fde047' },
      { kind: 'display', label: 'Refrescos', w: 52, h: 54, high: false, color: '#ef4444', accent: '#ffffff' },
      { kind: 'sign', label: 'Oferta', w: 66, h: 30, high: true, color: '#facc15', accent: '#b91c1c' },
    ],
  };

  // Populate all 3 phases (0 -> 21000), ramping obstacle pacing & keeping generous Pizza/Soda spawns!
  for (let ph = 0; ph < 3; ph++) {
    const baseOff = ph * PHASE_LEN;
    const step = ph === 0 ? 240 : ph === 1 ? 225 : 205;
    for (let zi = 0; zi < ZONES.length; zi++) {
      const z = ZONES[zi];
      const items = zoneCatalog[z.id];
      const startOffset = ph === 0 && zi === 0 ? 360 : 120;
      for (let x = z.start + startOffset; x < z.end - 130; x += step) {
        const pick = items[(oid * 7 + zi * 3 + ph) % items.length];
        obstacles.push({
          id: oid++,
          x: baseOff + x + ((oid * 37) % 45),
          y: pick.high ? 62 : 0,
          w: pick.w,
          h: pick.h,
          kind: pick.kind,
          zoneId: z.id,
          high: pick.high,
          hit: false,
          pickedByMom: false,
          label: pick.label,
          color: pick.color,
          accent: pick.accent,
        });
        if (oid % (ph === 2 ? 2 : 3) === 0) {
          powerUps.push({
            id: pid++,
            x: baseOff + x + Math.round(step * 0.5),
            y: pid % 2 === 0 ? 82 : 28,
            kind: pid % 2 === 0 ? 'soda' : 'pizza',
            collected: false,
          });
        }
      }
    }
  }
  return { obstacles, powerUps };
}

export const CorreDeMama2D: React.FC<CorreDeMama2DProps> = ({
  playerName,
  p1Character,
  p2Character,
  p2Name = 'Amigo',
  isOnline,
  sfxEnabled,
  volume,
  remotePeersRef,
  onSendState,
  onSendWin,
  onWinReward,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>('intro');
  const [muted, setMuted] = useState(!sfxEnabled);
  const [hud, setHud] = useState({
    hp: 100,
    progress: 0,
    zoneName: 'Habitación',
    boosted: false,
    slowed: false,
    momDist: 160,
    bossPhase: 1 as 1 | 2 | 3,
  });

  // Store ALL changing props & callbacks in refs so the game loop NEVER resets on parent re-render!
  const propsRef = useRef({
    playerName,
    p1Character,
    p2Character,
    p2Name,
    isOnline,
    volume,
    onSendState,
    onSendWin,
    onWinReward,
  });
  useEffect(() => {
    propsRef.current = {
      playerName,
      p1Character,
      p2Character,
      p2Name,
      isOnline,
      volume,
      onSendState,
      onSendWin,
      onWinReward,
    };
  }, [playerName, p1Character, p2Character, p2Name, isOnline, volume, onSendState, onSendWin, onWinReward]);

  const inputRef = useRef({ jump: false, duck: false, dash: false });
  const phaseRef = useRef<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>('intro');
  const mutedRef = useRef(!sfxEnabled);
  const restartRef = useRef<() => void>(() => {});
  const skipIntroRef = useRef<() => void>(() => {});

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Run simulation ONCE per mount — fixes the dinner-table freeze caused by inline parent callbacks!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sound = makeSoundPlayer();

    const makeGlowSprite = (innerColor: string, midColor: string, size = 128) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d')!;
      const grad = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.35, midColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    };

    const glowWarm = makeGlowSprite('rgba(255,226,148,0.68)', 'rgba(255,190,90,0.22)', 160);
    const glowCyan = makeGlowSprite('rgba(165,235,255,0.62)', 'rgba(56,189,248,0.18)', 160);
    const glowRed = makeGlowSprite('rgba(255,95,95,0.65)', 'rgba(220,38,38,0.20)', 160);
    const glowMoon = makeGlowSprite('rgba(240,248,255,0.75)', 'rgba(148,197,255,0.18)', 180);
    const glowGold = makeGlowSprite('rgba(255,235,120,0.78)', 'rgba(250,204,21,0.24)', 160);
    const glowPink = makeGlowSprite('rgba(255,175,215,0.72)', 'rgba(244,114,182,0.2)', 160);

    const stars = Array.from({ length: 68 }, (_, i) => ({
      x: (i * 197.3) % 1000,
      y: (i * 73.1) % 300,
      r: (i % 3) * 0.75 + 0.8,
      tw: i * 0.9,
    }));

    let course = buildCourseData();
    let introTimer = 0;
    let endingTimer = 0;
    let angrySoundPlayed = false;
    let endSoundPlayed = false;
    let winSent = false;
    let rewardGiven = false;
    let lastBossPhase: 1 | 2 | 3 = 1;
    let phaseBannerTimer = 0;
    let phaseBannerText = '';
    let inaraRoarCd = 2.0;
    let inaraTextTimer = 0;
    let phaseFlash = 0;

    const p = {
      x: 180,
      y: 0,
      vy: 0,
      hp: 100,
      grounded: true,
      ducking: false,
      boostTimer: 0,
      slowTimer: 0,
      invuln: 0,
      dashCd: 0,
      runCycle: 0,
      hurtFlash: 0,
    };
    const mom = {
      x: -95,
      y: 0,
      throwCd: 4.4,
      throwWarnTimer: 0,
      pendingThrow: null as null | { kind: string; color: string; accent: string; label: string },
      pickTimer: 0,
      runCycle: 0,
    };
    const buddy = {
      x: 120,
      y: 0,
      vy: 0,
      runCycle: 0.9,
    };
    let thrownProps: ThrownProp[] = [];
    let particles: Particle[] = [];
    let netSyncAccum = 0;
    let hudAccum = 0;
    let screenShake = 0;

    const resetGame = () => {
      course = buildCourseData();
      introTimer = 0;
      endingTimer = 0;
      angrySoundPlayed = false;
      endSoundPlayed = false;
      winSent = false;
      rewardGiven = false;
      lastBossPhase = 1;
      phaseBannerTimer = 0;
      phaseBannerText = '';
      inaraRoarCd = 2.0;
      inaraTextTimer = 0;
      phaseFlash = 0;
      Object.assign(p, {
        x: 180,
        y: 0,
        vy: 0,
        hp: 100,
        grounded: true,
        ducking: false,
        boostTimer: 0,
        slowTimer: 0,
        invuln: 0,
        dashCd: 0,
        runCycle: 0,
        hurtFlash: 0,
      });
      Object.assign(mom, {
        x: -95,
        y: 0,
        throwCd: 4.4,
        throwWarnTimer: 0,
        pendingThrow: null,
        pickTimer: 0,
        runCycle: 0,
      });
      buddy.x = 126;
      buddy.y = 0;
      buddy.vy = 0;
      thrownProps = [];
      particles = [];
      screenShake = 0;
      phaseRef.current = 'intro';
      setPhase('intro');
    };
    restartRef.current = resetGame;
    skipIntroRef.current = () => {
      if (phaseRef.current === 'intro') {
        phaseRef.current = 'playing';
        setPhase('playing');
      }
    };

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      kind: Particle['kind'],
      speed = 90
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.4 + Math.random() * 0.8);
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'smoke' || kind === 'heart' ? 75 : 30),
          size: kind === 'smoke' ? 8 + Math.random() * 10 : kind === 'heart' ? 10 + Math.random() * 6 : 4 + Math.random() * 4,
          color,
          life: 0,
          maxLife: kind === 'smoke' || kind === 'heart' ? 0.9 + Math.random() * 0.5 : 0.45 + Math.random() * 0.3,
          kind,
        });
      }
    };

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
      fill: string,
      stroke?: string,
      lw = 2
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
    };

    // Draw the REAL existing playable characters from fighterSprites32.ts!
    const drawPlayableKid = (
      sx: number,
      sy: number,
      character: CharacterId,
      pose: FighterPose,
      scale: number,
      animTime: number,
      facing: 1 | -1,
      label: string,
      boosted: boolean,
      hurtFlash: boolean,
      invulnBlink: boolean
    ) => {
      ctx.save();
      ctx.translate(sx, sy);

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 22 * scale * 1.9, 6 * scale * 1.6, 0, 0, Math.PI * 2);
      ctx.fill();

      if (boosted) {
        ctx.drawImage(glowCyan, -54, -84, 108, 108);
      }

      if (invulnBlink) ctx.globalAlpha = 0.58;
      ctx.save();
      ctx.scale(scale, scale);
      drawFighterSprite32(
        ctx,
        character,
        pose,
        0,
        animTime,
        facing,
        false,
        hurtFlash,
        boosted,
        boosted ? 0.55 : 0
      );
      ctx.restore();
      ctx.globalAlpha = 1;

      // Floating name pill
      const tagY = -(pose === 'crouch' ? 140 : 196) * scale - 10;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      const tw = Math.max(38, ctx.measureText(label).width + 12);
      drawRoundedRect(-tw / 2, tagY - 12, tw, 15, 5, 'rgba(15,23,42,0.82)', 'rgba(255,255,255,0.28)', 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, tagY - 1);

      ctx.restore();
    };

    // High-detail 2D Mom illustrated directly from the attached photo:
    // - Long silky dark espresso-brown/black hair (flows past chest; flies up electrified when angry!)
    // - Warm medium tan skin tone + delicate small beauty marks
    // - Distinctive black rectangular-rounded glasses with CRIMSON/REDDISH inner frame lining & silver temple bars!
    // - Almond dark eyes with winged black eyeliner + arched natural brows
    // - Full dusty-rose / mauve-nude lips
    // - Black t-shirt with distressed white/gray graphic print + dark jeans
    const drawMom = (
      sx: number,
      sy: number,
      scale: number,
      angryAmount: number, // 0 happy/calm -> 1 furious!
      runPhase: number,
      picking: boolean,
      facing: 1 | -1,
      time: number
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(facing * scale, scale);

      // Atmospheric aura
      if (angryAmount > 0.3) {
        ctx.globalAlpha = Math.min(0.85, angryAmount);
        ctx.drawImage(glowRed, -82, -138, 164, 164);
        ctx.globalAlpha = 1;
      } else {
        ctx.drawImage(glowPink, -66, -126, 132, 132);
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const bend = picking ? 0.36 : angryAmount > 0.55 ? 0.1 : 0;
      const swing = runPhase === 0 ? 0 : Math.sin(runPhase * 13) * 18;
      const bob = runPhase === 0 ? Math.sin(time * 2.5) * 1.4 : Math.abs(Math.cos(runPhase * 13)) * -4.5;

      // Skin color smoothly shifts from warm medium tan (#d8a982) -> vivid angry crimson red!
      const rCol = Math.round(216 + (236 - 216) * angryAmount);
      const gCol = Math.round(169 + (48 - 169) * angryAmount);
      const bCol = Math.round(130 + (54 - 130) * angryAmount);
      const skinColor = `rgb(${rCol},${gCol},${bCol})`;
      const skinShadow = `rgb(${Math.max(0, rCol - 32)},${Math.max(0, gCol - 28)},${Math.max(0, bCol - 26)})`;

      ctx.save();
      ctx.translate(0, bob);
      ctx.rotate(bend);

      // --- BACK LAYER: Long flowing dark espresso-black hair ---
      const hairDark = '#1a110f';
      const hairMid = '#2d1e1a';
      const hairShine = '#4a352f';
      ctx.fillStyle = hairDark;
      ctx.strokeStyle = '#0c0706';
      ctx.lineWidth = 2;

      if (angryAmount < 0.35) {
        // Long glossy hair cascading smoothly over back & past chest (just like photo!)
        const sway = Math.sin(time * 3.2) * 3;
        ctx.beginPath();
        ctx.moveTo(-22, -98);
        ctx.bezierCurveTo(-34, -70, -34 + sway, -38, -28 + sway, -18);
        ctx.quadraticCurveTo(-18, -10, -10, -18);
        ctx.lineTo(14, -18);
        ctx.quadraticCurveTo(26, -12, 30 + sway * 0.6, -24);
        ctx.bezierCurveTo(34, -48, 30, -76, 22, -98);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Silky hair shine ribbons
        ctx.strokeStyle = hairShine;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-18, -82);
        ctx.quadraticCurveTo(-24, -55, -20 + sway * 0.5, -28);
        ctx.moveTo(19, -78);
        ctx.quadraticCurveTo(24, -54, 21 + sway * 0.4, -30);
        ctx.stroke();
      } else {
        // Electrified rising long dark hair bursting upward & flaring out!
        const lift = angryAmount;
        ctx.beginPath();
        ctx.moveTo(-24, -84);
        const spikes = 9;
        for (let i = 0; i <= spikes; i++) {
          const t = i / spikes;
          const sxp = -34 + t * 68;
          const midWave = i % 2 === 0 ? -18 - lift * 30 : -4 - lift * 12;
          const jitter = Math.sin(time * 28 + i * 1.9) * 5 * lift;
          ctx.lineTo(sxp + jitter, -94 + midWave);
        }
        ctx.lineTo(24, -84);
        ctx.quadraticCurveTo(34, -64, 28, -42);
        ctx.lineTo(-28, -42);
        ctx.quadraticCurveTo(-34, -64, -24, -84);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Electric yellow arcs crackling around hair
        if (angryAmount > 0.6) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          [-26, 0, 26].forEach((ax, ai) => {
            const jy = Math.sin(time * 32 + ai * 2.4) * 6;
            ctx.beginPath();
            ctx.moveTo(ax, -104);
            ctx.lineTo(ax - 6, -118 + jy);
            ctx.lineTo(ax + 4, -124 + jy);
            ctx.stroke();
          });
        }
      }

      // --- LEGS (Dark fitted jeans + dark sneakers) ---
      ctx.lineCap = 'round';
      ctx.lineWidth = 11;
      ctx.strokeStyle = '#1f2937';
      ctx.beginPath();
      ctx.moveTo(-7, -30);
      ctx.lineTo(-7 + swing, -4);
      ctx.moveTo(7, -30);
      ctx.lineTo(7 - swing, -4);
      ctx.stroke();
      // Sneakers
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(-14 + swing, -7, 16, 8, 3, '#0f172a', '#475569', 1.2);
      drawRoundedRect(-1 - swing, -7, 16, 8, 3, '#0f172a', '#475569', 1.2);

      // --- TORSO: Black graphic t-shirt (exact look from photo!) ---
      ctx.save();
      drawRoundedRect(-20, -68, 40, 42, 10, '#16161c', '#09090b', 2);
      // Crew neck collar
      ctx.strokeStyle = '#2d2d36';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -68, 9, 0.1, Math.PI - 0.1);
      ctx.stroke();
      // Distressed white/gray graphic lines across shirt front (inspired by photo!)
      ctx.strokeStyle = 'rgba(203,213,225,0.68)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-6, -42, 9, Math.PI * 0.9, Math.PI * 1.9);
      ctx.moveTo(-12, -37);
      ctx.lineTo(8, -37);
      ctx.moveTo(-10, -32);
      ctx.lineTo(12, -32);
      ctx.stroke();
      ctx.restore();

      // Back arm
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(-14, -60);
      ctx.lineTo(-22 - swing * 0.45, -42);
      ctx.stroke();

      // Neck
      ctx.fillStyle = skinShadow;
      ctx.fillRect(-6, -74, 12, 10);

      // --- HEAD (Oval/heart-shaped portrait likeness!) ---
      ctx.fillStyle = skinColor;
      ctx.strokeStyle = '#3b241c';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-19, -98);
      ctx.bezierCurveTo(-21, -79, -12, -68, 0, -66);
      ctx.bezierCurveTo(13, -68, 22, -79, 20, -98);
      ctx.bezierCurveTo(19, -114, -18, -114, -19, -98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle warm blush on cheeks (soft rose when happy/calm!)
      ctx.fillStyle =
        angryAmount > 0.4
          ? `rgba(255,60,60,${0.32 * angryAmount})`
          : 'rgba(225,130,130,0.28)';
      ctx.beginPath();
      ctx.ellipse(-10, -83, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(11, -83, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Steam puffing out of BOTH ears when angry!
      if (angryAmount > 0.42) {
        [-1, 1].forEach((side) => {
          const puffOff = (time * 40) % 26;
          ctx.fillStyle = `rgba(255,255,255,${Math.max(0.12, 0.9 - puffOff / 28)})`;
          ctx.beginPath();
          ctx.arc(side * (23 + puffOff * 0.85), -88 - puffOff * 0.3, 5 + puffOff * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(side * (31 + puffOff * 0.95), -93 - puffOff * 0.42, 3.5 + puffOff * 0.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Hair crown & soft off-center part framing forehead & sides (very faithful to photo!)
      ctx.fillStyle = hairMid;
      ctx.strokeStyle = '#0f0908';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-20, -96);
      ctx.bezierCurveTo(-22, -112, -8, -119, 3, -117);
      ctx.bezierCurveTo(16, -116, 23, -108, 21, -94);
      ctx.quadraticCurveTo(17, -104, 1, -109);
      ctx.quadraticCurveTo(-13, -105, -20, -96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Side hair strands falling beside shoulders when calm
      if (angryAmount < 0.45) {
        ctx.fillStyle = hairDark;
        ctx.beginPath();
        ctx.moveTo(-20, -95);
        ctx.quadraticCurveTo(-27, -75, -22, -52);
        ctx.lineTo(-14, -52);
        ctx.quadraticCurveTo(-21, -74, -17, -93);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(20, -94);
        ctx.quadraticCurveTo(28, -74, 24, -52);
        ctx.lineTo(15, -52);
        ctx.quadraticCurveTo(22, -73, 17, -92);
        ctx.closePath();
        ctx.fill();
      }

      // Soft arched eyebrows (tilt sharply down behind glasses when angry!)
      ctx.strokeStyle = '#241815';
      ctx.lineWidth = 1.9;
      if (angryAmount > 0.45) {
        ctx.beginPath();
        ctx.moveTo(-14, -100);
        ctx.lineTo(-3, -95);
        ctx.moveTo(15, -100);
        ctx.lineTo(4, -95);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-15, -97);
        ctx.quadraticCurveTo(-9, -101, -3, -98);
        ctx.moveTo(4, -98);
        ctx.quadraticCurveTo(10, -101, 16, -97);
        ctx.stroke();
      }

      // Almond eyes + distinctive WINGED BLACK EYELINER!
      if (angryAmount > 0.45) {
        // Swollen, bulging furious eyes with branching red veins & winged liner
        ctx.fillStyle = 'rgba(220,38,38,0.28)';
        ctx.beginPath();
        ctx.ellipse(-8, -90, 5.8, 4.8, 0, 0, Math.PI * 2);
        ctx.ellipse(9, -90, 5.8, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5f2';
        ctx.strokeStyle = '#3b1515';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(-8, -90, 4.9, 4.0, 0, 0, Math.PI * 2);
        ctx.ellipse(9, -90, 4.9, 4.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny red veins
        ctx.strokeStyle = 'rgba(210,30,45,0.85)';
        ctx.lineWidth = 0.7;
        [-8, 9].forEach((ex) => {
          ctx.beginPath();
          ctx.moveTo(ex - 4.3, -90.6);
          ctx.lineTo(ex - 2.0, -90.0);
          ctx.moveTo(ex + 4.3, -89.4);
          ctx.lineTo(ex + 2.0, -90.0);
          ctx.moveTo(ex, -93.6);
          ctx.lineTo(ex + 0.4, -91.8);
          ctx.stroke();
        });
        ctx.fillStyle = '#1b110f';
        const jx = Math.sin(time * 42) * 0.45;
        ctx.beginPath();
        ctx.arc(-7.4 + jx, -90, 1.9, 0, Math.PI * 2);
        ctx.arc(9.4 + jx, -90, 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Warm dark almond eyes with signature winged liner
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-8, -90, 4.2, 2.8, 0, 0, Math.PI * 2);
        ctx.ellipse(9, -90, 4.2, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e1614';
        ctx.beginPath();
        ctx.arc(-7.6, -90, 2.1, 0, Math.PI * 2);
        ctx.arc(9.4, -90, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-8.3, -90.8, 0.75, 0, Math.PI * 2);
        ctx.arc(8.7, -90.8, 0.75, 0, Math.PI * 2);
        ctx.fill();
        // Winged eyeliner flicks!
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12.5, -90.5);
        ctx.quadraticCurveTo(-8, -93.6, -4, -90.5);
        ctx.moveTo(-12.5, -90.5);
        ctx.lineTo(-14.8, -92.3);
        ctx.moveTo(5, -90.5);
        ctx.quadraticCurveTo(9, -93.6, 13.5, -90.5);
        ctx.moveTo(13.5, -90.5);
        ctx.lineTo(15.8, -92.3);
        ctx.stroke();
      }

      // --- ICONIC GLASSES from the photo! ---
      // Black thick outer rectangular-rounded frame + CRIMSON/REDDISH inner rim lining + silver temple bars!
      const drawLensFrame = (lx: number, ly: number, lw: number, lh: number) => {
        // Subtle glossy lens tint
        ctx.fillStyle = 'rgba(235,248,255,0.16)';
        drawRoundedRect(lx, ly, lw, lh, 4, 'rgba(235,248,255,0.14)');
        // Red/rose inner rim lining (distinctive detail from photo!)
        drawRoundedRect(lx + 1, ly + 1, lw - 2, lh - 2, 3.5, 'rgba(0,0,0,0)', '#c24952', 1.4);
        // Thick black outer frame
        drawRoundedRect(lx, ly, lw, lh, 4, 'rgba(0,0,0,0)', '#141418', 2.6);
        // Diagonal lens reflection highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(lx + 2.5, ly + lh - 3);
        ctx.lineTo(lx + 6, ly + 2.5);
        ctx.stroke();
      };
      drawLensFrame(-16.5, -95.5, 15.5, 11.5);
      drawLensFrame(1.8, -95.5, 15.5, 11.5);
      // Nose bridge
      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-1, -91.5);
      ctx.quadraticCurveTo(0.4, -93.2, 1.8, -91.5);
      ctx.stroke();
      // Tiny silver temple hinge bars on outer corners (exact match!)
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-18.6, -93, 2, 4.2);
      ctx.fillRect(17.4, -93, 2, 4.2);

      // Soft rounded nose
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0.5, -88);
      ctx.lineTo(2.4, -81.5);
      ctx.quadraticCurveTo(0.4, -80, -2.1, -81.5);
      ctx.stroke();

      // Tiny beauty marks / freckles (subtle likeness detail!)
      ctx.fillStyle = 'rgba(72,42,28,0.52)';
      ctx.beginPath();
      ctx.arc(3.5, -78.2, 0.7, 0, Math.PI * 2);
      ctx.arc(-2.6, -69.6, 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Full dusty-rose / mauve-nude lips (signature look!) OR shouting mouth framed by her OWN lips!
      if (angryAmount > 0.45) {
        // Open mouth interior
        ctx.fillStyle = '#4c0d14';
        ctx.beginPath();
        ctx.ellipse(0.4, -73.4, 6.6, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Curved teeth
        ctx.fillStyle = '#fff8ee';
        ctx.fillRect(-4.6, -77.2, 10, 2.2);
        ctx.fillRect(-4.0, -70.6, 8.8, 1.8);
        // Tongue
        ctx.fillStyle = '#dc5a6b';
        ctx.beginPath();
        ctx.ellipse(0.4, -71.5, 4.2, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
        // Upper full dusty-mauve lip (cupid's bow)
        ctx.fillStyle = '#c27b73';
        ctx.strokeStyle = '#733d38';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-7.2, -74.0);
        ctx.quadraticCurveTo(-3.2, -79.4, 0.4, -78.1);
        ctx.quadraticCurveTo(4.0, -79.4, 8.0, -74.0);
        ctx.quadraticCurveTo(3.2, -76.6, 0.4, -76.2);
        ctx.quadraticCurveTo(-2.6, -76.6, -7.2, -74.0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lower full dusty-mauve lip
        ctx.fillStyle = '#b46b64';
        ctx.beginPath();
        ctx.moveTo(-7.0, -73.6);
        ctx.quadraticCurveTo(0.4, -68.4, 7.8, -73.6);
        ctx.quadraticCurveTo(0.4, -65.2, -7.0, -73.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Upper lip Cupid's bow
        ctx.fillStyle = '#bc7b71';
        ctx.strokeStyle = '#7c4740';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-6, -74.5);
        ctx.quadraticCurveTo(-2.5, -77.6, 0.4, -76.0);
        ctx.quadraticCurveTo(3.2, -77.6, 6.8, -74.5);
        ctx.quadraticCurveTo(0.4, -70.6, -6, -74.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lip gloss line
        ctx.strokeStyle = 'rgba(255,232,226,0.45)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-3.2, -73.2);
        ctx.quadraticCurveTo(0.4, -71.8, 3.8, -73.2);
        ctx.stroke();
      }

      // Front arm with iconic CHANCLA raised when angry!
      const armAng = angryAmount > 0.4 ? -1.05 + Math.sin(runPhase * 15) * 0.42 : 0.25;
      ctx.save();
      ctx.translate(15, -60);
      ctx.rotate(armAng);
      ctx.strokeStyle = skinColor;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(20, -4);
      ctx.stroke();
      if (angryAmount > 0.4) {
        // Detailed Flip-Flop (CHANCLA)
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(26, -6, 13, 6, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(21, -4);
        ctx.lineTo(31, -8);
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
      ctx.restore();
    };

    // High-detail cohesive 2D illustrated giant head for Phase 2!
    // Keeps every recognizable feature & exact color palette from the user's reference:
    // warm olive-tan skin, long center-parted espresso-black hair, black glasses with crimson inner rim & silver bars,
    // beauty marks, winged black eyeliner, and full dusty-mauve lips — seamlessly animated in 2D!
    // When screaming ("INARAAAAA!!"), her eyes swell & bulge forward past the glasses filled with red veins,
    // and her OWN full mauve lips stretch wide open revealing teeth, tongue, throat, and deep facial creases.
    const drawGiantMomFace2D = (
      cxHead: number,
      cyHead: number,
      rx: number,
      ry: number,
      screamAmt: number, // 0 = seething glare, 1 = FULL UNHINGED ROAR!
      time: number
    ) => {
      const s = Math.max(0, Math.min(1, screamAmt));
      const jitX = Math.sin(time * 58) * (1.5 + s * 4.2);
      const jitY = Math.cos(time * 51) * (1.0 + s * 3.0);

      ctx.save();
      ctx.translate(cxHead + jitX * 0.45, cyHead + jitY * 0.45);
      const scaleX = rx / 76;
      const scaleY = ry / 92;
      ctx.scale(scaleX, scaleY);

      // Exact natural skin & hair palette with dynamic rage flush
      const skinR = Math.round(218 + 20 * s);
      const skinG = Math.round(169 - 38 * s);
      const skinB = Math.round(128 - 34 * s);
      const skinBase = `rgb(${skinR},${skinG},${skinB})`;
      const skinDeep = `rgb(${Math.max(0, skinR - 36)},${Math.max(0, skinG - 34)},${Math.max(0, skinB - 30)})`;
      const skinLight = `rgb(${Math.min(255, skinR + 24)},${Math.min(255, skinG + 20)},${Math.min(255, skinB + 16)})`;
      const hairDark = '#180f0d';
      const hairMid = '#2b1c18';
      const hairHighlight = '#4d352d';

      // --- 1. Electrified long straight dark espresso hair bursting behind head ---
      ctx.fillStyle = hairDark;
      ctx.strokeStyle = '#090505';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const spikes = 18;
      for (let i = 0; i <= spikes; i++) {
        const ang = -Math.PI * 1.15 + (i / spikes) * Math.PI * 1.3;
        const flare = i % 2 === 0 ? 114 + s * 22 : 84 + s * 8;
        const wave = Math.sin(time * 26 + i * 1.7) * (3 + s * 5);
        const px = Math.cos(ang) * (flare * 0.92 + wave);
        const py = Math.sin(ang) * (flare * 1.02) - 4;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.bezierCurveTo(96, 26, 98, 72, 82, 108);
      ctx.quadraticCurveTo(56, 92, 42, 76);
      ctx.lineTo(-42, 76);
      ctx.quadraticCurveTo(-56, 92, -84, 106);
      ctx.bezierCurveTo(-102, 72, -100, 26, -84, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Long hair side gloss streaks
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-72, -22);
      ctx.quadraticCurveTo(-84, 30, -76, 82);
      ctx.moveTo(72, -22);
      ctx.quadraticCurveTo(84, 30, 76, 82);
      ctx.stroke();

      // Electric yellow fury arcs crackling in hair during roar
      if (s > 0.25) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.6;
        [-64, -22, 24, 62].forEach((ax, i) => {
          const j = Math.sin(time * 34 + i * 2.1) * 7;
          ctx.beginPath();
          ctx.moveTo(ax, -74);
          ctx.lineTo(ax - 7 + j * 0.4, -96 + j);
          ctx.lineTo(ax + 6, -106 - j * 0.3);
          ctx.stroke();
        });
      }

      // --- 2. Neck & collar hint ---
      ctx.fillStyle = skinDeep;
      ctx.fillRect(-26, 68, 52, 34);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 78, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // --- 3. Head shape (soft oval-heart tapering to her softly rounded chin) ---
      ctx.fillStyle = skinBase;
      ctx.strokeStyle = '#3c2119';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-68, -24);
      ctx.bezierCurveTo(-72, -78, -36, -96, 0, -96);
      ctx.bezierCurveTo(38, -96, 72, -78, 68, -24);
      ctx.bezierCurveTo(68, 22, 52, 62, 24, 80);
      ctx.quadraticCurveTo(0, 95, -24, 80);
      ctx.bezierCurveTo(-52, 62, -68, 22, -68, -24);
      ctx.closePath();
      ctx.fill();

      // Subtle 2D cel-shaded depth inside face clip
      ctx.save();
      ctx.clip();
      const faceGrad = ctx.createRadialGradient(-10, -26, 10, 0, 0, 106);
      faceGrad.addColorStop(0, skinLight);
      faceGrad.addColorStop(0.58, 'rgba(0,0,0,0)');
      faceGrad.addColorStop(1, skinDeep);
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = faceGrad;
      ctx.fillRect(-85, -105, 170, 210);
      ctx.globalAlpha = 1;

      // Intense furious blush on cheeks & temples
      ctx.fillStyle = `rgba(220,42,48,${0.18 + s * 0.34})`;
      ctx.beginPath();
      ctx.ellipse(-38, 12, 24, 15, -0.1, 0, Math.PI * 2);
      ctx.ellipse(40, 12, 24, 15, 0.1, 0, Math.PI * 2);
      ctx.ellipse(0, -64, 48, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep angry forehead / brow crease shadows & cheek scream folds
      ctx.strokeStyle = `rgba(92,32,26,${0.45 + s * 0.4})`;
      ctx.lineWidth = 2.4;
      // Forehead tension waves
      ctx.beginPath();
      ctx.moveTo(-26, -56);
      ctx.quadraticCurveTo(0, -50 - s * 4, 26, -56);
      ctx.moveTo(-18, -46);
      ctx.quadraticCurveTo(0, -41 - s * 3, 18, -46);
      // Glabella frown lines between brows
      ctx.moveTo(-6, -38);
      ctx.lineTo(-3, -24);
      ctx.moveTo(6, -38);
      ctx.lineTo(3, -24);
      ctx.stroke();

      // Deep nasolabial folds flanking nose & stretching down past mouth when roaring!
      if (s > 0.1) {
        ctx.strokeStyle = `rgba(92,34,28,${0.32 + s * 0.45})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-18, 8);
        ctx.quadraticCurveTo(-36 - s * 6, 26, -34 - s * 6, 54 + s * 8);
        ctx.moveTo(19, 8);
        ctx.quadraticCurveTo(37 + s * 6, 26, 35 + s * 6, 54 + s * 8);
        ctx.stroke();
      }
      ctx.restore();

      // Re-stroke clean outer face outline
      ctx.strokeStyle = '#3c2119';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-68, -24);
      ctx.bezierCurveTo(-72, -78, -36, -96, 0, -96);
      ctx.bezierCurveTo(38, -96, 72, -78, 68, -24);
      ctx.bezierCurveTo(68, 22, 52, 62, 24, 80);
      ctx.quadraticCurveTo(0, 95, -24, 80);
      ctx.bezierCurveTo(-52, 62, -68, 22, -68, -24);
      ctx.closePath();
      ctx.stroke();

      // --- 4. Signature Center-Parted Dark Espresso Hair Framing Forehead & Temples ---
      ctx.fillStyle = hairMid;
      ctx.strokeStyle = '#0f0807';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-70, -14);
      ctx.bezierCurveTo(-78, -66, -42, -104, 0, -102);
      ctx.bezierCurveTo(44, -104, 78, -66, 70, -14);
      ctx.quadraticCurveTo(58, -56, 2, -82);
      ctx.quadraticCurveTo(-56, -56, -70, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crisp center part line & glossy hair sheen arcs (exact likeness!)
      ctx.strokeStyle = '#0b0605';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -101);
      ctx.lineTo(1, -80);
      ctx.stroke();
      ctx.strokeStyle = hairHighlight;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-14, -92);
      ctx.quadraticCurveTo(-36, -80, -52, -52);
      ctx.moveTo(14, -92);
      ctx.quadraticCurveTo(38, -80, 52, -52);
      ctx.stroke();

      // Flowing side hair strands beside cheeks
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.moveTo(-69, -18);
      ctx.quadraticCurveTo(-82, 28, -70, 80);
      ctx.lineTo(-56, 74);
      ctx.quadraticCurveTo(-66, 28, -59, -16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(69, -18);
      ctx.quadraticCurveTo(82, 28, 70, 80);
      ctx.lineTo(56, 74);
      ctx.quadraticCurveTo(66, 28, 59, -16);
      ctx.closePath();
      ctx.fill();

      // --- 5. Signature beauty marks / freckles (from photo!) ---
      ctx.fillStyle = 'rgba(66,36,24,0.68)';
      [
        { x: -12, y: -70, r: 1.8 }, // forehead left-center
        { x: -1, y: -74, r: 1.2 },  // subtle forehead dot
        { x: 42, y: -6, r: 1.6 },   // near outer corner of her left eye
        { x: 11, y: 27, r: 1.3 },   // near upper lip
        { x: -24, y: 20, r: 1.1 },  // subtle cheek freckle
      ].forEach((m) => {
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // --- 6. Natural softly arched dark-brown eyebrows (slanted intensely with rage!) ---
      ctx.strokeStyle = '#241714';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      const browDip = 6 + s * 10;
      ctx.beginPath();
      ctx.moveTo(-54, -36 - s * 5);
      ctx.quadraticCurveTo(-30, -45 - s * 4, -10, -34 + browDip);
      ctx.moveTo(10, -34 + browDip);
      ctx.quadraticCurveTo(30, -45 - s * 4, 54, -36 - s * 5);
      ctx.stroke();

      // --- 7. Iconic Glasses Frame BACK LAYER (lens glass sits behind bulging eyes!) ---
      const glassTilt = Math.sin(time * 28) * 0.04 * s;
      const glassLift = -s * 8;
      ctx.save();
      ctx.translate(0, glassLift);
      ctx.rotate(glassTilt);
      const drawLensGlass = (lx: number, ly: number, lw: number, lh: number) => {
        ctx.fillStyle = 'rgba(230,245,255,0.22)';
        drawRoundedRect(lx, ly, lw, lh, 12, 'rgba(230,245,255,0.18)');
        // Red/burgundy inner rim accent (distinctive photo detail!)
        drawRoundedRect(lx + 2.5, ly + 2.5, lw - 5, lh - 5, 10, 'rgba(0,0,0,0)', '#c2414f', 3.4);
        // Thick glossy black rounded-rectangular frame
        drawRoundedRect(lx, ly, lw, lh, 12, 'rgba(0,0,0,0)', '#141418', 6.5);
        // Diagonal lens shine
        ctx.strokeStyle = 'rgba(255,255,255,0.34)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(lx + 8, ly + lh - 9);
        ctx.lineTo(lx + 18, ly + 8);
        ctx.stroke();
      };
      drawLensGlass(-60, -30, 54, 40);
      drawLensGlass(6, -30, 54, 40);
      // Curved nose bridge
      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-6, -15);
      ctx.quadraticCurveTo(0, -21, 6, -15);
      ctx.stroke();
      // Signature vertical silver metal hinge bars on outer corners!
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(-66, -21, 4.5, 12);
      ctx.fillRect(61.5, -21, 4.5, 12);
      ctx.restore();

      // --- 8. BULGING, SWOLLEN, BLOODSHOT EYES (Pop straight OUT past the glasses when screaming!) ---
      const eyeConfigs = [
        { ex: -32, side: -1 },
        { ex: 32, side: 1 },
      ];
      eyeConfigs.forEach(({ ex, side }) => {
        const ey = -11 - s * 2;
        const bulgeW = 19 + s * 10;
        const bulgeH = 13 + s * 12;

        // Swollen puffy inflamed eyelids surrounding the popped-out eyeball!
        const puffGrad = ctx.createRadialGradient(ex, ey, bulgeW * 0.55, ex, ey, bulgeW + 10);
        puffGrad.addColorStop(0, `rgba(210,55,62,${0.48 + s * 0.36})`);
        puffGrad.addColorStop(0.65, `rgba(180,68,68,${0.25 + s * 0.25})`);
        puffGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = puffGrad;
        ctx.beginPath();
        ctx.ellipse(ex, ey, bulgeW + 10, bulgeH + 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Swollen eye bag crease underneath
        ctx.strokeStyle = `rgba(110,42,40,${0.45 + s * 0.45})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ex, ey + 5, bulgeW * 0.85, Math.PI * 0.16, Math.PI * 0.84);
        ctx.stroke();

        // Popping eyeball sphere (white tinted subtly pink-red at edges from extreme pressure!)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey, bulgeW, bulgeH, 0, 0, Math.PI * 2);
        const sclGrad = ctx.createRadialGradient(ex, ey, bulgeW * 0.28, ex, ey, bulgeW);
        sclGrad.addColorStop(0, '#fffdf9');
        sclGrad.addColorStop(0.7, '#ffeae6');
        sclGrad.addColorStop(1, '#f7baba');
        ctx.fillStyle = sclGrad;
        ctx.fill();
        ctx.clip();

        // Dense branching pulsing CRIMSON BLOODSHOT VEINS radiating from the rims!
        const veinCount = 10;
        const pulseV = 0.72 + Math.sin(time * 24 + side) * 0.22;
        ctx.strokeStyle = `rgba(210,22,38,${Math.min(0.95, 0.42 + s * 0.52) * pulseV})`;
        ctx.lineCap = 'round';
        for (let v = 0; v < veinCount; v++) {
          const ang = (v / veinCount) * Math.PI * 2 + side * 0.3;
          const x0 = ex + Math.cos(ang) * (bulgeW + 2);
          const y0 = ey + Math.sin(ang) * (bulgeH + 2);
          const reach = 0.32 + (v % 3) * 0.14 + s * 0.14;
          const xm = ex + Math.cos(ang + 0.14) * bulgeW * (1 - reach * 0.55);
          const ym = ey + Math.sin(ang + 0.14) * bulgeH * (1 - reach * 0.55);
          const x1 = ex + Math.cos(ang - 0.08) * bulgeW * (1 - reach);
          const y1 = ey + Math.sin(ang - 0.08) * bulgeH * (1 - reach);
          ctx.lineWidth = 1.6 + s * 0.9;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(xm, ym, x1, y1);
          ctx.stroke();
          // Tiny forked branch vein
          ctx.lineWidth = 0.9 + s * 0.5;
          ctx.beginPath();
          ctx.moveTo(xm, ym);
          ctx.lineTo(
            xm + Math.cos(ang + (v % 2 === 0 ? 0.8 : -0.8)) * (7 + s * 4),
            ym + Math.sin(ang + (v % 2 === 0 ? 0.8 : -0.8)) * (5 + s * 3)
          );
          ctx.stroke();
        }

        // Shrinking trembling dark espresso iris & pinpoint pupil (unhinged rage!)
        const pjx = Math.sin(time * 62 + side * 1.4) * (1.2 + s * 2.2);
        const pjy = Math.cos(time * 54 + side) * (0.9 + s * 1.5);
        const irisR = Math.max(4.5, 9.2 - s * 4.4);
        ctx.fillStyle = '#2d1a14';
        ctx.beginPath();
        ctx.arc(ex + pjx + side * 1.2, ey + pjy, irisR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#090707';
        ctx.beginPath();
        ctx.arc(ex + pjx + side * 1.2, ey + pjy, Math.max(2.2, irisR * 0.5), 0, Math.PI * 2);
        ctx.fill();
        // Sharp white glossy specular highlights on bulging eyeball
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.ellipse(ex - bulgeW * 0.34, ey - bulgeH * 0.32, 4.5, 2.8, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + pjx + side * 1.2 - 2, ey + pjy - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp dark outline of bulging eye + signature winged BLACK EYELINER flick!
        ctx.strokeStyle = '#190d0c';
        ctx.lineWidth = 2.6 + s * 0.8;
        ctx.beginPath();
        ctx.ellipse(ex, ey, bulgeW, bulgeH, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Signature winged eyeliner tail at outer corners
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(ex + side * (bulgeW - 3), ey - 2);
        ctx.quadraticCurveTo(ex + side * (bulgeW + 6), ey - 7, ex + side * (bulgeW + 10), ey - 10);
        ctx.stroke();
      });

      // --- 9. Soft rounded nose (with flared nostrils during roar!) ---
      ctx.fillStyle = skinDeep;
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.quadraticCurveTo(-10, 14, -14, 18);
      ctx.quadraticCurveTo(0, 24, 14, 18);
      ctx.quadraticCurveTo(10, 14, 6, -2);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      // Tip highlight
      ctx.fillStyle = 'rgba(255,232,210,0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Nostrils (flare wider with scream!)
      ctx.fillStyle = '#4e251d';
      ctx.beginPath();
      ctx.ellipse(-6.5 - s * 2, 18, 2.8 + s * 1.4, 1.8 + s * 1.0, -0.25, 0, Math.PI * 2);
      ctx.ellipse(6.5 + s * 2, 18, 2.8 + s * 1.4, 1.8 + s * 1.0, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // --- 10. HER OWN MOUTH & FULL DUSTY-MAUVE LIPS stretching dynamically into a visceral scream! ---
      const mouthCenterY = 44 + s * 4;
      const mouthHalfW = 22 + s * 17;
      const mouthOpen = 6 + s * 28 + Math.sin(time * 34) * (3.5 * s);
      const upperInnerY = mouthCenterY - mouthOpen * 0.48;
      const lowerInnerY = mouthCenterY + mouthOpen * 0.62;

      // Dark anatomical oral cavity + deep throat
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-mouthHalfW, mouthCenterY);
      ctx.bezierCurveTo(-mouthHalfW * 0.72, upperInnerY - 6, mouthHalfW * 0.72, upperInnerY - 6, mouthHalfW, mouthCenterY);
      ctx.bezierCurveTo(mouthHalfW * 0.76, lowerInnerY + 8, -mouthHalfW * 0.76, lowerInnerY + 8, -mouthHalfW, mouthCenterY);
      ctx.closePath();
      const throatGrad = ctx.createRadialGradient(0, mouthCenterY, 2, 0, mouthCenterY, mouthHalfW);
      throatGrad.addColorStop(0, '#220307');
      throatGrad.addColorStop(0.68, '#580d16');
      throatGrad.addColorStop(1, '#7c1a25');
      ctx.fillStyle = throatGrad;
      ctx.fill();
      ctx.clip();

      // Hanging uvula at back of throat when mouth opens wide
      if (s > 0.35) {
        ctx.fillStyle = '#c94558';
        ctx.beginPath();
        ctx.moveTo(-4, upperInnerY + 4);
        ctx.quadraticCurveTo(0, upperInnerY + 18 + Math.sin(time * 40) * 2, 4, upperInnerY + 4);
        ctx.closePath();
        ctx.fill();
      }

      // Shaded pulsing pink tongue sitting along lower jaw
      ctx.fillStyle = '#d95367';
      ctx.strokeStyle = '#8b2434';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, lowerInnerY - 3, mouthHalfW * 0.68, 9 + s * 6, 0, Math.PI, 0, false);
      ctx.quadraticCurveTo(0, lowerInnerY + 10, -mouthHalfW * 0.68, lowerInnerY - 3);
      ctx.fill();
      ctx.stroke();
      // Center tongue groove line
      ctx.strokeStyle = 'rgba(130,30,46,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, lowerInnerY - 10 - s * 4);
      ctx.lineTo(0, lowerInnerY + 2);
      ctx.stroke();

      // Curved row of upper gums & individual natural teeth
      ctx.fillStyle = '#d96c79';
      ctx.fillRect(-mouthHalfW, upperInnerY - 6, mouthHalfW * 2, 8);
      const tCount = 8;
      const tW = (mouthHalfW * 1.66) / tCount;
      ctx.fillStyle = '#fff9f2';
      ctx.strokeStyle = '#d6c3b6';
      ctx.lineWidth = 1;
      for (let t = 0; t < tCount; t++) {
        const tx = -mouthHalfW * 0.83 + t * tW;
        const arch = Math.pow((t - (tCount - 1) / 2) / 4, 2) * 3.5;
        ctx.beginPath();
        ctx.roundRect(tx + 0.5, upperInnerY - 2 + arch, tW - 1, 7.5 + s * 1.5, 2);
        ctx.fill();
        ctx.stroke();
      }
      // Curved row of lower teeth
      for (let t = 0; t < tCount - 1; t++) {
        const tx = -mouthHalfW * 0.72 + t * tW;
        const arch = Math.pow((t - (tCount - 2) / 2) / 3.5, 2) * 3.0;
        ctx.beginPath();
        ctx.roundRect(tx + 0.5, lowerInnerY - 5 - arch, tW - 1, 6.2 + s * 1.2, 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Full DUSTY-MAUVE / MATTE NUDE-ROSE UPPER LIP (with her distinctive cupid's bow!)
      ctx.fillStyle = '#c88078';
      ctx.strokeStyle = '#753f39';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-mouthHalfW - 3, mouthCenterY);
      ctx.bezierCurveTo(
        -mouthHalfW * 0.6,
        upperInnerY - 12,
        -9,
        upperInnerY - 17,
        0,
        upperInnerY - 12
      );
      ctx.bezierCurveTo(
        9,
        upperInnerY - 17,
        mouthHalfW * 0.6,
        upperInnerY - 12,
        mouthHalfW + 3,
        mouthCenterY
      );
      ctx.bezierCurveTo(
        mouthHalfW * 0.72,
        upperInnerY - 3,
        -mouthHalfW * 0.72,
        upperInnerY - 3,
        -mouthHalfW - 3,
        mouthCenterY
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Soft matte cupid's bow highlight
      ctx.strokeStyle = 'rgba(245,205,198,0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, upperInnerY - 12);
      ctx.quadraticCurveTo(0, upperInnerY - 9, 10, upperInnerY - 12);
      ctx.stroke();

      // Full DUSTY-MAUVE / MATTE NUDE-ROSE LOWER LIP (stretched full & plump!)
      ctx.fillStyle = '#b96f67';
      ctx.strokeStyle = '#753f39';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-mouthHalfW - 2, mouthCenterY);
      ctx.bezierCurveTo(
        -mouthHalfW * 0.7,
        lowerInnerY + 4,
        mouthHalfW * 0.7,
        lowerInnerY + 4,
        mouthHalfW + 2,
        mouthCenterY
      );
      ctx.bezierCurveTo(
        mouthHalfW * 0.58,
        lowerInnerY + 18,
        -mouthHalfW * 0.58,
        lowerInnerY + 18,
        -mouthHalfW - 2,
        mouthCenterY
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Subtle lower lip sheen & vertical texture creases
      ctx.fillStyle = 'rgba(244,204,196,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, lowerInnerY + 9, mouthHalfW * 0.42, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle chin dimple strain under lower lip during roar
      if (s > 0.2) {
        ctx.strokeStyle = `rgba(98,38,32,${0.3 + s * 0.35})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-12, lowerInnerY + 21);
        ctx.quadraticCurveTo(0, lowerInnerY + 24, 12, lowerInnerY + 21);
        ctx.stroke();
      }

      // --- 11. Anime anger vein on forehead + steam + flying saliva spray when roaring! ---
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      const vx = 42;
      const vy = -60;
      ctx.beginPath();
      ctx.moveTo(vx - 10, vy - 5);
      ctx.lineTo(vx - 2.5, vy);
      ctx.lineTo(vx - 10, vy + 5);
      ctx.moveTo(vx + 10, vy - 5);
      ctx.lineTo(vx + 2.5, vy);
      ctx.lineTo(vx + 10, vy + 5);
      ctx.stroke();

      // Steam puffing out of BOTH ears/temples!
      [-1, 1].forEach((side) => {
        const poff = (time * 52) % 36;
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0.1, 0.9 - poff / 38)})`;
        ctx.beginPath();
        ctx.arc(side * (78 + poff * 1.1), -8 - poff * 0.45, 9 + poff * 0.34, 0, Math.PI * 2);
        ctx.fill();
      });

      // Flying scream shockwave arcs & saliva droplets shooting toward "INARAAAAA!!"
      if (s > 0.35) {
        ctx.strokeStyle = `rgba(254,240,138,${0.48 * s})`;
        ctx.lineWidth = 3;
        for (let r = 0; r < 3; r++) {
          const rad = 42 + ((time * 180 + r * 36) % 90);
          ctx.beginPath();
          ctx.arc(mouthHalfW - 6, mouthCenterY, rad, -0.45, 0.42);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let d = 0; d < 5; d++) {
          const prog = (time * 3.4 + d * 0.21) % 1;
          const dx = mouthHalfW + 8 + prog * 72;
          const dy = mouthCenterY + Math.sin(d * 2.3) * 18 - (d % 2 === 0 ? prog * 10 : -prog * 14);
          ctx.beginPath();
          ctx.arc(dx, dy, 2.2 + (1 - prog) * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const drawDrawingProp = (sx: number, sy: number, glowScale = 1) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.drawImage(glowGold, -58 * glowScale, -58 * glowScale, 116 * glowScale, 116 * glowScale);
      drawRoundedRect(-22, -28, 44, 54, 4, '#fffdf5', '#d97706');
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(-5, -14, 5, 0, Math.PI * 2);
      ctx.arc(5, -14, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10, -13);
      ctx.lineTo(0, -1);
      ctx.lineTo(10, -13);
      ctx.fill();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-8, 8, 3, 0, Math.PI * 2);
      ctx.moveTo(-8, 11);
      ctx.lineTo(-8, 20);
      ctx.stroke();
      ctx.strokeStyle = '#be185d';
      ctx.beginPath();
      ctx.arc(8, 8, 3, 0, Math.PI * 2);
      ctx.moveTo(8, 11);
      ctx.lineTo(8, 20);
      ctx.stroke();
      ctx.restore();
    };

    const renderIntro = (w: number, h: number, time: number) => {
      const cfg = propsRef.current;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#19142b');
      bg.addColorStop(1, '#311d29');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Night window + moon glow
      drawRoundedRect(w * 0.10, h * 0.13, 108, 120, 8, '#0f172a', '#475569');
      ctx.drawImage(glowMoon, w * 0.10 + 18, h * 0.13 + 12, 72, 72);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(w * 0.10 + 54, h * 0.13 + 48, 16, 0, Math.PI * 2);
      ctx.fill();

      // Pendant lamp + prebaked warm light cone
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h * 0.21);
      ctx.stroke();
      ctx.drawImage(glowWarm, w / 2 - 220, h * 0.10, 440, 400);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.23, 26, Math.PI, Math.PI * 2);
      ctx.fill();

      const snapT = Math.max(0, Math.min(1, (introTimer - 1.9) / 1.0));
      if (snapT > 0.2 && !angrySoundPlayed) {
        angrySoundPlayed = true;
        sound.momAngry(!mutedRef.current, cfg.volume);
      }
      if (snapT > 0.15) {
        ctx.fillStyle = `rgba(220,38,38,${snapT * 0.24 * (0.7 + Math.sin(time * 22) * 0.3)})`;
        ctx.fillRect(0, 0, w, h);
      }

      const floorY = h * 0.72;
      const tableY = floorY - 56;

      // REAL playable characters (P1 & P2) sitting happily around dinner table!
      drawPlayableKid(
        w * 0.31,
        floorY - 6,
        cfg.p1Character,
        snapT > 0.35 ? 'hurt' : 'idle',
        0.74,
        time,
        1,
        cfg.playerName,
        false,
        false,
        false
      );
      drawPlayableKid(
        w * 0.46,
        floorY - 6,
        cfg.p2Character,
        snapT > 0.35 ? 'hurt' : 'idle',
        0.72,
        time + 0.8,
        1,
        cfg.p2Name,
        false,
        false,
        false
      );
      // Detailed 2D Mom matching attached photo!
      drawMom(w * 0.67, floorY + 2, 1.38, snapT, snapT > 0.4 ? time : 0, false, -1, time);

      // Dining table in front with plates & dinner food
      drawRoundedRect(w * 0.24, tableY, w * 0.52, 18, 7, '#78350f', '#451a03', 2.2);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(w * 0.28, tableY + 18, 14, floorY - tableY - 14);
      ctx.fillRect(w * 0.70, tableY + 18, 14, floorY - tableY - 14);
      [0.34, 0.49, 0.64].forEach((fx) => {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(w * fx, tableY - 2, 17, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(w * fx, tableY - 4, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      const msg =
        introTimer < 1.9
          ? '🍽️ Cenando felices en familia...'
          : introTimer < 3.6
            ? '😡 ¡¿QUÉ HICISTE?! ¡MAMÁ SE ENOJÓ!'
            : '🩴 ¡¡AGARRÓ LA CHANCLA!! ¡¡CORRE!!';
      const cardW = Math.min(w - 28, 410);
      drawRoundedRect(
        w / 2 - cardW / 2,
        h * 0.80,
        cardW,
        46,
        12,
        'rgba(15,23,42,0.86)',
        snapT > 0.2 ? '#ef4444' : '#fbbf24'
      );
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = snapT > 0.2 ? '#fde047' : '#ffffff';
      ctx.fillText(msg, w / 2, h * 0.80 + 29);
    };

    const renderEnding = (w: number, h: number, time: number) => {
      const cfg = propsRef.current;
      if (!endSoundPlayed) {
        endSoundPlayed = true;
        sound.endingSweet(!mutedRef.current, cfg.volume);
      }
      const sweetT = Math.min(1, endingTimer / 2.8);
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#10142c');
      bg.addColorStop(1, '#311a36');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.drawImage(glowPink, w / 2 - 220, h * 0.16, 440, 400);
      ctx.fillStyle = '#252630';
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

      drawPlayableKid(w * 0.36, h * 0.72, cfg.p1Character, 'victory', 0.84, time, 1, cfg.playerName, false, false, false);
      drawDrawingProp(w * 0.48, h * 0.56 + Math.sin(time * 4) * 4, 1.15);
      drawMom(w * 0.65, h * 0.72, 1.48, Math.max(0, 1 - sweetT * 1.15), 0, false, -1, time);

      if (Math.random() < 0.28) {
        spawnParticles(w * 0.56 + (Math.random() - 0.5) * 140, h * 0.58, 1, '#f472b6', 'heart', 40);
      }
      particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.font = `${pt.size + 6}px sans-serif`;
        ctx.fillText('❤', pt.x, pt.y);
        ctx.restore();
      });

      const msg =
        sweetT < 0.45
          ? '🎨 "Mira mamá, te hice este dibujo..."'
          : '🥹💕 ¡Mamá se enterneció y se puso feliz!';
      const cardW = Math.min(w - 28, 420);
      drawRoundedRect(w / 2 - cardW / 2, h * 0.80, cardW, 46, 12, 'rgba(15,23,42,0.84)', '#f472b6');
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(msg, w / 2, h * 0.80 + 29);
    };

    const renderWorld = (w: number, h: number, time: number) => {
      const cfg = propsRef.current;
      const groundY = h * 0.77;
      const camX = p.x - w * 0.36;
      const zone = getZoneAt(p.x);
      const bossPhase = getBossPhase(p.x);

      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      if (bossPhase === 3) {
        sky.addColorStop(0, '#130624');
        sky.addColorStop(1, '#360c2e');
      } else if (bossPhase === 2) {
        sky.addColorStop(0, '#1d0a1c');
        sky.addColorStop(1, '#3f1122');
      } else {
        sky.addColorStop(0, zone.skyTop);
        sky.addColorStop(1, zone.skyBottom);
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sx = ((st.x - camX * 0.08) % w + w) % w;
        const alpha = 0.45 + 0.5 * Math.sin(time * 2.2 + st.tw);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fillRect(sx, (st.y / 300) * groundY * 0.6, st.r, st.r);
      }

      const moonX = w * 0.78;
      const moonY = h * 0.16;
      ctx.drawImage(
        bossPhase === 3 ? glowRed : bossPhase === 2 ? glowGold : glowMoon,
        moonX - 102,
        moonY - 102,
        204,
        204
      );
      ctx.fillStyle = bossPhase === 3 ? '#ff8a8a' : bossPhase === 2 ? '#ffe5b4' : '#f1f5f9';
      ctx.beginPath();
      ctx.arc(moonX, moonY, bossPhase === 3 ? 34 : 26, 0, Math.PI * 2);
      ctx.fill();

      const visStart = Math.floor((camX - 240) / 260) * 260;
      const visEnd = camX + w + 260;
      for (let bx = visStart; bx <= visEnd; bx += 260) {
        const bz = getZoneAt(Math.max(0, bx));
        const sx = bx - camX;
        const bh = 135 + ((Math.abs(bx) * 13) % 75);
        drawRoundedRect(sx, groundY - bh, 198, bh, 6, bz.buildingColor, '#0b1020');
        ctx.fillStyle = bz.accentColor;
        ctx.fillRect(sx, groundY - bh + 6, 198, 10);
        for (let wy = groundY - bh + 28; wy < groundY - 34; wy += 36) {
          for (let wx = sx + 22; wx < sx + 170; wx += 48) {
            ctx.fillStyle = (bx + wx + wy) % 3 === 0 ? '#1e293b' : bz.lampColor;
            ctx.fillRect(wx, wy, 26, 20);
          }
        }
        if (Math.abs(bx % 1000) < 260) {
          drawRoundedRect(sx + 20, groundY - bh - 26, 158, 24, 6, bz.signBg, '#ffffff');
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = bz.signFg;
          ctx.fillText(bz.signText, sx + 99, groundY - bh - 10);
        }

        const lampX = sx + 225;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(lampX - 3, groundY - 148, 6, 148);
        ctx.fillRect(lampX - 3, groundY - 148, 18, 5);
        const lampSprite =
          bz.id === 'hospital' ? glowCyan : bz.id === 'bomberos' ? glowRed : glowWarm;
        ctx.drawImage(lampSprite, lampX - 66, groundY - 210, 144, 144);
        ctx.fillStyle = 'rgba(255,244,195,0.09)';
        ctx.beginPath();
        ctx.moveTo(lampX + 10, groundY - 142);
        ctx.lineTo(lampX - 58, groundY);
        ctx.lineTo(lampX + 78, groundY);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = zone.groundColor;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#facc15';
      for (let gx = Math.floor(camX / 72) * 72; gx < camX + w + 72; gx += 72) {
        ctx.fillRect(gx - camX, groundY + 18, 36, 4);
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, groundY - 4, w, 4);

      // Rich, instantly recognizable 2D cartoon obstacle renderer!
      const drawObstacleShape = (
        kind: string,
        ox: number,
        oy: number,
        ow: number,
        oh: number,
        label: string,
        col: string,
        acc: string
      ) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        switch (kind) {
          case 'chair': {
            // Wooden chair with slatted backrest, seat cushion, and 4 legs
            ctx.fillStyle = '#5c3317';
            ctx.strokeStyle = '#1e120a';
            ctx.lineWidth = 2;
            // Backrest legs & top bar
            ctx.fillRect(4, 0, 7, oh);
            ctx.strokeRect(4, 0, 7, oh);
            ctx.fillRect(ow - 12, oh * 0.52, 7, oh * 0.48);
            ctx.strokeRect(ow - 12, oh * 0.52, 7, oh * 0.48);
            // Backrest slats
            ctx.fillStyle = '#a0602e';
            ctx.fillRect(3, 2, 16, 10);
            ctx.strokeRect(3, 2, 16, 10);
            ctx.fillRect(4, 15, 13, 8);
            ctx.strokeRect(4, 15, 13, 8);
            // Seat
            drawRoundedRect(2, oh * 0.48, ow - 4, 10, 3, '#c68346', '#1e120a', 2);
            // Seat cushion
            drawRoundedRect(5, oh * 0.42, ow - 10, 7, 3, '#ef4444', '#7f1d1d', 1.4);
            // Brace bar
            ctx.fillStyle = '#73411e';
            ctx.fillRect(8, oh * 0.78, ow - 18, 5);
            break;
          }
          case 'toys': {
            // Colorful toy blocks stacked + toy wagon wheels
            drawRoundedRect(4, oh * 0.42, ow * 0.48, oh * 0.46, 4, '#ef4444', '#0f172a', 2);
            drawRoundedRect(ow * 0.46, oh * 0.36, ow * 0.48, oh * 0.52, 4, '#3b82f6', '#0f172a', 2);
            drawRoundedRect(ow * 0.24, oh * 0.04, ow * 0.46, oh * 0.42, 4, '#facc15', '#0f172a', 2);
            // Letters on blocks
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('A', ow * 0.28, oh * 0.74);
            ctx.fillText('B', ow * 0.70, oh * 0.70);
            ctx.fillStyle = '#7c2d12';
            ctx.fillText('C', ow * 0.47, oh * 0.32);
            // Little ball
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.arc(ow - 8, oh - 9, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            break;
          }
          case 'laundry': {
            // Woven purple laundry basket overflowing with shirts & socks
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(ow * 0.32, oh * 0.22, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(ow * 0.64, oh * 0.2, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(ow * 0.5, oh * 0.14, 10, 0, Math.PI * 2);
            ctx.fill();
            // Trapezoid woven basket
            ctx.fillStyle = '#7c3aed';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(2, oh * 0.28);
            ctx.lineTo(ow - 2, oh * 0.28);
            ctx.lineTo(ow - 9, oh);
            ctx.lineTo(9, oh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Holes lattice
            ctx.fillStyle = '#ddd6fe';
            for (let rx = 10; rx < ow - 12; rx += 10) {
              ctx.fillRect(rx, oh * 0.44, 5, 8);
              ctx.fillRect(rx + 2, oh * 0.68, 5, 8);
            }
            break;
          }
          case 'pillow': {
            // Fluffy stitched hanging pillow
            drawRoundedRect(2, 4, ow - 4, oh - 8, 12, '#f8fafc', '#1e293b', 2);
            drawRoundedRect(10, 7, ow - 20, oh - 14, 8, '#bfdbfe', '#60a5fa', 1.4);
            // Stitched tuft buttons
            ctx.fillStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(ow * 0.34, oh * 0.5, 2.5, 0, Math.PI * 2);
            ctx.arc(ow * 0.66, oh * 0.5, 2.5, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'cone': {
            // Classic orange traffic cone with reflective white stripes & black base
            ctx.fillStyle = '#1e293b';
            drawRoundedRect(0, oh - 8, ow, 8, 3, '#1e293b', '#0f172a', 1.6);
            ctx.fillStyle = '#f97316';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ow * 0.36, 2);
            ctx.lineTo(ow * 0.64, 2);
            ctx.lineTo(ow - 4, oh - 8);
            ctx.lineTo(4, oh - 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // White reflective stripes
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(ow * 0.28, oh * 0.34);
            ctx.lineTo(ow * 0.72, oh * 0.34);
            ctx.lineTo(ow * 0.78, oh * 0.48);
            ctx.lineTo(ow * 0.22, oh * 0.48);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(ow * 0.19, oh * 0.64);
            ctx.lineTo(ow * 0.81, oh * 0.64);
            ctx.lineTo(ow * 0.86, oh * 0.76);
            ctx.lineTo(ow * 0.14, oh * 0.76);
            ctx.closePath();
            ctx.fill();
            break;
          }
          case 'trash': {
            // Ribbed metallic trash can with tilted lid
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(6, 12);
            ctx.lineTo(ow - 6, 12);
            ctx.lineTo(ow - 10, oh);
            ctx.lineTo(10, oh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Vertical ribs
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            for (let rx = 14; rx < ow - 12; rx += 8) {
              ctx.beginPath();
              ctx.moveTo(rx, 16);
              ctx.lineTo(rx, oh - 4);
              ctx.stroke();
            }
            // Tilted lid
            ctx.save();
            ctx.translate(ow / 2, 10);
            ctx.rotate(-0.18);
            drawRoundedRect(-ow / 2 + 2, -6, ow - 4, 8, 3, '#94a3b8', '#0f172a', 2);
            ctx.fillStyle = '#475569';
            ctx.fillRect(-5, -11, 10, 5);
            ctx.restore();
            break;
          }
          case 'cable': {
            // Hanging tree branch with bright leaf clusters
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(0, oh * 0.45);
            ctx.quadraticCurveTo(ow * 0.5, oh * 0.25, ow, oh * 0.52);
            ctx.stroke();
            ctx.fillStyle = '#16a34a';
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 1.6;
            [0.2, 0.42, 0.64, 0.84].forEach((fx, idx) => {
              ctx.beginPath();
              ctx.ellipse(ow * fx, oh * (idx % 2 === 0 ? 0.34 : 0.62), 11, 7, idx % 2 === 0 ? -0.3 : 0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            });
            break;
          }
          case 'desk': {
            // School desk: angled wood tabletop, chair seat, metal legs, notebook
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(8, oh * 0.38);
            ctx.lineTo(6, oh);
            ctx.moveTo(ow - 10, oh * 0.34);
            ctx.lineTo(ow - 8, oh);
            ctx.stroke();
            // Chair seat attached on left
            drawRoundedRect(2, oh * 0.52, 22, 8, 3, '#ca8a04', '#0f172a', 1.8);
            // Slanted desk top on right
            drawRoundedRect(20, oh * 0.18, ow - 22, 12, 3, '#b45309', '#0f172a', 2);
            // Open notebook resting on desk
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(28, oh * 0.08, 18, 7);
            break;
          }
          case 'backpack': {
            // Rounded blue school backpack with front pocket & yellow zipper
            drawRoundedRect(4, 6, ow - 8, oh - 6, 12, '#2563eb', '#0f172a', 2);
            drawRoundedRect(9, oh * 0.46, ow - 18, oh * 0.42, 7, '#1d4ed8', '#0f172a', 1.6);
            // Top loop
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(ow / 2, 7, 6, Math.PI, Math.PI * 2);
            ctx.stroke();
            // Zipper stripe
            ctx.fillStyle = '#facc15';
            ctx.fillRect(11, oh * 0.54, ow - 22, 4);
            break;
          }
          case 'banner': {
            // Colorful hanging school pennant flags (papel picado!)
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 6);
            ctx.quadraticCurveTo(ow / 2, 16, ow, 6);
            ctx.stroke();
            const cols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899'];
            const n = 5;
            for (let k = 0; k < n; k++) {
              const bx = (k / n) * ow + 2;
              const bw = ow / n - 4;
              ctx.fillStyle = cols[k];
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(bx, 10);
              ctx.lineTo(bx + bw, 10);
              ctx.lineTo(bx + bw / 2, oh - 2);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            break;
          }
          case 'stretcher': {
            // Hospital stretcher with caster wheels, white sheet, pillow & red cross!
            ctx.fillStyle = '#64748b';
            ctx.fillRect(6, oh * 0.55, ow - 12, 6);
            ctx.fillRect(12, oh * 0.55, 5, oh * 0.34);
            ctx.fillRect(ow - 17, oh * 0.55, 5, oh * 0.34);
            // Wheels
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(15, oh - 5, 5.5, 0, Math.PI * 2);
            ctx.arc(ow - 15, oh - 5, 5.5, 0, Math.PI * 2);
            ctx.fill();
            // Mattress & blue blanket
            drawRoundedRect(2, oh * 0.3, ow - 4, 15, 5, '#f8fafc', '#0f172a', 2);
            drawRoundedRect(22, oh * 0.28, ow - 26, 15, 4, '#38bdf8', '#0369a1', 1.4);
            // Pillow
            drawRoundedRect(4, oh * 0.2, 16, 10, 4, '#ffffff', '#94a3b8', 1.4);
            // Red cross badge
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(ow * 0.62, oh * 0.33, 12, 4);
            ctx.fillRect(ow * 0.62 + 4, oh * 0.29, 4, 12);
            break;
          }
          case 'wetfloor': {
            // Classic yellow A-frame Wet Floor sign with triangle & icon
            ctx.fillStyle = '#facc15';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ow * 0.42, 2);
            ctx.lineTo(ow * 0.58, 2);
            ctx.lineTo(ow - 2, oh);
            ctx.lineTo(2, oh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('!', ow / 2, oh * 0.66);
            break;
          }
          case 'lamp': {
            // Hanging surgical hospital lamp dome
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(ow / 2, -16);
            ctx.lineTo(ow / 2, 6);
            ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ow / 2, oh * 0.65, ow * 0.36, Math.PI, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(ow * 0.28, oh * 0.65, ow * 0.44, 4);
            break;
          }
          case 'hydrant': {
            // Iconic red fire hydrant with brass caps & dome
            drawRoundedRect(2, oh - 9, ow - 4, 9, 2, '#991b1b', '#0f172a', 1.6);
            drawRoundedRect(7, 14, ow - 14, oh - 22, 4, '#dc2626', '#0f172a', 2);
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(ow / 2, 15, ow * 0.31, Math.PI, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Side brass caps & top nut
            ctx.fillStyle = '#facc15';
            ctx.fillRect(1, 20, 7, 10);
            ctx.fillRect(ow - 8, 20, 7, 10);
            ctx.fillRect(ow / 2 - 4, 0, 8, 6);
            break;
          }
          case 'hose': {
            // Coiled yellow fire hose with brass nozzle
            ctx.fillStyle = '#eab308';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            for (let k = 0; k < 3; k++) {
              drawRoundedRect(4 + k * 2, oh - 12 - k * 10, ow - 8 - k * 4, 11, 5, k % 2 === 0 ? '#facc15' : '#ca8a04', '#0f172a', 1.6);
            }
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(ow - 12, 4, 12, 7);
            break;
          }
          case 'ladder': {
            // Horizontal hanging metal fire ladder with rungs
            ctx.fillStyle = '#cbd5e1';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.fillRect(0, 4, ow, 5);
            ctx.strokeRect(0, 4, ow, 5);
            ctx.fillRect(0, oh - 9, ow, 5);
            ctx.strokeRect(0, oh - 9, ow, 5);
            for (let rx = 8; rx < ow - 4; rx += 14) {
              ctx.fillRect(rx, 8, 4, oh - 16);
            }
            break;
          }
          case 'sack': {
            // Bulging tied burlap corn sack
            ctx.fillStyle = '#d6b180';
            ctx.strokeStyle = '#451a03';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ow * 0.3, 10);
            ctx.quadraticCurveTo(0, oh * 0.45, 6, oh - 2);
            ctx.lineTo(ow - 6, oh - 2);
            ctx.quadraticCurveTo(ow, oh * 0.45, ow * 0.7, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Tied rope collar
            ctx.fillStyle = '#92400e';
            ctx.fillRect(ow * 0.28, 7, ow * 0.44, 6);
            // Golden corn emblem
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.ellipse(ow / 2, oh * 0.62, 6, 10, 0.25, 0, Math.PI * 2);
            ctx.fill();
            break;
          }
          case 'crate': {
            // Wooden market crate filled with warm golden tortillas!
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(ow * 0.32, 10, 10, Math.PI, Math.PI * 2);
            ctx.arc(ow * 0.62, 9, 11, Math.PI, Math.PI * 2);
            ctx.fill();
            drawRoundedRect(2, 10, ow - 4, oh - 10, 3, '#b45309', '#451a03', 2);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(4, 21, ow - 8, 4);
            ctx.fillRect(4, 32, ow - 8, 4);
            break;
          }
          case 'tarp': {
            // Striped warm orange & cream market awning
            const sw = ow / 5;
            for (let k = 0; k < 5; k++) {
              ctx.fillStyle = k % 2 === 0 ? '#f59e0b' : '#fef3c7';
              ctx.fillRect(k * sw, 2, sw, oh - 6);
              ctx.beginPath();
              ctx.arc(k * sw + sw / 2, oh - 4, sw / 2, 0, Math.PI);
              ctx.fill();
            }
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(0, 2, ow, oh - 6);
            break;
          }
          case 'basket': {
            // Red OXXO shopping basket with raised handle!
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(ow / 2, 13, ow * 0.36, Math.PI, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(2, 12);
            ctx.lineTo(ow - 2, 12);
            ctx.lineTo(ow - 8, oh);
            ctx.lineTo(8, oh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.fillRect(10, 19, ow - 20, 6);
            break;
          }
          case 'display': {
            // OXXO red soda cooler / display rack with colorful cans!
            drawRoundedRect(2, 2, ow - 4, oh - 2, 6, '#dc2626', '#0f172a', 2);
            drawRoundedRect(6, 12, ow - 12, oh - 18, 4, '#e0f2fe', '#0284c7', 1.4);
            const cans = ['#ef4444', '#22c55e', '#f97316', '#3b82f6'];
            for (let row = 0; row < 2; row++) {
              for (let c = 0; c < 4; c++) {
                ctx.fillStyle = cans[(c + row) % cans.length];
                ctx.fillRect(9 + c * 8.5, 16 + row * 17, 6.5, 11);
              }
            }
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 7px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('FRÍO', ow / 2, 10);
            break;
          }
          case 'sign': {
            // Hanging OXXO 2x1 promo sign
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(10, -14);
            ctx.lineTo(10, 4);
            ctx.moveTo(ow - 10, -14);
            ctx.lineTo(ow - 10, 4);
            ctx.stroke();
            drawRoundedRect(2, 2, ow - 4, oh - 4, 6, '#facc15', '#b91c1c', 2.4);
            ctx.fillStyle = '#b91c1c';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('2x1!', ow / 2, oh / 2 + 4);
            break;
          }
          default: {
            drawRoundedRect(0, 0, ow, oh, 6, col, '#0f172a', 2);
            ctx.fillStyle = acc;
            ctx.fillRect(4, 6, ow - 8, 7);
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(label, ow / 2, oh / 2 + 6);
          }
        }
        ctx.restore();
      };

      for (let i = 0; i < course.obstacles.length; i++) {
        const ob = course.obstacles[i];
        if (ob.pickedByMom) continue;
        const sx = ob.x - camX;
        if (sx < -120 || sx > w + 120) continue;
        const sy = groundY - ob.y - ob.h;
        drawObstacleShape(ob.kind, sx, sy, ob.w, ob.h, ob.label, ob.color, ob.accent);
      }

      for (let i = 0; i < course.powerUps.length; i++) {
        const pu = course.powerUps[i];
        if (pu.collected) continue;
        const sx = pu.x - camX;
        if (sx < -80 || sx > w + 80) continue;
        const bob = Math.sin(time * 5 + pu.id) * 6;
        const sy = groundY - pu.y - 26 + bob;
        ctx.drawImage(pu.kind === 'soda' ? glowCyan : glowGold, sx - 32, sy - 32, 64, 64);
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pu.kind === 'soda' ? '🥤' : '🍕', sx, sy + 8);
      }

      const finSx = TRACK_LEN - camX;
      if (finSx > -120 && finSx < w + 180) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(finSx - 4, groundY - 120, 8, 120);
        drawDrawingProp(finSx, groundY - 68 + Math.sin(time * 3.5) * 6, 1.3);
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('🎨 ¡TU DIBUJO!', finSx, groundY - 128);
      }

      for (let i = 0; i < thrownProps.length; i++) {
        const tp = thrownProps[i];
        const sx = tp.x - camX;
        ctx.save();
        ctx.translate(sx, groundY - tp.y);
        ctx.rotate(tp.rot);
        if (tp.kind === 'chancla') {
          ctx.fillStyle = '#38bdf8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-6, -2);
          ctx.lineTo(8, 2);
          ctx.stroke();
        } else {
          drawObstacleShape(tp.kind, -18, -18, 36, 36, tp.label, tp.color, tp.accent);
        }
        ctx.restore();
      }

      // Remote co-op players OR friendly P2 buddy rendered with REAL playable 2D character sprites!
      const remotes = Object.values(remotePeersRef.current);
      if (remotes.length > 0) {
        remotes.forEach((rp) => {
          const rx = rp.progress * TRACK_LEN - camX;
          if (rx > -90 && rx < w + 90) {
            const rpPose: FighterPose = rp.y > 4 ? 'jump' : rp.ducking ? 'crouch' : 'walk';
            drawPlayableKid(
              rx,
              groundY - rp.y,
              rp.character || cfg.p2Character,
              rpPose,
              0.52,
              time * 1.4,
              1,
              rp.name,
              rp.boosted,
              false,
              false
            );
          }
        });
      } else {
        const buddyPose: FighterPose = buddy.y > 4 ? 'jump' : 'walk';
        drawPlayableKid(
          buddy.x - camX,
          groundY - buddy.y,
          cfg.p2Character,
          buddyPose,
          0.5,
          buddy.runCycle * 1.9,
          1,
          cfg.p2Name,
          false,
          false,
          false
        );
      }

      // Main Player rendered with REAL playable 2D character sprite!
      const pPose: FighterPose = !p.grounded
        ? 'jump'
        : p.hurtFlash > 0
          ? 'hurt'
          : p.ducking
            ? 'crouch'
            : 'walk';
      drawPlayableKid(
        p.x - camX,
        groundY - p.y,
        cfg.p1Character,
        pPose,
        0.56,
        p.runCycle * 2.1,
        1,
        cfg.playerName,
        p.boostTimer > 0,
        p.hurtFlash > 0,
        p.invuln > 0 && Math.floor(time * 16) % 2 === 0
      );

      // Render Mom based on current Boss Phase (1: classic 2D Mom | 2: GIANT photo face roaring INARAAAAA | 3: NAHUAL!)
      const momSx = mom.x - camX;
      if (bossPhase === 1) {
        drawMom(momSx, groundY - mom.y, 1.15, 1.0, mom.runCycle, mom.pickTimer > 0 || mom.throwWarnTimer > 0, 1, time);
      } else if (bossPhase === 2) {
        // PHASE 2: GIANT INTEGRATED 2D ILLUSTRATED FACE (faithful features & colors, bulging bloodshot eyes, real mauve-lip scream!)
        const roarBoost = inaraTextTimer > 0 ? Math.min(1, inaraTextTimer * 1.45) : 0;
        const warnBoost = mom.throwWarnTimer > 0 ? 0.92 : 0;
        const screamAmt = Math.min(1, Math.max(0.24 + Math.sin(time * 9) * 0.12, roarBoost, warnBoost));
        const pulse = 1 + Math.sin(time * 18) * 0.045 + screamAmt * 0.095;
        const cxHead = momSx + 14;
        const cyHead = groundY - 134;
        const rx = 76 * pulse;
        const ry = 92 * pulse;

        ctx.save();
        // Fiery pulsing aura behind giant head
        ctx.drawImage(glowRed, cxHead - 170, cyHead - 170, 340, 340);

        // Running black-shirt body underneath giant head
        const swing = Math.sin(mom.runCycle * 13) * 18;
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(momSx - 8, groundY - 34);
        ctx.lineTo(momSx - 8 + swing, groundY - 4);
        ctx.moveTo(momSx + 8, groundY - 34);
        ctx.lineTo(momSx + 8 - swing, groundY - 4);
        ctx.stroke();
        drawRoundedRect(momSx - 26, groundY - 72, 52, 42, 10, '#16161c', '#09090b', 2.4);
        // Distressed white/gray print hint on black t-shirt
        ctx.strokeStyle = 'rgba(203,213,225,0.62)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(momSx - 14, groundY - 48);
        ctx.lineTo(momSx + 10, groundY - 48);
        ctx.moveTo(momSx - 12, groundY - 42);
        ctx.lineTo(momSx + 14, groundY - 42);
        ctx.stroke();

        // Draw fully integrated 2D portrait with bulging bloodshot eyes & stretched mauve-lip mouth!
        drawGiantMomFace2D(cxHead, cyHead, rx, ry, screamAmt, time);
        ctx.restore();
      } else {
        // PHASE 3: TERRIFYING MEXICAN NAHUAL BEAST (still wearing her iconic red-trimmed glasses!)
        ctx.save();
        ctx.translate(momSx + 12, groundY - mom.y);
        const bobN = Math.abs(Math.cos(mom.runCycle * 15)) * -8;
        const swingN = Math.sin(mom.runCycle * 15) * 26;
        ctx.drawImage(glowRed, -130, -210, 260, 260);
        ctx.drawImage(glowCyan, -100, -195, 200, 200);
        ctx.translate(0, bobN);

        // Spectral flaming tail
        ctx.fillStyle = '#1e1033';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-26, -68);
        ctx.quadraticCurveTo(-84, -108 + Math.sin(time * 12) * 14, -108, -64 + Math.cos(time * 10) * 12);
        ctx.quadraticCurveTo(-72, -36, -24, -50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Powerful digitigrade beast legs with glowing claws
        ctx.strokeStyle = '#0d0718';
        ctx.lineWidth = 17;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -56);
        ctx.lineTo(-14 + swingN, -8);
        ctx.moveTo(14, -56);
        ctx.lineTo(14 - swingN, -8);
        ctx.stroke();

        // Hulking dark spirit wolf/jaguar torso with mystical cyan runes
        ctx.fillStyle = '#140c24';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-40, -124);
        ctx.lineTo(36, -132);
        ctx.lineTo(44, -56);
        ctx.lineTo(-34, -50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing mystical chest rune
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(8, -110);
        ctx.lineTo(18, -88);
        ctx.lineTo(2, -74);
        ctx.stroke();

        // Jagged spiky mane
        ctx.fillStyle = '#0a0514';
        ctx.beginPath();
        ctx.moveTo(-42, -120);
        for (let i = 0; i < 6; i++) {
          ctx.lineTo(-56 + i * 16, -162 - (i % 2) * 20 + Math.sin(time * 24 + i) * 5);
          ctx.lineTo(-42 + i * 16, -136);
        }
        ctx.closePath();
        ctx.fill();

        // Giant Nahual beast head with pointed wolf ears + glowing snout
        ctx.fillStyle = '#190f2e';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.4;
        // Ears
        ctx.beginPath();
        ctx.moveTo(-24, -148);
        ctx.lineTo(-34, -198);
        ctx.lineTo(-6, -158);
        ctx.moveTo(10, -154);
        ctx.lineTo(18, -202);
        ctx.lineTo(34, -150);
        ctx.fill();
        ctx.stroke();
        // Head & snarling jaw
        drawRoundedRect(-28, -164, 72, 48, 16, '#1b1130', '#a855f7', 2.4);
        // Fangs!
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(14, -128);
        ctx.lineTo(20, -114);
        ctx.lineTo(26, -128);
        ctx.moveTo(28, -128);
        ctx.lineTo(34, -112);
        ctx.lineTo(40, -128);
        ctx.fill();
        // Glowing golden-amber beast eyes
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.ellipse(-2, -144, 7, 5, -0.2, 0, Math.PI * 2);
        ctx.ellipse(24, -144, 7, 5, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Still wearing her iconic BLACK/RED-TRIMMED GLASSES on the Nahual!
        drawRoundedRect(-12, -154, 21, 16, 4, 'rgba(255,255,255,0.1)', '#c24952', 2);
        drawRoundedRect(-12, -154, 21, 16, 4, 'rgba(0,0,0,0)', '#09090b', 3);
        drawRoundedRect(14, -154, 21, 16, 4, 'rgba(255,255,255,0.1)', '#c24952', 2);
        drawRoundedRect(14, -154, 21, 16, 4, 'rgba(0,0,0,0)', '#09090b', 3);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-15, -148, 3, 5);
        ctx.fillRect(35, -148, 3, 5);

        // Huge slashing clawed arm swinging forward!
        ctx.save();
        ctx.translate(32, -104);
        ctx.rotate(-0.4 + Math.sin(time * 16) * 0.45);
        ctx.strokeStyle = '#140c24';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(46, -10);
        ctx.stroke();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3.2;
        [-18, -10, -2].forEach((cy) => {
          ctx.beginPath();
          ctx.moveTo(44, cy);
          ctx.lineTo(64, cy - 6);
          ctx.stroke();
        });
        ctx.restore();

        // Floating label badge
        drawRoundedRect(-44, -224, 96, 20, 6, '#581c87', '#22d3ee', 2);
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('🐺 NAHUAL', 4, -210);
        ctx.restore();
      }

      // Throw warning rings before throw
      if (mom.throwWarnTimer > 0) {
        const wave = ((0.72 - mom.throwWarnTimer) * 4) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(253,224,71,${1 - wave * 0.7})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(momSx + 26, groundY - 118, 22 + wave * 42, -0.9, 0.9);
        ctx.stroke();
        ctx.strokeStyle = `rgba(239,68,68,${1 - wave * 0.7})`;
        ctx.beginPath();
        ctx.arc(momSx + 26, groundY - 118, 36 + wave * 52, -0.8, 0.8);
        ctx.stroke();
        ctx.restore();
      }

      // PHASE 2 ANIME ROAR TEXT: "INARAAAAA!!" bursting from her giant mouth!
      if (bossPhase === 2 && inaraTextTimer > 0) {
        const pop = Math.min(1, (1.15 - inaraTextTimer) * 7);
        const shakeX = Math.sin(time * 65) * 6;
        const shakeY = Math.cos(time * 58) * 5;
        ctx.save();
        ctx.translate(momSx + 194 + shakeX, groundY - 102 + shakeY);
        ctx.rotate(-0.14);
        ctx.scale(0.8 + pop * 0.35, 0.8 + pop * 0.35);
        // Anime jagged speed burst lines behind text
        ctx.strokeStyle = 'rgba(254,240,138,0.6)';
        ctx.lineWidth = 3;
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-110, i * 10);
          ctx.lineTo(130, i * 18);
          ctx.stroke();
        }
        ctx.font = 'italic 900 44px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#09090b';
        ctx.strokeText('INARAAAAA!!', 0, 12);
        const grad = ctx.createLinearGradient(0, -24, 0, 16);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.5, '#f97316');
        grad.addColorStop(1, '#dc2626');
        ctx.fillStyle = grad;
        ctx.fillText('INARAAAAA!!', 0, 12);
        ctx.restore();
      }

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x - camX, groundY - pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Full-screen Phase Transition Flash & Banner
      if (phaseFlash > 0) {
        ctx.fillStyle = bossPhase === 3 ? `rgba(168,85,247,${phaseFlash * 0.48})` : `rgba(220,38,38,${phaseFlash * 0.42})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (phaseBannerTimer > 0) {
        const bw = Math.min(w - 30, 440);
        drawRoundedRect(
          w / 2 - bw / 2,
          h * 0.22,
          bw,
          56,
          14,
          bossPhase === 3 ? 'rgba(59,7,100,0.92)' : 'rgba(127,29,29,0.92)',
          '#fde047',
          3
        );
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(phaseBannerText, w / 2, h * 0.22 + 35);
      }
    };

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const cfg = propsRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const time = ts / 1000;

      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.floor(canvas.clientWidth * dpr);
      const ch = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      if (phaseRef.current === 'intro') {
        introTimer += dt;
        renderIntro(w, h, time);
        if (introTimer >= 4.6) {
          phaseRef.current = 'playing';
          setPhase('playing');
        }
      } else if (phaseRef.current === 'ending') {
        endingTimer += dt;
        particles = particles.filter((pt) => {
          pt.life += dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          return pt.life < pt.maxLife;
        });
        renderEnding(w, h, time);
        if (endingTimer >= 4.2) {
          phaseRef.current = 'victory';
          setPhase('victory');
          if (!rewardGiven) {
            rewardGiven = true;
            cfg.onWinReward?.();
          }
        }
      } else {
        if (phaseRef.current === 'playing') {
          const prog = Math.min(1, p.x / TRACK_LEN);
          const baseSpeed = 240;
          const speedMult =
            (p.boostTimer > 0 ? 1.58 : 1.0) *
            (p.slowTimer > 0 ? 0.56 : 1.0) *
            (inputRef.current.dash && p.dashCd <= 0 ? 1.45 : 1.0);
          if (inputRef.current.dash && p.dashCd <= 0) {
            p.boostTimer = Math.max(p.boostTimer, 0.55);
            p.dashCd = 3.2;
            sound.soda(!mutedRef.current, cfg.volume);
            spawnParticles(p.x, p.y + 18, 6, '#38bdf8', 'fizz', 80);
          }

          p.boostTimer = Math.max(0, p.boostTimer - dt);
          p.slowTimer = Math.max(0, p.slowTimer - dt);
          p.invuln = Math.max(0, p.invuln - dt);
          p.hurtFlash = Math.max(0, p.hurtFlash - dt);
          p.dashCd = Math.max(0, p.dashCd - dt);
          p.ducking = inputRef.current.duck && p.grounded;
          p.x += baseSpeed * speedMult * dt;
          p.runCycle += dt * speedMult;

          if (inputRef.current.jump && p.grounded) {
            p.vy = 540;
            p.grounded = false;
            sound.jump(!mutedRef.current, cfg.volume);
            spawnParticles(p.x, 4, 4, '#cbd5e1', 'dust', 55);
          }
          p.vy -= 1280 * dt;
          p.y += p.vy * dt;
          if (p.y <= 0) {
            p.y = 0;
            p.vy = 0;
            p.grounded = true;
          }

          const buddyTargetX = p.x - 74;
          buddy.x += (buddyTargetX - buddy.x) * Math.min(1, dt * 4);
          buddy.runCycle += dt * speedMult;
          const buddyNearObs = course.obstacles.some(
            (o) => !o.high && !o.pickedByMom && o.x > buddy.x && o.x - buddy.x < 75
          );
          if (buddyNearObs && buddy.y <= 1) buddy.vy = 480;
          buddy.vy -= 1280 * dt;
          buddy.y = Math.max(0, buddy.y + buddy.vy * dt);

          const bossPhaseNow = getBossPhase(p.x);
          if (bossPhaseNow !== lastBossPhase) {
            lastBossPhase = bossPhaseNow;
            phaseFlash = 1.0;
            phaseBannerTimer = 2.8;
            screenShake = 12;
            if (bossPhaseNow === 2) {
              phaseBannerText = '😡 FASE 2: ¡CARA GIGANTE "INARAAAAA"!';
              inaraTextTimer = 1.25;
              sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
            } else if (bossPhaseNow === 3) {
              phaseBannerText = '🐺 FASE 3: ¡¡TRANSFORMACIÓN NAHUAL!!';
              sound.catZillaScream(!mutedRef.current, cfg.volume);
              sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
            }
          }
          phaseFlash = Math.max(0, phaseFlash - dt * 1.4);
          phaseBannerTimer = Math.max(0, phaseBannerTimer - dt);
          inaraTextTimer = Math.max(0, inaraTextTimer - dt);

          // Phase 2 CONSTANT "INARAAAAA!!" Cat+Dog roar bursts!
          if (bossPhaseNow === 2) {
            inaraRoarCd -= dt;
            if (inaraRoarCd <= 0) {
              inaraRoarCd = 2.75;
              inaraTextTimer = 1.15;
              screenShake = 6;
              sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
            }
          }

          // Gradual "de menos a más" Mom speed ramp escalating strongly across Phases 1 -> 2 -> 3!
          const momSpeed =
            bossPhaseNow === 1
              ? 148 + (p.x / PHASE_LEN) * 68
              : bossPhaseNow === 2
                ? 212 + ((p.x - PHASE_LEN) / PHASE_LEN) * 42
                : 244 + ((p.x - PHASE_LEN * 2) / PHASE_LEN) * 38;
          const momDmg = bossPhaseNow === 1 ? 10 : bossPhaseNow === 2 ? 17 : 24;
          mom.x += momSpeed * dt;
          const maxGap = bossPhaseNow === 3 ? 280 : bossPhaseNow === 2 ? 330 : 410;
          if (p.x - mom.x > maxGap) mom.x = p.x - maxGap;
          mom.runCycle += dt * (0.85 + bossPhaseNow * 0.25);
          mom.pickTimer = Math.max(0, mom.pickTimer - dt);

          // Cat + Godzilla scream telegraph BEFORE Mom throws (Phase 3 fires DOUBLE barrages!)
          if (mom.throwWarnTimer > 0) {
            mom.throwWarnTimer -= dt;
            if (mom.throwWarnTimer <= 0 && mom.pendingThrow) {
              const pt = mom.pendingThrow;
              mom.pendingThrow = null;
              mom.pickTimer = 0.25;
              const shots = bossPhaseNow === 3 ? 2 : 1;
              for (let s = 0; s < shots; s++) {
                thrownProps.push({
                  x: mom.x + 18,
                  y: 62 + s * 36,
                  vx: 340 + bossPhaseNow * 58 + s * 55,
                  vy: 235 + s * 65,
                  rot: 0,
                  kind: pt.kind,
                  color: pt.color,
                  accent: pt.accent,
                  label: pt.label,
                  hit: false,
                  life: 0,
                });
              }
              sound.throwProp(!mutedRef.current, cfg.volume);
            }
          } else {
            mom.throwCd -= dt;
            if (mom.throwCd <= 0) {
              const nearby = course.obstacles.find(
                (o) => !o.pickedByMom && o.x > mom.x - 40 && o.x < mom.x + 160
              );
              const kind = nearby ? nearby.kind : 'chancla';
              const col = nearby ? nearby.color : '#38bdf8';
              const acc = nearby ? nearby.accent : '#fde047';
              const lbl = nearby ? nearby.label : 'Chancla';
              if (nearby) nearby.pickedByMom = true;
              mom.pendingThrow = { kind, color: col, accent: acc, label: lbl };
              mom.throwWarnTimer = bossPhaseNow === 3 ? 0.56 : 0.72;
              mom.throwCd = bossPhaseNow === 3 ? 2.15 : bossPhaseNow === 2 ? 3.05 : 4.25;
              if (bossPhaseNow === 2) {
                inaraTextTimer = 1.1;
                sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
              } else {
                sound.catZillaScream(!mutedRef.current, cfg.volume);
              }
            }
          }

          if (mom.x >= p.x - 38 && p.invuln <= 0) {
            p.hp = Math.max(0, p.hp - momDmg);
            p.invuln = 1.25;
            p.hurtFlash = 0.16;
            p.slowTimer = 0.85;
            mom.x = p.x - 165;
            screenShake = 8;
            sound.hurt(!mutedRef.current, cfg.volume);
            spawnParticles(p.x, p.y + 38, 8, '#ef4444', 'spark', 120);
          }

          const pTop = p.y + (p.ducking ? 34 : 68);
          for (let i = 0; i < course.obstacles.length; i++) {
            const ob = course.obstacles[i];
            if (ob.hit || ob.pickedByMom) continue;
            const overlapX = p.x + 14 > ob.x && p.x - 14 < ob.x + ob.w;
            const overlapY = p.y < ob.y + ob.h && pTop > ob.y;
            if (overlapX && overlapY && p.invuln <= 0) {
              ob.hit = true;
              p.hp = Math.max(0, p.hp - Math.round(momDmg * 0.65));
              p.slowTimer = 1.05;
              p.invuln = 0.85;
              p.hurtFlash = 0.14;
              screenShake = 6;
              sound.hurt(!mutedRef.current, cfg.volume);
              spawnParticles(ob.x + ob.w / 2, ob.y + ob.h / 2, 7, ob.color, 'spark', 95);
            }
          }

          for (let i = 0; i < course.powerUps.length; i++) {
            const pu = course.powerUps[i];
            if (pu.collected) continue;
            if (Math.hypot(p.x - pu.x, p.y + 32 - pu.y) < 46) {
              pu.collected = true;
              if (pu.kind === 'soda') {
                p.boostTimer = 2.6;
                sound.soda(!mutedRef.current, cfg.volume);
                spawnParticles(pu.x, pu.y, 10, '#38bdf8', 'fizz', 110);
              } else {
                p.hp = Math.min(100, p.hp + 26);
                sound.pizza(!mutedRef.current, cfg.volume);
                spawnParticles(pu.x, pu.y, 10, '#facc15', 'spark', 110);
              }
            }
          }

          thrownProps = thrownProps.filter((tp) => {
            tp.life += dt;
            tp.x += tp.vx * dt;
            tp.vy -= 540 * dt;
            tp.y += tp.vy * dt;
            tp.rot += dt * 11;
            if (!tp.hit && p.invuln <= 0 && Math.abs(tp.x - p.x) < 28 && Math.abs(tp.y - (p.y + 32)) < 36) {
              tp.hit = true;
              p.hp = Math.max(0, p.hp - Math.round(momDmg * 0.72));
              p.slowTimer = 1.25;
              p.invuln = 0.85;
              p.hurtFlash = 0.14;
              screenShake = 7;
              sound.hurt(!mutedRef.current, cfg.volume);
              spawnParticles(p.x, p.y + 30, 8, '#facc15', 'spark', 110);
              return false;
            }
            return tp.y > -20 && tp.life < 4;
          });

          particles = particles.filter((pt) => {
            pt.life += dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            return pt.life < pt.maxLife;
          });

          if (p.hp <= 0) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
          } else if (p.x >= TRACK_LEN) {
            phaseRef.current = 'ending';
            setPhase('ending');
            particles = [];
            if (cfg.isOnline && !winSent) {
              winSent = true;
              cfg.onSendWin?.();
            }
          }

          netSyncAccum += dt;
          if (cfg.isOnline && cfg.onSendState && netSyncAccum >= 0.125) {
            netSyncAccum = 0;
            cfg.onSendState({
              character: cfg.p1Character,
              progress: prog,
              y: p.y,
              hp: p.hp,
              ducking: p.ducking,
              boosted: p.boostTimer > 0,
            });
          }

          hudAccum += dt;
          if (hudAccum >= 0.1) {
            hudAccum = 0;
            setHud({
              hp: p.hp,
              progress: Math.round(prog * 100),
              zoneName: getZoneAt(p.x).name,
              boosted: p.boostTimer > 0,
              slowed: p.slowTimer > 0,
              momDist: Math.max(0, Math.round((p.x - mom.x) / 10)),
              bossPhase: getBossPhase(p.x),
            });
          }
        }

        if (screenShake > 0) {
          screenShake = Math.max(0, screenShake - dt * 28);
          ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        }
        renderWorld(w, h, time);
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') inputRef.current.jump = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.duck = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') inputRef.current.dash = true;
      if (e.code === 'Enter' && phaseRef.current === 'intro') skipIntroRef.current();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') inputRef.current.jump = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') inputRef.current.duck = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') inputRef.current.dash = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // Empty deps on purpose — all changing props live in propsRef so the loop never resets!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[90] bg-[#0b1024] select-none touch-none overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        onPointerDown={() => {
          if (phaseRef.current === 'intro') skipIntroRef.current();
        }}
      />

      {/* Top translucent HUD */}
      <div className="pointer-events-none fixed top-2 left-2 right-2 flex items-start justify-between gap-2 z-10">
        {phase === 'playing' ? (
          <div className="flex flex-col gap-1 bg-[#0b1024]/70 border border-white/25 px-2.5 py-1.5 rounded-lg min-w-[168px]">
            <div className="flex items-center justify-between text-[10px] font-pixel text-white gap-2">
              <span>❤️ {hud.hp}%</span>
              <span className="text-[#fde047]">{hud.zoneName}</span>
            </div>
            <div className="w-full h-2.5 bg-white/15 rounded overflow-hidden">
              <div
                className={`h-full transition-all ${
                  hud.hp > 50 ? 'bg-[#22c55e]' : hud.hp > 25 ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
                }`}
                style={{ width: `${hud.hp}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[9px] text-white/85 font-body gap-2">
              <span>🎨 Dibujo: {hud.progress}%</span>
              <span
                className={`font-pixel text-[8px] px-1.5 py-0.5 rounded ${
                  hud.bossPhase === 3
                    ? 'bg-[#581c87] text-[#fde047]'
                    : hud.bossPhase === 2
                      ? 'bg-[#991b1b] text-[#fde047]'
                      : 'bg-white/15 text-white'
                }`}
              >
                {hud.bossPhase === 3 ? '🐺 F3 NAHUAL' : hud.bossPhase === 2 ? '😡 F2 INARAAA' : 'F1/3'}
              </span>
              <span className="text-[#fca5a5]">🩴 {hud.momDist}m</span>
            </div>
            <div className="relative w-full h-2 bg-white/15 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f472b6] via-[#facc15] to-[#a855f7]"
                style={{ width: `${hud.progress}%` }}
              />
              {/* Phase 2 & Phase 3 milestone dividers */}
              <div className="absolute top-0 bottom-0 left-[33.3%] w-0.5 bg-white/70" />
              <div className="absolute top-0 bottom-0 left-[66.6%] w-0.5 bg-white/70" />
            </div>
            {(hud.boosted || hud.slowed) && (
              <span
                className={`text-[9px] font-pixel ${
                  hud.boosted ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'
                }`}
              >
                {hud.boosted ? '🥤 ¡ACELERÓN!' : '😵 ¡RALENTIZADO!'}
              </span>
            )}
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-1.5">
          {phase === 'intro' && (
            <button
              type="button"
              onClick={() => skipIntroRef.current()}
              className="px-3 py-1.5 bg-[#f59e0b]/90 hover:bg-[#d97706] border-2 border-white font-pixel text-[10px] text-white rounded-lg"
            >
              Saltar ⏭
            </button>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2 bg-[#0b1024]/75 border border-white/30 text-white rounded-lg"
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-[#991b1b]/85 border border-white/40 text-white rounded-lg"
            aria-label="Salir de Corre de Mamá"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Very Clear Right-Side Action Buttons Cluster */}
      {phase === 'playing' && (
        <div className="pointer-events-auto fixed bottom-4 right-3 flex flex-col items-end gap-2.5 z-10">
          <div className="flex items-end gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.dash = true;
              }}
              onPointerUp={() => {
                inputRef.current.dash = false;
              }}
              onPointerCancel={() => {
                inputRef.current.dash = false;
              }}
              onPointerLeave={() => {
                inputRef.current.dash = false;
              }}
              className="min-h-[60px] min-w-[88px] px-3 bg-[#0284c7]/80 active:bg-[#0369a1] active:scale-95 transition-transform border-[3px] border-white shadow-[0_4px_12px_rgba(2,132,199,0.5)] rounded-2xl font-pixel text-xs text-white flex flex-col items-center justify-center leading-tight"
            >
              <span className="text-lg">🥤</span>
              <span>DASH</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                inputRef.current.jump = true;
              }}
              onPointerUp={() => {
                inputRef.current.jump = false;
              }}
              onPointerCancel={() => {
                inputRef.current.jump = false;
              }}
              onPointerLeave={() => {
                inputRef.current.jump = false;
              }}
              className="min-h-[82px] min-w-[104px] px-4 bg-[#ec4899]/85 active:bg-[#db2777] active:scale-95 transition-transform border-[3px] border-white shadow-[0_4px_14px_rgba(236,72,153,0.55)] rounded-2xl font-pixel text-sm text-white flex flex-col items-center justify-center leading-tight"
            >
              <span className="text-xl">⬆️</span>
              <span>SALTAR</span>
            </button>
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              inputRef.current.duck = true;
            }}
            onPointerUp={() => {
              inputRef.current.duck = false;
            }}
            onPointerCancel={() => {
              inputRef.current.duck = false;
            }}
            onPointerLeave={() => {
              inputRef.current.duck = false;
            }}
            className="min-h-[62px] min-w-[198px] px-4 bg-[#f59e0b]/85 active:bg-[#d97706] active:scale-95 transition-transform border-[3px] border-white shadow-[0_4px_12px_rgba(245,158,11,0.5)] rounded-2xl font-pixel text-xs text-[#1c1002] flex items-center justify-center gap-2"
          >
            <span className="text-lg">⬇️</span>
            <span>AGACHAR</span>
          </button>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(phase === 'victory' || phase === 'gameover') && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/55 p-4">
          <div className="max-w-sm w-full bg-[#151930] border-2 border-white/60 rounded-2xl p-5 text-center space-y-3 shadow-2xl">
            <p className="font-pixel text-xl text-[#fde047]">
              {phase === 'victory' ? '🥹💕 ¡GANASTE!' : '🩴💥 ¡TE ALCANZÓ!'}
            </p>
            <p className="font-body text-sm text-white/90">
              {phase === 'victory'
                ? 'Le mostraste tu dibujo a mamá y se puso feliz otra vez. ¡Ganaste +120 monedas!'
                : 'La chancla fue más rápida esta vez. ¡Toma refresco y pizza para llegar al dibujo!'}
            </p>
            <div className="flex gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={() => restartRef.current()}
                className="flex-1 min-h-[44px] bg-[#22c55e] hover:bg-[#16a34a] border-2 border-white rounded-xl font-pixel text-xs text-white"
              >
                🔄 Reintentar
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] bg-[#475569] hover:bg-[#334155] border-2 border-white rounded-xl font-pixel text-xs text-white"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
