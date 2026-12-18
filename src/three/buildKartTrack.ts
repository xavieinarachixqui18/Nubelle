import * as THREE from 'three';
import { AABB, KART_TRACK_ARENA } from './schoolMapData';

export type KartTrackTheme =
  | 'crimson'
  | 'snow'
  | 'dark_forest'
  | 'rocks'
  | 'underwater'
  | 'skate';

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
    desc: 'Asfalto rojo escolar clásico (doble de larga)',
    bannerTitle: 'META · PISTA ROJA (3 VUELTAS)',
  },
  {
    id: 'snow',
    label: 'Nevado',
    shortLabel: 'Nevado',
    emoji: '❄️',
    desc: 'Circuito helado entre pinos nevados y muñecos de nieve',
    bannerTitle: 'META · PISTA NEVADA (3 VUELTAS)',
  },
  {
    id: 'dark_forest',
    label: 'Bosque Oscuro',
    shortLabel: 'Bosque',
    emoji: '🌲',
    desc: 'Bosque nocturno con faros encendidos en los karts',
    bannerTitle: 'META · BOSQUE OSCURO (3 VUELTAS)',
  },
  {
    id: 'rocks',
    label: 'Rocas',
    shortLabel: 'Rocas',
    emoji: '🪨',
    desc: 'Cañón de tierra, grandes rocas y arcos de piedra',
    bannerTitle: 'META · PISTA DE ROCAS (3 VUELTAS)',
  },
  {
    id: 'underwater',
    label: 'Submarina',
    shortLabel: 'Submarina',
    emoji: '🐠',
    desc: 'Fondo marino con corales brillantes y burbujas',
    bannerTitle: 'META · PISTA SUBMARINA (3 VUELTAS)',
  },
  {
    id: 'skate',
    label: 'Skate',
    shortLabel: 'Skate',
    emoji: '🛹',
    desc: 'Pista de concreto con rampas quarter-pipe y rieles',
    bannerTitle: 'META · PISTA SKATE (3 VUELTAS)',
  },
];

