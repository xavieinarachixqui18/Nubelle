import * as THREE from 'three';
import { AABB, KART_TRACK_ARENA } from './schoolMapData';

export type KartTrackTheme =
  | 'crimson'
  | 'snow'
  | 'dark_forest'
  | 'rocks'
  | 'underwater'
  | 'skate'
  | 'candy_xmas';

export type KartTrackChoice = KartTrackTheme | 'random';

export interface KartTrackThemeMeta {
  id: KartTrackTheme;
  label: string;
  shortLabel: string;
  emoji: string;
  desc: string;
  bannerTitle: string;
}

export interface KartTrackChoiceMeta {
  id: KartTrackChoice;
  label: string;
  shortLabel: string;
  emoji: string;
  desc: string;
}

export const KART_TRACK_THEMES: KartTrackThemeMeta[] = [
  {
    id: 'crimson',
    label: 'Pista Roja',
    shortLabel: 'Roja',
    emoji: '🏁',
    desc: 'Asfalto rojo escolar doble ancho con lámparas y curvas',
    bannerTitle: 'META · PISTA ROJA (3 VUELTAS)',
  },
  {
    id: 'snow',
    label: 'Nevado',
    shortLabel: 'Nevado',
    emoji: '❄️',
    desc: 'Circuito helado ancho entre pinos nevados y farolas',
    bannerTitle: 'META · PISTA NEVADA (3 VUELTAS)',
  },
  {
    id: 'dark_forest',
    label: 'Bosque Oscuro',
    shortLabel: 'Bosque',
    emoji: '🌲',
    desc: 'Bosque nocturno iluminado con lámparas y faros en los karts',
    bannerTitle: 'META · BOSQUE OSCURO (3 VUELTAS)',
  },
  {
    id: 'rocks',
    label: 'Rocas',
    shortLabel: 'Rocas',
    emoji: '🪨',
    desc: 'Cañón ancho de tierra, grandes rocas y arcos de piedra',
    bannerTitle: 'META · PISTA DE ROCAS (3 VUELTAS)',
  },
  {
    id: 'underwater',
    label: 'Submarina',
    shortLabel: 'Submarina',
    emoji: '🐠',
    desc: 'Fondo marino ancho con corales brillantes, burbujas y farolas',
    bannerTitle: 'META · PISTA SUBMARINA (3 VUELTAS)',
  },
  {
    id: 'skate',
    label: 'Skate',
    shortLabel: 'Skate',
    emoji: '🛹',
    desc: 'Concreto doble ancho con rampas, rieles y lámparas neón',
    bannerTitle: 'META · PISTA SKATE (3 VUELTAS)',
  },
  {
    id: 'candy_xmas',
    label: 'Dulce Navidad',
    shortLabel: 'Navidad',
    emoji: '🎄',
    desc: 'Pista de caramelo con bastones dulces, árboles de Navidad y regalos',
    bannerTitle: 'META · DULCE NAVIDAD (3 VUELTAS)',
  },
];

export const KART_TRACK_CHOICES: KartTrackChoiceMeta[] = [
  {
    id: 'random',
    label: 'Circuito Aleatorio',
    shortLabel: 'Aleatoria',
    emoji: '🎲',
    desc: '3 pistas aleatorias distintas por Copa Corazón Arcoíris',
  },
  ...KART_TRACK_THEMES.map((t) => ({
    id: t.id,
    label: t.label,
    shortLabel: t.shortLabel,
    emoji: t.emoji,
    desc: t.desc,
  })),
];

