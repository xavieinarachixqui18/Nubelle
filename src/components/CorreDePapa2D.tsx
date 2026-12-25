import React, { useEffect, useRef, useState } from 'react';
import { X, Volume2, VolumeX } from 'lucide-react';
import type { CharacterId } from '../three/buildBlackDogModel';
import type { CorreMamaRemotePeer } from './CorreDeMama2D';
import { drawFighterSprite32, type FighterPose } from '../utils/fighterSprites32';

export interface CorreDePapa2DProps {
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
  onSwitchToNivel1?: () => void;
  onClose: () => void;
}

type NahualForm = 'wolf' | 'owl' | 'jaguar' | 'snake';

interface NahualMeta {
  emoji: string;
  short: string;
  accent: string;
  glowKey: GlowKey;
}

const NAHUAL_META: Record<NahualForm, NahualMeta> = {
  wolf: { emoji: '🐺', short: 'LOBO', accent: '#38bdf8', glowKey: 'coolMoon' },
  owl: { emoji: '🦉', short: 'BÚHO', accent: '#fde047', glowKey: 'warmLamp' },
  jaguar: { emoji: '🐆', short: 'JAGUAR', accent: '#fb923c', glowKey: 'amberSconce' },
  snake: { emoji: '🐍', short: 'SERPIENTE', accent: '#34d399', glowKey: 'emerald' },
};

const NAHUAL_ORDER: NahualForm[] = ['wolf', 'owl', 'jaguar', 'snake'];

// EXACT 1:1 rules & proportions with Nivel 1 (CorreDeMama2D)
const PHASE_LEN = 7000;
const PHASE3_LEN = 14000;
const PHASE2_START = PHASE_LEN;
const PHASE3_START = PHASE_LEN * 2;
const TRACK_LEN = PHASE3_START + PHASE3_LEN;
const HUG_X = PHASE3_START + Math.round(PHASE3_LEN * 0.78);

const RAINBOW_COLORS = ['#ff4d6d', '#ff9e00', '#ffe600', '#38d39f', '#38bdf8', '#a855f7'];

const DAD_SHOUT_PHRASES = [
  'INARAAAAA!!',
  '¡¡MI TELEVISIÓN!!',
  '¡ESTA NIÑAAAA!!',
  '¡¡CRIAAAAA!!',
  '¡¡CON LA TELE NO!!',
  '¡¡QUIÉN PATEÓ?!',
  '¡¡ACÁ VEN!!',
];

interface ObstacleItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
  high: boolean;
  hit: boolean;
  broken: boolean;
  breakTime: number;
  pickedByDad: boolean;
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
  targetFloor: 1 | 2;
}

interface SorryShot {
  x: number;
  y: number;
  vx: number;
  hit: boolean;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'spark' | 'dust' | 'smoke' | 'fizz' | 'heart' | 'glass';
}

interface Afterimage {
  x: number;
  y: number;
  pose: FighterPose;
  life: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  color: string;
}

type GlowKey =
  | 'warmLamp'
  | 'amberSconce'
  | 'coolMoon'
  | 'tvCyan'
  | 'emerald'
  | 'purpleNahual'
  | 'pinkHug'
  | 'goldHug'
  | 'redAlarm'
  | 'whiteSoft';

interface BakedLightingRig {
  glows: Record<GlowKey, HTMLCanvasElement>;
  coneWarm: HTMLCanvasElement;
  coneMoon: HTMLCanvasElement;
  coneRed: HTMLCanvasElement;
  tileW: number;
  tileH: number;
  roomTile: HTMLCanvasElement;
  roomLightMap: HTMLCanvasElement;
  roomAdditive: HTMLCanvasElement;
  upperTile: HTMLCanvasElement;
  upperAdditive: HTMLCanvasElement;
}

function getBossPhase(x: number): 1 | 2 | 3 {
  if (x >= PHASE3_START) return 3;
  if (x >= PHASE2_START) return 2;
  return 1;
}

function makeGlowSprite(
  size: number,
  stops: Array<[number, string]>
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function makeConeSprite(
  w: number,
  h: number,
  topColor: string,
  midColor: string
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) return c;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.55, midColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(w * 0.36, 0);
  g.lineTo(w * 0.64, 0);
  g.lineTo(w * 0.96, h);
  g.lineTo(w * 0.04, h);
  g.closePath();
  g.fill();
  return c;
}

/**
 * Precalculates ALL offscreen light maps, volumetric cones, room albedo,
 * and additive glow layers ONCE at startup so runtime stays ultra-crisp at 60 FPS!
 */
