import * as THREE from 'three';
import { AABB } from './schoolMapData';
import type {
  FadeOccluder,
  InteractiveObject,
} from './buildSchoolWorld';

export interface HouseInteriorDeps {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
  darkTrimMat: THREE.Material;
  glassMat: THREE.Material;
  chromeMat: THREE.Material;
  ceramicMat: THREE.Material;
  waterMat: THREE.Material;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

function toWorldPos(cx: number, cz: number, rotY: number, lx: number, lz: number) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    x: cx + lx * c + lz * s,
    z: cz - lx * s + lz * c,
  };
}

function toWorldBox(
  cx: number,
  cz: number,
  rotY: number,
  minLx: number,
  maxLx: number,
  minLz: number,
  maxLz: number
): AABB {
  const corners = [
    toWorldPos(cx, cz, rotY, minLx, minLz),
    toWorldPos(cx, cz, rotY, maxLx, minLz),
    toWorldPos(cx, cz, rotY, minLx, maxLz),
    toWorldPos(cx, cz, rotY, maxLx, maxLz),
  ];
  return {
    minX: Math.min(...corners.map((p) => p.x)),
    maxX: Math.max(...corners.map((p) => p.x)),
    minZ: Math.min(...corners.map((p) => p.z)),
    maxZ: Math.max(...corners.map((p) => p.z)),
  };
}

// =========================================================================
// PROCEDURAL TEXTURES FOR IMAGES 1 & 2 (Generated Once, Reused Across 14 Houses)
// =========================================================================

function createWavyRainbowComforterTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const palette = ['#ff3f7f', '#ff7b29', '#0088c2', '#6f42c1', '#ff8fb8', '#ffa833', '#00a3a3'];

  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 256, 256);

  for (let band = 0; band < 10; band++) {
    ctx.beginPath();
    const baseY = -20 + band * 32;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= 256; x += 8) {
      const wave = Math.sin(x * 0.044 + band * 1.1) * 17 + Math.cos(x * 0.022 - band) * 9;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(256, 270);
    ctx.lineTo(0, 270);
    ctx.closePath();
    ctx.fillStyle = palette[band % palette.length];
    ctx.fill();
  }

  // Subtle fabric weave highlight
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRainbowMuralWallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fdf8f2';
  ctx.fillRect(0, 0, 256, 128);

  const stripes = ['#ff5f73', '#ff9838', '#ffe14d', '#7ee08f', '#6ac4ff'];
  const cx = 90;
  const cy = 128;
  const startR = 117.5;
  const w = 11;

  stripes.forEach((col, i) => {
    const r = startR - i * w;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.0, Math.PI * 2.0, false);
    ctx.arc(cx, cy, r - w, Math.PI * 2.0, Math.PI * 1.0, true);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  });

  // Left horizontal extension of the rainbow band
  stripes.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, 10.5 + i * w, 91, w);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createWoodPlankTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d7b48d';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    ctx.fillStyle = row % 2 === 0 ? '#d8b690' : '#cfa982';
    ctx.fillRect(0, y, 256, 31);
    ctx.fillStyle = '#b48a62';
    ctx.fillRect(0, y + 31, 256, 1);
    const seamX = ((row * 87) % 190) + 30;
    ctx.fillRect(seamX, y, 1, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createCloudFairyRugTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fcf9ff';
  ctx.fillRect(0, 0, 256, 256);

  const glowColors = ['#ff69b4', '#ffd84d', '#54e89b', '#52c8ff', '#b87cff'];
  for (let i = 0; i < 36; i++) {
    const gx = ((i * 67 + 29) % 216) + 20;
    const gy = ((i * 97 + 41) % 216) + 20;
    const col = glowColors[i % glowColors.length];
    const grad = ctx.createRadialGradient(gx, gy, 1, gx, gy, 16);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, col);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createPastelTileTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const sq = 64;
  for (let y = 0; y < 256; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      const even = ((x / sq + y / sq) % 2 === 0);
      ctx.fillStyle = even ? '#f8fcff' : '#dff7f3';
      ctx.fillRect(x, y, sq, sq);
      ctx.strokeStyle = '#c8e6e2';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createCafeMenuTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff9f2';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#ff7da8';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 180);

  ctx.fillStyle = '#d94884';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAFÉ ARCOÍRIS', 128, 38);

  const items = ['★ Latte Nube', '✿ Té Margarita', '♥ Pastel Arcoíris', '★ Macarons'];
  ctx.fillStyle = '#5c3c4f';
  ctx.font = '18px sans-serif';
  ctx.textAlign = 'left';
  items.forEach((line, idx) => {
    ctx.fillText(line, 28, 78 + idx * 28);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createPatioStoneTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#89d67c';
  ctx.fillRect(0, 0, 256, 256);

  // Pastel stepping stones
  const stones = [
    [64, 64, '#ffe5f0'],
    [182, 72, '#fff5c8'],
    [82, 178, '#dcf5ff'],
    [188, 182, '#f0dcff'],
  ] as const;
  stones.forEach(([sx, sy, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export interface SharedHouseAssets {
  mats: {
    creamWall: THREE.MeshStandardMaterial;
    creamFloor: THREE.MeshStandardMaterial;
    woodFloor: THREE.MeshStandardMaterial;
    bathTileFloor: THREE.MeshStandardMaterial;
    patioFloor: THREE.MeshStandardMaterial;
    whiteGloss: THREE.MeshStandardMaterial;
    hotPink: THREE.MeshStandardMaterial;
    coralPink: THREE.MeshStandardMaterial;
    sunnyYellow: THREE.MeshStandardMaterial;
    skyBlue: THREE.MeshStandardMaterial;
    mintGreen: THREE.MeshStandardMaterial;
    lavender: THREE.MeshStandardMaterial;
    rainbowComforter: THREE.MeshStandardMaterial;
    rainbowMural: THREE.MeshStandardMaterial;
    cloudFairyRug: THREE.MeshStandardMaterial;
    cafeMenu: THREE.MeshStandardMaterial;
    mirrorGlass: THREE.MeshPhysicalMaterial;
    neonColors: THREE.MeshStandardMaterial[];
    neonHeart: THREE.MeshStandardMaterial;
    neonStar: THREE.MeshStandardMaterial;
    plantLeaf: THREE.MeshStandardMaterial;
    teddyMats: THREE.MeshStandardMaterial[];
  };
  geos: {
    corridorWallSegment: THREE.BoxGeometry;
    corridorWallLintel: THREE.BoxGeometry;
    midCrossWallSide: THREE.BoxGeometry;
    midCrossLintel: THREE.BoxGeometry;
    backWallWing: THREE.BoxGeometry;
    backWallLintel: THREE.BoxGeometry;
    quadrantFloor: THREE.BoxGeometry;
    muralPanel: THREE.PlaneGeometry;
    barBase: THREE.BoxGeometry;
    barTop: THREE.BoxGeometry;
    espressoBody: THREE.BoxGeometry;
    espressoGrinder: THREE.CylinderGeometry;
    pastryCase: THREE.BoxGeometry;
    menuBoard: THREE.BoxGeometry;
    pendantShade: THREE.ConeGeometry;
    pendantCord: THREE.CylinderGeometry;
    flowerPedestal: THREE.CylinderGeometry;
    flowerPetal: THREE.CylinderGeometry;
    vaseSmall: THREE.CylinderGeometry;
    poufCylinder: THREE.CylinderGeometry;
    poufCushion: THREE.CylinderGeometry;
    wallFlowerPetal: THREE.CylinderGeometry;
    wallFlowerCenter: THREE.CylinderGeometry;
    bedFrame: THREE.BoxGeometry;
    bedHeadboard: THREE.BoxGeometry;
    bedHeadRib: THREE.CylinderGeometry;
    bedMattress: THREE.BoxGeometry;
    bedThrow: THREE.BoxGeometry;
    bedPillow: THREE.BoxGeometry;
    bedCushion: THREE.BoxGeometry;
    cloudRugLobe: THREE.CylinderGeometry;
    cloudMirrorMesh: THREE.ExtrudeGeometry;
    cloudNeonRing: THREE.ExtrudeGeometry;
    neonHeartMesh: THREE.ExtrudeGeometry;
    neonStarMesh: THREE.ExtrudeGeometry;
    shelfNicheFrame: THREE.BoxGeometry;
    shelfBoard: THREE.BoxGeometry;
    teddyBody: THREE.SphereGeometry;
    teddyHead: THREE.SphereGeometry;
    teddyEar: THREE.SphereGeometry;
    nightstand: THREE.BoxGeometry;
    lampBase: THREE.CylinderGeometry;
    mushroomCap: THREE.SphereGeometry;
    orbLamp: THREE.SphereGeometry;
    vanityDesk: THREE.BoxGeometry;
    vanityChairSeat: THREE.CylinderGeometry;
    vanityChairBack: THREE.CylinderGeometry;
    fridgeBody: THREE.BoxGeometry;
    stoveBase: THREE.BoxGeometry;
    burnerRing: THREE.TorusGeometry;
    potBody: THREE.CylinderGeometry;
    tubBody: THREE.BoxGeometry;
    tubInner: THREE.BoxGeometry;
    duckBody: THREE.SphereGeometry;
    toiletBase: THREE.CylinderGeometry;
    toiletTank: THREE.BoxGeometry;
    toiletWater: THREE.CircleGeometry;
    patioBase: THREE.BoxGeometry;
    fencePost: THREE.BoxGeometry;
    fenceRail: THREE.BoxGeometry;
    swingFrameLeg: THREE.CylinderGeometry;
    swingTopBar: THREE.CylinderGeometry;
    swingSeat: THREE.BoxGeometry;
    swingRope: THREE.CylinderGeometry;
    umbrellaPole: THREE.CylinderGeometry;
    umbrellaCanopy: THREE.ConeGeometry;
    fountainBasin: THREE.CylinderGeometry;
    fountainSpire: THREE.CylinderGeometry;
    fountainJet: THREE.CylinderGeometry;
    planterBox: THREE.BoxGeometry;
    fairyBulb: THREE.SphereGeometry;
    neonStripLong: THREE.BoxGeometry;
    neonStripShort: THREE.BoxGeometry;
    curtainPanel: THREE.BoxGeometry;
  };
}

function buildCloudShape(scale: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-2.1 * scale, -0.75 * scale);
  s.bezierCurveTo(-2.8 * scale, -0.75 * scale, -2.95 * scale, 0.2 * scale, -2.25 * scale, 0.45 * scale);
  s.bezierCurveTo(-2.25 * scale, 1.15 * scale, -1.35 * scale, 1.45 * scale, -0.8 * scale, 1.05 * scale);
  s.bezierCurveTo(-0.45 * scale, 1.75 * scale, 0.55 * scale, 1.75 * scale, 0.85 * scale, 1.05 * scale);
  s.bezierCurveTo(1.45 * scale, 1.45 * scale, 2.3 * scale, 1.15 * scale, 2.25 * scale, 0.45 * scale);
  s.bezierCurveTo(2.95 * scale, 0.2 * scale, 2.8 * scale, -0.75 * scale, 2.1 * scale, -0.75 * scale);
  s.closePath();
  return s;
}

function buildHeartShape(scale: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.55 * scale);
  s.bezierCurveTo(-0.85 * scale, -0.1 * scale, -0.9 * scale, 0.7 * scale, -0.35 * scale, 0.72 * scale);
  s.bezierCurveTo(-0.12 * scale, 0.72 * scale, 0, 0.52 * scale, 0, 0.42 * scale);
  s.bezierCurveTo(0, 0.52 * scale, 0.12 * scale, 0.72 * scale, 0.35 * scale, 0.72 * scale);
  s.bezierCurveTo(0.9 * scale, 0.7 * scale, 0.85 * scale, -0.1 * scale, 0, -0.55 * scale);
  return s;
}

function buildStarShape(outerR: number, innerR: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export function createSharedHouseAssets(deps: HouseInteriorDeps): SharedHouseAssets {
  const { trackGeo, trackMat, trackTex, maxAnisotropy } = deps;

  const duvetTex = trackTex(createWavyRainbowComforterTexture(maxAnisotropy));
  const muralTex = trackTex(createRainbowMuralWallTexture(maxAnisotropy));
  const woodPlankTex = trackTex(createWoodPlankTexture(maxAnisotropy));
  const cloudRugTex = trackTex(createCloudFairyRugTexture(maxAnisotropy));
  const bathTileTex = trackTex(createPastelTileTexture(maxAnisotropy));
  const cafeMenuTex = trackTex(createCafeMenuTexture(maxAnisotropy));
  const patioTex = trackTex(createPatioStoneTexture(maxAnisotropy));

  const neonHexes = [0xff4fa3, 0xff9a3c, 0xffe44d, 0x4ae88a, 0x3dc8ff, 0x9b6bff];

  const cloudShapeOuter = buildCloudShape(1.38);
  const cloudShapeInner = buildCloudShape(1.26);
  const cloudRingShape = buildCloudShape(1.38);
  cloudRingShape.holes.push(cloudShapeInner);

  const heartShape = buildHeartShape(0.82);
  const starShape = buildStarShape(0.38, 0.17);

  return {
    mats: {
      creamWall: trackMat(new THREE.MeshStandardMaterial({ color: 0xfef8f4, roughness: 0.72 })),
      creamFloor: trackMat(new THREE.MeshStandardMaterial({ color: 0xfbf6f0, roughness: 0.35, metalness: 0.04 })),
      woodFloor: trackMat(new THREE.MeshStandardMaterial({ map: woodPlankTex, roughness: 0.55 })),
      bathTileFloor: trackMat(new THREE.MeshStandardMaterial({ map: bathTileTex, roughness: 0.25, metalness: 0.05 })),
      patioFloor: trackMat(new THREE.MeshStandardMaterial({ map: patioTex, roughness: 0.8 })),
      whiteGloss: trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.06 })),
      hotPink: trackMat(new THREE.MeshStandardMaterial({ color: 0xff5a9c, roughness: 0.36 })),
      coralPink: trackMat(new THREE.MeshStandardMaterial({ color: 0xff738e, roughness: 0.48 })),
      sunnyYellow: trackMat(new THREE.MeshStandardMaterial({ color: 0xffd84d, roughness: 0.5 })),
      skyBlue: trackMat(new THREE.MeshStandardMaterial({ color: 0x67b8e8, roughness: 0.5 })),
      mintGreen: trackMat(new THREE.MeshStandardMaterial({ color: 0x93e688, roughness: 0.5 })),
      lavender: trackMat(new THREE.MeshStandardMaterial({ color: 0xb98dff, roughness: 0.5 })),
      rainbowComforter: trackMat(new THREE.MeshStandardMaterial({ map: duvetTex, roughness: 0.65 })),
      rainbowMural: trackMat(new THREE.MeshStandardMaterial({ map: muralTex, roughness: 0.65 })),
      cloudFairyRug: trackMat(new THREE.MeshStandardMaterial({
        map: cloudRugTex,
        emissive: 0xffc8ec,
        emissiveIntensity: 0.22,
        roughness: 0.9,
      })),
      cafeMenu: trackMat(new THREE.MeshStandardMaterial({ map: cafeMenuTex, emissive: 0xfff0e6, emissiveIntensity: 0.3, roughness: 0.4 })),
      mirrorGlass: trackMat(new THREE.MeshPhysicalMaterial({
        color: 0xdff6ff,
        metalness: 0.94,
        roughness: 0.04,
        clearcoat: 1.0,
        envMapIntensity: 1.8,
      })),
      neonColors: neonHexes.map((hex) =>
        trackMat(new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 1.35,
          roughness: 0.2,
        }))
      ),
      neonHeart: trackMat(new THREE.MeshStandardMaterial({
        color: 0xff4fa8,
        emissive: 0xff3b9a,
        emissiveIntensity: 1.45,
        roughness: 0.2,
      })),
      neonStar: trackMat(new THREE.MeshStandardMaterial({
        color: 0x70f3ff,
        emissive: 0x3ee8ff,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })),
      plantLeaf: trackMat(new THREE.MeshStandardMaterial({ color: 0x3ea854, roughness: 0.72 })),
      teddyMats: [0xff7eb3, 0xff9a3c, 0x62d97b, 0xa87cff].map((hex) =>
        trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8 }))
      ),
    },
    geos: {
      corridorWallSegment: trackGeo(new THREE.BoxGeometry(0.45, 9.2, 4.6)),
      corridorWallLintel: trackGeo(new THREE.BoxGeometry(0.45, 4.4, 5.4)),
      midCrossWallSide: trackGeo(new THREE.BoxGeometry(6.8, 9.2, 0.45)),
      midCrossLintel: trackGeo(new THREE.BoxGeometry(4.2, 4.4, 0.45)),
      backWallWing: trackGeo(new THREE.BoxGeometry(18.1, 9.6, 0.56)),
      backWallLintel: trackGeo(new THREE.BoxGeometry(4.4, 4.2, 0.56)),
      quadrantFloor: trackGeo(new THREE.BoxGeometry(17.5, 0.06, 11.8)),
      muralPanel: trackGeo(new THREE.PlaneGeometry(16.6, 8.2)),
      barBase: trackGeo(new THREE.BoxGeometry(1.5, 1.1, 6.2)),
      barTop: trackGeo(new THREE.BoxGeometry(1.75, 0.16, 6.4)),
      espressoBody: trackGeo(new THREE.BoxGeometry(0.85, 0.75, 1.15)),
      espressoGrinder: trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.72, 12)),
      pastryCase: trackGeo(new THREE.BoxGeometry(0.95, 0.9, 2.3)),
      menuBoard: trackGeo(new THREE.BoxGeometry(0.18, 2.2, 3.2)),
      pendantShade: trackGeo(new THREE.ConeGeometry(0.65, 0.55, 18, 1, true)),
      pendantCord: trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6)),
      flowerPedestal: trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.78, 14)),
      flowerPetal: trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.14, 14)),
      vaseSmall: trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 10)),
      poufCylinder: trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.44, 16)),
      poufCushion: trackGeo(new THREE.CylinderGeometry(0.43, 0.43, 0.16, 16)),
      wallFlowerPetal: trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.18, 14)),
      wallFlowerCenter: trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.24, 14)),
      bedFrame: trackGeo(new THREE.BoxGeometry(4.0, 0.52, 4.8)),
      bedHeadboard: trackGeo(new THREE.BoxGeometry(4.2, 1.65, 0.36)),
      bedHeadRib: trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10)),
      bedMattress: trackGeo(new THREE.BoxGeometry(3.75, 0.42, 4.45)),
      bedThrow: trackGeo(new THREE.BoxGeometry(3.85, 0.16, 1.25)),
      bedPillow: trackGeo(new THREE.BoxGeometry(1.45, 0.26, 0.72)),
      bedCushion: trackGeo(new THREE.BoxGeometry(0.85, 0.38, 0.32)),
      cloudRugLobe: trackGeo(new THREE.CylinderGeometry(1.55, 1.6, 0.08, 16)),
      cloudMirrorMesh: trackGeo(new THREE.ExtrudeGeometry(cloudShapeInner, { depth: 0.08, bevelEnabled: false, curveSegments: 14 })),
      cloudNeonRing: trackGeo(new THREE.ExtrudeGeometry(cloudRingShape, { depth: 0.14, bevelEnabled: false, curveSegments: 14 })),
      neonHeartMesh: trackGeo(new THREE.ExtrudeGeometry(heartShape, { depth: 0.12, bevelEnabled: false, curveSegments: 12 })),
      neonStarMesh: trackGeo(new THREE.ExtrudeGeometry(starShape, { depth: 0.1, bevelEnabled: false })),
      shelfNicheFrame: trackGeo(new THREE.BoxGeometry(3.4, 5.4, 0.85)),
      shelfBoard: trackGeo(new THREE.BoxGeometry(3.1, 0.12, 0.76)),
      teddyBody: trackGeo(new THREE.SphereGeometry(0.2, 10, 10)),
      teddyHead: trackGeo(new THREE.SphereGeometry(0.16, 10, 10)),
      teddyEar: trackGeo(new THREE.SphereGeometry(0.065, 8, 8)),
      nightstand: trackGeo(new THREE.BoxGeometry(1.1, 0.9, 0.95)),
      lampBase: trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.38, 10)),
      mushroomCap: trackGeo(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      orbLamp: trackGeo(new THREE.SphereGeometry(0.28, 14, 14)),
      vanityDesk: trackGeo(new THREE.BoxGeometry(2.1, 0.95, 1.05)),
      vanityChairSeat: trackGeo(new THREE.CylinderGeometry(0.45, 0.42, 0.22, 14)),
      vanityChairBack: trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.65, 14, 1, false, 0, Math.PI)),
      fridgeBody: trackGeo(new THREE.BoxGeometry(1.55, 3.3, 1.4)),
      stoveBase: trackGeo(new THREE.BoxGeometry(1.55, 1.08, 1.8)),
      burnerRing: trackGeo(new THREE.TorusGeometry(0.22, 0.04, 6, 14)),
      potBody: trackGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.34, 12)),
      tubBody: trackGeo(new THREE.BoxGeometry(2.2, 0.85, 3.8)),
      tubInner: trackGeo(new THREE.BoxGeometry(1.7, 0.18, 3.2)),
      duckBody: trackGeo(new THREE.SphereGeometry(0.16, 10, 10)),
      toiletBase: trackGeo(new THREE.CylinderGeometry(0.44, 0.34, 0.56, 14)),
      toiletTank: trackGeo(new THREE.BoxGeometry(0.76, 0.72, 0.34)),
      toiletWater: trackGeo(new THREE.CircleGeometry(0.29, 14)),
      patioBase: trackGeo(new THREE.BoxGeometry(23.5, 0.14, 9.2)),
      fencePost: trackGeo(new THREE.BoxGeometry(0.28, 1.55, 0.28)),
      fenceRail: trackGeo(new THREE.BoxGeometry(2.8, 0.18, 0.12)),
      swingFrameLeg: trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 3.1, 8)),
      swingTopBar: trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 3.4, 8)),
      swingSeat: trackGeo(new THREE.BoxGeometry(2.1, 0.16, 0.85)),
      swingRope: trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6)),
      umbrellaPole: trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8)),
      umbrellaCanopy: trackGeo(new THREE.ConeGeometry(2.2, 0.95, 12)),
      fountainBasin: trackGeo(new THREE.CylinderGeometry(1.55, 1.75, 0.55, 18)),
      fountainSpire: trackGeo(new THREE.CylinderGeometry(0.22, 0.36, 1.15, 12)),
      fountainJet: trackGeo(new THREE.CylinderGeometry(0.12, 0.26, 1.2, 10)),
      planterBox: trackGeo(new THREE.BoxGeometry(2.6, 0.65, 1.1)),
      fairyBulb: trackGeo(new THREE.SphereGeometry(0.18, 8, 8)),
      neonStripLong: trackGeo(new THREE.BoxGeometry(12.8, 0.18, 0.22)),
      neonStripShort: trackGeo(new THREE.BoxGeometry(0.22, 0.18, 8.6)),
      curtainPanel: trackGeo(new THREE.BoxGeometry(0.2, 6.2, 2.8)),
    },
  };
}

