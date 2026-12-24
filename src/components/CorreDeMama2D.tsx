import React, { useEffect, useRef, useState } from 'react';
import { X, Volume2, VolumeX } from 'lucide-react';

export interface CorreMamaRemotePeer {
  id: string;
  name: string;
  progress: number;
  y: number;
  hp: number;
  ducking: boolean;
  boosted: boolean;
  updatedAt: number;
}

export interface CorreDeMama2DProps {
  playerName: string;
  isOnline: boolean;
  sfxEnabled: boolean;
  volume: number;
  remotePeersRef: React.MutableRefObject<Record<string, CorreMamaRemotePeer>>;
  onSendState?: (state: {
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

const TRACK_LEN = 7000;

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
  high: boolean; // requires ducking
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
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'smoke' | 'spark' | 'heart' | 'dust' | 'fizz';
}

function getZoneAt(worldX: number): ZoneDef {
  for (let i = 0; i < ZONES.length; i++) {
    if (worldX < ZONES[i].end) return ZONES[i];
  }
  return ZONES[ZONES.length - 1];
}

// Lightweight procedural Web Audio helper (no external assets)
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
      { kind: 'toys', label: 'Juguetes', w: 46, h: 36, high: false, color: '#ec4899', accent: '#fde047' },
      { kind: 'laundry', label: 'Ropa', w: 50, h: 46, high: false, color: '#8b5cf6', accent: '#e9d5ff' },
      { kind: 'pillow', label: 'Almohada', w: 54, h: 32, high: true, color: '#f8fafc', accent: '#93c5fd' },
    ],
    calle: [
      { kind: 'cone', label: 'Cono', w: 36, h: 48, high: false, color: '#f97316', accent: '#ffffff' },
      { kind: 'trash', label: 'Bote', w: 46, h: 54, high: false, color: '#475569', accent: '#94a3b8' },
      { kind: 'cable', label: 'Rama', w: 66, h: 28, high: true, color: '#334155', accent: '#22c55e' },
    ],
    escuela: [
      { kind: 'desk', label: 'Pupitre', w: 58, h: 46, high: false, color: '#b45309', accent: '#d97706' },
      { kind: 'backpack', label: 'Mochila', w: 42, h: 40, high: false, color: '#2563eb', accent: '#facc15' },
      { kind: 'banner', label: 'Bandera', w: 64, h: 30, high: true, color: '#16a34a', accent: '#ffffff' },
    ],
    hospital: [
      { kind: 'stretcher', label: 'Camilla', w: 72, h: 46, high: false, color: '#e2e8f0', accent: '#38bdf8' },
      { kind: 'wetfloor', label: 'Piso mojado', w: 38, h: 44, high: false, color: '#facc15', accent: '#1e293b' },
      { kind: 'lamp', label: 'Lámpara', w: 64, h: 28, high: true, color: '#bae6fd', accent: '#ef4444' },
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

  for (let zi = 0; zi < ZONES.length; zi++) {
    const z = ZONES[zi];
    const items = zoneCatalog[z.id];
    const startOffset = zi === 0 ? 340 : 120;
    for (let x = z.start + startOffset; x < z.end - 130; x += 225) {
      const pick = items[(oid * 7 + zi * 3) % items.length];
      obstacles.push({
        id: oid++,
        x: x + ((oid * 37) % 45),
        y: pick.high ? 58 : 0,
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
      // Scatter sodas (speed) and pizzas (heal) along the run
      if (oid % 3 === 0) {
        powerUps.push({
          id: pid++,
          x: x + 112,
          y: pid % 2 === 0 ? 78 : 26,
          kind: pid % 2 === 0 ? 'soda' : 'pizza',
          collected: false,
        });
      }
    }
  }
  return { obstacles, powerUps };
}

export const CorreDeMama2D: React.FC<CorreDeMama2DProps> = ({
  playerName,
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
  });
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sound = makeSoundPlayer();

    // Prebaked radial glow sprite cache (zero runtime shadowBlur cost!)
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

    // Prebaked star field
    const stars = Array.from({ length: 68 }, (_, i) => ({
      x: (i * 197.3) % 1000,
      y: (i * 73.1) % 300,
      r: (i % 3) * 0.75 + 0.8,
      tw: i * 0.9,
    }));

    // Mutable game simulation state
    let course = buildCourseData();
    let introTimer = 0;
    let endingTimer = 0;
    let angrySoundPlayed = false;
    let endSoundPlayed = false;
    let winSent = false;
    let rewardGiven = false;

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
    };
    const mom = {
      x: -20,
      y: 0,
      throwCd: 3.2,
      pickTimer: 0,
      angryLevel: 1,
      runCycle: 0,
    };
    // Solo friendly AI teammate so cooperative feel is always lively even offline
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
      });
      Object.assign(mom, {
        x: -10,
        y: 0,
        throwCd: 3.2,
        pickTimer: 0,
        angryLevel: 1,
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
          alpha: 1,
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
      stroke?: string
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
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    const drawPlayerChar = (
      sx: number,
      sy: number,
      scale: number,
      runPhase: number,
      ducking: boolean,
      shirtColor: string,
      label: string,
      boosted: boolean,
      invulnFlash: boolean
    ) => {
      if (invulnFlash) ctx.globalAlpha = 0.55;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale, scale);

      if (boosted) {
        ctx.drawImage(glowCyan, -46, -68, 92, 92);
      }

      const legSwing = Math.sin(runPhase * 12) * 14;
      const bodyH = ducking ? 18 : 28;
      const headY = ducking ? -28 : -44;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(-4 + (ducking ? 12 : legSwing), -2);
      ctx.moveTo(4, -14);
      ctx.lineTo(4 - (ducking ? 10 : legSwing), -2);
      ctx.stroke();

      // Body
      drawRoundedRect(-11, headY + 12, 22, bodyH, 7, shirtColor, '#0f172a');

      // Arm swinging
      ctx.strokeStyle = '#fbd3a7';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(6, headY + 19);
      ctx.lineTo(14 - legSwing * 0.5, headY + 29);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#fbd3a7';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, headY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hair cap
      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.arc(0, headY - 3, 13, Math.PI, Math.PI * 2);
      ctx.fill();

      // Determined / scared eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(5, headY - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Mouth open running
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(6, headY + 5, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Floating name tag
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      const tw = Math.max(36, ctx.measureText(label).width + 10);
      drawRoundedRect(-tw / 2, headY - 32, tw, 15, 5, 'rgba(15,23,42,0.78)');
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, headY - 21);

      ctx.restore();
      ctx.globalAlpha = 1;
    };

    const drawMom = (
      sx: number,
      sy: number,
      scale: number,
      angryAmount: number, // 0 happy -> 1 super furious!
      runPhase: number,
      picking: boolean,
      holdingDrawing: boolean,
      time: number
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale, scale);

      // Fiery aura when angry!
      if (angryAmount > 0.35) {
        ctx.globalAlpha = Math.min(0.9, angryAmount);
        ctx.drawImage(glowRed, -70, -108, 140, 140);
        ctx.globalAlpha = 1;
      } else {
        ctx.drawImage(glowPink, -56, -96, 112, 112);
      }

      const bend = picking ? 0.38 : angryAmount > 0.6 ? 0.14 : 0;
      const swing = holdingDrawing ? 0 : Math.sin(runPhase * 13) * 16;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(bend);

      // Legs
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(-6 + swing, -2);
      ctx.moveTo(6, -18);
      ctx.lineTo(6 - swing, -2);
      ctx.stroke();

      // Dress / apron
      drawRoundedRect(-16, -54, 32, 38, 10, '#be185d', '#0f172a');
      drawRoundedRect(-11, -50, 22, 32, 6, '#f8fafc', '#cbd5e1');

      // Electrified rising hair spikes!
      ctx.fillStyle = '#29150d';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      if (angryAmount > 0.25) {
        const spikeLen = 10 + angryAmount * 22;
        ctx.beginPath();
        for (let i = -3; i <= 3; i++) {
          const bx = i * 5.2;
          const by = -76;
          const jitter = Math.sin(time * 28 + i * 2.1) * 4 * angryAmount;
          ctx.moveTo(bx - 5, by + 6);
          ctx.lineTo(bx + jitter, by - spikeLen - (i % 2 === 0 ? 7 : 0));
          ctx.lineTo(bx + 5, by + 6);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, -70, 17, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Face color smoothly blends warm peach -> crimson angry red!
      const rCol = Math.round(251 + (235 - 251) * angryAmount);
      const gCol = Math.round(211 + (38 - 211) * angryAmount);
      const bCol = Math.round(167 + (48 - 167) * angryAmount);
      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.beginPath();
      ctx.arc(0, -68, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Steam puffing out of BOTH ears when angry
      if (angryAmount > 0.45) {
        [-1, 1].forEach((side) => {
          const puffOff = (time * 38) % 24;
          ctx.fillStyle = `rgba(255,255,255,${Math.max(0.1, 0.85 - puffOff / 28)})`;
          ctx.beginPath();
          ctx.arc(side * (19 + puffOff * 0.85), -68 - puffOff * 0.25, 5 + puffOff * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(side * (26 + puffOff * 0.9), -71 - puffOff * 0.4, 3.5 + puffOff * 0.22, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Facial expressions: furious brows vs happy tender eyes
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      if (angryAmount > 0.4) {
        ctx.beginPath();
        ctx.moveTo(-9, -76);
        ctx.lineTo(-2, -71);
        ctx.moveTo(9, -76);
        ctx.lineTo(2, -71);
        ctx.stroke();
        // Glowing yellow angry eyes
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-5, -69, 3, 0, Math.PI * 2);
        ctx.arc(6, -69, 3, 0, Math.PI * 2);
        ctx.fill();
        // Shouting mouth
        drawRoundedRect(-5, -63, 12, 8, 3, '#7f1d1d', '#0f172a');
      } else {
        // Sweet tender smile + blushing cheeks
        ctx.fillStyle = 'rgba(244,114,182,0.5)';
        ctx.beginPath();
        ctx.arc(-9, -65, 4, 0, Math.PI * 2);
        ctx.arc(9, -65, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-5, -70, 2.5, Math.PI, Math.PI * 2);
        ctx.arc(5, -70, 2.5, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -64, 5, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }

      // Arm with iconic CHANCLA raised when angry!
      const armAng = angryAmount > 0.4 ? -1.1 + Math.sin(runPhase * 15) * 0.45 : 0.2;
      ctx.save();
      ctx.translate(10, -48);
      ctx.rotate(armAng);
      ctx.strokeStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(20, -4);
      ctx.stroke();
      if (angryAmount > 0.4) {
        // Flip-flop (CHANCLA)
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(26, -6, 12, 5.5, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(22, -4);
        ctx.lineTo(30, -8);
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
      ctx.restore();
    };

    const drawDrawingProp = (sx: number, sy: number, glowScale = 1) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.drawImage(glowGold, -58 * glowScale, -58 * glowScale, 116 * glowScale, 116 * glowScale);
      drawRoundedRect(-22, -28, 44, 54, 4, '#fffdf5', '#d97706');
      // Cute child's crayon drawing of family + heart!
      ctx.strokeStyle = '#ec4899';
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
      // Little stick family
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
      // Warm cozy dining room with prebaked pendant lamp glow
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#19142b');
      bg.addColorStop(1, '#311d29');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Window showing night moon
      drawRoundedRect(w * 0.14, h * 0.14, 110, 120, 8, '#0f172a', '#475569');
      ctx.drawImage(glowMoon, w * 0.14 + 16, h * 0.14 + 10, 72, 72);
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(w * 0.14 + 52, h * 0.14 + 46, 16, 0, Math.PI * 2);
      ctx.fill();

      // Pendant lamp + prebaked warm light pool
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h * 0.22);
      ctx.stroke();
      ctx.drawImage(glowWarm, w / 2 - 220, h * 0.12, 440, 400);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.24, 24, Math.PI, Math.PI * 2);
      ctx.fill();

      const snapT = Math.max(0, Math.min(1, (introTimer - 2.2) / 1.1));
      if (snapT > 0.25 && !angrySoundPlayed) {
        angrySoundPlayed = true;
        sound.momAngry(!mutedRef.current, volume);
      }

      // Dramatic red flash when Mom snaps!
      if (snapT > 0.15) {
        ctx.fillStyle = `rgba(220,38,38,${snapT * 0.26 * (0.7 + Math.sin(time * 22) * 0.3)})`;
        ctx.fillRect(0, 0, w, h);
      }

      const tableY = h * 0.65;
      // Family sitting happily around dinner table
      drawPlayerChar(w * 0.36, tableY - 4, 1.35, 0, false, '#38bdf8', playerName, false, false);
      drawPlayerChar(w * 0.48, tableY - 4, 1.25, 0, false, '#34d399', 'Hermano', false, false);
      drawMom(w * 0.65, tableY + 4, 1.48, snapT, snapT * time, false, false, time);

      // Dining table + plates
      drawRoundedRect(w * 0.26, tableY, w * 0.48, 22, 8, '#78350f', '#451a03');
      ctx.fillStyle = '#451a03';
      ctx.fillRect(w * 0.30, tableY + 22, 16, h * 0.18);
      ctx.fillRect(w * 0.68, tableY + 22, 16, h * 0.18);
      [0.37, 0.49, 0.61].forEach((fx) => {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(w * fx, tableY - 2, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Subtitle card
      const msg =
        introTimer < 2.2
          ? '🍽️ Cenando felices en familia...'
          : introTimer < 4.1
            ? '😡 ¡¿QUÉ HICISTE?! ¡MAMÁ SE ENOJÓ!'
            : '🩴 ¡¡AGARRÓ LA CHANCLA!! ¡¡CORRE!!';
      drawRoundedRect(w / 2 - 200, h * 0.80, 400, 46, 12, 'rgba(15,23,42,0.82)', snapT > 0.2 ? '#ef4444' : '#fbbf24');
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = snapT > 0.2 ? '#fde047' : '#ffffff';
      ctx.fillText(msg, w / 2, h * 0.80 + 29);
    };

    const renderEnding = (w: number, h: number, time: number) => {
      if (!endSoundPlayed) {
        endSoundPlayed = true;
        sound.endingSweet(!mutedRef.current, volume);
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

      // Show player holding drawing out to Mom
      drawPlayerChar(w * 0.40, h * 0.72, 1.45, 0, false, '#38bdf8', playerName, false, false);
      drawDrawingProp(w * 0.49, h * 0.57 + Math.sin(time * 4) * 4, 1.15);
      // Mom's angry level drops smoothly from 1 -> 0!
      drawMom(w * 0.62, h * 0.72, 1.55, Math.max(0, 1 - sweetT * 1.15), 0, false, true, time);

      // Floating tender hearts!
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
      drawRoundedRect(w / 2 - 210, h * 0.80, 420, 46, 12, 'rgba(15,23,42,0.82)', '#f472b6');
      ctx.font = 'bold 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(msg, w / 2, h * 0.80 + 29);
    };

    const renderWorld = (w: number, h: number, time: number) => {
      const groundY = h * 0.77;
      const camX = p.x - w * 0.34;
      const zone = getZoneAt(p.x);

      // Night sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, zone.skyTop);
      sky.addColorStop(1, zone.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const sx = ((st.x - camX * 0.08) % w + w) % w;
        const alpha = 0.45 + 0.5 * Math.sin(time * 2.2 + st.tw);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fillRect(sx, (st.y / 300) * groundY * 0.6, st.r, st.r);
      }

      // Moon + prebaked soft atmospheric halo
      const moonX = w * 0.78;
      const moonY = h * 0.16;
      ctx.drawImage(glowMoon, moonX - 90, moonY - 90, 180, 180);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
      ctx.fill();

      // Parallax neighborhood buildings & prebaked streetlamps per zone
      const visStart = Math.floor((camX - 240) / 260) * 260;
      const visEnd = camX + w + 260;
      for (let bx = visStart; bx <= visEnd; bx += 260) {
        const bz = getZoneAt(Math.max(0, bx));
        const sx = bx - camX;
        const bh = 135 + ((Math.abs(bx) * 13) % 75);
        // Building body
        drawRoundedRect(sx, groundY - bh, 198, bh, 6, bz.buildingColor, '#0b1020');
        // Accent awning/trim
        ctx.fillStyle = bz.accentColor;
        ctx.fillRect(sx, groundY - bh + 6, 198, 10);
        // Lit windows
        for (let wy = groundY - bh + 28; wy < groundY - 34; wy += 36) {
          for (let wx = sx + 22; wx < sx + 170; wx += 48) {
            ctx.fillStyle = ((bx + wx + wy) % 3 === 0) ? '#1e293b' : bz.lampColor;
            ctx.fillRect(wx, wy, 26, 20);
          }
        }
        // Zone entrance sign
        if (Math.abs(bx % 1000) < 260) {
          drawRoundedRect(sx + 20, groundY - bh - 26, 158, 24, 6, bz.signBg, '#ffffff');
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = bz.signFg;
          ctx.fillText(bz.signText, sx + 99, groundY - bh - 10);
        }

        // Prebaked night streetlamp + light cone pool!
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

      // Ground asphalt & dashed lane
      ctx.fillStyle = zone.groundColor;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = '#facc15';
      for (let gx = Math.floor(camX / 72) * 72; gx < camX + w + 72; gx += 72) {
        ctx.fillRect(gx - camX, groundY + 18, 36, 4);
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, groundY - 4, w, 4);

      // Obstacles
      for (let i = 0; i < course.obstacles.length; i++) {
        const ob = course.obstacles[i];
        if (ob.pickedByMom) continue;
        const sx = ob.x - camX;
        if (sx < -120 || sx > w + 120) continue;
        const sy = groundY - ob.y - ob.h;
        drawRoundedRect(sx, sy, ob.w, ob.h, 6, ob.color, '#0f172a');
        ctx.fillStyle = ob.accent;
        ctx.fillRect(sx + 4, sy + 6, ob.w - 8, 8);
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(ob.label, sx + ob.w / 2, sy + ob.h / 2 + 6);
      }

      // Power-ups (Refresco speed boost & Pizza heal!)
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

      // Finish Line Drawing Prop!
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

      // Thrown props by Mom
      for (let i = 0; i < thrownProps.length; i++) {
        const tp = thrownProps[i];
        const sx = tp.x - camX;
        ctx.save();
        ctx.translate(sx, groundY - tp.y);
        ctx.rotate(tp.rot);
        drawRoundedRect(-14, -12, 28, 24, 5, tp.color, '#0f172a');
        ctx.fillStyle = tp.accent;
        ctx.fillRect(-10, -8, 20, 5);
        ctx.restore();
      }

      // Co-op players (remote online peers OR friendly solo buddy)
      const remotes = Object.values(remotePeersRef.current);
      if (remotes.length > 0) {
        remotes.forEach((rp, idx) => {
          const rx = rp.progress * TRACK_LEN - camX;
          if (rx > -90 && rx < w + 90) {
            drawPlayerChar(
              rx,
              groundY - rp.y,
              1.05,
              time + idx,
              rp.ducking,
              idx % 2 === 0 ? '#34d399' : '#c084fc',
              rp.name,
              rp.boosted,
              false
            );
          }
        });
      } else {
        drawPlayerChar(
          buddy.x - camX,
          groundY - buddy.y,
          0.98,
          buddy.runCycle,
          false,
          '#34d399',
          'Amigo',
          false,
          false
        );
      }

      // Main Player
      drawPlayerChar(
        p.x - camX,
        groundY - p.y,
        1.14,
        p.runCycle,
        p.ducking,
        '#38bdf8',
        playerName,
        p.boostTimer > 0,
        p.invuln > 0 && Math.floor(time * 16) % 2 === 0
      );

      // Furious chasing Mom!
      drawMom(
        mom.x - camX,
        groundY - mom.y,
        1.26,
        1.0,
        mom.runCycle,
        mom.pickTimer > 0,
        false,
        time
      );

      // Particles
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x - camX, groundY - pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const time = ts / 1000;

      // Resize cleanly with devicePixelRatio capped at 1.5 for silky Snapdragon perf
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
        if (introTimer >= 5.2) {
          phaseRef.current = 'playing';
          setPhase('playing');
        }
      } else if (phaseRef.current === 'ending') {
        endingTimer += dt;
        // Update floating heart particles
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
            onWinReward?.();
          }
        }
      } else {
        // Playing simulation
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
            sound.soda(!mutedRef.current, volume);
            spawnParticles(p.x, p.y + 18, 6, '#38bdf8', 'fizz', 80);
          }

          p.boostTimer = Math.max(0, p.boostTimer - dt);
          p.slowTimer = Math.max(0, p.slowTimer - dt);
          p.invuln = Math.max(0, p.invuln - dt);
          p.dashCd = Math.max(0, p.dashCd - dt);
          p.ducking = inputRef.current.duck && p.grounded;
          p.x += baseSpeed * speedMult * dt;
          p.runCycle += dt * speedMult;

          if (inputRef.current.jump && p.grounded) {
            p.vy = 520;
            p.grounded = false;
            sound.jump(!mutedRef.current, volume);
            spawnParticles(p.x, 4, 4, '#cbd5e1', 'dust', 55);
          }
          p.vy -= 1280 * dt;
          p.y += p.vy * dt;
          if (p.y <= 0) {
            p.y = 0;
            p.vy = 0;
            p.grounded = true;
          }

          // Solo friendly buddy follows alongside & hops obstacles
          const buddyTargetX = p.x - 58;
          buddy.x += (buddyTargetX - buddy.x) * Math.min(1, dt * 4);
          buddy.runCycle += dt * speedMult;
          const buddyNearObs = course.obstacles.some(
            (o) => !o.high && !o.pickedByMom && o.x > buddy.x && o.x - buddy.x < 75
          );
          if (buddyNearObs && buddy.y <= 1) buddy.vy = 460;
          buddy.vy -= 1280 * dt;
          buddy.y = Math.max(0, buddy.y + buddy.vy * dt);

          // Escalating Mom speed & damage! (0% -> 100% progress)
          const momSpeed = 206 + prog * 74;
          const momDmg = Math.round(10 + prog * 18); // 10 dmg early -> 28 dmg near OXXO!
          mom.x += momSpeed * dt;
          // Rubber-band so Mom stays thrillingly menacing without going offscreen forever
          if (p.x - mom.x > 330) mom.x = p.x - 330;
          mom.runCycle += dt * (1 + prog * 0.45);
          mom.pickTimer = Math.max(0, mom.pickTimer - dt);
          mom.throwCd -= dt;

          // Mom picks up nearby road items and throws them at players!
          if (mom.throwCd <= 0) {
            const nearby = course.obstacles.find(
              (o) => !o.pickedByMom && o.x > mom.x - 40 && o.x < mom.x + 150
            );
            const col = nearby ? nearby.color : '#38bdf8';
            const acc = nearby ? nearby.accent : '#fde047';
            const lbl = nearby ? nearby.label : 'Chancla';
            if (nearby) nearby.pickedByMom = true;
            mom.pickTimer = 0.45;
            mom.throwCd = Math.max(1.85, 3.8 - prog * 1.6);
            thrownProps.push({
              x: mom.x + 14,
              y: 52,
              vx: 380 + prog * 125,
              vy: 235,
              rot: 0,
              color: col,
              accent: acc,
              label: lbl,
              hit: false,
              life: 0,
            });
            sound.throwProp(!mutedRef.current, volume);
          }

          // Direct hit by Mom's chancla!
          if (mom.x >= p.x - 34 && p.invuln <= 0) {
            p.hp = Math.max(0, p.hp - momDmg);
            p.invuln = 1.25;
            p.slowTimer = 0.85;
            mom.x = p.x - 165;
            screenShake = 8;
            sound.hurt(!mutedRef.current, volume);
            spawnParticles(p.x, p.y + 32, 8, '#ef4444', 'spark', 120);
          }

          // Obstacle collisions
          const pTop = p.y + (p.ducking ? 26 : 52);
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
              screenShake = 6;
              sound.hurt(!mutedRef.current, volume);
              spawnParticles(ob.x + ob.w / 2, ob.y + ob.h / 2, 7, ob.color, 'spark', 95);
            }
          }

          // Power-up pickups (Refresco boost & Pizza heal!)
          for (let i = 0; i < course.powerUps.length; i++) {
            const pu = course.powerUps[i];
            if (pu.collected) continue;
            if (Math.hypot(p.x - pu.x, p.y + 24 - pu.y) < 42) {
              pu.collected = true;
              if (pu.kind === 'soda') {
                p.boostTimer = 2.6;
                sound.soda(!mutedRef.current, volume);
                spawnParticles(pu.x, pu.y, 10, '#38bdf8', 'fizz', 110);
              } else {
                p.hp = Math.min(100, p.hp + 26);
                sound.pizza(!mutedRef.current, volume);
                spawnParticles(pu.x, pu.y, 10, '#facc15', 'spark', 110);
              }
            }
          }

          // Thrown prop arcs
          thrownProps = thrownProps.filter((tp) => {
            tp.life += dt;
            tp.x += tp.vx * dt;
            tp.vy -= 540 * dt;
            tp.y += tp.vy * dt;
            tp.rot += dt * 11;
            if (!tp.hit && p.invuln <= 0 && Math.abs(tp.x - p.x) < 26 && Math.abs(tp.y - (p.y + 26)) < 32) {
              tp.hit = true;
              p.hp = Math.max(0, p.hp - Math.round(momDmg * 0.72));
              p.slowTimer = 1.25;
              p.invuln = 0.85;
              screenShake = 7;
              sound.hurt(!mutedRef.current, volume);
              spawnParticles(p.x, p.y + 26, 8, '#facc15', 'spark', 110);
              return false;
            }
            return tp.y > -20 && tp.life < 4;
          });

          // Particles
          particles = particles.filter((pt) => {
            pt.life += dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            return pt.life < pt.maxLife;
          });

          // Check defeat
          if (p.hp <= 0) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
          } else if (p.x >= TRACK_LEN) {
            // Reached the drawing! Trigger sweet reconciliation ending!
            phaseRef.current = 'ending';
            setPhase('ending');
            particles = [];
            if (isOnline && !winSent) {
              winSent = true;
              onSendWin?.();
            }
          }

          // Online co-op sync (8 Hz lightweight state)
          netSyncAccum += dt;
          if (isOnline && onSendState && netSyncAccum >= 0.125) {
            netSyncAccum = 0;
            onSendState({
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
  }, [isOnline, onSendState, onSendWin, onWinReward, playerName, remotePeersRef, volume]);

  return (
    <div className="fixed inset-0 z-[90] bg-[#0b1024] select-none touch-none overflow-hidden">
      <canvas ref={canvasRef} className="w-full h-full block" />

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
            <div className="flex items-center justify-between text-[9px] text-white/85 font-body">
              <span>🎨 Dibujo: {hud.progress}%</span>
              <span className="text-[#fca5a5]">🩴 {hud.momDist}m</span>
            </div>
            <div className="w-full h-1.5 bg-white/15 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f472b6] via-[#facc15] to-[#34d399]"
                style={{ width: `${hud.progress}%` }}
              />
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

      {/* Bottom Translucent Touch Controls */}
      {phase === 'playing' && (
        <div className="pointer-events-none fixed bottom-3 left-3 right-3 flex items-end justify-between z-10">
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
            className="pointer-events-auto min-h-[64px] min-w-[92px] bg-[#1e293b]/55 active:bg-[#334155]/80 border-2 border-white/60 rounded-xl font-pixel text-xs text-white"
          >
            ↓ Agachar
          </button>

          <div className="pointer-events-auto flex items-end gap-2">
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
              className="min-h-[58px] px-4 bg-[#0284c7]/60 active:bg-[#0369a1]/85 border-2 border-white/70 rounded-xl font-pixel text-xs text-white"
            >
              🥤 Dash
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
              className="min-h-[76px] min-w-[116px] bg-[#ec4899]/65 active:bg-[#db2777]/90 border-2 border-white/80 rounded-xl font-pixel text-sm text-white"
            >
              ↑ Saltar
            </button>
          </div>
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
