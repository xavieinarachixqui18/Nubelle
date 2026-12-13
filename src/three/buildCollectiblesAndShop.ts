import * as THREE from 'three';
import { AABB } from './schoolMapData';
import type { InteractiveObject } from './buildSchoolWorld';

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
  update: (dt: number, elapsed: number) => void;
}

export const SHOP_POSITION = { x: -24.5, z: -0.2 };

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
  { id: 'coin-plaza-1', label: 'Patio Central', x: -13.5, y: 0.78, z: 2.1 },
  { id: 'coin-plaza-2', label: 'Pasillo Norte', x: -8.4, y: 0.78, z: -15.2 },
  { id: 'coin-plaza-3', label: 'Pasillo Sur', x: -8.4, y: 0.78, z: 18.8 },
  { id: 'coin-booth-nw', label: 'Caseta de Entrada', x: -32.2, y: 0.85, z: -24.5 },

  // Classrooms, Library & Restrooms
  { id: 'coin-arte', label: 'Salón de Arte', x: -7.0, y: 0.85, z: -25.9 },
  { id: 'coin-musica', label: 'Salón de Música', x: 14.7, y: 0.85, z: -25.9 },
  { id: 'coin-1a', label: 'Salón 1-A', x: -31.0, y: 0.85, z: -9.1 },
  { id: 'coin-2b', label: 'Salón 2-B', x: -23.8, y: 0.85, z: 11.9 },
  { id: 'coin-academia', label: 'Academia Arcoíris', x: 4.9, y: 0.85, z: 2.1 },
  { id: 'coin-ciencias', label: 'Salón de Ciencias', x: 30.1, y: 0.85, z: 2.1 },
  { id: 'coin-biblio', label: 'Biblioteca Arcoíris', x: -6.3, y: 0.85, z: 27.3 },
  { id: 'coin-banos', label: 'Baños', x: 18.9, y: 0.85, z: 27.3 },

  // Parquesito Arcoíris
  { id: 'coin-park-bridge', label: 'Puente Arcoíris', x: -36.7, y: 1.38, z: 29.7, floorY: 0.62 },
  { id: 'coin-park-tunnel', label: 'Casita Túnel', x: -36.7, y: 0.88, z: 24.5 },
  { id: 'coin-park-seesaw', label: 'Subibajas', x: -28.0, y: 0.82, z: 27.9 },
  { id: 'coin-park-slide', label: 'Resbaladilla', x: -23.9, y: 0.82, z: 30.2 },
  { id: 'coin-park-climb', label: 'Pasamanos', x: -23.9, y: 0.82, z: 34.4 },

  // Surrounding Rainbow-Cloud City Houses (porches & interiors!)
  { id: 'coin-house-n1', label: 'Casa Norte 1', x: -45, y: 0.85, z: -61.8 },
  { id: 'coin-house-n2', label: 'Casa Norte 2', x: -15, y: 0.85, z: -68.5 },
  { id: 'coin-house-n3', label: 'Casa Norte 3', x: 15, y: 0.85, z: -61.8 },
  { id: 'coin-house-n4', label: 'Casa Norte 4', x: 45, y: 0.85, z: -68.5 },
  { id: 'coin-house-s1', label: 'Casa Sur 1', x: -45, y: 0.85, z: 61.8 },
  { id: 'coin-house-s2', label: 'Casa Sur 2', x: -15, y: 0.85, z: 68.5 },
  { id: 'coin-house-s3', label: 'Casa Sur 3', x: 15, y: 0.85, z: 61.8 },
  { id: 'coin-house-s4', label: 'Casa Sur 4', x: 45, y: 0.85, z: 68.5 },
  { id: 'coin-house-w1', label: 'Casa Oeste 1', x: -72.8, y: 0.85, z: -30 },
  { id: 'coin-house-w2', label: 'Casa Oeste 2', x: -79.5, y: 0.85, z: 0 },
  { id: 'coin-house-w3', label: 'Casa Oeste 3', x: -72.8, y: 0.85, z: 30 },
  { id: 'coin-house-e1', label: 'Casa Este 1', x: 72.8, y: 0.85, z: -30 },
  { id: 'coin-house-e2', label: 'Casa Este 2', x: 79.5, y: 0.85, z: 0 },
  { id: 'coin-house-e3', label: 'Casa Este 3', x: 72.8, y: 0.85, z: 30 },

  // Extra Courtyard Bonus Coins
  { id: 'coin-east-courtyard', label: 'Jardín Este', x: 44.5, y: 0.78, z: -18.0 },
  { id: 'coin-south-courtyard', label: 'Jardín Sur', x: 44.5, y: 0.78, z: 22.0 },
  { id: 'coin-west-gate', label: 'Entrada Vía Láctea', x: -46.5, y: 0.78, z: 2.1 },
];

