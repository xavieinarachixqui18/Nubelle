import * as THREE from 'three';

export const WINDOW_DUEL_ARENA = {
  cx: -520,
  cz: -460,
  width: 44,
  depth: 86,
  streetHalfWidth: 7.4,
  durationSec: 65,
} as const;

export type WindowDuelWeaponId = 'mazo' | 'manzana' | 'escoba' | 'corazon';

export interface WindowDuelWeaponOption {
  id: WindowDuelWeaponId;
  name: string;
  emoji: string;
  desc: string;
  color: string;
}

export const WINDOW_DUEL_WEAPONS: WindowDuelWeaponOption[] = [
  {
    id: 'mazo',
    name: 'Mazo Gigante',
    emoji: '🔨',
    desc: 'Impacto demoledor con ondas de cristal',
    color: '#d97706',
  },
  {
    id: 'manzana',
    name: 'Asta Manzanota',
    emoji: '🍎',
    desc: 'Lanza coronada con manzana gigante',
    color: '#dc2626',
  },
  {
    id: 'escoba',
    name: 'Escoba Greñuda',
    emoji: '🧹',
    desc: 'Pelos sucios y greñudos de barrida salvaje',
    color: '#65a30d',
  },
  {
    id: 'corazon',
    name: 'Asta Corazón Arcoíris',
    emoji: '🌈',
    desc: 'Báculo brillante con corazón arcoíris',
    color: '#ec4899',
  },
];

export type WindowBreakStyle = 'starburst' | 'cascade' | 'rainbow_pop' | 'spiral_blast';

export interface StreetBreakableWindow {
  index: number;
  houseIndex: number;
  floor: 1 | 2;
  x: number;
  y: number;
  z: number;
  normalX: number;
  broken: boolean;
  shakeTimer: number;
  points: number;
  breakStyle: WindowBreakStyle;
  tintColor: number;
  frameGroup: THREE.Group;
  glassMesh: THREE.Mesh;
  mullionsGroup: THREE.Group;
}

export interface StreetStinkyTomato {
  index: number;
  x: number;
  y: number;
  z: number;
  available: boolean;
  respawnTimer: number;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
}

export interface RooftopDogActor {
  index: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  agitationTimer: number;
  barkBubbleTimer: number;
  root: THREE.Group;
  head: THREE.Group;
  tail: THREE.Mesh;
  barkSprite: THREE.Sprite;
}

interface SolidBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

interface WalkSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  getY: (x: number, z: number) => number;
}

export type PolicePhase = 'clear' | 'warning' | 'patrol';

export interface WindowDuelArenaSystem {
  group: THREE.Group;
  windows: StreetBreakableWindow[];
  tomatoes: StreetStinkyTomato[];
  dogs: RooftopDogActor[];
  getSpawnPos: (slot: number) => { x: number; y: number; z: number; yaw: number };
  getRoofSpectatorPos: (slot: number) => { x: number; y: number; z: number; yaw: number };
  isInBounds: (x: number, z: number) => boolean;
  collidesAt: (x: number, y: number, z: number, radius: number) => boolean;
  sampleFloorAt: (x: number, y: number, z: number) => number | null;
  hitNearestWindow: (
    x: number,
    y: number,
    z: number,
    yaw: number,
    maxDist?: number
  ) => StreetBreakableWindow | null;
  breakWindowByIndex: (index: number) => StreetBreakableWindow | null;
  collectNearestTomato: (x: number, y: number, z: number, radius?: number) => boolean;
  petNearestDog: (x: number, y: number, z: number, radius?: number) => RooftopDogActor | null;
  agitateRandomDogs: (count?: number, duration?: number) => void;
  setPoliceVisual: (phase: PolicePhase, elapsed: number, focusX?: number, focusZ?: number) => void;
  repairAll: () => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

/** Builds a 3D handheld weapon mesh ready to attach to `rig.rightArmGroup`. */
export function buildWindowDuelWeaponMesh(weaponId: WindowDuelWeaponId): THREE.Group {
  const root = new THREE.Group();
  root.name = `WindowDuelWeapon_${weaponId}`;

  if (weaponId === 'mazo') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 1.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.7 })
    );
    shaft.position.set(0, 0, 0.65);
    shaft.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.78, 12),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.65, roughness: 0.32 })
    );
    head.position.set(0, 0, 1.42);
    head.rotation.z = Math.PI / 2;
    const bandA = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.28 })
    );
    bandA.position.set(-0.24, 0, 1.42);
    bandA.rotation.z = Math.PI / 2;
    const bandB = bandA.clone();
    bandB.position.set(0.24, 0, 1.42);
    root.add(shaft, head, bandA, bandB);
    return root;
  }

  if (weaponId === 'manzana') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 1.78, 8),
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.55 })
    );
    pole.position.set(0, 0, 0.76);
    pole.rotation.x = Math.PI / 2;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.028, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 })
    );
    collar.position.set(0, 0, 1.48);
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x991b1b,
        emissiveIntensity: 0.24,
        roughness: 0.25,
      })
    );
    apple.scale.set(1.06, 0.96, 1.06);
    apple.position.set(0, 0.02, 1.78);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.05, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 })
    );
    leaf.position.set(0.12, 0.34, 1.82);
    leaf.rotation.z = 0.4;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.7 })
    );
    stem.position.set(0, 0.36, 1.78);
    root.add(pole, collar, apple, leaf, stem);
    return root;
  }

  if (weaponId === 'escoba') {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.048, 1.7, 7),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 })
    );
    handle.position.set(0, 0, 0.72);
    handle.rotation.x = Math.PI / 2;
    const twine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.15, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x4b3d2a, roughness: 0.95 })
    );
    twine.position.set(0, 0, 1.44);
    twine.rotation.x = Math.PI / 2;
    root.add(handle, twine);

    // Wild, dirty, disheveled splayed bristles ("pelos sucios y greñudos")
    const dirtyMats = [
      new THREE.MeshStandardMaterial({ color: 0x6d5c43, roughness: 0.98 }),
      new THREE.MeshStandardMaterial({ color: 0x4e4637, roughness: 0.98 }),
      new THREE.MeshStandardMaterial({ color: 0x857554, roughness: 0.96 }),
      new THREE.MeshStandardMaterial({ color: 0x3f3a32, roughness: 0.98 }),
    ];
    const tuftGeo = new THREE.ConeGeometry(0.055, 0.56, 5);
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + (i % 3) * 0.18;
      const spread = 0.09 + (i % 4) * 0.065;
      const tuft = new THREE.Mesh(tuftGeo, dirtyMats[i % dirtyMats.length]);
      tuft.position.set(Math.cos(ang) * spread, Math.sin(ang) * spread, 1.72 + (i % 3) * 0.05);
      tuft.rotation.x = Math.PI / 2 + Math.sin(ang) * (0.34 + (i % 3) * 0.14);
      tuft.rotation.z = -Math.cos(ang) * (0.36 + (i % 2) * 0.16);
      tuft.scale.set(0.85 + (i % 3) * 0.25, 0.9 + (i % 4) * 0.15, 0.85);
      root.add(tuft);
    }
    return root;
  }

  // 'corazon': Asta con Corazón de Arcoíris gigante en la punta
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.052, 1.78, 8),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35, metalness: 0.25 })
  );
  staff.position.set(0, 0, 0.76);
  staff.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.025, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 })
  );
  ring.position.set(0, 0, 1.48);

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.34);
  heartShape.bezierCurveTo(0.42, -0.08, 0.46, 0.34, 0.2, 0.36);
  heartShape.bezierCurveTo(0.06, 0.37, 0, 0.22, 0, 0.16);
  heartShape.bezierCurveTo(0, 0.22, -0.06, 0.37, -0.2, 0.36);
  heartShape.bezierCurveTo(-0.46, 0.34, -0.42, -0.08, 0, -0.34);
  const rainbowCanvas = document.createElement('canvas');
  rainbowCanvas.width = 64;
  rainbowCanvas.height = 64;
  const rctx = rainbowCanvas.getContext('2d')!;
  const stripes = ['#ff2e63', '#ff7b00', '#ffe600', '#22d366', '#2563eb', '#9333ea'];
  stripes.forEach((col, idx) => {
    rctx.fillStyle = col;
    rctx.fillRect(0, idx * (64 / stripes.length), 64, Math.ceil(64 / stripes.length) + 1);
  });
  const rTex = new THREE.CanvasTexture(rainbowCanvas);
  rTex.colorSpace = THREE.SRGBColorSpace;
  rTex.needsUpdate = true;
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  heartGeo.center();
  const heartMesh = new THREE.Mesh(
    heartGeo,
    new THREE.MeshStandardMaterial({
      map: rTex,
      emissive: 0xff69b4,
      emissiveIntensity: 0.32,
      roughness: 0.25,
    })
  );
  heartMesh.position.set(0, 0.05, 1.84);
  root.add(staff, ring, heartMesh);
  return root;
}

function createCobblestoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a4540';
  ctx.fillRect(0, 0, 256, 256);
  const stonePalette = ['#7c746b', '#6d665e', '#8b8175', '#5e5851', '#948779', '#75685d'];
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 18;
    const cols = 6;
    const colW = 256 / cols;
    for (let k = -1; k <= cols; k++) {
      const sx = k * colW + offset + 3;
      const sy = r * rowH + 3;
      const sw = colW - 6;
      const sh = rowH - 6;
      ctx.fillStyle = stonePalette[Math.abs(r * 7 + k * 5) % stonePalette.length];
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,248,236,0.16)';
      ctx.fillRect(sx + 4, sy + 2, sw - 8, 4);
      ctx.fillStyle = 'rgba(25,20,16,0.28)';
      ctx.fillRect(sx + 4, sy + sh - 4, sw - 8, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 16);
  tex.needsUpdate = true;
  return tex;
}

function createSidewalkStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c9b39b';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(92,74,56,0.38)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 18);
  tex.needsUpdate = true;
  return tex;
}

function createBarkBubbleSprite(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fffbeb';
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 74, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¡GUAU GUAU!', 128, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.3, 0.86, 1);
  sprite.visible = false;
  return sprite;
}

function createMexicanBannerSprite(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🇲🇽 CALLE ROMPEVENTANAS 🇲🇽', 256, 56);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('¡Cuidado con la Policía y los Perritos del Techo!', 256, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildWindowDuelArena({
  maxAnisotropy = 4,
}: {
  maxAnisotropy?: number;
} = {}): WindowDuelArenaSystem {
  const { cx, cz, width, depth, streetHalfWidth } = WINDOW_DUEL_ARENA;
  const halfW = width / 2;
  const halfD = depth / 2;

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const tt = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const group = new THREE.Group();
  group.name = 'WindowDuelMexicanStreet';
  group.visible = false;

  const solidBoxes: SolidBox[] = [];
  const walkSurfaces: WalkSurface[] = [];
  const windows: StreetBreakableWindow[] = [];
  const tomatoes: StreetStinkyTomato[] = [];
  const dogs: RooftopDogActor[] = [];

  // 1. Stone Cobblestone Street + Sidewalks + End Barriers
  const cobbleTex = tt(createCobblestoneTexture());
  cobbleTex.anisotropy = Math.min(8, maxAnisotropy);
  const cobbleMat = tm(new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.88 }));
  const sidewalkTex = tt(createSidewalkStoneTexture());
  const sidewalkMat = tm(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.82 }));
  const curbMat = tm(new THREE.MeshStandardMaterial({ color: 0x9b8c7c, roughness: 0.85 }));

  const road = new THREE.Mesh(
    tg(new THREE.PlaneGeometry(streetHalfWidth * 2 + 1.2, depth + 8)),
    cobbleMat
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(cx, 0.01, cz);
  road.receiveShadow = true;
  group.add(road);

  // Sidewalks on West and East sides
  const sideW = halfW - streetHalfWidth + 1.2;
  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(
      tg(new THREE.BoxGeometry(sideW, 0.22, depth + 8)),
      sidewalkMat
    );
    const sx = cx + side * (streetHalfWidth + sideW / 2 - 0.2);
    sw.position.set(sx, 0.11, cz);
    sw.receiveShadow = true;
    const curb = new THREE.Mesh(
      tg(new THREE.BoxGeometry(0.45, 0.26, depth + 8)),
      curbMat
    );
    curb.position.set(cx + side * (streetHalfWidth - 0.1), 0.13, cz);
    group.add(sw, curb);

    walkSurfaces.push({
      minX: sx - sideW / 2,
      maxX: sx + sideW / 2,
      minZ: cz - halfD - 2,
      maxZ: cz + halfD + 2,
      getY: () => 0.22,
    });
  });

  // North & South Mexican wrought-iron arches sealing the street arena
  const bannerTex = tt(createMexicanBannerSprite());
  const bannerMat = tm(new THREE.MeshBasicMaterial({ map: bannerTex }));
  const stoneGateMat = tm(new THREE.MeshStandardMaterial({ color: 0xb99d7c, roughness: 0.82 }));
  [-1, 1].forEach((endSide) => {
    const ez = cz + endSide * (halfD - 1.5);
    const pillarL = new THREE.Mesh(tg(new THREE.BoxGeometry(1.5, 6.4, 1.5)), stoneGateMat);
    pillarL.position.set(cx - streetHalfWidth - 0.8, 3.2, ez);
    const pillarR = pillarL.clone();
    pillarR.position.set(cx + streetHalfWidth + 0.8, 3.2, ez);
    const lintel = new THREE.Mesh(
      tg(new THREE.BoxGeometry(streetHalfWidth * 2 + 3.2, 2.2, 0.9)),
      bannerMat
    );
    lintel.position.set(cx, 5.4, ez);
    const lowFence = new THREE.Mesh(
      tg(new THREE.BoxGeometry(streetHalfWidth * 2, 1.25, 0.45)),
      stoneGateMat
    );
    lowFence.position.set(cx, 0.62, ez);
    group.add(pillarL, pillarR, lintel, lowFence);
  });

  // 2. Mexican Colorful Houses (4 per side, 1 & 2 stories, ALL with doors, windows & walkable roofs!)
  const housePalette = [
    0xd96441, // Terracotta
    0xd93b7a, // Rosa Mexicano / Bugambilia
    0x2766b8, // Azul Añil
    0xe5a92a, // Amarillo Ocre
    0x2e8f65, // Verde Agave
    0xe87722, // Naranja Cempasúchil
    0xf0dbc0, // Crema Colonial
    0x1b9aa0, // Turquesa Colonial
  ];
  const doorWoodMat = tm(new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.72 }));
  const doorTrimMat = tm(new THREE.MeshStandardMaterial({ color: 0x3b2210, roughness: 0.75 }));
  const frameWoodMat = tm(new THREE.MeshStandardMaterial({ color: 0x61381c, roughness: 0.65 }));
  const stairStoneMat = tm(new THREE.MeshStandardMaterial({ color: 0xb6a28c, roughness: 0.82 }));
  const ironRailMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 }));
  const parapetMat = tm(new THREE.MeshStandardMaterial({ color: 0xead8c0, roughness: 0.84 }));
  const terraceTileMat = tm(new THREE.MeshStandardMaterial({ color: 0xa64b35, roughness: 0.78 }));
  const potClayMat = tm(new THREE.MeshStandardMaterial({ color: 0xb85232, roughness: 0.8 }));
  const flowerLeavesMat = tm(new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.7 }));
  const flowerPinkMat = tm(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.55 }));

  const glassTints = [0x8fe6ff, 0xa5f3fc, 0xbae6fd, 0xfde68a];
  const breakStyles: WindowBreakStyle[] = [
    'starburst',
    'cascade',
    'rainbow_pop',
    'spiral_blast',
  ];

  const roofSpecs: Array<{
    x: number;
    y: number;
    z: number;
    facingSign: number;
    hasDog: boolean;
  }> = [];

  const houseCountPerSide = 4;
  const houseSpanZ = 17.5;
  const zStarts = [-26.5, -8.8, 8.8, 26.5];

  const addDestructibleWindow = (
    houseIdx: number,
    floor: 1 | 2,
    wx: number,
    wy: number,
    wz: number,
    facingSign: number
  ) => {
    const idx = windows.length;
    const tint = glassTints[idx % glassTints.length];
    const breakStyle = breakStyles[idx % breakStyles.length];
    const fg = new THREE.Group();
    fg.position.set(wx, wy, wz);
    fg.rotation.y = facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;

    const wW = floor === 2 ? 2.15 : 2.35;
    const wH = floor === 2 ? 1.85 : 2.05;

    // Outer colonial wood frame (4 bars)
    const topBar = new THREE.Mesh(tg(new THREE.BoxGeometry(wW + 0.24, 0.16, 0.22)), frameWoodMat);
    topBar.position.set(0, wH / 2 + 0.04, 0);
    const botSill = new THREE.Mesh(tg(new THREE.BoxGeometry(wW + 0.36, 0.2, 0.34)), stairStoneMat);
    botSill.position.set(0, -wH / 2 - 0.05, 0.06);
    const leftBar = new THREE.Mesh(tg(new THREE.BoxGeometry(0.15, wH, 0.22)), frameWoodMat);
    leftBar.position.set(-wW / 2 - 0.04, 0, 0);
    const rightBar = leftBar.clone();
    rightBar.position.set(wW / 2 + 0.04, 0, 0);
    fg.add(topBar, botSill, leftBar, rightBar);

    // Translucent glass pane
    const glassMat = tm(
      new THREE.MeshStandardMaterial({
        color: tint,
        emissive: tint,
        emissiveIntensity: 0.24,
        transparent: true,
        opacity: 0.78,
        roughness: 0.12,
        metalness: 0.25,
      })
    );
    const glassMesh = new THREE.Mesh(tg(new THREE.BoxGeometry(wW - 0.06, wH - 0.06, 0.07)), glassMat);
    fg.add(glassMesh);

    // Mullions (window crossbars)
    const mullionsGroup = new THREE.Group();
    const vBar = new THREE.Mesh(tg(new THREE.BoxGeometry(0.06, wH - 0.06, 0.1)), frameWoodMat);
    const hBar = new THREE.Mesh(tg(new THREE.BoxGeometry(wW - 0.06, 0.06, 0.1)), frameWoodMat);
    mullionsGroup.add(vBar, hBar);
    fg.add(mullionsGroup);

    group.add(fg);

    windows.push({
      index: idx,
      houseIndex: houseIdx,
      floor,
      x: wx,
      y: wy,
      z: wz,
      normalX: facingSign,
      broken: false,
      shakeTimer: 0,
      points: floor === 2 ? 2 : 1,
      breakStyle,
      tintColor: tint,
      frameGroup: fg,
      glassMesh,
      mullionsGroup,
    });
  };

  let houseIdx = 0;
  [-1, 1].forEach((side, sideIdx) => {
    const facingSign = -side; // West houses face East (+1), East houses face West (-1)
    const houseW = 10.6;
    const houseCenterX = cx + side * (streetHalfWidth + 3.2 + houseW / 2);
    const frontWallX = houseCenterX + facingSign * (houseW / 2);

    for (let i = 0; i < houseCountPerSide; i++) {
      const hz = cz + zStarts[i];
      const isTwoStory = (i + sideIdx) % 2 === 0 || i === 1;
      const houseH = isTwoStory ? 8.2 : 4.6;
      const colorHex = housePalette[(houseIdx * 3 + sideIdx) % housePalette.length];
      const wallMat = tm(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 }));

      // Main house mass
      const body = new THREE.Mesh(
        tg(new THREE.BoxGeometry(houseW, houseH, houseSpanZ - 2.6)),
        wallMat
      );
      body.position.set(houseCenterX, 0.22 + houseH / 2, hz);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const hMinX = houseCenterX - houseW / 2;
      const hMaxX = houseCenterX + houseW / 2;
      const hMinZ = hz - (houseSpanZ - 2.6) / 2;
      const hMaxZ = hz + (houseSpanZ - 2.6) / 2;
      solidBoxes.push({
        minX: hMinX,
        maxX: hMaxX,
        minY: 0.2,
        maxY: 0.22 + houseH,
        minZ: hMinZ,
        maxZ: hMaxZ,
      });

      // Walkable Mexican tiled rooftop ("azotea")
      const roofY = 0.22 + houseH;
      const roofDeck = new THREE.Mesh(
        tg(new THREE.BoxGeometry(houseW - 0.15, 0.18, houseSpanZ - 2.75)),
        terraceTileMat
      );
      roofDeck.position.set(houseCenterX, roofY + 0.04, hz);
      roofDeck.receiveShadow = true;
      group.add(roofDeck);

      // Low Mexican pretil parapet on back and sides
      const parapetFront = new THREE.Mesh(
        tg(new THREE.BoxGeometry(0.28, 0.55, houseSpanZ - 2.6)),
        parapetMat
      );
      parapetFront.position.set(frontWallX - facingSign * 0.14, roofY + 0.35, hz);
      group.add(parapetFront);

      walkSurfaces.push({
        minX: hMinX - 0.2,
        maxX: hMaxX + 0.2,
        minZ: hMinZ - 0.2,
        maxZ: hMaxZ + 0.2,
        getY: () => roofY + 0.13,
      });

      // Wooden colonial Door on every house (center)
      const doorFrame = new THREE.Mesh(
        tg(new THREE.BoxGeometry(0.22, 2.75, 1.8)),
        doorTrimMat
      );
      doorFrame.position.set(frontWallX + facingSign * 0.05, 1.6, hz);
      const doorPanel = new THREE.Mesh(
        tg(new THREE.BoxGeometry(0.24, 2.55, 1.52)),
        doorWoodMat
      );
      doorPanel.position.set(frontWallX + facingSign * 0.08, 1.5, hz);
      group.add(doorFrame, doorPanel);

      // Colonial flower pots flanking the door
      [-1.5, 1.5].forEach((pzOff) => {
        const pot = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.26, 0.18, 0.42, 8)), potClayMat);
        pot.position.set(frontWallX + facingSign * 0.45, 0.43, hz + pzOff);
        const bush = new THREE.Mesh(tg(new THREE.SphereGeometry(0.32, 7, 6)), flowerLeavesMat);
        bush.position.set(frontWallX + facingSign * 0.45, 0.72, hz + pzOff);
        const bloom = new THREE.Mesh(tg(new THREE.SphereGeometry(0.14, 6, 5)), flowerPinkMat);
        bloom.position.set(frontWallX + facingSign * 0.52, 0.92, hz + pzOff);
        group.add(pot, bush, bloom);
      });

      // 2 Breakable Ground-Floor Windows flanking the door (always reachable!)
      addDestructibleWindow(houseIdx, 1, frontWallX + facingSign * 0.08, 2.15, hz - 4.0, facingSign);
      addDestructibleWindow(houseIdx, 1, frontWallX + facingSign * 0.08, 2.15, hz + 4.0, facingSign);

      // 2nd Floor Windows + Balcony + Exterior Stone Stairs on every 2-story house!
      if (isTwoStory) {
        // Walkable upper balcony ledge so players can walk along 2nd-floor windows & up to the roof!
        const balcY = 4.65;
        const balcW = 2.0;
        const balcD = houseSpanZ - 3.0;
        const balcX = frontWallX + facingSign * (balcW / 2);
        const balcMesh = new THREE.Mesh(
          tg(new THREE.BoxGeometry(balcW, 0.24, balcD)),
          parapetMat
        );
        balcMesh.position.set(balcX, balcY, hz);
        const railFront = new THREE.Mesh(
          tg(new THREE.BoxGeometry(0.08, 0.72, balcD)),
          ironRailMat
        );
        railFront.position.set(frontWallX + facingSign * (balcW - 0.08), balcY + 0.45, hz);
        group.add(balcMesh, railFront);

        walkSurfaces.push({
          minX: balcX - balcW / 2,
          maxX: balcX + balcW / 2,
          minZ: hz - balcD / 2,
          maxZ: hz + balcD / 2,
          getY: () => balcY + 0.12,
        });

        // 2nd-floor breakable windows (bonus 2 pts!)
        addDestructibleWindow(houseIdx, 2, frontWallX + facingSign * 0.08, 6.2, hz - 3.7, facingSign);
        addDestructibleWindow(houseIdx, 2, frontWallX + facingSign * 0.08, 6.2, hz + 3.7, facingSign);

        // Exterior ramp/staircase connecting sidewalk (0.22m) -> 2nd-floor balcony (4.77m) -> rooftop (8.55m)
        const sX = frontWallX + facingSign * 1.1;
        const lowerRampZ0 = hz + balcD / 2 + 0.2;
        const lowerRampZ1 = lowerRampZ0 + 5.4;
        const stepCount = 10;
        for (let s = 0; s < stepCount; s++) {
          const frac = (s + 0.5) / stepCount;
          const sy = 0.22 + frac * (balcY + 0.12 - 0.22);
          const sz = THREE.MathUtils.lerp(lowerRampZ1, lowerRampZ0, frac);
          const stepMesh = new THREE.Mesh(
            tg(new THREE.BoxGeometry(1.5, 0.38, 0.62)),
            stairStoneMat
          );
          stepMesh.position.set(sX, sy - 0.15, sz);
          group.add(stepMesh);
        }
        walkSurfaces.push({
          minX: sX - 0.85,
          maxX: sX + 0.85,
          minZ: lowerRampZ0 - 0.2,
          maxZ: lowerRampZ1 + 0.2,
          getY: (_wx, wz) => {
            const tRamp = THREE.MathUtils.clamp(
              (lowerRampZ1 - wz) / (lowerRampZ1 - lowerRampZ0),
              0,
              1
            );
            return 0.22 + tRamp * (balcY + 0.12 - 0.22);
          },
        });

        // Upper ramp along back side of balcony up to rooftop
        const upperZ0 = hz - balcD / 2;
        const upperZ1 = hz + balcD / 2 - 2.0;
        const roofRampX = frontWallX + facingSign * 0.85;
        const uSteps = 8;
        for (let s = 0; s < uSteps; s++) {
          const frac = (s + 0.5) / uSteps;
          const sy = balcY + 0.12 + frac * (roofY + 0.13 - (balcY + 0.12));
          const sz = THREE.MathUtils.lerp(upperZ1, upperZ0, frac);
          const uMesh = new THREE.Mesh(
            tg(new THREE.BoxGeometry(1.2, 0.34, 0.65)),
            stairStoneMat
          );
          uMesh.position.set(roofRampX, sy - 0.15, sz);
          group.add(uMesh);
        }
        walkSurfaces.push({
          minX: roofRampX - 0.7,
          maxX: roofRampX + 0.7,
          minZ: upperZ0 - 0.2,
          maxZ: upperZ1 + 0.2,
          getY: (_wx, wz) => {
            const tRamp = THREE.MathUtils.clamp(
              (upperZ1 - wz) / (upperZ1 - upperZ0),
              0,
              1
            );
            return balcY + 0.12 + tRamp * (roofY + 0.13 - (balcY + 0.12));
          },
        });
      }

      roofSpecs.push({
        x: frontWallX - facingSign * 1.15,
        y: roofY + 0.14,
        z: hz,
        facingSign,
        hasDog: i === 0 || i === 2,
      });

      houseIdx++;
    }
  });

  // 3. Festive Mexican Papel Picado Banners overhead across the street
  const picadoColors = [0xff2e7a, 0x22c55e, 0xfacc15, 0x06b6d4, 0xf97316, 0xa855f7];
  const picadoMats = picadoColors.map((col) =>
    tm(new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }))
  );
  const ropeMat = tm(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
  const picadoGroups: THREE.Group[] = [];
  [-28, -14, 0, 14, 28].forEach((pz, rowIdx) => {
    const pg = new THREE.Group();
    const yBase = 8.9 + (rowIdx % 2) * 0.7;
    const stringMesh = new THREE.Mesh(
      tg(new THREE.CylinderGeometry(0.03, 0.03, streetHalfWidth * 2 + 7, 6)),
      ropeMat
    );
    stringMesh.rotation.z = Math.PI / 2;
    stringMesh.position.set(cx, yBase, cz + pz);
    pg.add(stringMesh);

    const flags = 13;
    for (let f = 0; f < flags; f++) {
      const fx = cx - streetHalfWidth - 2.6 + (f / (flags - 1)) * (streetHalfWidth * 2 + 5.2);
      const sag = Math.sin((f / (flags - 1)) * Math.PI) * 0.65;
      const flag = new THREE.Mesh(
        tg(new THREE.PlaneGeometry(0.95, 0.72)),
        picadoMats[(f + rowIdx) % picadoMats.length]
      );
      flag.position.set(fx, yBase - 0.36 - sag, cz + pz);
      flag.name = 'PicadoFlag';
      pg.add(flag);
    }
    group.add(pg);
    picadoGroups.push(pg);
  });

  // 4. Rooftop Dogs ("perritos en el techo") peeking down & ready to be petted by spectators!
  const dogFurColors = [0xd99b52, 0xf3e5ab, 0x7c4a24, 0x475569];
  const dogSpotMat = tm(new THREE.MeshStandardMaterial({ color: 0x261a10, roughness: 0.78 }));
  const dogCollarMat = tm(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
  roofSpecs
    .filter((r) => r.hasDog)
    .slice(0, 4)
    .forEach((spec, idx) => {
      const dRoot = new THREE.Group();
      const furMat = tm(
        new THREE.MeshStandardMaterial({
          color: dogFurColors[idx % dogFurColors.length],
          roughness: 0.75,
        })
      );
      const body = new THREE.Mesh(tg(new THREE.BoxGeometry(0.58, 0.46, 0.86)), furMat);
      body.position.set(0, 0.42, 0);
      dRoot.add(body);

      const legGeo = tg(new THREE.CylinderGeometry(0.08, 0.07, 0.34, 6));
      [
        [-0.18, 0.17, 0.28],
        [0.18, 0.17, 0.28],
        [-0.18, 0.17, -0.28],
        [0.18, 0.17, -0.28],
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Mesh(legGeo, furMat);
        leg.position.set(lx, ly, lz);
        dRoot.add(leg);
      });

      const collar = new THREE.Mesh(tg(new THREE.TorusGeometry(0.22, 0.045, 6, 12)), dogCollarMat);
      collar.position.set(0, 0.62, 0.36);
      collar.rotation.x = Math.PI / 2 - 0.35;
      dRoot.add(collar);

      const headGrp = new THREE.Group();
      headGrp.position.set(0, 0.78, 0.42);
      const cranium = new THREE.Mesh(tg(new THREE.BoxGeometry(0.46, 0.42, 0.46)), furMat);
      const snout = new THREE.Mesh(tg(new THREE.BoxGeometry(0.28, 0.2, 0.26)), furMat);
      snout.position.set(0, -0.08, 0.28);
      const nose = new THREE.Mesh(tg(new THREE.SphereGeometry(0.06, 6, 5)), dogSpotMat);
      nose.position.set(0, -0.02, 0.41);
      const eyeGeo = tg(new THREE.SphereGeometry(0.05, 6, 5));
      const eyeL = new THREE.Mesh(eyeGeo, dogSpotMat);
      eyeL.position.set(-0.13, 0.07, 0.23);
      const eyeR = eyeL.clone();
      eyeR.position.set(0.13, 0.07, 0.23);
      const earGeo = tg(new THREE.ConeGeometry(0.11, 0.26, 5));
      const earL = new THREE.Mesh(earGeo, dogSpotMat);
      earL.position.set(-0.16, 0.27, -0.04);
      earL.rotation.z = 0.22;
      const earR = new THREE.Mesh(earGeo, dogSpotMat);
      earR.position.set(0.16, 0.27, -0.04);
      earR.rotation.z = -0.22;
      headGrp.add(cranium, snout, nose, eyeL, eyeR, earL, earR);
      dRoot.add(headGrp);

      const tail = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 6)), furMat);
      tail.position.set(0, 0.64, -0.44);
      tail.rotation.x = -0.7;
      dRoot.add(tail);

      const barkSprite = createBarkBubbleSprite();
      barkSprite.position.set(0, 1.52, 0.2);
      dRoot.add(barkSprite);

      const dogYaw = spec.facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      dRoot.position.set(spec.x, spec.y, spec.z);
      dRoot.rotation.y = dogYaw;
      dRoot.scale.setScalar(1.22);
      group.add(dRoot);

      dogs.push({
        index: idx,
        x: spec.x,
        y: spec.y,
        z: spec.z,
        yaw: dogYaw,
        agitationTimer: 0,
        barkBubbleTimer: 0,
        root: dRoot,
        head: headGrp,
        tail,
        barkSprite,
      });
    });

  // 5. Stinky Green Tomatoes ("tomates apestosos") scattered randomly down the cobblestone street
  const stinkBodyMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      emissive: 0x365314,
      emissiveIntensity: 0.42,
      roughness: 0.52,
    })
  );
  const stinkSplotchMat = tm(new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.65 }));
  const stinkRingMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    })
  );
  const stinkBaseZs = [-33, -24, -17, -9, -2, 6, 13, 21, 29, 35];
  stinkBaseZs.forEach((zOff, idx) => {
    const sx = cx + ((idx % 2 === 0 ? -1 : 1) * (1.8 + ((idx * 1.37) % 3.6)));
    const sz = cz + zOff;
    const tGrp = new THREE.Group();
    tGrp.position.set(sx, 0.55, sz);

    const orb = new THREE.Mesh(tg(new THREE.SphereGeometry(0.38, 11, 9)), stinkBodyMat);
    orb.scale.set(1.1, 0.9, 1.1);
    const splat1 = new THREE.Mesh(tg(new THREE.SphereGeometry(0.16, 7, 6)), stinkSplotchMat);
    splat1.position.set(0.24, 0.14, 0.16);
    const splat2 = splat1.clone();
    splat2.position.set(-0.22, -0.1, -0.18);
    const ringMesh = new THREE.Mesh(tg(new THREE.TorusGeometry(0.56, 0.045, 6, 18)), stinkRingMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = -0.35;
    tGrp.add(orb, splat1, splat2, ringMesh);
    group.add(tGrp);

    tomatoes.push({
      index: idx,
      x: sx,
      y: 0.55,
      z: sz,
      available: true,
      respawnTimer: 0,
      group: tGrp,
      ringMesh,
    });
  });

  // 6. Police Patrol Car + Flashing Red/Blue Beacons + Officer Rig
  const policeCar = new THREE.Group();
  const carWhiteMat = tm(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 }));
  const carNavyMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.35 }));
  const wheelMat = tm(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  const beaconRedMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xff1e38,
      emissive: 0xff1e38,
      emissiveIntensity: 0.1,
      roughness: 0.2,
    })
  );
  const beaconBlueMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x2563eb,
      emissiveIntensity: 0.1,
      roughness: 0.2,
    })
  );

  const chassis = new THREE.Mesh(tg(new THREE.BoxGeometry(2.3, 0.95, 4.7)), carNavyMat);
  chassis.position.y = 0.72;
  const cabin = new THREE.Mesh(tg(new THREE.BoxGeometry(2.0, 0.78, 2.35)), carWhiteMat);
  cabin.position.set(0, 1.54, -0.15);
  const doorStripeL = new THREE.Mesh(tg(new THREE.BoxGeometry(2.34, 0.65, 1.65)), carWhiteMat);
  doorStripeL.position.set(0, 0.76, -0.1);
  const lightBar = new THREE.Group();
  lightBar.position.set(0, 2.02, -0.1);
  const redBeacon = new THREE.Mesh(tg(new THREE.BoxGeometry(0.65, 0.24, 0.32)), beaconRedMat);
  redBeacon.position.x = -0.36;
  const blueBeacon = new THREE.Mesh(tg(new THREE.BoxGeometry(0.65, 0.24, 0.32)), beaconBlueMat);
  blueBeacon.position.x = 0.36;
  lightBar.add(redBeacon, blueBeacon);

  const wheelGeo = tg(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10));
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-1.12, 0.42, 1.45],
    [1.12, 0.42, 1.45],
    [-1.12, 0.42, -1.45],
    [1.12, 0.42, -1.45],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    policeCar.add(w);
  });

  const sirenRedLight = new THREE.PointLight(0xff2244, 0, 32, 1.4);
  sirenRedLight.position.set(-0.6, 2.6, -0.1);
  const sirenBlueLight = new THREE.PointLight(0x2277ff, 0, 32, 1.4);
  sirenBlueLight.position.set(0.6, 2.6, -0.1);

  policeCar.add(chassis, doorStripeL, cabin, lightBar, sirenRedLight, sirenBlueLight);
  policeCar.position.set(cx, 0, cz + halfD - 6);
  policeCar.visible = false;
  group.add(policeCar);

  // 3D Police Officer walking & checking the street
  const policeOfficer = new THREE.Group();
  const uniMat = tm(new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.65 }));
  const skinMat = tm(new THREE.MeshStandardMaterial({ color: 0xf4c7a1, roughness: 0.55 }));
  const goldMat = tm(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 }));
  const torso = new THREE.Mesh(tg(new THREE.BoxGeometry(0.72, 0.85, 0.42)), uniMat);
  torso.position.y = 1.15;
  const badge = new THREE.Mesh(tg(new THREE.BoxGeometry(0.16, 0.18, 0.06)), goldMat);
  badge.position.set(0.18, 1.32, 0.22);
  const head = new THREE.Mesh(tg(new THREE.BoxGeometry(0.46, 0.46, 0.46)), skinMat);
  head.position.y = 1.84;
  const cap = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.32, 0.26, 0.18, 10)), uniMat);
  cap.position.y = 2.12;
  const capVisor = new THREE.Mesh(tg(new THREE.BoxGeometry(0.34, 0.06, 0.22)), wheelMat);
  capVisor.position.set(0, 2.04, 0.24);
  const legL = new THREE.Mesh(tg(new THREE.BoxGeometry(0.26, 0.72, 0.28)), uniMat);
  legL.position.set(-0.18, 0.36, 0);
  const legR = legL.clone();
  legR.position.set(0.18, 0.36, 0);
  const armL = new THREE.Mesh(tg(new THREE.BoxGeometry(0.22, 0.72, 0.22)), uniMat);
  armL.position.set(-0.5, 1.12, 0);
  const armR = armL.clone();
  armR.position.set(0.5, 1.12, 0);
  policeOfficer.add(torso, badge, head, cap, capVisor, legL, legR, armL, armR);
  policeOfficer.position.set(cx + 2.5, 0, cz + 12);
  policeOfficer.visible = false;
  group.add(policeOfficer);

  // Warm colonial ambient lighting inside street arena
  const streetGlowA = new THREE.PointLight(0xffe7b8, 0.9, 65, 1.2);
  streetGlowA.position.set(cx, 12, cz - 18);
  const streetGlowB = new THREE.PointLight(0xffe7b8, 0.9, 65, 1.2);
  streetGlowB.position.set(cx, 12, cz + 18);
  group.add(streetGlowA, streetGlowB);

  const isInBounds = (x: number, z: number) =>
    Math.abs(x - cx) <= halfW && Math.abs(z - cz) <= halfD - 2.2;

  const collidesAt = (x: number, y: number, z: number, radius: number): boolean => {
    if (!isInBounds(x, z)) return true;
    for (let i = 0; i < solidBoxes.length; i++) {
      const b = solidBoxes[i];
      if (y >= b.maxY - 0.15) continue;
      if (y + 1.5 <= b.minY) continue;
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  };

  const sampleFloorAt = (x: number, y: number, z: number): number | null => {
    if (!isInBounds(x, z)) return null;
    let bestH = 0.01;
    for (let i = 0; i < walkSurfaces.length; i++) {
      const s = walkSurfaces[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        const sy = s.getY(x, z);
        if (sy <= y + 1.65 && sy > bestH) {
          bestH = sy;
        }
      }
    }
    return bestH;
  };

  const getSpawnPos = (slot: number) => {
    const offsets: Array<[number, number, number]> = [
      [-3.2, -16, Math.PI / 2],
      [3.2, -6, -Math.PI / 2],
      [-3.2, 8, Math.PI / 2],
      [3.2, 18, -Math.PI / 2],
    ];
    const pick = offsets[((slot % offsets.length) + offsets.length) % offsets.length];
    return { x: cx + pick[0], y: 0.02, z: cz + pick[1], yaw: pick[2] };
  };

  const getRoofSpectatorPos = (slot: number) => {
    const targetDog = dogs[slot % Math.max(1, dogs.length)];
    if (!targetDog) {
      return { x: cx - 12, y: 8.6, z: cz, yaw: Math.PI / 2 };
    }
    const inward = targetDog.yaw > 0 ? -1.4 : 1.4;
    return {
      x: targetDog.x + inward,
      y: targetDog.y + 0.05,
      z: targetDog.z + 1.5,
      yaw: targetDog.yaw,
    };
  };

  const hitNearestWindow = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    maxDist = 4.6
  ): StreetBreakableWindow | null => {
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    let best: StreetBreakableWindow | null = null;
    let bestScore = Infinity;
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      if (w.broken) continue;
      const dx = w.x - x;
      const dz = w.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxDist) continue;
      if (Math.abs(w.y - (y + 1.25)) > 3.2) continue;
      const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
      const score = dist - dot * 1.1;
      if (score < bestScore) {
        bestScore = score;
        best = w;
      }
    }
    if (best) {
      best.broken = true;
      best.shakeTimer = 0.36;
      best.glassMesh.visible = false;
      best.mullionsGroup.visible = false;
    }
    return best;
  };

  const breakWindowByIndex = (index: number): StreetBreakableWindow | null => {
    const w = windows[index];
    if (!w || w.broken) return null;
    w.broken = true;
    w.shakeTimer = 0.36;
    w.glassMesh.visible = false;
    w.mullionsGroup.visible = false;
    return w;
  };

  const collectNearestTomato = (x: number, y: number, z: number, radius = 1.65): boolean => {
    for (let i = 0; i < tomatoes.length; i++) {
      const tmItem = tomatoes[i];
      if (!tmItem.available) continue;
      if (Math.abs(y - 0.1) > 1.8) continue;
      if (Math.hypot(x - tmItem.x, z - tmItem.z) <= radius) {
        tmItem.available = false;
        tmItem.respawnTimer = 6.5;
        tmItem.group.visible = false;
        return true;
      }
    }
    return false;
  };

  const petNearestDog = (x: number, y: number, z: number, radius = 5.5): RooftopDogActor | null => {
    let best: RooftopDogActor | null = null;
    let bestD = Infinity;
    for (let i = 0; i < dogs.length; i++) {
      const d = dogs[i];
      const dist = Math.hypot(x - d.x, z - d.z);
      if (dist <= radius && Math.abs(y - d.y) <= 3.5 && dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    if (!best && dogs.length > 0 && y > 3.5) {
      // If spectating on a rooftop, always find closest roof dog smoothly
      for (let i = 0; i < dogs.length; i++) {
        const d = dogs[i];
        const dist = Math.hypot(x - d.x, z - d.z);
        if (dist < bestD) {
          bestD = dist;
          best = d;
        }
      }
    }
    if (best) {
      best.agitationTimer = 7.0;
      best.barkBubbleTimer = 2.6;
    }
    return best;
  };

  const agitateRandomDogs = (count = 2, duration = 4.2) => {
    for (let i = 0; i < Math.min(count, dogs.length); i++) {
      const pick = dogs[(Math.floor(Math.random() * dogs.length) + i) % dogs.length];
      pick.agitationTimer = Math.max(pick.agitationTimer, duration);
      pick.barkBubbleTimer = Math.max(pick.barkBubbleTimer, 2.0);
    }
  };

  const setPoliceVisual = (
    phase: PolicePhase,
    elapsed: number,
    focusX?: number,
    focusZ?: number
  ) => {
    if (phase === 'clear') {
      policeCar.visible = false;
      policeOfficer.visible = false;
      sirenRedLight.intensity = 0;
      sirenBlueLight.intensity = 0;
      return;
    }
    policeCar.visible = true;
    const flash = Math.sin(elapsed * 16) >= 0;
    beaconRedMat.emissiveIntensity = flash ? 2.4 : 0.15;
    beaconBlueMat.emissiveIntensity = flash ? 0.15 : 2.4;
    sirenRedLight.intensity = flash ? 5.2 : 0.2;
    sirenBlueLight.intensity = flash ? 0.2 : 5.2;

    if (phase === 'warning') {
      const approachZ = cz + 26 + Math.sin(elapsed * 2.4) * 5;
      policeCar.position.set(cx, 0.02, approachZ);
      policeCar.rotation.y = Math.PI;
      policeOfficer.visible = false;
      return;
    }

    // Active patrol!
    policeCar.position.set(cx, 0.02, cz + Math.sin(elapsed * 0.7) * 6);
    policeCar.rotation.y = Math.PI;
    policeOfficer.visible = true;
    if (typeof focusX === 'number' && typeof focusZ === 'number') {
      policeOfficer.position.set(
        THREE.MathUtils.lerp(policeOfficer.position.x, focusX, 0.08),
        0.02,
        THREE.MathUtils.lerp(policeOfficer.position.z, focusZ, 0.08)
      );
      policeOfficer.rotation.y = Math.atan2(
        focusX - policeOfficer.position.x,
        focusZ - policeOfficer.position.z
      );
    } else {
      const patrolZ = cz + Math.sin(elapsed * 1.15) * 18;
      const patrolX = cx + Math.cos(elapsed * 0.85) * 2.4;
      policeOfficer.position.set(patrolX, 0.02, patrolZ);
      policeOfficer.rotation.y = Math.sin(elapsed * 2.2) * 1.3;
    }
    // Officer walk stride
    const stride = Math.sin(elapsed * 9);
    legL.rotation.x = stride * 0.45;
    legR.rotation.x = -stride * 0.45;
    armL.rotation.x = -stride * 0.35;
    armR.rotation.x = stride * 0.35;
  };

  const repairAll = () => {
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      w.broken = false;
      w.shakeTimer = 0;
      w.frameGroup.rotation.z = 0;
      w.glassMesh.visible = true;
      w.mullionsGroup.visible = true;
    }
    for (let i = 0; i < tomatoes.length; i++) {
      const tItem = tomatoes[i];
      tItem.available = true;
      tItem.respawnTimer = 0;
      tItem.x = cx + (Math.random() - 0.5) * (streetHalfWidth * 1.5);
      tItem.group.position.set(tItem.x, 0.55, tItem.z);
      tItem.group.visible = true;
    }
    for (let i = 0; i < dogs.length; i++) {
      dogs[i].agitationTimer = 0;
      dogs[i].barkBubbleTimer = 0;
      dogs[i].barkSprite.visible = false;
    }
    setPoliceVisual('clear', 0);
  };

  const update = (elapsed: number, dt: number) => {
    // 1. Shake broken window frames briefly
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      if (w.shakeTimer > 0) {
        w.shakeTimer = Math.max(0, w.shakeTimer - dt);
        w.frameGroup.rotation.z =
          w.shakeTimer > 0 ? Math.sin(w.shakeTimer * 48) * 0.08 : 0;
      }
    }

    // 2. Sway overhead papel picado
    for (let i = 0; i < picadoGroups.length; i++) {
      const pg = picadoGroups[i];
      for (let c = 0; c < pg.children.length; c++) {
        const child = pg.children[c];
        if (child.name === 'PicadoFlag') {
          child.rotation.x = Math.sin(elapsed * 3.2 + c * 0.6 + i) * 0.28;
        }
      }
    }

    // 3. Spin & respawn stinky green tomatoes on random cobblestone spots
    for (let i = 0; i < tomatoes.length; i++) {
      const tmItem = tomatoes[i];
      if (!tmItem.available) {
        tmItem.respawnTimer -= dt;
        if (tmItem.respawnTimer <= 0) {
          tmItem.available = true;
          tmItem.x = cx + (Math.random() - 0.5) * (streetHalfWidth * 1.5);
          tmItem.z = cz + (Math.random() - 0.5) * (depth - 14);
          tmItem.group.position.set(tmItem.x, 0.55, tmItem.z);
          tmItem.group.visible = true;
        }
        continue;
      }
      tmItem.group.rotation.y = elapsed * 2.1 + i;
      tmItem.group.position.y = 0.55 + Math.sin(elapsed * 3.4 + i) * 0.14;
      tmItem.ringMesh.scale.setScalar(1 + Math.sin(elapsed * 4.5 + i) * 0.16);
    }

    // 4. Animate rooftop dogs peeking & barking excitedly
    for (let i = 0; i < dogs.length; i++) {
      const d = dogs[i];
      if (d.agitationTimer > 0) d.agitationTimer = Math.max(0, d.agitationTimer - dt);
      if (d.barkBubbleTimer > 0) d.barkBubbleTimer = Math.max(0, d.barkBubbleTimer - dt);
      const excited = d.agitationTimer > 0;
      const bounceFreq = excited ? 12 : 3.2;
      const bounceAmp = excited ? 0.26 : 0.06;
      d.root.position.y = d.y + Math.abs(Math.sin(elapsed * bounceFreq + i)) * bounceAmp;
      d.tail.rotation.z = Math.sin(elapsed * (excited ? 22 : 8) + i) * 0.55;
      d.head.rotation.x = excited ? Math.sin(elapsed * 14 + i) * 0.24 : 0.15 + Math.sin(elapsed * 2 + i) * 0.08;
      d.barkSprite.visible = d.barkBubbleTimer > 0 || excited;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    group,
    windows,
    tomatoes,
    dogs,
    getSpawnPos,
    getRoofSpectatorPos,
    isInBounds,
    collidesAt,
    sampleFloorAt,
    hitNearestWindow,
    breakWindowByIndex,
    collectNearestTomato,
    petNearestDog,
    agitateRandomDogs,
    setPoliceVisual,
    repairAll,
    update,
    dispose,
  };
}
