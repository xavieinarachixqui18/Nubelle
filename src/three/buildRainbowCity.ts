import * as THREE from 'three';
import { AABB } from './schoolMapData';
import type {
  BreakableObject,
  BuildingRuntime,
  FadeOccluder,
  InteractiveObject,
} from './buildSchoolWorld';

export interface RainbowCityBuildDeps {
  group: THREE.Group;
  colliders: AABB[];
  buildings: BuildingRuntime[];
  fadeOccluders: FadeOccluder[];
  getFadeMat: (mat: THREE.Material) => THREE.Material;
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
  registerBreakable: (item: BreakableObject) => void;
  buildDoorWithPivot: (
    id: string,
    label: string,
    wx: number,
    wz: number,
    rotY: number,
    doorWidth?: number,
    doorHeight?: number
  ) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  darkTrimMat: THREE.Material;
  glassMat: THREE.Material;
  chromeMat: THREE.Material;
  ceramicMat: THREE.Material;
  waterMat: THREE.Material;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

function createGarageRainbowTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f5f4f8';
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#d4d0e0';
  ctx.lineWidth = 3;
  for (let y = 54; y < 320; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const stripes = ['#ff7499', '#ffa858', '#ffe464', '#7de08e', '#6bc6ff', '#b584ff'];
  const cx = 256;
  const cy = 320;
  const outerR = 232;
  const bandW = 24;

  stripes.forEach((col, i) => {
    const r = outerR - i * bandW;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI, 0, false);
    ctx.arc(cx, cy, r - bandW, 0, Math.PI, true);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  });

  ctx.strokeStyle = '#24192e';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 312);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

// Local -> World rotated coordinate helpers (Three.js rotation.y = theta)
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

/**
 * Builds the surrounding city around Academia Arcoíris (~1.4x larger scale):
 * - 14 Explorable Rainbow-Cloud Houses (~20.3m wide x 12.6m deep)
 * - Wide 2.6m arched front doorway with hinged pink door & fadeable walls
 * - See-through flower-shaped window & furnished spacious interiors
 */
