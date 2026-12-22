import * as THREE from 'three';
import type { ElevatedSurface } from './buildSchoolWorld';
import { AABB, RAINBOW_PARKOUR_ARENA } from './schoolMapData';

export type ParkourPlatformShape =
  | 'box'
  | 'cylinder'
  | 'hexagon'
  | 'diamond'
  | 'cross'
  | 'bar'
  | 'star'
  | 'triangle';

export interface ParkourSurfaceHit {
  hit: boolean;
  y: number;
  platformIndex: number;
  isRotating: boolean;
  carryDx: number;
  carryDy: number;
  carryDz: number;
  carryYaw: number;
}

export type ParkourObstacleKind =
  | 'water'
  | 'fire'
  | 'guillotine'
  | 'wrecking_ball'
  | 'spikes_4tick';

export interface ParkourObstacleHit {
  onWater: boolean;
  hitHazard: 'none' | 'fire' | 'guillotine' | 'wrecking_ball' | 'spikes';
  pushX: number;
  pushZ: number;
  nearSpikeTick: number; // -1 if none, 0..3 tick, 4 erupt!
}

export interface RainbowParkourSystem {
  group: THREE.Group;
  update: (elapsed: number) => void;
  getStartPos: () => { x: number; y: number; z: number };
  getCheckpointPos: (checkpointIdx?: number) => { x: number; y: number; z: number };
  getFinishCloudPos: () => THREE.Vector3;
  setCloudCollectedCooldown: (seconds: number) => void;
  sampleSurfaceAt: (
    x: number,
    y: number,
    z: number,
    footRadius: number,
    prevY: number,
    dt: number
  ) => ParkourSurfaceHit;
  sampleObstaclesAt: (
    x: number,
    y: number,
    z: number,
    footRadius: number
  ) => ParkourObstacleHit;
  getPlatformProgress: (x: number, y: number, z: number) => number;
  getCheckpointReached: (x: number, y: number, z: number) => number;
  getTotalCheckpoints: () => number;
  getTotalPlatforms: () => number;
  isInCourseBounds: (x: number, z: number) => boolean;
  setParkourHorizonVisible: (visible: boolean) => void;
}

