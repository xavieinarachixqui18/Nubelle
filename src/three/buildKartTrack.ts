import * as THREE from 'three';
import { AABB, KART_TRACK_ARENA } from './schoolMapData';
import {
  createBakedHeadlightBeamTexture,
  createBakedLightPoolTexture,
} from './buildCampusMaterialsAndLamps';

export type KartTrackTheme =
  | 'volcano'
  | 'ocean'
  | 'dessert'
  | 'cemetery'
  | 'sky'
  | 'jelly'
  | 'snow_recta'
  | 'lava_fire'
  | 'autumn_jump'
  | 'party_park'
  | 'crimson_night';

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
    id: 'volcano',
    label: 'Volcán',
    shortLabel: 'Volcán',
    emoji: '🌋',
    desc: 'Asfalto rojo con líneas rojas, rampas de lava y rocas volcánicas',
    bannerTitle: 'META · PISTA VOLCÁN (3 VUELTAS)',
  },
  {
    id: 'ocean',
    label: 'Fondo del Mar',
    shortLabel: 'Océano',
    emoji: '🧜‍♀️',
    desc: 'Asfalto azul marino, rampas cola de sirena, peces y burbujas',
    bannerTitle: 'META · FONDO DEL MAR (3 VUELTAS)',
  },
  {
    id: 'dessert',
    label: 'Postres',
    shortLabel: 'Postres',
    emoji: '🍰',
    desc: 'Asfalto amarillo crema, rampas de pastel, paletas rojas y chispas',
    bannerTitle: 'META · PISTA DE POSTRES (3 VUELTAS)',
  },
  {
    id: 'cemetery',
    label: 'Cementerio',
    shortLabel: 'Cementerio',
    emoji: '🪦',
    desc: 'Asfalto verde, rampas de tumba con huesos, arañas y humo verde',
    bannerTitle: 'META · CEMENTERIO (3 VUELTAS)',
  },
  {
    id: 'sky',
    label: 'Cielo',
    shortLabel: 'Cielo',
    emoji: '☁️',
    desc: 'Asfalto de nube blanca, rampas esponjosas, sol y aves',
    bannerTitle: 'META · PISTA DEL CIELO (3 VUELTAS)',
  },
  {
    id: 'jelly',
    label: 'Jalea',
    shortLabel: 'Jalea',
    emoji: '🍇',
    desc: 'Asfalto morado brillante, rampas de jalea y bordes derritiéndose',
    bannerTitle: 'META · PISTA DE JALEA (3 VUELTAS)',
  },
  {
    id: 'snow_recta',
    label: 'Recta Nevada',
    shortLabel: 'Nieve',
    emoji: '❄️',
    desc: 'Pista 3x larga de 1 vuelta en bajada 45° con curvas inclinadas y nieve',
    bannerTitle: 'META · RECTA NEVADA (1 VUELTA)',
  },
  {
    id: 'lava_fire',
    label: 'Fuego Lava',
    shortLabel: 'Fuego Lava',
    emoji: '🔥',
    desc: 'Asfalto de lava viva, llantas de fuego, burbujas rampa y vapor volcánico',
    bannerTitle: 'META · FUEGO LAVA (3 VUELTAS)',
  },
  {
    id: 'autumn_jump',
    label: 'Salto del Bosque',
    shortLabel: 'Salto',
    emoji: '🍂',
    desc: 'Bosque otoñal, cañón sobre barranco, tronco 60° y hojas con viento',
    bannerTitle: 'META · SALTO DEL BOSQUE (3 VUELTAS)',
  },
  {
    id: 'party_park',
    label: 'Parque de Fiestas',
    shortLabel: 'Fiestas',
    emoji: '🎪',
    desc: 'Bajada de parque de diversiones con trampolines ragdoll, tinas de pelotas, túneles de colores y pasamanos',
    bannerTitle: 'META · PARQUE DE FIESTAS (1 VUELTA)',
  },
  {
    id: 'crimson_night',
    label: 'Reto Nocturno Carmesí',
    shortLabel: 'Carmesí',
    emoji: '🏍️',
    desc: 'Bajada nocturna 2× más larga, 25% más inclinada, asfalto carmesí, baches, rocas y salto con cambio a moto',
    bannerTitle: 'META · RETO NOCTURNO CARMESÍ (1 VUELTA)',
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
  setFireTires: (on: boolean, elapsed?: number) => void;
  setRockMode: (on: boolean, elapsed?: number) => void;
  setVehicleMode: (mode: 'kart' | 'moto') => void;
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
  baseY?: number;
  isBubble?: boolean;
  isLog?: boolean;
  isMotoSwapRamp?: boolean;
  phase?: number;
  dynamicScaleY?: number;
  bubbleMesh?: THREE.Object3D;
}

export interface CannonZoneSpec {
  entryX: number;
  entryY: number;
  entryZ: number;
  entryRadius: number;
  exitX: number;
  exitY: number;
  exitZ: number;
  exitYaw: number;
  exitT: number;
  peakY: number;
  flightDuration: number;
  isRagdoll?: boolean;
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
  readonly isOpenTrack: boolean;
  readonly defaultLaps: number;
  readonly cannonZone: CannonZoneSpec | null;
  readonly trampolineZones: CannonZoneSpec[];
  readonly potholes: Array<{ x: number; y: number; z: number; radius: number }>;
  readonly crimsonMotoRampGap: { startT: number; endT: number } | null;
  checkPotholeHit: (x: number, z: number) => boolean;
  getCrimsonBoulderState: () => {
    warnSeq: number;
    impactSeq: number;
    impactX: number;
    impactY: number;
    impactZ: number;
    impactRadius: number;
  };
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
  setDayCycle: (cycle: 'morning' | 'afternoon' | 'night') => void;
  setRaceHorizonVisible: (visible: boolean) => void;
  tryCollectTomato: (x: number, z: number) => boolean;
  tryCollectGiantPurple: (x: number, z: number) => boolean;
  tryCollectShield: (x: number, z: number) => boolean;
  tryCollectRottenTomato: (x: number, z: number) => boolean;
  tryCollectMissileTomato: (x: number, z: number) => boolean;
  resetTomatoPickups: () => void;
  getStartTransform: (slotIndex: number) => { x: number; y: number; z: number; yaw: number };
  getGroundYAt: (x: number, z: number) => number;
  sampleProgressAt: (x: number, z: number) => {
    t: number;
    distToCenter: number;
    closestX: number;
    closestY: number;
    closestZ: number;
    tangentX: number;
    tangentZ: number;
    normalX: number;
    normalY: number;
    normalZ: number;
    pitch: number;
    bank: number;
    inGap: boolean;
  };
  update: (
    elapsed: number,
    dt?: number,
    kartPositions?: Array<{ x: number; y: number; z: number; speed: number }>
  ) => void;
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
  volcano: {
    base: '#6b1313',
    groove: 'rgba(34, 4, 4, 0.42)',
    speckA: 'rgba(38, 6, 6, 0.44)',
    speckB: 'rgba(255, 110, 75, 0.24)',
    edge: '#ff2b2b',
    shoulder: '#300b0b',
    centerDash: '#ff3b30',
    laneDash: 'rgba(255, 72, 56, 0.78)',
    crack: 'rgba(255, 118, 28, 0.42)',
    kerbA: 0xff2b2b,
    kerbB: 0x261212,
    lampPole: 0x2b1e1c,
    lampGlow: 0xffb366,
    lampHalo: 0xff5522,
    bannerBg: '#4d0a0a',
    bannerBorder: '#ff6b2b',
    bannerText: 'META · PISTA VOLCÁN (3 VUELTAS)',
  },
  ocean: {
    base: '#125488',
    groove: 'rgba(6, 32, 58, 0.36)',
    speckA: 'rgba(8, 38, 68, 0.38)',
    speckB: 'rgba(130, 224, 255, 0.26)',
    edge: '#ffffff',
    shoulder: '#0a3357',
    centerDash: '#ffffff',
    laneDash: 'rgba(235, 250, 255, 0.78)',
    crack: 'rgba(155, 240, 255, 0.28)',
    kerbA: 0x16c7f0,
    kerbB: 0xffffff,
    lampPole: 0x134a66,
    lampGlow: 0xc2fbff,
    lampHalo: 0x38e2ff,
    bannerBg: '#0b395c',
    bannerBorder: '#7af2ff',
    bannerText: 'META · FONDO DEL MAR (3 VUELTAS)',
  },
  dessert: {
    base: '#f6dfa4',
    groove: 'rgba(196, 154, 72, 0.28)',
    speckA: 'rgba(176, 128, 52, 0.24)',
    speckB: 'rgba(255, 252, 232, 0.46)',
    edge: '#16161c',
    shoulder: '#e67ea2',
    centerDash: '#16161c',
    laneDash: 'rgba(22, 22, 28, 0.74)',
    crack: 'rgba(182, 134, 62, 0.2)',
    kerbA: 0xe6294b,
    kerbB: 0xfff8e6,
    lampPole: 0x8f2957,
    lampGlow: 0xfff0b8,
    lampHalo: 0xff80ab,
    bannerBg: '#7a1c44',
    bannerBorder: '#ffe07a',
    bannerText: 'META · PISTA DE POSTRES (3 VUELTAS)',
  },
  cemetery: {
    base: '#205232',
    groove: 'rgba(10, 28, 16, 0.42)',
    speckA: 'rgba(10, 30, 18, 0.44)',
    speckB: 'rgba(135, 214, 150, 0.2)',
    edge: '#ffffff',
    shoulder: '#122b1c',
    centerDash: '#ffffff',
    laneDash: 'rgba(240, 255, 244, 0.74)',
    crack: 'rgba(8, 22, 14, 0.45)',
    kerbA: 0x3ccf6e,
    kerbB: 0x262d28,
    lampPole: 0x242c28,
    lampGlow: 0xbaffc9,
    lampHalo: 0x45ff82,
    bannerBg: '#122419',
    bannerBorder: '#57ff8f',
    bannerText: 'META · CEMENTERIO (3 VUELTAS)',
  },
  sky: {
    base: '#f2f7ff',
    groove: 'rgba(176, 196, 224, 0.34)',
    speckA: 'rgba(205, 222, 245, 0.42)',
    speckB: 'rgba(255, 255, 255, 0.85)',
    edge: '#161b26',
    shoulder: '#b8dcff',
    centerDash: '#161b26',
    laneDash: 'rgba(22, 27, 38, 0.72)',
    crack: 'rgba(190, 214, 242, 0.38)',
    kerbA: 0x5ab2ff,
    kerbB: 0xffffff,
    lampPole: 0x526b8f,
    lampGlow: 0xfff8d6,
    lampHalo: 0xffe07a,
    bannerBg: '#2b5f9e',
    bannerBorder: '#ffe07a',
    bannerText: 'META · PISTA DEL CIELO (3 VUELTAS)',
  },
  jelly: {
    base: '#5a189a',
    groove: 'rgba(42, 6, 74, 0.42)',
    speckA: 'rgba(54, 10, 92, 0.42)',
    speckB: 'rgba(232, 168, 255, 0.34)',
    edge: '#ffffff',
    shoulder: '#3c096c',
    centerDash: '#ffffff',
    laneDash: 'rgba(255, 248, 255, 0.82)',
    crack: 'rgba(224, 130, 255, 0.34)',
    kerbA: 0xd946ef,
    kerbB: 0xffffff,
    lampPole: 0x4b1d6b,
    lampGlow: 0xf5d0fe,
    lampHalo: 0xc026d3,
    bannerBg: '#3c096c',
    bannerBorder: '#f0abfc',
    bannerText: 'META · PISTA DE JALEA (3 VUELTAS)',
  },
  snow_recta: {
    base: '#404854',
    groove: 'rgba(22, 26, 34, 0.42)',
    speckA: 'rgba(25, 30, 38, 0.45)',
    speckB: 'rgba(235, 246, 255, 0.36)',
    edge: '#f0f8ff',
    shoulder: '#dceeff',
    centerDash: '#fff8d6',
    laneDash: 'rgba(235, 246, 255, 0.82)',
    crack: 'rgba(255, 255, 255, 0.55)',
    kerbA: 0x38bdf8,
    kerbB: 0xffffff,
    lampPole: 0x334155,
    lampGlow: 0xe0f2fe,
    lampHalo: 0x7dd3fc,
    bannerBg: '#1e3a5f',
    bannerBorder: '#bae6fd',
    bannerText: 'META · RECTA NEVADA (1 VUELTA)',
  },
  lava_fire: {
    base: '#2b0904',
    groove: 'rgba(255, 82, 0, 0.46)',
    speckA: 'rgba(18, 4, 2, 0.65)',
    speckB: 'rgba(255, 196, 46, 0.58)',
    edge: '#ff7b00',
    shoulder: '#ff3b00',
    centerDash: '#ffe066',
    laneDash: 'rgba(255, 162, 32, 0.85)',
    crack: 'rgba(255, 210, 48, 0.88)',
    kerbA: 0xff5400,
    kerbB: 0x1a0b07,
    lampPole: 0x1f1412,
    lampGlow: 0xffd166,
    lampHalo: 0xff4500,
    bannerBg: '#3d0c02',
    bannerBorder: '#ff9500',
    bannerText: 'META · FUEGO LAVA (3 VUELTAS)',
  },
  autumn_jump: {
    base: '#545861',
    groove: 'rgba(32, 34, 40, 0.4)',
    speckA: 'rgba(30, 32, 36, 0.44)',
    speckB: 'rgba(166, 152, 138, 0.25)',
    edge: '#f4a261',
    shoulder: '#6b3e1f',
    centerDash: '#fff3d6',
    laneDash: 'rgba(255, 240, 210, 0.72)',
    crack: 'rgba(24, 22, 20, 0.42)',
    kerbA: 0xd95d24,
    kerbB: 0xf4a261,
    lampPole: 0x4a311e,
    lampGlow: 0xffdf9e,
    lampHalo: 0xff9f1c,
    bannerBg: '#4d260f',
    bannerBorder: '#f4a261',
    bannerText: 'META · SALTO DEL BOSQUE (3 VUELTAS)',
  },
  party_park: {
    base: '#2b3354',
    groove: 'rgba(18, 22, 42, 0.36)',
    speckA: 'rgba(20, 24, 46, 0.34)',
    speckB: 'rgba(255, 228, 120, 0.34)',
    edge: '#ff4d8d',
    shoulder: '#ffd166',
    centerDash: '#ffffff',
    laneDash: 'rgba(114, 239, 221, 0.85)',
    crack: 'rgba(255, 255, 255, 0.25)',
    kerbA: 0xff4d8d,
    kerbB: 0x38bdf8,
    lampPole: 0x6d28d9,
    lampGlow: 0xfff3b0,
    lampHalo: 0xff66b2,
    bannerBg: '#7e22ce',
    bannerBorder: '#fde047',
    bannerText: 'META · PARQUE DE FIESTAS (1 VUELTA)',
  },
  crimson_night: {
    base: '#8a0e24',
    groove: 'rgba(42, 4, 14, 0.42)',
    speckA: 'rgba(56, 6, 18, 0.45)',
    speckB: 'rgba(255, 196, 210, 0.16)',
    edge: '#ffffff',
    shoulder: '#2d0610',
    centerDash: '#ffffff',
    laneDash: 'rgba(255, 255, 255, 0.96)',
    crack: 'rgba(255, 232, 238, 0.2)',
    kerbA: 0xffffff,
    kerbB: 0x6b081b,
    lampPole: 0x1c1428,
    lampGlow: 0xfff1c2,
    lampHalo: 0xffa633,
    bannerBg: '#4d0616',
    bannerBorder: '#ffffff',
    bannerText: 'META · RETO NOCTURNO CARMESÍ (1 VUELTA)',
  },
};

