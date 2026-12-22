import * as THREE from 'three';
import { AABB, JUMP_ROPE_ARENA } from './schoolMapData';

export interface JumpRopeForestDeps {
  group: THREE.Group;
  colliders: AABB[];
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
  addDarkEdges: (mesh: THREE.Mesh, thresholdAngle?: number) => void;
  woodMat: THREE.Material;
  maxAnisotropy: number;
}

export interface JumpRopeSlotPos {
  x: number;
  z: number;
  yaw: number;
}

export interface JumpRopeForestSystem {
  update: (
    elapsed: number,
    ropeAngle: number,
    laughIntensity: number,
    level?: number,
    darkness?: number
  ) => void;
  checkRopeHit: (
    px: number,
    py: number,
    pz: number,
    ropeAngle: number
  ) => boolean;
  getStartPositions: () => {
    p1: JumpRopeSlotPos;
    p2: JumpRopeSlotPos;
    p3: JumpRopeSlotPos;
    p4: JumpRopeSlotPos;
    slots: JumpRopeSlotPos[];
  };
}

/**
 * Exact rope height & Z formula shared by both 3D rope rendering and hit detection.
 * Gives a +20% taller overhead arc across the 4-player jump zone while still
 * sweeping low along the floor (~0.12m) so jumping remains crisp and fair.
 */
function sampleRopePoint(
  u: number,
  ropeAngle: number,
  cx: number,
  cz: number,
  ropeHalfSpan: number,
  ropeAnchorY: number,
  ropeSagRadius: number
): { x: number; y: number; z: number; sag: number } {
  const startX = cx - ropeHalfSpan;
  const endX = cx + ropeHalfSpan;
  const sinA = Math.sin(ropeAngle);
  const cosA = Math.cos(ropeAngle);
  // Broadened smooth arch across the center 4-player zone
  const rawSag = Math.sin(Math.max(0, Math.min(1, u)) * Math.PI);
  const sag = Math.pow(rawSag, 0.72);
  // Raise the upper apex by ~20% over the existing 3.80m peak (-> ~4.56m) while
  // keeping the lower sweep right near ground level (~0.12m) for fair jumping.
  const basePeak = ropeAnchorY + ropeSagRadius;
  const boostedPeak = basePeak * 1.2;
  const upperRadius = boostedPeak - ropeAnchorY;
  const radiusAtAngle = sinA >= 0 ? upperRadius : ropeSagRadius;

  return {
    x: startX + (endX - startX) * u,
    y: ropeAnchorY + sinA * radiusAtAngle * sag,
    z: cz + cosA * ropeSagRadius * sag,
    sag,
  };
}

function createForestGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 28, 256, 256, 256);
  grad.addColorStop(0, '#2a3540');
  grad.addColorStop(0.55, '#19222d');
  grad.addColorStop(1, '#0d121a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle pebbles & moss speckles
  for (let i = 0; i < 200; i++) {
    const x = (i * 97 + 23) % 512;
    const y = (i * 151 + 41) % 512;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(255, 198, 120, 0.14)'
        : i % 3 === 0
          ? 'rgba(84, 118, 152, 0.22)'
          : 'rgba(12, 16, 24, 0.42)';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint moonlight jump line
  ctx.strokeStyle = 'rgba(255, 210, 140, 0.34)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(64, 256);
  ctx.lineTo(448, 256);
  ctx.stroke();
  ctx.setLineDash([]);

  // 4 soft lane pads so players see their separated jump spots clearly
  const slotFrac = [0.22, 0.40, 0.60, 0.78];
  for (let i = 0; i < 4; i++) {
    const sx = slotFrac[i] * 512;
    ctx.strokeStyle = 'rgba(255, 180, 92, 0.36)';
    ctx.fillStyle = 'rgba(255, 130, 48, 0.08)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, 256, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function createSinisterDogFaceTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14131a';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#1f1d28';
  ctx.fillRect(18, 32, 220, 194);

  ctx.strokeStyle = '#ff3655';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(36, 56);
  ctx.lineTo(108, 86);
  ctx.moveTo(220, 56);
  ctx.lineTo(148, 86);
  ctx.stroke();

  ctx.fillStyle = '#ff1f40';
  ctx.beginPath();
  ctx.ellipse(76, 98, 26, 20, -0.18, 0, Math.PI * 2);
  ctx.ellipse(180, 98, 26, 20, 0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff59d';
  ctx.beginPath();
  ctx.arc(78, 98, 7, 0, Math.PI * 2);
  ctx.arc(178, 98, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09090d';
  ctx.beginPath();
  ctx.ellipse(128, 138, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4f0716';
  ctx.beginPath();
  ctx.moveTo(42, 166);
  ctx.quadraticCurveTo(128, 242, 214, 166);
  ctx.quadraticCurveTo(128, 192, 42, 166);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const tx = 56 + i * 28;
    ctx.beginPath();
    ctx.moveTo(tx, 174);
    ctx.lineTo(tx + 10, 198);
    ctx.lineTo(tx + 20, 174);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/**
 * Twisted braided golden-brown hemp rope texture with incandescent orange-yellow
 * fire glowing right between the diagonal braided fiber strands (matching the reference image).
 */
function createBraidedFireRopeTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 128;

  const albedo = document.createElement('canvas');
  albedo.width = w;
  albedo.height = h;
  const actx = albedo.getContext('2d')!;

  const em = document.createElement('canvas');
  em.width = w;
  em.height = h;
  const ectx = em.getContext('2d')!;

  actx.fillStyle = '#6c3412';
  actx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#240800';
  ectx.fillRect(0, 0, w, h);

  // Diagonal twisted hemp rope strands
  const strandCount = 12;
  const pitch = w / strandCount;
  for (let i = -2; i < strandCount + 2; i++) {
    const bx = i * pitch;

    // Glowing molten seam behind each strand edge
    ectx.strokeStyle = '#ff6a00';
    ectx.lineWidth = 10;
    ectx.beginPath();
    ectx.moveTo(bx, 0);
    ectx.lineTo(bx + pitch * 1.15, h);
    ectx.stroke();

    ectx.strokeStyle = '#ffdf4d';
    ectx.lineWidth = 4;
    ectx.beginPath();
    ectx.moveTo(bx, 0);
    ectx.lineTo(bx + pitch * 1.15, h);
    ectx.stroke();

    // Thick rich brown twisted hemp rope ridge
    const grad = actx.createLinearGradient(bx, 0, bx + pitch * 0.9, 0);
    grad.addColorStop(0, '#3f1806');
    grad.addColorStop(0.28, '#a05720');
    grad.addColorStop(0.55, '#c97830');
    grad.addColorStop(0.8, '#874115');
    grad.addColorStop(1, '#341205');
    actx.strokeStyle = grad;
    actx.lineWidth = pitch * 0.72;
    actx.beginPath();
    actx.moveTo(bx + 10, -8);
    actx.lineTo(bx + pitch * 1.15 + 10, h + 8);
    actx.stroke();

    // Fine hemp fiber striations inside each twist
    for (let f = -2; f <= 2; f++) {
      actx.strokeStyle =
        f === 0 ? 'rgba(255, 212, 130, 0.32)' : 'rgba(42, 16, 4, 0.42)';
      actx.lineWidth = 1.6;
      actx.beginPath();
      actx.moveTo(bx + 10 + f * 5.5, -8);
      actx.lineTo(bx + pitch * 1.15 + 10 + f * 5.5, h + 8);
      actx.stroke();
    }

    // Bright fire highlight seam right along the valley of the braid
    actx.strokeStyle = '#ffb52e';
    actx.lineWidth = 3.2;
    actx.beginPath();
    actx.moveTo(bx - 1, -4);
    actx.lineTo(bx + pitch * 1.15 - 1, h + 4);
    actx.stroke();
  }

  // Secondary cross-glow licks dancing along the hemp
  for (let i = 0; i < 18; i++) {
    const gx = (i * 59 + 14) % w;
    const gy = (i * 31 + 19) % h;
    const rg = ectx.createRadialGradient(gx, gy, 2, gx, gy, 22);
    rg.addColorStop(0, 'rgba(255, 240, 120, 0.95)');
    rg.addColorStop(0.5, 'rgba(255, 110, 12, 0.55)');
    rg.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ectx.fillStyle = rg;
    ectx.beginPath();
    ectx.arc(gx, gy, 22, 0, Math.PI * 2);
    ectx.fill();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 1);
  map.anisotropy = Math.max(1, maxAniso);

  const emissiveMap = new THREE.CanvasTexture(em);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(9, 1);
  emissiveMap.anisotropy = Math.max(1, maxAniso);

  return { map, emissiveMap };
}

/**
 * Generates an organic curling wispy golden-orange flame sprite texture matching the
 * dynamic licking flames along the attached braided rope image.
 */
function createFlameWispTexture(maxAniso: number, variant: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 192);

  const lean = variant === 0 ? -18 : variant === 1 ? 20 : 4;

  // Outer translucent fiery orange-red plume
  const outerGrad = ctx.createLinearGradient(64, 184, 64 + lean, 10);
  outerGrad.addColorStop(0, 'rgba(255, 92, 0, 0.95)');
  outerGrad.addColorStop(0.45, 'rgba(255, 148, 14, 0.88)');
  outerGrad.addColorStop(0.78, 'rgba(255, 200, 48, 0.55)');
  outerGrad.addColorStop(1, 'rgba(255, 110, 12, 0)');
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.moveTo(28, 182);
  ctx.bezierCurveTo(6, 134, 18 + lean * 0.6, 86, 64 + lean, 12);
  ctx.bezierCurveTo(84 + lean * 0.5, 62, 122, 118, 98, 182);
  ctx.quadraticCurveTo(64, 194, 28, 182);
  ctx.closePath();
  ctx.fill();

  // Secondary licking side tongue
  ctx.beginPath();
  ctx.moveTo(46, 178);
  ctx.bezierCurveTo(32, 130, 88 - lean * 0.8, 92, 92 - lean * 0.6, 46);
  ctx.bezierCurveTo(110, 96, 106, 148, 86, 178);
  ctx.closePath();
  ctx.fill();

  // Bright yellow-white incandescent inner core
  const coreGrad = ctx.createLinearGradient(64, 176, 64 + lean * 0.5, 66);
  coreGrad.addColorStop(0, 'rgba(255, 250, 195, 0.98)');
  coreGrad.addColorStop(0.55, 'rgba(255, 224, 96, 0.92)');
  coreGrad.addColorStop(1, 'rgba(255, 140, 20, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(44, 176);
  ctx.bezierCurveTo(34, 140, 46 + lean * 0.3, 104, 64 + lean * 0.5, 62);
  ctx.bezierCurveTo(82 + lean * 0.3, 104, 92, 140, 82, 176);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/** Diamond-shaped glowing ember spark texture floating around the fiery rope. */
function createEmberSparkTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const rg = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  rg.addColorStop(0, 'rgba(255, 255, 210, 1)');
  rg.addColorStop(0.35, 'rgba(255, 182, 36, 0.9)');
  rg.addColorStop(0.75, 'rgba(255, 80, 0, 0.35)');
  rg.addColorStop(1, 'rgba(255, 40, 0, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = '#fff5b8';
  ctx.beginPath();
  ctx.moveTo(32, 14);
  ctx.lineTo(44, 32);
  ctx.lineTo(32, 50);
  ctx.lineTo(20, 32);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

/**
 * Rich 2D Night Backdrop with crescent moon, twinkling stars, layered night forest pines,
 * glowing string lights/lanterns, streetlamp halos, and warm distant cabin windows.
 */
function createNightBackdropCanvasTexture(
  maxAniso: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return { canvas, ctx, tex };
}

function drawNightBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  level: number
) {
  // Deep indigo-violet night sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#070918');
  sky.addColorStop(0.42, '#111633');
  sky.addColorStop(0.76, '#1f183d');
  sky.addColorStop(1, '#120d1f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle purple/crimson aurora glow behind Demonic Nubelle
  const auraGlow = ctx.createRadialGradient(w * 0.5, h * 0.72, 24, w * 0.5, h * 0.72, w * 0.34);
  const hype = Math.min(1, (level - 1) * 0.18);
  auraGlow.addColorStop(0, `rgba(175, 42, 255, ${0.22 + hype * 0.16})`);
  auraGlow.addColorStop(0.5, `rgba(255, 58, 92, ${0.12 + hype * 0.1})`);
  auraGlow.addColorStop(1, 'rgba(20, 10, 40, 0)');
  ctx.fillStyle = auraGlow;
  ctx.fillRect(0, 0, w, h);

  // Twinkling 2D stars
  for (let i = 0; i < 84; i++) {
    const sx = ((i * 137.5) % (w - 16)) + 8;
    const sy = ((i * 53.7) % (h * 0.52)) + 10;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + (i % 5) * 0.4) + i * 2.1));
    const r = i % 7 === 0 ? 2.6 : i % 3 === 0 ? 1.8 : 1.2;
    ctx.fillStyle =
      i % 9 === 0
        ? `rgba(255, 224, 150, ${tw})`
        : `rgba(215, 232, 255, ${tw})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing 2D crescent moon (upper right)
  const mx = w * 0.79;
  const my = h * 0.21;
  const moonHalo = ctx.createRadialGradient(mx, my, 18, mx, my, 118);
  moonHalo.addColorStop(0, 'rgba(255, 246, 200, 0.52)');
  moonHalo.addColorStop(0.42, 'rgba(180, 205, 255, 0.16)');
  moonHalo.addColorStop(1, 'rgba(120, 150, 255, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(mx, my, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff5cf';
  ctx.beginPath();
  ctx.arc(mx, my, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0c1129';
  ctx.beginPath();
  ctx.arc(mx + 16, my - 9, 36, 0, Math.PI * 2);
  ctx.fill();

  // Drifting stylized 2D night clouds
  ctx.fillStyle = 'rgba(34, 30, 68, 0.58)';
  for (let c = 0; c < 4; c++) {
    const cxCloud = ((c * 290 + t * (5 + c * 1.4)) % (w + 260)) - 130;
    const cyCloud = 86 + (c % 2) * 58;
    ctx.beginPath();
    ctx.ellipse(cxCloud, cyCloud, 92, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cxCloud - 38, cyCloud + 6, 54, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cxCloud + 42, cyCloud + 5, 58, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far 2D mountain ridge
  ctx.fillStyle = '#141731';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.68);
  ctx.lineTo(w * 0.14, h * 0.52);
  ctx.lineTo(w * 0.3, h * 0.63);
  ctx.lineTo(w * 0.48, h * 0.49);
  ctx.lineTo(w * 0.65, h * 0.62);
  ctx.lineTo(w * 0.84, h * 0.5);
  ctx.lineTo(w, h * 0.64);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Distant 2D city/town cottages with warm lit night windows
  const houseXs = [92, 162, 250, 748, 822, 912];
  for (let i = 0; i < houseXs.length; i++) {
    const hx = houseXs[i];
    const hw = 44 + (i % 3) * 14;
    const hh = 38 + (i % 2) * 20;
    const hy = h * 0.78 - hh;
    ctx.fillStyle = '#0e0f21';
    ctx.fillRect(hx, hy, hw, hh + 90);
    // Pitched roof
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy + 2);
    ctx.lineTo(hx + hw * 0.5, hy - 22);
    ctx.lineTo(hx + hw + 6, hy + 2);
    ctx.closePath();
    ctx.fill();

    // Warm night window lights
    const winFlicker = 0.82 + Math.sin(t * 2.5 + i * 1.9) * 0.18;
    ctx.fillStyle = `rgba(255, 206, 102, ${0.88 * winFlicker})`;
    const cols = hw > 52 ? 2 : 1;
    for (let wc = 0; wc < cols; wc++) {
      const wx = hx + 10 + wc * 22;
      const wy = hy + 12;
      ctx.fillRect(wx, wy, 12, 14);
      const wg = ctx.createRadialGradient(wx + 6, wy + 7, 2, wx + 6, wy + 7, 26);
      wg.addColorStop(0, `rgba(255, 198, 88, ${0.38 * winFlicker})`);
      wg.addColorStop(1, 'rgba(255, 150, 30, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx + 6, wy + 7, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 206, 102, ${0.88 * winFlicker})`;
    }
  }

  // Layered 2D dark silhouetted forest pines
  ctx.fillStyle = '#0b0e1e';
  for (let i = 0; i < 24; i++) {
    const px = i * (w / 22) - 10;
    const ph = 92 + ((i * 37) % 68);
    const pw = 34 + (i % 3) * 14;
    const baseY = h * 0.92;
    ctx.beginPath();
    ctx.moveTo(px, baseY - ph);
    ctx.lineTo(px - pw, baseY);
    ctx.lineTo(px + pw, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, baseY - ph * 0.72);
    ctx.lineTo(px - pw * 1.15, baseY + 12);
    ctx.lineTo(px + pw * 1.15, baseY + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Glowing 2D night festoon string lights draping across the backdrop!
  const drawLightString = (x0: number, y0: number, x1: number, y1: number, sag: number, bulbs: number, seed: number) => {
    ctx.strokeStyle = 'rgba(40, 36, 56, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + sag, x1, y1);
    ctx.stroke();

    const palette = ['#ffd46e', '#ff8c42', '#ff5ea8', '#7cdbff', '#ffe999'];
    for (let i = 1; i < bulbs; i++) {
      const u = i / bulbs;
      const omt = 1 - u;
      const bx = omt * omt * x0 + 2 * omt * u * ((x0 + x1) * 0.5) + u * u * x1;
      const by = omt * omt * y0 + 2 * omt * u * ((y0 + y1) * 0.5 + sag) + u * u * y1;
      const col = palette[(i + seed) % palette.length];
      const pulse = 0.78 + 0.22 * Math.sin(t * 4.2 + i * 0.9 + seed);

      const halo = ctx.createRadialGradient(bx, by, 1, bx, by, 24 * pulse);
      halo.addColorStop(0, col);
      halo.addColorStop(0.35, 'rgba(255, 200, 110, 0.42)');
      halo.addColorStop(1, 'rgba(255, 160, 60, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(bx, by, 24 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawLightString(0, h * 0.34, w * 0.46, h * 0.28, 72, 11, 0);
  drawLightString(w * 0.54, h * 0.28, w, h * 0.36, 68, 11, 2);

  // Foreground 2D vintage park streetlamps glowing warmly on left & right flanks
  const lampXs = [w * 0.12, w * 0.28, w * 0.72, w * 0.88];
  for (let i = 0; i < lampXs.length; i++) {
    const lx = lampXs[i];
    const lyTop = h * 0.61 + (i % 2) * 18;
    ctx.fillStyle = '#151524';
    ctx.fillRect(lx - 4, lyTop, 8, h - lyTop);
    ctx.fillRect(lx - 12, lyTop - 4, 24, 6);

    const glowPulse = 0.88 + 0.12 * Math.sin(t * 3.1 + i * 1.7);
    const halo = ctx.createRadialGradient(lx, lyTop - 10, 6, lx, lyTop - 10, 82 * glowPulse);
    halo.addColorStop(0, 'rgba(255, 238, 168, 0.88)');
    halo.addColorStop(0.35, 'rgba(255, 180, 74, 0.38)');
    halo.addColorStop(1, 'rgba(255, 130, 30, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, lyTop - 10, 82 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(lx, lyTop - 10, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft bottom vignette tying backdrop into the 3D clearing floor
  const floorFade = ctx.createLinearGradient(0, h * 0.78, 0, h);
  floorFade.addColorStop(0, 'rgba(13, 18, 26, 0)');
  floorFade.addColorStop(1, 'rgba(10, 14, 20, 0.94)');
  ctx.fillStyle = floorFade;
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
}

const DEMON_SHOUTS = [
  '¡OH!',
  '¡WHOA!',
  '¡UYYY!',
  '¡SALTA!',
  '¡JEJE!',
  '¡WOO!',
  '¡FUEGO!',
  '¡BRUTAL!',
  '¡AAAAH!',
  '¡MÁS!',
];

interface Demon2DSpec {
  color: string;
  hornColor: string;
  auraColor: string;
  eyeColor: string;
  baseShout: string;
}

const DEMON_2D_SPECS: Demon2DSpec[] = [
  { color: '#2b1038', hornColor: '#ff4268', auraColor: '#b04cff', eyeColor: '#ffe04d', baseShout: '¡OH!' },
  { color: '#1b1136', hornColor: '#ff7038', auraColor: '#ff528f', eyeColor: '#ff3655', baseShout: '¡UYY!' },
  { color: '#290d2a', hornColor: '#ff2b5e', auraColor: '#a638ff', eyeColor: '#7bf0ff', baseShout: '¡WOO!' },
  { color: '#171530', hornColor: '#ffae2b', auraColor: '#7a4cff', eyeColor: '#ff2947', baseShout: '¡SALTA!' },
];

/**
 * Draws an expressive 2D cartoon demon frame onto its canvas.
 * excitement (0..1) scales astonishment: wider eyes, screaming mouth, waving arms,
 * comic shock lines, sweat/spark bursts, and shouting speech bubble!
 */
function draw2DDemonFrame(
  ctx: CanvasRenderingContext2D,
  spec: Demon2DSpec,
  framePhase: number,
  excitement: number,
  shoutText: string
) {
  const w = 256;
  const h = 320;
  ctx.clearRect(0, 0, w, h);

  const bounce = Math.abs(Math.sin(framePhase)) * (10 + excitement * 18);
  const armWave = Math.sin(framePhase * 1.5) * (0.28 + excitement * 0.55);
  const cx = 128;
  const cy = 205 - bounce;

  // Pulsing 2D aura glow behind the demon
  const auraR = 78 + excitement * 24 + Math.sin(framePhase * 2) * 8;
  const ag = ctx.createRadialGradient(cx, cy - 16, 12, cx, cy - 16, auraR);
  ag.addColorStop(0, spec.auraColor + 'cc');
  ag.addColorStop(0.55, spec.auraColor + '44');
  ag.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.arc(cx, cy - 16, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Comic shock lines radiating out as demons get astonished!
  if (excitement > 0.08) {
    ctx.strokeStyle = excitement > 0.55 ? '#ffe46b' : '#ff99cc';
    ctx.lineWidth = 4 + excitement * 3;
    const rays = 6 + Math.floor(excitement * 4);
    for (let r = 0; r < rays; r++) {
      const a = -Math.PI + (r / (rays - 1)) * Math.PI + Math.sin(framePhase + r) * 0.08;
      const r0 = 76;
      const r1 = 96 + excitement * 24 + (r % 2) * 10;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy - 38 + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy - 38 + Math.sin(a) * r1);
      ctx.stroke();
    }
  }

  // Waving 2D cartoon arms (raised higher with excitement!)
  const drawArm = (side: -1 | 1) => {
    ctx.save();
    ctx.translate(cx + side * 44, cy - 6);
    ctx.rotate(side * (-0.55 - excitement * 0.9 + armWave * side));
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = '#09030f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(-12, -52, 24, 58, 12);
    ctx.fill();
    ctx.stroke();
    // Little cheering paw/claw
    ctx.fillStyle = spec.hornColor;
    ctx.beginPath();
    ctx.arc(0, -52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  drawArm(-1);
  drawArm(1);

  // Cute chunky 2D legs
  ctx.fillStyle = spec.color;
  ctx.strokeStyle = '#09030f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(cx - 34, cy + 44, 24, 42, 10);
  ctx.roundRect(cx + 10, cy + 44, 24, 42, 10);
  ctx.fill();
  ctx.stroke();

  // Body / head silhouette
  ctx.fillStyle = spec.color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 56, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little bat wings flapping behind
  ctx.fillStyle = '#180824';
  const wingFlap = Math.sin(framePhase * 2) * (10 + excitement * 16);
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(cx + side * 42, cy - 12);
    ctx.quadraticCurveTo(cx + side * 86, cy - 52 - wingFlap, cx + side * 98, cy - 6 - wingFlap * 0.5);
    ctx.quadraticCurveTo(cx + side * 72, cy + 12, cx + side * 48, cy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Curved 2D devil horns
  [-1, 1].forEach((side) => {
    ctx.fillStyle = spec.hornColor;
    ctx.beginPath();
    ctx.moveTo(cx + side * 20, cy - 50);
    ctx.quadraticCurveTo(cx + side * 52, cy - 92, cx + side * 38, cy - 114);
    ctx.quadraticCurveTo(cx + side * 18, cy - 84, cx + side * 8, cy - 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Astonished 2D eyes (grow MUCH bigger & brighter with excitement!)
  const eyeScale = 1 + excitement * 0.55;
  [-20, 20].forEach((ex) => {
    ctx.fillStyle = spec.eyeColor;
    ctx.beginPath();
    ctx.ellipse(cx + ex, cy - 14, 14 * eyeScale, 15 * eyeScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#09030f';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Tiny shocked pupil shrinking slightly when super amazed
    const pr = Math.max(3.5, 6 - excitement * 2);
    ctx.fillStyle = '#0b0310';
    ctx.beginPath();
    ctx.arc(cx + ex, cy - 14, pr, 0, Math.PI * 2);
    ctx.fill();
    // Bright highlight dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + ex - 3.5, cy - 18, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Expressive mouth (small grin at start -> HUGE astonished open O / shouting mouth!)
  const mouthH = 12 + excitement * 28 + Math.abs(Math.sin(framePhase * 1.8)) * (6 + excitement * 10);
  const mouthW = 16 + excitement * 12;
  ctx.fillStyle = '#5c061d';
  ctx.strokeStyle = '#09030f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 20, mouthW, mouthH * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sharp cute teeth
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy + 12);
  ctx.lineTo(cx - 5, cy + 21);
  ctx.lineTo(cx, cy + 12);
  ctx.lineTo(cx + 5, cy + 21);
  ctx.lineTo(cx + 10, cy + 12);
  ctx.closePath();
  ctx.fill();

  // Floating 2D comic noise bubble ("¡OH!", "¡WHOA!", "¡SALTA!", "¡FUEGO!")
  const bubblePop = 0.85 + excitement * 0.25 + Math.sin(framePhase * 1.6) * 0.06;
  ctx.save();
  ctx.translate(cx, 54 - Math.abs(Math.sin(framePhase)) * 6);
  ctx.scale(bubblePop, bubblePop);
  ctx.fillStyle = excitement > 0.5 ? '#ffe66d' : '#1b0724';
  ctx.strokeStyle = excitement > 0.5 ? '#ff2952' : spec.auraColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-62, -26, 124, 46, 16);
  ctx.fill();
  ctx.stroke();
  ctx.font = '900 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = excitement > 0.5 ? '#260410' : '#fff2b8';
  ctx.fillText(shoutText, 0, -2);
  ctx.restore();
}

export function buildJumpRopeForest({
  group,
  colliders,
  trackGeo,
  trackMat,
  trackTex,
  addDarkEdges,
  woodMat,
  maxAnisotropy,
}: JumpRopeForestDeps): JumpRopeForestSystem {
  const { cx, cz, radius, ropeHalfSpan, ropeAnchorY, ropeSagRadius } =
    JUMP_ROPE_ARENA;

  const forestGroup = new THREE.Group();
  group.add(forestGroup);

  // 1. Night Clearing Ground
  const groundTex = trackTex(createForestGroundTexture(maxAnisotropy));
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92 })
  );
  const clearingDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(radius + 6, 48)),
    groundMat
  );
  clearingDisc.rotation.x = -Math.PI / 2;
  clearingDisc.position.set(cx, 0.018, cz);
  clearingDisc.receiveShadow = true;
  forestGroup.add(clearingDisc);

  const centerCircleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
    })
  );
  const centerRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(6.8, 7.12, 48)),
    centerCircleMat
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(cx, 0.032, cz);
  forestGroup.add(centerRing);

  // 1b. Curved 2D Night Sky & Night-Lights Panorama Backdrop behind Demonic Nubelle & 2D demons!
  const backdropData = createNightBackdropCanvasTexture(maxAnisotropy);
  const backdropTex = trackTex(backdropData.tex);
  drawNightBackdrop(backdropData.ctx, 1024, 512, 0, 1);
  backdropTex.needsUpdate = true;

  const backdropMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: backdropTex,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  // Wide curved 2D night-scene stage wall framing the entire arena background
  const backdropGeo = trackGeo(new THREE.PlaneGeometry(58, 28, 12, 1));
  const bpPos = backdropGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bpPos.count; i++) {
    const bx = bpPos.getX(i);
    // Gentle amphitheater curve wrapping behind the left/right flanks
    const curveZ = (bx * bx) / 145;
    bpPos.setZ(i, curveZ);
  }
  bpPos.needsUpdate = true;
  backdropGeo.computeVertexNormals();
  const backdropWall = new THREE.Mesh(backdropGeo, backdropMat);
  backdropWall.position.set(cx, 12.2, cz - 19.5);
  forestGroup.add(backdropWall);

  // Subtle side night-wing planes so orbiting the camera keeps the 2D night vibe seamless
  const nightWingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0c1026,
      side: THREE.DoubleSide,
      fog: false,
      transparent: true,
      opacity: 0.72,
    })
  );
  const wingGeo = trackGeo(new THREE.CylinderGeometry(32, 32, 26, 24, 1, true, Math.PI * 0.25, Math.PI * 1.5));
  const nightDome = new THREE.Mesh(wingGeo, nightWingMat);
  nightDome.position.set(cx, 12.0, cz);
  nightDome.rotation.y = Math.PI * 0.5;
  forestGroup.add(nightDome);

  // 2. Spooky Framing 3D Anchor & Flank Trees (leaving the rear view completely clear for the 2D backdrop + 2D demons!)
  const darkTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b1e1a, roughness: 0.92 })
  );
  const darkPineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162b20, roughness: 0.86 })
  );
  const deepPineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x101f19, roughness: 0.9 })
  );

  const buildSpookyTree = (tx: number, tz: number, scale: number, darkShade: boolean) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);

    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32 * scale, 0.56 * scale, 4.4 * scale, 8)),
      darkTrunkMat
    );
    trunk.position.y = 2.2 * scale;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const foliageMat = darkShade ? deepPineMat : darkPineMat;
    for (let layer = 0; layer < 3; layer++) {
      const cone = new THREE.Mesh(
        trackGeo(
          new THREE.ConeGeometry(
            (2.6 - layer * 0.55) * scale,
            (3.4 - layer * 0.45) * scale,
            8
          )
        ),
        foliageMat
      );
      cone.position.y = (3.8 + layer * 1.9) * scale;
      cone.castShadow = true;
      tGroup.add(cone);
    }

    forestGroup.add(tGroup);
  };

  // Place perimeter trees around the sides & front edge only so the 2D night backdrop stays crisp and unblocked
  const treeCount = 16;
  for (let i = 0; i < treeCount; i++) {
    const a = (i / treeCount) * Math.PI * 2;
    const tx = cx + Math.cos(a) * (radius - 3.2);
    const tz = cz + Math.sin(a) * (radius - 3.2);
    // Keep rear corridor open for the 2D night sky & demon crowd
    if (tz < cz - 10) continue;
    buildSpookyTree(tx, tz, 1.05 + (i % 3) * 0.18, i % 2 === 0);
    colliders.push({
      id: `rope-forest-tree-${i}`,
      minX: tx - 1.7,
      maxX: tx + 1.7,
      minZ: tz - 1.7,
      maxZ: tz + 1.7,
    });
  }

  // 3. Left Anchor Tree (3D rope tied here at X = cx - ropeHalfSpan)
  const leftX = cx - ropeHalfSpan;
  const anchorTree = new THREE.Group();
  anchorTree.position.set(leftX - 0.65, 0, cz);
  const anchorTrunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.54, 0.85, 5.2, 10)),
    darkTrunkMat
  );
  anchorTrunk.position.y = 2.6;
  anchorTrunk.castShadow = true;
  addDarkEdges(anchorTrunk);
  anchorTree.add(anchorTrunk);

  const branch = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 1.3, 8)),
    woodMat
  );
  branch.rotation.z = -Math.PI / 2.4;
  branch.position.set(0.45, ropeAnchorY + 0.14, 0);
  anchorTree.add(branch);

  const knotMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc97b32,
      emissive: 0xff6a00,
      emissiveIntensity: 0.35,
      roughness: 0.65,
    })
  );
  const knotRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.58, 0.12, 8, 18)),
    knotMat
  );
  knotRing.rotation.x = Math.PI / 2;
  knotRing.position.set(0, ropeAnchorY, 0);
  anchorTree.add(knotRing);

  for (let l = 0; l < 3; l++) {
    const canopy = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.8 - l * 0.5, 3.2 - l * 0.4, 8)),
      darkPineMat
    );
    canopy.position.y = 4.6 + l * 1.7;
    anchorTree.add(canopy);
  }
  forestGroup.add(anchorTree);
  colliders.push({
    id: 'rope-anchor-tree',
    minX: leftX - 1.5,
    maxX: leftX + 0.2,
    minZ: cz - 1.0,
    maxZ: cz + 1.0,
  });

  // 4. Right Side: 3D Sinister Laughing Puppy ("Perrito con cara siniestra")
  const rightX = cx + ropeHalfSpan;
  const sinisterDog = new THREE.Group();
  sinisterDog.position.set(rightX + 0.85, 0, cz);
  sinisterDog.rotation.y = -Math.PI / 2;

  const blackFurMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15151d, roughness: 0.55 })
  );
  const darkCollarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa81636, roughness: 0.4 })
  );
  const eyeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff2244,
      emissive: 0xff1438,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const toothMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
  );
  const faceTex = trackTex(createSinisterDogFaceTexture(maxAnisotropy));
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.5 })
  );

  const legGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.88, 0.42));
  const leftLeg = new THREE.Mesh(legGeo, blackFurMat);
  leftLeg.position.set(-0.34, 0.44, 0);
  addDarkEdges(leftLeg);
  sinisterDog.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, blackFurMat);
  rightLeg.position.set(0.34, 0.44, 0);
  addDarkEdges(rightLeg);
  sinisterDog.add(rightLeg);

  const dogBodyPivot = new THREE.Group();
  dogBodyPivot.position.set(0, 0.9, 0);
  sinisterDog.add(dogBodyPivot);

  const torso = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.18, 1.15, 0.72)),
    blackFurMat
  );
  torso.position.y = 0.58;
  torso.castShadow = true;
  addDarkEdges(torso);
  dogBodyPivot.add(torso);

  const collar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.24, 0.16, 0.78)),
    darkCollarMat
  );
  collar.position.y = 1.14;
  dogBodyPivot.add(collar);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.28, -0.36);
  const tailMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 6)),
    blackFurMat
  );
  tailMesh.rotation.x = -Math.PI / 3;
  tailMesh.position.set(0, 0.24, -0.22);
  tailPivot.add(tailMesh);
  dogBodyPivot.add(tailPivot);

  const dogHeadPivot = new THREE.Group();
  dogHeadPivot.position.set(0, 1.56, 0.04);
  dogBodyPivot.add(dogHeadPivot);

  const headCube = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.94, 0.96)),
    [blackFurMat, blackFurMat, blackFurMat, blackFurMat, faceMat, blackFurMat]
  );
  headCube.castShadow = true;
  dogHeadPivot.add(headCube);

  const earGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.62, 5));
  const earL = new THREE.Mesh(earGeo, blackFurMat);
  earL.position.set(-0.4, 0.68, 0);
  earL.rotation.z = 0.22;
  dogHeadPivot.add(earL);
  const earR = new THREE.Mesh(earGeo, blackFurMat);
  earR.position.set(0.4, 0.68, 0);
  earR.rotation.z = -0.22;
  dogHeadPivot.add(earR);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
  const eyeL = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeL.position.set(-0.22, 0.12, 0.46);
  dogHeadPivot.add(eyeL);
  const eyeR = new THREE.Mesh(eyeGeo, eyeGlowMat);
  eyeR.position.set(0.22, 0.12, 0.46);
  dogHeadPivot.add(eyeR);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.24, 0.35);
  const jawBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.16, 0.34)),
    blackFurMat
  );
  jawBase.position.set(0, -0.06, 0.12);
  jawPivot.add(jawBase);
  for (let t = -1; t <= 1; t++) {
    const fang = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.055, 0.14, 4)),
      toothMat
    );
    fang.position.set(t * 0.2, 0.07, 0.22);
    jawPivot.add(fang);
  }
  dogHeadPivot.add(jawPivot);

  const crankArmPivot = new THREE.Group();
  crankArmPivot.position.set(-0.68, 0.62, 0.2);
  const armMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.85)),
    blackFurMat
  );
  armMesh.position.set(0, 0, 0.42);
  addDarkEdges(armMesh);
  crankArmPivot.add(armMesh);

  const handleGrip = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 8)),
    darkCollarMat
  );
  handleGrip.rotation.z = Math.PI / 2;
  handleGrip.position.set(0, 0, 0.85);
  crankArmPivot.add(handleGrip);
  dogBodyPivot.add(crankArmPivot);

  const idleArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.78, 0.32)),
    blackFurMat
  );
  idleArm.position.set(0.75, 0.64, 0);
  idleArm.rotation.z = -0.18;
  addDarkEdges(idleArm);
  dogBodyPivot.add(idleArm);

  forestGroup.add(sinisterDog);
  colliders.push({
    id: 'rope-sinister-dog',
    minX: rightX + 0.1,
    maxX: rightX + 1.6,
    minZ: cz - 1.0,
    maxZ: cz + 1.0,
  });

  // 5. Eerie Night Lights & Warm Lantern Glow
  const spookyMoonLight = new THREE.PointLight(0x9fb8ff, 2.9, 44, 1.3);
  spookyMoonLight.position.set(cx, 8.2, cz + 2);
  forestGroup.add(spookyMoonLight);

  const nightWarmLightL = new THREE.PointLight(0xffb85c, 2.4, 28, 1.4);
  nightWarmLightL.position.set(cx - 12, 4.8, cz - 7);
  const nightWarmLightR = new THREE.PointLight(0xffb85c, 2.4, 28, 1.4);
  nightWarmLightR.position.set(cx + 12, 4.8, cz - 7);
  forestGroup.add(nightWarmLightL, nightWarmLightR);

  const dogEyeLight = new THREE.PointLight(0xff2952, 1.9, 14, 1.6);
  dogEyeLight.position.set(rightX - 0.2, 2.5, cz);
  forestGroup.add(dogEyeLight);

  const fireflies: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  const fireflyGeo = trackGeo(new THREE.SphereGeometry(0.08, 6, 6));
  const fireflyMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffc857 })
  );
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const dist = 9 + (i % 4) * 3.8;
    const fx = cx + Math.cos(ang) * dist;
    const fz = cz + Math.sin(ang) * dist;
    const m = new THREE.Mesh(fireflyGeo, fireflyMat);
    m.position.set(fx, 1.4 + (i % 3) * 0.7, fz);
    forestGroup.add(m);
    fireflies.push({ mesh: m, baseX: fx, baseZ: fz, phase: i * 1.1 });
  }

  // 5b. 3D Demonic Nubelle towering behind the rope arena!
  const demonNubelle = new THREE.Group();
  demonNubelle.position.set(cx, 0, cz - 8.2);
  demonNubelle.rotation.y = 0;

  const demonWoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x160b14,
      emissive: 0x3b0416,
      emissiveIntensity: 0.45,
      roughness: 0.72,
    })
  );
  const demonSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x260912, roughness: 0.55 })
  );
  const demonHornMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a0308,
      emissive: 0x9e0b1c,
      emissiveIntensity: 0.58,
      roughness: 0.28,
      metalness: 0.35,
    })
  );
  const demonRedEyeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff1426 })
  );
  const demonCrimsonGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff1a3c,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    })
  );

  const demonRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.4, 2.85, 28)),
    demonCrimsonGlowMat
  );
  demonRing.rotation.x = -Math.PI / 2;
  demonRing.position.y = 0.06;
  demonNubelle.add(demonRing);

  const demonBodyPivot = new THREE.Group();
  demonBodyPivot.position.y = 2.0;
  demonNubelle.add(demonBodyPivot);

  const coreWool = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.42, 12, 10)),
    demonWoolMat
  );
  coreWool.scale.set(1.22, 0.96, 1.05);
  demonBodyPivot.add(coreWool);
  for (let wi = 0; wi < 6; wi++) {
    const wa = (wi / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.68, 8, 8)),
      demonWoolMat
    );
    puff.position.set(Math.cos(wa) * 1.1, Math.sin(wa) * 0.22, Math.sin(wa) * 0.85);
    demonBodyPivot.add(puff);
  }

  const demonLegGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.14, 1.4, 7));
  [
    [-0.65, -1.25, 0.55],
    [0.65, -1.25, 0.55],
    [-0.65, -1.25, -0.55],
    [0.65, -1.25, -0.55],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(demonLegGeo, demonSkinMat);
    leg.position.set(lx, ly, lz);
    demonBodyPivot.add(leg);
  });

  const demonHeadPivot = new THREE.Group();
  demonHeadPivot.position.set(0, 0.95, 1.32);
  demonBodyPivot.add(demonHeadPivot);

  const dHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.92, 12, 10)),
    demonSkinMat
  );
  dHead.scale.set(1.06, 0.98, 1.14);
  demonHeadPivot.add(dHead);

  const dCrest = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.55, 8, 8)),
    demonWoolMat
  );
  dCrest.position.set(0, 0.72, -0.05);
  dCrest.scale.set(1.3, 0.7, 1.0);
  demonHeadPivot.add(dCrest);

  const dEyeGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 8));
  const dEyeL = new THREE.Mesh(dEyeGeo, demonRedEyeMat);
  dEyeL.position.set(-0.34, 0.08, 0.88);
  const dEyeR = new THREE.Mesh(dEyeGeo, demonRedEyeMat);
  dEyeR.position.set(0.34, 0.08, 0.88);
  demonHeadPivot.add(dEyeL, dEyeR);

  const browGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.1, 0.14));
  const browL = new THREE.Mesh(browGeo, demonHornMat);
  browL.position.set(-0.34, 0.34, 0.92);
  browL.rotation.z = -0.38;
  const browR = new THREE.Mesh(browGeo, demonHornMat);
  browR.position.set(0.34, 0.34, 0.92);
  browR.rotation.z = 0.38;
  demonHeadPivot.add(browL, browR);

  const grinMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.2, 0.16)),
    demonRedEyeMat
  );
  grinMesh.position.set(0, -0.34, 0.92);
  demonHeadPivot.add(grinMesh);

  const buildLongHorn = (side: -1 | 1) => {
    const hGroup = new THREE.Group();
    hGroup.position.set(side * 0.48, 0.65, 0.05);
    hGroup.rotation.z = -side * 0.34;
    hGroup.rotation.x = -0.18;
    const seg1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 1.35, 8)),
      demonHornMat
    );
    seg1.position.y = 0.65;
    hGroup.add(seg1);
    const seg2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.16, 1.45, 8)),
      demonHornMat
    );
    seg2.position.set(side * 0.28, 1.85, 0.2);
    seg2.rotation.z = -side * 0.28;
    seg2.rotation.x = 0.32;
    hGroup.add(seg2);
    const tip = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.11, 1.15, 8)),
      demonHornMat
    );
    tip.position.set(side * 0.36, 2.95, 0.62);
    tip.rotation.z = side * 0.18;
    tip.rotation.x = 0.56;
    hGroup.add(tip);
    return hGroup;
  };
  demonHeadPivot.add(buildLongHorn(-1), buildLongHorn(1));

  const demonTailPivot = new THREE.Group();
  demonTailPivot.position.set(0, 0.05, -1.45);
  const tailShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 2.65, 8)),
    demonHornMat
  );
  tailShaft.rotation.x = -Math.PI * 0.42;
  tailShaft.position.set(0, 0.42, -1.2);
  const tailSpade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.32, 0.72, 4)),
    demonRedEyeMat
  );
  tailSpade.rotation.x = -Math.PI * 0.42;
  tailSpade.position.set(0, 0.76, -2.55);
  demonTailPivot.add(tailShaft, tailSpade);
  demonBodyPivot.add(demonTailPivot);

  const TAUNT_PHRASES = [
    '¡SALTAAAAAR!',
    '¡JE-JE-JE!',
    '¡JAJAJA!',
    '¡NO LLEGAS!',
    '¡MÁS RÁPIDO!',
    '¡TORPE!',
    '¡CAES YA!',
    '¡BUUU!',
    '¡QUÉ LENTO!',
  ];
  const tauntCanvas = document.createElement('canvas');
  tauntCanvas.width = 256;
  tauntCanvas.height = 96;
  const tauntCtx = tauntCanvas.getContext('2d');
  const tauntTex = trackTex(new THREE.CanvasTexture(tauntCanvas));
  tauntTex.colorSpace = THREE.SRGBColorSpace;
  const drawTaunt = (text: string) => {
    if (!tauntCtx) return;
    tauntCtx.clearRect(0, 0, 256, 96);
    tauntCtx.fillStyle = '#1d050c';
    tauntCtx.strokeStyle = '#ff2947';
    tauntCtx.lineWidth = 6;
    tauntCtx.beginPath();
    tauntCtx.roundRect(12, 10, 232, 64, 20);
    tauntCtx.fill();
    tauntCtx.stroke();
    tauntCtx.font = '900 32px sans-serif';
    tauntCtx.textAlign = 'center';
    tauntCtx.textBaseline = 'middle';
    tauntCtx.fillStyle = '#ffe588';
    tauntCtx.fillText(text, 128, 43);
    tauntTex.needsUpdate = true;
  };
  drawTaunt(TAUNT_PHRASES[0]);
  const demonTauntMat = trackMat(
    new THREE.SpriteMaterial({
      map: tauntTex,
      transparent: true,
      depthTest: false,
      opacity: 0.96,
    })
  );
  const demonTauntSprite = new THREE.Sprite(demonTauntMat);
  demonTauntSprite.position.set(0, 7.25, 0.35);
  demonTauntSprite.scale.set(4.8, 1.8, 1);
  demonNubelle.add(demonTauntSprite);

  const demonAuraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x9b1cff,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const demonAuraHalo = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.6, 4.1, 32)),
    demonAuraMat
  );
  demonAuraHalo.position.set(0, 2.7, -0.9);
  demonNubelle.add(demonAuraHalo);

  const demonEyeLight = new THREE.PointLight(0xff1428, 3.2, 16, 1.35);
  demonEyeLight.position.set(0, 3.15, 2.85);
  demonNubelle.add(demonEyeLight);

  const demonLight = new THREE.PointLight(0xff1e3c, 3.8, 26, 1.35);
  demonLight.position.set(cx, 5.2, cz - 5.2);
  forestGroup.add(demonLight);
  forestGroup.add(demonNubelle);

  // 5c. 2D Animated Spectator Demons flanking Demonic Nubelle FROM THE VERY START!
  // They get increasingly astonished, bouncing & making 2D noise bursts as time/level rises.
  const spectatorDemons: Array<{
    sprite: THREE.Sprite;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    tex: THREE.CanvasTexture;
    spec: Demon2DSpec;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseScaleW: number;
    baseScaleH: number;
    phase: number;
    shoutIdx: number;
    lastRedraw: number;
  }> = [];

  const DEMON_POSITIONS: Array<[number, number, number]> = [
    [-11.8, 2.9, -10.4],
    [-8.4, 2.55, -8.8],
    [-5.0, 2.4, -9.8],
    [5.0, 2.4, -9.8],
    [8.4, 2.55, -8.8],
    [11.8, 2.9, -10.4],
  ];

  for (let i = 0; i < DEMON_POSITIONS.length; i++) {
    const [ox, oy, oz] = DEMON_POSITIONS[i];
    const spec = DEMON_2D_SPECS[i % DEMON_2D_SPECS.length];
    const dCanvas = document.createElement('canvas');
    dCanvas.width = 256;
    dCanvas.height = 320;
    const dCtx = dCanvas.getContext('2d')!;
    const dTex = trackTex(new THREE.CanvasTexture(dCanvas));
    dTex.colorSpace = THREE.SRGBColorSpace;
    draw2DDemonFrame(dCtx, spec, i * 1.1, 0.1, spec.baseShout);
    dTex.needsUpdate = true;

    const dMat = trackMat(
      new THREE.SpriteMaterial({
        map: dTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const sprite = new THREE.Sprite(dMat);
    const sc = i === 0 || i === 5 ? 1.14 : 0.96;
    sprite.position.set(cx + ox, oy, cz + oz);
    sprite.scale.set(4.1 * sc, 5.1 * sc, 1);
    sprite.visible = true; // Present right from the start!
    forestGroup.add(sprite);

    spectatorDemons.push({
      sprite,
      canvas: dCanvas,
      ctx: dCtx,
      tex: dTex,
      spec,
      baseX: cx + ox,
      baseY: oy,
      baseZ: cz + oz,
      baseScaleW: 4.1 * sc,
      baseScaleH: 5.1 * sc,
      phase: i * 1.17,
      shoutIdx: i % DEMON_SHOUTS.length,
      lastRedraw: -1,
    });
  }

  const purpleCrowdLights = [
    new THREE.PointLight(0x9b22ff, 2.2, 24, 1.35),
    new THREE.PointLight(0xa92cff, 2.2, 24, 1.35),
  ];
  purpleCrowdLights[0].position.set(cx - 9.5, 4.2, cz - 7.8);
  purpleCrowdLights[1].position.set(cx + 9.5, 4.2, cz - 7.8);
  forestGroup.add(purpleCrowdLights[0], purpleCrowdLights[1]);

  // 6. 3D Braided Hemp Fire Rope with Organic Curling Flame Sprites & Diamond Embers
  // (Closely matching the attached fiery braided rope reference image!)
  const SEGMENT_COUNT = 44;
  const ropeTexPair = createBraidedFireRopeTexture(maxAnisotropy);
  const braidedMap = trackTex(ropeTexPair.map);
  const braidedEmissive = trackTex(ropeTexPair.emissiveMap);

  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: braidedMap,
      emissive: 0xff7b14,
      emissiveMap: braidedEmissive,
      emissiveIntensity: 1.45,
      roughness: 0.62,
      metalness: 0.05,
    })
  );
  // Subtle molten inner strand twisting helically around the hemp core
  const innerStrandMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd24a,
      transparent: true,
      opacity: 0.85,
    })
  );

  const ropeSegGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 1, 10));
  const strandBeadGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1, 6));
  const ropeSegs: THREE.Mesh[] = [];
  const strandSegs: THREE.Mesh[] = [];
  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const seg = new THREE.Mesh(ropeSegGeo, ropeMat);
    seg.castShadow = true;
    forestGroup.add(seg);
    ropeSegs.push(seg);

    const strand = new THREE.Mesh(strandBeadGeo, innerStrandMat);
    forestGroup.add(strand);
    strandSegs.push(strand);
  }

  // Organic curling flame billboard sprites hugging the braided rope
  const flameTextures = [
    trackTex(createFlameWispTexture(maxAnisotropy, 0)),
    trackTex(createFlameWispTexture(maxAnisotropy, 1)),
    trackTex(createFlameWispTexture(maxAnisotropy, 2)),
  ];
  const flameSprites: Array<{
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    ptIdx: number;
    phase: number;
    baseScale: number;
    leanSign: number;
  }> = [];
  for (let i = 2; i <= SEGMENT_COUNT - 2; i += 2) {
    const fMat = trackMat(
      new THREE.SpriteMaterial({
        map: flameTextures[i % 3],
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.94,
      })
    );
    const sp = new THREE.Sprite(fMat);
    forestGroup.add(sp);
    const u = i / SEGMENT_COUNT;
    const centerBias = 0.85 + Math.sin(u * Math.PI) * 0.55;
    flameSprites.push({
      sprite: sp,
      mat: fMat,
      ptIdx: i,
      phase: i * 1.37,
      baseScale: centerBias,
      leanSign: i % 4 === 0 ? 1 : -1,
    });
  }

  // Bright flickering ember lights tracking the swinging fiery rope
  const ropeLightA = new THREE.PointLight(0xff7718, 5.8, 28, 1.3);
  const ropeLightB = new THREE.PointLight(0xffa424, 5.2, 26, 1.3);
  const whipFlashLight = new THREE.PointLight(0xff9224, 0, 28, 1.25);
  whipFlashLight.position.set(cx, 0.75, cz);
  forestGroup.add(ropeLightA, ropeLightB, whipFlashLight);

  // Pre-allocated diamond ember spark particle pool trailing off the braided fire rope
  const EMBER_COUNT = 42;
  const emberTex = trackTex(createEmberSparkTexture(maxAnisotropy));
  const emberPool: Array<{
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    age: number;
    life: number;
    vx: number;
    vy: number;
    vz: number;
    active: boolean;
  }> = [];
  let emberSpawnIdx = 0;
  let emberSpawnTimer = 0;
  for (let i = 0; i < EMBER_COUNT; i++) {
    const emMat = trackMat(
      new THREE.SpriteMaterial({
        map: emberTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      })
    );
    const emSp = new THREE.Sprite(emMat);
    emSp.visible = false;
    forestGroup.add(emSp);
    emberPool.push({
      sprite: emSp,
      mat: emMat,
      age: 0,
      life: 0.7,
      vx: 0,
      vy: 2.0,
      vz: 0,
      active: false,
    });
  }

  // Fiery ground-impact whip-crack streak
  const whipFlashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff8c1a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const whipFlash = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ropeHalfSpan * 1.92, 1.55)),
    whipFlashMat
  );
  whipFlash.rotation.x = -Math.PI / 2;
  whipFlash.position.set(cx, 0.09, cz);
  whipFlash.visible = false;
  forestGroup.add(whipFlash);

  const whipCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff099,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const whipCore = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ropeHalfSpan * 1.88, 0.42)),
    whipCoreMat
  );
  whipCore.rotation.x = -Math.PI / 2;
  whipCore.position.set(cx, 0.11, cz);
  whipCore.visible = false;
  forestGroup.add(whipCore);

  // Scratch vectors (zero GC in loop)
  const _pts: THREE.Vector3[] = [];
  for (let i = 0; i <= SEGMENT_COUNT; i++) {
    _pts.push(new THREE.Vector3());
  }
  const _mid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _quat = new THREE.Quaternion();

  let curDarkBoost = 0;
  const updateRopeSegments = (ropeAngle: number, elapsed: number) => {
    for (let i = 0; i <= SEGMENT_COUNT; i++) {
      const u = i / SEGMENT_COUNT;
      const pt = sampleRopePoint(u, ropeAngle, cx, cz, ropeHalfSpan, ropeAnchorY, ropeSagRadius);
      _pts[i].set(pt.x, pt.y, pt.z);
    }

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const a = _pts[i];
      const b = _pts[i + 1];
      _mid.addVectors(a, b).multiplyScalar(0.5);
      _dir.subVectors(b, a);
      const len = Math.max(0.001, _dir.length());
      _dir.multiplyScalar(1 / len);
      _quat.setFromUnitVectors(_up, _dir);

      const seg = ropeSegs[i];
      seg.position.copy(_mid);
      seg.quaternion.copy(_quat);
      seg.scale.set(1, len + 0.06, 1);

      // Helical glowing fire-ribbon wrapping around the braided rope
      const twistA = i * 0.92 + elapsed * 7.5;
      const st = strandSegs[i];
      st.position.set(
        _mid.x,
        _mid.y + Math.sin(twistA) * 0.155,
        _mid.z + Math.cos(twistA) * 0.155
      );
      st.quaternion.copy(_quat);
      st.scale.set(1, len + 0.05, 1);
    }

    // Flickering organic flame plumes hugging the rope
    for (let i = 0; i < flameSprites.length; i++) {
      const rf = flameSprites[i];
      const p = _pts[rf.ptIdx];
      const flickW = 0.72 + Math.sin(elapsed * 16 + rf.phase) * 0.18;
      const flickH = 1.05 + Math.cos(elapsed * 21 + rf.phase * 1.4) * 0.34;
      const s = rf.baseScale * (1 + curDarkBoost * 0.18);
      rf.sprite.position.set(p.x, p.y + 0.38 * s * flickH, p.z);
      rf.sprite.scale.set(flickW * s * 0.95, flickH * s * 1.12, 1);
      rf.mat.rotation =
        Math.sin(elapsed * 11 + rf.phase) * 0.24 + rf.leanSign * 0.12;
      rf.mat.opacity = 0.78 + Math.sin(elapsed * 19 + rf.phase) * 0.18;
    }

    const pLeft = _pts[Math.floor(SEGMENT_COUNT * 0.32)];
    const pRight = _pts[Math.floor(SEGMENT_COUNT * 0.68)];
    ropeLightA.position.set(pLeft.x, pLeft.y + 0.5, pLeft.z);
    ropeLightB.position.set(pRight.x, pRight.y + 0.5, pRight.z);
    const darkLift = 1 + curDarkBoost * 0.55;
    ropeLightA.intensity = (5.6 + Math.sin(elapsed * 19) * 1.2) * darkLift;
    ropeLightB.intensity = (5.0 + Math.cos(elapsed * 22 + 1.1) * 1.1) * darkLift;
    ropeMat.emissiveIntensity =
      (1.38 + Math.sin(elapsed * 15) * 0.26) * (1 + curDarkBoost * 0.38);
  };

  updateRopeSegments(0, 0);

  let prevElapsed = 0;
  let prevSinAngle = Math.sin(0);
  let whipFlashTimer = 0;
  const WHIP_FLASH_DUR = 0.34;
  let tauntIdx = 0;
  let tauntTimer = 0;
  let wasLaughing = false;
  let backdropTimer = 0;

  return {
    update: (
      elapsed: number,
      ropeAngle: number,
      laughIntensity: number,
      level = 1,
      darkness = 0
    ) => {
      const dt = Math.min(0.08, Math.max(0.001, elapsed - prevElapsed));
      prevElapsed = elapsed;
      const clampedDark = Math.max(0, Math.min(1, darkness));
      curDarkBoost = clampedDark;

      // Keep the 2D night sky & night lights visibly twinkling at all times!
      backdropTimer += dt;
      if (backdropTimer >= 0.08) {
        backdropTimer = 0;
        drawNightBackdrop(backdropData.ctx, 1024, 512, elapsed, level);
        backdropTex.needsUpdate = true;
      }

      // Softly preserve warm night lights even as intensity climbs
      spookyMoonLight.intensity = 2.9 * (1 - clampedDark * 0.65);
      nightWarmLightL.intensity = 2.2 + Math.sin(elapsed * 3.1) * 0.28 + clampedDark * 0.9;
      nightWarmLightR.intensity = 2.2 + Math.cos(elapsed * 3.4) * 0.28 + clampedDark * 0.9;
      dogEyeLight.intensity = 1.9 + clampedDark * 2.0 + Math.sin(elapsed * 9) * 0.25;

      // Animate glowing fire seams crawling along the twisted hemp rope
      braidedMap.offset.x = (elapsed * 0.22) % 1;
      braidedEmissive.offset.x = (elapsed * 0.22) % 1;
      updateRopeSegments(ropeAngle, elapsed);

      // Ground whip-crack shockwave
      const curSinAngle = Math.sin(ropeAngle);
      if (prevSinAngle >= -0.94 && curSinAngle < -0.94) {
        whipFlashTimer = WHIP_FLASH_DUR;
        whipFlash.visible = true;
        whipCore.visible = true;
        for (let k = 0; k < 6; k++) {
          const sp = emberPool[emberSpawnIdx % EMBER_COUNT];
          emberSpawnIdx += 1;
          const u = 0.14 + (k + Math.random() * 0.6) * 0.13;
          const sx = cx - ropeHalfSpan + ropeHalfSpan * 2 * u;
          sp.active = true;
          sp.age = 0;
          sp.life = 0.42 + Math.random() * 0.25;
          sp.vx = (Math.random() - 0.5) * 4.5;
          sp.vy = 2.8 + Math.random() * 2.6;
          sp.vz = (Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 2.2);
          sp.sprite.position.set(sx, 0.22, cz);
          sp.sprite.scale.setScalar(0.45);
          sp.sprite.visible = true;
        }
      }
      prevSinAngle = curSinAngle;

      if (whipFlashTimer > 0) {
        whipFlashTimer = Math.max(0, whipFlashTimer - dt);
        const t = 1 - whipFlashTimer / WHIP_FLASH_DUR;
        const fade = Math.pow(1 - t, 1.7);
        whipFlash.scale.set(1, 1 + t * 2.25, 1);
        whipFlashMat.opacity = fade * 0.92;
        whipCore.scale.set(1, 1 + t * 0.85, 1);
        whipCoreMat.opacity = fade * 0.98;
        whipFlashLight.intensity = fade * (8.2 + clampedDark * 4.2);
        if (whipFlashTimer <= 0) {
          whipFlash.visible = false;
          whipCore.visible = false;
          whipFlashLight.intensity = 0;
        }
      }

      // Floating diamond ember sparks streaming off the blazing braided rope
      emberSpawnTimer += dt;
      if (emberSpawnTimer >= 0.035) {
        emberSpawnTimer = 0;
        const sp = emberPool[emberSpawnIdx % EMBER_COUNT];
        emberSpawnIdx += 1;
        const ptIdx = 2 + Math.floor(Math.random() * (SEGMENT_COUNT - 4));
        const origin = _pts[ptIdx];
        sp.active = true;
        sp.age = 0;
        sp.life = 0.58 + Math.random() * 0.36;
        sp.vx = (Math.random() - 0.5) * 1.3;
        sp.vy = 1.9 + Math.random() * 1.9;
        sp.vz = (Math.random() - 0.5) * 1.2;
        sp.sprite.position.copy(origin);
        sp.sprite.scale.setScalar(0.38 + Math.random() * 0.22);
        sp.sprite.visible = true;
      }
      for (let i = 0; i < EMBER_COUNT; i++) {
        const sp = emberPool[i];
        if (!sp.active) continue;
        sp.age += dt;
        if (sp.age >= sp.life) {
          sp.active = false;
          sp.sprite.visible = false;
          continue;
        }
        const p = sp.age / sp.life;
        sp.sprite.position.x += sp.vx * dt;
        sp.sprite.position.y += sp.vy * dt;
        sp.sprite.position.z += sp.vz * dt;
        const sc = (1 - p * 0.55) * 0.48;
        sp.sprite.scale.set(sc * 0.85, sc * 1.25, 1);
        sp.mat.opacity = Math.sin(p * Math.PI) * 0.96;
      }

      // 3D Demonic Nubelle mocking & swaying
      const isLaughing = laughIntensity > 0.05;
      tauntTimer += dt;
      if ((isLaughing && !wasLaughing) || tauntTimer >= 2.6) {
        tauntTimer = 0;
        tauntIdx = (tauntIdx + 1) % TAUNT_PHRASES.length;
        drawTaunt(TAUNT_PHRASES[tauntIdx]);
      }
      wasLaughing = isLaughing;

      const mockBounce =
        Math.abs(Math.sin(elapsed * (isLaughing ? 18 : 6.2))) *
        (isLaughing ? 0.34 : 0.16);
      demonBodyPivot.position.y = 2.0 + Math.sin(elapsed * 2.4) * 0.16 + mockBounce;
      demonBodyPivot.position.x = Math.sin(elapsed * (isLaughing ? 5.2 : 2.8)) * 0.36;
      demonBodyPivot.rotation.z =
        Math.sin(elapsed * (isLaughing ? 8.0 : 3.4)) * (isLaughing ? 0.14 : 0.07);
      demonHeadPivot.rotation.x = isLaughing
        ? -0.18 - Math.sin(elapsed * 19) * 0.18
        : -0.05 + Math.sin(elapsed * 3.8) * 0.1;
      demonHeadPivot.rotation.z =
        Math.sin(elapsed * (isLaughing ? 9.5 : 4.2)) * (isLaughing ? 0.18 : 0.1);
      grinMesh.scale.y = isLaughing
        ? 1.2 + Math.abs(Math.sin(elapsed * 19)) * 0.85
        : 0.95 + Math.abs(Math.sin(elapsed * 6)) * 0.3;
      demonHornMat.emissiveIntensity =
        (isLaughing
          ? 1.05 + Math.sin(elapsed * 16) * 0.35
          : 0.58 + Math.sin(elapsed * 5) * 0.18) *
        (1 + clampedDark * 0.5);
      demonLight.intensity =
        (isLaughing
          ? 5.6 + Math.sin(elapsed * 18) * 1.2
          : 4.2 + Math.sin(elapsed * 4.5) * 0.7) *
        (1 + clampedDark * 0.45);
      demonEyeLight.intensity =
        (isLaughing ? 5.2 : 3.2) + clampedDark * 3.0 + Math.sin(elapsed * 15) * 0.6;
      demonAuraMat.opacity = 0.22 + clampedDark * 0.2 + Math.sin(elapsed * 6.5) * 0.06;
      demonAuraHalo.rotation.z = -elapsed * 0.65;
      const auraS = 1 + Math.sin(elapsed * 4.2) * 0.08 + (isLaughing ? 0.14 : 0);
      demonAuraHalo.scale.set(auraS, auraS, 1);
      demonCrimsonGlowMat.opacity = isLaughing
        ? 0.72 + Math.sin(elapsed * 14) * 0.16
        : 0.5 + Math.sin(elapsed * 3.5) * 0.1;
      demonTailPivot.rotation.y = Math.sin(elapsed * (isLaughing ? 13.5 : 9.2)) * 0.78;
      demonTailPivot.rotation.x = Math.sin(elapsed * 4.6) * 0.16;
      demonRing.rotation.z = elapsed * (isLaughing ? 1.6 : 0.9);

      const tauntScalePulse = isLaughing
        ? 1.18 + Math.sin(elapsed * 18) * 0.09
        : 1.0 + Math.sin(elapsed * 4.5) * 0.05;
      demonTauntSprite.scale.set(4.8 * tauntScalePulse, 1.8 * tauntScalePulse, 1);
      demonTauntSprite.position.y =
        7.25 + Math.sin(elapsed * 4.2) * 0.22 + (isLaughing ? 0.2 : 0);

      // Animate 2D Spectator Demons continuously from the very beginning!
      // Excitement grows with time/level so they get MORE astonished & louder!
      const excitement = Math.min(
        1,
        Math.max(0.06, (level - 1) * 0.22 + clampedDark * 0.35 + (isLaughing ? 0.25 : 0))
      );
      const animSpeed = 4.2 + excitement * 7.8;
      for (let i = 0; i < spectatorDemons.length; i++) {
        const sd = spectatorDemons[i];
        sd.sprite.visible = true;
        const fPhase = elapsed * animSpeed + sd.phase;
        const hypeBounce = Math.abs(Math.sin(fPhase)) * (0.14 + excitement * 0.52);
        const shakeX = Math.sin(fPhase * 2.2) * (excitement * 0.22);
        sd.sprite.position.set(sd.baseX + shakeX, sd.baseY + hypeBounce, sd.baseZ);
        const sPop = 1 + excitement * 0.14 + Math.sin(fPhase) * (0.04 + excitement * 0.05);
        sd.sprite.scale.set(sd.baseScaleW * sPop, sd.baseScaleH * sPop, 1);

        // Redraw 2D cartoon animation frames (~12fps per demon, silky smooth & low cost)
        if (elapsed - sd.lastRedraw >= 0.08 + (i % 3) * 0.015) {
          sd.lastRedraw = elapsed;
          const slot = Math.floor(elapsed / Math.max(0.95, 2.4 - excitement * 1.4)) + i;
          const shoutText =
            excitement < 0.2
              ? sd.spec.baseShout
              : DEMON_SHOUTS[slot % DEMON_SHOUTS.length];
          draw2DDemonFrame(sd.ctx, sd.spec, fPhase, excitement, shoutText);
          sd.tex.needsUpdate = true;
        }
      }
      purpleCrowdLights[0].intensity =
        2.0 + excitement * 3.8 + Math.sin(elapsed * 5.1) * 0.45;
      purpleCrowdLights[1].intensity =
        2.0 + excitement * 3.8 + Math.cos(elapsed * 4.4) * 0.45;

      // 3D Sinister Dog Crank + Evil Laugh Animation
      crankArmPivot.rotation.x = ropeAngle;
      const laughSpeed = laughIntensity > 0.2 ? 22 : 12;
      const laughWave = Math.abs(Math.sin(elapsed * laughSpeed));
      jawPivot.rotation.x = 0.08 + laughWave * (0.28 + laughIntensity * 0.22);
      dogHeadPivot.rotation.x = -0.06 - laughWave * 0.12;
      dogHeadPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.07;
      dogBodyPivot.position.y = 0.9 + Math.abs(Math.sin(elapsed * 7.5)) * 0.07;
      tailPivot.rotation.y = Math.sin(elapsed * 10) * 0.55;

      // Floating warm night fireflies
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        f.mesh.position.x = f.baseX + Math.sin(elapsed * 1.1 + f.phase) * 0.85;
        f.mesh.position.y = 1.4 + Math.sin(elapsed * 1.8 + f.phase * 1.7) * 0.45;
        f.mesh.position.z = f.baseZ + Math.cos(elapsed * 0.9 + f.phase) * 0.85;
      }
    },

    checkRopeHit: (
      px: number,
      py: number,
      pz: number,
      ropeAngle: number
    ): boolean => {
      const startX = cx - ropeHalfSpan;
      const endX = cx + ropeHalfSpan;
      if (px <= startX + 0.6 || px >= endX - 0.6) return false;
      const u = (px - startX) / (endX - startX);
      const pt = sampleRopePoint(u, ropeAngle, cx, cz, ropeHalfSpan, ropeAnchorY, ropeSagRadius);

      if (pt.y > 0.78) return false;
      const dz = Math.abs(pz - pt.z);
      if (dz > 0.46) return false;
      return py < pt.y + 0.2;
    },

    // Four widely separated non-overlapping player slots across the center jump zone!
    getStartPositions: () => {
      const slots: JumpRopeSlotPos[] = [
        { x: cx - 5.4, z: cz, yaw: Math.PI / 2 },
        { x: cx - 1.8, z: cz, yaw: Math.PI / 2 },
        { x: cx + 1.8, z: cz, yaw: -Math.PI / 2 },
        { x: cx + 5.4, z: cz, yaw: -Math.PI / 2 },
      ];
      return {
        p1: slots[0],
        p2: slots[1],
        p3: slots[2],
        p4: slots[3],
        slots,
      };
    },
  };
}
