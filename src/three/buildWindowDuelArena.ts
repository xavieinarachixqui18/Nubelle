import * as THREE from 'three';

export const WINDOW_DUEL_ARENA = {
  cx: -520,
  cz: -460,
  width: 44,
  depth: 860, // 10x longer Mexican colonial street!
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
  getRoofSpectatorPos: (
    slot: number,
    nearZ?: number
  ) => { x: number; y: number; z: number; yaw: number };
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
  agitateRandomDogs: (count?: number, duration?: number, nearZ?: number) => void;
  setPoliceVisual: (
    phase: PolicePhase,
    elapsed: number,
    focusX?: number,
    focusZ?: number
  ) => void;
  repairAll: () => void;
  update: (elapsed: number, dt: number, focusZ?: number) => void;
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
  tex.repeat.set(5, 160);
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
  tex.repeat.set(3, 180);
  tex.needsUpdate = true;
  return tex;
}

/** Rich warm Mexican house interior wall backdrop (Talavera tiles, bookshelf, art, lamp glow, sofa/rug). */
function createInteriorRoomTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Warm illuminated plaster interior wall gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 256);
  wallGrad.addColorStop(0, '#5b3922');
  wallGrad.addColorStop(0.25, '#e8a864');
  wallGrad.addColorStop(0.68, '#d48244');
  wallGrad.addColorStop(1, '#6f3e1e');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Warm radial lamp pools aligned with Left Window (x~128), Center Foyer (x~256), Right Window (x~384)
  [128, 256, 384].forEach((lx) => {
    const g = ctx.createRadialGradient(lx, 75, 10, lx, 110, 125);
    g.addColorStop(0, 'rgba(255, 244, 194, 0.85)');
    g.addColorStop(0.55, 'rgba(255, 198, 108, 0.38)');
    g.addColorStop(1, 'rgba(90, 42, 16, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 130, 0, 260, 230);
  });

  // Lower Talavera decorative tile dado
  ctx.fillStyle = '#1e4e79';
  ctx.fillRect(0, 178, 512, 10);
  for (let tx = 0; tx < 512; tx += 16) {
    ctx.fillStyle = tx % 32 === 0 ? '#facc15' : '#fef3c7';
    ctx.fillRect(tx + 3, 180, 10, 6);
  }
  ctx.fillStyle = '#9a4e2a';
  ctx.fillRect(0, 188, 512, 68);

  // Warm wooden bookcase & colorful books on left side (visible through left window)
  ctx.fillStyle = '#4a2914';
  ctx.fillRect(42, 74, 72, 114);
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 84 + shelf * 32;
    ctx.fillStyle = '#2d180a';
    ctx.fillRect(48, sy, 60, 22);
    const bookColors = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899'];
    for (let b = 0; b < 6; b++) {
      ctx.fillStyle = bookColors[(b + shelf) % bookColors.length];
      ctx.fillRect(52 + b * 9, sy + 4, 7, 18);
    }
  }

  // Framed Mexican folk painting + cozy armchair under left window
  ctx.fillStyle = '#78350f';
  ctx.fillRect(136, 62, 54, 42);
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(142, 68, 42, 30);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(163, 81, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.fillRect(142, 88, 42, 10);

  // Cozy warm sofa / table silhouette
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.roundRect(122, 148, 86, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(132, 154, 24, 16);
  ctx.fillRect(172, 154, 24, 16);

  // Center Foyer Archway & hanging lantern halo (seen through upper door glass)
  ctx.fillStyle = '#3b1f0e';
  ctx.fillRect(222, 26, 68, 178);
  const hallGlow = ctx.createRadialGradient(256, 70, 6, 256, 95, 65);
  hallGlow.addColorStop(0, '#fff7cc');
  hallGlow.addColorStop(0.6, '#fb923c');
  hallGlow.addColorStop(1, '#451a03');
  ctx.fillStyle = hallGlow;
  ctx.fillRect(228, 32, 56, 166);
  // Wall mirror in hallway
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.ellipse(256, 96, 14, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Right side kitchen/dining shelves, plates, and warm TV/fireplace glow
  ctx.fillStyle = '#3f2210';
  ctx.fillRect(322, 62, 66, 48);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(328, 68, 54, 36);
  // Dining table & vase with bright marigolds
  ctx.fillStyle = '#5c3016';
  ctx.fillRect(318, 156, 134, 12);
  ctx.fillRect(334, 168, 10, 42);
  ctx.fillRect(426, 168, 10, 42);
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(378, 134, 18, 22);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(387, 128, 12, 0, Math.PI * 2);
  ctx.fill();

  // Hanging ornate wall clock & indoor potted cactus on far right
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(440, 82, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  ctx.fillText('🇲🇽 GRAN AVENIDA ROMPEVENTANAS 🇲🇽', 256, 56);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('¡Cuidado con la Policía y los Perritos del Techo!', 256, 98);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFacadeGeometry(
  spanZ: number,
  height: number,
  thick: number,
  twoStory: boolean
): THREE.ExtrudeGeometry {
  const hz = spanZ / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hz, 0);
  shape.lineTo(hz, 0);
  shape.lineTo(hz, height);
  shape.lineTo(-hz, height);
  shape.closePath();

  const addHoleRect = (x0: number, x1: number, y0: number, y1: number) => {
    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x0, y1);
    hole.lineTo(x1, y1);
    hole.lineTo(x1, y0);
    hole.closePath();
    shape.holes.push(hole);
  };

  // 1st-floor window holes (world y=2.15 => local v=1.93; size 2.3 x 1.98)
  addHoleRect(-5.15, -2.85, 0.94, 2.92);
  addHoleRect(2.85, 5.15, 0.94, 2.92);

  // Upper foyer glass cutout inside the doorway so warm interior hallway peeks through
  addHoleRect(-0.56, 0.56, 1.56, 2.52);

  if (twoStory) {
    // 2nd-floor window holes (world y=6.2 => local v=5.98; size 2.1 x 1.78)
    addHoleRect(-4.75, -2.65, 5.09, 6.87);
    addHoleRect(2.65, 4.75, 5.09, 6.87);
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
    steps: 1,
  });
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

  // 1. Stone Cobblestone Street + Sidewalks + End Barriers (860m long!)
  const cobbleTex = tt(createCobblestoneTexture());
  cobbleTex.anisotropy = Math.min(8, maxAnisotropy);
  const cobbleMat = tm(new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.88 }));
  const sidewalkTex = tt(createSidewalkStoneTexture());
  sidewalkTex.anisotropy = Math.min(8, maxAnisotropy);
  const sidewalkMat = tm(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.82 }));
  const curbMat = tm(new THREE.MeshStandardMaterial({ color: 0x9b8c7c, roughness: 0.85 }));

  const road = new THREE.Mesh(
    tg(new THREE.PlaneGeometry(streetHalfWidth * 2 + 1.2, depth + 12)),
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
      tg(new THREE.BoxGeometry(sideW, 0.22, depth + 12)),
      sidewalkMat
    );
    const sx = cx + side * (streetHalfWidth + sideW / 2 - 0.2);
    sw.position.set(sx, 0.11, cz);
    sw.receiveShadow = true;
    const curb = new THREE.Mesh(
      tg(new THREE.BoxGeometry(0.45, 0.26, depth + 12)),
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

  // North & South Mexican wrought-iron arches sealing the 860m street arena
  const bannerTex = tt(createMexicanBannerSprite());
  const bannerMat = tm(new THREE.MeshBasicMaterial({ map: bannerTex }));
  const stoneGateMat = tm(new THREE.MeshStandardMaterial({ color: 0xb99d7c, roughness: 0.82 }));
  [-1, 1].forEach((endSide) => {
    const ez = cz + endSide * (halfD - 2.0);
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

  // 2. 80 Mexican Colorful Houses (40 per side, 1 & 2 stories, recessed illuminated 3D interiors!)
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
  const curtainPalette = [0xfef3c7, 0xf43f5e, 0x0ea5e9, 0xf59e0b, 0x10b981, 0xa855f7];

  const doorWoodMat = tm(new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.72 }));
  const doorTrimMat = tm(new THREE.MeshStandardMaterial({ color: 0x3b2210, roughness: 0.75 }));
  const doorGlassMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xffebb5,
      emissive: 0xffc663,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.62,
      roughness: 0.15,
    })
  );
  const frameWoodMat = tm(new THREE.MeshStandardMaterial({ color: 0x61381c, roughness: 0.65 }));
  const stairStoneMat = tm(new THREE.MeshStandardMaterial({ color: 0xb6a28c, roughness: 0.82 }));
  const ironRailMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 }));
  const parapetMat = tm(new THREE.MeshStandardMaterial({ color: 0xead8c0, roughness: 0.84 }));
  const terraceTileMat = tm(new THREE.MeshStandardMaterial({ color: 0xa64b35, roughness: 0.78 }));
  const potClayMat = tm(new THREE.MeshStandardMaterial({ color: 0xb85232, roughness: 0.8 }));
  const flowerLeavesMat = tm(new THREE.MeshStandardMaterial({ color: 0x2f8f46, roughness: 0.7 }));
  const flowerPinkMat = tm(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.55 }));

  const instancedWallMat = tm(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  );
  const interiorWallTex = tt(createInteriorRoomTexture());
  interiorWallTex.anisotropy = Math.min(8, maxAnisotropy);
  const interiorWallMat = tm(
    new THREE.MeshStandardMaterial({
      map: interiorWallTex,
      emissive: 0xffd28a,
      emissiveMap: interiorWallTex,
      emissiveIntensity: 0.72,
      roughness: 0.88,
    })
  );
  const interiorSideMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x6e3f21,
      emissive: 0x43200a,
      emissiveIntensity: 0.45,
      roughness: 0.9,
    })
  );
  const curtainMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x3b2412,
      emissiveIntensity: 0.25,
      roughness: 0.92,
    })
  );
  const lampShadeMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.45,
    })
  );
  const lampBulbMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
    })
  );
  const furnitureMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x4a2915,
      emissive: 0x2a1408,
      emissiveIntensity: 0.3,
      roughness: 0.78,
    })
  );
  const warmGlowMat = tm(
    new THREE.MeshBasicMaterial({
      color: 0xffd678,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );

  // Shared translucent glass materials (only 4 materials for all 240 windows!)
  const glassTints = [0x8fe6ff, 0xa5f3fc, 0xbae6fd, 0xfde68a];
  const glassMats = glassTints.map((tint) =>
    tm(
      new THREE.MeshStandardMaterial({
        color: tint,
        emissive: tint,
        emissiveIntensity: 0.12,
        transparent: true,
        opacity: 0.38,
        roughness: 0.08,
        metalness: 0.22,
        depthWrite: false,
      })
    )
  );
  const breakStyles: WindowBreakStyle[] = [
    'starburst',
    'cascade',
    'rainbow_pop',
    'spiral_blast',
  ];

  // Shared geometries for breakable window panes & crossbars
  const glassGeo1 = tg(new THREE.BoxGeometry(2.24, 1.92, 0.06));
  const glassGeo2 = tg(new THREE.BoxGeometry(2.04, 1.72, 0.06));
  const mullionVGeo1 = tg(new THREE.BoxGeometry(0.06, 1.92, 0.09));
  const mullionHGeo1 = tg(new THREE.BoxGeometry(2.24, 0.06, 0.09));
  const mullionVGeo2 = tg(new THREE.BoxGeometry(0.06, 1.72, 0.09));
  const mullionHGeo2 = tg(new THREE.BoxGeometry(2.04, 0.06, 0.09));

  const houseCountPerSide = 40;
  const totalHouses = houseCountPerSide * 2; // 80 houses
  const houseStepZ = 20.8;
  const bodyDepth = 15.0;
  const houseW = 10.6;
  const facadeThick = 0.34;
  const recessDepth = 1.45;
  const backCoreW = houseW - facadeThick - recessDepth; // 8.81m structural core
  const zFirst = -((houseCountPerSide - 1) * houseStepZ) / 2;

  interface HouseBuildRecord {
    houseIdx: number;
    sideIdx: number;
    isTwoStory: boolean;
    houseCenterX: number;
    frontWallX: number;
    facingSign: number;
    hz: number;
    houseH: number;
    roofY: number;
    colorHex: number;
  }
  const houses: HouseBuildRecord[] = [];
  const roofSpecs: Array<{
    x: number;
    y: number;
    z: number;
    facingSign: number;
    hasDog: boolean;
  }> = [];

  // Collect window positions & build individual lightweight breakable glass/mullions
  const frameInstances: Array<{
    wx: number;
    wy: number;
    wz: number;
    yaw: number;
    floor: 1 | 2;
  }> = [];
  const curtainInstances: Array<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    h: number;
    col: number;
  }> = [];
  const lampInstances: Array<{ x: number; y: number; z: number }> = [];
  const furnitureInstances: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  const stairInstances: Array<{ x: number; y: number; z: number; w: number; h: number; d: number }> =
    [];

  const addDestructibleWindow = (
    houseIdx: number,
    floor: 1 | 2,
    wx: number,
    wy: number,
    wz: number,
    facingSign: number,
    curtainHex: number
  ) => {
    const idx = windows.length;
    const tintIdx = idx % glassTints.length;
    const tint = glassTints[tintIdx];
    const breakStyle = breakStyles[idx % breakStyles.length];
    const yaw = facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;

    const fg = new THREE.Group();
    fg.position.set(wx, wy, wz);
    fg.rotation.y = yaw;

    const glassMesh = new THREE.Mesh(floor === 2 ? glassGeo2 : glassGeo1, glassMats[tintIdx]);
    fg.add(glassMesh);

    const mullionsGroup = new THREE.Group();
    const vBar = new THREE.Mesh(floor === 2 ? mullionVGeo2 : mullionVGeo1, frameWoodMat);
    const hBar = new THREE.Mesh(floor === 2 ? mullionHGeo2 : mullionHGeo1, frameWoodMat);
    mullionsGroup.add(vBar, hBar);
    fg.add(mullionsGroup);

    group.add(fg);

    frameInstances.push({ wx, wy, wz, yaw, floor });

    // 3D Interior Curtains flanking left & right inside the window recess
    const curtX = wx - facingSign * 0.42;
    const curtH = floor === 2 ? 1.72 : 1.92;
    curtainInstances.push(
      { x: curtX, y: wy, z: wz - (floor === 2 ? 0.88 : 0.96), yaw, h: curtH, col: curtainHex },
      { x: curtX, y: wy, z: wz + (floor === 2 ? 0.88 : 0.96), yaw, h: curtH, col: curtainHex }
    );

    // 3D Hanging Pendant Lamp glowing warmly inside the room
    lampInstances.push({
      x: wx - facingSign * 0.86,
      y: wy + (floor === 2 ? 0.48 : 0.56),
      z: wz,
    });

    // 3D Interior Table / Plant / Sofa silhouette inside the room for parallax depth
    furnitureInstances.push({
      x: wx - facingSign * 1.15,
      y: wy - (floor === 2 ? 0.58 : 0.72),
      z: wz + (idx % 2 === 0 ? 0.25 : -0.25),
      yaw,
    });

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
    const facingSign = -side;
    const houseCenterX = cx + side * (streetHalfWidth + 3.2 + houseW / 2);
    const frontWallX = houseCenterX + facingSign * (houseW / 2);

    for (let i = 0; i < houseCountPerSide; i++) {
      const hz = cz + zFirst + i * houseStepZ;
      const isTwoStory = (i + sideIdx) % 2 === 0 || i % 3 === 1;
      const houseH = isTwoStory ? 8.2 : 4.6;
      const roofY = 0.22 + houseH;
      const colorHex = housePalette[(houseIdx * 3 + sideIdx) % housePalette.length];
      const curtainHex = curtainPalette[(houseIdx + sideIdx * 2) % curtainPalette.length];

      houses.push({
        houseIdx,
        sideIdx,
        isTwoStory,
        houseCenterX,
        frontWallX,
        facingSign,
        hz,
        houseH,
        roofY,
        colorHex,
      });

      const hMinX = houseCenterX - houseW / 2;
      const hMaxX = houseCenterX + houseW / 2;
      const hMinZ = hz - bodyDepth / 2;
      const hMaxZ = hz + bodyDepth / 2;
      solidBoxes.push({
        minX: hMinX,
        maxX: hMaxX,
        minY: 0.2,
        maxY: roofY,
        minZ: hMinZ,
        maxZ: hMaxZ,
      });
      walkSurfaces.push({
        minX: hMinX - 0.2,
        maxX: hMaxX + 0.2,
        minZ: hMinZ - 0.2,
        maxZ: hMaxZ + 0.2,
        getY: () => roofY + 0.13,
      });

      // 2 Breakable Ground-Floor Windows flanking the door (always reachable!)
      addDestructibleWindow(
        houseIdx,
        1,
        frontWallX - facingSign * 0.12,
        2.15,
        hz - 4.0,
        facingSign,
        curtainHex
      );
      addDestructibleWindow(
        houseIdx,
        1,
        frontWallX - facingSign * 0.12,
        2.15,
        hz + 4.0,
        facingSign,
        curtainHex
      );

      if (isTwoStory) {
        const balcY = 4.65;
        const balcW = 2.0;
        const balcD = bodyDepth - 0.4;
        const balcX = frontWallX + facingSign * (balcW / 2);

        walkSurfaces.push({
          minX: balcX - balcW / 2,
          maxX: balcX + balcW / 2,
          minZ: hz - balcD / 2,
          maxZ: hz + balcD / 2,
          getY: () => balcY + 0.12,
        });

        // 2nd-floor breakable windows (bonus 2 pts!)
        addDestructibleWindow(
          houseIdx,
          2,
          frontWallX - facingSign * 0.12,
          6.2,
          hz - 3.7,
          facingSign,
          curtainHex
        );
        addDestructibleWindow(
          houseIdx,
          2,
          frontWallX - facingSign * 0.12,
          6.2,
          hz + 3.7,
          facingSign,
          curtainHex
        );

        // Exterior staircase connecting sidewalk (0.22m) -> 2nd-floor balcony (4.77m) -> rooftop (8.55m)
        const sX = frontWallX + facingSign * 1.1;
        const lowerRampZ0 = hz + balcD / 2 + 0.2;
        const lowerRampZ1 = lowerRampZ0 + 5.1;
        const stepCount = 9;
        for (let s = 0; s < stepCount; s++) {
          const frac = (s + 0.5) / stepCount;
          const sy = 0.22 + frac * (balcY + 0.12 - 0.22);
          const sz = THREE.MathUtils.lerp(lowerRampZ1, lowerRampZ0, frac);
          stairInstances.push({ x: sX, y: sy - 0.15, z: sz, w: 1.5, h: 0.38, d: 0.62 });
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

        const upperZ0 = hz - balcD / 2;
        const upperZ1 = hz + balcD / 2 - 2.0;
        const roofRampX = frontWallX + facingSign * 0.85;
        const uSteps = 7;
        for (let s = 0; s < uSteps; s++) {
          const frac = (s + 0.5) / uSteps;
          const sy = balcY + 0.12 + frac * (roofY + 0.13 - (balcY + 0.12));
          const sz = THREE.MathUtils.lerp(upperZ1, upperZ0, frac);
          stairInstances.push({ x: roofRampX, y: sy - 0.15, z: sz, w: 1.2, h: 0.34, d: 0.65 });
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
        hasDog: i % 5 === 1, // 8 dogs per side = 16 dogs spaced cleanly along 860m!
      });

      houseIdx++;
    }
  });

  // --- InstancedMesh Batch Creation (blazingly fast draw calls across 80 houses!) ---
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const twoStoryHouses = houses.filter((h) => h.isTwoStory);
  const oneStoryHouses = houses.filter((h) => !h.isTwoStory);

  // A. Rear structural masses + interior side seal piers + facades with true architectural window holes
  const rearBodyIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(backCoreW, 1, bodyDepth)),
    instancedWallMat,
    totalHouses
  );
  rearBodyIM.castShadow = true;
  rearBodyIM.receiveShadow = true;
  houses.forEach((h, idx) => {
    const coreCenterX = h.frontWallX - h.facingSign * (facadeThick + recessDepth + backCoreW / 2);
    dummy.position.set(coreCenterX, 0.22 + h.houseH / 2, h.hz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h.houseH, 1);
    dummy.updateMatrix();
    rearBodyIM.setMatrixAt(idx, dummy.matrix);
    rearBodyIM.setColorAt(idx, tmpColor.setHex(h.colorHex));
  });
  rearBodyIM.instanceMatrix.needsUpdate = true;
  if (rearBodyIM.instanceColor) rearBodyIM.instanceColor.needsUpdate = true;
  rearBodyIM.computeBoundingSphere();
  group.add(rearBodyIM);

  // Seal the left & right side ends of the 1.45m recessed interior alcove so no gaps show at oblique angles
  const sideWingIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(recessDepth + 0.08, 1, 0.36)),
    interiorSideMat,
    totalHouses * 2
  );
  let swIdx = 0;
  houses.forEach((h) => {
    const wingX = h.frontWallX - h.facingSign * (facadeThick + recessDepth / 2);
    [-1, 1].forEach((endS) => {
      dummy.position.set(wingX, 0.22 + h.houseH / 2, h.hz + endS * (bodyDepth / 2 - 0.18));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, h.houseH, 1);
      dummy.updateMatrix();
      sideWingIM.setMatrixAt(swIdx++, dummy.matrix);
    });
  });
  sideWingIM.instanceMatrix.needsUpdate = true;
  sideWingIM.computeBoundingSphere();
  group.add(sideWingIM);

  // 1-Story & 2-Story Extruded Facades with real rectangular window & door-glass cutouts!
  const buildFacadeInstanced = (list: HouseBuildRecord[], twoStory: boolean) => {
    if (list.length === 0) return;
    const fGeo = tg(makeFacadeGeometry(bodyDepth, twoStory ? 8.2 : 4.6, facadeThick, twoStory));
    const fIM = new THREE.InstancedMesh(fGeo, instancedWallMat, list.length);
    fIM.castShadow = true;
    fIM.receiveShadow = true;
    list.forEach((h, idx) => {
      dummy.position.set(h.frontWallX - h.facingSign * facadeThick, 0.22, h.hz);
      dummy.rotation.set(0, h.facingSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fIM.setMatrixAt(idx, dummy.matrix);
      fIM.setColorAt(idx, tmpColor.setHex(h.colorHex));
    });
    fIM.instanceMatrix.needsUpdate = true;
    if (fIM.instanceColor) fIM.instanceColor.needsUpdate = true;
    fIM.computeBoundingSphere();
    group.add(fIM);
  };
  buildFacadeInstanced(oneStoryHouses, false);
  buildFacadeInstanced(twoStoryHouses, true);

  // B. Interior Illuminated Room Backdrops (1st floor on all 80 houses + 2nd floor on 40 houses)
  const roomDropRecords: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  houses.forEach((h) => {
    const yaw = h.facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    const rx = h.frontWallX - h.facingSign * (facadeThick + recessDepth - 0.08);
    roomDropRecords.push({ x: rx, y: 2.32, z: h.hz, yaw });
    if (h.isTwoStory) {
      roomDropRecords.push({ x: rx, y: 6.25, z: h.hz, yaw });
    }
  });
  const roomBackdropIM = new THREE.InstancedMesh(
    tg(new THREE.PlaneGeometry(bodyDepth - 0.6, 3.85)),
    interiorWallMat,
    roomDropRecords.length
  );
  roomDropRecords.forEach((rd, idx) => {
    dummy.position.set(rd.x, rd.y, rd.z);
    dummy.rotation.set(0, rd.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    roomBackdropIM.setMatrixAt(idx, dummy.matrix);
  });
  roomBackdropIM.instanceMatrix.needsUpdate = true;
  roomBackdropIM.computeBoundingSphere();
  group.add(roomBackdropIM);

  // Animated warm indoor window glow planes (subtle living-room warmth inside each house!)
  const warmGlowPlanes: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  windows.forEach((w, idx) => {
    if (idx % 2 === 0) {
      warmGlowPlanes.push({
        x: w.x - w.normalX * 0.95,
        y: w.y,
        z: w.z,
        yaw: w.normalX > 0 ? Math.PI / 2 : -Math.PI / 2,
      });
    }
  });
  const warmGlowIM = new THREE.InstancedMesh(
    tg(new THREE.PlaneGeometry(1.9, 1.6)),
    warmGlowMat,
    warmGlowPlanes.length
  );
  warmGlowPlanes.forEach((gp, idx) => {
    dummy.position.set(gp.x, gp.y, gp.z);
    dummy.rotation.set(0, gp.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    warmGlowIM.setMatrixAt(idx, dummy.matrix);
  });
  warmGlowIM.instanceMatrix.needsUpdate = true;
  warmGlowIM.computeBoundingSphere();
  group.add(warmGlowIM);

  // C. Interior 3D Curtains, Pendant Lamps & Furniture Silhouettes
  const curtainIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(0.42, 1, 0.14)),
    curtainMat,
    curtainInstances.length
  );
  curtainInstances.forEach((ci, idx) => {
    dummy.position.set(ci.x, ci.y, ci.z);
    dummy.rotation.set(0, ci.yaw, 0);
    dummy.scale.set(1, ci.h, 1);
    dummy.updateMatrix();
    curtainIM.setMatrixAt(idx, dummy.matrix);
    curtainIM.setColorAt(idx, tmpColor.setHex(ci.col));
  });
  curtainIM.instanceMatrix.needsUpdate = true;
  if (curtainIM.instanceColor) curtainIM.instanceColor.needsUpdate = true;
  curtainIM.computeBoundingSphere();
  group.add(curtainIM);

  const lampShadeIM = new THREE.InstancedMesh(
    tg(new THREE.ConeGeometry(0.28, 0.24, 8)),
    lampShadeMat,
    lampInstances.length
  );
  const lampBulbIM = new THREE.InstancedMesh(
    tg(new THREE.SphereGeometry(0.12, 7, 6)),
    lampBulbMat,
    lampInstances.length
  );
  lampInstances.forEach((li, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.position.set(li.x, li.y, li.z);
    dummy.updateMatrix();
    lampShadeIM.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(li.x, li.y - 0.12, li.z);
    dummy.updateMatrix();
    lampBulbIM.setMatrixAt(idx, dummy.matrix);
  });
  lampShadeIM.instanceMatrix.needsUpdate = true;
  lampBulbIM.instanceMatrix.needsUpdate = true;
  lampShadeIM.computeBoundingSphere();
  lampBulbIM.computeBoundingSphere();
  group.add(lampShadeIM, lampBulbIM);

  const furnIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(1.1, 0.68, 0.55)),
    furnitureMat,
    furnitureInstances.length
  );
  furnitureInstances.forEach((fi, idx) => {
    dummy.position.set(fi.x, fi.y, fi.z);
    dummy.rotation.set(0, fi.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    furnIM.setMatrixAt(idx, dummy.matrix);
  });
  furnIM.instanceMatrix.needsUpdate = true;
  furnIM.computeBoundingSphere();
  group.add(furnIM);

  // D. Rooftops, Parapets, Doors (with glowing upper glass!), Flower Pots, Balconies & Stairs
  const roofDeckIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(houseW - 0.15, 0.18, bodyDepth - 0.15)),
    terraceTileMat,
    totalHouses
  );
  const parapetIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(0.28, 0.55, bodyDepth)),
    parapetMat,
    totalHouses
  );
  const doorFrameIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(0.24, 2.75, 1.56)),
    doorTrimMat,
    totalHouses
  );
  const doorLowerWoodIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(0.22, 1.54, 1.24)),
    doorWoodMat,
    totalHouses
  );
  const doorUpperGlassIM = new THREE.InstancedMesh(
    tg(new THREE.BoxGeometry(0.1, 1.05, 1.18)),
    doorGlassMat,
    totalHouses
  );
  const potIM = new THREE.InstancedMesh(
    tg(new THREE.CylinderGeometry(0.26, 0.18, 0.42, 8)),
    potClayMat,
    totalHouses * 2
  );
  const bushIM = new THREE.InstancedMesh(
    tg(new THREE.SphereGeometry(0.32, 7, 6)),
    flowerLeavesMat,
    totalHouses * 2
  );
  const bloomIM = new THREE.InstancedMesh(
    tg(new THREE.SphereGeometry(0.14, 6, 5)),
    flowerPinkMat,
    totalHouses * 2
  );

  houses.forEach((h, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(h.houseCenterX, h.roofY + 0.04, h.hz);
    dummy.updateMatrix();
    roofDeckIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(h.frontWallX - h.facingSign * 0.14, h.roofY + 0.35, h.hz);
    dummy.updateMatrix();
    parapetIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(h.frontWallX + h.facingSign * 0.03, 1.6, h.hz);
    dummy.updateMatrix();
    doorFrameIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(h.frontWallX + h.facingSign * 0.06, 0.99, h.hz);
    dummy.updateMatrix();
    doorLowerWoodIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(h.frontWallX - h.facingSign * 0.06, 2.26, h.hz);
    dummy.updateMatrix();
    doorUpperGlassIM.setMatrixAt(idx, dummy.matrix);

    [-1.4, 1.4].forEach((pzOff, pi) => {
      const pid = idx * 2 + pi;
      dummy.position.set(h.frontWallX + h.facingSign * 0.45, 0.43, h.hz + pzOff);
      dummy.updateMatrix();
      potIM.setMatrixAt(pid, dummy.matrix);

      dummy.position.set(h.frontWallX + h.facingSign * 0.45, 0.72, h.hz + pzOff);
      dummy.updateMatrix();
      bushIM.setMatrixAt(pid, dummy.matrix);

      dummy.position.set(h.frontWallX + h.facingSign * 0.52, 0.92, h.hz + pzOff);
      dummy.updateMatrix();
      bloomIM.setMatrixAt(pid, dummy.matrix);
    });
  });
  [
    roofDeckIM,
    parapetIM,
    doorFrameIM,
    doorLowerWoodIM,
    doorUpperGlassIM,
    potIM,
    bushIM,
    bloomIM,
  ].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    group.add(im);
  });

  // Balconies & Iron Rails for 2-story houses
  if (twoStoryHouses.length > 0) {
    const balcY = 4.65;
    const balcW = 2.0;
    const balcD = bodyDepth - 0.4;
    const balcIM = new THREE.InstancedMesh(
      tg(new THREE.BoxGeometry(balcW, 0.24, balcD)),
      parapetMat,
      twoStoryHouses.length
    );
    const railIM = new THREE.InstancedMesh(
      tg(new THREE.BoxGeometry(0.08, 0.72, balcD)),
      ironRailMat,
      twoStoryHouses.length
    );
    twoStoryHouses.forEach((h, idx) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.position.set(h.frontWallX + h.facingSign * (balcW / 2), balcY, h.hz);
      dummy.updateMatrix();
      balcIM.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(h.frontWallX + h.facingSign * (balcW - 0.08), balcY + 0.45, h.hz);
      dummy.updateMatrix();
      railIM.setMatrixAt(idx, dummy.matrix);
    });
    balcIM.instanceMatrix.needsUpdate = true;
    railIM.instanceMatrix.needsUpdate = true;
    balcIM.computeBoundingSphere();
    railIM.computeBoundingSphere();
    group.add(balcIM, railIM);
  }

  // Stair Steps
  if (stairInstances.length > 0) {
    const stairIM = new THREE.InstancedMesh(
      tg(new THREE.BoxGeometry(1, 1, 1)),
      stairStoneMat,
      stairInstances.length
    );
    stairInstances.forEach((st, idx) => {
      dummy.position.set(st.x, st.y, st.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(st.w, st.h, st.d);
      dummy.updateMatrix();
      stairIM.setMatrixAt(idx, dummy.matrix);
    });
    stairIM.instanceMatrix.needsUpdate = true;
    stairIM.computeBoundingSphere();
    group.add(stairIM);
  }

  // Window Wooden Outer Frames & Stone Sills (Instanced!)
  const makeWindowFrameGeo = (wW: number, wH: number) => {
    const hw = wW / 2 + 0.12;
    const hh = wH / 2 + 0.12;
    const iw = wW / 2 - 0.02;
    const ih = wH / 2 - 0.02;
    const s = new THREE.Shape();
    s.moveTo(-hw, -hh);
    s.lineTo(hw, -hh);
    s.lineTo(hw, hh);
    s.lineTo(-hw, hh);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-iw, -ih);
    hole.lineTo(-iw, ih);
    hole.lineTo(iw, ih);
    hole.lineTo(iw, -ih);
    hole.closePath();
    s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false });
    geo.translate(0, 0, -0.12);
    return geo;
  };
  const frames1 = frameInstances.filter((f) => f.floor === 1);
  const frames2 = frameInstances.filter((f) => f.floor === 2);
  const buildFrameIM = (list: typeof frameInstances, wW: number, wH: number) => {
    if (list.length === 0) return;
    const fIM = new THREE.InstancedMesh(
      tg(makeWindowFrameGeo(wW, wH)),
      frameWoodMat,
      list.length
    );
    const sIM = new THREE.InstancedMesh(
      tg(new THREE.BoxGeometry(wW + 0.36, 0.2, 0.36)),
      stairStoneMat,
      list.length
    );
    list.forEach((f, idx) => {
      dummy.position.set(f.wx, f.wy, f.wz);
      dummy.rotation.set(0, f.yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fIM.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(f.wx, f.wy - wH / 2 - 0.06, f.wz);
      dummy.updateMatrix();
      sIM.setMatrixAt(idx, dummy.matrix);
    });
    fIM.instanceMatrix.needsUpdate = true;
    sIM.instanceMatrix.needsUpdate = true;
    fIM.computeBoundingSphere();
    sIM.computeBoundingSphere();
    group.add(fIM, sIM);
  };
  buildFrameIM(frames1, 2.3, 1.98);
  buildFrameIM(frames2, 2.1, 1.78);

  // 3. Festive Mexican Papel Picado Banners overhead across the 860m street (Instanced!)
  const picadoColors = [0xff2e7a, 0x22c55e, 0xfacc15, 0x06b6d4, 0xf97316, 0xa855f7];
  const ropeMat = tm(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
  const flagMat = tm(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  const picadoRowCount = 31; // Every ~27m along 860m!
  const flagsPerRow = 13;
  const ropeIM = new THREE.InstancedMesh(
    tg(new THREE.CylinderGeometry(0.03, 0.03, streetHalfWidth * 2 + 7, 5)),
    ropeMat,
    picadoRowCount
  );
  const flagIM = new THREE.InstancedMesh(
    tg(new THREE.PlaneGeometry(0.95, 0.72)),
    flagMat,
    picadoRowCount * flagsPerRow
  );
  const flagBaseData: Array<{ x: number; y: number; z: number; phase: number }> = [];

  for (let rowIdx = 0; rowIdx < picadoRowCount; rowIdx++) {
    const pz = -405 + rowIdx * 27;
    const yBase = 8.9 + (rowIdx % 2) * 0.7;
    dummy.position.set(cx, yBase, cz + pz);
    dummy.rotation.set(0, 0, Math.PI / 2);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ropeIM.setMatrixAt(rowIdx, dummy.matrix);

    for (let f = 0; f < flagsPerRow; f++) {
      const fx =
        cx - streetHalfWidth - 2.6 + (f / (flagsPerRow - 1)) * (streetHalfWidth * 2 + 5.2);
      const sag = Math.sin((f / (flagsPerRow - 1)) * Math.PI) * 0.65;
      const fy = yBase - 0.36 - sag;
      const fz = cz + pz;
      const idx = rowIdx * flagsPerRow + f;
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flagIM.setMatrixAt(idx, dummy.matrix);
      flagIM.setColorAt(idx, tmpColor.setHex(picadoColors[(f + rowIdx) % picadoColors.length]));
      flagBaseData.push({ x: fx, y: fy, z: fz, phase: f * 0.6 + rowIdx });
    }
  }
  ropeIM.instanceMatrix.needsUpdate = true;
  flagIM.instanceMatrix.needsUpdate = true;
  if (flagIM.instanceColor) flagIM.instanceColor.needsUpdate = true;
  ropeIM.computeBoundingSphere();
  flagIM.computeBoundingSphere();
  group.add(ropeIM, flagIM);

  // 4. Rooftop Dogs ("perritos en el techo") distributed along the 860m street
  const dogFurColors = [0xd99b52, 0xf3e5ab, 0x7c4a24, 0x475569];
  const dogSpotMat = tm(new THREE.MeshStandardMaterial({ color: 0x261a10, roughness: 0.78 }));
  const dogCollarMat = tm(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }));
  const dogFurMats = dogFurColors.map((cHex) =>
    tm(new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.75 }))
  );
  const sharedDogBodyGeo = tg(new THREE.BoxGeometry(0.58, 0.46, 0.86));
  const sharedDogLegGeo = tg(new THREE.CylinderGeometry(0.08, 0.07, 0.34, 6));
  const sharedDogCollarGeo = tg(new THREE.TorusGeometry(0.22, 0.045, 6, 12));
  const sharedDogHeadGeo = tg(new THREE.BoxGeometry(0.46, 0.42, 0.46));
  const sharedDogSnoutGeo = tg(new THREE.BoxGeometry(0.28, 0.2, 0.26));
  const sharedDogNoseGeo = tg(new THREE.SphereGeometry(0.06, 6, 5));
  const sharedDogEyeGeo = tg(new THREE.SphereGeometry(0.05, 6, 5));
  const sharedDogEarGeo = tg(new THREE.ConeGeometry(0.11, 0.26, 5));
  const sharedDogTailGeo = tg(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 6));

  roofSpecs
    .filter((r) => r.hasDog)
    .forEach((spec, idx) => {
      const dRoot = new THREE.Group();
      const furMat = dogFurMats[idx % dogFurMats.length];
      const body = new THREE.Mesh(sharedDogBodyGeo, furMat);
      body.position.set(0, 0.42, 0);
      dRoot.add(body);

      [
        [-0.18, 0.17, 0.28],
        [0.18, 0.17, 0.28],
        [-0.18, 0.17, -0.28],
        [0.18, 0.17, -0.28],
      ].forEach(([lx, ly, lz]) => {
        const leg = new THREE.Mesh(sharedDogLegGeo, furMat);
        leg.position.set(lx, ly, lz);
        dRoot.add(leg);
      });

      const collar = new THREE.Mesh(sharedDogCollarGeo, dogCollarMat);
      collar.position.set(0, 0.62, 0.36);
      collar.rotation.x = Math.PI / 2 - 0.35;
      dRoot.add(collar);

      const headGrp = new THREE.Group();
      headGrp.position.set(0, 0.78, 0.42);
      const cranium = new THREE.Mesh(sharedDogHeadGeo, furMat);
      const snout = new THREE.Mesh(sharedDogSnoutGeo, furMat);
      snout.position.set(0, -0.08, 0.28);
      const nose = new THREE.Mesh(sharedDogNoseGeo, dogSpotMat);
      nose.position.set(0, -0.02, 0.41);
      const eyeL = new THREE.Mesh(sharedDogEyeGeo, dogSpotMat);
      eyeL.position.set(-0.13, 0.07, 0.23);
      const eyeR = eyeL.clone();
      eyeR.position.set(0.13, 0.07, 0.23);
      const earL = new THREE.Mesh(sharedDogEarGeo, dogSpotMat);
      earL.position.set(-0.16, 0.27, -0.04);
      earL.rotation.z = 0.22;
      const earR = new THREE.Mesh(sharedDogEarGeo, dogSpotMat);
      earR.position.set(0.16, 0.27, -0.04);
      earR.rotation.z = -0.22;
      headGrp.add(cranium, snout, nose, eyeL, eyeR, earL, earR);
      dRoot.add(headGrp);

      const tail = new THREE.Mesh(sharedDogTailGeo, furMat);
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

  // 5. Stinky Green Tomatoes ("tomates apestosos") — reduced by 50% (5 total instead of 10!)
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
  const sharedTomatoOrbGeo = tg(new THREE.SphereGeometry(0.38, 11, 9));
  const sharedTomatoSplatGeo = tg(new THREE.SphereGeometry(0.16, 7, 6));
  const sharedTomatoRingGeo = tg(new THREE.TorusGeometry(0.56, 0.045, 6, 18));

  const stinkBaseZs = [-130, -56, 6, 64, 138]; // 50% fewer tomatoes than the original 10!
  stinkBaseZs.forEach((zOff, idx) => {
    const sx = cx + ((idx % 2 === 0 ? -1 : 1) * (1.8 + ((idx * 1.37) % 3.6)));
    const sz = cz + zOff;
    const tGrp = new THREE.Group();
    tGrp.position.set(sx, 0.55, sz);

    const orb = new THREE.Mesh(sharedTomatoOrbGeo, stinkBodyMat);
    orb.scale.set(1.1, 0.9, 1.1);
    const splat1 = new THREE.Mesh(sharedTomatoSplatGeo, stinkSplotchMat);
    splat1.position.set(0.24, 0.14, 0.16);
    const splat2 = splat1.clone();
    splat2.position.set(-0.22, -0.1, -0.18);
    const ringMesh = new THREE.Mesh(sharedTomatoRingGeo, stinkRingMat);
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

  const sirenRedLight = new THREE.PointLight(0xff2244, 0, 38, 1.4);
  sirenRedLight.position.set(-0.6, 2.6, -0.1);
  const sirenBlueLight = new THREE.PointLight(0x2277ff, 0, 38, 1.4);
  sirenBlueLight.position.set(0.6, 2.6, -0.1);

  policeCar.add(chassis, doorStripeL, cabin, lightBar, sirenRedLight, sirenBlueLight);
  policeCar.position.set(cx, 0, cz + 28);
  policeCar.visible = false;
  group.add(policeCar);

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

  // Warm colonial lighting tracks the active player along the 860m street
  const streetGlowA = new THREE.PointLight(0xffe7b8, 0.95, 75, 1.15);
  streetGlowA.position.set(cx, 12, cz - 24);
  const streetGlowB = new THREE.PointLight(0xffe7b8, 0.95, 75, 1.15);
  streetGlowB.position.set(cx, 12, cz + 24);
  group.add(streetGlowA, streetGlowB);

  const isInBounds = (x: number, z: number) =>
    Math.abs(x - cx) <= halfW && Math.abs(z - cz) <= halfD - 2.6;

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

  const getRoofSpectatorPos = (slot: number, nearZ?: number) => {
    let targetDog: RooftopDogActor | undefined;
    if (typeof nearZ === 'number' && dogs.length > 0) {
      let bestDist = Infinity;
      for (let i = 0; i < dogs.length; i++) {
        const d = Math.abs(dogs[i].z - nearZ);
        if (d < bestDist) {
          bestDist = d;
          targetDog = dogs[i];
        }
      }
    } else {
      targetDog = dogs[slot % Math.max(1, dogs.length)];
    }
    if (!targetDog) {
      return { x: cx - 12, y: 8.6, z: nearZ ?? cz, yaw: Math.PI / 2 };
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
      const dz = w.z - z;
      if (Math.abs(dz) > maxDist) continue;
      const dx = w.x - x;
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

  const petNearestDog = (x: number, y: number, z: number, radius = 6.5): RooftopDogActor | null => {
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

  const agitateRandomDogs = (count = 2, duration = 4.2, nearZ?: number) => {
    if (dogs.length === 0) return;
    if (typeof nearZ === 'number') {
      const sorted = dogs
        .slice()
        .sort((a, b) => Math.abs(a.z - nearZ) - Math.abs(b.z - nearZ));
      for (let i = 0; i < Math.min(count, sorted.length); i++) {
        sorted[i].agitationTimer = Math.max(sorted[i].agitationTimer, duration);
        sorted[i].barkBubbleTimer = Math.max(sorted[i].barkBubbleTimer, 2.0);
      }
      return;
    }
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
    const anchorZ = THREE.MathUtils.clamp(
      focusZ ?? cz,
      cz - halfD + 36,
      cz + halfD - 36
    );
    policeCar.visible = true;
    const flash = Math.sin(elapsed * 16) >= 0;
    beaconRedMat.emissiveIntensity = flash ? 2.4 : 0.15;
    beaconBlueMat.emissiveIntensity = flash ? 0.15 : 2.4;
    sirenRedLight.intensity = flash ? 5.2 : 0.2;
    sirenBlueLight.intensity = flash ? 0.2 : 5.2;

    if (phase === 'warning') {
      const approachZ = anchorZ + 28 + Math.sin(elapsed * 2.4) * 5;
      policeCar.position.set(cx, 0.02, approachZ);
      policeCar.rotation.y = Math.PI;
      policeOfficer.visible = false;
      return;
    }

    // Active patrol right along the player's current block of the 860m street!
    policeCar.position.set(cx, 0.02, anchorZ + 6 + Math.sin(elapsed * 0.7) * 6);
    policeCar.rotation.y = Math.PI;
    policeOfficer.visible = true;
    if (typeof focusX === 'number' && typeof focusZ === 'number') {
      if (Math.abs(policeOfficer.position.z - focusZ) > 48) {
        policeOfficer.position.set(cx + 2.5, 0.02, anchorZ + 12);
      } else {
        policeOfficer.position.set(
          THREE.MathUtils.lerp(policeOfficer.position.x, focusX, 0.05),
          0.02,
          THREE.MathUtils.lerp(policeOfficer.position.z, focusZ, 0.05)
        );
      }
      policeOfficer.rotation.y = Math.atan2(
        focusX - policeOfficer.position.x,
        focusZ - policeOfficer.position.z
      );
    } else {
      const patrolZ = anchorZ + Math.sin(elapsed * 1.15) * 18;
      const patrolX = cx + Math.cos(elapsed * 0.85) * 2.4;
      policeOfficer.position.set(patrolX, 0.02, patrolZ);
      policeOfficer.rotation.y = Math.sin(elapsed * 2.2) * 1.3;
    }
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
      tItem.z = cz + stinkBaseZs[i % stinkBaseZs.length];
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

  const update = (elapsed: number, dt: number, focusZ?: number) => {
    const fz = focusZ ?? cz;
    streetGlowA.position.z = fz - 26;
    streetGlowB.position.z = fz + 26;

    // 1. Shake broken window frames briefly
    for (let i = 0; i < windows.length; i++) {
      const w = windows[i];
      if (w.shakeTimer > 0) {
        w.shakeTimer = Math.max(0, w.shakeTimer - dt);
        w.frameGroup.rotation.z =
          w.shakeTimer > 0 ? Math.sin(w.shakeTimer * 48) * 0.08 : 0;
      }
    }

    // 2. Sway visible overhead papel picado flags smoothly (single InstancedMesh update!)
    let flagsDirty = false;
    for (let i = 0; i < flagBaseData.length; i++) {
      const fd = flagBaseData[i];
      if (Math.abs(fd.z - fz) > 150) continue;
      dummy.position.set(fd.x, fd.y, fd.z);
      dummy.rotation.set(Math.sin(elapsed * 3.2 + fd.phase) * 0.28, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      flagIM.setMatrixAt(i, dummy.matrix);
      flagsDirty = true;
    }
    if (flagsDirty) flagIM.instanceMatrix.needsUpdate = true;

    // 2b. Subtle living-room indoor lamp shimmer ("casas con vida")
    warmGlowMat.opacity = 0.23 + Math.sin(elapsed * 4.2) * 0.05;

    // 3. Spin & respawn the 5 stinky green tomatoes near the active street corridor
    for (let i = 0; i < tomatoes.length; i++) {
      const tmItem = tomatoes[i];
      if (!tmItem.available) {
        tmItem.respawnTimer -= dt;
        if (tmItem.respawnTimer <= 0) {
          tmItem.available = true;
          tmItem.x = cx + (Math.random() - 0.5) * (streetHalfWidth * 1.5);
          tmItem.z = THREE.MathUtils.clamp(
            fz + (Math.random() - 0.5) * 160,
            cz - halfD + 14,
            cz + halfD - 14
          );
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
      d.head.rotation.x = excited
        ? Math.sin(elapsed * 14 + i) * 0.24
        : 0.15 + Math.sin(elapsed * 2 + i) * 0.08;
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
