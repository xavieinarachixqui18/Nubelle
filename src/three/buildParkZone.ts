import * as THREE from 'three';
import { AABB, PARK_ZONE } from './schoolMapData';
import type { ElevatedSurface, InteractiveObject } from './buildSchoolWorld';

export interface ParkBuildDeps {
  group: THREE.Group;
  colliders: AABB[];
  elevatedSurfaces: ElevatedSurface[];
  interactives: InteractiveObject[];
  registerInteractive: (item: InteractiveObject, targetMesh: THREE.Object3D) => void;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  darkTrimMat: THREE.Material;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface ParkRuntime {
  update: (
    dt: number,
    elapsed: number,
    activeSeesawId?: string | null,
    seesawBoostPhase?: number
  ) => void;
}

function createBrickPathTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d4747e';
  ctx.fillRect(0, 0, 256, 256);

  const brickW = 64;
  const brickH = 32;
  const tones = ['#df7f89', '#cb6974', '#e58e97', '#c55e6a'];
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * (brickW / 2);
    for (let col = -1; col < 5; col++) {
      ctx.fillStyle = tones[(row * 3 + col + 4) % tones.length];
      ctx.fillRect(col * brickW + off + 2, row * brickH + 2, brickW - 4, brickH - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createRainbowSlideTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cols = ['#ff4d6d', '#ff9838', '#ffe14d', '#49d17c', '#3bb4ff', '#a874ff'];
  const stripeW = 256 / cols.length;
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, 256);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildParkZone(deps: ParkBuildDeps): ParkRuntime {
  const {
    group,
    colliders,
    elevatedSurfaces,
    registerInteractive,
    trackGeo,
    trackMat,
    trackTex,
    addDarkEdges,
    darkTrimMat,
    woodMat,
    maxAnisotropy,
  } = deps;

  const pGroup = new THREE.Group();
  group.add(pGroup);

  const cx = PARK_ZONE.cx; // -32.5
  const cz = PARK_ZONE.cz; // 28.5

  // Shared vivid playground palette (matching IMG-20261212-WA0015_dc8fecca.jpg)
  const paletteHex = [
    0xff4d6d, // red-pink
    0xff9234, // orange
    0xffe042, // yellow
    0x39cf6b, // bright green
    0x2ec4ff, // cyan-blue
    0x337dff, // royal blue
    0xb06bff, // purple
    0xff66b8, // magenta pink
  ];
  const colorMats = paletteHex.map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.36, metalness: 0.08 }))
  );
  const [redMat, orangeMat, yellowMat, greenMat, cyanMat, blueMat, purpleMat, pinkMat] = colorMats;

  const whitePanelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbfbff, roughness: 0.5, metalness: 0.03 })
  );
  const rubberTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.85, metalness: 0.04 })
  );
  const blueTireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x26599c, roughness: 0.72, metalness: 0.05 })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6edf8, roughness: 0.28, metalness: 0.62 })
  );
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x45b849, roughness: 0.75, metalness: 0.02 })
  );
  const potMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x232933, roughness: 0.78 })
  );
  const parkPadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4eee6, roughness: 0.84, metalness: 0.02 })
  );
  const brickTex = trackTex(createBrickPathTexture(maxAnisotropy));
  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.76 })
  );
  const slideTex = trackTex(createRainbowSlideTexture(maxAnisotropy));
  const slideChuteMat = trackMat(
    new THREE.MeshStandardMaterial({ map: slideTex, roughness: 0.28, metalness: 0.08 })
  );

  // =========================================================================
  // 1. PLAYGROUND PAD, BRICK WALKWAY & COLOR-BLOCK CURB (BORDILLO MULTICOLOR)
  // =========================================================================
  const pad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PARK_ZONE.width, 0.06, PARK_ZONE.depth)),
    parkPadMat
  );
  pad.position.set(cx, 0.02, cz);
  pad.receiveShadow = true;
  addDarkEdges(pad);
  pGroup.add(pad);

  // Red-brick path along the West edge of the playground (matching left side of photo)
  const brickPath = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.8, 0.07, PARK_ZONE.depth - 0.6)),
    brickMat
  );
  brickPath.position.set(cx - PARK_ZONE.width / 2 + 1.8, 0.03, cz);
  brickPath.receiveShadow = true;
  addDarkEdges(brickPath);
  pGroup.add(brickPath);

  // Color-block curb separating brick path & playground pad (orange, blue, yellow, red, green)
  const curbColors = [orangeMat, blueMat, yellowMat, redMat, greenMat];
  const curbBlockGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.24, 1.32));
  const curbX = cx - PARK_ZONE.width / 2 + 3.45;
  for (let i = 0; i < 10; i++) {
    const bz = cz - 6.3 + i * 1.4;
    // Leave a comfortable gap near z = cz + 0.5 for walking straight through
    if (i === 4 || i === 5) continue;
    const block = new THREE.Mesh(curbBlockGeo, curbColors[i % curbColors.length]);
    block.position.set(curbX, 0.14, bz);
    block.castShadow = true;
    addDarkEdges(block);
    pGroup.add(block);
  }

  // Potted Green Plants along curb and playhouse entrance
  const potGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.34, 10));
  const frondGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.68, 5));
  const addPottedPlant = (px: number, pz: number, withCollider = false) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0.04, pz);
    const pot = new THREE.Mesh(potGeo, potMat);
    pot.position.y = 0.17;
    addDarkEdges(pot);
    pg.add(pot);
    for (let f = 0; f < 5; f++) {
      const a = (f / 5) * Math.PI * 2;
      const frond = new THREE.Mesh(frondGeo, leafMat);
      frond.position.set(Math.cos(a) * 0.14, 0.52, Math.sin(a) * 0.14);
      frond.rotation.z = -Math.cos(a) * 0.55;
      frond.rotation.x = Math.sin(a) * 0.55;
      pg.add(frond);
    }
    pGroup.add(pg);
    if (withCollider) {
      colliders.push({
        minX: px - 0.3,
        maxX: px + 0.3,
        minZ: pz - 0.3,
        maxZ: pz + 0.3,
      });
    }
  };
  addPottedPlant(curbX - 0.55, cz - 5.8);
  addPottedPlant(curbX - 0.55, cz - 2.6);
  addPottedPlant(curbX - 0.55, cz + 2.6);
  addPottedPlant(curbX - 0.55, cz + 5.8);

  // Festive Tassel Umbrella / Parasol Pole (like top-left of photo!)
  const umbrellaX = curbX - 0.7;
  const umbrellaZ = cz - 3.9;
  const uPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 8)),
    woodMat
  );
  uPole.position.set(umbrellaX, 1.5, umbrellaZ);
  addDarkEdges(uPole);
  pGroup.add(uPole);
  const tasselGeo = trackGeo(new THREE.ConeGeometry(0.92, 0.75, 10));
  const tasselTop = new THREE.Mesh(tasselGeo, yellowMat);
  tasselTop.position.set(umbrellaX, 2.95, umbrellaZ);
  addDarkEdges(tasselTop);
  const tasselRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.88, 0.08, 8, 18)),
    pinkMat
  );
  tasselRim.rotation.x = Math.PI / 2;
  tasselRim.position.set(umbrellaX, 2.62, umbrellaZ);
  pGroup.add(tasselTop, tasselRim);
  colliders.push({
    minX: umbrellaX - 0.2,
    maxX: umbrellaX + 0.2,
    minZ: umbrellaZ - 0.2,
    maxZ: umbrellaZ + 0.2,
  });

  // =========================================================================
  // 2. WALKABLE RAINBOW SLATTED BRIDGE (PUENTE ARCOÍRIS)
  // =========================================================================
  const brX = cx - 4.2; // -36.7
  const brZCenter = cz + 1.2; // 29.7
  const brHalfLen = 3.2; // spans z = 26.5 .. 32.9
  const brWidth = 2.25;
  const brDeckY = 0.54;

  // Register smooth walkable elevation on the Rainbow Bridge!
  elevatedSurfaces.push({
    minX: brX - brWidth / 2 + 0.15,
    maxX: brX + brWidth / 2 - 0.15,
    minZ: brZCenter - brHalfLen,
    maxZ: brZCenter + brHalfLen,
    getHeight: (_x: number, z: number) => {
      const localZ = z - brZCenter; // -3.2 .. +3.2
      const rampLen = 1.3;
      if (localZ > brHalfLen - rampLen) {
        const t = (brHalfLen - localZ) / rampLen;
        return THREE.MathUtils.clamp(t, 0, 1) * brDeckY;
      }
      if (localZ < -brHalfLen + rampLen) {
        const t = (localZ + brHalfLen) / rampLen;
        return THREE.MathUtils.clamp(t, 0, 1) * brDeckY;
      }
      return brDeckY;
    },
  });

  // 28 colorful horizontal slats along bridge ramps & center span
  const slatGeo = trackGeo(new THREE.BoxGeometry(brWidth, 0.09, 0.17));
  const slatCount = 28;
  for (let i = 0; i < slatCount; i++) {
    const frac = i / (slatCount - 1);
    const sz = THREE.MathUtils.lerp(brZCenter - brHalfLen + 0.15, brZCenter + brHalfLen - 0.15, frac);
    const localZ = sz - brZCenter;
    let sy = brDeckY;
    const rampLen = 1.3;
    if (localZ > brHalfLen - rampLen) {
      sy = ((brHalfLen - localZ) / rampLen) * brDeckY;
    } else if (localZ < -brHalfLen + rampLen) {
      sy = ((localZ + brHalfLen) / rampLen) * brDeckY;
    }
    const slat = new THREE.Mesh(slatGeo, colorMats[i % colorMats.length]);
    slat.position.set(brX, Math.max(0.08, sy), sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    addDarkEdges(slat);
    pGroup.add(slat);
  }

  // Side stringer beams supporting the slats
  const stringerGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.16, brHalfLen * 2 - 1.8));
  [-brWidth / 2 + 0.08, brWidth / 2 - 0.08].forEach((ox) => {
    const beam = new THREE.Mesh(stringerGeo, blueMat);
    beam.position.set(brX + ox, brDeckY - 0.08, brZCenter);
    addDarkEdges(beam);
    pGroup.add(beam);
  });

  // Tubular Multicolored Handrails + Green Front/Back U-Bars (matching photo!)
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.38, 10));
  const topRailGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, brHalfLen * 2 - 0.2, 10));
  const midRailGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, brHalfLen * 2 - 0.4, 8));

  [-1, 1].forEach((sideSign, sIdx) => {
    const rx = brX + sideSign * (brWidth / 2 + 0.02);
    // Vertical colorful posts
    [-2.9, -1.5, 0, 1.5, 2.9].forEach((lz, pIdx) => {
      const post = new THREE.Mesh(
        postGeo,
        colorMats[(pIdx + sIdx * 3) % colorMats.length]
      );
      post.position.set(rx, 0.72, brZCenter + lz);
      post.castShadow = true;
      addDarkEdges(post);
      pGroup.add(post);
    });
    // Top handrail
    const topRail = new THREE.Mesh(topRailGeo, sIdx === 0 ? orangeMat : purpleMat);
    topRail.rotation.x = Math.PI / 2;
    topRail.position.set(rx, 1.4, brZCenter);
    addDarkEdges(topRail);
    pGroup.add(topRail);

    // Mid handrail
    const midRail = new THREE.Mesh(midRailGeo, sIdx === 0 ? yellowMat : cyanMat);
    midRail.rotation.x = Math.PI / 2;
    midRail.position.set(rx, 0.96, brZCenter);
    addDarkEdges(midRail);
    pGroup.add(midRail);

    // Signature bright green outer entrance U-rail posts at both ends
    [-brHalfLen + 0.08, brHalfLen - 0.08].forEach((endZ) => {
      const gPost = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 10)),
        greenMat
      );
      gPost.position.set(rx + sideSign * 0.14, 0.58, brZCenter + endZ);
      addDarkEdges(gPost);
      pGroup.add(gPost);
    });

    // Side handrail colliders so Nubelle doesn't fall sideways off the bridge
    colliders.push({
      minX: rx - 0.14,
      maxX: rx + 0.14,
      minZ: brZCenter - brHalfLen,
      maxZ: brZCenter + brHalfLen,
    });
  });

  // =========================================================================
  // 3. PLAYHOUSE CRAWL-TUNNEL CABIN WITH CONCENTRIC RAINBOW RINGS
  // =========================================================================
  const houseX = brX;
  const houseZ = brZCenter - brHalfLen - 2.0; // 24.5 (right at north end of bridge!)
  const houseG = new THREE.Group();
  houseG.position.set(houseX, 0.04, houseZ);

  // Corner colorful frame beams (green, blue, yellow)
  const hPostGeo = trackGeo(new THREE.BoxGeometry(0.26, 2.95, 0.26));
  [
    [-1.6, -1.4, greenMat],
    [1.6, -1.4, blueMat],
    [-1.6, 1.4, greenMat],
    [1.6, 1.4, blueMat],
  ].forEach(([px, pz, mat]) => {
    const col = new THREE.Mesh(hPostGeo, mat as THREE.Material);
    col.position.set(px as number, 1.48, pz as number);
    col.castShadow = true;
    addDarkEdges(col);
    houseG.add(col);
  });

  // White side wall panels
  const sidePanelGeo = trackGeo(new THREE.BoxGeometry(0.16, 2.7, 2.65));
  [-1.6, 1.6].forEach((px) => {
    const wall = new THREE.Mesh(sidePanelGeo, whitePanelMat);
    wall.position.set(px, 1.42, 0);
    wall.castShadow = true;
    addDarkEdges(wall);
    houseG.add(wall);
  });

  // Yellow overhanging roof slab
  const pRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 0.22, 3.35)),
    yellowMat
  );
  pRoof.position.set(0, 3.02, 0);
  pRoof.castShadow = true;
  addDarkEdges(pRoof);
  houseG.add(pRoof);

  // Front & back white wall frames with circular portal cut-out + warm wood border
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-1.48, 0);
  portalShape.lineTo(1.48, 0);
  portalShape.lineTo(1.48, 2.76);
  portalShape.lineTo(-1.48, 2.76);
  portalShape.closePath();
  const holePath = new THREE.Path();
  holePath.absarc(0, 1.38, 0.98, 0, Math.PI * 2, true);
  portalShape.holes.push(holePath);

  const portalWallGeo = trackGeo(
    new THREE.ExtrudeGeometry(portalShape, { depth: 0.14, bevelEnabled: false, curveSegments: 20 })
  );
  [1.34, -1.46].forEach((fz) => {
    const pw = new THREE.Mesh(portalWallGeo, whitePanelMat);
    pw.position.set(0, 0.12, fz);
    addDarkEdges(pw, 28);
    houseG.add(pw);
  });

  // Warm wood square portal surround on front
  const woodFrameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 2.35, 0.18)), woodMat);
  woodFrameL.position.set(-1.12, 1.35, 1.44);
  const woodFrameR = woodFrameL.clone();
  woodFrameR.position.x = 1.12;
  const woodFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.48, 0.24, 0.18)), woodMat);
  woodFrameTop.position.set(0, 2.48, 1.44);
  addDarkEdges(woodFrameL);
  addDarkEdges(woodFrameR);
  addDarkEdges(woodFrameTop);
  houseG.add(woodFrameL, woodFrameR, woodFrameTop);

  // Concentric Rainbow Climbing Rings inside the playhouse tunnel!
  const ringSpecs: [number, number, THREE.Material][] = [
    [0.92, -0.9, blueMat],
    [0.88, -0.3, greenMat],
    [0.84, 0.3, yellowMat],
    [0.88, 0.9, cyanMat],
  ];
  ringSpecs.forEach(([r, rz, mat]) => {
    const torus = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(r, 0.055, 8, 24)),
      mat
    );
    torus.position.set(0, 1.38, rz);
    houseG.add(torus);
  });
  // Connecting top/bottom rainbow bars linking the rings
  [-0.75, 0.75].forEach((bx) => {
    const bar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 8)),
      redMat
    );
    bar.rotation.x = Math.PI / 2;
    bar.position.set(bx, 1.38, 0);
    houseG.add(bar);
  });

  pGroup.add(houseG);

  // Flanking potted plants right by the playhouse doorway (just like photo!)
  addPottedPlant(houseX - 1.35, houseZ + 1.75, true);
  addPottedPlant(houseX + 1.35, houseZ + 1.75, true);

  // Side wall colliders for playhouse (center remains walkable/explorable!)
  colliders.push({
    minX: houseX - 1.75,
    maxX: houseX - 1.15,
    minZ: houseZ - 1.5,
    maxZ: houseZ + 1.5,
  });
  colliders.push({
    minX: houseX + 1.15,
    maxX: houseX + 1.75,
    minZ: houseZ - 1.5,
    maxZ: houseZ + 1.5,
  });

  registerInteractive(
    {
      id: 'park-playhouse-tunnel',
      kind: 'bench',
      label: 'Casita Túnel Arcoíris',
      actionLabel: 'Jugar en Casita Túnel',
      mesh: houseG,
      worldPos: new THREE.Vector3(houseX, 1.0, houseZ + 0.5),
      radius: 2.8,
      seatPos: new THREE.Vector3(houseX, 0.35, houseZ),
      seatYaw: 0,
    },
    houseG
  );

  // =========================================================================
  // 4. ROW OF 3 SEESAWS ON RUBBER TIRE CUSHIONS (SUBIBAJAS CON LLANTAS)
  // =========================================================================
  const seesawBeams: { id: string; pivot: THREE.Group; phase: number; activeAngle: number }[] = [];
  const tireGeo = trackGeo(new THREE.TorusGeometry(0.38, 0.14, 10, 18));
  const fulcrumGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.18, 0.62, 8));
  const seesawPlankGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.12, 0.48));
  const seesawHandleGeo = trackGeo(new THREE.TorusGeometry(0.14, 0.032, 6, 12, Math.PI));

  [cz - 4.0, cz - 0.6, cz + 2.8].forEach((sz, idx) => {
    const sx = cx + 2.3; // -30.2 (to the right of the rainbow bridge)
    const sg = new THREE.Group();
    sg.position.set(sx, 0.04, sz);

    // 2 Rubber tire cushions underneath the ends
    [-1.45, 1.45].forEach((tx, tIdx) => {
      const tire = new THREE.Mesh(tireGeo, tIdx === 0 ? blueTireMat : rubberTireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(tx, 0.14, 0);
      tire.castShadow = true;
      addDarkEdges(tire);
      sg.add(tire);
    });

    // Center fulcrum stand
    const fulcrum = new THREE.Mesh(fulcrumGeo, steelMat);
    fulcrum.position.y = 0.31;
    addDarkEdges(fulcrum);
    sg.add(fulcrum);

    // Rocking seesaw plank pivot
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 0.62;
    const plank = new THREE.Mesh(seesawPlankGeo, whitePanelMat);
    plank.castShadow = true;
    addDarkEdges(plank);
    beamPivot.add(plank);

    // Colorful seat pads & handles at both ends
    [-1.48, 1.48].forEach((ex, eIdx) => {
      const padMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.55, 0.08, 0.44)),
        colorMats[(idx * 2 + eIdx) % colorMats.length]
      );
      padMesh.position.set(ex, 0.09, 0);
      addDarkEdges(padMesh);
      const handle = new THREE.Mesh(seesawHandleGeo, steelMat);
      handle.rotation.y = Math.PI / 2;
      handle.position.set(ex * 0.72, 0.16, 0);
      beamPivot.add(padMesh, handle);
    });

    // Cute pastel plush buddy sitting on the opposite seat (-1.48) on seesaws 0 and 2!
    if (idx !== 1) {
      const plushG = new THREE.Group();
      plushG.position.set(-1.48, 0.14, 0);
      plushG.rotation.y = Math.PI / 2;
      const plushMat = idx === 0 ? pinkMat : cyanMat;
      const pBody = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.2, 12, 12)),
        plushMat
      );
      pBody.scale.set(1, 1.15, 0.9);
      pBody.position.y = 0.18;
      addDarkEdges(pBody);
      const pHead = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.18, 12, 12)),
        plushMat
      );
      pHead.position.y = 0.44;
      addDarkEdges(pHead);
      [-0.1, 0.1].forEach((ex) => {
        const ear = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.06, 0.16, 8)),
          plushMat
        );
        ear.position.set(ex, 0.62, 0);
        ear.rotation.z = -ex * 1.4;
        addDarkEdges(ear);
        plushG.add(ear);
      });
      beamPivot.add(plushG);
    }

    sg.add(beamPivot);
    pGroup.add(sg);
    const seesawId = `park-seesaw-${idx}`;
    seesawBeams.push({ id: seesawId, pivot: beamPivot, phase: idx * 1.4, activeAngle: 0 });

    colliders.push({
      minX: sx - 0.45,
      maxX: sx + 0.45,
      minZ: sz - 0.35,
      maxZ: sz + 0.35,
    });

    registerInteractive(
      {
        id: seesawId,
        kind: 'seesaw',
        label: `Subibaja ${idx + 1}`,
        actionLabel: 'Subirse al Subibaja',
        mesh: sg,
        worldPos: new THREE.Vector3(sx + 1.48, 0.6, sz),
        radius: 2.7,
        seatPos: new THREE.Vector3(sx + 1.48, 0.66, sz),
        seatYaw: -Math.PI / 2,
        pivot: beamPivot,
        fulcrumX: sx,
        fulcrumY: 0.66,
        seatOffset: 1.48,
      },
      sg
    );
  });

  // =========================================================================
  // 5. CASTLE TOWER WITH RAINBOW SLIDE (CASTILLO Y RESBALADILLA)
  // =========================================================================
  const castleX = cx + 8.6; // -23.9
  const castleZ = cz - 3.6; // 24.9
  const castleG = new THREE.Group();
  castleG.position.set(castleX, 0.04, castleZ);

  // Blue tower base + upper deck
  const towerBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 2.8, 2.6)),
    blueMat
  );
  towerBody.position.y = 1.4;
  towerBody.castShadow = true;
  addDarkEdges(towerBody);

  // Arched yellow doorway decal on tower front
  const towerArch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, 1.5, 0.14)),
    yellowMat
  );
  towerArch.position.set(0, 1.9, 1.32);
  addDarkEdges(towerArch);

  // Red castle pyramid spire roof + yellow crown finial
  const spireRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.95, 1.75, 4)),
    redMat
  );
  spireRoof.rotation.y = Math.PI / 4;
  spireRoof.position.y = 3.65;
  spireRoof.castShadow = true;
  addDarkEdges(spireRoof);

  const spireBall = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.2, 10, 10)),
    yellowMat
  );
  spireBall.position.y = 4.58;
  castleG.add(towerBody, towerArch, spireRoof, spireBall);

  // Rainbow Stairs on the West (-X) side of the castle
  for (let st = 0; st < 5; st++) {
    const stepMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.36, 1.4)),
      colorMats[st % colorMats.length]
    );
    stepMesh.position.set(-1.5 - (4 - st) * 0.36, 0.22 + st * 0.38, 0);
    stepMesh.castShadow = true;
    addDarkEdges(stepMesh);
    castleG.add(stepMesh);
  }

  // Rainbow-Striped Slide Chute sloping down to the South (+Z)
  const slideChute = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.28, 0.14, 3.6)),
    slideChuteMat
  );
  slideChute.position.set(0, 1.15, 2.65);
  slideChute.rotation.x = 0.56;
  slideChute.castShadow = true;
  addDarkEdges(slideChute);

  // Slide safety side rails (yellow)
  [-0.66, 0.66].forEach((rx) => {
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.32, 3.65)),
      yellowMat
    );
    rail.position.set(rx, 1.28, 2.65);
    rail.rotation.x = 0.56;
    addDarkEdges(rail);
    castleG.add(rail);
  });
  castleG.add(slideChute);
  pGroup.add(castleG);

  colliders.push({
    minX: castleX - 1.45,
    maxX: castleX + 1.45,
    minZ: castleZ - 1.45,
    maxZ: castleZ + 1.45,
  });

  registerInteractive(
    {
      id: 'park-castle-slide',
      kind: 'slide',
      label: 'Resbaladilla Arcoíris',
      actionLabel: 'Tirarse de Resbaladilla',
      mesh: castleG,
      worldPos: new THREE.Vector3(castleX - 0.8, 1.0, castleZ + 2.3),
      radius: 4.7,
      slideClimbPos: new THREE.Vector3(castleX - 3.3, 0, castleZ),
      slideTopPos: new THREE.Vector3(castleX, 2.86, castleZ),
      slideStartPos: new THREE.Vector3(castleX, 2.24, castleZ + 1.25),
      slideEndPos: new THREE.Vector3(castleX, 0.36, castleZ + 4.35),
      slideLandPos: new THREE.Vector3(castleX, 0, castleZ + 5.15),
      seatYaw: 0,
    },
    castleG
  );

  // =========================================================================
  // 6. MULTICOLOR CLIMBING FRAME (PASAMANOS ARCOÍRIS) + PARK BENCHES
  // =========================================================================
  const climbX = cx + 8.6; // -23.9
  const climbZ = cz + 3.8; // 32.3
  const climbG = new THREE.Group();
  climbG.position.set(climbX, 0.04, climbZ);

  const cPostGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 2.25, 10));
  [
    [-1.4, -0.75, blueMat],
    [1.4, -0.75, greenMat],
    [-1.4, 0.75, greenMat],
    [1.4, 0.75, blueMat],
  ].forEach(([px, pz, mat]) => {
    const post = new THREE.Mesh(cPostGeo, mat as THREE.Material);
    post.position.set(px as number, 1.12, pz as number);
    post.castShadow = true;
    addDarkEdges(post);
    climbG.add(post);
  });

  // Overhead monkey bars & side horizontal climbing bars
  for (let r = 0; r < 5; r++) {
    const rx = -1.2 + r * 0.6;
    const overheadBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.55, 8)),
      colorMats[r % colorMats.length]
    );
    overheadBar.rotation.x = Math.PI / 2;
    overheadBar.position.set(rx, 2.2, 0);
    addDarkEdges(overheadBar);
    climbG.add(overheadBar);
  }
  [-0.75, 0.75].forEach((sz) => {
    [0.65, 1.25, 1.85].forEach((hy, hi) => {
      const sideRung = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.85, 8)),
        colorMats[(hi + 2) % colorMats.length]
      );
      sideRung.rotation.z = Math.PI / 2;
      sideRung.position.set(0, hy, sz);
      addDarkEdges(sideRung);
      climbG.add(sideRung);
    });
  });
  pGroup.add(climbG);
  colliders.push({
    minX: climbX - 1.55,
    maxX: climbX + 1.55,
    minZ: climbZ - 0.9,
    maxZ: climbZ + 0.9,
  });

  // Colorful Park Benches (interactive to sit!)
  [cz - 6.6, cz + 6.6].forEach((bz, bIdx) => {
    const bx = cx + 2.5;
    const benchG = new THREE.Group();
    benchG.position.set(bx, 0.04, bz);
    const seat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 0.1, 0.62)),
      bIdx === 0 ? pinkMat : cyanMat
    );
    seat.position.y = 0.48;
    seat.castShadow = true;
    addDarkEdges(seat);
    const back = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 0.48, 0.1)),
      bIdx === 0 ? yellowMat : purpleMat
    );
    back.position.set(0, 0.78, bIdx === 0 ? -0.26 : 0.26);
    addDarkEdges(back);
    [-0.85, 0.85].forEach((lx) => {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.12, 0.48, 0.56)),
        darkTrimMat
      );
      leg.position.set(lx, 0.24, 0);
      benchG.add(leg);
    });
    benchG.add(seat, back);
    pGroup.add(benchG);

    colliders.push({
      minX: bx - 1.1,
      maxX: bx + 1.1,
      minZ: bz - 0.38,
      maxZ: bz + 0.38,
    });

    registerInteractive(
      {
        id: `park-bench-${bIdx}`,
        kind: 'bench',
        label: 'Banca del Parque',
        actionLabel: 'Sentarse en el Parque',
        mesh: benchG,
        worldPos: new THREE.Vector3(bx, 0.55, bz),
        radius: 2.3,
        seatPos: new THREE.Vector3(bx, 0.52, bz),
        seatYaw: bIdx === 0 ? 0 : Math.PI,
      },
      benchG
    );
  });

  // =========================================================================
  // 7. FESTIVE RAINBOW BUNTING FLAGS (BANDERINES) OVER THE PARK
  // =========================================================================
  const poleA = new THREE.Vector3(cx - 10.5, 4.1, cz - 6.8);
  const poleB = new THREE.Vector3(cx + 10.5, 4.1, cz - 6.8);
  [poleA, poleB].forEach((p, idx) => {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 10)),
      idx === 0 ? redMat : blueMat
    );
    pole.position.set(p.x, 2.1, p.z);
    addDarkEdges(pole);
    pGroup.add(pole);
  });
  const cordCurve = new THREE.QuadraticBezierCurve3(
    poleA,
    new THREE.Vector3(cx, 3.3, cz - 6.8),
    poleB
  );
  const cordGeo = trackGeo(new THREE.TubeGeometry(cordCurve, 24, 0.025, 6, false));
  pGroup.add(new THREE.Mesh(cordGeo, darkTrimMat));
  const pennantGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.44, 3));
  for (let i = 1; i <= 15; i++) {
    const pt = cordCurve.getPoint(i / 16);
    const flag = new THREE.Mesh(pennantGeo, colorMats[i % colorMats.length]);
    flag.position.set(pt.x, pt.y - 0.22, pt.z);
    flag.rotation.x = Math.PI;
    pGroup.add(flag);
  }

  // Dynamic update: gentle sway when idle, snappy tire-rebound bounce when Nubelle is riding!
  const update = (
    dt: number,
    elapsed: number,
    activeSeesawId?: string | null,
    seesawBoostPhase = 0
  ) => {
    for (let i = 0; i < seesawBeams.length; i++) {
      const sb = seesawBeams[i];
      if (activeSeesawId && sb.id === activeSeesawId) {
        const wave = Math.sin(elapsed * 2.75 + sb.phase + seesawBoostPhase);
        const shaped = Math.sign(wave) * Math.pow(Math.abs(wave), 0.72);
        const target = shaped * 0.285;
        sb.activeAngle = THREE.MathUtils.damp(sb.activeAngle, target, 10, dt);
        sb.pivot.rotation.z = sb.activeAngle;
      } else {
        const target = Math.sin(elapsed * 1.9 + sb.phase) * 0.11;
        sb.activeAngle = THREE.MathUtils.damp(sb.activeAngle, target, 6, dt);
        sb.pivot.rotation.z = sb.activeAngle;
      }
    }
  };

  return { update };
}
