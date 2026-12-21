import * as THREE from 'three';
import { AABB, LAVA_COLORS, SOCCER_FIELD } from './schoolMapData';

export type SoccerArenaMode = 'grass' | 'white' | 'colors' | 'lava';

export interface SoccerFieldDeps {
  group: THREE.Group;
  colliders: AABB[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface SoccerFieldSystem {
  group: THREE.Group;
  setMode: (mode: SoccerArenaMode, boardColors?: number[], targetColor?: number) => void;
  setScreamHorizonVisible: (visible: boolean) => void;
  setLavaHorizonVisible: (visible: boolean) => void;
  update: (elapsed: number) => void;
  isLavaAt: (x: number, z: number) => boolean;
}

function createFieldTurfTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripeW = 32;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3bb558' : '#339e4c';
    ctx.fillRect(i * stripeW, 0, stripeW, 256);
  }

  // Subtle mowed grass grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createLavaSurfaceTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 150);
  grad.addColorStop(0, '#ffe866');
  grad.addColorStop(0.45, '#ff6c1a');
  grad.addColorStop(1, '#c91d00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Dark cooled crust veins
  ctx.strokeStyle = 'rgba(70, 8, 0, 0.55)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 41) % 256, 0);
    ctx.bezierCurveTo(
      ((i * 73) % 200) + 28,
      85,
      ((i * 53) % 200) + 28,
      170,
      ((i * 89) % 220) + 18,
      256
    );
    ctx.stroke();
  }