export function buildCollectiblesAndShop(
  deps: CollectiblesAndShopDeps
): CollectiblesAndShopRuntime {
  const {
    group,
    colliders,
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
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
  // 2. TIENDITA ARCOÍRIS BOOTH + VENDEDORA MOCHI (Comercio / Shop)
  // =========================================================================
  const sx = SHOP_POSITION.x;
  const sz = SHOP_POSITION.z;
  const shopG = new THREE.Group();
  shopG.position.set(sx, 0, sz);

  const boothPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd7ea, roughness: 0.55 })
  );
  const boothCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffaf4, roughness: 0.65 })
  );
  const awningTex = trackTex(createRainbowAwningTexture(maxAnisotropy));
  const awningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.42 })
  );
  const bannerTex = trackTex(createShopBannerTexture(maxAnisotropy));
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
  );

  // Base platform
  const deck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 0.14, 2.4)),
    boothCreamMat
  );
  deck.position.y = 0.07;
  deck.receiveShadow = true;
  addDarkEdges(deck);
  shopG.add(deck);

  // Front wooden & pink pastel counter
  const counterBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 1.02, 0.72)),
    boothPinkMat
  );
  counterBase.position.set(0, 0.58, 0.62);
  counterBase.castShadow = true;
  addDarkEdges(counterBase);
  const counterTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.0, 0.12, 0.92)),
    woodMat
  );
  counterTop.position.set(0, 1.12, 0.62);
  counterTop.castShadow = true;
  addDarkEdges(counterTop);
  shopG.add(counterBase, counterTop);

  // Back wall & corner support posts
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 2.4, 0.22)),
    boothCreamMat
  );
  backWall.position.set(0, 1.25, -0.92);
  backWall.castShadow = true;
  addDarkEdges(backWall);
  shopG.add(backWall);

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.55, 10));
  [
    [-1.85, 0.85],
    [1.85, 0.85],
    [-1.85, -0.88],
    [1.85, -0.88],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, boothPinkMat);
    post.position.set(px, 1.35, pz);
    addDarkEdges(post);
    shopG.add(post);
  });

  // Sloped rainbow striped awning roof
  const awning = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.5, 0.18, 2.85)),
    awningMat
  );
  awning.position.set(0, 2.66, 0.06);
  awning.rotation.x = 0.14;
  awning.castShadow = true;
  addDarkEdges(awning);
  shopG.add(awning);

  // Front signboard above awning
  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.7, 0.98, 0.14)),
    bannerMat
  );
  signBoard.position.set(0, 3.22, 0.82);
  addDarkEdges(signBoard);
  shopG.add(signBoard);

  // Display heart coin + mini star on counter top
  const displayHeart = new THREE.Mesh(heartGeo, coinMat);
  displayHeart.scale.setScalar(0.65);
  displayHeart.position.set(-1.15, 1.52, 0.65);
  const displayGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.18, 0)),
    coinGoldMat
  );
  displayGem.position.set(1.15, 1.38, 0.65);
  shopG.add(displayHeart, displayGem);

  // Shopkeeper NPC: Vendedora Mochi standing behind the counter!
  const mochiG = new THREE.Group();
  mochiG.position.set(0, 0.14, -0.15);
  const mochiSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff2f6, roughness: 0.5 })
  );
  const mochiApronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff94c2, roughness: 0.6 })
  );
  const mochiHairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff099, roughness: 0.6 })
  );
  const mBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.85, 12)),
    mochiApronMat
  );
  mBody.position.y = 0.68;
  addDarkEdges(mBody);
  const mHead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 0.54, 0.54)),
    mochiSkinMat
  );
  mHead.position.y = 1.42;
  addDarkEdges(mHead);
  const mHair = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.7, 0.24, 0.58)),
    mochiHairMat
  );
  mHair.position.set(0, 1.66, -0.02);
  addDarkEdges(mHair);
  const mWaveArm = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.45, 10)),
    mochiApronMat
  );
  mWaveArm.position.set(0.38, 1.08, 0.1);
  mWaveArm.rotation.z = -0.65;
  addDarkEdges(mWaveArm);
  const mEyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x221730 }));
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), mEyeMat);
    eye.position.set(ex, 1.44, 0.28);
    mochiG.add(eye);
  });
  mochiG.add(mBody, mHead, mHair, mWaveArm);
  shopG.add(mochiG);

  group.add(shopG);

  colliders.push({
    minX: sx - 2.0,
    maxX: sx + 2.0,
    minZ: sz - 1.05,
    maxZ: sz + 1.0,
  });

  registerInteractive(
    {
      id: 'tiendita-arcoiris',
      kind: 'shop',
      label: 'Tiendita Arcoíris',
      actionLabel: 'Comerciar en Tiendita',
      mesh: shopG,
      worldPos: new THREE.Vector3(sx, 1.2, sz + 1.1),
      radius: 3.5,
    },
    shopG
  );

  // Animation loop for coins & shopkeeper
  const update = (_dt: number, elapsed: number) => {
    for (let i = 0; i < coins.length; i++) {
      const c = coins[i];
      if (c.collected) continue;
      const bob = Math.sin(elapsed * 3.1 + c.phase) * 0.11;
      c.mesh.position.y = c.baseY + bob;
      c.mesh.rotation.y = elapsed * 2.1 + c.phase;
      // Keep ground aura ring steady on the floor despite bobbing
      const auraChild = c.mesh.children[2];
      if (auraChild) {
        auraChild.position.y = -(c.baseY - c.floorY + bob);
        auraChild.rotation.z = -c.mesh.rotation.y;
      }
    }
    displayHeart.rotation.y = elapsed * 1.8;
    displayGem.rotation.y = -elapsed * 1.6;
    mWaveArm.rotation.z = -0.75 + Math.sin(elapsed * 4.0) * 0.35;
    mochiG.position.y = 0.14 + Math.sin(elapsed * 2.5) * 0.025;
  };

  return { coins, update };
}
