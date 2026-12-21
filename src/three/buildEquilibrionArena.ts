import * as THREE from 'three';
import { EQUILIBRION_ARENA } from './schoolMapData';

export interface EquilibrionChainHit {
  hit: boolean;
  y: number;
  zone: 'bank' | 'chain' | 'sway' | 'skull' | 'finish';
  swayDx: number;
}

export interface EquilibrionArenaSystem {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  getStartPos: () => { x: number; y: number; z: number };
  getFinishPos: () => { x: number; y: number; z: number };
  isInArenaBounds: (x: number, z: number) => boolean;
  sampleSurfaceAt: (x: number, z: number, footRadius: number) => EquilibrionChainHit;
  checkHazardHit: (x: number, y: number, z: number, radius: number) => 'skull' | 'rock' | null;
  checkRetroPowerUpHit: (x: number, y: number, z: number, radius: number) => boolean;
  resetPowerUps: () => void;
  getSkullThreatAhead: (z: number) => boolean;
  dispose: () => void;
}

interface BuildEquilibrionDeps {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  maxAnisotropy: number;
}

interface SwayZone {
  zMin: number;
  zMax: number;
  freq: number;
  phase: number;
  amp: number;
  currentX: number;
  prevX: number;
}

interface SkullHazard {
  group: THREE.Group;
  x: number;
  z: number;
  phase: number;
  speed: number;
  maxY: number;
  currentY: number;
  active: boolean;
}

interface LavaRock {
  mesh: THREE.Mesh;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  peakY: number;
  speed: number;
  phase: number;
  radius: number;
  nearChain: boolean;
  x: number;
  y: number;
  z: number;
}

interface LavaBubble {
  mesh: THREE.Mesh;
  popRing: THREE.Mesh;
  x: number;
  z: number;
  maxR: number;
  speed: number;
  phase: number;
  popTimer: number;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  ventX: number;
  ventZ: number;
  baseY: number;
  age: number;
  life: number;
  driftX: number;
  driftZ: number;
  riseSpeed: number;
}

interface WallLizard {
  group: THREE.Group;
  tail: THREE.Mesh;
  baseY: number;
  phase: number;
  speed: number;
}

function createLavaTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c92a09';
    ctx.fillRect(0, 0, 256, 256);

    // Molten glowing rivers and dark crust patches
    for (let i = 0; i < 24; i++) {
      const gx = (i * 73) % 256;
      const gy = (i * 137) % 256;
      const r = 24 + (i % 5) * 12;
      const grad = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
      grad.addColorStop(0, '#ffe866');
      grad.addColorStop(0.45, '#ff7315');
      grad.addColorStop(0.85, '#9e1906');
      grad.addColorStop(1, 'rgba(60, 12, 6, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(42, 16, 14, 0.55)';
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.ellipse(
        (i * 91 + 19) % 256,
        (i * 53 + 41) % 256,
        14 + (i % 4) * 5,
        8 + (i % 3) * 4,
        (i * 0.7) % Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createVolcanoBannerTexture(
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
    grad.addColorStop(0, '#ff4d00');
    grad.addColorStop(0.5, '#ffbe0b');
    grad.addColorStop(1, '#ff006e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    ctx.fillStyle = 'rgba(26, 10, 12, 0.88)';
    ctx.fillRect(10, 10, 492, 140);
    ctx.strokeStyle = '#ffcf5c';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 132);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5cc';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText(title, 256, 62);
    ctx.fillStyle = '#ff9a3c';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Self-contained 3D Volcano + Chain Balance arena for the "Equilibrion" minigame.
 * Shown in isolated optimization mode so the rest of the school world is completely hidden.
 */
export function buildEquilibrionArena(
  deps: BuildEquilibrionDeps
): EquilibrionArenaSystem {
  const localGeos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const localTexs: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    localGeos.push(g);
    return deps.trackGeo(g);
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return deps.trackMat(m);
  };
  const tTex = <T extends THREE.Texture>(t: T): T => {
    localTexs.push(t);
    return deps.trackTex(t);
  };

  const cx = EQUILIBRION_ARENA.cx;
  const cz = EQUILIBRION_ARENA.cz;
  const chainHalfLen = EQUILIBRION_ARENA.chainLength * 0.5; // 30m -> spans -30..+30
  const startBankZ = cz - chainHalfLen - 6.0;
  const finishBankZ = cz + chainHalfLen + 6.0;
  const bankTopY = EQUILIBRION_ARENA.bankY;
  const chainTopY = EQUILIBRION_ARENA.chainY;

  const group = new THREE.Group();
  group.name = 'EquilibrionVolcanoArena';

  // Materials
  const lavaTex = createLavaTexture(tTex, deps.maxAnisotropy);
  const lavaMat = tMat(
    new THREE.MeshBasicMaterial({
      map: lavaTex,
      color: 0xffa64d,
      fog: true,
    })
  );
  const basaltMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x2e2124,
      roughness: 0.9,
      metalness: 0.08,
    })
  );
  const darkRockMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e1518,
      roughness: 0.95,
      metalness: 0.06,
    })
  );
  const emberRockMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c2418,
      emissive: 0xff4500,
      emissiveIntensity: 0.45,
      roughness: 0.65,
    })
  );
  const ironChainMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x5f555c,
      roughness: 0.42,
      metalness: 0.72,
      emissive: 0x2b1208,
      emissiveIntensity: 0.14,
    })
  );
  const swayChainMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xff9f2e,
      roughness: 0.34,
      metalness: 0.62,
      emissive: 0xff5a00,
      emissiveIntensity: 0.32,
    })
  );
  const dangerChainMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.36,
      metalness: 0.58,
      emissive: 0xa11022,
      emissiveIntensity: 0.35,
    })
  );
  const skullMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      roughness: 0.45,
      emissive: 0xffd2a6,
      emissiveIntensity: 0.16,
    })
  );
  const skullEyeMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0xff1e2d })
  );
  const bubbleMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9e2c,
      transparent: true,
      opacity: 0.9,
    })
  );
  const smokeMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x42383d,
      transparent: true,
      opacity: 0.48,
      fog: true,
    })
  );
  const goldMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd84d,
      emissive: 0xff8c00,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.68,
    })
  );

  // 1. Molten Lava Lake (Caldera Floor)
  const lavaLake = new THREE.Mesh(
    tGeo(new THREE.CircleGeometry(118, 36)),
    lavaMat
  );
  lavaLake.rotation.x = -Math.PI / 2;
  lavaLake.position.set(cx, 0.0, cz);
  group.add(lavaLake);

  // 2. Towering Volcanic Crater Wall Ring (sloped basalt ridges + glowing cracks)
  const wallSegments = 20;
  const wallGeo = tGeo(new THREE.ConeGeometry(16, 46, 6));
  const ventPositions: Array<[number, number]> = [];
  for (let i = 0; i < wallSegments; i++) {
    const a = (i / wallSegments) * Math.PI * 2;
    const dist = 66 + (i % 3) * 8;
    const wx = cx + Math.cos(a) * dist;
    const wz = cz + Math.sin(a) * dist;
    const peak = new THREE.Mesh(wallGeo, i % 2 === 0 ? basaltMat : darkRockMat);
    peak.position.set(wx, 18 + (i % 4) * 3, wz);
    peak.scale.set(1.6 + (i % 3) * 0.35, 1.0 + (i % 3) * 0.24, 1.45);
    peak.rotation.y = a + i * 0.4;
    group.add(peak);

    if (i % 3 === 0) {
      // Glowing lava vein running down crater inner wall
      const vein = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(1.4, 24, 0.8)),
        tMat(new THREE.MeshBasicMaterial({ color: 0xff5e14 }))
      );
      vein.position.set(
        cx + Math.cos(a) * (dist - 10),
        10.5,
        cz + Math.sin(a) * (dist - 10)
      );
      vein.lookAt(cx, 8, cz);
      vein.rotation.x += 0.28;
      group.add(vein);
      ventPositions.push([
        cx + Math.cos(a) * (dist - 6),
        cz + Math.sin(a) * (dist - 6),
      ]);
    }
  }

  // Outer low-poly dark caldera rim so horizon feels closed & dramatic
  const rimRing = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(86, 102, 22, 24, 1, true)),
    tMat(
      new THREE.MeshBasicMaterial({
        color: 0x261519,
        side: THREE.BackSide,
        fog: true,
      })
    )
  );
  rimRing.position.set(cx, 10, cz);
  group.add(rimRing);

  // 3. Start Bank & Finish Bank Cliffs
  const buildBank = (bz: number, isFinish: boolean) => {
    const bank = new THREE.Group();
    bank.position.set(cx, 0, bz);

    const cliff = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(18, bankTopY + 1.2, 12)),
      basaltMat
    );
    cliff.position.y = (bankTopY - 1.2) / 2;
    cliff.receiveShadow = true;

    const topPlate = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(17.2, 0.36, 11.4)),
      isFinish ? emberRockMat : darkRockMat
    );
    topPlate.position.y = bankTopY - 0.14;

    // Two giant iron anchor bollards holding the heavy chain
    const bollardGeo = tGeo(new THREE.CylinderGeometry(0.95, 1.15, 3.2, 10));
    const bolL = new THREE.Mesh(bollardGeo, ironChainMat);
    bolL.position.set(-4.5, bankTopY + 1.4, isFinish ? -4.8 : 4.8);
    const bolR = new THREE.Mesh(bollardGeo, ironChainMat);
    bolR.position.set(4.5, bankTopY + 1.4, isFinish ? -4.8 : 4.8);
    const chainHook = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(4.4, 1.1, 1.4)),
      goldMat
    );
    chainHook.position.set(0, bankTopY + 0.55, isFinish ? -5.3 : 5.3);

    // Banner arch
    const pGeo = tGeo(new THREE.BoxGeometry(0.85, 8.2, 0.85));
    const pL = new THREE.Mesh(pGeo, darkRockMat);
    pL.position.set(-5.8, bankTopY + 4.1, 0);
    const pR = new THREE.Mesh(pGeo, darkRockMat);
    pR.position.set(5.8, bankTopY + 4.1, 0);
    const bTex = createVolcanoBannerTexture(
      isFinish ? '🔥 ¡META EQUILIBRION!' : '⛓️ EQUILIBRION',
      isFinish ? '¡Llegaste al otro lado del volcán!' : 'Cruza la cadena · Evita calaveras y temblor',
      tTex,
      deps.maxAnisotropy
    );
    const banner = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(11.6, 2.6, 0.5)),
      tMat(new THREE.MeshBasicMaterial({ map: bTex }))
    );
    banner.position.set(0, bankTopY + 7.2, 0);

    bank.add(cliff, topPlate, bolL, bolR, chainHook, pL, pR, banner);
    group.add(bank);
    return bank;
  };
  buildBank(startBankZ, false);
  buildBank(finishBankZ, true);

  // Spinning golden crown trophy on Finish Bank
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(cx, bankTopY + 1.9, finishBankZ + 1.5);
  const crown = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(1.15, 0.82, 0.9, 6)),
    goldMat
  );
  const gem = new THREE.Mesh(
    tGeo(new THREE.OctahedronGeometry(0.55, 0)),
    tMat(new THREE.MeshBasicMaterial({ color: 0xff3b5c }))
  );
  gem.position.y = 0.85;
  trophyGroup.add(crown, gem);
  group.add(trophyGroup);

  // 4. Stepped High & Low Giant Interlocking Chains (12 segments -> 11+ jumps across the volcano!)
  const swayZones: SwayZone[] = [
    {
      zMin: cz - 19.6,
      zMax: cz - 10.2,
      freq: 2.35,
      phase: 0,
      amp: 2.1,
      currentX: 0,
      prevX: 0,
    },
    {
      zMin: cz + 6.5,
      zMax: cz + 16.0,
      freq: 2.7,
      phase: 1.8,
      amp: 2.3,
      currentX: 0,
      prevX: 0,
    },
  ];
  const skullZoneRanges: Array<[number, number]> = [
    [cz - 4.2, cz + 0.5],
    [cz + 16.9, cz + 26.0],
  ];

  const isInSkullZone = (z: number) =>
    skullZoneRanges.some(([z0, z1]) => z >= z0 && z <= z1);

  const getSwayZoneAt = (z: number): SwayZone | null => {
    for (let i = 0; i < swayZones.length; i++) {
      if (z >= swayZones[i].zMin && z <= swayZones[i].zMax) return swayZones[i];
    }
    return null;
  };

  interface ChainSegmentSpec {
    z0: number;
    z1: number;
    y: number;
    swayZone: SwayZone | null;
    isSkull: boolean;
  }
  const STEP_DEFS: Array<[number, number, number]> = [
    [-30.0, -26.0, 0.0],
    [-24.8, -20.8, 1.35],
    [-19.6, -15.6, -0.15],
    [-14.4, -10.4, 1.5],
    [-9.2, -5.2, 0.05],
    [-4.0, 0.2, 1.7],
    [1.4, 5.4, -0.1],
    [6.6, 10.6, 1.55],
    [11.8, 15.8, -0.15],
    [17.0, 21.0, 1.4],
    [22.2, 25.8, 0.05],
    [27.0, 30.0, 1.05],
  ];
  const chainSegments: ChainSegmentSpec[] = STEP_DEFS.map(([dz0, dz1, dy]) => {
    const z0 = cz + dz0;
    const z1 = cz + dz1;
    const mid = (z0 + z1) * 0.5;
    return {
      z0,
      z1,
      y: chainTopY + dy,
      swayZone: getSwayZoneAt(mid),
      isSkull: isInSkullZone(mid),
    };
  });

  const getChainSegAt = (z: number, pad = 0.25): ChainSegmentSpec | null => {
    for (let i = 0; i < chainSegments.length; i++) {
      const s = chainSegments[i];
      if (z >= s.z0 - pad && z <= s.z1 + pad) return s;
    }
    return null;
  };

  interface ChainLinkRef {
    mesh: THREE.Mesh;
    z: number;
    swayZone: SwayZone | null;
    isSkull: boolean;
  }
  const chainLinks: ChainLinkRef[] = [];
  const treadMeshes: Array<{ mesh: THREE.Mesh; swayZone: SwayZone | null }> = [];
  const hangerChains: Array<{ mesh: THREE.Mesh; swayZone: SwayZone | null }> = [];
  const linkGeo = tGeo(new THREE.TorusGeometry(0.95, 0.3, 8, 14));
  const hangerGeo = tGeo(new THREE.CylinderGeometry(0.14, 0.14, 24, 6));

  chainSegments.forEach((seg, si) => {
    const segLen = seg.z1 - seg.z0;
    const midZ = (seg.z0 + seg.z1) * 0.5;
    const mat = seg.swayZone ? swayChainMat : seg.isSkull ? dangerChainMat : ironChainMat;

    // Flat top walking tread matching exact segment length and elevation
    const tread = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(2.75, 0.32, segLen)),
      mat
    );
    tread.position.set(cx, seg.y - 0.16, midZ);
    group.add(tread);
    treadMeshes.push({ mesh: tread, swayZone: seg.swayZone });

    // Interlocking chain links beneath each elevated/low segment
    const subLinks = Math.max(2, Math.round(segLen / 1.4));
    for (let li = 0; li < subLinks; li++) {
      const lz = seg.z0 + ((li + 0.5) / subLinks) * segLen;
      const linkMesh = new THREE.Mesh(linkGeo, mat);
      linkMesh.position.set(cx, seg.y - 0.48, lz);
      if ((li + si) % 2 === 0) linkMesh.rotation.x = Math.PI / 2;
      else linkMesh.rotation.y = Math.PI / 2;
      group.add(linkMesh);
      chainLinks.push({ mesh: linkMesh, z: lz, swayZone: seg.swayZone, isSkull: seg.isSkull });
    }

    // Subtle vertical suspension chain drops beneath high segments so elevation pops in 2D & 3D!
    const hanger = new THREE.Mesh(hangerGeo, darkRockMat);
    hanger.position.set(cx, seg.y - 12.2, midZ);
    group.add(hanger);
    hangerChains.push({ mesh: hanger, swayZone: seg.swayZone });
  });

  // 4b. Retro 8-Bit 2D Side-View Power-Ups resting on segments #2 and #7 (20s effect!)
  const retroPickups: Array<{
    group: THREE.Group;
    core: THREE.Mesh;
    x: number;
    y: number;
    z: number;
    swayZone: SwayZone | null;
    collected: boolean;
  }> = [];
  const retroCoreGeo = tGeo(new THREE.BoxGeometry(1.15, 1.15, 0.42));
  const retroFrameGeo = tGeo(new THREE.TorusGeometry(0.95, 0.14, 6, 8));
  const retroMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0x00ffea })
  );
  const retroPinkMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0xff2ad4 })
  );
  [2, 7].forEach((segIdx) => {
    const seg = chainSegments[segIdx];
    const rz = (seg.z0 + seg.z1) * 0.5;
    const ry = seg.y + 1.45;
    const rg = new THREE.Group();
    const core = new THREE.Mesh(retroCoreGeo, retroMat);
    const frame = new THREE.Mesh(retroFrameGeo, retroPinkMat);
    rg.add(core, frame);
    rg.position.set(cx, ry, rz);
    group.add(rg);
    retroPickups.push({
      group: rg,
      core,
      x: cx,
      y: ry,
      z: rz,
      swayZone: seg.swayZone,
      collected: false,
    });
  });

  // 5. Jumping Skulls erupting out of the lava across the skull zones!
  const skulls: SkullHazard[] = [];
  const skullCoords: Array<[number, number, number]> = [
    [cx, cz - 4.2, 0.0],
    [cx, cz - 0.5, 2.2],
    [cx, cz + 21.5, 1.1],
    [cx, cz + 25.5, 3.6],
  ];
  const craniumGeo = tGeo(new THREE.SphereGeometry(0.95, 12, 10));
  const jawGeo = tGeo(new THREE.BoxGeometry(1.12, 0.72, 0.92));
  const eyeGeo = tGeo(new THREE.SphereGeometry(0.24, 8, 6));
  for (const [sx, sz, phase] of skullCoords) {
    const sGroup = new THREE.Group();
    const cranium = new THREE.Mesh(craniumGeo, skullMat);
    cranium.scale.set(1.0, 1.08, 1.04);
    const jaw = new THREE.Mesh(jawGeo, skullMat);
    jaw.position.set(0, -0.78, 0.2);
    const eyeL = new THREE.Mesh(eyeGeo, skullEyeMat);
    eyeL.position.set(-0.34, 0.05, 0.82);
    const eyeR = new THREE.Mesh(eyeGeo, skullEyeMat);
    eyeR.position.set(0.34, 0.05, 0.82);
    // Glowing warning ring on the lava surface beneath each skull
    const warnRing = new THREE.Mesh(
      tGeo(new THREE.RingGeometry(1.05, 1.45, 18)),
      skullEyeMat
    );
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.set(sx, 0.14, sz);
    group.add(warnRing);

    sGroup.add(cranium, jaw, eyeL, eyeR);
    sGroup.position.set(sx, -2.5, sz);
    group.add(sGroup);

    skulls.push({
      group: sGroup,
      x: sx,
      z: sz,
      phase,
      speed: 1.45,
      maxY: chainTopY + 5.2,
      currentY: -2.5,
      active: false,
    });
  }

  // 6. Bouncing Lava Rocks leaping across the caldera (2 pass close to the chain as hazards!)
  const rocks: LavaRock[] = [];
  const rockGeo = tGeo(new THREE.DodecahedronGeometry(1.0, 0));
  const rockSpecs: Array<[number, number, number, number, number, number, number, boolean]> = [
    // [sx, sz, ex, ez, peakY, speed, phase, nearChain]
    [cx - 12, cz - 24, cx + 12, cz - 24, 9.2, 0.55, 0.0, true],
    [cx + 14, cz + 4, cx - 14, cz + 4, 9.6, 0.5, 1.6, true],
    [cx - 32, cz - 14, cx - 16, cz + 8, 12.0, 0.44, 0.9, false],
    [cx + 30, cz + 18, cx + 18, cz - 12, 13.5, 0.4, 2.4, false],
    [cx - 28, cz + 20, cx - 14, cz + 26, 10.5, 0.48, 3.1, false],
    [cx + 26, cz - 24, cx + 16, cz - 8, 11.2, 0.42, 4.0, false],
  ];
  for (const [sx, sz, ex, ez, peakY, speed, phase, nearChain] of rockSpecs) {
    const rSize = nearChain ? 1.08 : 1.75;
    const mesh = new THREE.Mesh(rockGeo, emberRockMat);
    mesh.scale.setScalar(rSize);
    group.add(mesh);
    rocks.push({
      mesh,
      startX: sx,
      startZ: sz,
      endX: ex,
      endZ: ez,
      peakY,
      speed,
      phase,
      radius: rSize,
      nearChain,
      x: sx,
      y: 0,
      z: sz,
    });
  }

  // 7. Popping Lava Bubbles across the molten lake
  const bubbles: LavaBubble[] = [];
  const bubbleGeo = tGeo(new THREE.SphereGeometry(1, 10, 8));
  const ringGeo = tGeo(new THREE.RingGeometry(0.75, 1.15, 16));
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + 0.3;
    const dist = 10 + (i % 4) * 9.5;
    const bx = cx + Math.cos(ang) * dist;
    const bz = cz + Math.sin(ang) * dist * 0.9;
    const mesh = new THREE.Mesh(bubbleGeo, bubbleMat);
    const popRing = new THREE.Mesh(
      ringGeo,
      tMat(new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0 }))
    );
    popRing.rotation.x = -Math.PI / 2;
    popRing.position.set(bx, 0.16, bz);
    group.add(mesh, popRing);
    bubbles.push({
      mesh,
      popRing,
      x: bx,
      z: bz,
      maxR: 1.15 + (i % 3) * 0.55,
      speed: 0.48 + (i % 4) * 0.12,
      phase: i * 0.77,
      popTimer: 0,
    });
  }

  // 8. Lava Lizards clinging to the volcanic crater walls!
  const lizards: WallLizard[] = [];
  const lizBodyMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0x6b1400,
      emissiveIntensity: 0.38,
      roughness: 0.48,
    })
  );
  const lizSpotMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x261215, roughness: 0.8 })
  );
  const lizEyeMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffee33 }));
  const lizPositions: Array<[number, number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.22;
    const d = 48 + (i % 2) * 4;
    lizPositions.push([cx + Math.cos(a) * d, 9 + (i % 3) * 4.5, cz + Math.sin(a) * d]);
  }
  const lizBodyGeo = tGeo(new THREE.BoxGeometry(1.15, 0.55, 2.75));
  const lizHeadGeo = tGeo(new THREE.BoxGeometry(1.05, 0.52, 1.05));
  const lizLegGeo = tGeo(new THREE.BoxGeometry(0.95, 0.24, 0.34));
  const lizTailGeo = tGeo(new THREE.ConeGeometry(0.36, 2.4, 6));
  lizTailGeo.rotateX(-Math.PI / 2);
  const lizEyeGeo = tGeo(new THREE.SphereGeometry(0.14, 8, 6));

  lizPositions.forEach(([lx, ly, lz], i) => {
    const lg = new THREE.Group();
    const body = new THREE.Mesh(lizBodyGeo, i % 2 === 0 ? lizBodyMat : lizSpotMat);
    const head = new THREE.Mesh(lizHeadGeo, lizBodyMat);
    head.position.set(0, 0.08, 1.65);
    const eyeL = new THREE.Mesh(lizEyeGeo, lizEyeMat);
    eyeL.position.set(-0.36, 0.25, 1.98);
    const eyeR = new THREE.Mesh(lizEyeGeo, lizEyeMat);
    eyeR.position.set(0.36, 0.25, 1.98);
    const legFL = new THREE.Mesh(lizLegGeo, lizSpotMat);
    legFL.position.set(-0.78, -0.1, 0.85);
    const legFR = legFL.clone();
    legFR.position.x = 0.78;
    const legBL = legFL.clone();
    legBL.position.z = -0.85;
    const legBR = legFR.clone();
    legBR.position.z = -0.85;
    const tail = new THREE.Mesh(lizTailGeo, lizBodyMat);
    tail.position.set(0, 0.0, -2.35);

    lg.add(body, head, eyeL, eyeR, legFL, legFR, legBL, legBR, tail);
    lg.position.set(lx, ly, lz);
    lg.lookAt(cx, ly - 5, cz);
    lg.scale.setScalar(1.35);
    group.add(lg);
    lizards.push({
      group: lg,
      tail,
      baseY: ly,
      phase: i * 0.9,
      speed: 1.8 + (i % 3) * 0.5,
    });
  });

  // 9. Periodic Volcanic Smoke Plumes rising from crater vents
  const smokePuffs: SmokePuff[] = [];
  const smokeGeo = tGeo(new THREE.SphereGeometry(2.6, 8, 7));
  for (let i = 0; i < 18; i++) {
    const v = ventPositions[i % Math.max(1, ventPositions.length)] ?? [cx + 42, cz];
    const m = new THREE.Mesh(smokeGeo, smokeMat.clone());
    m.visible = false;
    group.add(m);
    smokePuffs.push({
      mesh: m,
      ventX: v[0],
      ventZ: v[1],
      baseY: 22 + (i % 3) * 2,
      age: (i * 0.65) % 6.0,
      life: 5.2 + (i % 3) * 0.8,
      driftX: ((i % 5) - 2) * 1.1,
      driftZ: (((i * 3) % 5) - 2) * 1.0,
      riseSpeed: 3.4 + (i % 3) * 0.7,
    });
  }

  return {
    group,
    update: (elapsed: number, dt: number) => {
      // Scroll lava texture gently & pulse brightness
      lavaTex.offset.x = (elapsed * 0.032) % 1;
      lavaTex.offset.y = (elapsed * 0.024) % 1;

      trophyGroup.rotation.y = elapsed * 1.5;
      trophyGroup.position.y = bankTopY + 1.9 + Math.sin(elapsed * 3.0) * 0.25;

      // Update swaying chain zones
      for (let i = 0; i < swayZones.length; i++) {
        const sz = swayZones[i];
        sz.prevX = sz.currentX;
        sz.currentX = Math.sin(elapsed * sz.freq + sz.phase) * sz.amp;
      }
      for (let i = 0; i < chainLinks.length; i++) {
        const cl = chainLinks[i];
        cl.mesh.position.x = cx + (cl.swayZone ? cl.swayZone.currentX : 0);
      }
      for (let i = 0; i < treadMeshes.length; i++) {
        const tm = treadMeshes[i];
        tm.mesh.position.x = cx + (tm.swayZone ? tm.swayZone.currentX : 0);
      }
      for (let i = 0; i < hangerChains.length; i++) {
        const hc = hangerChains[i];
        hc.mesh.position.x = cx + (hc.swayZone ? hc.swayZone.currentX : 0);
      }
      for (let i = 0; i < retroPickups.length; i++) {
        const rp = retroPickups[i];
        if (rp.collected) continue;
        rp.x = cx + (rp.swayZone ? rp.swayZone.currentX : 0);
        rp.group.position.set(rp.x, rp.y + Math.sin(elapsed * 4.5 + i) * 0.28, rp.z);
        rp.group.rotation.y = elapsed * 2.8 + i;
      }

      // Update jumping skulls (erupt rhythmically above chain then sink into lava)
      for (let i = 0; i < skulls.length; i++) {
        const sk = skulls[i];
        const cyc = (elapsed * sk.speed + sk.phase) % (Math.PI * 2);
        const h = Math.sin(cyc);
        if (h > 0) {
          sk.currentY = -1.2 + Math.pow(h, 0.78) * (sk.maxY + 1.2);
          sk.active = true;
          sk.group.visible = true;
          sk.group.position.set(sk.x, sk.currentY, sk.z);
          sk.group.rotation.y = Math.sin(elapsed * 3 + sk.phase) * 0.3;
        } else {
          sk.currentY = -3.0;
          sk.active = false;
          sk.group.visible = false;
        }
      }

      // Update bouncing lava rocks
      for (let i = 0; i < rocks.length; i++) {
        const r = rocks[i];
        const u = ((elapsed * r.speed + r.phase) % 2);
        const ping = u <= 1 ? u : 2 - u;
        r.x = THREE.MathUtils.lerp(r.startX, r.endX, ping);
        r.z = THREE.MathUtils.lerp(r.startZ, r.endZ, ping);
        r.y = Math.max(0.2, Math.sin(ping * Math.PI) * r.peakY);
        r.mesh.position.set(r.x, r.y, r.z);
        r.mesh.rotation.x += dt * 2.2;
        r.mesh.rotation.z += dt * 1.7;
      }

      // Update popping lava bubbles
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const cyc = (elapsed * b.speed + b.phase) % 1.0;
        if (cyc < 0.82) {
          const grow = cyc / 0.82;
          const r = 0.25 + grow * b.maxR;
          b.mesh.visible = true;
          b.mesh.position.set(b.x, r * 0.42, b.z);
          b.mesh.scale.setScalar(r);
          (b.popRing.material as THREE.MeshBasicMaterial).opacity = 0;
        } else {
          const popP = (cyc - 0.82) / 0.18;
          b.mesh.visible = false;
          const mat = b.popRing.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, 1 - popP);
          b.popRing.scale.setScalar(b.maxR * (0.9 + popP * 1.8));
        }
      }

      // Update crater wall lizards wiggling
      for (let i = 0; i < lizards.length; i++) {
        const lz = lizards[i];
        lz.tail.rotation.y = Math.sin(elapsed * lz.speed * 2.2 + lz.phase) * 0.45;
        lz.group.position.y = lz.baseY + Math.sin(elapsed * 0.85 + lz.phase) * 0.35;
      }

      // Update periodic smoke puffs rising from vents
      for (let i = 0; i < smokePuffs.length; i++) {
        const sp = smokePuffs[i];
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.age = 0;
        }
        const p = sp.age / sp.life;
        // Only puff visibly periodically
        if (p < 0.92) {
          sp.mesh.visible = true;
          sp.mesh.position.set(
            sp.ventX + sp.driftX * sp.age,
            sp.baseY + sp.riseSpeed * sp.age,
            sp.ventZ + sp.driftZ * sp.age
          );
          const sc = 0.7 + p * 2.4;
          sp.mesh.scale.setScalar(sc);
          const mat = sp.mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.sin(p * Math.PI) * 0.44;
        } else {
          sp.mesh.visible = false;
        }
      }
    },
    getStartPos: () => ({ x: cx, y: bankTopY, z: startBankZ - 1.5 }),
    getFinishPos: () => ({ x: cx, y: bankTopY, z: finishBankZ }),
    isInArenaBounds: (x: number, z: number) =>
      Math.hypot(x - cx, z - cz) <= 78,
    sampleSurfaceAt: (
      x: number,
      z: number,
      footRadius: number
    ): EquilibrionChainHit => {
      // Start bank solid slab
      if (Math.abs(x - cx) <= 8.8 && z >= startBankZ - 5.9 && z <= startBankZ + 5.9) {
        return { hit: true, y: bankTopY, zone: 'bank', swayDx: 0 };
      }
      // Finish bank solid slab
      if (Math.abs(x - cx) <= 8.8 && z >= finishBankZ - 5.9 && z <= finishBankZ + 5.9) {
        return { hit: true, y: bankTopY, zone: 'finish', swayDx: 0 };
      }
      // Stepped high/low chain segments between banks
      const seg = getChainSegAt(z, Math.min(0.45, footRadius * 0.65));
      if (seg) {
        const centerX = cx + (seg.swayZone ? seg.swayZone.currentX : 0);
        const halfW = 1.56 + footRadius * 0.38;
        if (Math.abs(x - centerX) <= halfW) {
          const swayDx = seg.swayZone ? seg.swayZone.currentX - seg.swayZone.prevX : 0;
          return {
            hit: true,
            y: seg.y,
            zone: seg.swayZone ? 'sway' : seg.isSkull ? 'skull' : 'chain',
            swayDx,
          };
        }
      }
      return { hit: false, y: 0, zone: 'chain', swayDx: 0 };
    },
    checkHazardHit: (
      x: number,
      y: number,
      z: number,
      radius: number
    ): 'skull' | 'rock' | null => {
      for (let i = 0; i < skulls.length; i++) {
        const sk = skulls[i];
        if (!sk.active) continue;
        if (
          Math.hypot(x - sk.x, z - sk.z) <= 1.25 + radius &&
          Math.abs(y + 0.7 - sk.currentY) <= 1.45
        ) {
          return 'skull';
        }
      }
      for (let i = 0; i < rocks.length; i++) {
        const r = rocks[i];
        if (!r.nearChain) continue;
        if (
          Math.hypot(x - r.x, z - r.z) <= r.radius + radius &&
          Math.abs(y + 0.6 - r.y) <= r.radius + 0.7
        ) {
          return 'rock';
        }
      }
      return null;
    },
    checkRetroPowerUpHit: (x: number, y: number, z: number, radius: number): boolean => {
      for (let i = 0; i < retroPickups.length; i++) {
        const rp = retroPickups[i];
        if (rp.collected) continue;
        if (
          Math.hypot(x - rp.x, z - rp.z) <= 1.45 + radius &&
          Math.abs(y + 0.85 - rp.y) <= 1.85
        ) {
          rp.collected = true;
          rp.group.visible = false;
          return true;
        }
      }
      return false;
    },
    resetPowerUps: () => {
      for (let i = 0; i < retroPickups.length; i++) {
        retroPickups[i].collected = false;
        retroPickups[i].group.visible = true;
      }
    },
    getSkullThreatAhead: (z: number): boolean => {
      for (let i = 0; i < skulls.length; i++) {
        const sk = skulls[i];
        const dz = sk.z - z;
        if (dz > 0.2 && dz < 4.5 && sk.currentY > chainTopY - 2.2 && sk.currentY < chainTopY + 3.8) {
          return true;
        }
      }
      return false;
    },
    dispose: () => {
      localGeos.forEach((g) => g.dispose());
      localMats.forEach((m) => m.dispose());
      localTexs.forEach((t) => t.dispose());
    },
  };
}