  // Hot bubbles
  for (let i = 0; i < 14; i++) {
    const bx = (i * 59 + 24) % 230 + 12;
    const by = (i * 83 + 30) % 230 + 12;
    ctx.beginPath();
    ctx.arc(bx, by, 6 + (i % 4) * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff59c';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createStadiumBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d1633';
  ctx.fillRect(0, 0, 256, 64);
  const rainbow = ['#ff4769', '#ff9636', '#ffe142', '#44d97b', '#38b6ff', '#b06bff'];
  rainbow.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(i * (256 / 6), 0, 256 / 6 + 1, 7);
    ctx.fillRect(i * (256 / 6), 57, 256 / 6 + 1, 7);
  });

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CANCHA ARCOÍRIS', 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

export function buildSoccerField({
  group,
  colliders,
  trackGeo,
  trackMat,
  trackTex,
  addDarkEdges,
  woodMat,
  maxAnisotropy,
}: SoccerFieldDeps): SoccerFieldSystem {
  const { cx, cz, width, depth, cols, rows, tileSize } = SOCCER_FIELD;
  const pitchGroup = new THREE.Group();
  pitchGroup.position.set(cx, 0, cz);
  group.add(pitchGroup);

  // Materials
  const stonePadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe3e6ef, roughness: 0.9, metalness: 0.04 })
  );
  const turfTex = trackTex(createFieldTurfTexture(maxAnisotropy));
  const turfMat = trackMat(
    new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.88, metalness: 0.02 })
  );
  const lineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 })
  );
  const postMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7f8fc, roughness: 0.35, metalness: 0.45 })
  );
  const netMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x32384f, roughness: 0.45, metalness: 0.65 })
  );
  const floodLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8d6,
      emissive: 0xffeaa3,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    })
  );
  const bannerTex = trackTex(createStadiumBannerTexture(maxAnisotropy));
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55, metalness: 0.05 })
  );

  // Lava & colored tile materials
  const lavaTex = trackTex(createLavaSurfaceTexture(maxAnisotropy));
  const lavaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: lavaTex,
      color: 0xff511a,
      emissive: 0xff3b00,
      emissiveIntensity: 1.55,
      roughness: 0.32,
      metalness: 0.08,
    })
  );

  const whiteTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6eeff,
      emissiveIntensity: 0.14,
      roughness: 0.34,
      metalness: 0.04,
    })
  );
  const colorTileMats = LAVA_COLORS.map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c.num,
        emissive: c.num,
        emissiveIntensity: 0.14,
        roughness: 0.36,
        metalness: 0.08,
      })
    )
  );
  const safeHighlightMats = LAVA_COLORS.map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c.num,
        emissive: c.num,
        emissiveIntensity: 0.55,
        roughness: 0.24,
        metalness: 0.12,
      })
    )
  );

  // 1. Concrete Walkway Pad & Mowed Turf Pitch
  const padMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 10, 0.1, depth + 10)), stonePadMat);
  padMesh.position.y = -0.02;
  padMesh.receiveShadow = true;
  pitchGroup.add(padMesh);

  // Walkway strip connecting West side of stadium cleanly toward East Avenue / backyard edge
  const walkway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 0.08, 7.5)), stonePadMat);
  walkway.position.set(-width / 2 - 19, -0.02, 0);
  walkway.receiveShadow = true;
  pitchGroup.add(walkway);

  const turfMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 3.2, 0.08, depth + 3.2)), turfMat);
  turfMesh.position.y = 0.01;
  turfMesh.receiveShadow = true;
  pitchGroup.add(turfMesh);

  // 2. Crisp Pitch Markings
  const addLine = (lx: number, lz: number, lw: number, ld: number) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(lw, 0.02, ld)), lineMat);
    m.position.set(lx, 0.055, lz);
    pitchGroup.add(m);
  };
  const halfW = width / 2;
  const halfD = depth / 2;
  // Outer touchlines & goal lines
  addLine(0, -halfD, width + 0.3, 0.28);
  addLine(0, halfD, width + 0.3, 0.28);
  addLine(-halfW, 0, 0.28, depth);
  addLine(halfW, 0, 0.28, depth);
  // Halfway line
  addLine(0, 0, 0.28, depth);
  // Penalty boxes (scaled 2x)
  [-1, 1].forEach((side) => {
    const gx = side * halfW;
    addLine(gx - side * 9.0, 0, 0.26, 22.4);
    addLine(gx - side * 4.5, -11.2, 9.0, 0.26);
    addLine(gx - side * 4.5, 11.2, 9.0, 0.26);
  });

  // Center circle ring
  const centerCircle = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(7.0, 7.38, 42)),
    lineMat
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.058;
  pitchGroup.add(centerCircle);

  const centerSpot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.02, 16)),
    lineMat
  );
  centerSpot.position.y = 0.058;
  pitchGroup.add(centerSpot);

  // 3. Two 3D Soccer Goals (West & East ends, proportional 8.4m wide mouth)
  const goalHalf = 4.2;
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 12));
  const crossbarGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 8.65, 12));
  const backBarGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 10));
  const netBackGeo = trackGeo(new THREE.PlaneGeometry(8.4, 3.1));
  const netSideGeo = trackGeo(new THREE.PlaneGeometry(2.15, 3.1));

  [-1, 1].forEach((side) => {
    const goalG = new THREE.Group();
    goalG.position.set(side * (halfW + 0.15), 0, 0);
    if (side < 0) goalG.rotation.y = Math.PI;

    const pLeft = new THREE.Mesh(postGeo, postMat);
    pLeft.position.set(0, 1.6, -goalHalf);
    pLeft.castShadow = true;
    addDarkEdges(pLeft);

    const pRight = new THREE.Mesh(postGeo, postMat);
    pRight.position.set(0, 1.6, goalHalf);
    pRight.castShadow = true;
    addDarkEdges(pRight);

    const crossbar = new THREE.Mesh(crossbarGeo, postMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, 3.18, 0);
    crossbar.castShadow = true;
    addDarkEdges(crossbar);

    // Back base frame
    const bLeft = new THREE.Mesh(backBarGeo, postMat);
    bLeft.rotation.z = Math.PI / 2;
    bLeft.position.set(1.1, 0.1, -goalHalf);
    const bRight = new THREE.Mesh(backBarGeo, postMat);
    bRight.rotation.z = Math.PI / 2;
    bRight.position.set(1.1, 0.1, goalHalf);
    const bTopL = new THREE.Mesh(backBarGeo, postMat);
    bTopL.rotation.z = Math.PI / 2;
    bTopL.position.set(1.1, 3.16, -goalHalf);
    const bTopR = new THREE.Mesh(backBarGeo, postMat);
    bTopR.rotation.z = Math.PI / 2;
    bTopR.position.set(1.1, 3.16, goalHalf);

    const backPostsL = new THREE.Mesh(postGeo, postMat);
    backPostsL.position.set(2.15, 1.6, -goalHalf);
    const backPostsR = new THREE.Mesh(postGeo, postMat);
    backPostsR.position.set(2.15, 1.6, goalHalf);

    const netBack = new THREE.Mesh(netBackGeo, netMat);
    netBack.rotation.y = Math.PI / 2;
    netBack.position.set(2.15, 1.6, 0);

    const netL = new THREE.Mesh(netSideGeo, netMat);
    netL.position.set(1.1, 1.6, -goalHalf);
    const netR = new THREE.Mesh(netSideGeo, netMat);
    netR.position.set(1.1, 1.6, goalHalf);

    goalG.add(
      pLeft,
      pRight,
      crossbar,
      bLeft,
      bRight,
      bTopL,
      bTopR,
      backPostsL,
      backPostsR,
      netBack,
      netL,
      netR
    );
    pitchGroup.add(goalG);

    // Collider for goal back & posts (keeps players from walking through the net wall)
    const gxWorld = cx + side * (halfW + 1.25);
    colliders.push({
      minX: gxWorld - 1.05,
      maxX: gxWorld + 1.05,
      minZ: cz - (goalHalf + 0.3),
      maxZ: cz + (goalHalf + 0.3),
    });
  });

  // 4. Corner Flags
  const flagPoleGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8));
  const flagClothGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.55, 3));
  [
    [-halfW - 0.25, -halfD - 0.25, 0],
    [halfW + 0.25, -halfD - 0.25, 2],
    [-halfW - 0.25, halfD + 0.25, 4],
    [halfW + 0.25, halfD + 0.25, 5],
  ].forEach(([fx, fz, cIdx]) => {
    const pole = new THREE.Mesh(flagPoleGeo, postMat);
    pole.position.set(fx, 0.75, fz);
    const cloth = new THREE.Mesh(flagClothGeo, colorTileMats[cIdx]);
    cloth.rotation.z = -Math.PI / 2;
    cloth.position.set(fx + 0.24, 1.35, fz);
    pitchGroup.add(pole, cloth);
  });

  // 5. North & South Bleachers + Stadium Banner + Floodlight Towers
  const benchBaseGeo = trackGeo(new THREE.BoxGeometry(38, 0.55, 1.5));
  const benchTopGeo = trackGeo(new THREE.BoxGeometry(38, 0.55, 1.4));
  [-1, 1].forEach((side) => {
    const bz = side * (halfD + 3.8);
    const step1 = new THREE.Mesh(benchBaseGeo, woodMat);
    step1.position.set(0, 0.28, bz);
    step1.castShadow = true;
    addDarkEdges(step1);

    const step2 = new THREE.Mesh(benchTopGeo, woodMat);
    step2.position.set(0, 0.8, bz + side * 1.15);
    step2.castShadow = true;
    addDarkEdges(step2);

    pitchGroup.add(step1, step2);
    colliders.push({
      minX: cx - 19.2,
      maxX: cx + 19.2,
      minZ: cz + Math.min(bz - 0.8, bz + side * 1.15 - 0.8),
      maxZ: cz + Math.max(bz + 0.8, bz + side * 1.15 + 0.8),
    });
  });

  // Stadium Scoreboard / Title Arch on North Sideline
  const boardMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 3.2, 0.42)), bannerMat);
  boardMesh.position.set(0, 4.1, -halfD - 5.5);
  addDarkEdges(boardMesh);
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 3.9, 10));
  [-6.5, 6.5].forEach((lx) => {
    const leg = new THREE.Mesh(legGeo, darkMetalMat);
    leg.position.set(lx, 1.95, -halfD - 5.5);
    pitchGroup.add(leg);
  });
  pitchGroup.add(boardMesh);

  // 4 Stadium Floodlight Poles
  const towerPoleGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 13.5, 10));
  const lampHeadGeo = trackGeo(new THREE.BoxGeometry(2.6, 1.2, 0.55));
  const lampLensGeo = trackGeo(new THREE.BoxGeometry(2.3, 0.9, 0.15));
  [
    [-halfW - 4.5, -halfD - 4.5],
    [halfW + 4.5, -halfD - 4.5],
    [-halfW - 4.5, halfD + 4.5],
    [halfW + 4.5, halfD + 4.5],
  ].forEach(([tx, tz]) => {
    const pole = new THREE.Mesh(towerPoleGeo, darkMetalMat);
    pole.position.set(tx, 5.75, tz);
    pole.castShadow = true;
    addDarkEdges(pole);

    const headG = new THREE.Group();
    headG.position.set(tx, 11.4, tz);
    headG.lookAt(cx, 0, cz);
    const housing = new THREE.Mesh(lampHeadGeo, darkMetalMat);
    addDarkEdges(housing);
    const lens = new THREE.Mesh(lampLensGeo, floodLampMat);
    lens.position.z = 0.25;
    headG.add(housing, lens);
    pitchGroup.add(pole, headG);

    colliders.push({
      minX: cx + tx - 0.5,
      maxX: cx + tx + 0.5,
      minZ: cz + tz - 0.5,
      maxZ: cz + tz + 0.5,
    });
  });

  // 6. 48 Dynamic Grid Tiles (8x6 = 48 squares of 4m x 4m)
  const tileGeo = trackGeo(new THREE.BoxGeometry(tileSize - 0.14, 0.16, tileSize - 0.14));
  const tileMeshes: THREE.Mesh[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const m = new THREE.Mesh(tileGeo, colorTileMats[0]);
      const lx = -halfW + tileSize * 0.5 + col * tileSize;
      const lz = -halfD + tileSize * 0.5 + row * tileSize;
      m.position.set(lx, 0.08, lz);
      m.visible = false;
      m.receiveShadow = true;
      addDarkEdges(m);
      pitchGroup.add(m);
      tileMeshes.push(m);
    }
  }

  // Runtime state
  let currentMode: SoccerArenaMode = 'grass';
  let activeBoard: number[] = Array(cols * rows).fill(0);
  let activeTarget = -1;

  const setMode = (mode: SoccerArenaMode, boardColors?: number[], targetColor = -1) => {
    currentMode = mode;
    if (boardColors && boardColors.length === cols * rows) {
      activeBoard = boardColors;
    }
    activeTarget = targetColor;

    if (mode === 'grass') {
      for (let i = 0; i < tileMeshes.length; i++) {
        tileMeshes[i].visible = false;
      }
      return;
    }

    for (let i = 0; i < tileMeshes.length; i++) {
      const cIdx = activeBoard[i] ?? 0;
      const tile = tileMeshes[i];
      tile.visible = true;
      if (mode === 'white') {
        tile.material = whiteTileMat;
        tile.position.y = 0.08;
      } else if (mode === 'colors') {
        const isSafe = activeTarget >= 0 && cIdx === activeTarget;
        tile.material = isSafe ? safeHighlightMats[cIdx] : colorTileMats[cIdx];
        tile.position.y = isSafe ? 0.12 : 0.08;
      } else {
        // 'lava'
        if (cIdx === activeTarget) {
          tile.material = safeHighlightMats[cIdx];
          tile.position.y = 0.18;
        } else {
          tile.material = lavaMat;
          tile.position.y = 0.06;
        }
      }
    }
  };

  const update = (elapsed: number) => {
    if (currentMode === 'lava') {
      lavaMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 7.2) * 0.35;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const idx = row * cols + col;
          const cIdx = activeBoard[idx] ?? 0;
          const tile = tileMeshes[idx];
          if (cIdx !== activeTarget) {
            tile.position.y = 0.055 + Math.sin(elapsed * 5.4 + col * 0.75 + row * 0.65) * 0.032;
          } else {
            tile.position.y = 0.18 + Math.sin(elapsed * 4.0) * 0.015;
          }
        }
      }
    } else if (currentMode === 'colors' && activeTarget >= 0) {
      const pulse = 0.45 + Math.sin(elapsed * 6.5) * 0.18;
      safeHighlightMats[activeTarget].emissiveIntensity = pulse;
    }
    if (lavaHorizonGroup.visible) {
      lavaTex.offset.x = (elapsed * 0.04) % 1;
      lavaTex.offset.y = (elapsed * 0.03) % 1;
      const glowPulse = currentMode === 'lava' ? 1.55 : 0.95;
      for (let li = 0; li < lavaDynamicLights.length; li++) {
        lavaDynamicLights[li].intensity = glowPulse + Math.sin(elapsed * 4.2 + li * 1.7) * 0.32;
      }
    }
  };

  const isLavaAt = (x: number, z: number): boolean => {
    if (currentMode !== 'lava') return false;
    const col = Math.floor((x - (cx - halfW)) / tileSize);
    const row = Math.floor((z - (cz - halfD)) / tileSize);
    if (col < 0 || col >= cols || row < 0 || row >= rows) {
      return true;
    }
    const cIdx = activeBoard[row * cols + col] ?? -1;
    return cIdx !== activeTarget;
  };

  // Low-resolution distant horizon ONLY shown during isolated Scream minigame mode
  const screamHorizonGroup = new THREE.Group();
  screamHorizonGroup.name = 'ScreamLowResHorizon';
  screamHorizonGroup.visible = false;
  const lowGround = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(210, 18)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x6ea66b, fog: true }))
  );
  lowGround.rotation.x = -Math.PI / 2;
  lowGround.position.y = -0.18;
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 64;
  skyCanvas.height = 16;
  const sCtx = skyCanvas.getContext('2d')!;
  const sGrad = sCtx.createLinearGradient(0, 0, 0, 16);
  sGrad.addColorStop(0, '#5a6b8c');
  sGrad.addColorStop(0.55, '#8fa0ba');
  sGrad.addColorStop(1, '#6f8c68');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 64, 16);
  // Pixelated distant low-res hill/tree & building silhouettes
  sCtx.fillStyle = '#3d4c42';
  for (let i = 0; i < 64; i += 2) {
    const h = 3 + ((i * 7) % 5);
    sCtx.fillRect(i, 16 - h, 2, h);
  }
  sCtx.fillStyle = '#4f566e';
  for (let i = 4; i < 64; i += 14) {
    sCtx.fillRect(i, 6, 5, 10);
  }
  const lowTex = trackTex(new THREE.CanvasTexture(skyCanvas));
  lowTex.colorSpace = THREE.SRGBColorSpace;
  lowTex.magFilter = THREE.LinearFilter;
  lowTex.minFilter = THREE.NearestFilter;
  lowTex.wrapS = THREE.RepeatWrapping;
  lowTex.repeat.set(3, 1);
  const lowRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(162, 186, 46, 20, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: lowTex,
        side: THREE.BackSide,
        fog: true,
      })
    )
  );
  lowRing.position.y = 18;
  screamHorizonGroup.add(lowGround, lowRing);
  pitchGroup.add(screamHorizonGroup);

  // Somber volcanic enclosure + glowing molten lava under-sea & dynamic upward lights for isolated El Piso es Lava!
  lavaTex.wrapS = THREE.RepeatWrapping;
  lavaTex.wrapT = THREE.RepeatWrapping;
  lavaTex.repeat.set(8, 6);
  const lavaHorizonGroup = new THREE.Group();
  lavaHorizonGroup.name = 'LavaSomberIsolatedArena';
  lavaHorizonGroup.visible = false;

  const darkDome = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(86, 98, 48, 20, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x160914,
        side: THREE.BackSide,
        fog: true,
      })
    )
  );
  darkDome.position.y = 20;
  const lavaUnderFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(180, 160)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: lavaTex,
        color: 0xff7722,
      })
    )
  );
  lavaUnderFloor.rotation.x = -Math.PI / 2;
  lavaUnderFloor.position.y = -0.34;
  lavaHorizonGroup.add(darkDome, lavaUnderFloor);

  // Lean pool of 3 dynamic orange-red PointLights shining up from the lava underneath the colored tiles
  const lavaDynamicLights: THREE.PointLight[] = [];
  [-11, 0, 11].forEach((lx) => {
    const lLight = new THREE.PointLight(0xff5a18, 0, 36, 1.3);
    lLight.position.set(lx, 1.85, 0);
    lLight.castShadow = false;
    lavaHorizonGroup.add(lLight);
    lavaDynamicLights.push(lLight);
  });
  pitchGroup.add(lavaHorizonGroup);

  const setScreamHorizonVisible = (visible: boolean) => {
    screamHorizonGroup.visible = visible;
  };
  const setLavaHorizonVisible = (visible: boolean) => {
    lavaHorizonGroup.visible = visible;
    turfMesh.visible = !visible;
    padMesh.visible = !visible;
    walkway.visible = !visible;
    for (let li = 0; li < lavaDynamicLights.length; li++) {
      lavaDynamicLights[li].intensity = visible ? 1.25 : 0;
    }
  };

  return {
    group: pitchGroup,
    setMode,
    setScreamHorizonVisible,
    setLavaHorizonVisible,
    update,
    isLavaAt,
  };
}
