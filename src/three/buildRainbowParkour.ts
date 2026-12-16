import * as THREE from 'three';
import type { ElevatedSurface } from './buildSchoolWorld';
import { AABB, RAINBOW_PARKOUR_ARENA } from './schoolMapData';

export interface RainbowParkourSystem {
  group: THREE.Group;
  update: (elapsed: number) => void;
  getStartPos: () => { x: number; y: number; z: number };
  getCheckpointPos: () => { x: number; y: number; z: number };
  getFinishCloudPos: () => THREE.Vector3;
  setCloudCollectedCooldown: (seconds: number) => void;
  getPlatformProgress: (x: number, y: number, z: number) => number;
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

    // Subtle Roblox plastic highlight & edge bevel
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);

    // Classic 2x2 Roblox circular studs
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

    ctx.fillStyle = 'rgba(25, 16, 48, 0.78)';
    ctx.fillRect(10, 10, 492, 140);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 132);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText(title, 256, 62);

    ctx.fillStyle = '#ffe566';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(subtitle, 256, 114);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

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

  // One glossy Roblox-stud material per rainbow color
  const rainbowMats = RAINBOW_HEX.map((hex) => {
    const tex = createRobloxStudTexture(hex, maxAnisotropy, trackTex);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.28,
        metalness: 0.08,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.12,
      })
    );
  });

  const whiteGlossMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      emissive: 0xdff6ff,
      emissiveIntensity: 0.2,
    })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd83b,
      roughness: 0.22,
      metalness: 0.35,
      emissive: 0xffaa00,
      emissiveIntensity: 0.28,
    })
  );

  // Safety soft landing floor underneath the entire parkour lane
  const safetyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4ecff,
      roughness: 0.65,
    })
  );
  const safetyFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(18, 0.16, 98)),
    safetyMat
  );
  safetyFloor.position.set(0, 0.04, 232);
  safetyFloor.receiveShadow = true;
  addDarkEdges(safetyFloor);
  arenaGroup.add(safetyFloor);

  // Rainbow side lane rails / borders
  const borderLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.55, 0.36, 98)),
    rainbowMats[0]
  );
  borderLeft.position.set(-8.8, 0.18, 232);
  const borderRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.55, 0.36, 98)),
    rainbowMats[4]
  );
  borderRight.position.set(8.8, 0.18, 232);
  arenaGroup.add(borderLeft, borderRight);

  // 1. Start Platform (Z = 190, Top Y = 0.7)
  const startTopY = 0.7;
  const startPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, startTopY, 6.4)),
    rainbowMats[3]
  );
  startPad.position.set(RAINBOW_PARKOUR_ARENA.startX, startTopY / 2, RAINBOW_PARKOUR_ARENA.startZ);
  startPad.castShadow = true;
  startPad.receiveShadow = true;
  addDarkEdges(startPad);
  arenaGroup.add(startPad);

  elevatedSurfaces.push({
    minX: RAINBOW_PARKOUR_ARENA.startX - 4.3,
    maxX: RAINBOW_PARKOUR_ARENA.startX + 4.3,
    minZ: RAINBOW_PARKOUR_ARENA.startZ - 3.2,
    maxZ: RAINBOW_PARKOUR_ARENA.startZ + 3.2,
    getHeight: () => startTopY,
  });

  // Start Roblox Rainbow Archway + Banner
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.7, 5.4, 0.7));
  const pillarL = new THREE.Mesh(pillarGeo, rainbowMats[0]);
  pillarL.position.set(-3.4, 3.0, RAINBOW_PARKOUR_ARENA.startZ - 1.6);
  const pillarR = new THREE.Mesh(pillarGeo, rainbowMats[4]);
  pillarR.position.set(3.4, 3.0, RAINBOW_PARKOUR_ARENA.startZ - 1.6);
  addDarkEdges(pillarL);
  addDarkEdges(pillarR);

  const bannerTex = createSignBannerTexture(
    'PARKOUR ARCOÍRIS',
    '☁️ ¡Llega a la Nube Voladora (1:30)!',
    trackTex,
    maxAnisotropy
  );
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35 })
  );
  const bannerBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.8, 2.0, 0.45)),
    bannerMat
  );
  bannerBox.position.set(0, 6.0, RAINBOW_PARKOUR_ARENA.startZ - 1.6);
  addDarkEdges(bannerBox);
  arenaGroup.add(pillarL, pillarR, bannerBox);

  // 2. 12 Moving Vertical-Oscillating Rainbow Roblox Platforms
  const platformSpecs: Array<{
    cx: number;
    cz: number;
    w: number;
    d: number;
    baseY: number;
    amp: number;
    speed: number;
    phase: number;
    colorIdx: number;
    isCheckpoint?: boolean;
  }> = [
    { cx: 0, cz: 197.2, w: 4.8, d: 4.2, baseY: 1.55, amp: 0.7, speed: 1.5, phase: 0.0, colorIdx: 0 },
    { cx: -2.1, cz: 203.2, w: 4.6, d: 4.0, baseY: 2.2, amp: 0.9, speed: 1.7, phase: 1.1, colorIdx: 1 },
    { cx: 1.9, cz: 209.4, w: 4.6, d: 4.0, baseY: 2.75, amp: 1.0, speed: 1.85, phase: 2.2, colorIdx: 2 },
    { cx: -1.6, cz: 215.6, w: 4.5, d: 4.0, baseY: 3.25, amp: 1.1, speed: 1.9, phase: 0.7, colorIdx: 3 },
    { cx: 2.0, cz: 221.8, w: 4.5, d: 4.0, baseY: 3.7, amp: 1.1, speed: 2.0, phase: 1.8, colorIdx: 4 },
    // Checkpoint pad (index 5)
    {
      cx: RAINBOW_PARKOUR_ARENA.checkpointX,
      cz: RAINBOW_PARKOUR_ARENA.checkpointZ,
      w: 6.4,
      d: 5.0,
      baseY: RAINBOW_PARKOUR_ARENA.checkpointY,
      amp: 0.45,
      speed: 1.35,
      phase: 0.4,
      colorIdx: 5,
      isCheckpoint: true,
    },
    { cx: -2.3, cz: 235.6, w: 4.4, d: 3.9, baseY: 4.65, amp: 1.2, speed: 2.05, phase: 2.6, colorIdx: 6 },
    { cx: 2.3, cz: 241.6, w: 4.4, d: 3.9, baseY: 5.15, amp: 1.25, speed: 2.1, phase: 0.9, colorIdx: 0 },
    { cx: -1.8, cz: 247.6, w: 4.3, d: 3.8, baseY: 5.65, amp: 1.3, speed: 2.15, phase: 2.0, colorIdx: 1 },
    { cx: 1.8, cz: 253.6, w: 4.3, d: 3.8, baseY: 6.1, amp: 1.25, speed: 2.2, phase: 3.1, colorIdx: 2 },
    { cx: -1.2, cz: 259.6, w: 4.4, d: 3.8, baseY: 6.5, amp: 1.15, speed: 2.1, phase: 1.3, colorIdx: 3 },
    { cx: 0.8, cz: 265.2, w: 4.6, d: 3.9, baseY: 6.85, amp: 0.95, speed: 1.9, phase: 2.4, colorIdx: 4 },
  ];

  const movingPlatforms: MovingPlatform[] = [];

  platformSpecs.forEach((spec, idx) => {
    const pGroup = new THREE.Group();
    const thickness = 0.85;
    pGroup.position.set(spec.cx, spec.baseY - thickness / 2, spec.cz);

    const block = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.w, thickness, spec.d)),
      rainbowMats[spec.colorIdx % rainbowMats.length]
    );
    block.castShadow = true;
    block.receiveShadow = true;
    addDarkEdges(block);
    pGroup.add(block);

    // Glowing neon under-trim strip so player clearly reads height & motion
    const underTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.w + 0.14, 0.16, spec.d + 0.14)),
      whiteGlossMat
    );
    underTrim.position.y = -thickness / 2 + 0.08;
    pGroup.add(underTrim);

    if (spec.isCheckpoint) {
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 10)),
        woodMat
      );
      pole.position.set(-spec.w / 2 + 0.55, thickness / 2 + 1.4, 0);
      const flag = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 0.65, 0.1)),
        goldMat
      );
      flag.position.set(-spec.w / 2 + 1.12, thickness / 2 + 2.4, 0);
      pGroup.add(pole, flag);
    }

    arenaGroup.add(pGroup);

    const mp: MovingPlatform = {
      meshGroup: pGroup,
      cx: spec.cx,
      cz: spec.cz,
      width: spec.w,
      depth: spec.d,
      thickness,
      baseY: spec.baseY,
      amp: spec.amp,
      speed: spec.speed,
      phase: spec.phase,
      currentY: spec.baseY,
      isCheckpoint: Boolean(spec.isCheckpoint),
    };
    movingPlatforms.push(mp);

    // Register dynamic height surface
    elevatedSurfaces.push({
      minX: spec.cx - spec.w / 2,
      maxX: spec.cx + spec.w / 2,
      minZ: spec.cz - spec.d / 2,
      maxZ: spec.cz + spec.d / 2,
      getHeight: () => mp.currentY,
    });

    void idx;
  });

  // 3. Finish Platform (Z = 272, Top Y = 7.2) + Floating Cloud Reward
  const endY = RAINBOW_PARKOUR_ARENA.endY;
  const finishGroup = new THREE.Group();
  finishGroup.position.set(RAINBOW_PARKOUR_ARENA.endX, endY / 2, RAINBOW_PARKOUR_ARENA.endZ);

  const finishBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.2, endY, 8.2)),
    rainbowMats[5]
  );
  finishBase.castShadow = true;
  finishBase.receiveShadow = true;
  addDarkEdges(finishBase);

  const finishTopRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.45, 0.42, 8.45)),
    goldMat
  );
  finishTopRim.position.y = endY / 2 - 0.18;
  addDarkEdges(finishTopRim);
  finishGroup.add(finishBase, finishTopRim);

  // Rainbow Finish Banner
  const finishBannerTex = createSignBannerTexture(
    '☁️ ¡META DEL PARKOUR!',
    'Toca la Nube para flotar 1 min 30 s',
    trackTex,
    maxAnisotropy
  );
  const finishBanner = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.6, 1.8, 0.36)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.35 }))
  );
  finishBanner.position.set(0, endY / 2 + 4.4, 3.3);
  addDarkEdges(finishBanner);
  const fpL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 4.6, 0.45)), goldMat);
  fpL.position.set(-3.4, endY / 2 + 2.3, 3.3);
  const fpR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 4.6, 0.45)), goldMat);
  fpR.position.set(3.4, endY / 2 + 2.3, 3.3);
  finishGroup.add(finishBanner, fpL, fpR);

  arenaGroup.add(finishGroup);

  elevatedSurfaces.push({
    minX: RAINBOW_PARKOUR_ARENA.endX - 4.6,
    maxX: RAINBOW_PARKOUR_ARENA.endX + 4.6,
    minZ: RAINBOW_PARKOUR_ARENA.endZ - 4.1,
    maxZ: RAINBOW_PARKOUR_ARENA.endZ + 4.1,
    getHeight: () => endY,
  });

  // Multi-part 3D Fluffy Cloud Collectible on Finish Platform
  const cloudRewardGroup = new THREE.Group();
  cloudRewardGroup.position.set(RAINBOW_PARKOUR_ARENA.endX, endY + 1.55, RAINBOW_PARKOUR_ARENA.endZ);

  const cloudPuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      emissive: 0xcbeeff,
      emissiveIntensity: 0.38,
    })
  );
  const cloudPuffs: Array<[number, number, number, number]> = [
    [0, 0.1, 0, 1.05],
    [-0.95, -0.08, 0.12, 0.78],
    [0.95, -0.08, -0.1, 0.78],
    [-0.45, 0.42, -0.2, 0.7],
    [0.48, 0.4, 0.22, 0.68],
    [0, -0.12, 0.65, 0.62],
    [0, -0.12, -0.65, 0.62],
  ];
  for (const [px, py, pz, r] of cloudPuffs) {
    const puff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(r, 14, 12)),
      cloudPuffMat
    );
    puff.position.set(px, py, pz);
    puff.castShadow = true;
    cloudRewardGroup.add(puff);
  }

  const haloRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.65, 0.11, 10, 28)),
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

      if (cloudCooldown > 0) {
        cloudCooldown = Math.max(0, cloudCooldown - dt);
      }

      const bob = Math.sin(elapsed * 2.6) * 0.28;
      cloudRewardGroup.position.y = endY + 1.55 + bob;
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
    getCheckpointPos: () => {
      const cp = movingPlatforms[5];
      return {
        x: RAINBOW_PARKOUR_ARENA.checkpointX,
        y: cp ? cp.currentY : RAINBOW_PARKOUR_ARENA.checkpointY,
        z: RAINBOW_PARKOUR_ARENA.checkpointZ,
      };
    },
    getFinishCloudPos: () =>
      new THREE.Vector3(
        RAINBOW_PARKOUR_ARENA.endX,
        endY + 1.4,
        RAINBOW_PARKOUR_ARENA.endZ
      ),
    setCloudCollectedCooldown: (seconds: number) => {
      cloudCooldown = Math.max(cloudCooldown, seconds);
    },
    getPlatformProgress: (x: number, y: number, z: number) => {
      for (let i = movingPlatforms.length - 1; i >= 0; i--) {
        const mp = movingPlatforms[i];
        if (
          Math.abs(x - mp.cx) <= mp.width * 0.52 &&
          Math.abs(z - mp.cz) <= mp.depth * 0.52 &&
          Math.abs(y - mp.currentY) <= 1.25
        ) {
          return i;
        }
      }
      return -1;
    },
    isInCourseBounds: (x: number, z: number) =>
      Math.abs(x) <= 9.5 && z >= 184 && z <= 281,
  };
}
