import * as THREE from 'three';
import type { CharacterId } from './buildBlackDogModel';

export type NahualForm = 'wolf' | 'owl' | 'jaguar' | 'snake';

export const NAHUAL_META_3D: Record<NahualForm, { label: string; short: string; emoji: string; color: number; hex: string }> = {
  wolf: { label: '🐺 ¡LOBO NAHUAL!', short: 'F3 LOBO', emoji: '🐺', color: 0x22d3ee, hex: '#22d3ee' },
  owl: { label: '🦉 ¡LECHUZA NAHUAL!', short: 'F3 LECHUZA', emoji: '🦉', color: 0xfde047, hex: '#fde047' },
  jaguar: { label: '🐆 ¡JAGUAR NAHUAL!', short: 'F3 JAGUAR', emoji: '🐆', color: 0xfb923c, hex: '#fb923c' },
  snake: { label: '🐍 ¡SERPIENTE NAHUAL!', short: 'F3 SERPIENTE', emoji: '🐍', color: 0x34d399, hex: '#34d399' },
};

export function createDadFaceCanvasTexture(
  mode: 'calm' | 'angry' | 'scream' | 'smile',
  maxAniso = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;

  // Warm medium olive-tan skin tone faithful to Dad's photo
  const skinBase = mode === 'scream' ? '#df7f62' : mode === 'angry' ? '#d98f6f' : '#cc9872';
  const skinDark = mode === 'scream' ? '#b8533d' : '#ab7754';
  const grad = g.createRadialGradient(128, 118, 22, 128, 128, 128);
  grad.addColorStop(0, skinBase);
  grad.addColorStop(1, skinDark);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Subtle forehead hair fade shadow
  g.fillStyle = '#181414';
  g.fillRect(0, 0, 256, 40);
  g.beginPath();
  g.ellipse(128, 42, 130, 20, 0, 0, Math.PI * 2);
  g.fill();

  // Light dark trimmed stubble / beard shadow around jaw, chin & upper lip (faithful to photo!)
  const stubbleGrad = g.createRadialGradient(128, 204, 18, 128, 204, 90);
  stubbleGrad.addColorStop(0, 'rgba(32, 24, 22, 0.34)');
  stubbleGrad.addColorStop(0.7, 'rgba(32, 24, 22, 0.22)');
  stubbleGrad.addColorStop(1, 'rgba(32, 24, 22, 0)');
  g.fillStyle = stubbleGrad;
  g.beginPath();
  g.ellipse(128, 204, 86, 56, 0, 0, Math.PI * 2);
  g.fill();

  // Tiny stubble dots for authentic texture
  g.fillStyle = 'rgba(24, 18, 16, 0.35)';
  for (let i = 0; i < 240; i++) {
    const ang = (i * 1.91) % (Math.PI * 2);
    const rad = ((i * 37) % 100) / 100;
    const dx = Math.cos(ang) * rad * 76;
    const dy = Math.sin(ang) * rad * 36;
    if (dy > -22 && Math.abs(dx) < 74) {
      g.fillRect(128 + dx, 198 + dy, 1.8, 1.8);
    }
  }
  // Upper lip mustache stubble hint
  g.fillStyle = 'rgba(24, 18, 16, 0.28)';
  g.beginPath();
  g.ellipse(128, 165, 34, 8, 0, 0, Math.PI * 2);
  g.fill();

  // Soft warm cheeks / anger blush
  g.fillStyle =
    mode === 'scream'
      ? 'rgba(220,38,38,0.34)'
      : mode === 'angry'
        ? 'rgba(220,60,60,0.22)'
        : mode === 'smile'
          ? 'rgba(244,114,182,0.22)'
          : 'rgba(180,100,80,0.12)';
  g.beginPath();
  g.ellipse(76, 134, 22, 12, 0, 0, Math.PI * 2);
  g.ellipse(180, 134, 22, 12, 0, 0, Math.PI * 2);
  g.fill();

  // Defined dark natural eyebrows (angled sharply inward when angry/screaming!)
  g.strokeStyle = '#141111';
  g.lineWidth = 8.5;
  g.lineCap = 'round';
  if (mode === 'angry' || mode === 'scream') {
    g.beginPath();
    g.moveTo(62, 78);
    g.lineTo(114, 96);
    g.moveTo(194, 78);
    g.lineTo(142, 96);
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(64, 84);
    g.quadraticCurveTo(90, 74, 114, 84);
    g.moveTo(142, 84);
    g.quadraticCurveTo(166, 74, 192, 84);
    g.stroke();
  }

  // Expressive eyes (bulging & bloodshot when screaming in Phase 2!)
  const drawEye = (ex: number, ey: number) => {
    const rx = mode === 'scream' ? 20 : 16;
    const ry = mode === 'scream' ? 16 : mode === 'angry' ? 11 : 10;
    if (mode === 'scream') {
      g.fillStyle = 'rgba(220,38,38,0.34)';
      g.beginPath();
      g.ellipse(ex, ey, rx + 5, ry + 4, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = mode === 'scream' ? '#fff4f2' : '#f8fafc';
    g.strokeStyle = '#2b1b17';
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Red veins when furious/screaming
    if (mode === 'scream') {
      g.strokeStyle = 'rgba(220,25,40,0.85)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(ex - rx + 2, ey - 3);
      g.lineTo(ex - 7, ey);
      g.moveTo(ex + rx - 2, ey + 2);
      g.lineTo(ex + 7, ey);
      g.moveTo(ex, ey - ry + 2);
      g.lineTo(ex + 1, ey - 6);
      g.stroke();
    }

    // Dark brown iris + crisp highlight
    g.fillStyle = '#231612';
    const pr = mode === 'scream' ? 5.5 : 7.5;
    g.beginPath();
    g.arc(ex, ey, pr, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(ex - 2.4, ey - 2.4, 2.2, 0, Math.PI * 2);
    g.fill();
  };
  drawEye(89, 108);
  drawEye(167, 108);

  // Subtle nose bridge & nostrils faithful to photo
  g.strokeStyle = 'rgba(92, 52, 34, 0.55)';
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(124, 110);
  g.quadraticCurveTo(116, 134, 114, 146);
  g.quadraticCurveTo(128, 156, 142, 146);
  g.stroke();
  g.fillStyle = 'rgba(72, 38, 24, 0.55)';
  g.beginPath();
  g.ellipse(119, 147, 4.5, 2.8, 0.25, 0, Math.PI * 2);
  g.ellipse(137, 147, 4.5, 2.8, -0.25, 0, Math.PI * 2);
  g.fill();

  // Mouth (neutral calm, warm smile, angry snarl, wide roaring shout!)
  if (mode === 'scream') {
    g.fillStyle = '#3b0812';
    g.strokeStyle = '#7c2d12';
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(128, 196, 46, 30, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    // Upper & lower teeth
    g.fillStyle = '#f8fafc';
    g.fillRect(94, 171, 68, 10);
    g.fillRect(98, 210, 60, 8);
    // Tongue
    g.fillStyle = '#f43f5e';
    g.beginPath();
    g.ellipse(128, 206, 26, 12, 0, 0, Math.PI);
    g.fill();
  } else if (mode === 'angry') {
    g.strokeStyle = '#4c1d1d';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(100, 190);
    g.quadraticCurveTo(128, 174, 156, 190);
    g.stroke();
  } else if (mode === 'smile') {
    g.strokeStyle = '#6d3c34';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(96, 178);
    g.quadraticCurveTo(128, 208, 160, 178);
    g.stroke();
    g.fillStyle = '#fffaf5';
    g.beginPath();
    g.arc(128, 181, 22, 0.08, Math.PI - 0.08);
    g.fill();
  } else {
    g.strokeStyle = '#7d4d42';
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(104, 182);
    g.quadraticCurveTo(128, 188, 152, 182);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createNavySweaterTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b2842';
  g.fillRect(0, 0, 256, 256);

  // Subtle knit fabric weave lines
  g.strokeStyle = 'rgba(255,255,255,0.04)';
  g.lineWidth = 2;
  for (let y = 0; y < 256; y += 8) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  // Crewneck collar shadow ring
  g.strokeStyle = '#0f172a';
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 0, 56, 0, Math.PI);
  g.stroke();

  // Signature small white sail/wave crest emblem on lower left chest (faithful to photo!)
  g.fillStyle = '#f1f5f9';
  g.beginPath();
  g.moveTo(176, 178);
  g.quadraticCurveTo(192, 160, 198, 146);
  g.quadraticCurveTo(192, 170, 188, 182);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(194, 180);
  g.quadraticCurveTo(208, 166, 212, 152);
  g.quadraticCurveTo(206, 172, 202, 184);
  g.closePath();
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createWoodFloorTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5c3b28';
  g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    const y = r * 64;
    g.fillStyle = r % 2 === 0 ? '#69432d' : '#573623';
    g.fillRect(0, y, 512, 62);
    g.fillStyle = 'rgba(30,15,8,0.4)';
    g.fillRect(0, y + 62, 512, 2);
    // Plank joint
    const jx = (r * 137) % 440 + 32;
    g.fillRect(jx, y, 2, 62);
    // Wood grain streaks
    g.strokeStyle = 'rgba(255,215,175,0.06)';
    g.lineWidth = 2;
    for (let s = 0; s < 5; s++) {
      g.beginPath();
      g.moveTo(0, y + 10 + s * 11);
      g.bezierCurveTo(170, y + 14 + s * 10, 340, y + 6 + s * 11, 512, y + 10 + s * 11);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createWallTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#2b2740');
  grad.addColorStop(0.65, '#3b324a');
  grad.addColorStop(1, '#261f33');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);

  // Subtle vertical cozy home wallpaper stripes
  g.fillStyle = 'rgba(255,240,210,0.035)';
  for (let x = 0; x < 512; x += 32) {
    g.fillRect(x, 0, 12, 360);
  }
  // Wooden wainscoting lower band
  g.fillStyle = '#473026';
  g.fillRect(0, 360, 512, 152);
  g.fillStyle = '#73503f';
  g.fillRect(0, 356, 512, 8);
  for (let x = 16; x < 512; x += 64) {
    g.strokeStyle = 'rgba(20,10,5,0.4)';
    g.lineWidth = 3;
    g.strokeRect(x, 376, 48, 118);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTvScreenTexture(broken: boolean, maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const g = c.getContext('2d')!;
  if (!broken) {
    const grad = g.createLinearGradient(0, 0, 512, 288);
    grad.addColorStop(0, '#1d4ed8');
    grad.addColorStop(0.5, '#0ea5e9');
    grad.addColorStop(1, '#10b981');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 288);
    // Soccer stadium / show shapes on TV!
    g.fillStyle = '#22c55e';
    g.fillRect(0, 195, 512, 93);
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(256, 232, 46, 0, Math.PI * 2);
    g.stroke();
    // Little bouncing soccer ball on TV
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(256, 146, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.arc(256, 146, 9, 0, Math.PI * 2);
    g.fill();
    // Banner
    g.fillStyle = 'rgba(15,23,42,0.72)';
    g.fillRect(24, 20, 180, 38);
    g.fillStyle = '#fde047';
    g.font = 'bold 20px sans-serif';
    g.fillText('⚽ PARTIDO EN VIVO', 36, 46);
  } else {
    g.fillStyle = '#090b10';
    g.fillRect(0, 0, 512, 288);
    // Glitchy RGB bars
    const bars = ['#ef4444', '#22c55e', '#38bdf8', '#facc15', '#a855f7'];
    for (let i = 0; i < 22; i++) {
      g.fillStyle = bars[i % bars.length];
      g.globalAlpha = 0.25 + (i % 3) * 0.12;
      g.fillRect((i * 41) % 440, (i * 29) % 240, 26 + (i % 4) * 18, 12 + (i % 3) * 24);
    }
    g.globalAlpha = 1;
    // Shattered spiderweb cracks emanating from impact point!
    const ix = 290;
    const iy = 148;
    g.strokeStyle = '#f8fafc';
    g.lineWidth = 3.5;
    for (let a = 0; a < 11; a++) {
      const ang = (a * Math.PI * 2) / 11 + 0.2;
      g.beginPath();
      g.moveTo(ix, iy);
      g.lineTo(ix + Math.cos(ang) * 90, iy + Math.sin(ang) * 70);
      g.lineTo(ix + Math.cos(ang + 0.12) * 220, iy + Math.sin(ang + 0.12) * 165);
      g.stroke();
    }
    g.lineWidth = 2;
    [32, 68, 112].forEach((r) => {
      g.beginPath();
      g.arc(ix, iy, r, 0, Math.PI * 2);
      g.stroke();
    });
    // Dark impact hole
    g.fillStyle = '#020617';
    g.beginPath();
    g.arc(ix, iy, 18, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createAnimeSprite(
  text: string,
  opts: {
    fgTop?: string;
    fgMid?: string;
    fgBot?: string;
    stroke?: string;
    bgPill?: string;
    bgBorder?: string;
    fontSize?: number;
    skew?: boolean;
    speedLines?: boolean;
    width?: number;
    height?: number;
  } = {}
): THREE.Sprite {
  const w = opts.width ?? 512;
  const h = opts.height ?? 160;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, w, h);

  if (opts.bgPill) {
    const pad = 18;
    const bw = w - pad * 2;
    const bh = h - pad * 2;
    g.fillStyle = opts.bgPill;
    g.strokeStyle = opts.bgBorder ?? '#ffffff';
    g.lineWidth = 6;
    g.beginPath();
    g.roundRect(pad, pad, bw, bh, 22);
    g.fill();
    g.stroke();
  }

  if (opts.speedLines) {
    g.strokeStyle = 'rgba(254,240,138,0.68)';
    g.lineWidth = 5;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(28, h / 2 + i * 16);
      g.lineTo(w - 28, h / 2 + i * 24);
      g.stroke();
    }
  }

  g.save();
  g.translate(w / 2, h / 2 + 4);
  if (opts.skew) g.rotate(-0.09);
  const fs = opts.fontSize ?? (text.length > 14 ? 44 : text.length > 11 ? 52 : 60);
  g.font = `italic 900 ${fs}px Impact, "Arial Black", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 14;
  g.lineJoin = 'round';
  g.strokeStyle = opts.stroke ?? '#09090b';
  g.strokeText(text, 0, 0);
  const grad = g.createLinearGradient(0, -fs * 0.55, 0, fs * 0.55);
  grad.addColorStop(0, opts.fgTop ?? '#fef08a');
  grad.addColorStop(0.5, opts.fgMid ?? '#f97316');
  grad.addColorStop(1, opts.fgBot ?? '#dc2626');
  g.fillStyle = grad;
  g.fillText(text, 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.renderOrder = 10;
  return sp;
}

export function buildEyeglasses3D(scale = 1): THREE.Group {
  const grp = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f1117, roughness: 0.28, metalness: 0.32 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.26,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.85 });

  [-0.085, 0.085].forEach((ox) => {
    // Top, bottom, left, right frame bars
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.022, 0.026), frameMat);
    top.position.set(ox, 0.044, 0);
    grp.add(top);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.017, 0.022), frameMat);
    bot.position.set(ox, -0.04, 0);
    grp.add(bot);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.092, 0.024), frameMat);
    left.position.set(ox - 0.064, 0.002, 0);
    grp.add(left);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.092, 0.024), frameMat);
    right.position.set(ox + 0.064, 0.002, 0);
    grp.add(right);
    // Clear reflective lens
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.072), lensMat);
    lens.position.set(ox, 0.002, 0.004);
    grp.add(lens);
  });
  // Bridge
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.022, 0.024), frameMat);
  bridge.position.set(0, 0.028, 0);
  grp.add(bridge);
  // Subtle silver corner hinge pins
  [-0.155, 0.155].forEach((px) => {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.01, 0.028), pinMat);
    pin.position.set(px, 0.036, 0.005);
    grp.add(pin);
    // Side temple arms
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.016, 0.24), frameMat);
    arm.position.set(px * 1.02, 0.03, -0.12);
    grp.add(arm);
  });

  grp.scale.setScalar(scale);
  return grp;
}

export interface DadRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  faceMesh: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  auraMesh: THREE.Mesh;
  faceTextures: {
    calm: THREE.CanvasTexture;
    angry: THREE.CanvasTexture;
    scream: THREE.CanvasTexture;
    smile: THREE.CanvasTexture;
  };
  setFace: (mode: 'calm' | 'angry' | 'scream' | 'smile') => void;
}

export function buildDad3D(maxAniso = 4): DadRig3D {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xcc9872, roughness: 0.72, metalness: 0.02 });
  const sweaterTex = createNavySweaterTexture(maxAniso);
  const sweaterMat = new THREE.MeshStandardMaterial({ map: sweaterTex, roughness: 0.82, metalness: 0.04 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x1b2842, roughness: 0.84, metalness: 0.04 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.02 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.15 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111011, roughness: 0.65, metalness: 0.08 });

  // Soft angry glow aura disc behind Dad
  const auraMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.18, depthWrite: false })
  );
  auraMesh.position.set(0, 0.72, -0.05);
  root.add(auraMesh);

  // Legs (bottom-center grounded at y = 0!)
  const makeLeg = (zOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(0, 0.44, zOff);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), jeansMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    leg.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.14), shoeMat);
    shoe.position.set(0.04, -0.38, 0);
    shoe.castShadow = true;
    leg.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.028, 0.148), soleMat);
    sole.position.set(0.04, -0.426, 0);
    leg.add(sole);
    return leg;
  };
  const leftLeg = makeLeg(0.11);
  const rightLeg = makeLeg(-0.11);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso (Navy crewneck sweatshirt with white curved sail emblem!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.48, 12), sweaterMat);
  torso.position.set(0, 0.66, 0);
  torso.scale.set(0.84, 1, 1.15);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Collar trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.026, 8, 18), sleeveMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.89, 0);
  bodyGroup.add(collar);

  // Arms
  const makeArm = (zOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(0, 0.84, zOff);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 6, 8), sleeveMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    arm.add(upper);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.05, 8), sleeveMat);
    cuff.position.y = -0.32;
    arm.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skinMat);
    hand.position.y = -0.38;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(0.29);
  const rightArm = makeArm(-0.29);
  bodyGroup.add(leftArm, rightArm);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.12, 10), skinMat);
  neck.position.set(0, 0.92, 0);
  bodyGroup.add(neck);

  // Head Group (scales GIANT in Phase 2!) — faces +X right toward the running players!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.0, 0);
  bodyGroup.add(headGroup);

  const faceTextures = {
    calm: createDadFaceCanvasTexture('calm', maxAniso),
    angry: createDadFaceCanvasTexture('angry', maxAniso),
    scream: createDadFaceCanvasTexture('scream', maxAniso),
    smile: createDadFaceCanvasTexture('smile', maxAniso),
  };

  // Sculpted head base slightly oval-square like photo
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 14), skinMat);
  skull.position.y = 0.17;
  skull.scale.set(0.95, 1.08, 0.94);
  skull.castShadow = true;
  headGroup.add(skull);

  // Front stylized face decal oriented slightly toward the side-view camera (+Z/+X 3/4 look so you clearly recognize Dad!)
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTextures.angry,
    roughness: 0.7,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.34), faceMat);
  faceMesh.position.set(0.11, 0.165, 0.185);
  faceMesh.rotation.y = Math.PI * 0.18; // Turned cleanly so glasses & face read unmistakably in lateral 3D!
  headGroup.add(faceMesh);

  // Neat short black hair cap with subtle volume on top (faithful to photo!)
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.222, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairTop.position.set(-0.01, 0.21, 0);
  hairTop.scale.set(0.97, 0.92, 0.96);
  headGroup.add(hairTop);

  // Side hair fade / temples
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.212, 14, 10, Math.PI * 0.55, Math.PI * 0.9, 0.2, Math.PI * 0.72), hairMat);
  hairBack.position.set(-0.03, 0.17, 0);
  headGroup.add(hairBack);

  // Ears
  [-0.195, 0.195].forEach((ez) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
    ear.position.set(-0.02, 0.15, ez);
    ear.scale.set(0.7, 1.15, 0.5);
    headGroup.add(ear);
  });

  // Signature thick black rectangular glasses positioned right over faceMesh!
  const glasses = buildEyeglasses3D(1.0);
  glasses.position.set(0.125, 0.205, 0.2);
  glasses.rotation.y = Math.PI * 0.18;
  headGroup.add(glasses);

  // Facing +X (right) with slight 3/4 twist so Dad's glasses, navy sail shirt & stubble look awesome!
  bodyGroup.rotation.y = 0.08;

  const setFace = (mode: 'calm' | 'angry' | 'scream' | 'smile') => {
    if (faceMat.map !== faceTextures[mode]) {
      faceMat.map = faceTextures[mode];
      faceMat.needsUpdate = true;
    }
  };

  return {
    root,
    bodyGroup,
    headGroup,
    faceMesh,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraMesh,
    faceTextures,
    setFace,
  };
}

export interface KidRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shieldRing: THREE.Mesh;
}

const KID_PALETTE: Record<CharacterId, { body: number; accent: number; head: number; hair: number; pants: number }> = {
  nubelle: { body: 0xec4899, accent: 0xfde047, head: 0xf3d2b8, hair: 0x3b2314, pants: 0x312e81 },
  perrito: { body: 0x38bdf8, accent: 0xf97316, head: 0xf5e9dd, hair: 0x1f1d1d, pants: 0x1e293b },
  turnoman: { body: 0xef4444, accent: 0xfacc15, head: 0xe6b89c, hair: 0x1c1917, pants: 0x0f172a },
  robotina: { body: 0xa855f7, accent: 0x22d3ee, head: 0xdbeafe, hair: 0x6366f1, pants: 0x334155 },
  alfa5: { body: 0x22c55e, accent: 0xfde047, head: 0xe2e8f0, hair: 0x0ea5e9, pants: 0x1e293b },
};

export function buildKid3D(character: CharacterId, scale = 1): KidRig3D {
  const pal = KID_PALETTE[character] ?? KID_PALETTE.nubelle;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyMat = new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.62, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.35, metalness: 0.25 });
  const headMat = new THREE.MeshStandardMaterial({ color: pal.head, roughness: 0.68, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.6, metalness: 0.1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.78 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  // Legs
  const makeLeg = (zOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(0, 0.24, zOff);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 5, 8), pantsMat);
    limb.position.y = -0.11;
    limb.castShadow = true;
    leg.add(limb);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.088), accentMat);
    shoe.position.set(0.03, -0.21, 0);
    leg.add(shoe);
    return leg;
  };
  const leftLeg = makeLeg(0.072);
  const rightLeg = makeLeg(-0.072);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.138, 0.27, 10), bodyMat);
  torso.position.y = 0.36;
  torso.scale.set(0.85, 1, 1.15);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Chest badge stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.16), accentMat);
  stripe.position.set(0.105, 0.37, 0);
  bodyGroup.add(stripe);

  // Arms
  const makeArm = (zOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(0, 0.45, zOff);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 4, 8), bodyMat);
    limb.position.y = -0.1;
    arm.add(limb);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), headMat);
    hand.position.y = -0.2;
    arm.add(hand);
    return arm;
  };
  const leftArm = makeArm(0.17);
  const rightArm = makeArm(-0.17);
  bodyGroup.add(leftArm, rightArm);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), headMat);
  head.position.set(0, 0.61, 0);
  head.castShadow = true;
  bodyGroup.add(head);

  // Cute hair/hat silhouette
  if (character === 'perrito') {
    [-0.12, 0.12].forEach((ez) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), hairMat);
      ear.position.set(-0.02, 0.74, ez);
      ear.rotation.x = ez > 0 ? 0.35 : -0.35;
      bodyGroup.add(ear);
    });
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(-0.015, 0.635, 0);
    bodyGroup.add(hair);
  }
  // Eyes facing +X/camera
  [-0.048, 0.048].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
    eye.position.set(0.122, 0.62, ez + 0.032);
    bodyGroup.add(eye);
  });

  // Visible 1-second immunity shield ring (hidden until invuln > 0)
  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.025, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85, depthWrite: false })
  );
  shieldRing.position.set(0, 0.38, 0);
  shieldRing.visible = false;
  root.add(shieldRing);

  root.scale.setScalar(scale);
  return { root, bodyGroup, leftArm, rightArm, leftLeg, rightLeg, shieldRing };
}

export function buildObstacle3D(kind: string): { group: THREE.Group; lightMesh?: THREE.Mesh } {
  const g = new THREE.Group();
  let lightMesh: THREE.Mesh | undefined;

  if (kind === 'chair') {
    const wood = new THREE.MeshStandardMaterial({ color: 0x9a5b2c, roughness: 0.75 });
    const cushion = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.88 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.42), wood);
    seat.position.y = 0.28;
    seat.castShadow = true;
    g.add(seat);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.045, 0.36), cushion);
    pad.position.y = 0.33;
    g.add(pad);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.42), wood);
    back.position.set(-0.2, 0.46, 0);
    back.castShadow = true;
    g.add(back);
    [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), wood);
      leg.position.set(lx, 0.14, lz);
      leg.castShadow = true;
      g.add(leg);
    });
  } else if (kind === 'bed') {
    const frame = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.76 });
    const sheet = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.86 });
    const pillow = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.56), frame);
    base.position.y = 0.12;
    base.castShadow = true;
    g.add(base);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.52), sheet);
    mat.position.y = 0.29;
    mat.castShadow = true;
    g.add(mat);
    const headb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.56), frame);
    headb.position.set(-0.4, 0.28, 0);
    headb.castShadow = true;
    g.add(headb);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.42), pillow);
    pil.position.set(-0.24, 0.4, 0);
    g.add(pil);
  } else if (kind === 'plant_pot') {
    const potMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.72 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.28, 12), potMat);
    pot.position.y = 0.14;
    pot.castShadow = true;
    g.add(pot);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.05, 12), potMat);
    rim.position.y = 0.27;
    g.add(rim);
    [[-0.08, 0.4, 0.06], [0.09, 0.44, -0.04], [0, 0.48, 0.02]].forEach(([lx, ly, lz], i) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), leafMat);
      leaf.position.set(lx, ly, lz);
      leaf.scale.set(1.1, 1.35 - i * 0.12, 0.85);
      leaf.castShadow = true;
      g.add(leaf);
    });
  } else if (kind === 'toy') {
    const yMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.1 });
    const pMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.42 });
    const cMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), yMat);
    b1.position.set(-0.1, 0.11, 0);
    b1.rotation.y = 0.35;
    b1.castShadow = true;
    g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), pMat);
    b2.position.set(0.12, 0.09, 0.06);
    b2.rotation.y = -0.4;
    b2.castShadow = true;
    g.add(b2);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), cMat);
    ball.position.set(-0.02, 0.32, -0.02);
    g.add(ball);
  } else if (kind === 'hanging_lamp') {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.65, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    cord.position.y = 1.15;
    g.add(cord);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.29, 0.26, 14, 1, false),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.28 })
    );
    shade.position.y = 0.26;
    shade.castShadow = true;
    g.add(shade);
    lightMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lightMesh.position.y = 0.1;
    g.add(lightMesh);
  } else if (kind === 'hanging_pot') {
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.9 });
    [-0.14, 0.14].forEach((rx) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.6, 5), ropeMat);
      rope.position.set(rx, 1.1, 0);
      g.add(rope);
    });
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.14, 0.22, 12),
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.72 })
    );
    pot.position.y = 0.22;
    pot.castShadow = true;
    g.add(pot);
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.66 })
    );
    bush.position.y = 0.36;
    bush.scale.set(1.2, 0.75, 1);
    g.add(bush);
    // Hanging vines
    [-0.16, 0, 0.16].forEach((vx, idx) => {
      const vine = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.025, 0.2, 4, 6),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 })
      );
      vine.position.set(vx, 0.12 - (idx % 2) * 0.04, 0.06);
      g.add(vine);
    });
  } else {
    // christmas_ornament
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.65, 5), new THREE.MeshStandardMaterial({ color: 0xfde047, metalness: 0.7 }));
    cord.position.y = 1.15;
    g.add(cord);
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.065, 8, 18),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 })
    );
    wreath.position.y = 0.22;
    wreath.castShadow = true;
    g.add(wreath);
    [0xef4444, 0xfde047, 0x38bdf8, 0xec4899].forEach((col, i) => {
      const ang = (i * Math.PI * 2) / 4;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.2, metalness: 0.65, emissive: col, emissiveIntensity: 0.35 })
      );
      bulb.position.set(Math.cos(ang) * 0.2, 0.22 + Math.sin(ang) * 0.2, 0.06);
      g.add(bulb);
    });
    lightMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    lightMesh.position.set(0, 0.42, 0.07);
    g.add(lightMesh);
  }

  return { group: g, lightMesh };
}

export function buildNahual3D(form: NahualForm): THREE.Group {
  const g = new THREE.Group();
  const meta = NAHUAL_META_3D[form];
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x160c26, roughness: 0.65, metalness: 0.12 });
  const accentMat = new THREE.MeshStandardMaterial({ color: meta.color, roughness: 0.32, metalness: 0.55, emissive: meta.color, emissiveIntensity: 0.35 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: form === 'jaguar' ? 0xef4444 : 0xfde047 });

  const glasses = buildEyeglasses3D(1.18);

  if (form === 'wolf') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 0.48), darkMat);
    torso.position.y = 0.88;
    torso.castShadow = true;
    g.add(torso);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 8), accentMat);
    tail.position.set(-0.62, 0.72, 0);
    tail.rotation.z = 1.1;
    g.add(tail);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.46), darkMat);
    head.position.set(0.26, 1.38, 0);
    head.castShadow = true;
    g.add(head);
    [-0.14, 0.14].forEach((ez) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 6), darkMat);
      ear.position.set(0.14, 1.72, ez);
      g.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(0.5, 1.42, ez);
      g.add(eye);
    });
    // Legs
    [-0.14, 0.14].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.42, 5, 8), darkMat);
      leg.position.set(lz > 0 ? 0.12 : -0.12, 0.34, lz);
      g.add(leg);
    });
    glasses.position.set(0.52, 1.43, 0.12);
    glasses.rotation.y = Math.PI * 0.36;
    g.add(glasses);
  } else if (form === 'owl') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), darkMat);
    body.position.y = 1.12;
    body.scale.set(0.95, 1.15, 0.92);
    g.add(body);
    [-0.55, 0.55].forEach((wz) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.95), accentMat);
      wing.position.set(0, 1.24, wz * 1.15);
      wing.rotation.x = wz > 0 ? 0.25 : -0.25;
      wing.name = wz > 0 ? 'wingL' : 'wingR';
      g.add(wing);
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), darkMat);
    head.position.set(0.14, 1.64, 0);
    g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.5, 1.56, 0);
    g.add(beak);
    [-0.12, 0.12].forEach((ez) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), accentMat);
      tuft.position.set(0.08, 1.98, ez * 1.4);
      g.add(tuft);
    });
    glasses.position.set(0.42, 1.66, 0.1);
    glasses.rotation.y = Math.PI * 0.34;
    g.add(glasses);
  } else if (form === 'jaguar') {
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.85, 6, 12), darkMat);
    body.rotation.z = Math.PI / 2;
    body.position.set(0, 0.68, 0);
    body.castShadow = true;
    g.add(body);
    // Glowing spots
    [[-0.28, 0.82, 0.26], [0, 0.72, 0.28], [0.24, 0.84, 0.24], [-0.12, 0.9, 0.22]].forEach(([sx, sy, sz]) => {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      spot.position.set(sx, sy, sz);
      g.add(spot);
    });
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.72, 5, 8), accentMat);
    tail.position.set(-0.74, 0.86, 0);
    tail.rotation.z = 0.85;
    g.add(tail);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.4), darkMat);
    head.position.set(0.56, 0.96, 0);
    g.add(head);
    [-0.14, 0.14].forEach((lz) => {
      const fLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 6), darkMat);
      fLeg.position.set(0.32, 0.28, lz);
      g.add(fLeg);
      const bLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 4, 6), darkMat);
      bLeg.position.set(-0.34, 0.28, lz);
      g.add(bLeg);
    });
    glasses.position.set(0.76, 1.0, 0.1);
    glasses.rotation.y = Math.PI * 0.34;
    g.add(glasses);
  } else {
    // Feathered serpent (Quetzalcoatl-style!)
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.24 - i * 0.022, 10, 8),
        i % 2 === 0 ? new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45, emissive: 0x059669, emissiveIntensity: 0.22 }) : accentMat
      );
      seg.position.set(-i * 0.28 + 0.3, 0.62 + Math.sin(i * 1.1) * 0.24, 0);
      seg.name = `seg${i}`;
      g.add(seg);
    }
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 7), accentMat);
    crest.position.set(0.34, 1.18, 0);
    crest.rotation.z = 0.5;
    g.add(crest);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.44), new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.42, emissive: 0x10b981, emissiveIntensity: 0.2 }));
    head.position.set(0.52, 0.88, 0);
    g.add(head);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tongue.position.set(0.92, 0.8, 0);
    g.add(tongue);
    glasses.position.set(0.76, 0.94, 0.12);
    glasses.rotation.y = Math.PI * 0.35;
    g.add(glasses);
  }

  return g;
}

export function buildLivingRoomTV(maxAniso = 4): {
  group: THREE.Group;
  screenMesh: THREE.Mesh;
  screenOkTex: THREE.CanvasTexture;
  screenBrokenTex: THREE.CanvasTexture;
  toyBall: THREE.Mesh;
} {
  const group = new THREE.Group();
  const consoleMat = new THREE.MeshStandardMaterial({ color: 0x5c3720, roughness: 0.72 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.32, metalness: 0.48 });

  // Wooden media console
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 0.52), consoleMat);
  cabinet.position.y = 0.26;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  // TV stand + flatscreen frame
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.26), bezelMat);
  stand.position.y = 0.56;
  group.add(stand);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.92, 0.08), bezelMat);
  bezel.position.y = 1.06;
  bezel.castShadow = true;
  group.add(bezel);

  const screenOkTex = createTvScreenTexture(false, maxAniso);
  const screenBrokenTex = createTvScreenTexture(true, maxAniso);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.8),
    new THREE.MeshBasicMaterial({ map: screenOkTex })
  );
  screenMesh.position.set(0, 1.06, 0.045);
  group.add(screenMesh);

  // Toy soccer ball used in the TV-breaking intro!
  const toyBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  toyBall.position.set(-1.3, 0.14, 0.32);
  toyBall.castShadow = true;
  group.add(toyBall);

  return { group, screenMesh, screenOkTex, screenBrokenTex, toyBall };
}

export function buildHugPickup3D(): { group: THREE.Group; ringA: THREE.Mesh; ringB: THREE.Mesh; icon: THREE.Sprite } {
  const group = new THREE.Group();
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.72, 3.2, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = 1.6;
  group.add(beam);

  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.045, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.8 })
  );
  ringA.position.y = 0.78;
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.036, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xf472b6, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.5 })
  );
  ringB.position.y = 0.78;
  group.add(ringB);

  const icon = createAnimeSprite('🤗 ¡ABRAZO!', {
    fgTop: '#ffffff',
    fgMid: '#fbcfe8',
    fgBot: '#f472b6',
    bgPill: 'rgba(131,24,67,0.88)',
    bgBorder: '#fde047',
    fontSize: 52,
    width: 420,
    height: 120,
  });
  icon.position.set(0, 1.52, 0);
  icon.scale.set(1.75, 0.5, 1);
  group.add(icon);

  return { group, ringA, ringB, icon };
}

export function buildHouseSegment3D(
  wallTex: THREE.CanvasTexture,
  floorTex: THREE.CanvasTexture,
  segWidth: number,
  showUpperFloor: boolean,
  segIdx: number
): THREE.Group {
  const g = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.75 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

  // Main ground floor slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 0.24, 3.2), floorMat);
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  g.add(floor);

  // Side-view living room back wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 2.75, 0.22), wallMat);
  backWall.position.set(0, 1.375, -1.42);
  backWall.receiveShadow = true;
  g.add(backWall);

  // Baseboard molding
  const base = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 0.14, 0.28), trimMat);
  base.position.set(0, 0.07, -1.36);
  g.add(base);

  // Cozy house windows with warm night moon glow frame
  [-segWidth * 0.28, segWidth * 0.28].forEach((wx, i) => {
    if ((segIdx + i) % 2 === 0) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.18, 0.08), trimMat);
      frame.position.set(wx, 1.56, -1.3);
      g.add(frame);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.98), glassMat);
      pane.position.set(wx, 1.56, -1.25);
      g.add(pane);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 0.09), trimMat);
      crossH.position.set(wx, 1.56, -1.26);
      g.add(crossH);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.98, 0.09), trimMat);
      crossV.position.set(wx, 1.56, -1.26);
      g.add(crossV);
    } else {
      // Framed picture / family portrait
      const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.06), new THREE.MeshStandardMaterial({ color: 0xca8a04, metalness: 0.65, roughness: 0.3 }));
      pFrame.position.set(wx, 1.66, -1.3);
      g.add(pFrame);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(0.78, 0.58),
        new THREE.MeshBasicMaterial({ color: segIdx % 3 === 0 ? 0xf59e0b : 0x38bdf8 })
      );
      art.position.set(wx, 1.66, -1.26);
      g.add(art);
    }
  });

  // 2nd Floor Cutaway Slab for 4-player view!
  if (showUpperFloor) {
    const uSlab = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 0.2, 2.8), floorMat);
    uSlab.position.set(0, 2.75, -0.1);
    uSlab.receiveShadow = true;
    g.add(uSlab);
    const uWall = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 2.35, 0.22), wallMat);
    uWall.position.set(0, 4.02, -1.42);
    uWall.receiveShadow = true;
    g.add(uWall);
  } else {
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(segWidth, 0.16, 3.0), trimMat);
    ceiling.position.set(0, 2.8, -0.05);
    g.add(ceiling);
  }

  return g;
}
