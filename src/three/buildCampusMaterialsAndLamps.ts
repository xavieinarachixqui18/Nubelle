import * as THREE from 'three';

export type CampusDayCycle = 'morning' | 'afternoon' | 'night';

/** Procedural rocky cobblestone texture for the school courtyard & grounds. */
export function createCobblestoneCourtyardTexture(
  maxAnisotropy: number,
  repeatX = 16,
  repeatY = 14
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Mortar grout base
  ctx.fillStyle = '#c8bfc6';
  ctx.fillRect(0, 0, 256, 256);

  const stonePalette = ['#f2e8ed', '#e8dce4', '#dfd4dc', '#ede3e0', '#e3d9e6', '#d8ccd5'];
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 18;
    const cols = 6;
    const colW = 256 / cols;
    for (let k = -1; k <= cols; k++) {
      const seed = (r * 31 + (k + 4) * 17) % 100;
      const jitterW = ((seed % 5) - 2) * 1.6;
      const x = k * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6 + jitterW;
      const h = rowH - 6;

      ctx.fillStyle = stonePalette[(r * 5 + k + 12) % stonePalette.length];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();

      // Subtle bevel highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 2);
      ctx.lineTo(x + w - 6, y + 2);
      ctx.stroke();

      // Subtle stone shadow bottom
      ctx.strokeStyle = 'rgba(110,95,112,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + h - 1);
      ctx.lineTo(x + w - 6, y + h - 1);
      ctx.stroke();

      // Mineral grain speckles
      for (let s = 0; s < 5; s++) {
        const sx = x + 6 + ((seed * (s + 3) * 7) % Math.max(8, Math.floor(w - 12)));
        const sy = y + 5 + ((seed * (s + 5) * 11) % Math.max(6, Math.floor(h - 10)));
        ctx.fillStyle = s % 2 === 0 ? 'rgba(120,105,120,0.18)' : 'rgba(255,255,255,0.32)';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/** Procedural chiseled stone paver texture for sidewalks & walkways. */
export function createStonePaverTexture(
  maxAnisotropy: number,
  repeatX = 12,
  repeatY = 10,
  tintHex = '#e6dce8'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9aa0ad';
  ctx.fillRect(0, 0, 256, 256);

  const tiles = 4;
  const step = 256 / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let k = 0; k < tiles; k++) {
      const shift = r % 2 === 0 ? 0 : step * 0.5;
      for (let wrap = -1; wrap <= 1; wrap++) {
        const x = k * step + shift + wrap * 256 + 2;
        const y = r * step + 2;
        if (x > 256 || x + step < 0) continue;
        ctx.fillStyle = tintHex;
        ctx.fillRect(x, y, step - 4, step - 4);
        ctx.fillStyle = (r + k) % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(80,85,105,0.08)';
        ctx.fillRect(x, y, step - 4, step - 4);
        ctx.fillStyle = 'rgba(70,75,95,0.14)';
        for (let g = 0; g < 12; g++) {
          const gx = x + ((r * 37 + k * 53 + g * 19) % (step - 8)) + 2;
          const gy = y + ((r * 23 + k * 41 + g * 29) % (step - 8)) + 2;
          ctx.fillRect(gx, gy, 2, 2);
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(4, maxAnisotropy);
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
 * Real composite street & courtyard luminarias (shared geometries/materials for performance)
 * with a lean pool of 6 dynamic PointLights that smoothly power on at afternoon/night.
 */
export function buildCampusLuminarias(deps: {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}): CampusLuminariasSystem {
  const { trackGeo, trackMat } = deps;
  const group = new THREE.Group();
  group.name = 'CampusLuminarias';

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
      color: 0xffd97d,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );

  // Shared geometries for minimal draw overhead
  const baseGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.65, 8));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(1.45, 0.14, 0.16));
  const hoodGeo = trackGeo(new THREE.ConeGeometry(0.56, 0.42, 8));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.28, 10, 8));
  const poolGeo = trackGeo(new THREE.CircleGeometry(4.4, 16));
  poolGeo.rotateX(-Math.PI / 2);

  // Strategic positions covering surrounding streets + key campus courtyard zones + OXXO park
  const lampSpecs: Array<[number, number, number]> = [
    // [x, z, yawFacing]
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

  lampSpecs.forEach(([lx, lz, yaw]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    lg.rotation.y = yaw;

    const base = new THREE.Mesh(baseGeo, ironMat);
    base.position.y = 0.32;
    const pole = new THREE.Mesh(poleGeo, ironMat);
    pole.position.y = 3.4;
    pole.castShadow = false; // keep shadow pass fast!
    const arm = new THREE.Mesh(armGeo, ironMat);
    arm.position.set(0.62, 6.42, 0);
    const hood = new THREE.Mesh(hoodGeo, ironMat);
    hood.position.set(1.18, 6.26, 0);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(1.18, 5.96, 0);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(1.18, 0.04, 0);

    lg.add(base, pole, arm, hood, bulb, pool);
    group.add(lg);
  });

  // Lean pool of 6 real PointLights for crisp dynamic illumination without tanking FPS!
  const lightCoords: Array<[number, number, number]> = [
    [-18, 6.2, -16],   // Central courtyard north
    [-18, 6.2, 34],    // Central courtyard south
    [32, 6.2, 2],      // East campus yard
    [-52, 6.2, -85],   // North street
    [30, 6.2, 85],     // South street
    [185, 6.2, -22],   // OXXO Park Lobby!
  ];
  const lights: THREE.PointLight[] = lightCoords.map(([x, y, z]) => {
    const pl = new THREE.PointLight(0xffcb66, 0, 44, 1.5);
    pl.position.set(x, y, z);
    pl.castShadow = false;
    group.add(pl);
    return pl;
  });

  let currentPower = 0;

  return {
    group,
    updateDayCycle: (cycle: CampusDayCycle, elapsed: number) => {
      const targetPower =
        cycle === 'night' ? 1.0 : cycle === 'afternoon' ? 0.36 : 0.0;
      currentPower += (targetPower - currentPower) * 0.08;
      const flicker = cycle === 'night' ? 0.96 + Math.sin(elapsed * 5.2) * 0.04 : 1.0;

      bulbMat.emissiveIntensity = 0.06 + currentPower * 1.95 * flicker;
      poolMat.opacity = currentPower * 0.16 * flicker;

      const intensity = currentPower * 22.0 * flicker;
      for (let i = 0; i < lights.length; i++) {
        lights[i].intensity = intensity;
        lights[i].visible = intensity > 0.25;
      }
    },
  };
}
