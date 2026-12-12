import * as THREE from 'three';
import { AABB } from './schoolMapData';
import type { BuildingRuntime, FadeOccluder, InteractiveObject } from './buildSchoolWorld';

export interface RainbowCityBuildDeps {
  group: THREE.Group;
  colliders: AABB[];
  buildings: BuildingRuntime[];
  fadeOccluders: FadeOccluder[];
  getFadeMat: (mat: THREE.Material) => THREE.Material;
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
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

  ctx.strokeStyle = '#221730';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function toWorldPos(
  cx: number,
  cz: number,
  rotY: number,
  lx: number,
  lz: number
): { x: number; z: number } {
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
  const p1 = toWorldPos(cx, cz, rotY, minLx, minLz);
  const p2 = toWorldPos(cx, cz, rotY, maxLx, maxLz);
  return {
    minX: Math.min(p1.x, p2.x),
    maxX: Math.max(p1.x, p2.x),
    minZ: Math.min(p1.z, p2.z),
    maxZ: Math.max(p1.z, p2.z),
  };
}

export function buildRainbowCloudCity(deps: RainbowCityBuildDeps) {
  const {
    group,
    colliders,
    buildings,
    fadeOccluders,
    getFadeMat,
    registerInteractive,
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

  // Shared House Materials
  const stuccoWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbf9ff, roughness: 0.72, metalness: 0.02 })
  );
  const houseFloorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff6ec, roughness: 0.78, metalness: 0.02 })
  );
  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc5ccd9, roughness: 0.55, metalness: 0.06 })
  );
  const darkRoadLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8fc, roughness: 0.7 })
  );
  const warmDoorGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd7b0,
      emissive: 0xffb370,
      emissiveIntensity: 0.42,
      roughness: 0.45,
    })
  );
  const sofaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffb8d9, roughness: 0.62 })
  );
  const bedBlanketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xbde0ff, roughness: 0.68 })
  );
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffe6f2, roughness: 0.82 })
  );
  const railGreyBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8d9eb8, roughness: 0.45, metalness: 0.18 })
  );
  const foliageGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5ca864, roughness: 0.85 })
  );

  const garageTex = trackTex(createGarageRainbowTexture(maxAnisotropy));
  const garageMat = trackMat(
    new THREE.MeshStandardMaterial({ map: garageTex, roughness: 0.55, metalness: 0.05 })
  );

  const rainbowStripeMats = [
    0xff7499,
    0xffa858,
    0xffe464,
    0x7de08e,
    0x6bc6ff,
    0xb584ff,
  ].map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.48, metalness: 0.02 }))
  );

  const stepMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xff94c2, roughness: 0.5 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x8cc9ff, roughness: 0.5 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x99e8a8, roughness: 0.5 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffe478, roughness: 0.5 })),
  ];

  const flowerBulbMats = [0xff85b8, 0xffe66d, 0x8ce8ff, 0xa8f0a4, 0xd19eff].map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      })
    )
  );

  // =========================================================================
  // 1. SHARED CLOUD-WAVE FRONT FACADE (Hollow Doorway + See-Through Flower Window)
  // =========================================================================
  const frontWallShape = new THREE.Shape();
  frontWallShape.moveTo(-7.25, 0);
  frontWallShape.lineTo(-7.25, 2.8);
  frontWallShape.bezierCurveTo(-7.25, 4.4, -5.6, 5.2, -4.1, 5.2);
  frontWallShape.bezierCurveTo(-2.9, 5.2, -2.3, 4.45, -1.6, 4.5);
  frontWallShape.bezierCurveTo(-1.1, 5.7, -0.55, 6.25, 0, 6.25);
  frontWallShape.bezierCurveTo(0.75, 6.25, 1.3, 5.55, 1.8, 4.45);
  frontWallShape.bezierCurveTo(2.7, 4.1, 3.8, 4.75, 5.2, 4.7);
  frontWallShape.bezierCurveTo(6.4, 4.65, 7.25, 4.0, 7.25, 2.9);
  frontWallShape.lineTo(7.25, 0);
  // Carve arched entryway directly into bottom contour (0.94 half-width -> 1.88m door gap)
  frontWallShape.lineTo(0.94, 0);
  frontWallShape.lineTo(0.94, 1.9);
  frontWallShape.absarc(0, 1.9, 0.94, 0, Math.PI, false);
  frontWallShape.lineTo(-0.94, 0);
  frontWallShape.closePath();

  // Carve see-through circular flower window hole on the left
  const winHole = new THREE.Path();
  winHole.absarc(-4.15, 2.45, 1.05, 0, Math.PI * 2, true);
  frontWallShape.holes.push(winHole);

  const frontFacadeGeo = trackGeo(
    new THREE.ExtrudeGeometry(frontWallShape, {
      depth: 0.38,
      bevelEnabled: false,
      curveSegments: 16,
    })
  );
  frontFacadeGeo.translate(0, 0, -0.38);

  // Rear upper cloud dome (sits inside roofGroup so it disappears when you enter!)
  const upperDomeShape = new THREE.Shape();
  upperDomeShape.moveTo(-2.7, 3.8);
  upperDomeShape.bezierCurveTo(-2.7, 5.4, -1.5, 6.45, 0, 6.45);
  upperDomeShape.bezierCurveTo(1.5, 6.45, 2.7, 5.4, 2.7, 3.8);
  upperDomeShape.lineTo(2.7, 3.4);
  upperDomeShape.lineTo(-2.7, 3.4);
  upperDomeShape.closePath();
  const upperDomeGeo = trackGeo(
    new THREE.ExtrudeGeometry(upperDomeShape, {
      depth: 4.5,
      bevelEnabled: false,
      curveSegments: 14,
    })
  );
  upperDomeGeo.translate(0, 0, -5.2);

  // Sweeping Rainbow Band Ribbons across the front facade (above window & doorway)
  const rainbowCurvePts = [
    new THREE.Vector2(-7.15, 3.45),
    new THREE.Vector2(-5.5, 4.35),
    new THREE.Vector2(-4.0, 4.52),
    new THREE.Vector2(-2.1, 3.72),
    new THREE.Vector2(-0.4, 3.52),
    new THREE.Vector2(1.5, 3.82),
    new THREE.Vector2(4.2, 4.02),
    new THREE.Vector2(7.15, 3.05),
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

  const rainbowBackingGeo = buildBandGeo(0.1, 1.06, 0.05);
  const rainbowBandGeos = rainbowStripeMats.map((_, idx) =>
    buildBandGeo(0.02 - idx * 0.145, 0.145, 0.075)
  );

  // Shared Architectural & Interior Geometries
  const flowerFrameDiskGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 16));
  const flowerWindowGlassGeo = trackGeo(new THREE.CircleGeometry(1.08, 24));
  const flowerWindowBackRimGeo = trackGeo(new THREE.RingGeometry(1.06, 1.24, 24));

  const doorRimShape = new THREE.Shape();
  doorRimShape.moveTo(-1.06, 0);
  doorRimShape.lineTo(-1.06, 1.9);
  doorRimShape.absarc(0, 1.9, 1.06, Math.PI, 0, true);
  doorRimShape.lineTo(1.06, 0);
  doorRimShape.lineTo(0.92, 0);
  doorRimShape.lineTo(0.92, 1.9);
  doorRimShape.absarc(0, 1.9, 0.92, 0, Math.PI, false);
  doorRimShape.lineTo(-0.92, 0);
  doorRimShape.closePath();
  const doorRimGeo = trackGeo(
    new THREE.ExtrudeGeometry(doorRimShape, { depth: 0.44, bevelEnabled: false })
  );
  doorRimGeo.translate(0, 0, -0.4);

  const garageGeo = trackGeo(new THREE.BoxGeometry(4.4, 2.65, 0.14));
  const stepGeos = stepMats.map((_, i) =>
    trackGeo(new THREE.BoxGeometry(2.4 + i * 0.34, 0.06, 0.32))
  );
  const planterBoxGeo = trackGeo(new THREE.BoxGeometry(4.2, 0.62, 0.9));
  const planterRoundGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.62, 18));
  const bushGeo = trackGeo(new THREE.BoxGeometry(3.9, 0.24, 0.7));
  const bushRoundGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 0.24, 14));
  const stemGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 6));
  const flowerHeadGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 8));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.14, 10, 10));
  const drivewayGeo = trackGeo(new THREE.BoxGeometry(14.5, 0.04, 4.75));
  const balconyRailBarGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.62, 0.07));
  const balconyTopRailGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.09, 0.1));
  const upperWinGeo = trackGeo(new THREE.BoxGeometry(1.1, 1.15, 0.14));
  const ventStarGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 6));
  const decalFlowerGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 12));

  // Shared house interior geometries
  const houseFloorGeo = trackGeo(new THREE.BoxGeometry(14.2, 0.1, 8.8));
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.34, 3.85, 9.0));
  const backWallGeo = trackGeo(new THREE.BoxGeometry(14.5, 3.85, 0.34));
  const sidePlinthGeo = trackGeo(new THREE.BoxGeometry(0.4, 0.18, 9.0));
  const backPlinthGeo = trackGeo(new THREE.BoxGeometry(14.56, 0.18, 0.4));
  const roofSlabGeo = trackGeo(new THREE.BoxGeometry(14.8, 0.36, 9.4));
  const roofEaveGeo = trackGeo(new THREE.BoxGeometry(14.88, 0.1, 9.48));
  const rugGeo = trackGeo(new THREE.CircleGeometry(1.7, 24));
  const sofaBaseGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.48, 0.9));
  const sofaBackGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.6, 0.22));
  const coffeeTableGeo = trackGeo(new THREE.BoxGeometry(1.3, 0.1, 0.8));
  const tableLegGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.46, 8));
  const vaseGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 10));
  const bedFrameGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.42, 2.5));
  const pillowGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.16, 0.45));
  const counterGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.88, 2.2));
  const sinkBasinGeo = trackGeo(new THREE.BoxGeometry(0.6, 0.16, 0.72));
  const spoutBaseGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 8));
  const spoutArmGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.05, 0.05));
  const waterStreamGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 8));

  // Helper to construct one Explorable Rainbow-Cloud City House at (cx, cz) rotated by rotY
  const buildRainbowCloudHouse = (
    houseIdx: number,
    cx: number,
    cz: number,
    rotY: number
  ) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(cx, 0, cz);
    hGroup.rotation.y = rotY;

    const houseColorHex = [0xffc6de, 0xbde2ff, 0xffe39e, 0xc9f2c7, 0xdec7ff][
      houseIdx % 5
    ];
    const houseRoofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: houseColorHex, roughness: 0.55 })
    );

    // 1. Floor Slab
    const floorMesh = new THREE.Mesh(houseFloorGeo, houseFloorMat);
    floorMesh.position.set(0, 0.04, -4.5);
    floorMesh.receiveShadow = true;
    addDarkEdges(floorMesh);
    hGroup.add(floorMesh);

    const rug = new THREE.Mesh(rugGeo, rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-4.0, 0.095, -4.4);
    addDarkEdges(rug);
    hGroup.add(rug);

    // 2. Front Cloud-Wave Wall (with arched doorway & see-through flower window)
    const frontWallMesh = new THREE.Mesh(frontFacadeGeo, stuccoWhiteMat);
    frontWallMesh.castShadow = true;
    frontWallMesh.receiveShadow = true;
    addDarkEdges(frontWallMesh, 22);
    hGroup.add(frontWallMesh);

    // Translucent glass inside the flower window so you can see inside & outside!
    const winX = -4.15;
    const winY = 2.45;
    const winGlass = new THREE.Mesh(flowerWindowGlassGeo, glassMat);
    winGlass.position.set(winX, winY, -0.18);
    hGroup.add(winGlass);

    const winInnerRim = new THREE.Mesh(flowerWindowBackRimGeo, darkTrimMat);
    winInnerRim.position.set(winX, winY, 0.02);
    hGroup.add(winInnerRim);

    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(flowerFrameDiskGeo, stuccoWhiteMat);
      petal.rotation.x = Math.PI / 2;
      petal.position.set(winX + Math.cos(a) * 1.15, winY + Math.sin(a) * 1.15, 0.03);
      addDarkEdges(petal, 24);
      hGroup.add(petal);
    }

    // Sweeping Rainbow Band on Front Wall
    const rBack = new THREE.Mesh(rainbowBackingGeo, darkTrimMat);
    rBack.position.z = 0.005;
    hGroup.add(rBack);
    const rainbowBands: THREE.Mesh[] = [];
    rainbowBandGeos.forEach((bGeo, idx) => {
      const band = new THREE.Mesh(bGeo, rainbowStripeMats[idx]);
      band.position.z = 0.025;
      hGroup.add(band);
      rainbowBands.push(band);
    });

    // Door Arch Trim + Walkable Low Rainbow Steps
    const doorRim = new THREE.Mesh(doorRimGeo, darkTrimMat);
    hGroup.add(doorRim);
    stepGeos.forEach((sGeo, i) => {
      const step = new THREE.Mesh(sGeo, stepMats[stepMats.length - 1 - i]);
      step.position.set(0, 0.21 - i * 0.055, 0.16 + i * 0.3);
      step.receiveShadow = true;
      addDarkEdges(step);
      hGroup.add(step);
    });

    // Garage Door Visual on Right Exterior
    const garage = new THREE.Mesh(garageGeo, garageMat);
    garage.position.set(4.25, 1.38, 0.02);
    addDarkEdges(garage);
    hGroup.add(garage);

    [3.2, 4.25, 5.3].forEach((vx, vi) => {
      const vent = new THREE.Mesh(
        ventStarGeo,
        flowerBulbMats[(vi + 1) % flowerBulbMats.length]
      );
      vent.rotation.x = Math.PI / 2;
      vent.position.set(vx, 3.8, 0.04);
      addDarkEdges(vent);
      hGroup.add(vent);
    });

    // Pink Flower Decals on Facade
    [
      { x: -0.95, y: 4.35, s: 0.95, c: 0 },
      { x: 1.55, y: 2.65, s: 0.65, c: 4 },
    ].forEach((fd) => {
      const fCenter = new THREE.Mesh(decalFlowerGeo, flowerBulbMats[1]);
      fCenter.rotation.x = Math.PI / 2;
      fCenter.scale.setScalar(fd.s * 0.6);
      fCenter.position.set(fd.x, fd.y, 0.05);
      hGroup.add(fCenter);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        const fPetal = new THREE.Mesh(decalFlowerGeo, flowerBulbMats[fd.c]);
        fPetal.rotation.x = Math.PI / 2;
        fPetal.scale.setScalar(fd.s * 0.65);
        fPetal.position.set(
          fd.x + Math.cos(a) * 0.24 * fd.s,
          fd.y + Math.sin(a) * 0.24 * fd.s,
          0.03
        );
        hGroup.add(fPetal);
      }
    });

    // 3. Left, Right & Back Perimeter Walls + Dark Plinths
    const leftWall = new THREE.Mesh(sideWallGeo, stuccoWhiteMat);
    leftWall.position.set(-7.08, 1.925, -4.5);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    addDarkEdges(leftWall);
    const leftPlinth = new THREE.Mesh(sidePlinthGeo, darkTrimMat);
    leftPlinth.position.set(-7.08, 0.09, -4.5);

    const rightWall = new THREE.Mesh(sideWallGeo, stuccoWhiteMat);
    rightWall.position.set(7.08, 1.925, -4.5);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    addDarkEdges(rightWall);
    const rightPlinth = new THREE.Mesh(sidePlinthGeo, darkTrimMat);
    rightPlinth.position.set(7.08, 0.09, -4.5);

    const backWall = new THREE.Mesh(backWallGeo, stuccoWhiteMat);
    backWall.position.set(0, 1.925, -8.83);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    addDarkEdges(backWall);
    const backPlinth = new THREE.Mesh(backPlinthGeo, darkTrimMat);
    backPlinth.position.set(0, 0.09, -8.83);

    hGroup.add(leftWall, leftPlinth, rightWall, rightPlinth, backWall, backPlinth);

    // 4. Removable Roof Group (Hides automatically when Nubelle walks inside!)
    const roofGroup = new THREE.Group();
    const roofEave = new THREE.Mesh(roofEaveGeo, darkTrimMat);
    roofEave.position.set(0, 3.86, -4.5);
    const roofSlab = new THREE.Mesh(roofSlabGeo, houseRoofMat);
    roofSlab.position.set(0, 4.02, -4.5);
    roofSlab.castShadow = true;
    addDarkEdges(roofSlab);

    const upperDome = new THREE.Mesh(upperDomeGeo, stuccoWhiteMat);
    upperDome.castShadow = true;
    addDarkEdges(upperDome, 24);
    const upperWin = new THREE.Mesh(upperWinGeo, warmDoorGlowMat);
    upperWin.position.set(0, 4.95, -0.4);
    addDarkEdges(upperWin);

    const railTop = new THREE.Mesh(balconyTopRailGeo, railGreyBlueMat);
    railTop.position.set(0, 4.82, 0.25);
    addDarkEdges(railTop);
    roofGroup.add(roofEave, roofSlab, upperDome, upperWin, railTop);
    for (let r = -4; r <= 4; r++) {
      const bar = new THREE.Mesh(balconyRailBarGeo, railGreyBlueMat);
      bar.position.set(r * 0.25, 4.5, 0.25);
      addDarkEdges(bar);
      roofGroup.add(bar);
    }

    const ridgeBulbs: [number, number][] = [
      [-6.1, 4.25],
      [-4.9, 5.05],
      [-3.5, 5.15],
      [-2.1, 4.65],
      [-1.0, 5.75],
      [0.0, 6.22],
      [1.05, 5.7],
      [2.3, 4.65],
      [3.9, 4.72],
    ];
    ridgeBulbs.forEach(([bx, by], idx) => {
      const bulb = new THREE.Mesh(bulbGeo, flowerBulbMats[idx % flowerBulbMats.length]);
      bulb.position.set(bx, by, 0.08);
      roofGroup.add(bulb);
    });
    hGroup.add(roofGroup);

    // 5. Front Planters & Driveway Pad (kept clear of doorway center x = -1.3..+1.3!)
    const leftPlanter = new THREE.Mesh(planterBoxGeo, stuccoWhiteMat);
    leftPlanter.position.set(-4.15, 0.31, 0.45);
    leftPlanter.castShadow = true;
    addDarkEdges(leftPlanter);
    const leftBush = new THREE.Mesh(bushGeo, foliageGreenMat);
    leftBush.position.set(-4.15, 0.65, 0.45);
    hGroup.add(leftPlanter, leftBush);

    const rightPlanter = new THREE.Mesh(planterRoundGeo, stuccoWhiteMat);
    rightPlanter.position.set(1.9, 0.31, 0.45);
    addDarkEdges(rightPlanter);
    const rightBush = new THREE.Mesh(bushRoundGeo, foliageGreenMat);
    rightBush.position.set(1.9, 0.65, 0.45);
    hGroup.add(rightPlanter, rightBush);

    [-5.8, -4.9, -4.15, -3.3, -2.5, 1.75, 2.05].forEach((fx, fi) => {
      const stem = new THREE.Mesh(stemGeo, foliageGreenMat);
      stem.position.set(fx, 0.88, 0.55);
      const blossom = new THREE.Mesh(
        flowerHeadGeo,
        flowerBulbMats[fi % flowerBulbMats.length]
      );
      blossom.rotation.x = Math.PI / 2 - 0.3;
      blossom.position.set(fx, 1.08, 0.58);
      addDarkEdges(blossom);
      hGroup.add(stem, blossom);
    });

    const driveway = new THREE.Mesh(drivewayGeo, drivewayMat);
    driveway.position.set(0, 0.02, 2.38);
    driveway.receiveShadow = true;
    addDarkEdges(driveway);
    hGroup.add(driveway);

    // 6. Interactive Front Pink Door (with Hinge & Collider!)
    const doorWorld = toWorldPos(cx, cz, rotY, 0, -0.18);
    buildDoorWithPivot(
      `house-${houseIdx}-door`,
      `Puerta Casa ${houseIdx}`,
      doorWorld.x,
      doorWorld.z,
      rotY,
      1.84,
      2.65
    );

    // 7. Furnished Interior inside Every House!
    // 7a. Living Room Sofa (interactive to sit!) & Coffee Table
    const sofaG = new THREE.Group();
    sofaG.position.set(-4.1, 0, -5.8);
    const sofaSeat = new THREE.Mesh(sofaBaseGeo, sofaMat);
    sofaSeat.position.y = 0.28;
    addDarkEdges(sofaSeat);
    const sofaBack = new THREE.Mesh(sofaBackGeo, sofaMat);
    sofaBack.position.set(0, 0.66, -0.34);
    addDarkEdges(sofaBack);
    sofaG.add(sofaSeat, sofaBack);
    hGroup.add(sofaG);

    const sofaWorld = toWorldPos(cx, cz, rotY, -4.1, -5.8);
    registerInteractive(
      {
        id: `house-${houseIdx}-sofa`,
        kind: 'bench',
        label: 'Sofá Pastel',
        actionLabel: 'Sentarse en Sofá',
        mesh: sofaG,
        worldPos: new THREE.Vector3(sofaWorld.x, 0.55, sofaWorld.z),
        radius: 2.1,
        seatPos: new THREE.Vector3(sofaWorld.x, 0.54, sofaWorld.z),
        seatYaw: rotY,
      },
      sofaG
    );

    const cTableG = new THREE.Group();
    cTableG.position.set(-4.1, 0, -4.2);
    const cTop = new THREE.Mesh(coffeeTableGeo, woodMat);
    cTop.position.y = 0.48;
    addDarkEdges(cTop);
    cTableG.add(cTop);
    [
      [-0.52, -0.28],
      [0.52, -0.28],
      [-0.52, 0.28],
      [0.52, 0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tableLegGeo, darkTrimMat);
      leg.position.set(lx, 0.24, lz);
      cTableG.add(leg);
    });
    const propG = new THREE.Group();
    propG.position.set(0, 0.88, 0);
    const vase = new THREE.Mesh(vaseGeo, flowerBulbMats[houseIdx % flowerBulbMats.length]);
    vase.position.y = -0.22;
    addDarkEdges(vase);
    propG.add(vase);
    cTableG.add(propG);
    hGroup.add(cTableG);
    colliders.push(toWorldBox(cx, cz, rotY, -4.75, -3.45, -4.6, -3.8));
    const tableWorld = toWorldPos(cx, cz, rotY, -4.1, -4.2);
    registerInteractive(
      {
        id: `house-${houseIdx}-table`,
        kind: 'desk',
        label: 'Mesa de Sala',
        actionLabel: 'Ver Mesa',
        mesh: cTableG,
        worldPos: new THREE.Vector3(tableWorld.x, 0.6, tableWorld.z),
        radius: 2.0,
        propGroup: propG,
      },
      cTableG
    );

    // 7b. Cozy Pastel Bed (Back-Right) - interactive to sit/rest!
    const bedG = new THREE.Group();
    bedG.position.set(4.1, 0, -6.7);
    const bedBase = new THREE.Mesh(bedFrameGeo, bedBlanketMat);
    bedBase.position.y = 0.25;
    addDarkEdges(bedBase);
    const pillow = new THREE.Mesh(pillowGeo, stuccoWhiteMat);
    pillow.position.set(0, 0.52, -0.85);
    addDarkEdges(pillow);
    bedG.add(bedBase, pillow);
    hGroup.add(bedG);

    const bedWorld = toWorldPos(cx, cz, rotY, 4.1, -6.5);
    registerInteractive(
      {
        id: `house-${houseIdx}-bed`,
        kind: 'bench',
        label: 'Cama Arcoíris',
        actionLabel: 'Descansar en Cama',
        mesh: bedG,
        worldPos: new THREE.Vector3(bedWorld.x, 0.5, bedWorld.z),
        radius: 2.2,
        seatPos: new THREE.Vector3(bedWorld.x, 0.48, bedWorld.z),
        seatYaw: rotY,
      },
      bedG
    );

    // 7c. Mini Kitchenette Counter + Interactive Faucet (Right Wall)
    const kitG = new THREE.Group();
    kitG.position.set(6.1, 0, -3.3);
    const counter = new THREE.Mesh(counterGeo, stuccoWhiteMat);
    counter.position.y = 0.44;
    addDarkEdges(counter);
    const basin = new THREE.Mesh(sinkBasinGeo, ceramicMat);
    basin.position.set(0, 0.92, 0);
    addDarkEdges(basin);
    const spoutB = new THREE.Mesh(spoutBaseGeo, chromeMat);
    spoutB.position.set(0.2, 1.06, 0);
    const spoutA = new THREE.Mesh(spoutArmGeo, chromeMat);
    spoutA.position.set(0.1, 1.15, 0);
    const waterStream = new THREE.Mesh(waterStreamGeo, waterMat);
    waterStream.position.set(0.02, 0.99, 0);
    waterStream.visible = false;
    kitG.add(counter, basin, spoutB, spoutA, waterStream);
    hGroup.add(kitG);
    colliders.push(toWorldBox(cx, cz, rotY, 5.55, 6.65, -4.45, -2.15));
    const kitWorld = toWorldPos(cx, cz, rotY, 6.1, -3.3);
    registerInteractive(
      {
        id: `house-${houseIdx}-faucet`,
        kind: 'faucet',
        label: 'Grifo de Cocina',
        actionLabel: 'Abrir Grifo',
        mesh: kitG,
        worldPos: new THREE.Vector3(kitWorld.x, 1.0, kitWorld.z),
        radius: 2.2,
        isOpen: false,
        waterMesh: waterStream,
      },
      kitG
    );

    group.add(hGroup);

    // 8. Wall Colliders & FadeOccluders (so walls behind Nubelle turn transparent!)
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

    // Front wall split around doorway (-0.94..+0.94) + full front facade fade
    addHouseWallColliderAndFade(-7.25, -0.94, -0.4, 0.05, 0, 5.4, [
      frontWallMesh,
      rBack,
      ...rainbowBands,
      garage,
    ]);
    addHouseWallColliderAndFade(0.94, 7.25, -0.4, 0.05, 0, 5.4, [
      frontWallMesh,
      rBack,
      ...rainbowBands,
      garage,
    ]);
    addHouseWallColliderAndFade(-7.25, -6.9, -9.0, 0, 0, 3.85, [leftWall, leftPlinth]);
    addHouseWallColliderAndFade(6.9, 7.25, -9.0, 0, 0, 3.85, [rightWall, rightPlinth]);
    addHouseWallColliderAndFade(-7.25, 7.25, -9.0, -8.65, 0, 3.85, [backWall, backPlinth]);
    // Front planters colliders
    colliders.push(toWorldBox(cx, cz, rotY, -6.25, -2.05, -0.05, 0.92));
    colliders.push(toWorldBox(cx, cz, rotY, 1.25, 2.55, -0.18, 1.1));

    // Register house in buildings so entering hides its roof & updates the zone title!
    buildings.push({
      spec: {
        id: `casa-arcoiris-${houseIdx}`,
        name: `Casa Arcoíris ${houseIdx}`,
        kind: 'house',
        cx,
        cz,
        width: 14.5,
        depth: 9.0,
        height: 4.0,
        wallColor: 0xfbf9ff,
        roofColor: houseColorHex,
        doorSide: 'south',
      },
      roofGroup,
      interiorBounds: toWorldBox(cx, cz, rotY, -6.9, 6.9, -8.65, -0.35),
    });
  };

  // =========================================================================
  // 2. SURROUNDING CITY ROAD STRIPS, LANE DASHES & 14 EXPLORABLE HOUSES
  // =========================================================================
  const citySidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9e0ee, roughness: 0.78 })
  );
  const asphaltEastMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4459, roughness: 0.88 })
  );

  const eastRoad = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11, 160)),
    asphaltEastMat
  );
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(43.5, -0.02, 0);
  eastRoad.receiveShadow = true;
  group.add(eastRoad);

  const dashGeo = trackGeo(new THREE.PlaneGeometry(2.4, 0.24));
  const dashesNS: [number, number, number][] = [];
  for (let x = -56; x <= 56; x += 6) {
    dashesNS.push([x, -35.5, 0], [x, 35.5, 0]);
  }
  for (let z = -44; z <= 44; z += 6) {
    dashesNS.push([-43.5, z, Math.PI / 2], [43.5, z, Math.PI / 2]);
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
    [0, -42.6, 110, 3.2],
    [0, 42.6, 110, 3.2],
    [-50.6, 0, 3.2, 82],
    [50.6, 0, 3.2, 82],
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
  [-32, -11, 11, 32].forEach((hx) => buildRainbowCloudHouse(houseNumber++, hx, -45.75, 0));
  // South Row along Diamante
  [-32, -11, 11, 32].forEach((hx) => buildRainbowCloudHouse(houseNumber++, hx, 45.75, Math.PI));
  // West Row along Vía Láctea
  [-22, 0, 22].forEach((hz) => buildRainbowCloudHouse(houseNumber++, -53.75, hz, Math.PI / 2));
  // East Row across East Avenue
  [-22, 0, 22].forEach((hz) => buildRainbowCloudHouse(houseNumber++, 53.75, hz, -Math.PI / 2));
}
