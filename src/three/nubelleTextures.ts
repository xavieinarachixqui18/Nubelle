import * as THREE from 'three';

function setupTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rotation = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = rotation + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export interface NubelleTextureSet {
  face: THREE.CanvasTexture;
  dress: THREE.CanvasTexture;
  rainbowBand: THREE.CanvasTexture;
  tail: THREE.CanvasTexture;
  miniRainbow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createNubelleTextures(maxAnisotropy = 4): NubelleTextureSet {
  // 1. Face Texture (512x512)
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const fctx = faceCanvas.getContext('2d')!;

  // Soft pale cream-pink skin
  fctx.fillStyle = '#fff3f6';
  fctx.fillRect(0, 0, 512, 512);

  // Rosy cheek blush ovals
  const drawBlush = (x: number, y: number) => {
    const grad = fctx.createRadialGradient(x, y, 6, x, y, 54);
    grad.addColorStop(0, 'rgba(255, 148, 184, 0.72)');
    grad.addColorStop(1, 'rgba(255, 148, 184, 0)');
    fctx.fillStyle = grad;
    fctx.save();
    fctx.translate(x, y);
    fctx.scale(1.35, 0.78);
    fctx.beginPath();
    fctx.arc(0, 0, 48, 0, Math.PI * 2);
    fctx.fill();
    fctx.restore();
  };
  drawBlush(136, 336);
  drawBlush(376, 336);

  // LEFT EYE (viewer's left): Lavender-purple with glowing rainbow-bordered white star
  const lx = 152;
  const ly = 266;
  const eyeR = 76;

  // Eyelash spike
  fctx.fillStyle = '#5e3c6b';
  fctx.beginPath();
  fctx.moveTo(lx - 58, ly - 50);
  fctx.lineTo(lx - 76, ly - 84);
  fctx.lineTo(lx - 28, ly - 68);
  fctx.closePath();
  fctx.fill();

  // Outer iris border
  fctx.fillStyle = '#6c497c';
  fctx.beginPath();
  fctx.arc(lx, ly, eyeR + 6, 0, Math.PI * 2);
  fctx.fill();

  // Lavender gradient iris
  const leftGrad = fctx.createLinearGradient(lx, ly - eyeR, lx, ly + eyeR);
  leftGrad.addColorStop(0, '#c8b6ff');
  leftGrad.addColorStop(0.45, '#b69cff');
  leftGrad.addColorStop(0.5, '#9f82ff');
  leftGrad.addColorStop(1, '#ae94ff');
  fctx.fillStyle = leftGrad;
  fctx.beginPath();
  fctx.arc(lx, ly, eyeR, 0, Math.PI * 2);
  fctx.fill();

  // Subtle pastel rainbow glow ring around star
  const starHalo = fctx.createLinearGradient(lx - 45, ly - 45, lx + 45, ly + 45);
  starHalo.addColorStop(0, '#ffb0d8');
  starHalo.addColorStop(0.35, '#fff39e');
  starHalo.addColorStop(0.7, '#9cf5c5');
  starHalo.addColorStop(1, '#9cd8ff');
  fctx.fillStyle = starHalo;
  drawFivePointStar(fctx, lx, ly + 4, 52, 22, -0.2);
  fctx.fill();

  // Crisp white star inside left eye
  fctx.fillStyle = '#ffffff';
  drawFivePointStar(fctx, lx, ly + 4, 42, 17, -0.2);
  fctx.fill();

  // Glossy eye highlight
  fctx.fillStyle = 'rgba(255,255,255,0.85)';
  fctx.beginPath();
  fctx.arc(lx - 26, ly - 32, 12, 0, Math.PI * 2);
  fctx.fill();

  // RIGHT EYE (viewer's right): Bright pink/magenta with white spiral swirl
  const rx = 360;
  const ry = 266;

  // Cute top-right eyelash notch
  fctx.fillStyle = '#6c497c';
  fctx.beginPath();
  fctx.moveTo(rx + 28, ry - 68);
  fctx.lineTo(rx + 56, ry - 94);
  fctx.lineTo(rx + 64, ry - 54);
  fctx.closePath();
  fctx.fill();

  fctx.fillStyle = '#6c497c';
  fctx.beginPath();
  fctx.arc(rx, ry, eyeR + 6, 0, Math.PI * 2);
  fctx.fill();

  // Two-tone pastel pink/magenta iris matching reference
  fctx.fillStyle = '#f878d3';
  fctx.beginPath();
  fctx.arc(rx, ry, eyeR, 0, Math.PI * 2);
  fctx.fill();

  fctx.save();
  fctx.beginPath();
  fctx.arc(rx, ry, eyeR, 0, Math.PI * 2);
  fctx.clip();
  fctx.fillStyle = '#ffa6e6';
  fctx.fillRect(rx - eyeR, ry - eyeR, eyeR * 2, eyeR * 0.96);
  fctx.restore();

  // White spiral swirl inside right eye
  fctx.strokeStyle = '#ffd8f5';
  fctx.lineWidth = 7;
  fctx.lineCap = 'round';
  fctx.beginPath();
  for (let t = 0; t <= Math.PI * 4.5; t += 0.12) {
    const rad = t * 4.2;
    const sx = rx + Math.cos(t + 0.6) * rad;
    const sy = ry + Math.sin(t + 0.6) * rad;
    if (t === 0) fctx.moveTo(sx, sy);
    else fctx.lineTo(sx, sy);
  }
  fctx.stroke();

  fctx.fillStyle = 'rgba(255,255,255,0.85)';
  fctx.beginPath();
  fctx.arc(rx - 26, ry - 32, 11, 0, Math.PI * 2);
  fctx.fill();

  // Cute :3 mouth with tiny white fangs
  fctx.strokeStyle = '#a45b75';
  fctx.lineWidth = 6.5;
  fctx.lineCap = 'round';
  fctx.lineJoin = 'round';
  fctx.beginPath();
  fctx.moveTo(214, 372);
  fctx.quadraticCurveTo(235, 392, 256, 374);
  fctx.quadraticCurveTo(277, 392, 298, 372);
  fctx.stroke();

  // Tiny fangs
  fctx.fillStyle = '#ffffff';
  fctx.strokeStyle = '#a45b75';
  fctx.lineWidth = 3.5;
  const drawFang = (fx: number) => {
    fctx.beginPath();
    fctx.moveTo(fx - 7, 376);
    fctx.lineTo(fx, 392);
    fctx.lineTo(fx + 7, 376);
    fctx.closePath();
    fctx.fill();
    fctx.stroke();
  };
  drawFang(222);
  drawFang(290);

  // 2. Dress Texture (Horizontal Pastel Rainbow Stripes + Lavender hem)
  const dressCanvas = document.createElement('canvas');
  dressCanvas.width = 256;
  dressCanvas.height = 256;
  const dctx = dressCanvas.getContext('2d')!;
  const dressBands = [
    { stop: 0.0, h: 0.23, color: '#ffc8df' },
    { stop: 0.23, h: 0.22, color: '#fff3b8' },
    { stop: 0.45, h: 0.22, color: '#cef7d3' },
    { stop: 0.67, h: 0.21, color: '#bae5ff' },
    { stop: 0.88, h: 0.12, color: '#dcc4ff' },
  ];
  dressBands.forEach((b) => {
    dctx.fillStyle = b.color;
    dctx.fillRect(0, b.stop * 256, 256, b.h * 256 + 1);
  });
  // Soft seam outline near hem
  dctx.fillStyle = 'rgba(130, 110, 145, 0.28)';
  dctx.fillRect(0, 223, 256, 3);

  // 3. Rainbow Halo Headband Texture
  const bandCanvas = document.createElement('canvas');
  bandCanvas.width = 256;
  bandCanvas.height = 128;
  const bctx = bandCanvas.getContext('2d')!;
  const bandColors = ['#ffc1da', '#fff3ad', '#c8f6ce', '#b5e3ff'];
  bandColors.forEach((col, i) => {
    bctx.fillStyle = col;
    bctx.fillRect(0, i * 32, 256, 33);
  });
  bctx.fillStyle = 'rgba(130, 115, 155, 0.35)';
  bctx.fillRect(0, 0, 256, 4);
  bctx.fillRect(0, 124, 256, 4);

  // 4. Tail Texture (Mint -> Sky Blue -> Rainbow curve + Tiny Pastel Stars)
  const tailCanvas = document.createElement('canvas');
  tailCanvas.width = 256;
  tailCanvas.height = 512;
  const tctx = tailCanvas.getContext('2d')!;
  const tailGrad = tctx.createLinearGradient(0, 0, 0, 512);
  tailGrad.addColorStop(0, '#d7f7db');
  tailGrad.addColorStop(0.5, '#d8eeff');
  tailGrad.addColorStop(0.72, '#ffcfe2');
  tailGrad.addColorStop(0.82, '#fff5ba');
  tailGrad.addColorStop(0.91, '#cef7d3');
  tailGrad.addColorStop(1, '#c3e6ff');
  tctx.fillStyle = tailGrad;
  tctx.fillRect(0, 0, 256, 512);

  // Scattered pastel stars across the tail
  const starColors = ['#ff8fc3', '#ffe066', '#69c6ff', '#8be897', '#c29eff'];
  const tailStars = [
    [42, 48], [130, 74], [208, 44], [84, 136], [174, 154],
    [38, 218], [132, 240], [214, 210], [72, 314], [186, 326],
    [48, 396], [142, 424], [212, 392], [98, 470], [180, 476],
  ];
  tailStars.forEach(([sx, sy], idx) => {
    tctx.fillStyle = starColors[idx % starColors.length];
    drawFivePointStar(tctx, sx, sy, 10, 4.5, idx * 0.4);
    tctx.fill();
  });

  // 5. Mini Rainbow Bracelet Texture
  const miniCanvas = document.createElement('canvas');
  miniCanvas.width = 128;
  miniCanvas.height = 128;
  const mctx = miniCanvas.getContext('2d')!;
  const miniCols = ['#ff5575', '#ff9b3d', '#ffe652', '#70e259', '#49aaff', '#a366ff'];
  miniCols.forEach((col, i) => {
    mctx.fillStyle = col;
    mctx.fillRect(0, (i * 128) / miniCols.length, 128, 128 / miniCols.length + 1);
  });

  const face = setupTexture(faceCanvas, maxAnisotropy);
  const dress = setupTexture(dressCanvas, maxAnisotropy);
  const rainbowBand = setupTexture(bandCanvas, maxAnisotropy);
  const tail = setupTexture(tailCanvas, maxAnisotropy);
  const miniRainbow = setupTexture(miniCanvas, maxAnisotropy);

  return {
    face,
    dress,
    rainbowBand,
    tail,
    miniRainbow,
    dispose: () => {
      face.dispose();
      dress.dispose();
      rainbowBand.dispose();
      tail.dispose();
      miniRainbow.dispose();
    },
  };
}
