import * as THREE from 'three';
import { AABB } from './schoolMapData';
import type { BuildingRuntime, ElevatedSurface, InteractiveObject } from './buildSchoolWorld';
import { buildOxxoParkLobby, OXXO_PARK_SEATS } from './buildOxxoParkLobby';

export type PowerUpQuestKind = 'highJump' | 'superSpeed' | 'tinyMode';

export interface PowerUpQuestInfo {
  active: boolean;
  kind: PowerUpQuestKind | null;
  targetX: number;
  targetZ: number;
  remainingCoins: number;
  totalCoins: number;
}

export interface RainbowCoin {
  id: string;
  label: string;
  x: number;
  baseY: number;
  floorY: number;
  z: number;
  value: number;
  collected: boolean;
  mesh: THREE.Group;
  phase: number;
}

export interface CollectiblesAndShopDeps {
  group: THREE.Group;
  colliders: AABB[];
  elevatedSurfaces: ElevatedSurface[];
  buildings: BuildingRuntime[];
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  darkTrimMat: THREE.Material;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface CollectiblesAndShopRuntime {
  coins: RainbowCoin[];
  questCoins: RainbowCoin[];
  activateQuest: (kind: PowerUpQuestKind) => void;
  clearQuest: () => void;
  getQuestInfo: () => PowerUpQuestInfo;
  update: (dt: number, elapsed: number) => void;
}

export const SHOP_POSITION = { x: 185.0, z: -48.0 };

function createRainbowHeartCoinTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Diagonal vibrant rainbow bands
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0.0, '#ff5f8f');
  grad.addColorStop(0.18, '#ff9f45');
  grad.addColorStop(0.36, '#ffe659');
  grad.addColorStop(0.55, '#6de58f');
  grad.addColorStop(0.75, '#59c7ff');
  grad.addColorStop(0.95, '#c485ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Glossy diagonal shine highlight
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.45);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(-160, -28, 320, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(-160, 12, 320, 12);
  ctx.restore();

  // Golden coin rim & inner cute star spark
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 18;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createShopBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fff6fb';
  ctx.fillRect(0, 0, 512, 144);

  const cols = ['#ff7fa8', '#ffb35c', '#ffe266', '#7ee69b', '#6cc8ff', '#c599ff'];
  const sw = 488 / cols.length;
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(12 + i * sw, 12, sw + 1, 18);
  });

  ctx.strokeStyle = '#24192e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 134);

  ctx.fillStyle = '#d94884';
  ctx.font = 'bold 38px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TIENDITA ARCOÍRIS', 256, 76);

  ctx.fillStyle = '#5e3d66';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('♡ Cambia Monedas por Accesorios ♡', 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createOxxoSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Iconic bold crimson red & golden yellow stripes
  ctx.fillStyle = '#d91e2b';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#ffcb05';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 170, 512, 22);

  // White inner rounded plaque behind OXXO letters
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(74, 34, 364, 124, 24);
  ctx.fill();
  ctx.strokeStyle = '#ffcb05';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Bold iconic red OXXO text
  ctx.fillStyle = '#d91e2b';
  ctx.font = '900 108px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OXXO', 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createClosedRegisterSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 384, 192);
  ctx.fillStyle = '#d91e2b';
  ctx.fillRect(0, 0, 384, 72);
  ctx.strokeStyle = '#d91e2b';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 374, 182);

  ctx.fillStyle = '#ffeb3b';
  ctx.font = '900 44px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CERRADA', 192, 39);

  ctx.fillStyle = '#222222';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('CAJA 2 NO DISPONIBLE', 192, 114);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Pase a Caja 1  →', 192, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createOpenRegisterSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#ffcb05';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAJA 1', 128, 46);
  ctx.fillStyle = '#ffe033';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('ABIERTA', 128, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createOxxoTileFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f5f1e6';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#fcf9f2' : '#eae2d0';
      ctx.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
    }
  }
  ctx.strokeStyle = '#d3cbb8';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRainbowAwningTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const cols = ['#ff88b0', '#ffffff', '#ffe570', '#ffffff', '#7fd4ff', '#ffffff', '#c79eff'];
  const sw = 256 / cols.length;
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createHeartCoinGeometry(): THREE.ExtrudeGeometry {
  const s = 1.05;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.3 * s);
  shape.bezierCurveTo(0.32 * s, -0.04 * s, 0.4 * s, 0.26 * s, 0.18 * s, 0.33 * s);
  shape.bezierCurveTo(0.05 * s, 0.36 * s, 0, 0.21 * s, 0, 0.15 * s);
  shape.bezierCurveTo(0, 0.21 * s, -0.05 * s, 0.36 * s, -0.18 * s, 0.33 * s);
  shape.bezierCurveTo(-0.4 * s, 0.26 * s, -0.32 * s, -0.04 * s, 0, -0.3 * s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 3,
    curveSegments: 18,
  });
  geo.center();

  // Normalize UVs cleanly across the centered XY heart silhouette so rainbow stripes wrap nicely
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const spanX = Math.max(0.01, bb.max.x - bb.min.x);
  const spanY = Math.max(0.01, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uv.setXY(i, (px - bb.min.x) / spanX, (py - bb.min.y) / spanY);
  }
  uv.needsUpdate = true;

  return geo;
}

interface CoinSpot {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  floorY?: number;
  value?: number;
}

