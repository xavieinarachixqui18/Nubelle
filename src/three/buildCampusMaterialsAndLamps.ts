import * as THREE from 'three';

export type CampusDayCycle = 'morning' | 'afternoon' | 'night';

/** Procedural lush grass ground texture for the exterior school campus & lawns. */
export function createGrassGroundTexture(
  maxAnisotropy: number,
  repeatX = 56,
  repeatY = 56
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6eb85c';
  ctx.fillRect(0, 0, 256, 256);

  // Soft natural meadow patches
  let seed = 48271;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 42; i++) {
    const px = rnd() * 256;
    const py = rnd() * 256;
    const rad = 16 + rnd() * 28;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(132, 208, 94, 0.34)' : 'rgba(74, 148, 66, 0.30)');
    g.addColorStop(1, 'rgba(110, 184, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp grass blade tufts
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * 256;
    const y = rnd() * 256;
    const h = 4 + rnd() * 6;
    const tilt = (rnd() - 0.5) * 4;
    ctx.strokeStyle =
      i % 5 === 0
        ? 'rgba(176, 232, 118, 0.55)'
        : i % 3 === 0
          ? 'rgba(54, 122, 50, 0.45)'
          : 'rgba(94, 174, 78, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + tilt, y - h);
    ctx.stroke();
  }

  // Tiny clover & wildflower specks
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 245, 168, 0.65)' : 'rgba(255, 255, 255, 0.48)';
    ctx.fillRect(rnd() * 254, rnd() * 254, 2.5, 2.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/** Procedural warm oak wood-plank floor texture for school classrooms & interior halls. */
export function createWoodPlankFloorTexture(
  maxAnisotropy: number,
  repeatX = 3,
  repeatY = 3
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cf965c';
  ctx.fillRect(0, 0, 256, 256);

  const plankPalette = ['#d8a169', '#cb9054', '#e0ac75', '#c4864b', '#d3995f'];
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 3) * 74;
    const cols = 3;
    const colW = 256 / cols;
    for (let k = -1; k <= cols; k++) {
      const x = k * colW + offset;
      const tone = plankPalette[(r * 3 + k + 8) % plankPalette.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);

      // Subtle wood grain streaks along each plank
      ctx.strokeStyle = 'rgba(112, 66, 28, 0.18)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 3; g++) {
        const gy = y + 6 + g * 8 + ((r + k + g) % 3);
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.bezierCurveTo(x + colW * 0.35, gy - 1.5, x + colW * 0.65, gy + 1.5, x + colW - 4, gy);
        ctx.stroke();
      }

      // Soft plank highlight bevel
      ctx.fillStyle = 'rgba(255, 236, 204, 0.22)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 2);

      // Vertical plank end seam
      ctx.fillStyle = 'rgba(84, 48, 22, 0.42)';
      ctx.fillRect(x, y, 2, rowH);
    }
    // Horizontal plank groove
    ctx.fillStyle = 'rgba(84, 48, 22, 0.46)';
    ctx.fillRect(0, y, 256, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/** Precalculated soft radial lightmap texture replacing dynamic PointLights & volumetric cones. */
export function createBakedLightPoolTexture(
  rgbColor = '255, 214, 128',
  maxAnisotropy = 2
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  grad.addColorStop(0, `rgba(255, 252, 235, 0.96)`);
  grad.addColorStop(0.28, `rgba(${rgbColor}, 0.72)`);
  grad.addColorStop(0.62, `rgba(${rgbColor}, 0.24)`);
  grad.addColorStop(1, `rgba(${rgbColor}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(2, maxAnisotropy);
  return tex;
}

/** Precalculated projected headlight beam decal texture for karts (zero dynamic SpotLights). */
export function createBakedHeadlightBeamTexture(maxAnisotropy = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(128, 250, 128, 10);
  grad.addColorStop(0, 'rgba(255, 246, 200, 0.85)');
  grad.addColorStop(0.35, 'rgba(255, 238, 175, 0.44)');
  grad.addColorStop(0.75, 'rgba(255, 230, 160, 0.14)');
  grad.addColorStop(1, 'rgba(255, 224, 150, 0)');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(96, 252);
  ctx.lineTo(160, 252);
  ctx.lineTo(246, 12);
  ctx.lineTo(10, 12);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();

  // Soft side-edge feathering
  const edgeMask = ctx.createRadialGradient(128, 170, 24, 128, 130, 130);
  edgeMask.addColorStop(0, 'rgba(255,255,255,0.2)');
  edgeMask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = edgeMask;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(2, maxAnisotropy);
  return tex;
}

/** Procedural realistic asphalt road texture with aggregate grain, wear bands & dashed lane line. */
export function createRealisticAsphaltTexture(
  maxAnisotropy: number,
  horizontal: boolean,
  repeatMain = 18
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#31353e';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle longitudinal tire wear tracks
  if (horizontal) {
    ctx.fillStyle = 'rgba(20,22,28,0.28)';
    ctx.fillRect(0, 56, 256, 36);
    ctx.fillRect(0, 164, 256, 36);
  } else {
    ctx.fillStyle = 'rgba(20,22,28,0.28)';
    ctx.fillRect(56, 0, 36, 256);
    ctx.fillRect(164, 0, 36, 256);
  }

  // Asphalt mineral aggregate speckle
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 2200; i++) {
    const px = rnd() * 256;
    const py = rnd() * 256;
    const shade = rnd();
    ctx.fillStyle =
      shade > 0.72
        ? 'rgba(130,138,150,0.24)'
        : shade < 0.25
          ? 'rgba(12,14,18,0.38)'
          : 'rgba(68,74,86,0.22)';
    const sz = shade > 0.9 ? 2 : 1.5;
    ctx.fillRect(px, py, sz, sz);
  }

  // Faint road cracks for authentic asphalt feel
  ctx.strokeStyle = 'rgba(14,16,20,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 40);
  ctx.lineTo(54, 58);
  ctx.lineTo(72, 52);
  ctx.moveTo(180, 190);
  ctx.lineTo(205, 174);
  ctx.lineTo(222, 185);
  ctx.stroke();

  // Crisp edge curb lines + dashed center lane line
  ctx.fillStyle = 'rgba(235,238,245,0.45)';
  if (horizontal) {
    ctx.fillRect(0, 10, 256, 4);
    ctx.fillRect(0, 242, 256, 4);
    ctx.fillStyle = 'rgba(255,216,77,0.88)';
    ctx.fillRect(28, 124, 88, 8);
    ctx.fillRect(156, 124, 72, 8);
  } else {
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);
    ctx.fillStyle = 'rgba(255,216,77,0.88)';
    ctx.fillRect(124, 28, 8, 88);
    ctx.fillRect(124, 156, 8, 72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(horizontal ? repeatMain : 1, horizontal ? 1 : repeatMain);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

export interface CampusLuminariasSystem {
  group: THREE.Group;
  updateDayCycle: (cycle: CampusDayCycle, elapsed: number) => void;
}

/**
 * Composite street & campus luminarias using precalculated baked lightmap pools
 * and emissive globes (zero dynamic PointLights for high framerate).
 */
export function buildCampusLuminarias(deps: {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex?: <T extends THREE.Texture>(t: T) => T;
}): CampusLuminariasSystem {
  const { trackGeo, trackMat, trackTex } = deps;
  const group = new THREE.Group();
  group.name = 'CampusLuminarias';

  const bakedPoolTex = createBakedLightPoolTexture('255, 206, 108', 2);
  if (trackTex) trackTex(bakedPoolTex);

  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262b36, metalness: 0.72, roughness: 0.36 })
  );
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffc857,
      emissiveIntensity: 0.08,
      roughness: 0.15,
      metalness: 0.1,
    })
  );
  const poolMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: bakedPoolTex,
      color: 0xffd97d,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: bakedPoolTex,
      color: 0xffd470,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  // Shared geometries for minimal draw overhead
  const baseGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.65, 8));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.14, 0.16));
  const hoodGeo = trackGeo(new THREE.ConeGeometry(0.56, 0.42, 8));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const poolGeo = trackGeo(new THREE.PlaneGeometry(11.0, 11.0));
  poolGeo.rotateX(-Math.PI / 2);
  const haloGeo = trackGeo(new THREE.PlaneGeometry(3.2, 3.2));

  // Strategic positions covering surrounding streets + key campus zones + OXXO park
  const lampSpecs: Array<[number, number, number]> = [
    // North road sidewalk
    [-78, -86, 0],
    [-26, -86, 0],
    [26, -86, 0],
    [78, -86, 0],
    // South road sidewalk
    [-78, 86, Math.PI],
    [-26, 86, Math.PI],
    [26, 86, Math.PI],
    [78, 86, Math.PI],
    // West road sidewalk
    [-108, -46, Math.PI / 2],
    [-108, 4, Math.PI / 2],
    [-108, 52, Math.PI / 2],
    // School courtyard walkways & central plaza
    [-18, -38, 0],
    [-18, 2, 0],
    [-18, 42, 0],
    [32, -26, Math.PI],
    [32, 26, Math.PI],
    // Outside OXXO Park Lobby
    [176, -22, Math.PI / 2],
    [194, -22, -Math.PI / 2],
  ];

  const poolMeshes: THREE.Mesh[] = [];
  lampSpecs.forEach(([lx, lz, yaw]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    lg.rotation.y = yaw;

    const base = new THREE.Mesh(baseGeo, ironMat);
    base.position.y = 0.32;
    const pole = new THREE.Mesh(poleGeo, ironMat);
    pole.position.y = 3.4;
    pole.castShadow = false;
    const arm = new THREE.Mesh(armGeo, ironMat);
    arm.position.set(0.62, 6.42, 0);
    const hood = new THREE.Mesh(hoodGeo, ironMat);
    hood.position.set(1.18, 6.26, 0);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(1.18, 5.96, 0);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(1.18, 5.9, 0);
    halo.rotation.y = Math.PI / 4;
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(1.18, 0.04, 0);
    pool.visible = false;
    halo.visible = false;
    poolMeshes.push(pool, halo);

    lg.add(base, pole, arm, hood, bulb, halo, pool);
    group.add(lg);
  });

  let currentPower = 0;

  return {
    group,
    updateDayCycle: (cycle: CampusDayCycle, elapsed: number) => {
      const targetPower = cycle === 'night' ? 1.0 : 0.0;
      currentPower += (targetPower - currentPower) * 0.1;
      const flicker = cycle === 'night' ? 0.96 + Math.sin(elapsed * 5.2) * 0.04 : 1.0;

      bulbMat.emissiveIntensity = currentPower * 2.3 * flicker;
      poolMat.opacity = currentPower * 0.42 * flicker;
      haloMat.opacity = currentPower * 0.34 * flicker;
      const showPools = currentPower > 0.02;
      for (let i = 0; i < poolMeshes.length; i++) {
        poolMeshes[i].visible = showPools;
      }
    },
  };
}
