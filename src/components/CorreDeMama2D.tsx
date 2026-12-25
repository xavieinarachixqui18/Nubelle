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
  botCount?: 0 | 1 | 2;
  botCountUpdatedAt?: number;
  floor?: 1 | 2;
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
    botCount?: 0 | 1 | 2;
    botCountUpdatedAt?: number;
    floor?: 1 | 2;
  }) => void;
  onSendWin?: () => void;
  onWinReward?: () => void;
  onOpenNivel2?: () => void;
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
const PHASE3_LEN = 14000; // 2x longer Phase 3 so players can savor Mom's Nahual transformations!
const PHASE2_START = PHASE_LEN;
const PHASE3_START = PHASE_LEN * 2;
const TRACK_LEN = PHASE3_START + PHASE3_LEN;
const DOG_TOY_X = PHASE3_START + Math.round(PHASE3_LEN * 0.78); // Late inside the long Nahual stage!
const PUPPY_SPRITE_URL = '/assets/clean_white_puppy.png';

type NahualForm = 'wolf' | 'owl' | 'jaguar' | 'snake';
const NAHUAL_ORDER: NahualForm[] = ['wolf', 'owl', 'jaguar', 'snake'];
const NAHUAL_META: Record<NahualForm, { label: string; short: string; emoji: string; accent: string }> = {
  wolf: { label: '🐺 ¡LOBO NAHUAL!', short: 'F3 LOBO', emoji: '🐺', accent: '#22d3ee' },
  owl: { label: '🦉 ¡LECHUZA NAHUAL!', short: 'F3 LECHUZA', emoji: '🦉', accent: '#fde047' },
  jaguar: { label: '🐆 ¡JAGUAR NAHUAL!', short: 'F3 JAGUAR', emoji: '🐆', accent: '#fb923c' },
  snake: { label: '🐍 ¡SERPIENTE NAHUAL!', short: 'F3 SERPIENTE', emoji: '🐍', accent: '#34d399' },
};

const MOM_SHOUT_PHRASES = [
  'INARAAAAA!!',
  '¡ESTA NIÑAAAA!!',
  '¡¡CRIAAAAA!!',
  '¡VEN ACÁAAAAA!!',
  '¡NO CORRAAAAS!!',
  '¡YA VERÁAAAAS!!',
];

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
  broken: boolean;
  breakTime: number;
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
  targetFloor?: 1 | 2;
}

interface SorryShot {
  x: number;
  y: number;
  vx: number;
  life: number;
  hit: boolean;
}

const RAINBOW_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];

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
  if (worldX >= PHASE3_START) return 3;
  if (worldX >= PHASE2_START) return 2;
  return 1;
}

function makeSoundPlayer() {
  let ctx: AudioContext | null = null;
  let lastScreamIdx = -1;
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
    slide: (en: boolean, v: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      const len = Math.floor(ac.sampleRate * 0.24);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.3);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const filt = ac.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1600, now);
      filt.frequency.exponentialRampToValueAtTime(480, now + 0.22);
      filt.Q.value = 1.6;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.14 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      noise.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      noise.start(now);
      tone(340, 180, 0.14, 'triangle', 0.09, en, v);
    },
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
    // Diverse high-pitched Mom shrieks/screams so she doesn't repeat the exact same cry!
    momHighScream: (en: boolean, v: number, forcedVariant?: number) => {
      if (!en || v <= 0.01) return;
      const ac = ensure();
      if (!ac) return;
      const now = ac.currentTime;
      let idx =
        typeof forcedVariant === 'number'
          ? forcedVariant % 4
          : Math.floor(Math.random() * 4);
      if (typeof forcedVariant !== 'number' && idx === lastScreamIdx) {
        idx = (idx + 1) % 4;
      }
      lastScreamIdx = idx;

      const osc = ac.createOscillator();
      const vib = ac.createOscillator();
      const vibG = ac.createGain();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();
      filt.type = 'bandpass';
      filt.Q.value = idx === 2 ? 3.8 : 2.6;

      if (idx === 0) {
        // Piercing soprano siren shriek ("INARAAAAA!!")
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.exponentialRampToValueAtTime(1960, now + 0.14);
        osc.frequency.linearRampToValueAtTime(1420, now + 0.34);
        osc.frequency.exponentialRampToValueAtTime(2180, now + 0.5);
        osc.frequency.exponentialRampToValueAtTime(580, now + 0.72);
        vib.frequency.setValueAtTime(38, now);
        vibG.gain.setValueAtTime(72, now);
        filt.frequency.setValueAtTime(1500, now);
        filt.frequency.exponentialRampToValueAtTime(2400, now + 0.28);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.19 * v, now + 0.04);
        g.gain.setValueAtTime(0.17 * v, now + 0.44);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
      } else if (idx === 1) {
        // Frantic double-peak scold wail ("¡ESTA NIÑAAAA!!")
        osc.type = 'square';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(1820, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.28);
        osc.frequency.exponentialRampToValueAtTime(1980, now + 0.44);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.68);
        vib.frequency.setValueAtTime(26, now);
        vibG.gain.setValueAtTime(55, now);
        filt.frequency.setValueAtTime(1650, now);
        filt.frequency.linearRampToValueAtTime(2200, now + 0.4);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14 * v, now + 0.03);
        g.gain.setValueAtTime(0.12 * v, now + 0.46);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      } else if (idx === 2) {
        // Sharp furious banshee chirp ("¡¡CRIAAAAA!!")
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1180, now);
        osc.frequency.exponentialRampToValueAtTime(2460, now + 0.1);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(1740, now + 0.38);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.56);
        vib.frequency.setValueAtTime(46, now);
        vibG.gain.setValueAtTime(95, now);
        filt.frequency.setValueAtTime(2100, now);
        filt.frequency.exponentialRampToValueAtTime(1100, now + 0.55);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18 * v, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      } else {
        // Gasping high-pitched fury meltdown (broken house stuff!)
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(690, now);
        osc.frequency.exponentialRampToValueAtTime(1480, now + 0.18);
        osc.frequency.exponentialRampToValueAtTime(2340, now + 0.42);
        osc.frequency.exponentialRampToValueAtTime(1080, now + 0.66);
        vib.frequency.setValueAtTime(32, now);
        vibG.gain.setValueAtTime(80, now);
        filt.frequency.setValueAtTime(1850, now);
        filt.frequency.linearRampToValueAtTime(2700, now + 0.42);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.22 * v, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        // Quick breathy high-pass gasp hiss on top
        const nLen = Math.floor(ac.sampleRate * 0.22);
        const nBuf = ac.createBuffer(1, nLen, ac.sampleRate);
        const nData = nBuf.getChannelData(0);
        for (let i = 0; i < nLen; i++) {
          nData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / nLen, 1.4);
        }
        const nSrc = ac.createBufferSource();
        nSrc.buffer = nBuf;
        const nFilt = ac.createBiquadFilter();
        nFilt.type = 'highpass';
        nFilt.frequency.setValueAtTime(2200, now);
        const nG = ac.createGain();
        nG.gain.setValueAtTime(0.11 * v, now);
        nG.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        nSrc.connect(nFilt);
        nFilt.connect(nG);
        nG.connect(ac.destination);
        nSrc.start(now);
      }

      vib.connect(vibG);
      vibG.connect(osc.frequency);
      osc.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      vib.start(now);
      osc.stop(now + 0.78);
      vib.stop(now + 0.78);
    },
    lampExplode: (en: boolean, v: number) => {
      const ac = ensure();
      if (!en || !ac) return;
      const now = ac.currentTime;
      // Sharp electric pop + descending glass shatter burst!
      tone(980, 95, 0.22, 'sawtooth', 0.22, en, v);
      tone(2200, 520, 0.14, 'square', 0.12, en, v);
      const len = Math.floor(ac.sampleRate * 0.34);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const filt = ac.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(1400, now);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.24 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      noise.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      noise.start(now);
      // Tiny twinkling glass shard chimes
      [2600, 3100, 1950].forEach((f, idx) => {
        setTimeout(() => tone(f, f * 0.72, 0.09, 'triangle', 0.08, en, v), 40 + idx * 45);
      });
    },
    objectBreak: (en: boolean, v: number) => {
      const ac = ensure();
      if (!en || !ac) return;
      const now = ac.currentTime;
      tone(210, 68, 0.16, 'sawtooth', 0.16, en, v);
      const len = Math.floor(ac.sampleRate * 0.2);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.0);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const filt = ac.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(620, now);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.18 * v, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      noise.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      noise.start(now);
    },
    dogToySqueak: (en: boolean, v: number) => {
      const ac = ensure();
      if (!en || !ac) return;
      const chirp = (delay: number, startF: number, peakF: number, endF: number) => {
        const now = ac.currentTime + delay;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.exponentialRampToValueAtTime(peakF, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(endF, now + 0.16);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.24 * v, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      };
      // Playful double rubber dog-toy "SQUEAK-SQUEAK!"
      chirp(0, 1450, 2350, 1320);
      chirp(0.21, 1620, 2580, 1480);
    },
    sorryLaunch: (en: boolean, v: number) => {
      tone(587.33, 880, 0.16, 'triangle', 0.15, en, v);
      setTimeout(() => tone(880, 1174.66, 0.14, 'sine', 0.12, en, v), 55);
    },
    sorryHit: (en: boolean, v: number) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => tone(n, n * 1.04, 0.24, 'sine', 0.14, en, v), idx * 45);
      });
    },
    nahualMorph: (en: boolean, v: number) => {
      const ac = ensure();
      if (!en || !ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.46);
      const filt = ac.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(420, now);
      filt.frequency.exponentialRampToValueAtTime(1450, now + 0.22);
      filt.Q.value = 3.5;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18 * v, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.5);
      // Shimmer chime accent
      setTimeout(() => tone(660, 1120, 0.22, 'triangle', 0.1, en, v), 80);
    },
    endingSweet: (en: boolean, v: number) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => tone(n, n * 1.01, 0.45, 'sine', 0.13, en, v), idx * 140);
      });
    },
  };
}