function buildBakedLightingRig(): BakedLightingRig {
  const glows: Record<GlowKey, HTMLCanvasElement> = {
    warmLamp: makeGlowSprite(256, [
      [0, 'rgba(255, 240, 190, 0.95)'],
      [0.2, 'rgba(255, 196, 98, 0.58)'],
      [0.52, 'rgba(245, 130, 48, 0.22)'],
      [1, 'rgba(245, 130, 48, 0)'],
    ]),
    amberSconce: makeGlowSprite(220, [
      [0, 'rgba(255, 224, 160, 0.9)'],
      [0.28, 'rgba(251, 146, 60, 0.45)'],
      [0.65, 'rgba(194, 65, 12, 0.14)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    coolMoon: makeGlowSprite(256, [
      [0, 'rgba(219, 242, 255, 0.85)'],
      [0.26, 'rgba(96, 178, 255, 0.42)'],
      [0.62, 'rgba(30, 64, 175, 0.14)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    tvCyan: makeGlowSprite(280, [
      [0, 'rgba(224, 248, 255, 0.96)'],
      [0.22, 'rgba(56, 189, 248, 0.62)'],
      [0.55, 'rgba(14, 116, 144, 0.22)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    emerald: makeGlowSprite(220, [
      [0, 'rgba(209, 250, 229, 0.85)'],
      [0.28, 'rgba(52, 211, 153, 0.45)'],
      [0.65, 'rgba(6, 95, 70, 0.14)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    purpleNahual: makeGlowSprite(260, [
      [0, 'rgba(243, 214, 255, 0.9)'],
      [0.26, 'rgba(168, 85, 247, 0.52)'],
      [0.62, 'rgba(88, 28, 135, 0.16)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    pinkHug: makeGlowSprite(260, [
      [0, 'rgba(255, 228, 242, 0.96)'],
      [0.25, 'rgba(244, 114, 182, 0.6)'],
      [0.6, 'rgba(190, 24, 93, 0.2)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    goldHug: makeGlowSprite(280, [
      [0, 'rgba(255, 252, 215, 0.98)'],
      [0.26, 'rgba(250, 204, 21, 0.62)'],
      [0.58, 'rgba(217, 119, 6, 0.2)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    redAlarm: makeGlowSprite(220, [
      [0, 'rgba(254, 202, 202, 0.9)'],
      [0.25, 'rgba(239, 68, 68, 0.55)'],
      [0.62, 'rgba(153, 27, 27, 0.16)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    whiteSoft: makeGlowSprite(180, [
      [0, 'rgba(255,255,255,0.85)'],
      [0.35, 'rgba(226,232,240,0.28)'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  };

  const coneWarm = makeConeSprite(220, 320, 'rgba(255, 222, 130, 0.36)', 'rgba(251, 146, 60, 0.11)');
  const coneMoon = makeConeSprite(240, 340, 'rgba(186, 230, 253, 0.24)', 'rgba(56, 189, 248, 0.08)');
  const coneRed = makeConeSprite(220, 300, 'rgba(254, 202, 202, 0.28)', 'rgba(239, 68, 68, 0.09)');

  const tileW = 1280;
  const tileH = 520;
  const floorY = 396; // floor line inside the tile canvas

  // 1) Pre-baked ALBEDO room chunk (dim cozy modern house hallway + living/study/dining bays)
  const roomTile = document.createElement('canvas');
  roomTile.width = tileW;
  roomTile.height = tileH;
  const g = roomTile.getContext('2d')!;

  // Deep moody slate-indigo wallpaper
  const wallGrad = g.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, '#070a14');
  wallGrad.addColorStop(0.28, '#10182b');
  wallGrad.addColorStop(0.75, '#172036');
  wallGrad.addColorStop(1, '#0e1424');
  g.fillStyle = wallGrad;
  g.fillRect(0, 0, tileW, floorY);

  // Subtle vertical wallpaper stripes
  g.fillStyle = 'rgba(255,255,255,0.018)';
  for (let x = 0; x < tileW; x += 32) {
    g.fillRect(x, 0, 12, floorY);
  }

  // Ceiling crown molding
  g.fillStyle = '#090d1a';
  g.fillRect(0, 0, tileW, 28);
  g.fillStyle = '#24324f';
  g.fillRect(0, 28, tileW, 5);
  g.fillStyle = '#050810';
  g.fillRect(0, 33, tileW, 4);

  // Wainscoting lower wall panels
  const wainY = floorY - 102;
  g.fillStyle = '#111829';
  g.fillRect(0, wainY, tileW, 102);
  g.fillStyle = '#2b3b5c';
  g.fillRect(0, wainY, tileW, 5);
  g.strokeStyle = '#23314d';
  g.lineWidth = 2;
  for (let x = 18; x < tileW; x += 96) {
    g.strokeRect(x, wainY + 16, 72, 68);
  }

  // Baseboard
  g.fillStyle = '#0c111e';
  g.fillRect(0, floorY - 16, tileW, 16);
  g.fillStyle = '#334155';
  g.fillRect(0, floorY - 16, tileW, 2);

  // Hardwood floor with depth sheen
  const flGrad = g.createLinearGradient(0, floorY, 0, tileH);
  flGrad.addColorStop(0, '#1e140e');
  flGrad.addColorStop(0.25, '#2b1c12');
  flGrad.addColorStop(0.7, '#1a110b');
  flGrad.addColorStop(1, '#090604');
  g.fillStyle = flGrad;
  g.fillRect(0, floorY, tileW, tileH - floorY);
  g.strokeStyle = 'rgba(0,0,0,0.42)';
  g.lineWidth = 1.5;
  for (let py = floorY + 18; py < tileH; py += 22) {
    g.beginPath();
    g.moveTo(0, py);
    g.lineTo(tileW, py);
    g.stroke();
  }
  for (let py = floorY; py < tileH; py += 22) {
    const off = ((py / 22) | 0) % 2 === 0 ? 0 : 64;
    for (let px = off; px < tileW; px += 128) {
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px, Math.min(tileH, py + 22));
      g.stroke();
    }
  }

  // Subtle architectural columns dividing room bays
  for (const colX of [0, 420, 860]) {
    g.fillStyle = '#0d1322';
    g.fillRect(colX, 0, 22, floorY);
    g.fillStyle = '#253351';
    g.fillRect(colX + 20, 0, 2, floorY);
  }

  // --- BAY 1 (0..420): Tall moonlit living-room window + framed family art + standing lamp ---
  const win1X = 110;
  const winY = 92;
  const winW = 160;
  const winH = 164;
  // Night sky inside window
  const skyG = g.createLinearGradient(win1X, winY, win1X, winY + winH);
  skyG.addColorStop(0, '#09142c');
  skyG.addColorStop(0.55, '#132a52');
  skyG.addColorStop(1, '#1e3a6e');
  g.fillStyle = skyG;
  g.fillRect(win1X, winY, winW, winH);
  // Moon & stars
  g.fillStyle = '#e0f2fe';
  g.beginPath();
  g.arc(win1X + 118, winY + 38, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#132a52';
  g.beginPath();
  g.arc(win1X + 124, winY + 33, 13, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(224,242,254,0.85)';
  for (const [sx, sy, sr] of [
    [22, 24, 1.5], [52, 40, 1.2], [80, 20, 1.8], [38, 80, 1.3], [134, 72, 1.2], [95, 58, 1.1],
  ]) {
    g.beginPath();
    g.arc(win1X + sx, winY + sy, sr, 0, Math.PI * 2);
    g.fill();
  }
  // Distant tree silhouette
  g.fillStyle = '#081224';
  g.beginPath();
  g.arc(win1X + 46, winY + winH - 12, 34, 0, Math.PI * 2);
  g.arc(win1X + 92, winY + winH - 6, 28, 0, Math.PI * 2);
  g.fill();
  // Window mullions & frame + curtains
  g.strokeStyle = '#334155';
  g.lineWidth = 7;
  g.strokeRect(win1X, winY, winW, winH);
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(win1X + winW / 2, winY);
  g.lineTo(win1X + winW / 2, winY + winH);
  g.moveTo(win1X, winY + winH / 2);
  g.lineTo(win1X + winW, winY + winH / 2);
  g.stroke();
  g.fillStyle = '#1f293d';
  g.fillRect(win1X - 24, winY - 10, 24, winH + 62);
  g.fillRect(win1X + winW, winY - 10, 24, winH + 62);

  // Standing warm floor lamp next to window
  g.fillStyle = '#475569';
  g.fillRect(326, floorY - 150, 5, 150);
  g.fillRect(310, floorY - 8, 36, 8);
  g.fillStyle = '#fde68a';
  g.beginPath();
  g.moveTo(311, floorY - 146);
  g.lineTo(346, floorY - 146);
  g.lineTo(339, floorY - 182);
  g.lineTo(318, floorY - 182);
  g.closePath();
  g.fill();
  g.strokeStyle = '#d97706';
  g.lineWidth = 2;
  g.stroke();

  // Warm wall sconce at x=64
  const drawWallSconce = (sx: number, sy: number) => {
    g.fillStyle = '#334155';
    g.fillRect(sx - 5, sy, 10, 14);
    g.fillStyle = '#fef08a';
    g.beginPath();
    g.moveTo(sx - 12, sy);
    g.lineTo(sx + 12, sy);
    g.lineTo(sx + 8, sy - 20);
    g.lineTo(sx - 8, sy - 20);
    g.closePath();
    g.fill();
  };
  drawWallSconce(64, 170);

  // --- BAY 2 (420..860): Cozy bookshelf, hallway door glowing emerald/amber, framed portraits ---
  // Bookshelf
  g.fillStyle = '#241812';
  g.fillRect(468, floorY - 184, 108, 184);
  g.strokeStyle = '#3e291d';
  g.lineWidth = 3;
  g.strokeRect(468, floorY - 184, 108, 184);
  const bookColors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4', '#f472b6'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = floorY - 148 + shelf * 40;
    g.fillStyle = '#3e291d';
    g.fillRect(470, sy + 28, 104, 6);
    for (let bx = 476, bi = shelf; bx < 562; bx += 11, bi++) {
      const bh = 18 + ((bi * 7) % 10);
      g.fillStyle = bookColors[bi % bookColors.length];
      g.fillRect(bx, sy + 28 - bh, 8, bh);
    }
  }
  // Small glowing digital clock / LED strip on bookshelf
  g.fillStyle = '#22d3ee';
  g.fillRect(508, floorY - 196, 28, 10);

  // Ajar kitchen doorway spilling warm-emerald nightlight
  const doorX = 636;
  g.fillStyle = '#091815';
  g.fillRect(doorX, floorY - 220, 96, 220);
  const doorGlow = g.createLinearGradient(doorX, floorY - 220, doorX + 96, floorY);
  doorGlow.addColorStop(0, 'rgba(52,211,153,0.18)');
  doorGlow.addColorStop(1, 'rgba(250,204,21,0.22)');
  g.fillStyle = doorGlow;
  g.fillRect(doorX + 6, floorY - 214, 52, 214);
  g.fillStyle = '#1f293d';
  g.fillRect(doorX + 58, floorY - 214, 34, 214);
  g.strokeStyle = '#334155';
  g.lineWidth = 5;
  g.strokeRect(doorX, floorY - 220, 96, 220);
  g.fillStyle = '#facc15';
  g.beginPath();
  g.arc(doorX + 66, floorY - 102, 4, 0, Math.PI * 2);
  g.fill();

  drawWallSconce(794, 166);

  // Framed paintings
  const drawFrame = (fx: number, fy: number, fw: number, fh: number, accent: string) => {
    g.fillStyle = '#3b2c20';
    g.fillRect(fx, fy, fw, fh);
    g.fillStyle = '#121b2f';
    g.fillRect(fx + 5, fy + 5, fw - 10, fh - 10);
    g.fillStyle = accent;
    g.beginPath();
    g.arc(fx + fw * 0.65, fy + fh * 0.36, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.moveTo(fx + 5, fy + fh - 5);
    g.lineTo(fx + fw * 0.38, fy + fh * 0.48);
    g.lineTo(fx + fw * 0.72, fy + fh - 5);
    g.closePath();
    g.fill();
  };
  drawFrame(590, 96, 36, 48, '#38bdf8');
  drawFrame(752, 108, 44, 34, '#f59e0b');

  // --- BAY 3 (860..1280): Study desk w/ glowing cyan monitor, window & string fairy lights ---
  const win2X = 918;
  g.fillStyle = skyG;
  g.fillRect(win2X, winY + 8, 128, 146);
  g.strokeStyle = '#334155';
  g.lineWidth = 6;
  g.strokeRect(win2X, winY + 8, 128, 146);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(win2X + 64, winY + 8);
  g.lineTo(win2X + 64, winY + 154);
  g.stroke();

  // Desk with glowing cyan PC monitor & desk lamp
  g.fillStyle = '#2a1d15';
  g.fillRect(1080, floorY - 76, 152, 10);
  g.fillRect(1088, floorY - 66, 10, 66);
  g.fillRect(1214, floorY - 66, 10, 66);
  // Monitor
  g.fillStyle = '#0f172a';
  g.fillRect(1126, floorY - 128, 66, 42);
  g.fillStyle = '#38bdf8';
  g.fillRect(1130, floorY - 124, 58, 34);
  g.fillStyle = '#0ea5e9';
  g.fillRect(1134, floorY - 118, 28, 5);
  g.fillRect(1134, floorY - 109, 44, 4);
  g.fillRect(1134, floorY - 101, 34, 4);
  g.fillStyle = '#334155';
  g.fillRect(1154, floorY - 86, 10, 10);
  // Tiny pink-neon desk lamp
  g.fillStyle = '#f472b6';
  g.beginPath();
  g.arc(1098, floorY - 102, 10, Math.PI, 0);
  g.fill();
  g.fillStyle = '#64748b';
  g.fillRect(1096, floorY - 102, 3, 26);

  drawWallSconce(1252, 168);

  // Subtle decorative string lights draped across ceiling
  g.strokeStyle = 'rgba(148,163,184,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  for (let x = 0; x <= tileW; x += 16) {
    const sag = Math.sin(((x % 320) / 320) * Math.PI) * 34;
    if (x === 0) g.moveTo(x, 38 + sag);
    else g.lineTo(x, 38 + sag);
  }
  g.stroke();
  for (let x = 22; x < tileW; x += 40) {
    const sag = Math.sin(((x % 320) / 320) * Math.PI) * 34;
    const bulbColor =
      x % 120 === 22 ? '#fde047' : x % 120 === 62 ? '#38bdf8' : '#f472b6';
    g.fillStyle = bulbColor;
    g.beginPath();
    g.arc(x, 41 + sag, 3.6, 0, Math.PI * 2);
    g.fill();
  }

  // Soft baseboard warm LED strip hint along floor edge
  const ledGrad = g.createLinearGradient(0, 0, tileW, 0);
  ledGrad.addColorStop(0, 'rgba(56,189,248,0.45)');
  ledGrad.addColorStop(0.33, 'rgba(244,114,182,0.4)');
  ledGrad.addColorStop(0.66, 'rgba(52,211,153,0.4)');
  ledGrad.addColorStop(1, 'rgba(56,189,248,0.45)');
  g.fillStyle = ledGrad;
  g.fillRect(0, floorY - 3, tileW, 3);

  // 2) Pre-baked MULTIPLICATIVE LIGHTMAP chunk (punches realistic bright pools through deep darkness!)
  const roomLightMap = document.createElement('canvas');
  roomLightMap.width = tileW;
  roomLightMap.height = tileH;
  const lm = roomLightMap.getContext('2d')!;
  // Rich moody ambient darkness (still clearly readable silhouettes!)
  lm.fillStyle = '#334066';
  lm.fillRect(0, 0, tileW, tileH);
  lm.globalCompositeOperation = 'lighter';
  const punchPool = (cx: number, cy: number, r: number, col: string) => {
    const pg = lm.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    pg.addColorStop(0, col);
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    lm.fillStyle = pg;
    lm.beginPath();
    lm.arc(cx, cy, r, 0, Math.PI * 2);
    lm.fill();
  };
  punchPool(64, 155, 190, 'rgba(255, 200, 110, 0.9)');
  punchPool(190, 210, 250, 'rgba(130, 200, 255, 0.85)');
  punchPool(328, 250, 250, 'rgba(255, 210, 125, 0.95)');
  punchPool(522, 230, 165, 'rgba(70, 220, 255, 0.72)');
  punchPool(684, 285, 250, 'rgba(120, 255, 195, 0.82)');
  punchPool(794, 155, 185, 'rgba(255, 195, 110, 0.85)');
  punchPool(982, 200, 220, 'rgba(120, 195, 255, 0.82)');
  punchPool(1158, 280, 235, 'rgba(70, 210, 255, 0.92)');
  punchPool(1252, 155, 185, 'rgba(255, 195, 110, 0.85)');
  // Floor bounce light
  punchPool(190, floorY + 26, 200, 'rgba(120, 190, 255, 0.48)');
  punchPool(328, floorY + 18, 175, 'rgba(255, 200, 110, 0.6)');
  punchPool(668, floorY + 24, 195, 'rgba(110, 255, 185, 0.52)');
  punchPool(1158, floorY + 22, 190, 'rgba(65, 205, 255, 0.56)');

  // 3) Pre-baked ADDITIVE BLOOM & VOLUMETRIC CONES chunk (one single blit per screen tile!)
  const roomAdditive = document.createElement('canvas');
  roomAdditive.width = tileW;
  roomAdditive.height = tileH;
  const ad = roomAdditive.getContext('2d')!;
  ad.globalCompositeOperation = 'lighter';
  // Volumetric moonbeams slanted across living room windows
  ad.save();
  ad.translate(190, 108);
  ad.rotate(-0.22);
  ad.drawImage(coneMoon, -130, 0, 260, 355);
  ad.restore();
  ad.save();
  ad.translate(982, 114);
  ad.rotate(-0.2);
  ad.drawImage(coneMoon, -118, 0, 236, 330);
  ad.restore();
  // Standing lamp warm cone + halo + floor reflection
  ad.drawImage(coneWarm, 218, 232, 220, 195);
  ad.drawImage(glows.warmLamp, 328 - 135, floorY - 165 - 135, 270, 270);
  ad.globalAlpha = 0.42;
  ad.drawImage(glows.warmLamp, 328 - 160, floorY - 24, 320, 80);
  ad.globalAlpha = 1;
  // Wall sconces halos
  for (const sx of [64, 794, 1252]) {
    ad.drawImage(glows.amberSconce, sx - 105, 154 - 105, 210, 210);
  }
  // Bookshelf cyan LED glow
  ad.globalAlpha = 0.52;
  ad.drawImage(glows.tvCyan, 522 - 80, floorY - 190 - 80, 160, 160);
  // Doorway emerald light spill onto floor
  ad.globalAlpha = 0.58;
  ad.drawImage(glows.emerald, 666 - 140, floorY - 108 - 140, 280, 280);
  ad.globalAlpha = 0.36;
  ad.drawImage(glows.emerald, 668 - 170, floorY - 24, 340, 74);
  // Study monitor cyan glow + pink desk lamp glow
  ad.globalAlpha = 0.72;
  ad.drawImage(glows.tvCyan, 1158 - 130, floorY - 110 - 130, 260, 260);
  ad.globalAlpha = 0.52;
  ad.drawImage(glows.pinkHug, 1098 - 80, floorY - 102 - 80, 160, 160);
  ad.globalAlpha = 0.34;
  ad.drawImage(glows.tvCyan, 1158 - 150, floorY - 22, 300, 68);
  // Fairy light halos along ceiling
  for (let x = 22; x < tileW; x += 40) {
    const sag = Math.sin(((x % 320) / 320) * Math.PI) * 34;
    const key: GlowKey =
      x % 120 === 22 ? 'warmLamp' : x % 120 === 62 ? 'tvCyan' : 'pinkHug';
    ad.globalAlpha = 0.45;
    ad.drawImage(glows[key], x - 26, 41 + sag - 26, 52, 52);
  }
  ad.globalAlpha = 1;

  // 4) Pre-baked 2ND FLOOR CUTAWAY (for 4-player mode)
  const upperTile = document.createElement('canvas');
  upperTile.width = tileW;
  upperTile.height = 170;
  const u = upperTile.getContext('2d')!;
  const uWall = u.createLinearGradient(0, 0, 0, 138);
  uWall.addColorStop(0, '#070b18');
  uWall.addColorStop(1, '#151e34');
  u.fillStyle = uWall;
  u.fillRect(0, 0, tileW, 138);
  u.fillStyle = '#0c1222';
  u.fillRect(0, 138, tileW, 32);
  u.fillStyle = '#334155';
  u.fillRect(0, 138, tileW, 4);
  // Balcony railing
  u.strokeStyle = 'rgba(148,163,184,0.35)';
  u.lineWidth = 2;
  for (let x = 0; x < tileW; x += 44) {
    u.beginPath();
    u.moveTo(x, 114);
    u.lineTo(x, 138);
    u.stroke();
  }
  u.fillStyle = '#475569';
  u.fillRect(0, 112, tileW, 4);
  // Cozy bedroom windows + bedside lamps on upper floor
  for (const wx of [180, 560, 960]) {
    u.fillStyle = '#0d2246';
    u.fillRect(wx, 28, 92, 62);
    u.strokeStyle = '#334155';
    u.lineWidth = 4;
    u.strokeRect(wx, 28, 92, 62);
    u.fillStyle = '#fde68a';
    u.fillRect(wx + 128, 80, 22, 16);
    u.fillStyle = '#475569';
    u.fillRect(wx + 137, 96, 4, 24);
  }

  const upperAdditive = document.createElement('canvas');
  upperAdditive.width = tileW;
  upperAdditive.height = 170;
  const ua = upperAdditive.getContext('2d')!;
  ua.globalCompositeOperation = 'lighter';
  for (const wx of [180, 560, 960]) {
    ua.globalAlpha = 0.45;
    ua.drawImage(glows.coolMoon, wx + 46 - 90, 58 - 90, 180, 180);
    ua.globalAlpha = 0.65;
    ua.drawImage(glows.warmLamp, wx + 139 - 90, 88 - 90, 180, 180);
  }
  ua.globalAlpha = 1;

  return {
    glows,
    coneWarm,
    coneMoon,
    coneRed,
    tileW,
    tileH,
    roomTile,
    roomLightMap,
    roomAdditive,
    upperTile,
    upperAdditive,
  };
}

function makeDadSoundPlayer() {
  let ctx: AudioContext | null = null;
  const ensure = () => {
    if (!ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  };
  const tone = (
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    en: boolean,
    v: number
  ) => {
    const ac = ensure();
    if (!en || !ac) return;
    const now = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gain * v, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  };
  const noiseBurst = (dur: number, filterHz: number, gain: number, en: boolean, v: number) => {
    const ac = ensure();
    if (!en || !ac) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filt = ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = filterHz;
    filt.Q.value = 1.4;
    const g = ac.createGain();
    g.gain.value = gain * v;
    src.connect(filt);
    filt.connect(g);
    g.connect(ac.destination);
    src.start();
  };

  return {
    jump: (en: boolean, v: number) => tone(240, 520, 0.14, 'triangle', 0.13, en, v),
    slide: (en: boolean, v: number) => noiseBurst(0.22, 1100, 0.13, en, v),
    hurt: (en: boolean, v: number) => {
      tone(220, 80, 0.2, 'sawtooth', 0.16, en, v);
      noiseBurst(0.14, 650, 0.12, en, v);
    },
    soda: (en: boolean, v: number) => {
      tone(520, 1080, 0.22, 'sine', 0.14, en, v);
      setTimeout(() => tone(780, 1420, 0.18, 'triangle', 0.1, en, v), 60);
    },
    pizza: (en: boolean, v: number) => {
      tone(392, 523.25, 0.14, 'triangle', 0.13, en, v);
      setTimeout(() => tone(523.25, 659.25, 0.18, 'sine', 0.12, en, v), 70);
    },
    throwProp: (en: boolean, v: number) => tone(320, 120, 0.14, 'sawtooth', 0.1, en, v),
    objectBreak: (en: boolean, v: number) => {
      noiseBurst(0.22, 920, 0.18, en, v);
      tone(190, 72, 0.18, 'square', 0.12, en, v);
    },
    lampExplode: (en: boolean, v: number) => {
      noiseBurst(0.32, 2400, 0.22, en, v);
      tone(880, 140, 0.24, 'sawtooth', 0.15, en, v);
      setTimeout(() => noiseBurst(0.16, 3600, 0.15, en, v), 55);
    },
    tvCrash: (en: boolean, v: number) => {
      noiseBurst(0.55, 2200, 0.28, en, v);
      tone(150, 42, 0.5, 'sawtooth', 0.22, en, v);
      setTimeout(() => tone(1850, 420, 0.3, 'square', 0.08, en, v), 80);
      setTimeout(() => noiseBurst(0.28, 3800, 0.18, en, v), 120);
    },
    dadRoar: (en: boolean, v: number, variant?: number) => {
      const ac = ensure();
      if (!en || !ac) return;
      const pick = variant ?? Math.floor(Math.random() * 4);
      const profiles = [
        { f0: 145, f1: 235, f2: 112, dur: 0.54, filt: 720 },
        { f0: 175, f1: 290, f2: 126, dur: 0.46, filt: 890 },
        { f0: 128, f1: 210, f2: 88, dur: 0.62, filt: 640 },
        { f0: 195, f1: 315, f2: 142, dur: 0.44, filt: 960 },
      ];
      const pr = profiles[pick % profiles.length];
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'square';
      osc.frequency.setValueAtTime(pr.f0, now);
      osc.frequency.linearRampToValueAtTime(pr.f1, now + pr.dur * 0.32);
      osc.frequency.exponentialRampToValueAtTime(pr.f2, now + pr.dur);
      osc2.frequency.setValueAtTime(pr.f0 * 1.015, now);
      osc2.frequency.linearRampToValueAtTime(pr.f1 * 0.99, now + pr.dur * 0.35);
      osc2.frequency.exponentialRampToValueAtTime(pr.f2 * 1.01, now + pr.dur);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(pr.filt, now);
      filt.frequency.exponentialRampToValueAtTime(pr.filt * 1.65, now + pr.dur * 0.35);
      filt.Q.value = 2.6;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.2 * v, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + pr.dur);
      osc.connect(filt);
      osc2.connect(filt);
      filt.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + pr.dur + 0.02);
      osc2.stop(now + pr.dur + 0.02);
    },
    sorryLaunch: (en: boolean, v: number) => {
      tone(587.33, 880, 0.16, 'triangle', 0.14, en, v);
      setTimeout(() => tone(880, 1174.66, 0.14, 'sine', 0.12, en, v), 55);
    },
    sorryHit: (en: boolean, v: number) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
        setTimeout(() => tone(n, n * 1.03, 0.24, 'sine', 0.14, en, v), idx * 45);
      });
    },
    nahualMorph: (en: boolean, v: number) => {
      tone(110, 460, 0.22, 'sawtooth', 0.17, en, v);
      setTimeout(() => tone(460, 96, 0.3, 'sawtooth', 0.14, en, v), 160);
      setTimeout(() => tone(640, 1080, 0.22, 'triangle', 0.09, en, v), 100);
    },
    hugWarm: (en: boolean, v: number) => {
      [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((n, i) => {
        setTimeout(() => tone(n, n * 1.01, 0.6, 'sine', 0.11, en, v), i * 110);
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

  const floorItems = [
    { kind: 'chair', label: 'Silla', w: 50, h: 60, color: '#9a5b2c', accent: '#ef4444' },
    { kind: 'bed', label: 'Cama', w: 86, h: 48, color: '#3b82f6', accent: '#f8fafc' },
    { kind: 'plant_pot', label: 'Maceta', w: 46, h: 56, color: '#ea580c', accent: '#22c55e' },
    { kind: 'toy', label: 'Juguetes', w: 58, h: 44, color: '#facc15', accent: '#ec4899' },
  ];
  const highItems = [
    { kind: 'hanging_lamp', label: 'Lámpara', w: 58, h: 44, color: '#fde047', accent: '#f59e0b' },
    { kind: 'hanging_pot', label: 'Maceta colgante', w: 52, h: 46, color: '#c2410c', accent: '#16a34a' },
    { kind: 'christmas_ornament', label: 'Adorno navideño', w: 66, h: 44, color: '#dc2626', accent: '#fde047' },
  ];

  const multiFactor = multiSpacing ? 1.3 : 1.0;

  for (let ph = 0; ph < 3; ph++) {
    const baseOff = ph === 2 ? PHASE3_START : ph * PHASE_LEN;
    const phLen = ph === 2 ? PHASE3_LEN : PHASE_LEN;
    const phase3Extra = ph === 2 ? 1.3 : 1.0;
    const step = Math.round((ph === 0 ? 270 : ph === 1 ? 245 : 230) * 1.3 * multiFactor * phase3Extra);
    const startOffset = ph === 0 ? 390 : 140;
    for (let x = startOffset; x < phLen - 160; x += step) {
      const absX = baseOff + x + ((oid * 29) % 36);
      if (Math.abs(absX - HUG_X) < 200) continue;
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
        high: isHigh,
        hit: false,
        broken: false,
        breakTime: 0,
        pickedByDad: false,
        label: pick.label,
        color: pick.color,
        accent: pick.accent,
      });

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
        high: uHigh,
        hit: false,
        broken: false,
        breakTime: 0,
        pickedByDad: false,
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

/**
 * Draws Dad's distinctive thick black rectangular eyeglasses
 * (modeled after the user's photo — glossy frame, silver hinge pins, reflections!)
 */
function drawDadGlasses2D(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  glowEyeColor?: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle lens fill + diagonal glass sheen
  const drawLens = (lx: number) => {
    ctx.fillStyle = glowEyeColor ? 'rgba(15,23,42,0.28)' : 'rgba(205,238,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(lx, -7, 17, 13, [2, 2, 5, 5]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx + 3, 3);
    ctx.lineTo(lx + 11, -5);
    ctx.stroke();
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(lx + 8, 4);
    ctx.lineTo(lx + 14, -2);
    ctx.stroke();
  };
  drawLens(-19);
  drawLens(2);

  // Thick glossy black rectangular frame + bridge
  ctx.strokeStyle = '#090b10';
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-19, -7, 17, 13, [2, 2, 5, 5]);
  ctx.roundRect(2, -7, 17, 13, [2, 2, 5, 5]);
  ctx.stroke();

  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-2, -3);
  ctx.quadraticCurveTo(0, -5, 2, -3);
  ctx.stroke();

  // Slightly bolder top browline
  ctx.fillStyle = '#090b10';
  ctx.fillRect(-20, -8.5, 19, 3);
  ctx.fillRect(1, -8.5, 19, 3);

  // Silver temple hinge pins
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-21, -4.5, 2.2, 2.2);
  ctx.fillRect(18.8, -4.5, 2.2, 2.2);

  ctx.restore();
}

/**
 * Draws Dad's sculpted head inspired directly by the attached photo:
 * short neat jet-black hair, warm olive-tan skin, trimmed stubble/beard shadow,
 * defined eyebrows, expressive eyes, and black rectangular eyeglasses.
 */
function drawDadHead2D(
  ctx: CanvasRenderingContext2D,
  mode: 'calm' | 'angry' | 'scream' | 'smile' | 'stunned',
  t: number,
  scale = 1
) {
  ctx.save();
  ctx.scale(scale, scale);

  // Neck
  ctx.fillStyle = '#b47b54';
  ctx.fillRect(-8, 12, 16, 12);

  // Ears
  ctx.fillStyle = '#bf8660';
  ctx.beginPath();
  ctx.ellipse(-20, -1, 4.5, 7, -0.15, 0, Math.PI * 2);
  ctx.ellipse(20, -1, 4.5, 7, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Face oval-square shape with warm olive-tan gradient
  const fg = ctx.createRadialGradient(-4, -8, 4, 0, 2, 26);
  fg.addColorStop(0, '#dba983');
  fg.addColorStop(0.6, '#c99068');
  fg.addColorStop(1, '#a76e47');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-19, -12);
  ctx.quadraticCurveTo(-20, 12, -11, 20);
  ctx.quadraticCurveTo(0, 26, 11, 20);
  ctx.quadraticCurveTo(20, 12, 19, -12);
  ctx.quadraticCurveTo(18, -26, 0, -26);
  ctx.quadraticCurveTo(-18, -26, -19, -12);
  ctx.closePath();
  ctx.fill();

  // Light trimmed stubble / beard shadow across jaw, chin & upper lip
  ctx.fillStyle = 'rgba(28,22,20,0.22)';
  ctx.beginPath();
  ctx.moveTo(-17, 4);
  ctx.quadraticCurveTo(-16, 17, -10, 21);
  ctx.quadraticCurveTo(0, 26, 10, 21);
  ctx.quadraticCurveTo(16, 17, 17, 4);
  ctx.quadraticCurveTo(10, 13, 0, 13);
  ctx.quadraticCurveTo(-10, 13, -17, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(22,17,15,0.42)';
  for (let i = -12; i <= 12; i += 3.5) {
    ctx.fillRect(i, 15 + (Math.abs(i) > 7 ? -2 : 1), 1.4, 1.4);
    ctx.fillRect(i + 1.2, 19 - Math.abs(i) * 0.12, 1.2, 1.2);
  }
  // Upper-lip stubble
  ctx.fillStyle = 'rgba(28,22,20,0.28)';
  ctx.fillRect(-8, 7.5, 16, 3);

  // Short neat dense jet-black hair (rounded top + crisp temples)
  ctx.fillStyle = '#0e1118';
  ctx.beginPath();
  ctx.moveTo(-21, -2);
  ctx.quadraticCurveTo(-22, -24, -10, -29);
  ctx.quadraticCurveTo(0, -32, 11, -28);
  ctx.quadraticCurveTo(22, -23, 21, -2);
  ctx.lineTo(18, -3);
  ctx.quadraticCurveTo(18, -14, 12, -16);
  ctx.quadraticCurveTo(0, -18, -12, -16);
  ctx.quadraticCurveTo(-18, -14, -18, -3);
  ctx.closePath();
  ctx.fill();
  // Crisp moonlight sheen across top hair
  ctx.fillStyle = 'rgba(148,197,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(-4, -24, 10, 3.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.strokeStyle = '#8b5735';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(-1, 5.5);
  ctx.quadraticCurveTo(0, 7.5, 3, 6);
  ctx.stroke();

  // Eyes (drawn behind glasses)
  const eyeY = -3;
  if (mode === 'smile') {
    ctx.strokeStyle = '#1e1612';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-9, eyeY + 1, 4.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, eyeY + 1, 4.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (mode === 'stunned') {
    ctx.strokeStyle = '#1e1612';
    ctx.lineWidth = 2.1;
    for (const ex of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, eyeY - 3);
      ctx.lineTo(ex + 3.5, eyeY + 3);
      ctx.moveTo(ex + 3.5, eyeY - 3);
      ctx.lineTo(ex - 3.5, eyeY + 3);
      ctx.stroke();
    }
  } else {
    const bulge = mode === 'scream' ? 1.28 : 1.0;
    for (const ex of [-9, 9]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 4.8 * bulge, 3.6 * bulge, 0, 0, Math.PI * 2);
      ctx.fill();
      if (mode === 'scream') {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(ex - 3.5, eyeY - 1);
        ctx.lineTo(ex - 1.5, eyeY);
        ctx.moveTo(ex + 3.5, eyeY + 1);
        ctx.lineTo(ex + 1.5, eyeY);
        ctx.stroke();
      }
      ctx.fillStyle = '#2d1c13';
      ctx.beginPath();
      ctx.arc(ex + (mode === 'angry' || mode === 'scream' ? 1 : 0), eyeY, mode === 'scream' ? 2.2 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + 1.4, eyeY - 1.1, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Defined dark eyebrows
  ctx.strokeStyle = '#0e1118';
  ctx.lineWidth = 3.1;
  ctx.lineCap = 'round';
  if (mode === 'angry' || mode === 'scream') {
    ctx.beginPath();
    ctx.moveTo(-16, -12.5);
    ctx.lineTo(-4, -8.5);
    ctx.moveTo(16, -12.5);
    ctx.lineTo(4, -8.5);
    ctx.stroke();
  } else if (mode === 'stunned') {
    ctx.beginPath();
    ctx.moveTo(-15, -9.5);
    ctx.lineTo(-4, -12.5);
    ctx.moveTo(15, -9.5);
    ctx.lineTo(4, -12.5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-15, -10.5);
    ctx.quadraticCurveTo(-9, -12.2, -3.5, -10.2);
    ctx.moveTo(15, -10.5);
    ctx.quadraticCurveTo(9, -12.2, 3.5, -10.2);
    ctx.stroke();
  }

  // Signature black rectangular eyeglasses!
  drawDadGlasses2D(ctx, 0, -2.5, 1.0);

  // Mouth
  if (mode === 'scream') {
    const chomp = 1 + Math.sin(t * 28) * 0.14;
    ctx.fillStyle = '#4a0814';
    ctx.beginPath();
    ctx.ellipse(0, 14.5, 10.5, 7.6 * chomp, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-7.5, 9, 15, 3);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, 18.5, 6.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Anime vein mark on temple!
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    const vx = 14;
    const vy = -18;
    ctx.beginPath();
    ctx.arc(vx - 3, vy - 3, 3.2, 0, Math.PI * 0.5);
    ctx.arc(vx + 3, vy - 3, 3.2, Math.PI * 0.5, Math.PI);
    ctx.arc(vx + 3, vy + 3, 3.2, Math.PI, Math.PI * 1.5);
    ctx.arc(vx - 3, vy + 3, 3.2, Math.PI * 1.5, Math.PI * 2);
    ctx.stroke();
  } else if (mode === 'angry') {
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.roundRect(-7, 11.5, 14, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5.5, 12, 11, 2.2);
  } else if (mode === 'smile') {
    ctx.strokeStyle = '#5c2d16';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 11.5, 7.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
    // Warm blush cheeks
    ctx.fillStyle = 'rgba(244,114,182,0.34)';
    ctx.beginPath();
    ctx.ellipse(-11, 5.5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.ellipse(11, 5.5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'stunned') {
    ctx.fillStyle = '#3b151e';
    ctx.beginPath();
    ctx.ellipse(0, 13.5, 4.2, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#6f3b22';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, 13.5);
    ctx.quadraticCurveTo(0, 14.5, 6, 13.5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws full articulated Dad in navy-blue crewneck sweatshirt with white curved
 * sail/wave emblem on chest, dark jeans, sneakers, and giant roaring Phase 2 head!
 */
function drawDadFull2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  runCycle: number,
  t: number,
  bossPhase: 1 | 2 | 3,
  mode: 'calm' | 'angry' | 'scream' | 'smile' | 'stunned',
  options?: { facing?: 1 | -1; openArms?: boolean; scale?: number; rimColor?: string; pickTimer?: number }
) {
  const facing = options?.facing ?? 1;
  const sc = options?.scale ?? 1;
  const openArms = options?.openArms ?? false;
  const stride = mode === 'calm' || mode === 'smile' || mode === 'stunned' ? 0 : Math.sin(runCycle * 11);
  const bob = mode === 'calm' || mode === 'smile' || mode === 'stunned' ? Math.sin(t * 3) * 1.5 : Math.abs(stride) * 6;
  const lean = openArms ? 0 : mode === 'stunned' ? -0.16 : 0.14;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(facing * sc, sc);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  ctx.rotate(lean);

  // Legs (dark jeans)
  const drawLeg = (hipX: number, ang: number) => {
    ctx.save();
    ctx.translate(hipX, -38);
    ctx.rotate(ang);
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.roundRect(-6.5, 0, 13, 34, 5);
    ctx.fill();
    // Dark sneaker w/ crisp sole
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(-6, 30, 19, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-6, 36.5, 19, 2.5);
    ctx.restore();
  };
  drawLeg(-7, -stride * 0.62);
  drawLeg(7, stride * 0.62);

  // Back arm
  const backArmAng = openArms ? -1.15 : stride * 0.68;
  ctx.save();
  ctx.translate(-14, -76);
  ctx.rotate(backArmAng);
  ctx.fillStyle = '#141f35';
  ctx.beginPath();
  ctx.roundRect(-6, 0, 12, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#c99068';
  ctx.beginPath();
  ctx.arc(0, 31, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Navy-blue crewneck sweatshirt torso
  const swGrad = ctx.createLinearGradient(-20, -86, 20, -36);
  swGrad.addColorStop(0, '#223354');
  swGrad.addColorStop(0.55, '#192640');
  swGrad.addColorStop(1, '#10182b');
  ctx.fillStyle = swGrad;
  ctx.beginPath();
  ctx.roundRect(-20, -84, 40, 48, [12, 12, 6, 6]);
  ctx.fill();
  // Subtle rim highlight on front edge
  if (options?.rimColor) {
    ctx.strokeStyle = options.rimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(19, -76);
    ctx.lineTo(19, -40);
    ctx.stroke();
  }
  // Ribbed crew collar & waist hem
  ctx.fillStyle = '#111a2c';
  ctx.beginPath();
  ctx.ellipse(0, -82, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-19, -40, 38, 5);

  // Iconic small white curved sail/wave crest emblem (lower-left chest!)
  ctx.save();
  ctx.translate(8, -51);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.quadraticCurveTo(-2, -6, 3, -9);
  ctx.quadraticCurveTo(0, -2, 0.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1.5, 4);
  ctx.quadraticCurveTo(4, -3, 7.5, -5);
  ctx.quadraticCurveTo(5.2, 0, 4.8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Front arm (raises when throwing!)
  const throwLift = options?.pickTimer && options.pickTimer > 0 ? -1.4 : 0;
  const frontArmAng = openArms ? 1.15 : throwLift || -stride * 0.72;
  ctx.save();
  ctx.translate(14, -76);
  ctx.rotate(frontArmAng);
  ctx.fillStyle = '#1f2f4e';
  ctx.beginPath();
  ctx.roundRect(-6, 0, 12, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#c99068';
  ctx.beginPath();
  ctx.arc(0, 31, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head — grows GIANT in Phase 2!!
  const headScale =
    bossPhase === 2 && mode !== 'smile' && mode !== 'calm'
      ? 2.05 + Math.sin(t * 14) * 0.1
      : 1.05;
  ctx.save();
  ctx.translate(2, bossPhase === 2 && mode !== 'smile' ? -118 : -104);
  drawDadHead2D(ctx, mode, t, headScale);
  ctx.restore();

  ctx.restore();
}

/**
 * Draws each of Dad's 4 Phase-3 Nahual transformations,
 * ALL wearing his signature black rectangular eyeglasses!
 */
function drawNahualDad2D(
  ctx: CanvasRenderingContext2D,
  form: NahualForm,
  x: number,
  groundY: number,
  t: number,
  runCycle: number,
  alpha: number,
  scale = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const bob = Math.abs(Math.sin(runCycle * 10)) * 9;
  ctx.translate(x, groundY - bob);
  ctx.scale(scale, scale);

  const meta = NAHUAL_META[form];
  // Outer spirit silhouette glow
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 3;
  ctx.fillStyle =
    form === 'wolf'
      ? '#161b29'
      : form === 'owl'
        ? '#2a1d14'
        : form === 'jaguar'
          ? '#a16207'
          : '#065f46';

  if (form === 'wolf') {
    // Hunched spirit wolf body + bushy tail + pointed ears
    ctx.beginPath();
    ctx.ellipse(-6, -58, 42, 32, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tail
    ctx.beginPath();
    ctx.moveTo(-42, -62);
    ctx.quadraticCurveTo(-76, -84 + Math.sin(t * 12) * 10, -68, -44);
    ctx.closePath();
    ctx.fill();
    // Head + ears
    ctx.beginPath();
    ctx.ellipse(26, -86, 26, 22, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -104);
    ctx.lineTo(14, -132);
    ctx.lineTo(28, -108);
    ctx.closePath();
    ctx.moveTo(28, -106);
    ctx.lineTo(40, -130);
    ctx.lineTo(46, -100);
    ctx.closePath();
    ctx.fill();
    // Running claws
    for (let i = 0; i < 2; i++) {
      const ang = Math.sin(runCycle * 12 + i * Math.PI) * 0.65;
      ctx.save();
      ctx.translate(-12 + i * 26, -34);
      ctx.rotate(ang);
      ctx.fillRect(-7, 0, 14, 34);
      ctx.restore();
    }
    // Glowing wolf eye + DAD'S GLASSES!
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(22, -88, 4, 0, Math.PI * 2);
    ctx.arc(38, -88, 4, 0, Math.PI * 2);
    ctx.fill();
    drawDadGlasses2D(ctx, 30, -88, 0.96, '#38bdf8');
    // Snarl teeth
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(28, -73, 18, 4);
  } else if (form === 'owl') {
    const flap = Math.sin(t * 13) * 28;
    // Huge flapping wings
    ctx.beginPath();
    ctx.moveTo(-4, -76);
    ctx.quadraticCurveTo(-56, -118 + flap, -76, -54 + flap * 0.6);
    ctx.quadraticCurveTo(-40, -48, -4, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Plump feathered body
    ctx.beginPath();
    ctx.ellipse(0, -68, 34, 42, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ear tufts
    ctx.beginPath();
    ctx.moveTo(-18, -102);
    ctx.lineTo(-26, -132);
    ctx.lineTo(-4, -108);
    ctx.moveTo(14, -102);
    ctx.lineTo(26, -132);
    ctx.lineTo(28, -102);
    ctx.fill();
    // Hooked gold beak
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(14, -84);
    ctx.lineTo(32, -76);
    ctx.lineTo(14, -68);
    ctx.closePath();
    ctx.fill();
    // Glowing yellow owl eyes + DAD'S GLASSES!
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -88, 7, 0, Math.PI * 2);
    ctx.arc(20, -88, 7, 0, Math.PI * 2);
    ctx.fill();
    drawDadGlasses2D(ctx, 10, -88, 1.02, '#fde047');
  } else if (form === 'jaguar') {
    // Sleek lunging amber jaguar
    ctx.beginPath();
    ctx.ellipse(-6, -56, 46, 26, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rosette spots
    ctx.fillStyle = '#1c1917';
    for (const [sx, sy] of [[-26, -62], [-8, -50], [8, -64], [-14, -46], [14, -48]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tail
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -58);
    ctx.quadraticCurveTo(-76, -80 + Math.sin(t * 14) * 14, -82, -48);
    ctx.stroke();
    // Head + round ears
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(28, -80, 24, 20, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -98, 7, 0, Math.PI * 2);
    ctx.arc(38, -98, 7, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.fillStyle = '#92400e';
    for (let i = 0; i < 2; i++) {
      const ang = Math.sin(runCycle * 13 + i * Math.PI) * 0.72;
      ctx.save();
      ctx.translate(-22 + i * 44, -36);
      ctx.rotate(ang);
      ctx.fillRect(-6, 0, 12, 36);
      ctx.restore();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(20, -82, 4, 0, Math.PI * 2);
    ctx.arc(38, -82, 4, 0, Math.PI * 2);
    ctx.fill();
    drawDadGlasses2D(ctx, 29, -82, 0.96, '#fb923c');
  } else {
    // Coiled giant emerald spirit serpent
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-58, -14);
    for (let i = 1; i <= 4; i++) {
      ctx.lineTo(-58 + i * 22, -14 - Math.sin(t * 9 + i * 1.4) * 20 - i * 12);
    }
    ctx.stroke();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 6;
    ctx.stroke();
    // Raised cobra/viper head
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.ellipse(24, -84, 28, 20, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // Flickering forked tongue
    if (Math.sin(t * 16) > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(46, -78);
      ctx.lineTo(66, -76);
      ctx.lineTo(72, -81);
      ctx.moveTo(66, -76);
      ctx.lineTo(72, -71);
      ctx.stroke();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(16, -86, 4.5, 0, Math.PI * 2);
    ctx.arc(34, -86, 4.5, 0, Math.PI * 2);
    ctx.fill();
    drawDadGlasses2D(ctx, 25, -86, 0.96, '#34d399');
  }

  ctx.restore();
}

/**
 * Draws the huge unified anime shout burst used for ALL Dad shouts!
 */
function drawAnimeShoutBurst(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  text: string,
  progress: number,
  style: 'inara' | 'rage' | 'sorry'
) {
  const fade = progress > 0.72 ? (1 - progress) / 0.28 : 1;
  const pop = progress < 0.14 ? 0.55 + (progress / 0.14) * 0.55 : 1 + Math.sin(progress * 26) * 0.04;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  ctx.translate(sx, sy);
  ctx.scale(pop, pop);

  const bg =
    style === 'sorry'
      ? '#ec4899'
      : style === 'rage'
        ? '#dc2626'
        : '#facc15';
  const stroke = style === 'sorry' ? '#fdf2f8' : '#7f1d1d';
  const fg = style === 'inara' ? '#991b1b' : '#ffffff';

  // Spiky anime burst
  ctx.fillStyle = bg;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.beginPath();
  const spikes = 16;
  const rx = Math.max(92, text.length * 10.5);
  const ry = 38;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? 1.18 : 0.84;
    const px = Math.cos(a) * rx * rad;
    const py = Math.sin(a) * ry * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 22px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#090b10';
  ctx.strokeText(text, 0, 1);
  ctx.fillStyle = fg;
  ctx.fillText(text, 0, 1);

  ctx.restore();
}

function drawHouseholdObstacle2D(
  ctx: CanvasRenderingContext2D,
  ob: ObstacleItem,
  sx: number,
  floorY: number,
  t: number
) {
  ctx.save();
  const oy = floorY - ob.y - ob.h;
  if (ob.broken) {
    const drop = Math.min(28, ob.breakTime * 110);
    ctx.globalAlpha = Math.max(0.25, 1 - ob.breakTime * 0.6);
    ctx.translate(sx + ob.w / 2, oy + ob.h / 2 + (ob.high ? drop : 6));
    ctx.rotate(ob.breakTime * 1.4);
    ctx.translate(-(sx + ob.w / 2), -(oy + ob.h / 2));
  }

  if (ob.kind === 'chair') {
    ctx.fillStyle = '#783f1c';
    ctx.fillRect(sx + 6, oy + 4, 8, ob.h - 4);
    ctx.fillRect(sx + ob.w - 14, oy + 28, 8, ob.h - 28);
    ctx.fillStyle = '#9a5b2c';
    ctx.fillRect(sx + 4, oy + 28, ob.w - 8, 10);
    ctx.fillStyle = ob.accent;
    ctx.fillRect(sx + 8, oy + 22, ob.w - 16, 7);
  } else if (ob.kind === 'bed') {
    ctx.fillStyle = '#4a2e1b';
    ctx.fillRect(sx, oy + 18, ob.w, ob.h - 18);
    ctx.fillStyle = ob.color;
    ctx.beginPath();
    ctx.roundRect(sx + 4, oy + 10, ob.w - 8, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(sx + 8, oy + 4, 24, 14, 5);
    ctx.fill();
  } else if (ob.kind === 'plant_pot') {
    ctx.fillStyle = '#15803d';
    for (const [lx, ly, r] of [[14, 18, 11], [26, 12, 13], [35, 22, 9]]) {
      ctx.beginPath();
      ctx.arc(sx + lx, oy + ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(sx + 23, oy + 15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ob.color;
    ctx.beginPath();
    ctx.moveTo(sx + 7, oy + 26);
    ctx.lineTo(sx + ob.w - 7, oy + 26);
    ctx.lineTo(sx + ob.w - 12, oy + ob.h);
    ctx.lineTo(sx + 12, oy + ob.h);
    ctx.closePath();
    ctx.fill();
  } else if (ob.kind === 'toy') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx + 4, oy + 18, 24, 24);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(sx + 26, oy + 12, 24, 30);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(sx + 30, oy + 10, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (ob.kind === 'hanging_lamp') {
    // Hanging cable up to ceiling
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx + ob.w / 2, 0);
    ctx.lineTo(sx + ob.w / 2, oy + 6);
    ctx.stroke();
    // Shade
    ctx.fillStyle = ob.broken ? '#334155' : '#1e293b';
    ctx.beginPath();
    ctx.moveTo(sx + 8, oy + ob.h - 10);
    ctx.lineTo(sx + ob.w - 8, oy + ob.h - 10);
    ctx.lineTo(sx + ob.w * 0.68, oy + 6);
    ctx.lineTo(sx + ob.w * 0.32, oy + 6);
    ctx.closePath();
    ctx.fill();
    // Bulb (dark when broken!)
    ctx.fillStyle = ob.broken ? '#475569' : '#fef08a';
    ctx.beginPath();
    ctx.arc(sx + ob.w / 2, oy + ob.h - 8, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (ob.kind === 'hanging_pot') {
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + ob.w / 2, 0);
    ctx.lineTo(sx + 10, oy + 18);
    ctx.moveTo(sx + ob.w / 2, 0);
    ctx.lineTo(sx + ob.w - 10, oy + 18);
    ctx.stroke();
    ctx.fillStyle = '#16a34a';
    for (const [lx, ly] of [[10, 18], [26, 12], [42, 18], [16, 26], [36, 28]]) {
      ctx.beginPath();
      ctx.arc(sx + lx, oy + ly, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.roundRect(sx + 10, oy + 18, ob.w - 20, 22, 6);
    ctx.fill();
  } else {
    // Christmas ornament cluster
    const sway = Math.sin(t * 2.5 + ob.id) * 4;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + ob.w / 2, 0);
    ctx.lineTo(sx + ob.w / 2 + sway, oy + 10);
    ctx.stroke();
    const balls = [
      [14, 24, '#dc2626'],
      [33, 28, '#fde047'],
      [50, 22, '#22c55e'],
    ] as const;
    for (const [bx, by, col] of balls) {
      ctx.fillStyle = ob.broken ? '#475569' : col;
      ctx.beginPath();
      ctx.arc(sx + bx + sway, oy + by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(sx + bx + sway - 3, oy + by - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export const CorreDePapa2D: React.FC<CorreDePapa2DProps> = ({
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
  onSwitchToNivel1,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>('intro');
  const [muted, setMuted] = useState(!sfxEnabled);
  const [layoutMode, setLayoutMode] = useState<2 | 4>(2);
  const [hud, setHud] = useState({
    hp: 100,
    progress: 0,
    zoneName: 'Casa Nocturna',
    boosted: false,
    slowed: false,
    dadDist: 20,
    bossPhase: 1 as 1 | 2 | 3,
    nahualForm: 'wolf' as NahualForm,
    brokenCount: 0,
    sorryCd: 0,
    playerCount: 2,
    teamProgress: [] as Array<{ id: string; name: string; progress: number; hp: number; isSelf?: boolean; floor?: 1 | 2 }>,
  });

  const propsRef = useRef({
    playerName,
    p1Character,
    p2Character,
    p2Name,
    isOnline,
    sfxEnabled,
    volume,
    onSendState,
    onSendWin,
    onWinReward,
    onClose,
  });
  propsRef.current = {
    playerName,
    p1Character,
    p2Character,
    p2Name,
    isOnline,
    sfxEnabled,
    volume,
    onSendState,
    onSendWin,
    onWinReward,
    onClose,
  };

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const layoutModeRef = useRef<2 | 4>(layoutMode);
  layoutModeRef.current = layoutMode;
  const phaseRef = useRef<'intro' | 'playing' | 'ending' | 'victory' | 'gameover'>(phase);
  phaseRef.current = phase;
  const inputRef = useRef({ jump: false, duck: false, dash: false });
  const skipIntroRef = useRef<() => void>(() => {});
  const restartRef = useRef<() => void>(() => {});
  const sorryRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sound = makeDadSoundPlayer();
    const rig = buildBakedLightingRig();

    // Floating dust motes drifting lazily through moonbeams & lamp cones
    const dustMotes: DustMote[] = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 197) % 1280,
      y: 45 + ((i * 89) % 340),
      r: 1.2 + (i % 3) * 0.85,
      speed: 8 + (i % 5) * 4,
      drift: 6 + (i % 4) * 3,
      phase: i * 1.3,
      color: i % 3 === 0 ? '#bae6fd' : '#fef08a',
    }));

    let course = buildCourseData(true);
    let introTimer = 0;
    let tvBroken = false;
    let tvCrashSfxDone = false;
    let dadIntroRoarDone = false;
    let endingTimer = 0;
    let hugSfxDone = false;
    let rewardClaimed = false;
    let winSent = false;
    let globalTime = 0;
    let screenShake = 0;
    let phaseFlash = 0;
    let phaseWaveTimer = 0;
    let phaseWaveColor = '#ef4444';
    let phaseBannerText = '';
    let phaseBannerTimer = 0;
    let lastBossPhase: 1 | 2 | 3 = 1;
    let brokenCount = 0;
    let rageShoutText = '';
    let rageShoutTimer = 0;
    let shoutDuration = 1.2;
    let shoutStyle: 'inara' | 'rage' | 'sorry' = 'inara';
    let lastShoutPhraseIdx = -1;
    let dadRoarCd = 2.4;
    let throwCount = 0;
    let sorryCd = 0;
    let camLeadLerp = 0.34;
    let pSquashX = 1;
    let pSquashY = 1;
    let wasGrounded = true;
    let wasDucking = false;
    let runDustAccum = 0;
    let afterimageAccum = 0;
    let nahualFormIdx = 0;
    let nahualForm: NahualForm = 'wolf';
    let nahualPrevForm: NahualForm = 'wolf';
    let nahualMorphBlend = 1;
    let nahualMorphTimer = 5.4;
    let nahualMorphFlash = 0;
    let nahualLabelTimer = 0;
    let hugPicked = false;
    let hudAccum = 0;
    let netSyncAccum = 0;
    let lastLayoutIsFour = layoutModeRef.current === 4;

    const p = {
      x: 160,
      y: 0,
      vy: 0,
      grounded: true,
      ducking: false,
      slideTimer: 0,
      hp: 100,
      boostTimer: 0,
      slowTimer: 0,
      invuln: 0,
      hurtFlash: 0,
      dashCd: 0,
      runCycle: 0,
    };
    const buddy = { x: 86, y: 0, vy: 0, runCycle: 0 };
    const upperBots = [
      { offsetX: -30, x: 130, y: 0, vy: 0, runCycle: 0 },
      { offsetX: -115, x: 45, y: 0, vy: 0, runCycle: 0 },
    ];
    const dad = {
      x: -40,
      runCycle: 0,
      stunTimer: 0,
      noSnapAfterSorry: false,
      throwCd: 3.4,
      throwWarnTimer: 0,
      pickTimer: 0,
      pendingThrow: null as null | { kind: string; color: string; accent: string; label: string; targetFloor: 1 | 2 },
    };

    let thrownProps: ThrownProp[] = [];
    let sorryShots: SorryShot[] = [];
    let particles: Particle[] = [];
    let afterimages: Afterimage[] = [];

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      kind: Particle['kind'],
      spread: number
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = spread * (0.35 + Math.random() * 0.75);
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd + (kind === 'heart' ? 75 : kind === 'glass' ? 95 : 25),
          life: 0,
          maxLife: 0.45 + Math.random() * 0.55,
          color,
          size: kind === 'heart' ? 8 + Math.random() * 6 : kind === 'glass' ? 4 + Math.random() * 5 : 3 + Math.random() * 4,
          kind,
        });
      }
    };

    const pickNextDadPhrase = () => {
      let idx = Math.floor(Math.random() * DAD_SHOUT_PHRASES.length);
      if (idx === lastShoutPhraseIdx) idx = (idx + 1) % DAD_SHOUT_PHRASES.length;
      lastShoutPhraseIdx = idx;
      return DAD_SHOUT_PHRASES[idx];
    };

    const triggerDadShout = (text: string, dur: number, style: 'inara' | 'rage' | 'sorry') => {
      rageShoutText = text;
      rageShoutTimer = dur;
      shoutDuration = dur;
      shoutStyle = style;
    };

    const resetGame = () => {
      course = buildCourseData(true);
      introTimer = 0;
      tvBroken = false;
      tvCrashSfxDone = false;
      dadIntroRoarDone = false;
      endingTimer = 0;
      hugSfxDone = false;
      rewardClaimed = false;
      winSent = false;
      screenShake = 0;
      phaseFlash = 0;
      phaseWaveTimer = 0;
      phaseBannerTimer = 0;
      lastBossPhase = 1;
      brokenCount = 0;
      rageShoutTimer = 0;
      dadRoarCd = 2.4;
      throwCount = 0;
      sorryCd = 0;
      camLeadLerp = 0.34;
      pSquashX = 1;
      pSquashY = 1;
      wasGrounded = true;
      wasDucking = false;
      nahualFormIdx = 0;
      nahualForm = 'wolf';
      nahualPrevForm = 'wolf';
      nahualMorphBlend = 1;
      nahualMorphTimer = 5.4;
      nahualMorphFlash = 0;
      nahualLabelTimer = 0;
      hugPicked = false;
      p.x = 160;
      p.y = 0;
      p.vy = 0;
      p.grounded = true;
      p.ducking = false;
      p.slideTimer = 0;
      p.hp = 100;
      p.boostTimer = 0;
      p.slowTimer = 0;
      p.invuln = 0;
      p.hurtFlash = 0;
      p.dashCd = 0;
      p.runCycle = 0;
      buddy.x = 86;
      buddy.y = 0;
      buddy.vy = 0;
      dad.x = -40;
      dad.runCycle = 0;
      dad.stunTimer = 0;
      dad.noSnapAfterSorry = false;
      dad.throwCd = 3.4;
      dad.throwWarnTimer = 0;
      dad.pendingThrow = null;
      thrownProps = [];
      sorryShots = [];
      particles = [];
      afterimages = [];
      phaseRef.current = 'intro';
      setPhase('intro');
    };

    skipIntroRef.current = () => {
      if (phaseRef.current !== 'intro') return;
      phaseRef.current = 'playing';
      setPhase('playing');
      p.x = 160;
      dad.x = -65;
      triggerDadShout('¡¡MI TELEVISIÓN!!', 1.4, 'inara');
      sound.dadRoar(!mutedRef.current, propsRef.current.volume, 0);
    };
    restartRef.current = resetGame;
    sorryRef.current = () => {
      if (phaseRef.current !== 'playing') return;
      if (getBossPhase(p.x) < 2 || sorryCd > 0) return;
      sorryCd = 3.8;
      sorryShots.push({ x: p.x - 10, y: p.y + 62, vx: -150, hit: false, life: 0 });
      sound.sorryLaunch(!mutedRef.current, propsRef.current.volume);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (phaseRef.current === 'intro') skipIntroRef.current();
        else inputRef.current.jump = true;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        inputRef.current.duck = true;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyD') {
        inputRef.current.dash = true;
      } else if (e.code === 'KeyP' || e.code === 'KeyE') {
        sorryRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputRef.current.jump = false;
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        inputRef.current.duck = false;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyD') {
        inputRef.current.dash = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let rafId = 0;
    let lastTs = performance.now();

    const drawPreLitRoom = (
      viewW: number,
      viewH: number,
      camX: number,
      floorY: number,
      isFourView: boolean
    ) => {
      // Scale room vertically so floorY aligns nicely
      const scaleY = Math.max(0.75, Math.min(1.35, viewH / 520));
      const tileDrawW = rig.tileW * scaleY;
      const tileDrawH = rig.tileH * scaleY;
      const topY = floorY - 396 * scaleY;

      // Sky/dark backdrop outside room tile bounds
      ctx.fillStyle = '#050812';
      ctx.fillRect(0, 0, viewW, viewH);

      const parallax = camX * 0.52;
      const startTile = Math.floor(parallax / tileDrawW) - 1;
      const endTile = Math.ceil((parallax + viewW) / tileDrawW) + 1;

      // Optional 2nd floor cutaway in 4P mode
      if (isFourView) {
        const upH = 155 * scaleY;
        const upTop = topY - upH + 22 * scaleY;
        for (let ti = startTile; ti <= endTile; ti++) {
          const tx = ti * tileDrawW - parallax;
          ctx.drawImage(rig.upperTile, tx, upTop, tileDrawW, upH);
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let ti = startTile; ti <= endTile; ti++) {
          const tx = ti * tileDrawW - parallax;
          ctx.drawImage(rig.upperAdditive, tx, upTop, tileDrawW, upH);
        }
        ctx.restore();
      }

      // Layer 1: Room albedo chunk
      for (let ti = startTile; ti <= endTile; ti++) {
        const tx = ti * tileDrawW - parallax;
        ctx.drawImage(rig.roomTile, tx, topY, tileDrawW, tileDrawH);
      }

      // Layer 2: Precalculated multiplicative lightmap!
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      for (let ti = startTile; ti <= endTile; ti++) {
        const tx = ti * tileDrawW - parallax;
        ctx.drawImage(rig.roomLightMap, tx, topY, tileDrawW, tileDrawH);
      }
      ctx.restore();

      // Layer 3: Precalculated additive bloom & volumetric light cones!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.88 + Math.sin(globalTime * 2.2) * 0.08;
      for (let ti = startTile; ti <= endTile; ti++) {
        const tx = ti * tileDrawW - parallax;
        ctx.drawImage(rig.roomAdditive, tx, topY, tileDrawW, tileDrawH);
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      globalTime += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(320, Math.floor(canvas.clientWidth * dpr));
      const ch = Math.max(200, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const viewW = canvas.clientWidth || window.innerWidth;
      const viewH = canvas.clientHeight || window.innerHeight;
      const isFourView = layoutModeRef.current === 4;
      if (isFourView !== lastLayoutIsFour) {
        lastLayoutIsFour = isFourView;
      }
      const cfg = propsRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      if (screenShake > 0) {
        screenShake = Math.max(0, screenShake - dt * 28);
        ctx.translate(
          (Math.random() - 0.5) * screenShake * 1.6,
          (Math.random() - 0.5) * screenShake * 1.2
        );
      }

      // 40% camera zoom-out for 2P / 4P so the entire dim-lit house & action breathe!
      const worldZoom = isFourView ? 0.68 : 0.72;
      const floorY = isFourView ? viewH * 0.84 : viewH * 0.8;

      if (phaseRef.current === 'intro') {
        introTimer += dt;
        const tvX = viewW * 0.72;
        const tvY = floorY - 122;

        // Dim living room pre-lit background
        drawPreLitRoom(viewW, viewH, 0, floorY, false);

        // Wooden TV console & glowing flatscreen TV!
        ctx.fillStyle = '#241710';
        ctx.fillRect(tvX - 78, floorY - 58, 156, 58);
        ctx.fillStyle = '#3b2418';
        ctx.fillRect(tvX - 82, floorY - 62, 164, 7);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(tvX - 66, tvY - 46, 132, 82);
        if (!tvBroken) {
          // Bright animated blue-cyan TV screen illuminating the whole living room!
          const tvG = ctx.createLinearGradient(tvX - 60, tvY - 40, tvX + 60, tvY + 30);
          tvG.addColorStop(0, '#0ea5e9');
          tvG.addColorStop(0.5, '#38bdf8');
          tvG.addColorStop(1, '#1d4ed8');
          ctx.fillStyle = tvG;
          ctx.fillRect(tvX - 60, tvY - 40, 120, 70);
          // Fake soccer match stripes on TV
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(tvX - 54, tvY - 30 + Math.sin(globalTime * 8) * 4, 108, 10);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(tvX + Math.sin(globalTime * 6) * 28, tvY + 4, 7, 0, Math.PI * 2);
          ctx.fill();
          // HUGE additive TV light pool!
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.85 + Math.sin(globalTime * 14) * 0.08;
          ctx.drawImage(rig.glows.tvCyan, tvX - 280, tvY - 220, 560, 460);
          ctx.restore();
        } else {
          // Shattered dark TV w/ spider cracks + flickering red standby light!
          ctx.fillStyle = '#090d14';
          ctx.fillRect(tvX - 60, tvY - 40, 120, 70);
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 1.6;
          for (const [dx, dy] of [[-46, -28], [44, -32], [52, 22], [-38, 24], [8, -36], [2, 28]]) {
            ctx.beginPath();
            ctx.moveTo(tvX - 4, tvY - 4);
            ctx.lineTo(tvX + dx, tvY + dy);
            ctx.stroke();
          }
          if (Math.sin(globalTime * 28) > 0.25) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.4;
            ctx.drawImage(rig.glows.redAlarm, tvX - 160, tvY - 140, 320, 280);
            ctx.restore();
          }
        }

        // Kids playing on the left
        const k1x = viewW * 0.24;
        const k2x = viewW * 0.36;
        ctx.save();
        ctx.translate(k1x, floorY);
        ctx.scale(0.56, 0.56);
        drawFighterSprite32(ctx, cfg.p1Character, introTimer < 2.1 ? 'walk' : 'idle', introTimer, globalTime, 1);
        ctx.restore();
        ctx.save();
        ctx.translate(k2x, floorY);
        ctx.scale(0.52, 0.52);
        drawFighterSprite32(ctx, cfg.p2Character, 'idle', introTimer, globalTime, 1);
        ctx.restore();

        // Soccer ball kicked straight into the TV!
        let bx = k1x + 34;
        let by = floorY - 16;
        if (introTimer < 1.35) {
          const u = introTimer / 1.35;
          bx = k1x + 36 + Math.sin(u * Math.PI) * 58;
          by = floorY - 16 - Math.abs(Math.sin(u * Math.PI * 2)) * 34;
        } else if (introTimer < 2.15) {
          const u = (introTimer - 1.35) / 0.8;
          bx = k1x + 40 + (tvX - (k1x + 40)) * u;
          by = floorY - 22 - Math.sin(u * Math.PI) * 140 + (tvY - (floorY - 22)) * u;
        } else {
          tvBroken = true;
          if (!tvCrashSfxDone) {
            tvCrashSfxDone = true;
            screenShake = 18;
            sound.tvCrash(!mutedRef.current, cfg.volume);
            spawnParticles(tvX, floorY - tvY, 22, '#38bdf8', 'glass', 220);
            spawnParticles(tvX, floorY - tvY, 16, '#fde047', 'spark', 200);
          }
          const u = introTimer - 2.15;
          bx = tvX - 18 - u * 45;
          by = Math.min(floorY - 12, tvY + u * u * 340);
        }
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Backlit Dad storms in from left doorway roaring ¡¡MI TELEVISIÓN!!
        if (introTimer >= 2.75) {
          const dProg = Math.min(1, (introTimer - 2.75) / 0.9);
          const dadSx = -90 + (viewW * 0.14 + 90) * dProg;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.65;
          ctx.drawImage(rig.glows.redAlarm, dadSx - 170, floorY - 260, 340, 320);
          ctx.restore();
          drawDadFull2D(ctx, dadSx, floorY, introTimer * 1.4, globalTime, 1, 'scream', {
            rimColor: '#fca5a5',
          });
          if (!dadIntroRoarDone) {
            dadIntroRoarDone = true;
            sound.dadRoar(!mutedRef.current, cfg.volume, 0);
            screenShake = 14;
          }
          drawAnimeShoutBurst(
            ctx,
            Math.max(150, dadSx + 110),
            floorY - 168,
            '¡¡MI TELEVISIÓN!!',
            Math.min(1, (introTimer - 2.75) / 2.2),
            'inara'
          );
        }

        // Caption bar at bottom
        ctx.fillStyle = 'rgba(7,10,20,0.78)';
        ctx.fillRect(0, viewH - 58, viewW, 58);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          introTimer < 2.15
            ? '⚽ ¡Ups! Estaban jugando fútbol en la sala...'
            : introTimer < 2.75
              ? '📺💥 ¡¡SE ROMPIÓ LA TELE DE PAPÁ!!'
              : '😡 ¡¡CORRE POR TU VIDA!!',
          viewW / 2,
          viewH - 25
        );

        // Update particles in intro
        particles = particles.filter((pt) => {
          pt.life += dt;
          pt.x += pt.vx * dt;
          pt.y -= pt.vy * dt;
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
          ctx.fillRect(pt.x, floorY - pt.y, pt.size, pt.size);
          ctx.globalAlpha = 1;
          return pt.life < pt.maxLife;
        });

        if (introTimer >= 5.2) {
          skipIntroRef.current();
        }
      } else if (phaseRef.current === 'playing') {
        const prog = Math.max(0, Math.min(1, p.x / TRACK_LEN));
        const bossPhaseEarly = getBossPhase(p.x);

        // Slide / Jump / Dash inputs
        if (inputRef.current.duck && !wasDucking && p.grounded) {
          p.slideTimer = 0.55;
          sound.slide(!mutedRef.current, cfg.volume);
        }
        wasDucking = inputRef.current.duck;
        p.slideTimer = Math.max(0, p.slideTimer - dt);
        if (inputRef.current.jump && p.grounded) p.slideTimer = 0;
        p.ducking = p.grounded && (inputRef.current.duck || p.slideTimer > 0);

        const baseSpeed = 240;
        const targetCamLead = bossPhaseEarly >= 2 ? 0.58 : 0.34;
        camLeadLerp += (targetCamLead - camLeadLerp) * Math.min(1, dt * 2.2);
        const phaseLeadMult = bossPhaseEarly >= 2 ? 1.12 : 1.0;
        const speedMult =
          (p.boostTimer > 0 ? 1.58 : 1.0) *
          (p.slowTimer > 0 ? (p.ducking ? 0.85 : 0.56) : 1.0) *
          (p.ducking ? 1.12 : 1.0) *
          (inputRef.current.dash && p.dashCd <= 0 ? 1.45 : 1.0) *
          phaseLeadMult;

        if (inputRef.current.dash && p.dashCd <= 0) {
          p.boostTimer = Math.max(p.boostTimer, 3.0);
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
          spawnParticles(p.x, 4, 6, '#bae6fd', 'dust', 75);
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

        if (p.grounded) {
          runDustAccum += dt * speedMult * (p.ducking ? 2.1 : 1.0);
          if (runDustAccum >= 0.16) {
            runDustAccum = 0;
            spawnParticles(p.x - 14, 4, p.ducking ? 2 : 1, p.ducking ? '#fde68a' : '#cbd5e1', 'dust', p.ducking ? 65 : 38);
            if (p.ducking) spawnParticles(p.x - 18, 6, 1, '#facc15', 'spark', 70);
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

        // Buddy follows
        buddy.x += (p.x - 74 - buddy.x) * Math.min(1, dt * 4);
        buddy.runCycle += dt * speedMult;
        const buddyNear = course.obstacles.some((o) => !o.high && !o.pickedByDad && o.x > buddy.x && o.x - buddy.x < 75);
        if (buddyNear && buddy.y <= 1) buddy.vy = 480;
        buddy.vy -= 1280 * dt;
        buddy.y = Math.max(0, buddy.y + buddy.vy * dt);

        if (isFourView) {
          upperBots.forEach((ub) => {
            ub.x += (p.x + ub.offsetX - ub.x) * Math.min(1, dt * 3.8);
            ub.runCycle += dt * speedMult;
            const nearU = course.upperObstacles.some((o) => !o.high && o.x > ub.x && o.x - ub.x < 78);
            if (nearU && ub.y <= 1) ub.vy = 480;
            ub.vy -= 1280 * dt;
            ub.y = Math.max(0, ub.y + ub.vy * dt);
          });
        }

        // Boss phase transitions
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
            triggerDadShout('INARAAAAA!!', 1.4, 'inara');
            sound.dadRoar(!mutedRef.current, cfg.volume, 0);
          } else if (bossPhaseNow === 3) {
            phaseBannerText = '🐺 FASE 3: ¡¡PAPÁ NAHUAL!!';
            nahualPrevForm = 'wolf';
            nahualMorphBlend = 0;
            nahualMorphFlash = 1.0;
            triggerDadShout('¡¡CRIAAAAA!!', 1.45, 'inara');
            sound.nahualMorph(!mutedRef.current, cfg.volume);
            spawnParticles(dad.x + 14, 108, 22, '#a855f7', 'spark', 180);
          }
        }
        phaseFlash = Math.max(0, phaseFlash - dt * 1.4);
        phaseWaveTimer = Math.max(0, phaseWaveTimer - dt);
        phaseBannerTimer = Math.max(0, phaseBannerTimer - dt);

        // Alternating Dad shouts
        dadRoarCd -= dt;
        if (dadRoarCd <= 0 && dad.stunTimer <= 0) {
          dadRoarCd = bossPhaseNow === 2 ? 2.55 : bossPhaseNow === 3 ? 3.25 : 4.25;
          if (rageShoutTimer <= 0.15) {
            const phrase = pickNextDadPhrase();
            triggerDadShout(phrase, bossPhaseNow === 2 ? 1.25 : 1.15, 'inara');
            screenShake = Math.max(screenShake, bossPhaseNow >= 2 ? 5 : 3);
            sound.dadRoar(!mutedRef.current, cfg.volume);
          }
        }
        rageShoutTimer = Math.max(0, rageShoutTimer - dt);
        for (let i = 0; i < course.obstacles.length; i++) {
          if (course.obstacles[i].broken) course.obstacles[i].breakTime += dt;
        }

        // Phase 3 Nahual cross-fade morphing
        nahualMorphFlash = Math.max(0, nahualMorphFlash - dt * 1.75);
        nahualMorphBlend = Math.min(1, nahualMorphBlend + dt * 1.42);
        nahualLabelTimer = Math.max(0, nahualLabelTimer - dt);
        if (bossPhaseNow === 3 && dad.stunTimer <= 0) {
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
            spawnParticles(dad.x + 14, 106, 20, NAHUAL_META[nahualForm].accent, 'spark', 165);
          }
        }

        // Exact Mom-level speed ramp (+15% Phase 1 + broken rage speed!)
        const rageBonusSpd = Math.min(54, brokenCount * 6);
        const dadSpeed =
          (bossPhaseNow === 1
            ? (148 + (p.x / PHASE_LEN) * 68) * 1.15
            : bossPhaseNow === 2
              ? 212 + ((p.x - PHASE2_START) / PHASE_LEN) * 42
              : 244 + ((p.x - PHASE3_START) / PHASE3_LEN) * 40) + rageBonusSpd;
        const dadDmg = (bossPhaseNow === 1 ? 10 : bossPhaseNow === 2 ? 17 : 24) + Math.min(10, brokenCount);

        if (dad.stunTimer > 0) {
          dad.stunTimer = Math.max(0, dad.stunTimer - dt);
          dad.pickTimer = Math.max(0, dad.pickTimer - dt);
        } else {
          const phaseBaseGap =
            bossPhaseNow === 3
              ? Math.round(320 * 1.3)
              : bossPhaseNow === 2
                ? Math.round(330 * 1.3)
                : 390;
          const maxGap = Math.max(bossPhaseNow >= 2 ? 260 : 200, phaseBaseGap - Math.min(70, brokenCount * 7));
          const currentGap = p.x - dad.x;
          if (dad.noSnapAfterSorry) {
            const catchUpBonus = Math.min(185, Math.max(0, (currentGap - maxGap) * 0.42));
            dad.x += (dadSpeed + catchUpBonus) * dt;
            if (p.x - dad.x <= maxGap) dad.noSnapAfterSorry = false;
          } else {
            dad.x += dadSpeed * dt;
            if (p.x - dad.x > maxGap) dad.x = p.x - maxGap;
          }
          dad.runCycle += dt * (0.85 + bossPhaseNow * 0.25 + Math.min(0.45, brokenCount * 0.05) + (dad.noSnapAfterSorry ? 0.35 : 0));
          dad.pickTimer = Math.max(0, dad.pickTimer - dt);

          if (dad.throwWarnTimer > 0) {
            dad.throwWarnTimer -= dt;
            if (dad.throwWarnTimer <= 0 && dad.pendingThrow) {
              const pt = dad.pendingThrow;
              dad.pendingThrow = null;
              dad.pickTimer = 0.28;
              const shots = bossPhaseNow === 3 ? 2 : 1;
              for (let s = 0; s < shots; s++) {
                const isUpShot = isFourView && (pt.targetFloor === 2 || (shots === 2 && s === 1));
                thrownProps.push({
                  x: dad.x + 18,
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
            dad.throwCd -= dt;
            if (dad.throwCd <= 0) {
              const nearby = course.obstacles.find((o) => !o.pickedByDad && o.x > dad.x - 40 && o.x < dad.x + 160);
              const kind = nearby ? nearby.kind : 'control';
              const col = nearby ? nearby.color : '#38bdf8';
              const acc = nearby ? nearby.accent : '#fde047';
              const lbl = nearby ? nearby.label : 'Control';
              if (nearby) nearby.pickedByDad = true;
              throwCount += 1;
              const aimFloor: 1 | 2 = isFourView && throwCount % 2 === 0 ? 2 : 1;
              dad.pendingThrow = { kind, color: col, accent: acc, label: lbl, targetFloor: aimFloor };
              dad.throwWarnTimer = bossPhaseNow === 3 ? 0.56 : 0.72;
              dad.throwCd = bossPhaseNow === 3 ? 2.15 : bossPhaseNow === 2 ? 3.05 : 4.25;
              sound.dadRoar(!mutedRef.current, cfg.volume);
            }
          }
        }

        if (dad.stunTimer <= 0 && dad.x >= p.x - 28 && p.invuln <= 0) {
          p.hp = Math.max(0, p.hp - dadDmg);
          p.invuln = 1.25;
          p.hurtFlash = 0.16;
          p.slowTimer = 0.85;
          dad.x = p.x - 165;
          screenShake = 8;
          sound.hurt(!mutedRef.current, cfg.volume);
          spawnParticles(p.x, p.y + 38, 8, '#ef4444', 'spark', 120);
        }

        // Obstacles collision (exact forgiving Level 1 hitboxes!)
        const pTop = p.y + (p.ducking ? 28 : 62);
        for (let i = 0; i < course.obstacles.length; i++) {
          const ob = course.obstacles[i];
          if (ob.hit || ob.pickedByDad) continue;
          const obLeft = ob.x + 10;
          const obRight = ob.x + ob.w - 10;
          const obBot = ob.high ? ob.y + 10 : ob.y;
          const obTop = ob.high ? ob.y + ob.h : ob.y + ob.h - 10;
          if (p.x + 11 > obLeft && p.x - 11 < obRight && p.y < obTop && pTop > obBot && p.invuln <= 0) {
            ob.hit = true;
            ob.broken = true;
            ob.breakTime = 0;
            brokenCount += 1;
            p.hp = Math.max(0, p.hp - Math.round(dadDmg * 0.65));
            p.slowTimer = 1.0;
            p.invuln = 1.0;
            p.hurtFlash = 0.18;
            screenShake = ob.kind === 'hanging_lamp' ? 11 : 7;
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
            triggerDadShout(brokenMsg, 1.55, 'rage');
            sound.dadRoar(!mutedRef.current, cfg.volume, 3);
            const cxOb = ob.x + ob.w / 2;
            const cyOb = ob.y + ob.h / 2;
            if (ob.kind === 'hanging_lamp' || ob.kind === 'christmas_ornament') {
              sound.lampExplode(!mutedRef.current, cfg.volume);
              spawnParticles(cxOb, cyOb, 16, '#fde047', 'spark', 190);
              spawnParticles(cxOb, cyOb, 10, '#38bdf8', 'glass', 165);
            } else {
              sound.objectBreak(!mutedRef.current, cfg.volume);
              spawnParticles(cxOb, cyOb, 12, ob.color, 'spark', 135);
            }
          }
        }

        // Power-ups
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

        // Thrown props
        thrownProps = thrownProps.filter((tp) => {
          tp.life += dt;
          tp.x += tp.vx * dt;
          tp.vy -= 540 * dt;
          tp.y += tp.vy * dt;
          tp.rot += dt * 11;
          if (tp.targetFloor !== 2 && !tp.hit && p.invuln <= 0 && Math.abs(tp.x - p.x) < 22 && Math.abs(tp.y - (p.y + 30)) < 28) {
            tp.hit = true;
            p.hp = Math.max(0, p.hp - Math.round(dadDmg * 0.72));
            p.slowTimer = 1.25;
            p.invuln = 1.0;
            p.hurtFlash = 0.18;
            screenShake = 7;
            sound.hurt(!mutedRef.current, cfg.volume);
            spawnParticles(p.x, p.y + 30, 8, '#facc15', 'spark', 110);
            return false;
          }
          return tp.y > -20 && tp.life < 4.5;
        });

        // Slow anime "Lo siento pa" projectiles (never teleport Dad ahead!)
        sorryShots = sorryShots.filter((ss) => {
          ss.life += dt;
          ss.x += ss.vx * dt;
          if (Math.random() < 0.55) {
            const rc = RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)];
            spawnParticles(ss.x + 36, ss.y, 1, rc, 'heart', 40);
          }
          if (!ss.hit && Math.abs(ss.x - dad.x) < 70) {
            ss.hit = true;
            dad.stunTimer = 1.0;
            dad.noSnapAfterSorry = true;
            dad.throwWarnTimer = 0;
            dad.pendingThrow = null;
            triggerDadShout('¡¡¿EH?! 💔', 1.0, 'sorry');
            screenShake = 6;
            sound.sorryHit(!mutedRef.current, cfg.volume);
            for (const rc of RAINBOW_COLORS) {
              spawnParticles(dad.x + 14, 96, 2, rc, 'heart', 120);
            }
            return false;
          }
          return ss.life < 6.0 && ss.x > dad.x - 160;
        });

        // Pick up glowing Hug -> heartwarming ending!
        if (!hugPicked && Math.abs(p.x - HUG_X) < 58 && p.y < 76) {
          hugPicked = true;
          phaseRef.current = 'ending';
          setPhase('ending');
          endingTimer = 0;
          hugSfxDone = false;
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
          hugSfxDone = false;
          particles = [];
          if (cfg.isOnline && !winSent) {
            winSent = true;
            cfg.onSendWin?.();
          }
        }

        // Camera & RENDER playing world!
        const viewWorldW = viewW / worldZoom;
        const camX = p.x - viewWorldW * camLeadLerp;
        drawPreLitRoom(viewW, viewH, camX, floorY, isFourView);

        ctx.save();
        ctx.translate(0, floorY);
        ctx.scale(worldZoom, worldZoom);
        ctx.translate(0, -floorY);

        // Draw dynamic additive light pools for obstacles, player, Dad, Nahual, and Hug pickup!
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const ob of course.obstacles) {
          if (ob.broken || ob.pickedByDad) continue;
          const sx = ob.x - camX;
          if (sx < -220 || sx > viewWorldW + 220) continue;
          if (ob.kind === 'hanging_lamp') {
            ctx.globalAlpha = 0.72 + Math.sin(globalTime * 4 + ob.id) * 0.08;
            ctx.drawImage(rig.coneWarm, sx + ob.w / 2 - 110, floorY - ob.y - ob.h + 24, 220, ob.y + 42);
            ctx.drawImage(rig.glows.warmLamp, sx + ob.w / 2 - 90, floorY - ob.y - ob.h - 46, 180, 180);
          } else if (ob.kind === 'christmas_ornament') {
            ctx.globalAlpha = 0.45 + Math.sin(globalTime * 5 + ob.id) * 0.14;
            ctx.drawImage(rig.glows.goldHug, sx + ob.w / 2 - 75, floorY - ob.y - ob.h - 48, 150, 150);
          }
        }
        // Player subtle warm personal aura + cyan speed aura
        const psx = p.x - camX;
        ctx.globalAlpha = p.boostTimer > 0 ? 0.8 : 0.34;
        ctx.drawImage(
          p.boostTimer > 0 ? rig.glows.tvCyan : rig.glows.whiteSoft,
          psx - 110,
          floorY - p.y - 140,
          220,
          220
        );
        // Dad dramatic phase aura!
        const dsx = dad.x - camX;
        const dadGlowKey: GlowKey =
          bossPhaseNow === 3 ? NAHUAL_META[nahualForm].glowKey : bossPhaseNow === 2 ? 'redAlarm' : 'amberSconce';
        ctx.globalAlpha = bossPhaseNow >= 2 ? 0.78 : 0.42;
        ctx.drawImage(rig.glows[dadGlowKey], dsx - 170, floorY - 220, 340, 300);

        // Radiant Hug Beacon in Phase 3!
        const hugSx = HUG_X - camX;
        if (hugSx > -260 && hugSx < viewWorldW + 260) {
          ctx.globalAlpha = 0.72 + Math.sin(globalTime * 5) * 0.16;
          ctx.drawImage(rig.glows.goldHug, hugSx - 190, floorY - 280, 380, 360);
          ctx.drawImage(rig.glows.pinkHug, hugSx - 130, floorY - 200, 260, 260);
        }
        ctx.restore();

        // Draw Upper Floor characters & obstacles (4P cutaway)
        if (isFourView) {
          const upFloorY = floorY - 404 * Math.max(0.75, Math.min(1.35, viewH / 520)) / worldZoom;
          for (const ob of course.upperObstacles) {
            const sx = ob.x - camX;
            if (sx < -120 || sx > viewWorldW + 120) continue;
            drawHouseholdObstacle2D(ctx, ob, sx, upFloorY, globalTime);
          }
          upperBots.forEach((ub, idx) => {
            ctx.save();
            ctx.translate(ub.x - camX, upFloorY - ub.y);
            ctx.scale(0.36, 0.36);
            drawFighterSprite32(ctx, idx === 0 ? cfg.p2Character : cfg.p1Character, 'walk', ub.runCycle * 5, globalTime, 1);
            ctx.restore();
          });
        }

        // Draw floor & overhead obstacles
        for (const ob of course.obstacles) {
          if (ob.pickedByDad) continue;
          const sx = ob.x - camX;
          if (sx < -140 || sx > viewWorldW + 140) continue;
          drawHouseholdObstacle2D(ctx, ob, sx, floorY, globalTime);
        }

        // Power-ups (soda / pizza) w/ glowing halos
        for (const pu of course.powerUps) {
          if (pu.collected) continue;
          const sx = pu.x - camX;
          if (sx < -80 || sx > viewWorldW + 80) continue;
          const py = floorY - pu.y - Math.sin(globalTime * 4 + pu.id) * 6;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.65;
          ctx.drawImage(pu.kind === 'soda' ? rig.glows.tvCyan : rig.glows.warmLamp, sx - 44, py - 44, 88, 88);
          ctx.restore();
          ctx.font = '28px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pu.kind === 'soda' ? '🥤' : '🍕', sx, py);
        }

        // Hug pickup at HUG_X
        if (hugSx > -180 && hugSx < viewWorldW + 180) {
          const hy = floorY - 56 + Math.sin(globalTime * 4.5) * 9;
          ctx.fillStyle = 'rgba(253,224,71,0.22)';
          ctx.fillRect(hugSx - 28, 0, 56, floorY);
          ctx.font = '56px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🤗', hugSx, hy);
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#831843';
          ctx.lineWidth = 4;
          ctx.strokeText('¡ABRAZO!', hugSx, hy - 48);
          ctx.fillText('¡ABRAZO!', hugSx, hy - 48);
        }

        // Speed-trail cyan afterimages
        for (const af of afterimages) {
          ctx.save();
          ctx.globalAlpha = (af.life / 0.28) * 0.45;
          ctx.translate(af.x - camX, floorY - af.y);
          ctx.scale(0.42, 0.42);
          drawFighterSprite32(ctx, cfg.p1Character, af.pose, p.runCycle * 5, globalTime, 1, false, true);
          ctx.restore();
        }

        // Buddy
        ctx.save();
        ctx.translate(buddy.x - camX, floorY - buddy.y);
        ctx.scale(0.39, 0.39);
        drawFighterSprite32(ctx, cfg.p2Character, buddy.y > 4 ? 'jump' : 'walk', buddy.runCycle * 5, globalTime, 1);
        ctx.restore();

        // Player (with immunity blink & crisp slide tilt!)
        if (p.invuln <= 0 || Math.floor(globalTime * 16) % 2 === 0) {
          ctx.save();
          ctx.translate(psx, floorY - p.y);
          if (p.ducking) {
            ctx.translate(0, -14);
            ctx.rotate(-0.52);
            ctx.scale(0.44, 0.36);
          } else {
            ctx.scale(0.42 * pSquashX, 0.42 * pSquashY);
          }
          drawFighterSprite32(
            ctx,
            cfg.p1Character,
            !p.grounded ? 'jump' : p.ducking ? 'crouch' : 'walk',
            p.runCycle * 5,
            globalTime,
            1,
            false,
            p.hurtFlash > 0
          );
          ctx.restore();
        }

        // Dad / Giant Head Dad / Cross-fading Nahual Dad!
        const dadMode =
          dad.stunTimer > 0
            ? 'stunned'
            : rageShoutTimer > 0.1
              ? 'scream'
              : bossPhaseNow >= 2
                ? 'angry'
                : 'angry';
        if (bossPhaseNow === 3) {
          if (nahualMorphBlend < 1) {
            drawNahualDad2D(ctx, nahualPrevForm, dsx, floorY, globalTime, dad.runCycle, 1 - nahualMorphBlend, 1.15);
            drawNahualDad2D(ctx, nahualForm, dsx, floorY, globalTime, dad.runCycle, nahualMorphBlend, 1.15);
          } else {
            drawNahualDad2D(ctx, nahualForm, dsx, floorY, globalTime, dad.runCycle, 1, 1.15);
          }
          if (nahualLabelTimer > 0) {
            ctx.font = '900 18px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = NAHUAL_META[nahualForm].accent;
            ctx.strokeStyle = '#090b10';
            ctx.lineWidth = 4;
            const lbl = `${NAHUAL_META[nahualForm].emoji} ${NAHUAL_META[nahualForm].short}`;
            ctx.strokeText(lbl, dsx + 12, floorY - 156);
            ctx.fillText(lbl, dsx + 12, floorY - 156);
          }
        } else {
          drawDadFull2D(ctx, dsx, floorY, dad.runCycle, globalTime, bossPhaseNow, dadMode, {
            rimColor: bossPhaseNow === 2 ? '#fca5a5' : '#93c5fd',
            pickTimer: dad.pickTimer,
          });
        }

        // Thrown props
        for (const tp of thrownProps) {
          const sx = tp.x - camX;
          const sy = floorY - tp.y;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(tp.rot);
          ctx.font = '32px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tp.kind === 'control' ? '📺' : '👞', 0, 0);
          ctx.restore();
        }

        // Slow anime "Lo siento pa" projectiles
        for (const ss of sorryShots) {
          const sx = ss.x - camX;
          const sy = floorY - ss.y;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.fillStyle = '#fdf2f8';
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(-86, -24, 172, 48, 16);
          ctx.fill();
          ctx.stroke();
          ctx.font = '900 21px "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#be185d';
          ctx.fillText('💕 Lo siento pa', 0, 1);
          ctx.restore();
        }

        // Particles
        particles = particles.filter((pt) => {
          pt.life += dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          const sx = pt.x - camX;
          const sy = floorY - pt.y;
          ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
          if (pt.kind === 'heart') {
            ctx.font = `${pt.size * 2}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('❤', sx, sy);
          } else {
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(sx, sy, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
          return pt.life < pt.maxLife;
        });

        // Unified Anime Shout Burst above Dad!
        if (rageShoutTimer > 0 && rageShoutText) {
          drawAnimeShoutBurst(
            ctx,
            Math.max(110, dsx + 48),
            floorY - (bossPhaseNow === 2 ? 235 : 185),
            rageShoutText,
            1 - rageShoutTimer / Math.max(0.1, shoutDuration),
            shoutStyle
          );
        }

        ctx.restore();

        // Atmospheric floating dust motes glowing softly across the foreground
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const dm of dustMotes) {
          const dx = ((dm.x - camX * 0.25 + Math.sin(globalTime * 0.7 + dm.phase) * dm.drift) % viewW + viewW) % viewW;
          const dy = ((dm.y + globalTime * dm.speed) % (viewH - 40)) + 20;
          ctx.globalAlpha = 0.2 + Math.sin(globalTime * 2 + dm.phase) * 0.14;
          ctx.fillStyle = dm.color;
          ctx.beginPath();
          ctx.arc(dx, dy, dm.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Subtle cinematic low-light vignette
        const vig = ctx.createRadialGradient(
          viewW / 2,
          viewH / 2,
          Math.min(viewW, viewH) * 0.3,
          viewW / 2,
          viewH / 2,
          Math.max(viewW, viewH) * 0.75
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(2,4,12,0.52)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, viewW, viewH);

        // Phase shockwave & banner
        if (phaseWaveTimer > 0) {
          ctx.save();
          ctx.strokeStyle = phaseWaveColor;
          ctx.lineWidth = 10 * phaseWaveTimer;
          ctx.globalAlpha = phaseWaveTimer * 0.7;
          ctx.beginPath();
          ctx.arc(viewW * 0.25, viewH * 0.65, (1.1 - phaseWaveTimer) * viewW, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (phaseFlash > 0) {
          ctx.fillStyle = `rgba(255,255,255,${phaseFlash * 0.32})`;
          ctx.fillRect(0, 0, viewW, viewH);
        }
        if (phaseBannerTimer > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(9,11,22,0.84)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          const bw = Math.min(viewW - 36, 460);
          ctx.beginPath();
          ctx.roundRect(viewW / 2 - bw / 2, 92, bw, 46, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.font = '900 18px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(phaseBannerText, viewW / 2, 115);
          ctx.restore();
        }

        // Network sync & HUD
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
          const nowT = Date.now();
          const activeRemotes = Object.values(remotePeersRef.current)
            .filter((rp) => nowT - rp.updatedAt < 5500)
            .slice(0, 3);
          const teamProgress = [
            { id: 'self', name: cfg.playerName, progress: Math.round(prog * 100), hp: p.hp, isSelf: true, floor: 1 as const },
            ...activeRemotes.map((rp, rIdx) => ({
              id: rp.id,
              name: rp.name,
              progress: Math.round((rp.progress || 0) * 100),
              hp: Math.round(rp.hp ?? 100),
              floor: (isFourView && rIdx >= 1 ? 2 : 1) as 1 | 2,
            })),
          ];
          setHud({
            hp: p.hp,
            progress: Math.round(prog * 100),
            zoneName: 'Casa Nocturna',
            boosted: p.boostTimer > 0,
            slowed: p.slowTimer > 0,
            dadDist: Math.max(0, Math.round((p.x - dad.x) / 10)),
            bossPhase: bossPhaseNow,
            nahualForm,
            brokenCount,
            sorryCd: Number(sorryCd.toFixed(1)),
            playerCount: Math.max(isFourView ? 4 : 2, teamProgress.length),
            teamProgress,
          });
        }
      } else {
        // Warm heartwarming HUG ending cutscene!
        endingTimer += dt;
        if (!hugSfxDone && phaseRef.current === 'ending') {
          hugSfxDone = true;
          sound.hugWarm(!mutedRef.current, cfg.volume);
        }
        drawPreLitRoom(viewW, viewH, 0, floorY, false);

        const cx = viewW / 2;
        // Golden & pink warm glow floods the dimly lit living room!
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.92, 0.35 + endingTimer * 0.25);
        ctx.drawImage(rig.glows.goldHug, cx - 340, floorY - 340, 680, 520);
        ctx.drawImage(rig.glows.pinkHug, cx - 260, floorY - 260, 520, 420);
        ctx.restore();

        // Nahual fades into warm rainbow hearts while calm smiling Dad appears!
        const calmBlend = Math.min(1, endingTimer / 1.4);
        if (calmBlend < 1) {
          drawNahualDad2D(ctx, nahualForm, cx - 34, floorY, globalTime, 0, 1 - calmBlend, 1.15);
        }
        const dadOpen = endingTimer > 0.7;
        ctx.save();
        ctx.globalAlpha = calmBlend;
        drawDadFull2D(ctx, cx - 34, floorY, 0, globalTime, 1, 'smile', {
          openArms: dadOpen,
          rimColor: '#fde047',
        });
        ctx.restore();

        // Kid runs in and hugs Dad!
        const hugApproach = Math.min(1, endingTimer / 1.8);
        const kidX = cx + 170 - hugApproach * 168;
        ctx.save();
        ctx.translate(kidX, floorY);
        ctx.scale(0.45, 0.45);
        drawFighterSprite32(ctx, cfg.p1Character, hugApproach < 1 ? 'walk' : 'idle', endingTimer * 5, globalTime, -1);
        ctx.restore();

        // Rising rainbow hearts!
        for (let i = 0; i < 14; i++) {
          const a = i * 0.9 + endingTimer * 1.4;
          const hx = cx + Math.cos(a) * (40 + (i % 4) * 32);
          const hy = floorY - 40 - ((endingTimer * 55 + i * 24) % 210);
          ctx.font = '26px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(i % 2 === 0 ? '💖' : '🌈', hx, hy);
        }

        ctx.fillStyle = '#fef08a';
        ctx.strokeStyle = '#831843';
        ctx.lineWidth = 4;
        ctx.font = '900 26px system-ui, sans-serif';
        ctx.textAlign = 'center';
        const msg = endingTimer < 1.8 ? '✨ ¡¡Un abrazo para papá!! ✨' : '🤗❤️ ¡Papá volvió a sonreír!';
        ctx.strokeText(msg, cx, 108);
        ctx.fillText(msg, cx, 108);

        if (phaseRef.current === 'ending' && endingTimer >= 4.2) {
          phaseRef.current = 'victory';
          setPhase('victory');
          if (!rewardClaimed) {
            rewardClaimed = true;
            cfg.onWinReward?.();
          }
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
    // Empty deps on purpose — all changing props live in propsRef!
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[90] bg-[#050812] select-none touch-none overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        onPointerDown={() => {
          if (phaseRef.current === 'intro') skipIntroRef.current();
        }}
      />

      {/* Top HUD */}
      <div className="pointer-events-none fixed top-2 left-2 right-2 flex items-start justify-between gap-2 z-10">
        {phase === 'playing' ? (
          <div className="flex flex-col gap-1 bg-[#070b18]/80 border border-[#7dd3fc]/35 px-2.5 py-1.5 rounded-lg min-w-[174px]">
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
              <span>🤗 Abrazo: {hud.progress}%</span>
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
              <span className="text-[#fca5a5]">👓 {hud.dadDist}m</span>
            </div>
            <div className="relative w-full h-2 bg-white/15 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#38bdf8] via-[#facc15] to-[#ec4899]"
                style={{ width: `${hud.progress}%` }}
              />
              <div className="absolute top-0 bottom-0 left-[25%] w-0.5 bg-white/70" />
              <div className="absolute top-0 bottom-0 left-[50%] w-0.5 bg-white/70" />
            </div>
            {(hud.boosted || hud.slowed || hud.brokenCount > 0) && (
              <div className="flex items-center gap-2 flex-wrap">
                {(hud.boosted || hud.slowed) && (
                  <span className={`text-[9px] font-pixel ${hud.boosted ? 'text-[#7dd3fc]' : 'text-[#fca5a5]'}`}>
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
          {onSwitchToNivel1 && (
            <button
              type="button"
              onClick={onSwitchToNivel1}
              className="px-2.5 py-2 bg-[#831843]/85 hover:bg-[#9d174d] border border-[#f9a8d4]/60 font-pixel text-[10px] text-[#fbcfe8] rounded-lg"
              aria-label="Volver al Nivel 1: Corre de Mamá"
            >
              ◀ Nivel 1
            </button>
          )}
          <button
            type="button"
            onClick={() => setLayoutMode((m) => (m === 2 ? 4 : 2))}
            className="px-2.5 py-2 bg-[#1e1b4b]/85 hover:bg-[#312e81] border border-[#7dd3fc]/60 font-pixel text-[10px] text-[#7dd3fc] rounded-lg"
            aria-label="Cambiar vista entre 2 y 4 jugadores"
          >
            {layoutMode === 4 ? '👥 4P (2 Pisos)' : '👥 2P'}
          </button>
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
            aria-label="Salir de Corre de Papá"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right-Side Action Buttons Cluster (exact Level 1 layout!) */}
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
              <span>papasito</span>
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
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4">
          <div className="max-w-sm w-full bg-[#10162b] border-2 border-[#7dd3fc]/60 rounded-2xl p-5 text-center space-y-3 shadow-2xl">
            <p className="font-pixel text-xl text-[#fde047]">
              {phase === 'victory' ? '🤗💕 ¡GANASTE!' : '👓💥 ¡TE ALCANZÓ!'}
            </p>
            <p className="font-body text-sm text-white/90">
              {phase === 'victory'
                ? 'Le diste un abrazo a papá y volvió a sonreír entre luces cálidas. ¡Ganaste +120 monedas!'
                : 'Papá te alcanzó antes del abrazo. ¡Toma refresco y pizza para calmarlo!'}
            </p>
            <div className="flex flex-wrap gap-2 justify-center pt-1">
              {onSwitchToNivel1 && (
                <button
                  type="button"
                  onClick={onSwitchToNivel1}
                  className="w-full min-h-[44px] bg-[#831843] hover:bg-[#9d174d] border-2 border-white rounded-xl font-pixel text-xs text-white"
                >
                  ◀ Volver a Nivel 1 (Mamá)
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