interface BuildRainbowParkourDeps {
  group: THREE.Group;
  colliders: AABB[];
  elevatedSurfaces: ElevatedSurface[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, threshold?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

interface ParkourPlatform {
  meshGroup: THREE.Group;
  shape: ParkourPlatformShape;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  radius: number;
  innerRadius: number;
  armHalfW: number;
  thickness: number;
  baseY: number;
  amp: number;
  bobSpeed: number;
  bobPhase: number;
  rotSpeed: number; // rad/s around Y (0 if static)
  rotPhase: number;
  currentY: number;
  prevY: number;
  currentAngle: number;
  isCheckpoint: boolean;
  checkpointNumber: number;
  index: number;
}

interface ParkourObstacle {
  platform: ParkourPlatform;
  kind: ParkourObstacleKind;
  localX: number;
  localZ: number;
  radius: number;
  phase: number;
  // Dynamic visual references
  meshA?: THREE.Object3D;
  meshB?: THREE.Object3D;
  warnMat?: THREE.MeshBasicMaterial;
  flames?: THREE.Mesh[];
  // Live state updated each frame
  currentGap: number; // guillotine half-gap
  ballLocalX: number;
  ballLocalZ: number;
  ballLocalY: number;
  spikePhase: number; // 0..3 ticks, 4 = UP
  spikeJustTicked: number; // -1 unless ticked this frame
  spikeHeight: number;
  prevTickSlot: number;
}

const PLATFORM_COUNT = 50;
const PLAT_SCALE = 1.5; // +50% larger platforms while keeping exact jump edgeGap proportions!

const RAINBOW_HEX = [
  0xff3666, // Bright Red/Pink
  0xff881c, // Vivid Orange
  0xffe026, // Sunny Yellow
  0x2ee66b, // Neon Lime
  0x1ebcff, // Sky Cyan
  0x6b5bff, // Electric Indigo
  0xd447ff, // Vivid Magenta
];

function createRobloxStudTexture(
  baseHex: number,
  maxAnisotropy: number,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const col = new THREE.Color(baseHex);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);

    const studCenters = [
      [32, 32],
      [96, 32],
      [32, 96],
      [96, 96],
    ];
    for (const [sx, sy] of studCenters) {
      ctx.beginPath();
      ctx.arc(sx, sy + 2, 17, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, sy, 17, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${Math.min(255, r + 30)},${Math.min(255, g + 30)},${Math.min(255, b + 30)},0.96)`;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.stroke();
    }
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createSignBannerTexture(
  title: string,
  subtitle: string,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#ff3b78');
    grad.addColorStop(0.25, '#ff9824');
    grad.addColorStop(0.5, '#ffe033');
    grad.addColorStop(0.75, '#33e680');
    grad.addColorStop(1, '#33b5ff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    ctx.fillStyle = 'rgba(25, 16, 48, 0.82)';
    ctx.fillRect(10, 10, 492, 140);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 132);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText(title, 256, 60);

    ctx.fillStyle = '#ffe566';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Exact local-space hit check for every parkour platform shape. */
function isPointOnPlatformShape(
  mp: ParkourPlatform,
  wx: number,
  wz: number,
  pad: number
): boolean {
  const dx = wx - mp.cx;
  const dz = wz - mp.cz;
  const c = Math.cos(mp.currentAngle);
  const s = Math.sin(mp.currentAngle);
  // Inverse of Three.js rotation.y (x' = x*cos + z*sin, z' = -x*sin + z*cos)
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;

  switch (mp.shape) {
    case 'box':
    case 'bar':
      return Math.abs(lx) <= mp.halfW + pad && Math.abs(lz) <= mp.halfD + pad;

    case 'cylinder': {
      const r = mp.radius + pad;
      return lx * lx + lz * lz <= r * r;
    }

    case 'hexagon': {
      // Exact regular flat-top/pointy-top hexagon matching CylinderGeometry(r, r, h, 6)
      // Three.js 6-sided Cylinder puts vertices at angle = k*PI/3 (starting along +Z),
      // so apothem = radius * cos(PI/6). Check exact max projection on 3 edge normals.
      const ax = Math.abs(lx);
      const az = Math.abs(lz);
      const apothem = mp.radius * 0.8660254 + pad;
      if (ax > apothem) return false;
      return 0.5 * ax + 0.8660254 * az <= apothem;
    }

    case 'diamond': {
      const hw = mp.halfW + pad * 1.15;
      const hd = mp.halfD + pad * 1.15;
      return Math.abs(lx) / hw + Math.abs(lz) / hd <= 1.0;
    }

    case 'cross': {
      const armLen = mp.halfW + pad;
      const armW = mp.armHalfW + pad;
      const onX = Math.abs(lx) <= armLen && Math.abs(lz) <= armW;
      const onZ = Math.abs(lz) <= armLen && Math.abs(lx) <= armW;
      return onX || onZ;
    }

    case 'star': {
      // 5-pointed star radial profile aligned with createStarGeometry tips at -PI/2 + k*(2*PI/5)
      const dist = Math.hypot(lx, lz);
      if (dist > mp.radius + pad) return false;
      if (dist <= mp.innerRadius + pad * 0.8) return true;
      const ang = Math.atan2(lz, lx);
      const seg = (Math.PI * 2) / 5;
      const u = (((ang + Math.PI * 0.5) % seg) + seg) % seg / seg;
      const tipFactor = Math.abs(u - 0.5) * 2; // 1.0 at tip, 0.0 at valley
      const rEdge = mp.innerRadius + (mp.radius - mp.innerRadius) * tipFactor + pad;
      return dist <= rEdge;
    }

    case 'triangle': {
      // Matches CylinderGeometry(r, r, h, 3) with vertices at (0, r), (r*sin120, -r*0.5), (-r*sin120, -r*0.5)
      const r = mp.radius + pad * 1.2;
      const ax = Math.abs(lx);
      const apothem = r * 0.5;
      if (lz < -apothem) return false;
      // Slanted side line from (0, r) to (r*sqrt(3)/2, -r/2)
      return 0.8660254 * ax + 0.5 * lz <= apothem;
    }
  }
}

function createStarGeometry(
  outerR: number,
  innerR: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (i === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  // Lay flat in XZ plane centered around Y=0
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness / 2, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates the upgraded 50-platform Rainbow Parkour course with exact per-shape
 * hitboxes, 8 distinct 3D shapes, deterministic rotating platforms (synced for 4P multiplayer),
 * decorative floating geometric figures, 4 mid-course checkpoints, and the Finish Cloud Reward.
 */
export function buildRainbowParkour(
  deps: BuildRainbowParkourDeps
): RainbowParkourSystem {
  const {
    group,
    elevatedSurfaces,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    woodMat,
    maxAnisotropy,
  } = deps;

  const arenaGroup = new THREE.Group();
  arenaGroup.name = 'RainbowParkourArena';
  group.add(arenaGroup);

  // Shared geometries & vivid glossy rainbow materials
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 3.1, 8));
  const flagGeo = trackGeo(new THREE.BoxGeometry(1.35, 0.72, 0.12));
  const cylinderGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 20));
  const hexGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 6));
  const triGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 3));
  const starGeo = trackGeo(createStarGeometry(3.0 * PLAT_SCALE, 1.55 * PLAT_SCALE, 0.78));
  const starTrimGeo = trackGeo(createStarGeometry(3.14 * PLAT_SCALE, 1.66 * PLAT_SCALE, 0.2));
  const diamondGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 4));
  const decoTorusGeo = trackGeo(new THREE.TorusGeometry(3.8, 0.28, 10, 28));
  const decoOctaGeo = trackGeo(new THREE.OctahedronGeometry(1.25, 0));
  const decoKnotGeo = trackGeo(new THREE.TorusKnotGeometry(1.15, 0.28, 48, 8));

  const rainbowMats = RAINBOW_HEX.map((hex) => {
    const tex = createRobloxStudTexture(hex, maxAnisotropy, trackTex);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.26,
        metalness: 0.08,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.16,
      })
    );
  });

  const whiteGlossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.24,
      emissive: 0xdff6ff,
      emissiveIntensity: 0.22,
    })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd83b,
      roughness: 0.22,
      metalness: 0.38,
      emissive: 0xffaa00,
      emissiveIntensity: 0.32,
    })
  );
  const safetyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4ecff,
      roughness: 0.65,
      transparent: true,
      opacity: 0.88,
    })
  );

  // Lightweight pastel horizon skirt shown ONLY during Parkour isolated optimization mode
  const parkourHorizonGroup = new THREE.Group();
  parkourHorizonGroup.name = 'ParkourHorizonOnly';
  parkourHorizonGroup.visible = false;
  const horizonSkyFloor = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(280, 28)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xe3f1ff, fog: true }))
  );
  horizonSkyFloor.rotation.x = -Math.PI / 2;
  horizonSkyFloor.position.set(0, -1.6, 212);
  parkourHorizonGroup.add(horizonSkyFloor);

  const hillColors = [0xffc4de, 0xffe8a8, 0xb8f2c8, 0xb4dcff, 0xdfc2ff];
  const hillGeo = trackGeo(new THREE.SphereGeometry(28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  for (let hi = 0; hi < 14; hi++) {
    const a = (hi / 14) * Math.PI * 2;
    const dist = 148 + (hi % 3) * 20;
    const hill = new THREE.Mesh(
      hillGeo,
      trackMat(new THREE.MeshBasicMaterial({ color: hillColors[hi % hillColors.length], fog: true }))
    );
    hill.position.set(Math.cos(a) * dist, -2.5, 212 + Math.sin(a) * dist);
    hill.scale.set(1.4 + (hi % 2) * 0.4, 0.55 + (hi % 3) * 0.22, 1.1 + (hi % 2) * 0.35);
    parkourHorizonGroup.add(hill);
  }
  const horizonCloudGeo = trackGeo(new THREE.SphereGeometry(9, 10, 8));
  const horizonCloudMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }));
  for (let ci = 0; ci < 12; ci++) {
    const a = (ci / 12) * Math.PI * 2 + 0.2;
    const r = 112 + (ci % 2) * 22;
    const cl = new THREE.Group();
    cl.position.set(Math.cos(a) * r, 24 + (ci % 3) * 6, 212 + Math.sin(a) * r);
    const p0 = new THREE.Mesh(horizonCloudGeo, horizonCloudMat);
    p0.scale.set(1.6, 0.65, 1.0);
    const p1 = new THREE.Mesh(horizonCloudGeo, horizonCloudMat);
    p1.scale.set(1.0, 0.55, 0.85);
    p1.position.set(-9, -1.2, 0);
    const p2 = new THREE.Mesh(horizonCloudGeo, horizonCloudMat);
    p2.scale.set(1.05, 0.58, 0.85);
    p2.position.set(9.5, -1.0, 0);
    cl.add(p0, p1, p2);
    parkourHorizonGroup.add(cl);
  }
  arenaGroup.add(parkourHorizonGroup);

  // Soft pastel landing zone floor beneath the expanded 50-platform course
  // (sized/positioned dynamically after platform layout is generated)
  const safetyFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1, 0.14, 1)),
    safetyMat
  );
  safetyFloor.receiveShadow = true;
  arenaGroup.add(safetyFloor);

  // Approach walkway connecting central campus south road right to start pad
  const approachWalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10, 0.14, 42)),
    rainbowMats[4]
  );
  approachWalk.position.set(0, 0.04, 132);
  approachWalk.receiveShadow = true;
  arenaGroup.add(approachWalk);

  // Perimeter rails (positioned dynamically around final course bounding box)
  const perimeterRails: THREE.Mesh[] = [
    new THREE.Mesh(unitBoxGeo, rainbowMats[0]),
    new THREE.Mesh(unitBoxGeo, rainbowMats[4]),
    new THREE.Mesh(unitBoxGeo, rainbowMats[2]),
    new THREE.Mesh(unitBoxGeo, rainbowMats[6]),
  ];
  for (const rail of perimeterRails) arenaGroup.add(rail);

  // 1. Start Pad (static solid pad scaled +50% to match larger course platforms)
  const startTopY = 0.85;
  const startPadW = 10.4 * PLAT_SCALE;
  const startPadD = 8.2 * PLAT_SCALE;
  const startPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(startPadW, startTopY, startPadD)),
    rainbowMats[3]
  );
  startPad.position.set(RAINBOW_PARKOUR_ARENA.startX, startTopY / 2, RAINBOW_PARKOUR_ARENA.startZ);
  startPad.castShadow = true;
  startPad.receiveShadow = true;
  addDarkEdges(startPad);
  arenaGroup.add(startPad);

  elevatedSurfaces.push({
    minX: RAINBOW_PARKOUR_ARENA.startX - startPadW * 0.5,
    maxX: RAINBOW_PARKOUR_ARENA.startX + startPadW * 0.5,
    minZ: RAINBOW_PARKOUR_ARENA.startZ - startPadD * 0.5,
    maxZ: RAINBOW_PARKOUR_ARENA.startZ + startPadD * 0.5,
    getHeight: () => startTopY,
  });

  // Start Arch + Glowing Beacon
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.95, 7.6, 0.95));
  const pillarL = new THREE.Mesh(pillarGeo, rainbowMats[0]);
  pillarL.position.set(-4.3, 4.1, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  const pillarR = new THREE.Mesh(pillarGeo, rainbowMats[4]);
  pillarR.position.set(4.3, 4.1, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  addDarkEdges(pillarL);
  addDarkEdges(pillarR);

  const bannerTex = createSignBannerTexture(
    'PARKOUR ARCOÍRIS 50',
    '🌀 50 Plataformas · Figuras y Giros · 4J',
    trackTex,
    maxAnisotropy
  );
  const bannerBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.4, 2.5, 0.55)),
    trackMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.3 }))
  );
  bannerBox.position.set(0, 8.2, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  addDarkEdges(bannerBox);

  const archRingGroup = new THREE.Group();
  archRingGroup.position.set(0, 4.0, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  for (let ai = 0; ai < 5; ai++) {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(6.6 + ai * 0.55, 0.28, 8, 28, Math.PI)),
      rainbowMats[ai]
    );
    archRingGroup.add(ring);
  }
  arenaGroup.add(pillarL, pillarR, bannerBox, archRingGroup);

  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe44d,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.35,
    })
  );
  const beaconStar = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(1.55, 0)),
    beaconMat
  );
  beaconStar.position.set(0, 14.5, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  arenaGroup.add(beaconStar);

  // 2. Build EXACTLY 50 Serpentine Platforms tuned to the new jump physics:
  //    Jump height H_new = 2.344m (+30%), flat reach R_new = 6.85m (-15%).
  //    - Flat jumps: exact edge-to-edge gap ≈ 5.5m–6.05m (~80%–88% of reach; tightest ~90%)
  //    - 10 High-step platforms: rise +1.70m–1.82m (~73%–78% of max height), steady amp=0,
  //      with safe edge-to-edge gap 3.0m–3.45m (max horizontal travel at Δy=+1.82m is 5.08m).
  const shapeCycle: ParkourPlatformShape[] = [
    'box',
    'cylinder',
    'hexagon',
    'cross',
    'diamond',
    'bar',
    'star',
    'triangle',
  ];

  // Effective directional extent used for gap calculations (+50% larger platforms!)
  const shapeExtent = (shape: ParkourPlatformShape, isCp: boolean): number => {
    if (isCp) return 3.1 * PLAT_SCALE;
    switch (shape) {
      case 'box': return 2.15 * PLAT_SCALE;
      case 'cylinder': return 2.55 * PLAT_SCALE;
      case 'hexagon': return 2.34 * PLAT_SCALE;
      case 'diamond': return 2.25 * PLAT_SCALE;
      case 'cross': return 2.65 * PLAT_SCALE;
      case 'bar': return 2.1 * PLAT_SCALE; // rotating narrow bar: fair extent
      case 'star': return 2.28 * PLAT_SCALE;
      case 'triangle': return 2.05 * PLAT_SCALE;
    }
  };

  // High-step platform indices (~80% of 2.344m max jump height)
  const highStepSet = new Set<number>([3, 8, 13, 18, 23, 28, 33, 38, 43, 47]);
  // Indices where player turns 90° south/east/west (exact serpentine of 50 platforms)
  // Step direction vector from previous platform to platform[idx]:
  const getStepDir = (idx: number): [number, number] => {
    if (idx <= 1) return [0, 1];   // Connector South (0, 1)
    if (idx <= 8) return [1, 0];   // Lane 1 East (2..8)
    if (idx <= 11) return [0, 1];  // Turn 1 South (9..11)
    if (idx <= 23) return [-1, 0]; // Lane 2 West (12..23)
    if (idx <= 26) return [0, 1];  // Turn 2 South (24..26)
    if (idx <= 38) return [1, 0];  // Lane 3 East (27..38)
    if (idx <= 41) return [0, 1];  // Turn 3 South (39..41)
    return [-1, 0];                // Lane 4 West (42..49)
  };

  interface LayoutSpec {
    cx: number;
    cz: number;
    baseY: number;
    amp: number;
    shape: ParkourPlatformShape;
    isCp: boolean;
  }

  const layoutSpecs: LayoutSpec[] = [];
  let prevX = RAINBOW_PARKOUR_ARENA.startX;
  let prevZ = RAINBOW_PARKOUR_ARENA.startZ;
  let prevY = startTopY;
  let prevExt = startPadD * 0.5; // start pad south halfD
  let minCourseX = prevX - 8;
  let maxCourseX = prevX + 8;
  let minCourseZ = prevZ - 8;
  let maxCourseZ = prevZ + 8;

  for (let idx = 0; idx < PLATFORM_COUNT; idx++) {
    const isCp = idx === 9 || idx === 19 || idx === 29 || idx === 39;
    const shape: ParkourPlatformShape = isCp ? 'box' : shapeCycle[idx % shapeCycle.length];
    const ext = shapeExtent(shape, isCp);
    const isHighStep = !isCp && highStepSet.has(idx);
    const nextIsHighStep = idx + 1 < PLATFORM_COUNT && highStepSet.has(idx + 1);
    const [dx, dz] = getStepDir(idx);

    let edgeGap: number;
    let deltaY: number;
    if (idx === 0) {
      edgeGap = 4.9;
      deltaY = 0.85;
    } else if (isHighStep) {
      // High step (~73%–78% of max jump height 2.344m), steady height & safe gap
      edgeGap = shape === 'bar' || shape === 'triangle' ? 2.85 : 3.25;
      deltaY = 1.72 + (idx % 2) * 0.08; // +1.72m or +1.80m
    } else if (isCp) {
      edgeGap = 4.6;
      deltaY = 0.0;
    } else if (shape === 'bar') {
      // Slight mercy for rotating narrow plank
      edgeGap = 5.15;
      deltaY = 0.0;
    } else {
      // Flat jumps spaced ~82%–89% of 6.85m horizontal reach
      edgeGap = idx % 4 === 1 ? 5.95 : 5.6;
      // Gentle dips on a few flats so total altitude stays scenic and exciting
      deltaY = idx % 5 === 2 && prevY > 3.2 ? -0.65 : 0.0;
    }

    const centerStep = prevExt + ext + edgeGap;
    const cx = prevX + dx * centerStep;
    const cz = prevZ + dz * centerStep;
    const baseY = Math.max(1.65, prevY + deltaY);
    // Keep high-step platforms and their launchpads steady (amp=0) so every jump is guaranteed fair
    const amp =
      isCp || isHighStep || nextIsHighStep
        ? 0.0
        : idx % 3 === 0
          ? 0.28
          : idx % 2 === 0
            ? 0.16
            : 0.0;

    layoutSpecs.push({ cx, cz, baseY, amp, shape, isCp });
    prevX = cx;
    prevZ = cz;
    prevY = baseY;
    prevExt = ext;
    if (cx - 10 < minCourseX) minCourseX = cx - 10;
    if (cx + 10 > maxCourseX) maxCourseX = cx + 10;
    if (cz - 10 < minCourseZ) minCourseZ = cz - 10;
    if (cz + 10 > maxCourseZ) maxCourseZ = cz + 10;
  }

  // Dynamic Finish Pad directly past platform #50 along Lane 4 West
  const finishPadHalf = 5.3 * PLAT_SCALE;
  const finishX = prevX - (prevExt + finishPadHalf + 4.4);
  const finishZ = prevZ;
  const endY = Math.max(4.0, prevY + 0.25);
  minCourseX = Math.min(minCourseX, finishX - 10);
  maxCourseX = Math.max(maxCourseX, finishX + 10);
  maxCourseZ = Math.max(maxCourseZ, finishZ + 12);

  // Fit safety floor, perimeter rails, and horizon center to exact generated footprint
  const floorW = maxCourseX - minCourseX + 8;
  const floorD = maxCourseZ - minCourseZ + 8;
  const floorCx = (minCourseX + maxCourseX) * 0.5;
  const floorCz = (minCourseZ + maxCourseZ) * 0.5;
  safetyFloor.scale.set(floorW, 1, floorD);
  safetyFloor.position.set(floorCx, 0.02, floorCz);
  const railH = 0.45;
  perimeterRails[0].scale.set(floorW, railH, 0.55);
  perimeterRails[0].position.set(floorCx, 0.22, floorCz - floorD / 2);
  perimeterRails[1].scale.set(floorW, railH, 0.55);
  perimeterRails[1].position.set(floorCx, 0.22, floorCz + floorD / 2);
  perimeterRails[2].scale.set(0.55, railH, floorD);
  perimeterRails[2].position.set(floorCx - floorW / 2, 0.22, floorCz);
  perimeterRails[3].scale.set(0.55, railH, floorD);
  perimeterRails[3].position.set(floorCx + floorW / 2, 0.22, floorCz);
  const courseMinBoundX = floorCx - floorW / 2 - 2;
  const courseMaxBoundX = floorCx + floorW / 2 + 2;
  const courseMinBoundZ = floorCz - floorD / 2 - 2;
  const courseMaxBoundZ = floorCz + floorD / 2 + 2;
  horizonSkyFloor.position.set(floorCx, -1.6, floorCz);

  const platforms: ParkourPlatform[] = [];
  const checkpointPlatforms: ParkourPlatform[] = [];
  const obstacles: ParkourObstacle[] = [];
  const floatingDecos: Array<{ mesh: THREE.Object3D; baseY: number; speed: number; phase: number }> = [];

  // Shared obstacle geometries & vibrant readable materials
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26b8ff,
      emissive: 0x0b5ea8,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.84,
      roughness: 0.08,
      metalness: 0.35,
    })
  );
  const firePadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b0f0a,
      emissive: 0xff4500,
      emissiveIntensity: 0.85,
      roughness: 0.65,
    })
  );
  const fireFlameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5500,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  const fireFlameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    })
  );
  const ironDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2b303c,
      metalness: 0.65,
      roughness: 0.34,
    })
  );
  const bladeEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdce4f2,
      emissive: 0x455a7a,
      emissiveIntensity: 0.28,
      metalness: 0.82,
      roughness: 0.2,
    })
  );
  const spikeSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6edf7,
      emissive: 0x701624,
      emissiveIntensity: 0.25,
      metalness: 0.78,
      roughness: 0.22,
    })
  );
  const waterGeo = trackGeo(new THREE.CylinderGeometry(1.18, 1.24, 0.06, 18));
  const fireDiscGeo = trackGeo(new THREE.CylinderGeometry(0.95, 1.02, 0.06, 16));
  const flameConeGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.78, 6));
  flameConeGeo.translate(0, 0.38, 0);
  const spikeConeGeo = trackGeo(new THREE.ConeGeometry(0.16, 1.05, 6));
  spikeConeGeo.translate(0, 0.52, 0);
  const guillotinePostGeo = trackGeo(new THREE.BoxGeometry(0.28, 3.2, 0.28));
  const guillotineBladeGeo = trackGeo(new THREE.BoxGeometry(1.18, 1.55, 0.14));
  const wreckBallGeo = trackGeo(new THREE.SphereGeometry(0.72, 12, 10));
  const wreckSpikeGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.32, 5));
  const wreckChainGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 6));
  wreckChainGeo.translate(0, -1.7, 0);

  layoutSpecs.forEach((spec, idx) => {
    const { cx, cz, baseY, amp, shape, isCp } = spec;

    const thickness = 0.78;
    const bobSpeed = isCp ? 1.0 : 1.35 + (idx % 4) * 0.22;
    const bobPhase = idx * 0.72;

    // Spin rotating platforms deterministically (cross, bar, star, and alternating hex/diamond/tri)
    let rotSpeed = 0;
    if (!isCp) {
      const dir = idx % 2 === 0 ? 1 : -1;
      if (shape === 'cross') rotSpeed = dir * (0.72 + (idx % 3) * 0.14);
      else if (shape === 'bar') rotSpeed = dir * (0.64 + (idx % 3) * 0.12);
      else if (shape === 'star') rotSpeed = dir * 0.85;
      else if (shape === 'hexagon' && idx > 5) rotSpeed = dir * 0.95;
      else if (shape === 'diamond' && idx > 12) rotSpeed = dir * 0.62;
      else if (shape === 'triangle' && idx > 15) rotSpeed = dir * 0.58;
    }
    const rotPhase = idx * 0.91;

    let halfW = 2.15;
    let halfD = 2.15;
    let radius = 2.55;
    let innerRadius = 1.55;
    let armHalfW = 1.05;

    const pGroup = new THREE.Group();
    pGroup.position.set(cx, baseY - thickness / 2, cz);

    const isHigh = highStepSet.has(idx);
    const mat = isCp ? goldMat : rainbowMats[idx % rainbowMats.length];
    const trimMat = isCp || isHigh ? goldMat : rotSpeed !== 0 ? goldMat : whiteGlossMat;

    if (shape === 'box') {
      halfW = (isCp ? 3.1 : 2.15) * PLAT_SCALE;
      halfD = (isCp ? 3.1 : 2.15) * PLAT_SCALE;
      const block = new THREE.Mesh(unitBoxGeo, mat);
      block.scale.set(halfW * 2, thickness, halfD * 2);
      block.receiveShadow = true;
      const trim = new THREE.Mesh(unitBoxGeo, trimMat);
      trim.scale.set(halfW * 2 + 0.2, 0.18, halfD * 2 + 0.2);
      trim.position.y = -thickness / 2 + 0.08;
      pGroup.add(block, trim);
    } else if (shape === 'cylinder') {
      radius = 2.55 * PLAT_SCALE;
      const disc = new THREE.Mesh(cylinderGeo, mat);
      disc.scale.set(radius, thickness, radius);
      disc.receiveShadow = true;
      const trim = new THREE.Mesh(cylinderGeo, trimMat);
      trim.scale.set(radius + 0.14, 0.18, radius + 0.14);
      trim.position.y = -thickness / 2 + 0.08;
      pGroup.add(disc, trim);
    } else if (shape === 'hexagon') {
      radius = 2.7 * PLAT_SCALE;
      const hex = new THREE.Mesh(hexGeo, mat);
      hex.scale.set(radius, thickness, radius);
      hex.receiveShadow = true;
      const trim = new THREE.Mesh(hexGeo, trimMat);
      trim.scale.set(radius + 0.16, 0.18, radius + 0.16);
      trim.position.y = -thickness / 2 + 0.08;
      pGroup.add(hex, trim);
    } else if (shape === 'diamond') {
      halfW = 3.1 * PLAT_SCALE;
      halfD = 3.1 * PLAT_SCALE;
      const dm = new THREE.Mesh(diamondGeo, mat);
      dm.scale.set(halfW, thickness, halfD);
      dm.receiveShadow = true;
      const trim = new THREE.Mesh(diamondGeo, trimMat);
      trim.scale.set(halfW + 0.16, 0.18, halfD + 0.16);
      trim.position.y = -thickness / 2 + 0.08;
      pGroup.add(dm, trim);
    } else if (shape === 'cross') {
      halfW = 3.55 * PLAT_SCALE;
      armHalfW = 1.05 * PLAT_SCALE;
      const armX = new THREE.Mesh(unitBoxGeo, mat);
      armX.scale.set(halfW * 2, thickness, armHalfW * 2);
      armX.receiveShadow = true;
      const armZ = new THREE.Mesh(unitBoxGeo, mat);
      armZ.scale.set(armHalfW * 2, thickness, halfW * 2);
      armZ.receiveShadow = true;
      const hub = new THREE.Mesh(cylinderGeo, trimMat);
      hub.scale.set(1.32 * PLAT_SCALE, thickness + 0.06, 1.32 * PLAT_SCALE);
      pGroup.add(armX, armZ, hub);
    } else if (shape === 'bar') {
      halfW = 3.45 * PLAT_SCALE;
      halfD = 1.08 * PLAT_SCALE;
      const plank = new THREE.Mesh(unitBoxGeo, mat);
      plank.scale.set(halfW * 2, thickness, halfD * 2);
      plank.receiveShadow = true;
      const hub = new THREE.Mesh(cylinderGeo, trimMat);
      hub.scale.set(0.92 * PLAT_SCALE, thickness + 0.08, 0.92 * PLAT_SCALE);
      const endA = new THREE.Mesh(unitBoxGeo, trimMat);
      endA.scale.set(0.32, thickness + 0.05, halfD * 2 + 0.1);
      endA.position.x = -halfW + 0.16;
      const endB = new THREE.Mesh(unitBoxGeo, trimMat);
      endB.scale.set(0.32, thickness + 0.05, halfD * 2 + 0.1);
      endB.position.x = halfW - 0.16;
      pGroup.add(plank, hub, endA, endB);
    } else if (shape === 'star') {
      radius = 3.0 * PLAT_SCALE;
      innerRadius = 1.55 * PLAT_SCALE;
      const st = new THREE.Mesh(starGeo, mat);
      st.receiveShadow = true;
      const trim = new THREE.Mesh(starTrimGeo, trimMat);
      trim.position.y = -thickness / 2 + 0.08;
      pGroup.add(st, trim);
    } else if (shape === 'triangle') {
      radius = 3.05 * PLAT_SCALE;
      const tr = new THREE.Mesh(triGeo, mat);
      tr.scale.set(radius, thickness, radius);
      tr.receiveShadow = true;
      const trim = new THREE.Mesh(triGeo, trimMat);
      trim.scale.set(radius + 0.16, 0.18, radius + 0.16);
      trim.position.y = -thickness / 2 + 0.08;
      pGroup.add(tr, trim);
    }

    // Subtle upward chevron ring indicator beneath high-step platforms
    if (isHigh) {
      const upBeacon = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.1, 0.1, 6, 18)),
        whiteGlossMat
      );
      upBeacon.rotation.x = Math.PI / 2;
      upBeacon.position.y = -thickness / 2 - 0.25;
      pGroup.add(upBeacon);
    }

    let cpNum = -1;
    if (isCp) {
      cpNum = checkpointPlatforms.length;
      const pole = new THREE.Mesh(poleGeo, woodMat);
      pole.position.set(-halfW * 0.68, thickness / 2 + 1.55, 0);
      const flag = new THREE.Mesh(flagGeo, rainbowMats[cpNum % rainbowMats.length]);
      flag.position.set(-halfW * 0.68 + 0.68, thickness / 2 + 2.65, 0);
      pGroup.add(pole, flag);

      // Decorative glowing floating ring above each checkpoint
      const cpRing = new THREE.Mesh(decoTorusGeo, rainbowMats[(cpNum + 2) % rainbowMats.length]);
      cpRing.position.set(cx, baseY + 3.2, cz);
      cpRing.scale.setScalar(0.92);
      arenaGroup.add(cpRing);
      floatingDecos.push({ mesh: cpRing, baseY: baseY + 3.2, speed: 0.9, phase: cpNum * 1.2 });
    }

    // Add colorful geometric sky figures floating alongside the course
    if (idx > 0 && idx % 6 === 0 && !isCp) {
      const side = idx % 12 === 0 ? 1 : -1;
      const decoMesh =
        idx % 18 === 0
          ? new THREE.Mesh(decoKnotGeo, rainbowMats[(idx + 1) % rainbowMats.length])
          : new THREE.Mesh(decoOctaGeo, rainbowMats[(idx + 3) % rainbowMats.length]);
      const dy = baseY + 3.4 + (idx % 2) * 1.4;
      decoMesh.position.set(cx + side * 6.5, dy, cz + side * 4.2);
      arenaGroup.add(decoMesh);
      floatingDecos.push({ mesh: decoMesh, baseY: dy, speed: 1.1 * side, phase: idx * 0.5 });
    }

    arenaGroup.add(pGroup);

    const mp: ParkourPlatform = {
      meshGroup: pGroup,
      shape,
      cx,
      cz,
      halfW,
      halfD,
      radius,
      innerRadius,
      armHalfW,
      thickness,
      baseY,
      amp,
      bobSpeed,
      bobPhase,
      rotSpeed,
      rotPhase,
      currentY: baseY,
      prevY: baseY,
      currentAngle: rotPhase,
      isCheckpoint: isCp,
      checkpointNumber: cpNum,
      index: idx,
    };
    platforms.push(mp);
    if (isCp) checkpointPlatforms.push(mp);

    // Populate diverse platform obstacles starting from platform #2 (skip checkpoints & very narrow bars for fairness)
    if (!isCp && idx >= 2 && shape !== 'bar') {
      const topLocalY = thickness / 2;
      const obsKind: ParkourObstacleKind | null = (() => {
        const mod = idx % 10;
        if (mod === 2 || mod === 7) return 'water'; // Slippery water puddles
        if (mod === 4) return 'fire'; // Blazing no-step fire zones
        if (mod === 5 && (shape === 'box' || shape === 'cylinder' || shape === 'hexagon'))
          return 'guillotine'; // Twin closing axe blades
        if (mod === 6 && (shape === 'box' || shape === 'cylinder' || shape === 'hexagon' || shape === 'diamond'))
          return 'wrecking_ball'; // Lunging overhead spiked ball
        if (mod === 8 || (mod === 3 && idx >= 13)) return 'spikes_4tick'; // 4-tick warning spikes!
        return null;
      })();

      if (obsKind === 'water') {
        const puddle = new THREE.Mesh(waterGeo, waterMat);
        const rx = shape === 'triangle' ? 0.85 : 1.08;
        const rz = shape === 'triangle' ? 0.72 : 0.92;
        puddle.scale.set(rx, 1, rz);
        puddle.position.set(0, topLocalY + 0.025, 0);
        pGroup.add(puddle);
        obstacles.push({
          platform: mp,
          kind: 'water',
          localX: 0,
          localZ: 0,
          radius: 1.25 * Math.max(rx, rz),
          phase: idx * 0.7,
          meshA: puddle,
          currentGap: 0,
          ballLocalX: 0,
          ballLocalZ: 0,
          ballLocalY: 0,
          spikePhase: 0,
          spikeJustTicked: -1,
          spikeHeight: 0,
          prevTickSlot: -1,
        });
      } else if (obsKind === 'fire') {
        const fGroup = new THREE.Group();
        fGroup.position.set(idx % 2 === 0 ? 0.35 : -0.35, topLocalY + 0.03, 0);
        const disc = new THREE.Mesh(fireDiscGeo, firePadMat);
        disc.scale.set(0.88, 1, 0.88);
        fGroup.add(disc);
        const flames: THREE.Mesh[] = [];
        for (let fi = 0; fi < 5; fi++) {
          const fa = (fi / 5) * Math.PI * 2;
          const fr = fi === 0 ? 0 : 0.45;
          const fm = new THREE.Mesh(
            flameConeGeo,
            fi % 2 === 0 ? fireFlameOuterMat : fireFlameInnerMat
          );
          fm.position.set(Math.cos(fa) * fr, 0.03, Math.sin(fa) * fr);
          fm.scale.setScalar(fi === 0 ? 1.15 : 0.82);
          fGroup.add(fm);
          flames.push(fm);
        }
        pGroup.add(fGroup);
        obstacles.push({
          platform: mp,
          kind: 'fire',
          localX: fGroup.position.x,
          localZ: fGroup.position.z,
          radius: 0.88,
          phase: idx * 1.1,
          meshA: fGroup,
          flames,
          currentGap: 0,
          ballLocalX: 0,
          ballLocalZ: 0,
          ballLocalY: 0,
          spikePhase: 0,
          spikeJustTicked: -1,
          spikeHeight: 0,
          prevTickSlot: -1,
        });
      } else if (obsKind === 'guillotine') {
        const gFrame = new THREE.Group();
        gFrame.position.set(0, topLocalY, 0);
        const postL = new THREE.Mesh(guillotinePostGeo, ironDarkMat);
        postL.position.set(-2.05, 1.6, 0);
        const postR = new THREE.Mesh(guillotinePostGeo, ironDarkMat);
        postR.position.set(2.05, 1.6, 0);
        const beam = new THREE.Mesh(unitBoxGeo, ironDarkMat);
        beam.scale.set(4.5, 0.34, 0.34);
        beam.position.set(0, 3.15, 0);
        const bladeL = new THREE.Mesh(guillotineBladeGeo, bladeEdgeMat);
        bladeL.position.set(-1.35, 0.95, 0);
        const bladeR = new THREE.Mesh(guillotineBladeGeo, bladeEdgeMat);
        bladeR.position.set(1.35, 0.95, 0);
        gFrame.add(postL, postR, beam, bladeL, bladeR);
        pGroup.add(gFrame);
        obstacles.push({
          platform: mp,
          kind: 'guillotine',
          localX: 0,
          localZ: 0,
          radius: 1.9,
          phase: idx * 0.85,
          meshA: bladeL,
          meshB: bladeR,
          currentGap: 1.35,
          ballLocalX: 0,
          ballLocalZ: 0,
          ballLocalY: 0,
          spikePhase: 0,
          spikeJustTicked: -1,
          spikeHeight: 0,
          prevTickSlot: -1,
        });
      } else if (obsKind === 'wrecking_ball') {
        const arch = new THREE.Group();
        arch.position.set(0, topLocalY, 0);
        const pivot = new THREE.Group();
        pivot.position.set(0, 4.3, 0);
        const supportPost = new THREE.Mesh(unitBoxGeo, ironDarkMat);
        supportPost.scale.set(0.32, 4.5, 0.32);
        supportPost.position.set(0, 2.25, -1.9);
        const topArm = new THREE.Mesh(unitBoxGeo, ironDarkMat);
        topArm.scale.set(0.28, 0.28, 2.1);
        topArm.position.set(0, 4.3, -0.95);
        const chain = new THREE.Mesh(wreckChainGeo, ironDarkMat);
        const ball = new THREE.Mesh(wreckBallGeo, ironDarkMat);
        ball.position.set(0, -3.4, 0);
        for (let si = 0; si < 6; si++) {
          const sp = new THREE.Mesh(wreckSpikeGeo, spikeSteelMat);
          const ang = (si / 6) * Math.PI * 2;
          sp.position.set(Math.cos(ang) * 0.72, 0, Math.sin(ang) * 0.72);
          sp.rotation.z = -Math.PI / 2;
          sp.rotation.y = -ang;
          ball.add(sp);
        }
        pivot.add(chain, ball);
        arch.add(supportPost, topArm, pivot);
        pGroup.add(arch);
        obstacles.push({
          platform: mp,
          kind: 'wrecking_ball',
          localX: 0,
          localZ: 0,
          radius: 0.92,
          phase: idx * 1.15,
          meshA: pivot,
          meshB: ball,
          currentGap: 0,
          ballLocalX: 0,
          ballLocalZ: 0,
          ballLocalY: 0.9,
          spikePhase: 0,
          spikeJustTicked: -1,
          spikeHeight: 0,
          prevTickSlot: -1,
        });
      } else if (obsKind === 'spikes_4tick') {
        const sGroup = new THREE.Group();
        sGroup.position.set(0, topLocalY + 0.02, 0);
        const warnMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xffd23f,
            transparent: true,
            opacity: 0.5,
          })
        );
        const plate = new THREE.Mesh(unitBoxGeo, ironDarkMat);
        plate.scale.set(2.05, 0.08, 2.05);
        const warnRim = new THREE.Mesh(unitBoxGeo, warnMat);
        warnRim.scale.set(2.22, 0.06, 2.22);
        warnRim.position.y = 0.01;
        const spikesSub = new THREE.Group();
        const offs = [
          [0, 0],
          [-0.68, -0.68],
          [0.68, -0.68],
          [-0.68, 0.68],
          [0.68, 0.68],
        ];
        for (const [ox, oz] of offs) {
          const sp = new THREE.Mesh(spikeConeGeo, spikeSteelMat);
          sp.position.set(ox, 0, oz);
          spikesSub.add(sp);
        }
        spikesSub.position.y = -0.95;
        sGroup.add(warnRim, plate, spikesSub);
        pGroup.add(sGroup);
        obstacles.push({
          platform: mp,
          kind: 'spikes_4tick',
          localX: 0,
          localZ: 0,
          radius: 1.12,
          phase: idx * 0.65,
          meshA: spikesSub,
          warnMat,
          currentGap: 0,
          ballLocalX: 0,
          ballLocalZ: 0,
          ballLocalY: 0,
          spikePhase: 0,
          spikeJustTicked: -1,
          spikeHeight: 0,
          prevTickSlot: -1,
        });
      }
    }
  });

  // 3. Finish Sky Platform dynamically connected after Platform #50 + Floating Cloud Reward
  const finishGroup = new THREE.Group();
  finishGroup.position.set(finishX, endY / 2, finishZ);

  const finishBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(finishPadHalf * 2, endY, finishPadHalf * 2)),
    rainbowMats[5]
  );
  finishBase.receiveShadow = true;
  addDarkEdges(finishBase);

  const finishTopRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(finishPadHalf * 2 + 0.3, 0.48, finishPadHalf * 2 + 0.3)),
    goldMat
  );
  finishTopRim.position.y = endY / 2 - 0.2;
  addDarkEdges(finishTopRim);
  finishGroup.add(finishBase, finishTopRim);

  const finishBannerTex = createSignBannerTexture(
    '☁️ ¡META PARKOUR 50!',
    'Toca la Nube para flotar 1 min 30 s',
    trackTex,
    maxAnisotropy
  );
  const finishBanner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.8, 2.1, 0.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.3 }))
  );
  finishBanner.position.set(0, endY / 2 + 4.8, 2.2);
  addDarkEdges(finishBanner);
  const fpL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 5.2, 0.5)), goldMat);
  fpL.position.set(-4.1, endY / 2 + 2.6, 2.2);
  const fpR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 5.2, 0.5)), goldMat);
  fpR.position.set(4.1, endY / 2 + 2.6, 2.2);
  finishGroup.add(finishBanner, fpL, fpR);
  arenaGroup.add(finishGroup);

  // Finish pad IS a solid full pillar touching the ground so it registers in elevatedSurfaces
  elevatedSurfaces.push({
    minX: finishX - finishPadHalf,
    maxX: finishX + finishPadHalf,
    minZ: finishZ - finishPadHalf,
    maxZ: finishZ + finishPadHalf,
    getHeight: () => endY,
  });

  // Multi-part 3D Fluffy Cloud Collectible on Finish Platform
  const cloudRewardGroup = new THREE.Group();
  cloudRewardGroup.position.set(finishX, endY + 1.6, finishZ);

  const cloudPuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      emissive: 0xcbeeff,
      emissiveIntensity: 0.42,
    })
  );
  const cloudPuffs: Array<[number, number, number, number]> = [
    [0, 0.1, 0, 1.15],
    [-1.05, -0.08, 0.12, 0.85],
    [1.05, -0.08, -0.1, 0.85],
    [-0.48, 0.46, -0.2, 0.78],
    [0.5, 0.42, 0.22, 0.74],
    [0, -0.14, 0.7, 0.66],
    [0, -0.14, -0.7, 0.66],
  ];
  const puffGeo = trackGeo(new THREE.SphereGeometry(1, 14, 12));
  for (const [px, py, pz, r] of cloudPuffs) {
    const puff = new THREE.Mesh(puffGeo, cloudPuffMat);
    puff.scale.setScalar(r);
    puff.position.set(px, py, pz);
    cloudRewardGroup.add(puff);
  }
  const haloRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.85, 0.12, 10, 28)),
    goldMat
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.y = -0.35;
  cloudRewardGroup.add(haloRing);
  arenaGroup.add(cloudRewardGroup);

  let cloudCooldown = 0;
  let lastElapsed = 0;

  return {
    group: arenaGroup,
    update: (elapsed: number) => {
      const dt = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
      lastElapsed = elapsed;

      for (let i = 0; i < platforms.length; i++) {
        const mp = platforms[i];
        mp.prevY = mp.currentY;
        mp.currentY =
          mp.baseY + (mp.amp > 0 ? Math.sin(elapsed * mp.bobSpeed + mp.bobPhase) * mp.amp : 0);
        mp.meshGroup.position.y = mp.currentY - mp.thickness / 2;
        if (mp.rotSpeed !== 0) {
          mp.currentAngle = elapsed * mp.rotSpeed + mp.rotPhase;
          mp.meshGroup.rotation.y = mp.currentAngle;
        }
      }

      for (let i = 0; i < floatingDecos.length; i++) {
        const d = floatingDecos[i];
        d.mesh.rotation.y = elapsed * d.speed + d.phase;
        d.mesh.rotation.x = Math.sin(elapsed * 0.6 + d.phase) * 0.35;
        d.mesh.position.y = d.baseY + Math.sin(elapsed * 1.6 + d.phase) * 0.4;
      }

      beaconStar.rotation.y = elapsed * 1.45;
      beaconStar.rotation.x = elapsed * 0.75;
      beaconStar.position.y = 14.5 + Math.sin(elapsed * 2.2) * 0.55;

      if (cloudCooldown > 0) {
        cloudCooldown = Math.max(0, cloudCooldown - dt);
      }

      const bob = Math.sin(elapsed * 2.6) * 0.3;
      cloudRewardGroup.position.y = endY + 1.6 + bob;
      cloudRewardGroup.rotation.y = elapsed * 0.9;
      haloRing.rotation.z = elapsed * 1.4;
      const targetScale = cloudCooldown > 0 ? 0.55 : 1.0 + Math.sin(elapsed * 3.8) * 0.06;
      cloudRewardGroup.scale.setScalar(targetScale);

      // Animate all platform obstacles deterministically for multiplayer fairness!
      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        ob.spikeJustTicked = -1;
        if (ob.kind === 'water' && ob.meshA) {
          const wPulse = 1 + Math.sin(elapsed * 2.8 + ob.phase) * 0.035;
          ob.meshA.scale.y = 1;
          ob.meshA.rotation.y = Math.sin(elapsed * 0.9 + ob.phase) * 0.08 * wPulse;
        } else if (ob.kind === 'fire' && ob.flames) {
          for (let fi = 0; fi < ob.flames.length; fi++) {
            const fm = ob.flames[fi];
            fm.scale.y = 0.72 + Math.sin(elapsed * 16 + ob.phase + fi * 1.4) * 0.32;
            fm.rotation.z = Math.sin(elapsed * 10 + fi) * 0.14;
          }
        } else if (ob.kind === 'guillotine' && ob.meshA && ob.meshB) {
          // Twin blades smoothly open wide, then slam shut together across X=0!
          const w = Math.sin(elapsed * 2.35 + ob.phase);
          const openNorm = Math.max(0, (w + 0.18) / 1.18); // closes tightly when w < -0.18
          const halfGap = 0.52 + openNorm * 1.18;
          ob.currentGap = halfGap;
          ob.meshA.position.x = -halfGap;
          ob.meshB.position.x = halfGap;
        } else if (ob.kind === 'wrecking_ball' && ob.meshA) {
          // Aggressive lunging pendulum swing across the platform width!
          const swingAng = Math.sin(elapsed * 2.15 + ob.phase) * 0.88;
          ob.meshA.rotation.z = swingAng;
          const chainLen = 3.4;
          ob.ballLocalX = Math.sin(swingAng) * chainLen;
          ob.ballLocalY = 4.3 - Math.cos(swingAng) * chainLen;
          ob.ballLocalZ = 0;
        } else if (ob.kind === 'spikes_4tick' && ob.meshA && ob.warnMat) {
          // Exact 4-tick warning cycle (4 * 0.55s = 2.2s) -> ERUPT UP (1.15s) -> Retract (0.65s)
          const cycleLen = 4.0;
          const ct = (elapsed + ob.phase) % cycleLen;
          if (ct < 2.2) {
            const tick = Math.min(3, Math.floor(ct / 0.55));
            const sub = (ct % 0.55) / 0.55;
            ob.spikePhase = tick;
            if (tick !== ob.prevTickSlot) {
              ob.prevTickSlot = tick;
              ob.spikeJustTicked = tick;
            }
            const flash = Math.pow(1 - sub, 2.0);
            ob.warnMat.color.setHex(tick >= 2 ? 0xff2233 : tick === 1 ? 0xff7b1a : 0xffdf3b);
            ob.warnMat.opacity = 0.35 + flash * 0.62;
            ob.spikeHeight = Math.sin(sub * Math.PI) * 0.16; // subtle tick rattle!
            ob.meshA.position.y = -0.95 + ob.spikeHeight;
          } else if (ct < 3.35) {
            if (ob.prevTickSlot !== 4) {
              ob.prevTickSlot = 4;
              ob.spikeJustTicked = 4; // Erupt cue!
            }
            ob.spikePhase = 4;
            ob.warnMat.color.setHex(0xff0022);
            ob.warnMat.opacity = 0.92;
            const upT = Math.min(1, (ct - 2.2) / 0.1);
            ob.spikeHeight = upT * 1.02;
            ob.meshA.position.y = -0.95 + ob.spikeHeight;
          } else {
            ob.prevTickSlot = -1;
            ob.spikePhase = 0;
            const retT = (ct - 3.35) / 0.65;
            ob.warnMat.color.setHex(0x883344);
            ob.warnMat.opacity = 0.25 * (1 - retT);
            ob.spikeHeight = (1 - retT) * 1.02;
            ob.meshA.position.y = -0.95 + ob.spikeHeight;
          }
        }
      }
    },
    getStartPos: () => ({
      x: RAINBOW_PARKOUR_ARENA.startX,
      y: startTopY,
      z: RAINBOW_PARKOUR_ARENA.startZ,
    }),
    getCheckpointPos: (checkpointIdx = 0) => {
      const safeIdx = Math.max(
        0,
        Math.min(checkpointPlatforms.length - 1, checkpointIdx)
      );
      const cp = checkpointPlatforms[safeIdx];
      if (!cp) {
        return {
          x: RAINBOW_PARKOUR_ARENA.startX,
          y: startTopY,
          z: RAINBOW_PARKOUR_ARENA.startZ,
        };
      }
      return { x: cp.cx, y: cp.currentY, z: cp.cz };
    },
    getFinishCloudPos: () => new THREE.Vector3(finishX, endY + 1.5, finishZ),
    setCloudCollectedCooldown: (seconds: number) => {
      cloudCooldown = Math.max(cloudCooldown, seconds);
    },
    sampleSurfaceAt: (
      x: number,
      y: number,
      z: number,
      footRadius: number,
      prevY: number,
      dt: number
    ): ParkourSurfaceHit => {
      // Quick broadphase outside dynamic parkour arena bounds
      if (
        x < courseMinBoundX ||
        x > courseMaxBoundX ||
        z < courseMinBoundZ ||
        z > courseMaxBoundZ
      ) {
        return {
          hit: false,
          y: 0,
          platformIndex: -1,
          isRotating: false,
          carryDx: 0,
          carryDy: 0,
          carryDz: 0,
          carryYaw: 0,
        };
      }
      let best: ParkourPlatform | null = null;
      let bestY = -Infinity;
      const footMargin = Math.max(0.12, footRadius * 0.42);
      for (let i = 0; i < platforms.length; i++) {
        const mp = platforms[i];
        // Fast bounding-circle reject before exact shape check
        const maxR = Math.max(mp.halfW, mp.halfD, mp.radius) + footMargin + 0.5;
        const dx = x - mp.cx;
        const dz = z - mp.cz;
        if (dx * dx + dz * dz > maxR * maxR) continue;

        const topY = mp.currentY;
        // Exact vertical support check: only land/stand when feet are crossing/on top face
        // (NEVER snap up from underneath a platform!)
        const onTopBand = y >= topY - 0.52 && y <= topY + 0.24;
        const crossingFromAbove = prevY >= topY - 0.36 && y <= topY + 0.14;
        if (!onTopBand && !crossingFromAbove) continue;

        if (!isPointOnPlatformShape(mp, x, z, footMargin)) continue;
        if (topY > bestY) {
          bestY = topY;
          best = mp;
        }
      }
      if (!best) {
        return {
          hit: false,
          y: 0,
          platformIndex: -1,
          isRotating: false,
          carryDx: 0,
          carryDy: 0,
          carryDz: 0,
          carryYaw: 0,
        };
      }
      let carryDx = 0;
      const carryDy = best.currentY - best.prevY;
      let carryDz = 0;
      let carryYaw = 0;
      if (best.rotSpeed !== 0 && dt > 0) {
        const dAng = best.rotSpeed * dt;
        const dx = x - best.cx;
        const dz = z - best.cz;
        const c = Math.cos(dAng);
        const s = Math.sin(dAng);
        // Rotate player around platform center in exact sync with Three.js rotation.y (+angle CCW around +Y: x' = x*cos + z*sin, z' = -x*sin + z*cos)
        const nx = dx * c + dz * s;
        const nz = -dx * s + dz * c;
        carryDx = nx - dx;
        carryDz = nz - dz;
        carryYaw = dAng;
      }
      return {
        hit: true,
        y: bestY,
        platformIndex: best.index,
        isRotating: best.rotSpeed !== 0,
        carryDx,
        carryDy,
        carryDz,
        carryYaw,
      };
    },
    sampleObstaclesAt: (
      x: number,
      y: number,
      z: number,
      footRadius: number
    ): ParkourObstacleHit => {
      const result: ParkourObstacleHit = {
        onWater: false,
        hitHazard: 'none',
        pushX: 0,
        pushZ: 0,
        nearSpikeTick: -1,
      };
      if (
        x < courseMinBoundX ||
        x > courseMaxBoundX ||
        z < courseMinBoundZ ||
        z > courseMaxBoundZ
      ) {
        return result;
      }
      for (let i = 0; i < obstacles.length; i++) {
        const ob = obstacles[i];
        const mp = ob.platform;
        const dx = x - mp.cx;
        const dz = z - mp.cz;
        if (dx * dx + dz * dz > 64) continue; // fast reject sized for +50% platforms
        const dy = y - mp.currentY;
        if (dy < -0.6 || dy > 3.2) continue;

        // Convert player world position to platform local coordinates
        const c = Math.cos(mp.currentAngle);
        const s = Math.sin(mp.currentAngle);
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;

        if (ob.kind === 'spikes_4tick' && ob.spikeJustTicked >= 0) {
          result.nearSpikeTick = ob.spikeJustTicked;
        }

        if (ob.kind === 'water') {
          if (dy <= 0.45 && Math.hypot(lx - ob.localX, lz - ob.localZ) <= ob.radius + footRadius * 0.3) {
            result.onWater = true;
          }
        } else if (ob.kind === 'fire') {
          if (dy <= 0.92 && Math.hypot(lx - ob.localX, lz - ob.localZ) <= ob.radius + footRadius * 0.18) {
            result.hitHazard = 'fire';
            return result;
          }
        } else if (ob.kind === 'guillotine') {
          // Blades pinch inward across X=0 at Z=0
          if (dy <= 1.75 && Math.abs(lz) <= 0.48 + footRadius * 0.35 && Math.abs(lx) <= 1.55) {
            const bladeLeftInner = -ob.currentGap + 0.59;
            const bladeRightInner = ob.currentGap - 0.59;
            if (lx <= bladeLeftInner + footRadius * 0.3 || lx >= bladeRightInner - footRadius * 0.3) {
              result.hitHazard = 'guillotine';
              return result;
            }
          }
        } else if (ob.kind === 'wrecking_ball') {
          const bDist = Math.hypot(lx - ob.ballLocalX, lz - ob.ballLocalZ);
          const bDy = Math.abs(dy + 0.7 - ob.ballLocalY);
          if (bDist <= 0.85 + footRadius * 0.35 && bDy <= 1.05) {
            result.hitHazard = 'wrecking_ball';
            result.pushX = dx >= 0 ? 1 : -1;
            result.pushZ = dz >= 0 ? 1 : -1;
            return result;
          }
        } else if (ob.kind === 'spikes_4tick') {
          if (
            ob.spikeHeight >= 0.42 &&
            dy <= 1.08 &&
            Math.abs(lx - ob.localX) <= 1.02 + footRadius * 0.2 &&
            Math.abs(lz - ob.localZ) <= 1.02 + footRadius * 0.2
          ) {
            result.hitHazard = 'spikes';
            return result;
          }
        }
      }
      return result;
    },
    getPlatformProgress: (x: number, y: number, z: number) => {
      for (let i = platforms.length - 1; i >= 0; i--) {
        const mp = platforms[i];
        if (
          Math.abs(y - mp.currentY) <= 1.2 &&
          isPointOnPlatformShape(mp, x, z, 0.2)
        ) {
          return i;
        }
      }
      return -1;
    },
    getCheckpointReached: (x: number, y: number, z: number) => {
      for (let i = checkpointPlatforms.length - 1; i >= 0; i--) {
        const cp = checkpointPlatforms[i];
        if (
          Math.abs(y - cp.currentY) <= 1.25 &&
          isPointOnPlatformShape(cp, x, z, 0.25)
        ) {
          return i;
        }
      }
      return -1;
    },
    getTotalCheckpoints: () => checkpointPlatforms.length,
    getTotalPlatforms: () => platforms.length,
    isInCourseBounds: (x: number, z: number) =>
      x >= courseMinBoundX &&
      x <= courseMaxBoundX &&
      z >= courseMinBoundZ &&
      z <= courseMaxBoundZ,
    setParkourHorizonVisible: (visible: boolean) => {
      parkourHorizonGroup.visible = visible;
    },
  };
}