const COIN_SPOTS: CoinSpot[] = [
  // Campus walkways & central plaza
  { id: 'coin-plaza-1', label: 'Patio Central', x: -26.0, y: 0.78, z: 4.2 },
  { id: 'coin-plaza-2', label: 'Pasillo Norte', x: -16.8, y: 0.78, z: -31.0 },
  { id: 'coin-plaza-3', label: 'Pasillo Sur', x: -16.8, y: 0.78, z: 37.6 },
  { id: 'coin-booth-nw', label: 'Caseta de Entrada', x: -64.4, y: 0.85, z: -50.0 },

  // Classrooms, Library & Restrooms
  { id: 'coin-arte', label: 'Salón de Arte', x: -14.0, y: 0.85, z: -51.8 },
  { id: 'coin-musica', label: 'Salón de Música', x: 29.4, y: 0.85, z: -51.8 },
  { id: 'coin-1a', label: 'Salón 1-A', x: -58.0, y: 0.85, z: -18.2 },
  { id: 'coin-2b', label: 'Salón 2-B', x: -47.6, y: 0.85, z: 23.8 },
  { id: 'coin-academia', label: 'Academia Arcoíris', x: 9.8, y: 0.85, z: 4.2 },
  { id: 'coin-ciencias', label: 'Salón de Ciencias', x: 60.2, y: 0.85, z: 4.2 },
  { id: 'coin-biblio', label: 'Biblioteca Arcoíris', x: -12.6, y: 0.85, z: 54.6 },
  { id: 'coin-banos', label: 'Baños', x: 37.8, y: 0.85, z: 54.6 },

  // Parquesito Arcoíris (cx = -65, cz = 57)
  { id: 'coin-park-bridge', label: 'Puente Arcoíris', x: -74.0, y: 1.56, z: 60.0, floorY: 0.82 },
  { id: 'coin-park-tunnel', label: 'Casita Túnel', x: -74.0, y: 0.88, z: 51.6 },
  { id: 'coin-park-seesaw', label: 'Subibajas', x: -57.5, y: 0.82, z: 56.0 },
  { id: 'coin-park-slide', label: 'Resbaladilla', x: -50.0, y: 0.82, z: 59.0 },
  { id: 'coin-park-climb', label: 'Pasamanos', x: -50.0, y: 0.82, z: 69.0 },

  // Surrounding Rainbow-Cloud City Houses (2x porches & interiors!)
  { id: 'coin-house-n1', label: 'Casa Norte 1', x: -90, y: 0.85, z: -123.5 },
  { id: 'coin-house-n2', label: 'Casa Norte 2', x: -30, y: 0.85, z: -136.0 },
  { id: 'coin-house-n3', label: 'Casa Norte 3', x: 30, y: 0.85, z: -123.5 },
  { id: 'coin-house-n4', label: 'Casa Norte 4', x: 90, y: 0.85, z: -136.0 },
  { id: 'coin-house-s1', label: 'Casa Sur 1', x: -90, y: 0.85, z: 123.5 },
  { id: 'coin-house-s2', label: 'Casa Sur 2', x: -30, y: 0.85, z: 136.0 },
  { id: 'coin-house-s3', label: 'Casa Sur 3', x: 30, y: 0.85, z: 123.5 },
  { id: 'coin-house-s4', label: 'Casa Sur 4', x: 90, y: 0.85, z: 136.0 },
  { id: 'coin-house-w1', label: 'Casa Oeste 1', x: -145.5, y: 0.85, z: -60 },
  { id: 'coin-house-w2', label: 'Casa Oeste 2', x: -158.0, y: 0.85, z: 0 },
  { id: 'coin-house-w3', label: 'Casa Oeste 3', x: -145.5, y: 0.85, z: 60 },
  { id: 'coin-house-e1', label: 'Casa Este 1', x: 145.5, y: 0.85, z: -60 },
  { id: 'coin-house-e2', label: 'Casa Este 2', x: 158.0, y: 0.85, z: 0 },
  { id: 'coin-house-e3', label: 'Casa Este 3', x: 145.5, y: 0.85, z: 60 },

  // Extra Courtyard Bonus Coins
  { id: 'coin-east-courtyard', label: 'Jardín Este', x: 88.0, y: 0.78, z: -36.0 },
  { id: 'coin-south-courtyard', label: 'Jardín Sur', x: 88.0, y: 0.78, z: 44.0 },
  { id: 'coin-west-gate', label: 'Entrada Vía Láctea', x: -93.0, y: 0.78, z: 4.2 },
];