function buildCourseData(multiSpacing = false): {
  obstacles: ObstacleItem[];
  upperObstacles: ObstacleItem[];
  powerUps: PowerUpItem[];
} {
  const obstacles: ObstacleItem[] = [];
  const upperObstacles: ObstacleItem[] = [];
  const powerUps: PowerUpItem[] = [];
  let oid = 1;
  let uoid = 1;
  let pid = 1;

  // Unmistakable household obstacles:
  // FLOOR (jump over): chairs, beds, plant pots, toys
  const floorItems: Array<{ kind: string; label: string; w: number; h: number; color: string; accent: string }> = [
    { kind: 'chair', label: 'Silla', w: 50, h: 60, color: '#9a5b2c', accent: '#ef4444' },
    { kind: 'bed', label: 'Cama', w: 86, h: 48, color: '#3b82f6', accent: '#f8fafc' },
    { kind: 'plant_pot', label: 'Maceta', w: 46, h: 56, color: '#ea580c', accent: '#22c55e' },
    { kind: 'toy', label: 'Juguetes', w: 58, h: 44, color: '#facc15', accent: '#ec4899' },
  ];

  // OVERHEAD (duck under): lamps, hanging plant pots, Christmas ornaments
  const highItems: Array<{ kind: string; label: string; w: number; h: number; color: string; accent: string }> = [
    { kind: 'hanging_lamp', label: 'Lámpara', w: 58, h: 44, color: '#fde047', accent: '#f59e0b' },
    { kind: 'hanging_pot', label: 'Maceta colgante', w: 52, h: 46, color: '#c2410c', accent: '#16a34a' },
    { kind: 'christmas_ornament', label: 'Adorno navideño', w: 66, h: 44, color: '#dc2626', accent: '#fde047' },
  ];

  const multiFactor = multiSpacing ? 1.3 : 1.0; // +30% extra spacing across ALL levels in 2P / 4P!

  // Populate all 3 phases (Phase 3 is 2x longer AND has an extra +30% obstacle spacing!)
  for (let ph = 0; ph < 3; ph++) {
    const baseOff = ph === 2 ? PHASE3_START : ph * PHASE_LEN;
    const phLen = ph === 2 ? PHASE3_LEN : PHASE_LEN;
    const phase3Extra = ph === 2 ? 1.3 : 1.0; // Extra +30% spacing ONLY in Phase 3!
    const step = Math.round((ph === 0 ? 270 : ph === 1 ? 245 : 230) * 1.3 * multiFactor * phase3Extra);
    const startOffset = ph === 0 ? 390 : 140;
    for (let x = startOffset; x < phLen - 160; x += step) {
      const absX = baseOff + x + ((oid * 29) % 36);
      // Leave a clean visible pocket around the Phase 3 giant dog toy!
      if (Math.abs(absX - DOG_TOY_X) < 195) continue;
      const isHigh = oid % 3 === 0 || (ph === 2 && oid % 5 === 2);
      const pick = isHigh
        ? highItems[(oid + ph) % highItems.length]
        : floorItems[(oid * 3 + ph) % floorItems.length];
      obstacles.push({
        id: oid++,
        x: absX,
        y: isHigh ? 66 : 0,
        w: pick.w,
        h: pick.h,
        kind: pick.kind,
        zoneId: getZoneAt(baseOff + x).id,
        high: isHigh,
        hit: false,
        broken: false,
        breakTime: 0,
        pickedByMom: false,
        label: pick.label,
        color: pick.color,
        accent: pick.accent,
      });

      // Mirror a distinct obstacle layout on the 2nd floor cutaway for 4-player side-view action!
      const uX = absX + 120;
      const uHigh = uoid % 4 === 0;
      const uPick = uHigh
        ? highItems[(uoid + 1 + ph) % highItems.length]
        : floorItems[(uoid * 2 + 1 + ph) % floorItems.length];
      upperObstacles.push({
        id: uoid++,
        x: uX,
        y: uHigh ? 66 : 0,
        w: uPick.w,
        h: uPick.h,
        kind: uPick.kind,
        zoneId: getZoneAt(baseOff + x).id,
        high: uHigh,
        hit: false,
        broken: false,
        breakTime: 0,
        pickedByMom: false,
        label: uPick.label,
        color: uPick.color,
        accent: uPick.accent,
      });

      if (oid % (ph === 2 ? 2 : 3) === 0) {
        powerUps.push({
          id: pid++,
          x: baseOff + x + Math.round(step * 0.5),
          y: pid % 2 === 0 ? 84 : 28,
          kind: pid % 2 === 0 ? 'soda' : 'pizza',
          collected: false,
        });
      }
    }
  }
  return { obstacles, upperObstacles, powerUps };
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
  onOpenNivel2,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>('intro');
  const [muted, setMuted] = useState(!sfxEnabled);
  const [layoutMode, setLayoutMode] = useState<2 | 4>(2);
  const [botCount, setBotCount] = useState<0 | 1 | 2>(0);
  const [hud, setHud] = useState({
    hp: 100,
    progress: 0,
    zoneName: 'Casa',
    boosted: false,
    slowed: false,
    momDist: 160,
    bossPhase: 1 as 1 | 2 | 3,
    nahualForm: 'wolf' as NahualForm,
    brokenCount: 0,
    sorryCd: 0,
    playerCount: 2,
    onlineCount: 1,
    activeBots: 0,
    teamProgress: [] as Array<{ id: string; name: string; progress: number; hp: number; isSelf?: boolean; isBot?: boolean; floor?: 1 | 2 }>,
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
  const sorryRef = useRef<() => void>(() => {});
  const layoutModeRef = useRef<2 | 4>(2);
  const botCountRef = useRef<0 | 1 | 2>(0);
  const botCountUpdatedAtRef = useRef<number>(0);
  const lastLocalNetStateRef = useRef<{
    progress: number;
    y: number;
    hp: number;
    ducking: boolean;
    boosted: boolean;
  }>({ progress: 0, y: 0, hp: 100, ducking: false, boosted: false });
  useEffect(() => {
    layoutModeRef.current = layoutMode;
  }, [layoutMode]);
  const applyLocalBotCount = (next: 0 | 1 | 2) => {
    const ts = Date.now();
    botCountRef.current = next;
    botCountUpdatedAtRef.current = ts;
    setBotCount(next);
    if (propsRef.current.isOnline && propsRef.current.onSendState) {
      propsRef.current.onSendState({
        character: propsRef.current.p1Character,
        ...lastLocalNetStateRef.current,
        botCount: next,
        botCountUpdatedAt: ts,
        floor: 1,
      });
    }
  };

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

    // Preload transparent spotless white puppy sprite (sitting upright on 2 legs!)
    const puppyImg = new Image();
    let puppyLoaded = false;
    puppyImg.onload = () => {
      puppyLoaded = true;
    };
    puppyImg.src = PUPPY_SPRITE_URL;

    let course = buildCourseData(true);
    let currentMultiSpacing = true;
    let introTimer = 0;
    let endingTimer = 0;
    let angrySoundPlayed = false;
    let endSoundPlayed = false;
    let winSent = false;
    let rewardGiven = false;
    let lastBossPhase: 1 | 2 | 3 = 1;
    let phaseBannerTimer = 0;
    let phaseBannerText = '';
    let phaseWaveTimer = 0;
    let phaseWaveColor = '#ef4444';
    let inaraRoarCd = 2.0;
    let inaraTextTimer = 0;
    let phaseFlash = 0;
    let brokenCount = 0;
    let rageShoutTimer = 0;
    let rageShoutText = '';
    let lastShoutPhraseIdx = -1;
    let shoutStyle: 'inara' | 'rage' | 'sorry' = 'inara';
    let shoutDuration = 1.25;
    let dogToyPicked = false;
    let nahualForm: NahualForm = 'wolf';
    let nahualPrevForm: NahualForm = 'wolf';
    let nahualMorphBlend = 1.0;
    let nahualFormIdx = 0;
    let nahualMorphTimer = 5.4;
    let nahualMorphFlash = 0;
    let nahualLabelTimer = 0;
    let pSquashX = 1;
    let pSquashY = 1;
    let pCrouchLerp = 0;
    let camLeadLerp = 0.34;
    let wasGrounded = true;
    let wasDucking = false;
    let runDustAccum = 0;
    let throwCount = 0;
    const afterimages: Array<{ x: number; y: number; pose: FighterPose; life: number }> = [];
    let afterimageAccum = 0;

    const ambientMotes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 137) % 1000,
      y: 35 + ((i * 89) % 210),
      r: 1.5 + (i % 3) * 1.1,
      spd: 14 + (i % 5) * 9,
      ph: i * 1.3,
    }));

    const p = {
      x: 180,
      y: 0,
      vy: 0,
      hp: 100,
      grounded: true,
      ducking: false,
      slideTimer: 0,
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
      pendingThrow: null as null | { kind: string; color: string; accent: string; label: string; targetFloor: 1 | 2 },
      pickTimer: 0,
      runCycle: 0,
      stunTimer: 0,
      noSnapAfterSorry: false,
    };
    const buddy = {
      x: 120,
      y: 0,
      vy: 0,
      runCycle: 0.9,
    };
    // Extra upstairs bots (filling slots up to 4 total when online with 2-3 players or offline!)
    const upperBots: Array<{ x: number; y: number; vy: number; offsetX: number; runCycle: number; char: CharacterId; name: string }> = [
      { x: 165, y: 0, vy: 0, offsetX: -12, runCycle: 0.4, char: 'robotina', name: 'Bot 1' },
      { x: 102, y: 0, vy: 0, offsetX: -82, runCycle: 1.5, char: 'alfa5', name: 'Bot 2' },
    ];
    let thrownProps: ThrownProp[] = [];
    let sorryShots: SorryShot[] = [];
    let sorryCd = 0;
    let particles: Particle[] = [];
    let netSyncAccum = 0;
    let hudAccum = 0;
    let screenShake = 0;

    const resetGame = () => {
      course = buildCourseData(currentMultiSpacing);
      introTimer = 0;
      endingTimer = 0;
      angrySoundPlayed = false;
      endSoundPlayed = false;
      winSent = false;
      rewardGiven = false;
      lastBossPhase = 1;
      phaseBannerTimer = 0;
      phaseBannerText = '';
      phaseWaveTimer = 0;
      phaseWaveColor = '#ef4444';
      inaraRoarCd = 2.0;
      inaraTextTimer = 0;
      phaseFlash = 0;
      brokenCount = 0;
      rageShoutTimer = 0;
      rageShoutText = '';
      lastShoutPhraseIdx = -1;
      shoutStyle = 'inara';
      shoutDuration = 1.25;
      dogToyPicked = false;
      nahualForm = 'wolf';
      nahualPrevForm = 'wolf';
      nahualMorphBlend = 1.0;
      nahualFormIdx = 0;
      nahualMorphTimer = 5.4;
      nahualMorphFlash = 0;
      nahualLabelTimer = 0;
      pSquashX = 1;
      pSquashY = 1;
      pCrouchLerp = 0;
      camLeadLerp = 0.34;
      wasGrounded = true;
      wasDucking = false;
      runDustAccum = 0;
      throwCount = 0;
      afterimages.length = 0;
      afterimageAccum = 0;
      Object.assign(p, {
        x: 180,
        y: 0,
        vy: 0,
        hp: 100,
        grounded: true,
        ducking: false,
        slideTimer: 0,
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
        stunTimer: 0,
        noSnapAfterSorry: false,
      });
      buddy.x = 126;
      buddy.y = 0;
      buddy.vy = 0;
      upperBots.forEach((ub, i) => {
        ub.x = 165 - i * 64;
        ub.y = 0;
        ub.vy = 0;
      });
      thrownProps = [];
      sorryShots = [];
      sorryCd = 0;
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
    sorryRef.current = () => {
      if (phaseRef.current !== 'playing') return;
      if (getBossPhase(p.x) < 2) return;
      if (sorryCd > 0) return;
      sorryCd = 4.5;
      sorryShots.push({
        x: p.x - 16,
        y: p.y + 58,
        vx: -230, // Slower glide so players can clearly read "Lo siento ma"!
        life: 0,
        hit: false,
      });
      sound.sorryLaunch(!mutedRef.current, propsRef.current.volume);
      spawnParticles(p.x - 18, p.y + 56, 8, '#ec4899', 'heart', 95);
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

    // Draw the REAL existing playable characters from fighterSprites32.ts with silky-smooth procedural runner motion!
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
      invulnBlink: boolean,
      heightAboveFloor = 0,
      panic = false,
      crouchAmount = 0
    ) => {
      ctx.save();
      ctx.translate(sx, sy);

      // Height-reactive ground shadow (stays on the floor & shrinks gracefully while airborne!)
      const shScale = Math.max(0.38, 1 - heightAboveFloor / 210);
      ctx.fillStyle = `rgba(0,0,0,${0.38 * shScale})`;
      ctx.beginPath();
      ctx.ellipse(0, heightAboveFloor + 2, 22 * scale * 1.95 * shScale, 6 * scale * 1.6 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic speed streaks behind boosted / fast-running players
      if (boosted) {
        ctx.drawImage(glowCyan, -54, -84, 108, 108);
        ctx.strokeStyle = 'rgba(125,211,252,0.7)';
        ctx.lineWidth = 2.4;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(-24 - Math.sin(animTime * 6 + k) * 6, -34 + k * 14);
          ctx.lineTo(-56 - Math.cos(animTime * 8 + k) * 10, -34 + k * 14);
          ctx.stroke();
        }
      }

      // Expressive fluid secondary motion: rhythmic stride bob, forward sprint lean & fast low slide ("resbalón")!
      const isRunning = pose === 'walk';
      const isSliding = pose === 'crouch' || crouchAmount > 0.25;
      const bobY = isRunning ? -Math.abs(Math.sin(animTime * 2.25)) * 6.5 : pose === 'idle' ? Math.sin(animTime * 2.6) * 1.8 : 0;
      const leanAngle =
        pose === 'walk'
          ? (boosted ? 0.16 : 0.095) + Math.sin(animTime * 4.5) * 0.025
          : pose === 'jump'
            ? -0.09
            : pose === 'crouch'
              ? -0.46 // Dramatic low baseball-style slide leaning back while gliding forward!
              : pose === 'hurt'
                ? -0.18
                : 0;
      const cSx = 1 + crouchAmount * 0.28;
      const cSy = 1 - crouchAmount * 0.24;
      const slideDropY = crouchAmount * 10;

      // Crisp speed/friction streaks kicking backward off the ground during a slide
      if (isSliding) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253,224,71,0.78)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -4);
        ctx.lineTo(-48 - Math.sin(animTime * 18) * 8, -4);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.68)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -12);
        ctx.lineTo(-36 - Math.cos(animTime * 20) * 6, -12);
        ctx.stroke();
        ctx.restore();
      }

      if (invulnBlink) ctx.globalAlpha = 0.58;
      ctx.save();
      ctx.translate(0, bobY + slideDropY);
      ctx.rotate(leanAngle * facing);
      ctx.scale(scale * cSx, scale * cSy);
      drawFighterSprite32(
        ctx,
        character,
        pose,
        0,
        animTime * 1.15,
        facing,
        false,
        hurtFlash,
        boosted,
        boosted ? 0.55 : 0
      );
      ctx.restore();
      ctx.globalAlpha = 1;

      // Expressive panic sweat drops when Mom gets dangerously close!
      if (panic) {
        const dropOff = (animTime * 18) % 14;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(-18, -76 * scale - 14 + dropOff, 3.2, 0, Math.PI * 2);
        ctx.arc(16, -80 * scale - 10 + ((dropOff + 7) % 14), 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating name pill
      const tagY = -(pose === 'crouch' ? 128 : 196) * scale - 10 + bobY * 0.5 + slideDropY * 0.4;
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

    const drawSqueakyDogToy = (sx: number, sy: number, scale = 1, time = 0) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale, scale);
      const bob = Math.sin(time * 5.2) * 3;
      ctx.drawImage(glowGold, -52, -48 + bob, 104, 104);
      ctx.translate(0, bob);
      // Giant bright red/yellow rubber squeaky dog bone toy!
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 3;
      // Left & right bone knobs
      [
        [-22, -8],
        [-22, 8],
        [22, -8],
        [22, 8],
      ].forEach(([kx, ky]) => {
        ctx.beginPath();
        ctx.arc(kx, ky, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      // Center shaft
      drawRoundedRect(-24, -9, 48, 18, 7, '#ef4444', '#7f1d1d', 3);
      // Bright yellow squeaker band & glossy highlight
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-7, -9, 14, 18);
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.lineTo(14, -4);
      ctx.stroke();
      ctx.restore();
    };

    const drawCleanPuppy = (
      sx: number,
      sy: number,
      heightPx: number,
      time: number,
      hopAmt = 0,
      walkPhase = 0,
      happyAmount = 0,
      showLabel = true
    ) => {
      ctx.save();
      const trotFreq = walkPhase > 0 ? walkPhase : time;
      const bounceY = Math.abs(Math.sin(trotFreq * (happyAmount > 0.5 ? 8.2 : 6.5))) * -hopAmt;
      const waddle = Math.sin(trotFreq * (happyAmount > 0.5 ? 8.5 : 6.5)) * (happyAmount > 0.5 ? 0.068 : 0.048);
      const squashWave = Math.cos(trotFreq * (happyAmount > 0.5 ? 16.4 : 13.0));
      const pSx = 1 + squashWave * (hopAmt > 8 ? 0.075 : 0.032);
      const pSy = 1 - squashWave * (hopAmt > 8 ? 0.075 : 0.032);

      ctx.translate(sx, sy);

      // Dynamic ground shadow shrinking naturally when Algodón hops!
      const shScale = Math.max(0.55, 1 + bounceY / 95);
      ctx.fillStyle = `rgba(0,0,0,${0.34 * shScale})`;
      ctx.beginPath();
      ctx.ellipse(0, 4, heightPx * 0.34 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Happy radiating joy rings around Algodón when cheering Mom up!
      if (happyAmount > 0.1) {
        for (let r = 0; r < 2; r++) {
          const wave = (time * 1.4 + r * 0.5) % 1;
          ctx.save();
          ctx.strokeStyle = r === 0 ? '#f472b6' : '#fde047';
          ctx.globalAlpha = (1 - wave) * happyAmount * 0.55;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(0, -heightPx * 0.48, heightPx * (0.34 + wave * 0.48), heightPx * (0.28 + wave * 0.38), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(0, bounceY);
      ctx.rotate(waddle);
      ctx.scale(pSx, pSy);
      // Soft glowing halo
      ctx.drawImage(happyAmount > 0.3 ? glowGold : glowPink, -heightPx * 0.58, -heightPx * 1.02, heightPx * 1.16, heightPx * 1.12);
      if (puppyLoaded) {
        const aspect = (puppyImg.naturalWidth || 4) / (puppyImg.naturalHeight || 5);
        const pw = heightPx * aspect;
        ctx.drawImage(puppyImg, -pw / 2, -heightPx, pw, heightPx);
      } else {
        // Fallback cute white silhouette only while loading
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, -heightPx * 0.45, heightPx * 0.25, heightPx * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Floating cheerful sparkles, music notes & tiny hearts when Algodón is happy!
      if (happyAmount > 0.2) {
        const icons = ['❤', '✨', '♪', '💕'];
        for (let i = 0; i < 4; i++) {
          const ang = time * 2.8 + (i * Math.PI) / 2;
          const ox = Math.cos(ang) * (heightPx * 0.42);
          const oy = -heightPx * 0.72 + Math.sin(ang * 1.4) * 14 - Math.abs(Math.sin(time * 4 + i)) * 8;
          ctx.save();
          ctx.globalAlpha = happyAmount * (0.7 + 0.3 * Math.sin(time * 7 + i));
          ctx.font = `${12 + (i % 2) * 4}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = RAINBOW_COLORS[(i * 2 + Math.floor(time * 3)) % RAINBOW_COLORS.length];
          ctx.fillText(icons[i], ox, oy);
          ctx.restore();
        }
      }

      // Cute floating name badge: "🐾 Algodón"
      if (showLabel) {
        const badgeY = -heightPx - 14 + bounceY * 0.5;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        const bw = 78;
        drawRoundedRect(-bw / 2, badgeY - 12, bw, 18, 7, 'rgba(255,241,242,0.94)', '#f472b6', 2);
        ctx.fillStyle = '#831843';
        ctx.fillText('🐾 Algodón', 0, badgeY + 1);
      }

      ctx.restore();
    };

    const renderEnding = (w: number, h: number, time: number) => {
      const cfg = propsRef.current;
      if (!endSoundPlayed) {
        endSoundPlayed = true;
        if (dogToyPicked) {
          sound.dogToySqueak(!mutedRef.current, cfg.volume);
          setTimeout(() => sound.endingSweet(!mutedRef.current, cfg.volume), 1400);
        } else {
          sound.endingSweet(!mutedRef.current, cfg.volume);
        }
      }
      const floorY = h * 0.74;
      // Stage timings:
      // 0.0 -> 0.32: Algodón trots/bounces happily in toward the squeaky toy & sits upright on 2 legs!
      // 0.26 -> 0.70: Mom gradually transforms from Nahual back to her calm normal self!
      // 0.58 -> 1.00: Player hands her the drawing, hearts explode, complete calm!
      const puppyIn = Math.min(1, endingTimer / 1.45);
      const transformT = Math.max(0, Math.min(1, (endingTimer - 1.2) / 2.2));
      const drawT = Math.max(0, Math.min(1, (endingTimer - 2.9) / 1.2));

      // Sky gently shifts from mystical Nahual violet -> warm glowing rose-amber home calm!
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (transformT < 0.5) {
        bg.addColorStop(0, '#1d0d33');
        bg.addColorStop(1, '#3b1940');
      } else {
        bg.addColorStop(0, '#1b1d36');
        bg.addColorStop(1, '#47213c');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Warm cozy wooden floor
      ctx.fillStyle = '#3b261b';
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = '#6f4c36';
      ctx.fillRect(0, floorY - 4, w, 5);

      ctx.drawImage(glowPink, w * 0.5 - 240, floorY - 260, 480, 320);

      // Player standing proudly on left
      drawPlayableKid(w * 0.28, floorY, cfg.p1Character, 'victory', 0.84, time, 1, cfg.playerName, false, false, false);

      // Squeaky dog toy resting on floor near Algodón
      drawSqueakyDogToy(w * 0.43, floorY - 12, 0.92, time);

      // Algodón walking/trotting in cheerfully & kicking up tiny paw dust puffs before posing upright happily!
      const easePup = 1 - Math.pow(1 - puppyIn, 2.2);
      const puppyX = w * 0.52 + (1 - easePup) * (w * 0.28);
      const isWalking = puppyIn < 0.96;
      const hopAmt = isWalking ? 22 : 10 + Math.sin(time * 5) * 3;
      const happyAmt = isWalking ? 0.35 : Math.min(1, 0.6 + (endingTimer - 1.4) * 0.4);
      if (isWalking && Math.random() < 0.45) {
        spawnParticles(puppyX + 20, floorY - 6, 1, '#f8fafc', 'dust', 38);
      }
      drawCleanPuppy(puppyX, floorY, 138, time, hopAmt, endingTimer * (isWalking ? 1.8 : 1.1), happyAmt, true);

      // Mom gradually transforming back from Nahual -> Normal calm Mom!
      const momX = w * 0.72;

      // Cheerful stream of sparkling hearts floating directly from Algodón -> Mom to cheer her up!
      if (!isWalking) {
        for (let hi = 0; hi < 5; hi++) {
          const arcT = (time * 0.72 + hi * 0.2) % 1;
          const hx = puppyX + (momX - puppyX) * arcT;
          const hy = floorY - 94 - Math.sin(arcT * Math.PI) * 58;
          ctx.save();
          ctx.globalAlpha = Math.sin(arcT * Math.PI) * 0.95;
          ctx.font = `${15 + (hi % 2) * 5}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = RAINBOW_COLORS[(hi * 2 + Math.floor(time * 4)) % RAINBOW_COLORS.length];
          ctx.fillText(hi % 2 === 0 ? '❤' : '✨', hx, hy);
          ctx.restore();
        }
      }

      if (transformT < 0.98) {
        const nAlpha = Math.max(0, 1 - transformT * 1.15);
        ctx.save();
        ctx.globalAlpha = nAlpha;
        ctx.translate(momX, floorY);
        const pulseN = 1 - transformT * 0.24 + Math.sin(time * 22) * 0.03;
        ctx.scale(-pulseN, pulseN);
        ctx.drawImage(glowCyan, -110, -210, 220, 220);
        // Fading Nahual spirit silhouette with glowing eyes & glasses
        ctx.fillStyle = '#140c24';
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        drawRoundedRect(-38, -130, 76, 86, 18, '#140c24', '#a855f7', 3);
        ctx.beginPath();
        ctx.arc(4, -150, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(-8, -154, 6, 0, Math.PI * 2);
        ctx.arc(16, -154, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Swirling rainbow hearts rings dissolving the Nahual transformation!
        ctx.save();
        ctx.translate(momX, floorY - 96);
        const fadeWave = Math.sin(transformT * Math.PI);
        RAINBOW_COLORS.forEach((col, ri) => {
          const ringR = 36 + ri * 15 + Math.sin(time * 9 + ri * 0.7) * 7;
          ctx.strokeStyle = col;
          ctx.globalAlpha = Math.max(0, fadeWave * 0.62);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, ringR, time * 1.4 + ri * 0.5, time * 1.4 + ri * 0.5 + Math.PI * 1.35);
          ctx.stroke();

          // Orbiting rainbow hearts around Mom!
          const ang = time * (2.1 - ri * 0.14) + (ri * Math.PI * 2) / RAINBOW_COLORS.length;
          const hx = Math.cos(ang) * ringR;
          const hy = Math.sin(ang) * ringR * 0.78;
          ctx.globalAlpha = Math.max(0, fadeWave * 0.96);
          ctx.fillStyle = col;
          ctx.font = `${18 + (ri % 3) * 4}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('❤', hx, hy);
        });
        ctx.restore();
      }

      if (transformT > 0.12) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (transformT - 0.12) / 0.65);
        const calmAngry = Math.max(0, 0.72 * (1 - transformT) * (1 - drawT * 0.9));
        drawMom(momX, floorY, 1.48, calmAngry, 0, false, -1, time);
        ctx.restore();
      }

      // Drawing/letter floating smoothly from player to Mom once Algodón starts calming her!
      if (drawT > 0.01) {
        const dx = w * 0.35 + (w * 0.25) * drawT;
        const dy = floorY - 82 - Math.sin(drawT * Math.PI) * 42;
        drawDrawingProp(dx, dy, 1.05 + drawT * 0.2);

        // Burst of extra concentric rainbow hearts radiating from Mom & the letter!
        ctx.save();
        ctx.translate(momX, floorY - 96);
        const heartCount = 14;
        for (let i = 0; i < heartCount; i++) {
          const col = RAINBOW_COLORS[i % RAINBOW_COLORS.length];
          const phaseA = time * 1.9 + (i * Math.PI * 2) / heartCount;
          const rad = 52 + drawT * 64 + Math.sin(time * 5 + i) * 10;
          ctx.globalAlpha = Math.min(0.95, drawT * 1.35) * (0.65 + 0.35 * Math.sin(time * 6 + i));
          ctx.fillStyle = col;
          ctx.font = `${16 + (i % 3) * 5}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('❤', Math.cos(phaseA) * rad, Math.sin(phaseA) * rad * 0.75);
        }
        ctx.restore();
      }

      // Dense rising rainbow heart particles filling the air as Mom loses her transformation!
      const spawnChance = transformT > 0 ? 0.68 : 0.24;
      if (Math.random() < spawnChance) {
        const rc = RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
        spawnParticles(
          momX + (Math.random() - 0.5) * 260 - 40,
          floorY - 68 - Math.random() * 50,
          transformT > 0 ? 2 : 1,
          rc,
          'heart',
          56
        );
      }
      particles.forEach((pt) => {
        ctx.save();
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (pt.kind === 'dust') {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * (0.6 + 0.4 * alpha), 0, Math.PI * 2);
          ctx.fill();
        } else if (transformT > 0.04 || pt.kind === 'heart') {
          ctx.shadowColor = pt.color;
          ctx.shadowBlur = 10;
          ctx.fillStyle = pt.color;
          ctx.font = `${pt.size + 10}px sans-serif`;
          ctx.fillText('❤', pt.x, pt.y);
        } else {
          ctx.fillStyle = pt.color;
          ctx.font = `${pt.size + 6}px sans-serif`;
          ctx.fillText('✨', pt.x, pt.y);
        }
        ctx.restore();
      });

      const msg =
        endingTimer < 1.45
          ? '🦴 ¡Sonó el juguete! ¡Mira cómo viene corriendo Algodón!'
          : endingTimer < 3.0
            ? '🐶🌈 ¡Algodón y corazones de arcoíris quitan la transformación!'
            : '💌🌈 ¡Algodón y tu carta hicieron sonreír a mamá!';
      const cardW = Math.min(w - 24, 520);
      drawRoundedRect(w / 2 - cardW / 2, h * 0.81, cardW, 46, 12, 'rgba(15,23,42,0.88)', '#f472b6');
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(msg, w / 2, h * 0.81 + 29);
    };

    const renderWorld = (w: number, h: number, time: number) => {
      const cfg = propsRef.current;
      const nowMsView = Date.now();
      const activeRemotes = Object.values(remotePeersRef.current)
        .filter((rp) => nowMsView - rp.updatedAt < 5500)
        .sort((a, b) => a.id.localeCompare(b.id))
        .slice(0, 3);
      const isOnlineMulti = cfg.isOnline && activeRemotes.length >= 1;
      const humanSlotCount = isOnlineMulti ? Math.min(4, 1 + activeRemotes.length) : 2;
      const activeBotCountView = isOnlineMulti
        ? Math.min(botCountRef.current, Math.max(0, 4 - humanSlotCount))
        : layoutModeRef.current === 4
          ? 2
          : botCountRef.current;
      const activeSlotCount = Math.min(4, humanSlotCount + activeBotCountView);
      const isFourPlayerView = activeSlotCount >= 3;
      const isMultiView = activeSlotCount >= 2;
      // Zoom camera out by 40% (scale = 1 / 1.4) in 2P / 4P so players can clearly appreciate the wider spacing & 2nd floor!
      const camZoom = isMultiView ? 1 / 1.4 : 1;
      const viewW = w / camZoom;
      const viewH = h / camZoom;
      const leftPad = (viewW - w) * 0.5;
      const worldLeft = -leftPad - 40;
      const worldRight = w + leftPad + 40;
      const worldSpan = worldRight - worldLeft;

      const groundY = h * 0.80;
      // In Phases 2 & 3, smoothly shift the player ~30% further forward on screen so you can clearly appreciate Mom & her Nahual morphs!
      const camX = p.x - w * camLeadLerp;
      const zone = getZoneAt(p.x);
      const bossPhase = getBossPhase(p.x);
      const ceilingY = groundY - 252;
      const upperGroundY = groundY - 266;
      const upperCeilingY = upperGroundY - 220;
      const momPanic = p.x - mom.x < 210;

      // Full-bleed night backdrop behind zoomed camera so no edges ever clip
      ctx.fillStyle = bossPhase === 3 ? '#130824' : bossPhase === 2 ? '#1e0b14' : '#111428';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      if (camZoom < 1) {
        ctx.translate(w * 0.5, groundY);
        ctx.scale(camZoom, camZoom);
        ctx.translate(-w * 0.5, -groundY);
      }

      // Lightweight, high-clarity REPEATING HOUSE ROOM interior background (1st floor)!
      const wallGrad = ctx.createLinearGradient(0, ceilingY, 0, groundY);
      if (bossPhase === 3) {
        wallGrad.addColorStop(0, '#1e1033');
        wallGrad.addColorStop(0.68, '#2d1640');
        wallGrad.addColorStop(1, '#200f2e');
      } else if (bossPhase === 2) {
        wallGrad.addColorStop(0, '#2a1220');
        wallGrad.addColorStop(0.68, '#3b1929');
        wallGrad.addColorStop(1, '#241019');
      } else {
        wallGrad.addColorStop(0, '#1b1d36');
        wallGrad.addColorStop(0.68, '#282643');
        wallGrad.addColorStop(1, '#1d1b30');
      }
      ctx.fillStyle = wallGrad;
      ctx.fillRect(worldLeft, ceilingY - (isFourPlayerView ? 0 : 280), worldSpan, groundY - ceilingY + (isFourPlayerView ? 0 : 280));

      // Soft vertical wallpaper stripes (fast repeating pattern)
      const stripeShift = -((camX * 0.45) % 44 + 44) % 44;
      ctx.fillStyle = 'rgba(255,244,225,0.035)';
      for (let sx = Math.floor(worldLeft / 44) * 44 + stripeShift; sx < worldRight; sx += 44) {
        ctx.fillRect(sx, ceilingY, 18, groundY - ceilingY);
      }

      // Cozy lower wainscoting wood paneling
      const wainscotY = groundY - 78;
      ctx.fillStyle = bossPhase === 3 ? '#1a0c26' : bossPhase === 2 ? '#29121a' : '#231c2e';
      ctx.fillRect(worldLeft, wainscotY, worldSpan, 78);
      ctx.fillStyle = '#5c4133';
      ctx.fillRect(worldLeft, wainscotY - 3, worldSpan, 5);

      // Repeating room modules (Window + Curtain | Framed Art | Cozy Bookshelf | Wall Clock)
      const roomTileW = 480;
      const roomStart = Math.floor((camX * 0.45 + worldLeft - roomTileW) / roomTileW) * roomTileW;
      const roomEnd = camX * 0.45 + worldRight + roomTileW;
      for (let rx = roomStart; rx <= roomEnd; rx += roomTileW) {
        const sx = rx - camX * 0.45;
        // 1. Cozy bedroom window showing night sky & moon glow
        const winX = sx + 48;
        const winY = ceilingY + 32;
        drawRoundedRect(winX - 5, winY - 5, 118, 96, 6, '#3f2e24', '#16111c', 2);
        const wSky = ctx.createLinearGradient(winX, winY, winX, winY + 86);
        wSky.addColorStop(0, bossPhase === 3 ? '#2c0b3a' : bossPhase === 2 ? '#3d0e22' : '#0f172a');
        wSky.addColorStop(1, bossPhase === 3 ? '#581c57' : bossPhase === 2 ? '#7c2d12' : '#1e3a5f');
        ctx.fillStyle = wSky;
        ctx.fillRect(winX, winY, 108, 86);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(winX + 18, winY + 14, 2, 2);
        ctx.fillRect(winX + 82, winY + 22, 2.5, 2.5);
        ctx.fillRect(winX + 46, winY + 30, 2, 2);
        ctx.fillStyle = bossPhase === 3 ? '#fca5a5' : bossPhase === 2 ? '#fde68a' : '#f1f5f9';
        ctx.beginPath();
        ctx.arc(winX + 76, winY + 22, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f2e24';
        ctx.fillRect(winX + 52, winY, 4, 86);
        ctx.fillRect(winX, winY + 42, 108, 4);
        ctx.fillStyle = bossPhase === 3 ? '#4c1d4b' : bossPhase === 2 ? '#5f1d28' : '#3d335c';
        ctx.fillRect(winX - 8, winY - 4, 18, 98);
        ctx.fillRect(winX + 98, winY - 4, 18, 98);

        // 2. Framed family/star picture on wall
        const picX = sx + 220;
        const picY = ceilingY + 46;
        drawRoundedRect(picX, picY, 64, 52, 4, '#6b472b', '#1b120c', 2);
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(picX + 6, picY + 6, 52, 40);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(picX + 20, picY + 20, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(picX + 6, picY + 46);
        ctx.lineTo(picX + 28, picY + 24);
        ctx.lineTo(picX + 46, picY + 46);
        ctx.fill();

        // 3. Wooden bookshelf (low-contrast background decor)
        const shX = sx + 332;
        const shY = groundY - 148;
        drawRoundedRect(shX, shY, 84, 72, 4, '#3d281f', '#18100d', 2);
        ctx.fillStyle = '#56392a';
        ctx.fillRect(shX + 4, shY + 24, 76, 5);
        ctx.fillRect(shX + 4, shY + 48, 76, 5);
        const bookCols = ['#7f1d1d', '#1e3a8a', '#14532d', '#713f12', '#581c87'];
        for (let b = 0; b < 5; b++) {
          ctx.fillStyle = bookCols[b];
          ctx.fillRect(shX + 10 + b * 12, shY + 8, 9, 16);
          ctx.fillRect(shX + 12 + b * 12, shY + 32, 9, 16);
        }

        // 4. Soft wall clock above bookshelf
        const clX = sx + 374;
        const clY = ceilingY + 48;
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#4a3122';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(clX, clY, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(clX, clY);
        ctx.lineTo(clX + Math.sin(time * 0.8) * 9, clY - Math.cos(time * 0.8) * 9);
        ctx.moveTo(clX, clY);
        ctx.lineTo(clX + 7, clY + 2);
        ctx.stroke();

        ctx.drawImage(bossPhase === 3 ? glowCyan : glowWarm, sx + 120, ceilingY - 20, 220, 140);
      }

      // 2ND FLOOR SIDE-VIEW CUTAWAY for 4-player multiplayer!
      if (isFourPlayerView) {
        const upGrad = ctx.createLinearGradient(0, upperCeilingY, 0, upperGroundY);
        upGrad.addColorStop(0, bossPhase === 3 ? '#1a0c2e' : bossPhase === 2 ? '#24101c' : '#181c36');
        upGrad.addColorStop(1, bossPhase === 3 ? '#2c1747' : bossPhase === 2 ? '#361626' : '#242342');
        ctx.fillStyle = upGrad;
        ctx.fillRect(worldLeft, upperCeilingY, worldSpan, upperGroundY - upperCeilingY);

        // Starry night attic sky band above the 2nd floor roof!
        ctx.fillStyle = '#090d1f';
        ctx.fillRect(worldLeft, upperCeilingY - Math.max(240, viewH), worldSpan, Math.max(240, viewH));
        // Cozy diagonal roof eaves / shingles beam
        ctx.fillStyle = '#3b241c';
        ctx.fillRect(worldLeft, upperCeilingY - 12, worldSpan, 16);
        ctx.fillStyle = '#6f4c36';
        ctx.fillRect(worldLeft, upperCeilingY + 2, worldSpan, 4);

        // Upstairs windows & warm hanging sconces (parallax side-view)
        for (let rx = roomStart; rx <= roomEnd; rx += roomTileW) {
          const sx = rx - camX * 0.45 + 90;
          drawRoundedRect(sx, upperCeilingY + 28, 92, 74, 6, '#3b271e', '#140e1a', 2);
          ctx.fillStyle = bossPhase === 3 ? '#3b0764' : '#172554';
          ctx.fillRect(sx + 5, upperCeilingY + 33, 82, 64);
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(sx + 64, upperCeilingY + 52, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#3b271e';
          ctx.fillRect(sx + 44, upperCeilingY + 33, 3, 64);
          ctx.fillRect(sx + 5, upperCeilingY + 63, 82, 3);
          ctx.drawImage(bossPhase === 3 ? glowCyan : glowWarm, sx + 140, upperCeilingY + 8, 180, 120);
        }

        // Cross-section wooden floor slab separating 2° PISO & 1° PISO (thick cutaway beam!)
        ctx.fillStyle = '#4a3022';
        ctx.fillRect(worldLeft, upperGroundY, worldSpan, 14);
        ctx.fillStyle = '#6f4c36';
        ctx.fillRect(worldLeft, upperGroundY - 3, worldSpan, 4);
        ctx.fillStyle = '#241711';
        ctx.fillRect(worldLeft, upperGroundY + 12, worldSpan, 4);
        // Subtle floor joists along cutaway
        const joistShift = -((camX) % 64 + 64) % 64;
        ctx.fillStyle = '#2f1d14';
        for (let jx = Math.floor(worldLeft / 64) * 64 + joistShift; jx < worldRight; jx += 64) {
          ctx.fillRect(jx, upperGroundY + 3, 12, 8);
        }

        // Clean floor labels on left edge of cutaway
        drawRoundedRect(worldLeft + 52, upperCeilingY + 18, 72, 20, 6, 'rgba(15,23,42,0.78)', '#7dd3fc', 1.6);
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('2° PISO', worldLeft + 88, upperCeilingY + 32);
        drawRoundedRect(worldLeft + 52, ceilingY + 16, 72, 20, 6, 'rgba(15,23,42,0.78)', '#fde047', 1.6);
        ctx.fillStyle = '#fde047';
        ctx.fillText('1° PISO', worldLeft + 88, ceilingY + 30);
      } else {
        // Ceiling molding beam for single-floor view
        ctx.fillStyle = '#1b1210';
        ctx.fillRect(worldLeft, ceilingY - Math.max(260, viewH), worldSpan, Math.max(260, viewH));
        ctx.fillStyle = '#5c4133';
        ctx.fillRect(worldLeft, ceilingY - 6, worldSpan, 10);
        ctx.fillStyle = '#2d1f1a';
        ctx.fillRect(worldLeft, ceilingY + 4, worldSpan, 4);
      }

      // Rich warm wooden plank floor (1st floor)
      ctx.fillStyle = '#3b261b';
      ctx.fillRect(worldLeft, groundY, worldSpan, h - groundY + 280);
      ctx.fillStyle = '#281911';
      ctx.fillRect(worldLeft, groundY + 26, worldSpan, 3);
      ctx.fillRect(worldLeft, groundY + 56, worldSpan, 3);
      const plankShift = -((camX) % 92 + 92) % 92;
      ctx.fillStyle = '#4e3324';
      for (let gx = Math.floor(worldLeft / 92) * 92 + plankShift; gx < worldRight + 92; gx += 92) {
        ctx.fillRect(gx, groundY + 2, 3, 24);
        ctx.fillRect(gx + 46, groundY + 29, 3, 27);
      }
      ctx.fillStyle = '#6f4c36';
      ctx.fillRect(worldLeft, groundY - 4, worldSpan, 5);
      void zone;

      // Rich, instantly recognizable 2D household obstacle renderer WITH DAMAGE/BROKEN STATES!
      const drawObstacleShape = (
        kind: string,
        ox: number,
        oy: number,
        ow: number,
        oh: number,
        label: string,
        col: string,
        acc: string,
        broken = false,
        breakAge = 0
      ) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const isHanging =
          kind === 'hanging_lamp' || kind === 'hanging_pot' || kind === 'christmas_ornament';
        // Connect overhead obstacles cleanly up to the ceiling beam with gentle sway animation!
        if (isHanging && oy > ceilingY - 2) {
          const cordTop = ceilingY - oy;
          const sway = broken
            ? Math.sin(time * 9 + ox * 0.1) * Math.max(2, 16 - breakAge * 6)
            : Math.sin(time * 2.2 + (ox + camX) * 0.03) * 3.5;
          ctx.strokeStyle = kind === 'christmas_ornament' ? '#fde047' : '#cbd5e1';
          ctx.lineWidth = kind === 'hanging_pot' ? 2.6 : 2.2;
          ctx.beginPath();
          ctx.moveTo(ow / 2, cordTop);
          ctx.lineTo(ow / 2 + sway, 4);
          ctx.stroke();
          if (sway !== 0) ctx.translate(sway, 0);
          // Warm volumetric light cone under unbroken hanging lamps!
          if (kind === 'hanging_lamp' && !broken) {
            const coneGrad = ctx.createLinearGradient(ow / 2, oh - 4, ow / 2, oh + 135);
            coneGrad.addColorStop(0, 'rgba(253,224,71,0.22)');
            coneGrad.addColorStop(1, 'rgba(253,224,71,0)');
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(ow / 2 - 14, oh - 6);
            ctx.lineTo(ow / 2 + 14, oh - 6);
            ctx.lineTo(ow / 2 + 54, oh + 135);
            ctx.lineTo(ow / 2 - 54, oh + 135);
            ctx.closePath();
            ctx.fill();
          }
        }

        switch (kind) {
          case 'chair': {
            if (broken) {
              // Toppled cracked wooden chair with cushion popped loose!
              ctx.save();
              ctx.translate(ow / 2, oh - 6);
              ctx.rotate(-1.22);
              ctx.fillStyle = '#73411e';
              ctx.strokeStyle = '#1e120a';
              ctx.lineWidth = 2;
              ctx.fillRect(-16, -26, 7, 36);
              ctx.strokeRect(-16, -26, 7, 36);
              ctx.fillStyle = '#a0602e';
              ctx.fillRect(-18, -26, 20, 9);
              ctx.strokeRect(-18, -26, 20, 9);
              drawRoundedRect(-18, -6, 38, 9, 3, '#c68346', '#1e120a', 2);
              ctx.fillStyle = '#d6a46f';
              ctx.fillRect(10, -20, 12, 4);
              ctx.restore();
              drawRoundedRect(ow - 22, oh - 10, 26, 8, 3, '#dc2626', '#7f1d1d', 1.4);
            } else {
              // Clear classic wooden chair with red seat cushion
              ctx.fillStyle = '#5c3317';
              ctx.strokeStyle = '#1e120a';
              ctx.lineWidth = 2;
              ctx.fillRect(4, 0, 8, oh);
              ctx.strokeRect(4, 0, 8, oh);
              ctx.fillRect(ow - 12, oh * 0.5, 8, oh * 0.5);
              ctx.strokeRect(ow - 12, oh * 0.5, 8, oh * 0.5);
              ctx.fillStyle = '#b4692f';
              ctx.fillRect(3, 2, 18, 11);
              ctx.strokeRect(3, 2, 18, 11);
              ctx.fillRect(4, 16, 15, 9);
              ctx.strokeRect(4, 16, 15, 9);
              drawRoundedRect(2, oh * 0.46, ow - 4, 10, 3, '#d48d4e', '#1e120a', 2);
              drawRoundedRect(5, oh * 0.39, ow - 10, 8, 3, '#ef4444', '#7f1d1d', 1.6);
              ctx.fillStyle = '#73411e';
              ctx.fillRect(8, oh * 0.78, ow - 18, 5);
            }
            break;
          }
          case 'bed': {
            if (broken) {
              // Collapsed bed frame with popped springs & slanted pillow!
              drawRoundedRect(2, oh - 14, ow - 4, 12, 3, '#5c3317', '#1e120a', 2);
              ctx.save();
              ctx.translate(8, oh - 12);
              ctx.rotate(-0.45);
              drawRoundedRect(-5, -26, 10, 28, 3, '#7c4520', '#1e120a', 2);
              ctx.restore();
              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 2.4;
              [26, 42, 58].forEach((sx) => {
                ctx.beginPath();
                ctx.moveTo(sx, oh - 14);
                ctx.lineTo(sx - 5, oh - 22);
                ctx.lineTo(sx + 5, oh - 28);
                ctx.lineTo(sx, oh - 34);
                ctx.stroke();
              });
              drawRoundedRect(22, oh - 18, ow - 30, 12, 4, '#2563eb', '#1e3a8a', 1.6);
              ctx.save();
              ctx.translate(ow - 14, oh - 22);
              ctx.rotate(0.5);
              drawRoundedRect(-12, -6, 22, 11, 5, '#f8fafc', '#94a3b8', 1.6);
              ctx.restore();
            } else {
              // Cozy unmistakable wooden bed with headboard, fluffy pillow & blue blanket!
              ctx.fillStyle = '#5c3317';
              ctx.strokeStyle = '#1e120a';
              ctx.lineWidth = 2;
              drawRoundedRect(0, 0, 12, oh, 4, '#7c4520', '#1e120a', 2);
              drawRoundedRect(ow - 10, oh * 0.42, 10, oh * 0.58, 3, '#7c4520', '#1e120a', 2);
              drawRoundedRect(8, oh * 0.68, ow - 14, 10, 2, '#9a5b2c', '#1e120a', 1.8);
              drawRoundedRect(10, oh * 0.42, ow - 18, 16, 4, '#f8fafc', '#475569', 1.8);
              drawRoundedRect(11, oh * 0.25, 22, 12, 6, '#e0f2fe', '#38bdf8', 1.6);
              drawRoundedRect(30, oh * 0.38, ow - 38, 22, 5, '#2563eb', '#1e3a8a', 2);
              ctx.fillStyle = '#93c5fd';
              ctx.fillRect(32, oh * 0.42, 8, 18);
            }
            break;
          }
          case 'plant_pot': {
            if (broken) {
              // Shattered terracotta pot shards, spilled soil mound & wilted snapped stems!
              ctx.fillStyle = '#3f2718';
              ctx.beginPath();
              ctx.ellipse(ow / 2, oh - 4, ow * 0.52, 8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ea580c';
              ctx.strokeStyle = '#431407';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(4, oh - 4);
              ctx.lineTo(14, oh - 16);
              ctx.lineTo(24, oh - 4);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(ow - 22, oh - 3);
              ctx.lineTo(ow - 10, oh - 18);
              ctx.lineTo(ow - 2, oh - 4);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#15803d';
              ctx.beginPath();
              ctx.ellipse(ow * 0.42, oh - 10, 9, 4, -0.3, 0, Math.PI * 2);
              ctx.ellipse(ow * 0.65, oh - 8, 8, 3.5, 0.4, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Classic bright terracotta flower pot with lush green leaves & flower!
              ctx.fillStyle = '#16a34a';
              ctx.strokeStyle = '#052e16';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.ellipse(ow / 2 - 10, 14, 11, 6, -0.5, 0, Math.PI * 2);
              ctx.ellipse(ow / 2 + 10, 14, 11, 6, 0.5, 0, Math.PI * 2);
              ctx.ellipse(ow / 2, 10, 8, 12, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(ow / 2, 9, 5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ea580c';
              ctx.strokeStyle = '#431407';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(8, 25);
              ctx.lineTo(ow - 8, 25);
              ctx.lineTo(ow - 12, oh);
              ctx.lineTo(12, oh);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              drawRoundedRect(4, 21, ow - 8, 9, 3, '#f97316', '#431407', 2);
            }
            break;
          }
          case 'toy': {
            if (broken) {
              // Scattered broken toy truck & spilled ABC blocks!
              ctx.save();
              ctx.translate(18, oh - 10);
              ctx.rotate(-0.42);
              drawRoundedRect(-14, -10, 26, 12, 3, '#eab308', '#713f12', 1.6);
              ctx.restore();
              drawRoundedRect(ow - 22, oh - 15, 16, 15, 2, '#ec4899', '#831843', 1.5);
              drawRoundedRect(ow - 38, oh - 12, 14, 12, 2, '#3b82f6', '#1e3a8a', 1.5);
              ctx.fillStyle = '#1e293b';
              ctx.beginPath();
              ctx.arc(8, oh - 4, 5, 0, Math.PI * 2);
              ctx.arc(ow - 4, oh - 4, 5, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Colorful toy truck + stacked ABC blocks!
              drawRoundedRect(4, oh - 22, ow - 14, 16, 4, '#facc15', '#713f12', 2);
              drawRoundedRect(ow - 22, oh - 30, 18, 16, 4, '#ef4444', '#7f1d1d', 2);
              drawRoundedRect(ow - 18, oh - 26, 10, 7, 2, '#bae6fd', '#0284c7', 1);
              drawRoundedRect(8, oh - 36, 15, 15, 3, '#ec4899', '#831843', 1.8);
              drawRoundedRect(23, oh - 34, 14, 14, 3, '#3b82f6', '#1e3a8a', 1.8);
              ctx.fillStyle = '#ffffff';
              ctx.font = 'bold 9px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('A', 15.5, oh - 25);
              ctx.fillText('B', 30, oh - 24);
              [14, ow - 16].forEach((wx) => {
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.arc(wx, oh - 6, 7, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#e2e8f0';
                ctx.beginPath();
                ctx.arc(wx, oh - 6, 2.5, 0, Math.PI * 2);
                ctx.fill();
              });
            }
            break;
          }
          case 'hanging_lamp': {
            if (broken) {
              // TURNED OFF & EXPLODED LAMP: blackened scorched shade, shattered bulb, electric sparks & flash!
              if (breakAge < 0.35) {
                ctx.drawImage(glowGold, ow / 2 - 64, oh / 2 - 54, 128, 128);
              }
              ctx.save();
              ctx.translate(ow / 2, 10);
              ctx.rotate(0.42);
              ctx.fillStyle = '#1f2937';
              ctx.strokeStyle = '#09090b';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(-10, 0);
              ctx.lineTo(10, 0);
              ctx.lineTo(24, 20);
              ctx.lineTo(-22, 16);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.strokeStyle = '#94a3b8';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(-4, 18);
              ctx.lineTo(-2, 24);
              ctx.lineTo(2, 19);
              ctx.lineTo(5, 25);
              ctx.stroke();
              ctx.restore();
              if (Math.sin(time * 28 + ox) > 0.65) {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(ow / 2, 22);
                ctx.lineTo(ow / 2 - 8, 30);
                ctx.lineTo(ow / 2 + 5, 36);
                ctx.stroke();
              }
            } else {
              // BRIGHT LIT HANGING LAMP casting warm golden cone below!
              ctx.drawImage(glowGold, ow / 2 - 58, -14, 116, 116);
              ctx.fillStyle = 'rgba(254,240,138,0.16)';
              ctx.beginPath();
              ctx.moveTo(8, 28);
              ctx.lineTo(ow - 8, 28);
              ctx.lineTo(ow + 26, oh + 66);
              ctx.lineTo(-26, oh + 66);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#f59e0b';
              ctx.strokeStyle = '#451a03';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(ow / 2 - 10, 4);
              ctx.lineTo(ow / 2 + 10, 4);
              ctx.lineTo(ow - 2, 28);
              ctx.lineTo(2, 28);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fffbeb';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(ow / 2, 31, 9, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            break;
          }
          case 'hanging_pot': {
            if (broken) {
              // Broken hanging pot: dangling frayed macrame ropes & snapped vine!
              ctx.strokeStyle = '#d6b180';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(ow / 2, 4);
              ctx.lineTo(ow / 2 - 14, 24);
              ctx.moveTo(ow / 2, 4);
              ctx.lineTo(ow / 2 + 12, 28);
              ctx.stroke();
              ctx.fillStyle = '#c2410c';
              ctx.strokeStyle = '#431407';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(10, 22);
              ctx.lineTo(26, 20);
              ctx.lineTo(18, 32);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.strokeStyle = '#15803d';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(ow / 2, 16);
              ctx.quadraticCurveTo(ow / 2 + 6, 30, ow / 2 - 2, 42);
              ctx.stroke();
            } else {
              // Macrame hanging cords holding a lush terracotta hanging planter!
              ctx.strokeStyle = '#fef3c7';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(ow / 2, 2);
              ctx.lineTo(8, 22);
              ctx.moveTo(ow / 2, 2);
              ctx.lineTo(ow - 8, 22);
              ctx.stroke();
              ctx.fillStyle = '#16a34a';
              ctx.strokeStyle = '#052e16';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.ellipse(10, 28, 7, 13, 0.25, 0, Math.PI * 2);
              ctx.ellipse(ow - 10, 28, 7, 13, -0.25, 0, Math.PI * 2);
              ctx.ellipse(ow / 2, 18, 15, 9, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#c2410c';
              ctx.strokeStyle = '#431407';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(6, 21);
              ctx.lineTo(ow - 6, 21);
              ctx.quadraticCurveTo(ow / 2, oh + 2, 6, 21);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            break;
          }
          case 'christmas_ornament': {
            if (broken) {
              // Shattered Christmas bauble & dead unlit garland!
              ctx.strokeStyle = '#14532d';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(2, 10);
              ctx.quadraticCurveTo(ow / 2, 22, ow - 2, 10);
              ctx.stroke();
              ctx.fillStyle = '#9ca3af';
              ctx.fillRect(ow / 2 - 5, 14, 10, 6);
              ctx.strokeStyle = '#7f1d1d';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(ow / 2 - 12, 24);
              ctx.lineTo(ow / 2 - 6, 30);
              ctx.lineTo(ow / 2, 22);
              ctx.lineTo(ow / 2 + 8, 32);
              ctx.stroke();
            } else {
              // Festive green garland with glowing string lights + big red & gold Christmas baubles!
              ctx.strokeStyle = '#15803d';
              ctx.lineWidth = 7;
              ctx.beginPath();
              ctx.moveTo(0, 10);
              ctx.quadraticCurveTo(ow / 2, 18, ow, 10);
              ctx.stroke();
              ['#fde047', '#ef4444', '#38bdf8', '#fde047'].forEach((lc, li) => {
                ctx.fillStyle = lc;
                ctx.beginPath();
                ctx.arc(10 + li * 16, 12 + (li === 1 || li === 2 ? 3 : 0), 3.4, 0, Math.PI * 2);
                ctx.fill();
              });
              ctx.fillStyle = '#eab308';
              ctx.fillRect(ow / 2 - 5, 13, 10, 6);
              ctx.fillStyle = '#dc2626';
              ctx.strokeStyle = '#450a0a';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(ow / 2, 30, 13, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = 'rgba(255,255,255,0.68)';
              ctx.beginPath();
              ctx.arc(ow / 2 - 4, 25, 3.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#facc15';
              ctx.strokeStyle = '#713f12';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(12, 26, 7.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(ow - 12, 26, 7.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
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
        if (sx < worldLeft - 120 || sx > worldRight + 120) continue;
        const sy = groundY - ob.y - ob.h;
        drawObstacleShape(
          ob.kind,
          sx,
          sy,
          ob.w,
          ob.h,
          ob.label,
          ob.color,
          ob.accent,
          ob.broken,
          ob.breakTime
        );
      }

      // Render 2nd floor obstacles in side-view cutaway when 4-player mode is active!
      if (isFourPlayerView) {
        for (let i = 0; i < course.upperObstacles.length; i++) {
          const uo = course.upperObstacles[i];
          const sx = uo.x - camX;
          if (sx < worldLeft - 120 || sx > worldRight + 120) continue;
          const sy = upperGroundY - uo.y - uo.h;
          drawObstacleShape(uo.kind, sx, sy, uo.w * 0.9, uo.h * 0.9, uo.label, uo.color, uo.accent, false, 0);
        }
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

      // Phase 3 special objective: GIANT SQUEAKY DOG TOY + spotless white puppy waiting right ahead!
      if (!dogToyPicked) {
        const toySx = DOG_TOY_X - camX;
        if (toySx > -140 && toySx < w + 260) {
          drawSqueakyDogToy(toySx, groundY - 22, 1.25, time);
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('🦴 ¡AGARRA EL JUGUETE!', toySx, groundY - 64);
        }
        const pupSx = DOG_TOY_X + 118 - camX;
        if (pupSx > -140 && pupSx < w + 160) {
          drawCleanPuppy(pupSx, groundY, 108, time, 10, time * 1.4, 0.72, true);
        }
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

      // Ambient drifting dust motes / rage embers / mystical Nahual fireflies!
      for (let i = 0; i < ambientMotes.length; i++) {
        const m = ambientMotes[i];
        const mx = (((m.x - camX * 0.35 + time * m.spd) % (w + 40)) + (w + 40)) % (w + 40) - 20;
        const my = m.y + Math.sin(time * 2.1 + m.ph) * 14;
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.3 * Math.sin(time * 3.4 + m.ph);
        ctx.fillStyle =
          bossPhase === 3
            ? i % 2 === 0 ? '#22d3ee' : '#c084fc'
            : bossPhase === 2
              ? i % 2 === 0 ? '#fb923c' : '#ef4444'
              : '#fde68a';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Remote co-op players (up to 3 remotes + self = 4 real online players!) + optional 1 or 2 bots!
      if (activeRemotes.length > 0) {
        activeRemotes.forEach((rp, rIdx) => {
          const rx = rp.progress * TRACK_LEN - camX;
          if (rx > worldLeft - 120 && rx < worldRight + 120) {
            // Assign P1 (self) & Remote #1 to 1st floor, Remote #2 & #3 to 2nd floor cutaway!
            const onUpperFloor = isFourPlayerView && rIdx >= 1;
            const floorBaseY = onUpperFloor ? upperGroundY : groundY;
            const rpPose: FighterPose = rp.y > 4 ? 'jump' : rp.ducking ? 'crouch' : 'walk';
            drawPlayableKid(
              rx,
              floorBaseY - rp.y,
              rp.character || cfg.p2Character,
              rpPose,
              onUpperFloor ? 0.48 : 0.52,
              time * 1.65 + rIdx * 0.85,
              1,
              rp.name,
              rp.boosted,
              false,
              false,
              rp.y,
              momPanic,
              rp.ducking ? 1 : 0
            );
            const hpRatio = Math.max(0, Math.min(1, (rp.hp ?? 100) / 100));
            drawRoundedRect(rx - 18, floorBaseY - rp.y - 98, 36, 5, 2, 'rgba(0,0,0,0.65)');
            ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
            ctx.fillRect(rx - 17, floorBaseY - rp.y - 97, 34 * hpRatio, 3);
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
          buddy.runCycle * 2.1,
          1,
          cfg.p2Name,
          false,
          false,
          false,
          buddy.y,
          momPanic,
          0
        );
      }

      // Render 1 or 2 bots on the 2nd floor cutaway whenever added (works BOTH online with 2-3 humans AND offline!)
      if (activeBotCountView > 0) {
        const botsToDraw = upperBots.slice(0, activeBotCountView);
        botsToDraw.forEach((ub, i) => {
          const ux = ub.x - camX;
          const uPose: FighterPose = ub.y > 4 ? 'jump' : 'walk';
          drawPlayableKid(
            ux,
            upperGroundY - ub.y,
            ub.char,
            uPose,
            0.48,
            ub.runCycle * 2.1 + i,
            1,
            `🤖 ${ub.name}`,
            false,
            false,
            false,
            ub.y,
            momPanic,
            0
          );
        });
      }

      // Glowing speed-trail ("Estela de velocidad") ribbon + cyan/gold afterimages behind the player!
      for (let i = 0; i < afterimages.length; i++) {
        const ai = afterimages[i];
        const ratio = Math.max(0, ai.life / 0.28);
        const ax = ai.x - camX;
        const ay = groundY - ai.y;
        ctx.save();
        ctx.globalAlpha = ratio * 0.42;
        ctx.translate(ax, ay);
        ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fde047';
        ctx.beginPath();
        ctx.ellipse(0, -34, 20 * ratio + 6, 28, -0.22, 0, Math.PI * 2);
        ctx.fill();
        // Horizontal speed-trail wind ribbons
        ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#ffffff';
        ctx.lineWidth = 3 * ratio + 1;
        ctx.beginPath();
        ctx.moveTo(-6, -46);
        ctx.lineTo(-52 - (1 - ratio) * 24, -46);
        ctx.moveTo(-10, -24);
        ctx.lineTo(-64 - (1 - ratio) * 26, -24);
        ctx.stroke();
        ctx.restore();
      }

      // Main Player rendered with squash & stretch + fluid lean/bob/crouch!
      const pPose: FighterPose = !p.grounded
        ? 'jump'
        : p.hurtFlash > 0
          ? 'hurt'
          : p.ducking
            ? 'crouch'
            : 'walk';
      ctx.save();
      ctx.translate(p.x - camX, groundY - p.y);
      ctx.scale(pSquashX, pSquashY);
      drawPlayableKid(
        0,
        0,
        cfg.p1Character,
        pPose,
        0.56,
        p.runCycle * 2.3,
        1,
        cfg.playerName,
        p.boostTimer > 0,
        p.hurtFlash > 0,
        p.invuln > 0 && Math.floor(time * 16) % 2 === 0,
        p.y,
        momPanic,
        pCrouchLerp
      );
      ctx.restore();

      // Visible 1-second immunity shield ring so players clearly see active protection!
      if (p.invuln > 0) {
        const px = p.x - camX;
        const py = groundY - p.y - (p.ducking ? 21 : 38);
        ctx.save();
        ctx.translate(px, py);
        const sAlpha = Math.min(0.95, p.invuln * 1.4);
        ctx.globalAlpha = sAlpha;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.rotate(time * 6);
        ctx.beginPath();
        ctx.arc(0, 0, 38 + Math.sin(time * 18) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(56,189,248,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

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
        if (mom.stunTimer > 0) {
          ctx.translate(cxHead, cyHead);
          ctx.rotate(Math.sin(time * 24) * 0.06);
          ctx.translate(-cxHead, -cyHead);
        }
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

        // Crackling rage lightning arcs framing Mom's giant Phase 2 face!
        ctx.save();
        ctx.strokeStyle = 'rgba(253,224,71,0.75)';
        ctx.lineWidth = 2.6;
        for (let b = 0; b < 4; b++) {
          const ang = time * 4 + b * (Math.PI / 2);
          const bx = cxHead + Math.cos(ang) * (rx + 18);
          const by = cyHead + Math.sin(ang) * (ry + 10);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.sin(time * 35 + b) * 14, by - 16);
          ctx.lineTo(bx + Math.cos(time * 31 + b) * 12, by - 32);
          ctx.stroke();
        }
        ctx.restore();

        // Draw fully integrated 2D portrait with bulging bloodshot eyes & stretched mauve-lip mouth!
        drawGiantMomFace2D(cxHead, cyHead, rx, ry, screamAmt, time);
        ctx.restore();
      } else {
        // PHASE 3: SHAPESHIFTING MEXICAN NAHUAL! Morphs between Wolf, Owl, Jaguar & Feathered Serpent!
        // ALL 4 animal forms keep her iconic black/red-trimmed glasses!
        const meta = NAHUAL_META[nahualForm];
        ctx.save();
        ctx.translate(momSx + 12, groundY - mom.y);
        if (mom.stunTimer > 0) {
          ctx.rotate(Math.sin(time * 24) * 0.08);
        }
        ctx.drawImage(glowRed, -135, -215, 270, 270);
        ctx.drawImage(glowCyan, -108, -200, 216, 216);

        // Orbiting mystical Nahual rune ring behind Mom in Phase 3
        ctx.save();
        ctx.translate(0, -106);
        ctx.strokeStyle = meta.accent;
        ctx.globalAlpha = 0.35 + Math.sin(time * 5) * 0.12;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([10, 12]);
        ctx.rotate(time * 1.4);
        ctx.beginPath();
        ctx.arc(0, 0, 88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        const drawMomGlassesSmall = (gx: number, gy: number) => {
          drawRoundedRect(gx, gy, 21, 16, 4, 'rgba(255,255,255,0.1)', '#c24952', 2);
          drawRoundedRect(gx, gy, 21, 16, 4, 'rgba(0,0,0,0)', '#09090b', 3);
          drawRoundedRect(gx + 26, gy, 21, 16, 4, 'rgba(255,255,255,0.1)', '#c24952', 2);
          drawRoundedRect(gx + 26, gy, 21, 16, 4, 'rgba(0,0,0,0)', '#09090b', 3);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(gx - 3, gy + 6, 3, 5);
          ctx.fillRect(gx + 47, gy + 6, 3, 5);
        };

        const preMorphWarn = nahualMorphTimer < 0.85 ? (0.85 - nahualMorphTimer) / 0.85 : 0;
        const morphScale = nahualMorphFlash > 0 ? 1 + Math.sin(nahualMorphFlash * Math.PI) * 0.24 : 1 + Math.sin(time * 28) * 0.04 * preMorphWarn;
        if (preMorphWarn > 0) {
          ctx.translate(Math.sin(time * 48) * 3.5 * preMorphWarn, 0);
        }

        const drawNahualBody = (formToDraw: NahualForm) => {
          ctx.save();
          if (formToDraw === 'wolf') {
            const bobN = Math.abs(Math.cos(mom.runCycle * 15)) * -8;
            const swingN = Math.sin(mom.runCycle * 15) * 26;
            ctx.translate(0, bobN);
            // Spectral flaming tail
            ctx.fillStyle = '#1e1033';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-26, -68);
            ctx.quadraticCurveTo(-88, -112 + Math.sin(time * 12) * 16, -112, -62 + Math.cos(time * 10) * 12);
            ctx.quadraticCurveTo(-72, -34, -24, -50);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Digitigrade beast legs
            ctx.strokeStyle = '#0d0718';
            ctx.lineWidth = 17;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-14, -56);
            ctx.lineTo(-14 + swingN, -8);
            ctx.moveTo(14, -56);
            ctx.lineTo(14 - swingN, -8);
            ctx.stroke();
            // Torso & rune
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
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(8, -110);
            ctx.lineTo(18, -88);
            ctx.lineTo(2, -74);
            ctx.stroke();
            // Spiky mane
            ctx.fillStyle = '#0a0514';
            ctx.beginPath();
            ctx.moveTo(-42, -120);
            for (let i = 0; i < 6; i++) {
              ctx.lineTo(-56 + i * 16, -162 - (i % 2) * 20 + Math.sin(time * 24 + i) * 5);
              ctx.lineTo(-42 + i * 16, -136);
            }
            ctx.closePath();
            ctx.fill();
            // Wolf ears & snarling head
            ctx.fillStyle = '#190f2e';
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-24, -148);
            ctx.lineTo(-34, -198);
            ctx.lineTo(-6, -158);
            ctx.moveTo(10, -154);
            ctx.lineTo(18, -202);
            ctx.lineTo(34, -150);
            ctx.fill();
            ctx.stroke();
            drawRoundedRect(-28, -164, 72, 48, 16, '#1b1130', '#a855f7', 2.4);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(14, -128);
            ctx.lineTo(20, -114);
            ctx.lineTo(26, -128);
            ctx.moveTo(28, -128);
            ctx.lineTo(34, -112);
            ctx.lineTo(40, -128);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.ellipse(-2, -144, 7, 5, -0.2, 0, Math.PI * 2);
            ctx.ellipse(24, -144, 7, 5, 0.2, 0, Math.PI * 2);
            ctx.fill();
            drawMomGlassesSmall(-12, -154);
            // Slashing claw arm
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
          } else if (formToDraw === 'owl') {
            // 🦉 GIANT SPIRIT OWL (Lechuza Nahual) soaring & flapping wide mystical wings!
            const hover = Math.sin(time * 6.5) * 18 - 118;
            const flap = Math.sin(time * 14) * 38;
            ctx.translate(0, hover);
            // Back wing
            ctx.fillStyle = '#1e1033';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-18, -8);
            ctx.quadraticCurveTo(-88, -68 + flap, -118, -12 + flap * 0.9);
            ctx.quadraticCurveTo(-76, 22, -16, 12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Front sweeping wing
            ctx.fillStyle = '#2e1065';
            ctx.beginPath();
            ctx.moveTo(14, -10);
            ctx.quadraticCurveTo(84, -74 - flap * 0.9, 122, -14 - flap * 0.8);
            ctx.quadraticCurveTo(72, 26, 16, 14);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Feathered tail fan
            ctx.fillStyle = '#140c24';
            ctx.beginPath();
            ctx.moveTo(-28, 18);
            ctx.lineTo(-44, 62);
            ctx.lineTo(-8, 48);
            ctx.lineTo(12, 64);
            ctx.lineTo(24, 18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Plump mystical owl body with glowing feather chevrons
            ctx.fillStyle = '#1a0f33';
            ctx.beginPath();
            ctx.ellipse(0, 0, 42, 48, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            [-16, -2, 12].forEach((fy) => {
              ctx.beginPath();
              ctx.moveTo(-16, fy);
              ctx.lineTo(0, fy + 8);
              ctx.lineTo(16, fy);
              ctx.stroke();
            });
            // Horned owl ear tufts & head
            ctx.fillStyle = '#1a0f33';
            ctx.strokeStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-26, -34);
            ctx.lineTo(-46, -78);
            ctx.lineTo(-10, -48);
            ctx.moveTo(14, -36);
            ctx.lineTo(36, -80);
            ctx.lineTo(28, -32);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(4, -34, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Glowing fierce owl eyes + sharp golden beak
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(-8, -36, 8, 0, Math.PI * 2);
            ctx.arc(18, -36, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(2, -26);
            ctx.lineTo(12, -26);
            ctx.lineTo(7, -10);
            ctx.closePath();
            ctx.fill();
            drawMomGlassesSmall(-19, -44);
            // Dangling glowing talons
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            [-12, 14].forEach((tx) => {
              ctx.beginPath();
              ctx.moveTo(tx, 42);
              ctx.lineTo(tx + 4, 60);
              ctx.lineTo(tx - 4, 66);
              ctx.moveTo(tx + 4, 60);
              ctx.lineTo(tx + 12, 65);
              ctx.stroke();
            });
          } else if (formToDraw === 'jaguar') {
            // 🐆 SLEEK SHADOW JAGUAR NAHUAL bounding rapidly with glowing turquoise spots!
            const stride = Math.sin(mom.runCycle * 22);
            const leap = Math.abs(stride) * -14;
            ctx.translate(0, leap);
            // Long whipping panther tail
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-54, -64);
            ctx.quadraticCurveTo(-98, -112 + Math.sin(time * 16) * 20, -124, -70);
            ctx.stroke();
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            // Bounding powerful legs
            ctx.strokeStyle = '#09090b';
            ctx.lineWidth = 15;
            ctx.beginPath();
            ctx.moveTo(-34, -52);
            ctx.lineTo(-42 - stride * 28, -8);
            ctx.moveTo(30, -56);
            ctx.lineTo(44 + stride * 32, -10);
            ctx.stroke();
            // Sleek muscular horizontal body
            ctx.fillStyle = '#120820';
            ctx.strokeStyle = '#fb923c';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.ellipse(0, -64, 58, 28, -0.06, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Glowing turquoise/orange Nahual rosette spots!
            ctx.fillStyle = '#22d3ee';
            [[-28, -70], [-10, -56], [8, -72], [22, -58], [-4, -76]].forEach(([sx, sy]) => {
              ctx.beginPath();
              ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
              ctx.fill();
            });
            // Rounded jaguar ears + snarling feline head
            ctx.fillStyle = '#120820';
            ctx.strokeStyle = '#fb923c';
            ctx.beginPath();
            ctx.arc(28, -112, 10, 0, Math.PI * 2);
            ctx.arc(58, -112, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            drawRoundedRect(16, -112, 62, 42, 18, '#190c2a', '#fb923c', 2.4);
            // Fierce crimson eyes & fangs
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.ellipse(36, -94, 7, 4.5, 0.18, 0, Math.PI * 2);
            ctx.ellipse(60, -94, 7, 4.5, -0.18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(54, -76);
            ctx.lineTo(59, -63);
            ctx.lineTo(64, -76);
            ctx.fill();
            drawMomGlassesSmall(25, -104);
          } else {
            // 🐍 SERPIENTE NAHUAL (Feathered Quetzalcóatl-style mystical serpent!)
            const segCount = 7;
            for (let s = segCount - 1; s >= 0; s--) {
              const sx = -s * 24 + 26;
              const sy = -68 - Math.sin(time * 9 - s * 0.75) * 26 - s * 4;
              const sr = 24 - s * 1.4;
              ctx.fillStyle = s % 2 === 0 ? '#064e3b' : '#311056';
              ctx.strokeStyle = '#34d399';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(sx, sy, sr, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              // Iridescent feathered plume fins on alternate segments
              if (s % 2 === 1) {
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.moveTo(sx, sy - sr);
                ctx.lineTo(sx - 12, sy - sr - 18);
                ctx.lineTo(sx + 8, sy - sr - 6);
                ctx.closePath();
                ctx.fill();
              }
            }
            // Serpent head at front
            const hy = -78 - Math.sin(time * 9) * 26;
            // Quetzal feather crest behind head
            ctx.fillStyle = '#34d399';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            [-26, -12, 2].forEach((ang, idx) => {
              ctx.beginPath();
              ctx.ellipse(6 - idx * 8, hy - 34, 8, 22, (ang * Math.PI) / 180, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            });
            drawRoundedRect(6, hy - 26, 68, 46, 20, '#065f46', '#fde047', 2.8);
            // Flicking red forked tongue!
            const tLen = 18 + Math.sin(time * 28) * 10;
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(72, hy + 6);
            ctx.lineTo(72 + tLen, hy + 6);
            ctx.lineTo(78 + tLen, hy - 1);
            ctx.moveTo(72 + tLen, hy + 6);
            ctx.lineTo(78 + tLen, hy + 13);
            ctx.stroke();
            // Golden snake eyes behind Mom's glasses
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(28, hy - 8, 7, 0, Math.PI * 2);
            ctx.arc(52, hy - 8, 7, 0, Math.PI * 2);
            ctx.fill();
            drawMomGlassesSmall(16, hy - 18);
          }
          ctx.restore();
        };

        // Smooth cross-fade & swirling energy vortex between previous & next Nahual animal!
        if (nahualMorphBlend < 1 && nahualPrevForm !== nahualForm) {
          const ease = nahualMorphBlend < 0.5
            ? 4 * nahualMorphBlend * nahualMorphBlend * nahualMorphBlend
            : 1 - Math.pow(-2 * nahualMorphBlend + 2, 3) / 2;
          const prevMeta = NAHUAL_META[nahualPrevForm];

          // Previous animal shrinking, spiraling & dissolving out
          ctx.save();
          ctx.translate(0, -104);
          ctx.globalAlpha = Math.max(0, 1 - ease);
          ctx.rotate(-ease * 0.24);
          const outScale = 1 - ease * 0.32;
          ctx.scale(outScale, outScale);
          ctx.translate(0, 104);
          drawNahualBody(nahualPrevForm);
          ctx.restore();

          // New animal emerging smoothly with elastic pop-in!
          ctx.save();
          ctx.translate(0, -104);
          ctx.globalAlpha = Math.min(1, ease * 1.15);
          ctx.rotate((1 - ease) * 0.2);
          const elasticIn = 0.68 + 0.32 * ease + Math.sin(ease * Math.PI) * 0.16;
          ctx.scale(elasticIn * morphScale, elasticIn * morphScale);
          ctx.translate(0, 104);
          drawNahualBody(nahualForm);
          ctx.restore();

          // Dual-color swirling spirit vortex ribbons wrapping the transformation!
          ctx.save();
          ctx.translate(0, -104);
          for (let v = 0; v < 4; v++) {
            const ang = time * 10 + (v * Math.PI) / 2;
            const vr = 26 + Math.sin(ease * Math.PI) * 58 + v * 6;
            ctx.strokeStyle = v % 2 === 0 ? prevMeta.accent : meta.accent;
            ctx.globalAlpha = Math.sin(ease * Math.PI) * 0.88;
            ctx.lineWidth = 5 - v * 0.5;
            ctx.beginPath();
            ctx.arc(0, 0, vr, ang, ang + 1.35);
            ctx.stroke();
            // Orbiting spirit orb tips
            const ox = Math.cos(ang + 1.35) * vr;
            const oy = Math.sin(ang + 1.35) * vr;
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(ox, oy, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          ctx.save();
          ctx.scale(morphScale, morphScale);
          drawNahualBody(nahualForm);
          ctx.restore();
        }

        // Subtle pre-morph anticipation sparks right before the next Nahual shift!
        if (preMorphWarn > 0.1) {
          ctx.save();
          ctx.translate(0, -104);
          ctx.strokeStyle = '#fde047';
          ctx.globalAlpha = preMorphWarn * 0.7;
          ctx.lineWidth = 2.4;
          for (let s = 0; s < 5; s++) {
            const a = time * 7 + (s * Math.PI * 2) / 5;
            const r1 = 54 + Math.sin(time * 22 + s) * 8;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.lineTo(Math.cos(a) * (r1 + 18), Math.sin(a) * (r1 + 18));
            ctx.stroke();
          }
          ctx.restore();
        }

        // Morph flash burst rings whenever switching Nahual animal!
        if (nahualMorphFlash > 0) {
          ctx.save();
          ctx.translate(0, -104);
          ctx.globalAlpha = nahualMorphFlash;
          ctx.strokeStyle = meta.accent;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, 26 + (1 - nahualMorphFlash) * 125, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 14 + (1 - nahualMorphFlash) * 94, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Floating animal form badge above Nahual Mom
        const badgeW = 140;
        drawRoundedRect(-badgeW / 2 + 8, -228, badgeW, 22, 8, '#3b0764', meta.accent, 2.2);
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(nahualLabelTimer > 0 ? meta.label : `${meta.emoji} ${meta.short}`, 8, -213);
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

      // UNIFIED ANIME SHOUT BURST: ALL Mom screams (broken items, "INARAAAAA!!", "¡ESTA NIÑAAAA!!", "¡¡CRIAAAAA!!", etc.)
      // burst in the exact same dramatic anime style & spot beside Mom's mouth across all 3 phases!
      if (rageShoutTimer > 0 && rageShoutText) {
        const elapsedShout = Math.max(0, shoutDuration - rageShoutTimer);
        const pop = Math.min(1, elapsedShout * 7.5);
        const fadeOut = Math.min(1, rageShoutTimer * 3.8);
        const shakeX = Math.sin(time * 66) * (shoutStyle === 'sorry' ? 3.5 : 6.2);
        const shakeY = Math.cos(time * 58) * (shoutStyle === 'sorry' ? 2.5 : 5.0);
        const shoutOffsetX = bossPhase === 2 ? 196 : 158;
        const shoutOffsetY = bossPhase === 2 ? -104 : -118;
        const fSize = rageShoutText.length > 14 ? 32 : rageShoutText.length > 11 ? 37 : 44;

        ctx.save();
        ctx.translate(momSx + shoutOffsetX + shakeX, groundY + shoutOffsetY + shakeY);
        ctx.rotate(shoutStyle === 'sorry' ? -0.06 : -0.14);
        ctx.globalAlpha = fadeOut;
        ctx.scale(0.76 + pop * 0.36, 0.76 + pop * 0.36);

        // Pulsing sonic shockwave ring emanating from Mom's mouth
        const ringPulse = (elapsedShout * 2.2) % 1;
        ctx.strokeStyle =
          shoutStyle === 'sorry'
            ? `rgba(244,114,182,${(1 - ringPulse) * 0.55})`
            : `rgba(254,240,138,${(1 - ringPulse) * 0.55})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(-102, 0, 26 + ringPulse * 68, 18 + ringPulse * 38, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Anime jagged speed burst lines behind text
        ctx.strokeStyle =
          shoutStyle === 'sorry'
            ? 'rgba(244,114,182,0.62)'
            : bossPhase === 3 && shoutStyle !== 'rage'
              ? 'rgba(192,132,252,0.68)'
              : 'rgba(254,240,138,0.65)';
        ctx.lineWidth = 3;
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-116, i * 10);
          ctx.lineTo(136, i * 18);
          ctx.stroke();
        }
        ctx.font = `italic 900 ${fSize}px Impact, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 10;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#09090b';
        ctx.strokeText(rageShoutText, 0, 12);
        const grad = ctx.createLinearGradient(0, -24, 0, 16);
        if (shoutStyle === 'sorry') {
          grad.addColorStop(0, '#fbcfe8');
          grad.addColorStop(0.5, '#f472b6');
          grad.addColorStop(1, '#38bdf8');
        } else if (bossPhase === 3 && shoutStyle !== 'rage') {
          grad.addColorStop(0, '#fde047');
          grad.addColorStop(0.5, '#ec4899');
          grad.addColorStop(1, '#7c3aed');
        } else {
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.5, '#f97316');
          grad.addColorStop(1, '#dc2626');
        }
        ctx.fillStyle = grad;
        ctx.fillText(rageShoutText, 0, 12);
        ctx.restore();
      }

      // Flying anime-style "Lo siento ma" projectiles — slower & larger so you can clearly read it!
      for (let i = 0; i < sorryShots.length; i++) {
        const ss = sorryShots[i];
        const ssx = ss.x - camX;
        const driftY = Math.sin(ss.life * 7.5) * 9;
        const ssy = groundY - ss.y + driftY;
        ctx.save();
        ctx.translate(ssx, ssy);
        // Gentle anime speed lines trailing behind the word
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 3;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(58, k * 9);
          ctx.lineTo(126 + (k % 2) * 18, k * 9);
          ctx.stroke();
        }
        // Soft glowing aura
        ctx.drawImage(glowPink, -96, -64, 192, 128);
        // Orbiting rainbow hearts around the readable text
        for (let hIdx = 0; hIdx < 4; hIdx++) {
          const ha = time * 5 + (hIdx * Math.PI) / 2;
          ctx.fillStyle = RAINBOW_COLORS[(i + hIdx * 2 + Math.floor(time * 6)) % RAINBOW_COLORS.length];
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('❤', Math.cos(ha) * 92, Math.sin(ha) * 28);
        }
        // Crisp larger anime skewed lettering: "Lo siento ma"
        ctx.rotate(-0.06);
        const popScale = 1 + Math.sin(time * 12) * 0.05;
        ctx.scale(popScale, popScale);
        ctx.font = 'italic 900 34px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#09090b';
        ctx.strokeText('Lo siento ma', 0, 0);
        const sg = ctx.createLinearGradient(0, -18, 0, 18);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.45, '#fde047');
        sg.addColorStop(1, '#ec4899');
        ctx.fillStyle = sg;
        ctx.fillText('Lo siento ma', 0, 0);
        ctx.restore();
      }

      // Stunned spinning hearts & stars indicator above Mom when hit by "Lo siento ma"!
      if (mom.stunTimer > 0) {
        ctx.save();
        ctx.translate(momSx + 14, groundY - (bossPhase === 2 ? 228 : 178));
        for (let i = 0; i < 4; i++) {
          const ang = time * 6 + (i * Math.PI) / 2;
          ctx.fillStyle = RAINBOW_COLORS[(i * 2) % RAINBOW_COLORS.length];
          ctx.font = '18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(i % 2 === 0 ? '❤' : '✨', Math.cos(ang) * 44, Math.sin(ang) * 13);
        }
        ctx.restore();
      }

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        if (pt.kind === 'heart') {
          ctx.fillStyle = pt.color;
          ctx.font = `${pt.size + 4}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('❤', pt.x - camX, groundY - pt.y);
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x - camX, groundY - pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Upward throw telegraph arc when Mom aims at the 2nd floor!
      if (mom.throwWarnTimer > 0 && mom.pendingThrow?.targetFloor === 2 && isFourPlayerView) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253,224,71,0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(momSx + 22, groundY - 120);
        ctx.quadraticCurveTo(momSx + 140, upperGroundY - 130, momSx + 300, upperGroundY - 30);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText('⬆️ ¡A ARRIBA!', momSx + 110, upperGroundY + 34);
        ctx.restore();
      }

      // End camera zoom transform before drawing full-screen overlays & banners!
      ctx.restore();

      // Subtle pulsing dramatic vignette for Phase 2 (crimson) & Phase 3 (mystical Nahual violet)
      if (bossPhase >= 2) {
        const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
        const pulseV = 0.22 + Math.sin(time * 3.8) * 0.08;
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, bossPhase === 3 ? `rgba(88,28,135,${pulseV})` : `rgba(127,29,29,${pulseV})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      // Full-screen Phase Transition Flash, Expanding Shockwave & Banner
      if (phaseWaveTimer > 0) {
        const wt = 1 - phaseWaveTimer / 1.1;
        ctx.save();
        ctx.strokeStyle = phaseWaveColor;
        ctx.globalAlpha = Math.max(0, (1 - wt) * 0.8);
        ctx.lineWidth = 10 * (1 - wt * 0.6);
        ctx.beginPath();
        ctx.arc(w * 0.25, h * 0.6, 30 + wt * Math.max(w, h) * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4 * (1 - wt * 0.5);
        ctx.beginPath();
        ctx.arc(w * 0.25, h * 0.6, 15 + wt * Math.max(w, h) * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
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
        if (endingTimer >= 5.6) {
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
          const bossPhaseEarly = getBossPhase(p.x);
          // Smoothly check multiplayer spacing rule (2P or 4P => +30% extra spacing across ALL levels!)
          const nowMSLoop = Date.now();
          const activeRemLoop = Object.values(remotePeersRef.current)
            .filter((rp) => nowMSLoop - rp.updatedAt < 5500)
            .sort((a, b) => a.id.localeCompare(b.id))
            .slice(0, 3);
          // Sync shared botCount (Last-Write-Wins) when 2-3 players are online!
          for (const rp of activeRemLoop) {
            if (
              rp.botCount !== undefined &&
              typeof rp.botCountUpdatedAt === 'number' &&
              rp.botCountUpdatedAt > botCountUpdatedAtRef.current
            ) {
              botCountUpdatedAtRef.current = rp.botCountUpdatedAt;
              botCountRef.current = rp.botCount;
              setBotCount(rp.botCount);
            }
          }
          const isOnlineMultiLoop = cfg.isOnline && activeRemLoop.length >= 1;
          const humanCountLoop = isOnlineMultiLoop ? Math.min(4, 1 + activeRemLoop.length) : 2;
          const activeBotsLoop = isOnlineMultiLoop
            ? Math.min(botCountRef.current, Math.max(0, 4 - humanCountLoop))
            : layoutModeRef.current === 4
              ? 2
              : botCountRef.current;
          const slotCountLoop = Math.min(4, humanCountLoop + activeBotsLoop);
          const wantMultiSpacing = slotCountLoop >= 2;
          const isFourLoop = slotCountLoop >= 3;
          if (wantMultiSpacing !== currentMultiSpacing) {
            currentMultiSpacing = wantMultiSpacing;
            const rebuilt = buildCourseData(wantMultiSpacing);
            // Keep already passed obstacles ignored by copying hit status only for upcoming IDs
            course = rebuilt;
          }

          // Slide ("resbalón"): tap triggers a crisp 0.55s glide, hold keeps sliding — never loses speed!
          if (p.grounded && inputRef.current.duck && !wasDucking) {
            p.slideTimer = 0.55;
            sound.slide(!mutedRef.current, cfg.volume);
            spawnParticles(p.x - 14, 4, 6, '#fde68a', 'dust', 85);
            spawnParticles(p.x - 16, 6, 4, '#facc15', 'spark', 95);
          }
          wasDucking = inputRef.current.duck;
          p.slideTimer = Math.max(0, p.slideTimer - dt);
          if (inputRef.current.jump && p.grounded) {
            // Jumping immediately cancels the slide for razor-sharp control
            p.slideTimer = 0;
          }
          p.ducking = p.grounded && (inputRef.current.duck || p.slideTimer > 0);
          pCrouchLerp += ((p.ducking ? 1 : 0) - pCrouchLerp) * Math.min(1, dt * 18);

          const baseSpeed = 240;
          // In Phases 2 & 3, let the player pull ~30% further ahead on screen to appreciate Mom's giant face & Nahual morphs!
          const targetCamLead = bossPhaseEarly >= 2 ? 0.58 : 0.34;
          camLeadLerp += (targetCamLead - camLeadLerp) * Math.min(1, dt * 2.2);
          const phaseLeadMult = bossPhaseEarly >= 2 ? 1.12 : 1.0;
          const speedMult =
            (p.boostTimer > 0 ? 1.58 : 1.0) *
            (p.slowTimer > 0 ? (p.ducking ? 0.85 : 0.56) : 1.0) *
            (p.ducking ? 1.12 : 1.0) * // Sliding keeps full momentum (no speed loss!)
            (inputRef.current.dash && p.dashCd <= 0 ? 1.45 : 1.0) *
            phaseLeadMult;
          if (inputRef.current.dash && p.dashCd <= 0) {
            p.boostTimer = Math.max(p.boostTimer, 3.0); // Full 3-second speed-trail boost!
            p.dashCd = 4.6;
            sound.soda(!mutedRef.current, cfg.volume);
            spawnParticles(p.x - 10, p.y + 28, 12, '#38bdf8', 'fizz', 125);
            spawnParticles(p.x - 14, p.y + 34, 6, '#fde047', 'spark', 110);
          }

          p.boostTimer = Math.max(0, p.boostTimer - dt);
          p.slowTimer = Math.max(0, p.slowTimer - dt);
          p.invuln = Math.max(0, p.invuln - dt);
          p.hurtFlash = Math.max(0, p.hurtFlash - dt);
          p.dashCd = Math.max(0, p.dashCd - dt);
          sorryCd = Math.max(0, sorryCd - dt);
          p.x += baseSpeed * speedMult * dt;
          p.runCycle += dt * speedMult;

          if (inputRef.current.jump && p.grounded) {
            p.vy = 575;
            p.grounded = false;
            p.ducking = false;
            pSquashX = 0.8;
            pSquashY = 1.24;
            sound.jump(!mutedRef.current, cfg.volume);
            spawnParticles(p.x, 4, 6, '#e2e8f0', 'dust', 75);
          }
          p.vy -= 1280 * dt;
          p.y += p.vy * dt;
          if (p.y <= 0) {
            if (!wasGrounded) {
              pSquashX = 1.22;
              pSquashY = 0.78;
              spawnParticles(p.x, 4, 7, '#cbd5e1', 'dust', 95);
            }
            p.y = 0;
            p.vy = 0;
            p.grounded = true;
          }
          wasGrounded = p.grounded;
          pSquashX += (1 - pSquashX) * Math.min(1, dt * 14);
          pSquashY += (1 - pSquashY) * Math.min(1, dt * 14);

          // Continuous footstep dust puffs, slide sparks & dash/boost cyan afterimages!
          if (p.grounded) {
            runDustAccum += dt * speedMult * (p.ducking ? 2.1 : 1.0);
            if (runDustAccum >= 0.16) {
              runDustAccum = 0;
              spawnParticles(p.x - 14, 4, p.ducking ? 2 : 1, p.ducking ? '#fde68a' : '#cbd5e1', 'dust', p.ducking ? 65 : 38);
              if (p.ducking) {
                spawnParticles(p.x - 18, 6, 1, '#facc15', 'spark', 70);
              }
            }
          }
          if (p.boostTimer > 0) {
            afterimageAccum += dt;
            if (afterimageAccum >= 0.055) {
              afterimageAccum = 0;
              afterimages.push({
                x: p.x,
                y: p.y,
                pose: !p.grounded ? 'jump' : p.ducking ? 'crouch' : 'walk',
                life: 0.28,
              });
            }
          }
          for (let i = afterimages.length - 1; i >= 0; i--) {
            afterimages[i].life -= dt;
            if (afterimages[i].life <= 0) afterimages.splice(i, 1);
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

          if (isFourLoop) {
            upperBots.forEach((ub) => {
              const targetX = p.x + ub.offsetX;
              ub.x += (targetX - ub.x) * Math.min(1, dt * 3.8);
              ub.runCycle += dt * speedMult;
              const nearU = course.upperObstacles.some((o) => !o.high && o.x > ub.x && o.x - ub.x < 78);
              if (nearU && ub.y <= 1) ub.vy = 480;
              ub.vy -= 1280 * dt;
              ub.y = Math.max(0, ub.y + ub.vy * dt);
            });
          }

          const pickNextMomPhrase = () => {
            let pIdx = Math.floor(Math.random() * MOM_SHOUT_PHRASES.length);
            if (pIdx === lastShoutPhraseIdx) pIdx = (pIdx + 1) % MOM_SHOUT_PHRASES.length;
            lastShoutPhraseIdx = pIdx;
            return MOM_SHOUT_PHRASES[pIdx];
          };
          const triggerMomShout = (text: string, dur: number, style: 'inara' | 'rage' | 'sorry') => {
            rageShoutText = text;
            rageShoutTimer = dur;
            shoutDuration = dur;
            shoutStyle = style;
            if (style !== 'sorry') {
              inaraTextTimer = Math.max(inaraTextTimer, Math.min(dur, 1.25));
            }
          };

          const bossPhaseNow = getBossPhase(p.x);
          if (bossPhaseNow !== lastBossPhase) {
            lastBossPhase = bossPhaseNow;
            phaseFlash = 1.0;
            phaseWaveTimer = 1.1;
            phaseWaveColor = bossPhaseNow === 3 ? '#a855f7' : '#ef4444';
            phaseBannerTimer = 2.8;
            screenShake = 12;
            if (bossPhaseNow === 2) {
              phaseBannerText = '😡 FASE 2: ¡CARA GIGANTE "INARAAAAA"!';
              triggerMomShout('INARAAAAA!!', 1.4, 'inara');
              sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
              sound.momHighScream(!mutedRef.current, cfg.volume, 0);
            } else if (bossPhaseNow === 3) {
              phaseBannerText = '🐺 FASE 3: ¡¡TRANSFORMACIÓN NAHUAL!!';
              nahualPrevForm = 'wolf';
              nahualMorphBlend = 0;
              nahualMorphFlash = 1.0;
              triggerMomShout('¡¡CRIAAAAA!!', 1.45, 'inara');
              sound.nahualMorph(!mutedRef.current, cfg.volume);
              sound.momHighScream(!mutedRef.current, cfg.volume, 2);
              spawnParticles(mom.x + 14, 108, 22, '#a855f7', 'spark', 180);
              spawnParticles(mom.x + 14, 96, 14, '#fde047', 'smoke', 120);
            }
          }
          phaseFlash = Math.max(0, phaseFlash - dt * 1.4);
          phaseWaveTimer = Math.max(0, phaseWaveTimer - dt);
          phaseBannerTimer = Math.max(0, phaseBannerTimer - dt);
          inaraTextTimer = Math.max(0, inaraTextTimer - dt);

          // Alternating anime Mom shouts across ALL phases when you aren't breaking anything!
          // Mixes "INARAAAAA!!", "¡ESTA NIÑAAAA!!", "¡¡CRIAAAAA!!" & varied high-pitched screams!
          inaraRoarCd -= dt;
          if (inaraRoarCd <= 0 && mom.stunTimer <= 0) {
            inaraRoarCd = bossPhaseNow === 2 ? 2.55 : bossPhaseNow === 3 ? 3.25 : 4.25;
            if (rageShoutTimer <= 0.15) {
              const phrase = pickNextMomPhrase();
              triggerMomShout(phrase, bossPhaseNow === 2 ? 1.25 : 1.15, 'inara');
              screenShake = Math.max(screenShake, bossPhaseNow >= 2 ? 5 : 3);
              if (bossPhaseNow === 2 && Math.random() < 0.45) {
                sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
              } else {
                const variant = phrase.includes('CRIAAAAA') ? 2 : phrase.includes('NIÑAAAA') ? 1 : undefined;
                sound.momHighScream(!mutedRef.current, cfg.volume, variant);
              }
            }
          }

          rageShoutTimer = Math.max(0, rageShoutTimer - dt);
          for (let i = 0; i < course.obstacles.length; i++) {
            if (course.obstacles[i].broken) {
              course.obstacles[i].breakTime += dt;
            }
          }

          // Phase 3 Nahual shapeshifting cycle with silky-smooth cross-fade & vortex blend!
          nahualMorphFlash = Math.max(0, nahualMorphFlash - dt * 1.75);
          nahualMorphBlend = Math.min(1, nahualMorphBlend + dt * 1.42);
          nahualLabelTimer = Math.max(0, nahualLabelTimer - dt);
          if (bossPhaseNow === 3 && mom.stunTimer <= 0) {
            nahualMorphTimer -= dt;
            if (nahualMorphTimer <= 0) {
              nahualMorphTimer = 5.4;
              nahualPrevForm = nahualForm;
              nahualFormIdx = (nahualFormIdx + 1) % NAHUAL_ORDER.length;
              nahualForm = NAHUAL_ORDER[nahualFormIdx];
              nahualMorphBlend = 0;
              nahualMorphFlash = 1.0;
              nahualLabelTimer = 2.0;
              screenShake = 8;
              sound.nahualMorph(!mutedRef.current, cfg.volume);
              const meta = NAHUAL_META[nahualForm];
              spawnParticles(mom.x + 14, 106, 20, meta.accent, 'spark', 165);
              spawnParticles(mom.x + 14, 96, 12, '#a855f7', 'smoke', 120);
              spawnParticles(mom.x + 14, 114, 8, '#fde047', 'spark', 135);
            }
          }

          // Gradual "de menos a más" Mom speed ramp!
          // Phase 1 increased by +15% as requested, plus extra fury speed every time you break something!
          const rageBonusSpd = Math.min(54, brokenCount * 6);
          const momSpeed =
            (bossPhaseNow === 1
              ? (148 + (p.x / PHASE_LEN) * 68) * 1.15
              : bossPhaseNow === 2
                ? 212 + ((p.x - PHASE2_START) / PHASE_LEN) * 42
                : 244 + ((p.x - PHASE3_START) / PHASE3_LEN) * 40) + rageBonusSpd;
          const momDmg = (bossPhaseNow === 1 ? 10 : bossPhaseNow === 2 ? 17 : 24) + Math.min(10, brokenCount);

          // When hit by anime "Lo siento ma", Mom freezes dead for exactly 1.0 second
          // and then resumes chasing from THAT exact spot (never snapping/teleporting ahead)!
          if (mom.stunTimer > 0) {
            mom.stunTimer = Math.max(0, mom.stunTimer - dt);
            mom.pickTimer = Math.max(0, mom.pickTimer - dt);
          } else {
            // In Phases 2 & 3, allow pulling 30% further ahead of Mom so you can clearly appreciate everything!
            const phaseBaseGap =
              bossPhaseNow === 3
                ? Math.round(320 * 1.3)
                : bossPhaseNow === 2
                  ? Math.round(330 * 1.3)
                  : 390;
            const maxGap = Math.max(bossPhaseNow >= 2 ? 260 : 200, phaseBaseGap - Math.min(70, brokenCount * 7));
            const currentGap = p.x - mom.x;
            if (mom.noSnapAfterSorry) {
              // Sprint hard to catch up organically from where she was stopped — zero teleporting!
              const catchUpBonus = Math.min(185, Math.max(0, (currentGap - maxGap) * 0.42));
              mom.x += (momSpeed + catchUpBonus) * dt;
              if (p.x - mom.x <= maxGap) {
                mom.noSnapAfterSorry = false;
              }
            } else {
              mom.x += momSpeed * dt;
              if (p.x - mom.x > maxGap) mom.x = p.x - maxGap;
            }
            mom.runCycle += dt * (0.85 + bossPhaseNow * 0.25 + Math.min(0.45, brokenCount * 0.05) + (mom.noSnapAfterSorry ? 0.35 : 0));
            mom.pickTimer = Math.max(0, mom.pickTimer - dt);

            // Cat + Godzilla scream telegraph BEFORE Mom throws (throws UP at the 2nd floor too in 4P!)
            if (mom.throwWarnTimer > 0) {
              mom.throwWarnTimer -= dt;
              if (mom.throwWarnTimer <= 0 && mom.pendingThrow) {
                const pt = mom.pendingThrow;
                mom.pendingThrow = null;
                mom.pickTimer = 0.25;
                const shots = bossPhaseNow === 3 ? 2 : 1;
                for (let s = 0; s < shots; s++) {
                  const isUpShot = isFourLoop && (pt.targetFloor === 2 || (shots === 2 && s === 1));
                  thrownProps.push({
                    x: mom.x + 18,
                    y: isUpShot ? 110 : 62 + s * 36,
                    vx: (isUpShot ? 320 : 340) + bossPhaseNow * 58 + s * 55,
                    vy: isUpShot ? 560 : 235 + s * 65,
                    rot: 0,
                    kind: pt.kind,
                    color: pt.color,
                    accent: pt.accent,
                    label: pt.label,
                    hit: false,
                    life: 0,
                    targetFloor: isUpShot ? 2 : 1,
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
                throwCount += 1;
                const aimFloor: 1 | 2 = isFourLoop && throwCount % 2 === 0 ? 2 : 1;
                mom.pendingThrow = { kind, color: col, accent: acc, label: lbl, targetFloor: aimFloor };
                mom.throwWarnTimer = bossPhaseNow === 3 ? 0.56 : 0.72;
                mom.throwCd = bossPhaseNow === 3 ? 2.15 : bossPhaseNow === 2 ? 3.05 : 4.25;
                if (bossPhaseNow === 2 && Math.random() < 0.5) {
                  triggerMomShout(pickNextMomPhrase(), 1.15, 'inara');
                  sound.catDogInaraRoar(!mutedRef.current, cfg.volume);
                } else if (Math.random() < 0.55) {
                  sound.momHighScream(!mutedRef.current, cfg.volume);
                } else {
                  sound.catZillaScream(!mutedRef.current, cfg.volume);
                }
              }
            }
          }

          if (mom.stunTimer <= 0 && mom.x >= p.x - 28 && p.invuln <= 0) {
            p.hp = Math.max(0, p.hp - momDmg);
            p.invuln = 1.25;
            p.hurtFlash = 0.16;
            p.slowTimer = 0.85;
            mom.x = p.x - 165;
            screenShake = 8;
            sound.hurt(!mutedRef.current, cfg.volume);
            spawnParticles(p.x, p.y + 38, 8, '#ef4444', 'spark', 120);
          }

          // Fair & forgiving hitboxes so jumping and ducking feel crisp and responsive!
          const pTop = p.y + (p.ducking ? 28 : 62);
          for (let i = 0; i < course.obstacles.length; i++) {
            const ob = course.obstacles[i];
            if (ob.hit || ob.pickedByMom) continue;
            const obLeft = ob.x + 10;
            const obRight = ob.x + ob.w - 10;
            const obBot = ob.high ? ob.y + 10 : ob.y;
            const obTop = ob.high ? ob.y + ob.h : ob.y + ob.h - 10;
            const overlapX = p.x + 11 > obLeft && p.x - 11 < obRight;
            const overlapY = p.y < obTop && pTop > obBot;
            if (overlapX && overlapY && p.invuln <= 0) {
              ob.hit = true;
              ob.broken = true;
              ob.breakTime = 0;
              brokenCount += 1;
              p.hp = Math.max(0, p.hp - Math.round(momDmg * 0.65));
              p.slowTimer = 1.0;
              p.invuln = 1.0; // Full 1-second immunity after hitting an obstacle!
              p.hurtFlash = 0.18;
              screenShake = ob.kind === 'hanging_lamp' ? 11 : 7;
              // Mom reacts in the SAME huge anime shout burst spot with a varied high-pitched shriek!
              const brokenMsg =
                ob.kind === 'hanging_lamp'
                  ? '¡¡MI LÁMPARA!!'
                  : ob.kind === 'plant_pot' || ob.kind === 'hanging_pot'
                    ? '¡¡MI MACETA!!'
                    : ob.kind === 'chair'
                      ? '¡¡MI SILLA!!'
                      : ob.kind === 'bed'
                        ? '¡¡MI CAMA!!'
                        : ob.kind === 'christmas_ornament'
                          ? '¡¡MIS ADORNOS!!'
                          : '¡¡LOS JUGUETES!!';
              triggerMomShout(brokenMsg, 1.55, 'rage');
              sound.momHighScream(!mutedRef.current, cfg.volume, 3);
              const cxOb = ob.x + ob.w / 2;
              const cyOb = ob.y + ob.h / 2;
              if (ob.kind === 'hanging_lamp') {
                sound.lampExplode(!mutedRef.current, cfg.volume);
                spawnParticles(cxOb, cyOb, 16, '#fde047', 'spark', 190);
                spawnParticles(cxOb, cyOb, 12, '#38bdf8', 'spark', 165);
                spawnParticles(cxOb, cyOb, 8, '#64748b', 'smoke', 95);
              } else if (ob.kind === 'christmas_ornament') {
                sound.lampExplode(!mutedRef.current, cfg.volume);
                spawnParticles(cxOb, cyOb, 12, '#ef4444', 'spark', 160);
                spawnParticles(cxOb, cyOb, 10, '#fde047', 'spark', 150);
              } else if (ob.kind === 'plant_pot' || ob.kind === 'hanging_pot') {
                sound.objectBreak(!mutedRef.current, cfg.volume);
                spawnParticles(cxOb, cyOb, 12, '#ea580c', 'dust', 135);
                spawnParticles(cxOb, cyOb, 8, '#16a34a', 'spark', 110);
              } else {
                sound.objectBreak(!mutedRef.current, cfg.volume);
                spawnParticles(cxOb, cyOb, 10, ob.color, 'spark', 120);
                spawnParticles(cxOb, cyOb, 6, '#e2e8f0', 'dust', 90);
              }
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
            if (tp.targetFloor !== 2 && !tp.hit && p.invuln <= 0 && Math.abs(tp.x - p.x) < 22 && Math.abs(tp.y - (p.y + 30)) < 28) {
              tp.hit = true;
              p.hp = Math.max(0, p.hp - Math.round(momDmg * 0.72));
              p.slowTimer = 1.25;
              p.invuln = 1.0; // Full 1-second immunity after getting hit by a thrown prop!
              p.hurtFlash = 0.18;
              screenShake = 7;
              sound.hurt(!mutedRef.current, cfg.volume);
              spawnParticles(p.x, p.y + 30, 8, '#facc15', 'spark', 110);
              return false;
            }
            return tp.y > -20 && tp.life < 4.5;
          });

          // Update flying "Lo siento ma" anime projectiles & stun Mom for 1.0s on impact!
          sorryShots = sorryShots.filter((ss) => {
            ss.life += dt;
            ss.x += ss.vx * dt;
            if (Math.random() < 0.55) {
              const rc = RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
              spawnParticles(ss.x + 36, ss.y, 1, rc, 'heart', 40);
            }
            if (!ss.hit && Math.abs(ss.x - mom.x) < 70) {
              ss.hit = true;
              mom.stunTimer = 1.0;
              mom.noSnapAfterSorry = true; // Stay right where she stopped & chase from there!
              mom.throwWarnTimer = 0;
              mom.pendingThrow = null;
              triggerMomShout('¡¡¿EH?! 💔', 1.0, 'sorry');
              screenShake = 6;
              sound.sorryHit(!mutedRef.current, cfg.volume);
              for (let r = 0; r < RAINBOW_COLORS.length; r++) {
                spawnParticles(mom.x + 14, 96, 2, RAINBOW_COLORS[r], 'heart', 120);
              }
              return false;
            }
            return ss.life < 6.0 && ss.x > mom.x - 160;
          });

          particles = particles.filter((pt) => {
            pt.life += dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            return pt.life < pt.maxLife;
          });

          if (!dogToyPicked && Math.abs(p.x - DOG_TOY_X) < 52 && p.y < 68) {
            dogToyPicked = true;
            phaseRef.current = 'ending';
            setPhase('ending');
            endingTimer = 0;
            endSoundPlayed = false;
            particles = [];
            if (cfg.isOnline && !winSent) {
              winSent = true;
              cfg.onSendWin?.();
            }
          } else if (p.hp <= 0) {
            phaseRef.current = 'gameover';
            setPhase('gameover');
          } else if (p.x >= TRACK_LEN) {
            phaseRef.current = 'ending';
            setPhase('ending');
            endingTimer = 0;
            endSoundPlayed = false;
            particles = [];
            if (cfg.isOnline && !winSent) {
              winSent = true;
              cfg.onSendWin?.();
            }
          }

          lastLocalNetStateRef.current = {
            progress: prog,
            y: p.y,
            hp: p.hp,
            ducking: p.ducking,
            boosted: p.boostTimer > 0,
          };
          netSyncAccum += dt;
          if (cfg.isOnline && cfg.onSendState && netSyncAccum >= 0.125) {
            netSyncAccum = 0;
            cfg.onSendState({
              character: cfg.p1Character,
              ...lastLocalNetStateRef.current,
              botCount: botCountRef.current,
              botCountUpdatedAt: botCountUpdatedAtRef.current,
              floor: 1,
            });
          }

          hudAccum += dt;
          if (hudAccum >= 0.1) {
            hudAccum = 0;
            const nowT = Date.now();
            const activeRemotes = Object.values(remotePeersRef.current)
              .filter((rp) => nowT - rp.updatedAt < 5500)
              .sort((a, b) => a.id.localeCompare(b.id))
              .slice(0, 3);
            const botsShown = upperBots.slice(0, activeBotsLoop);
            const teamProgress: Array<{ id: string; name: string; progress: number; hp: number; isSelf?: boolean; isBot?: boolean; floor?: 1 | 2 }> = [
              { id: 'self', name: cfg.playerName, progress: Math.round(prog * 100), hp: p.hp, isSelf: true, floor: 1 },
              ...activeRemotes.map((rp, rIdx) => ({
                id: rp.id,
                name: rp.name,
                progress: Math.round((rp.progress || 0) * 100),
                hp: Math.round(rp.hp ?? 100),
                floor: (isFourLoop && rIdx >= 1 ? 2 : 1) as 1 | 2,
              })),
              ...(activeRemotes.length === 0
                ? [{ id: 'buddy', name: cfg.p2Name, progress: Math.round(Math.min(1, buddy.x / TRACK_LEN) * 100), hp: 100, isBot: true, floor: 1 as const }]
                : []),
              ...botsShown.map((ub, bi) => ({
                id: `bot-${bi + 1}`,
                name: ub.name,
                progress: Math.round(Math.min(1, ub.x / TRACK_LEN) * 100),
                hp: 100,
                isBot: true,
                floor: 2 as const,
              })),
            ];
            setHud({
              hp: p.hp,
              progress: Math.round(prog * 100),
              zoneName: 'Casa',
              boosted: p.boostTimer > 0,
              slowed: p.slowTimer > 0,
              momDist: Math.max(0, Math.round((p.x - mom.x) / 10)),
              bossPhase: getBossPhase(p.x),
              nahualForm,
              brokenCount,
              sorryCd: Math.max(0, Number(sorryCd.toFixed(1))),
              playerCount: slotCountLoop,
              onlineCount: cfg.isOnline ? 1 + activeRemotes.length : 1,
              activeBots: activeBotsLoop,
              teamProgress,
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
      if (e.code === 'KeyP' || e.code === 'KeyF') sorryRef.current();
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
              <span className="text-[#7dd3fc]">👥 {hud.playerCount}/4</span>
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
                {hud.bossPhase === 3
                  ? `${NAHUAL_META[hud.nahualForm].emoji} ${NAHUAL_META[hud.nahualForm].short}`
                  : hud.bossPhase === 2
                    ? '😡 F2 INARAAA'
                    : 'F1/3'}
              </span>
              <span className="text-[#fca5a5]">🩴 {hud.momDist}m</span>
            </div>
            <div className="relative w-full h-2 bg-white/15 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f472b6] via-[#facc15] to-[#a855f7]"
                style={{ width: `${hud.progress}%` }}
              />
              {/* Phase 2 (25%) & Extended Phase 3 Nahual (50%) milestone dividers */}
              <div className="absolute top-0 bottom-0 left-[25%] w-0.5 bg-white/70" />
              <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-white/70" />
            </div>
            {hud.teamProgress.length > 1 && (
              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                {hud.teamProgress.map((tp) => (
                  <span
                    key={tp.id}
                    className={`text-[8px] font-pixel px-1 py-0.5 rounded ${
                      tp.isSelf
                        ? 'bg-[#ec4899]/75 text-white'
                        : tp.isBot
                          ? 'bg-[#0284c7]/65 text-[#e0f2fe]'
                          : 'bg-white/15 text-[#fde68a]'
                    }`}
                  >
                    {tp.isBot ? '🤖 ' : ''}{tp.name.slice(0, 6)} {tp.floor ? `P${tp.floor} ` : ''}{tp.progress}%
                  </span>
                ))}
              </div>
            )}
            {(hud.boosted || hud.slowed || hud.brokenCount > 0) && (
              <div className="flex items-center gap-2 flex-wrap">
                {(hud.boosted || hud.slowed) && (
                  <span
                    className={`text-[9px] font-pixel ${
                      hud.boosted ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'
                    }`}
                  >
                    {hud.boosted ? '💨 ¡ESTELA DE VELOCIDAD!' : '😵 ¡RALENTIZADO!'}
                  </span>
                )}
                {hud.brokenCount > 0 && (
                  <span className="text-[9px] font-pixel text-[#fca5a5]">
                    💢 Furia +{hud.brokenCount}
                  </span>
                )}
              </div>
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
          {onOpenNivel2 && (
            <button
              type="button"
              onClick={onOpenNivel2}
              className="px-2.5 py-2 bg-[#1d4ed8]/90 hover:bg-[#2563eb] border border-[#93c5fd] font-pixel text-[10px] text-white rounded-lg"
              aria-label="Ir a Nivel 2: Corre de Papá"
            >
              Nivel 2: Papá ▶
            </button>
          )}
          {(() => {
            const maxExtraBots = Math.max(0, 4 - Math.max(2, hud.onlineCount));
            if (isOnline && hud.onlineCount >= 4) {
              return (
                <span className="px-2.5 py-2 bg-[#166534]/85 border border-[#86efac]/70 font-pixel text-[10px] text-[#dcfce7] rounded-lg">
                  👥 4/4 En línea
                </span>
              );
            }
            if (isOnline && hud.onlineCount >= 2 && maxExtraBots > 0) {
              return (
                <div className="flex items-center gap-1 bg-[#0f172a]/85 border border-[#7dd3fc]/50 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => applyLocalBotCount(0)}
                    className={`px-2 py-1 rounded font-pixel text-[9px] ${
                      botCount === 0 ? 'bg-[#0284c7] text-white' : 'text-white/75 hover:bg-white/10'
                    }`}
                  >
                    0 Bots
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLocalBotCount(1)}
                    className={`px-2 py-1 rounded font-pixel text-[9px] ${
                      botCount === 1 ? 'bg-[#0284c7] text-white' : 'text-white/75 hover:bg-white/10'
                    }`}
                  >
                    +1 Bot
                  </button>
                  {maxExtraBots >= 2 && (
                    <button
                      type="button"
                      onClick={() => applyLocalBotCount(2)}
                      className={`px-2 py-1 rounded font-pixel text-[9px] ${
                        botCount === 2 ? 'bg-[#0284c7] text-white' : 'text-white/75 hover:bg-white/10'
                      }`}
                    >
                      +2 Bots
                    </button>
                  )}
                </div>
              );
            }
            return (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const next = layoutMode === 2 ? 4 : 2;
                    setLayoutMode(next);
                    if (next === 2) applyLocalBotCount(0);
                  }}
                  className="px-2.5 py-2 bg-[#1e1b4b]/85 hover:bg-[#312e81] border border-[#7dd3fc]/60 font-pixel text-[10px] text-[#7dd3fc] rounded-lg"
                  aria-label="Cambiar vista entre 2 y 4 jugadores"
                >
                  {hud.playerCount >= 4 ? '👥 4P (2 Pisos)' : hud.playerCount === 3 ? '👥 3P (+1 Bot)' : '👥 2P'}
                </button>
                {layoutMode === 2 && (
                  <button
                    type="button"
                    onClick={() => applyLocalBotCount(((botCount + 1) % 3) as 0 | 1 | 2)}
                    className="px-2 py-2 bg-[#0c4a6e]/85 hover:bg-[#0284c7] border border-[#7dd3fc]/60 font-pixel text-[10px] text-[#e0f2fe] rounded-lg"
                    aria-label="Agregar 1 o 2 bots"
                  >
                    {botCount === 0 ? '+Bots' : `🤖 +${botCount}`}
                  </button>
                )}
              </div>
            );
          })()}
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
          {hud.bossPhase >= 2 && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                sorryRef.current();
              }}
              disabled={hud.sorryCd > 0}
              className={`min-h-[54px] min-w-[198px] px-4 border-[3px] border-white rounded-2xl font-pixel text-xs flex items-center justify-center gap-2 transition-transform active:scale-95 ${
                hud.sorryCd > 0
                  ? 'bg-[#6b21a8]/55 text-white/75 cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#ec4899] via-[#f59e0b] to-[#a855f7] text-white shadow-[0_4px_16px_rgba(236,72,153,0.65)]'
              }`}
            >
              <span className="text-lg">🙏</span>
              <span>{hud.sorryCd > 0 ? `PERDÓN (${hud.sorryCd.toFixed(1)}s)` : 'PERDÓN'}</span>
            </button>
          )}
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
              className="min-h-[70px] min-w-[116px] px-2.5 bg-gradient-to-br from-[#0284c7]/88 to-[#38bdf8]/82 active:from-[#0369a1] active:scale-95 transition-transform border-[3px] border-white shadow-[0_4px_14px_rgba(56,189,248,0.55)] rounded-2xl font-pixel text-[10px] text-white flex flex-col items-center justify-center leading-tight text-center"
            >
              <span className="text-lg">💨</span>
              <span>Córrele</span>
              <span>mamasita</span>
            </button>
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
              className="min-h-[70px] min-w-[112px] px-3 bg-[#f59e0b]/85 active:bg-[#d97706] active:scale-95 transition-transform border-[3px] border-white shadow-[0_4px_12px_rgba(245,158,11,0.5)] rounded-2xl font-pixel text-xs text-[#1c1002] flex flex-col items-center justify-center leading-tight"
            >
              <span className="text-xl">↘️</span>
              <span>RESBALÓN</span>
            </button>
          </div>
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
            className="min-h-[74px] min-w-[198px] px-4 bg-[#ec4899]/88 active:bg-[#db2777] active:scale-95 transition-transform border-[3px] border-white shadow-[0_4px_16px_rgba(236,72,153,0.6)] rounded-2xl font-pixel text-sm text-white flex items-center justify-center gap-2"
          >
            <span className="text-2xl">⬆️</span>
            <span>SALTAR</span>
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
            <div className="flex flex-wrap gap-2 justify-center pt-1">
              {phase === 'victory' && onOpenNivel2 && (
                <button
                  type="button"
                  onClick={onOpenNivel2}
                  className="w-full min-h-[46px] bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] hover:brightness-110 border-2 border-white rounded-xl font-pixel text-xs text-white"
                >
                  Nivel 2: Papá ▶
                </button>
              )}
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
