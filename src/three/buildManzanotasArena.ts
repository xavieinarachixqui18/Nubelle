import * as THREE from 'three';

export const MANZANOTAS_ARENA = {
  cx: 480,
  cz: -460,
  width: 76,
  depth: 62,
  height: 24,
} as const;

export interface ManzanotasArenaSystem {
  group: THREE.Group;
  getSpawnPos: (slotIndex: number) => { x: number; y: number; z: number; yaw: number };
  isInBounds: (x: number, z: number) => boolean;
  collidesAt: (x: number, y: number, z: number, radius: number) => boolean;
  sampleFloorAt: (x: number, y: number, z: number) => number | null;
  dispose: () => void;
}

interface SolidBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

function createWoodParquetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(0, 0, 256, 256);
  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const shade = row % 2 === 0 ? '#d2a577' : '#bf9062';
    ctx.fillStyle = shade;
    ctx.fillRect(0, row * plankH, 256, plankH - 2);
    ctx.fillStyle = 'rgba(70, 42, 18, 0.28)';
    ctx.fillRect(0, row * plankH + plankH - 2, 256, 2);
    const seamX = ((row * 91) % 200) + 28;
    ctx.fillRect(seamX, row * plankH, 2, plankH);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  tex.needsUpdate = true;
  return tex;
}

function createChalkboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1f4d3a';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#d4f0dc';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🍎 ¡GUERRA DE MANZANOTAS! 🍎', 256, 78);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffe58f';
  ctx.fillText('Escudo Espartano · Correr 10s · Mira FPS', 256, 138);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#c8f7d9';
  ctx.fillText('¡Cúbrete tras las mesas o sube a lo alto!', 256, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Reusable Spartan round shield canvas texture featuring crossed-out apples!
 */
export function createSpartanAntiAppleShieldTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Bronze outer ring
  ctx.fillStyle = '#c89b3c';
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();
  // Deep Spartan crimson body
  ctx.fillStyle = '#9e1928';
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();
  // Gold Spartan chevron border ring
  ctx.strokeStyle = '#ffd666';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 94, 0, Math.PI * 2);
  ctx.stroke();
  // Draw bold crossed-out apple in center + 3 mini crossed-out apples around rim
  const drawNoApple = (ax: number, ay: number, r: number) => {
    ctx.save();
    ctx.translate(ax, ay);
    // Apple body
    ctx.fillStyle = '#ff3b4e';
    ctx.beginPath();
    ctx.arc(-r * 0.22, 0, r * 0.56, 0, Math.PI * 2);
    ctx.arc(r * 0.22, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    // Leaf & stem
    ctx.fillStyle = '#38c766';
    ctx.beginPath();
    ctx.ellipse(r * 0.22, -r * 0.65, r * 0.28, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c3416';
    ctx.lineWidth = Math.max(2, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.35);
    ctx.lineTo(0, -r * 0.85);
    ctx.stroke();
    // Bold white/red NO sign circle + slash
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(3, r * 0.18);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ff1e35';
    ctx.lineWidth = Math.max(2, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, -r * 0.65);
    ctx.lineTo(r * 0.65, r * 0.65);
    ctx.stroke();
    ctx.restore();
  };
  drawNoApple(128, 128, 52);
  drawNoApple(128, 52, 16);
  drawNoApple(128, 204, 16);
  drawNoApple(52, 128, 16);
  drawNoApple(204, 128, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Giant Classroom Arena built specifically for Lanzamiento de Manzanotas (up to 4 players!).
 * Features giant student desks & chairs for cover, plus stacked desk/chair towers you can climb!
 */
export function buildManzanotasArena(): ManzanotasArenaSystem {
  const { cx, cz, width, depth, height } = MANZANOTAS_ARENA;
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
  group.name = 'ManzanotasGiantClassroom';
  group.visible = false;

  const floorTex = tt(createWoodParquetTexture());
  const floorMat = tm(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 }));
  const wallMat = tm(new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.88 }));
  const wainscotMat = tm(new THREE.MeshStandardMaterial({ color: 0x5c8ab5, roughness: 0.78 }));
  const ceilingMat = tm(new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.92 }));
  const woodDeskMat = tm(new THREE.MeshStandardMaterial({ color: 0xc98d52, roughness: 0.58 }));
  const metalLegMat = tm(new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.36, metalness: 0.65 }));
  const chairBlueMat = tm(new THREE.MeshStandardMaterial({ color: 0x2f74c0, roughness: 0.45 }));
  const chairRedMat = tm(new THREE.MeshStandardMaterial({ color: 0xd9485f, roughness: 0.45 }));
  const windowGlassMat = tm(new THREE.MeshBasicMaterial({ color: 0xcfeaff }));
  const chalkFrameMat = tm(new THREE.MeshStandardMaterial({ color: 0x6e4728, roughness: 0.65 }));
  const chalkTex = tt(createChalkboardTexture());
  const chalkMat = tm(new THREE.MeshBasicMaterial({ map: chalkTex }));

  // Floor & Room Envelope
  const floor = new THREE.Mesh(tg(new THREE.PlaneGeometry(width, depth)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0, cz);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(tg(new THREE.PlaneGeometry(width, depth)), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(cx, height, cz);
  group.add(ceiling);

  const addWall = (w: number, d: number, px: number, pz: number) => {
    const upper = new THREE.Mesh(tg(new THREE.BoxGeometry(w, height - 6, d)), wallMat);
    upper.position.set(px, 6 + (height - 6) / 2, pz);
    const lower = new THREE.Mesh(tg(new THREE.BoxGeometry(w, 6, d)), wainscotMat);
    lower.position.set(px, 3, pz);
    group.add(upper, lower);
  };
  addWall(width + 1, 1, cx, cz - halfD);
  addWall(width + 1, 1, cx, cz + halfD);
  addWall(1, depth + 1, cx - halfW, cz);
  addWall(1, depth + 1, cx + halfW, cz);

  // Giant Chalkboard on North wall
  const boardFrame = new THREE.Mesh(tg(new THREE.BoxGeometry(36, 13, 0.8)), chalkFrameMat);
  boardFrame.position.set(cx, 12.5, cz - halfD + 0.9);
  const boardFace = new THREE.Mesh(tg(new THREE.PlaneGeometry(34, 11.4)), chalkMat);
  boardFace.position.set(cx, 12.5, cz - halfD + 1.35);
  group.add(boardFrame, boardFace);

  // Giant sunlit windows along West & East walls
  const winGeo = tg(new THREE.PlaneGeometry(11, 9));
  [-18, 0, 18].forEach((wz) => {
    const wL = new THREE.Mesh(winGeo, windowGlassMat);
    wL.rotation.y = Math.PI / 2;
    wL.position.set(cx - halfW + 0.62, 13, cz + wz);
    const wR = new THREE.Mesh(winGeo, windowGlassMat);
    wR.rotation.y = -Math.PI / 2;
    wR.position.set(cx + halfW - 0.62, 13, cz + wz);
    group.add(wL, wR);
  });

  // Overhead warm classroom lighting panels + 2 subtle fill lights
  const panelGeo = tg(new THREE.BoxGeometry(8, 0.3, 2.2));
  const panelMat = tm(new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
  [-18, 18].forEach((lx) => {
    [-14, 14].forEach((lz) => {
      const p = new THREE.Mesh(panelGeo, panelMat);
      p.position.set(cx + lx, height - 0.4, cz + lz);
      group.add(p);
    });
  });
  const roomLightA = new THREE.PointLight(0xfff4d6, 1.35, 95, 1.1);
  roomLightA.position.set(cx - 16, height - 2, cz - 8);
  const roomLightB = new THREE.PointLight(0xfff4d6, 1.35, 95, 1.1);
  roomLightB.position.set(cx + 16, height - 2, cz + 8);
  group.add(roomLightA, roomLightB);

  const solids: SolidBox[] = [];
  const registerSolid = (x: number, yBase: number, z: number, sx: number, sy: number, sz: number) => {
    solids.push({
      minX: x - sx * 0.5,
      maxX: x + sx * 0.5,
      minY: yBase,
      maxY: yBase + sy,
      minZ: z - sz * 0.5,
      maxZ: z + sz * 0.5,
    });
  };

  // Shared geometries for giant desks & chairs
  const deskTopGeo = tg(new THREE.BoxGeometry(7.2, 0.55, 4.4));
  const legGeo = tg(new THREE.BoxGeometry(0.42, 1, 0.42));
  const chairSeatGeo = tg(new THREE.BoxGeometry(3.2, 0.42, 3.2));
  const chairBackGeo = tg(new THREE.BoxGeometry(3.2, 2.6, 0.42));

  const placeGiantDesk = (x: number, yBase: number, z: number, deskH = 2.65, yaw = 0) => {
    const dg = new THREE.Group();
    dg.position.set(x, yBase, z);
    dg.rotation.y = yaw;
    const top = new THREE.Mesh(deskTopGeo, woodDeskMat);
    top.position.y = deskH - 0.275;
    top.castShadow = true;
    top.receiveShadow = true;
    dg.add(top);
    [[-3.0, -1.7], [3.0, -1.7], [-3.0, 1.7], [3.0, 1.7]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, metalLegMat);
      leg.scale.y = deskH - 0.5;
      leg.position.set(lx, (deskH - 0.5) * 0.5, lz);
      dg.add(leg);
    });
    group.add(dg);
    const isRot = Math.abs(Math.sin(yaw)) > 0.7;
    registerSolid(x, yBase, z, isRot ? 4.4 : 7.2, deskH, isRot ? 7.2 : 4.4);
  };

  const placeGiantChair = (x: number, yBase: number, z: number, seatH = 1.65, isRed = false, yaw = 0) => {
    const cg = new THREE.Group();
    cg.position.set(x, yBase, z);
    cg.rotation.y = yaw;
    const cMat = isRed ? chairRedMat : chairBlueMat;
    const seat = new THREE.Mesh(chairSeatGeo, cMat);
    seat.position.y = seatH - 0.21;
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(chairBackGeo, cMat);
    back.position.set(0, seatH + 1.15, -1.38);
    cg.add(seat, back);
    [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, metalLegMat);
      leg.scale.y = seatH - 0.35;
      leg.position.set(lx, (seatH - 0.35) * 0.5, lz);
      cg.add(leg);
    });
    group.add(cg);
    registerSolid(x, yBase, z, 3.2, seatH, 3.2);
  };

  // Symmetrical cover desks & chairs across the giant classroom for 4-player skirmishes!
  const coverDesks: Array<[number, number, number]> = [
    [-16, -12, 0],
    [16, -12, 0],
    [-16, 12, 0],
    [16, 12, 0],
    [0, -4, 0],
    [0, 14, 0],
    [-26, 0, Math.PI / 2],
    [26, 0, Math.PI / 2],
  ];
  coverDesks.forEach(([ox, oz, yaw]) => {
    placeGiantDesk(cx + ox, 0, cz + oz, 2.55, yaw);
  });

  // Giant teacher desk up front near chalkboard
  placeGiantDesk(cx, 0, cz - halfD + 8.5, 3.4, 0);

  // Climbable Stacked Desk & Chair Towers (high sniper zones in 2 corners + 2 flanks!)
  const towers: Array<[number, number, number]> = [
    [-28, -20, 1],
    [28, -20, -1],
    [-28, 20, 1],
    [28, 20, -1],
  ];
  towers.forEach(([tx, tz, dirX], idx) => {
    // Step 1: Giant chair stepping stone (y = 1.65)
    placeGiantChair(cx + tx - dirX * 4.5, 0, cz + tz, 1.65, idx % 2 === 0, dirX > 0 ? Math.PI / 2 : -Math.PI / 2);
    // Step 2: Giant desk base (y = 3.0)
    placeGiantDesk(cx + tx, 0, cz + tz, 3.0, 0);
    // Step 3: Stacked chair atop desk (y = 4.65)
    placeGiantChair(cx + tx + dirX * 1.4, 3.0, cz + tz, 1.65, idx % 2 === 1, 0);
    // Step 4: High stacked perch desk (y = 6.2)
    placeGiantDesk(cx + tx, 3.0, cz + tz - (tz < 0 ? -4.2 : 4.2), 3.15, 0);
  });

  const spawns: Array<[number, number, number]> = [
    [-10, -20, 0],
    [10, 20, Math.PI],
    [-10, 20, Math.PI],
    [10, -20, 0],
  ];

  return {
    group,
    getSpawnPos: (slotIndex: number) => {
      const s = spawns[Math.abs(slotIndex) % spawns.length];
      return { x: cx + s[0], y: 0, z: cz + s[1], yaw: s[2] };
    },
    isInBounds: (x: number, z: number) =>
      Math.abs(x - cx) <= halfW - 1.2 && Math.abs(z - cz) <= halfD - 1.2,
    collidesAt: (x: number, y: number, z: number, radius: number) => {
      for (let i = 0; i < solids.length; i++) {
        const b = solids[i];
        // Allow walking cleanly on top of desks/chairs!
        if (y >= b.maxY - 0.55) continue;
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
    },
    sampleFloorAt: (x: number, y: number, z: number): number | null => {
      if (Math.abs(x - cx) > halfW || Math.abs(z - cz) > halfD) return null;
      let bestY = 0;
      for (let i = 0; i < solids.length; i++) {
        const b = solids[i];
        if (
          x >= b.minX - 0.35 &&
          x <= b.maxX + 0.35 &&
          z >= b.minZ - 0.35 &&
          z <= b.maxZ + 0.35 &&
          y >= b.maxY - 0.95 &&
          b.maxY > bestY
        ) {
          bestY = b.maxY;
        }
      }
      return bestY;
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
