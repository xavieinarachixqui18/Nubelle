import * as THREE from 'three';
import { EQUILIBRION_ARENA } from './schoolMapData';

export interface EquilibrionChainHit {
  hit: boolean;
  y: number;
  zone: 'bank' | 'chain' | 'sway' | 'skull' | 'finish';
  swayDx: number;
  swayDy: number;
  centerX: number;
  isReset3d?: boolean;
  isHot?: boolean;
  segIdx?: number;
}

export interface EquilibrionArenaSystem {
  group: THREE.Group;
  update: (elapsed: number, dt: number) => void;
  getStartPos: () => { x: number; y: number; z: number };
  getFinishPos: () => { x: number; y: number; z: number };
  isInArenaBounds: (x: number, z: number) => boolean;
  sampleSurfaceAt: (x: number, z: number, footRadius: number) => EquilibrionChainHit;
  checkHazardHit: (x: number, y: number, z: number, radius: number) => 'skull' | 'rock' | 'crush' | 'burn' | null;
  checkAppleBasketHit: (x: number, y: number, z: number, vy: number, radius: number) => boolean;
  checkApplePickupHit: (x: number, y: number, z: number, radius: number) => boolean;
  checkRetroPowerUpHit: (x: number, y: number, z: number, radius: number) => boolean;
  getSegmentCenterAt: (segIdx: number) => { x: number; y: number; z: number } | null;
  setBurnCageState: (active: boolean, x: number, topY: number, z: number, showLadder: boolean) => void;
  resetPowerUps: () => void;
  setRetroMode: (enabled: boolean) => void;
  getSkullThreatAhead: (z: number) => boolean;
  getGeyserThreatAhead: (z: number) => boolean;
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

interface LavaGeyser {
  group: THREE.Group;
  column: THREE.Mesh;
  cap: THREE.Mesh;
  warnRing: THREE.Mesh;
  x: number;
  z: number;
  phase: number;
  cycleLen: number;
  height: number;
  maxHeight: number;
  radius: number;
  erupting: boolean;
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

/** Procedural chiseled volcanic gray rock albedo texture (SRGB) for Equilibrion platforms. */
function createRockPlatformTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#6f747f';
    ctx.fillRect(0, 0, 512, 512);
    // Layered stone grain & fractured strata patches
    for (let i = 0; i < 65; i++) {
      const gx = (i * 89 + 17) % 512;
      const gy = (i * 151 + 43) % 512;
      const rw = 34 + (i % 5) * 18;
      const rh = 22 + (i % 4) * 14;
      const shade = i % 3 === 0 ? '#8a909c' : i % 3 === 1 ? '#575c67' : '#7b808c';
      ctx.fillStyle = shade;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.ellipse(gx, gy, rw, rh, (i * 0.61) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Fine mineral speckles (light quartz + dark basalt)
    for (let i = 0; i < 900; i++) {
      const sx = (i * 73 + (i % 7) * 19) % 512;
      const sy = (i * 139 + (i % 11) * 13) % 512;
      const s = (i % 3) + 1;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 224, 236, 0.28)' : 'rgba(34, 36, 44, 0.34)';
      ctx.fillRect(sx, sy, s, s);
    }
    // Crisp dark fracture cracks & subtle warm bevel rim
    ctx.strokeStyle = 'rgba(24, 26, 32, 0.55)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) {
      let px = (i * 107 + 29) % 512;
      let py = (i * 67 + 19) % 512;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 4; s++) {
        px += ((i + s * 3) % 5 - 2) * 22;
        py += 14 + ((i + s) % 4) * 9;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Subtle ash-stone border frame along edges so each platform reads crisply from afar
    ctx.strokeStyle = 'rgba(225, 230, 240, 0.22)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 502);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 1.5);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Procedural linear bump map matching fractured volcanic rock. */
function createRockBumpTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = (i * 61 + 13) % 256;
      const y = (i * 97 + 29) % 256;
      const r = 6 + (i % 5) * 4;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220,220,220,0.22)' : 'rgba(30,30,30,0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#282828';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const x = (i * 53) % 256;
      const y = (i * 41) % 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 28, y + 34);
      ctx.stroke();
    }
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/** Prebaked soft radial glow texture for prefabricated path lighting & lava underglow. */
function createBakedGlowTexture(
  innerRgba: string,
  midRgba: string,
  outerRgba: string,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.42, midRgba);
    g.addColorStop(1, outerRgba);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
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

/** Crisp 8-bit NES-style pixel texture with NearestFilter (zero blur). */
function createRetro8BitTileTexture(
  bgHex: string,
  brickHex: string,
  borderHex: string,
  highlightHex: string,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 16, 16);
    // Crisp pixel brick blocks
    ctx.fillStyle = brickHex;
    ctx.fillRect(1, 1, 6, 6);
    ctx.fillRect(9, 1, 6, 6);
    ctx.fillRect(0, 9, 3, 6);
    ctx.fillRect(5, 9, 6, 6);
    ctx.fillRect(13, 9, 3, 6);
    // Top edge arcade highlight pixels
    ctx.fillStyle = highlightHex;
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(1, 2, 2, 1);
    ctx.fillRect(9, 2, 2, 1);
    // Hard dark pixel grout / outline
    ctx.fillStyle = borderHex;
    ctx.fillRect(0, 7, 16, 2);
    ctx.fillRect(7, 0, 2, 8);
    ctx.fillRect(3, 8, 2, 8);
    ctx.fillRect(11, 8, 2, 8);
    ctx.fillRect(0, 15, 16, 1);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 8-bit chunky pixel lava texture for retro mode. */
function createRetro8BitLavaTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#a8122f';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#ff4d00';
    ctx.fillRect(1, 1, 6, 3);
    ctx.fillRect(9, 4, 6, 4);
    ctx.fillRect(2, 9, 8, 3);
    ctx.fillRect(11, 12, 4, 3);
    ctx.fillStyle = '#ffdc26';
    ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(10, 5, 4, 2);
    ctx.fillRect(4, 10, 4, 1);
    ctx.fillStyle = '#400728';
    ctx.fillRect(8, 0, 4, 2);
    ctx.fillRect(0, 6, 5, 2);
    ctx.fillRect(12, 9, 4, 2);
    ctx.fillRect(2, 14, 5, 2);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 8-bit synthwave sky stripe texture for the 2D retro backdrop wall. */
function createRetroSkyTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    const bands = [
      '#080317',
      '#0e0526',
      '#18093b',
      '#240b4f',
      '#350e63',
      '#4f1273',
      '#73187a',
      '#9e2273',
      '#cc335c',
      '#f25738',
      '#ff8e2b',
      '#ffbf3f',
    ];
    const bandH = Math.ceil(64 / bands.length);
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, i * bandH, 64, bandH);
      // 8-bit checker dither row between bands
      if (i > 0) {
        ctx.fillStyle = bands[i - 1];
        for (let x = 0; x < 64; x += 2) {
          ctx.fillRect(x, i * bandH, 1, 1);
        }
      }
    }
    // Crisp retro star dots in upper half
    ctx.fillStyle = '#fff5c2';
    for (let i = 0; i < 18; i++) {
      const sx = (i * 19 + 5) % 62;
      const sy = (i * 11 + 3) % 28;
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(8, 1);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 8-bit arrow sign pointing right (+Z) along the 2D retro course. */
function createRetroArrowTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 32, 16);
    ctx.fillStyle = '#14062b';
    ctx.fillRect(0, 2, 32, 12);
    ctx.fillStyle = '#38f9ff';
    ctx.fillRect(2, 4, 28, 8);
    ctx.fillStyle = '#14062b';
    ctx.fillRect(4, 6, 24, 4);
    // Double pixel chevron pointing right
    ctx.fillStyle = '#ffeb3b';
    const drawChev = (ox: number) => {
      ctx.fillRect(ox, 4, 2, 2);
      ctx.fillRect(ox + 2, 6, 2, 4);
      ctx.fillRect(ox, 10, 2, 2);
    };
    drawChev(8);
    drawChev(14);
    drawChev(20);
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Pixel-art waterfall texture that scrolls vertically in 8-bit mode. */
function createRetroWaterfallTexture(
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#c9184a';
    ctx.fillRect(0, 0, 16, 32);
    ctx.fillStyle = '#ff5400';
    ctx.fillRect(2, 0, 12, 32);
    ctx.fillStyle = '#ffdd33';
    for (let y = 0; y < 32; y += 6) {
      ctx.fillRect(4, y, 3, 4);
      ctx.fillRect(9, (y + 3) % 32, 3, 4);
    }
    ctx.fillStyle = '#fff8cc';
    for (let y = 2; y < 32; y += 10) {
      ctx.fillRect(6, y, 2, 3);
    }
  }
  const tex = trackTex(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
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
  const bankTopY = EQUILIBRION_ARENA.bankY;
  const chainTopY = EQUILIBRION_ARENA.chainY;

  // Equilibrion jump physics: speed = 10.5 m/s, jump vy = 11.4 m/s, gravity = 21.0 m/s²
  // Max flat horizontal jump distance = 10.5 * (2 * 11.4 / 21.0) = 11.40m
  // Gap = EXACT 95% of max jump distance = 10.83m!
  // 32 platforms (28 main + 1 short 3D-reset pad + 3 finale swaying tightropes) => ~485m (~5x longer!)
  interface PlatformDef {
    rawLen: number;
    scaledLen?: number;
    yOff: number;
    kind: 'main' | 'reset3d' | 'balance_rope';
  }
  const BASE_PLATFORM_SPECS: PlatformDef[] = [];
  for (let i = 0; i < 28; i++) {
    // Gentle vertical wave (±0.28m) so every 10.83m (95%) jump gap stays fair & clearable!
    const yOff = i === 0 || i === 27 ? 0.0 : Math.sin(i * 0.85) * 0.28;
    const rawLen = i % 5 === 0 ? 4.1 : i % 3 === 0 ? 3.6 : 3.4;
    BASE_PLATFORM_SPECS.push({ rawLen, yOff, kind: 'main' });
  }
  // Short 3D-reset platform (70% shorter than a standard 5.2m platform -> 1.56m)
  BASE_PLATFORM_SPECS.push({ rawLen: 5.2, scaledLen: 5.2 * 0.3, yOff: 0.05, kind: 'reset3d' });
  // 3 finale swaying tightrope balance platforms in 3D
  BASE_PLATFORM_SPECS.push({ rawLen: 5.4, scaledLen: 5.4, yOff: 0.1, kind: 'balance_rope' });
  BASE_PLATFORM_SPECS.push({ rawLen: 5.4, scaledLen: 5.4, yOff: 0.2, kind: 'balance_rope' });
  BASE_PLATFORM_SPECS.push({ rawLen: 5.4, scaledLen: 5.4, yOff: 0.1, kind: 'balance_rope' });

  const LENGTH_MULT = 1.3;
  const JUMP_GAP = 10.83 * 0.9; // 10% closer (~9.75m) for better pacing alongside new lava geysers
  const scaledLengths = BASE_PLATFORM_SPECS.map((d) =>
    d.scaledLen !== undefined ? d.scaledLen : d.rawLen * LENGTH_MULT
  );
  const totalChainSpan =
    scaledLengths.reduce((acc, l) => acc + l, 0) + JUMP_GAP * (scaledLengths.length - 1);
  const chainHalfLen = totalChainSpan * 0.5;
  const startBankZ = cz - chainHalfLen - 6.0;
  const finishBankZ = cz + chainHalfLen + 6.0;

  const group = new THREE.Group();
  group.name = 'EquilibrionVolcanoArena';

  // Materials
  const lavaTex = createLavaTexture(tTex, deps.maxAnisotropy);
  const rockAlbedoTex = createRockPlatformTexture(tTex, deps.maxAnisotropy);
  const rockBumpTex = createRockBumpTexture(tTex, deps.maxAnisotropy);
  const pathGlowTex = createBakedGlowTexture(
    'rgba(255, 244, 196, 0.72)',
    'rgba(255, 196, 98, 0.28)',
    'rgba(255, 140, 40, 0)',
    tTex
  );
  const lavaUnderglowTex = createBakedGlowTexture(
    'rgba(255, 118, 28, 0.82)',
    'rgba(255, 58, 10, 0.34)',
    'rgba(180, 18, 0, 0)',
    tTex
  );
  const lavaMat = tMat(
    new THREE.MeshBasicMaterial({
      map: lavaTex,
      color: 0xffa64d,
      fog: true,
    })
  );
  const basaltMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2d31,
      map: rockAlbedoTex,
      bumpMap: rockBumpTex,
      bumpScale: 0.14,
      roughness: 0.88,
      metalness: 0.08,
    })
  );
  const darkRockMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x261c20,
      map: rockAlbedoTex,
      roughness: 0.92,
      metalness: 0.06,
    })
  );
  const emberRockMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x6e2716,
      emissive: 0xff4500,
      emissiveIntensity: 0.52,
      roughness: 0.42,
      metalness: 0.18,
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
  // Crisp glossy 3D materials for erupting lava hazards (stay 3D even during 8-bit mode!)
  const skullMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8ec,
      roughness: 0.28,
      metalness: 0.12,
      emissive: 0xffb880,
      emissiveIntensity: 0.22,
    })
  );
  const skullEyeMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0xff1e2d })
  );
  const bubbleMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffa630,
      emissive: 0xff5500,
      emissiveIntensity: 0.58,
      roughness: 0.14,
      metalness: 0.22,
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

  // Retro 8-bit pixel-art materials (swapped onto environment & platforms ONLY — lava hazards stay 3D!)
  const retroLavaTex = createRetro8BitLavaTexture(tTex);
  const retroLavaMat = tMat(
    new THREE.MeshBasicMaterial({
      map: retroLavaTex,
      color: 0xffffff,
      fog: true,
    })
  );
  const retroBasaltMat = tMat(
    new THREE.MeshBasicMaterial({
      map: createRetro8BitTileTexture('#1b1033', '#2e1c57', '#0f071f', '#5733a3', tTex, 2, 3),
    })
  );
  const retroDarkRockMat = tMat(
    new THREE.MeshBasicMaterial({
      map: createRetro8BitTileTexture('#120926', '#231247', '#090314', '#4a278f', tTex, 2, 2),
    })
  );
  const retroIronMat = tMat(
    new THREE.MeshBasicMaterial({
      map: createRetro8BitTileTexture('#204878', '#337ab8', '#102442', '#70f8ff', tTex, 2, 1),
    })
  );
  const retroMoveMat = tMat(
    new THREE.MeshBasicMaterial({
      map: createRetro8BitTileTexture('#781c7a', '#d633cf', '#2d0630', '#ffe95c', tTex, 2, 1),
    })
  );
  const retroDangerMat = tMat(
    new THREE.MeshBasicMaterial({
      map: createRetro8BitTileTexture('#7d1226', '#e02f44', '#33040e', '#ffcf4d', tTex, 2, 1),
    })
  );
  const retroRimMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x160a2e,
      side: THREE.BackSide,
      fog: true,
    })
  );

  // Track meshes whose materials swap between 3D PBR & 8-bit pixel style
  const retroSwapList: Array<{ mesh: THREE.Mesh; mat3d: THREE.Material; mat8bit: THREE.Material }> = [];
  const regSwap = (mesh: THREE.Mesh, mat3d: THREE.Material, mat8bit: THREE.Material) => {
    retroSwapList.push({ mesh, mat3d, mat8bit });
  };

  // 1. Molten Lava Lake (Elongated 5x Caldera Canyon Floor)
  const lavaLake = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(240, totalChainSpan + 140)),
    lavaMat
  );
  lavaLake.rotation.x = -Math.PI / 2;
  lavaLake.position.set(cx, 0.0, cz);
  group.add(lavaLake);
  regSwap(lavaLake, lavaMat, retroLavaMat);

  // 2. Towering Volcanic Canyon Wall Ring (elongated around the 5x longer chain, shared geo for FPS!)
  const wallSegments = 30;
  const wallGeo = tGeo(new THREE.ConeGeometry(22, 52, 6));
  const veinMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff5e14 }));
  const veinGeo = tGeo(new THREE.BoxGeometry(1.6, 28, 0.9));
  const ventPositions: Array<[number, number]> = [];
  for (let i = 0; i < wallSegments; i++) {
    const a = (i / wallSegments) * Math.PI * 2;
    const radX = 88 + (i % 3) * 12;
    const radZ = chainHalfLen + 48 + (i % 2) * 10;
    const wx = cx + Math.cos(a) * radX;
    const wz = cz + Math.sin(a) * radZ;
    const peakMat = i % 2 === 0 ? basaltMat : darkRockMat;
    const peak = new THREE.Mesh(wallGeo, peakMat);
    peak.position.set(wx, 20 + (i % 4) * 3, wz);
    peak.scale.set(1.9 + (i % 3) * 0.3, 1.0 + (i % 3) * 0.22, 1.8);
    peak.rotation.y = a + i * 0.4;
    group.add(peak);
    regSwap(peak, peakMat, i % 2 === 0 ? retroBasaltMat : retroDarkRockMat);

    if (i % 3 === 0) {
      const vein = new THREE.Mesh(veinGeo, veinMat);
      vein.position.set(
        cx + Math.cos(a) * (radX - 10),
        12,
        cz + Math.sin(a) * (radZ - 10)
      );
      vein.lookAt(cx, 8, cz);
      vein.rotation.x += 0.24;
      group.add(vein);
      ventPositions.push([
        cx + Math.cos(a) * (radX - 6),
        cz + Math.sin(a) * (radZ - 6),
      ]);
    }
  }

  // Outer low-poly dark caldera rim enclosing the entire 5x canyon
  const rimMat3d = tMat(
    new THREE.MeshBasicMaterial({
      color: 0x261519,
      side: THREE.BackSide,
      fog: true,
    })
  );
  const rimRing = new THREE.Mesh(
    tGeo(new THREE.CylinderGeometry(chainHalfLen + 78, chainHalfLen + 92, 32, 24, 1, true)),
    rimMat3d
  );
  rimRing.scale.set(0.42, 1, 1);
  rimRing.position.set(cx, 15, cz);
  group.add(rimRing);
  regSwap(rimRing, rimMat3d, retroRimMat);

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
    regSwap(cliff, basaltMat, retroBasaltMat);

    const topPlateMat = isFinish ? emberRockMat : darkRockMat;
    const topPlate = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(17.2, 0.36, 11.4)),
      topPlateMat
    );
    topPlate.position.y = bankTopY - 0.14;
    regSwap(topPlate, topPlateMat, isFinish ? retroMoveMat : retroDarkRockMat);

    // Two giant iron anchor bollards holding the heavy chain
    const bollardGeo = tGeo(new THREE.CylinderGeometry(0.95, 1.15, 3.2, 10));
    const bolL = new THREE.Mesh(bollardGeo, ironChainMat);
    bolL.position.set(-4.5, bankTopY + 1.4, isFinish ? -4.8 : 4.8);
    const bolR = new THREE.Mesh(bollardGeo, ironChainMat);
    bolR.position.set(4.5, bankTopY + 1.4, isFinish ? -4.8 : 4.8);
    regSwap(bolL, ironChainMat, retroIronMat);
    regSwap(bolR, ironChainMat, retroIronMat);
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
    regSwap(pL, darkRockMat, retroDarkRockMat);
    regSwap(pR, darkRockMat, retroDarkRockMat);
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

  // 4. Stepped High & Low Giant Interlocking Chains + Short 3D-Reset Pad + 3 Finale Balance Ropes
  interface ChainSegmentSpec {
    z0: number;
    z1: number;
    baseY: number;
    currentY: number;
    prevY: number;
    bobFreq: number;
    bobPhase: number;
    bobAmp: number;
    swayZone: SwayZone | null;
    isSkull: boolean;
    kind: 'main' | 'reset3d' | 'balance_rope';
    flarePhase: number;
    flareCycle: number;
    canHeat: boolean;
    heat: number;
    elevBoost: number;
    isHot: boolean;
    flareGroup: THREE.Group | null;
    flareCone: THREE.Mesh | null;
    flareRing: THREE.Mesh | null;
    windGroup: THREE.Group | null;
    windRibbons: THREE.Mesh[];
    windSmokes: THREE.Mesh[];
    rockMat: THREE.MeshStandardMaterial | null;
    isBasketPlatform: boolean;
    widthScale: number;
    sizeScale: number;
    halfWidth: number;
    pathLightMesh: THREE.Mesh | null;
    lavaGlowMesh: THREE.Mesh | null;
  }
  const BASKET_PLATFORM_INDICES = new Set([4, 11, 18, 25]);
  // Preallocated colors for zero-GC updates
  const rockCoolColor = new THREE.Color(0x888d98);
  const rockWindColor = new THREE.Color(0x748d9e);
  const rockMidColor = new THREE.Color(0xff7718);
  const rockHotColor = new THREE.Color(0xff1e0e);

  // Build exact sequential Z positions from scaled lengths + crisp 1.2m gaps
  const rawSegBounds: Array<[number, number, number, 'main' | 'reset3d' | 'balance_rope']> = [];
  let cursorZ = cz - chainHalfLen;
  for (let i = 0; i < BASE_PLATFORM_SPECS.length; i++) {
    const segLen = scaledLengths[i];
    const spec = BASE_PLATFORM_SPECS[i];
    rawSegBounds.push([cursorZ, cursorZ + segLen, spec.yOff, spec.kind]);
    cursorZ += segLen + JUMP_GAP;
  }

  // Anchor sway zones spread along the 5x course + 3 individual swaying finale balance ropes!
  const ropeStartIdx = rawSegBounds.length - 3;
  const swayZones: SwayZone[] = [
    { zMin: rawSegBounds[2][0] - 0.3, zMax: rawSegBounds[4][1] + 0.3, freq: 2.1, phase: 0, amp: 2.0, currentX: 0, prevX: 0 },
    { zMin: rawSegBounds[9][0] - 0.3, zMax: rawSegBounds[11][1] + 0.3, freq: 2.35, phase: 1.4, amp: 2.15, currentX: 0, prevX: 0 },
    { zMin: rawSegBounds[16][0] - 0.3, zMax: rawSegBounds[18][1] + 0.3, freq: 2.55, phase: 2.6, amp: 2.25, currentX: 0, prevX: 0 },
    { zMin: rawSegBounds[22][0] - 0.3, zMax: rawSegBounds[24][1] + 0.3, freq: 2.7, phase: 0.9, amp: 2.35, currentX: 0, prevX: 0 },
    // Finale balance ropes sway dynamically in 3D as a true balance gauntlet!
    { zMin: rawSegBounds[ropeStartIdx][0] - 0.25, zMax: rawSegBounds[ropeStartIdx][1] + 0.25, freq: 2.25, phase: 0.4, amp: 2.4, currentX: 0, prevX: 0 },
    { zMin: rawSegBounds[ropeStartIdx + 1][0] - 0.25, zMax: rawSegBounds[ropeStartIdx + 1][1] + 0.25, freq: 2.85, phase: 2.1, amp: 2.85, currentX: 0, prevX: 0 },
    { zMin: rawSegBounds[ropeStartIdx + 2][0] - 0.25, zMax: rawSegBounds[ropeStartIdx + 2][1] + 0.25, freq: 2.55, phase: 4.0, amp: 2.2, currentX: 0, prevX: 0 },
  ];
  const skullZoneRanges: Array<[number, number]> = [
    [rawSegBounds[5][0] - 0.6, rawSegBounds[7][1] + 0.6],
    [rawSegBounds[12][0] - 0.6, rawSegBounds[14][1] + 0.6],
    [rawSegBounds[19][0] - 0.6, rawSegBounds[21][1] + 0.6],
    [rawSegBounds[25][0] - 0.6, rawSegBounds[27][1] + 0.6],
  ];

  const isInSkullZone = (z: number) =>
    skullZoneRanges.some(([z0, z1]) => z >= z0 && z <= z1);

  const getSwayZoneAt = (z: number): SwayZone | null => {
    for (let i = 0; i < swayZones.length; i++) {
      if (z >= swayZones[i].zMin && z <= swayZones[i].zMax) return swayZones[i];
    }
    return null;
  };

  const chainSegments: ChainSegmentSpec[] = rawSegBounds.map(([z0, z1, dy, kind], idx) => {
    const mid = (z0 + z1) * 0.5;
    const sw = getSwayZoneAt(mid);
    const sk = kind === 'main' && isInSkullZone(mid);
    return {
      z0,
      z1,
      baseY: chainTopY + dy,
      currentY: chainTopY + dy,
      prevY: chainTopY + dy,
      // In 8-bit mode, main platforms rise & fall vertically; balance ropes stay 3D swaying!
      bobFreq: sw ? 2.1 : sk ? 1.85 : 1.55,
      bobPhase: idx * 1.15,
      bobAmp: kind === 'balance_rope' ? 0 : kind === 'reset3d' ? 0.35 : idx === 0 || idx === 11 ? 0.55 : sw ? 1.45 : 1.05,
      swayZone: sw,
      isSkull: sk,
      kind,
      flarePhase: (idx * 2.17) % 11.5,
      flareCycle: 8.5 + (idx % 5) * 1.6,
      // Only a subset of platforms receive lava flares underneath; the rest use cool wind & smoke!
      canHeat: kind === 'main' && !BASKET_PLATFORM_INDICES.has(idx) && idx % 2 === 1,
      heat: 0,
      elevBoost: 0,
      isHot: false,
      flareGroup: null,
      flareCone: null,
      flareRing: null,
      windGroup: null,
      windRibbons: [],
      windSmokes: [],
      rockMat: null,
      isBasketPlatform: BASKET_PLATFORM_INDICES.has(idx),
      // +30% wider on ALL platforms, and +30% TOTAL size on apple-basket platforms!
      widthScale: BASKET_PLATFORM_INDICES.has(idx) ? 1.3 * 1.3 : 1.3,
      sizeScale: BASKET_PLATFORM_INDICES.has(idx) ? 1.3 : 1.0,
      halfWidth: 0,
      pathLightMesh: null,
      lavaGlowMesh: null,
    };
  });

  const getChainSegIdxAt = (z: number, pad = 0.25): number => {
    for (let i = 0; i < chainSegments.length; i++) {
      const s = chainSegments[i];
      if (z >= s.z0 - pad && z <= s.z1 + pad) return i;
    }
    return -1;
  };

  interface ChainLinkRef {
    mesh: THREE.Mesh;
    seg: ChainSegmentSpec;
    z: number;
  }
  const chainLinks: ChainLinkRef[] = [];
  const treadMeshes: Array<{ mesh: THREE.Mesh; seg: ChainSegmentSpec; yOff: number }> = [];
  const hangerChains: Array<{ mesh: THREE.Mesh; seg: ChainSegmentSpec }> = [];
  const linkGeo = tGeo(new THREE.TorusGeometry(0.95, 0.3, 8, 14));
  const hangerGeo = tGeo(new THREE.CylinderGeometry(0.14, 0.14, 24, 6));
  const resetPadMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x22f0a8,
      emissive: 0x0bd68a,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  const resetHaloMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  let resetHaloMesh: THREE.Mesh | null = null;
  const ropeBalanceMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff4500,
      emissiveIntensity: 0.32,
      roughness: 0.65,
      metalness: 0.12,
    })
  );

  chainSegments.forEach((seg, si) => {
    const segLen = seg.z1 - seg.z0;
    const midZ = (seg.z0 + seg.z1) * 0.5;

    if (seg.kind === 'reset3d') {
      // Short glowing 3D-return platform (70% shorter than normal platform!)
      const pad = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(2.6, 0.36, segLen)),
        resetPadMat
      );
      pad.position.set(cx, seg.baseY - 0.18, midZ);
      group.add(pad);
      treadMeshes.push({ mesh: pad, seg, yOff: -0.18 });

      const halo = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(1.15, 0.1, 8, 24)),
        resetHaloMat
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(cx, seg.baseY + 0.55, midZ);
      group.add(halo);
      resetHaloMesh = halo;
      treadMeshes.push({ mesh: halo, seg, yOff: 0.55 });

      const hanger = new THREE.Mesh(hangerGeo, darkRockMat);
      hanger.position.set(cx, seg.baseY - 12.2, midZ);
      group.add(hanger);
      hangerChains.push({ mesh: hanger, seg });
      return;
    }

    if (seg.kind === 'balance_rope') {
      // Narrow swaying 3D braided tightrope balance cord + fiery end knots
      const ropeCord = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(0.32, 0.32, segLen, 10)),
        ropeBalanceMat
      );
      ropeCord.rotation.x = Math.PI / 2;
      ropeCord.position.set(cx, seg.baseY - 0.24, midZ);
      group.add(ropeCord);
      treadMeshes.push({ mesh: ropeCord, seg, yOff: -0.24 });

      const endCapGeo = tGeo(new THREE.TorusGeometry(0.46, 0.13, 8, 12));
      const capA = new THREE.Mesh(endCapGeo, goldMat);
      capA.position.set(cx, seg.baseY - 0.22, seg.z0 + 0.25);
      const capB = new THREE.Mesh(endCapGeo, goldMat);
      capB.position.set(cx, seg.baseY - 0.22, seg.z1 - 0.25);
      group.add(capA, capB);
      treadMeshes.push({ mesh: capA, seg, yOff: -0.22 });
      treadMeshes.push({ mesh: capB, seg, yOff: -0.22 });

      const hanger = new THREE.Mesh(hangerGeo, emberRockMat);
      hanger.position.set(cx, seg.baseY - 12.2, midZ);
      group.add(hanger);
      hangerChains.push({ mesh: hanger, seg });
      return;
    }

    const mat8bit = seg.swayZone ? retroMoveMat : seg.isSkull ? retroDangerMat : retroIronMat;
    const platW = 2.95 * seg.widthScale;
    const platH = 0.72 * seg.sizeScale;
    const platL = segLen * seg.sizeScale;
    seg.halfWidth = platW * 0.5 + 0.16;

    // Dedicated textured rock material: cool blue-slate for wind/smoke platforms, gray-volcanic for lava platforms
    const rockPlatformMat = tMat(
      new THREE.MeshStandardMaterial({
        color: !seg.canHeat
          ? 0x748d9e
          : seg.swayZone
            ? 0x9297a3
            : seg.isSkull
              ? 0x7c808b
              : 0x888d98,
        map: rockAlbedoTex,
        bumpMap: rockBumpTex,
        bumpScale: 0.18,
        roughness: seg.canHeat ? 0.88 : 0.72,
        metalness: seg.canHeat ? 0.06 : 0.14,
        emissive: 0xff2200,
        emissiveIntensity: 0,
      })
    );
    seg.rockMat = rockPlatformMat;

    // Faceted thick textured gray floating rock slab (top flat walking tread + rugged tapered rocky underbelly)
    const tread = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(platW, platH, platL)),
      rockPlatformMat
    );
    tread.position.set(cx, seg.baseY - platH * 0.5, midZ);
    group.add(tread);
    regSwap(tread, rockPlatformMat, mat8bit);
    treadMeshes.push({ mesh: tread, seg, yOff: -platH * 0.5 });

    const rockBelly = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(platW * 0.76, 0.65 * seg.sizeScale, Math.max(1.4, platL * 0.78))),
      rockPlatformMat
    );
    rockBelly.position.set(cx, seg.baseY - platH - 0.28 * seg.sizeScale, midZ);
    group.add(rockBelly);
    regSwap(rockBelly, rockPlatformMat, mat8bit);
    treadMeshes.push({ mesh: rockBelly, seg, yOff: -platH - 0.28 * seg.sizeScale });

    // Prebaked path illumination pool on top surface (warm guide light along the course!)
    const pathPoolMat = tMat(
      new THREE.MeshBasicMaterial({
        map: pathGlowTex,
        transparent: true,
        opacity: seg.isBasketPlatform ? 0.68 : 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const pathLightMesh = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(platW * 0.92, platL * 0.94)),
      pathPoolMat
    );
    pathLightMesh.rotation.x = -Math.PI / 2;
    pathLightMesh.position.set(cx, seg.baseY + 0.03, midZ);
    group.add(pathLightMesh);
    seg.pathLightMesh = pathLightMesh;
    treadMeshes.push({ mesh: pathLightMesh, seg, yOff: 0.03 });

    // Prebaked lava underglow light pool rising from below onto the underside of the rock & lava surface
    const underGlowMat = tMat(
      new THREE.MeshBasicMaterial({
        map: lavaUnderglowTex,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const lavaGlowMesh = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(platW * 2.1, platL * 2.0)),
      underGlowMat
    );
    lavaGlowMesh.rotation.x = -Math.PI / 2;
    lavaGlowMesh.position.set(cx, 0.14, midZ);
    group.add(lavaGlowMesh);
    seg.lavaGlowMesh = lavaGlowMesh;

    // Prebaked glowing upward under-slab rim light directly beneath each rock platform
    const underRimMesh = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(platW * 1.18, platL * 1.14)),
      underGlowMat
    );
    underRimMesh.rotation.x = Math.PI / 2;
    underRimMesh.position.set(cx, seg.baseY - platH - 0.62 * seg.sizeScale, midZ);
    group.add(underRimMesh);
    treadMeshes.push({ mesh: underRimMesh, seg, yOff: -platH - 0.62 * seg.sizeScale });

    // Subtle chiseled corner rock chips along sides for rich stone silhouette
    const chipGeo = tGeo(new THREE.DodecahedronGeometry(0.46 * seg.sizeScale, 0));
    const subChips = Math.max(2, Math.min(4, Math.round(segLen / 3.2)));
    for (let ci = 0; ci < subChips; ci++) {
      const lz = seg.z0 + ((ci + 0.5) / subChips) * segLen;
      const chip = new THREE.Mesh(chipGeo, rockPlatformMat);
      chip.scale.set(0.95, 0.68, 1.35);
      chip.position.set(cx + (ci % 2 === 0 ? -(platW * 0.42) : platW * 0.42), seg.baseY - 0.78 * seg.sizeScale, lz);
      group.add(chip);
      regSwap(chip, rockPlatformMat, mat8bit);
      chainLinks.push({ mesh: chip, seg, z: lz });
    }

    // Subtle glowing warm lantern stone edge beacons every 2nd platform to light the path ahead
    if (si % 2 === 0 || seg.isBasketPlatform) {
      const beaconGeo = tGeo(new THREE.OctahedronGeometry(0.24, 0));
      const beaconMat = tMat(
        new THREE.MeshBasicMaterial({ color: seg.isBasketPlatform ? 0xffe45e : 0xffbe6b })
      );
      const bL = new THREE.Mesh(beaconGeo, beaconMat);
      bL.position.set(cx - platW * 0.46, seg.baseY + 0.52, midZ);
      const bR = new THREE.Mesh(beaconGeo, beaconMat);
      bR.position.set(cx + platW * 0.46, seg.baseY + 0.52, midZ);
      group.add(bL, bR);
      treadMeshes.push({ mesh: bL, seg, yOff: 0.52 });
      treadMeshes.push({ mesh: bR, seg, yOff: 0.52 });
    }

    if (seg.canHeat) {
      // Under-platform animated lava flare jet (strikes upward beneath heated rock platforms!)
      const flareGroup = new THREE.Group();
      flareGroup.position.set(cx, seg.baseY - 3.6, midZ);
      flareGroup.visible = false;
      const flareConeMat = tMat(
        new THREE.MeshBasicMaterial({
          color: 0xff5a00,
          transparent: true,
          opacity: 0.88,
        })
      );
      const flareRingMat = tMat(
        new THREE.MeshBasicMaterial({
          color: 0xffe45e,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      const flareCone = new THREE.Mesh(
        tGeo(new THREE.ConeGeometry(1.75 * seg.sizeScale, 5.4, 10, 1, true)),
        flareConeMat
      );
      flareCone.position.y = -0.2;
      const flareRing = new THREE.Mesh(
        tGeo(new THREE.RingGeometry(1.05 * seg.sizeScale, 2.25 * seg.sizeScale, 16)),
        flareRingMat
      );
      flareRing.rotation.x = Math.PI / 2;
      flareRing.position.y = 2.35;
      flareGroup.add(flareCone, flareRing);
      group.add(flareGroup);
      seg.flareGroup = flareGroup;
      seg.flareCone = flareCone;
      seg.flareRing = flareRing;
    } else {
      // Cool wind & smoke updraft beneath non-heated platforms (never burns!)
      const windGroup = new THREE.Group();
      windGroup.position.set(cx, seg.baseY - 2.4, midZ);
      const windRibbons: THREE.Mesh[] = [];
      const windSmokes: THREE.Mesh[] = [];
      const windMat = tMat(
        new THREE.MeshBasicMaterial({
          color: 0xc2f0ff,
          transparent: true,
          opacity: 0.44,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const coolSmokeMat = tMat(
        new THREE.MeshBasicMaterial({
          color: 0xd9e6f2,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        })
      );
      const ribbonGeo = tGeo(new THREE.PlaneGeometry(0.24, 2.6));
      const smokeBallGeo = tGeo(new THREE.SphereGeometry(0.68, 7, 6));
      for (let wi = 0; wi < 3; wi++) {
        const rib = new THREE.Mesh(ribbonGeo, windMat);
        rib.position.set((wi - 1) * (platW * 0.28), -0.6 + wi * 0.45, (wi - 1) * 0.55);
        windGroup.add(rib);
        windRibbons.push(rib);
      }
      for (let smi = 0; smi < 2; smi++) {
        const sm = new THREE.Mesh(smokeBallGeo, coolSmokeMat);
        sm.position.set(smi === 0 ? -0.9 : 0.9, -0.4, smi === 0 ? 0.45 : -0.45);
        windGroup.add(sm);
        windSmokes.push(sm);
      }
      group.add(windGroup);
      seg.windGroup = windGroup;
      seg.windRibbons = windRibbons;
      seg.windSmokes = windSmokes;
    }

    // Subtle vertical suspension chain drops beneath high segments
    const hanger = new THREE.Mesh(hangerGeo, darkRockMat);
    hanger.position.set(cx, seg.baseY - 12.2, midZ);
    group.add(hanger);
    regSwap(hanger, darkRockMat, retroDarkRockMat);
    hangerChains.push({ mesh: hanger, seg });
  });

  // Reusable Hidden Under-Platform Burn Cage + Extendable Ladder ("jaula y escalera")
  const burnCageGroup = new THREE.Group();
  burnCageGroup.visible = false;
  const cageIronMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a3e48,
      emissive: 0x551200,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.82,
    })
  );
  const ladderWoodMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0xd99b43,
      emissive: 0x3b1f05,
      emissiveIntensity: 0.28,
      roughness: 0.72,
      metalness: 0.12,
    })
  );
  const cageW = 2.6;
  const cageH = 2.5;
  const cageFloor = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cageW + 0.16, 0.18, cageW + 0.16)), cageIronMat);
  cageFloor.position.y = -cageH;
  const cageTopFrame = new THREE.Mesh(tGeo(new THREE.BoxGeometry(cageW + 0.16, 0.16, cageW + 0.16)), cageIronMat);
  cageTopFrame.position.y = 0;
  burnCageGroup.add(cageFloor, cageTopFrame);
  const barGeo = tGeo(new THREE.CylinderGeometry(0.06, 0.06, cageH, 6));
  const barOffsets = [-1.15, -0.38, 0.38, 1.15];
  barOffsets.forEach((off) => {
    const fBar = new THREE.Mesh(barGeo, cageIronMat);
    fBar.position.set(off, -cageH * 0.5, cageW * 0.5);
    const bBar = new THREE.Mesh(barGeo, cageIronMat);
    bBar.position.set(off, -cageH * 0.5, -cageW * 0.5);
    const lBar = new THREE.Mesh(barGeo, cageIronMat);
    lBar.position.set(-cageW * 0.5, -cageH * 0.5, off);
    const rBar = new THREE.Mesh(barGeo, cageIronMat);
    rBar.position.set(cageW * 0.5, -cageH * 0.5, off);
    burnCageGroup.add(fBar, bBar, lBar, rBar);
  });
  // Extendable rescue ladder ("escalera") rising along the side to climb back onto the platform!
  const ladderGroup = new THREE.Group();
  ladderGroup.visible = false;
  ladderGroup.position.set(0, -cageH, cageW * 0.5 + 0.25);
  const railGeo = tGeo(new THREE.BoxGeometry(0.11, 3.6, 0.11));
  const railL = new THREE.Mesh(railGeo, ladderWoodMat);
  railL.position.set(-0.42, 1.8, 0);
  const railR = new THREE.Mesh(railGeo, ladderWoodMat);
  railR.position.set(0.42, 1.8, 0);
  ladderGroup.add(railL, railR);
  const rungGeo = tGeo(new THREE.BoxGeometry(0.92, 0.09, 0.1));
  for (let ri = 0; ri < 7; ri++) {
    const rung = new THREE.Mesh(rungGeo, ladderWoodMat);
    rung.position.set(0, 0.35 + ri * 0.48, 0);
    ladderGroup.add(rung);
  }
  burnCageGroup.add(ladderGroup);
  group.add(burnCageGroup);

  // 4c. Overhead Apple Baskets ("canasta de manzanas") above a very few platforms at jump-hit height!
  interface AppleBasketSpec {
    group: THREE.Group;
    peekA: THREE.Mesh;
    peekB: THREE.Mesh;
    seg: ChainSegmentSpec;
    x: number;
    y: number;
    z: number;
    hit: boolean;
    refillTimer: number;
    bounceTimer: number;
    appleGroup: THREE.Group;
    appleActive: boolean;
    appleX: number;
    appleY: number;
    appleZ: number;
    appleVy: number;
  }
  const appleBaskets: AppleBasketSpec[] = [];
  const basketMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xb07234, roughness: 0.82, metalness: 0.04 })
  );
  const basketRimMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x6e4319, roughness: 0.86, metalness: 0.05 })
  );
  const appleRedMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0xe61e2a, roughness: 0.22, metalness: 0.08, emissive: 0x450609, emissiveIntensity: 0.35 })
  );
  const appleLeafMat = tMat(
    new THREE.MeshStandardMaterial({ color: 0x35c759, roughness: 0.55 })
  );
  const basketBodyGeo = tGeo(new THREE.CylinderGeometry(0.95, 0.72, 0.78, 10));
  const basketRimGeo = tGeo(new THREE.TorusGeometry(0.95, 0.12, 8, 12));
  const appleOrbGeo = tGeo(new THREE.SphereGeometry(0.46, 12, 10));
  const appleLeafGeo = tGeo(new THREE.BoxGeometry(0.32, 0.08, 0.18));
  [4, 11, 18, 25].forEach((bIdx) => {
    const seg = chainSegments[bIdx];
    if (!seg || seg.kind !== 'main') return;
    const bz = (seg.z0 + seg.z1) * 0.5;
    const by = seg.baseY + 2.75;
    const bg = new THREE.Group();
    const body = new THREE.Mesh(basketBodyGeo, basketMat);
    const rim = new THREE.Mesh(basketRimGeo, basketRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.38;
    // Peek apples visible inside the top of the basket
    const peekA = new THREE.Mesh(appleOrbGeo, appleRedMat);
    peekA.scale.setScalar(0.65);
    peekA.position.set(-0.28, 0.42, 0.1);
    const peekB = new THREE.Mesh(appleOrbGeo, appleRedMat);
    peekB.scale.setScalar(0.65);
    peekB.position.set(0.28, 0.42, -0.1);
    bg.add(body, rim, peekA, peekB);
    bg.position.set(cx, by, bz);
    group.add(bg);

    const ag = new THREE.Group();
    const orb = new THREE.Mesh(appleOrbGeo, appleRedMat);
    const leaf = new THREE.Mesh(appleLeafGeo, appleLeafMat);
    leaf.position.set(0.14, 0.46, 0);
    leaf.rotation.z = 0.45;
    ag.add(orb, leaf);
    ag.visible = false;
    group.add(ag);

    appleBaskets.push({
      group: bg,
      peekA,
      peekB,
      seg,
      x: cx,
      y: by,
      z: bz,
      hit: false,
      refillTimer: 0,
      bounceTimer: 0,
      appleGroup: ag,
      appleActive: false,
      appleX: cx,
      appleY: by + 0.9,
      appleZ: bz,
      appleVy: 0,
    });
  });

  // 4d. Overhead Slamming Boulders ("roca a lo alto") above selected platforms!
  interface OverheadBoulder {
    group: THREE.Group;
    warnRing: THREE.Mesh;
    seg: ChainSegmentSpec;
    x: number;
    z: number;
    y: number;
    phase: number;
    cycleLen: number;
    slamming: boolean;
    resting: boolean;
  }
  const overheadBoulders: OverheadBoulder[] = [];
  const boulderMat = tMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c606a,
      roughness: 0.94,
      metalness: 0.08,
    })
  );
  const boulderGeo = tGeo(new THREE.DodecahedronGeometry(1.42, 0));
  const boulderWarnGeo = tGeo(new THREE.RingGeometry(0.9, 1.55, 16));
  [6, 13, 20, 24].forEach((sIdx, bi) => {
    const seg = chainSegments[sIdx];
    if (!seg || seg.kind !== 'main') return;
    const bz = (seg.z0 + seg.z1) * 0.5;
    const bg = new THREE.Group();
    const rock = new THREE.Mesh(boulderGeo, boulderMat);
    rock.scale.set(1.05, 0.95, 1.05);
    bg.add(rock);
    bg.position.set(cx, seg.baseY + 9.2, bz);
    group.add(bg);

    const wMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0x1e1818,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    const warnRing = new THREE.Mesh(boulderWarnGeo, wMat);
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.set(cx, seg.baseY + 0.08, bz);
    group.add(warnRing);

    overheadBoulders.push({
      group: bg,
      warnRing,
      seg,
      x: cx,
      z: bz,
      y: seg.baseY + 9.2,
      phase: bi * 1.45,
      cycleLen: 5.6 + (bi % 2) * 0.9,
      slamming: false,
      resting: false,
    });
  });

  // 4b. Retro 8-Bit 2D Side-View Power-Ups resting on segments #2 and #7 (20s effect!)
  const retroPickups: Array<{
    group: THREE.Group;
    core: THREE.Mesh;
    x: number;
    y: number;
    z: number;
    seg: ChainSegmentSpec;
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
  [3, 10, 17, 23].forEach((segIdx) => {
    const seg = chainSegments[segIdx];
    if (!seg) return;
    const rz = (seg.z0 + seg.z1) * 0.5;
    const ry = seg.baseY + 1.45;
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
      seg,
      collected: false,
    });
  });

  // 5. Jumping Skulls erupting out of the lava inside jump gaps! (Expanded for longer course!)
  const skulls: SkullHazard[] = [];
  const skullGapIndices = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27];
  const skullCoords: Array<[number, number, number]> = skullGapIndices.map((gi, k) => [
    cx,
    chainSegments[gi].z1 + JUMP_GAP * 0.5,
    (k * 1.15) % (Math.PI * 2),
  ]);
  const craniumGeo = tGeo(new THREE.SphereGeometry(0.95, 16, 14));
  const jawGeo = tGeo(new THREE.BoxGeometry(1.12, 0.72, 0.92));
  const eyeGeo = tGeo(new THREE.SphereGeometry(0.24, 10, 8));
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

  // 5b. Towering Erupting Lava Geysers / Explosions that shoot high and block passage temporarily!
  const geysers: LavaGeyser[] = [];
  const geyserColGeo = tGeo(new THREE.CylinderGeometry(1.15, 1.65, 1, 12, 1, true));
  geyserColGeo.translate(0, 0.5, 0);
  const geyserCapGeo = tGeo(new THREE.SphereGeometry(1.75, 12, 10));
  const geyserWarnGeo = tGeo(new THREE.RingGeometry(1.3, 2.35, 22));
  const geyserColMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5a12,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const geyserCapMat = tMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe45c,
      transparent: true,
      opacity: 0.94,
    })
  );
  const geyserGapIndices = [4, 8, 12, 16, 20, 24, 26, 29];
  geyserGapIndices.forEach((gi, k) => {
    const seg = chainSegments[gi];
    if (!seg) return;
    const gx = cx;
    const gz = seg.z1 + JUMP_GAP * 0.5;
    const gGroup = new THREE.Group();
    gGroup.position.set(gx, 0, gz);

    const warnMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xff9f1c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    const warnRing = new THREE.Mesh(geyserWarnGeo, warnMat);
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.y = 0.16;

    const column = new THREE.Mesh(geyserColGeo, geyserColMat);
    column.scale.set(1, 0.01, 1);
    column.visible = false;

    const cap = new THREE.Mesh(geyserCapGeo, geyserCapMat);
    cap.visible = false;

    gGroup.add(warnRing, column, cap);
    group.add(gGroup);

    geysers.push({
      group: gGroup,
      column,
      cap,
      warnRing,
      x: gx,
      z: gz,
      phase: k * 0.95,
      cycleLen: 5.4,
      height: 0,
      maxHeight: chainTopY + 13.5,
      radius: 1.85,
      erupting: false,
    });
  });

  // 6. Bouncing Lava Rocks leaping across the caldera (spread along full 5x course!)
  const rocks: LavaRock[] = [];
  const rockGeo = tGeo(new THREE.DodecahedronGeometry(1.0, 1));
  const rockSpecs: Array<[number, number, number, number, number, number, number, boolean]> = [
    // [sx, sz, ex, ez, peakY, speed, phase, nearChain]
    [cx - 12, cz - 140, cx + 12, cz - 140, 10.2, 0.58, 0.3, true],
    [cx + 12, cz - 95, cx - 12, cz - 95, 9.8, 0.52, 1.2, true],
    [cx - 13, cz - 50, cx + 13, cz - 50, 10.6, 0.56, 2.0, true],
    [cx + 14, cz + 6, cx - 14, cz + 6, 9.8, 0.5, 1.6, true],
    [cx - 12, cz + 56, cx + 12, cz + 56, 10.4, 0.54, 0.7, true],
    [cx + 13, cz + 108, cx - 13, cz + 108, 10.8, 0.58, 2.5, true],
    [cx - 12, cz + 158, cx + 12, cz + 158, 9.6, 0.52, 1.9, true],
    [cx - 34, cz - 18, cx - 18, cz + 10, 12.2, 0.44, 0.9, false],
    [cx + 32, cz + 22, cx + 18, cz - 14, 13.6, 0.4, 2.4, false],
    [cx - 30, cz + 24, cx - 15, cz + 32, 10.6, 0.48, 3.1, false],
    [cx + 28, cz - 28, cx + 16, cz - 10, 11.4, 0.42, 4.0, false],
  ];
  for (const [sx, sz, ex, ez, peakY, speed, phase, nearChain] of rockSpecs) {
    const rSize = nearChain ? 1.12 : 1.75;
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

  // 7. Popping Lava Bubbles across the molten lake (Always glossy 3D!)
  const bubbles: LavaBubble[] = [];
  const bubbleGeo = tGeo(new THREE.SphereGeometry(1, 14, 12));
  const ringGeo = tGeo(new THREE.RingGeometry(0.75, 1.15, 16));
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.3;
    const dist = 11 + (i % 4) * 10.5;
    const bx = cx + Math.cos(ang) * dist;
    const bz = cz + Math.sin(ang) * dist * 1.05;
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
    const d = 58 + (i % 2) * 5;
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

  // 10. Rich 8-Bit 2D Side-Scroller Backdrop Layer (on +X side facing camera at actor.x - 22!)
  const retroBackdropGroup = new THREE.Group();
  retroBackdropGroup.name = 'EquilibrionRetro2DBackdrop';
  retroBackdropGroup.visible = false;
  group.add(retroBackdropGroup);

  const backdropSpanZ = totalChainSpan + 120;
  const retroSkyTex = createRetroSkyTexture(tTex);
  const retroSkyWall = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(backdropSpanZ, 68)),
    tMat(new THREE.MeshBasicMaterial({ map: retroSkyTex, side: THREE.DoubleSide, fog: false }))
  );
  retroSkyWall.rotation.y = -Math.PI / 2;
  retroSkyWall.position.set(cx + 58, 28, cz);
  retroBackdropGroup.add(retroSkyWall);

  // Giant pixel eclipse moons spaced along the long track so one is always visible
  const retroMoonGeo = tGeo(new THREE.BoxGeometry(0.6, 12, 12));
  const retroMoonCoreGeo = tGeo(new THREE.BoxGeometry(0.8, 9.6, 9.6));
  const retroMoonRingGeo = tGeo(new THREE.BoxGeometry(0.4, 14.5, 14.5));
  const retroMoonMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffd166, fog: false }));
  const retroMoonDarkMat = tMat(new THREE.MeshBasicMaterial({ color: 0x240b4f, fog: false }));
  const retroMoonGlowMat = tMat(
    new THREE.MeshBasicMaterial({ color: 0xff4d88, transparent: true, opacity: 0.45, fog: false })
  );
  for (let mi = 0; mi < 4; mi++) {
    const mz = cz - chainHalfLen + 45 + mi * (totalChainSpan * 0.28);
    const moon = new THREE.Group();
    moon.position.set(cx + 53, 35 + (mi % 2) * 3, mz);
    const glow = new THREE.Mesh(retroMoonRingGeo, retroMoonGlowMat);
    const rim = new THREE.Mesh(retroMoonGeo, retroMoonMat);
    const cut = new THREE.Mesh(retroMoonCoreGeo, retroMoonDarkMat);
    cut.position.set(-0.2, 0.9, -1.2);
    moon.add(glow, rim, cut);
    retroBackdropGroup.add(moon);
  }

  // Drifting 8-bit pixel clouds
  const retroCloudBands: Array<{ group: THREE.Group; baseZ: number; speed: number; range: number }> = [];
  const retroCloudMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff9ec7, fog: false }));
  const retroCloudHiMat = tMat(new THREE.MeshBasicMaterial({ color: 0xfff0f7, fog: false }));
  const rCloudWideGeo = tGeo(new THREE.BoxGeometry(0.8, 2.2, 10.5));
  const rCloudTopGeo = tGeo(new THREE.BoxGeometry(0.9, 1.8, 5.5));
  for (let ci = 0; ci < 18; ci++) {
    const cg = new THREE.Group();
    const baseZ = cz - chainHalfLen - 20 + (ci / 17) * (totalChainSpan + 40);
    const baseY = 23 + (ci % 4) * 5.2;
    const w = new THREE.Mesh(rCloudWideGeo, retroCloudMat);
    const t = new THREE.Mesh(rCloudTopGeo, retroCloudHiMat);
    t.position.set(-0.2, 1.5, (ci % 2 === 0 ? -1 : 1) * 1.1);
    cg.add(w, t);
    cg.position.set(cx + 46 + (ci % 2) * 3, baseY, baseZ);
    retroBackdropGroup.add(cg);
    retroCloudBands.push({ group: cg, baseZ, speed: 1.4 + (ci % 3) * 0.45, range: 18 });
  }

  // Far layered stepped pixel mountain/volcano silhouettes + lava waterfalls
  const retroFarVolcMat = tMat(new THREE.MeshBasicMaterial({ color: 0x260d4a, fog: false }));
  const retroMidVolcMat = tMat(new THREE.MeshBasicMaterial({ color: 0x451259, fog: false }));
  const retroRimGlowMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff5400, fog: false }));
  const retroWfTex = createRetroWaterfallTexture(tTex);
  const retroWfMat = tMat(new THREE.MeshBasicMaterial({ map: retroWfTex, fog: false }));
  const stepWideGeo = tGeo(new THREE.BoxGeometry(2.0, 9.0, 26));
  const stepMidGeo = tGeo(new THREE.BoxGeometry(2.0, 8.0, 17));
  const stepTopGeo = tGeo(new THREE.BoxGeometry(2.0, 7.0, 9));
  const wfGeo = tGeo(new THREE.PlaneGeometry(3.2, 22));
  const capLavaGeo = tGeo(new THREE.BoxGeometry(2.3, 1.3, 9.4));
  for (let vi = 0; vi < 14; vi++) {
    const vz = cz - chainHalfLen - 16 + vi * ((totalChainSpan + 32) / 13);
    const vg = new THREE.Group();
    const isTall = vi % 2 === 0;
    const mat = isTall ? retroFarVolcMat : retroMidVolcMat;
    const b1 = new THREE.Mesh(stepWideGeo, mat);
    b1.position.y = 4.5;
    const b2 = new THREE.Mesh(stepMidGeo, mat);
    b2.position.y = 12.0;
    const b3 = new THREE.Mesh(stepTopGeo, mat);
    b3.position.y = 18.5;
    const rim = new THREE.Mesh(capLavaGeo, retroRimGlowMat);
    rim.position.y = 22.0;
    vg.add(b1, b2, b3, rim);
    if (vi % 2 === 1) {
      const wf = new THREE.Mesh(wfGeo, retroWfMat);
      wf.rotation.y = -Math.PI / 2;
      wf.position.set(-1.12, 11.2, 0);
      vg.add(wf);
    }
    vg.scale.set(1, isTall ? 1.18 : 0.86, 1.1);
    vg.position.set(cx + (isTall ? 41 : 34), 0, vz);
    retroBackdropGroup.add(vg);
  }

  // Stepped 8-bit castle ruins, glowing arcade arches & directional chevron arrows near +X
  const retroRuinMat = tMat(new THREE.MeshBasicMaterial({ color: 0x1a0b38, fog: false }));
  const retroTrimCyanMat = tMat(new THREE.MeshBasicMaterial({ color: 0x38f9ff, fog: false }));
  const retroTrimGoldMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffd166, fog: false }));
  const retroArrowTex = createRetroArrowTexture(tTex);
  const retroArrowMat = tMat(
    new THREE.MeshBasicMaterial({ map: retroArrowTex, transparent: true, fog: false })
  );
  const pillarGeo = tGeo(new THREE.BoxGeometry(1.6, 13.5, 2.2));
  const lintelGeo = tGeo(new THREE.BoxGeometry(1.8, 1.8, 9.5));
  const trimStripGeo = tGeo(new THREE.BoxGeometry(2.0, 0.55, 9.7));
  const arrowSignGeo = tGeo(new THREE.PlaneGeometry(6.8, 3.4));
  const retroArrowMeshes: THREE.Mesh[] = [];
  for (let ai = 0; ai < 12; ai++) {
    const az = cz - chainHalfLen + 12 + ai * (totalChainSpan / 11);
    const ag = new THREE.Group();
    const p1 = new THREE.Mesh(pillarGeo, retroRuinMat);
    p1.position.set(0, 6.75, -3.6);
    const p2 = new THREE.Mesh(pillarGeo, retroRuinMat);
    p2.position.set(0, 6.75, 3.6);
    const top = new THREE.Mesh(lintelGeo, retroRuinMat);
    top.position.set(0, 14.2, 0);
    const trim = new THREE.Mesh(trimStripGeo, ai % 2 === 0 ? retroTrimCyanMat : retroTrimGoldMat);
    trim.position.set(-0.1, 15.25, 0);
    ag.add(p1, p2, top, trim);
    ag.position.set(cx + 22, 0, az);
    retroBackdropGroup.add(ag);

    // Floating neon pixel directional arrow pointing toward finish (+Z)
    const arrow = new THREE.Mesh(arrowSignGeo, retroArrowMat);
    arrow.rotation.y = -Math.PI / 2;
    arrow.position.set(cx + 15.5, 11.2, az + 9);
    retroBackdropGroup.add(arrow);
    retroArrowMeshes.push(arrow);
  }

  // Crisp glowing 8-bit front-edge trims & flickering pixel flame torches synced to main chain segments
  const retroEdgeTrimRefs: Array<{
    trim: THREE.Mesh;
    torchL: THREE.Mesh;
    torchR: THREE.Mesh;
    seg: ChainSegmentSpec;
  }> = [];
  const rTorchGeo = tGeo(new THREE.BoxGeometry(0.42, 0.72, 0.42));
  const rTorchMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffef5a, fog: false }));
  const rEdgeCyanMat = tMat(new THREE.MeshBasicMaterial({ color: 0x52f7ff, fog: false }));
  const rEdgePinkMat = tMat(new THREE.MeshBasicMaterial({ color: 0xff4df0, fog: false }));
  const rEdgeGoldMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffd166, fog: false }));
  chainSegments.forEach((seg) => {
    if (seg.kind !== 'main') return;
    const segLen = seg.z1 - seg.z0;
    const midZ = (seg.z0 + seg.z1) * 0.5;
    const trimMat = seg.swayZone ? rEdgePinkMat : seg.isSkull ? rEdgeGoldMat : rEdgeCyanMat;
    const trim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.28, 0.24, segLen)), trimMat);
    trim.position.set(cx - 1.48, seg.baseY - 0.14, midZ);
    retroBackdropGroup.add(trim);

    const torchL = new THREE.Mesh(rTorchGeo, rTorchMat);
    torchL.position.set(cx - 1.32, seg.baseY + 0.42, seg.z0 + 0.4);
    const torchR = new THREE.Mesh(rTorchGeo, rTorchMat);
    torchR.position.set(cx - 1.32, seg.baseY + 0.42, seg.z1 - 0.4);
    retroBackdropGroup.add(torchL, torchR);

    retroEdgeTrimRefs.push({ trim, torchL, torchR, seg });
  });

  // Rising chunky 8-bit pixel embers drifting up from the lava lake
  const retroEmbers: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number; speed: number }> = [];
  const rEmberGeo = tGeo(new THREE.BoxGeometry(0.45, 0.45, 0.45));
  const rEmberMatA = tMat(new THREE.MeshBasicMaterial({ color: 0xffbe0b, fog: false }));
  const rEmberMatB = tMat(new THREE.MeshBasicMaterial({ color: 0xff4d6d, fog: false }));
  for (let ei = 0; ei < 30; ei++) {
    const ez = cz - chainHalfLen + (ei / 29) * totalChainSpan;
    const ex = cx + 6 + (ei % 5) * 4.2;
    const em = new THREE.Mesh(rEmberGeo, ei % 2 === 0 ? rEmberMatA : rEmberMatB);
    retroBackdropGroup.add(em);
    retroEmbers.push({
      mesh: em,
      baseX: ex,
      baseZ: ez,
      phase: (ei * 0.71) % 10,
      speed: 2.2 + (ei % 4) * 0.65,
    });
  }

  let isRetroMode = false;

  return {
    group,
    update: (elapsed: number, dt: number) => {
      // Scroll lava texture & animate rich 8-bit backdrop elements when in retro 2D mode
      if (isRetroMode) {
        retroLavaTex.offset.x = Math.floor(elapsed * 2.5) * 0.125;
        retroLavaTex.offset.y = Math.floor(elapsed * 1.8) * 0.125;
        retroWfTex.offset.y = -(elapsed * 1.65) % 1;
        for (let i = 0; i < retroCloudBands.length; i++) {
          const cb = retroCloudBands[i];
          cb.group.position.z = cb.baseZ + Math.sin(elapsed * 0.22 * cb.speed + i) * cb.range;
        }
        for (let i = 0; i < retroArrowMeshes.length; i++) {
          const am = retroArrowMeshes[i];
          am.position.y = 11.2 + Math.sin(elapsed * 3.8 + i * 0.8) * 0.42;
        }
        for (let i = 0; i < retroEmbers.length; i++) {
          const em = retroEmbers[i];
          const cyc = (elapsed * em.speed + em.phase) % 16;
          em.mesh.position.set(
            em.baseX + Math.sin(elapsed * 2.4 + em.phase) * 0.9,
            1.2 + cyc * 1.45,
            em.baseZ + Math.cos(elapsed * 1.9 + em.phase) * 1.2
          );
          const sc = cyc > 12 ? Math.max(0.15, (16 - cyc) / 4) : 1.0;
          em.mesh.scale.setScalar(sc);
        }
      } else {
        lavaTex.offset.x = (elapsed * 0.032) % 1;
        lavaTex.offset.y = (elapsed * 0.024) % 1;
      }

      trophyGroup.rotation.y = elapsed * 1.5;
      trophyGroup.position.y = bankTopY + 1.9 + Math.sin(elapsed * 3.0) * 0.25;

      // Movement mode:
      // - Normal 3D: keep side-to-side horizontal sway (X) and static stepped elevations (Y)
      // - 8-bit 2D:  center X smoothly on main platforms and move them UP & DOWN vertically (Y)!
      // - Finale balance ropes (last 3 swayZones) always sway in 3D!
      for (let i = 0; i < swayZones.length; i++) {
        const sz = swayZones[i];
        sz.prevX = sz.currentX;
        const isFinaleRope = i >= swayZones.length - 3;
        sz.currentX = isRetroMode && !isFinaleRope
          ? THREE.MathUtils.damp(sz.currentX, 0, 10, dt)
          : Math.sin(elapsed * sz.freq + sz.phase) * sz.amp;
      }
      for (let i = 0; i < chainSegments.length; i++) {
        const seg = chainSegments[i];
        seg.prevY = seg.currentY;

        // Periodic under-platform lava flare (heated subset) vs cool wind & smoke (non-heated platforms!)
        if (seg.kind === 'main' && seg.rockMat) {
          const midZ = (seg.z0 + seg.z1) * 0.5;
          const sx = cx + (seg.swayZone ? seg.swayZone.currentX : 0);
          if (seg.canHeat && seg.flareGroup && seg.flareCone && seg.flareRing) {
            const fc = (elapsed + seg.flarePhase) % seg.flareCycle;
            let targetHeat = 0;
            let targetElev = 0;
            if (fc >= 4.2 && fc < 7.1) {
              // Fire erupts underneath and elevates platform +30% of its base height!
              const p = (fc - 4.2) / 2.9;
              const rampUp = Math.min(1, p / 0.25);
              const coolDown = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;
              const flarePow = rampUp * coolDown;
              targetElev = seg.baseY * 0.30 * flarePow;
              targetHeat = Math.min(1, p / 0.55) * (p > 0.85 ? Math.max(0, 1 - (p - 0.85) / 0.15) : 1);
              seg.flareGroup.visible = true;
              seg.flareGroup.position.set(sx, seg.currentY - 3.35, midZ);
              const flicker = 0.88 + Math.sin(elapsed * 26 + i * 1.9) * 0.18;
              seg.flareCone.scale.set(flicker, 0.85 + flarePow * 0.42, flicker);
              seg.flareCone.rotation.y = elapsed * 5 + i;
              seg.flareRing.scale.setScalar(0.85 + flarePow * 0.45);
            } else {
              // Cooling down smoothly after flare stops
              seg.flareGroup.visible = false;
              targetElev = 0;
              targetHeat = 0;
            }
            seg.elevBoost = THREE.MathUtils.damp(seg.elevBoost, targetElev, 4.5, dt);
            seg.heat = THREE.MathUtils.damp(seg.heat, targetHeat, targetHeat > seg.heat ? 2.2 : 1.15, dt);
            seg.isHot = seg.heat >= 0.76;

            // Progressive color transition: gray rock -> orange -> bright glowing red!
            if (seg.heat < 0.5) {
              seg.rockMat.color.copy(rockCoolColor).lerp(rockMidColor, seg.heat * 2);
            } else {
              seg.rockMat.color.copy(rockMidColor).lerp(rockHotColor, (seg.heat - 0.5) * 2);
            }
            seg.rockMat.emissive.setHex(seg.isHot ? 0xff2200 : 0xff5a00);
            seg.rockMat.emissiveIntensity = seg.heat > 0.15 ? seg.heat * 1.35 : 0;
          } else {
            // Cool wind & smoke platform: never heats up or burns!
            seg.heat = 0;
            seg.isHot = false;
            seg.elevBoost = THREE.MathUtils.damp(seg.elevBoost, Math.sin(elapsed * 1.4 + i) * 0.14, 5, dt);
            seg.rockMat.color.copy(rockWindColor);
            seg.rockMat.emissiveIntensity = 0;
            if (seg.windGroup) {
              seg.windGroup.position.set(sx, seg.currentY - 2.35, midZ);
              for (let wi = 0; wi < seg.windRibbons.length; wi++) {
                const rib = seg.windRibbons[wi];
                const cyc = (elapsed * 1.7 + wi * 0.37 + i * 0.21) % 1;
                rib.position.y = -2.2 + cyc * 2.6;
                rib.scale.y = 0.65 + Math.sin(cyc * Math.PI) * 0.55;
              }
              for (let smi = 0; smi < seg.windSmokes.length; smi++) {
                const sm = seg.windSmokes[smi];
                const cyc = (elapsed * 0.85 + smi * 0.52 + i * 0.19) % 1;
                sm.position.y = -2.0 + cyc * 2.1;
                const sc = 0.55 + cyc * 0.85;
                sm.scale.setScalar(sc);
              }
            }
          }
        }

        const baseTargetY = isRetroMode && seg.kind !== 'balance_rope'
          ? seg.baseY + Math.sin(elapsed * seg.bobFreq + seg.bobPhase) * seg.bobAmp
          : seg.baseY;
        const targetY = baseTargetY + seg.elevBoost;
        seg.currentY = THREE.MathUtils.damp(seg.currentY, targetY, isRetroMode ? 14 : 9, dt);
      }
      for (let i = 0; i < chainSegments.length; i++) {
        const seg = chainSegments[i];
        if (seg.lavaGlowMesh) {
          seg.lavaGlowMesh.position.x = cx + (seg.swayZone ? seg.swayZone.currentX : 0);
          const lgMat = seg.lavaGlowMesh.material as THREE.MeshBasicMaterial;
          lgMat.opacity = seg.canHeat
            ? 0.44 + seg.heat * 0.42 + Math.sin(elapsed * 2.4 + i) * 0.08
            : 0.16 + Math.sin(elapsed * 1.8 + i) * 0.04;
        }
      }
      for (let i = 0; i < chainLinks.length; i++) {
        const cl = chainLinks[i];
        cl.mesh.position.x = cx + (cl.seg.swayZone ? cl.seg.swayZone.currentX : 0);
        cl.mesh.position.y = cl.seg.currentY - 0.78 * cl.seg.sizeScale;
      }
      for (let i = 0; i < treadMeshes.length; i++) {
        const tm = treadMeshes[i];
        tm.mesh.position.x = cx + (tm.seg.swayZone ? tm.seg.swayZone.currentX : 0);
        tm.mesh.position.y = tm.seg.currentY + tm.yOff;
      }

      // Animate overhead Apple Baskets, periodic refill & spawned growth apples
      for (let i = 0; i < appleBaskets.length; i++) {
        const bk = appleBaskets[i];
        if (bk.hit && bk.refillTimer > 0) {
          bk.refillTimer = Math.max(0, bk.refillTimer - dt);
          if (bk.refillTimer <= 0) {
            bk.hit = false;
            bk.peekA.visible = true;
            bk.peekB.visible = true;
            bk.bounceTimer = 0.25;
          }
        }
        bk.x = cx + (bk.seg.swayZone ? bk.seg.swayZone.currentX : 0);
        if (bk.bounceTimer > 0) bk.bounceTimer = Math.max(0, bk.bounceTimer - dt);
        bk.y = bk.seg.currentY + 2.75 + Math.sin((bk.bounceTimer / 0.25) * Math.PI) * 0.45;
        bk.group.position.set(bk.x, bk.y, bk.z);
        bk.group.rotation.y = Math.sin(elapsed * 1.2 + i) * 0.08;
        if (bk.appleActive) {
          bk.appleVy -= 14.0 * dt;
          bk.appleY += bk.appleVy * dt;
          const restY = bk.seg.currentY + 0.55;
          if (bk.appleY < restY) {
            bk.appleY = restY;
            bk.appleVy = Math.abs(bk.appleVy) > 1.8 ? Math.abs(bk.appleVy) * 0.42 : 0;
          }
          bk.appleX = THREE.MathUtils.damp(bk.appleX, bk.x, 8, dt);
          bk.appleGroup.position.set(bk.appleX, bk.appleY + Math.sin(elapsed * 5 + i) * 0.08, bk.appleZ);
          bk.appleGroup.rotation.y = elapsed * 2.6;
        }
      }

      // Animate overhead Slamming Boulders
      for (let i = 0; i < overheadBoulders.length; i++) {
        const ob = overheadBoulders[i];
        ob.x = cx + (ob.seg.swayZone ? ob.seg.swayZone.currentX : 0);
        const ct = (elapsed + ob.phase) % ob.cycleLen;
        const wMat = ob.warnRing.material as THREE.MeshBasicMaterial;
        const highY = ob.seg.currentY + 9.2;
        const lowY = ob.seg.currentY + 1.35;
        if (ct < 2.3) {
          // Hovering high
          ob.y = highY + Math.sin(elapsed * 2.0 + i) * 0.25;
          ob.slamming = false;
          ob.resting = false;
          wMat.color.setHex(0x1f191a);
          wMat.opacity = 0.28;
          ob.warnRing.scale.setScalar(0.8);
        } else if (ct < 3.1) {
          // Telegraph shake!
          const p = (ct - 2.3) / 0.8;
          ob.y = highY - p * 0.55;
          ob.slamming = false;
          ob.resting = false;
          wMat.color.setHex(p > 0.5 ? 0xff2222 : 0xffaa22);
          wMat.opacity = 0.55 + Math.sin(elapsed * 28) * 0.25;
          ob.warnRing.scale.setScalar(0.85 + p * 0.45);
          ob.group.position.set(ob.x + Math.sin(elapsed * 52) * 0.16, ob.y, ob.z);
          ob.warnRing.position.set(ob.x, ob.seg.currentY + 0.08, ob.z);
          continue;
        } else if (ct < 3.45) {
          // Fast slam drop!
          const p = (ct - 3.1) / 0.35;
          ob.y = THREE.MathUtils.lerp(highY - 0.55, lowY, p * p);
          ob.slamming = true;
          ob.resting = false;
          wMat.color.setHex(0xff1e2d);
          wMat.opacity = 0.9;
          ob.warnRing.scale.setScalar(1.3);
        } else if (ct < 4.35) {
          // Resting slammed on platform
          ob.y = lowY;
          ob.slamming = false;
          ob.resting = true;
          wMat.color.setHex(0xff5a00);
          wMat.opacity = 0.6;
        } else {
          // Hoist back up
          const p = (ct - 4.35) / (ob.cycleLen - 4.35);
          ob.y = THREE.MathUtils.lerp(lowY, highY, p);
          ob.slamming = false;
          ob.resting = false;
          wMat.opacity = 0.25;
          ob.warnRing.scale.setScalar(0.85);
        }
        ob.group.position.set(ob.x, ob.y, ob.z);
        ob.warnRing.position.set(ob.x, ob.seg.currentY + 0.08, ob.z);
      }
      if (isRetroMode) {
        for (let i = 0; i < retroEdgeTrimRefs.length; i++) {
          const er = retroEdgeTrimRefs[i];
          const sx = cx + (er.seg.swayZone ? er.seg.swayZone.currentX : 0);
          er.trim.position.x = sx - 1.48;
          er.trim.position.y = er.seg.currentY - 0.12;
          const flick = 0.78 + Math.sin(elapsed * 16 + i * 1.7) * 0.28;
          er.torchL.position.x = sx - 1.32;
          er.torchL.position.y = er.seg.currentY + 0.34;
          er.torchL.scale.y = flick;
          er.torchR.position.x = sx - 1.32;
          er.torchR.position.y = er.seg.currentY + 0.34;
          er.torchR.scale.y = 0.8 + Math.cos(elapsed * 14 + i * 2.1) * 0.25;
        }
      }
      if (resetHaloMesh) {
        resetHaloMesh.scale.setScalar(0.9 + Math.sin(elapsed * 5.2) * 0.14);
        resetHaloMesh.position.y += Math.sin(elapsed * 4.0) * 0.18;
      }
      for (let i = 0; i < hangerChains.length; i++) {
        const hc = hangerChains[i];
        hc.mesh.position.x = cx + (hc.seg.swayZone ? hc.seg.swayZone.currentX : 0);
        hc.mesh.position.y = hc.seg.currentY - 12.2;
      }
      for (let i = 0; i < retroPickups.length; i++) {
        const rp = retroPickups[i];
        if (rp.collected) continue;
        rp.x = cx + (rp.seg.swayZone ? rp.seg.swayZone.currentX : 0);
        rp.y = rp.seg.currentY + 1.45;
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

      // Update towering erupting lava geysers (idle -> rumble -> tall blocking eruption -> brief drop!)
      for (let i = 0; i < geysers.length; i++) {
        const g = geysers[i];
        const ct = (elapsed + g.phase) % g.cycleLen;
        const wm = g.warnRing.material as THREE.MeshBasicMaterial;
        if (ct < 1.9) {
          // Safe low window to pass
          g.height = 0;
          g.erupting = false;
          g.column.visible = false;
          g.cap.visible = false;
          wm.color.setHex(0x8a300c);
          wm.opacity = 0.25;
          g.warnRing.scale.setScalar(0.85);
        } else if (ct < 2.8) {
          // Rumble telegraph warning before eruption
          const rp = (ct - 1.9) / 0.9;
          g.height = rp * 0.8;
          g.erupting = false;
          g.column.visible = true;
          g.column.scale.set(0.5 + rp * 0.3, Math.max(0.1, g.height), 0.5 + rp * 0.3);
          g.cap.visible = false;
          wm.color.setHex(rp > 0.55 ? 0xff1e2d : 0xffbe0b);
          wm.opacity = 0.55 + Math.sin(elapsed * 26) * 0.35;
          g.warnRing.scale.setScalar(0.95 + rp * 0.35);
        } else if (ct < 4.5) {
          // HIGH ERUPTION blocking passage!
          const upT = Math.min(1, (ct - 2.8) / 0.22);
          g.height = upT * g.maxHeight + Math.sin(elapsed * 22 + g.phase) * 0.65;
          g.erupting = true;
          g.column.visible = true;
          g.column.scale.set(
            1.0 + Math.sin(elapsed * 18 + g.phase) * 0.12,
            g.height,
            1.0 + Math.cos(elapsed * 18 + g.phase) * 0.12
          );
          g.cap.visible = true;
          g.cap.position.y = g.height;
          g.cap.scale.setScalar(1.0 + Math.sin(elapsed * 16 + i) * 0.22);
          wm.color.setHex(0xffef5a);
          wm.opacity = 0.92;
          g.warnRing.scale.setScalar(1.3);
        } else {
          // Rapid drop back into lava
          const dropT = (ct - 4.5) / 0.9;
          g.height = Math.max(0, (1 - dropT) * g.maxHeight);
          g.erupting = g.height > chainTopY - 0.5;
          g.column.visible = g.height > 0.2;
          g.column.scale.set(0.9 - dropT * 0.4, Math.max(0.1, g.height), 0.9 - dropT * 0.4);
          g.cap.visible = g.height > 1.2;
          g.cap.position.y = g.height;
          wm.color.setHex(0xff7722);
          wm.opacity = Math.max(0.2, 0.85 * (1 - dropT));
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
      Math.abs(x - cx) <= 86 && Math.abs(z - cz) <= chainHalfLen + 42,
    sampleSurfaceAt: (
      x: number,
      z: number,
      footRadius: number
    ): EquilibrionChainHit => {
      // Start bank solid slab
      if (Math.abs(x - cx) <= 8.8 && z >= startBankZ - 5.9 && z <= startBankZ + 5.9) {
        return { hit: true, y: bankTopY, zone: 'bank', swayDx: 0, swayDy: 0, centerX: cx };
      }
      // Finish bank solid slab
      if (Math.abs(x - cx) <= 8.8 && z >= finishBankZ - 5.9 && z <= finishBankZ + 5.9) {
        return { hit: true, y: bankTopY, zone: 'finish', swayDx: 0, swayDy: 0, centerX: cx };
      }
      // Stepped chain segments + short 3D-reset pad + 3 finale swaying balance ropes
      const segIdx = getChainSegIdxAt(z, Math.min(0.95, footRadius * 0.65 + 0.5));
      const seg = segIdx >= 0 ? chainSegments[segIdx] : null;
      if (seg) {
        const centerX = cx + (seg.swayZone ? seg.swayZone.currentX : 0);
        const segLenHalfExtra = (seg.z1 - seg.z0) * (seg.sizeScale - 1) * 0.5;
        const midZ = (seg.z0 + seg.z1) * 0.5;
        const inScaledZ = z >= seg.z0 - segLenHalfExtra - 0.25 && z <= seg.z1 + segLenHalfExtra + 0.25;
        const baseHalfW = seg.kind === 'balance_rope' ? 1.25 : seg.halfWidth > 0 ? seg.halfWidth : 2.15;
        const halfW = baseHalfW + footRadius * 0.38;
        if ((seg.sizeScale <= 1 || inScaledZ || Math.abs(z - midZ) <= (seg.z1 - seg.z0) * 0.5 * seg.sizeScale + 0.3) && Math.abs(x - centerX) <= halfW) {
          const swayDx = seg.swayZone ? seg.swayZone.currentX - seg.swayZone.prevX : 0;
          const swayDy = seg.currentY - seg.prevY;
          return {
            hit: true,
            y: seg.currentY,
            zone: seg.swayZone ? 'sway' : seg.isSkull ? 'skull' : 'chain',
            swayDx,
            swayDy,
            centerX,
            isReset3d: seg.kind === 'reset3d',
            isHot: seg.isHot,
            segIdx,
          };
        }
      }
      return { hit: false, y: 0, zone: 'chain', swayDx: 0, swayDy: 0, centerX: cx };
    },
    checkHazardHit: (
      x: number,
      y: number,
      z: number,
      radius: number
    ): 'skull' | 'rock' | 'crush' | 'burn' | null => {
      for (let i = 0; i < overheadBoulders.length; i++) {
        const ob = overheadBoulders[i];
        if (!ob.slamming && !ob.resting) continue;
        if (
          Math.hypot(x - ob.x, z - ob.z) <= 1.5 + radius &&
          y <= ob.y + 1.15 &&
          y + 1.2 >= ob.y - 1.35
        ) {
          return 'crush';
        }
      }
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
      for (let i = 0; i < geysers.length; i++) {
        const g = geysers[i];
        if (!g.erupting) continue;
        if (
          Math.hypot(x - g.x, z - g.z) <= g.radius + radius * 0.6 &&
          y <= g.height + 0.5
        ) {
          return 'burn';
        }
      }
      return null;
    },
    checkAppleBasketHit: (x: number, y: number, z: number, vy: number, radius: number): boolean => {
      if (vy <= 0.2) return false;
      for (let i = 0; i < appleBaskets.length; i++) {
        const bk = appleBaskets[i];
        if (bk.hit) continue;
        if (
          Math.hypot(x - bk.x, z - bk.z) <= 1.85 + radius &&
          y + 1.2 >= bk.y - 0.85 &&
          y + 1.2 <= bk.y + 0.75
        ) {
          bk.hit = true;
          bk.refillTimer = 14.0;
          bk.peekA.visible = false;
          bk.peekB.visible = false;
          bk.bounceTimer = 0.25;
          bk.appleActive = true;
          bk.appleX = bk.x;
          bk.appleY = bk.y + 0.8;
          bk.appleZ = bk.z;
          bk.appleVy = 6.2;
          bk.appleGroup.visible = true;
          return true;
        }
      }
      return false;
    },
    checkApplePickupHit: (x: number, y: number, z: number, radius: number): boolean => {
      for (let i = 0; i < appleBaskets.length; i++) {
        const bk = appleBaskets[i];
        if (!bk.appleActive) continue;
        if (
          Math.hypot(x - bk.appleX, z - bk.appleZ) <= 1.65 + radius &&
          Math.abs(y + 0.65 - bk.appleY) <= 1.65
        ) {
          bk.appleActive = false;
          bk.appleGroup.visible = false;
          return true;
        }
      }
      return false;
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
    getSegmentCenterAt: (segIdx: number) => {
      const s = chainSegments[segIdx];
      if (!s) return null;
      return {
        x: cx + (s.swayZone ? s.swayZone.currentX : 0),
        y: s.currentY,
        z: (s.z0 + s.z1) * 0.5,
      };
    },
    setBurnCageState: (active: boolean, x: number, topY: number, z: number, showLadder: boolean) => {
      burnCageGroup.visible = active;
      if (!active) {
        ladderGroup.visible = false;
        return;
      }
      burnCageGroup.position.set(x, topY - 0.85, z);
      ladderGroup.visible = showLadder;
    },
    resetPowerUps: () => {
      burnCageGroup.visible = false;
      ladderGroup.visible = false;
      for (let i = 0; i < retroPickups.length; i++) {
        retroPickups[i].collected = false;
        retroPickups[i].group.visible = true;
      }
      for (let i = 0; i < appleBaskets.length; i++) {
        const bk = appleBaskets[i];
        bk.hit = false;
        bk.refillTimer = 0;
        bk.peekA.visible = true;
        bk.peekB.visible = true;
        bk.bounceTimer = 0;
        bk.appleActive = false;
        bk.appleGroup.visible = false;
      }
    },
    setRetroMode: (enabled: boolean) => {
      if (enabled === isRetroMode) return;
      isRetroMode = enabled;
      retroBackdropGroup.visible = enabled;
      for (let i = 0; i < retroSwapList.length; i++) {
        const entry = retroSwapList[i];
        entry.mesh.material = enabled ? entry.mat8bit : entry.mat3d;
      }
    },
    getSkullThreatAhead: (z: number): boolean => {
      for (let i = 0; i < skulls.length; i++) {
        const sk = skulls[i];
        const dz = sk.z - z;
        if (dz > 0.2 && dz < 4.8 && sk.currentY > chainTopY - 2.2 && sk.currentY < chainTopY + 3.8) {
          return true;
        }
      }
      return false;
    },
    getGeyserThreatAhead: (z: number): boolean => {
      for (let i = 0; i < geysers.length; i++) {
        const g = geysers[i];
        const dz = g.z - z;
        if (dz > 0.2 && dz < 7.2 && (g.erupting || g.column.visible)) {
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
