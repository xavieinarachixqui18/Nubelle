import type { CharacterId } from '../three/buildBlackDogModel';

export type StrikeMoveKind =
  | 'short_punch'
  | 'long_punch'
  | 'kick'
  | 'spin_kick';

export type FighterPose =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'short_punch'
  | 'long_punch'
  | 'kick'
  | 'spin_kick'
  | 'jab1'
  | 'hook2'
  | 'finisher3'
  | 'grab'
  | 'throw'
  | 'energy'
  | 'ultra_charge'
  | 'hurt'
  | 'knockdown'
  | 'victory';

export interface StrikeSpec {
  kind: StrikeMoveKind;
  label: string;
  duration: number;
  damage: number;
  reach: number;
  lungeVx: number;
  launchVy: number;
  knockVx: number;
  knockVy: number;
  heavy: boolean;
  ultraAtk: number;
  ultraDef: number;
}

export const STRIKE_SPECS: Record<StrikeMoveKind, StrikeSpec> = {
  short_punch: {
    kind: 'short_punch',
    label: 'Golpe Corto',
    duration: 0.17,
    damage: 48,
    reach: 122,
    lungeVx: 155,
    launchVy: 0,
    knockVx: 165,
    knockVy: 85,
    heavy: false,
    ultraAtk: 8,
    ultraDef: 5,
  },
  long_punch: {
    kind: 'long_punch',
    label: 'Golpe Largo',
    duration: 0.25,
    damage: 78,
    reach: 178,
    lungeVx: 335,
    launchVy: 0,
    knockVx: 310,
    knockVy: 135,
    heavy: false,
    ultraAtk: 11,
    ultraDef: 7,
  },
  kick: {
    kind: 'kick',
    label: 'Patada',
    duration: 0.24,
    damage: 74,
    reach: 158,
    lungeVx: 235,
    launchVy: 90,
    knockVx: 280,
    knockVy: 195,
    heavy: false,
    ultraAtk: 10,
    ultraDef: 7,
  },
  spin_kick: {
    kind: 'spin_kick',
    label: 'Giro y Patada',
    duration: 0.36,
    damage: 118,
    reach: 174,
    lungeVx: 350,
    launchVy: 430,
    knockVx: 560,
    knockVy: 520,
    heavy: true,
    ultraAtk: 16,
    ultraDef: 12,
  },
};

/** Distinct 4-hit combo rhythm per character covering all 4 strike types! */
export const CHAR_COMBO_SEQUENCES: Record<CharacterId, StrikeMoveKind[]> = {
  nubelle: ['short_punch', 'kick', 'long_punch', 'spin_kick'],
  perrito: ['long_punch', 'short_punch', 'kick', 'spin_kick'],
  turnoman: ['kick', 'short_punch', 'long_punch', 'spin_kick'],
  robotina: ['short_punch', 'long_punch', 'spin_kick', 'kick'],
  alfa5: ['long_punch', 'kick', 'short_punch', 'spin_kick'],
  algodon: ['short_punch', 'long_punch', 'kick', 'spin_kick'],
  inara: ['short_punch', 'kick', 'long_punch', 'spin_kick'],
};

export interface FighterMeta {
  id: CharacterId;
  name: string;
  energyName: string;
  ultraName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  auraColor: string;
  ultraColor: string;
}

export const FIGHTER_META: Record<CharacterId, FighterMeta> = {
  nubelle: {
    id: 'nubelle',
    name: 'Nubelle',
    energyName: 'Tomate Arcoíris',
    ultraName: 'MEGA TORMENTA TOMATE ARCOÍRIS',
    primaryColor: '#ff7eb6',
    secondaryColor: '#fff3f6',
    accentColor: '#ffe04d',
    auraColor: '#ff66b2',
    ultraColor: '#ff2474',
  },
  perrito: {
    id: 'perrito',
    name: 'Perrito',
    energyName: 'Perrito Espíritu',
    ultraName: 'COLMILLO DE LA JAURÍA SUPREMA',
    primaryColor: '#1b1d28',
    secondaryColor: '#3f445a',
    accentColor: '#ff2b4a',
    auraColor: '#ff2952',
    ultraColor: '#ff0e33',
  },
  turnoman: {
    id: 'turnoman',
    name: 'Turno Man',
    energyName: 'Energía Zordon',
    ultraName: 'CAÑÓN MORFÓSIS ZORDON SUPREMO',
    primaryColor: '#e6162b',
    secondaryColor: '#121218',
    accentColor: '#29f0ff',
    auraColor: '#ff2940',
    ultraColor: '#00f2ff',
  },
  robotina: {
    id: 'robotina',
    name: 'Robotina',
    energyName: 'Platillo Volador',
    ultraName: 'NAVE NODRIZA DORADA',
    primaryColor: '#ffc83d',
    secondaryColor: '#fff0ad',
    accentColor: '#4bf0ff',
    auraColor: '#ffcc33',
    ultraColor: '#ff9d00',
  },
  alfa5: {
    id: 'alfa5',
    name: 'Alfa-5',
    energyName: 'Platillo Plasma',
    ultraName: 'INVASIÓN HIPER PLASMA ALFA',
    primaryColor: '#e6b12c',
    secondaryColor: '#7a8799',
    accentColor: '#3bf4ff',
    auraColor: '#38e8ff',
    ultraColor: '#ffe047',
  },
  algodon: {
    id: 'algodon',
    name: 'Algodón',
    energyName: 'Copo Algodón',
    ultraName: 'TORBELLINO DE ALGODÓN SUPREMO',
    primaryColor: '#ffffff',
    secondaryColor: '#dfd0bd',
    accentColor: '#ff96b8',
    auraColor: '#ffe08a',
    ultraColor: '#ffd452',
  },
  inara: {
    id: 'inara',
    name: 'Inara',
    energyName: 'Glaseado Dulce',
    ultraName: 'TORMENTA DE JENGIBRE ARCOÍRIS',
    primaryColor: '#c97d3b',
    secondaryColor: '#fff4e6',
    accentColor: '#ff6f9c',
    auraColor: '#ffc875',
    ultraColor: '#ff6ea8',
  },
};

export const FIGHTER_ROSTER: CharacterId[] = [
  'inara',
  'nubelle',
  'perrito',
  'algodon',
  'turnoman',
  'robotina',
  'alfa5',
];

function drawPxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline?: string,
  r = 3
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }
}

function drawShadedEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  base: string,
  shade: string,
  hi: string,
  outline = '#120a18'
) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.25, cy + ry * 0.35, rx * 1.05, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.14, cy - ry * 0.14, rx * 0.85, ry * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hi;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.36, cy - ry * 0.38, rx * 0.28, ry * 0.2, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawStarIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke = '#1a0b1e'
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

let _flashCanvas: HTMLCanvasElement | null = null;
let _flashCtx: CanvasRenderingContext2D | null = null;

function getFlashScratchCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  if (!_flashCanvas) {
    _flashCanvas = document.createElement('canvas');
    _flashCanvas.width = 420;
    _flashCanvas.height = 360;
    _flashCtx = _flashCanvas.getContext('2d');
  }
  if (!_flashCtx) return null;
  return { canvas: _flashCanvas, ctx: _flashCtx };
}

/**
 * Draws a TALL, richly detailed 32-bit character sprite closely faithful to
 * its 3D model, facing RIGHT. Origin `(0, 0)` is the ground center between feet.
 * Height is ~185px so characters command the arcade arena!
 */