export function buildRainbowCloudCity(deps: RainbowCityBuildDeps) {
  const {
    group,
    colliders,
    buildings,
    fadeOccluders,
    getFadeMat,
    registerInteractive,
    registerBreakable,
    buildDoorWithPivot,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
    glassMat,
    chromeMat,
    ceramicMat,
    waterMat,
    woodMat,
    maxAnisotropy,
  } = deps;

  // Shared Materials
  const stuccoWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbf9ff, roughness: 0.72, metalness: 0.02 })
  );
  const interiorFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff5fb, roughness: 0.78, metalness: 0.02 })
  );
  const pastelRoofMats = [0xffb8d9, 0xffe49c, 0xa8e6ff, 0xcab8ff, 0xa9f2c2].map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.56, metalness: 0.04 }))
  );
  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd0d6e4, roughness: 0.42, metalness: 0.08 })
  );
  const darkRoadLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffe5f0, roughness: 0.5 })
  );
  const foliageGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4fb35e, roughness: 0.75 })
  );
  const warmDoorGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd19c,
      emissive: 0xffa652,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    })
  );
  const railGreyBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc9d6e8, roughness: 0.45, metalness: 0.15 })
  );

  const garageTex = trackTex(createGarageRainbowTexture(maxAnisotropy));
  const garageMat = trackMat(
    new THREE.MeshStandardMaterial({ map: garageTex, roughness: 0.45 })
  );

  const rainbowStripeHex = [0xff6b93, 0xff9f50, 0xffe055, 0x72db87, 0x5cc2ff, 0xb082ff];
  const rainbowStripeMats = rainbowStripeHex.map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42 }))
  );

  const stepMats = [0xff9dc4, 0x99d9ff, 0xffe373, 0xb8f0aa].map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42 }))
  );

  const flowerBulbMats = [0xff8cc3, 0xffe670, 0x9effae, 0x8ad8ff, 0xd4a6ff].map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.72,
        roughness: 0.25,
      })
    )
  );

  const sofaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffb3d6, roughness: 0.62 })
  );
  const bedBlanketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.65 })
  );
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffe39e, roughness: 0.85 })
  );

  // =========================================================================
  // 1. DOUBLED (2x) CLOUD-WAVE FRONT FACADE GEOMETRY WITH ARCHED DOORWAY + FLOWER WINDOW
  // =========================================================================
  const S = 2.8; // Grand 2x architectural scale relative to Nubelle!
  const doorHalfW = 2.2; // 4.4m wide arched doorway!
  const doorArchBaseY = 4.2;

  const frontWallShape = new THREE.Shape();
  frontWallShape.moveTo(-7.25 * S, 0);
  frontWallShape.lineTo(-doorHalfW, 0);
  frontWallShape.lineTo(-doorHalfW, doorArchBaseY);
  frontWallShape.absarc(0, doorArchBaseY, doorHalfW, Math.PI, 0, true);
  frontWallShape.lineTo(doorHalfW, 0);
  frontWallShape.lineTo(7.25 * S, 0);
  frontWallShape.lineTo(7.25 * S, 2.55 * S);
  frontWallShape.bezierCurveTo(6.85 * S, 3.65 * S, 5.2 * S, 4.32 * S, 3.6 * S, 4.3 * S);
  frontWallShape.bezierCurveTo(2.45 * S, 4.28 * S, 1.85 * S, 3.85 * S, 1.1 * S, 3.88 * S);
  frontWallShape.bezierCurveTo(0.45 * S, 4.3 * S, -0.55 * S, 4.3 * S, -1.25 * S, 3.85 * S);
  frontWallShape.bezierCurveTo(-2.1 * S, 3.85 * S, -2.55 * S, 4.75 * S, -4.15 * S, 4.78 * S);
  frontWallShape.bezierCurveTo(-5.8 * S, 4.8 * S, -7.25 * S, 3.7 * S, -7.25 * S, 2.35 * S);
  frontWallShape.closePath();

  // See-through Circular Flower Window Hole
  const winHole = new THREE.Path();
  winHole.absarc(-4.15 * S, 2.25 * S, 1.08 * S, 0, Math.PI * 2, true);
  frontWallShape.holes.push(winHole);

  const frontFacadeGeo = trackGeo(
    new THREE.ExtrudeGeometry(frontWallShape, {
      depth: 0.72,
      bevelEnabled: false,
      curveSegments: 16,
    })
  );
  frontFacadeGeo.translate(0, 0, -0.72);

  // Rear upper cloud dome
  const upperDomeShape = new THREE.Shape();
  upperDomeShape.moveTo(-2.7 * S, 3.45 * S);
  upperDomeShape.bezierCurveTo(-2.7 * S, 4.8 * S, -1.5 * S, 5.75 * S, 0, 5.75 * S);
  upperDomeShape.bezierCurveTo(1.5 * S, 5.75 * S, 2.7 * S, 4.8 * S, 2.7 * S, 3.45 * S);
  upperDomeShape.lineTo(2.7 * S, 3.1 * S);
  upperDomeShape.lineTo(-2.7 * S, 3.1 * S);
  upperDomeShape.closePath();
  const upperDomeGeo = trackGeo(
    new THREE.ExtrudeGeometry(upperDomeShape, {
      depth: 4.5 * S,
      bevelEnabled: false,
      curveSegments: 14,
    })
  );
  upperDomeGeo.translate(0, 0, -5.2 * S);

  // Sweeping Rainbow Band Ribbons
  const rainbowCurvePts = [
    new THREE.Vector2(-7.15 * S, 3.45 * S),
    new THREE.Vector2(-5.5 * S, 4.35 * S),
    new THREE.Vector2(-4.0 * S, 4.52 * S),
    new THREE.Vector2(-2.1 * S, 3.72 * S),
    new THREE.Vector2(-0.4 * S, 3.58 * S),
    new THREE.Vector2(1.5 * S, 3.82 * S),
    new THREE.Vector2(4.2 * S, 4.02 * S),
    new THREE.Vector2(7.15 * S, 3.05 * S),
  ];
  const rainbowSpline = new THREE.SplineCurve(rainbowCurvePts);
  const sampledPts = rainbowSpline.getPoints(36);

  const buildBandGeo = (yOffset: number, thickness: number, depth: number) => {
    const s = new THREE.Shape();
    sampledPts.forEach((p, idx) => {
      const y = p.y + yOffset;
      if (idx === 0) s.moveTo(p.x, y);
      else s.lineTo(p.x, y);
    });
    for (let i = sampledPts.length - 1; i >= 0; i--) {
      s.lineTo(sampledPts[i].x, sampledPts[i].y + yOffset - thickness);
    }
    s.closePath();
    return trackGeo(
      new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false })
    );
  };

  const rainbowBackingGeo = buildBandGeo(0.28, 2.65, 0.1);
  const rainbowBandGeos = rainbowStripeMats.map((_, idx) =>
    buildBandGeo(0.06 - idx * 0.37, 0.37, 0.15)
  );

  // Shared Scaled Architectural & Interior Geometries
  const flowerFrameDiskGeo = trackGeo(new THREE.CylinderGeometry(1.45, 1.45, 0.28, 16));
  const flowerWindowGlassGeo = trackGeo(new THREE.CircleGeometry(1.08 * S, 24));
  const flowerWindowBackRimGeo = trackGeo(new THREE.RingGeometry(1.06 * S, 1.24 * S, 24));

  const doorRimShape = new THREE.Shape();
  doorRimShape.moveTo(-doorHalfW - 0.24, 0);
  doorRimShape.lineTo(-doorHalfW - 0.24, doorArchBaseY);
  doorRimShape.absarc(0, doorArchBaseY, doorHalfW + 0.24, Math.PI, 0, true);
  doorRimShape.lineTo(doorHalfW + 0.24, 0);
  doorRimShape.lineTo(doorHalfW, 0);
  doorRimShape.lineTo(doorHalfW, doorArchBaseY);
  doorRimShape.absarc(0, doorArchBaseY, doorHalfW, 0, Math.PI, false);
  doorRimShape.lineTo(-doorHalfW, 0);
  doorRimShape.closePath();
  const doorRimGeo = trackGeo(
    new THREE.ExtrudeGeometry(doorRimShape, { depth: 0.82, bevelEnabled: false })
  );
  doorRimGeo.translate(0, 0, -0.74);

  const garageGeo = trackGeo(new THREE.BoxGeometry(4.4 * S, 2.65 * S, 0.22));
  const stepGeos = stepMats.map((_, i) =>
    trackGeo(new THREE.BoxGeometry(5.2 + i * 0.65, 0.08, 0.56))
  );
  const planterBoxGeo = trackGeo(new THREE.BoxGeometry(4.2 * S, 0.95, 1.55));
  const planterRoundGeo = trackGeo(new THREE.CylinderGeometry(1.35, 1.35, 0.95, 18));
  const bushGeo = trackGeo(new THREE.BoxGeometry(3.9 * S, 0.36, 1.25));
  const bushRoundGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.36, 14));
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.68, 6));
  const flowerHeadGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.32, 10, 10));
  const drivewayGeo = trackGeo(new THREE.BoxGeometry(14.5 * S, 0.05, 10.5));
  const balconyRailBarGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.35, 0.14));
  const balconyTopRailGeo = trackGeo(new THREE.BoxGeometry(5.8, 0.18, 0.2));
  const upperWinGeo = trackGeo(new THREE.BoxGeometry(2.6, 2.7, 0.24));
  const ventStarGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 6));
  const decalFlowerGeo = trackGeo(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 12));

  // Spacious 2x interior geometries (rooms ~40.6m x 25.2m x 9.6m tall!)
  const houseW = 14.5 * S; // 40.6m
  const houseD = 9.0 * S;  // 25.2m
  const wallH = 9.6;
  const houseFloorGeo = trackGeo(new THREE.BoxGeometry(houseW - 0.5, 0.14, houseD - 0.3));
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.56, wallH, houseD));
  const backWallGeo = trackGeo(new THREE.BoxGeometry(houseW, wallH, 0.56));
  const sidePlinthGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.28, houseD));
  const backPlinthGeo = trackGeo(new THREE.BoxGeometry(houseW + 0.14, 0.28, 0.68));
  const roofSlabGeo = trackGeo(new THREE.BoxGeometry(houseW + 0.8, 0.62, houseD + 0.9));
  const roofEaveGeo = trackGeo(new THREE.BoxGeometry(houseW + 0.95, 0.2, houseD + 1.05));
  const rugGeo = trackGeo(new THREE.CircleGeometry(3.8, 24));
  const sofaBaseGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.54, 1.15));
  const sofaBackGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.72, 0.26));
  const coffeeTableGeo = trackGeo(new THREE.BoxGeometry(1.85, 0.14, 1.1));
  const tableLegGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.52, 8));
  const vaseGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 0.34, 10));
  const bedFrameGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.5, 3.3));
  const pillowGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.2, 0.6));
  const counterGeo = trackGeo(new THREE.BoxGeometry(1.25, 0.96, 3.2));
  const sinkBasinGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.2, 0.92));
  const spoutBaseGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 8));
  const spoutArmGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.065, 0.065));
  const waterStreamGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 0.36, 8));

  const buildRainbowCloudHouse = (
    houseIdx: number,
    cx: number,
    cz: number,
    rotY: number
  ) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(cx, 0, cz);
    hGroup.rotation.y = rotY;
    const houseRoofMat = pastelRoofMats[houseIdx % pastelRoofMats.length];
    const houseColorHex = houseRoofMat.color.getHex();

    // 1. Floor Slab + Cozy Round Rug
    const floor = new THREE.Mesh(houseFloorGeo, interiorFloorMat);
    floor.position.set(0, 0.04, -houseD / 2);
    floor.receiveShadow = true;
    addDarkEdges(floor);

    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-4.0 * S, 0.1, -5.0 * S);
    hGroup.add(floor, rug);

    // 2. Cloud-Wave Front Facade
    const frontWallMesh = new THREE.Mesh(frontFacadeGeo, stuccoWhiteMat);
    frontWallMesh.castShadow = true;
    frontWallMesh.receiveShadow = true;
    addDarkEdges(frontWallMesh, 30);
    hGroup.add(frontWallMesh);

    const rBack = new THREE.Mesh(rainbowBackingGeo, darkTrimMat);
    rBack.position.z = 0.012;
    hGroup.add(rBack);
    const rainbowBands: THREE.Mesh[] = [];
    rainbowBandGeos.forEach((bGeo, idx) => {
      const band = new THREE.Mesh(bGeo, rainbowStripeMats[idx]);
      band.position.z = 0.025;
      hGroup.add(band);
      rainbowBands.push(band);
    });

    // Flower-Shaped See-Through Window (Glass pane can be punched & shattered!)
    const winCx = -4.15 * S;
    const winCy = 2.25 * S;
    for (let p = 0; p < 7; p++) {
      const a = (p / 7) * Math.PI * 2;
      const lobe = new THREE.Mesh(flowerFrameDiskGeo, stuccoWhiteMat);
      lobe.rotation.x = Math.PI / 2;
      lobe.position.set(winCx + Math.cos(a) * 2.75, winCy + Math.sin(a) * 2.75, 0.05);
      addDarkEdges(lobe, 35);
      hGroup.add(lobe);
    }
    const fWinGlass = new THREE.Mesh(flowerWindowGlassGeo, glassMat);
    fWinGlass.position.set(winCx, winCy, -0.32);
    const fWinBackRim = new THREE.Mesh(flowerWindowBackRimGeo, darkTrimMat);
    fWinBackRim.position.set(winCx, winCy, -0.72);
    hGroup.add(fWinGlass, fWinBackRim);

    const winWorld = toWorldPos(cx, cz, rotY, winCx, 0.6);
    registerBreakable({
      id: `house-${houseIdx}-flower-win`,
      kind: 'window',
      label: `Ventana Flor Casa ${houseIdx}`,
      worldPos: new THREE.Vector3(winWorld.x, 1.5, winWorld.z),
      radius: 4.4,
      hp: 1,
      maxHp: 1,
      broken: false,
      shakeTimer: 0,
      meshes: [fWinGlass],
    });

    // Arched Door Rim + Walkable Rainbow Steps
    const doorRim = new THREE.Mesh(doorRimGeo, darkTrimMat);
    hGroup.add(doorRim);

    stepGeos.forEach((sGeo, idx) => {
      const step = new THREE.Mesh(sGeo, stepMats[idx]);
      step.position.set(0, 0.04 + (3 - idx) * 0.08, 0.45 + idx * 0.56);
      addDarkEdges(step);
      hGroup.add(step);
    });

    // Garage Door Decal
    const garage = new THREE.Mesh(garageGeo, garageMat);
    garage.position.set(4.5 * S, 1.38 * S, 0.06);
    addDarkEdges(garage);
    hGroup.add(garage);

    // Decorative Pastel Flowers & Star Vents
    const bigFlowerG = new THREE.Group();
    bigFlowerG.position.set(-1.3 * S, 4.35 * S, 0.09);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(decalFlowerGeo, flowerBulbMats[0]);
      pet.rotation.x = Math.PI / 2;
      pet.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0);
      addDarkEdges(pet);
      bigFlowerG.add(pet);
    }
    const fCenter = new THREE.Mesh(decalFlowerGeo, flowerBulbMats[1]);
    fCenter.rotation.x = Math.PI / 2;
    fCenter.position.z = 0.06;
    bigFlowerG.add(fCenter);
    hGroup.add(bigFlowerG);

    [2.7 * S, 3.6 * S, 4.5 * S, 5.4 * S].forEach((vx) => {
      const vent = new THREE.Mesh(ventStarGeo, darkTrimMat);
      vent.rotation.x = Math.PI / 2;
      vent.position.set(vx, 3.45 * S, 0.05);
      hGroup.add(vent);
    });

    // 3. Left, Right & Back Interior Walls + Dark Plinths
    const leftWall = new THREE.Mesh(sideWallGeo, stuccoWhiteMat);
    leftWall.position.set(-houseW / 2 + 0.18, wallH / 2, -houseD / 2);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    addDarkEdges(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, stuccoWhiteMat);
    rightWall.position.set(houseW / 2 - 0.18, wallH / 2, -houseD / 2);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    addDarkEdges(rightWall);

    const backWall = new THREE.Mesh(backWallGeo, stuccoWhiteMat);
    backWall.position.set(0, wallH / 2, -houseD + 0.18);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    addDarkEdges(backWall);

    const leftPlinth = new THREE.Mesh(sidePlinthGeo, darkTrimMat);
    leftPlinth.position.set(-houseW / 2 + 0.18, 0.1, -houseD / 2);
    const rightPlinth = new THREE.Mesh(sidePlinthGeo, darkTrimMat);
    rightPlinth.position.set(houseW / 2 - 0.18, 0.1, -houseD / 2);
    const backPlinth = new THREE.Mesh(backPlinthGeo, darkTrimMat);
    backPlinth.position.set(0, 0.1, -houseD + 0.18);
    hGroup.add(leftWall, rightWall, backWall, leftPlinth, rightPlinth, backPlinth);

    // 4. Removable Roof Group
    const roofGroup = new THREE.Group();
    const roofEave = new THREE.Mesh(roofEaveGeo, darkTrimMat);
    roofEave.position.set(0, wallH + 0.02, -houseD / 2);
    const roofSlab = new THREE.Mesh(roofSlabGeo, houseRoofMat);
    roofSlab.position.set(0, wallH + 0.2, -houseD / 2);
    roofSlab.castShadow = true;
    addDarkEdges(roofSlab);

    const upperDome = new THREE.Mesh(upperDomeGeo, stuccoWhiteMat);
    upperDome.castShadow = true;
    addDarkEdges(upperDome, 24);
    const upperWin = new THREE.Mesh(upperWinGeo, warmDoorGlowMat);
    upperWin.position.set(0, 4.45 * S, -0.9);
    addDarkEdges(upperWin);

    const railTop = new THREE.Mesh(balconyTopRailGeo, railGreyBlueMat);
    railTop.position.set(0, 4.28 * S, 0.55);
    addDarkEdges(railTop);
    roofGroup.add(roofEave, roofSlab, upperDome, upperWin, railTop);
    for (let r = -4; r <= 4; r++) {
      const bar = new THREE.Mesh(balconyRailBarGeo, railGreyBlueMat);
      bar.position.set(r * 0.65, 3.98 * S, 0.55);
      addDarkEdges(bar);
      roofGroup.add(bar);
    }

    const ridgeBulbs: [number, number][] = [
      [-6.1 * S, 3.8 * S],
      [-4.9 * S, 4.55 * S],
      [-3.5 * S, 4.65 * S],
      [-2.1 * S, 4.15 * S],
      [-1.0 * S, 5.1 * S],
      [0.0, 5.55 * S],
      [1.05 * S, 5.05 * S],
      [2.3 * S, 4.15 * S],
      [3.9 * S, 4.22 * S],
    ];
    ridgeBulbs.forEach(([bx, by], idx) => {
      const bulb = new THREE.Mesh(bulbGeo, flowerBulbMats[idx % flowerBulbMats.length]);
      bulb.position.set(bx, by, 0.22);
      roofGroup.add(bulb);
    });
    hGroup.add(roofGroup);

    // 5. Front Planters & Driveway Pad (clear of doorway!)
    const leftPlanter = new THREE.Mesh(planterBoxGeo, stuccoWhiteMat);
    leftPlanter.position.set(-4.35 * S, 0.48, 0.92);
    leftPlanter.castShadow = true;
    addDarkEdges(leftPlanter);
    const leftBush = new THREE.Mesh(bushGeo, foliageGreenMat);
    leftBush.position.set(-4.35 * S, 1.0, 0.92);
    hGroup.add(leftPlanter, leftBush);

    const rightPlanter = new THREE.Mesh(planterRoundGeo, stuccoWhiteMat);
    rightPlanter.position.set(2.15 * S, 0.48, 0.92);
    addDarkEdges(rightPlanter);
    const rightBush = new THREE.Mesh(bushRoundGeo, foliageGreenMat);
    rightBush.position.set(2.15 * S, 1.0, 0.92);
    hGroup.add(rightPlanter, rightBush);

    [-5.8 * S, -4.9 * S, -4.15 * S, -3.3 * S, -2.5 * S, 1.95 * S, 2.35 * S].forEach((fx, fi) => {
      const stem = new THREE.Mesh(stemGeo, foliageGreenMat);
      stem.position.set(fx, 1.38, 1.05);
      const blossom = new THREE.Mesh(
        flowerHeadGeo,
        flowerBulbMats[fi % flowerBulbMats.length]
      );
      blossom.rotation.x = Math.PI / 2 - 0.3;
      blossom.position.set(fx, 1.72, 1.12);
      addDarkEdges(blossom);
      hGroup.add(stem, blossom);
    });

    const driveway = new THREE.Mesh(drivewayGeo, drivewayMat);
    driveway.position.set(0, 0.02, 5.25);
    driveway.receiveShadow = true;
    addDarkEdges(driveway);
    hGroup.add(driveway);

    // 6. Grand Interactive & Breakable Front Pink Door (4.4m wide x 6.2m tall!)
    const doorWorld = toWorldPos(cx, cz, rotY, 0, -0.35);
    buildDoorWithPivot(
      `house-${houseIdx}-door`,
      `Puerta Casa ${houseIdx}`,
      doorWorld.x,
      doorWorld.z,
      rotY,
      4.4,
      6.2
    );

    // 7. Spacious Furnished Interior
    // 7a. Living Room Sofa & Coffee Table (Back-Left)
    const sofaG = new THREE.Group();
    sofaG.position.set(-4.2 * S, 0, -6.2 * S);
    const sofaSeat = new THREE.Mesh(sofaBaseGeo, sofaMat);
    sofaSeat.position.y = 0.28;
    addDarkEdges(sofaSeat);
    const sofaBack = new THREE.Mesh(sofaBackGeo, sofaMat);
    sofaBack.position.set(0, 0.68, -0.4);
    addDarkEdges(sofaBack);
    sofaG.add(sofaSeat, sofaBack);
    hGroup.add(sofaG);

    const sofaWorld = toWorldPos(cx, cz, rotY, -4.2 * S, -6.2 * S);
    registerInteractive(
      {
        id: `house-${houseIdx}-sofa`,
        kind: 'bench',
        label: 'Sofá Pastel',
        actionLabel: 'Sentarse en Sofá',
        mesh: sofaG,
        worldPos: new THREE.Vector3(sofaWorld.x, 0.55, sofaWorld.z),
        radius: 2.4,
        seatPos: new THREE.Vector3(sofaWorld.x, 0.54, sofaWorld.z),
        seatYaw: rotY,
      },
      sofaG
    );

    const cTableG = new THREE.Group();
    cTableG.position.set(-4.2 * S, 0, -4.3 * S);
    const cTop = new THREE.Mesh(coffeeTableGeo, woodMat);
    cTop.position.y = 0.5;
    addDarkEdges(cTop);
    cTableG.add(cTop);
    [
      [-0.62, -0.34],
      [0.62, -0.34],
      [-0.62, 0.34],
      [0.62, 0.34],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tableLegGeo, darkTrimMat);
      leg.position.set(lx, 0.25, lz);
      cTableG.add(leg);
    });
    const propG = new THREE.Group();
    propG.position.set(0, 0.88, 0);
    const vase = new THREE.Mesh(vaseGeo, flowerBulbMats[houseIdx % flowerBulbMats.length]);
    vase.position.y = -0.2;
    addDarkEdges(vase);
    propG.add(vase);
    cTableG.add(propG);
    hGroup.add(cTableG);
    colliders.push(toWorldBox(cx, cz, rotY, -4.2 * S - 0.85, -4.2 * S + 0.85, -4.3 * S - 0.5, -4.3 * S + 0.5));
    const tableWorld = toWorldPos(cx, cz, rotY, -4.2 * S, -4.3 * S);
    registerInteractive(
      {
        id: `house-${houseIdx}-table`,
        kind: 'desk',
        label: 'Mesa de Sala',
        actionLabel: 'Ver Mesa',
        mesh: cTableG,
        worldPos: new THREE.Vector3(tableWorld.x, 0.6, tableWorld.z),
        radius: 2.3,
        propGroup: propG,
      },
      cTableG
    );

    // 7b. Cozy Pastel Bed (Back-Right)
    const bedG = new THREE.Group();
    bedG.position.set(4.1 * S, 0, -6.8 * S);
    const bedBase = new THREE.Mesh(bedFrameGeo, bedBlanketMat);
    bedBase.position.y = 0.26;
    addDarkEdges(bedBase);
    const pillow = new THREE.Mesh(pillowGeo, stuccoWhiteMat);
    pillow.position.set(0, 0.54, -1.05);
    addDarkEdges(pillow);
    bedG.add(bedBase, pillow);
    hGroup.add(bedG);

    const bedWorld = toWorldPos(cx, cz, rotY, 4.1 * S, -6.5 * S);
    registerInteractive(
      {
        id: `house-${houseIdx}-bed`,
        kind: 'bench',
        label: 'Cama Arcoíris',
        actionLabel: 'Descansar en Cama',
        mesh: bedG,
        worldPos: new THREE.Vector3(bedWorld.x, 0.5, bedWorld.z),
        radius: 2.5,
        seatPos: new THREE.Vector3(bedWorld.x, 0.48, bedWorld.z),
        seatYaw: rotY,
      },
      bedG
    );

    // 7c. Mini Kitchenette Counter + Interactive Faucet (Right Wall)
    const kitG = new THREE.Group();
    kitG.position.set(houseW / 2 - 0.95, 0, -3.5 * S);
    const counter = new THREE.Mesh(counterGeo, stuccoWhiteMat);
    counter.position.y = 0.46;
    addDarkEdges(counter);
    const basin = new THREE.Mesh(sinkBasinGeo, ceramicMat);
    basin.position.set(0, 0.96, 0);
    addDarkEdges(basin);
    const spoutB = new THREE.Mesh(spoutBaseGeo, chromeMat);
    spoutB.position.set(0.24, 1.12, 0);
    const spoutA = new THREE.Mesh(spoutArmGeo, chromeMat);
    spoutA.position.set(0.12, 1.22, 0);
    const waterStream = new THREE.Mesh(waterStreamGeo, waterMat);
    waterStream.position.set(0.02, 1.04, 0);
    waterStream.visible = false;
    kitG.add(counter, basin, spoutB, spoutA, waterStream);
    hGroup.add(kitG);
    colliders.push(
      toWorldBox(cx, cz, rotY, houseW / 2 - 1.55, houseW / 2 - 0.35, -3.5 * S - 1.45, -3.5 * S + 1.45)
    );
    const kitWorld = toWorldPos(cx, cz, rotY, houseW / 2 - 0.95, -3.5 * S);
    registerInteractive(
      {
        id: `house-${houseIdx}-faucet`,
        kind: 'faucet',
        label: 'Grifo de Cocina',
        actionLabel: 'Abrir Grifo',
        mesh: kitG,
        worldPos: new THREE.Vector3(kitWorld.x, 1.05, kitWorld.z),
        radius: 2.5,
        isOpen: false,
        waterMesh: waterStream,
      },
      kitG
    );

    group.add(hGroup);

    // 8. Wall Colliders & FadeOccluders
    const addHouseWallColliderAndFade = (
      minLx: number,
      maxLx: number,
      minLz: number,
      maxLz: number,
      minY: number,
      maxY: number,
      meshes: THREE.Mesh[]
    ) => {
      const box = toWorldBox(cx, cz, rotY, minLx, maxLx, minLz, maxLz);
      colliders.push(box);
      const entries: FadeOccluder['entries'] = [];
      meshes.forEach((m) => {
        const solidMat = m.material as THREE.Material;
        entries.push({ target: m, solidMat, fadeMat: getFadeMat(solidMat) });
        m.children.forEach((child) => {
          if ((child as THREE.LineSegments).isLineSegments) {
            const line = child as THREE.LineSegments;
            const lineSolid = line.material as THREE.Material;
            entries.push({
              target: line,
              solidMat: lineSolid,
              fadeMat: getFadeMat(lineSolid),
            });
          }
        });
      });
      fadeOccluders.push({
        ...box,
        minY,
        maxY,
        entries,
      });
    };

    // Front wall split around wide 4.4m doorway (-2.2..+2.2)
    addHouseWallColliderAndFade(-houseW / 2, -doorHalfW, -0.75, 0.1, 0, 13.5, [
      frontWallMesh,
      rBack,
      ...rainbowBands,
      garage,
    ]);
    addHouseWallColliderAndFade(doorHalfW, houseW / 2, -0.75, 0.1, 0, 13.5, [
      frontWallMesh,
      rBack,
      ...rainbowBands,
      garage,
    ]);
    addHouseWallColliderAndFade(-houseW / 2, -houseW / 2 + 0.65, -houseD, 0, 0, wallH, [
      leftWall,
      leftPlinth,
    ]);
    addHouseWallColliderAndFade(houseW / 2 - 0.65, houseW / 2, -houseD, 0, 0, wallH, [
      rightWall,
      rightPlinth,
    ]);
    addHouseWallColliderAndFade(-houseW / 2, houseW / 2, -houseD, -houseD + 0.65, 0, wallH, [
      backWall,
      backPlinth,
    ]);
    // Front planters colliders (well clear of central doorway zone!)
    colliders.push(
      toWorldBox(cx, cz, rotY, -4.35 * S - 5.9, -4.35 * S + 5.9, 0.05, 1.8)
    );
    colliders.push(
      toWorldBox(cx, cz, rotY, 2.15 * S - 1.4, 2.15 * S + 1.4, 0.05, 2.2)
    );

    buildings.push({
      spec: {
        id: `casa-arcoiris-${houseIdx}`,
        name: `Casa Arcoíris ${houseIdx}`,
        kind: 'house',
        cx,
        cz,
        width: houseW,
        depth: houseD,
        height: wallH,
        wallColor: 0xfbf9ff,
        roofColor: houseColorHex,
        doorSide: 'south',
      },
      roofGroup,
      interiorBounds: toWorldBox(cx, cz, rotY, -houseW / 2 + 0.65, houseW / 2 - 0.65, -houseD + 0.65, -0.8),
    });
  };

  // =========================================================================
  // 2. EXPANDED CITY ROAD STRIPS, LANE DASHES & 14 EXPLORABLE HOUSES (~2x)
  // =========================================================================
  const citySidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9e0ee, roughness: 0.78 })
  );
  const asphaltEastMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4459, roughness: 0.88 })
  );

  const eastRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(26, 420)),
    asphaltEastMat
  );
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(121, -0.02, 0);
  eastRoad.receiveShadow = true;
  group.add(eastRoad);

  const dashGeo = trackGeo(new THREE.PlaneGeometry(5.2, 0.52));
  const dashesNS: [number, number, number][] = [];
  for (let x = -144; x <= 144; x += 14) {
    dashesNS.push([x, -99, 0], [x, 99, 0]);
  }
  for (let z = -120; z <= 120; z += 14) {
    dashesNS.push([-121, z, Math.PI / 2], [121, z, Math.PI / 2]);
  }
  const dashInst = new THREE.InstancedMesh(dashGeo, darkRoadLineMat, dashesNS.length);
  const dummy = new THREE.Object3D();
  dashesNS.forEach(([dx, dz, rot], idx) => {
    dummy.position.set(dx, -0.008, dz);
    dummy.rotation.set(-Math.PI / 2, 0, rot);
    dummy.updateMatrix();
    dashInst.setMatrixAt(idx, dummy.matrix);
  });
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  group.add(dashInst);

  const outerWalkSpecs: [number, number, number, number][] = [
    [0, -115.6, 292, 7.2],
    [0, 115.6, 292, 7.2],
    [-137.6, 0, 7.2, 228],
    [137.6, 0, 7.2, 228],
  ];
  outerWalkSpecs.forEach(([sx, sz, sw, sd]) => {
    const swMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(sw, sd)),
      citySidewalkMat
    );
    swMesh.rotation.x = -Math.PI / 2;
    swMesh.position.set(sx, -0.006, sz);
    swMesh.receiveShadow = true;
    addDarkEdges(swMesh);
    group.add(swMesh);
  });

  let houseNumber = 1;
  // North Row along Av. del Sol
  [-90, -30, 30, 90].forEach((hx) => buildRainbowCloudHouse(houseNumber++, hx, -129, 0));
  // South Row along Diamante
  [-90, -30, 30, 90].forEach((hx) => buildRainbowCloudHouse(houseNumber++, hx, 129, Math.PI));
  // West Row along Vía Láctea
  [-60, 0, 60].forEach((hz) => buildRainbowCloudHouse(houseNumber++, -151, hz, Math.PI / 2));
  // East Row across East Avenue
  [-60, 0, 60].forEach((hz) => buildRainbowCloudHouse(houseNumber++, 151, hz, -Math.PI / 2));
}