export function buildCollectiblesAndShop(
  deps: CollectiblesAndShopDeps
): CollectiblesAndShopRuntime {
  const {
    group,
    colliders,
    elevatedSurfaces,
    buildings,
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat: _darkTrimMat,
    woodMat,
    maxAnisotropy,
  } = deps;

  // =========================================================================
  // 1. RAINBOW HEART COINS (Monedas de Corazón Arcoíris)
  // =========================================================================
  const coinTex = trackTex(createRainbowHeartCoinTexture(maxAnisotropy));
  const coinMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: coinTex,
      emissive: 0xffd1eb,
      emissiveIntensity: 0.18,
      roughness: 0.25,
      metalness: 0.18,
    })
  );
  const coinGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffc83d,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.45,
    })
  );
  const coinOutlineMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x24192e, side: THREE.BackSide })
  );
  const shadowAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9ec8,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );

  const heartGeo = trackGeo(createHeartCoinGeometry());
  const sparkleGeo = trackGeo(new THREE.OctahedronGeometry(0.085, 0));
  const auraGeo = trackGeo(new THREE.CircleGeometry(0.42, 16));

  const coins: RainbowCoin[] = COIN_SPOTS.map((spot, idx) => {
    const cg = new THREE.Group();
    cg.position.set(spot.x, spot.y, spot.z);

    const heartMesh = new THREE.Mesh(heartGeo, coinMat);
    heartMesh.castShadow = true;
    const outlineHull = new THREE.Mesh(heartGeo, coinOutlineMat);
    outlineHull.scale.set(1.09, 1.09, 1.24);
    heartMesh.add(outlineHull);

    // Cute tiny golden sparkle above the heart coin
    const sparkle = new THREE.Mesh(sparkleGeo, coinGoldMat);
    sparkle.position.set(0.28, 0.32, 0.05);

    cg.add(heartMesh, sparkle);

    const floorY = spot.floorY ?? 0.06;
    const localAura = new THREE.Mesh(auraGeo, shadowAuraMat);
    localAura.rotation.x = -Math.PI / 2;
    localAura.position.set(0, -(spot.y - floorY), 0);
    localAura.name = 'coinAura';
    cg.add(localAura);
    cg.userData.alwaysVisible = true;
    cg.userData.isCoin = true;
    group.add(cg);

    return {
      id: spot.id,
      label: spot.label,
      x: spot.x,
      baseY: spot.y,
      floorY,
      z: spot.z,
      value: spot.value ?? 1,
      collected: false,
      mesh: cg,
      phase: idx * 0.65,
    };
  });

  // =========================================================================
  // 2. GRAND MEXICAN OXXO STORE OUTSIDE THE SCHOOL (22m x 16m walk-in!)
  // =========================================================================
  const sx = SHOP_POSITION.x;
  const sz = SHOP_POSITION.z;
  const W = 22.0;
  const D = 16.0;
  const H = 6.8;
  const shopG = new THREE.Group();
  shopG.position.set(sx, 0, sz);

  const oxxoRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd91e2b, roughness: 0.36, metalness: 0.08 })
  );
  const oxxoYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.34, metalness: 0.1 })
  );
  const oxxoWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf9fafb, roughness: 0.62 })
  );
  const tileFloorTex = trackTex(createOxxoTileFloorTexture(maxAnisotropy));
  const tileFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tileFloorTex, roughness: 0.38, metalness: 0.05 })
  );
  const oxxoSignTex = trackTex(createOxxoSignTexture(maxAnisotropy));
  const oxxoSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oxxoSignTex,
      emissive: 0xffffff,
      emissiveMap: oxxoSignTex,
      emissiveIntensity: 0.36,
      roughness: 0.28,
    })
  );
  const closedSignTex = trackTex(createClosedRegisterSignTexture(maxAnisotropy));
  const closedSignMat = trackMat(
    new THREE.MeshStandardMaterial({ map: closedSignTex, roughness: 0.3 })
  );
  const openSignTex = trackTex(createOpenRegisterSignTexture(maxAnisotropy));
  const openSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: openSignTex,
      emissive: 0x16a34a,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );
  const awningTex = trackTex(createRainbowAwningTexture(maxAnisotropy));
  const awningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.42 })
  );
  const glassFrontMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdff4ff,
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262934, roughness: 0.38, metalness: 0.65 })
  );
  const coolerLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdaf4ff,
      emissive: 0xb7ebff,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const parkingAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x424a59, roughness: 0.9 })
  );

  // Parking apron & walkway linking OXXO cleanly to East Avenue (x = 121)
  const parkingApron = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(34, 20)),
    parkingAsphaltMat
  );
  parkingApron.rotation.x = -Math.PI / 2;
  parkingApron.position.set(-2, 0.015, D / 2 + 8.5);
  parkingApron.receiveShadow = true;
  shopG.add(parkingApron);

  // Connector asphalt path west to East Avenue (dx from store center -11 to -52)
  const roadLink = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(42, 10)),
    parkingAsphaltMat
  );
  roadLink.rotation.x = -Math.PI / 2;
  roadLink.position.set(-32, 0.015, D / 2 + 7.5);
  roadLink.receiveShadow = true;
  shopG.add(roadLink);

  // Painted parking stripes + iconic yellow curb wheel-stops
  const stripeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  for (let i = 0; i < 4; i++) {
    const px = -8 + i * 5.2;
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.28, 6.2)),
      stripeMat
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(px, 0.025, D / 2 + 4.4);
    shopG.add(stripe);
    const curb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.18, 0.34)),
      oxxoYellowMat
    );
    curb.position.set(px + 2.4, 0.09, D / 2 + 1.55);
    shopG.add(curb);
  }

  // Interior ceramic tile floor (slightly raised to avoid Z-fighting)
  const floor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W, 0.16, D)),
    tileFloorMat
  );
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  shopG.add(floor);

  // Side & back solid walls with OXXO red/yellow exterior banding
  const addWallSeg = (lx: number, ly: number, lz: number, lw: number, lh: number, ld: number, mat: THREE.Material, col = true) => {
    const wMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lw, lh, ld)), mat);
    wMesh.position.set(lx, ly, lz);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    addDarkEdges(wMesh);
    shopG.add(wMesh);
    if (col) {
      colliders.push({
        minX: sx + lx - lw / 2,
        maxX: sx + lx + lw / 2,
        minZ: sz + lz - ld / 2,
        maxZ: sz + lz + ld / 2,
      });
    }
  };
  // Back wall (-Z)
  addWallSeg(0, H / 2, -D / 2, W, H, 0.5, oxxoWhiteMat);
  // Left wall (-X) & Right wall (+X)
  addWallSeg(-W / 2, H / 2, 0, 0.5, H, D, oxxoWhiteMat);
  addWallSeg(W / 2, H / 2, 0, 0.5, H, D, oxxoWhiteMat);
  // Front wall split around wide 4.8m open walk-in doorway!
  addWallSeg(-W / 4 - 1.2, 0.55, D / 2, W / 2 - 2.4, 1.1, 0.48, oxxoRedMat);
  addWallSeg(W / 4 + 1.2, 0.55, D / 2, W / 2 - 2.4, 1.1, 0.48, oxxoRedMat);
  // Big glass storefront windows flanking the entrance
  addWallSeg(-W / 4 - 1.2, 3.0, D / 2, W / 2 - 2.6, 3.8, 0.14, glassFrontMat, false);
  addWallSeg(W / 4 + 1.2, 3.0, D / 2, W / 2 - 2.6, 3.8, 0.14, glassFrontMat, false);
  // Front door columns & open frame
  addWallSeg(-2.55, 2.5, D / 2, 0.42, 5.0, 0.55, darkMetalMat, false);
  addWallSeg(2.55, 2.5, D / 2, 0.42, 5.0, 0.55, darkMetalMat, false);

  // Exterior iconic OXXO red & yellow wraparound fascia stripes
  const frontRedBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + 0.6, 1.55, 0.35)),
    oxxoRedMat
  );
  frontRedBand.position.set(0, H - 0.55, D / 2 + 0.15);
  const frontYellowBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + 0.65, 0.45, 0.38)),
    oxxoYellowMat
  );
  frontYellowBand.position.set(0, H - 1.48, D / 2 + 0.17);
  const sideBandL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 1.1, D + 0.5)),
    oxxoRedMat
  );
  sideBandL.position.set(-W / 2 - 0.15, H - 0.6, 0);
  const sideBandR = sideBandL.clone();
  sideBandR.position.x = W / 2 + 0.15;
  const sideYellowL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.38, D + 0.55)),
    oxxoYellowMat
  );
  sideYellowL.position.set(-W / 2 - 0.16, H - 1.32, 0);
  const sideYellowR = sideYellowL.clone();
  sideYellowR.position.x = W / 2 + 0.16;
  shopG.add(frontRedBand, frontYellowBand, sideBandL, sideBandR, sideYellowL, sideYellowR);

  // Huge Glowing OXXO Front Signboard
  const mainSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 2.9, 0.45)),
    oxxoSignMat
  );
  mainSign.position.set(0, H + 0.9, D / 2 + 0.25);
  addDarkEdges(mainSign);
  shopG.add(mainSign);

  // Side tall totem pole outside parking lot with OXXO logo
  const poleMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 10.5, 10)),
    darkMetalMat
  );
  poleMesh.position.set(-W / 2 - 3.2, 5.25, D / 2 + 5.0);
  const totemSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.6, 2.2, 0.6)),
    oxxoSignMat
  );
  totemSign.position.set(-W / 2 - 3.2, 10.2, D / 2 + 5.0);
  shopG.add(poleMesh, totemSign);
  colliders.push({
    minX: sx - W / 2 - 3.6,
    maxX: sx - W / 2 - 2.8,
    minZ: sz + D / 2 + 4.6,
    maxZ: sz + D / 2 + 5.4,
  });

  // Hideable Roof Group (automatically hides when player walks inside OXXO!)
  const roofGroup = new THREE.Group();
  const roofSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + 1.4, 0.45, D + 1.4)),
    oxxoWhiteMat
  );
  roofSlab.position.set(0, H + 0.22, 0);
  roofSlab.castShadow = true;
  addDarkEdges(roofSlab);
  const frontOverhang = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(W + 1.4, 0.28, 2.8)),
    oxxoRedMat
  );
  frontOverhang.position.set(0, 5.15, D / 2 + 1.4);
  frontOverhang.castShadow = true;
  roofGroup.add(roofSlab, frontOverhang);
  shopG.add(roofGroup);

  buildings.push({
    spec: {
      id: 'tiendita-oxxo',
      name: 'OXXO Arcoíris',
      kind: 'shop',
      cx: sx,
      cz: sz,
      width: W,
      depth: D,
      height: H,
      wallColor: 0xffffff,
      roofColor: 0xd91e2b,
      doorSide: 'south',
      signText: 'OXXO',
    },
    roofGroup,
    interiorBounds: {
      minX: sx - W / 2 - 0.6,
      maxX: sx + W / 2 + 0.6,
      minZ: sz - D / 2 - 0.6,
      maxZ: sz + D / 2 + 0.6,
    },
  });

  // --- Back Wall Beverage Refrigerators (Glowing Coolers!) ---
  const productColors = [0xff3b5c, 0xffa62b, 0xffe033, 0x2fd654, 0x29a9ff, 0x9b5de5, 0xff70a6];
  const prodGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.56, 0.34));
  const bottleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.42, 8));
  const prodMats = productColors.map((col) =>
    trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }))
  );

  for (let c = 0; c < 4; c++) {
    const cx = -3.8 + c * 3.6;
    const coolerBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, 4.1, 1.35)),
      darkMetalMat
    );
    coolerBox.position.set(cx, 2.2, -D / 2 + 1.1);
    const coolerBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.85, 3.5, 0.12)),
      coolerLightMat
    );
    coolerBack.position.set(cx, 2.25, -D / 2 + 0.56);
    shopG.add(coolerBox, coolerBack);
    for (let row = 0; row < 4; row++) {
      const shelfY = 1.05 + row * 0.8;
      for (let b = 0; b < 5; b++) {
        const bottle = new THREE.Mesh(
          bottleGeo,
          prodMats[(c + row + b) % prodMats.length]
        );
        bottle.position.set(cx - 1.05 + b * 0.52, shelfY, -D / 2 + 1.15);
        shopG.add(bottle);
      }
    }
    const glassDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.9, 3.55, 0.08)),
      glassFrontMat
    );
    glassDoor.position.set(cx, 2.22, -D / 2 + 1.78);
    shopG.add(glassDoor);
  }

  // --- Left Corner: Coffee / Andatti Station ---
  const coffeeCounter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 1.1, 1.4)),
    oxxoRedMat
  );
  coffeeCounter.position.set(-W / 2 + 2.6, 0.65, -D / 2 + 1.4);
  const coffeeMach = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 1.25, 0.9)),
    darkMetalMat
  );
  coffeeMach.position.set(-W / 2 + 2.6, 1.82, -D / 2 + 1.3);
  shopG.add(coffeeCounter, coffeeMach);
  colliders.push({
    minX: sx - W / 2 + 0.4,
    maxX: sx - W / 2 + 4.8,
    minZ: sz - D / 2 + 0.6,
    maxZ: sz - D / 2 + 2.2,
  });

  // --- 3 Wide Product Gondola Aisles (chips, snacks, tomato cans, cookies!) ---
  const shelfFrameGeo = trackGeo(new THREE.BoxGeometry(1.2, 2.45, 5.4));
  [
    [-1.2, -0.4],
    [4.0, -0.4],
    [8.2, -0.4],
  ].forEach(([gx, gz], gIdx) => {
    const rack = new THREE.Mesh(shelfFrameGeo, oxxoWhiteMat);
    rack.position.set(gx, 1.38, gz);
    rack.castShadow = true;
    addDarkEdges(rack);
    shopG.add(rack);
    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.26, 0.25, 5.5)),
      oxxoRedMat
    );
    cap.position.set(gx, 2.66, gz);
    shopG.add(cap);
    // Colorful stocked products on both sides & 3 tiers!
    [-0.68, 0.68].forEach((sideX) => {
      for (let tier = 0; tier < 3; tier++) {
        for (let k = 0; k < 7; k++) {
          const item = new THREE.Mesh(
            prodGeo,
            prodMats[(gIdx * 3 + tier * 2 + k) % prodMats.length]
          );
          item.position.set(gx + sideX, 0.72 + tier * 0.72, gz - 2.1 + k * 0.7);
          shopG.add(item);
        }
      }
    });
    colliders.push({
      minX: sx + gx - 0.75,
      maxX: sx + gx + 0.75,
      minZ: sz + gz - 2.8,
      maxZ: sz + gz + 2.8,
    });
  });

  // --- 2 CHECKOUT REGISTERS ("CAJA 1 ABIERTA" + "CAJA 2 CERRADA" ALWAYS!) ---
  const buildRegisterCounter = (lx: number, lz: number, isOpen: boolean) => {
    const cg = new THREE.Group();
    cg.position.set(lx, 0, lz);
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.8, 1.15, 1.35)),
      oxxoRedMat
    );
    base.position.y = 0.72;
    base.castShadow = true;
    addDarkEdges(base);
    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.0, 0.14, 1.55)),
      woodMat
    );
    top.position.y = 1.34;
    addDarkEdges(top);
    const registerBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.9, 0.45, 0.75)),
      darkMetalMat
    );
    registerBody.position.set(0.8, 1.62, 0.1);
    const monitor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.75, 0.56, 0.12)),
      darkMetalMat
    );
    monitor.position.set(0.8, 2.02, -0.1);
    const signPole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8)),
      darkMetalMat
    );
    signPole.position.set(-1.35, 2.35, -0.3);
    const overheadSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.7, 0.85, 0.14)),
      isOpen ? openSignMat : closedSignMat
    );
    overheadSign.position.set(-1.35, 3.4, -0.3);
    cg.add(base, top, registerBody, monitor, signPole, overheadSign);

    if (!isOpen) {
      // PERMANENT large counter placard screaming "CERRADA - PASE A CAJA 1"
      const placardStand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.0, 1.0, 0.16)),
        closedSignMat
      );
      placardStand.position.set(0, 1.9, 0.35);
      placardStand.rotation.x = -0.18;
      cg.add(placardStand);
    }

    shopG.add(cg);
    colliders.push({
      minX: sx + lx - 2.0,
      maxX: sx + lx + 2.0,
      minZ: sz + lz - 0.85,
      maxZ: sz + lz + 0.85,
    });
  };

  // Caja 1 (ABIERTA) on West front side, Caja 2 (SIEMPRE CERRADA) next to it!
  buildRegisterCounter(-7.2, 4.1, true);
  buildRegisterCounter(-7.2, 0.7, false);

  // Display glowing heart coin + tomato on Caja 1
  const displayHeart = new THREE.Mesh(heartGeo, coinMat);
  displayHeart.scale.setScalar(0.82);
  displayHeart.position.set(-8.3, 1.9, 4.1);
  const displayGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
    coinGoldMat
  );
  displayGem.position.set(-5.8, 1.75, 4.1);
  shopG.add(displayHeart, displayGem);

  // --- OXXO-UNIFORMED TENDERO / CAJERO standing behind Caja 1 ---
  const mochiG = new THREE.Group();
  mochiG.position.set(-7.2, 0.16, 2.75);
  const clerkSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4c7a8, roughness: 0.52 })
  );
  const clerkShirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd91e2b, roughness: 0.55 })
  );
  const clerkCollarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.45 })
  );
  const clerkPantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d2c4d, roughness: 0.7 })
  );
  const mLegs = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.62, 0.3)),
    clerkPantsMat
  );
  mLegs.position.y = 0.31;
  const mBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.78, 0.36)),
    clerkShirtMat
  );
  mBody.position.y = 0.96;
  addDarkEdges(mBody);
  // Iconic yellow OXXO polo stripe & badge
  const mStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.65, 0.12, 0.38)),
    clerkCollarMat
  );
  mStripe.position.y = 1.08;
  const mBadge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.04)),
    oxxoWhiteMat
  );
  mBadge.position.set(-0.16, 1.18, 0.19);
  const mHead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.54, 0.52)),
    clerkSkinMat
  );
  mHead.position.y = 1.62;
  addDarkEdges(mHead);
  const mCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.6, 0.2, 0.62)),
    clerkShirtMat
  );
  mCap.position.set(0, 1.9, 0.05);
  const mCapBrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.06, 0.32)),
    clerkCollarMat
  );
  mCapBrim.position.set(0, 1.82, 0.36);
  const mWaveArm = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 10)),
    clerkShirtMat
  );
  mWaveArm.position.set(0.42, 1.24, 0.12);
  mWaveArm.rotation.z = -0.7;
  addDarkEdges(mWaveArm);
  const mEyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1e1621 }));
  [-0.13, 0.13].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), mEyeMat);
    eye.position.set(ex, 1.64, 0.27);
    mochiG.add(eye);
  });
  mochiG.add(mLegs, mBody, mStripe, mBadge, mHead, mCap, mCapBrim, mWaveArm);
  shopG.add(mochiG);

  group.add(shopG);

  registerInteractive(
    {
      id: 'tiendita-arcoiris',
      kind: 'shop',
      label: 'OXXO Arcoíris (Caja 1)',
      actionLabel: 'Comprar en OXXO',
      mesh: shopG,
      worldPos: new THREE.Vector3(sx - 7.2, 1.3, sz + 5.6),
      radius: 5.5,
    },
    shopG
  );
  registerInteractive(
    {
      id: 'oxxo-entrada',
      kind: 'shop',
      label: 'Entrada OXXO',
      actionLabel: 'Entrar y comprar en OXXO',
      mesh: shopG,
      worldPos: new THREE.Vector3(sx, 1.3, sz + D / 2 + 1.5),
      radius: 5.2,
    },
    shopG
  );

  // =========================================================================
  // 2B. LITTLE PARK LOBBY IN FRONT OF OXXO (1 Table, 4 Chairs, Big Umbrella)
  // =========================================================================
  const oxxoPark = buildOxxoParkLobby({
    parent: shopG,
    oxxoOriginX: sx,
    oxxoOriginZ: sz,
    colliders,
    trackGeo,
    trackMat,
    trackTex,
    maxAnisotropy,
  });
  OXXO_PARK_SEATS.forEach((seat) => {
    registerInteractive(
      {
        id: `oxxo-park-seat-${seat.index}`,
        kind: 'park_seat',
        label: `Silla ${seat.index + 1} · Parque Multijugador`,
        actionLabel: 'Sentarse en Lobby (Multijugador)',
        mesh: oxxoPark.group,
        worldPos: new THREE.Vector3(seat.x, seat.y, seat.z),
        radius: 2.35,
        seatPos: new THREE.Vector3(seat.x, seat.y, seat.z),
        seatYaw: seat.yaw,
      },
      oxxoPark.group
    );
  });

  // =========================================================================
  // 3. POWER-UP BONUS ROUTE + 20-COIN TREASURE CLUSTER (Pre-allocated Pool)
  // =========================================================================
  let activeQuestKind: PowerUpQuestKind | null = null;
  let activeTargetX = 0;
  let activeTargetZ = 0;

  const questGroup = new THREE.Group();
  questGroup.visible = false;
  group.add(questGroup);

  const chevronGeo = trackGeo(new THREE.ConeGeometry(0.68, 1.35, 4));
  chevronGeo.rotateX(Math.PI / 2);
  const routeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdf5e,
      emissive: 0xffaa2b,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    })
  );
  const routeRingGeo = trackGeo(new THREE.RingGeometry(0.75, 1.05, 18));
  routeRingGeo.rotateX(-Math.PI / 2);
  const routeRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x6ce3ff,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    })
  );

  const ROUTE_MARKER_COUNT = 24;
  const routeMarkers: { group: THREE.Group; arrow: THREE.Mesh; phase: number }[] = [];
  for (let i = 0; i < ROUTE_MARKER_COUNT; i++) {
    const mg = new THREE.Group();
    const arrow = new THREE.Mesh(chevronGeo, routeMat);
    arrow.position.y = 0.72;
    addDarkEdges(arrow);
    const ring = new THREE.Mesh(routeRingGeo, routeRingMat);
    ring.position.y = 0.08;
    mg.add(arrow, ring);
    mg.visible = false;
    questGroup.add(mg);
    routeMarkers.push({ group: mg, arrow, phase: i * 0.45 });
  }

  // Tall glowing sky beacon at the 20-coin treasure destination
  const skyBeamGeo = trackGeo(new THREE.CylinderGeometry(1.1, 2.2, 34, 16, 1, true));
  const skyBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe678,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const skyBeam = new THREE.Mesh(skyBeamGeo, skyBeamMat);
  skyBeam.position.set(0, 17, 0);
  questGroup.add(skyBeam);

  // High-Jump Sky Cloud Platform at (88, 4.6, -46) — reachable ONLY with 4x Brinco Alto
  const CLOUD_PLAT = { x: 88, y: 4.6, z: -46, w: 13.0, d: 13.0 };
  const cloudPlatGroup = new THREE.Group();
  cloudPlatGroup.position.set(CLOUD_PLAT.x, CLOUD_PLAT.y, CLOUD_PLAT.z);
  cloudPlatGroup.visible = false;
  const cloudDeckMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7fc,
      emissive: 0xffd6ec,
      emissiveIntensity: 0.28,
      roughness: 0.38,
    })
  );
  const cloudDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CLOUD_PLAT.w, 0.7, CLOUD_PLAT.d)),
    cloudDeckMat
  );
  cloudDeck.position.y = -0.35;
  cloudDeck.castShadow = true;
  cloudDeck.receiveShadow = true;
  addDarkEdges(cloudDeck);
  const cloudTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(CLOUD_PLAT.w + 0.5, 0.22, CLOUD_PLAT.d + 0.5)),
    awningMat
  );
  cloudTrim.position.y = -0.05;
  addDarkEdges(cloudTrim);
  cloudPlatGroup.add(cloudDeck, cloudTrim);
  questGroup.add(cloudPlatGroup);

  elevatedSurfaces.push({
    minX: CLOUD_PLAT.x - CLOUD_PLAT.w / 2,
    maxX: CLOUD_PLAT.x + CLOUD_PLAT.w / 2,
    minZ: CLOUD_PLAT.z - CLOUD_PLAT.d / 2,
    maxZ: CLOUD_PLAT.z + CLOUD_PLAT.d / 2,
    getHeight: () => (activeQuestKind === 'highJump' ? CLOUD_PLAT.y : 0),
  });

  // Tiny-Mode Secret Enclosure at (33.8, -14) with 0.68m mousehole entrance on North wall
  const TINY_PEN = { cx: 33.8, cz: -14.0, half: 3.6 };
  const tinyPenGroup = new THREE.Group();
  tinyPenGroup.visible = false;
  const tinyWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc299ff,
      emissive: 0x7a48c7,
      emissiveIntensity: 0.2,
      roughness: 0.45,
    })
  );
  const wallH = 2.6;
  const wallSpecs: Array<{ x: number; z: number; w: number; d: number; y?: number; h?: number; collider: boolean }> = [
    // South, West, East full enclosure walls
    { x: TINY_PEN.cx, z: TINY_PEN.cz + TINY_PEN.half, w: TINY_PEN.half * 2 + 0.3, d: 0.36, collider: true },
    { x: TINY_PEN.cx - TINY_PEN.half, z: TINY_PEN.cz, w: 0.36, d: TINY_PEN.half * 2, collider: true },
    { x: TINY_PEN.cx + TINY_PEN.half, z: TINY_PEN.cz, w: 0.36, d: TINY_PEN.half * 2, collider: true },
    // North wall split by 0.68m gap (from x=33.46 to x=34.14) — normal player r=0.42 cannot fit, tiny r=0.08 fits!
    { x: TINY_PEN.cx - 1.97, z: TINY_PEN.cz - TINY_PEN.half, w: 3.26, d: 0.36, collider: true },
    { x: TINY_PEN.cx + 1.97, z: TINY_PEN.cz - TINY_PEN.half, w: 3.26, d: 0.36, collider: true },
    // Low arch lintel above the 0.68m gap (0.65m floor clearance!)
    { x: TINY_PEN.cx, z: TINY_PEN.cz - TINY_PEN.half, w: 0.72, d: 0.36, y: 1.62, h: 1.95, collider: false },
  ];
  wallSpecs.forEach((ws) => {
    const h = ws.h ?? wallH;
    const y = ws.y ?? h / 2;
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(ws.w, h, ws.d)), tinyWallMat);
    m.position.set(ws.x, y, ws.z);
    m.castShadow = true;
    addDarkEdges(m);
    tinyPenGroup.add(m);
    if (ws.collider) {
      colliders.push({
        minX: ws.x - ws.w / 2,
        maxX: ws.x + ws.w / 2,
        minZ: ws.z - ws.d / 2,
        maxZ: ws.z + ws.d / 2,
        questTag: 'tinyMode',
      });
    }
  });
  questGroup.add(tinyPenGroup);

  // 20-Coin Bonus Cluster Pool
  const questCoins: RainbowCoin[] = [];
  for (let i = 0; i < 20; i++) {
    const cg = new THREE.Group();
    const heartMesh = new THREE.Mesh(heartGeo, coinMat);
    heartMesh.castShadow = true;
    const outlineHull = new THREE.Mesh(heartGeo, coinOutlineMat);
    outlineHull.scale.set(1.09, 1.09, 1.24);
    heartMesh.add(outlineHull);
    const sparkle = new THREE.Mesh(sparkleGeo, coinGoldMat);
    sparkle.position.set(0.28, 0.32, 0.05);
    cg.add(heartMesh, sparkle);

    const localAura = new THREE.Mesh(auraGeo, shadowAuraMat);
    localAura.rotation.x = -Math.PI / 2;
    localAura.name = 'coinAura';
    cg.add(localAura);
    cg.userData.alwaysVisible = true;
    cg.userData.isCoin = true;
    cg.visible = false;
    questGroup.add(cg);

    questCoins.push({
      id: `quest-coin-${i}`,
      label: 'Ruta Power-Up',
      x: 0,
      baseY: 0.85,
      floorY: 0.06,
      z: 0,
      value: 1,
      collected: true,
      mesh: cg,
      phase: i * 0.35,
    });
  }

  const QUEST_ROUTES: Record<
    PowerUpQuestKind,
    {
      waypoints: [number, number][];
      target: [number, number];
      floorY: number;
      coinOffsetY: number;
      spread: number;
    }
  > = {
    // 15s @ 3x speed (31.5 m/s): ~300m open road route through West Gate onto Vía Láctea & Diamante
    superSpeed: {
      waypoints: [
        [-49, 4.2],
        [-76, 4.2],
        [-102, 4.2],
        [-121, 14],
        [-121, 98],
        [-45, 98],
        [25, 98],
      ],
      target: [25, 98],
      floorY: 0.05,
      coinOffsetY: 0.82,
      spread: 1.55,
    },
    // 30s @ 4x high jump: route across north corridor to East Yard sky cloud platform at y=4.6m
    highJump: {
      waypoints: [
        [-49, 4.2],
        [-10.3, 4.2],
        [-10.3, -35.6],
        [46, -35.6],
        [88, -35.6],
        [88, -39.5],
      ],
      target: [CLOUD_PLAT.x, CLOUD_PLAT.z],
      floorY: CLOUD_PLAT.y + 0.04,
      coinOffsetY: 0.82,
      spread: 1.55,
    },
    // 20s @ 10x smaller: route to secret tiny 0.68m archway pen at (33.8, -14)
    tinyMode: {
      waypoints: [
        [-49, 4.2],
        [-10.3, 4.2],
        [-10.3, -35.6],
        [33.8, -35.6],
        [33.8, -18.8],
        [33.8, -14.0],
      ],
      target: [TINY_PEN.cx, TINY_PEN.cz],
      floorY: 0.05,
      coinOffsetY: 0.52,
      spread: 0.92,
    },
  };

  const activateQuest = (kind: PowerUpQuestKind) => {
    activeQuestKind = kind;
    const cfg = QUEST_ROUTES[kind];
    activeTargetX = cfg.target[0];
    activeTargetZ = cfg.target[1];

    questGroup.visible = true;
    cloudPlatGroup.visible = kind === 'highJump';
    tinyPenGroup.visible = kind === 'tinyMode';
    skyBeam.position.set(activeTargetX, cfg.floorY + 17, activeTargetZ);

    // Sample polyline evenly for 24 glowing directional arrow beacons
    const pts = cfg.waypoints;
    const segLens: number[] = [];
    let totalLen = 0;
    for (let s = 0; s < pts.length - 1; s++) {
      const len = Math.hypot(pts[s + 1][0] - pts[s][0], pts[s + 1][1] - pts[s][1]);
      segLens.push(len);
      totalLen += len;
    }

    for (let m = 0; m < routeMarkers.length; m++) {
      const u = (m + 0.5) / routeMarkers.length;
      const targetDist = u * totalLen;
      let acc = 0;
      let segIdx = 0;
      while (segIdx < segLens.length - 1 && acc + segLens[segIdx] < targetDist) {
        acc += segLens[segIdx];
        segIdx++;
      }
      const segT = segLens[segIdx] > 0.01 ? (targetDist - acc) / segLens[segIdx] : 0;
      const ax = THREE.MathUtils.lerp(pts[segIdx][0], pts[segIdx + 1][0], segT);
      const az = THREE.MathUtils.lerp(pts[segIdx][1], pts[segIdx + 1][1], segT);
      const yaw = Math.atan2(
        pts[segIdx + 1][0] - pts[segIdx][0],
        pts[segIdx + 1][1] - pts[segIdx][1]
      );
      const mk = routeMarkers[m];
      mk.group.position.set(ax, 0, az);
      mk.group.rotation.y = yaw;
      mk.group.visible = true;
    }

    // Place 20 coins tightly clustered together (4 rows x 5 columns) at destination
    for (let i = 0; i < questCoins.length; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const cx = activeTargetX + (col - 2) * cfg.spread;
      const cz = activeTargetZ + (row - 1.5) * cfg.spread;
      const c = questCoins[i];
      c.x = cx;
      c.z = cz;
      c.floorY = cfg.floorY;
      c.baseY = cfg.floorY + cfg.coinOffsetY;
      c.collected = false;
      c.mesh.position.set(cx, c.baseY, cz);
      c.mesh.scale.setScalar(kind === 'tinyMode' ? 0.65 : 1.0);
      c.mesh.visible = true;
      const auraChild = c.mesh.children[2];
      if (auraChild) {
        auraChild.position.y = -(c.baseY - c.floorY);
      }
    }
  };

  const clearQuest = () => {
    activeQuestKind = null;
    questGroup.visible = false;
    cloudPlatGroup.visible = false;
    tinyPenGroup.visible = false;
    for (let i = 0; i < routeMarkers.length; i++) {
      routeMarkers[i].group.visible = false;
    }
    for (let i = 0; i < questCoins.length; i++) {
      questCoins[i].collected = true;
      questCoins[i].mesh.visible = false;
    }
  };

  const getQuestInfo = (): PowerUpQuestInfo => {
    let remaining = 0;
    if (activeQuestKind) {
      for (let i = 0; i < questCoins.length; i++) {
        if (!questCoins[i].collected) remaining++;
      }
    }
    return {
      active: Boolean(activeQuestKind),
      kind: activeQuestKind,
      targetX: activeTargetX,
      targetZ: activeTargetZ,
      remainingCoins: remaining,
      totalCoins: questCoins.length,
    };
  };

  // Animation loop for coins, route beacons & shopkeeper
  const update = (_dt: number, elapsed: number) => {
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.collected) continue;
      const bob = Math.sin(elapsed * 3.1 + c.phase) * 0.11;
      c.mesh.position.y = c.baseY + bob;
      c.mesh.rotation.y = elapsed * 2.1 + c.phase;
      const auraChild = c.mesh.children[2];
      if (auraChild) {
        auraChild.position.y = -(c.baseY - c.floorY + bob);
        auraChild.rotation.z = -c.mesh.rotation.y;
      }
    }
    if (activeQuestKind) {
      for (let i = 0; i < questCoins.length; i++) {
        const c = questCoins[i];
        if (c.collected) continue;
        const bob = Math.sin(elapsed * 3.5 + c.phase) * 0.1;
        c.mesh.position.y = c.baseY + bob;
        c.mesh.rotation.y = elapsed * 2.5 + c.phase;
        const auraChild = c.mesh.children[2];
        if (auraChild) {
          auraChild.position.y = -(c.baseY - c.floorY + bob);
          auraChild.rotation.z = -c.mesh.rotation.y;
        }
      }
      for (let m = 0; m < routeMarkers.length; m++) {
        const mk = routeMarkers[m];
        const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.2 - mk.phase);
        mk.arrow.position.y = 0.65 + wave * 0.35;
        mk.arrow.scale.setScalar(0.85 + wave * 0.25);
      }
      skyBeam.rotation.y = elapsed * 0.8;
      skyBeamMat.opacity = 0.2 + Math.sin(elapsed * 3.2) * 0.08;
    }
    displayHeart.rotation.y = elapsed * 1.8;
    displayGem.rotation.y = -elapsed * 1.6;
    mWaveArm.rotation.z = -0.75 + Math.sin(elapsed * 4.0) * 0.35;
    mochiG.position.y = 0.14 + Math.sin(elapsed * 2.5) * 0.025;
  };

  return {
    coins,
    questCoins,
    activateQuest,
    clearQuest,
    getQuestInfo,
    update,
  };
}