export function drawFighterSprite32(
  ctx: CanvasRenderingContext2D,
  character: CharacterId,
  rawPose: FighterPose,
  poseTime: number,
  animTime: number,
  facing: 1 | -1,
  isBotGray = false,
  flashWhite = false,
  ultraActive = false,
  chargeProgress = 0
) {
  // Isolate hit-flash onto a dedicated offscreen scratch canvas so `source-atop`
  // NEVER paints a white rectangle over the stage background!
  if (flashWhite) {
    const scratch = getFlashScratchCanvas();
    if (scratch) {
      const { canvas: sc, ctx: sctx } = scratch;
      sctx.clearRect(0, 0, sc.width, sc.height);
      sctx.save();
      sctx.translate(210, 290);
      drawFighterSprite32(
        sctx,
        character,
        rawPose,
        poseTime,
        animTime,
        facing,
        isBotGray,
        false,
        ultraActive,
        chargeProgress
      );
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      sctx.fillRect(-210, -290, sc.width, sc.height);
      sctx.restore();
      ctx.drawImage(sc, -210, -290);
      return;
    }
  }
  // Support legacy pose aliases gracefully for net sync compatibility
  const pose: FighterPose =
    rawPose === 'jab1'
      ? 'short_punch'
      : rawPose === 'hook2'
        ? 'long_punch'
        : rawPose === 'finisher3'
          ? 'spin_kick'
          : rawPose;

  const meta = FIGHTER_META[character];
  ctx.save();
  ctx.scale(facing, 1);

  const breath = Math.sin(animTime * 5.2) * 3.0;
  const walkSwing = pose === 'walk' ? Math.sin(animTime * 15) : 0;

  let bodyX = 0;
  let bodyY = breath;
  let bodyRot = 0;
  let squashX = 1;
  let squashY = 1;
  let spinFlipX = 1;

  let frontArmAng = 0.24 + Math.sin(animTime * 5) * 0.08;
  let backArmAng = -0.34;
  let frontArmExt = 0;
  let backArmExt = 0;

  let frontLegX = 15 + walkSwing * 20;
  let backLegX = -15 - walkSwing * 20;
  let frontLegLift = pose === 'walk' ? Math.max(0, -walkSwing) * 14 : 0;
  let backLegLift = pose === 'walk' ? Math.max(0, walkSwing) * 14 : 0;
  let frontLegKickAng = 0; // 0 = vertical standing leg; -Math.PI/2 = kicked straight forward!
  let frontLegKickExt = 0;

  let smearColor: string | null = null;
  let smearType: 'short' | 'long' | 'kick' | 'spin' | 'grab' | 'blast' | null = null;

  const strikeNorm = (dur: number) => {
    const t = Math.max(0, Math.min(1, 1 - poseTime / dur));
    if (t < 0.2) return t / 0.2;
    if (t < 0.72) return 1;
    return Math.max(0, 1 - (t - 0.72) / 0.28);
  };

  switch (pose) {
    case 'crouch':
      bodyY = 28;
      squashX = 1.09;
      squashY = 0.8;
      frontLegX = 20;
      backLegX = -20;
      break;
    case 'block':
      bodyX = -6;
      bodyRot = -0.1;
      frontArmAng = -1.25;
      backArmAng = -1.05;
      break;
    case 'jump':
      bodyY = -12;
      squashX = 0.94;
      squashY = 1.06;
      frontLegX = 18;
      frontLegLift = 20;
      backLegX = -14;
      backLegLift = 10;
      frontArmAng = -0.92;
      backArmAng = -1.25;
      break;
    case 'short_punch': {
      const k = strikeNorm(0.17);
      bodyX = 14 * k;
      bodyRot = 0.15 * k;
      frontArmAng = 0.24 * (1 - k) + 0.02 * k;
      frontArmExt = 38 * k;
      backArmAng = -0.34 - 0.44 * k;
      if (k > 0.35) {
        smearColor = meta.accentColor;
        smearType = 'short';
      }
      break;
    }
    case 'long_punch': {
      const k = strikeNorm(0.25);
      bodyX = 28 * k;
      bodyRot = 0.28 * k;
      frontArmAng = -0.02 * k;
      frontArmExt = 82 * k;
      backArmAng = -0.34 - 0.76 * k;
      frontLegX = 15 + 15 * k;
      backLegX = -15 - 8 * k;
      if (k > 0.3) {
        smearColor = meta.primaryColor;
        smearType = 'long';
      }
      break;
    }
    case 'kick': {
      const k = strikeNorm(0.24);
      bodyX = 16 * k;
      bodyY = -8 * k;
      bodyRot = -0.24 * k;
      frontLegKickAng = -1.46 * k;
      frontLegKickExt = 38 * k;
      frontLegLift = 18 * k;
      backLegX = -10;
      frontArmAng = -0.65 * k;
      backArmAng = 0.72 * k;
      if (k > 0.35) {
        smearColor = meta.accentColor;
        smearType = 'kick';
      }
      break;
    }
    case 'spin_kick': {
      const spinPhase = Math.max(0, 1 - poseTime / 0.36) * Math.PI * 2;
      const c = Math.cos(spinPhase);
      spinFlipX = c >= 0 ? Math.max(0.25, c) : Math.min(-0.25, c);
      bodyX = 22;
      bodyY = -22;
      bodyRot = -0.18;
      frontLegKickAng = -1.55;
      frontLegKickExt = 48;
      frontLegLift = 28;
      backLegX = -14;
      backLegLift = 12;
      frontArmAng = -1.15;
      backArmAng = 1.15;
      smearColor = '#fff088';
      smearType = 'spin';
      break;
    }
    case 'grab':
      bodyX = 24;
      bodyRot = 0.22;
      frontArmAng = -0.1;
      frontArmExt = 44;
      backArmAng = -0.22;
      backArmExt = 34;
      smearColor = '#ffffff';
      smearType = 'grab';
      break;
    case 'throw':
      bodyX = 10;
      bodyY = -8;
      bodyRot = -0.32;
      frontArmAng = -2.15;
      frontArmExt = 32;
      backArmAng = -1.8;
      backArmExt = 24;
      smearColor = meta.ultraColor;
      smearType = 'spin';
      break;
    case 'energy': {
      const k = strikeNorm(0.28);
      bodyX = 12 * k;
      bodyRot = 0.16 * k;
      frontArmAng = -0.05;
      frontArmExt = 36 * k;
      backArmAng = 0.08;
      backArmExt = 30 * k;
      smearColor = meta.auraColor;
      smearType = 'blast';
      break;
    }
    case 'ultra_charge': {
      const cp = Math.max(0, Math.min(1, chargeProgress));
      bodyX = -10;
      bodyY = -6 + Math.sin(animTime * 46) * (2.5 + cp * 3.5);
      bodyRot = -0.08 - cp * 0.08;
      squashX = 1.05 + cp * 0.04;
      squashY = 0.96;
      // Cup both hands forward & slightly upward to cradle the swelling Ultra orb!
      frontArmAng = -0.24 - cp * 0.18;
      backArmAng = -0.46 - cp * 0.18;
      frontArmExt = 26 + cp * 16;
      backArmExt = 24 + cp * 14;
      break;
    }
    case 'hurt':
      bodyX = -16 + Math.sin(animTime * 52) * 4;
      bodyRot = -0.26 + Math.sin(animTime * 40) * 0.05;
      frontArmAng = -0.9;
      backArmAng = -0.6;
      break;
    case 'knockdown': {
      const k = Math.max(0, Math.min(1, 1 - poseTime / 0.6));
      bodyY = -28 * (1 - k * 0.45);
      bodyRot = -0.65 - 0.85 * Math.min(1, k * 1.4);
      break;
    }
    case 'victory':
      bodyY = -Math.abs(Math.sin(animTime * 6.5)) * 16;
      frontArmAng = -2.35;
      backArmAng = -2.15;
      break;
    default:
      break;
  }

  // Towering Ultra Aura behind tall character
  if (ultraActive || pose === 'ultra_charge') {
    const auraPulse = 1 + Math.sin(animTime * 30) * 0.18;
    const ag = ctx.createRadialGradient(
      bodyX,
      -96 + bodyY,
      12,
      bodyX,
      -96 + bodyY,
      138 * auraPulse
    );
    ag.addColorStop(0, '#ffffffdd');
    ag.addColorStop(0.35, meta.ultraColor + 'cc');
    ag.addColorStop(0.75, meta.auraColor + '55');
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(bodyX, -96 + bodyY, 96 * auraPulse, 134 * auraPulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fff59e';
    ctx.lineWidth = 3.5;
    for (let i = -4; i <= 4; i++) {
      const fx = bodyX + i * 18 + Math.sin(animTime * 26 + i) * 6;
      const fh = 96 + ((i * 29 + Math.floor(animTime * 28) * 19) % 86);
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.quadraticCurveTo(fx + Math.sin(animTime * 22 + i) * 15, -fh * 0.5, fx, -fh);
      ctx.stroke();
    }
  }

  // Scale everything cleanly so characters stand tall (~182-192px) while keeping crisp line weights!
  ctx.save();
  ctx.translate(bodyX, bodyY);
  ctx.rotate(bodyRot);
  ctx.scale(squashX * spinFlipX, squashY);

  const outline = '#0d0914';

  // Character-faithful limb palettes
  const getLimbPalette = () => {
    if (character === 'nubelle') {
      return {
        armFront: '#ffd1e3', // oversized pastel pink sleeve
        armBack: '#b4dcff', // baby blue wing sleeve
        handFront: '#fff3f6',
        handBack: '#ffc7dc',
        legFront: '#ffb5d8', // pink sock
        legBack: '#b3dbff', // baby blue sock
        bootFront: '#ff9ec9',
        bootBack: '#97cbff',
        skin: '#fff3f6',
      };
    }
    if (character === 'perrito') {
      return {
        armFront: '#14151c',
        armBack: '#0d0e14',
        handFront: '#20222d',
        handBack: '#15161f',
        legFront: '#14151c',
        legBack: '#0d0e14',
        bootFront: '#2a2e3d',
        bootBack: '#1e212b',
        skin: '#14151c',
      };
    }
    if (character === 'turnoman') {
      const wave = 0.5 + 0.5 * Math.sin(animTime * 4.5);
      return {
        armFront: wave > 0.5 ? '#e6162b' : '#16161f',
        armBack: wave > 0.5 ? '#16161f' : '#d91426',
        handFront: '#1c1d28',
        handBack: '#1c1d28',
        legFront: wave > 0.5 ? '#d91426' : '#16161f',
        legBack: '#14151c',
        bootFront: '#1d1e29',
        bootBack: '#14151c',
        skin: '#16161f',
      };
    }
    if (character === 'robotina') {
      return isBotGray
        ? {
            armFront: '#c2c8d1',
            armBack: '#7b8390',
            handFront: '#6f7784',
            handBack: '#555c66',
            legFront: '#9aa1ac',
            legBack: '#5c6470',
            bootFront: '#464d57',
            bootBack: '#363b44',
            skin: '#9aa1ac',
          }
        : {
            armFront: '#ffe485',
            armBack: '#c88900',
            handFront: '#e6b12c',
            handBack: '#a87000',
            legFront: '#ffc83d',
            legBack: '#c88900',
            bootFront: '#704900',
            bootBack: '#523400',
            skin: '#ffc83d',
          };
    }
    if (character === 'inara') {
      return {
        armFront: '#9c5f2b',
        armBack: '#7a471d',
        handFront: '#e8b691',
        handBack: '#d49e77',
        legFront: '#e8b691',
        legBack: '#d49e77',
        bootFront: '#7d3a1f',
        bootBack: '#e63950',
        skin: '#e8b691',
      };
    }
    if (character === 'algodon') {
      return {
        armFront: '#ffffff',
        armBack: '#ebe6de',
        handFront: '#f7f3ed',
        handBack: '#dfd8ce',
        legFront: '#ffffff',
        legBack: '#ebe6de',
        bootFront: '#f2ece3',
        bootBack: '#d9d1c5',
        skin: '#ffffff',
      };
    }
    // Alfa-5
    return isBotGray
      ? {
          armFront: '#9aa1ac',
          armBack: '#5c6470',
          handFront: '#c2c8d1',
          handBack: '#7d8594',
          legFront: '#9aa1ac',
          legBack: '#5c6470',
          bootFront: '#464d57',
          bootBack: '#363b44',
          skin: '#9aa1ac',
        }
      : {
          armFront: '#ffc83d',
          armBack: '#c88900',
          handFront: '#ffe485',
          handBack: '#c88900',
          legFront: '#ffc83d',
          legBack: '#c88900',
          bootFront: '#a67000',
          bootBack: '#704900',
          skin: '#ffc83d',
        };
  };
  const lp = getLimbPalette();

  // === 1. BACK ATTACHMENTS (Nubelle big starry bandaged tail, Perrito blocky tail, Turno Man turbo fins) ===
  const flutter = Math.sin(animTime * 9) * 8;
  if (character === 'nubelle') {
    // Big Fluffy Starry Bandaged Tail (mint -> sky blue -> rainbow bands + white bandage X)
    const tg = ctx.createLinearGradient(-16, -66, -72, -135 + flutter);
    tg.addColorStop(0, '#d7f7db');
    tg.addColorStop(0.55, '#ccebff');
    tg.addColorStop(0.75, '#ffcfe2');
    tg.addColorStop(0.88, '#fff5ba');
    tg.addColorStop(1, '#c3e6ff');
    ctx.strokeStyle = outline;
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -68);
    ctx.quadraticCurveTo(-58, -74, -64, -124 + flutter * 0.6);
    ctx.stroke();

    ctx.strokeStyle = tg;
    ctx.lineWidth = 21;
    ctx.beginPath();
    ctx.moveTo(-14, -68);
    ctx.quadraticCurveTo(-58, -74, -64, -124 + flutter * 0.6);
    ctx.stroke();

    // White bandage wrap criss-crossing tail
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.save();
    ctx.translate(-55, -96 + flutter * 0.3);
    ctx.rotate(-0.28);
    ctx.fillRect(-13, -7, 26, 14);
    ctx.strokeRect(-13, -7, 26, 14);
    ctx.rotate(0.56);
    ctx.fillRect(-13, -5, 26, 10);
    ctx.strokeRect(-13, -5, 26, 10);
    ctx.restore();
  } else if (character === 'perrito') {
    // Blocky black Roblox dog tail
    ctx.save();
    ctx.translate(-22, -62);
    ctx.rotate(-0.6 + Math.sin(animTime * 11) * 0.16);
    drawPxRect(ctx, -10, -34, 15, 36, '#14151c', '#4b5166', 4);
    ctx.restore();
  } else if (character === 'algodon') {
    // Fluffy round white terrier bobtail bouncing at lower back!
    ctx.save();
    ctx.translate(-22, -62);
    ctx.rotate(Math.sin(animTime * 12) * 0.22);
    drawShadedEllipse(ctx, -7, -6, 13, 12, '#ffffff', '#dfd8ce', '#ffffff', outline);
    ctx.restore();
  } else if (character === 'turnoman') {
    // Sleek Back Turbo Energy Pack & Hero Jet Fins
    drawPxRect(ctx, -34, -118, 18, 40, '#171821', outline, 4);
    ctx.fillStyle = '#d91426';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, -114);
    ctx.lineTo(-50, -148 + flutter * 0.3);
    ctx.lineTo(-34, -138 + flutter * 0.3);
    ctx.lineTo(-22, -100);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // === 2. BACK ARM ===
  ctx.save();
  ctx.translate(-10, -104);
  ctx.rotate(backArmAng);
  if (character === 'nubelle') {
    // Sky-blue wing + detached floating pink orb hand + mini rainbow
    drawPxRect(ctx, -6, -8, 22, 16, lp.armBack, outline, 5);
    drawShadedEllipse(ctx, 26 + backArmExt, 12, 11, 11, '#ffc7dc', '#e595b4', '#ffffff', outline);
    ctx.strokeStyle = '#ff9ad0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(26 + backArmExt, 4, 13, Math.PI, 0);
    ctx.stroke();
  } else {
    drawPxRect(ctx, -6, -9, 38 + backArmExt, 18, lp.armBack, outline, 6);
    drawShadedEllipse(
      ctx,
      34 + backArmExt,
      0,
      12,
      11,
      lp.handBack,
      outline,
      '#ffffff',
      outline
    );
  }
  ctx.restore();

  // === 3. TALL LEGS (Rooted at y = 0, hip at y = -62) ===
  if (character === 'robotina') {
    // Robotina's single rolling caster wheel & fork (extends with thruster kick leg when kicking!)
    if (frontLegKickAng < -0.2) {
      // Telescopic metallic kick leg!
      ctx.save();
      ctx.translate(4, -52);
      ctx.rotate(frontLegKickAng);
      drawPxRect(ctx, -10, 0, 20, 62 + frontLegKickExt, lp.legFront, outline, 5);
      drawShadedEllipse(ctx, 0, 64 + frontLegKickExt, 16, 12, lp.bootFront, lp.legBack, '#ffffff', outline);
      ctx.restore();
    }
    // Single rolling wheel below flared skirt
    drawPxRect(ctx, -8, -42, 16, 26, lp.legBack, outline, 4);
    drawShadedEllipse(ctx, 0, -14, 16, 16, lp.bootFront, '#1e222b', '#b8c4d4', outline);
    drawShadedEllipse(ctx, 0, -14, 7, 7, lp.armFront, lp.legBack, '#ffffff', outline);
  } else {
    // Back Leg
    drawPxRect(ctx, backLegX - 11, -60 - backLegLift, 22, 48, lp.legBack, outline, 5);
    if (character === 'nubelle') {
      // Thigh skin + white scalloped sock cuff
      drawPxRect(ctx, backLegX - 10, -60 - backLegLift, 20, 15, lp.skin, outline, 4);
      drawPxRect(ctx, backLegX - 12, -48 - backLegLift, 24, 7, '#ffffff', outline, 3);
    }
    drawPxRect(ctx, backLegX - 12, -16 - backLegLift, 30, 16, lp.bootBack, outline, 5);

    // Front Leg (supports high Kick & Spin Kick!)
    ctx.save();
    ctx.translate(frontLegX - 4, -58 - frontLegLift);
    ctx.rotate(frontLegKickAng);
    const kickLen = 48 + frontLegKickExt;
    drawPxRect(ctx, -9, 0, 22, kickLen, lp.legFront, outline, 5);
    if (character === 'nubelle') {
      drawPxRect(ctx, -8, 0, 20, 15, lp.skin, outline, 4);
      drawPxRect(ctx, -10, 12, 24, 7, '#ffffff', outline, 3);
    } else if (character === 'turnoman') {
      // Glowing red knee energy pad
      drawPxRect(ctx, 5, 18, 10, 12, '#ff243c', outline, 3);
    }
    drawPxRect(ctx, -9, kickLen - 4, 32, 16, lp.bootFront, outline, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(-2, kickLen - 2, 16, 3);
    ctx.restore();
  }

  // === 4. TALL TORSO & HEAD (Closely modeled after the 3D rigs!) ===
  if (character === 'nubelle') {
    // Lavender Roblox shorts at pelvis
    drawPxRect(ctx, -23, -68, 46, 16, '#dcc4ff', outline, 5);
    // Pastel rainbow-striped dress/tunic torso!
    const bands = ['#ffc8df', '#fff3b8', '#cef7d3', '#bae5ff', '#dcc4ff'];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-24, -120, 48, 56, 8);
    ctx.clip();
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(-26, -120 + i * 11.5, 52, 13);
    });
    ctx.restore();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-24, -120, 48, 56, 8);
    ctx.stroke();

    // Pointed white ruffled collar + pastel pink bow!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, -120);
    ctx.lineTo(-10, -108);
    ctx.lineTo(0, -116);
    ctx.lineTo(12, -107);
    ctx.lineTo(22, -120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cute pink chest bow
    drawShadedEllipse(ctx, 2, -106, 7, 5, '#ffc8d8', '#e698b0', '#ffffff', outline);
    drawShadedEllipse(ctx, 13, -106, 7, 5, '#ffc8d8', '#e698b0', '#ffffff', outline);
    drawShadedEllipse(ctx, 8, -106, 4, 4, '#ffadd2', '#e080a8', '#ffffff', outline);

    // Wide Roblox Chibi Head + Pale Cream-Pink Skin
    drawPxRect(ctx, -29, -168, 60, 48, '#fff3f6', outline, 12);
    // Sky-blue back hair & curled side hair lock
    drawPxRect(ctx, -33, -168, 16, 44, '#b4dcff', outline, 7);
    drawShadedEllipse(ctx, -29, -123, 8, 7, '#fff3b2', '#dec878', '#ffffff', outline);

    // Two Big Pastel Sky-Blue Pointed Cat Ears on crown
    [-16, 18].forEach((ex) => {
      ctx.fillStyle = '#aad8ff';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 9, -166);
      ctx.lineTo(ex + 2, -187);
      ctx.lineTo(ex + 10, -166);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // 5 Pastel Rainbow Vertical Bangs across forehead
    const bangCols = ['#ffd1da', '#fff3b2', '#cdf7d5', '#bce4ff', '#f4ccff'];
    bangCols.forEach((col, bi) => {
      ctx.fillStyle = col;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      const bx = -20 + bi * 10.5;
      ctx.beginPath();
      ctx.moveTo(bx - 5, -168);
      ctx.lineTo(bx, -150);
      ctx.lineTo(bx + 5, -168);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Rosy cheek blush
    ctx.fillStyle = 'rgba(255, 148, 184, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-6, -133, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(22, -133, 5.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mismatched iconic Nubelle eyes: Left Lavender Star Eye + Right Pink Spiral Eye!
    // Left eye (lavender + white star)
    ctx.fillStyle = '#a88cff';
    ctx.strokeStyle = '#5e3c6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, -142, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawStarIcon(ctx, -1, -142, 5.2, 2.3, '#ffffff', '#7a52a8');

    // Right eye (bright pink + spiral)
    ctx.fillStyle = '#f878d3';
    ctx.strokeStyle = '#5e3c6b';
    ctx.beginPath();
    ctx.arc(17, -142, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(17, -142, 3.6, 0, Math.PI * 1.5);
    ctx.stroke();

    // Cute :3 mouth with tiny fang
    ctx.strokeStyle = '#994f68';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -129);
    ctx.quadraticCurveTo(7.5, -125, 10, -129);
    ctx.quadraticCurveTo(12.5, -125, 16, -129);
    ctx.stroke();

    // Rainbow Halo Headband + Big Yellow 5-Point Star + Curly Cloud!
    drawPxRect(ctx, -31, -172, 64, 8, '#ffc1da', outline, 3);
    ctx.fillStyle = '#fff3ad';
    ctx.fillRect(-28, -170, 58, 2.5);
    ctx.fillStyle = '#b5e3ff';
    ctx.fillRect(-28, -167, 58, 2.2);
    // Yellow Star & Pink Ribbon on back side
    drawStarIcon(ctx, -26, -172, 13, 6, '#fff380', outline);
    // Fluffy Curly Cloud on front side
    drawShadedEllipse(ctx, 26, -173, 10, 7.5, '#ffffff', '#dceeff', '#ffffff', outline);
    drawShadedEllipse(ctx, 32, -170, 6.5, 5.5, '#ffffff', '#dceeff', '#ffffff', outline);
  } else if (character === 'perrito') {
    // Tall Jet-Black Roblox Chihuahua Fighter!
    const edgeHi = '#4b5166';
    drawPxRect(ctx, -25, -122, 50, 62, '#121318', edgeHi, 7);
    // Subtle blocky highlight bevel
    ctx.fillStyle = '#1e212b';
    ctx.fillRect(-19, -114, 18, 46);
    // Slate neck collar ring
    drawPxRect(ctx, -20, -126, 40, 8, '#1e212b', edgeHi, 3);

    // Tall Rounded Roblox Chihuahua Head
    drawPxRect(ctx, -27, -176, 56, 50, '#121318', edgeHi, 11);

    // Tall Pointed Chihuahua Ears (left & right with warm pinkish inner)
    [-16, 16].forEach((ex, ei) => {
      ctx.fillStyle = '#121318';
      ctx.strokeStyle = edgeHi;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex - 10, -171);
      ctx.lineTo(ex + (ei === 0 ? -6 : 9), -202);
      ctx.lineTo(ex + 10, -171);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8e4b62';
      ctx.beginPath();
      ctx.moveTo(ex - 5, -173);
      ctx.lineTo(ex + (ei === 0 ? -4 : 6), -193);
      ctx.lineTo(ex + 5, -173);
      ctx.closePath();
      ctx.fill();
    });

    // Chihuahua Photo-inspired Big Glossy Dark Eyes + White Specular + Button Nose + Pink Blep Tongue!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-2, -153, 7.2, 6.4, 0, 0, Math.PI * 2);
    ctx.ellipse(17, -153, 7.2, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2d1c12';
    ctx.beginPath();
    ctx.arc(0, -153, 4.8, 0, Math.PI * 2);
    ctx.arc(18, -153, 4.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09070c';
    ctx.beginPath();
    ctx.arc(0.5, -153, 2.8, 0, Math.PI * 2);
    ctx.arc(18.5, -153, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-1.4, -155, 1.7, 0, Math.PI * 2);
    ctx.arc(16.6, -155, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Glossy black Chihuahua snout/nose + iconic cute pink blep tongue!
    drawShadedEllipse(ctx, 10, -141, 7.5, 5, '#191b24', '#08080c', '#5e647d', '#09090d');
    drawPxRect(ctx, 6, -137, 9, 10, '#ff6e99', '#3b1525', 4);
  } else if (character === 'turnoman') {
    // Tall Sleek Black & Crimson Morphing Armor Hero!
    const redPhase = Math.sin(animTime * 4.5) > 0;
    const mainCol = redPhase ? '#e6162b' : '#101016';
    const trimCol = redPhase ? '#14141c' : '#ff1f36';
    const edgeCol = '#ff2b3f';

    // Energy belt + glowing crimson buckle
    drawPxRect(ctx, -23, -72, 46, 12, '#171821', edgeCol, 4);
    drawPxRect(ctx, -5, -71, 14, 10, '#ff263d', outline, 3);

    // Sculpted Armored Torso + Chest Plate
    drawPxRect(ctx, -25, -124, 50, 54, mainCol, edgeCol, 8);
    drawPxRect(ctx, -20, -120, 42, 24, trimCol, edgeCol, 5);

    // Iconic Glowing 'V' Chest Energy Emblem!
    ctx.fillStyle = '#ff3b4d';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -118);
    ctx.lineTo(2, -96);
    ctx.lineTo(18, -118);
    ctx.lineTo(10, -118);
    ctx.lineTo(2, -106);
    ctx.lineTo(-6, -118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored Shoulder Pauldrons
    drawShadedEllipse(ctx, -24, -116, 13, 10, trimCol, '#10080c', '#ff7082', edgeCol);
    drawShadedEllipse(ctx, 24, -116, 13, 10, trimCol, '#10080c', '#ff7082', edgeCol);

    // Tall Sleek Armored Helmet + Pointed Crest Fin + Glossy Crimson Visor
    drawShadedEllipse(ctx, 2, -150, 24, 25, mainCol, '#0a0a10', '#ff6b7a', edgeCol);
    // Pointed hero crest fin on crown
    ctx.fillStyle = '#ff1f38';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -172);
    ctx.lineTo(11, -187);
    ctx.lineTo(15, -177);
    ctx.lineTo(4, -166);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Full glowing red visor with cyan scan shine
    drawPxRect(ctx, -5, -157, 30, 13, '#ff162c', outline, 4);
    ctx.fillStyle = '#8ef6ff';
    ctx.fillRect(0, -154, 20, 4);
  } else if (character === 'robotina') {
    // Tall Retro Rosie Maid-Bot (Shiny GOLD or Metallic GRAY for CPU)
    const mainCol = isBotGray ? '#9aa1ac' : '#ffc83d';
    const shadeCol = isBotGray ? '#5c6470' : '#c88900';
    const hiCol = isBotGray ? '#e4ebf5' : '#fff4bd';
    const visorCol = isBotGray ? '#38e8ff' : '#7bf0ff';

    // Flared Retro Maid-Bot Skirt Dress
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-21, -120);
    ctx.lineTo(21, -120);
    ctx.lineTo(38, -42);
    ctx.lineTo(-38, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp White Maid Apron + Waist Belt + Front Bow
    ctx.fillStyle = '#f7f9fc';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -100);
    ctx.lineTo(18, -100);
    ctx.lineTo(25, -45);
    ctx.lineTo(-12, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White waist belt + cute bow
    drawPxRect(ctx, -21, -103, 42, 8, '#f7f9fc', outline, 3);
    drawShadedEllipse(ctx, 1, -99, 7, 5, '#f7f9fc', '#cfd7e3', '#ffffff', outline);
    drawShadedEllipse(ctx, 13, -99, 7, 5, '#f7f9fc', '#cfd7e3', '#ffffff', outline);

    // 3 Retro Cyan Chest Panel Buttons
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = visorCol;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-4 + i * 9, -112, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Segmented Accordion Neck
    drawPxRect(ctx, -8, -130, 16, 12, shadeCol, outline, 3);

    // Rounded TV-Dome Head
    drawShadedEllipse(ctx, 2, -153, 27, 23, mainCol, shadeCol, hiCol, outline);

    // Cute White Maid Frill Headband Cap + Rear Bun
    drawShadedEllipse(ctx, -24, -148, 9, 9, shadeCol, '#3b414a', hiCol, outline);
    ctx.fillStyle = '#f7f9fc';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-6, -174, 8, Math.PI, 0);
    ctx.arc(8, -174, 8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // Twin Ear-Cup Antennae
    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -162);
    ctx.lineTo(2, -188);
    ctx.stroke();
    ctx.fillStyle = visorCol;
    ctx.beginPath();
    ctx.arc(2, -189, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Recessed Dark Face Screen + Glowing Cyan Oval Eyes & Smile Bar
    drawPxRect(ctx, -4, -162, 30, 18, '#262b34', outline, 5);
    ctx.fillStyle = visorCol;
    ctx.beginPath();
    ctx.ellipse(5, -155, 3.8, 4.4, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -155, 3.8, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(5, -148, 12, 2.8);
  } else if (character === 'inara') {
    // Real girl Inara: dark wavy hair, warm smiling face, gingerbread-brown dress with
    // white lace trim, tiny gingerbread patch, peppermint red/white striped tulle skirt & bow!
    const darkHair = '#231614';
    const hairShine = '#4d3630';
    const dressBrown = '#9c5f2b';
    const dressDark = '#703e16';
    const skin = '#e8b691';
    const skinShade = '#cf966e';
    const pepperRed = '#e63950';
    const lace = '#fff8f2';

    // Long dark wavy back hair flowing behind shoulders
    drawShadedEllipse(ctx, -18, -126, 16, 30, darkHair, '#140c0b', hairShine, '#140c0b');
    drawShadedEllipse(ctx, 18, -126, 14, 28, darkHair, '#140c0b', hairShine, '#140c0b');

    // Fluffy red-and-white peppermint striped tulle petticoat under her dress
    drawShadedEllipse(ctx, 0, -68, 36, 18, lace, '#f0d8d8', '#ffffff', '#7a1f2c');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -68, 35, 17, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = pepperRed;
    for (let sx = -40; sx <= 40; sx += 11) {
      ctx.beginPath();
      ctx.moveTo(sx, -88);
      ctx.lineTo(sx + 5, -88);
      ctx.lineTo(sx - 4, -48);
      ctx.lineTo(sx - 9, -48);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Gingerbread-brown dress bodice & flared skirt with white ruffle lace trim
    drawShadedEllipse(ctx, 0, -92, 26, 29, dressBrown, dressDark, '#bd7a3e', '#42220b');
    drawPxRect(ctx, -25, -79, 50, 5, lace, '#d8c5b4', 2);
    // White lace collar around neckline
    drawPxRect(ctx, -16, -121, 32, 6, lace, '#d8c5b4', 3);
    // Tiny gingerbread-man embroidery patch on chest
    drawShadedEllipse(ctx, 5, -101, 4.2, 4.2, '#b86f33', '#7a4419', '#dfa066', '#42220b');
    drawShadedEllipse(ctx, 5, -94, 5, 5.2, '#b86f33', '#7a4419', '#dfa066', '#42220b');
    // 3 tiny white/pink icing flower buttons on bodice
    for (let bi = 0; bi < 3; bi++) {
      drawShadedEllipse(ctx, -7, -108 + bi * 8, 2.8, 2.8, lace, '#ff85a8', '#ffffff', '#7a1f2c');
    }

    // Sweet warm smiling girl face (real skin tone, rosy cheeks, dark eyes, happy smile)
    drawShadedEllipse(ctx, 2, -149, 25, 24, skin, skinShade, '#f7cfb0', '#5c3824');
    // Cute dark hair cap, side bangs & subtle highlight
    ctx.fillStyle = darkHair;
    ctx.beginPath();
    ctx.ellipse(0, -164, 27, 15, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(-18, -152, 9, 20, 0.15, 0, Math.PI * 2);
    ctx.ellipse(20, -152, 8, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Hair highlight shine
    ctx.fillStyle = hairShine;
    ctx.fillRect(-14, -172, 18, 3);
    // Red-and-white peppermint hair bow on top!
    drawShadedEllipse(ctx, -11, -177, 10, 6.5, pepperRed, '#9e192a', lace, '#5e0f1a');
    drawShadedEllipse(ctx, 9, -177, 10, 6.5, pepperRed, '#9e192a', lace, '#5e0f1a');
    drawShadedEllipse(ctx, -1, -177, 4.5, 4.5, lace, '#f0d2d6', '#ffffff', '#5e0f1a');

    // Rosy cheeks
    ctx.fillStyle = 'rgba(235, 110, 125, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-7, -144, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(17, -144, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive dark eyes with tiny white catchlights
    ctx.fillStyle = '#1b1110';
    ctx.beginPath();
    ctx.ellipse(-4, -150, 3.6, 4.4, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -150, 3.6, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -153, 2, 2);
    ctx.fillRect(12, -153, 2, 2);

    // Warm cheerful smile
    ctx.strokeStyle = '#6e2c26';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(4.5, -143, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (character === 'algodon') {
    // Fluffy White Westie/Maltese Terrier ("Algodón") with beige bandana & asymmetric ears!
    const furEdge = '#4e4742';
    // Plump fluffy white terrier torso + chest ruff
    drawShadedEllipse(ctx, 0, -90, 26, 32, '#ffffff', '#e6dfd6', '#ffffff', furEdge);
    drawShadedEllipse(ctx, 10, -96, 14, 15, '#fffdf9', '#e6dfd6', '#ffffff', furEdge);

    // Dark brown collar + Cream/Beige Triangle Bandana!
    drawPxRect(ctx, -18, -124, 38, 7, '#3b2e2a', '#1b1310', 3);
    ctx.fillStyle = '#dfd0bd';
    ctx.strokeStyle = '#6b5744';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -118);
    ctx.lineTo(22, -118);
    ctx.lineTo(9, -91);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold bandana collar tag
    ctx.fillStyle = '#f2c952';
    ctx.beginPath();
    ctx.arc(11, -116, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Scruffy round fluffy white head + cheek beard tufts
    drawShadedEllipse(ctx, 2, -146, 28, 24, '#ffffff', '#e6dfd6', '#ffffff', furEdge);
    drawShadedEllipse(ctx, -18, -138, 12, 10, '#ffffff', '#e6dfd6', '#ffffff', furEdge);
    drawShadedEllipse(ctx, 20, -138, 12, 10, '#ffffff', '#e6dfd6', '#ffffff', furEdge);
    // Cute scruffy chin beard tuft
    drawShadedEllipse(ctx, 14, -127, 10, 7, '#ffffff', '#e6dfd6', '#ffffff', furEdge);

    // Tall Upright Pointed Ear (viewer-side / back crown) + Soft Floppy Folded Ear!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = furEdge;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, -162);
    ctx.lineTo(-10, -196);
    ctx.lineTo(2, -164);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2c8ce';
    ctx.beginPath();
    ctx.moveTo(-14, -164);
    ctx.lineTo(-9, -187);
    ctx.lineTo(-2, -165);
    ctx.closePath();
    ctx.fill();

    // Cute Floppy Folded Right Ear bouncing with flutter!
    ctx.save();
    ctx.translate(18, -162);
    ctx.rotate(0.45 + Math.sin(animTime * 8) * 0.08);
    drawShadedEllipse(ctx, 8, 9, 8, 15, '#ffffff', '#dfd8ce', '#ffffff', furEdge);
    ctx.restore();

    // Crown hair lock tuft swaying cleanly
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = furEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -168);
    ctx.quadraticCurveTo(3 + Math.sin(animTime * 9) * 3, -182, 8, -168);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy Dark Button Eyes + Specular Catchlight
    ctx.fillStyle = '#120b09';
    ctx.beginPath();
    ctx.arc(4, -148, 5, 0, Math.PI * 2);
    ctx.arc(21, -148, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(2.5, -150, 1.7, 0, Math.PI * 2);
    ctx.arc(19.5, -150, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Large Shiny Black Terrier Nose
    drawShadedEllipse(ctx, 16, -138, 6.2, 4.5, '#101116', '#050507', '#7b8091', '#09090d');
  } else {
    // Alfa-5 — Tall Iconic Saucer-Disc Sentinel Droid!
    const mainCol = isBotGray ? '#9aa1ac' : '#ffc83d';
    const shadeCol = isBotGray ? '#5c6470' : '#c88900';
    const hiCol = isBotGray ? '#e4ebf5' : '#ffe485';
    const visorCol = isBotGray ? '#38e8ff' : '#7bf0ff';
    const badgeCol = isBotGray ? '#d0d5dd' : '#ff3b5c';

    // Pelvis armor + Armored Torso
    drawPxRect(ctx, -20, -72, 40, 16, '#3b414a', outline, 4);
    drawPxRect(ctx, -24, -124, 48, 54, mainCol, outline, 8);

    // Iconic Diamond Lightning-Bolt Chest Badge
    ctx.save();
    ctx.translate(4, -100);
    ctx.rotate(Math.PI / 4);
    drawPxRect(ctx, -11, -11, 22, 22, badgeCol, '#3b414a', 2);
    ctx.restore();
    ctx.fillStyle = hiCol;
    ctx.beginPath();
    ctx.moveTo(6, -110);
    ctx.lineTo(0, -99);
    ctx.lineTo(5, -99);
    ctx.lineTo(2, -89);
    ctx.lineTo(10, -101);
    ctx.lineTo(5, -101);
    ctx.closePath();
    ctx.fill();

    // Iconic Triangular Armored Shoulder Pads!
    [-1, 1].forEach((side) => {
      ctx.fillStyle = hiCol;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 16, -126);
      ctx.lineTo(side * 42, -134);
      ctx.lineTo(side * 24, -112);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Ribbed Neck Column
    drawPxRect(ctx, -9, -135, 18, 13, '#3b414a', outline, 3);

    // Wide Saucer-Disc UFO Helmet + Rim Band + Top Cyan Sensor Dome!
    drawShadedEllipse(ctx, 2, -153, 38, 16, mainCol, shadeCol, hiCol, outline);
    drawShadedEllipse(ctx, 2, -162, 22, 11, mainCol, shadeCol, hiCol, outline);
    // Top cyan sensor fin
    ctx.fillStyle = visorCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2, -174, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Recessed Dark Visor Frame + Glowing Cyclops Visor Bar!
    drawPxRect(ctx, -10, -158, 38, 10, '#2a303a', outline, 3);
    ctx.fillStyle = visorCol;
    ctx.fillRect(-4, -155, 27, 4.5);
  }

  // === 5. FRONT ARM ===
  ctx.save();
  ctx.translate(10, -106);
  ctx.rotate(frontArmAng);
  if (character === 'nubelle') {
    // Oversized pastel pink sleeve + skin cuff hand
    drawPxRect(ctx, -6, -9, 38 + frontArmExt, 20, lp.armFront, outline, 7);
    drawShadedEllipse(
      ctx,
      34 + frontArmExt,
      0,
      11,
      10,
      lp.handFront,
      '#e5b8c8',
      '#ffffff',
      outline
    );
  } else {
    drawPxRect(ctx, -6, -9, 38 + frontArmExt, 18, lp.armFront, outline, 6);
    drawShadedEllipse(
      ctx,
      34 + frontArmExt,
      0,
      13,
      11,
      lp.handFront,
      outline,
      '#ffffff',
      outline
    );
  }
  ctx.restore();

  // === 6. DYNAMIC 32-BIT ATTACK SMEARS (Varied per move!) ===
  if (smearColor && smearType) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    if (smearType === 'short') {
      ctx.fillStyle = smearColor;
      ctx.beginPath();
      ctx.ellipse(68, -104, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(76, -104, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (smearType === 'long') {
      // Long streaking comet punch smear!
      const lg = ctx.createLinearGradient(28, -104, 140, -104);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.4, smearColor);
      lg.addColorStop(1, '#ffffff');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(28, -118);
      ctx.lineTo(142, -104);
      ctx.lineTo(28, -90);
      ctx.closePath();
      ctx.fill();
    } else if (smearType === 'kick') {
      // High crescent kick arc
      ctx.strokeStyle = smearColor;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(24, -76, 78, -0.85, 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (smearType === 'spin') {
      // Whirlwind 360 tornado spin rings!
      ctx.strokeStyle = smearColor;
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(26, -86, 84, 24, -0.14, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(26, -98, 76, 18, 0.14, 0, Math.PI * 1.45);
      ctx.stroke();
    } else if (smearType === 'grab') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(68 + i * 10, -104, 18 + i * 6, -0.7, 0.7);
        ctx.stroke();
      }
    } else if (smearType === 'blast') {
      const bg = ctx.createRadialGradient(68, -104, 5, 68, -104, 42);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.5, smearColor);
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(68, -104, 42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // === 7. IN-HAND GROWING ULTRA POWER CHARGE EFFECT ===
  if (pose === 'ultra_charge') {
    const cp = Math.max(0.05, Math.min(1, chargeProgress));
    const handOrbX = 62 + cp * 26;
    const handOrbY = -114 - cp * 12;
    const growR = 24 + cp * 108;

    // Intense light flare right in the fighter's cupped hands!
    const hg = ctx.createRadialGradient(handOrbX, handOrbY, 4, handOrbX, handOrbY, growR * 1.65);
    hg.addColorStop(0, '#ffffff');
    hg.addColorStop(0.38, meta.ultraColor + 'ee');
    hg.addColorStop(0.75, meta.auraColor + '66');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(handOrbX, handOrbY, growR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Expanding shock rings converging & pulsing around the growing hand sphere
    ctx.save();
    ctx.strokeStyle = '#fff59e';
    ctx.lineWidth = 3.5;
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const pulse = ((animTime * 3.4 + rIdx * 0.33) % 1);
      ctx.globalAlpha = (1 - pulse) * 0.85;
      ctx.beginPath();
      ctx.arc(handOrbX, handOrbY, growR * (0.65 + pulse * 1.15), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    drawEnergyOrb32(ctx, character, handOrbX, handOrbY, growR, animTime * 1.4, 1, true);
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draws the character's signature SPHERICAL ENERGY ORB projectile with rich
 * rotating particles, inner core details, and MASSIVE dramatic Ultra visuals!
 */
export function drawEnergyOrb32(
  ctx: CanvasRenderingContext2D,
  character: CharacterId,
  x: number,
  y: number,
  radius: number,
  time: number,
  facing: 1 | -1,
  isUltra: boolean
) {
  const meta = FIGHTER_META[character];
  ctx.save();
  ctx.translate(x, y);

  // Massive Blazing Comet Wake behind Ultra blasts!
  if (isUltra) {
    ctx.save();
    ctx.scale(facing, 1);
    const wakeLen = radius * 3.4;
    const wg = ctx.createLinearGradient(-wakeLen, 0, radius * 0.4, 0);
    wg.addColorStop(0, 'rgba(255,255,255,0)');
    wg.addColorStop(0.45, meta.auraColor + '88');
    wg.addColorStop(0.8, meta.ultraColor + 'dd');
    wg.addColorStop(1, '#ffffff');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-wakeLen, -radius * 0.4);
    ctx.quadraticCurveTo(-wakeLen * 0.35, -radius * 1.1, radius * 0.3, -radius * 0.92);
    ctx.lineTo(radius * 0.3, radius * 0.92);
    ctx.quadraticCurveTo(-wakeLen * 0.35, radius * 1.1, -wakeLen, radius * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Outer Halo Glow
  const haloR = radius * (isUltra ? 2.45 : 1.6);
  const halo = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, haloR);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.35, (isUltra ? meta.ultraColor : meta.auraColor) + 'dd');
  halo.addColorStop(0.7, meta.primaryColor + '66');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  if (isUltra) {
    // Rotating hyper-energy triple vortex rings
    ctx.save();
    ctx.strokeStyle = '#fff59e';
    ctx.lineWidth = 5;
    ctx.rotate(time * 9);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.7, radius * 0.52, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = meta.ultraColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.85, radius * 0.55, -0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.45, radius * 0.42, 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 8 Jagged electric lightning arcs crackling around the Ultra sphere!
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 3.5;
    for (let b = 0; b < 8; b++) {
      const a = time * 16 + b * (Math.PI * 0.25);
      ctx.beginPath();
      const r0 = radius * 0.72;
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(
        Math.cos(a + 0.32) * radius * 1.38,
        Math.sin(a + 0.32) * radius * 1.38
      );
      ctx.lineTo(
        Math.cos(a - 0.12) * radius * 1.95,
        Math.sin(a - 0.12) * radius * 1.95
      );
      ctx.stroke();
    }
  }

  // Orbiting mini-particles
  const orbCount = isUltra ? 14 : 6;
  for (let i = 0; i < orbCount; i++) {
    const a = time * (isUltra ? 11 : 6.5) + (i / orbCount) * Math.PI * 2;
    const dist = radius * (1.14 + (i % 3) * 0.22);
    const ox = Math.cos(a) * dist;
    const oy = Math.sin(a) * dist * 0.84;
    ctx.fillStyle = i % 2 === 0 ? '#fff5a6' : meta.accentColor;
    ctx.beginPath();
    ctx.arc(ox, oy, isUltra ? 7.5 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Signature inner energy sphere icon!
  ctx.save();
  ctx.scale(facing, 1);

  if (character === 'nubelle') {
    // Glowing Juicy Rainbow-Tomato Sphere ("un tomate")!
    drawShadedEllipse(
      ctx,
      0,
      0,
      radius * 0.92,
      radius * 0.84,
      isUltra ? '#ff1f5e' : '#f0293e',
      '#8f061d',
      '#ff9cb0',
      '#240712'
    );
    ctx.fillStyle = '#38d968';
    ctx.strokeStyle = '#0e3d1c';
    ctx.lineWidth = 2.4;
    for (let l = -1; l <= 1; l++) {
      ctx.beginPath();
      ctx.ellipse(l * radius * 0.26, -radius * 0.72, radius * 0.22, radius * 0.12, l * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = isUltra ? '#ffe64d' : '#ff9ee0';
    ctx.lineWidth = isUltra ? 5 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.56, -1.2, 1.2);
    ctx.stroke();
    if (isUltra) {
      // Orbiting tomato swarm!
      for (let m = 0; m < 5; m++) {
        const ma = time * 8.5 + (m * Math.PI * 2) / 5;
        drawShadedEllipse(
          ctx,
          Math.cos(ma) * radius * 1.38,
          Math.sin(ma) * radius * 1.12,
          16,
          14,
          '#ff2e4d',
          '#87051a',
          '#ffc2cc',
          '#240712'
        );
      }
    }
  } else if (character === 'perrito') {
    // Fierce Puppy Spirit Energy Sphere ("un perrito")!
    drawShadedEllipse(
      ctx,
      0,
      0,
      radius * 0.92,
      radius * 0.92,
      '#1a1524',
      '#09070f',
      '#ff4768',
      '#ff2952'
    );
    [-radius * 0.45, radius * 0.45].forEach((ex, ei) => {
      ctx.fillStyle = '#14151c';
      ctx.strokeStyle = '#ff2952';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex - 11, -radius * 0.42);
      ctx.lineTo(ex + (ei === 0 ? -10 : 10), -radius * 1.1);
      ctx.lineTo(ex + 11, -radius * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, -radius * 0.1, radius * 0.15, 0, Math.PI * 2);
    ctx.arc(radius * 0.25, -radius * 0.1, radius * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5c8a';
    ctx.beginPath();
    ctx.roundRect(-radius * 0.12, radius * 0.2, radius * 0.24, radius * 0.28, 4);
    ctx.fill();
    if (isUltra) {
      // Blazing ghostly pack spirits orbiting!
      for (let m = 0; m < 4; m++) {
        const ma = time * 7.5 + (m * Math.PI) / 2;
        drawShadedEllipse(
          ctx,
          Math.cos(ma) * radius * 1.4,
          Math.sin(ma) * radius * 1.08,
          14,
          14,
          '#20142e',
          '#0a0612',
          '#ff385c',
          '#ff2952'
        );
      }
    }
  } else if (character === 'turnoman') {
    // Holographic Zordon Energy Sphere ("un zordon")!
    const zg = ctx.createRadialGradient(0, -radius * 0.1, 2, 0, 0, radius);
    zg.addColorStop(0, '#e0ffff');
    zg.addColorStop(0.55, '#29d8ff');
    zg.addColorStop(1, '#0d4e8a');
    ctx.fillStyle = zg;
    ctx.strokeStyle = isUltra ? '#ffe04d' : '#a6f8ff';
    ctx.lineWidth = isUltra ? 4.5 : 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.05, radius * 0.36, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#093c70';
    ctx.fillRect(-radius * 0.22, -radius * 0.14, radius * 0.16, radius * 0.09);
    ctx.fillRect(radius * 0.06, -radius * 0.14, radius * 0.16, radius * 0.09);
    ctx.fillStyle = 'rgba(0, 255, 255, 0.34)';
    for (let sy = -radius * 0.7; sy < radius * 0.7; sy += 6) {
      ctx.fillRect(-radius * 0.72, sy + ((time * 24) % 6), radius * 1.44, 2);
    }
  } else if (character === 'inara') {
    // Sweet frosted gingerbread cookie energy orb!
    drawShadedEllipse(
      ctx,
      0,
      0,
      radius * 0.94,
      radius * 0.9,
      '#d98b47',
      '#9b5620',
      '#ffdfb8',
      '#5c2c0e'
    );
    drawShadedEllipse(
      ctx,
      0,
      0,
      radius * 0.56,
      radius * 0.52,
      '#fff4e6',
      '#ff9ebc',
      '#ffffff',
      '#b84c72'
    );
  } else if (character === 'algodon') {
    // Fluffy Cotton Cloud-Puppy Energy Sphere!
    drawShadedEllipse(
      ctx,
      0,
      0,
      radius * 0.94,
      radius * 0.9,
      '#fffdf9',
      '#dfd0bd',
      '#ffffff',
      '#8a6b48'
    );
    for (let p = 0; p < 6; p++) {
      const pa = time * 5 + (p * Math.PI) / 3;
      drawShadedEllipse(
        ctx,
        Math.cos(pa) * radius * 0.52,
        Math.sin(pa) * radius * 0.48,
        radius * 0.34,
        radius * 0.3,
        '#ffffff',
        '#e8dfd3',
        '#ffffff',
        '#8a6b48'
      );
    }
    ctx.fillStyle = '#120b09';
    ctx.beginPath();
    ctx.arc(-radius * 0.2, -radius * 0.1, radius * 0.11, 0, Math.PI * 2);
    ctx.arc(radius * 0.2, -radius * 0.1, radius * 0.11, 0, Math.PI * 2);
    ctx.fill();
    drawShadedEllipse(ctx, 0, radius * 0.12, radius * 0.18, radius * 0.12, '#101116', '#050507', '#7b8091', '#09090d');
  } else {
    // Flying Saucer UFO Energy Sphere ("un platillo volador") for Robotina & Alfa-5!
    const domeCol = character === 'robotina' ? '#ffe066' : '#63f5ff';
    ctx.fillStyle = isUltra ? 'rgba(255, 224, 92, 0.32)' : 'rgba(75, 240, 255, 0.25)';
    ctx.strokeStyle = isUltra ? '#ffae00' : '#4bf0ff';
    ctx.lineWidth = isUltra ? 4.2 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a8f8ff';
    ctx.strokeStyle = '#152033';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.08, radius * 0.38, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawShadedEllipse(
      ctx,
      0,
      radius * 0.04,
      radius * 0.78,
      radius * 0.26,
      domeCol,
      '#6b5314',
      '#ffffff',
      '#152033'
    );
    const rimCols = ['#ff3b6b', '#52ff9b', '#ffe04d', '#5ec8ff'];
    for (let i = -2; i <= 2; i++) {
      const idx = (i + 2 + Math.floor(time * 12)) % rimCols.length;
      ctx.fillStyle = rimCols[idx];
      ctx.beginPath();
      ctx.arc(i * radius * 0.25, radius * 0.08, isUltra ? 6 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isUltra) {
      // Giant Mothership Tractor Beam Cone!
      ctx.fillStyle = 'rgba(100, 255, 220, 0.42)';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.34, radius * 0.24);
      ctx.lineTo(radius * 0.34, radius * 0.24);
      ctx.lineTo(radius * 0.85, radius * 1.35);
      ctx.lineTo(-radius * 0.85, radius * 1.35);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
  ctx.restore();
}
