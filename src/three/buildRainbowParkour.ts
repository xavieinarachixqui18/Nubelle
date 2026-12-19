import * as THREE from 'three';
import type { ElevatedSurface } from './buildSchoolWorld';
import { AABB, RAINBOW_PARKOUR_ARENA } from './schoolMapData';

export interface RainbowParkourSystem {
  group: THREE.Group;
  update: (elapsed: number) => void;
  getStartPos: () => { x: number; y: number; z: number };
  getCheckpointPos: (checkpointIdx?: number) => { x: number; y: number; z: number };
  getFinishCloudPos: () => THREE.Vector3;
  setCloudCollectedCooldown: (seconds: number) => void;
  getPlatformProgress: (x: number, y: number, z: number) => number;
  getCheckpointReached: (x: number, y: number, z: number) => number;
  getTotalCheckpoints: () => number;
  isInCourseBounds: (x: number, z: number) => boolean;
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

interface MovingPlatform {
  meshGroup: THREE.Group;
  cx: number;
  cz: number;
  width: number;
  depth: number;
  thickness: number;
  baseY: number;
  amp: number;
  speed: number;
  phase: number;
  currentY: number;
  isCheckpoint: boolean;
  checkpointNumber: number;
}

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

    ctx.strokeStyle = 'rgba(255,255,255,0.44)';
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
      ctx.arc(sx, sy + 2, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, sy, 18, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${Math.min(255, r + 28)},${Math.min(255, g + 28)},${Math.min(255, b + 28)},0.95)`;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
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

    ctx.fillStyle = 'rgba(25, 16, 48, 0.8)';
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

/**
 * Generates an epic 10x-longer (~940m path, 100+ vivid moving platforms) serpentine
 * Rainbow Roblox-style parkour course with 7 checkpoints and the 1m30s Cloud Reward.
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

  // Shared unit geometry + 7 glossy Roblox-stud rainbow materials for silky mobile FPS
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 3.1, 8));
  const flagGeo = trackGeo(new THREE.BoxGeometry(1.35, 0.72, 0.12));

  const rainbowMats = RAINBOW_HEX.map((hex) => {
    const tex = createRobloxStudTexture(hex, maxAnisotropy, trackTex);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.28,
        metalness: 0.08,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.14,
      })
    );
  });

  const whiteGlossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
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
      roughness: 0.68,
    })
  );

  // Wide soft landing meadow deck beneath the entire 10x serpentine parkour arena
  const safetyFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(256, 0.16, 134)),
    safetyMat
  );
  safetyFloor.position.set(0, 0.04, 224);
  safetyFloor.receiveShadow = true;
  arenaGroup.add(safetyFloor);

  // Approach walkway connecting central campus south road right to the parkour start!
  const approachWalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10, 0.14, 42)),
    rainbowMats[4]
  );
  approachWalk.position.set(0, 0.05, 136);
  approachWalk.receiveShadow = true;
  arenaGroup.add(approachWalk);

  // Rainbow outer perimeter rails framing the 10x course clearly
  const railSpecs: Array<[number, number, number, number, number]> = [
    [0, 157, 256, 0.6, 0],
    [0, 291, 256, 0.6, 4],
    [-128, 224, 0.6, 134, 2],
    [128, 224, 0.6, 134, 6],
  ];
  for (const [rx, rz, rw, rd, cIdx] of railSpecs) {
    const rail = new THREE.Mesh(unitBoxGeo, rainbowMats[cIdx]);
    rail.scale.set(rw, 0.48, rd);
    rail.position.set(rx, 0.24, rz);
    arenaGroup.add(rail);
  }

  // 1. Grand Visible Entrance Platform (directly south of the school plaza gap at x=0, z=150)
  const startTopY = 0.72;
  const startPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.4, startTopY, 8.2)),
    rainbowMats[3]
  );
  startPad.position.set(RAINBOW_PARKOUR_ARENA.startX, startTopY / 2, RAINBOW_PARKOUR_ARENA.startZ);
  startPad.castShadow = true;
  startPad.receiveShadow = true;
  addDarkEdges(startPad);
  arenaGroup.add(startPad);

  elevatedSurfaces.push({
    minX: RAINBOW_PARKOUR_ARENA.startX - 5.2,
    maxX: RAINBOW_PARKOUR_ARENA.startX + 5.2,
    minZ: RAINBOW_PARKOUR_ARENA.startZ - 4.1,
    maxZ: RAINBOW_PARKOUR_ARENA.startZ + 4.1,
    getHeight: () => startTopY,
  });

  // Giant Rainbow Start Arch + Glowing Sky Beacon so players ALWAYS spot the parkour!
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.95, 7.6, 0.95));
  const pillarL = new THREE.Mesh(pillarGeo, rainbowMats[0]);
  pillarL.position.set(-4.3, 4.1, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  const pillarR = new THREE.Mesh(pillarGeo, rainbowMats[4]);
  pillarR.position.set(4.3, 4.1, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  addDarkEdges(pillarL);
  addDarkEdges(pillarR);

  const bannerTex = createSignBannerTexture(
    'PARKOUR ARCOÍRIS 10X',
    '☁️ ¡+100 Plataformas · Nube Voladora 1:30!',
    trackTex,
    maxAnisotropy
  );
  const bannerBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.4, 2.5, 0.55)),
    trackMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.3 }))
  );
  bannerBox.position.set(0, 8.2, RAINBOW_PARKOUR_ARENA.startZ - 2.2);
  addDarkEdges(bannerBox);

  // Overhead rainbow arch rings above start so it stands out across the whole city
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

  // Tall rotating beacon star above the entrance arch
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

  // 2. Build 10x-Longer Serpentine Path (~940 meters total across 4 long lanes + connectors!)
  // Waypoints: Start (0, 150) -> South to (0, 174) -> West to (-112, 174)
  //   -> Lane 1 East (-112, 174) -> (112, 174)  [224m]
  //   -> Turn 1 South (112, 174) -> (112, 206)  [32m]
  //   -> Lane 2 West (112, 206) -> (-112, 206)  [224m]
  //   -> Turn 2 South (-112, 206) -> (-112, 238) [32m]
  //   -> Lane 3 East (-112, 238) -> (112, 238)  [224m]
  //   -> Turn 3 South (112, 238) -> (112, 274)  [36m]
  //   -> Lane 4 West (112, 274) -> (-90, 274)   [202m] -> Finish Cloud (-96, 274)
  // Total = 24 + 112 + 224 + 32 + 224 + 32 + 224 + 36 + 202 ≈ 1,110 meters! (~13x longer!)
  const waypoints: Array<[number, number]> = [
    [0, 156],
    [0, 174],
    [-112, 174],
    [112, 174],
    [112, 206],
    [-112, 206],
    [-112, 238],
    [112, 238],
    [112, 274],
    [-86, 274],
  ];

  // Sample moving platforms every ~7.6m along the serpentine path with lively zig-zag offsets
  const platformPoints: Array<{ cx: number; cz: number; baseY: number; isCheckpoint: boolean }> = [];
  let totalDist = 0;
  const stepDist = 7.4;
  for (let s = 0; s < waypoints.length - 1; s++) {
    const [ax, az] = waypoints[s];
    const [bx, bz] = waypoints[s + 1];
    const segLen = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.round(segLen / stepDist));
    const dx = (bx - ax) / segLen;
    const dz = (bz - az) / segLen;
    // Perpendicular vector for fun Roblox zig-zag weaving
    const px = -dz;
    const pz = dx;
    for (let i = 1; i <= steps; i++) {
      const f = i / steps;
      const idxGlobal = platformPoints.length;
      const isCorner = i === steps;
      const zig = isCorner ? 0 : (idxGlobal % 2 === 0 ? 1 : -1) * 2.1;
      const cx = ax + (bx - ax) * f + px * zig;
      const cz = az + (bz - az) * f + pz * zig;
      totalDist += segLen / steps;
      const baseY = 1.6 + Math.min(7.4, (totalDist / 1000) * 7.4);
      const isCheckpoint = isCorner || (idxGlobal > 0 && idxGlobal % 16 === 0);
      platformPoints.push({ cx, cz, baseY, isCheckpoint });
    }
  }

  const movingPlatforms: MovingPlatform[] = [];
  const checkpointPlatforms: MovingPlatform[] = [];

  platformPoints.forEach((pt, idx) => {
    const isCp = pt.isCheckpoint;
    const w = isCp ? 6.4 : 4.5 + (idx % 3 === 0 ? 0.5 : 0);
    const d = isCp ? 6.4 : 4.3 + ((idx + 1) % 3 === 0 ? 0.45 : 0);
    const thickness = 0.85;
    const amp = isCp ? 0.35 : 0.72 + (idx % 5) * 0.14;
    const speed = isCp ? 1.15 : 1.45 + (idx % 4) * 0.22;
    const phase = idx * 0.73;

    const pGroup = new THREE.Group();
    pGroup.position.set(pt.cx, pt.baseY - thickness / 2, pt.cz);

    const blockMat = rainbowMats[idx % rainbowMats.length];
    const block = new THREE.Mesh(unitBoxGeo, blockMat);
    block.scale.set(w, thickness, d);
    block.receiveShadow = true;
    pGroup.add(block);

    const underTrim = new THREE.Mesh(unitBoxGeo, isCp ? goldMat : whiteGlossMat);
    underTrim.scale.set(w + 0.18, 0.18, d + 0.18);
    underTrim.position.y = -thickness / 2 + 0.08;
    pGroup.add(underTrim);

    let cpNum = -1;
    if (isCp) {
      cpNum = checkpointPlatforms.length;
      const pole = new THREE.Mesh(poleGeo, woodMat);
      pole.position.set(-w * 0.36, thickness / 2 + 1.55, 0);
      const flag = new THREE.Mesh(flagGeo, goldMat);
      flag.position.set(-w * 0.36 + 0.68, thickness / 2 + 2.65, 0);
      pGroup.add(pole, flag);
    }

    arenaGroup.add(pGroup);

    const mp: MovingPlatform = {
      meshGroup: pGroup,
      cx: pt.cx,
      cz: pt.cz,
      width: w,
      depth: d,
      thickness,
      baseY: pt.baseY,
      amp,
      speed,
      phase,
      currentY: pt.baseY,
      isCheckpoint: isCp,
      checkpointNumber: cpNum,
    };
    movingPlatforms.push(mp);
    if (isCp) checkpointPlatforms.push(mp);

    elevatedSurfaces.push({
      minX: pt.cx - w / 2,
      maxX: pt.cx + w / 2,
      minZ: pt.cz - d / 2,
      maxZ: pt.cz + d / 2,
      getHeight: () => mp.currentY,
    });
  });

  // 3. Finish Sky Platform at (-96, 274) + Floating Cloud Reward (1m30s)
  const endY = RAINBOW_PARKOUR_ARENA.endY;
  const finishGroup = new THREE.Group();
  finishGroup.position.set(RAINBOW_PARKOUR_ARENA.endX, endY / 2, RAINBOW_PARKOUR_ARENA.endZ);

  const finishBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, endY, 10.6)),
    rainbowMats[5]
  );
  finishBase.receiveShadow = true;
  addDarkEdges(finishBase);

  const finishTopRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.9, 0.48, 10.9)),
    goldMat
  );
  finishTopRim.position.y = endY / 2 - 0.2;
  addDarkEdges(finishTopRim);
  finishGroup.add(finishBase, finishTopRim);

  const finishBannerTex = createSignBannerTexture(
    '☁️ ¡META PARKOUR 10X!',
    'Toca la Nube para flotar 1 min 30 s',
    trackTex,
    maxAnisotropy
  );
  const finishBanner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.8, 2.1, 0.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.3 }))
  );
  finishBanner.position.set(-1.5, endY / 2 + 4.8, 0);
  finishBanner.rotation.y = Math.PI / 2;
  addDarkEdges(finishBanner);
  const fpL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 5.2, 0.5)), goldMat);
  fpL.position.set(-1.5, endY / 2 + 2.6, -4.1);
  const fpR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 5.2, 0.5)), goldMat);
  fpR.position.set(-1.5, endY / 2 + 2.6, 4.1);
  finishGroup.add(finishBanner, fpL, fpR);
  arenaGroup.add(finishGroup);

  elevatedSurfaces.push({
    minX: RAINBOW_PARKOUR_ARENA.endX - 5.3,
    maxX: RAINBOW_PARKOUR_ARENA.endX + 5.3,
    minZ: RAINBOW_PARKOUR_ARENA.endZ - 5.3,
    maxZ: RAINBOW_PARKOUR_ARENA.endZ + 5.3,
    getHeight: () => endY,
  });

  // Multi-part 3D Fluffy Cloud Collectible on Finish Platform
  const cloudRewardGroup = new THREE.Group();
  cloudRewardGroup.position.set(RAINBOW_PARKOUR_ARENA.endX, endY + 1.6, RAINBOW_PARKOUR_ARENA.endZ);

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

      for (let i = 0; i < movingPlatforms.length; i++) {
        const mp = movingPlatforms[i];
        mp.currentY = mp.baseY + Math.sin(elapsed * mp.speed + mp.phase) * mp.amp;
        mp.meshGroup.position.y = mp.currentY - mp.thickness / 2;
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
    getFinishCloudPos: () =>
      new THREE.Vector3(
        RAINBOW_PARKOUR_ARENA.endX,
        endY + 1.5,
        RAINBOW_PARKOUR_ARENA.endZ
      ),
    setCloudCollectedCooldown: (seconds: number) => {
      cloudCooldown = Math.max(cloudCooldown, seconds);
    },
    getPlatformProgress: (x: number, y: number, z: number) => {
      for (let i = movingPlatforms.length - 1; i >= 0; i--) {
        const mp = movingPlatforms[i];
        if (
          Math.abs(x - mp.cx) <= mp.width * 0.55 &&
          Math.abs(z - mp.cz) <= mp.depth * 0.55 &&
          Math.abs(y - mp.currentY) <= 1.35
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
          Math.abs(x - cp.cx) <= cp.width * 0.56 &&
          Math.abs(z - cp.cz) <= cp.depth * 0.56 &&
          Math.abs(y - cp.currentY) <= 1.4
        ) {
          return i;
        }
      }
      return -1;
    },
    getTotalCheckpoints: () => checkpointPlatforms.length,
    isInCourseBounds: (x: number, z: number) =>
      Math.abs(x) <= 129 && z >= 157 && z <= 292,
  };
}