function createDetailedRoadTexture(
  theme: KartTrackTheme,
  maxAniso: number
): THREE.CanvasTexture {
  const pal = ROAD_PALETTES[theme];
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base high-detail asphalt surface
  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, size, size);

  // Subtle tonal asphalt variation bands for realism
  for (let b = 0; b < 8; b++) {
    const grad = ctx.createLinearGradient(0, b * 128, 0, (b + 1) * 128);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, theme === 'sky' ? 'rgba(210,232,255,0.22)' : 'rgba(255,255,255,0.045)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, b * 128, size, 128);
  }

  // Shoulders on left & right edges
  ctx.fillStyle = pal.shoulder;
  ctx.fillRect(0, 0, 52, size);
  ctx.fillRect(size - 52, 0, 52, size);

  // Worn rubber racing grooves along main lanes
  const grooveGradL = ctx.createLinearGradient(180, 0, 410, 0);
  grooveGradL.addColorStop(0, 'rgba(0,0,0,0)');
  grooveGradL.addColorStop(0.5, pal.groove);
  grooveGradL.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grooveGradL;
  ctx.fillRect(180, 0, 230, size);

  const grooveGradR = ctx.createLinearGradient(614, 0, 844, 0);
  grooveGradR.addColorStop(0, 'rgba(0,0,0,0)');
  grooveGradR.addColorStop(0.5, pal.groove);
  grooveGradR.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grooveGradR;
  ctx.fillRect(614, 0, 230, size);

  // Multi-scale mineral aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = (i * 197 + 53) % size;
    const y = (i * 353 + 127) % size;
    const sz = i % 11 === 0 ? 5 : i % 4 === 0 ? 3 : 2;
    ctx.fillStyle = i % 2 === 0 ? pal.speckA : pal.speckB;
    ctx.fillRect(x, y, sz, sz);
  }

  // Theme-specific surface craftsmanship
  if (theme === 'volcano') {
    // Glowing obsidian magma micro-veins subtly etched along shoulders & asphalt
    ctx.strokeStyle = pal.crack;
    ctx.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      let sx = 64 + ((i * 139) % (size - 128));
      let sy = (i * 71) % size;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      for (let s = 0; s < 4; s++) {
        sx += ((i + s) % 2 === 0 ? 1 : -1) * (16 + ((i * 7) % 18));
        sy += 26;
        ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    // Scorched dark basalt flecks
    ctx.fillStyle = 'rgba(20, 4, 4, 0.25)';
    for (let i = 0; i < 32; i++) {
      ctx.beginPath();
      ctx.arc((i * 173 + 90) % size, (i * 229 + 40) % size, 12 + (i % 9), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'ocean') {
    // Shimmering underwater caustic light rings across deep blue asphalt
    ctx.strokeStyle = pal.crack;
    ctx.lineWidth = 3;
    for (let i = 0; i < 20; i++) {
      const cx0 = 90 + ((i * 167) % (size - 180));
      const cy0 = 30 + ((i * 113) % (size - 60));
      ctx.beginPath();
      ctx.ellipse(cx0, cy0, 62 + (i % 24), 22 + (i % 10), (i % 4) * 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme === 'dessert') {
    // Subtle warm wafer/sprinkle accents nestled on the buttercream shoulders
    const sprinkleColors = ['#ff3b6b', '#38bdf8', '#22c55e', '#a855f7', '#ff9f1c'];
    for (let i = 0; i < 80; i++) {
      const sx = i % 2 === 0 ? 8 + ((i * 13) % 34) : size - 42 + ((i * 17) % 34);
      const sy = (i * 47) % size;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((i * 1.1) % Math.PI);
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.fillRect(-7, -3, 14, 6);
      ctx.restore();
    }
    // Fine pastry crumb stipple across center
    ctx.fillStyle = 'rgba(255, 250, 224, 0.35)';
    for (let i = 0; i < 180; i++) {
      ctx.beginPath();
      ctx.arc(80 + ((i * 151) % (size - 160)), (i * 193) % size, 3 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'cemetery') {
    // Mossy stone seams and subtle weathered cracks
    ctx.strokeStyle = pal.crack;
    ctx.lineWidth = 4;
    for (let y = 0; y < size; y += 128) {
      ctx.beginPath();
      ctx.moveTo(52, y);
      ctx.lineTo(size - 52, y + ((y / 128) % 2 === 0 ? 6 : -6));
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(84, 214, 118, 0.16)';
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.ellipse(70 + ((i * 173) % (size - 140)), (i * 131) % size, 24 + (i % 16), 12 + (i % 8), (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'sky') {
    // Fluffy layered white cloud puffs painted softly across the sky asphalt
    for (let i = 0; i < 64; i++) {
      const cx0 = 64 + ((i * 149) % (size - 128));
      const cy0 = (i * 97) % size;
      const rad = 36 + (i % 34);
      const rg = ctx.createRadialGradient(cx0, cy0 - 6, rad * 0.15, cx0, cy0, rad);
      rg.addColorStop(0, 'rgba(255,255,255,0.92)');
      rg.addColorStop(0.65, 'rgba(225,240,255,0.52)');
      rg.addColorStop(1, 'rgba(205,228,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx0, cy0, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate blue sky peeks near edges
    ctx.fillStyle = 'rgba(145, 200, 255, 0.22)';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc(i % 2 === 0 ? 78 : size - 78, (i * 89) % size, 22 + (i % 12), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'jelly') {
    // Glossy grape-plum jelly swirls, shimmering highlights & berry bubbles
    for (let i = 0; i < 48; i++) {
      const jx = 68 + ((i * 157) % (size - 136));
      const jy = (i * 113) % size;
      const rad = 18 + (i % 28);
      const rg = ctx.createRadialGradient(jx - rad * 0.25, jy - rad * 0.25, rad * 0.1, jx, jy, rad);
      rg.addColorStop(0, 'rgba(245, 208, 254, 0.38)');
      rg.addColorStop(0.55, 'rgba(192, 38, 211, 0.24)');
      rg.addColorStop(1, 'rgba(90, 24, 154, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(jx, jy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Melting white-lavender sheen streaks along the purple shoulders
    ctx.fillStyle = 'rgba(232, 168, 255, 0.32)';
    for (let i = 0; i < 28; i++) {
      const sx = i % 2 === 0 ? 10 + ((i * 11) % 30) : size - 44 + ((i * 13) % 30);
      const sy = (i * 73) % size;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 12 + (i % 8), 24 + (i % 14), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'snow_recta') {
    // Crisp asphalt with organic drifting snow patches & sparkling frost spots
    for (let i = 0; i < 42; i++) {
      const sx = 24 + ((i * 179) % (size - 48));
      const sy = (i * 107) % size;
      const rw = 36 + (i % 46);
      const rh = 18 + (i % 28);
      const rg = ctx.createRadialGradient(sx, sy, rw * 0.1, sx, sy, rw);
      rg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      rg.addColorStop(0.65, 'rgba(224, 242, 254, 0.72)');
      rg.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rw, rh, (i % 5) * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    // Thick snow banks invading left & right shoulders
    ctx.fillStyle = 'rgba(244, 250, 255, 0.88)';
    for (let y = 0; y < size; y += 36) {
      const wL = 62 + ((y * 13) % 52);
      const wR = 62 + ((y * 19) % 52);
      ctx.beginPath();
      ctx.ellipse(16, y, wL, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(size - 16, y + 18, wR, 38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'lava_fire') {
    // Intense real-looking molten lava flow with dark basalt crust plates & bright glowing magma rivers!
    const bgGrad = ctx.createLinearGradient(0, 0, size, 0);
    bgGrad.addColorStop(0, '#ff4500');
    bgGrad.addColorStop(0.14, '#7a1700');
    bgGrad.addColorStop(0.5, '#ff6a00');
    bgGrad.addColorStop(0.86, '#7a1700');
    bgGrad.addColorStop(1, '#ff4500');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // Flowing incandescent yellow-white magma streams
    for (let s = 0; s < 14; s++) {
      let sx = 72 + ((s * 67) % (size - 144));
      ctx.strokeStyle = s % 2 === 0 ? 'rgba(255, 232, 102, 0.92)' : 'rgba(255, 130, 10, 0.88)';
      ctx.lineWidth = s % 3 === 0 ? 18 : 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      for (let y = 0; y <= size; y += 64) {
        sx += Math.sin(y * 0.018 + s * 1.3) * 28;
        ctx.lineTo(sx, y);
      }
      ctx.stroke();
    }

    // Cooled jagged dark obsidian crust islands floating on the magma
    ctx.fillStyle = '#1b0b08';
    ctx.strokeStyle = '#ff9900';
    ctx.lineWidth = 4;
    for (let i = 0; i < 46; i++) {
      const cx0 = 84 + ((i * 173 + 31) % (size - 168));
      const cy0 = (i * 131 + 17) % size;
      const rx = 24 + (i % 26);
      const ry = 20 + ((i * 7) % 28);
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2;
        const radScale = 0.72 + (((i + k * 13) % 5) * 0.12);
        const px = cx0 + Math.cos(ang) * rx * radScale;
        const py = cy0 + Math.sin(ang) * ry * radScale;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Hot glowing yellow sparks speckled on lava
    ctx.fillStyle = '#fff3b0';
    for (let i = 0; i < 120; i++) {
      ctx.beginPath();
      ctx.arc((i * 197 + 44) % size, (i * 251 + 19) % size, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'autumn_jump') {
    // Weathered grey forest asphalt with fallen twigs & warm amber soil dusting on shoulders
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 4;
    for (let i = 0; i < 24; i++) {
      const tx = 64 + ((i * 149) % (size - 128));
      const ty = (i * 83) % size;
      const ang = (i * 0.9) % Math.PI;
      ctx.beginPath();
      ctx.moveTo(tx - Math.cos(ang) * 20, ty - Math.sin(ang) * 20);
      ctx.lineTo(tx + Math.cos(ang) * 20, ty + Math.sin(ang) * 20);
      ctx.stroke();
    }
    const leafCols = ['#e76f51', '#f4a261', '#d9480f', '#f59f00', '#c94a16'];
    for (let i = 0; i < 110; i++) {
      const lx = i % 3 === 0 ? 14 + ((i * 19) % 58) : i % 3 === 1 ? size - 72 + ((i * 23) % 58) : 90 + ((i * 157) % (size - 180));
      const ly = (i * 79) % size;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((i * 1.1) % (Math.PI * 2));
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 + (i % 6), 5 + (i % 3), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (theme === 'party_park') {
    // Festive cushioned amusement park runway with rainbow confetti & bright rubberized lanes!
    const confettiCols = ['#ff4d8d', '#fde047', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    for (let i = 0; i < 160; i++) {
      const cx0 = 76 + ((i * 157) % (size - 152));
      const cy0 = (i * 89) % size;
      ctx.save();
      ctx.translate(cx0, cy0);
      ctx.rotate((i * 0.85) % Math.PI);
      ctx.fillStyle = confettiCols[i % confettiCols.length];
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 5 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-7, -3, 14, 6);
      }
      ctx.restore();
    }
    // Checkered party shoulder blocks
    for (let y = 0; y < size; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#ff4d8d' : '#fde047';
      ctx.fillRect(0, y, 52, 64);
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#38bdf8' : '#4ade80';
      ctx.fillRect(size - 52, y, 52, 64);
    }
  } else if (theme === 'crimson_night') {
    // Rich nocturnal crimson tarmac with subtle wet-asphalt specular ribbons & pure white stripes
    const cGrad = ctx.createLinearGradient(0, 0, size, 0);
    cGrad.addColorStop(0, '#5a0818');
    cGrad.addColorStop(0.18, '#9b1029');
    cGrad.addColorStop(0.5, '#b51432');
    cGrad.addColorStop(0.82, '#9b1029');
    cGrad.addColorStop(1, '#5a0818');
    ctx.fillStyle = cGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle dark rubber tire sheen bands
    ctx.fillStyle = 'rgba(28, 3, 10, 0.28)';
    ctx.fillRect(195, 0, 175, size);
    ctx.fillRect(654, 0, 175, size);

    // Delicate wet-night specular highlight strips along lanes
    const sheen = ctx.createLinearGradient(0, 0, size, 0);
    sheen.addColorStop(0, 'rgba(255, 190, 210, 0)');
    sheen.addColorStop(0.35, 'rgba(255, 190, 210, 0.08)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
    sheen.addColorStop(0.65, 'rgba(255, 190, 210, 0.08)');
    sheen.addColorStop(1, 'rgba(255, 190, 210, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(52, 0, size - 104, size);

    // Micro aggregate sparkle for crisp sense of speed at night
    for (let i = 0; i < 4800; i++) {
      const gx = (i * 193 + 31) % size;
      const gy = (i * 367 + 71) % size;
      ctx.fillStyle = i % 7 === 0 ? 'rgba(255, 240, 245, 0.26)' : i % 2 === 0 ? 'rgba(40, 4, 12, 0.34)' : 'rgba(180, 32, 62, 0.2)';
      ctx.fillRect(gx, gy, i % 9 === 0 ? 3 : 2, i % 9 === 0 ? 3 : 2);
    }

    // Alternating crimson/white racing shoulder blocks
    for (let y = 0; y < size; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#ffffff' : '#6e071c';
      ctx.fillRect(0, y, 48, 64);
      ctx.fillRect(size - 48, y, 48, 64);
    }
  }

  // Crisp double outer edge lines (matching exact theme color requested!)
  ctx.fillStyle = pal.edge;
  ctx.fillRect(48, 0, 20, size);
  ctx.fillRect(size - 68, 0, 20, size);

  // Subtle inner pinstripe for speed perception
  ctx.fillStyle = theme === 'dessert' || theme === 'sky' ? 'rgba(20,20,28,0.28)' : theme === 'volcano' ? 'rgba(255,60,40,0.4)' : 'rgba(255,255,255,0.34)';
  ctx.fillRect(84, 0, 6, size);
  ctx.fillRect(size - 90, 0, 6, size);

  // Outer lane dashed dividers (4-lane look for 22.4m double-wide road)
  ctx.fillStyle = pal.laneDash;
  for (let y = 24; y < size; y += 128) {
    ctx.fillRect(284, y, 11, 64);
    ctx.fillRect(729, y, 11, 64);
  }

  // Center double dashed divider line
  ctx.fillStyle = pal.centerDash;
  for (let y = 18; y < size; y += 128) {
    ctx.fillRect(496, y, 12, 76);
    ctx.fillRect(516, y, 12, 76);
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
  ctx.fillStyle = '#909090';
  ctx.fillRect(48, 0, 52, size);
  ctx.fillRect(156, 0, 52, size);

  // Micro aggregate speckles
  for (let i = 0; i < 1600; i++) {
    const x = (i * 89 + 17) % size;
    const y = (i * 131 + 43) % size;
    ctx.fillStyle = i % 2 === 0 ? '#ededed' : '#6c6c6c';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 48);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRoadBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73 + 29) % size;
    const y = (i * 149 + 11) % size;
    const v = 90 + ((i * 53) % 90);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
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

/**
 * Reusable glossy purple tomato jelly puddle left behind for 3s when 1st place
 * is blasted by the Giant Purple Tomato. Anyone driving over it slips & spins 2s!
 */
export function buildPurpleJellyPuddleMesh(): {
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
  const jellyMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: 0xa21caf,
      emissive: 0x581c87,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.9,
    })
  );
  const bubbleMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xc026d3,
      emissiveIntensity: 0.55,
      roughness: 0.12,
    })
  );
  const ringMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xf0abfc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
  );

  const mainDisc = new THREE.Mesh(
    tg(new THREE.CylinderGeometry(2.15, 2.45, 0.09, 16)),
    jellyMat
  );
  mainDisc.position.y = 0.045;
  g.add(mainDisc);

  const lobeGeo = tg(new THREE.CylinderGeometry(0.85, 0.98, 0.08, 12));
  [
    [1.85, 0.85],
    [-1.65, 1.15],
    [0.6, -2.05],
    [-1.9, -0.95],
  ].forEach(([lx, lz]) => {
    const lobe = new THREE.Mesh(lobeGeo, jellyMat);
    lobe.position.set(lx, 0.04, lz);
    g.add(lobe);
  });

  // Glossy rising jelly bubbles
  const bubGeo = tg(new THREE.SphereGeometry(0.24, 9, 7));
  [
    [-0.55, 0.18, 0.45, 1.0],
    [0.75, 0.15, -0.35, 0.78],
    [0.15, 0.16, 0.95, 0.65],
    [-0.95, 0.13, -0.75, 0.72],
  ].forEach(([bx, by, bz, sc]) => {
    const bub = new THREE.Mesh(bubGeo, bubbleMat);
    bub.scale.set(sc, sc * 0.65, sc);
    bub.position.set(bx, by, bz);
    g.add(bub);
  });

  const ring = new THREE.Mesh(tg(new THREE.RingGeometry(2.48, 2.85, 24)), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.075;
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
  const bakedBeamTex = createBakedHeadlightBeamTexture(2);
  const beamMat = tm(
    new THREE.MeshBasicMaterial({
      map: bakedBeamTex,
      color: 0xfff2bf,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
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

  // Front Headlamps + Precalculated Ground Beam Decal (zero dynamic SpotLights/volumetric cones)
  const lampHousingGeo = tg(new THREE.CylinderGeometry(0.15, 0.17, 0.22, 10));
  const lampLensGeo = tg(new THREE.CircleGeometry(0.135, 12));
  const beamGeo = tg(new THREE.PlaneGeometry(4.4, 12.5));
  beamGeo.rotateX(-Math.PI / 2);

  [-0.64, 0.64].forEach((lx) => {
    const housing = new THREE.Mesh(lampHousingGeo, chromeMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(lx, 0.56, 1.28);
    bodyGroup.add(housing);

    const lens = new THREE.Mesh(lampLensGeo, lampLensMat);
    lens.position.set(lx, 0.56, 1.4);
    bodyGroup.add(lens);
  });

  const bakedBeamMesh = new THREE.Mesh(beamGeo, beamMat);
  bakedBeamMesh.position.set(0, 0.09, 7.6);
  bakedBeamMesh.visible = false;
  bodyGroup.add(bakedBeamMesh);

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

  // 4 Wide Kart Tires (+ Special Blazing Fire Tire overlays active ONLY on lava_fire!)
  const wheels: THREE.Mesh[] = [];
  const fireTireRings: THREE.Mesh[] = [];
  const fireTireMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xff6a00,
      emissive: 0xff3b00,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    })
  );
  const fireRingMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const wheelGeo = tg(new THREE.CylinderGeometry(0.36, 0.36, 0.32, 14));
  const hubGeo = tg(new THREE.CylinderGeometry(0.18, 0.18, 0.35, 10));
  const fireRingGeo = tg(new THREE.TorusGeometry(0.41, 0.085, 8, 16));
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
    const fRing = new THREE.Mesh(fireRingGeo, fireRingMat);
    fRing.rotation.x = Math.PI / 2;
    fRing.visible = false;
    wMesh.add(fRing);
    fireTireRings.push(fRing);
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

  // Faceted Boulder / Rock Shell (shown while kart flies from Giant Cannon on autumn_jump!)
  const rockShellGroup = new THREE.Group();
  rockShellGroup.position.set(0, 1.05, 0);
  rockShellGroup.visible = false;
  const rockShellMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x7c746c,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    })
  );
  const rockAccentMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x5c554e,
      roughness: 0.95,
      flatShading: true,
    })
  );
  const rockCore = new THREE.Mesh(tg(new THREE.DodecahedronGeometry(1.55, 1)), rockShellMat);
  const rockLump1 = new THREE.Mesh(tg(new THREE.DodecahedronGeometry(0.75, 0)), rockAccentMat);
  rockLump1.position.set(1.0, 0.55, 0.45);
  const rockLump2 = new THREE.Mesh(tg(new THREE.DodecahedronGeometry(0.68, 0)), rockAccentMat);
  rockLump2.position.set(-0.92, -0.4, 0.6);
  const rockLump3 = new THREE.Mesh(tg(new THREE.DodecahedronGeometry(0.6, 0)), rockShellMat);
  rockLump3.position.set(0.25, 0.9, -0.82);
  rockShellGroup.add(rockCore, rockLump1, rockLump2, rockLump3);
  root.add(rockShellGroup);

  // Sleek Sport Motorcycle Rig (transformed after landing the giant jump on crimson_night -> +14% faster!)
  const motoGroup = new THREE.Group();
  motoGroup.visible = false;
  const motoBodyMat = tm(
    new THREE.MeshStandardMaterial({
      color: variant === 'crimson' ? 0xe61938 : pal.lip,
      emissive: variant === 'crimson' ? 0x4c0512 : 0x111118,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.55,
    })
  );
  const motoNeonMat = tm(
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  const motoTailMat = tm(
    new THREE.MeshBasicMaterial({ color: 0xff2244 })
  );
  const motoTireGeo = tg(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 16));
  const motoRimGeo = tg(new THREE.TorusGeometry(0.32, 0.045, 8, 16));
  const motoFrontW = new THREE.Mesh(motoTireGeo, tireMat);
  motoFrontW.rotation.z = Math.PI / 2;
  motoFrontW.position.set(0, 0.46, 1.15);
  motoFrontW.castShadow = true;
  const mFRim = new THREE.Mesh(motoRimGeo, rimMat);
  mFRim.rotation.x = Math.PI / 2;
  motoFrontW.add(mFRim);

  const motoRearW = new THREE.Mesh(motoTireGeo, tireMat);
  motoRearW.rotation.z = Math.PI / 2;
  motoRearW.scale.set(1.06, 1.38, 1.06);
  motoRearW.position.set(0, 0.48, -1.08);
  motoRearW.castShadow = true;
  const mRRim = new THREE.Mesh(motoRimGeo, rimMat);
  mRRim.rotation.x = Math.PI / 2;
  motoRearW.add(mRRim);

  const motoChassis = new THREE.Mesh(tg(new THREE.BoxGeometry(0.56, 0.48, 1.75)), motoBodyMat);
  motoChassis.position.set(0, 0.68, -0.05);
  motoChassis.castShadow = true;
  const motoTank = new THREE.Mesh(tg(new THREE.BoxGeometry(0.62, 0.36, 0.88)), motoBodyMat);
  motoTank.position.set(0, 0.98, 0.28);
  motoTank.rotation.x = 0.16;
  const motoFairing = new THREE.Mesh(tg(new THREE.BoxGeometry(0.66, 0.56, 0.72)), motoBodyMat);
  motoFairing.position.set(0, 0.92, 0.92);
  motoFairing.rotation.x = -0.38;
  const motoStripe = new THREE.Mesh(tg(new THREE.BoxGeometry(0.16, 0.08, 1.72)), motoNeonMat);
  motoStripe.position.set(0, 1.16, 0.32);
  const motoSeat = new THREE.Mesh(tg(new THREE.BoxGeometry(0.46, 0.14, 0.78)), tireMat);
  motoSeat.position.set(0, 0.88, -0.46);
  const motoTail = new THREE.Mesh(tg(new THREE.BoxGeometry(0.42, 0.22, 0.68)), motoBodyMat);
  motoTail.position.set(0, 1.04, -1.02);
  motoTail.rotation.x = 0.22;
  const motoTailBar = new THREE.Mesh(tg(new THREE.BoxGeometry(0.44, 0.09, 0.08)), motoTailMat);
  motoTailBar.position.set(0, 1.08, -1.36);

  // Forks, handlebars & headlight
  const forkGeo = tg(new THREE.CylinderGeometry(0.05, 0.05, 0.92, 8));
  [-0.22, 0.22].forEach((fx) => {
    const fk = new THREE.Mesh(forkGeo, chromeMat);
    fk.position.set(fx, 0.76, 1.02);
    fk.rotation.x = -0.38;
    motoGroup.add(fk);
  });
  const handleBar = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.04, 0.04, 0.96, 8)), chromeMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.18, 0.74);
  const motoLamp = new THREE.Mesh(lampLensGeo, lampLensMat);
  motoLamp.position.set(0, 0.96, 1.29);
  const motoBeam = new THREE.Mesh(beamGeo, beamMat);
  motoBeam.position.set(0, 0.12, 8.2);
  motoBeam.scale.set(0.75, 1, 1.15);
  motoBeam.visible = false;

  // Twin side exhausts
  const mPipeGeo = tg(new THREE.CylinderGeometry(0.075, 0.09, 0.78, 8));
  [-0.32, 0.32].forEach((px) => {
    const p = new THREE.Mesh(mPipeGeo, chromeMat);
    p.rotation.x = Math.PI / 2.25;
    p.position.set(px, 0.56, -0.96);
    motoGroup.add(p);
  });
  motoGroup.add(
    motoFrontW,
    motoRearW,
    motoChassis,
    motoTank,
    motoFairing,
    motoStripe,
    motoSeat,
    motoTail,
    motoTailBar,
    handleBar,
    motoLamp,
    motoBeam
  );
  root.add(motoGroup);

  let missileActiveState = false;
  let rockActiveState = false;
  let vehicleModeState: 'kart' | 'moto' = 'kart';
  let headlightsOnState = false;

  const syncVehicleVisibility = () => {
    const showVehicle = !missileActiveState && !rockActiveState;
    bodyGroup.visible = showVehicle && vehicleModeState === 'kart';
    motoGroup.visible = showVehicle && vehicleModeState === 'moto';
    bakedBeamMesh.visible = headlightsOnState && vehicleModeState === 'kart';
    motoBeam.visible = headlightsOnState && vehicleModeState === 'moto';
  };

  return {
    root,
    bodyGroup,
    wheels,
    exhaustFlames,
    mouthJaw,
    setHeadlights: (on: boolean) => {
      headlightsOnState = on;
      lampLensMat.emissiveIntensity = on ? 2.4 : 0;
      bakedBeamMesh.visible = on && vehicleModeState === 'kart';
      motoBeam.visible = on && vehicleModeState === 'moto';
    },
    setShield: (on: boolean) => {
      shieldDomeGroup.visible = on;
      if (on) {
        shieldDomeGroup.rotation.y += 0.06;
      }
    },
    setMissileMode: (on: boolean, elapsed = 0) => {
      missileActiveState = on;
      missileGroup.visible = on;
      syncVehicleVisibility();
      if (on) {
        const pulse = 0.85 + Math.sin(elapsed * 32) * 0.25;
        mOuterFlame.scale.set(1, pulse, 1);
        mInnerFlame.scale.set(1, 0.9 + Math.cos(elapsed * 38) * 0.2, 1);
        missileGroup.rotation.z = Math.sin(elapsed * 10) * 0.14;
      }
    },
    setFireTires: (on: boolean, elapsed = 0) => {
      for (let i = 0; i < wheels.length; i++) {
        wheels[i].material = on ? fireTireMat : tireMat;
      }
      const pulse = on ? 0.96 + Math.sin(elapsed * 24) * 0.16 : 1;
      for (let i = 0; i < fireTireRings.length; i++) {
        fireTireRings[i].visible = on;
        if (on) {
          fireTireRings[i].scale.set(pulse, pulse, pulse);
        }
      }
      if (on) {
        fireTireMat.emissiveIntensity = 1.65 + Math.sin(elapsed * 18) * 0.45;
      }
    },
    setRockMode: (on: boolean, elapsed = 0) => {
      rockActiveState = on;
      rockShellGroup.visible = on;
      syncVehicleVisibility();
      if (on) {
        rockShellGroup.rotation.x = elapsed * 6.5;
        rockShellGroup.rotation.y = elapsed * 3.8;
        rockShellGroup.rotation.z = elapsed * 2.4;
      }
    },
    setVehicleMode: (mode: 'kart' | 'moto') => {
      if (mode === vehicleModeState) return;
      vehicleModeState = mode;
      syncVehicleVisibility();
    },
    dispose: () => {
      bakedBeamTex.dispose();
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
    volcano: { ground: 0x3b1a18, hills: 0x260d0b },
    ocean: { ground: 0x0b4c61, hills: 0x073242 },
    dessert: { ground: 0xffeef4, hills: 0xf4a8c4 },
    cemetery: { ground: 0x16291c, hills: 0x0d1911 },
    sky: { ground: 0xcce8ff, hills: 0xeaf6ff },
    jelly: { ground: 0x3b0764, hills: 0x581c87 },
    snow_recta: { ground: 0xe4f1fe, hills: 0xb8d4f0 },
    lava_fire: { ground: 0x2a0802, hills: 0x160301 },
    autumn_jump: { ground: 0x3f4a2e, hills: 0x5c381f },
    party_park: { ground: 0x8ad8ff, hills: 0xffa8d5 },
    crimson_night: { ground: 0x0b0514, hills: 0x1e0824 },
  };
  const syncHorizonPalette = (theme: KartTrackTheme) => {
    const pal = HORIZON_PALETTES[theme];
    horizonGroundMat.color.setHex(pal.ground);
    horizonHillsMat.color.setHex(pal.hills);
  };
  syncHorizonPalette('volcano');

  // 6 Circuits faithfully traced from the user's attached track silhouettes
  // Scaled & spaced cleanly inside ±148 X by ±92 Z for trackWidth = 22.4 (zero overlap!)
  const TRACK_ALLOW_SELF_CROSS: Partial<Record<KartTrackTheme, boolean>> = {};
  const TRACK_SHAPES: Record<KartTrackTheme, Array<[number, number]>> = {
    // 1. Volcán -> Sweeping arch top, tight left loop, inner S-chicane, deep diagonal V bottom hairpin
    volcano: [
      [-10, -76], [42, -88], [94, -74], [134, -30], [148, 22], [116, 62],
      [62, 92], [14, 72], [-24, 24], [8, -2], [44, 34], [74, 58],
      [82, 16], [68, -24], [30, -34], [-10, -28], [-32, -46], [-86, -24],
      [-100, 12], [-128, 30], [-146, -6], [-128, -48], [-80, -64],
    ],
    // 2. Fondo del Mar -> Barcelona-Catalunya cleanly spaced (0 crossings, >= 29m leg gap)
    ocean: [
      [-58, 84], [24, 84], [104, 82], [140, 62], [146, 22], [136, -22],
      [130, -64], [94, -88], [52, -74], [58, -40], [92, -16], [94, 24],
      [42, -6], [-12, -48], [-32, -8], [-22, 34], [-60, 44], [-104, 34],
      [-124, 6], [-94, -14], [-68, -34], [-72, -76], [-116, -86], [-148, -56],
      [-148, 0], [-134, 48], [-98, 78],
    ],
    // 3. Postres -> Flat top straight, left sweeping drop, double omega S-curves across bottom, diagonal right return
    dessert: [
      [-50, -82], [16, -82], [78, -80], [120, -44], [148, 12], [138, 60],
      [96, 70], [64, 40], [68, -8], [46, -42], [18, -30], [20, 12],
      [42, 62], [6, 88], [-44, 86], [-56, 46], [-24, 14], [-34, -28],
      [-74, -40], [-96, -4], [-86, 52], [-118, 86], [-146, 62], [-136, -6],
      [-108, -68],
    ],
    // 4. Cementerio -> Shoe silhouette: flat bottom straight (start/finish), tall narrow top-center peak, winding right shoulder
    cemetery: [
      [16, 76], [76, 76], [126, 52], [144, 8], [134, -36], [96, -48],
      [62, -24], [18, -28], [-8, -62], [-34, -90], [-62, -62], [-66, -24],
      [-98, -2], [-136, 4], [-146, 38], [-126, 76], [-78, 84], [-38, 52],
      [-12, 54],
    ],
    // 5. Cielo -> Curvy cloud loop: big top-left bulb, narrow center dip, big right bulb, lower-left kinked chicane
    sky: [
      [-18, 82], [38, 92], [78, 60], [128, 30], [148, -14], [124, -64],
      [78, -84], [48, -50], [60, -8], [32, 22], [14, -10], [28, -44],
      [-18, -46], [-56, -40], [-64, -76], [-94, -92], [-128, -72], [-128, -28],
      [-108, 12], [-140, 44], [-146, 82], [-104, 92], [-80, 62], [-96, 36],
      [-58, 50],
    ],
    // 6. Jalea -> São Paulo (Interlagos) cleanly traced & spaced (0 crossings, >= 28.7m leg gap)
    jelly: [
      [60, 86], [-8, 68], [-78, 46], [-132, 16], [-142, -32], [-120, -76],
      [-82, -88], [-64, -44], [-86, -16], [-114, -10], [-82, 12], [-44, 14],
      [-34, 34], [-10, 20], [-2, -26], [-8, -74], [26, -88], [76, -64],
      [118, -10], [144, 36], [122, 78], [88, 88],
    ],
    // 7. Recta Nevada -> Long sweeping alpine downhill straights (300m+) spaced well apart between graceful bends!
    snow_recta: (() => {
      const base: Array<[number, number]> = [
        [0, 0], [160, 0], [290, 4], [380, 62],
        [440, 145], [535, 195], [700, 198], [860, 192],
        [970, 140], [1025, 45], [1120, -25], [1285, -30],
        [1455, -26], [1565, 28], [1630, 118], [1740, 165],
        [1920, 168], [2110, 165], [2230, 110], [2310, 32],
        [2440, 0], [2620, 0],
      ];
      return base.map(([bx, bz]): [number, number] => [bx - 1310, bz - 85]);
    })(),
    // 8. Fuego Lava -> Flowing motorcycle circuit from FUEGOLAVA_f46f0919.jpeg (0 crossings, 34.1m min gap)
    lava_fire: [
      [-92, 82], [-134, 62], [-128, 12], [-96, -34], [-42, -78], [16, -86],
      [54, -74], [92, -88], [134, -74], [142, -32], [116, 4], [132, 40],
      [104, 72], [58, 72], [18, 48], [-24, 58], [-58, 80],
    ],
    // 9. Salto del Bosque -> Winding circuit from salto_76187b49.jpeg with wide RAVINE GAP between pts[15] & pts[16]
    autumn_jump: [
      [-38, 88], [8, 76], [16, 36], [56, 26], [106, 48], [142, 26],
      [144, -26], [118, -76], [74, -84], [34, -56], [-8, -54], [-34, -84],
      [-82, -92], [-132, -72], [-146, -28], [-112, -6],
      // --- Deep Ravine Chasm between [-112, -6] and [-46, 6] (Giant Cannon launches rock kart across!) ---
      [-46, 6], [2, 2], [-30, 34], [-86, 42], [-132, 66], [-108, 94],
    ],
    // 10. Parque de Fiestas -> Long inclined adventure park run with dedicated flat-tangent straightaways for trampolines, voids & tunnels
    party_park: (() => {
      const base: Array<[number, number]> = [
        [0, 0], [180, 0], [360, 0], [540, 0],
        [650, 58], [720, 150], [835, 196], [1015, 198],
        [1185, 195], [1310, 145], [1390, 55],
        [1490, -22], [1690, -22], [1890, -22],
        [2010, 38], [2095, 125],
        [2210, 166], [2400, 166], [2590, 166],
        [2720, 105], [2840, 12], [3040, 12], [3220, 12],
      ];
      return base.map(([bx, bz]): [number, number] => [bx - 1500, bz - 85]);
    })(),
    // 11. Reto Nocturno Carmesí -> 2× longer than snow_recta (~5240m), ultra-steep straight highway with giant mid-track jump chasm!
    crimson_night: (() => {
      const base: Array<[number, number]> = [
        [0, 0], [340, 0], [680, 0], [1020, 0],
        [1360, 0], [1700, 0], [2040, 0],
        [2380, 0], [2620, 0], [2860, 0], [3120, 0],
        [3460, 0], [3800, 0], [4140, 0],
        [4480, 0], [4820, 0], [5200, 0],
      ];
      return base.map(([bx, bz]): [number, number] => [bx - 2600, bz]);
    })(),
  };

  // Universal non-self-intersection & minimum leg clearance guard so no track overlaps itself
  const enforceTrackNonOverlap = (
    rawPts: Array<[number, number]>,
    minGap: number,
    allowSelfCross: boolean
  ): Array<[number, number]> => {
    if (allowSelfCross) return rawPts;
    const n = rawPts.length;
    const out = rawPts.map((p) => [p[0], p[1]] as [number, number]);
    for (let iter = 0; iter < 56; iter++) {
      let pushed = false;
      for (let i = 0; i < n; i++) {
        for (let j = i + 8; j < n; j++) {
          if (n - (j - i) < 8) continue;
          const dx = out[i][0] - out[j][0];
          const dz = out[i][1] - out[j][1];
          const d = Math.hypot(dx, dz);
          if (d < minGap) {
            const safe = Math.max(0.01, d);
            const nx = d > 0.01 ? dx / safe : 1;
            const nz = d > 0.01 ? dz / safe : 0;
            const push = (minGap - d) * 0.28;
            out[i][0] += nx * push;
            out[i][1] += nz * push;
            out[j][0] -= nx * push;
            out[j][1] -= nz * push;
            pushed = true;
          }
        }
      }
      // Keep points safely inside arena perimeter bounds
      for (let i = 0; i < n; i++) {
        out[i][0] = Math.max(cx - 150, Math.min(cx + 150, out[i][0]));
        out[i][1] = Math.max(cz - 92, Math.min(cz + 92, out[i][1]));
      }
      // Gentle fairing pass so separated legs stay smooth and natural
      const nxt: Array<[number, number]> = new Array(n);
      for (let i = 0; i < n; i++) {
        const a = out[(i - 1 + n) % n];
        const b = out[i];
        const c = out[(i + 1) % n];
        nxt[i] = [
          b[0] * 0.8 + (a[0] + c[0]) * 0.1,
          b[1] * 0.8 + (a[1] + c[1]) * 0.1,
        ];
      }
      for (let i = 0; i < n; i++) {
        out[i][0] = nxt[i][0];
        out[i][1] = nxt[i][1];
      }
      if (!pushed) break;
    }
    return out;
  };

  // Track-specific topology helpers (open point-to-point, multi-gap voids, 3D elevation & banking)
  const isInclinedTrack = (theme: KartTrackTheme) =>
    theme === 'snow_recta' || theme === 'party_park' || theme === 'crimson_night';
  const isTrackOpen = (theme: KartTrackTheme) => isInclinedTrack(theme);
  let activeIsOpen = false;
  let activeGapSpans: Array<{ startT: number; endT: number }> = [];
  let activeCannonZone: CannonZoneSpec | null = null;
  let activeTrampolineZones: CannonZoneSpec[] = [];
  let activeRoadTex: THREE.CanvasTexture | null = null;
  let activeRoadMat: THREE.MeshStandardMaterial | null = null;

  const isTInGap = (t: number) => {
    for (let i = 0; i < activeGapSpans.length; i++) {
      const g = activeGapSpans[i];
      if (t > g.startT && t < g.endT) return true;
    }
    return false;
  };
  const isNearAnyGapEdge = (t: number, margin: number) => {
    for (let i = 0; i < activeGapSpans.length; i++) {
      const g = activeGapSpans[i];
      if (Math.abs(t - g.startT) < margin || Math.abs(t - g.endT) < margin) return true;
    }
    return false;
  };
  const getSafePostGapT = (t: number) => {
    for (let i = 0; i < activeGapSpans.length; i++) {
      const g = activeGapSpans[i];
      if (t > g.startT && t < g.endT) return g.startT - 0.03;
    }
    return t;
  };

  // Resample & gently relax control points so every bend flows uniformly without pinching or crossing
  const makeCurveForTheme = (theme: KartTrackTheme) => {
    const open = isTrackOpen(theme);
    const rawPts = TRACK_SHAPES[theme];
    const rawCurve = new THREE.CatmullRomCurve3(
      rawPts.map(([ox, oz]) => new THREE.Vector3(cx + ox, 0.05, cz + oz)),
      !open,
      'centripetal',
      0.5
    );
    const SAMPLE_N = open ? 192 : 96;
    let pts: Array<[number, number]> = [];
    for (let i = 0; i < SAMPLE_N; i++) {
      const u = open ? i / (SAMPLE_N - 1) : i / SAMPLE_N;
      const p = rawCurve.getPointAt(u);
      pts.push([p.x, p.z]);
    }
    // Iterative gentle smoothing to round tight corners cleanly while keeping track identity
    for (let pass = 0; pass < (open ? 8 : 10); pass++) {
      const next: Array<[number, number]> = new Array(SAMPLE_N);
      for (let i = 0; i < SAMPLE_N; i++) {
        if (open && (i === 0 || i === SAMPLE_N - 1)) {
          next[i] = [pts[i][0], pts[i][1]];
          continue;
        }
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
    // Enforce non-overlap across every closed circuit unless explicitly flagged to allow crossings
    if (!open) {
      pts = enforceTrackNonOverlap(pts, 29.0, Boolean(TRACK_ALLOW_SELF_CROSS[theme]));
    }

    // Build 3D elevation profile for inclined 1-lap runs (snow_recta & party_park)!
    let ys: number[] = new Array(pts.length).fill(0.05);
    if (isInclinedTrack(theme)) {
      const curv: number[] = new Array(pts.length).fill(0);
      for (let i = 1; i < pts.length - 1; i++) {
        const ax = pts[i][0] - pts[i - 1][0];
        const az = pts[i][1] - pts[i - 1][1];
        const bx = pts[i + 1][0] - pts[i][0];
        const bz = pts[i + 1][1] - pts[i][1];
        const la = Math.max(0.001, Math.hypot(ax, az));
        const lb = Math.max(0.001, Math.hypot(bx, bz));
        const dot = Math.max(-1, Math.min(1, (ax * bx + az * bz) / (la * lb)));
        curv[i] = Math.acos(dot);
      }
      const smoothSlope: number[] = new Array(pts.length).fill(-0.28);
      for (let i = 0; i < pts.length; i++) {
        let sumC = 0;
        let cnt = 0;
        for (let k = -4; k <= 4; k++) {
          const idx = Math.max(0, Math.min(pts.length - 1, i + k));
          sumC += curv[idx];
          cnt++;
        }
        const avgC = sumC / Math.max(1, cnt);
        const bendFactor = Math.min(1, avgC / 0.085);
        smoothSlope[i] =
          theme === 'crimson_night'
            ? THREE.MathUtils.lerp(-0.4, 0.0875, bendFactor)
            : THREE.MathUtils.lerp(-0.32, 0.07, bendFactor);
      }
      const rawY: number[] = [0];
      for (let i = 1; i < pts.length; i++) {
        const segLen = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        rawY.push(rawY[i - 1] + smoothSlope[i] * segLen);
      }
      let minY = rawY[0];
      for (let i = 1; i < rawY.length; i++) {
        if (rawY[i] < minY) minY = rawY[i];
      }
      ys = rawY.map((v) => v - minY + 0.05);
    }

    return new THREE.CatmullRomCurve3(
      pts.map(([x, z], i) => new THREE.Vector3(x, ys[i], z)),
      !open,
      'centripetal',
      0.5
    );
  };

  let curve = makeCurveForTheme('volcano');
  const trackWidth = 22.4; // Double-wide Grand Prix road!
  let SEGMENTS = 560;
  const halfW = trackWidth / 2;

  // Compute safe banked cross-section angles (curves on inclined tracks reverse-tilt upward to contain speed!)
  const computeBankAt = (c: THREE.CatmullRomCurve3, t: number, theme: KartTrackTheme, open: boolean) => {
    if (!isInclinedTrack(theme)) return 0;
    const eps = 0.014;
    const t0 = open ? Math.max(0, t - eps) : (t - eps + 1) % 1;
    const t1 = open ? Math.min(1, t + eps) : (t + eps) % 1;
    const a = c.getTangentAt(t0);
    const b = c.getTangentAt(t1);
    const crossY = a.z * b.x - a.x * b.z;
    return THREE.MathUtils.clamp(crossY * 1.15, -0.26, 0.26);
  };

  // Build smoothed, curvature-clamped 3D road edge offsets so inner turns NEVER fold or z-fight
  const sampleSafeRibbonFrames = (
    c: THREE.CatmullRomCurve3,
    maxSideOffset: number,
    theme: KartTrackTheme,
    open: boolean
  ) => {
    const segs = SEGMENTS;
    const centers: Array<{
      x: number;
      y: number;
      z: number;
      tx: number;
      tz: number;
      nx: number;
      nz: number;
      bank: number;
    }> = [];
    for (let i = 0; i <= segs; i++) {
      const t = open ? i / segs : (i / segs) % 1;
      const pt = c.getPointAt(t);
      const tan = c.getTangentAt(t);
      const hl = Math.max(0.001, Math.hypot(tan.x, tan.z));
      const tx = tan.x / hl;
      const tz = tan.z / hl;
      centers.push({
        x: pt.x,
        y: pt.y,
        z: pt.z,
        tx,
        tz,
        nx: -tz,
        nz: tx,
        bank: computeBankAt(c, t, theme, open),
      });
    }
    const leftPts: Array<[number, number]> = centers.map((f) => [
      f.x - f.nx * maxSideOffset,
      f.z - f.nz * maxSideOffset,
    ]);
    const rightPts: Array<[number, number]> = centers.map((f) => [
      f.x + f.nx * maxSideOffset,
      f.z + f.nz * maxSideOffset,
    ]);

    const enforceNonFolding = (edge: Array<[number, number]>, sideSign: 1 | -1) => {
      for (let pass = 0; pass < 6; pass++) {
        for (let i = open ? 1 : 0; i < (open ? segs : segs); i++) {
          const prev = edge[open ? Math.max(0, i - 1) : (i - 1 + segs) % segs];
          const cur = edge[i];
          const nxt = edge[open ? Math.min(segs, i + 1) : (i + 1) % segs];
          const f = centers[i];
          const stepDot = (cur[0] - prev[0]) * f.tx + (cur[1] - prev[1]) * f.tz;
          const nextDot = (nxt[0] - cur[0]) * f.tx + (nxt[1] - cur[1]) * f.tz;
          if (stepDot < 0.05 || nextDot < 0.05) {
            const avgX = (prev[0] + nxt[0]) * 0.5;
            const avgZ = (prev[1] + nxt[1]) * 0.5;
            const blendedX = cur[0] * 0.35 + avgX * 0.65;
            const blendedZ = cur[1] * 0.35 + avgZ * 0.65;
            const lat =
              (blendedX - f.x) * (f.nx * sideSign) + (blendedZ - f.z) * (f.nz * sideSign);
            const safeLat = Math.max(halfW * 0.42, Math.min(maxSideOffset, lat));
            edge[i] = [f.x + f.nx * sideSign * safeLat, f.z + f.nz * sideSign * safeLat];
          }
        }
      }
      for (let pass = 0; pass < 2; pass++) {
        const copy = edge.map((p) => [p[0], p[1]] as [number, number]);
        for (let i = open ? 1 : 0; i < segs; i++) {
          const prev = copy[open ? Math.max(0, i - 1) : (i - 1 + segs) % segs];
          const cur = copy[i];
          const nxt = copy[open ? Math.min(segs, i + 1) : (i + 1) % segs];
          const f = centers[i];
          const smX = cur[0] * 0.6 + (prev[0] + nxt[0]) * 0.2;
          const smZ = cur[1] * 0.6 + (prev[1] + nxt[1]) * 0.2;
          const lat = (smX - f.x) * (f.nx * sideSign) + (smZ - f.z) * (f.nz * sideSign);
          if (lat >= halfW * 0.4) {
            edge[i] = [smX, smZ];
          }
        }
      }
      if (!open) {
        edge[segs] = [edge[0][0], edge[0][1]];
      }
    };

    enforceNonFolding(leftPts, -1);
    enforceNonFolding(rightPts, 1);
    return { centers, leftPts, rightPts };
  };

  const buildRoadGeoFromCurve = (
    c: THREE.CatmullRomCurve3,
    theme: KartTrackTheme,
    open: boolean
  ) => {
    const segs = SEGMENTS;
    const { centers, leftPts, rightPts } = sampleSafeRibbonFrames(c, halfW, theme, open);
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const lp = leftPts[i];
      const rp = rightPts[i];
      const f = centers[i];
      const bankLift = Math.sin(f.bank) * halfW;
      const ly = f.y + 0.055 - bankLift;
      const ry = f.y + 0.055 + bankLift;
      positions.push(lp[0], ly, lp[1]);
      positions.push(rp[0], ry, rp[1]);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, t);
      uvs.push(1, t);
      if (i < segs) {
        const midT = (i + 0.5) / segs;
        if (isTInGap(midT)) continue; // Carve chasm/void gaps cleanly!
        const a = i * 2;
        const b = i * 2 + 1;
        const cc = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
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
    if (isInclinedTrack(theme)) {
      g.computeVertexNormals();
    }
    return g;
  };

  // Continuous 3D Kerb / Rumble Strip Geometries built from the exact same non-folding edges!
  const buildKerbGeo = (
    c: THREE.CatmullRomCurve3,
    side: 1 | -1,
    theme: KartTrackTheme,
    open: boolean
  ) => {
    const segs = SEGMENTS;
    const innerR = sampleSafeRibbonFrames(c, halfW - 0.12, theme, open);
    const outerR = sampleSafeRibbonFrames(c, halfW + 1.25, theme, open);
    const inEdge = side === 1 ? innerR.rightPts : innerR.leftPts;
    const outEdge = side === 1 ? outerR.rightPts : outerR.leftPts;
    const kp: number[] = [];
    const kn: number[] = [];
    const ki: number[] = [];
    const kc: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const f = innerR.centers[i];
      const bankLiftIn = Math.sin(f.bank) * (halfW - 0.12) * side;
      const bankLiftOut = Math.sin(f.bank) * (halfW + 1.25) * side;
      kp.push(inEdge[i][0], f.y + 0.105 + bankLiftIn, inEdge[i][1]);
      kp.push(outEdge[i][0], f.y + (isInclinedTrack(theme) ? 0.55 : 0.21) + bankLiftOut, outEdge[i][1]);
      kn.push(0, 1, 0, 0, 1, 0);
      const alt = Math.floor(i / 4) % 2 === 0 ? 1 : 0;
      kc.push(alt, alt, alt, alt, alt, alt);
      if (i < segs) {
        const midT = (i + 0.5) / segs;
        if (isTInGap(midT)) continue;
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
    if (isInclinedTrack(theme)) {
      g.computeVertexNormals();
    }
    return g;
  };

  const recolorKerbGeo = (g: THREE.BufferGeometry, colA: number, colB: number) => {
    const cA = new THREE.Color(colA);
    const cB = new THREE.Color(colB);
    const attr = g.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i += 2) {
      const col = Math.floor(i / 8) % 2 === 0 ? cA : cB;
      attr.setXYZ(i, col.r, col.g, col.b);
      if (i + 1 < attr.count) attr.setXYZ(i + 1, col.r, col.g, col.b);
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

  // Static Outer Fence Colliders expanded for double-wide circuit (hidden on snow_recta!)
  const staticFenceGroup = new THREE.Group();
  trackGroup.add(staticFenceGroup);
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
      staticFenceGroup.add(m);
    });
  }
  for (let z = cz - 96; z <= cz + 96; z += 12) {
    [cx - 172, cx + 172].forEach((fx) => {
      const m = new THREE.Mesh(
        fenceGeo,
        Math.abs(Math.round(z / 12)) % 2 === 0 ? fencePrimaryMat : fenceWhiteMat
      );
      m.position.set(fx, 0.9, z);
      staticFenceGroup.add(m);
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
    amp?: number;
  }> = [];
  let animatedSwimmers: Array<{
    group: THREE.Group;
    tail: THREE.Object3D;
    centerX: number;
    centerZ: number;
    baseY: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
  }> = [];
  let animatedBirds: Array<{
    group: THREE.Group;
    leftWing: THREE.Object3D;
    rightWing: THREE.Object3D;
    centerX: number;
    centerZ: number;
    baseY: number;
    radius: number;
    speed: number;
    phase: number;
  }> = [];
  let animatedSmokePuffs: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
    maxRise: number;
    baseScale: number;
  }> = [];
  let animatedSpiders: Array<{
    group: THREE.Group;
    baseY: number;
    speed: number;
    phase: number;
  }> = [];
  let animatedJellies: Array<{
    obj: THREE.Object3D;
    baseSX: number;
    baseSY: number;
    baseSZ: number;
    speed: number;
    phase: number;
  }> = [];
  let animatedLavaBubbles: Array<{
    ramp: JumpRampSpec;
    mesh: THREE.Object3D;
    glowRing: THREE.Mesh;
    phase: number;
    speed: number;
  }> = [];
  let animatedLavaSparks: Array<{
    baseX: number;
    baseY: number;
    baseZ: number;
    vx: number;
    vy: number;
    vz: number;
    phase: number;
    cycleLen: number;
    scale: number;
  }> = [];
  let activeLavaSparkMesh: THREE.InstancedMesh | null = null;
  let animatedSteamSheets: Array<{
    mesh: THREE.Mesh;
    baseY: number;
    baseScaleX: number;
    phase: number;
  }> = [];
  let activeSnowPoints: THREE.Points | null = null;
  let activeSnowBaseOffsets: Float32Array | null = null;
  let activeCannonVortex: THREE.Object3D[] = [];
  let activeLeavesMesh: THREE.InstancedMesh | null = null;
  let activeLeavesData: Array<{
    bx: number;
    by: number;
    bz: number;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    rz: number;
    vrx: number;
    vry: number;
    sc: number;
    disturbed: boolean;
  }> = [];
  const _tmpDummy = new THREE.Object3D();
  let lampPoolMeshes: THREE.Mesh[] = [];
  let lampHaloMeshes: THREE.Mesh[] = [];
  let activeLampHaloMat: THREE.MeshBasicMaterial | null = null;
  let activeLampBulbGlowMat: THREE.MeshBasicMaterial | null = null;
  let activeLampGlobeMat: THREE.MeshStandardMaterial | null = null;
  let activeGantryLightMat: THREE.MeshBasicMaterial | null = null;
  let activeSkySunGroup: THREE.Group | null = null;
  let activeCrimsonPotholes: Array<{ x: number; y: number; z: number; radius: number }> = [];
  let activeCrimsonMotoRampGap: { startT: number; endT: number } | null = null;
  let activeCrimsonBoulderGroup: THREE.Group | null = null;
  let activeCrimsonBoulderWarnRing: THREE.Mesh | null = null;
  const crimsonBoulderState = {
    timer: 2.2,
    phase: 'idle' as 'idle' | 'warn' | 'fall' | 'settle',
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    warnSeq: 0,
    impactSeq: 0,
    impactX: 0,
    impactY: 0,
    impactZ: 0,
    impactRadius: 7.4,
  };
  let currentDayCycle: 'morning' | 'afternoon' | 'night' = 'afternoon';
  let currentTheme: KartTrackTheme = 'volcano';
  const sharedBumpTex = trackTex(createRoadBumpTexture(maxAnisotropy));

  const applyDayCycleLighting = (cycle: 'morning' | 'afternoon' | 'night') => {
    currentDayCycle = cycle;
    const isNight = cycle === 'night' || currentTheme === 'crimson_night';
    const isAfternoon = cycle === 'afternoon';
    // Precalculated baked light pools strictly ON at night (and always ON for crimson_night!)
    if (activeLampHaloMat) {
      activeLampHaloMat.opacity = isNight ? 0.62 : 0.0;
    }
    if (activeLampBulbGlowMat) {
      activeLampBulbGlowMat.opacity = isNight ? 0.52 : 0.0;
    }
    for (let i = 0; i < lampPoolMeshes.length; i++) {
      lampPoolMeshes[i].visible = isNight;
    }
    for (let i = 0; i < lampHaloMeshes.length; i++) {
      lampHaloMeshes[i].visible = isNight;
    }
    if (activeLampGlobeMat) {
      activeLampGlobeMat.emissiveIntensity = isNight ? 3.5 : 0.0;
    }
    if (activeGantryLightMat) {
      activeGantryLightMat.opacity = isNight ? 1.0 : 0.14;
    }
    if (activeSkySunGroup) {
      activeSkySunGroup.visible = !isNight;
      activeSkySunGroup.position.y = isAfternoon ? 34 : 58;
    }
  };

  const clearTheme = () => {
    while (themeGroup.children.length > 0) {
      themeGroup.remove(themeGroup.children[0]);
    }
    animatedScoldRigs = [];
    animatedFloaters = [];
    animatedSwimmers = [];
    animatedBirds = [];
    animatedSmokePuffs = [];
    animatedSpiders = [];
    animatedJellies = [];
    animatedLavaBubbles = [];
    animatedLavaSparks = [];
    activeLavaSparkMesh = null;
    animatedSteamSheets = [];
    activeSnowPoints = null;
    activeSnowBaseOffsets = null;
    activeCannonVortex = [];
    activeLeavesMesh = null;
    activeLeavesData = [];
    activeRoadTex = null;
    activeRoadMat = null;
    activeCannonZone = null;
    activeTrampolineZones = [];
    activeGapSpans = [];
    activeCrimsonPotholes = [];
    activeCrimsonMotoRampGap = null;
    activeCrimsonBoulderGroup = null;
    activeCrimsonBoulderWarnRing = null;
    crimsonBoulderState.timer = 2.2;
    crimsonBoulderState.phase = 'idle';
    lampPoolMeshes = [];
    lampHaloMeshes = [];
    activeLampHaloMat = null;
    activeLampBulbGlowMat = null;
    activeLampGlobeMat = null;
    activeGantryLightMat = null;
    activeSkySunGroup = null;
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
  ): Array<[number, number, number, number]> => {
    const out: Array<[number, number, number, number]> = [];
    const maxBoundX = activeIsOpen ? 1600 : 168;
    const maxBoundZ = activeIsOpen ? 460 : 103;
    for (let i = 0; i < count; i++) {
      const t = activeIsOpen ? 0.02 + (i / count) * 0.96 : (i + 0.5) / count;
      if (isTInGap(t)) continue;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t);
      const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
      const tx = tg.x / hl;
      const tz = tg.z / hl;
      const nx = -tz;
      const nz = tx;
      const side = i % 2 === 0 ? 1 : -1;
      const offset = minDist + (((i * 37) % 100) / 100) * (maxDist - minDist);
      const sx = p.x + nx * side * offset;
      const sz = p.z + nz * side * offset;
      if (Math.abs(sx - cx) > maxBoundX || Math.abs(sz - cz) > maxBoundZ) continue;

      let tooCloseToRoad = false;
      const chkN = activeIsOpen ? 180 : 140;
      for (let k = 0; k < chkN; k++) {
        const ct = activeIsOpen ? k / (chkN - 1) : k / chkN;
        const cp = curve.getPointAt(ct);
        const dx = sx - cp.x;
        const dz = sz - cp.z;
        if (dx * dx + dz * dz < 14.5 * 14.5) {
          tooCloseToRoad = true;
          break;
        }
      }
      if (!tooCloseToRoad) {
        out.push([sx, p.y, sz, Math.atan2(tx, tz)]);
      }
    }
    return out;
  };

  // Pre-allocated curve LUT refreshed whenever a theme changes track shape
  let LUT_N = 640;
  const lutPts: THREE.Vector3[] = [];
  const lutTans: THREE.Vector3[] = [];
  const lutPitches: number[] = [];
  const lutBanks: number[] = [];
  const rebuildCurveLut = () => {
    LUT_N = activeIsOpen ? 1024 : 640;
    lutPts.length = 0;
    lutTans.length = 0;
    lutPitches.length = 0;
    lutBanks.length = 0;
    for (let i = 0; i < LUT_N; i++) {
      const t = activeIsOpen ? i / (LUT_N - 1) : i / LUT_N;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t);
      const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
      lutPts.push(p);
      lutTans.push(new THREE.Vector3(tg.x / hl, 0, tg.z / hl));
      lutPitches.push(Math.atan2(tg.y, hl));
      lutBanks.push(computeBankAt(curve, t, currentTheme, activeIsOpen));
    }
  };
  rebuildCurveLut();

  const RAMP_SLOTS = [0.09, 0.24, 0.41, 0.56, 0.73, 0.89];

  const repositionTrackItemsForCurve = () => {
    const startT = activeIsOpen ? 0.015 : 0;
    const sPt = curve.getPointAt(startT);
    const sTanRaw = curve.getTangentAt(startT);
    const sHl = Math.max(0.001, Math.hypot(sTanRaw.x, sTanRaw.z));
    const sTanX = sTanRaw.x / sHl;
    const sTanZ = sTanRaw.z / sHl;
    const sYaw = Math.atan2(sTanX, sTanZ);
    const sNx = -sTanZ;
    const sNz = sTanX;
    finishStrip.rotation.z = -sYaw;
    finishStrip.position.set(
      activeIsOpen ? curve.getPointAt(0.985).x : sPt.x,
      (activeIsOpen ? curve.getPointAt(0.985).y : sPt.y) + 0.072,
      activeIsOpen ? curve.getPointAt(0.985).z : sPt.z
    );
    gridBoxMeshes.forEach((box, slot) => {
      const row = Math.floor(slot / 2);
      const col = slot % 2 === 0 ? -1 : 1;
      const laneOffset = col * 4.6;
      const backOffset = 3.6 + row * 5.2;
      box.rotation.z = -sYaw;
      box.position.set(
        sPt.x + sNx * laneOffset - sTanX * backOffset,
        sPt.y + 0.068,
        sPt.z + sNz * laneOffset - sTanZ * backOffset
      );
    });

    const clampT = (val: number) =>
      activeIsOpen ? THREE.MathUtils.clamp(val, 0.03, 0.96) : ((val % 1) + 1) % 1;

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

    // 1. Place Turbo Boost Pads strictly away from ramps, ravine gap, and start line
    const placedPads: Array<{ x: number; z: number; minDist: number }> = [];
    turboPads.forEach((pad, i) => {
      const bestT = activeIsOpen ? 0.05 + ((i + 0.5) / PAD_COUNT) * 0.9 : (i + 0.5) / PAD_COUNT;
      let chosenX = 0;
      let chosenY = 0;
      let chosenZ = 0;
      let chosenTanX = 0;
      let chosenTanZ = 1;
      for (let step = 0; step < 36; step++) {
        const offsetT = step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * 0.009;
        const tryT = clampT(bestT + offsetT);
        if (isTInGap(tryT)) continue;
        const p = curve.getPointAt(tryT);
        const tg = curve.getTangentAt(tryT);
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        if (
          isFarFrom(p.x, p.z, rampExclusion) &&
          isFarFrom(p.x, p.z, startExclusion) &&
          isFarFrom(p.x, p.z, placedPads)
        ) {
          chosenX = p.x;
          chosenY = p.y;
          chosenZ = p.z;
          chosenTanX = tg.x / hl;
          chosenTanZ = tg.z / hl;
          break;
        }
      }
      if (chosenX === 0 && chosenZ === 0) {
        const safeT = getSafePostGapT(bestT);
        const p = curve.getPointAt(clampT(safeT));
        const tg = curve.getTangentAt(clampT(safeT));
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        chosenX = p.x;
        chosenY = p.y;
        chosenZ = p.z;
        chosenTanX = tg.x / hl;
        chosenTanZ = tg.z / hl;
      }
      pad.x = chosenX;
      pad.z = chosenZ;
      placedPads.push({ x: chosenX, z: chosenZ, minDist: 16.0 });
      const g = turboPadGroups[i];
      if (g) {
        g.position.set(chosenX, chosenY + 0.068, chosenZ);
        g.rotation.y = Math.atan2(chosenTanX, chosenTanZ);
      }
    });

    // 2. Place ALL pickups strictly away from ramps, turbo pads, ravine gaps, start line, and each other
    const pickupExclusions: Array<{ x: number; z: number; minDist: number }> = [
      ...jumpRamps.map((r) => ({ x: r.x, z: r.z, minDist: 14.5 })),
      ...turboPads.map((p) => ({ x: p.x, z: p.z, minDist: 12.5 })),
      { x: sPt.x, z: sPt.z, minDist: 12.0 },
    ];
    const placedPickups: Array<{ x: number; z: number; minDist: number }> = [];
    const findSafePickupPos = (prefT: number, laneOffset: number) => {
      for (let step = 0; step < 48; step++) {
        const offsetT = step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * 0.008;
        const tryT = clampT(prefT + offsetT);
        if (isTInGap(tryT)) continue;
        const p = curve.getPointAt(tryT);
        const tg = curve.getTangentAt(tryT);
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        const nx = -tg.z / hl;
        const nz = tg.x / hl;
        const sx = p.x + nx * laneOffset;
        const sz = p.z + nz * laneOffset;
        if (isFarFrom(sx, sz, pickupExclusions) && isFarFrom(sx, sz, placedPickups)) {
          placedPickups.push({ x: sx, z: sz, minDist: 4.8 });
          return { x: sx, y: p.y, z: sz };
        }
      }
      const safeT = clampT(getSafePostGapT(prefT));
      const p = curve.getPointAt(safeT);
      const tg = curve.getTangentAt(safeT);
      const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
      const sx = p.x - (tg.z / hl) * laneOffset;
      const sz = p.z + (tg.x / hl) * laneOffset;
      placedPickups.push({ x: sx, z: sz, minDist: 4.8 });
      return { x: sx, y: p.y, z: sz };
    };

    tomatoPickups.forEach((tp, i) => {
      const pos = findSafePickupPos((i + 0.32) / TOMATO_COUNT, lanes3[i % 3]);
      tp.x = pos.x;
      tp.z = pos.z;
      tp.group.position.set(tp.x, pos.y + 0.08, tp.z);
    });
    const gpPos = findSafePickupPos(0.28, 0);
    giantPurplePickup.x = gpPos.x;
    giantPurplePickup.z = gpPos.z;
    giantPurplePickup.group.position.set(gpPos.x, gpPos.y + 0.08, gpPos.z);
    shieldPickups.forEach((sp, i) => {
      const pos = findSafePickupPos((i + 0.18) / SHIELD_COUNT, i % 2 === 0 ? -5.8 : 5.8);
      sp.x = pos.x;
      sp.z = pos.z;
      sp.group.position.set(sp.x, pos.y + 0.08, sp.z);
    });
    rottenPickups.forEach((rp, i) => {
      const pos = findSafePickupPos((i + 0.58) / ROTTEN_COUNT, i % 2 === 0 ? -3.4 : 3.4);
      rp.x = pos.x;
      rp.z = pos.z;
      rp.group.position.set(rp.x, pos.y + 0.08, rp.z);
    });
    missilePickups.forEach((mp, i) => {
      const pos = findSafePickupPos((i + 0.72) / MISSILE_COUNT, i % 2 === 0 ? 7.4 : -7.4);
      mp.x = pos.x;
      mp.z = pos.z;
      mp.group.position.set(mp.x, pos.y + 0.08, mp.z);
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
    activeIsOpen = isTrackOpen(theme);
    SEGMENTS = activeIsOpen ? 1024 : 560;
    staticFenceGroup.visible = !activeIsOpen;
    const pal = ROAD_PALETTES[theme];
    curve = makeCurveForTheme(theme);

    // Carve chasm/void gaps for special jump tracks!
    if (theme === 'autumn_jump') {
      const ptsCount = TRACK_SHAPES.autumn_jump.length;
      activeGapSpans.push({ startT: 15.05 / ptsCount, endT: 16.05 / ptsCount });
    } else if (theme === 'party_park') {
      // Three voids strictly inside long straightaways: Gap 0 & 2 = Trampoline Ragdoll Vaults; Gap 1 = Jump Ramp over Ball-Pit Void!
      activeGapSpans.push(
        { startT: 0.095, endT: 0.122 },
        { startT: 0.556, endT: 0.576 },
        { startT: 0.785, endT: 0.812 }
      );
    } else if (theme === 'crimson_night') {
      // Dramatic giant mid-track chasm where kart launches at 200% speed & transforms into a motorcycle on landing!
      const motoGap = { startT: 0.484, endT: 0.514 };
      activeGapSpans.push(motoGap);
      activeCrimsonMotoRampGap = motoGap;
    }
    rebuildCurveLut();
    jumpRamps.length = 0;

    // 1. High-Detail Procedural Asphalt Surface (1024px + bump + roughness maps!)
    const roadGeo = dtg(buildRoadGeoFromCurve(curve, theme, activeIsOpen));
    const roadTex = dtt(createDetailedRoadTexture(theme, maxAnisotropy));
    roadTex.repeat.set(1, theme === 'crimson_night' ? 320 : activeIsOpen ? 160 : 48);
    activeRoadTex = roadTex;
    const roadMat = dtm(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughnessMap: theme === 'lava_fire' ? undefined : sharedRoughTex,
        bumpMap: sharedBumpTex,
        bumpScale:
          theme === 'sky'
            ? 0.025
            : theme === 'jelly'
              ? 0.032
              : theme === 'lava_fire'
                ? 0.14
                : theme === 'crimson_night'
                  ? 0.048
                  : 0.055,
        emissive: theme === 'lava_fire' ? 0xff4500 : theme === 'crimson_night' ? 0x3b0511 : 0x000000,
        emissiveMap: theme === 'lava_fire' ? roadTex : undefined,
        emissiveIntensity: theme === 'lava_fire' ? 0.95 : theme === 'crimson_night' ? 0.24 : 0,
        roughness:
          theme === 'jelly'
            ? 0.36
            : theme === 'crimson_night'
              ? 0.44
              : theme === 'lava_fire'
                ? 0.48
                : theme === 'snow_recta'
                  ? 0.76
                  : theme === 'party_park'
                    ? 0.72
                    : theme === 'ocean'
                      ? 0.62
                      : theme === 'sky'
                        ? 0.94
                        : theme === 'dessert'
                          ? 0.72
                          : 0.86,
        metalness:
          theme === 'crimson_night'
            ? 0.22
            : theme === 'jelly'
              ? 0.14
              : theme === 'ocean'
                ? 0.1
                : theme === 'volcano'
                  ? 0.08
                  : 0.03,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    activeRoadMat = roadMat;
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    themeGroup.add(roadMesh);

    // 2. 3D Vertex-Colored Rumble Kerbs on BOTH inner & outer edges (shared non-folding ribbon!)
    const kerbLeftGeo = dtg(buildKerbGeo(curve, -1, theme, activeIsOpen));
    const kerbRightGeo = dtg(buildKerbGeo(curve, 1, theme, activeIsOpen));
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

    // 2b. 6 Composite Themed 3D Jump Ramps placed FIRST so turbo pads & pickups NEVER overlap them
    const rampW = 8.4;
    const rampLen = 6.2;
    const rampH = 1.48;
    const slopeAng = -Math.atan2(rampH, rampLen);
    const baseRampGeo = dtg(makeJumpRampGeometry(rampW, rampLen, rampH));
    const railBoxGeo = dtg(new THREE.BoxGeometry(0.45, 0.42, rampLen + 0.1));
    const chevGeo = dtg(new THREE.BoxGeometry(3.4, 0.09, 0.68));

    // Shared per-theme ramp materials built once outside loop
    const volcanoLavaMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0xff4d12,
        emissive: 0xff3b00,
        emissiveIntensity: 1.05,
        roughness: 0.34,
      })
    );
    const volcanoObsidianMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1c1414, roughness: 0.85 }));
    const volcanoGlowStreakMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffae00, emissiveIntensity: 1.35, roughness: 0.2 })
    );

    const oceanScaleMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x10a3b8, emissive: 0x064e5e, emissiveIntensity: 0.45, roughness: 0.28, metalness: 0.35 })
    );
    const oceanFinMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0xff6b9d, emissive: 0x9c1b4c, emissiveIntensity: 0.45, roughness: 0.35, side: THREE.DoubleSide })
    );
    const oceanAquaTrimMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x7ef9ff, emissive: 0x19d3e6, emissiveIntensity: 0.7, roughness: 0.22 })
    );

    const cakeSpongeMat = dtm(new THREE.MeshStandardMaterial({ color: 0xf4c271, roughness: 0.78 }));
    const cakeCreamMat = dtm(new THREE.MeshStandardMaterial({ color: 0xff7da8, roughness: 0.45 }));
    const cakeIcingMat = dtm(new THREE.MeshStandardMaterial({ color: 0xfff8f2, roughness: 0.28 }));
    const cakeCherryMat = dtm(new THREE.MeshStandardMaterial({ color: 0xd91636, roughness: 0.18, metalness: 0.12 }));

    const tombStoneMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5c6662, roughness: 0.92 }));
    const tombMossMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x39b864, emissive: 0x185c2f, emissiveIntensity: 0.55, roughness: 0.75 })
    );
    const boneMat = dtm(new THREE.MeshStandardMaterial({ color: 0xf2ecd9, roughness: 0.62 }));

    const cloudRampMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdceeff, emissiveIntensity: 0.28, roughness: 0.94 })
    );
    const cloudGoldMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xffbf2e, emissiveIntensity: 0.55, roughness: 0.35 })
    );
    const jellyRampMat = dtm(
      new THREE.MeshPhysicalMaterial({
        color: 0xc026d3,
        emissive: 0x6b21a8,
        emissiveIntensity: 0.52,
        roughness: 0.12,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.84,
      })
    );
    const jellyAccentMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0xf5d0fe,
        emissive: 0xe879f9,
        emissiveIntensity: 0.72,
        roughness: 0.14,
      })
    );
    const jellySyrupMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0xec4899,
        emissive: 0x9d174d,
        emissiveIntensity: 0.38,
        roughness: 0.16,
      })
    );

    const finGeo = dtg(new THREE.ConeGeometry(2.6, 2.8, 4));
    const cakeLayerGeo = dtg(new THREE.BoxGeometry(rampW + 0.08, 0.22, rampLen * 0.75));
    const sprinkleGeo = dtg(new THREE.BoxGeometry(0.45, 0.12, 0.16));
    const cherryGeo = dtg(new THREE.SphereGeometry(0.55, 10, 10));
    const boneShaftGeo = dtg(new THREE.CylinderGeometry(0.14, 0.14, 2.4, 7));
    const boneKnobGeo = dtg(new THREE.SphereGeometry(0.24, 7, 7));
    const cloudPuffGeo = dtg(new THREE.SphereGeometry(1.35, 10, 8));
    const sprinkleMats = [
      dtm(new THREE.MeshStandardMaterial({ color: 0xff3b6b, roughness: 0.3 })),
      dtm(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })),
      dtm(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3 })),
      dtm(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.3 })),
    ];

    const snowRockMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
    );
    const snowCapMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0xcce6ff, emissiveIntensity: 0.12, roughness: 0.65 })
    );
    const lavaBubbleMat = dtm(
      new THREE.MeshStandardMaterial({
        color: 0xff5a00,
        emissive: 0xff2200,
        emissiveIntensity: 1.55,
        roughness: 0.18,
      })
    );
    const lavaBubbleRingMat = dtm(
      new THREE.MeshBasicMaterial({
        color: 0xffb703,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const logBarkMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 })
    );
    const logCutMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0xc89b6e, roughness: 0.78 })
    );
    const logMossMat = dtm(
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 })
    );
    const bubbleDomeGeo = dtg(new THREE.SphereGeometry(rampW * 0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2));
    const bubbleRingGeo = dtg(new THREE.RingGeometry(rampW * 0.36, rampW * 0.5, 18));
    const snowBoulderGeo = dtg(new THREE.DodecahedronGeometry(0.95, 0));
    const logTrunkGeo = dtg(new THREE.CylinderGeometry(0.55, 0.65, 5.2, 10));
    const logCapGeo = dtg(new THREE.CircleGeometry(0.55, 10));
    const logMossStripGeo = dtg(new THREE.BoxGeometry(0.32, 0.14, 4.4));

    const rampCount = RAMP_SLOTS.length;
    for (let ri = 0; ri < rampCount; ri++) {
      const rt = activeIsOpen ? 0.07 + (ri / Math.max(1, rampCount - 1)) * 0.85 : RAMP_SLOTS[ri];
      if (isTInGap(rt) || isNearAnyGapEdge(rt, 0.04)) {
        continue;
      }
      const rp = curve.getPointAt(rt);
      const rtgRaw = curve.getTangentAt(rt);
      const rHl = Math.max(0.001, Math.hypot(rtgRaw.x, rtgRaw.z));
      const rtgX = rtgRaw.x / rHl;
      const rtgZ = rtgRaw.z / rHl;
      const ryaw = Math.atan2(rtgX, rtgZ);
      const laneOff = ri % 2 === 0 ? -3.2 : 3.2;
      const rx = rp.x - rtgZ * laneOff;
      const rz = rp.z + rtgX * laneOff;
      const rPitch = Math.atan2(rtgRaw.y, rHl);

      const rBank = activeIsOpen ? computeBankAt(curve, rt, theme, true) : 0;
      const rSurfY = rp.y + 0.06 + (activeIsOpen ? laneOff * Math.sin(rBank) : 0);

      const rGroup = new THREE.Group();
      rGroup.position.set(rx, rSurfY, rz);
      rGroup.rotation.order = 'YXZ';
      rGroup.rotation.y = ryaw;
      if (activeIsOpen) {
        rGroup.rotation.x = -rPitch;
        rGroup.rotation.z = -rBank;
      }

      if (theme === 'volcano') {
        const wedge = new THREE.Mesh(baseRampGeo, volcanoLavaMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        addDarkEdges(wedge);
        rGroup.add(wedge);
        [-rampW / 2 + 0.22, rampW / 2 - 0.22].forEach((sx) => {
          const rim = new THREE.Mesh(railBoxGeo, volcanoObsidianMat);
          rim.position.set(sx, rampH * 0.5 + 0.14, 0);
          rim.rotation.x = slopeAng;
          rGroup.add(rim);
        });
        [-1.4, 0.2, 1.8].forEach((sz) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const streak = new THREE.Mesh(chevGeo, volcanoGlowStreakMat);
          streak.position.set(0, yOnSlope + 0.06, sz);
          streak.rotation.x = slopeAng;
          rGroup.add(streak);
        });
      } else if (theme === 'ocean') {
        const wedge = new THREE.Mesh(baseRampGeo, oceanScaleMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        rGroup.add(wedge);
        [-rampW / 2 + 0.22, rampW / 2 - 0.22].forEach((sx) => {
          const trim = new THREE.Mesh(railBoxGeo, oceanAquaTrimMat);
          trim.position.set(sx, rampH * 0.5 + 0.14, 0);
          trim.rotation.x = slopeAng;
          rGroup.add(trim);
        });
        // Flared mermaid-tail caudal fins at the crest!
        [-2.35, 2.35].forEach((fx, fi) => {
          const fin = new THREE.Mesh(finGeo, oceanFinMat);
          fin.scale.set(1.05, 0.9, 0.22);
          fin.position.set(fx, rampH + 0.45, rampLen / 2 - 0.2);
          fin.rotation.z = fi === 0 ? 0.62 : -0.62;
          fin.rotation.x = -0.35;
          rGroup.add(fin);
        });
        [-1.4, 0.2, 1.8].forEach((sz) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const band = new THREE.Mesh(chevGeo, oceanAquaTrimMat);
          band.position.set(0, yOnSlope + 0.06, sz);
          band.rotation.x = slopeAng;
          rGroup.add(band);
        });
      } else if (theme === 'dessert') {
        const wedge = new THREE.Mesh(baseRampGeo, cakeSpongeMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        addDarkEdges(wedge);
        rGroup.add(wedge);
        // Strawberry cream filling band
        const filling = new THREE.Mesh(cakeLayerGeo, cakeCreamMat);
        filling.position.set(0, rampH * 0.34, rampLen * 0.12);
        rGroup.add(filling);
        // White icing slope rails & top stripes
        [-rampW / 2 + 0.22, rampW / 2 - 0.22].forEach((sx) => {
          const frost = new THREE.Mesh(railBoxGeo, cakeIcingMat);
          frost.position.set(sx, rampH * 0.5 + 0.14, 0);
          frost.rotation.x = slopeAng;
          rGroup.add(frost);
        });
        [-1.2, 0.4, 1.9].forEach((sz, si) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const icing = new THREE.Mesh(chevGeo, cakeIcingMat);
          icing.position.set(0, yOnSlope + 0.06, sz);
          icing.rotation.x = slopeAng;
          rGroup.add(icing);
          for (let sp = 0; sp < 4; sp++) {
            const spr = new THREE.Mesh(sprinkleGeo, sprinkleMats[(sp + si) % sprinkleMats.length]);
            spr.position.set(-2.4 + sp * 1.6, yOnSlope + 0.12, sz + ((sp % 2) * 0.3 - 0.15));
            spr.rotation.set(slopeAng, sp * 0.8, 0);
            rGroup.add(spr);
          }
        });
        // Glossy red cherries on top crest corners
        [-3.1, 3.1].forEach((cxOff) => {
          const cherry = new THREE.Mesh(cherryGeo, cakeCherryMat);
          cherry.position.set(cxOff, rampH + 0.48, rampLen / 2 - 0.5);
          rGroup.add(cherry);
        });
      } else if (theme === 'cemetery') {
        const wedge = new THREE.Mesh(baseRampGeo, tombStoneMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        addDarkEdges(wedge);
        rGroup.add(wedge);
        [-rampW / 2 + 0.22, rampW / 2 - 0.22].forEach((sx) => {
          const mossRail = new THREE.Mesh(railBoxGeo, tombMossMat);
          mossRail.position.set(sx, rampH * 0.5 + 0.14, 0);
          mossRail.rotation.x = slopeAng;
          rGroup.add(mossRail);
        });
        // Crossed bones on top face of the tomb ramp
        [-0.78, 0.78].forEach((ang) => {
          const bone = new THREE.Mesh(boneShaftGeo, boneMat);
          bone.position.set(0, rampH * 0.65 + 0.12, 0.8);
          bone.rotation.set(slopeAng, 0, Math.PI / 2 + ang);
          const k1 = new THREE.Mesh(boneKnobGeo, boneMat);
          k1.position.set(0, 1.15, 0);
          const k2 = new THREE.Mesh(boneKnobGeo, boneMat);
          k2.position.set(0, -1.15, 0);
          bone.add(k1, k2);
          rGroup.add(bone);
        });
        // Mossy glow chevrons
        [-1.6, 2.0].forEach((sz) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const moss = new THREE.Mesh(chevGeo, tombMossMat);
          moss.position.set(0, yOnSlope + 0.06, sz);
          moss.rotation.x = slopeAng;
          rGroup.add(moss);
        });
      } else if (theme === 'jelly') {
        // Glossy translucent purple jelly wedge ramp with melting syrup drips!
        const wedge = new THREE.Mesh(baseRampGeo, jellyRampMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        rGroup.add(wedge);
        animatedJellies.push({ obj: wedge, baseSX: 1, baseSY: 1, baseSZ: 1, speed: 3.1, phase: ri * 0.9 });
        [-rampW / 2 + 0.22, rampW / 2 - 0.22].forEach((sx) => {
          const trim = new THREE.Mesh(railBoxGeo, jellyAccentMat);
          trim.position.set(sx, rampH * 0.5 + 0.12, 0);
          trim.rotation.x = slopeAng;
          rGroup.add(trim);
          // Melting jelly drips hanging along sides of the ramp
          for (let dz = -1.6; dz <= 2.4; dz += 1.35) {
            const hAtZ = ((dz + rampLen / 2) / rampLen) * rampH;
            const drip = new THREE.Mesh(cherryGeo, jellySyrupMat);
            drip.scale.set(0.45, 0.95 + ((ri + dz) % 2) * 0.35, 0.45);
            drip.position.set(sx * 1.07, Math.max(0.28, hAtZ * 0.55), dz);
            rGroup.add(drip);
          }
        });
        [-1.4, 0.2, 1.8].forEach((sz) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const stripe = new THREE.Mesh(chevGeo, jellyAccentMat);
          stripe.position.set(0, yOnSlope + 0.06, sz);
          stripe.rotation.x = slopeAng;
          rGroup.add(stripe);
        });
        // Glossy jelly puddle base around crest
        const basePool = new THREE.Mesh(dtg(new THREE.CylinderGeometry(rampW * 0.58, rampW * 0.64, 0.09, 14)), jellySyrupMat);
        basePool.position.set(0, 0.04, 1.6);
        rGroup.add(basePool);
      } else if (theme === 'snow_recta') {
        // Snowy Alpine Rock Ramp with bright frosted crest!
        const wedge = new THREE.Mesh(baseRampGeo, snowRockMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        addDarkEdges(wedge);
        rGroup.add(wedge);
        [-rampW / 2 + 0.28, rampW / 2 - 0.28].forEach((sx) => {
          const rockEdge = new THREE.Mesh(railBoxGeo, snowRockMat);
          rockEdge.position.set(sx, rampH * 0.5 + 0.14, 0);
          rockEdge.rotation.x = slopeAng;
          rGroup.add(rockEdge);
          for (let bz = -1.8; bz <= 1.8; bz += 1.8) {
            const b = new THREE.Mesh(snowBoulderGeo, snowRockMat);
            b.scale.set(0.6, 0.45, 0.7);
            b.position.set(sx * 1.08, 0.35 + ((bz + 2) / 4) * rampH * 0.6, bz);
            rGroup.add(b);
          }
        });
        [-1.3, 0.3, 1.9].forEach((sz) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const cap = new THREE.Mesh(chevGeo, snowCapMat);
          cap.position.set(0, yOnSlope + 0.08, sz);
          cap.rotation.x = slopeAng;
          rGroup.add(cap);
        });
        const snowTop = new THREE.Mesh(dtg(new THREE.BoxGeometry(rampW + 0.16, 0.18, 1.35)), snowCapMat);
        snowTop.position.set(0, rampH - 0.04, rampLen / 2 - 0.65);
        rGroup.add(snowTop);
      } else if (theme === 'lava_fire') {
        // Dynamic inflating molten lava bubble dome! Height & launch power pulse over time.
        const bubble = new THREE.Mesh(bubbleDomeGeo, lavaBubbleMat);
        bubble.scale.set(1.0, 0.65, 1.05);
        bubble.position.set(0, 0.02, 0);
        const glowRing = new THREE.Mesh(bubbleRingGeo, lavaBubbleRingMat);
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.set(0, 0.06, 0);
        rGroup.add(bubble, glowRing);
        themeGroup.add(rGroup);
        const bSpec: JumpRampSpec = {
          x: rx,
          z: rz,
          yaw: ryaw,
          width: rampW * 0.92,
          length: rampW * 0.92,
          height: 3.1,
          baseY: rp.y,
          isBubble: true,
          phase: ri * 1.15,
          dynamicScaleY: 0.65,
          bubbleMesh: bubble,
        };
        jumpRamps.push(bSpec);
        animatedLavaBubbles.push({
          ramp: bSpec,
          mesh: bubble,
          glowRing,
          phase: ri * 1.15,
          speed: 0.95 + (ri % 3) * 0.22,
        });
        continue;
      } else if (theme === 'autumn_jump') {
        // Steep ~60° Fallen Tree Log Ramp for soaring autumn leaps!
        const logGroup = new THREE.Group();
        const logTilt = -0.95; // ~55-60 deg dramatic angle
        for (let li = -2; li <= 2; li++) {
          const lxOff = li * 1.08;
          const trunk = new THREE.Mesh(logTrunkGeo, logBarkMat);
          trunk.rotation.x = Math.PI / 2 + logTilt;
          trunk.position.set(lxOff, 1.65, 0.15);
          trunk.castShadow = true;
          trunk.receiveShadow = true;
          const cutTop = new THREE.Mesh(logCapGeo, logCutMat);
          cutTop.position.set(0, 2.61, 0);
          cutTop.rotation.x = -Math.PI / 2;
          trunk.add(cutTop);
          const cutBot = new THREE.Mesh(logCapGeo, logCutMat);
          cutBot.position.set(0, -2.61, 0);
          cutBot.rotation.x = Math.PI / 2;
          trunk.add(cutBot);
          if (li % 2 === 0) {
            const moss = new THREE.Mesh(logMossStripGeo, logMossMat);
            moss.position.set(0, 0.56, 0);
            moss.rotation.x = Math.PI / 2;
            trunk.add(moss);
          }
          logGroup.add(trunk);
        }
        // Stubby side branch accents
        [-2.75, 2.75].forEach((bx) => {
          const stub = new THREE.Mesh(dtg(new THREE.CylinderGeometry(0.22, 0.34, 1.6, 7)), logBarkMat);
          stub.position.set(bx, 1.85, 0.85);
          stub.rotation.z = bx > 0 ? -0.9 : 0.9;
          logGroup.add(stub);
        });
        rGroup.add(logGroup);
        themeGroup.add(rGroup);
        jumpRamps.push({
          x: rx,
          z: rz,
          yaw: ryaw,
          width: rampW * 0.86,
          length: 4.5,
          height: 3.45,
          baseY: rp.y,
          isLog: true,
        });
        continue;
      } else if (theme === 'party_park') {
        // Festive rainbow play-park wedge ramp with neon party stripes!
        const wedge = new THREE.Mesh(baseRampGeo, cakeCherryMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        rGroup.add(wedge);
        [-rampW / 2 + 0.25, rampW / 2 - 0.25].forEach((sx) => {
          const trim = new THREE.Mesh(railBoxGeo, cloudGoldMat);
          trim.position.set(sx, rampH * 0.5 + 0.14, 0);
          trim.rotation.x = slopeAng;
          rGroup.add(trim);
        });
        [-1.4, 0.2, 1.8].forEach((sz, si) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const stripe = new THREE.Mesh(chevGeo, sprinkleMats[(ri + si) % sprinkleMats.length]);
          stripe.position.set(0, yOnSlope + 0.08, sz);
          stripe.rotation.x = slopeAng;
          rGroup.add(stripe);
        });
      } else {
        // Sky: Fluffy sculpted cloud ramp with golden sunlit wing rails
        const wedge = new THREE.Mesh(baseRampGeo, cloudRampMat);
        wedge.receiveShadow = true;
        wedge.castShadow = true;
        rGroup.add(wedge);
        [-rampW / 2 + 0.22, rampW / 2 - 0.22].forEach((sx) => {
          const goldRail = new THREE.Mesh(railBoxGeo, cloudGoldMat);
          goldRail.position.set(sx, rampH * 0.5 + 0.12, 0);
          goldRail.rotation.x = slopeAng;
          rGroup.add(goldRail);
          for (let pz = -2.2; pz <= 2.4; pz += 1.55) {
            const py = ((pz + rampLen / 2) / rampLen) * rampH;
            const puff = new THREE.Mesh(cloudPuffGeo, cloudRampMat);
            puff.scale.set(0.72, 0.52, 0.72);
            puff.position.set(sx * 1.06, py + 0.15, pz);
            rGroup.add(puff);
          }
        });
        [-1.4, 0.2, 1.8].forEach((sz) => {
          const yOnSlope = ((sz + rampLen / 2) / rampLen) * rampH;
          const stripe = new THREE.Mesh(chevGeo, cloudGoldMat);
          stripe.position.set(0, yOnSlope + 0.06, sz);
          stripe.rotation.x = slopeAng;
          rGroup.add(stripe);
        });
      }

      themeGroup.add(rGroup);
      jumpRamps.push({ x: rx, z: rz, yaw: ryaw, width: rampW, length: rampLen, height: rampH, baseY: rp.y });
    }

    // Add dedicated Gap Ramp ("Rampa con vacío") centered on the edge before Gap 2 of Parque de Fiestas!
    if (theme === 'party_park' && activeGapSpans.length >= 2) {
      const gap2 = activeGapSpans[1];
      const rt = gap2.startT - 0.004;
      const rp = curve.getPointAt(rt);
      const rtgRaw = curve.getTangentAt(rt);
      const rHl = Math.max(0.001, Math.hypot(rtgRaw.x, rtgRaw.z));
      const ryaw = Math.atan2(rtgRaw.x / rHl, rtgRaw.z / rHl);
      const rPitch = Math.atan2(rtgRaw.y, rHl);
      const rBank = computeBankAt(curve, rt, theme, true);
      const gapRampW = trackWidth * 0.86;
      const gapRampLen = 9.0;
      const gapRampH = 2.6;
      const gGeo = dtg(makeJumpRampGeometry(gapRampW, gapRampLen, gapRampH));
      const gMesh = new THREE.Mesh(
        gGeo,
        dtm(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.35, roughness: 0.35 }))
      );
      const gGroup = new THREE.Group();
      gGroup.position.set(rp.x, rp.y, rp.z);
      gGroup.rotation.order = 'YXZ';
      gGroup.rotation.set(-rPitch, ryaw, -rBank);
      gGroup.add(gMesh);
      const lipStrip = new THREE.Mesh(
        dtg(new THREE.BoxGeometry(gapRampW, 0.25, 1.1)),
        cloudGoldMat
      );
      lipStrip.position.set(0, gapRampH - 0.05, gapRampLen * 0.5 - 0.55);
      gGroup.add(lipStrip);
      themeGroup.add(gGroup);
      jumpRamps.push({
        x: rp.x,
        z: rp.z,
        yaw: ryaw,
        width: gapRampW,
        length: gapRampLen,
        height: gapRampH,
        baseY: rp.y,
        isLog: true,
      });
    }

    // Add GIANT mid-track launch ramp for crimson_night (200% flying boost & kart -> motorcycle swap on landing!)
    if (theme === 'crimson_night' && activeGapSpans.length >= 1) {
      const mGap = activeGapSpans[0];
      const rt = mGap.startT - 0.0046;
      const rp = curve.getPointAt(rt);
      const rtgRaw = curve.getTangentAt(rt);
      const rHl = Math.max(0.001, Math.hypot(rtgRaw.x, rtgRaw.z));
      const ryaw = Math.atan2(rtgRaw.x / rHl, rtgRaw.z / rHl);
      const rPitch = Math.atan2(rtgRaw.y, rHl);
      const gRampW = trackWidth * 0.92;
      const gRampLen = 19.0;
      const gRampH = 5.6;
      const gGeo = dtg(makeJumpRampGeometry(gRampW, gRampLen, gRampH));
      const gMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0xdc143c,
          emissive: 0x990b28,
          emissiveIntensity: 0.48,
          roughness: 0.28,
          metalness: 0.3,
        })
      );
      const gGroup = new THREE.Group();
      gGroup.position.set(rp.x, rp.y, rp.z);
      gGroup.rotation.order = 'YXZ';
      gGroup.rotation.set(-rPitch, ryaw, 0);
      const gMesh = new THREE.Mesh(gGeo, gMat);
      gGroup.add(gMesh);

      const neonWhiteMat = dtm(new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const neonGoldMat = dtm(new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      [-gRampW * 0.48, gRampW * 0.48].forEach((sx) => {
        const sideRail = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.45, 0.55, gRampLen)), neonWhiteMat);
        sideRail.position.set(sx, gRampH * 0.5, 0);
        sideRail.rotation.x = -Math.atan2(gRampH, gRampLen);
        gGroup.add(sideRail);
      });
      for (let ci = 0; ci < 4; ci++) {
        const cz0 = -gRampLen * 0.34 + ci * 4.4;
        const cy0 = ((cz0 + gRampLen * 0.5) / gRampLen) * gRampH;
        const strip = new THREE.Mesh(dtg(new THREE.BoxGeometry(gRampW * 0.72, 0.14, 0.9)), ci % 2 === 0 ? neonGoldMat : neonWhiteMat);
        strip.position.set(0, cy0 + 0.1, cz0);
        strip.rotation.x = -Math.atan2(gRampH, gRampLen);
        gGroup.add(strip);
      }
      themeGroup.add(gGroup);

      // Glowing landing pad beacon across the giant chasm
      const pLand = curve.getPointAt(mGap.endT + 0.004);
      const landBeacon = new THREE.Mesh(
        dtg(new THREE.RingGeometry(6.5, 8.8, 24)),
        dtm(new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }))
      );
      landBeacon.rotation.x = -Math.PI / 2;
      landBeacon.position.set(pLand.x, pLand.y + 0.16, pLand.z);
      themeGroup.add(landBeacon);

      jumpRamps.push({
        x: rp.x,
        z: rp.z,
        yaw: ryaw,
        width: gRampW,
        length: gRampLen,
        height: gRampH,
        baseY: rp.y,
        isMotoSwapRamp: true,
      });
    }

    // Place turbo pads & ALL pickups strictly away from ramps and each other!
    repositionTrackItemsForCurve();

    // 3. Infield Ground (sculpted valley / chasm for special tracks!)
    const infieldColorMap: Record<KartTrackTheme, number> = {
      volcano: 0x3b1715,
      ocean: 0x0f566b,
      dessert: 0xfff0f5,
      cemetery: 0x1a3322,
      sky: 0xbde0ff,
      jelly: 0x4c1d95,
      snow_recta: 0xe6f2ff,
      lava_fire: 0x260906,
      autumn_jump: 0x5c6b2f,
      party_park: 0x5ac96f,
      crimson_night: 0x0e0518,
    };
    if (theme === 'snow_recta' || theme === 'party_park' || theme === 'crimson_night') {
      // Vast valley beneath the entire downhill run
      const valleyGeo = dtg(new THREE.PlaneGeometry(4600, 2000));
      const valleyMat = dtm(new THREE.MeshStandardMaterial({ color: infieldColorMap[theme], roughness: 0.92 }));
      const valley = new THREE.Mesh(valleyGeo, valleyMat);
      valley.rotation.x = -Math.PI / 2;
      valley.position.set(0, -68, 0);
      valley.receiveShadow = true;
      themeGroup.add(valley);
    } else if (theme === 'autumn_jump' && activeGapSpans.length > 0) {
      // Subdivided terrain with a DEEP RAVINE CHASM carved between the cannon launch and landing!
      const pGapA = curve.getPointAt(activeGapSpans[0].startT);
      const pGapB = curve.getPointAt(activeGapSpans[0].endT);
      const gMidX = (pGapA.x + pGapB.x) * 0.5;
      const gMidZ = (pGapA.z + pGapB.z) * 0.5;
      const gDx = pGapB.x - pGapA.x;
      const gDz = pGapB.z - pGapA.z;
      const gLen = Math.max(1, Math.hypot(gDx, gDz));
      const gNx = -gDz / gLen;
      const gNz = gDx / gLen;

      const chasmGeo = dtg(new THREE.PlaneGeometry(364, 236, 72, 48));
      const posAttr = chasmGeo.attributes.position as THREE.BufferAttribute;
      const colArr = new Float32Array(posAttr.count * 3);
      const grassCol = new THREE.Color(0x63732c);
      const dirtCol = new THREE.Color(0x6b4a2b);
      const slateCol = new THREE.Color(0x2a2f36);
      const tmpC = new THREE.Color();

      for (let vi = 0; vi < posAttr.count; vi++) {
        // PlaneGeometry lies in XY; after rotation.x = -PI/2, worldX = cx + x, worldZ = cz - y
        const vx = posAttr.getX(vi);
        const vy = posAttr.getY(vi);
        const wx = cx + vx;
        const wz = cz - vy;
        const rx = wx - gMidX;
        const rz = wz - gMidZ;
        // Signed dist along jump axis and across canyon length
        const alongJump = (rx * gDx + rz * gDz) / gLen;
        const acrossCanyon = rx * gNx + rz * gNz;
        const canyonHalfWidth = 24;
        const canyonHalfLen = 46;
        let depth = 0;
        if (Math.abs(alongJump) < canyonHalfWidth + 14 && Math.abs(acrossCanyon) < canyonHalfLen + 16) {
          const tW = Math.max(0, 1 - Math.abs(alongJump) / (canyonHalfWidth + 10));
          const tL = Math.max(0, 1 - Math.max(0, Math.abs(acrossCanyon) - canyonHalfLen * 0.55) / (canyonHalfLen * 0.5 + 12));
          const smoothW = Math.min(1, tW * 1.45);
          depth = -58 * smoothW * smoothW * tL;
        }
        posAttr.setZ(vi, depth);
        if (depth < -28) {
          tmpC.copy(slateCol);
        } else if (depth < -4) {
          tmpC.copy(dirtCol).lerp(slateCol, Math.min(1, (-depth - 4) / 24));
        } else {
          tmpC.copy(grassCol);
        }
        colArr[vi * 3] = tmpC.r;
        colArr[vi * 3 + 1] = tmpC.g;
        colArr[vi * 3 + 2] = tmpC.b;
      }
      chasmGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      chasmGeo.computeVertexNormals();
      const chasmMat = dtm(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }));
      const chasmMesh = new THREE.Mesh(chasmGeo, chasmMat);
      chasmMesh.rotation.x = -Math.PI / 2;
      chasmMesh.position.set(cx, 0.01, cz);
      chasmMesh.receiveShadow = true;
      themeGroup.add(chasmMesh);

      // Deep canyon rushing river far below!
      const riverMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.25,
          roughness: 0.16,
          metalness: 0.22,
        })
      );
      const river = new THREE.Mesh(dtg(new THREE.PlaneGeometry(42, 108)), riverMat);
      river.rotation.x = -Math.PI / 2;
      river.rotation.z = Math.atan2(gNx, gNz);
      river.position.set(gMidX, -53.5, gMidZ);
      themeGroup.add(river);
    } else {
      const infieldMat = dtm(
        new THREE.MeshStandardMaterial({
          color: infieldColorMap[theme],
          roughness: theme === 'jelly' ? 0.32 : theme === 'sky' ? 0.94 : theme === 'dessert' ? 0.58 : 0.88,
        })
      );
      const infield = new THREE.Mesh(infieldGeo, infieldMat);
      infield.rotation.x = -Math.PI / 2;
      infield.position.set(cx, 0.012, cz);
      infield.receiveShadow = true;
      themeGroup.add(infield);
    }

    // 4. Grand Wide Finish Arch Banner with overhead starting gantry lights
    const pillarColors: Record<KartTrackTheme, number> = {
      volcano: 0xc92a1d,
      ocean: 0x0e7ca1,
      dessert: 0xe6295c,
      cemetery: 0x264d36,
      sky: 0x3b82d9,
      jelly: 0xa21caf,
      snow_recta: 0x0284c7,
      lava_fire: 0xea580c,
      autumn_jump: 0xb45309,
      party_park: 0xff4fa3,
      crimson_night: 0xbe123c,
    };
    const startArchT = activeIsOpen ? 0.015 : 0;
    const curStartPt = curve.getPointAt(startArchT);
    const curStartTan = curve.getTangentAt(startArchT).normalize();
    const curStartYaw = Math.atan2(curStartTan.x, curStartTan.z);
    const pillarMat = dtm(
      new THREE.MeshStandardMaterial({ color: pillarColors[theme], roughness: 0.45 })
    );
    const postGeo = dtg(new THREE.CylinderGeometry(0.42, 0.52, 7.6, 10));
    const bannerTex = dtt(createThemedBannerTexture(theme, maxAnisotropy));
    const bannerMat = dtm(
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
    );
    const bannerGeo = dtg(new THREE.BoxGeometry(trackWidth + 3.4, 2.2, 0.55));
    const gantryLightMat = dtm(
      new THREE.MeshBasicMaterial({ color: pal.lampGlow, transparent: true, opacity: 0.9 })
    );
    activeGantryLightMat = gantryLightMat;
    const podGeo = dtg(new THREE.SphereGeometry(0.28, 8, 8));

    const buildArchAt = (pt: THREE.Vector3, yaw: number) => {
      const ag = new THREE.Group();
      ag.position.set(pt.x, pt.y, pt.z);
      ag.rotation.y = yaw;
      [-halfW - 1.2, halfW + 1.2].forEach((px) => {
        const post = new THREE.Mesh(postGeo, pillarMat);
        post.position.set(px, 3.8, 0);
        post.castShadow = true;
        ag.add(post);
      });
      const bnr = new THREE.Mesh(bannerGeo, bannerMat);
      bnr.position.set(0, 7.1, 0);
      addDarkEdges(bnr);
      ag.add(bnr);
      for (let lx = -7.5; lx <= 7.5; lx += 3.75) {
        const pod = new THREE.Mesh(podGeo, gantryLightMat);
        pod.position.set(lx, 5.85, 0.3);
        ag.add(pod);
      }
      themeGroup.add(ag);
    };
    buildArchAt(curStartPt, curStartYaw);
    if (activeIsOpen) {
      const endPt = curve.getPointAt(0.985);
      const endTan = curve.getTangentAt(0.985).normalize();
      buildArchAt(endPt, Math.atan2(endTan.x, endTan.z));
    }

    // 5. Trackside Composite Street Lamps with VOLUMETRIC LIGHT CONES on ALL 5 tracks!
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
        emissiveIntensity: 1.6,
        roughness: 0.15,
      })
    );
    const haloRgb = new THREE.Color(pal.lampHalo);
    const bakedLampPoolTex = dtt(
      createBakedLightPoolTexture(
        `${Math.round(haloRgb.r * 255)}, ${Math.round(haloRgb.g * 255)}, ${Math.round(haloRgb.b * 255)}`,
        2
      )
    );
    const lampHaloMat = dtm(
      new THREE.MeshBasicMaterial({
        map: bakedLampPoolTex,
        color: pal.lampHalo,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      })
    );
    const lampBulbGlowMat = dtm(
      new THREE.MeshBasicMaterial({
        map: bakedLampPoolTex,
        color: pal.lampGlow,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    activeLampGlobeMat = lampGlobeMat;
    activeLampHaloMat = lampHaloMat;
    activeLampBulbGlowMat = lampBulbGlowMat;

    const lampBaseGeo = dtg(new THREE.CylinderGeometry(0.42, 0.52, 0.6, 8));
    const lampShaftGeo = dtg(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8));
    const lampArmGeo = dtg(new THREE.BoxGeometry(0.16, 0.16, 2.3));
    const lampHoodGeo = dtg(new THREE.BoxGeometry(0.55, 0.18, 0.85));
    const lampBulbGeo = dtg(new THREE.BoxGeometry(0.42, 0.12, 0.68));
    const lampPoolGeo = dtg(new THREE.PlaneGeometry(11.8, 11.8));
    const lampGlowPlaneGeo = dtg(new THREE.PlaneGeometry(3.4, 3.4));

    const LAMP_COUNT = theme === 'crimson_night' ? 54 : activeIsOpen ? 30 : 24;
    for (let i = 0; i < LAMP_COUNT; i++) {
      const t = activeIsOpen ? 0.02 + (i / (LAMP_COUNT - 1)) * 0.96 : i / LAMP_COUNT;
      if (isTInGap(t)) continue;
      const p = curve.getPointAt(t);
      const tgRaw = curve.getTangentAt(t);
      const tgHl = Math.max(0.001, Math.hypot(tgRaw.x, tgRaw.z));
      const tgX = tgRaw.x / tgHl;
      const tgZ = tgRaw.z / tgHl;
      const side = i % 2 === 0 ? 1 : -1;
      const nx = -tgZ * side;
      const nz = tgX * side;
      const lx = p.x + nx * (halfW + 2.3);
      const lz = p.z + nz * (halfW + 2.3);

      // Skip if overlapping another track segment
      let tooClose = false;
      for (let k = 0; k < 120; k++) {
        const kt = activeIsOpen ? k / 119 : k / 120;
        const dtDist = Math.abs(kt - t);
        if (dtDist < 0.04 || (!activeIsOpen && dtDist > 0.96)) continue;
        const cp = curve.getPointAt(kt);
        if ((lx - cp.x) ** 2 + (lz - cp.z) ** 2 < (halfW + 1.4) ** 2) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const lamp = new THREE.Group();
      lamp.position.set(lx, p.y, lz);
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

      // Precalculated baked glow halo & ground light-pool decal (ON only at night, zero volumetric cones or PointLights!)
      const bulbGlow = new THREE.Mesh(lampGlowPlaneGeo, lampBulbGlowMat);
      bulbGlow.position.set(0, 6.2, 2.05);
      lampHaloMeshes.push(bulbGlow);

      const pool = new THREE.Mesh(lampPoolGeo, lampHaloMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.095, 2.35);
      lampPoolMeshes.push(pool);

      lamp.add(base, shaft, arm, hood, bulb, bulbGlow, pool);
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
    const SIGN_SAMPLES = activeIsOpen ? 128 : 96;
    for (let i = 0; i < SIGN_SAMPLES; i++) {
      if (activeIsOpen && (i === 0 || i === SIGN_SAMPLES - 1)) continue;
      const t0 = activeIsOpen ? (i - 1) / (SIGN_SAMPLES - 1) : ((i - 1 + SIGN_SAMPLES) % SIGN_SAMPLES) / SIGN_SAMPLES;
      const t1 = activeIsOpen ? i / (SIGN_SAMPLES - 1) : i / SIGN_SAMPLES;
      const t2 = activeIsOpen ? (i + 1) / (SIGN_SAMPLES - 1) : ((i + 1) % SIGN_SAMPLES) / SIGN_SAMPLES;
      if (isTInGap(t1) || isTInGap(t0) || isTInGap(t2)) continue;
      const tg0 = curve.getTangentAt(t0).normalize();
      const tg1Raw = curve.getTangentAt(t1);
      const tg1Hl = Math.max(0.001, Math.hypot(tg1Raw.x, tg1Raw.z));
      const tg1X = tg1Raw.x / tg1Hl;
      const tg1Z = tg1Raw.z / tg1Hl;
      const tg2 = curve.getTangentAt(t2).normalize();
      const crossY = tg0.z * tg2.x - tg0.x * tg2.z;
      const bend = Math.abs(crossY);
      if (bend < 0.16) continue;
      const p = curve.getPointAt(t1);
      const outerSide = crossY > 0 ? 1 : -1;
      const nx = -tg1Z * outerSide;
      const nz = tg1X * outerSide;
      const sx = p.x + nx * (halfW + 2.25);
      const sz = p.z + nz * (halfW + 2.25);

      // Avoid placing barriers overlapping another branch of the circuit
      let overlapsRoad = false;
      for (let k = 0; k < 120; k++) {
        const kt = activeIsOpen ? k / 119 : k / 120;
        const dtDist = Math.abs(kt - t1);
        if (dtDist < 0.05 || (!activeIsOpen && dtDist > 0.95)) continue;
        const cp = curve.getPointAt(kt);
        if ((sx - cp.x) ** 2 + (sz - cp.z) ** 2 < (halfW + 1.5) ** 2) {
          overlapsRoad = true;
          break;
        }
      }
      if (!overlapsRoad) {
        // Double-post chevron turn sign on sharper bends
        if (bend >= 0.21) {
          const sign = new THREE.Group();
          sign.position.set(sx, p.y, sz);
          sign.rotation.y = Math.atan2(-tg1X, -tg1Z);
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
        stack.position.set(p.x + nx * (halfW + 1.65), p.y, p.z + nz * (halfW + 1.65));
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
        apex.position.set(ax, p.y + 0.16, az);
        apex.rotation.y = Math.atan2(tg1X, tg1Z);
        themeGroup.add(apex);
      }
    }

    // 7. Theme-Specific Scenery Props
    const propSpots = collectSafePropSpots(38, 17.2, 30);

    if (theme === 'volcano') {
      const basaltMat = dtm(new THREE.MeshStandardMaterial({ color: 0x241515, roughness: 0.92 }));
      const redRockMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5c1d19, roughness: 0.88 }));
      const lavaPoolMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0xff4500,
          emissive: 0xff2a00,
          emissiveIntensity: 1.2,
          roughness: 0.25,
        })
      );
      const emberMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.88 })
      );
      const coneGeo = dtg(new THREE.ConeGeometry(3.4, 6.8, 7));
      const spireGeo = dtg(new THREE.DodecahedronGeometry(2.1, 0));
      const poolGeo = dtg(new THREE.CircleGeometry(3.8, 12));
      const emberGeo = dtg(new THREE.SphereGeometry(0.28, 6, 6));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 3 === 0) {
          // Mini volcanic cone with glowing magma crater
          const v = new THREE.Mesh(coneGeo, basaltMat);
          v.position.y = 3.2;
          v.scale.set(1.1 + (idx % 2) * 0.35, 1 + (idx % 3) * 0.25, 1.1);
          const crater = new THREE.Mesh(dtg(new THREE.CylinderGeometry(1.1, 0.7, 0.8, 8)), lavaPoolMat);
          crater.position.y = 6.2 * (1 + (idx % 3) * 0.25) - 0.1;
          g.add(v, crater);
          const emb = new THREE.Mesh(emberGeo, emberMat);
          emb.position.set(0, 6.8, 0);
          g.add(emb);
          animatedFloaters.push({ mesh: emb, baseY: 7.1, speed: 2.2 + (idx % 3) * 0.5, phase: idx * 0.7, amp: 1.8 });
        } else if (idx % 3 === 1) {
          // Glowing lava fissure pool ringed with obsidian rocks
          const pool = new THREE.Mesh(poolGeo, lavaPoolMat);
          pool.rotation.x = -Math.PI / 2;
          pool.position.y = 0.08;
          g.add(pool);
          for (let r = 0; r < 3; r++) {
            const rk = new THREE.Mesh(spireGeo, r % 2 === 0 ? basaltMat : redRockMat);
            rk.scale.set(0.65, 0.55 + r * 0.2, 0.65);
            const ang = (r / 3) * Math.PI * 2 + idx;
            rk.position.set(Math.cos(ang) * 3.4, 0.8, Math.sin(ang) * 3.4);
            g.add(rk);
          }
        } else {
          // Jagged basalt rock cluster + rising ember spark
          const b1 = new THREE.Mesh(spireGeo, redRockMat);
          b1.scale.set(1.2, 1.6, 1.0);
          b1.position.y = 1.8;
          const b2 = new THREE.Mesh(spireGeo, basaltMat);
          b2.scale.set(0.8, 0.9, 0.8);
          b2.position.set(2.0, 0.9, 0.9);
          const spark = new THREE.Mesh(emberGeo, emberMat);
          spark.position.set(0.5, 4.2, 0);
          g.add(b1, b2, spark);
          animatedFloaters.push({ mesh: spark, baseY: 4.2, speed: 2.6, phase: idx * 1.1, amp: 1.4 });
        }
        themeGroup.add(g);
      });
    } else if (theme === 'ocean') {
      const coralMats = [
        dtm(new THREE.MeshStandardMaterial({ color: 0xff5e99, emissive: 0x420b24, emissiveIntensity: 0.5, roughness: 0.38 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xffa630, emissive: 0x3b1e00, emissiveIntensity: 0.45, roughness: 0.38 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xa26bff, emissive: 0x260b4f, emissiveIntensity: 0.5, roughness: 0.38 })),
      ];
      const kelpMat = dtm(new THREE.MeshStandardMaterial({ color: 0x16b87c, roughness: 0.65 }));
      const bubbleMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xc2fbff, transparent: true, opacity: 0.6 })
      );
      const fishMats = [
        dtm(new THREE.MeshStandardMaterial({ color: 0xff9f1c, roughness: 0.3 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0x38e8ff, roughness: 0.28 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.3 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.28 })),
      ];
      const branchGeo = dtg(new THREE.CylinderGeometry(0.2, 0.34, 3.0, 8));
      const bubbleGeo = dtg(new THREE.SphereGeometry(0.42, 10, 8));
      const fishBodyGeo = dtg(new THREE.SphereGeometry(0.65, 9, 8));
      const fishTailGeo = dtg(new THREE.ConeGeometry(0.48, 0.9, 4));
      const fishFinGeo = dtg(new THREE.BoxGeometry(0.08, 0.42, 0.55));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 3 === 0) {
          const cMat = coralMats[idx % coralMats.length];
          [-0.55, 0, 0.55].forEach((bx, bi) => {
            const br = new THREE.Mesh(branchGeo, cMat);
            br.position.set(bx, 1.4 + bi * 0.25, 0);
            br.rotation.z = bx * 0.55;
            g.add(br);
          });
        } else {
          const kelp = new THREE.Mesh(branchGeo, kelpMat);
          kelp.scale.set(0.85, 1.7, 0.85);
          kelp.position.y = 2.2;
          const bub1 = new THREE.Mesh(bubbleGeo, bubbleMat);
          bub1.position.set(0, 3.2, 0);
          const bub2 = new THREE.Mesh(bubbleGeo, bubbleMat);
          bub2.scale.setScalar(0.62);
          bub2.position.set(0.7, 4.6, 0.4);
          g.add(kelp, bub1, bub2);
          animatedFloaters.push(
            { mesh: bub1, baseY: 3.6, speed: 1.8 + (idx % 4) * 0.3, phase: idx * 0.8, amp: 1.5 },
            { mesh: bub2, baseY: 5.2, speed: 2.3 + (idx % 3) * 0.3, phase: idx * 1.4, amp: 1.6 }
          );
        }
        themeGroup.add(g);
      });

      // Swimming composite fish schools orbiting gracefully above the coral borders
      for (let fi = 0; fi < 16; fi++) {
        const pt = curve.getPointAt(fi / 16);
        const fGroup = new THREE.Group();
        const fMat = fishMats[fi % fishMats.length];
        const body = new THREE.Mesh(fishBodyGeo, fMat);
        body.scale.set(0.7, 0.9, 1.55);
        const dorsal = new THREE.Mesh(fishFinGeo, fMat);
        dorsal.position.set(0, 0.58, -0.1);
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0, -0.95);
        const tail = new THREE.Mesh(fishTailGeo, fMat);
        tail.rotation.x = Math.PI / 2;
        tail.scale.set(0.35, 1.0, 1.05);
        tail.position.z = -0.35;
        tailPivot.add(tail);
        fGroup.add(body, dorsal, tailPivot);
        const baseY = 5.2 + (fi % 4) * 2.2;
        fGroup.position.set(pt.x, baseY, pt.z);
        themeGroup.add(fGroup);
        animatedSwimmers.push({
          group: fGroup,
          tail: tailPivot,
          centerX: pt.x,
          centerZ: pt.z,
          baseY,
          radiusX: 16 + (fi % 3) * 5,
          radiusZ: 14 + (fi % 4) * 4,
          speed: 0.45 + (fi % 3) * 0.14,
          phase: fi * 0.72,
        });
      }
    } else if (theme === 'dessert') {
      const lollipopRedMat = dtm(new THREE.MeshStandardMaterial({ color: 0xe61938, roughness: 0.22 }));
      const whiteMat = dtm(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
      const pinkFrostMat = dtm(new THREE.MeshStandardMaterial({ color: 0xff7fb0, roughness: 0.32 }));
      const spongeMat = dtm(new THREE.MeshStandardMaterial({ color: 0xf4c271, roughness: 0.72 }));
      const sprinkleColors = [
        dtm(new THREE.MeshStandardMaterial({ color: 0xff2b55, roughness: 0.3 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.3 })),
        dtm(new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.3 })),
      ];
      const stickGeo = dtg(new THREE.CylinderGeometry(0.24, 0.24, 6.0, 8));
      const outerDiscGeo = dtg(new THREE.CylinderGeometry(2.35, 2.35, 0.48, 16));
      const midRingGeo = dtg(new THREE.CylinderGeometry(1.55, 1.55, 0.52, 14));
      const innerDotGeo = dtg(new THREE.CylinderGeometry(0.75, 0.75, 0.56, 12));
      const cupBaseGeo = dtg(new THREE.CylinderGeometry(2.0, 1.4, 2.2, 10));
      const cupFrostGeo = dtg(new THREE.SphereGeometry(2.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));
      const sprGeo = dtg(new THREE.BoxGeometry(0.85, 0.24, 0.28));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 3 !== 2) {
          // Giant Red Swirl Lollipop!
          const stick = new THREE.Mesh(stickGeo, whiteMat);
          stick.position.y = 3.0;
          const disc = new THREE.Mesh(outerDiscGeo, lollipopRedMat);
          disc.rotation.x = Math.PI / 2;
          disc.position.y = 6.9;
          const mid = new THREE.Mesh(midRingGeo, whiteMat);
          mid.rotation.x = Math.PI / 2;
          mid.position.y = 6.9;
          const dot = new THREE.Mesh(innerDotGeo, lollipopRedMat);
          dot.rotation.x = Math.PI / 2;
          dot.position.y = 6.9;
          g.add(stick, disc, mid, dot);
        } else {
          // Giant Frosted Cupcake with Cherry
          const base = new THREE.Mesh(cupBaseGeo, spongeMat);
          base.position.y = 1.1;
          const frost = new THREE.Mesh(cupFrostGeo, pinkFrostMat);
          frost.position.y = 2.0;
          const cherry = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.55, 8, 8)), lollipopRedMat);
          cherry.position.y = 4.2;
          g.add(base, frost, cherry);
        }
        // Scatter colorful oversized sprinkles on the sweet ground around every prop
        for (let s = 0; s < 5; s++) {
          const sp = new THREE.Mesh(sprGeo, sprinkleColors[(idx + s) % sprinkleColors.length]);
          const ang = (s / 5) * Math.PI * 2 + idx;
          sp.position.set(Math.cos(ang) * 3.1, 0.14, Math.sin(ang) * 3.1);
          sp.rotation.y = ang * 1.4;
          g.add(sp);
        }
        themeGroup.add(g);
      });
    } else if (theme === 'cemetery') {
      const stoneMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5c6662, roughness: 0.92 }));
      const darkStoneMat = dtm(new THREE.MeshStandardMaterial({ color: 0x3b4240, roughness: 0.94 }));
      const boneMat = dtm(new THREE.MeshStandardMaterial({ color: 0xf2ecd9, roughness: 0.6 }));
      const spiderMat = dtm(new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.45 }));
      const spiderEyeMat = dtm(new THREE.MeshBasicMaterial({ color: 0x45ff82 }));
      const greenSmokeMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0x4dff88, transparent: true, opacity: 0.28, depthWrite: false })
      );
      const graveSlabGeo = dtg(new THREE.BoxGeometry(2.0, 2.8, 0.45));
      const graveArchGeo = dtg(new THREE.CylinderGeometry(1.0, 1.0, 0.45, 10));
      const skullGeo = dtg(new THREE.SphereGeometry(0.52, 8, 8));
      const boneGeo = dtg(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 6));
      const smokeGeo = dtg(new THREE.SphereGeometry(1.15, 8, 8));
      const spiderBodyGeo = dtg(new THREE.SphereGeometry(0.45, 8, 8));
      const spiderLegGeo = dtg(new THREE.BoxGeometry(1.3, 0.08, 0.08));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const kind = idx % 4;
        if (kind === 0 || kind === 1) {
          // Weathered Tombstone + Skull + Bones + drifting Green Smoke
          const slab = new THREE.Mesh(graveSlabGeo, kind === 0 ? stoneMat : darkStoneMat);
          slab.position.y = 1.4;
          const arch = new THREE.Mesh(graveArchGeo, kind === 0 ? stoneMat : darkStoneMat);
          arch.rotation.x = Math.PI / 2;
          arch.position.y = 2.8;
          const skull = new THREE.Mesh(skullGeo, boneMat);
          skull.position.set(0.9, 0.45, 0.75);
          const bone1 = new THREE.Mesh(boneGeo, boneMat);
          bone1.rotation.z = Math.PI / 2;
          bone1.rotation.y = 0.55;
          bone1.position.set(-0.6, 0.15, 1.05);
          const bone2 = new THREE.Mesh(boneGeo, boneMat);
          bone2.rotation.z = Math.PI / 2;
          bone2.rotation.y = -0.55;
          bone2.position.set(-0.6, 0.15, 1.05);
          g.add(slab, arch, skull, bone1, bone2);

          const smoke = new THREE.Mesh(smokeGeo, greenSmokeMat);
          smoke.position.set(0, 0.6, 0.8);
          g.add(smoke);
          animatedSmokePuffs.push({
            mesh: smoke,
            baseX: 0,
            baseY: 0.7,
            baseZ: 0.8,
            speed: 0.45 + (idx % 3) * 0.12,
            phase: idx * 0.9,
            maxRise: 4.5,
            baseScale: 0.9,
          });
        } else if (kind === 2) {
          // Giant composite Spider bobbing above stone pillar
          const post = new THREE.Mesh(dtg(new THREE.CylinderGeometry(0.18, 0.28, 5.2, 7)), darkStoneMat);
          post.position.y = 2.6;
          g.add(post);
          const spGroup = new THREE.Group();
          spGroup.position.set(0, 4.4, 1.2);
          const body = new THREE.Mesh(spiderBodyGeo, spiderMat);
          body.scale.set(1.0, 0.8, 1.25);
          spGroup.add(body);
          [-0.18, 0.18].forEach((ex) => {
            const eye = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.08, 6, 6)), spiderEyeMat);
            eye.position.set(ex, 0.12, 0.5);
            spGroup.add(eye);
          });
          [-0.35, -0.1, 0.15, 0.4].forEach((lz) => {
            const leg = new THREE.Mesh(spiderLegGeo, spiderMat);
            leg.position.set(0, -0.12, lz);
            leg.rotation.y = lz * 0.4;
            spGroup.add(leg);
          });
          g.add(spGroup);
          animatedSpiders.push({ group: spGroup, baseY: 4.0, speed: 1.9 + (idx % 3) * 0.4, phase: idx * 0.7 });
        } else {
          // Skull & Bone pile with eerie green mist
          const s1 = new THREE.Mesh(skullGeo, boneMat);
          s1.position.set(0, 0.52, 0);
          const s2 = new THREE.Mesh(skullGeo, boneMat);
          s2.scale.setScalar(0.82);
          s2.position.set(0.95, 0.42, 0.4);
          const b1 = new THREE.Mesh(boneGeo, boneMat);
          b1.rotation.z = Math.PI / 2;
          b1.position.set(-0.75, 0.14, 0.5);
          g.add(s1, s2, b1);
          const smoke = new THREE.Mesh(smokeGeo, greenSmokeMat);
          smoke.position.set(0, 0.5, 0);
          g.add(smoke);
          animatedSmokePuffs.push({
            mesh: smoke,
            baseX: 0,
            baseY: 0.6,
            baseZ: 0,
            speed: 0.5,
            phase: idx * 1.2,
            maxRise: 3.8,
            baseScale: 0.85,
          });
        }
        themeGroup.add(g);
      });
    } else if (theme === 'sky') {
      const cloudMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe6f2ff, emissiveIntensity: 0.22, roughness: 0.94 })
      );
      const birdMat = dtm(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.5 }));
      const birdBellyMat = dtm(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
      const sunMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xfff08a })
      );
      const sunHaloMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      const puffGeo = dtg(new THREE.SphereGeometry(2.1, 10, 8));
      const birdBodyGeo = dtg(new THREE.ConeGeometry(0.32, 1.3, 6));
      const wingGeo = dtg(new THREE.BoxGeometry(1.5, 0.08, 0.55));

      // Fluffy cloud clusters lining the sky circuit
      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0.5 + (idx % 3) * 1.2, sz);
        g.rotation.y = rot;
        const p1 = new THREE.Mesh(puffGeo, cloudMat);
        p1.scale.set(1.25, 0.72, 1.0);
        const p2 = new THREE.Mesh(puffGeo, cloudMat);
        p2.scale.set(0.95, 0.62, 0.85);
        p2.position.set(2.1, -0.2, 0.4);
        const p3 = new THREE.Mesh(puffGeo, cloudMat);
        p3.scale.set(0.85, 0.58, 0.85);
        p3.position.set(-2.0, -0.25, -0.3);
        g.add(p1, p2, p3);
        themeGroup.add(g);
        animatedFloaters.push({ mesh: g, baseY: g.position.y, speed: 0.65 + (idx % 3) * 0.2, phase: idx * 0.7, amp: 0.7 });
      });

      // Radiant Golden Sun floating above the sky horizon (hides automatically at night!)
      const sunGroup = new THREE.Group();
      sunGroup.position.set(cx + 125, 58, cz - 140);
      const sunDisc = new THREE.Mesh(dtg(new THREE.SphereGeometry(12, 16, 14)), sunMat);
      const sunGlow = new THREE.Mesh(dtg(new THREE.SphereGeometry(19, 16, 14)), sunHaloMat);
      sunGroup.add(sunDisc, sunGlow);
      themeGroup.add(sunGroup);
      activeSkySunGroup = sunGroup;

      // Soaring animated birds with flapping wings overhead!
      for (let bi = 0; bi < 12; bi++) {
        const pt = curve.getPointAt(bi / 12);
        const bGroup = new THREE.Group();
        const body = new THREE.Mesh(birdBodyGeo, bi % 2 === 0 ? birdMat : birdBellyMat);
        body.rotation.x = Math.PI / 2;
        const leftWing = new THREE.Mesh(wingGeo, birdBellyMat);
        leftWing.position.set(-0.78, 0.08, 0);
        const rightWing = new THREE.Mesh(wingGeo, birdBellyMat);
        rightWing.position.set(0.78, 0.08, 0);
        bGroup.add(body, leftWing, rightWing);
        const by = 14 + (bi % 4) * 3.5;
        bGroup.position.set(pt.x, by, pt.z);
        themeGroup.add(bGroup);
        animatedBirds.push({
          group: bGroup,
          leftWing,
          rightWing,
          centerX: pt.x,
          centerZ: pt.z,
          baseY: by,
          radius: 18 + (bi % 3) * 7,
          speed: 0.55 + (bi % 3) * 0.16,
          phase: bi * 0.9,
        });
      }
    } else if (theme === 'jelly') {
      // Composite glossy melting jelly domes, syrup cubes, gummy drops & rising bubbles!
      const grapeJellyMat = dtm(
        new THREE.MeshPhysicalMaterial({
          color: 0xa855f7,
          emissive: 0x581c87,
          emissiveIntensity: 0.42,
          roughness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.86,
        })
      );
      const berryJellyMat = dtm(
        new THREE.MeshPhysicalMaterial({
          color: 0xec4899,
          emissive: 0x831843,
          emissiveIntensity: 0.36,
          roughness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          transparent: true,
          opacity: 0.86,
        })
      );
      const plumJellyMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0xc026d3,
          emissive: 0x701a75,
          emissiveIntensity: 0.38,
          roughness: 0.16,
        })
      );
      const puddleMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x7e22ce,
          emissive: 0x4c1d95,
          emissiveIntensity: 0.28,
          roughness: 0.14,
          metalness: 0.08,
        })
      );
      const bubbleMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xf5d0fe, transparent: true, opacity: 0.65 })
      );
      const domeGeo = dtg(new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2));
      const cubeGeo = dtg(new THREE.BoxGeometry(3.2, 2.8, 3.2));
      const poolGeo = dtg(new THREE.CylinderGeometry(3.6, 4.1, 0.14, 14));
      const dripGeo = dtg(new THREE.SphereGeometry(0.62, 8, 8));
      const bubGeo = dtg(new THREE.SphereGeometry(0.45, 9, 7));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        // Melting syrup puddle beneath every jelly formation
        const pool = new THREE.Mesh(poolGeo, idx % 2 === 0 ? puddleMat : plumJellyMat);
        pool.position.y = 0.07;
        g.add(pool);

        if (idx % 3 === 0) {
          // Giant wobbling grape jelly dome + melting side drips
          const dome = new THREE.Mesh(domeGeo, grapeJellyMat);
          dome.scale.set(1.0 + (idx % 2) * 0.25, 1.15 + (idx % 3) * 0.18, 1.0);
          dome.position.y = 0.12;
          g.add(dome);
          animatedJellies.push({
            obj: dome,
            baseSX: dome.scale.x,
            baseSY: dome.scale.y,
            baseSZ: dome.scale.z,
            speed: 2.3 + (idx % 3) * 0.45,
            phase: idx * 0.7,
          });
          for (let d = 0; d < 4; d++) {
            const ang = (d / 4) * Math.PI * 2 + idx * 0.4;
            const dr = new THREE.Mesh(dripGeo, berryJellyMat);
            dr.scale.set(0.75, 1.2, 0.75);
            dr.position.set(Math.cos(ang) * 2.5, 0.45, Math.sin(ang) * 2.5);
            g.add(dr);
          }
        } else if (idx % 3 === 1) {
          // Translucent melting berry jelly cube tower
          const cube = new THREE.Mesh(cubeGeo, berryJellyMat);
          cube.position.y = 1.45;
          cube.rotation.y = idx * 0.4;
          const topCube = new THREE.Mesh(cubeGeo, grapeJellyMat);
          topCube.scale.setScalar(0.58);
          topCube.position.set(0.25, 3.65, -0.15);
          topCube.rotation.y = -idx * 0.35;
          g.add(cube, topCube);
          animatedJellies.push({
            obj: topCube,
            baseSX: 0.58,
            baseSY: 0.58,
            baseSZ: 0.58,
            speed: 2.8,
            phase: idx * 1.1,
          });
        } else {
          // Bubbling syrup pillar with floating lavender jelly bubbles
          const col = new THREE.Mesh(dtg(new THREE.CylinderGeometry(1.1, 1.8, 4.4, 10)), plumJellyMat);
          col.position.y = 2.2;
          const cap = new THREE.Mesh(domeGeo, berryJellyMat);
          cap.scale.set(0.72, 0.52, 0.72);
          cap.position.y = 4.25;
          const b1 = new THREE.Mesh(bubGeo, bubbleMat);
          b1.position.set(0.9, 5.2, 0.5);
          const b2 = new THREE.Mesh(bubGeo, bubbleMat);
          b2.scale.setScalar(0.68);
          b2.position.set(-0.8, 4.7, -0.6);
          g.add(col, cap, b1, b2);
          animatedFloaters.push(
            { mesh: b1, baseY: 5.4, speed: 1.9 + (idx % 3) * 0.35, phase: idx * 0.6, amp: 1.4 },
            { mesh: b2, baseY: 4.9, speed: 2.4 + (idx % 2) * 0.4, phase: idx * 1.3, amp: 1.6 }
          );
        }
        themeGroup.add(g);
      });
    } else if (theme === 'snow_recta') {
      // Continuous Double-Row Snowy Alpine Mountain Ranges, Trackside Snowdrifts & Frosted Pine Forests!
      const mtStoneMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5f748d, roughness: 0.94 }));
      const snowMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0xf8fbff, emissive: 0xdbeafe, emissiveIntensity: 0.16, roughness: 0.72 })
      );
      const driftMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0xf1f7ff, emissive: 0xcce6ff, emissiveIntensity: 0.12, roughness: 0.8 })
      );
      const trunkMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 }));
      const pineMat = dtm(new THREE.MeshStandardMaterial({ color: 0x165b33, roughness: 0.85 }));

      // Base geometries for fast instanced mountain walls, drifts, and frosted pines
      const mtConeGeo = dtg(new THREE.ConeGeometry(1, 1, 7));
      const mtCapGeo = dtg(new THREE.ConeGeometry(0.56, 0.5, 7));
      const driftGeo = dtg(new THREE.SphereGeometry(1, 9, 7));
      const pineTrunkGeo = dtg(new THREE.CylinderGeometry(0.42, 0.62, 3.4, 6));
      const pineConeGeo = dtg(new THREE.ConeGeometry(3.2, 5.2, 7));
      const pineCapGeo = dtg(new THREE.ConeGeometry(2.35, 2.35, 7));

      const mtMatrices: THREE.Matrix4[] = [];
      const capMatrices: THREE.Matrix4[] = [];
      const driftMatrices: THREE.Matrix4[] = [];
      const trunkMatrices: THREE.Matrix4[] = [];
      const pineLowerMatrices: THREE.Matrix4[] = [];
      const pineUpperMatrices: THREE.Matrix4[] = [];
      const pineCapMatrices: THREE.Matrix4[] = [];

      const pushPeak = (px: number, py: number, pz: number, rad: number, ht: number, rotY: number) => {
        // Bury bottom deeply below py so no peak ever floats on steep downhill slopes!
        _tmpDummy.position.set(px, py + ht * 0.18, pz);
        _tmpDummy.rotation.set(0, rotY, 0);
        _tmpDummy.scale.set(rad, ht, rad * (0.85 + Math.abs(Math.sin(rotY)) * 0.35));
        _tmpDummy.updateMatrix();
        mtMatrices.push(_tmpDummy.matrix.clone());

        _tmpDummy.position.set(px, py + ht * 0.44, pz);
        _tmpDummy.scale.set(rad * 0.98, ht * 0.98, rad * 0.98 * (0.85 + Math.abs(Math.sin(rotY)) * 0.35));
        _tmpDummy.updateMatrix();
        capMatrices.push(_tmpDummy.matrix.clone());
      };

      // Walk the entire 2.9km track placing continuous snowy ridges & drifts on BOTH sides!
      const MT_STEPS = 88;
      for (let i = 0; i <= MT_STEPS; i++) {
        const t = 0.005 + (i / MT_STEPS) * 0.99;
        const p = curve.getPointAt(t);
        const tg = curve.getTangentAt(t);
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        const tx = tg.x / hl;
        const tz = tg.z / hl;
        const nx = -tz;
        const nz = tx;
        const bank = computeBankAt(curve, t, theme, true);

        for (const side of [-1, 1] as const) {
          const seed = Math.sin(i * 12.9898 + side * 78.233) * 43758.5453;
          const rnd = seed - Math.floor(seed);
          const edgeBankY = p.y + Math.sin(bank) * halfW * side;

          // 1. Thick snowdrift banks hugging right outside BOTH edges of the road!
          const driftOff = halfW + 5.8 + rnd * 2.5;
          _tmpDummy.position.set(p.x + nx * side * driftOff, edgeBankY - 1.4, p.z + nz * side * driftOff);
          _tmpDummy.rotation.set(0, Math.atan2(tx, tz), 0);
          _tmpDummy.scale.set(7.5 + rnd * 3.5, 4.6 + rnd * 2.4, 24.0);
          _tmpDummy.updateMatrix();
          driftMatrices.push(_tmpDummy.matrix.clone());

          // 2. Inner soaring snow-capped mountain peaks flanking BOTH sides close to the track!
          const innerOff = halfW + 32 + rnd * 18;
          const innerRad = 28 + rnd * 18;
          const innerHt = 68 + rnd * 46;
          pushPeak(
            p.x + nx * side * innerOff,
            p.y - 16,
            p.z + nz * side * innerOff,
            innerRad,
            innerHt,
            rnd * Math.PI * 2
          );

          // 3. Outer towering alpine backdrop range every other step for majestic depth!
          if (i % 2 === 0) {
            const outerOff = halfW + 84 + rnd * 36;
            const outerRad = 52 + rnd * 32;
            const outerHt = 128 + rnd * 78;
            pushPeak(
              p.x + nx * side * outerOff,
              p.y - 36,
              p.z + nz * side * outerOff,
              outerRad,
              outerHt,
              (rnd + 0.37) * Math.PI * 2
            );
          }

          // 4. Frosted pine tree perched along the snowbank shoulder
          const treeOff = halfW + 13.5 + rnd * 11;
          const txP = p.x + nx * side * treeOff;
          const tzP = p.z + nz * side * treeOff;
          const tyP = edgeBankY - 0.6;
          const tsc = 0.95 + rnd * 0.6;
          _tmpDummy.rotation.set(0, rnd * 6.28, 0);
          _tmpDummy.position.set(txP, tyP + 1.6 * tsc, tzP);
          _tmpDummy.scale.setScalar(tsc);
          _tmpDummy.updateMatrix();
          trunkMatrices.push(_tmpDummy.matrix.clone());

          _tmpDummy.position.set(txP, tyP + 4.4 * tsc, tzP);
          _tmpDummy.scale.setScalar(tsc);
          _tmpDummy.updateMatrix();
          pineLowerMatrices.push(_tmpDummy.matrix.clone());

          _tmpDummy.position.set(txP, tyP + 7.2 * tsc, tzP);
          _tmpDummy.scale.setScalar(tsc * 0.78);
          _tmpDummy.updateMatrix();
          pineUpperMatrices.push(_tmpDummy.matrix.clone());

          _tmpDummy.position.set(txP, tyP + 9.2 * tsc, tzP);
          _tmpDummy.scale.setScalar(tsc * 0.78);
          _tmpDummy.updateMatrix();
          pineCapMatrices.push(_tmpDummy.matrix.clone());
        }
      }

      const addInst = (geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]) => {
        if (mats.length === 0) return;
        const im = new THREE.InstancedMesh(geo, mat, mats.length);
        for (let k = 0; k < mats.length; k++) im.setMatrixAt(k, mats[k]);
        im.instanceMatrix.needsUpdate = true;
        im.frustumCulled = false;
        themeGroup.add(im);
      };
      addInst(mtConeGeo, mtStoneMat, mtMatrices);
      addInst(mtCapGeo, snowMat, capMatrices);
      addInst(driftGeo, driftMat, driftMatrices);
      addInst(pineTrunkGeo, trunkMat, trunkMatrices);
      addInst(pineConeGeo, pineMat, pineLowerMatrices);
      addInst(pineConeGeo, pineMat, pineUpperMatrices);
      addInst(pineCapGeo, snowMat, pineCapMatrices);

      // Crisp larger snowflakes (cut micro-flake count for smoothness)
      const SNOW_COUNT = 100;
      const snowPos = new Float32Array(SNOW_COUNT * 3);
      const snowOffsets = new Float32Array(SNOW_COUNT * 3);
      for (let si = 0; si < SNOW_COUNT; si++) {
        const ox = (Math.random() - 0.5) * 86;
        const oy = (Math.random() - 0.2) * 42;
        const oz = (Math.random() - 0.5) * 86;
        snowOffsets[si * 3] = ox;
        snowOffsets[si * 3 + 1] = oy;
        snowOffsets[si * 3 + 2] = oz;
        snowPos[si * 3] = ox;
        snowPos[si * 3 + 1] = 220 + oy;
        snowPos[si * 3 + 2] = oz;
      }
      const snowGeo = dtg(new THREE.BufferGeometry());
      snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
      const snowPtMat = dtm(
        new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.96,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      const snowPts = new THREE.Points(snowGeo, snowPtMat);
      snowPts.frustumCulled = false;
      themeGroup.add(snowPts);
      activeSnowPoints = snowPts;
      activeSnowBaseOffsets = snowOffsets;
    } else if (theme === 'lava_fire') {
      // Volcano Interior: Caldera walls, lava waterfalls, leaping magma rocks & steam vapor!
      const calderaMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1c0d0c, roughness: 0.94 }));
      const obsidianMat = dtm(new THREE.MeshStandardMaterial({ color: 0x2b1210, roughness: 0.65, metalness: 0.18 }));
      const fallMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0xff5a00,
          emissive: 0xff2200,
          emissiveIntensity: 1.45,
          roughness: 0.2,
          side: THREE.DoubleSide,
        })
      );
      const steamMat = dtm(
        new THREE.MeshBasicMaterial({
          color: 0xffd7b0,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const spireGeo = dtg(new THREE.ConeGeometry(7.2, 24, 6));
      const fallGeo = dtg(new THREE.PlaneGeometry(4.2, 22));
      const steamGeo = dtg(new THREE.PlaneGeometry(16, 12));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const sc = 0.85 + (idx % 3) * 0.35;
        const wall = new THREE.Mesh(spireGeo, idx % 2 === 0 ? calderaMat : obsidianMat);
        wall.position.y = 11 * sc;
        wall.scale.set(sc, sc * 1.1, sc);
        g.add(wall);
        if (idx % 4 === 0) {
          // Cascading glowing lava waterfall down the caldera rock wall!
          const fall = new THREE.Mesh(fallGeo, fallMat);
          fall.position.set(0, 10 * sc, 4.1 * sc);
          fall.rotation.x = -0.18;
          g.add(fall);
        }
        themeGroup.add(g);
      });

      // Towering outer volcanic cavern ring wall framing the interior
      const cavernRingGeo = dtg(new THREE.CylinderGeometry(186, 166, 68, 28, 1, true));
      const cavernMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x240b09,
          emissive: 0x3b0905,
          emissiveIntensity: 0.35,
          roughness: 0.96,
          side: THREE.BackSide,
        })
      );
      const cavernWall = new THREE.Mesh(cavernRingGeo, cavernMat);
      cavernWall.position.set(cx, 28, cz);
      themeGroup.add(cavernWall);

      // 48 Instanced Leaping Magma Rocks & Glowing Sparks!
      const SPARK_COUNT = 48;
      const sparkGeo = dtg(new THREE.DodecahedronGeometry(0.45, 0));
      const sparkMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xffaa00 })
      );
      const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
      sparkMesh.frustumCulled = false;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const pt = curve.getPointAt((i + 0.5) / SPARK_COUNT);
        const side = i % 2 === 0 ? 1 : -1;
        const off = 4 + (i % 5) * 2.2;
        const tg = curve.getTangentAt((i + 0.5) / SPARK_COUNT).normalize();
        const bx = pt.x - tg.z * side * off;
        const bz = pt.z + tg.x * side * off;
        animatedLavaSparks.push({
          baseX: bx,
          baseY: pt.y + 0.2,
          baseZ: bz,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 7.5 + Math.random() * 6.5,
          vz: (Math.random() - 0.5) * 4.5,
          phase: Math.random() * 4.0,
          cycleLen: 1.5 + Math.random() * 1.4,
          scale: 0.55 + Math.random() * 0.85,
        });
      }
      themeGroup.add(sparkMesh);
      activeLavaSparkMesh = sparkMesh;

      // 16 Periodic Translucent Heat-Steam Vapor Sheets for atmospheric shimmer
      for (let i = 0; i < 16; i++) {
        const pt = curve.getPointAt((i + 0.3) / 16);
        const sh = new THREE.Mesh(steamGeo, steamMat);
        sh.position.set(pt.x, pt.y + 5.2, pt.z);
        sh.rotation.y = (i * Math.PI) / 4;
        themeGroup.add(sh);
        animatedSteamSheets.push({
          mesh: sh,
          baseY: pt.y + 4.5,
          baseScaleX: 0.9 + (i % 3) * 0.25,
          phase: i * 0.85,
        });
      }
    } else if (theme === 'autumn_jump') {
      // Autumn Mountain Forest + GIANT CANNON across the ravine + Wind-Reactive Falling Leaves!
      const trunkMat = dtm(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.94 }));
      const pineMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1e4d2b, roughness: 0.86 }));
      const mapleOrange = dtm(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78 }));
      const mapleGold = dtm(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78 }));
      const mapleRed = dtm(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.78 }));
      const boulderMat = dtm(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92 }));
      const trunkGeo = dtg(new THREE.CylinderGeometry(0.42, 0.62, 3.6, 6));
      const canopyGeo = dtg(new THREE.DodecahedronGeometry(2.6, 1));
      const pineGeo = dtg(new THREE.ConeGeometry(2.7, 5.2, 7));
      const rockGeo = dtg(new THREE.DodecahedronGeometry(2.1, 0));

      propSpots.forEach(([sx, _sy, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const kind = idx % 5;
        if (kind === 4) {
          const rk = new THREE.Mesh(rockGeo, boulderMat);
          rk.scale.set(1.2, 0.75, 1.0);
          rk.position.y = 0.9;
          g.add(rk);
        } else if (kind === 3) {
          const tr = new THREE.Mesh(trunkGeo, trunkMat);
          tr.position.y = 1.8;
          const p1 = new THREE.Mesh(pineGeo, pineMat);
          p1.position.y = 4.4;
          const p2 = new THREE.Mesh(pineGeo, pineMat);
          p2.scale.setScalar(0.75);
          p2.position.y = 7.1;
          g.add(tr, p1, p2);
        } else {
          const tr = new THREE.Mesh(trunkGeo, trunkMat);
          tr.position.y = 1.8;
          const cMat = kind === 0 ? mapleOrange : kind === 1 ? mapleGold : mapleRed;
          const c1 = new THREE.Mesh(canopyGeo, cMat);
          c1.scale.set(1.15, 0.9, 1.05);
          c1.position.y = 4.9;
          const c2 = new THREE.Mesh(canopyGeo, kind === 0 ? mapleGold : mapleOrange);
          c2.scale.setScalar(0.68);
          c2.position.set(1.2, 5.9, 0.5);
          g.add(tr, c1, c2);
        }
        themeGroup.add(g);
      });

      // Giant Composite Cannon spanning the ravine chasm!
      if (activeGapSpans.length > 0) {
        const pEntry = curve.getPointAt(activeGapSpans[0].startT);
        const pExit = curve.getPointAt(activeGapSpans[0].endT);
        const dx = pExit.x - pEntry.x;
        const dz = pExit.z - pEntry.z;
        const exitYaw = Math.atan2(dx, dz);
        const cannonMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.38, metalness: 0.78 }));
        const brassMat = dtm(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.72 }));
        const vortexMat = dtm(
          new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        const vortexCyanMat = dtm(
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
        );

        const cGroup = new THREE.Group();
        cGroup.position.set(pEntry.x, pEntry.y, pEntry.z);
        cGroup.rotation.y = exitYaw;

        // Heavy timber & iron carriage base
        const base = new THREE.Mesh(dtg(new THREE.BoxGeometry(14.5, 2.2, 10.5)), trunkMat);
        base.position.set(0, 1.1, 0);
        cGroup.add(base);

        // Giant barrel angled sharply across the chasm!
        const barrelPivot = new THREE.Group();
        barrelPivot.position.set(0, 3.8, -0.5);
        barrelPivot.rotation.x = -0.62;
        const barrel = new THREE.Mesh(dtg(new THREE.CylinderGeometry(5.6, 4.2, 13.5, 18, 1, true)), cannonMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0, 2.6);
        const barrelBack = new THREE.Mesh(dtg(new THREE.SphereGeometry(4.2, 14, 12)), cannonMat);
        barrelBack.position.set(0, 0, -4.1);
        const rimFront = new THREE.Mesh(dtg(new THREE.TorusGeometry(5.6, 0.55, 10, 20)), brassMat);
        rimFront.position.set(0, 0, 9.2);
        const rimMid = new THREE.Mesh(dtg(new THREE.TorusGeometry(4.9, 0.42, 10, 20)), brassMat);
        rimMid.position.set(0, 0, 2.2);
        barrelPivot.add(barrel, barrelBack, rimFront, rimMid);
        cGroup.add(barrelPivot);

        // Pulsing suction vortex rings drawing players straight into the mouth!
        for (let vi = 0; vi < 3; vi++) {
          const vRing = new THREE.Mesh(
            dtg(new THREE.TorusGeometry(4.8 - vi * 0.9, 0.24, 8, 22)),
            vi % 2 === 0 ? vortexMat : vortexCyanMat
          );
          vRing.position.set(0, 2.6 + vi * 0.35, -3.5 + vi * 2.2);
          cGroup.add(vRing);
          activeCannonVortex.push(vRing);
        }
        themeGroup.add(cGroup);

        // Target bullseye landing cushion pad on opposite cliff!
        const targetGroup = new THREE.Group();
        targetGroup.position.set(pExit.x, pExit.y + 0.08, pExit.z);
        const padOuter = new THREE.Mesh(
          dtg(new THREE.CylinderGeometry(7.2, 7.6, 0.16, 20)),
          dtm(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
        );
        const padInner = new THREE.Mesh(
          dtg(new THREE.CylinderGeometry(3.8, 3.8, 0.2, 16)),
          dtm(new THREE.MeshBasicMaterial({ color: 0xffffff }))
        );
        targetGroup.add(padOuter, padInner);
        themeGroup.add(targetGroup);

        activeCannonZone = {
          entryX: pEntry.x,
          entryY: pEntry.y,
          entryZ: pEntry.z,
          entryRadius: 9.2,
          exitX: pExit.x,
          exitY: pExit.y,
          exitZ: pExit.z,
          exitYaw,
          exitT: activeGapSpans[0].endT + 0.012,
          peakY: Math.max(pEntry.y, pExit.y) + 46,
          flightDuration: 1.95,
        };
      }

      // 160 Instanced Wind-Reactive Autumn Leaves resting on the asphalt!
      const LEAF_COUNT = 160;
      const leafGeo = dtg(new THREE.PlaneGeometry(0.95, 0.62));
      const leafMat = dtm(new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide }));
      const leavesMesh = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
      leavesMesh.frustumCulled = false;
      const leafPalette = [
        new THREE.Color(0xea580c),
        new THREE.Color(0xf59e0b),
        new THREE.Color(0xdc2626),
        new THREE.Color(0xfacc15),
        new THREE.Color(0xc2410c),
      ];
      for (let li = 0; li < LEAF_COUNT; li++) {
        let lt = (li + 0.35) / LEAF_COUNT;
        if (isTInGap(lt)) lt = (lt + 0.08) % 1;
        const lp = curve.getPointAt(lt);
        const ltg = curve.getTangentAt(lt).normalize();
        const lane = ((li * 37) % 100) / 100 * 2 - 1;
        const off = lane * (halfW - 1.3);
        const lx = lp.x - ltg.z * off;
        const lz = lp.z + ltg.x * off;
        const ly = lp.y + 0.14;
        const ry = Math.random() * Math.PI * 2;
        const sc = 0.75 + Math.random() * 0.65;
        activeLeavesData.push({
          bx: lx,
          by: ly,
          bz: lz,
          x: lx,
          y: ly,
          z: lz,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: -Math.PI / 2,
          ry,
          rz: 0,
          vrx: 0,
          vry: 0,
          sc,
          disturbed: false,
        });
        _tmpDummy.position.set(lx, ly, lz);
        _tmpDummy.rotation.set(-Math.PI / 2, ry, 0);
        _tmpDummy.scale.setScalar(sc);
        _tmpDummy.updateMatrix();
        leavesMesh.setMatrixAt(li, _tmpDummy.matrix);
        leavesMesh.setColorAt(li, leafPalette[li % leafPalette.length]);
      }
      leavesMesh.instanceMatrix.needsUpdate = true;
      if (leavesMesh.instanceColor) leavesMesh.instanceColor.needsUpdate = true;
      themeGroup.add(leavesMesh);
      activeLeavesMesh = leavesMesh;
    } else if (theme === 'party_park') {
      // PARQUE DE FIESTAS: Trampolines ragdoll sobre vacíos, tinas de pelotas, pasamanos y túneles de colores!
      const rainbowHex = [0xff4d6d, 0xf97316, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xec4899];
      const rainbowMats = rainbowHex.map((hex) =>
        dtm(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.36 }))
      );
      const glowRingMat = dtm(
        new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
      );
      const trampBedMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 })
      );
      const trampPadMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
      );
      const chromeSteelMat = dtm(
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.25 })
      );

      // 1. Overhead Rainbow Color Tunnels ("Túnel de Colores") along clean straightaways!
      const tunnelTStarts = [0.305, 0.905];
      const archTubeGeo = dtg(new THREE.TorusGeometry(13.0, 1.15, 10, 22, Math.PI));
      const archLegGeo = dtg(new THREE.CylinderGeometry(1.15, 1.25, 2.4, 10));
      tunnelTStarts.forEach((baseT) => {
        for (let seg = 0; seg < 7; seg++) {
          const tt = baseT + seg * 0.0082;
          const pt = curve.getPointAt(tt);
          const tgRaw = curve.getTangentAt(tt);
          const hl = Math.max(0.001, Math.hypot(tgRaw.x, tgRaw.z));
          const tYaw = Math.atan2(tgRaw.x / hl, tgRaw.z / hl);
          const tPitch = Math.atan2(tgRaw.y, hl);
          const archG = new THREE.Group();
          archG.position.set(pt.x, pt.y + 0.1, pt.z);
          archG.rotation.order = 'YXZ';
          archG.rotation.set(-tPitch, tYaw, 0);
          const ringMat = rainbowMats[seg % rainbowMats.length];
          const ringMesh = new THREE.Mesh(archTubeGeo, ringMat);
          ringMesh.position.y = 1.9;
          const postL = new THREE.Mesh(archLegGeo, ringMat);
          postL.position.set(-13.0, 0.9, 0);
          const postR = new THREE.Mesh(archLegGeo, ringMat);
          postR.position.set(13.0, 0.9, 0);
          archG.add(ringMesh, postL, postR);
          themeGroup.add(archG);
        }
      });

      // 2. Trampolines (Gaps 0 & 2 on dead-straight stretches -> pitch-aligned flush above asphalt so ZERO clipping occurs!)
      const trampFrameGeo = dtg(new THREE.TorusGeometry(7.0, 0.56, 10, 24));
      const trampMatGeo = dtg(new THREE.CylinderGeometry(6.6, 6.6, 0.22, 22));
      const trampChevronGeo = dtg(new THREE.RingGeometry(3.4, 4.5, 22));
      const trampLegGeo = dtg(new THREE.CylinderGeometry(0.22, 0.28, 0.42, 8));
      const landOuterGeo = dtg(new THREE.CylinderGeometry(6.6, 7.0, 0.18, 20));
      const landInnerGeo = dtg(new THREE.CylinderGeometry(3.6, 3.6, 0.22, 16));

      [0, 2].forEach((gapIdx, zi) => {
        const gap = activeGapSpans[gapIdx];
        if (!gap) return;
        const entryT = gap.startT - 0.0032;
        const exitPadT = gap.endT + 0.0042;
        const pEntry = curve.getPointAt(entryT);
        const tgEntry = curve.getTangentAt(entryT);
        const hlEntry = Math.max(0.001, Math.hypot(tgEntry.x, tgEntry.z));
        const yawEntry = Math.atan2(tgEntry.x / hlEntry, tgEntry.z / hlEntry);
        const pitchEntry = Math.atan2(tgEntry.y, hlEntry);

        const pExit = curve.getPointAt(exitPadT);
        const tgExit = curve.getTangentAt(exitPadT);
        const hlExit = Math.max(0.001, Math.hypot(tgExit.x, tgExit.z));
        const yawExit = Math.atan2(tgExit.x / hlExit, tgExit.z / hlExit);
        const pitchExit = Math.atan2(tgExit.y, hlExit);

        const exitYaw = Math.atan2(pExit.x - pEntry.x, pExit.z - pEntry.z);

        const trGroup = new THREE.Group();
        trGroup.position.set(pEntry.x, pEntry.y + 0.06, pEntry.z);
        trGroup.rotation.order = 'YXZ';
        trGroup.rotation.set(-pitchEntry, yawEntry, 0);

        for (let li = 0; li < 8; li++) {
          const ang = (li / 8) * Math.PI * 2;
          const leg = new THREE.Mesh(trampLegGeo, chromeSteelMat);
          leg.position.set(Math.cos(ang) * 6.8, 0.21, Math.sin(ang) * 6.8);
          trGroup.add(leg);
        }
        const padFrame = new THREE.Mesh(trampFrameGeo, zi === 0 ? trampPadMat : rainbowMats[0]);
        padFrame.rotation.x = Math.PI / 2;
        padFrame.position.y = 0.44;
        const matBed = new THREE.Mesh(trampMatGeo, trampBedMat);
        matBed.position.y = 0.41;
        const glowRing = new THREE.Mesh(trampChevronGeo, glowRingMat);
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.y = 0.54;
        trGroup.add(padFrame, matBed, glowRing);
        themeGroup.add(trGroup);

        // Landing bounce cushion across the void, pitch-aligned flush on the straightaway!
        const landG = new THREE.Group();
        landG.position.set(pExit.x, pExit.y + 0.06, pExit.z);
        landG.rotation.order = 'YXZ';
        landG.rotation.set(-pitchExit, yawExit, 0);
        const lOut = new THREE.Mesh(landOuterGeo, rainbowMats[5]);
        lOut.position.y = 0.09;
        const lIn = new THREE.Mesh(landInnerGeo, glowRingMat);
        lIn.position.y = 0.11;
        landG.add(lOut, lIn);
        themeGroup.add(landG);

        activeTrampolineZones.push({
          entryX: pEntry.x,
          entryY: pEntry.y,
          entryZ: pEntry.z,
          entryRadius: 8.6,
          exitX: pExit.x,
          exitY: pExit.y,
          exitZ: pExit.z,
          exitYaw,
          exitT: gap.endT + 0.008,
          peakY: Math.max(pEntry.y, pExit.y) + 34,
          flightDuration: 1.85,
          isRagdoll: true,
        });
      });

      // 3. Giant Ball Pits ("Tinas de Pelotas") directly under all 3 voids + beside play zones (InstancedMesh!)
      const pitCenters: Array<{ x: number; y: number; z: number; rx: number; rz: number }> = [];
      activeGapSpans.forEach((gap) => {
        const pA = curve.getPointAt(gap.startT);
        const pB = curve.getPointAt(gap.endT);
        pitCenters.push({
          x: (pA.x + pB.x) * 0.5,
          y: Math.min(pA.y, pB.y) - 18,
          z: (pA.z + pB.z) * 0.5,
          rx: 28,
          rz: 28,
        });
      });
      [0.09, 0.36, 0.72, 0.91].forEach((ptT, idx) => {
        const p = curve.getPointAt(ptT);
        const tg = curve.getTangentAt(ptT);
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        const nx = -tg.z / hl;
        const nz = tg.x / hl;
        const side = idx % 2 === 0 ? 1 : -1;
        pitCenters.push({
          x: p.x + nx * side * (halfW + 19),
          y: p.y - 1.4,
          z: p.z + nz * side * (halfW + 19),
          rx: 13,
          rz: 13,
        });
      });

      const ballMatrices: THREE.Matrix4[] = [];
      const ballColors: THREE.Color[] = [];
      const ballPalette = rainbowHex.map((h) => new THREE.Color(h));
      const wallPitMat = dtm(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.48 }));
      const wallPitAltMat = dtm(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.48 }));
      const pitFloorMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));

      pitCenters.forEach((pit, pIdx) => {
        const wallH = pit.rx > 20 ? 5.2 : 3.2;
        const floorM = new THREE.Mesh(
          dtg(new THREE.BoxGeometry(pit.rx * 2, 0.6, pit.rz * 2)),
          pitFloorMat
        );
        floorM.position.set(pit.x, pit.y, pit.z);
        themeGroup.add(floorM);
        const pitMat = pIdx % 2 === 0 ? wallPitMat : wallPitAltMat;
        const wLong = dtg(new THREE.BoxGeometry(pit.rx * 2 + 2.4, wallH, 1.4));
        const wSide = dtg(new THREE.BoxGeometry(1.4, wallH, pit.rz * 2 + 2.4));
        const wN = new THREE.Mesh(wLong, pitMat);
        wN.position.set(pit.x, pit.y + wallH * 0.5, pit.z - pit.rz);
        const wS = new THREE.Mesh(wLong, pitMat);
        wS.position.set(pit.x, pit.y + wallH * 0.5, pit.z + pit.rz);
        const wE = new THREE.Mesh(wSide, pitMat);
        wE.position.set(pit.x + pit.rx, pit.y + wallH * 0.5, pit.z);
        const wW = new THREE.Mesh(wSide, pitMat);
        wW.position.set(pit.x - pit.rx, pit.y + wallH * 0.5, pit.z);
        themeGroup.add(wN, wS, wE, wW);

        // Pack colorful spheres inside the basin
        const cols = pit.rx > 20 ? 8 : 5;
        const rows = pit.rz > 20 ? 8 : 5;
        for (let ix = 0; ix < cols; ix++) {
          for (let iz = 0; iz < rows; iz++) {
            const fx = (ix + 0.5) / cols - 0.5;
            const fz = (iz + 0.5) / rows - 0.5;
            const bx = pit.x + fx * (pit.rx * 1.75);
            const bz = pit.z + fz * (pit.rz * 1.75);
            const by = pit.y + 1.3 + ((ix + iz) % 2) * 0.65;
            _tmpDummy.position.set(bx, by, bz);
            _tmpDummy.rotation.set(0, 0, 0);
            _tmpDummy.scale.setScalar(pit.rx > 20 ? 2.15 : 1.45);
            _tmpDummy.updateMatrix();
            ballMatrices.push(_tmpDummy.matrix.clone());
            ballColors.push(ballPalette[(ix * 3 + iz * 5 + pIdx) % ballPalette.length]);
          }
        }
      });
      if (ballMatrices.length > 0) {
        const ballGeo = dtg(new THREE.SphereGeometry(0.95, 8, 6));
        const ballMat = dtm(new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.08 }));
        const ballInst = new THREE.InstancedMesh(ballGeo, ballMat, ballMatrices.length);
        for (let bi = 0; bi < ballMatrices.length; bi++) {
          ballInst.setMatrixAt(bi, ballMatrices[bi]);
          ballInst.setColorAt(bi, ballColors[bi]);
        }
        ballInst.instanceMatrix.needsUpdate = true;
        if (ballInst.instanceColor) ballInst.instanceColor.needsUpdate = true;
        ballInst.frustumCulled = false;
        themeGroup.add(ballInst);
      }

      // 4. Overhead Monkey Bars ("Pasamanos") + Colorful Playground Side Safety Handrails (Instanced!)
      const railPostMats: THREE.Matrix4[] = [];
      const railBarMats: THREE.Matrix4[] = [];
      const railBarCols: THREE.Color[] = [];
      const monkeyPosts: THREE.Matrix4[] = [];
      const monkeyRungs: THREE.Matrix4[] = [];

      const RAIL_STEPS = 72;
      for (let i = 0; i < RAIL_STEPS; i++) {
        const t = 0.02 + (i / (RAIL_STEPS - 1)) * 0.96;
        if (isTInGap(t)) continue;
        const p = curve.getPointAt(t);
        const tg = curve.getTangentAt(t);
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        const tx = tg.x / hl;
        const tz = tg.z / hl;
        const nx = -tz;
        const nz = tx;
        const yaw = Math.atan2(tx, tz);
        const bank = computeBankAt(curve, t, 'party_park', true);

        [-1, 1].forEach((side) => {
          const edgeY = p.y + Math.sin(bank) * (halfW + 1.1) * side;
          const rx = p.x + nx * side * (halfW + 1.35);
          const rz = p.z + nz * side * (halfW + 1.35);
          _tmpDummy.position.set(rx, edgeY + 1.2, rz);
          _tmpDummy.rotation.set(0, yaw, 0);
          _tmpDummy.scale.set(1, 1, 1);
          _tmpDummy.updateMatrix();
          railPostMats.push(_tmpDummy.matrix.clone());

          _tmpDummy.position.set(rx, edgeY + 2.25, rz);
          _tmpDummy.rotation.set(0, yaw, 0);
          _tmpDummy.scale.set(1, 1, 1);
          _tmpDummy.updateMatrix();
          railBarMats.push(_tmpDummy.matrix.clone());
          railBarCols.push(ballPalette[(i + (side > 0 ? 0 : 3)) % ballPalette.length]);
        });
      }

      // 5 Giant Overhead Playground Monkey-Bar Spans ("Pasamanos aéreos") across clean track straights!
      [0.055, 0.22, 0.44, 0.615, 0.755].forEach((mt) => {
        const p = curve.getPointAt(mt);
        const tg = curve.getTangentAt(mt);
        const hl = Math.max(0.001, Math.hypot(tg.x, tg.z));
        const tx = tg.x / hl;
        const tz = tg.z / hl;
        const nx = -tz;
        const nz = tx;
        const yaw = Math.atan2(tx, tz);
        [-1, 1].forEach((side) => {
          _tmpDummy.position.set(p.x + nx * side * (halfW + 2.4), p.y + 6.5, p.z + nz * side * (halfW + 2.4));
          _tmpDummy.rotation.set(0, yaw, 0);
          _tmpDummy.scale.set(1, 1, 1);
          _tmpDummy.updateMatrix();
          monkeyPosts.push(_tmpDummy.matrix.clone());
        });
        for (let r = -2; r <= 2; r++) {
          _tmpDummy.position.set(p.x + tx * r * 2.4, p.y + 12.6, p.z + tz * r * 2.4);
          _tmpDummy.rotation.set(0, yaw, Math.PI / 2);
          _tmpDummy.scale.set(1, 1, 1);
          _tmpDummy.updateMatrix();
          monkeyRungs.push(_tmpDummy.matrix.clone());
        }
      });

      const addInstParty = (
        geo: THREE.BufferGeometry,
        mat: THREE.Material,
        mats: THREE.Matrix4[],
        cols?: THREE.Color[]
      ) => {
        if (mats.length === 0) return;
        const im = new THREE.InstancedMesh(geo, mat, mats.length);
        for (let k = 0; k < mats.length; k++) {
          im.setMatrixAt(k, mats[k]);
          if (cols) im.setColorAt(k, cols[k]);
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.frustumCulled = false;
        themeGroup.add(im);
      };
      addInstParty(dtg(new THREE.CylinderGeometry(0.18, 0.22, 2.4, 8)), chromeSteelMat, railPostMats);
      addInstParty(
        dtg(new THREE.BoxGeometry(0.26, 0.28, 36)),
        dtm(new THREE.MeshStandardMaterial({ roughness: 0.35 })),
        railBarMats,
        railBarCols
      );
      addInstParty(dtg(new THREE.CylinderGeometry(0.45, 0.55, 13.0, 8)), rainbowMats[4], monkeyPosts);
      addInstParty(dtg(new THREE.CylinderGeometry(0.32, 0.32, trackWidth + 5.2, 8)), rainbowMats[2], monkeyRungs);

      // 5. Trackside Party Pennant Towers & Giant Balloons
      const balloonGeo = dtg(new THREE.SphereGeometry(2.6, 12, 10));
      const poleBGeo = dtg(new THREE.CylinderGeometry(0.14, 0.18, 11.0, 6));
      const propSpots = collectSafePropSpots(28, 22, 42);
      propSpots.forEach(([sx, sy, sz], idx) => {
        if (idx % 3 === 0) return;
        const bGroup = new THREE.Group();
        bGroup.position.set(sx, sy, sz);
        const pole = new THREE.Mesh(poleBGeo, chromeSteelMat);
        pole.position.y = 5.5;
        const bMat = rainbowMats[idx % rainbowMats.length];
        const b1 = new THREE.Mesh(balloonGeo, bMat);
        b1.scale.set(1, 1.2, 1);
        b1.position.y = 12.2;
        const b2 = new THREE.Mesh(balloonGeo, rainbowMats[(idx + 2) % rainbowMats.length]);
        b2.scale.set(0.85, 1.05, 0.85);
        b2.position.set(2.1, 10.6, 0);
        bGroup.add(pole, b1, b2);
        themeGroup.add(bGroup);
        animatedFloaters.push({ mesh: b1, baseY: 12.2, speed: 1.8, phase: idx * 0.8, amp: 0.65 });
      });
    } else if (theme === 'crimson_night') {
      // Towering Night Mountains flanking BOTH sides + Prebaked Ridge Beacons + Potholes + Periodic Falling Boulder!
      const mtNightMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x1d1030,
          emissive: 0x12061c,
          emissiveIntensity: 0.4,
          roughness: 0.92,
          flatShading: true,
        })
      );
      const mtCapMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x6b1734,
          emissive: 0x3a071a,
          emissiveIntensity: 0.35,
          roughness: 0.78,
          flatShading: true,
        })
      );
      const mtGeo = dtg(new THREE.ConeGeometry(1, 1, 6));
      const mtCapGeo = dtg(new THREE.ConeGeometry(0.54, 0.48, 6));
      const mtMatrices: THREE.Matrix4[] = [];
      const capMatrices: THREE.Matrix4[] = [];

      const MT_STEPS = 78;
      for (let i = 0; i <= MT_STEPS; i++) {
        const t = 0.004 + (i / MT_STEPS) * 0.992;
        const p = curve.getPointAt(t);
        for (const side of [-1, 1] as const) {
          const s = Math.sin(i * 19.3 + side * 41.7) * 43758.5453;
          const rnd = s - Math.floor(s);
          const off = halfW + 44 + rnd * 26;
          const rad = 38 + rnd * 28;
          const ht = 105 + rnd * 85;
          _tmpDummy.position.set(p.x, p.y - 24 + ht * 0.24, p.z + side * off);
          _tmpDummy.rotation.set(0, rnd * Math.PI * 2, 0);
          _tmpDummy.scale.set(rad, ht, rad * 0.95);
          _tmpDummy.updateMatrix();
          mtMatrices.push(_tmpDummy.matrix.clone());

          _tmpDummy.position.set(p.x, p.y - 24 + ht * 0.56, p.z + side * off);
          _tmpDummy.scale.set(rad * 0.96, ht * 0.96, rad * 0.92);
          _tmpDummy.updateMatrix();
          capMatrices.push(_tmpDummy.matrix.clone());
        }
      }
      const mtInst = new THREE.InstancedMesh(mtGeo, mtNightMat, mtMatrices.length);
      const capInst = new THREE.InstancedMesh(mtCapGeo, mtCapMat, capMatrices.length);
      for (let k = 0; k < mtMatrices.length; k++) {
        mtInst.setMatrixAt(k, mtMatrices[k]);
        capInst.setMatrixAt(k, capMatrices[k]);
      }
      mtInst.instanceMatrix.needsUpdate = true;
      capInst.instanceMatrix.needsUpdate = true;
      mtInst.frustumCulled = false;
      capInst.frustumCulled = false;
      themeGroup.add(mtInst, capInst);

      // Luminous crescent-style night moon floating in the distant horizon ahead
      const moon = new THREE.Mesh(
        dtg(new THREE.SphereGeometry(52, 16, 12)),
        dtm(new THREE.MeshBasicMaterial({ color: 0xfff5de }))
      );
      moon.position.set(2750, 260, -280);
      themeGroup.add(moon);

      // Kart-sized Potholes ("Baches") scattered along the crimson highway
      const potholeMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x16030a,
          roughness: 0.98,
        })
      );
      const potholeRimMat = dtm(
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.68,
        })
      );
      const potholeGeo = dtg(new THREE.CylinderGeometry(2.25, 1.8, 0.14, 14));
      const potholeRimGeo = dtg(new THREE.RingGeometry(2.15, 2.55, 18));
      const potholeTs = [
        0.075, 0.115, 0.155, 0.195, 0.235, 0.285, 0.325, 0.365, 0.405, 0.445,
        0.555, 0.595, 0.64, 0.685, 0.725, 0.765, 0.81, 0.855, 0.895, 0.935,
      ];
      potholeTs.forEach((ptT, idx) => {
        const pp = curve.getPointAt(ptT);
        const tg = curve.getTangentAt(ptT);
        const pitch = Math.atan2(tg.y, Math.max(0.001, Math.hypot(tg.x, tg.z)));
        const lane = ((idx * 37) % 3) - 1; // -1, 0, +1
        const pz = pp.z + lane * 5.8;
        const holeG = new THREE.Group();
        holeG.position.set(pp.x, pp.y + 0.08, pz);
        holeG.rotation.z = pitch;
        const holeMesh = new THREE.Mesh(potholeGeo, potholeMat);
        const rimMesh = new THREE.Mesh(potholeRimGeo, potholeRimMat);
        rimMesh.rotation.x = -Math.PI / 2;
        rimMesh.position.y = 0.08;
        holeG.add(holeMesh, rimMesh);
        themeGroup.add(holeG);
        activeCrimsonPotholes.push({ x: pp.x, y: pp.y, z: pz, radius: 2.35 });
      });

      // Giant Falling Boulder Hazard (pre-allocated once, moved over road ahead of player!)
      const bGroup = new THREE.Group();
      bGroup.visible = false;
      const bMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0x3b2c32,
          emissive: 0x5c0c18,
          emissiveIntensity: 0.32,
          roughness: 0.94,
          flatShading: true,
        })
      );
      const bCore = new THREE.Mesh(dtg(new THREE.DodecahedronGeometry(3.8, 1)), bMat);
      const bCrag = new THREE.Mesh(dtg(new THREE.DodecahedronGeometry(2.1, 0)), bMat);
      bCrag.position.set(2.2, 1.4, -1.1);
      bGroup.add(bCore, bCrag);
      themeGroup.add(bGroup);
      activeCrimsonBoulderGroup = bGroup;

      const warnRing = new THREE.Mesh(
        dtg(new THREE.RingGeometry(5.6, 7.6, 28)),
        dtm(
          new THREE.MeshBasicMaterial({
            color: 0xff2244,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
          })
        )
      );
      warnRing.rotation.x = -Math.PI / 2;
      warnRing.visible = false;
      themeGroup.add(warnRing);
      activeCrimsonBoulderWarnRing = warnRing;
    }

    // Apply current dynamic day/afternoon/night mood to all lamps & sun immediately
    applyDayCycleLighting(currentDayCycle);
  };

  buildThemeScene('volcano');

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
    setDayCycle: (cycle: 'morning' | 'afternoon' | 'night') => {
      if (cycle === currentDayCycle) return;
      applyDayCycleLighting(cycle);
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
    get isOpenTrack() {
      return activeIsOpen;
    },
    get defaultLaps() {
      return activeIsOpen ? 1 : 3;
    },
    get cannonZone() {
      return activeCannonZone;
    },
    get trampolineZones() {
      return activeTrampolineZones;
    },
    get potholes() {
      return activeCrimsonPotholes;
    },
    get crimsonMotoRampGap() {
      return activeCrimsonMotoRampGap;
    },
    checkPotholeHit: (x: number, z: number) => {
      for (let i = 0; i < activeCrimsonPotholes.length; i++) {
        const h = activeCrimsonPotholes[i];
        const dx = x - h.x;
        const dz = z - h.z;
        if (dx * dx + dz * dz <= h.radius * h.radius) return true;
      }
      return false;
    },
    getCrimsonBoulderState: () => crimsonBoulderState,
    getStartTransform: (slotIndex: number) => {
      const s = Math.max(0, Math.min(3, Math.floor(slotIndex)));
      const row = Math.floor(s / 2);
      const col = s % 2 === 0 ? -1 : 1;
      const startT = activeIsOpen ? 0.015 : 0;
      const pt = curve.getPointAt(startT);
      const tanRaw = curve.getTangentAt(startT);
      const hl = Math.max(0.001, Math.hypot(tanRaw.x, tanRaw.z));
      const tx = tanRaw.x / hl;
      const tz = tanRaw.z / hl;
      const nx = -tz;
      const nz = tx;
      const laneOffset = col * 4.6;
      const backOffset = 3.6 + row * 5.2;
      const backPt = activeIsOpen
        ? curve.getPointAt(Math.max(0.001, startT - backOffset / Math.max(100, curve.getLength())))
        : pt;
      return {
        x: pt.x + nx * laneOffset - tx * backOffset,
        y: activeIsOpen ? backPt.y : pt.y,
        z: pt.z + nz * laneOffset - tz * backOffset,
        yaw: Math.atan2(tx, tz),
      };
    },
    getGroundYAt: (x: number, z: number) => {
      if (!activeIsOpen && currentTheme !== 'autumn_jump') return 0;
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
      const nextIdx = activeIsOpen
        ? Math.min(LUT_N - 1, bestIdx + 1)
        : (bestIdx + 1) % LUT_N;
      const p0 = lutPts[bestIdx];
      const p1 = lutPts[nextIdx];
      const sx = p1.x - p0.x;
      const sz = p1.z - p0.z;
      const segSq = Math.max(0.0001, sx * sx + sz * sz);
      const frac = THREE.MathUtils.clamp(((x - p0.x) * sx + (z - p0.z) * sz) / segSq, 0, 1);
      const cy = THREE.MathUtils.lerp(p0.y, p1.y, frac);
      if (!isInclinedTrack(currentTheme)) return cy;
      const cpx = THREE.MathUtils.lerp(p0.x, p1.x, frac);
      const cpz = THREE.MathUtils.lerp(p0.z, p1.z, frac);
      const tx = THREE.MathUtils.lerp(lutTans[bestIdx].x, lutTans[nextIdx].x, frac);
      const tz = THREE.MathUtils.lerp(lutTans[bestIdx].z, lutTans[nextIdx].z, frac);
      const thl = Math.max(0.001, Math.hypot(tx, tz));
      const nx = -tz / thl;
      const nz = tx / thl;
      const lat = THREE.MathUtils.clamp((x - cpx) * nx + (z - cpz) * nz, -halfW, halfW);
      const bank = THREE.MathUtils.lerp(lutBanks[bestIdx] ?? 0, lutBanks[nextIdx] ?? 0, frac);
      return cy + 0.055 + lat * Math.sin(bank);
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
      // Continuous projection onto nearest segment [prev, best, next] so surface Y & normal have ZERO steps!
      const iPrev = activeIsOpen ? Math.max(0, bestIdx - 1) : (bestIdx - 1 + LUT_N) % LUT_N;
      const iNext = activeIsOpen ? Math.min(LUT_N - 1, bestIdx + 1) : (bestIdx + 1) % LUT_N;
      const projOnto = (aIdx: number, bIdx: number) => {
        const a = lutPts[aIdx];
        const b = lutPts[bIdx];
        const sx = b.x - a.x;
        const sz = b.z - a.z;
        const segSq = Math.max(0.0001, sx * sx + sz * sz);
        const f = THREE.MathUtils.clamp(((x - a.x) * sx + (z - a.z) * sz) / segSq, 0, 1);
        const px = a.x + sx * f;
        const pz = a.z + sz * f;
        const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
        return { aIdx, bIdx, f, px, pz, py: THREE.MathUtils.lerp(a.y, b.y, f), d2 };
      };
      const prA = projOnto(iPrev, bestIdx);
      const prB = projOnto(bestIdx, iNext);
      const best = prA.d2 <= prB.d2 ? prA : prB;

      const tA = activeIsOpen ? best.aIdx / Math.max(1, LUT_N - 1) : best.aIdx / LUT_N;
      const tB = activeIsOpen ? best.bIdx / Math.max(1, LUT_N - 1) : best.bIdx / LUT_N;
      const bestT =
        !activeIsOpen && Math.abs(tB - tA) > 0.5
          ? tA
          : THREE.MathUtils.lerp(tA, tB, best.f);

      const txRaw = THREE.MathUtils.lerp(lutTans[best.aIdx].x, lutTans[best.bIdx].x, best.f);
      const tzRaw = THREE.MathUtils.lerp(lutTans[best.aIdx].z, lutTans[best.bIdx].z, best.f);
      const thl = Math.max(0.001, Math.hypot(txRaw, tzRaw));
      const tx = txRaw / thl;
      const tz = tzRaw / thl;
      const rnx = -tz;
      const rnz = tx;

      const pitch = THREE.MathUtils.lerp(
        lutPitches[best.aIdx] ?? 0,
        lutPitches[best.bIdx] ?? 0,
        best.f
      );
      const bank = THREE.MathUtils.lerp(
        lutBanks[best.aIdx] ?? 0,
        lutBanks[best.bIdx] ?? 0,
        best.f
      );

      // Exact banked road height matching buildRoadGeoFromCurve vertex formula!
      const latSigned = THREE.MathUtils.clamp(
        (x - best.px) * rnx + (z - best.pz) * rnz,
        -halfW,
        halfW
      );
      const inclined = isInclinedTrack(currentTheme);
      const surfaceY = inclined
        ? best.py + 0.055 + latSigned * Math.sin(bank)
        : best.py;

      // Exact upward unit normal = R × T (R = banked lateral right vector, T = 3D road tangent)
      let normX = 0;
      let normY = 1;
      let normZ = 0;
      if (inclined) {
        const cosP = Math.cos(pitch);
        const t3x = tx * cosP;
        const t3y = Math.sin(pitch);
        const t3z = tz * cosP;
        const r3x = rnx;
        const r3y = Math.sin(bank);
        const r3z = rnz;
        const cxN = r3y * t3z - r3z * t3y;
        const cyN = r3z * t3x - r3x * t3z;
        const czN = r3x * t3y - r3y * t3x;
        const nLen = Math.max(0.0001, Math.hypot(cxN, cyN, czN));
        normX = cxN / nLen;
        normY = cyN / nLen;
        normZ = czN / nLen;
        if (normY < 0) {
          normX = -normX;
          normY = -normY;
          normZ = -normZ;
        }
      }

      return {
        t: bestT,
        distToCenter: Math.sqrt(best.d2),
        closestX: best.px,
        closestY: surfaceY,
        closestZ: best.pz,
        tangentX: tx,
        tangentZ: tz,
        normalX: normX,
        normalY: normY,
        normalZ: normZ,
        pitch,
        bank,
        inGap: isTInGap(bestT),
      };
    },
    update: (
      elapsed: number,
      dt = 0.016,
      kartPositions?: Array<{ x: number; y: number; z: number; speed: number }>
    ) => {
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
        f.mesh.position.y = f.baseY + Math.sin(elapsed * f.speed + f.phase) * (f.amp ?? 0.85);
      }
      for (let i = 0; i < animatedSwimmers.length; i++) {
        const sw = animatedSwimmers[i];
        const ang = elapsed * sw.speed + sw.phase;
        const nx = sw.centerX + Math.cos(ang) * sw.radiusX;
        const nz = sw.centerZ + Math.sin(ang) * sw.radiusZ;
        const tx = -Math.sin(ang) * sw.radiusX;
        const tz = Math.cos(ang) * sw.radiusZ;
        sw.group.position.set(nx, sw.baseY + Math.sin(elapsed * 1.9 + sw.phase) * 0.7, nz);
        sw.group.rotation.y = Math.atan2(tx, tz);
        sw.tail.rotation.y = Math.sin(elapsed * 11.5 + sw.phase) * 0.48;
      }
      for (let i = 0; i < animatedBirds.length; i++) {
        const bd = animatedBirds[i];
        const ang = elapsed * bd.speed + bd.phase;
        const nx = bd.centerX + Math.cos(ang) * bd.radius;
        const nz = bd.centerZ + Math.sin(ang) * bd.radius;
        bd.group.position.set(nx, bd.baseY + Math.sin(elapsed * 1.5 + bd.phase) * 1.1, nz);
        bd.group.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
        const flap = Math.sin(elapsed * 8.5 + bd.phase) * 0.55;
        bd.leftWing.rotation.z = flap;
        bd.rightWing.rotation.z = -flap;
      }
      for (let i = 0; i < animatedSmokePuffs.length; i++) {
        const sm = animatedSmokePuffs[i];
        const cycle = (elapsed * sm.speed + sm.phase) % 1;
        sm.mesh.position.set(
          sm.baseX + Math.sin(elapsed * 1.3 + sm.phase) * 0.45,
          sm.baseY + cycle * sm.maxRise,
          sm.baseZ + Math.cos(elapsed * 1.1 + sm.phase) * 0.45
        );
        const sc = sm.baseScale * (0.75 + cycle * 1.15);
        sm.mesh.scale.setScalar(sc);
      }
      for (let i = 0; i < animatedSpiders.length; i++) {
        const sp = animatedSpiders[i];
        sp.group.position.y = sp.baseY + Math.sin(elapsed * sp.speed + sp.phase) * 0.85;
      }
      for (let i = 0; i < animatedJellies.length; i++) {
        const jl = animatedJellies[i];
        const w = Math.sin(elapsed * jl.speed + jl.phase) * 0.085;
        jl.obj.scale.set(jl.baseSX * (1 + w), jl.baseSY * (1 - w * 1.25), jl.baseSZ * (1 + w));
      }

      // LAVA FIRE: Scrolling animated magma road, glowing pulse, inflating bubble ramps, leaping rocks & steam!
      if (currentTheme === 'lava_fire') {
        if (activeRoadTex) activeRoadTex.offset.y = -(elapsed * 0.14) % 1;
        if (activeRoadMat) {
          activeRoadMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.8) * 0.25;
        }
        for (let i = 0; i < animatedLavaBubbles.length; i++) {
          const lb = animatedLavaBubbles[i];
          const wave = 0.5 + 0.5 * Math.sin(elapsed * lb.speed + lb.phase);
          const scY = 0.1 + wave * 1.25;
          const scXZ = 0.72 + wave * 0.36;
          lb.ramp.dynamicScaleY = scY;
          lb.mesh.scale.set(scXZ, scY, scXZ * 1.05);
          lb.glowRing.scale.setScalar(0.85 + wave * 0.38);
          (lb.glowRing.material as THREE.MeshBasicMaterial).opacity = 0.35 + wave * 0.55;
        }
        if (activeLavaSparkMesh) {
          for (let i = 0; i < animatedLavaSparks.length; i++) {
            const sp = animatedLavaSparks[i];
            const tau = (elapsed + sp.phase) % sp.cycleLen;
            const px = sp.baseX + sp.vx * tau;
            const py = sp.baseY + sp.vy * tau - 5.2 * tau * tau;
            const pz = sp.baseZ + sp.vz * tau;
            _tmpDummy.position.set(px, Math.max(-5, py), pz);
            _tmpDummy.rotation.set(elapsed * 3 + i, elapsed * 2.2, 0);
            _tmpDummy.scale.setScalar(py > sp.baseY - 0.5 ? sp.scale : 0.001);
            _tmpDummy.updateMatrix();
            activeLavaSparkMesh.setMatrixAt(i, _tmpDummy.matrix);
          }
          activeLavaSparkMesh.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < animatedSteamSheets.length; i++) {
          const sh = animatedSteamSheets[i];
          const cyc = (elapsed * 0.32 + sh.phase) % 1;
          sh.mesh.position.y = sh.baseY + cyc * 14;
          const wave = Math.sin(elapsed * 2.4 + sh.phase) * 0.16;
          sh.mesh.scale.set(sh.baseScaleX * (1 + wave), 1 + cyc * 0.65, 1);
          sh.mesh.rotation.z = wave * 0.6;
        }
      }

      // SNOW RECTA: Wrapping snowfall centered around the lead kart!
      if (currentTheme === 'snow_recta' && activeSnowPoints && activeSnowBaseOffsets) {
        const lead = kartPositions && kartPositions.length > 0 ? kartPositions[0] : null;
        const cxS = lead ? lead.x : 0;
        const cyS = lead ? lead.y + 8 : 220;
        const czS = lead ? lead.z : 0;
        const pos = activeSnowPoints.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const ox = activeSnowBaseOffsets[i * 3];
          const oy = activeSnowBaseOffsets[i * 3 + 1];
          const oz = activeSnowBaseOffsets[i * 3 + 2];
          const fallY = ((oy - elapsed * 10.5) % 44 + 44) % 44 - 14;
          const driftX = ox + Math.sin(elapsed * 1.4 + i * 0.7) * 2.8;
          const driftZ = oz + Math.cos(elapsed * 1.1 + i * 0.5) * 2.4;
          pos.setXYZ(i, cxS + driftX, cyS + fallY, czS + driftZ);
        }
        pos.needsUpdate = true;
      }

      // AUTUMN JUMP: Swirling cannon vortex rings + wind-reactive scattering autumn leaves!
      if (currentTheme === 'autumn_jump') {
        for (let i = 0; i < activeCannonVortex.length; i++) {
          const vr = activeCannonVortex[i];
          vr.rotation.z = elapsed * (3.2 + i * 0.8);
          const sc = 0.88 + 0.18 * Math.sin(elapsed * 5.2 + i * 1.4);
          vr.scale.setScalar(sc);
        }
        if (activeLeavesMesh && activeLeavesData.length > 0) {
          let dirty = false;
          for (let i = 0; i < activeLeavesData.length; i++) {
            const lf = activeLeavesData[i];
            if (kartPositions && kartPositions.length > 0) {
              for (let k = 0; k < kartPositions.length; k++) {
                const kp = kartPositions[k];
                if (kp.speed < 2.5) continue;
                const dx = lf.x - kp.x;
                const dz = lf.z - kp.z;
                const d2 = dx * dx + dz * dz;
                if (d2 < 6.8 * 6.8 && Math.abs(lf.y - kp.y) < 3.6) {
                  const inv = 1 / Math.max(0.5, Math.sqrt(d2));
                  const push = Math.min(18, 4.5 + kp.speed * 0.35);
                  lf.vx += dx * inv * push + (Math.random() - 0.5) * 5;
                  lf.vy += 4.2 + Math.random() * 4.5;
                  lf.vz += dz * inv * push + (Math.random() - 0.5) * 5;
                  lf.vrx = (Math.random() - 0.5) * 9;
                  lf.vry = (Math.random() - 0.5) * 9;
                  lf.disturbed = true;
                  dirty = true;
                }
              }
            }
            if (lf.disturbed) {
              lf.vy -= 7.2 * dt;
              lf.vx *= 1 - Math.min(0.6, 1.4 * dt);
              lf.vz *= 1 - Math.min(0.6, 1.4 * dt);
              lf.x += lf.vx * dt;
              lf.y += lf.vy * dt;
              lf.z += lf.vz * dt;
              lf.rx += lf.vrx * dt;
              lf.ry += lf.vry * dt;
              if (lf.y <= lf.by) {
                lf.y = lf.by;
                lf.vx = 0;
                lf.vy = 0;
                lf.vz = 0;
                lf.rx = -Math.PI / 2;
                lf.disturbed = false;
                // Gradually drift back to home spot after big wind bursts
                if ((lf.x - lf.bx) ** 2 + (lf.z - lf.bz) ** 2 > 18 * 18) {
                  lf.x = lf.bx;
                  lf.z = lf.bz;
                }
              }
              _tmpDummy.position.set(lf.x, lf.y, lf.z);
              _tmpDummy.rotation.set(lf.rx, lf.ry, lf.rz);
              _tmpDummy.scale.setScalar(lf.sc);
              _tmpDummy.updateMatrix();
              activeLeavesMesh.setMatrixAt(i, _tmpDummy.matrix);
              dirty = true;
            }
          }
          if (dirty) activeLeavesMesh.instanceMatrix.needsUpdate = true;
        }
      }

      // CRIMSON NIGHT: Periodic Giant Falling Boulder with warning pulse & impact trigger!
      if (
        currentTheme === 'crimson_night' &&
        activeCrimsonBoulderGroup &&
        activeCrimsonBoulderWarnRing &&
        kartPositions &&
        kartPositions.length > 0
      ) {
        const st = crimsonBoulderState;
        st.timer -= dt;
        if (st.phase === 'idle') {
          activeCrimsonBoulderGroup.visible = false;
          activeCrimsonBoulderWarnRing.visible = false;
          if (st.timer <= 0) {
            const lead = kartPositions[0];
            const aheadX = lead.x + Math.max(24, lead.speed * 1.15);
            const sample = lutPts.reduce(
              (best, p) => {
                const d = Math.abs(p.x - aheadX);
                return d < best.d ? { p, d } : best;
              },
              { p: lutPts[0], d: Infinity }
            ).p;
            st.targetX = sample.x;
            st.targetY = sample.y + 0.1;
            st.targetZ = Math.max(-halfW + 3.2, Math.min(halfW - 3.2, lead.z));
            st.phase = 'warn';
            st.timer = 1.45;
            st.warnSeq += 1;
            activeCrimsonBoulderWarnRing.position.set(st.targetX, st.targetY + 0.18, st.targetZ);
            activeCrimsonBoulderWarnRing.visible = true;
          }
        } else if (st.phase === 'warn') {
          const pulse = 0.72 + Math.abs(Math.sin(elapsed * 14)) * 0.42;
          activeCrimsonBoulderWarnRing.scale.setScalar(pulse);
          if (st.timer <= 0) {
            st.phase = 'fall';
            st.timer = 0.72;
            activeCrimsonBoulderGroup.visible = true;
          }
        } else if (st.phase === 'fall') {
          const frac = 1 - Math.max(0, st.timer / 0.72);
          const curY = st.targetY + 54 * (1 - frac * frac);
          activeCrimsonBoulderGroup.position.set(st.targetX, curY, st.targetZ);
          activeCrimsonBoulderGroup.rotation.x += dt * 4.5;
          activeCrimsonBoulderGroup.rotation.z += dt * 2.8;
          if (st.timer <= 0) {
            st.phase = 'settle';
            st.timer = 0.85;
            st.impactSeq += 1;
            st.impactX = st.targetX;
            st.impactY = st.targetY;
            st.impactZ = st.targetZ;
            activeCrimsonBoulderWarnRing.visible = false;
            activeCrimsonBoulderGroup.position.set(st.targetX, st.targetY + 2.4, st.targetZ);
          }
        } else if (st.phase === 'settle') {
          const sink = Math.max(0, 1 - st.timer / 0.85);
          activeCrimsonBoulderGroup.position.y = st.targetY + 2.4 - sink * 3.8;
          if (st.timer <= 0) {
            st.phase = 'idle';
            st.timer = 3.8;
            activeCrimsonBoulderGroup.visible = false;
          }
        }
      }
    },
    dispose: () => {
      clearTheme();
    },
  };
}