export function buildHouseInteriorAndPatio(
  deps: HouseInteriorDeps,
  assets: SharedHouseAssets,
  houseIdx: number,
  cx: number,
  cz: number,
  rotY: number,
  houseW: number,
  houseD: number,
  wallH: number,
  hGroup: THREE.Group,
  roofGroup: THREE.Group,
  colliders: AABB[],
  addWallColliderAndFade: (
    minLx: number,
    maxLx: number,
    minLz: number,
    maxLz: number,
    minY: number,
    maxY: number,
    meshes: THREE.Mesh[]
  ) => void,
  buildDoorWithPivot: (
    id: string,
    label: string,
    wx: number,
    wz: number,
    rotY: number,
    doorWidth?: number,
    doorHeight?: number
  ) => void,
  sizeScale = 1
) {
  const { addDarkEdges, registerInteractive, chromeMat, ceramicMat, glassMat, waterMat, darkTrimMat } = deps;
  const { mats, geos } = assets;
  const toWorldPosS = (lx: number, lz: number) =>
    toWorldPos(cx, cz, rotY, lx * sizeScale, lz * sizeScale);
  const toWorldBoxS = (minLx: number, maxLx: number, minLz: number, maxLz: number) =>
    toWorldBox(cx, cz, rotY, minLx * sizeScale, maxLx * sizeScale, minLz * sizeScale, maxLz * sizeScale);

  // -------------------------------------------------------------------------
  // A. BACK WALL (Split around 4.2m wide Back Patio Door at lx = 0, lz = -houseD)
  // -------------------------------------------------------------------------
  const backLeftWall = new THREE.Mesh(geos.backWallWing, mats.creamWall);
  backLeftWall.position.set(-11.2, wallH / 2, -houseD + 0.18);
  backLeftWall.receiveShadow = true;
  addDarkEdges(backLeftWall);

  const backRightWall = new THREE.Mesh(geos.backWallWing, mats.creamWall);
  backRightWall.position.set(11.2, wallH / 2, -houseD + 0.18);
  backRightWall.receiveShadow = true;
  addDarkEdges(backRightWall);

  const backLintel = new THREE.Mesh(geos.backWallLintel, mats.creamWall);
  backLintel.position.set(0, 7.5, -houseD + 0.18);
  addDarkEdges(backLintel);

  hGroup.add(backLeftWall, backRightWall, backLintel);

  addWallColliderAndFade(-houseW / 2, -2.1, -houseD, -houseD + 0.65, 0, wallH, [backLeftWall]);
  addWallColliderAndFade(2.1, houseW / 2, -houseD, -houseD + 0.65, 0, wallH, [backRightWall]);

  const backDoorWorld = toWorldPosS(0, -houseD + 0.25);
  buildDoorWithPivot(
    `house-${houseIdx}-backdoor`,
    `Puerta Patio Casa ${houseIdx}`,
    backDoorWorld.x,
    backDoorWorld.z,
    rotY,
    4.0 * sizeScale,
    5.4 * sizeScale
  );

  // -------------------------------------------------------------------------
  // B. INTERIOR PARTITION WALLS (4 Rooms + Wide Central Hallway)
  // -------------------------------------------------------------------------
  // Corridor Left Wall (lx = -2.5) with wide openings into Sala (-6.5) & Bedroom (-18.5)
  const corrLeftSpecs = [-1.8, -12.5, -23.2];
  corrLeftSpecs.forEach((lz) => {
    const seg = new THREE.Mesh(geos.corridorWallSegment, mats.creamWall);
    seg.position.set(-2.5, wallH / 2 - 0.2, lz);
    addDarkEdges(seg);
    hGroup.add(seg);
    addWallColliderAndFade(-2.8, -2.2, lz - 2.3, lz + 2.3, 0, wallH, [seg]);
  });
  [-6.8, -18.2].forEach((lz) => {
    const lintel = new THREE.Mesh(geos.corridorWallLintel, mats.creamWall);
    lintel.position.set(-2.5, 7.0, lz);
    hGroup.add(lintel);
  });

  // Corridor Right Wall (lx = +2.5) with wide openings into Cocina (-6.5) & Baño (-18.5)
  corrLeftSpecs.forEach((lz) => {
    const seg = new THREE.Mesh(geos.corridorWallSegment, mats.creamWall);
    seg.position.set(2.5, wallH / 2 - 0.2, lz);
    addDarkEdges(seg);
    hGroup.add(seg);
    addWallColliderAndFade(2.2, 2.8, lz - 2.3, lz + 2.3, 0, wallH, [seg]);
  });
  [-6.8, -18.2].forEach((lz) => {
    const lintel = new THREE.Mesh(geos.corridorWallLintel, mats.creamWall);
    lintel.position.set(2.5, 7.0, lz);
    hGroup.add(lintel);
  });

  // Mid Cross Walls at lz = -12.6 separating Sala/Bedroom (Left) and Cocina/Baño (Right)
  [
    [-16.4, -6.2],
    [6.2, 16.4],
  ].forEach(([seg1X, seg2X]) => {
    const s1 = new THREE.Mesh(geos.midCrossWallSide, mats.creamWall);
    s1.position.set(seg1X, wallH / 2 - 0.2, -12.6);
    addDarkEdges(s1);
    const s2 = new THREE.Mesh(geos.midCrossWallSide, mats.creamWall);
    s2.position.set(seg2X, wallH / 2 - 0.2, -12.6);
    addDarkEdges(s2);
    const midX = (seg1X + seg2X) / 2;
    const lin = new THREE.Mesh(geos.midCrossLintel, mats.creamWall);
    lin.position.set(midX, 7.0, -12.6);
    hGroup.add(s1, s2, lin);
    addWallColliderAndFade(seg1X - 3.4, seg1X + 3.4, -12.9, -12.3, 0, wallH, [s1]);
    addWallColliderAndFade(seg2X - 3.4, seg2X + 3.4, -12.9, -12.3, 0, wallH, [s2]);
  });

  // Quadrant Floor Treatments
  const salaFloor = new THREE.Mesh(geos.quadrantFloor, mats.creamFloor);
  salaFloor.position.set(-11.4, 0.11, -6.4);
  salaFloor.receiveShadow = true;

  const kitchenFloor = new THREE.Mesh(geos.quadrantFloor, mats.creamFloor);
  kitchenFloor.position.set(11.4, 0.11, -6.4);
  kitchenFloor.receiveShadow = true;

  const bedroomFloor = new THREE.Mesh(geos.quadrantFloor, mats.woodFloor);
  bedroomFloor.position.set(-11.4, 0.11, -18.8);
  bedroomFloor.receiveShadow = true;

  const bathFloor = new THREE.Mesh(geos.quadrantFloor, mats.bathTileFloor);
  bathFloor.position.set(11.4, 0.11, -18.8);
  bathFloor.receiveShadow = true;

  hGroup.add(salaFloor, kitchenFloor, bedroomFloor, bathFloor);

  // =========================================================================
  // 1. SALA / CAFÉ ARCOÍRIS MARGARITA (Front-Left: lx -19.8..-2.8, lz -12.2..-0.8)
  // =========================================================================
  // Sweeping Rainbow Mural on Back Partition Wall of Living Room (facing front!)
  const salaMural = new THREE.Mesh(geos.muralPanel, mats.rainbowMural);
  salaMural.position.set(-11.2, 4.3, -12.34);
  hGroup.add(salaMural);

  // Café Counter Bar along Left Wall (lx = -18.5, lz = -6.2)
  const barG = new THREE.Group();
  barG.position.set(-18.5, 0, -6.2);
  const barBase = new THREE.Mesh(geos.barBase, mats.creamWall);
  barBase.position.y = 0.65;
  addDarkEdges(barBase);
  const barTop = new THREE.Mesh(geos.barTop, mats.hotPink);
  barTop.position.y = 1.24;
  addDarkEdges(barTop);

  // Espresso Machine + Grinder + Curved Glass Pastry Display
  const espresso = new THREE.Mesh(geos.espressoBody, mats.whiteGloss);
  espresso.position.set(-0.1, 1.68, -1.6);
  addDarkEdges(espresso);
  const grinder = new THREE.Mesh(geos.espressoGrinder, mats.whiteGloss);
  grinder.position.set(-0.05, 1.66, -0.35);
  addDarkEdges(grinder);
  const pastryCase = new THREE.Mesh(geos.pastryCase, glassMat);
  pastryCase.position.set(0.05, 1.75, 1.45);
  addDarkEdges(pastryCase);

  // Backlit Café Menu & Cups Shelf on Left Wall
  const menuBoard = new THREE.Mesh(geos.menuBoard, mats.cafeMenu);
  menuBoard.position.set(-1.1, 3.65, -0.8);
  addDarkEdges(menuBoard);

  // Pink Dome Pendant Lamp over Bar
  const cord = new THREE.Mesh(geos.pendantCord, mats.whiteGloss);
  cord.position.set(1.2, 5.1, 0);
  const shade = new THREE.Mesh(geos.pendantShade, mats.coralPink);
  shade.position.set(1.2, 4.15, 0);
  addDarkEdges(shade);

  barG.add(barBase, barTop, espresso, grinder, pastryCase, menuBoard, cord, shade);
  hGroup.add(barG);
  colliders.push(toWorldBoxS(-19.4, -17.6, -9.4, -3.0));

  const espressoWorld = toWorldPosS(-18.2, -7.4);
  registerInteractive(
    {
      id: `house-${houseIdx}-espresso`,
      kind: 'house_prop',
      propActionKind: 'coffee',
      label: 'Barra Café Arcoíris',
      actionLabel: 'Preparar Café Arcoíris',
      mesh: barG,
      worldPos: new THREE.Vector3(espressoWorld.x, 1.2 * sizeScale, espressoWorld.z),
      radius: 2.8 * sizeScale,
      propGroup: espresso,
    },
    barG
  );

  // Helper: Glossy White 4-Petal Daisy Table + Vase + Sittable Pouf Stools
  const poufMats = [mats.sunnyYellow, mats.coralPink, mats.skyBlue, mats.mintGreen];
  const buildDaisyTableSet = (
    setId: string,
    tx: number,
    tz: number,
    stoolOffsets: Array<[number, number, number]>
  ) => {
    const tG = new THREE.Group();
    tG.position.set(tx, 0, tz);
    const ped = new THREE.Mesh(geos.flowerPedestal, mats.whiteGloss);
    ped.position.y = 0.45;
    addDarkEdges(ped);
    tG.add(ped);
    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2 + Math.PI / 4;
      const pet = new THREE.Mesh(geos.flowerPetal, mats.whiteGloss);
      pet.position.set(Math.cos(a) * 0.56, 0.88, Math.sin(a) * 0.56);
      addDarkEdges(pet);
      tG.add(pet);
    }
    const vase = new THREE.Mesh(geos.vaseSmall, mats.whiteGloss);
    vase.position.y = 1.1;
    const bloom = new THREE.Mesh(geos.wallFlowerCenter, mats.sunnyYellow);
    bloom.scale.set(0.45, 0.45, 0.45);
    bloom.position.y = 1.38;
    tG.add(vase, bloom);
    hGroup.add(tG);
    colliders.push(toWorldBoxS(tx - 1.05, tx + 1.05, tz - 1.05, tz + 1.05));

    stoolOffsets.forEach(([ox, oz, colorIdx], idx) => {
      const sG = new THREE.Group();
      sG.position.set(tx + ox, 0, tz + oz);
      const base = new THREE.Mesh(geos.poufCylinder, mats.whiteGloss);
      base.position.y = 0.28;
      addDarkEdges(base);
      const cush = new THREE.Mesh(geos.poufCushion, poufMats[colorIdx % poufMats.length]);
      cush.position.y = 0.56;
      addDarkEdges(cush);
      sG.add(base, cush);
      hGroup.add(sG);

      const sWorld = toWorldPosS(tx + ox, tz + oz);
      const yawToTable = rotY + Math.atan2(-ox, -oz);
      registerInteractive(
        {
          id: `${setId}-pouf-${idx}`,
          kind: 'bench',
          label: 'Puff Margarita',
          actionLabel: 'Sentarse en Silla',
          mesh: sG,
          worldPos: new THREE.Vector3(sWorld.x, 0.56 * sizeScale, sWorld.z),
          radius: 1.9 * sizeScale,
          seatPos: new THREE.Vector3(sWorld.x, 0.62 * sizeScale, sWorld.z),
          seatYaw: yawToTable,
        },
        sG
      );
    });
  };

  buildDaisyTableSet(`house-${houseIdx}-sala1`, -10.8, -5.2, [
    [-1.45, 0.1, 0],
    [0.15, 1.45, 1],
    [1.45, -0.1, 2],
  ]);
  buildDaisyTableSet(`house-${houseIdx}-sala2`, -13.6, -9.2, [
    [-1.4, -0.2, 0],
    [1.4, 0.2, 1],
  ]);

  // Giant 5-Petal Coral-Pink Wall Flower on Sala East Partition (lx = -2.85, lz = -4.0)
  const wallFlowerG = new THREE.Group();
  wallFlowerG.position.set(-2.85, 3.8, -4.0);
  wallFlowerG.rotation.z = Math.PI / 2;
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const pet = new THREE.Mesh(geos.wallFlowerPetal, mats.coralPink);
    pet.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
    addDarkEdges(pet);
    wallFlowerG.add(pet);
  }
  const wfCenter = new THREE.Mesh(geos.wallFlowerCenter, mats.sunnyYellow);
  wfCenter.position.y = 0.08;
  addDarkEdges(wfCenter);
  wallFlowerG.add(wfCenter);
  hGroup.add(wallFlowerG);

  // =========================================================================
  // 2. COCINA ARCOÍRIS MARGARITA (Front-Right: lx +2.8..+19.8, lz -12.2..-0.8)
  // =========================================================================
  const kitchenMural = new THREE.Mesh(geos.muralPanel, mats.rainbowMural);
  kitchenMural.position.set(11.4, 4.3, -12.34);
  hGroup.add(kitchenMural);

  // Pastel Refrigerator (lx = 18.4, lz = -10.4)
  const fridgeG = new THREE.Group();
  fridgeG.position.set(18.4, 0, -10.4);
  const fridgeBody = new THREE.Mesh(geos.fridgeBody, mats.skyBlue);
  fridgeBody.position.y = 1.72;
  addDarkEdges(fridgeBody);
  const fridgeFlower = new THREE.Mesh(geos.wallFlowerCenter, mats.hotPink);
  fridgeFlower.rotation.z = Math.PI / 2;
  fridgeFlower.scale.set(0.45, 0.45, 0.45);
  fridgeFlower.position.set(-0.78, 2.35, 0.25);
  fridgeG.add(fridgeBody, fridgeFlower);
  hGroup.add(fridgeG);
  colliders.push(toWorldBoxS(17.5, 19.3, -11.3, -9.5));

  const fridgeWorld = toWorldPosS(18.0, -10.4);
  registerInteractive(
    {
      id: `house-${houseIdx}-fridge`,
      kind: 'house_prop',
      propActionKind: 'fridge',
      label: 'Refrigerador Pastel',
      actionLabel: 'Abrir Refri / Snack',
      mesh: fridgeG,
      worldPos: new THREE.Vector3(fridgeWorld.x, 1.4 * sizeScale, fridgeWorld.z),
      radius: 2.5 * sizeScale,
      propGroup: fridgeG,
    },
    fridgeG
  );

  // Stove + Cooking Pot (lx = 18.4, lz = -6.8)
  const stoveG = new THREE.Group();
  stoveG.position.set(18.4, 0, -6.8);
  const stoveBox = new THREE.Mesh(geos.stoveBase, mats.whiteGloss);
  stoveBox.position.y = 0.6;
  addDarkEdges(stoveBox);
  const stoveTop = new THREE.Mesh(geos.barTop, mats.hotPink);
  stoveTop.scale.set(0.92, 0.8, 0.29);
  stoveTop.position.y = 1.18;
  const potMesh = new THREE.Mesh(geos.potBody, mats.sunnyYellow);
  potMesh.position.set(-0.15, 1.44, -0.35);
  addDarkEdges(potMesh);
  stoveG.add(stoveBox, stoveTop, potMesh);
  [[-0.25, -0.35], [-0.25, 0.35], [0.25, -0.35], [0.25, 0.35]].forEach(([bx, bz]) => {
    const ring = new THREE.Mesh(geos.burnerRing, darkTrimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(bx, 1.26, bz);
    stoveG.add(ring);
  });
  hGroup.add(stoveG);
  colliders.push(toWorldBoxS(17.5, 19.3, -7.8, -5.8));

  const stoveWorld = toWorldPosS(18.0, -6.8);
  registerInteractive(
    {
      id: `house-${houseIdx}-stove`,
      kind: 'house_prop',
      propActionKind: 'stove',
      label: 'Estufa Arcoíris',
      actionLabel: 'Cocinar Pastel Arcoíris',
      mesh: stoveG,
      worldPos: new THREE.Vector3(stoveWorld.x, 1.25 * sizeScale, stoveWorld.z),
      radius: 2.6 * sizeScale,
      propGroup: potMesh,
    },
    stoveG
  );

  // Kitchen Sink Counter + Interactive Faucet (lx = 18.4, lz = -3.4)
  const kSinkG = new THREE.Group();
  kSinkG.position.set(18.4, 0, -3.4);
  const kCounter = new THREE.Mesh(geos.barBase, mats.whiteGloss);
  kCounter.scale.set(1.0, 1.0, 0.48);
  kCounter.position.y = 0.62;
  addDarkEdges(kCounter);
  const kTop = new THREE.Mesh(geos.barTop, mats.mintGreen);
  kTop.scale.set(0.95, 0.85, 0.48);
  kTop.position.y = 1.2;
  const kBasin = new THREE.Mesh(geos.vaseSmall, ceramicMat);
  kBasin.scale.set(2.4, 0.6, 2.8);
  kBasin.position.set(-0.08, 1.25, 0);
  const kSpout = new THREE.Mesh(geos.pendantCord, chromeMat);
  kSpout.scale.set(1.4, 0.25, 1.4);
  kSpout.position.set(0.32, 1.48, 0);
  const kWater = new THREE.Mesh(geos.fountainJet, waterMat);
  kWater.scale.set(0.35, 0.35, 0.35);
  kWater.position.set(0.14, 1.38, 0);
  kWater.visible = false;
  kSinkG.add(kCounter, kTop, kBasin, kSpout, kWater);
  hGroup.add(kSinkG);
  colliders.push(toWorldBoxS(17.5, 19.3, -5.1, -1.8));

  const kSinkWorld = toWorldPosS(18.0, -3.4);
  registerInteractive(
    {
      id: `house-${houseIdx}-faucet`,
      kind: 'faucet',
      label: 'Tarja de Cocina',
      actionLabel: 'Abrir Grifo',
      mesh: kSinkG,
      worldPos: new THREE.Vector3(kSinkWorld.x, 1.25 * sizeScale, kSinkWorld.z),
      radius: 2.5 * sizeScale,
      isOpen: false,
      waterMesh: kWater,
    },
    kSinkG
  );

  // Kitchen Daisy Breakfast Table + 2 Stools
  buildDaisyTableSet(`house-${houseIdx}-kitchen`, 11.4, -6.4, [
    [-1.4, 0, 0],
    [1.4, 0, 1],
  ]);

  // =========================================================================
  // 3. HABITACIÓN NEON ARCOÍRIS NUBE (Back-Left: lx -19.8..-2.8, lz -24.5..-13.0)
  // =========================================================================
  // 3a. Glowing Rainbow Neon Ceiling Cove Strips around upper bedroom walls (visible inside!)
  const coveColors = mats.neonColors;
  coveColors.forEach((nMat, idx) => {
    const stripBack = new THREE.Mesh(geos.neonStripLong, nMat);
    stripBack.scale.set(0.16, 1, 1);
    stripBack.position.set(-16.5 + idx * 2.15, 7.6, -24.1);
    hGroup.add(stripBack);
  });
  const stripLeft = new THREE.Mesh(geos.neonStripShort, coveColors[0]);
  stripLeft.position.set(-19.5, 7.6, -18.5);
  const stripCoveRoof = new THREE.Mesh(geos.neonStripLong, coveColors[3]);
  stripCoveRoof.position.set(-11.2, wallH - 0.35, -18.6);
  roofGroup.add(stripCoveRoof);
  hGroup.add(stripLeft);

  // 3b. Built-in Arched Rainbow LED Shelf Niche with Plushies, Neon Star & Plants (lx = -17.6, lz = -23.8)
  const shelfG = new THREE.Group();
  shelfG.position.set(-17.6, 0, -23.8);
  const shelfFrame = new THREE.Mesh(geos.shelfNicheFrame, mats.whiteGloss);
  shelfFrame.position.y = 2.8;
  addDarkEdges(shelfFrame);
  shelfG.add(shelfFrame);

  // 4 glowing colored shelf backlights + toys/plants
  [1.75, 2.75, 3.75, 4.75].forEach((sy, sIdx) => {
    const board = new THREE.Mesh(geos.shelfBoard, mats.whiteGloss);
    board.position.set(0, sy, 0.14);
    addDarkEdges(board);
    const ledBack = new THREE.Mesh(geos.shelfBoard, mats.neonColors[(sIdx * 2) % mats.neonColors.length]);
    ledBack.scale.set(0.95, 5.5, 0.08);
    ledBack.position.set(0, sy + 0.42, 0.42);
    shelfG.add(board, ledBack);
  });

  // Neon Star on Shelf 2
  const neonStar = new THREE.Mesh(geos.neonStarMesh, mats.neonStar);
  neonStar.position.set(-0.65, 3.22, 0.48);
  shelfG.add(neonStar);

  // 4 Colorful Mini Teddy Bears on Shelf 3
  [-0.95, -0.32, 0.32, 0.95].forEach((bx, bIdx) => {
    const tMat = mats.teddyMats[bIdx % mats.teddyMats.length];
    const tb = new THREE.Mesh(geos.teddyBody, tMat);
    tb.position.set(bx, 2.02, 0.46);
    const th = new THREE.Mesh(geos.teddyHead, tMat);
    th.position.set(bx, 2.3, 0.46);
    const e1 = new THREE.Mesh(geos.teddyEar, tMat);
    e1.position.set(bx - 0.11, 2.43, 0.46);
    const e2 = new THREE.Mesh(geos.teddyEar, tMat);
    e2.position.set(bx + 0.11, 2.43, 0.46);
    shelfG.add(tb, th, e1, e2);
  });

  // Potted Plant & Tulip Vase on Shelves
  const potPlant = new THREE.Mesh(geos.duckBody, mats.plantLeaf);
  potPlant.scale.set(1.6, 2.1, 1.6);
  potPlant.position.set(0.65, 3.2, 0.48);
  const topVine = new THREE.Mesh(geos.duckBody, mats.plantLeaf);
  topVine.scale.set(2.1, 2.4, 1.5);
  topVine.position.set(-0.75, 5.05, 0.48);
  shelfG.add(potPlant, topVine);
  hGroup.add(shelfG);
  colliders.push(toWorldBoxS(-19.4, -15.8, -24.4, -23.1));

  // Sheer Left Curtain (lx = -19.65, lz = -17.8)
  const curtain = new THREE.Mesh(geos.curtainPanel, mats.whiteGloss);
  curtain.position.set(-19.65, 3.4, -17.8);
  hGroup.add(curtain);

  // 3c. Plush Bed with Wavy Rainbow Comforter & Daisy Pillow (lx = -10.8, lz = -21.7)
  const bedG = new THREE.Group();
  bedG.position.set(-10.8, 0, -21.7);
  const bedFrame = new THREE.Mesh(geos.bedFrame, mats.whiteGloss);
  bedFrame.position.y = 0.34;
  addDarkEdges(bedFrame);
  const headboard = new THREE.Mesh(geos.bedHeadboard, mats.whiteGloss);
  headboard.position.set(0, 1.0, -2.25);
  addDarkEdges(headboard);
  for (let r = -5; r <= 5; r++) {
    const rib = new THREE.Mesh(geos.bedHeadRib, mats.creamWall);
    rib.position.set(r * 0.36, 1.04, -2.06);
    bedG.add(rib);
  }
  const mattress = new THREE.Mesh(geos.bedMattress, mats.rainbowComforter);
  mattress.position.set(0, 0.68, -0.05);
  addDarkEdges(mattress);
  const throwBlanket = new THREE.Mesh(geos.bedThrow, mats.coralPink);
  throwBlanket.position.set(0, 0.88, 1.35);
  addDarkEdges(throwBlanket);

  // White pillows + colorful cushions + Daisy Flower Pillow
  const pilL = new THREE.Mesh(geos.bedPillow, mats.whiteGloss);
  pilL.position.set(-0.95, 0.98, -1.65);
  const pilR = new THREE.Mesh(geos.bedPillow, mats.whiteGloss);
  pilR.position.set(0.95, 0.98, -1.65);
  const cushL = new THREE.Mesh(geos.bedCushion, mats.skyBlue);
  cushL.position.set(-1.15, 1.06, -1.32);
  const cushR = new THREE.Mesh(geos.bedCushion, mats.hotPink);
  cushR.position.set(1.15, 1.06, -1.32);
  const cushMid = new THREE.Mesh(geos.bedCushion, mats.sunnyYellow);
  cushMid.position.set(0.42, 1.06, -1.35);

  // Cute Daisy Flower Pillow in center!
  const daisyPillowG = new THREE.Group();
  daisyPillowG.position.set(-0.18, 1.08, -1.24);
  daisyPillowG.rotation.x = Math.PI / 2 - 0.35;
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const dp = new THREE.Mesh(geos.wallFlowerPetal, mats.whiteGloss);
    dp.scale.set(0.32, 0.55, 0.32);
    dp.position.set(Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24);
    daisyPillowG.add(dp);
  }
  const dc = new THREE.Mesh(geos.wallFlowerCenter, mats.sunnyYellow);
  dc.scale.set(0.35, 0.65, 0.35);
  daisyPillowG.add(dc);

  bedG.add(bedFrame, headboard, mattress, throwBlanket, pilL, pilR, cushL, cushR, cushMid, daisyPillowG);
  hGroup.add(bedG);
  colliders.push(toWorldBoxS(-12.8, -8.8, -24.1, -19.3));

  const bedWorld = toWorldPosS(-10.8, -21.7);
  registerInteractive(
    {
      id: `house-${houseIdx}-bed`,
      kind: 'bed',
      label: 'Cama Arcoíris Nube',
      actionLabel: 'Acostarse en Cama',
      mesh: bedG,
      worldPos: new THREE.Vector3(bedWorld.x, 0.9 * sizeScale, bedWorld.z),
      radius: 3.3 * sizeScale,
      bedPos: new THREE.Vector3(bedWorld.x, 0.98 * sizeScale, bedWorld.z),
      bedYaw: rotY,
    },
    bedG
  );

  // 3d. Fluffy Cloud Rug with Twinkling Rainbow Fairy Lights (lx = -10.8, lz = -17.2)
  const rugG = new THREE.Group();
  rugG.position.set(-10.8, 0.14, -17.2);
  [[-1.3, 0, 0.95], [0, 0.005, 1.15], [1.3, 0, 0.95], [-0.55, 0.003, -0.7], [0.65, 0.003, -0.65]].forEach(
    ([rx, ry, rs]) => {
      const lobe = new THREE.Mesh(geos.cloudRugLobe, mats.cloudFairyRug);
      lobe.scale.set(rs, 1, rs);
      lobe.position.set(rx, ry, 0);
      rugG.add(lobe);
    }
  );
  hGroup.add(rugG);

  // 3e. Giant Rainbow Neon Cloud Mirror on Back Bedroom Wall (lx = -10.8, y = 4.35, lz = -24.28)
  const mirrorG = new THREE.Group();
  mirrorG.position.set(-10.8, 4.35, -24.28);
  const mirrorPane = new THREE.Mesh(geos.cloudMirrorMesh, mats.mirrorGlass);
  const neonRing = new THREE.Mesh(geos.cloudNeonRing, mats.neonColors[4]);
  neonRing.position.z = 0.02;
  // Rainbow accent neon segments around cloud perimeter
  const nArcPink = new THREE.Mesh(geos.neonStripLong, mats.neonColors[0]);
  nArcPink.scale.set(0.28, 0.85, 0.7);
  nArcPink.position.set(-2.3, -1.05, 0.08);
  const nArcYellow = new THREE.Mesh(geos.neonStripLong, mats.neonColors[2]);
  nArcYellow.scale.set(0.28, 0.85, 0.7);
  nArcYellow.position.set(0, -1.05, 0.08);
  const nArcPurple = new THREE.Mesh(geos.neonStripLong, mats.neonColors[5]);
  nArcPurple.scale.set(0.28, 0.85, 0.7);
  nArcPurple.position.set(2.3, -1.05, 0.08);
  mirrorG.add(mirrorPane, neonRing, nArcPink, nArcYellow, nArcPurple);
  hGroup.add(mirrorG);

  // Pink Glowing Neon Heart on Bedroom Right Wall (lx = -5.2, y = 3.6, lz = -24.25)
  const neonHeart = new THREE.Mesh(geos.neonHeartMesh, mats.neonHeart);
  neonHeart.position.set(-5.2, 3.6, -24.25);
  hGroup.add(neonHeart);

  // Register interactive Bedroom Cloud Mirror!
  const mirrorStandWorld = toWorldPosS(-10.8, -18.3);
  const mirrorSurfaceWorld = toWorldPosS(-10.8, -24.15);
  const mirrorNormalWorld = toWorldPos(0, 0, rotY, 0, 1); // Points into room (+local Z)
  registerInteractive(
    {
      id: `house-${houseIdx}-bedroom-mirror`,
      kind: 'mirror',
      label: 'Espejo Nube Neón',
      actionLabel: 'Mirarse al Espejo',
      mesh: mirrorG,
      worldPos: new THREE.Vector3(mirrorStandWorld.x, 1.5 * sizeScale, mirrorStandWorld.z),
      radius: 4.5 * sizeScale,
      mirrorLookPos: new THREE.Vector3(mirrorStandWorld.x, 0, mirrorStandWorld.z),
      mirrorYaw: rotY + Math.PI, // Facing back wall (-local Z)
      mirrorSurfacePos: new THREE.Vector3(mirrorSurfaceWorld.x, 4.1 * sizeScale, mirrorSurfaceWorld.z),
      mirrorNormal: new THREE.Vector3(mirrorNormalWorld.x, 0, mirrorNormalWorld.z).normalize(),
    },
    mirrorG
  );

  // 3f. Nightstand + Mushroom Glow Lamp (lx = -14.1, lz = -23.6)
  const nsG = new THREE.Group();
  nsG.position.set(-14.1, 0, -23.6);
  const nsBox = new THREE.Mesh(geos.nightstand, mats.whiteGloss);
  nsBox.position.y = 0.48;
  addDarkEdges(nsBox);
  const mBase = new THREE.Mesh(geos.lampBase, mats.whiteGloss);
  mBase.position.y = 1.1;
  const mushroomMat = mats.neonColors[2].clone();
  const mCap = new THREE.Mesh(geos.mushroomCap, mushroomMat);
  mCap.position.y = 1.32;
  nsG.add(nsBox, mBase, mCap);
  hGroup.add(nsG);
  colliders.push(toWorldBoxS(-14.7, -13.5, -24.15, -23.0));

  const lampWorld = toWorldPosS(-14.1, -23.2);
  registerInteractive(
    {
      id: `house-${houseIdx}-lamp`,
      kind: 'house_prop',
      propActionKind: 'lamp',
      label: 'Lámpara Hongo',
      actionLabel: 'Encender / Apagar Lámpara',
      mesh: nsG,
      worldPos: new THREE.Vector3(lampWorld.x, 1.1 * sizeScale, lampWorld.z),
      radius: 2.3 * sizeScale,
      isOpen: true,
      toggleMats: [mushroomMat],
    },
    nsG
  );

  // 3g. Vanity Desk + Orb Lamp + Sittable Fluffy Swivel Chair (lx = -6.0, lz = -23.5)
  const deskG = new THREE.Group();
  deskG.position.set(-6.0, 0, -23.5);
  const deskMesh = new THREE.Mesh(geos.vanityDesk, mats.whiteGloss);
  deskMesh.position.y = 0.52;
  addDarkEdges(deskMesh);
  const orbLamp = new THREE.Mesh(geos.orbLamp, mats.neonColors[5]);
  orbLamp.position.set(-0.55, 1.28, -0.1);
  deskG.add(deskMesh, orbLamp);
  hGroup.add(deskG);
  colliders.push(toWorldBoxS(-7.1, -4.9, -24.15, -22.9));

  const vChairG = new THREE.Group();
  vChairG.position.set(-6.0, 0, -21.7);
  const vcPed = new THREE.Mesh(geos.lampBase, chromeMat);
  vcPed.position.y = 0.25;
  const vcSeat = new THREE.Mesh(geos.vanityChairSeat, mats.creamWall);
  vcSeat.position.y = 0.54;
  addDarkEdges(vcSeat);
  const vcBack = new THREE.Mesh(geos.vanityChairBack, mats.creamWall);
  vcBack.rotation.y = Math.PI / 2;
  vcBack.position.set(0, 0.92, 0.16);
  addDarkEdges(vcBack);
  vChairG.add(vcPed, vcSeat, vcBack);
  hGroup.add(vChairG);

  const vChairWorld = toWorldPosS(-6.0, -21.7);
  registerInteractive(
    {
      id: `house-${houseIdx}-vanity-chair`,
      kind: 'bench',
      label: 'Silla Peluche',
      actionLabel: 'Sentarse en Silla',
      mesh: vChairG,
      worldPos: new THREE.Vector3(vChairWorld.x, 0.56 * sizeScale, vChairWorld.z),
      radius: 2.0 * sizeScale,
      seatPos: new THREE.Vector3(vChairWorld.x, 0.62 * sizeScale, vChairWorld.z),
      seatYaw: rotY + Math.PI,
    },
    vChairG
  );

  // =========================================================================
  // 4. BAÑO ARCOÍRIS (Back-Right: lx +2.8..+19.8, lz -24.5..-13.0)
  // =========================================================================
  // 4a. Cloud Pastel Bathtub + Duck + Interactive Faucet (lx = 16.8, lz = -22.2)
  const tubG = new THREE.Group();
  tubG.position.set(16.8, 0, -22.2);
  const tubOuter = new THREE.Mesh(geos.tubBody, mats.whiteGloss);
  tubOuter.position.y = 0.45;
  addDarkEdges(tubOuter);
  const tubTrim = new THREE.Mesh(geos.barTop, mats.skyBlue);
  tubTrim.scale.set(1.28, 0.7, 0.6);
  tubTrim.position.y = 0.9;
  const tubWater = new THREE.Mesh(geos.tubInner, waterMat);
  tubWater.position.y = 0.88;
  const duck = new THREE.Mesh(geos.duckBody, mats.sunnyYellow);
  duck.position.set(0.2, 1.0, 0.4);
  const tubSpout = new THREE.Mesh(geos.pendantCord, chromeMat);
  tubSpout.scale.set(1.6, 0.28, 1.6);
  tubSpout.position.set(0, 1.15, -1.65);
  const tubStream = new THREE.Mesh(geos.fountainJet, waterMat);
  tubStream.scale.set(0.45, 0.35, 0.45);
  tubStream.position.set(0, 1.02, -1.4);
  tubStream.visible = false;
  tubG.add(tubOuter, tubTrim, tubWater, duck, tubSpout, tubStream);
  hGroup.add(tubG);
  colliders.push(toWorldBoxS(15.6, 18.0, -24.2, -20.2));

  const tubWorld = toWorldPosS(15.8, -22.2);
  registerInteractive(
    {
      id: `house-${houseIdx}-tub-faucet`,
      kind: 'faucet',
      label: 'Tina Arcoíris',
      actionLabel: 'Abrir Grifo de Tina',
      mesh: tubG,
      worldPos: new THREE.Vector3(tubWorld.x, 1.0 * sizeScale, tubWorld.z),
      radius: 2.8 * sizeScale,
      isOpen: false,
      waterMesh: tubStream,
    },
    tubG
  );

  // 4b. Pastel Interactive Toilet (lx = 17.8, lz = -16.4)
  const toiletG = new THREE.Group();
  toiletG.position.set(17.8, 0, -16.4);
  toiletG.rotation.y = -Math.PI / 2;
  const tBase = new THREE.Mesh(geos.toiletBase, ceramicMat);
  tBase.position.y = 0.32;
  addDarkEdges(tBase);
  const tTank = new THREE.Mesh(geos.toiletTank, mats.lavender);
  tTank.position.set(0, 0.85, -0.34);
  addDarkEdges(tTank);
  const tWater = new THREE.Mesh(geos.toiletWater, waterMat);
  tWater.rotation.x = -Math.PI / 2;
  tWater.position.set(0, 0.61, 0.04);
  const tLever = new THREE.Mesh(geos.pendantCord, chromeMat);
  tLever.scale.set(1.2, 0.16, 1.2);
  tLever.rotation.z = Math.PI / 2;
  tLever.position.set(0.42, 1.05, -0.2);
  toiletG.add(tBase, tTank, tWater, tLever);
  hGroup.add(toiletG);
  colliders.push(toWorldBoxS(17.1, 18.6, -17.1, -15.7));

  const toiletWorld = toWorldPosS(17.8, -16.4);
  registerInteractive(
    {
      id: `house-${houseIdx}-toilet`,
      kind: 'toilet',
      label: 'Baño Pastel',
      actionLabel: 'Descargar Baño',
      mesh: toiletG,
      worldPos: new THREE.Vector3(toiletWorld.x, 0.7 * sizeScale, toiletWorld.z),
      radius: 2.2 * sizeScale,
      swirlMesh: tWater,
      leverMesh: tLever,
      flushTimer: 0,
    },
    toiletG
  );

  // 4c. Bathroom Vanity Sink & Cloud Neon Mirror (lx = 8.4, lz = -23.7)
  const bSinkG = new THREE.Group();
  bSinkG.position.set(8.4, 0, -23.7);
  const bCounter = new THREE.Mesh(geos.nightstand, mats.whiteGloss);
  bCounter.scale.set(2.2, 1.0, 1.0);
  bCounter.position.y = 0.5;
  addDarkEdges(bCounter);
  const bBasin = new THREE.Mesh(geos.vaseSmall, ceramicMat);
  bBasin.scale.set(2.4, 0.55, 2.2);
  bBasin.position.set(0, 0.98, 0);
  const bSpout = new THREE.Mesh(geos.pendantCord, chromeMat);
  bSpout.scale.set(1.3, 0.25, 1.3);
  bSpout.position.set(0, 1.22, -0.35);
  const bWater = new THREE.Mesh(geos.fountainJet, waterMat);
  bWater.scale.set(0.32, 0.3, 0.32);
  bWater.position.set(0, 1.12, -0.15);
  bWater.visible = false;
  bSinkG.add(bCounter, bBasin, bSpout, bWater);
  hGroup.add(bSinkG);
  colliders.push(toWorldBoxS(7.1, 9.7, -24.25, -23.1));

  const bSinkWorld = toWorldPosS(8.4, -23.2);
  registerInteractive(
    {
      id: `house-${houseIdx}-bath-faucet`,
      kind: 'faucet',
      label: 'Lavabo de Baño',
      actionLabel: 'Abrir Grifo',
      mesh: bSinkG,
      worldPos: new THREE.Vector3(bSinkWorld.x, 1.0 * sizeScale, bSinkWorld.z),
      radius: 2.3 * sizeScale,
      isOpen: false,
      waterMesh: bWater,
    },
    bSinkG
  );

  const bMirrorG = new THREE.Group();
  bMirrorG.position.set(8.4, 3.3, -24.28);
  bMirrorG.scale.setScalar(0.62);
  const bmPane = new THREE.Mesh(geos.cloudMirrorMesh, mats.mirrorGlass);
  const bmRing = new THREE.Mesh(geos.cloudNeonRing, mats.neonColors[0]);
  bmRing.position.z = 0.02;
  bMirrorG.add(bmPane, bmRing);
  hGroup.add(bMirrorG);

  const bMirStand = toWorldPosS(8.4, -21.2);
  const bMirSurf = toWorldPosS(8.4, -24.18);
  const bMirNorm = toWorldPos(0, 0, rotY, 0, 1);
  registerInteractive(
    {
      id: `house-${houseIdx}-bath-mirror`,
      kind: 'mirror',
      label: 'Espejo de Baño',
      actionLabel: 'Mirarse al Espejo',
      mesh: bMirrorG,
      worldPos: new THREE.Vector3(bMirStand.x, 1.4 * sizeScale, bMirStand.z),
      radius: 2.7 * sizeScale,
      mirrorLookPos: new THREE.Vector3(bMirStand.x, 0, bMirStand.z),
      mirrorYaw: rotY + Math.PI,
      mirrorSurfacePos: new THREE.Vector3(bMirSurf.x, 3.3 * sizeScale, bMirSurf.z),
      mirrorNormal: new THREE.Vector3(bMirNorm.x, 0, bMirNorm.z).normalize(),
    },
    bMirrorG
  );

  // =========================================================================
  // 5. MINI PATIO TRASERO ARCOÍRIS (lx -11.5..+11.5, lz -34.2..-25.2)
  // =========================================================================
  const patioDeck = new THREE.Mesh(geos.patioBase, mats.patioFloor);
  patioDeck.position.set(0, 0.04, -houseD - 4.6);
  patioDeck.receiveShadow = true;
  addDarkEdges(patioDeck);
  hGroup.add(patioDeck);

  // White Cloud-Fence Perimeter around the Mini Patio (with rainbow bulbs on corner posts)
  const fenceBackZ = -houseD - 9.0;
  [-10.2, -7.2, -4.2, -1.2, 1.8, 4.8, 7.8, 10.2].forEach((fx, fi) => {
    const post = new THREE.Mesh(geos.fencePost, mats.whiteGloss);
    post.position.set(fx, 0.82, fenceBackZ);
    addDarkEdges(post);
    const bulb = new THREE.Mesh(geos.fairyBulb, mats.neonColors[fi % mats.neonColors.length]);
    bulb.position.set(fx, 1.72, fenceBackZ);
    hGroup.add(post, bulb);
  });
  [-8.7, -5.7, -2.7, 0.3, 3.3, 6.3, 9.0].forEach((rx) => {
    const rail = new THREE.Mesh(geos.fenceRail, mats.whiteGloss);
    rail.position.set(rx, 0.95, fenceBackZ);
    hGroup.add(rail);
  });
  [-11.4, 11.4].forEach((sx) => {
    [-houseD - 2.2, -houseD - 5.4, -houseD - 8.4].forEach((sz, si) => {
      const post = new THREE.Mesh(geos.fencePost, mats.whiteGloss);
      post.position.set(sx, 0.82, sz);
      const bulb = new THREE.Mesh(geos.fairyBulb, mats.neonColors[(si + 2) % mats.neonColors.length]);
      bulb.position.set(sx, 1.72, sz);
      hGroup.add(post, bulb);
    });
    [-houseD - 3.8, -houseD - 7.0].forEach((sz) => {
      const rail = new THREE.Mesh(geos.fenceRail, mats.whiteGloss);
      rail.rotation.y = Math.PI / 2;
      rail.position.set(sx, 0.95, sz);
      hGroup.add(rail);
    });
  });
  // Fence colliders
  colliders.push(toWorldBoxS(-11.6, 11.6, fenceBackZ - 0.35, fenceBackZ + 0.35));
  colliders.push(toWorldBoxS(-11.75, -11.05, -houseD - 9.1, -houseD));
  colliders.push(toWorldBoxS(11.05, 11.75, -houseD - 9.1, -houseD));

  // 5a. Patio Garden Swing (lx = -6.6, lz = -houseD - 5.2)
  const swingG = new THREE.Group();
  swingG.position.set(-6.6, 0, -houseD - 5.2);
  [-1.55, 1.55].forEach((lx) => {
    const legF = new THREE.Mesh(geos.swingFrameLeg, mats.whiteGloss);
    legF.position.set(lx, 1.48, 0.65);
    legF.rotation.x = -0.28;
    const legB = new THREE.Mesh(geos.swingFrameLeg, mats.whiteGloss);
    legB.position.set(lx, 1.48, -0.65);
    legB.rotation.x = 0.28;
    swingG.add(legF, legB);
  });
  const topBar = new THREE.Mesh(geos.swingTopBar, mats.hotPink);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 2.9;
  addDarkEdges(topBar);
  swingG.add(topBar);

  const swingPivot = new THREE.Group();
  swingPivot.position.set(0, 2.85, 0);
  const ropeL = new THREE.Mesh(geos.swingRope, chromeMat);
  ropeL.position.set(-0.9, -1.0, 0);
  const ropeR = new THREE.Mesh(geos.swingRope, chromeMat);
  ropeR.position.set(0.9, -1.0, 0);
  const seatMesh = new THREE.Mesh(geos.swingSeat, mats.sunnyYellow);
  seatMesh.position.set(0, -1.96, 0);
  addDarkEdges(seatMesh);
  swingPivot.add(ropeL, ropeR, seatMesh);
  swingG.add(swingPivot);
  hGroup.add(swingG);

  const swingWorld = toWorldPosS(-6.6, -houseD - 5.2);
  registerInteractive(
    {
      id: `house-${houseIdx}-patio-swing`,
      kind: 'bench',
      label: 'Columpio de Patio',
      actionLabel: 'Mecerte en Columpio',
      mesh: swingG,
      worldPos: new THREE.Vector3(swingWorld.x, 0.9 * sizeScale, swingWorld.z),
      radius: 2.6 * sizeScale,
      seatPos: new THREE.Vector3(swingWorld.x, 0.92 * sizeScale, swingWorld.z),
      seatYaw: rotY,
      swingPivot,
    },
    swingG
  );

  // 5b. Daisy Patio Table + Rainbow Umbrella + 2 Sittable Poufs (lx = 6.6, lz = -houseD - 4.8)
  buildDaisyTableSet(`house-${houseIdx}-patio`, 6.6, -houseD - 4.8, [
    [-1.4, 0, 2],
    [1.4, 0, 0],
  ]);
  const umbPole = new THREE.Mesh(geos.umbrellaPole, mats.whiteGloss);
  umbPole.position.set(6.6, 2.1, -houseD - 4.8);
  const umbCanopy = new THREE.Mesh(geos.umbrellaCanopy, mats.hotPink);
  umbCanopy.position.set(6.6, 3.65, -houseD - 4.8);
  addDarkEdges(umbCanopy);
  hGroup.add(umbPole, umbCanopy);

  // 5c. Interactive Rainbow Heart Fountain (lx = 0, lz = -houseD - 6.8)
  const fountG = new THREE.Group();
  fountG.position.set(0, 0, -houseD - 6.8);
  const fBasin = new THREE.Mesh(geos.fountainBasin, mats.whiteGloss);
  fBasin.position.y = 0.32;
  addDarkEdges(fBasin);
  const fWater = new THREE.Mesh(geos.toiletWater, waterMat);
  fWater.rotation.x = -Math.PI / 2;
  fWater.scale.setScalar(4.4);
  fWater.position.y = 0.56;
  const fSpire = new THREE.Mesh(geos.fountainSpire, mats.coralPink);
  fSpire.position.y = 0.92;
  const fHeart = new THREE.Mesh(geos.neonHeartMesh, mats.neonHeart);
  fHeart.scale.setScalar(0.7);
  fHeart.position.y = 1.85;
  const fJet = new THREE.Mesh(geos.fountainJet, waterMat);
  fJet.position.y = 1.5;
  fJet.visible = true;
  fountG.add(fBasin, fWater, fSpire, fHeart, fJet);
  hGroup.add(fountG);
  colliders.push(toWorldBoxS(-1.65, 1.65, -houseD - 8.45, -houseD - 5.15));

  const fountWorld = toWorldPosS(0, -houseD - 6.8);
  registerInteractive(
    {
      id: `house-${houseIdx}-fountain`,
      kind: 'house_prop',
      propActionKind: 'fountain',
      label: 'Fuente Corazón Arcoíris',
      actionLabel: 'Apagar / Encender Fuente',
      mesh: fountG,
      worldPos: new THREE.Vector3(fountWorld.x, 1.1 * sizeScale, fountWorld.z),
      radius: 2.9 * sizeScale,
      isOpen: true,
      toggleMeshes: [fJet],
    },
    fountG
  );

  // 5d. Interactive Patio Fairy Flower Planter (lx = 9.2, lz = -houseD - 2.0)
  const gPlanterG = new THREE.Group();
  gPlanterG.position.set(9.2, 0, -houseD - 2.0);
  const gpBox = new THREE.Mesh(geos.planterBox, mats.whiteGloss);
  gpBox.position.y = 0.35;
  addDarkEdges(gpBox);
  const gpBushes = new THREE.Mesh(geos.planterBox, mats.plantLeaf);
  gpBushes.scale.set(0.88, 0.55, 0.78);
  gpBushes.position.y = 0.76;
  const bulbMat = mats.neonColors[1].clone();
  const bulbs: THREE.Mesh[] = [];
  [-0.85, 0, 0.85].forEach((bx) => {
    const b = new THREE.Mesh(geos.fairyBulb, bulbMat);
    b.position.set(bx, 1.08, 0);
    gPlanterG.add(b);
    bulbs.push(b);
  });
  gPlanterG.add(gpBox, gpBushes);
  hGroup.add(gPlanterG);
  colliders.push(toWorldBoxS(7.8, 10.6, -houseD - 2.65, -houseD - 1.35));

  const gPlanterWorld = toWorldPosS(9.2, -houseD - 2.0);
  registerInteractive(
    {
      id: `house-${houseIdx}-patio-lights`,
      kind: 'house_prop',
      propActionKind: 'garden_lights',
      label: 'Jardinera con Luces',
      actionLabel: 'Encender / Apagar Luces Patio',
      mesh: gPlanterG,
      worldPos: new THREE.Vector3(gPlanterWorld.x, 0.8 * sizeScale, gPlanterWorld.z),
      radius: 2.5 * sizeScale,
      isOpen: true,
      toggleMats: [bulbMat],
    },
    gPlanterG
  );
}