export const KART_TRACK_CHOICES: KartTrackChoiceMeta[] = [
  {
    id: 'random',
    label: 'Circuito Aleatorio',
    shortLabel: 'Aleatoria',
    emoji: '🎲',
    desc: 'Cada vuelta cambia a una pista aleatoria distinta',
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
  dispose?: () => void;
}

export interface TurboPadSpec {
  x: number;
  z: number;
  radius: number;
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

export interface KartTrackSystem {
  curve: THREE.CatmullRomCurve3;
  trackWidth: number;
  turboPads: TurboPadSpec[];
  tomatoPickups: TomatoPickupSpec[];
  giantPurplePickup: GiantPurplePickupSpec;
  shieldPickups: ShieldPickupSpec[];
  theme: KartTrackTheme;
  setTheme: (nextTheme: KartTrackTheme) => void;
  tryCollectTomato: (x: number, z: number) => boolean;
  tryCollectGiantPurple: (x: number, z: number) => boolean;
  tryCollectShield: (x: number, z: number) => boolean;
  resetTomatoPickups: () => void;
  getStartTransform: (slotIndex: 0 | 1) => { x: number; z: number; yaw: number };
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
  speckA: string;
  speckB: string;
  edge: string;
  centerDash: string;
  bannerBg: string;
  bannerBorder: string;
  bannerText: string;
}

const ROAD_PALETTES: Record<KartTrackTheme, RoadPalette> = {
  crimson: {
    base: '#9e1f2c',
    speckA: 'rgba(65, 8, 14, 0.25)',
    speckB: 'rgba(255, 180, 190, 0.14)',
    edge: '#ffffff',
    centerDash: '#ffe9ee',
    bannerBg: '#6e0d1c',
    bannerBorder: '#ffd54f',
    bannerText: 'META · PISTA ROJA (3 VUELTAS)',
  },
  snow: {
    base: '#9dc7ea',
    speckA: 'rgba(255, 255, 255, 0.45)',
    speckB: 'rgba(72, 128, 184, 0.22)',
    edge: '#f4fbff',
    centerDash: '#ffffff',
    bannerBg: '#1b4978',
    bannerBorder: '#8ee6ff',
    bannerText: 'META · PISTA NEVADA (3 VUELTAS)',
  },
  dark_forest: {
    base: '#212730',
    speckA: 'rgba(10, 14, 18, 0.45)',
    speckB: 'rgba(110, 175, 120, 0.14)',
    edge: '#ffcf66',
    centerDash: '#ffe8a3',
    bannerBg: '#141a24',
    bannerBorder: '#ffb347',
    bannerText: 'META · BOSQUE OSCURO (3 VUELTAS)',
  },
  rocks: {
    base: '#9b6441',
    speckA: 'rgba(66, 36, 18, 0.3)',
    speckB: 'rgba(232, 188, 145, 0.2)',
    edge: '#f5dec2',
    centerDash: '#ffd99e',
    bannerBg: '#5a3622',
    bannerBorder: '#ffb86c',
    bannerText: 'META · PISTA DE ROCAS (3 VUELTAS)',
  },
  underwater: {
    base: '#176775',
    speckA: 'rgba(8, 52, 66, 0.32)',
    speckB: 'rgba(130, 248, 255, 0.22)',
    edge: '#7cf5ff',
    centerDash: '#d2fbff',
    bannerBg: '#0b4454',
    bannerBorder: '#69f0ff',
    bannerText: 'META · PISTA SUBMARINA (3 VUELTAS)',
  },
  skate: {
    base: '#7a808c',
    speckA: 'rgba(42, 46, 56, 0.24)',
    speckB: 'rgba(235, 242, 255, 0.16)',
    edge: '#ff4fa3',
    centerDash: '#47e6ff',
    bannerBg: '#1e1b2e',
    bannerBorder: '#ff4fa3',
    bannerText: 'META · PISTA SKATE (3 VUELTAS)',
  },
};

function createThemedRoadTexture(
  theme: KartTrackTheme,
  maxAniso: number
): THREE.CanvasTexture {
  const pal = ROAD_PALETTES[theme];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 360; i++) {
    const x = (i * 67 + 13) % 256;
    const y = (i * 107 + 21) % 256;
    ctx.fillStyle = i % 2 === 0 ? pal.speckA : pal.speckB;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = pal.edge;
  ctx.fillRect(0, 0, 12, 256);
  ctx.fillRect(244, 0, 12, 256);

  ctx.fillStyle = pal.centerDash;
  for (let y = 8; y < 256; y += 32) {
    ctx.fillRect(125, y, 6, 17);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 56);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createCheckeredTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      ctx.fillStyle = (x / sq + y / sq) % 2 === 0 ? '#ffffff' : '#1b1724';
      ctx.fillRect(x, y, sq, sq);
    }
  }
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
  const beamGeo = tg(new THREE.ConeGeometry(1.5, 9.0, 12, 1, true));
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
    beam.position.set(lx, 0.48, 5.85);
    beam.visible = false;
    bodyGroup.add(beam);
    beamMeshes.push(beam);

    const spot = new THREE.SpotLight(0xfff1c2, 0, 44, Math.PI / 4.6, 0.52, 1.15);
    spot.castShadow = false;
    spot.position.set(lx, 0.62, 1.38);
    spot.target.position.set(lx * 0.8, 0.1, 14.5);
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
  group.add(trackGroup);

  // 1. Doubled-Length Winding Closed Circuit (~900m perimeter, zero overlap with Campus/Av. del Sol)
  const rawPts = [
    new THREE.Vector3(cx - 16, 0.05, cz + 66),
    new THREE.Vector3(cx + 42, 0.05, cz + 66),
    new THREE.Vector3(cx + 96, 0.05, cz + 56),
    new THREE.Vector3(cx + 106, 0.05, cz + 18),
    new THREE.Vector3(cx + 68, 0.05, cz + 6),
    new THREE.Vector3(cx + 38, 0.05, cz + 26),
    new THREE.Vector3(cx + 10, 0.05, cz + 4),
    new THREE.Vector3(cx + 52, 0.05, cz - 28),
    new THREE.Vector3(cx + 98, 0.05, cz - 22),
    new THREE.Vector3(cx + 102, 0.05, cz - 64),
    new THREE.Vector3(cx + 48, 0.05, cz - 72),
    new THREE.Vector3(cx + 4, 0.05, cz - 46),
    new THREE.Vector3(cx - 32, 0.05, cz - 70),
    new THREE.Vector3(cx - 94, 0.05, cz - 66),
    new THREE.Vector3(cx - 104, 0.05, cz - 24),
    new THREE.Vector3(cx - 58, 0.05, cz - 14),
    new THREE.Vector3(cx - 54, 0.05, cz + 18),
    new THREE.Vector3(cx - 102, 0.05, cz + 24),
    new THREE.Vector3(cx - 96, 0.05, cz + 60),
  ];
  const curve = new THREE.CatmullRomCurve3(rawPts, true, 'catmullrom', 0.45);
  const trackWidth = 11.2;
  const SEGMENTS = 360;
  const halfW = trackWidth / 2;

  // Road Ribbon Geometry (shared across themes)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= SEGMENTS; i++) {
    const t = i / SEGMENTS;
    const pt = curve.getPointAt(t % 1);
    const tan = curve.getTangentAt(t % 1).normalize();
    const nx = -tan.z;
    const nz = tan.x;
    positions.push(pt.x - nx * halfW, 0.048, pt.z - nz * halfW);
    positions.push(pt.x + nx * halfW, 0.048, pt.z + nz * halfW);
    uvs.push(0, t);
    uvs.push(1, t);
    if (i < SEGMENTS) {
      const a = i * 2;
      const b = i * 2 + 1;
      const c = (i + 1) * 2;
      const d = (i + 1) * 2 + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const roadGeo = trackGeo(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const infieldGeo = trackGeo(new THREE.PlaneGeometry(246, 170));
  const checkerTex = trackTex(createCheckeredTexture(maxAnisotropy));
  const checkerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45 })
  );
  const scoldBubbleTex = trackTex(createScoldBubbleTexture(maxAnisotropy));

  // Static Outer Fence Colliders (never mutate on theme change!)
  const fenceGeo = trackGeo(new THREE.BoxGeometry(1.1, 1.5, 1.1));
  const fencePrimaryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.6 })
  );
  const fenceWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })
  );
  for (let x = cx - 122; x <= cx + 122; x += 8) {
    [cz - 85, cz + 85].forEach((fz) => {
      const m = new THREE.Mesh(
        fenceGeo,
        Math.abs(Math.round(x / 8)) % 2 === 0 ? fencePrimaryMat : fenceWhiteMat
      );
      m.position.set(x, 0.75, fz);
      trackGroup.add(m);
    });
  }
  for (let z = cz - 80; z <= cz + 80; z += 8) {
    [cx - 123, cx + 123].forEach((fx) => {
      const m = new THREE.Mesh(
        fenceGeo,
        Math.abs(Math.round(z / 8)) % 2 === 0 ? fencePrimaryMat : fenceWhiteMat
      );
      m.position.set(fx, 0.75, z);
      trackGroup.add(m);
    });
  }
  colliders.push(
    { id: 'kart-fence-n', minX: cx - 125, maxX: cx + 125, minZ: cz - 87, maxZ: cz - 84.5 },
    { id: 'kart-fence-s', minX: cx - 125, maxX: cx + 125, minZ: cz + 84.5, maxZ: cz + 87 },
    { id: 'kart-fence-w', minX: cx - 125, maxX: cx - 122.5, minZ: cz - 87, maxZ: cz + 87 },
    { id: 'kart-fence-e', minX: cx + 122.5, maxX: cx + 125, minZ: cz - 87, maxZ: cz + 87 }
  );

  // Start / Finish Transform Helper
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const startYaw = Math.atan2(startTan.x, startTan.z);

  const finishStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(trackWidth, 2.4)),
    checkerMat
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.rotation.z = -startYaw;
  finishStrip.position.set(startPt.x, 0.064, startPt.z);
  trackGroup.add(finishStrip);

  // 10 Equally Distributed Turbo Boost Pads around the doubled track
  const turboPads: TurboPadSpec[] = [];
  const padTValues = [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95];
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
  const padBaseGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.08, 2.6));
  const chevronGeo = trackGeo(new THREE.ConeGeometry(0.65, 1.1, 3));

  padTValues.forEach((ptVal) => {
    const p = curve.getPointAt(ptVal);
    const tg = curve.getTangentAt(ptVal).normalize();
    const padYaw = Math.atan2(tg.x, tg.z);
    const padG = new THREE.Group();
    padG.position.set(p.x, 0.06, p.z);
    padG.rotation.y = padYaw;

    const base = new THREE.Mesh(padBaseGeo, padMat);
    padG.add(base);
    const chev = new THREE.Mesh(chevronGeo, padArrowMat);
    chev.rotation.x = Math.PI / 2;
    chev.position.y = 0.09;
    padG.add(chev);

    trackGroup.add(padG);
    turboPads.push({ x: p.x, z: p.z, radius: 2.4 });
  });

  // 14 Collectable Trackside Tomatoes (start with 0, pick up up to 3, respawn after 6s)
  const tomatoPickups: TomatoPickupSpec[] = [];
  const tomatoSphereGeo = trackGeo(new THREE.SphereGeometry(0.42, 12, 10));
  const tomatoStemGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.18, 5));
  const tomatoRingGeo = trackGeo(new THREE.RingGeometry(0.48, 0.72, 18));
  const tomatoSphereMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf42c2c,
      emissive: 0x520404,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  const tomatoStemMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2ea043, roughness: 0.45 })
  );
  const tomatoRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffeb3b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );

  const TOMATO_COUNT = 14;
  for (let i = 0; i < TOMATO_COUNT; i++) {
    const tVal = (i + 0.35) / TOMATO_COUNT;
    const p = curve.getPointAt(tVal % 1);
    const tg = curve.getTangentAt(tVal % 1).normalize();
    const nx = -tg.z;
    const nz = tg.x;
    const laneOffset = i % 2 === 0 ? 2.65 : -2.65;
    const px = p.x + nx * laneOffset;
    const pz = p.z + nz * laneOffset;

    const holder = new THREE.Group();
    holder.position.set(px, 0.08, pz);

    const ring = new THREE.Mesh(tomatoRingGeo, tomatoRingMat);
    ring.rotation.x = -Math.PI / 2;
    holder.add(ring);

    const tMeshGroup = new THREE.Group();
    tMeshGroup.position.y = 0.62;
    const body = new THREE.Mesh(tomatoSphereGeo, tomatoSphereMat);
    body.scale.set(1.08, 0.9, 1.08);
    tMeshGroup.add(body);
    const stem = new THREE.Mesh(tomatoStemGeo, tomatoStemMat);
    stem.rotation.x = Math.PI;
    stem.position.y = 0.42;
    tMeshGroup.add(stem);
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

  // 1 Giant Purple Tomato Pickup (normal size before pickup, appears ONCE per race at t = 0.32)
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
  const gpPt = curve.getPointAt(0.32);
  const gpHolder = new THREE.Group();
  gpHolder.position.set(gpPt.x, 0.08, gpPt.z);
  const gpRing = new THREE.Mesh(tomatoRingGeo, purpleRingMat);
  gpRing.rotation.x = -Math.PI / 2;
  gpHolder.add(gpRing);
  const gpMeshGroup = new THREE.Group();
  gpMeshGroup.position.y = 0.65;
  const gpBody = new THREE.Mesh(tomatoSphereGeo, purpleTomatoMat);
  gpBody.scale.set(1.08, 0.9, 1.08);
  const gpStem = new THREE.Mesh(tomatoStemGeo, tomatoStemMat);
  gpStem.rotation.x = Math.PI;
  gpStem.position.y = 0.42;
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

  // 6 Respawning Track Shields (grant 2s immunity when activated)
  const shieldPickups: ShieldPickupSpec[] = [];
  const shieldCoreGeo = trackGeo(new THREE.OctahedronGeometry(0.48, 0));
  const shieldRimGeo = trackGeo(new THREE.TorusGeometry(0.56, 0.07, 6, 18));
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
  const SHIELD_COUNT = 6;
  for (let i = 0; i < SHIELD_COUNT; i++) {
    const tVal = (i + 0.18) / SHIELD_COUNT;
    const sp = curve.getPointAt(tVal % 1);
    const stg = curve.getTangentAt(tVal % 1).normalize();
    const snx = -stg.z;
    const snz = stg.x;
    const laneOffset = i % 2 === 0 ? -2.4 : 2.4;
    const sx = sp.x + snx * laneOffset;
    const sz = sp.z + snz * laneOffset;

    const sHolder = new THREE.Group();
    sHolder.position.set(sx, 0.08, sz);
    const sRing = new THREE.Mesh(tomatoRingGeo, purpleRingMat);
    sRing.rotation.x = -Math.PI / 2;
    sHolder.add(sRing);

    const sMeshGroup = new THREE.Group();
    sMeshGroup.position.y = 0.75;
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

  // Dynamic Theme Layer (road material, infield, arch banner, & 6 distinct environmental prop sets)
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

  // Sample perimeter prop slots outside the road ribbon cleanly (never on track!)
  const collectSafePropSpots = (count: number, minDist = 11.2, maxDist = 24): Array<[number, number, number]> => {
    const out: Array<[number, number, number]> = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const p = curve.getPointAt(t);
      const tg = curve.getTangentAt(t).normalize();
      const nx = -tg.z;
      const nz = tg.x;
      const side = i % 2 === 0 ? 1 : -1;
      const offset = minDist + ((i * 37) % 100) / 100 * (maxDist - minDist);
      const sx = p.x + nx * side * offset;
      const sz = p.z + nz * side * offset;
      if (Math.abs(sx - cx) > 116 || Math.abs(sz - cz) > 78) continue;

      // Reject if too close to any other track segment
      let tooCloseToRoad = false;
      for (let k = 0; k < 120; k++) {
        const cp = curve.getPointAt(k / 120);
        const dx = sx - cp.x;
        const dz = sz - cp.z;
        if (dx * dx + dz * dz < 8.4 * 8.4) {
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

  const buildThemeScene = (theme: KartTrackTheme) => {
    clearTheme();
    currentTheme = theme;

    // 1. Road Surface
    const roadTex = dtt(createThemedRoadTexture(theme, maxAnisotropy));
    const roadMat = dtm(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: theme === 'snow' ? 0.35 : theme === 'skate' ? 0.68 : 0.85,
        metalness: theme === 'snow' ? 0.1 : 0.02,
        side: THREE.DoubleSide,
      })
    );
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    themeGroup.add(roadMesh);

    // 2. Infield Ground
    const infieldColorMap: Record<KartTrackTheme, number> = {
      crimson: 0x4ca860,
      snow: 0xeaf6ff,
      dark_forest: 0x16241d,
      rocks: 0xc2956b,
      underwater: 0x124957,
      skate: 0x586270,
    };
    const infieldMat = dtm(
      new THREE.MeshStandardMaterial({
        color: infieldColorMap[theme],
        roughness: theme === 'snow' ? 0.55 : 0.92,
      })
    );
    const infield = new THREE.Mesh(infieldGeo, infieldMat);
    infield.rotation.x = -Math.PI / 2;
    infield.position.set(cx, 0.015, cz);
    infield.receiveShadow = true;
    themeGroup.add(infield);

    // 3. Finish Arch Banner
    const pillarColors: Record<KartTrackTheme, number> = {
      crimson: 0xd62439,
      snow: 0x2c7be5,
      dark_forest: 0x2f251e,
      rocks: 0x7c4a2d,
      underwater: 0x0e7490,
      skate: 0xff4fa3,
    };
    const archGroup = new THREE.Group();
    archGroup.position.set(startPt.x, 0, startPt.z);
    archGroup.rotation.y = startYaw;
    const pillarMat = dtm(
      new THREE.MeshStandardMaterial({ color: pillarColors[theme], roughness: 0.45 })
    );
    const postGeo = dtg(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 10));
    [-halfW - 0.5, halfW + 0.5].forEach((px) => {
      const post = new THREE.Mesh(postGeo, pillarMat);
      post.position.set(px, 2.7, 0);
      post.castShadow = true;
      archGroup.add(post);
    });
    const bannerTex = dtt(createThemedBannerTexture(theme, maxAnisotropy));
    const bannerMat = dtm(
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
    );
    const banner = new THREE.Mesh(
      dtg(new THREE.BoxGeometry(trackWidth + 1.8, 1.5, 0.45)),
      bannerMat
    );
    banner.position.set(0, 5.2, 0);
    addDarkEdges(banner);
    archGroup.add(banner);
    themeGroup.add(archGroup);

    // 4. Theme-Specific Scenery Props
    const propSpots = collectSafePropSpots(32, 10.6, 23);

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

      propSpots.slice(0, 10).forEach(([sx, sz, rot], idx) => {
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
          // Snowman!
          const b1 = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.85, 10, 10)), snowMat);
          b1.position.y = 0.75;
          g.add(b1);
          const b2 = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.62, 10, 10)), snowMat);
          b2.position.y = 1.9;
          g.add(b2);
          const scarf = new THREE.Mesh(dtg(new THREE.TorusGeometry(0.55, 0.12, 6, 12)), scarfMat);
          scarf.rotation.x = Math.PI / 2;
          scarf.position.y = 2.42;
          g.add(scarf);
          const head = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.45, 10, 10)), snowMat);
          head.position.y = 2.82;
          g.add(head);
          const nose = new THREE.Mesh(dtg(new THREE.ConeGeometry(0.08, 0.42, 6)), carrotMat);
          nose.rotation.x = Math.PI / 2;
          nose.position.set(0, 2.82, 0.56);
          g.add(nose);
        } else if (idx % 4 === 2) {
          const mound = new THREE.Mesh(moundGeo, snowMat);
          mound.scale.set(1.2, 0.65, 1.0);
          g.add(mound);
        } else {
          // Snow-capped Pine Tree
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 1.1;
          g.add(trunk);
          const c1 = new THREE.Mesh(coneLowGeo, frostPineMat);
          c1.position.y = 3.2;
          g.add(c1);
          const c2 = new THREE.Mesh(coneTopGeo, snowMat);
          c2.position.y = 5.0;
          g.add(c2);
        }
        themeGroup.add(g);
      });
    } else if (theme === 'dark_forest') {
      const darkPineMat = dtm(new THREE.MeshStandardMaterial({ color: 0x0d261a, roughness: 0.9 }));
      const barkMat = dtm(new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.92 }));
      const lanternPoleMat = dtm(new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.5 }));
      const glowLanternMat = dtm(
        new THREE.MeshStandardMaterial({
          color: 0xffe49e,
          emissive: 0xffa62b,
          emissiveIntensity: 1.6,
          roughness: 0.2,
        })
      );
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
      const postGeo = dtg(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8));
      const bulbGeo = dtg(new THREE.SphereGeometry(0.28, 8, 8));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 3 === 0) {
          // Trackside Warm Lantern Post (ambient luminaria)
          const post = new THREE.Mesh(postGeo, lanternPoleMat);
          post.position.y = 1.7;
          g.add(post);
          const bulb = new THREE.Mesh(bulbGeo, glowLanternMat);
          bulb.position.y = 3.55;
          g.add(bulb);
        } else {
          const trunk = new THREE.Mesh(trunkGeo, barkMat);
          trunk.position.y = 1.5;
          g.add(trunk);
          const c1 = new THREE.Mesh(foliageGeo, darkPineMat);
          c1.position.y = 4.4;
          g.add(c1);
          const mush = new THREE.Mesh(dtg(new THREE.SphereGeometry(0.32, 8, 6)), mushroomGlowMat);
          mush.scale.set(1.3, 0.65, 1.3);
          mush.position.set(1.1, 0.2, 0.4);
          g.add(mush);
        }
        themeGroup.add(g);
      });
    } else if (theme === 'rocks') {
      const rockMat = dtm(new THREE.MeshStandardMaterial({ color: 0x7e6d61, roughness: 0.92 }));
      const redRockMat = dtm(new THREE.MeshStandardMaterial({ color: 0xa65f44, roughness: 0.88 }));
      const boulderGeo = dtg(new THREE.DodecahedronGeometry(1.85, 0));
      const pillarGeo = dtg(new THREE.BoxGeometry(1.8, 5.8, 1.8));
      const archBeamGeo = dtg(new THREE.BoxGeometry(15.2, 1.5, 2.2));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        const b1 = new THREE.Mesh(boulderGeo, idx % 2 === 0 ? rockMat : redRockMat);
        b1.scale.set(1.1 + (idx % 3) * 0.35, 0.85 + (idx % 2) * 0.4, 1.2);
        b1.position.y = 1.1;
        b1.rotation.set(idx * 0.4, idx * 0.7, 0);
        b1.castShadow = true;
        g.add(b1);

        const b2 = new THREE.Mesh(boulderGeo, rockMat);
        b2.scale.set(0.6, 0.55, 0.6);
        b2.position.set(1.6, 0.55, 0.9);
        g.add(b2);
        themeGroup.add(g);
      });

      // 3 Dramatic Stone Canyon Arches spanning right over the track!
      [0.2, 0.5, 0.8].forEach((atVal) => {
        const ap = curve.getPointAt(atVal);
        const atg = curve.getTangentAt(atVal).normalize();
        const aYaw = Math.atan2(atg.x, atg.z);
        const arch = new THREE.Group();
        arch.position.set(ap.x, 0, ap.z);
        arch.rotation.y = aYaw;
        [-halfW - 1.3, halfW + 1.3].forEach((px) => {
          const pil = new THREE.Mesh(pillarGeo, redRockMat);
          pil.position.set(px, 2.9, 0);
          arch.add(pil);
        });
        const top = new THREE.Mesh(archBeamGeo, redRockMat);
        top.position.set(0, 6.1, 0);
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
      const branchGeo = dtg(new THREE.CylinderGeometry(0.18, 0.3, 2.6, 8));
      const bubbleGeo = dtg(new THREE.SphereGeometry(0.32, 10, 8));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;

        if (idx % 3 === 0) {
          // Coral Reef Cluster
          const cMat = coralMats[idx % coralMats.length];
          [-0.45, 0, 0.45].forEach((bx, bi) => {
            const br = new THREE.Mesh(branchGeo, cMat);
            br.position.set(bx, 1.2 + bi * 0.25, 0);
            br.rotation.z = bx * 0.5;
            g.add(br);
          });
        } else {
          // Tall Seaweed + Floating Pearl Bubbles
          const kelp = new THREE.Mesh(branchGeo, kelpMat);
          kelp.scale.set(0.8, 1.5, 0.8);
          kelp.position.y = 1.9;
          g.add(kelp);

          const bub = new THREE.Mesh(bubbleGeo, bubbleMat);
          bub.position.set(0, 2.8, 0);
          g.add(bub);
          animatedFloaters.push({
            mesh: bub,
            baseY: 2.8,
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
      const rampGeo = dtg(new THREE.BoxGeometry(4.4, 2.4, 6.4));
      const railGeo = dtg(new THREE.CylinderGeometry(0.11, 0.11, 7.2, 8));

      propSpots.forEach(([sx, sz, rot], idx) => {
        const g = new THREE.Group();
        g.position.set(sx, 0, sz);
        g.rotation.y = rot;
        if (idx % 2 === 0) {
          // Skatepark Quarter-Pipe Wedge
          const ramp = new THREE.Mesh(rampGeo, concreteMat);
          ramp.position.y = 1.1;
          ramp.rotation.z = 0.34;
          addDarkEdges(ramp);
          g.add(ramp);
          const coping = new THREE.Mesh(dtg(new THREE.BoxGeometry(0.35, 0.35, 6.45)), rampTrimMat);
          coping.position.set(-1.9, 1.95, 0);
          g.add(coping);
        } else {
          // Neon Cyan Grind Rail
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.rotation.x = Math.PI / 2;
          rail.position.y = 0.95;
          g.add(rail);
          [-2.8, 2.8].forEach((rz) => {
            const leg = new THREE.Mesh(dtg(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 6)), concreteMat);
            leg.position.set(0, 0.47, rz);
            g.add(leg);
          });
        }
        themeGroup.add(g);
      });
    }
  };

  // Initial Classic Theme
  buildThemeScene('crimson');

  // Pre-sample curve LUT (480 points) for fast, allocation-free closest-t & lap projection!
  const LUT_N = 480;
  const lutPts: THREE.Vector3[] = [];
  const lutTans: THREE.Vector3[] = [];
  for (let i = 0; i < LUT_N; i++) {
    const t = i / LUT_N;
    lutPts.push(curve.getPointAt(t));
    lutTans.push(curve.getTangentAt(t).normalize());
  }

  return {
    curve,
    trackWidth,
    turboPads,
    tomatoPickups,
    giantPurplePickup,
    shieldPickups,
    get theme() {
      return currentTheme;
    },
    setTheme: (nextTheme: KartTrackTheme) => {
      if (nextTheme === currentTheme) return;
      buildThemeScene(nextTheme);
    },
    tryCollectTomato: (x: number, z: number) => {
      for (let i = 0; i < tomatoPickups.length; i++) {
        const tp = tomatoPickups[i];
        if (tp.respawnTimer > 0) continue;
        const dx = x - tp.x;
        const dz = z - tp.z;
        if (dx * dx + dz * dz <= 2.35 * 2.35) {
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
      if (dx * dx + dz * dz <= 2.45 * 2.45) {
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
        if (dx * dx + dz * dz <= 2.35 * 2.35) {
          sp.respawnTimer = 8.0;
          sp.group.visible = false;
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
    },
    getStartTransform: (slotIndex: 0 | 1) => {
      const pt = curve.getPointAt(0);
      const tan = curve.getTangentAt(0).normalize();
      const nx = -tan.z;
      const nz = tan.x;
      const laneOffset = slotIndex === 0 ? -2.4 : 2.4;
      return {
        x: pt.x + nx * laneOffset - tan.x * 2.5,
        z: pt.z + nz * laneOffset - tan.z * 2.5,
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
          if (tp.respawnTimer <= 0) {
            tp.group.visible = true;
          }
        } else {
          tp.tomatoGroup.rotation.y = elapsed * 2.4 + i;
          tp.tomatoGroup.position.y = 0.62 + Math.sin(elapsed * 3.4 + i) * 0.14;
        }
      }
      if (!giantPurplePickup.collected) {
        giantPurplePickup.tomatoGroup.rotation.y = elapsed * 3.2;
        giantPurplePickup.tomatoGroup.position.y = 0.68 + Math.sin(elapsed * 4.2) * 0.18;
      }
      for (let i = 0; i < shieldPickups.length; i++) {
        const sp = shieldPickups[i];
        if (sp.respawnTimer > 0) {
          sp.respawnTimer = Math.max(0, sp.respawnTimer - dt);
          if (sp.respawnTimer <= 0) {
            sp.group.visible = true;
          }
        } else {
          sp.shieldGroup.rotation.y = elapsed * 2.8 + i;
          sp.shieldGroup.position.y = 0.75 + Math.sin(elapsed * 3.6 + i) * 0.16;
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