export function generateRandomTrackSequence(count = 3): KartTrackTheme[] {
  const pool: KartTrackTheme[] = KART_TRACK_THEMES.map((t) => t.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export interface KartTrackDeps {
  group: THREE.Group;
  colliders: AABB[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface MouthKartRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Mesh[];
  exhaustFlames: THREE.Mesh[];
  mouthJaw: THREE.Group;
  setHeadlights: (on: boolean) => void;
  setShield: (on: boolean) => void;
  setMissileMode: (on: boolean, elapsed?: number) => void;
  dispose?: () => void;
}

export interface TurboPadSpec {
  x: number;
  z: number;
  radius: number;
}

export interface JumpRampSpec {
  x: number;
  z: number;
  yaw: number;
  width: number;
  length: number;
  height: number;
}

export interface TomatoPickupSpec {
  x: number;
  z: number;
  respawnTimer: number;
  group: THREE.Group;
  tomatoGroup: THREE.Group;
}

export interface GiantPurplePickupSpec {
  x: number;
  z: number;
  collected: boolean;
  group: THREE.Group;
  tomatoGroup: THREE.Group;
}

export interface ShieldPickupSpec {
  x: number;
  z: number;
  respawnTimer: number;
  group: THREE.Group;
  shieldGroup: THREE.Group;
}

export interface RottenPickupSpec {
  x: number;
  z: number;
  respawnTimer: number;
  group: THREE.Group;
  tomatoGroup: THREE.Group;
}

export interface MissilePickupSpec {
  x: number;
  z: number;
  respawnTimer: number;
  group: THREE.Group;
  missileGroup: THREE.Group;
}

export interface KartTrackSystem {
  group: THREE.Group;
  readonly curve: THREE.CatmullRomCurve3;
  trackWidth: number;
  turboPads: TurboPadSpec[];
  jumpRamps: JumpRampSpec[];
  tomatoPickups: TomatoPickupSpec[];
  giantPurplePickup: GiantPurplePickupSpec;
  shieldPickups: ShieldPickupSpec[];
  rottenPickups: RottenPickupSpec[];
  missilePickups: MissilePickupSpec[];
  theme: KartTrackTheme;
  setTheme: (nextTheme: KartTrackTheme) => void;
  setRaceHorizonVisible: (visible: boolean) => void;
  tryCollectTomato: (x: number, z: number) => boolean;
  tryCollectGiantPurple: (x: number, z: number) => boolean;
  tryCollectShield: (x: number, z: number) => boolean;
  tryCollectRottenTomato: (x: number, z: number) => boolean;
  tryCollectMissileTomato: (x: number, z: number) => boolean;
  resetTomatoPickups: () => void;
  getStartTransform: (slotIndex: number) => { x: number; z: number; yaw: number };
  sampleProgressAt: (x: number, z: number) => {
    t: number;
    distToCenter: number;
    closestX: number;
    closestZ: number;
    tangentX: number;
    tangentZ: number;
  };
  update: (elapsed: number, dt?: number) => void;
  dispose: () => void;
}

interface RoadPalette {
  base: string;
  groove: string;
  speckA: string;
  speckB: string;
  edge: string;
  shoulder: string;
  centerDash: string;
  laneDash: string;
  crack: string;
  kerbA: number;
  kerbB: number;
  lampPole: number;
  lampGlow: number;
  lampHalo: number;
  bannerBg: string;
  bannerBorder: string;
  bannerText: string;
}

const ROAD_PALETTES: Record<KartTrackTheme, RoadPalette> = {
  crimson: {
    base: '#4e242c',
    groove: 'rgba(28, 8, 12, 0.34)',
    speckA: 'rgba(32, 10, 14, 0.32)',
    speckB: 'rgba(255, 195, 204, 0.16)',
    edge: '#ffffff',
    shoulder: '#b81f33',
    centerDash: '#ffe966',
    laneDash: 'rgba(255, 240, 244, 0.65)',
    crack: 'rgba(24, 6, 10, 0.25)',
    kerbA: 0xe62942,
    kerbB: 0xffffff,
    lampPole: 0x3a3f4d,
    lampGlow: 0xfff3c4,
    lampHalo: 0xffd166,
    bannerBg: '#6e0d1c',
    bannerBorder: '#ffd54f',
    bannerText: 'META · PISTA ROJA (3 VUELTAS)',
  },
  snow: {
    base: '#7eaad1',
    groove: 'rgba(56, 98, 138, 0.3)',
    speckA: 'rgba(255, 255, 255, 0.52)',
    speckB: 'rgba(54, 104, 158, 0.26)',
    edge: '#ffffff',
    shoulder: '#3e80bd',
    centerDash: '#ffffff',
    laneDash: 'rgba(235, 250, 255, 0.7)',
    crack: 'rgba(220, 245, 255, 0.38)',
    kerbA: 0x2c7be5,
    kerbB: 0xf8fcff,
    lampPole: 0x355070,
    lampGlow: 0xdff8ff,
    lampHalo: 0x7ae2ff,
    bannerBg: '#1b4978',
    bannerBorder: '#8ee6ff',
    bannerText: 'META · PISTA NEVADA (3 VUELTAS)',
  },
  dark_forest: {
    base: '#232831',
    groove: 'rgba(10, 12, 16, 0.42)',
    speckA: 'rgba(10, 14, 18, 0.48)',
    speckB: 'rgba(140, 175, 135, 0.16)',
    edge: '#ffcf66',
    shoulder: '#2d3a2e',
    centerDash: '#ffe07a',
    laneDash: 'rgba(255, 232, 165, 0.55)',
    crack: 'rgba(8, 10, 12, 0.4)',
    kerbA: 0xffa62b,
    kerbB: 0x262c36,
    lampPole: 0x232931,
    lampGlow: 0xffe094,
    lampHalo: 0xffa62b,
    bannerBg: '#141a24',
    bannerBorder: '#ffb347',
    bannerText: 'META · BOSQUE OSCURO (3 VUELTAS)',
  },
  rocks: {
    base: '#8a593b',
    groove: 'rgba(54, 30, 14, 0.34)',
    speckA: 'rgba(58, 30, 14, 0.38)',
    speckB: 'rgba(235, 196, 152, 0.25)',
    edge: '#f7e4cb',
    shoulder: '#633920',
    centerDash: '#ffd99e',
    laneDash: 'rgba(255, 232, 200, 0.58)',
    crack: 'rgba(48, 26, 12, 0.34)',
    kerbA: 0xb85535,
    kerbB: 0xf7e4cb,
    lampPole: 0x4f3b2e,
    lampGlow: 0xffe3a8,
    lampHalo: 0xffb35c,
    bannerBg: '#5a3622',
    bannerBorder: '#ffb86c',
    bannerText: 'META · PISTA DE ROCAS (3 VUELTAS)',
  },
  underwater: {
    base: '#155c6b',
    groove: 'rgba(8, 42, 54, 0.32)',
    speckA: 'rgba(8, 46, 62, 0.34)',
    speckB: 'rgba(130, 248, 255, 0.28)',
    edge: '#7cf5ff',
    shoulder: '#0b3c49',
    centerDash: '#d2fbff',
    laneDash: 'rgba(145, 248, 255, 0.58)',
    crack: 'rgba(160, 252, 255, 0.28)',
    kerbA: 0x16d2e8,
    kerbB: 0x0e3a52,
    lampPole: 0x10475c,
    lampGlow: 0xa6f9ff,
    lampHalo: 0x38e8ff,
    bannerBg: '#0b4454',
    bannerBorder: '#69f0ff',
    bannerText: 'META · PISTA SUBMARINA (3 VUELTAS)',
  },
  skate: {
    base: '#6f7785',
    groove: 'rgba(36, 40, 50, 0.28)',
    speckA: 'rgba(42, 46, 56, 0.28)',
    speckB: 'rgba(235, 242, 255, 0.22)',
    edge: '#ff4fa3',
    shoulder: '#303447',
    centerDash: '#47e6ff',
    laneDash: 'rgba(255, 255, 255, 0.56)',
    crack: 'rgba(42, 46, 56, 0.32)',
    kerbA: 0xff4fa3,
    kerbB: 0x47e6ff,
    lampPole: 0x2a2f42,
    lampGlow: 0xff9ee0,
    lampHalo: 0x47e6ff,
    bannerBg: '#1e1b2e',
    bannerBorder: '#ff4fa3',
    bannerText: 'META · PISTA SKATE (3 VUELTAS)',
  },
  candy_xmas: {
    base: '#5e2943',
    shoulder: '#ffd6e4',
    groove: 'rgba(255,220,235,0.22)',
    speckA: 'rgba(255,255,255,0.18)',
    speckB: 'rgba(255,140,180,0.18)',
    edge: '#fff8fa',
    centerDash: '#ffe066',
    laneDash: 'rgba(255, 240, 248, 0.72)',
    crack: 'rgba(255,255,255,0.14)',
    kerbA: 0xe6294b,
    kerbB: 0xffffff,
    lampPole: 0x2b7a4b,
    lampGlow: 0xffe66d,
    lampHalo: 0xff5c8a,
    bannerBg: '#8f122b',
    bannerBorder: '#ffe066',
    bannerText: 'META · DULCE NAVIDAD (3 VUELTAS)',
  },
};

function createDetailedRoadTexture(
  theme: KartTrackTheme,
  maxAniso: number
): THREE.CanvasTexture {
  const pal = ROAD_PALETTES[theme];
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base asphalt surface
  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, size, size);

  // Tarmac shoulder strips on left & right edges
  ctx.fillStyle = pal.shoulder;
  ctx.fillRect(0, 0, 26, size);
  ctx.fillRect(size - 26, 0, 26, size);

  // Realistic darkened rubber racing grooves along both main lanes
  const grooveGradL = ctx.createLinearGradient(96, 0, 200, 0);
  grooveGradL.addColorStop(0, 'rgba(0,0,0,0)');
  grooveGradL.addColorStop(0.5, pal.groove);
  grooveGradL.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grooveGradL;
  ctx.fillRect(96, 0, 104, size);

  const grooveGradR = ctx.createLinearGradient(312, 0, 416, 0);
  grooveGradR.addColorStop(0, 'rgba(0,0,0,0)');
  grooveGradR.addColorStop(0.5, pal.groove);
  grooveGradR.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grooveGradR;
  ctx.fillRect(312, 0, 104, size);

  // Subtle multi-scale mineral aggregate grain (real asphalt feel)
  for (let i = 0; i < 2600; i++) {
    const x = (i * 173 + 37) % size;
    const y = (i * 251 + 83) % size;
    const sz = i % 9 === 0 ? 3 : 2;
    ctx.fillStyle = i % 2 === 0 ? pal.speckA : pal.speckB;
    ctx.fillRect(x, y, sz, sz);
  }

  // Theme-specific surface details (joints, caustics, cracks, ruts)
  ctx.strokeStyle = pal.crack;
  ctx.lineWidth = theme === 'skate' ? 3 : 2;
  if (theme === 'skate') {
    for (let y = 0; y < size; y += 128) {
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.lineTo(size - 26, y);
      ctx.stroke();
    }
  } else if (theme === 'underwater') {
    for (let i = 0; i < 6; i++) {
      const cx0 = 80 + ((i * 89) % 350);
      const cy0 = 40 + ((i * 113) % 430);
      ctx.beginPath();
      ctx.ellipse(cx0, cy0, 42, 16, (i % 3) * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Organic tarmac seams / snow ruts / canyon cracks
    for (let i = 0; i < 10; i++) {
      const sx = 46 + ((i * 97) % 420);
      const sy = (i * 59) % size;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + ((i % 2 === 0 ? 1 : -1) * 18), sy + 26);
      ctx.lineTo(sx + ((i % 3 === 0 ? -1 : 1) * 10), sy + 52);
      ctx.stroke();
    }
  }

  // Crisp bright double outer edge lines
  ctx.fillStyle = pal.edge;
  ctx.fillRect(24, 0, 10, size);
  ctx.fillRect(size - 34, 0, 10, size);

  // Subtle inner edge pin-stripe
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(42, 0, 3, size);
  ctx.fillRect(size - 45, 0, 3, size);

  // Outer lane dashed dividers (4-lane look for 22.4m double-wide road!)
  ctx.fillStyle = pal.laneDash;
  for (let y = 16; y < size; y += 64) {
    ctx.fillRect(142, y, 5, 32);
    ctx.fillRect(365, y, 5, 32);
  }

  // Center double dashed divider line
  ctx.fillStyle = pal.centerDash;
  for (let y = 12; y < size; y += 64) {
    ctx.fillRect(248, y, 6, 38);
    ctx.fillRect(258, y, 6, 38);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 48);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRoadRoughnessTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8c8c8'; // ~0.78 base roughness
  ctx.fillRect(0, 0, size, size);

  // Slightly smoother worn rubber grooves
  ctx.fillStyle = '#929292';
  ctx.fillRect(48, 0, 52, size);
  ctx.fillRect(156, 0, 52, size);

  // Micro aggregate speckles
  for (let i = 0; i < 1100; i++) {
    const x = (i * 89 + 17) % size;
    const y = (i * 131 + 43) % size;
    ctx.fillStyle = i % 2 === 0 ? '#eaeaea' : '#787878';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 48);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createCheckeredTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 512; x += sq) {
      ctx.fillStyle = (x / sq + y / sq) % 2 === 0 ? '#ffffff' : '#1b1724';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createTurnChevronTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#191d28';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.moveTo(26, 16);
  ctx.lineTo(66, 16);
  ctx.lineTo(106, 64);
  ctx.lineTo(66, 112);
  ctx.lineTo(26, 112);
  ctx.lineTo(66, 64);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createThemedBannerTexture(
  theme: KartTrackTheme,
  maxAniso: number
): THREE.CanvasTexture {
  const pal = ROAD_PALETTES[theme];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = pal.bannerBg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = pal.bannerBorder;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pal.bannerText, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createScoldBubbleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5f5';
  ctx.fillRect(4, 4, 152, 88);
  ctx.strokeStyle = '#c81e32';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 152, 88);
  ctx.fillStyle = '#c81e32';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¡NO CORRAS!', 80, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/**
 * Reusable composite 3D mesh for a huge Rotten Tomato Stink Cloud on the track.
 * Slows any player driving through it to 50% speed!
 */
export function buildRottenTomatoHazardMesh(): {
  group: THREE.Group;
  dispose: () => void;
} {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };

  const g = new THREE.Group();
  const puddleMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x5c6e22,
      emissive: 0x2f3b0c,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9,
    })
  );
  const bodyMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x4d5d1a,
      roughness: 0.55,
    })
  );
  const stemMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x2b3312, roughness: 0.75 })
  );
  const cloudMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0x9be63c,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const cloudCoreMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0x6ca828,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );

  // Wide toxic puddle base
  const puddle = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(3.8, 4.3, 0.09, 18)),
    puddleMat
  );
  puddle.position.y = 0.05;
  g.add(puddle);

  // Squished rotten tomato core in the middle
  const mainBlob = new THREE.Mesh(
    tg(new THREE.SphereGeometry(0.75, 10, 8)),
    bodyMat
  );
  mainBlob.scale.set(1.25, 0.58, 1.2);
  mainBlob.position.y = 0.32;
  g.add(mainBlob);

  const stem = new THREE.Mesh(
    tg(new THREE.ConeGeometry(0.28, 0.24, 5)),
    stemMat
  );
  stem.rotation.x = Math.PI;
  stem.position.y = 0.72;
  g.add(stem);

  // Large billowing green stink cloud puffs covering the slow zone
  const bigPuffGeo = tg(new THREE.SphereGeometry(1.55, 10, 8));
  const midPuffGeo = tg(new THREE.SphereGeometry(1.15, 9, 8));
  const puffSpecs: Array<[number, number, number, boolean]> = [
    [0, 1.85, 0, true],
    [-2.05, 1.4, 0.85, true],
    [2.1, 1.5, -0.75, true],
    [0.65, 1.6, 2.0, false],
    [-0.8, 1.35, -1.95, false],
    [-1.6, 2.55, -0.6, false],
    [1.45, 2.45, 1.0, false],
    [0.15, 3.0, 0.2, false],
  ];
  puffSpecs.forEach(([px, py, pz, isBig], idx) => {
    const puff = new THREE.Mesh(
      isBig ? bigPuffGeo : midPuffGeo,
      idx % 2 === 0 ? cloudMat : cloudCoreMat
    );
    puff.position.set(px, py, pz);
    g.add(puff);
  });

  // Outer warning ring matching slow radius (~4.8m)
  const ring = new THREE.Mesh(
    tg(new THREE.RingGeometry(4.35, 4.8, 28)),
    tm(
      new THREE.MeshBasicMaterial({
        color: 0xa3e635,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    )
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  return {
    group: g,
    dispose: () => {
      geos.forEach((geo) => geo.dispose());
      mats.forEach((mat) => mat.dispose());
    },
  };
}

/**
 * Reusable glossy red splat puddle left behind when a basic tomato bursts after 4s.
 * Makes ANY kart that drives over it slip and spin for 1 second!
 */
export function buildBasicTomatoSplatMesh(): {
  group: THREE.Group;
  dispose: () => void;
} {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };

  const g = new THREE.Group();
  const splatMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe6293d,
      emissive: 0x7a0d18,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.08,
    })
  );
  const seedMat = tm(
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );

  const mainDisc = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(1.75, 1.95, 0.07, 14)),
    splatMat
  );
  mainDisc.position.y = 0.04;
  g.add(mainDisc);

  // Irregular splash lobes around the puddle
  const lobeGeo = tg(new THREE.CylinderGeometry(0.68, 0.78, 0.06, 10));
  [
    [1.65, 0.6],
    [-1.4, 1.05],
    [0.55, -1.7],
    [-1.65, -0.75],
  ].forEach(([lx, lz]) => {
    const lobe = new THREE.Mesh(lobeGeo, splatMat);
    lobe.position.set(lx, 0.04, lz);
    g.add(lobe);
  });

  // Yellow tomato seeds
  const seedGeo = tg(new THREE.SphereGeometry(0.11, 6, 5));
  [
    [0.45, 0.35],
    [-0.6, 0.25],
    [0.15, -0.58],
    [-0.35, -0.55],
    [0.85, -0.15],
  ].forEach(([sx, sz]) => {
    const seed = new THREE.Mesh(seedGeo, seedMat);
    seed.scale.set(1.2, 0.45, 0.8);
    seed.position.set(sx, 0.09, sz);
    g.add(seed);
  });

  const ring = new THREE.Mesh(
    tg(new THREE.RingGeometry(2.05, 2.38, 22)),
    tm(
      new THREE.MeshBasicMaterial({
        color: 0xff6b7a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    )
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  g.add(ring);

  return {
    group: g,
    dispose: () => {
      geos.forEach((geo) => geo.dispose());
      mats.forEach((mat) => mat.dispose());
    },
  };
}

export function buildMouthKartRig(
  variant: 'crimson' | 'pink' | 'purple' | 'teal' = 'crimson'
): MouthKartRig {
  const palettes: Record<
    string,
    { lip: number; accent: number; tongue: number; flame: number }
  > = {
    crimson: { lip: 0xe62942, accent: 0xffd24d, tongue: 0xff6b95, flame: 0xff8c1a },
    pink: { lip: 0xf54e96, accent: 0x7ae2ff, tongue: 0xff9ec2, flame: 0x4de8ff },
    purple: { lip: 0x8f3ee6, accent: 0xffe066, tongue: 0xff70a6, flame: 0xc26bff },
    teal: { lip: 0x1eb8a6, accent: 0xffd24d, tongue: 0xff6b8b, flame: 0x5effb8 },
  };
  const pal = palettes[variant] || palettes.crimson;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const lipMat = tm(new THREE.MeshStandardMaterial({ color: pal.lip, roughness: 0.3 }));
  const insideMouthMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x2b0814, roughness: 0.72 })
  );
  const tongueMat = tm(
    new THREE.MeshStandardMaterial({ color: pal.tongue, roughness: 0.45 })
  );
  const toothMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );
  const tireMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.78 })
  );
  const rimMat = tm(
    new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.25, metalness: 0.35 })
  );
  const chromeMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xd9e2ec, roughness: 0.25, metalness: 0.75 })
  );
  const flameMat = tm(
    new THREE.MeshBasicMaterial({ color: pal.flame, transparent: true, opacity: 0.92 })
  );
  const lampLensMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xfff7d6,
      emissive: 0xffe8a3,
      emissiveIntensity: 0,
      roughness: 0.15,
    })
  );
  const beamMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xfff2bf,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  // Lower jaw / chassis tray
  const lowerChassis = new THREE.Mesh(
    tg(new THREE.BoxGeometry(1.75, 0.36, 2.55)),
    lipMat
  );
  lowerChassis.position.set(0, 0.38, 0);
  lowerChassis.castShadow = true;
  bodyGroup.add(lowerChassis);

  // Inner dark mouth floor
  const mouthFloor = new THREE.Mesh(
    tg(new THREE.BoxGeometry(1.42, 0.14, 1.95)),
    insideMouthMat
  );
  mouthFloor.position.set(0, 0.56, 0.2);
  bodyGroup.add(mouthFloor);

  // Lolling tongue sticking out front hood
  const tongue = new THREE.Mesh(
    tg(new THREE.BoxGeometry(0.95, 0.12, 1.35)),
    tongueMat
  );
  tongue.position.set(0, 0.58, 0.96);
  tongue.rotation.x = 0.12;
  bodyGroup.add(tongue);

  // Upper Jaw Arch
  const mouthJaw = new THREE.Group();
  mouthJaw.position.set(0, 0.64, -0.15);
  bodyGroup.add(mouthJaw);

  const upperHood = new THREE.Mesh(
    tg(new THREE.BoxGeometry(1.72, 0.34, 1.48)),
    lipMat
  );
  upperHood.position.set(0, 0.42, 0.72);
  upperHood.rotation.x = -0.16;
  upperHood.castShadow = true;
  mouthJaw.add(upperHood);

  [-0.72, 0.72].forEach((cx) => {
    const cheek = new THREE.Mesh(
      tg(new THREE.BoxGeometry(0.28, 0.54, 1.1)),
      lipMat
    );
    cheek.position.set(cx, 0.22, 0.48);
    mouthJaw.add(cheek);
  });

  const toothGeo = tg(new THREE.ConeGeometry(0.11, 0.22, 4));
  for (let i = -1.5; i <= 1.5; i += 1) {
    const uTooth = new THREE.Mesh(toothGeo, toothMat);
    uTooth.rotation.x = Math.PI;
    uTooth.position.set(i * 0.36, 0.22, 1.38);
    mouthJaw.add(uTooth);

    const lTooth = new THREE.Mesh(toothGeo, toothMat);
    lTooth.position.set(i * 0.36, 0.62, 1.24);
    bodyGroup.add(lTooth);
  }

  // Expressive eyes perched above upper mouth lip
  const eyeWhiteGeo = tg(new THREE.SphereGeometry(0.2, 10, 10));
  const pupilGeo = tg(new THREE.SphereGeometry(0.09, 8, 8));
  [-0.44, 0.44].forEach((ex) => {
    const ew = new THREE.Mesh(eyeWhiteGeo, toothMat);
    ew.position.set(ex, 0.64, 0.96);
    mouthJaw.add(ew);
    const ep = new THREE.Mesh(pupilGeo, tireMat);
    ep.position.set(ex, 0.66, 1.12);
    mouthJaw.add(ep);
  });

  // Front Headlamps + Volumetric Beam Cones + SpotLights (for Bosque Oscuro!)
  const lampHousingGeo = tg(new THREE.CylinderGeometry(0.15, 0.17, 0.22, 10));
  const lampLensGeo = tg(new THREE.CircleGeometry(0.135, 12));
  const beamGeo = tg(new THREE.ConeGeometry(1.6, 10.5, 12, 1, true));
  const beamMeshes: THREE.Mesh[] = [];
  const headSpotLights: THREE.SpotLight[] = [];

  [-0.64, 0.64].forEach((lx) => {
    const housing = new THREE.Mesh(lampHousingGeo, chromeMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(lx, 0.56, 1.28);
    bodyGroup.add(housing);

    const lens = new THREE.Mesh(lampLensGeo, lampLensMat);
    lens.position.set(lx, 0.56, 1.4);
    bodyGroup.add(lens);

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(lx, 0.48, 6.6);
    beam.visible = false;
    bodyGroup.add(beam);
    beamMeshes.push(beam);

    const spot = new THREE.SpotLight(0xfff1c2, 0, 48, Math.PI / 4.4, 0.5, 1.1);
    spot.castShadow = false;
    spot.position.set(lx, 0.62, 1.38);
    spot.target.position.set(lx * 0.8, 0.1, 16.0);
    spot.visible = false;
    bodyGroup.add(spot);
    bodyGroup.add(spot.target);
    headSpotLights.push(spot);
  });

  // Driver seat backrest & steering wheel
  const seatBack = new THREE.Mesh(
    tg(new THREE.BoxGeometry(0.95, 0.78, 0.22)),
    rimMat
  );
  seatBack.position.set(0, 0.85, -0.85);
  bodyGroup.add(seatBack);

  const steeringPole = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 8)),
    chromeMat
  );
  steeringPole.rotation.x = -0.55;
  steeringPole.position.set(0, 0.84, 0.24);
  bodyGroup.add(steeringPole);

  const steeringWheel = new THREE.Mesh(
    tg(new THREE.TorusGeometry(0.19, 0.04, 8, 16)),
    tireMat
  );
  steeringWheel.position.set(0, 0.98, 0.14);
  steeringWheel.rotation.x = 0.72;
  bodyGroup.add(steeringWheel);

  // 4 Wide Kart Tires
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = tg(new THREE.CylinderGeometry(0.36, 0.36, 0.32, 14));
  const hubGeo = tg(new THREE.CylinderGeometry(0.18, 0.18, 0.35, 10));
  const wheelCoords: [number, number][] = [
    [-0.96, 0.88],
    [0.96, 0.88],
    [-0.98, -0.84],
    [0.98, -0.84],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const wMesh = new THREE.Mesh(wheelGeo, tireMat);
    wMesh.rotation.z = Math.PI / 2;
    wMesh.position.set(wx, 0.36, wz);
    wMesh.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    wMesh.add(hub);
    bodyGroup.add(wMesh);
    wheels.push(wMesh);
  });

  // Dual Chrome Exhaust Pipes + Turbo Flame Cones
  const exhaustFlames: THREE.Mesh[] = [];
  const pipeGeo = tg(new THREE.CylinderGeometry(0.1, 0.12, 0.65, 10));
  const flameGeo = tg(new THREE.ConeGeometry(0.16, 0.72, 8));
  [-0.45, 0.45].forEach((px) => {
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.rotation.x = Math.PI / 2.6;
    pipe.position.set(px, 0.68, -1.24);
    bodyGroup.add(pipe);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.rotation.x = -Math.PI / 2.6;
    flame.position.set(px, 0.76, -1.65);
    flame.visible = false;
    bodyGroup.add(flame);
    exhaustFlames.push(flame);
  });

  // Glowing 2-second Energy Shield Bubble Dome
  const shieldDomeMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.36,
      wireframe: true,
      depthWrite: false,
    })
  );
  const shieldShellMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0x62f2ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const shieldDomeGroup = new THREE.Group();
  shieldDomeGroup.position.set(0, 0.9, 0.05);
  shieldDomeGroup.visible = false;
  const shieldWire = new THREE.Mesh(
    tg(new THREE.SphereGeometry(2.05, 16, 12)),
    shieldDomeMat
  );
  const shieldShell = new THREE.Mesh(
    tg(new THREE.SphereGeometry(1.98, 16, 12)),
    shieldShellMat
  );
  shieldDomeGroup.add(shieldWire, shieldShell);
  bodyGroup.add(shieldDomeGroup);

  // Tomato Missile Transformation Shell (5s autopilot turbo mode!)
  const missileGroup = new THREE.Group();
  missileGroup.position.set(0, 1.05, 0);
  missileGroup.visible = false;
  const missileBodyMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe6192e,
      emissive: 0x8f0d1b,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.25,
    })
  );
  const missileGoldMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.72,
    })
  );
  const missileFlameMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xffb703,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const missileCoreMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xfff8d6,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
  );
  const mHull = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(1.05, 1.15, 3.1, 14)),
    missileBodyMat
  );
  mHull.rotation.x = Math.PI / 2;
  missileGroup.add(mHull);

  const mNose = new THREE.Mesh(
    tg(new THREE.ConeGeometry(1.05, 1.9, 14)),
    missileGoldMat
  );
  mNose.rotation.x = Math.PI / 2;
  mNose.position.z = 2.48;
  missileGroup.add(mNose);

  const mBand = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(1.18, 1.18, 0.34, 14)),
    missileGoldMat
  );
  mBand.rotation.x = Math.PI / 2;
  mBand.position.z = 0.9;
  missileGroup.add(mBand);

  const mNozzle = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(0.95, 0.65, 0.65, 12)),
    chromeMat
  );
  mNozzle.rotation.x = Math.PI / 2;
  mNozzle.position.z = -1.78;
  missileGroup.add(mNozzle);

  // 4 sleek rocket fins
  const finGeo = tg(new THREE.BoxGeometry(0.16, 0.85, 1.25));
  for (let fi = 0; fi < 4; fi++) {
    const finHolder = new THREE.Group();
    finHolder.rotation.z = (fi * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(finGeo, missileGoldMat);
    fin.position.set(0, 1.28, -1.05);
    finHolder.add(fin);
    missileGroup.add(finHolder);
  }

  // Green tomato crown leaf ring on nose
  const leafCrown = new THREE.Mesh(
    tg(new THREE.ConeGeometry(0.55, 0.45, 6)),
    tm(new THREE.MeshStandardMaterial({ color: 0x2ea043, roughness: 0.4 }))
  );
  leafCrown.rotation.x = Math.PI / 2;
  leafCrown.position.z = 1.62;
  missileGroup.add(leafCrown);

  const mOuterFlame = new THREE.Mesh(
    tg(new THREE.ConeGeometry(0.75, 2.8, 12)),
    missileFlameMat
  );
  mOuterFlame.rotation.x = -Math.PI / 2;
  mOuterFlame.position.z = -3.2;
  missileGroup.add(mOuterFlame);

  const mInnerFlame = new THREE.Mesh(
    tg(new THREE.ConeGeometry(0.42, 1.9, 10)),
    missileCoreMat
  );
  mInnerFlame.rotation.x = -Math.PI / 2;
  mInnerFlame.position.z = -2.85;
  missileGroup.add(mInnerFlame);

  root.add(missileGroup);

  return {
    root,
    bodyGroup,
    wheels,
    exhaustFlames,
    mouthJaw,
    setHeadlights: (on: boolean) => {
      lampLensMat.emissiveIntensity = on ? 1.85 : 0;
      for (let i = 0; i < beamMeshes.length; i++) {
        beamMeshes[i].visible = on;
      }
      for (let i = 0; i < headSpotLights.length; i++) {
        headSpotLights[i].visible = on;
        headSpotLights[i].intensity = on ? 6.5 : 0;
      }
    },
    setShield: (on: boolean) => {
      shieldDomeGroup.visible = on;
      if (on) {
        shieldDomeGroup.rotation.y += 0.06;
      }
    },
    setMissileMode: (on: boolean, elapsed = 0) => {
      missileGroup.visible = on;
      bodyGroup.visible = !on;
      if (on) {
        const pulse = 0.85 + Math.sin(elapsed * 32) * 0.25;
        mOuterFlame.scale.set(1, pulse, 1);
        mInnerFlame.scale.set(1, 0.9 + Math.cos(elapsed * 38) * 0.2, 1);
        missileGroup.rotation.z = Math.sin(elapsed * 10) * 0.14;
      }
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function buildKartTrack({
  group,
  colliders,
  trackGeo,
  trackMat,
  trackTex,
  addDarkEdges,
  woodMat,
  maxAnisotropy,
}: KartTrackDeps): KartTrackSystem {
  const { cx, cz } = KART_TRACK_ARENA;
  const trackGroup = new THREE.Group();
  trackGroup.name = 'KartTrackArena';
  group.add(trackGroup);

  // Lightweight minimal horizon (only shown in Race-Only Optimization Mode when rest of world is hidden)
  const horizonGroup = new THREE.Group();
  horizonGroup.name = 'KartRaceHorizon';
  horizonGroup.visible = false;
  const horizonGroundMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe6a8b2, fog: true })
  );
  const horizonGround = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(300, 24)),
    horizonGroundMat
  );
  horizonGround.rotation.x = -Math.PI / 2;
  horizonGround.position.set(cx, -0.22, cz);
  const hillsGeo = trackGeo(new THREE.CylinderGeometry(225, 260, 42, 32, 1, true));
  const hPos = hillsGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const vy = hPos.getY(i);
    if (vy > 0) {
      const ang = Math.atan2(hPos.getZ(i), hPos.getX(i));
      const bump =
        Math.sin(ang * 5) * 8 +
        Math.cos(ang * 9 + 0.7) * 5 +
        Math.sin(ang * 14 - 1.1) * 3;
      hPos.setY(i, vy + bump);
    }
  }
  hillsGeo.computeVertexNormals();
  const horizonHillsMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc27b89,
      side: THREE.DoubleSide,
      fog: true,
    })
  );
  const horizonHills = new THREE.Mesh(hillsGeo, horizonHillsMat);
  horizonHills.position.set(cx, 16, cz);
  horizonGroup.add(horizonGround, horizonHills);
  trackGroup.add(horizonGroup);

  const HORIZON_PALETTES: Record<KartTrackTheme, { ground: number; hills: number }> = {
    crimson: { ground: 0xe6b5be, hills: 0xc2788a },
    snow: { ground: 0xeaf6ff, hills: 0xb7d9f2 },
    dark_forest: { ground: 0x16221b, hills: 0x0e1712 },
    rocks: { ground: 0xd9a882, hills: 0xa86e49 },
    underwater: { ground: 0x0f5d6b, hills: 0x0a424f },
    skate: { ground: 0xb8cbe0, hills: 0x7e8fb0 },
    candy_xmas: { ground: 0xffeef6, hills: 0xf0b5ce },
  };
  const syncHorizonPalette = (theme: KartTrackTheme) => {
    const pal = HORIZON_PALETTES[theme];
    horizonGroundMat.color.setHex(pal.ground);
    horizonHillsMat.color.setHex(pal.hills);
  };
  syncHorizonPalette('crimson');

  // Curated wide-arc racing circuits (zero dead-back hairpins!)
  const TRACK_SHAPES: Record<KartTrackTheme, Array<[number, number]>> = {
    crimson: [
      [-40, 78], [24, 78], [94, 78], [138, 60], [148, 22], [132, -12],
      [92, -10], [58, 12], [24, 8], [18, -26], [56, -46], [110, -48],
      [142, -70], [112, -92], [54, -88], [-10, -70], [-72, -88], [-130, -80],
      [-146, -40], [-124, -6], [-80, -8], [-62, 22], [-106, 42], [-136, 64], [-96, 78],
    ],
    snow: [
      [-42, 80], [26, 80], [98, 78], [144, 54], [146, 10], [120, -22],
      [74, -20], [34, -28], [40, -64], [90, -86], [138, -74], [122, -92],
      [60, -90], [-12, -84], [-80, -90], [-136, -72], [-146, -28], [-118, 4],
      [-74, 8], [-60, 36], [-102, 58], [-136, 72], [-96, 80],
    ],
    dark_forest: [
      [-44, 78], [22, 78], [90, 74], [136, 48], [146, 8], [120, -26],
      [76, -16], [42, 10], [8, 0], [16, -38], [64, -54], [118, -60],
      [142, -82], [102, -92], [38, -84], [-28, -90], [-92, -82], [-140, -68],
      [-146, -26], [-116, 4], [-72, -8], [-58, 24], [-100, 50], [-134, 70], [-96, 78],
    ],
    rocks: [
      [-42, 80], [28, 80], [104, 78], [144, 52], [142, 10], [100, -6],
      [54, 10], [18, -14], [40, -48], [98, -50], [140, -70], [114, -92],
      [48, -88], [-22, -76], [-88, -90], [-138, -70], [-146, -26], [-110, -2],
      [-66, -4], [-66, 30], [-112, 48], [-136, 72], [-94, 80],
    ],
    underwater: [
      [-44, 76], [18, 78], [84, 76], [134, 58], [146, 18], [126, -22],
      [80, -34], [38, -20], [18, -46], [56, -74], [110, -82], [138, -60],
      [130, -86], [78, -92], [16, -86], [-48, -90], [-112, -80], [-146, -44],
      [-128, 2], [-80, 14], [-52, 38], [-98, 60], [-134, 72], [-96, 78],
    ],
    skate: [
      [-44, 82], [24, 82], [98, 82], [144, 60], [148, 12], [142, -44],
      [112, -84], [54, -90], [-6, -82], [-66, -90], [-126, -80], [-146, -38],
      [-126, 4], [-78, 14], [-58, 38], [-104, 58], [-136, 74], [-98, 82],
    ],
    candy_xmas: [
      [-42, 80], [22, 78], [88, 80], [138, 56], [146, 16], [118, -14],
      [70, -2], [32, -18], [50, -54], [110, -58], [142, -80], [100, -92],
      [34, -82], [-30, -90], [-92, -82], [-140, -58], [-146, -16], [-110, 8],
      [-66, 2], [-58, 34], [-104, 56], [-136, 72], [-98, 80],
    ],
  };

  // Resample & gently relax control points so every bend flows uniformly without pinching
  const makeCurveForTheme = (theme: KartTrackTheme) => {
    const rawCurve = new THREE.CatmullRomCurve3(
      TRACK_SHAPES[theme].map(([ox, oz]) => new THREE.Vector3(cx + ox, 0.05, cz + oz)),
      true,
      'centripetal',
      0.5
    );
    const SAMPLE_N = 96;
    let pts: Array<[number, number]> = [];
    for (let i = 0; i < SAMPLE_N; i++) {
      const p = rawCurve.getPointAt(i / SAMPLE_N);
      pts.push([p.x, p.z]);
    }
    // Iterative gentle smoothing to round tight corners cleanly while keeping track identity
    for (let pass = 0; pass < 10; pass++) {
      const next: Array<[number, number]> = new Array(SAMPLE_N);
      for (let i = 0; i < SAMPLE_N; i++) {
        const prev = pts[(i - 1 + SAMPLE_N) % SAMPLE_N];
        const cur = pts[i];
        const nxt = pts[(i + 1) % SAMPLE_N];
        next[i] = [
          cur[0] * 0.56 + (prev[0] + nxt[0]) * 0.22,
          cur[1] * 0.56 + (prev[1] + nxt[1]) * 0.22,
        ];
      }
      pts = next;
    }
    return new THREE.CatmullRomCurve3(
      pts.map(([x, z]) => new THREE.Vector3(x, 0.05, z)),
      true,
      'centripetal',
      0.5
    );
  };

  let curve = makeCurveForTheme('crimson');
  const trackWidth = 22.4; // Double-wide Grand Prix road!
  const SEGMENTS = 560;
  const halfW = trackWidth / 2;

  // Build smoothed, curvature-clamped road edge offsets so inner turns NEVER fold or z-fight
  const sampleSafeRibbonFrames = (c: THREE.CatmullRomCurve3, maxSideOffset: number) => {
    const centers: Array<{ x: number; z: number; tx: number; tz: number; nx: number; nz: number }> = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = (i / SEGMENTS) % 1;
      const pt = c.getPointAt(t);
      const tan = c.getTangentAt(t).normalize();
      centers.push({
        x: pt.x,
        z: pt.z,
        tx: tan.x,
        tz: tan.z,
        nx: -tan.z,
        nz: tan.x,
      });
    }
    // Left edge = center - n * offL, Right edge = center + n * offR
    // Compute raw offset points, then clamp/prevent backward folding on tight inner apexes
    const leftPts: Array<[number, number]> = centers.map((f) => [f.x - f.nx * maxSideOffset, f.z - f.nz * maxSideOffset]);
    const rightPts: Array<[number, number]> = centers.map((f) => [f.x + f.nx * maxSideOffset, f.z + f.nz * maxSideOffset]);

    const enforceNonFolding = (edge: Array<[number, number]>, sideSign: 1 | -1) => {
      // Detect any segment that reverses along centerline tangent and smoothly pull toward safe radius
      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < SEGMENTS; i++) {
          const prev = edge[(i - 1 + SEGMENTS) % SEGMENTS];
          const cur = edge[i];
          const nxt = edge[(i + 1) % SEGMENTS];
          const f = centers[i];
          const stepDot = (cur[0] - prev[0]) * f.tx + (cur[1] - prev[1]) * f.tz;
          const nextDot = (nxt[0] - cur[0]) * f.tx + (nxt[1] - cur[1]) * f.tz;
          if (stepDot < 0.05 || nextDot < 0.05) {
            // Pull slightly closer to average of neighbors and keep outside centerline minimum gap
            const avgX = (prev[0] + nxt[0]) * 0.5;
            const avgZ = (prev[1] + nxt[1]) * 0.5;
            const blendedX = cur[0] * 0.35 + avgX * 0.65;
            const blendedZ = cur[1] * 0.35 + avgZ * 0.65;
            const lat = (blendedX - f.x) * (f.nx * sideSign) + (blendedZ - f.z) * (f.nz * sideSign);
            const safeLat = Math.max(halfW * 0.42, Math.min(maxSideOffset, lat));
            edge[i] = [f.x + f.nx * sideSign * safeLat, f.z + f.nz * sideSign * safeLat];
          }
        }
      }
      // Subtle smoothing pass on the clamped inner edge so the curve stays uniform & crisp
      for (let pass = 0; pass < 2; pass++) {
        const copy = edge.map((p) => [p[0], p[1]] as [number, number]);
        for (let i = 0; i < SEGMENTS; i++) {
          const prev = copy[(i - 1 + SEGMENTS) % SEGMENTS];
          const cur = copy[i];
          const nxt = copy[(i + 1) % SEGMENTS];
          const f = centers[i];
          const smX = cur[0] * 0.6 + (prev[0] + nxt[0]) * 0.2;
          const smZ = cur[1] * 0.6 + (prev[1] + nxt[1]) * 0.2;
          const lat = (smX - f.x) * (f.nx * sideSign) + (smZ - f.z) * (f.nz * sideSign);
          if (lat >= halfW * 0.4) {
            edge[i] = [smX, smZ];
          }
        }
      }
      edge[SEGMENTS] = [edge[0][0], edge[0][1]];
    };

    enforceNonFolding(leftPts, -1);
    enforceNonFolding(rightPts, 1);
    return { centers, leftPts, rightPts };
  };

  const buildRoadGeoFromCurve = (c: THREE.CatmullRomCurve3) => {
    const { leftPts, rightPts } = sampleSafeRibbonFrames(c, halfW);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      const lp = leftPts[i];
      const rp = rightPts[i];
      positions.push(lp[0], 0.055, lp[1]);
      positions.push(rp[0], 0.055, rp[1]);
      // Explicitly point ALL road normals straight UP for 100% uniform corner shading!
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, t);
      uvs.push(1, t);
      if (i < SEGMENTS) {
        const a = i * 2;
        const b = i * 2 + 1;
        const cc = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        // Verify triangle Y-normal points upward (+Y) to avoid inverted faces in any curve
        const ax = positions[a * 3], az = positions[a * 3 + 2];
        const bx = positions[b * 3], bz = positions[b * 3 + 2];
        const cxv = positions[cc * 3], czv = positions[cc * 3 + 2];
        const ny = (bz - az) * (cxv - ax) - (bx - ax) * (czv - az);
        if (ny >= 0) {
          indices.push(a, b, cc, b, d, cc);
        } else {
          indices.push(a, cc, b, b, cc, d);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    return g;
  };

  // Continuous 3D Kerb / Rumble Strip Geometries built from the exact same non-folding edges!
  const buildKerbGeo = (c: THREE.CatmullRomCurve3, side: 1 | -1) => {
    const innerR = sampleSafeRibbonFrames(c, halfW - 0.12);
    const outerR = sampleSafeRibbonFrames(c, halfW + 1.25);
    const inEdge = side === 1 ? innerR.rightPts : innerR.leftPts;
    const outEdge = side === 1 ? outerR.rightPts : outerR.leftPts;
    const kp: number[] = [];
    const kn: number[] = [];
    const ki: number[] = [];
    const kc: number[] = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      kp.push(inEdge[i][0], 0.105, inEdge[i][1]);
      kp.push(outEdge[i][0], 0.21, outEdge[i][1]);
      kn.push(0, 1, 0, 0, 1, 0);
      const alt = Math.floor(i / 4) % 2 === 0 ? 1 : 0;
      kc.push(alt, alt, alt, alt, alt, alt);
      if (i < SEGMENTS) {
        const a = i * 2;
        const b = i * 2 + 1;
        const cc = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        if (side === 1) ki.push(a, b, cc, b, d, cc);
        else ki.push(a, cc, b, b, cc, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(kn, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3));
    g.setIndex(ki);
    return g;
  };

  const recolorKerbGeo = (g: THREE.BufferGeometry, colA: number, colB: number) => {
    const cA = new THREE.Color(colA);
    const cB = new THREE.Color(colB);
    const attr = g.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i <= SEGMENTS; i++) {
      const col = Math.floor(i / 4) % 2 === 0 ? cA : cB;
      attr.setXYZ(i * 2, col.r, col.g, col.b);
      attr.setXYZ(i * 2 + 1, col.r, col.g, col.b);
    }
    attr.needsUpdate = true;
  };

  const infieldGeo = trackGeo(new THREE.PlaneGeometry(356, 224));
  const checkerTex = trackTex(createCheckeredTexture(maxAnisotropy));
  const checkerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: checkerTex,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const chevronTex = trackTex(createTurnChevronTexture(maxAnisotropy));
  const scoldBubbleTex = trackTex(createScoldBubbleTexture(maxAnisotropy));
  const sharedRoughTex = trackTex(createRoadRoughnessTexture(maxAnisotropy));

  // Static Outer Fence Colliders expanded for double-wide circuit
  const fenceGeo = trackGeo(new THREE.BoxGeometry(1.4, 1.8, 1.4));
  const fencePrimaryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 })
  );
  const fenceWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
  );
  for (let x = cx - 172; x <= cx + 172; x += 12) {
    [cz - 108, cz + 108].forEach((fz) => {
      const m = new THREE.Mesh(
        fenceGeo,
        Math.abs(Math.round(x / 12)) % 2 === 0 ? fencePrimaryMat : fenceWhiteMat
      );
      m.position.set(x, 0.9, fz);
      trackGroup.add(m);
    });
  }
  for (let z = cz - 96; z <= cz + 96; z += 12) {
    [cx - 172, cx + 172].forEach((fx) => {
      const m = new THREE.Mesh(
        fenceGeo,
        Math.abs(Math.round(z / 12)) % 2 === 0 ? fencePrimaryMat : fenceWhiteMat
      );
      m.position.set(fx, 0.9, z);
      trackGroup.add(m);
    });
  }
  colliders.push(
    { id: 'kart-fence-n', minX: cx - 175, maxX: cx + 175, minZ: cz - 110, maxZ: cz - 107 },
    { id: 'kart-fence-s', minX: cx - 175, maxX: cx + 175, minZ: cz + 107, maxZ: cz + 110 },
    { id: 'kart-fence-w', minX: cx - 175, maxX: cx - 171, minZ: cz - 110, maxZ: cz + 110 },
    { id: 'kart-fence-e', minX: cx + 171, maxX: cx + 175, minZ: cz - 110, maxZ: cz + 110 }
  );

  // Start / Finish Transform Helper (supports 4 multiplayer karts in 2x2 grid!)
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const startYaw = Math.atan2(startTan.x, startTan.z);

  const finishStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(trackWidth, 2.8)),
    checkerMat
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.rotation.z = -startYaw;
  finishStrip.position.set(startPt.x, 0.072, startPt.z);
  trackGroup.add(finishStrip);

  // Painted F1-style starting grid boxes for all 4 slots
  const gridBoxGeo = trackGeo(new THREE.PlaneGeometry(2.8, 3.8));
  const gridBoxMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const gridBoxMeshes: THREE.Mesh[] = [];
  const startNx = -startTan.z;
  const startNz = startTan.x;
  [0, 1, 2, 3].forEach((slot) => {
    const row = Math.floor(slot / 2);
    const col = slot % 2 === 0 ? -1 : 1;
    const laneOffset = col * 4.6;
    const backOffset = 3.6 + row * 5.2;
    const box = new THREE.Mesh(gridBoxGeo, gridBoxMat);
    box.rotation.x = -Math.PI / 2;
    box.rotation.z = -startYaw;
    box.position.set(
      startPt.x + startNx * laneOffset - startTan.x * backOffset,
      0.068,
      startPt.z + startNz * laneOffset - startTan.z * backOffset
    );
    gridBoxMeshes.push(box);
    trackGroup.add(box);
  });

  // 12 Equally Distributed Wide Turbo Boost Pads around the elaborated track
  const turboPads: TurboPadSpec[] = [];
  const turboPadGroups: THREE.Group[] = [];
  const jumpRamps: JumpRampSpec[] = [];
  const PAD_COUNT = 12;
  const padMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffeb3b,
      emissive: 0xff8800,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );
  const padArrowMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x26e6ff })
  );
  const padBaseGeo = trackGeo(new THREE.BoxGeometry(5.0, 0.08, 3.2));
  const chevronGeo = trackGeo(new THREE.ConeGeometry(0.82, 1.35, 3));

  for (let i = 0; i < PAD_COUNT; i++) {
    const ptVal = (i + 0.5) / PAD_COUNT;
    const p = curve.getPointAt(ptVal);
    const tg = curve.getTangentAt(ptVal).normalize();
    const padYaw = Math.atan2(tg.x, tg.z);
    const padG = new THREE.Group();
    padG.position.set(p.x, 0.068, p.z);
    padG.rotation.y = padYaw;

    const base = new THREE.Mesh(padBaseGeo, padMat);
    padG.add(base);
    [-1.25, 1.25].forEach((ox) => {
      const chev = new THREE.Mesh(chevronGeo, padArrowMat);
      chev.rotation.x = Math.PI / 2;
      chev.position.set(ox, 0.09, 0);
      padG.add(chev);
    });

    trackGroup.add(padG);
    turboPadGroups.push(padG);
    turboPads.push({ x: p.x, z: p.z, radius: 3.1 });
  }

  // Shared pickup geometries & materials
  const tomatoSphereGeo = trackGeo(new THREE.SphereGeometry(0.48, 12, 10));
  const tomatoStemGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.2, 5));
  const tomatoRingGeo = trackGeo(new THREE.RingGeometry(0.56, 0.86, 18));
  const tomatoStemMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2ea043, roughness: 0.45 })
  );

  // 18 Collectable Trackside Red Tomatoes (spread across 3 lanes, start 0, max 3)
  const tomatoPickups: TomatoPickupSpec[] = [];
  const tomatoSphereMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf42c2c,
      emissive: 0x520404,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  const tomatoRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffeb3b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  const TOMATO_COUNT = 18;
  const lanes3 = [-6.5, 0, 6.5];
  for (let i = 0; i < TOMATO_COUNT; i++) {
    const tVal = (i + 0.32) / TOMATO_COUNT;
    const p = curve.getPointAt(tVal % 1);
    const tg = curve.getTangentAt(tVal % 1).normalize();
    const nx = -tg.z;
    const nz = tg.x;
    const laneOffset = lanes3[i % 3];
    const px = p.x + nx * laneOffset;
    const pz = p.z + nz * laneOffset;

    const holder = new THREE.Group();
    holder.position.set(px, 0.08, pz);
    const ring = new THREE.Mesh(tomatoRingGeo, tomatoRingMat);
    ring.rotation.x = -Math.PI / 2;
    holder.add(ring);
    const tMeshGroup = new THREE.Group();
    tMeshGroup.position.y = 0.68;
    const body = new THREE.Mesh(tomatoSphereGeo, tomatoSphereMat);
    body.scale.set(1.08, 0.9, 1.08);
    const stem = new THREE.Mesh(tomatoStemGeo, tomatoStemMat);
    stem.rotation.x = Math.PI;
    stem.position.y = 0.46;
    tMeshGroup.add(body, stem);
    holder.add(tMeshGroup);
    trackGroup.add(holder);

    tomatoPickups.push({
      x: px,
      z: pz,
      respawnTimer: 0,
      group: holder,
      tomatoGroup: tMeshGroup,
    });
  }

  // 1 Giant Purple Tomato Pickup (normal size before pickup, appears ONCE per race at t = 0.28)
  const purpleTomatoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b30ff,
      emissive: 0x5c10a8,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );
  const purpleRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd980ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  const gpPt = curve.getPointAt(0.28);
  const gpHolder = new THREE.Group();
  gpHolder.position.set(gpPt.x, 0.08, gpPt.z);
  const gpRing = new THREE.Mesh(tomatoRingGeo, purpleRingMat);
  gpRing.rotation.x = -Math.PI / 2;
  gpHolder.add(gpRing);
  const gpMeshGroup = new THREE.Group();
  gpMeshGroup.position.y = 0.72;
  const gpBody = new THREE.Mesh(tomatoSphereGeo, purpleTomatoMat);
  gpBody.scale.set(1.12, 0.92, 1.12);
  const gpStem = new THREE.Mesh(tomatoStemGeo, tomatoStemMat);
  gpStem.rotation.x = Math.PI;
  gpStem.position.y = 0.48;
  gpMeshGroup.add(gpBody, gpStem);
  gpHolder.add(gpMeshGroup);
  trackGroup.add(gpHolder);
  const giantPurplePickup: GiantPurplePickupSpec = {
    x: gpPt.x,
    z: gpPt.z,
    collected: false,
    group: gpHolder,
    tomatoGroup: gpMeshGroup,
  };

  // 8 Respawning Track Shields (2s immunity)
  const shieldPickups: ShieldPickupSpec[] = [];
  const shieldCoreGeo = trackGeo(new THREE.OctahedronGeometry(0.54, 0));
  const shieldRimGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.075, 6, 18));
  const shieldPickupMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.78,
      roughness: 0.18,
      metalness: 0.35,
    })
  );
  const shieldGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.28,
    })
  );
  const SHIELD_COUNT = 8;
  for (let i = 0; i < SHIELD_COUNT; i++) {
    const tVal = (i + 0.18) / SHIELD_COUNT;
    const sp = curve.getPointAt(tVal % 1);
    const stg = curve.getTangentAt(tVal % 1).normalize();
    const snx = -stg.z;
    const snz = stg.x;
    const laneOffset = i % 2 === 0 ? -5.8 : 5.8;
    const sx = sp.x + snx * laneOffset;
    const sz = sp.z + snz * laneOffset;

    const sHolder = new THREE.Group();
    sHolder.position.set(sx, 0.08, sz);
    const sRing = new THREE.Mesh(tomatoRingGeo, purpleRingMat);
    sRing.rotation.x = -Math.PI / 2;
    sHolder.add(sRing);
    const sMeshGroup = new THREE.Group();
    sMeshGroup.position.y = 0.8;
    const core = new THREE.Mesh(shieldCoreGeo, shieldPickupMat);
    core.scale.set(1.0, 1.25, 0.55);
    const rim = new THREE.Mesh(shieldRimGeo, shieldGoldMat);
    sMeshGroup.add(core, rim);
    sHolder.add(sMeshGroup);
    trackGroup.add(sHolder);

    shieldPickups.push({
      x: sx,
      z: sz,
      respawnTimer: 0,
      group: sHolder,
      shieldGroup: sMeshGroup,
    });
  }

  // 8 Rotten Tomato Pickups (EXCLUSIVE for 1st place! Drops 2s drift/spinout hazard)
  const rottenPickups: RottenPickupSpec[] = [];
  const rottenBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c6e22,
      emissive: 0x334008,
      emissiveIntensity: 0.55,
      roughness: 0.55,
    })
  );
  const rottenRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    })
  );
  const stinkPuffGeo = trackGeo(new THREE.SphereGeometry(0.14, 7, 7));
  const stinkPuffMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xc4ff57, transparent: true, opacity: 0.8 })
  );
  const ROTTEN_COUNT = 8;
  for (let i = 0; i < ROTTEN_COUNT; i++) {
    const tVal = (i + 0.58) / ROTTEN_COUNT;
    const rp = curve.getPointAt(tVal % 1);
    const rtg = curve.getTangentAt(tVal % 1).normalize();
    const rnx = -rtg.z;
    const rnz = rtg.x;
    const laneOffset = i % 2 === 0 ? -3.4 : 3.4;
    const rx = rp.x + rnx * laneOffset;
    const rz = rp.z + rnz * laneOffset;

    const rHolder = new THREE.Group();
    rHolder.position.set(rx, 0.08, rz);
    const rRing = new THREE.Mesh(tomatoRingGeo, rottenRingMat);
    rRing.rotation.x = -Math.PI / 2;
    rHolder.add(rRing);
    const rMeshGroup = new THREE.Group();
    rMeshGroup.position.y = 0.72;
    const rBody = new THREE.Mesh(tomatoSphereGeo, rottenBodyMat);
    rBody.scale.set(1.12, 0.86, 1.12);
    const rStem = new THREE.Mesh(tomatoStemGeo, tomatoStemMat);
    rStem.rotation.x = Math.PI;
    rStem.position.y = 0.44;
    const puff = new THREE.Mesh(stinkPuffGeo, stinkPuffMat);
    puff.position.set(0.32, 0.68, 0);
    rMeshGroup.add(rBody, rStem, puff);
    rHolder.add(rMeshGroup);
    trackGroup.add(rHolder);

    rottenPickups.push({
      x: rx,
      z: rz,
      respawnTimer: 0,
      group: rHolder,
      tomatoGroup: rMeshGroup,
    });
  }

  // 6 Missile Tomato Pickups (EXCLUSIVE for non-1st place! 5s autopilot turbo missile)
  const missilePickups: MissilePickupSpec[] = [];
  const missileIconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2a44,
      emissive: 0xc21024,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.3,
    })
  );
  const missileIconGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff8c00,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.6,
    })
  );
  const missileRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff8c1a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    })
  );
  const mBodyGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 10));
  const mTipGeo = trackGeo(new THREE.ConeGeometry(0.3, 0.52, 10));
  const mFinGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.08, 0.35));
  const MISSILE_COUNT = 6;
  for (let i = 0; i < MISSILE_COUNT; i++) {
    const tVal = (i + 0.72) / MISSILE_COUNT;
    const mp = curve.getPointAt(tVal % 1);
    const mtg = curve.getTangentAt(tVal % 1).normalize();
    const mnx = -mtg.z;
    const mnz = mtg.x;
    const laneOffset = i % 2 === 0 ? 7.4 : -7.4;
    const mx = mp.x + mnx * laneOffset;
    const mz = mp.z + mnz * laneOffset;

    const mHolder = new THREE.Group();
    mHolder.position.set(mx, 0.08, mz);
    const mRing = new THREE.Mesh(tomatoRingGeo, missileRingMat);
    mRing.rotation.x = -Math.PI / 2;
    mHolder.add(mRing);
    const mMeshGroup = new THREE.Group();
    mMeshGroup.position.y = 0.85;
    const mb = new THREE.Mesh(mBodyGeo, missileIconMat);
    mb.rotation.z = -0.35;
    const mt = new THREE.Mesh(mTipGeo, missileIconGoldMat);
    mt.position.set(0.24, 0.62, 0);
    mt.rotation.z = -0.35;
    const mf = new THREE.Mesh(mFinGeo, missileIconGoldMat);
    mf.position.set(-0.14, -0.32, 0);
    mf.rotation.z = -0.35;
    mMeshGroup.add(mb, mt, mf);
    mHolder.add(mMeshGroup);
    trackGroup.add(mHolder);

    missilePickups.push({
      x: mx,
      z: mz,
      respawnTimer: 0,
      group: mHolder,
      missileGroup: mMeshGroup,
    });
  }

  // Dynamic Theme Layer (road surface, kerbs, street lamps, arch banner, corner chevrons, scenery)
  const themeGroup = new THREE.Group();
  trackGroup.add(themeGroup);

  let themeGeos: THREE.BufferGeometry[] = [];
  let themeMats: THREE.Material[] = [];
  let themeTexs: THREE.Texture[] = [];
  const dtg = <T extends THREE.BufferGeometry>(g: T) => {
    themeGeos.push(g);
    return g;
  };
  const dtm = <T extends THREE.Material>(m: T) => {
    themeMats.push(m);
    return m;
  };
  const dtt = <T extends THREE.Texture>(t: T) => {
    themeTexs.push(t);
    return t;
  };

  let animatedScoldRigs: Array<{
    arm: THREE.Group;
    head: THREE.Group;
    kidHead: THREE.Group;
    bubble: THREE.Mesh;
    phase: number;
  }> = [];
  let animatedFloaters: Array<{
    mesh: THREE.Object3D;
    baseY: number;
    speed: number;
    phase: number;
  }> = [];
  let currentTheme: KartTrackTheme = 'crimson';

  const clearTheme = () => {
    while (themeGroup.children.length > 0) {
      themeGroup.remove(themeGroup.children[0]);
    }
    animatedScoldRigs = [];
    animatedFloaters = [];
    themeGeos.forEach((g) => g.dispose());
    themeMats.forEach((m) => m.dispose());
    themeTexs.forEach((t) => t.dispose());
    themeGeos = [];
    themeMats = [];
    themeTexs = [];
  };

  // Sample perimeter prop slots safely outside the 22.4m wide road ribbon
  const collectSafePropSpots = (
    count: number,
    minDist = 17.5,
    maxDist = 30
  ): Array<[number, number, number]> => {
    const out: Array<[number, number, number]> = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t).normalize();
      const nx = -tg.z;
      const nz = tg.x;
      const side = i % 2 === 0 ? 1 : -1;
      const offset = minDist + (((i * 37) % 100) / 100) * (maxDist - minDist);
      const sx = p.x + nx * side * offset;
      const sz = p.z + nz * side * offset;
      if (Math.abs(sx - cx) > 168 || Math.abs(sz - cz) > 103) continue;

      let tooCloseToRoad = false;
      for (let k = 0; k < 140; k++) {
        const cp = curve.getPointAt(k / 140);
        const dx = sx - cp.x;
        const dz = sz - cp.z;
        if (dx * dx + dz * dz < 14.2 * 14.2) {
          tooCloseToRoad = true;
          break;
        }
      }
      if (!tooCloseToRoad) {
        out.push([sx, sz, Math.atan2(tg.x, tg.z)]);
      }
    }
    return out;
  };

  // Pre-allocated curve LUT (640 points) refreshed whenever a theme changes track shape
  const LUT_N = 640;
  const lutPts: THREE.Vector3[] = [];
  const lutTans: THREE.Vector3[] = [];
  const rebuildCurveLut = () => {
    lutPts.length = 0;
    lutTans.length = 0;
    for (let i = 0; i < LUT_N; i++) {
      const t = i / LUT_N;
      lutPts.push(curve.getPointAt(t));
      lutTans.push(curve.getTangentAt(t).normalize());
    }
  };
  rebuildCurveLut();

  const RAMP_SLOTS = [0.09, 0.24, 0.41, 0.56, 0.73, 0.89];

  const repositionTrackItemsForCurve = () => {
    const sPt = curve.getPointAt(0);
    const sTan = curve.getTangentAt(0).normalize();
    const sYaw = Math.atan2(sTan.x, sTan.z);
    const sNx = -sTan.z;
    const sNz = sTan.x;
    finishStrip.rotation.z = -sYaw;
    finishStrip.position.set(sPt.x, 0.072, sPt.z);
    gridBoxMeshes.forEach((box, slot) => {
      const row = Math.floor(slot / 2);
      const col = slot % 2 === 0 ? -1 : 1;
      const laneOffset = col * 4.6;
      const backOffset = 3.6 + row * 5.2;
      box.rotation.z = -sYaw;
      box.position.set(
        sPt.x + sNx * laneOffset - sTan.x * backOffset,
        0.068,
        sPt.z + sNz * laneOffset - sTan.z * backOffset
      );
    });

    // Helper: pick nearest curve t whose (x,z) stays strictly outside forbidden zones (ramps, pads, pickups)
    const isFarFrom = (x: number, z: number, list: Array<{ x: number; z: number; minDist: number }>) => {
      for (let k = 0; k < list.length; k++) {
        const dx = x - list[k].x;
        const dz = z - list[k].z;
        if (dx * dx + dz * dz < list[k].minDist * list[k].minDist) return false;
      }
      return true;
    };

    const rampExclusion: Array<{ x: number; z: number; minDist: number }> = jumpRamps.map((r) => ({
      x: r.x,
      z: r.z,
      minDist: 17.5,
    }));
    const startExclusion: Array<{ x: number; z: number; minDist: number }> = [
      { x: sPt.x, z: sPt.z, minDist: 14.0 },
    ];

    // 1. Place Turbo Boost Pads strictly away from ramps and start line
    const placedPads: Array<{ x: number; z: number; minDist: number }> = [];
    turboPads.forEach((pad, i) => {
      let bestT = (i + 0.5) / PAD_COUNT;
      let chosenX = 0;
      let chosenZ = 0;
      let chosenTanX = 0;
      let chosenTanZ = 1;
      for (let step = 0; step < 36; step++) {
        const offsetT = step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * 0.009;
        const tryT = ((bestT + offsetT) % 1 + 1) % 1;
        const p = curve.getPointAt(tryT);
        const tg = curve.getTangentAt(tryT).normalize();
        if (
          isFarFrom(p.x, p.z, rampExclusion) &&
          isFarFrom(p.x, p.z, startExclusion) &&
          isFarFrom(p.x, p.z, placedPads)
        ) {
          chosenX = p.x;
          chosenZ = p.z;
          chosenTanX = tg.x;
          chosenTanZ = tg.z;
          break;
        }
      }
      if (chosenX === 0 && chosenZ === 0) {
        const p = curve.getPointAt(bestT);
        const tg = curve.getTangentAt(bestT).normalize();
        chosenX = p.x;
        chosenZ = p.z;
        chosenTanX = tg.x;
        chosenTanZ = tg.z;
      }
      pad.x = chosenX;
      pad.z = chosenZ;
      placedPads.push({ x: chosenX, z: chosenZ, minDist: 16.0 });
      const g = turboPadGroups[i];
      if (g) {
        g.position.set(chosenX, 0.068, chosenZ);
        g.rotation.y = Math.atan2(chosenTanX, chosenTanZ);
      }
    });

    // 2. Place ALL pickups strictly away from ramps, turbo pads, start line, and each other
    const pickupExclusions: Array<{ x: number; z: number; minDist: number }> = [
      ...jumpRamps.map((r) => ({ x: r.x, z: r.z, minDist: 14.5 })),
      ...turboPads.map((p) => ({ x: p.x, z: p.z, minDist: 12.5 })),
      { x: sPt.x, z: sPt.z, minDist: 12.0 },
    ];
    const placedPickups: Array<{ x: number; z: number; minDist: number }> = [];
    const findSafePickupPos = (prefT: number, laneOffset: number) => {
      for (let step = 0; step < 48; step++) {
        const offsetT = step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * 0.008;
        const tryT = ((prefT + offsetT) % 1 + 1) % 1;
        const p = curve.getPointAt(tryT);
        const tg = curve.getTangentAt(tryT).normalize();
        const nx = -tg.z;
        const nz = tg.x;
        const sx = p.x + nx * laneOffset;
        const sz = p.z + nz * laneOffset;
        if (isFarFrom(sx, sz, pickupExclusions) && isFarFrom(sx, sz, placedPickups)) {
          placedPickups.push({ x: sx, z: sz, minDist: 4.8 });
          return { x: sx, z: sz };
        }
      }
      const p = curve.getPointAt(prefT % 1);
      const tg = curve.getTangentAt(prefT % 1).normalize();
      const sx = p.x - tg.z * laneOffset;
      const sz = p.z + tg.x * laneOffset;
      placedPickups.push({ x: sx, z: sz, minDist: 4.8 });
      return { x: sx, z: sz };
    };

    tomatoPickups.forEach((tp, i) => {
      const pos = findSafePickupPos((i + 0.32) / TOMATO_COUNT, lanes3[i % 3]);
      tp.x = pos.x;
      tp.z = pos.z;
      tp.group.position.set(tp.x, 0.08, tp.z);
    });
    const gpPos = findSafePickupPos(0.28, 0);
    giantPurplePickup.x = gpPos.x;
    giantPurplePickup.z = gpPos.z;
    giantPurplePickup.group.position.set(gpPos.x, 0.08, gpPos.z);
    shieldPickups.forEach((sp, i) => {
      const pos = findSafePickupPos((i + 0.18) / SHIELD_COUNT, i % 2 === 0 ? -5.8 : 5.8);
      sp.x = pos.x;
      sp.z = pos.z;
      sp.group.position.set(sp.x, 0.08, sp.z);
    });
    rottenPickups.forEach((rp, i) => {
      const pos = findSafePickupPos((i + 0.58) / ROTTEN_COUNT, i % 2 === 0 ? -3.4 : 3.4);
      rp.x = pos.x;
      rp.z = pos.z;
      rp.group.position.set(rp.x, 0.08, rp.z);
    });
    missilePickups.forEach((mp, i) => {
      const pos = findSafePickupPos((i + 0.72) / MISSILE_COUNT, i % 2 === 0 ? 7.4 : -7.4);
      mp.x = pos.x;
      mp.z = pos.z;
      mp.group.position.set(mp.x, 0.08, mp.z);
    });
  };

  // Build wedge geometry for kart jump ramps (sloping UP along +Z)
  const makeJumpRampGeometry = (w: number, len: number, h: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(len, 0);
    shape.lineTo(len, h);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    // Center in X and Z, ramp slopes UP toward +Z
    geo.translate(-len / 2, 0, -w / 2);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  };

  const buildThemeScene = (theme: KartTrackTheme) => {
    clearTheme();
    currentTheme = theme;
    const pal = ROAD_PALETTES[theme];
    curve = makeCurveForTheme(theme);
    rebuildCurveLut();
    jumpRamps.length = 0;

    // 1. High-Detail Procedural Asphalt Surface (unique shape per theme, uniform flat upward normals!)
    const roadGeo = dtg(buildRoadGeoFromCurve(curve));
    const roadTex = dtt(createDetailedRoadTexture(theme, maxAnisotropy));
    const roadMat = dtm(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughnessMap: sharedRoughTex,
        roughness: theme === 'snow' ? 0.45 : theme === 'skate' ? 0.72 : 0.88,
        metalness: theme === 'snow' ? 0.08 : 0.04,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    themeGroup.add(roadMesh);

    // 2. 3D Vertex-Colored Rumble Kerbs on BOTH inner & outer edges (shared non-folding ribbon!)
    const kerbLeftGeo = dtg(buildKerbGeo(curve, -1));
    const kerbRightGeo = dtg(buildKerbGeo(curve, 1));
    recolorKerbGeo(kerbLeftGeo, pal.kerbA, pal.kerbB);
    recolorKerbGeo(kerbRightGeo, pal.kerbA, pal.kerbB);
    const kerbMat = dtm(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    const kerbL = new THREE.Mesh(kerbLeftGeo, kerbMat);
    const kerbR = new THREE.Mesh(kerbRightGeo, kerbMat);
    kerbL.receiveShadow = true;
    kerbR.receiveShadow = true;
    themeGroup.add(kerbL, kerbR);

    // 2b. 6 Vivid 3D Jump Ramps placed FIRST so turbo pads & pickups NEVER overlap them
    const rampW = 8.4;
    const rampLen = 6.2;
    const rampH = 1.48;
    const rampGeo = dtg(makeJumpRampGeometry(rampW, rampLen, rampH));
    const rampMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0xffd23f,
        emissive: 0xff6b00,
        emissiveIntensity: 0.38,
        roughness: 0.32,
      })
    );
    const rampRailGeo = dtg(new THREE.BoxGeometry(0.38, 0.34, rampLen));
    const rampRailMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00a8cc,
        emissiveIntensity: 0.6,
        roughness: 0.25,
      })
    );
    const rampChevGeo = dtg(new THREE.BoxGeometry(3.2, 0.08, 0.72));
    for (let ri = 0; ri < RAMP_SLOTS.length; ri++) {
      const rt = RAMP_SLOTS[ri];
      const rp = curve.getPointAt(rt);
      const rtg = curve.getTangentAt(rt).normalize();
      const ryaw = Math.atan2(rtg.x, rtg.z);
      const laneOff = ri % 2 === 0 ? -3.2 : 3.2;
      const rx = rp.x - rtg.z * laneOff;
      const rz = rp.z + rtg.x * laneOff;

      const rGroup = new THREE.Group();
      rGroup.position.set(rx, 0.06, rz);
      rGroup.rotation.y = ryaw;
      const wedge = new THREE.Mesh(rampGeo, rampMat);
      wedge.receiveShadow = true;
      wedge.castShadow = true;
      addDarkEdges(wedge);
      rGroup.add(wedge);

      const slopeAng = -Math.atan2(rampH, rampLen);
      [-rampW / 2 + 0.19, rampW / 2 - 0.19].forEach((sx) => {
        const rail = new THREE.Mesh(rampRailGeo, rampRailMat);
        rail.position.set(sx, rampH * 0.5 + 0.12, 0);
        rail.rotation.x = slopeAng;
        rGroup.add(rail);
      });
      [-1.4, 0.2, 1.8].forEach((sz) => {
        const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
        const stripe = new THREE.Mesh(rampChevGeo, rampRailMat);
        stripe.position.set(0, yOnSlope + 0.05, sz);
        stripe.rotation.x = slopeAng;
        rGroup.add(stripe);
      });
      themeGroup.add(rGroup);
      jumpRamps.push({ x: rx, z: rz, yaw: ryaw, width: rampW, length: rampLen, height: rampH });
    }

    // Place turbo pads & ALL pickups strictly away from ramps and each other!
    repositionTrackItemsForCurve();

    // 3. Infield Ground
    const infieldColorMap: Record<KartTrackTheme, number> = {
      crimson: 0x4ca860,
      snow: 0xeaf6ff,
      dark_forest: 0x16241d,
      rocks: 0xc2956b,
      underwater: 0x124957,
      skate: 0x586270,
      candy_xmas: 0xfff0f6,
    };
    const infieldMat = dtm(
      new THREE.MeshStandardMaterial({
        color: infieldColorMap[theme],
        roughness: theme === 'snow' || theme === 'candy_xmas' ? 0.55 : 0.92,
      })
    );
    const infield = new THREE.Mesh(infieldGeo, infieldMat);
    infield.rotation.x = -Math.PI / 2;
    infield.position.set(cx, 0.012, cz);
    infield.receiveShadow = true;
    themeGroup.add(infield);

    // 4. Grand Wide Finish Arch Banner with overhead starting gantry lights
    const pillarColors: Record<KartTrackTheme, number> = {
      crimson: 0xd62439,
      snow: 0x2c7be5,
      dark_forest: 0x2f251e,
      rocks: 0x7c4a2d,
      underwater: 0x0e7490,
      skate: 0xff4fa3,
      candy_xmas: 0xe6294b,
    };
    const curStartPt = curve.getPointAt(0);
    const curStartTan = curve.getTangentAt(0).normalize();
    const curStartYaw = Math.atan2(curStartTan.x, curStartTan.z);
    const archGroup = new THREE.Group();
    archGroup.position.set(curStartPt.x, 0, curStartPt.z);
    archGroup.rotation.y = curStartYaw;
    const pillarMat = dtm(
      new THREE.MeshStandardMaterial({ color: pillarColors[theme], roughness: 0.45 })
    );
    const postGeo = dtg(new THREE.CylinderGeometry(0.42, 0.52, 7.6, 10));
    [-halfW - 1.2, halfW + 1.2].forEach((px) => {
      const post = new THREE.Mesh(postGeo, pillarMat);
      post.position.set(px, 3.8, 0);
      post.castShadow = true;
      archGroup.add(post);
    });
    const bannerTex = dtt(createThemedBannerTexture(theme, maxAnisotropy));
    const bannerMat = dtm(
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
    );
    const banner = new THREE.Mesh(
      dtg(new THREE.BoxGeometry(trackWidth + 3.4, 2.2, 0.55)),
      bannerMat
    );
    banner.position.set(0, 7.1, 0);
    addDarkEdges(banner);
    archGroup.add(banner);
    // Starting gantry lamp pods
    const gantryLightMat = dtm(
      new THREE.MeshBasicMaterial({ color: pal.lampGlow })
    );
    const podGeo = dtg(new THREE.SphereGeometry(0.28, 8, 8));
    for (let lx = -7.5; lx <= 7.5; lx += 3.75) {
      const pod = new THREE.Mesh(podGeo, gantryLightMat);
      pod.position.set(lx, 5.85, 0.3);
      archGroup.add(pod);
    }
    themeGroup.add(archGroup);

    // 5. Trackside Composite Street Lamps Around EVERY Track! (26 lamps + 6 real PointLights in dark_forest)
    const lampPoleMat = dtm(
      new THREE.MeshStandardMaterial({ color: pal.lampPole, roughness: 0.42, metalness: 0.65 })
    );
    const lampBaseMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.82 })
    );
    const lampGlobeMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: pal.lampGlow,
        emissiveIntensity: theme === 'dark_forest' ? 2.2 : 1.4,
        roughness: 0.15,
      })
    );
    const lampHaloMat = dtm(
      new THREE.MeshBasicMaterial({
        color: pal.lampHalo,
        transparent: true,
        opacity: theme === 'dark_forest' ? 0.24 : 0.11,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const lampBaseGeo = dtg(new THREE.CylinderGeometry(0.42, 0.52, 0.6, 8));
    const lampShaftGeo = dtg(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8));
    const lampArmGeo = dtg(new THREE.BoxGeometry(0.16, 0.16, 2.3));
    const lampHoodGeo = dtg(new THREE.BoxGeometry(0.55, 0.18, 0.85));
    const lampBulbGeo = dtg(new THREE.BoxGeometry(0.42, 0.12, 0.68));
    const lampPoolGeo = dtg(new THREE.CircleGeometry(4.8, 16));

    const LAMP_COUNT = 26;
    let pointLightsPlaced = 0;
    for (let i = 0; i < LAMP_COUNT; i++) {
      const t = i / LAMP_COUNT;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t).normalize();
      const side = i % 2 === 0 ? 1 : -1;
      const nx = -tg.z * side;
      const nz = tg.x * side;
      const lx = p.x + nx * (halfW + 2.3);
      const lz = p.z + nz * (halfW + 2.3);

      // Skip if overlapping another track segment
      let tooClose = false;
      for (let k = 0; k < 120; k++) {
        const cp = curve.getPointAt(k / 120);
        const dtDist = Math.abs(k / 120 - t);
        if (dtDist < 0.04 || dtDist > 0.96) continue;
        if ((lx - cp.x) ** 2 + (lz - cp.z) ** 2 < (halfW + 1.4) ** 2) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);
      // Orient arm toward track center
      lamp.rotation.y = Math.atan2(-nx, -nz);

      const base = new THREE.Mesh(lampBaseGeo, lampBaseMat);
      base.position.y = 0.3;
      const shaft = new THREE.Mesh(lampShaftGeo, lampPoleMat);
      shaft.position.y = 3.4;
      const arm = new THREE.Mesh(lampArmGeo, lampPoleMat);
      arm.position.set(0, 6.45, 1.05);
      const hood = new THREE.Mesh(lampHoodGeo, lampPoleMat);
      hood.position.set(0, 6.42, 2.05);
      const bulb = new THREE.Mesh(lampBulbGeo, lampGlobeMat);
      bulb.position.set(0, 6.3, 2.05);

      const pool = new THREE.Mesh(lampPoolGeo, lampHaloMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.085, 2.45);

      lamp.add(base, shaft, arm, hood, bulb, pool);

      // Real warm PointLights on dark_forest so the track literally glows at night!
      if (theme === 'dark_forest' && i % 4 === 0 && pointLightsPlaced < 6) {
        const pl = new THREE.PointLight(pal.lampHalo, 16, 46, 1.4);
        pl.position.set(0, 5.8, 2.1);
        lamp.add(pl);
        pointLightsPlaced += 1;
      }

      themeGroup.add(lamp);
    }

    // 6. Extra-Detailed Turns: Double-Post Chevron Boards, Stacked Tire Barriers & Inner Apex Markers
    const chevMat = dtm(new THREE.MeshBasicMaterial({ map: chevronTex }));
    const signGeo = dtg(new THREE.BoxGeometry(2.15, 1.85, 0.16));
    const signPostGeo = dtg(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 6));
    const tireGeo = dtg(new THREE.CylinderGeometry(0.68, 0.68, 0.42, 12));
    const tireDarkMat = dtm(
      new THREE.MeshStandardMaterial({ color: pal.kerbA, roughness: 0.65 })
    );
    const tireLightMat = dtm(
      new THREE.MeshStandardMaterial({ color: pal.kerbB, roughness: 0.58 })
    );
    const apexGeo = dtg(new THREE.BoxGeometry(1.1, 0.18, 2.2));
    const apexMat = dtm(
      new THREE.MeshStandardMaterial({
        color: pal.lampGlow,
        emissive: pal.lampHalo,
        emissiveIntensity: 0.65,
        roughness: 0.3,
      })
    );
    const SIGN_SAMPLES = 96;
    for (let i = 0; i < SIGN_SAMPLES; i++) {
      const t0 = ((i - 1 + SIGN_SAMPLES) % SIGN_SAMPLES) / SIGN_SAMPLES;
      const t1 = i / SIGN_SAMPLES;
      const t2 = ((i + 1) % SIGN_SAMPLES) / SIGN_SAMPLES;
      const tg0 = curve.getTangentAt(t0).normalize();
      const tg1 = curve.getTangentAt(t1).normalize();
      const tg2 = curve.getTangentAt(t2).normalize();
      const crossY = tg0.z * tg2.x - tg0.x * tg2.z;
      const bend = Math.abs(crossY);
      if (bend < 0.16) continue;
      const p = curve.getPointAt(t1);
      const outerSide = crossY > 0 ? 1 : -1;
      const nx = -tg1.z * outerSide;
      const nz = tg1.x * outerSide;
      const sx = p.x + nx * (halfW + 2.25);
      const sz = p.z + nz * (halfW + 2.25);

      // Avoid placing barriers overlapping another branch of the circuit
      let overlapsRoad = false;
      for (let k = 0; k < 120; k++) {
        const dtDist = Math.abs(k / 120 - t1);
        if (dtDist < 0.05 || dtDist > 0.95) continue;
        const cp = curve.getPointAt(k / 120);
        if ((sx - cp.x) ** 2 + (sz - cp.z) ** 2 < (halfW + 1.5) ** 2) {
          overlapsRoad = true;
          break;
        }
      }
      if (!overlapsRoad) {
        // Double-post chevron turn sign on sharper bends
        if (bend >= 0.21) {
          const sign = new THREE.Group();
          sign.position.set(sx, 0, sz);
          sign.rotation.y = Math.atan2(-tg1.x, -tg1.z);
          [-0.75, 0.75].forEach((ox) => {
            const sp = new THREE.Mesh(signPostGeo, lampPoleMat);
            sp.position.set(ox, 1.15, 0);
            sign.add(sp);
          });
          const board = new THREE.Mesh(signGeo, chevMat);
          board.position.y = 2.18;
          sign.add(board);
          themeGroup.add(sign);
        }
        // Cushioned 3-tier tire stack barrier along outer edge of turns
        const stack = new THREE.Group();
        stack.position.set(p.x + nx * (halfW + 1.65), 0, p.z + nz * (halfW + 1.65));
        for (let tier = 0; tier < 3; tier++) {
          const tire = new THREE.Mesh(
            tireGeo,
            (tier + i) % 2 === 0 ? tireDarkMat : tireLightMat
          );
          tire.position.y = 0.21 + tier * 0.42;
          stack.add(tire);
        }
        themeGroup.add(stack);
      }

      // Glowing raised inner-apex rumble markers along tight corners
      if (bend >= 0.24) {
        const ax = p.x - nx * (halfW + 0.35);
        const az = p.z - nz * (halfW + 0.35);
        const apex = new THREE.Mesh(apexGeo, apexMat);
        apex.position.set(ax, 0.16, az);
        apex.rotation.y = Math.atan2(tg1.x, tg1.z);
        themeGroup.add(apex);
      }
    }

    // 7. Theme-Specific Scenery Props
    const propSpots = collectSafePropSpots(38, 17.2, 30);

    if (theme === 'crimson') {
      const scoldBubbleMat = dtm(
        new THREE.MeshBasicMaterial({ map: scoldBubbleTex })
      );
      const teacherSuitMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0x393259, roughness: 0.6 })
      );
      const teacherShirtMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.6 })
      );
      const skinMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0xffd5b8, roughness: 0.55 })
      );
      const kidShirtMats = [
        dtm(new THREE.MeshStandardMaterial({ color: 0x4ca6ff, roughness: 0.6 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xff75a0, roughness: 0.6 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xffc145, roughness: 0.6 })),
      ];
      const tearMat = dtm(new THREE.MeshBasicMaterial({ color: 0x6ce5ff }));

      propSpots.slice(0, 12).forEach(([sx, sz, rot], idx) => {
        const vignette = new THREE.Group();
        vignette.position.set(sx, 0, sz);
        vignette.rotation.y = rot;

        const teacher = new THREE.Group();
        teacher.position.set(-0.95, 0, 0);
        teacher.rotation.y = Math.PI / 2;
        const tLegs = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.55, 0.9, 0.36)), teacherSuitMat);
        tLegs.position.y = 0.45;
        teacher.add(tLegs);
        const tTorso = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.75, 0.95, 0.44)), teacherSuitMat);
        tTorso.position.y = 1.38;
        addDarkEdges(tTorso);
        teacher.add(tTorso);
        const tCollar = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.32, 0.45, 0.46)), teacherShirtMat);
        tCollar.position.y = 1.56;
        teacher.add(tCollar);

        const tHeadGroup = new THREE.Group();
        tHeadGroup.position.y = 2.18;
        tHeadGroup.add(new THREE.Mesh(dtg(new THREE.BoxGeometry(0.62, 0.62, 0.62)), skinMat));
        const browGeo = dtg(new THREE.BoxGeometry(0.22, 0.06, 0.06));
        const browL = new THREE.Mesh(browGeo, teacherSuitMat);
        browL.position.set(-0.14, 0.1, 0.33);
        browL.rotation.z = -0.35;
        tHeadGroup.add(browL);
        const browR = new THREE.Mesh(browGeo, teacherSuitMat);
        browR.position.set(0.14, 0.1, 0.33);
        browR.rotation.z = 0.35;
        tHeadGroup.add(browR);
        teacher.add(tHeadGroup);

        const armPivot = new THREE.Group();
        armPivot.position.set(0.45, 1.72, 0.15);
        const armM = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.22, 0.22, 0.72)), teacherSuitMat);
        armM.position.z = 0.34;
        armPivot.add(armM);
        const ruler = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.06, 0.06, 0.75)), woodMat);
        ruler.position.set(0, 0.08, 0.75);
        armPivot.add(ruler);
        teacher.add(armPivot);

        const bubble = new THREE.Mesh(dtg(new THREE.PlaneGeometry(2.1, 1.25)), scoldBubbleMat);
        bubble.position.set(0, 3.25, 0);
        teacher.add(bubble);
        vignette.add(teacher);

        const kid = new THREE.Group();
        kid.position.set(0.95, 0, 0);
        kid.rotation.y = -Math.PI / 2;
        const kLegs = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.42, 0.62, 0.3)), teacherSuitMat);
        kLegs.position.y = 0.31;
        kid.add(kLegs);
        const kTorso = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.56, 0.64, 0.34)), kidShirtMats[idx % kidShirtMats.length]);
        kTorso.position.y = 0.94;
        addDarkEdges(kTorso);
        kid.add(kTorso);
        const kidHeadGroup = new THREE.Group();
        kidHeadGroup.position.y = 1.54;
        kidHeadGroup.add(new THREE.Mesh(dtg(new THREE.BoxGeometry(0.52, 0.52, 0.52)), skinMat));
        [-0.14, 0.14].forEach((tx) => {
          const tear = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.06, 0.16, 0.05)), tearMat);
          tear.position.set(tx, -0.04, 0.27);
          kidHeadGroup.add(tear);
        });
        kid.add(kidHeadGroup);
        vignette.add(kid);

        themeGroup.add(vignette);
        animatedScoldRigs.push({
          arm: armPivot,
          head: tHeadGroup,
          kidHead: kidHeadGroup,
          bubble,
          phase: idx * 0.9,
        });
      });
    } else if (theme === 'snow') {
      const snowMat = dtm(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
      const frostPineMat = dtm(new THREE.MeshStandardMaterial({ color: 0x3b7a6b, roughness: 0.85 }));
      const trunkMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.9 }));
      const carrotMat = dtm(new THREE.MeshStandardMaterial({ color: 0xff6d1f, roughness: 0.5 }));
      const scarfMat = dtm(new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 }));

      const trunkGeo = dtg(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 7));
      const coneLowGeo = dtg(new THREE.ConeGeometry(2.1, 3.2, 8));
      const coneTopGeo = dtg(new THREE.ConeGeometry(1.45, 2.4, 8));
      const moundGeo = dtg(new THREE.SphereGeometry(2.2, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 4 === 0) {
          const b1 = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.85, 10, 10)), snowMat);
          b1.position.y = 0.75;
          const b2 = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.62, 10, 10)), snowMat);
          b2.position.y = 1.9;
          const scarf = new THREE.Mesh(dtg(new THREE.TorusGeometry(0.55, 0.12, 6, 12)), scarfMat);
          scarf.rotation.x = Math.PI / 2;
          scarf.position.y = 2.42;
          const head = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.45, 10, 10)), snowMat);
          head.position.y = 2.82;
          const nose = new THREE.Mesh(dtg(new THREE.ConeGeometry(0.08, 0.42, 6)), carrotMat);
          nose.rotation.x = Math.PI / 2;
          nose.position.set(0, 2.82, 0.56);
          g.add(b1, b2, scarf, head, nose);
        } else if (idx % 4 === 2) {
          const mound = new THREE.Mesh(moundGeo, snowMat);
          mound.scale.set(1.2, 0.65, 1.0);
          g.add(mound);
        } else {
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 1.1;
          const c1 = new THREE.Mesh(coneLowGeo, frostPineMat);
          c1.position.y = 3.2;
          const c2 = new THREE.Mesh(coneTopGeo, snowMat);
          c2.position.y = 5.0;
          g.add(trunk, c1, c2);
        }
        themeGroup.add(g);
      });
    } else if (theme === 'dark_forest') {
      const darkPineMat = dtm(new THREE.MeshStandardMaterial({ color: 0x0d261a, roughness: 0.9 }));
      const barkMat = dtm(new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.92 }));
      const mushroomGlowMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x6fffe9,
          emissive: 0x24d6c4,
          emissiveIntensity: 1.1,
          roughness: 0.3,
        })
      );
      const trunkGeo = dtg(new THREE.CylinderGeometry(0.36, 0.5, 3.0, 7));
      const foliageGeo = dtg(new THREE.ConeGeometry(2.3, 4.6, 7));
      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const trunk = new THREE.Mesh(trunkGeo, barkMat);
        trunk.position.y = 1.5;
        const c1 = new THREE.Mesh(foliageGeo, darkPineMat);
        c1.position.y = 4.4;
        const mush = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.32, 8, 6)), mushroomGlowMat);
        mush.scale.set(1.3, 0.65, 1.3);
        mush.position.set(1.1 + (idx % 2) * 0.3, 0.2, 0.4);
        g.add(trunk, c1, mush);
        themeGroup.add(g);
      });
    } else if (theme === 'rocks') {
      const rockMat = dtm(new THREE.MeshStandardMaterial({ color: 0x7e6d61, roughness: 0.92 }));
      const redRockMat = dtm(new THREE.MeshStandardMaterial({ color: 0xa65f44, roughness: 0.88 }));
      const boulderGeo = dtg(new THREE.DodecahedronGeometry(2.1, 0));
      const pillarGeo = dtg(new THREE.BoxGeometry(2.4, 7.2, 2.4));
      const archBeamGeo = dtg(new THREE.BoxGeometry(trackWidth + 5.2, 1.8, 2.6));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const b1 = new THREE.Mesh(boulderGeo, idx % 2 === 0 ? rockMat : redRockMat);
        b1.scale.set(1.1 + (idx % 3) * 0.35, 0.85 + (idx % 2) * 0.4, 1.2);
        b1.position.y = 1.2;
        b1.rotation.set(idx * 0.4, idx * 0.7, 0);
        b1.castShadow = true;
        const b2 = new THREE.Mesh(boulderGeo, rockMat);
        b2.scale.set(0.65, 0.55, 0.65);
        b2.position.set(1.9, 0.6, 1.0);
        g.add(b1, b2);
        themeGroup.add(g);
      });

      // 3 Wide Stone Canyon Arches spanning the 22.4m road!
      [0.2, 0.5, 0.8].forEach((atVal) => {
        const ap = curve.getPointAt(atVal);
        const atg = curve.getTangentAt(atVal).normalize();
        const aYaw = Math.atan2(atg.x, atg.z);
        const arch = new THREE.Group();
        arch.position.set(ap.x, 0, ap.z);
        arch.rotation.y = aYaw;
        [-halfW - 2.1, halfW + 2.1].forEach((px) => {
          const pil = new THREE.Mesh(pillarGeo, redRockMat);
          pil.position.set(px, 3.6, 0);
          arch.add(pil);
        });
        const top = new THREE.Mesh(archBeamGeo, redRockMat);
        top.position.set(0, 7.6, 0);
        arch.add(top);
        themeGroup.add(arch);
      });
    } else if (theme === 'underwater') {
      const coralMats = [
        dtm(new THREE.MeshStandardMaterial({ color: 0xff5e99, emissive: 0x420b24, emissiveIntensity: 0.45, roughness: 0.4 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xffa630, emissive: 0x3b1e00, emissiveIntensity: 0.4, roughness: 0.4 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xa26bff, emissive: 0x260b4f, emissiveIntensity: 0.45, roughness: 0.4 })),
      ];
      const kelpMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1aa874, roughness: 0.65 }));
      const bubbleMat = dtm(
        new THREE.MeshBasicMaterial({
          color: 0xc2fbff,
          transparent: true,
          opacity: 0.65,
        })
      );
      const branchGeo = dtg(new THREE.CylinderGeometry(0.18, 0.3, 2.8, 8));
      const bubbleGeo = dtg(new THREE.SphereGeometry(0.36, 10, 8));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 3 === 0) {
          const cMat = coralMats[idx % coralMats.length];
          [-0.45, 0, 0.45].forEach((bx, bi) => {
            const br = new THREE.Mesh(branchGeo, cMat);
            br.position.set(bx, 1.3 + bi * 0.25, 0);
            br.rotation.z = bx * 0.5;
            g.add(br);
          });
        } else {
          const kelp = new THREE.Mesh(branchGeo, kelpMat);
          kelp.scale.set(0.85, 1.6, 0.85);
          kelp.position.y = 2.0;
          const bub = new THREE.Mesh(bubbleGeo, bubbleMat);
          bub.position.set(0, 3.0, 0);
          g.add(kelp, bub);
          animatedFloaters.push({
            mesh: bub,
            baseY: 3.0,
            speed: 1.8 + (idx % 4) * 0.35,
            phase: idx * 0.8,
          });
        }
        themeGroup.add(g);
      });
    } else if (theme === 'skate') {
      const concreteMat = dtm(new THREE.MeshStandardMaterial({ color: 0xadb5bd, roughness: 0.6 }));
      const rampTrimMat = dtm(new THREE.MeshStandardMaterial({ color: 0xff4fa3, roughness: 0.4 }));
      const railMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0x47e6ff, metalness: 0.75, roughness: 0.2 })
      );
      const rampGeo = dtg(new THREE.BoxGeometry(4.8, 2.6, 6.8));
      const railGeo = dtg(new THREE.CylinderGeometry(0.12, 0.12, 7.6, 8));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 2 === 0) {
          const ramp = new THREE.Mesh(rampGeo, concreteMat);
          ramp.position.y = 1.2;
          ramp.rotation.z = 0.34;
          addDarkEdges(ramp);
          const coping = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.38, 0.38, 6.85)), rampTrimMat);
          coping.position.set(-2.1, 2.05, 0);
          g.add(ramp, coping);
        } else {
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.rotation.x = Math.PI / 2;
          rail.position.y = 0.95;
          g.add(rail);
          [-2.9, 2.9].forEach((rz) => {
            const leg = new THREE.Mesh(dtg(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 6)), concreteMat);
            leg.position.set(0, 0.47, rz);
            g.add(leg);
          });
        }
        themeGroup.add(g);
      });
    } else if (theme === 'candy_xmas') {
      const pineMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1d7a46, roughness: 0.72 }));
      const trunkMat = dtm(new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.85 }));
      const candyRedMat = dtm(new THREE.MeshStandardMaterial({ color: 0xff2950, roughness: 0.28 }));
      const candyWhiteMat = dtm(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
      const candyMintMat = dtm(new THREE.MeshStandardMaterial({ color: 0x45f0c0, roughness: 0.3 }));
      const candyPinkMat = dtm(new THREE.MeshStandardMaterial({ color: 0xff75b5, roughness: 0.3 }));
      const goldMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0xffe066,
          emissive: 0xffb703,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.4,
        })
      );
      const giftPurpleMat = dtm(new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.4 }));
      const coneGeo = dtg(new THREE.ConeGeometry(2.6, 3.8, 8));
      const trunkGeo = dtg(new THREE.CylinderGeometry(0.45, 0.55, 1.5, 7));
      const ornamentGeo = dtg(new THREE.SphereGeometry(0.28, 7, 7));
      const caneGeo = dtg(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 8));
      const caneHookGeo = dtg(new THREE.TorusGeometry(0.9, 0.3, 8, 12, Math.PI));
      const giftGeo = dtg(new THREE.BoxGeometry(2.2, 2.0, 2.2));
      const ribbonGeo = dtg(new THREE.BoxGeometry(2.3, 2.08, 0.36));
      const stickGeo = dtg(new THREE.CylinderGeometry(0.18, 0.18, 4.4, 7));
      const discGeo = dtg(new THREE.CylinderGeometry(1.55, 1.55, 0.42, 14));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const kind = idx % 4;
        if (kind === 0) {
          // Decorated Christmas tree with ornaments and golden star topper
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 0.75;
          g.add(trunk);
          [
            [2.8, 1.0],
            [4.8, 0.78],
            [6.4, 0.55],
          ].forEach(([ty, sc]) => {
            const c = new THREE.Mesh(coneGeo, pineMat);
            c.position.y = ty;
            c.scale.setScalar(sc);
            c.castShadow = true;
            g.add(c);
          });
          const star = new THREE.Mesh(dtg(new THREE.OctahedronGeometry(0.55, 0)), goldMat);
          star.position.y = 7.9;
          g.add(star);
          [
            [-1.3, 2.5, 1.1, candyRedMat],
            [1.2, 2.9, -1.0, goldMat],
            [0.8, 4.5, 0.9, candyMintMat],
            [-0.9, 5.2, -0.7, candyPinkMat],
          ].forEach(([ox, oy, oz, om]) => {
            const orb = new THREE.Mesh(ornamentGeo, om as THREE.Material);
            orb.position.set(ox as number, oy as number, oz as number);
            g.add(orb);
          });
        } else if (kind === 1) {
          // Giant striped candy cane
          for (let seg = 0; seg < 6; seg++) {
            const m = new THREE.Mesh(caneGeo, seg % 2 === 0 ? candyRedMat : candyWhiteMat);
            m.position.y = 0.5 + seg;
            g.add(m);
          }
          const hook = new THREE.Mesh(caneHookGeo, candyRedMat);
          hook.position.set(0.9, 6.0, 0);
          g.add(hook);
          const cap = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.32, 7, 7)), candyWhiteMat);
          cap.position.set(1.8, 6.0, 0);
          g.add(cap);
        } else if (kind === 2) {
          // Wrapped Christmas gift box with gold ribbon cross
          const boxMat = idx % 8 === 2 ? candyRedMat : giftPurpleMat;
          const box = new THREE.Mesh(giftGeo, boxMat);
          box.position.y = 1.0;
          box.castShadow = true;
          addDarkEdges(box);
          const r1 = new THREE.Mesh(ribbonGeo, goldMat);
          r1.position.y = 1.0;
          const r2 = new THREE.Mesh(ribbonGeo, goldMat);
          r2.rotation.y = Math.PI / 2;
          r2.position.y = 1.0;
          const bow = new THREE.Mesh(dtg(new THREE.TorusGeometry(0.45, 0.14, 7, 10)), goldMat);
          bow.position.y = 2.22;
          bow.rotation.x = Math.PI / 2;
          g.add(box, r1, r2, bow);
        } else {
          // Giant swirl peppermint lollipop
          const stick = new THREE.Mesh(stickGeo, candyWhiteMat);
          stick.position.y = 2.2;
          const disc = new THREE.Mesh(discGeo, idx % 8 === 3 ? candyPinkMat : candyMintMat);
          disc.rotation.x = Math.PI / 2;
          disc.position.y = 5.1;
          const inner = new THREE.Mesh(
            dtg(new THREE.CylinderGeometry(0.92, 0.92, 0.46, 12)),
            candyWhiteMat
          );
          inner.rotation.x = Math.PI / 2;
          inner.position.y = 5.1;
          const center = new THREE.Mesh(
            dtg(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 10)),
            candyRedMat
          );
          center.rotation.x = Math.PI / 2;
          center.position.y = 5.1;
          g.add(stick, disc, inner, center);
        }
        themeGroup.add(g);
      });
    }
  };

  buildThemeScene('crimson');

  return {
    group: trackGroup,
    get curve() {
      return curve;
    },
    trackWidth,
    turboPads,
    jumpRamps,
    tomatoPickups,
    giantPurplePickup,
    shieldPickups,
    rottenPickups,
    missilePickups,
    get theme() {
      return currentTheme;
    },
    setTheme: (nextTheme: KartTrackTheme) => {
      syncHorizonPalette(nextTheme);
      if (nextTheme === currentTheme) return;
      buildThemeScene(nextTheme);
    },
    setRaceHorizonVisible: (visible: boolean) => {
      horizonGroup.visible = visible;
    },
    tryCollectTomato: (x: number, z: number) => {
      for (let i = 0; i < tomatoPickups.length; i++) {
        const tp = tomatoPickups[i];
        if (tp.respawnTimer > 0) continue;
        const dx = x - tp.x;
        const dz = z - tp.z;
        if (dx * dx + dz * dz <= 2.6 * 2.6) {
          tp.respawnTimer = 6.0;
          tp.group.visible = false;
          return true;
        }
      }
      return false;
    },
    tryCollectGiantPurple: (x: number, z: number) => {
      if (giantPurplePickup.collected) return false;
      const dx = x - giantPurplePickup.x;
      const dz = z - giantPurplePickup.z;
      if (dx * dx + dz * dz <= 2.8 * 2.8) {
        giantPurplePickup.collected = true;
        giantPurplePickup.group.visible = false;
        return true;
      }
      return false;
    },
    tryCollectShield: (x: number, z: number) => {
      for (let i = 0; i < shieldPickups.length; i++) {
        const sp = shieldPickups[i];
        if (sp.respawnTimer > 0) continue;
        const dx = x - sp.x;
        const dz = z - sp.z;
        if (dx * dx + dz * dz <= 2.6 * 2.6) {
          sp.respawnTimer = 8.0;
          sp.group.visible = false;
          return true;
        }
      }
      return false;
    },
    tryCollectRottenTomato: (x: number, z: number) => {
      for (let i = 0; i < rottenPickups.length; i++) {
        const rp = rottenPickups[i];
        if (rp.respawnTimer > 0) continue;
        const dx = x - rp.x;
        const dz = z - rp.z;
        if (dx * dx + dz * dz <= 2.7 * 2.7) {
          rp.respawnTimer = 9.0;
          rp.group.visible = false;
          return true;
        }
      }
      return false;
    },
    tryCollectMissileTomato: (x: number, z: number) => {
      for (let i = 0; i < missilePickups.length; i++) {
        const mp = missilePickups[i];
        if (mp.respawnTimer > 0) continue;
        const dx = x - mp.x;
        const dz = z - mp.z;
        if (dx * dx + dz * dz <= 2.7 * 2.7) {
          mp.respawnTimer = 11.0;
          mp.group.visible = false;
          return true;
        }
      }
      return false;
    },
    resetTomatoPickups: () => {
      for (let i = 0; i < tomatoPickups.length; i++) {
        tomatoPickups[i].respawnTimer = 0;
        tomatoPickups[i].group.visible = true;
      }
      giantPurplePickup.collected = false;
      giantPurplePickup.group.visible = true;
      for (let i = 0; i < shieldPickups.length; i++) {
        shieldPickups[i].respawnTimer = 0;
        shieldPickups[i].group.visible = true;
      }
      for (let i = 0; i < rottenPickups.length; i++) {
        rottenPickups[i].respawnTimer = 0;
        rottenPickups[i].group.visible = true;
      }
      for (let i = 0; i < missilePickups.length; i++) {
        missilePickups[i].respawnTimer = 0;
        missilePickups[i].group.visible = true;
      }
    },
    getStartTransform: (slotIndex: number) => {
      const s = Math.max(0, Math.min(3, Math.floor(slotIndex)));
      const row = Math.floor(s / 2);
      const col = s % 2 === 0 ? -1 : 1;
      const pt = curve.getPointAt(0);
      const tan = curve.getTangentAt(0).normalize();
      const nx = -tan.z;
      const nz = tan.x;
      const laneOffset = col * 4.6;
      const backOffset = 3.6 + row * 5.2;
      return {
        x: pt.x + nx * laneOffset - tan.x * backOffset,
        z: pt.z + nz * laneOffset - tan.z * backOffset,
        yaw: Math.atan2(tan.x, tan.z),
      };
    },
    sampleProgressAt: (x: number, z: number) => {
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < LUT_N; i++) {
        const dx = x - lutPts[i].x;
        const dz = z - lutPts[i].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
      return {
        t: bestIdx / LUT_N,
        distToCenter: Math.sqrt(bestDistSq),
        closestX: lutPts[bestIdx].x,
        closestZ: lutPts[bestIdx].z,
        tangentX: lutTans[bestIdx].x,
        tangentZ: lutTans[bestIdx].z,
      };
    },
    update: (elapsed: number, dt = 0.016) => {
      for (let i = 0; i < tomatoPickups.length; i++) {
        const tp = tomatoPickups[i];
        if (tp.respawnTimer > 0) {
          tp.respawnTimer = Math.max(0, tp.respawnTimer - dt);
          if (tp.respawnTimer <= 0) tp.group.visible = true;
        } else {
          tp.tomatoGroup.rotation.y = elapsed * 2.4 + i;
          tp.tomatoGroup.position.y = 0.68 + Math.sin(elapsed * 3.4 + i) * 0.14;
        }
      }
      if (!giantPurplePickup.collected) {
        giantPurplePickup.tomatoGroup.rotation.y = elapsed * 3.2;
        giantPurplePickup.tomatoGroup.position.y = 0.72 + Math.sin(elapsed * 4.2) * 0.18;
      }
      for (let i = 0; i < shieldPickups.length; i++) {
        const sp = shieldPickups[i];
        if (sp.respawnTimer > 0) {
          sp.respawnTimer = Math.max(0, sp.respawnTimer - dt);
          if (sp.respawnTimer <= 0) sp.group.visible = true;
        } else {
          sp.shieldGroup.rotation.y = elapsed * 2.8 + i;
          sp.shieldGroup.position.y = 0.8 + Math.sin(elapsed * 3.6 + i) * 0.16;
        }
      }
      for (let i = 0; i < rottenPickups.length; i++) {
        const rp = rottenPickups[i];
        if (rp.respawnTimer > 0) {
          rp.respawnTimer = Math.max(0, rp.respawnTimer - dt);
          if (rp.respawnTimer <= 0) rp.group.visible = true;
        } else {
          rp.tomatoGroup.rotation.y = -elapsed * 2.0 + i;
          rp.tomatoGroup.position.y = 0.72 + Math.sin(elapsed * 3.0 + i) * 0.14;
        }
      }
      for (let i = 0; i < missilePickups.length; i++) {
        const mp = missilePickups[i];
        if (mp.respawnTimer > 0) {
          mp.respawnTimer = Math.max(0, mp.respawnTimer - dt);
          if (mp.respawnTimer <= 0) mp.group.visible = true;
        } else {
          mp.missileGroup.rotation.y = elapsed * 3.4 + i;
          mp.missileGroup.position.y = 0.85 + Math.sin(elapsed * 4.4 + i) * 0.16;
        }
      }
      for (let i = 0; i < animatedScoldRigs.length; i++) {
        const r = animatedScoldRigs[i];
        r.arm.rotation.x = -0.35 + Math.sin(elapsed * 8.5 + r.phase) * 0.45;
        r.head.rotation.y = Math.sin(elapsed * 4.5 + r.phase) * 0.25;
        r.kidHead.rotation.x = 0.24 + Math.abs(Math.sin(elapsed * 5 + r.phase)) * 0.12;
        r.kidHead.rotation.z = Math.sin(elapsed * 14 + r.phase) * 0.08;
        r.bubble.position.y = 3.25 + Math.sin(elapsed * 3.4 + r.phase) * 0.14;
      }
      for (let i = 0; i < animatedFloaters.length; i++) {
        const f = animatedFloaters[i];
        f.mesh.position.y = f.baseY + Math.sin(elapsed * f.speed + f.phase) * 0.85;
      }
    },
    dispose: () => {
      clearTheme();
    },
  };
}
