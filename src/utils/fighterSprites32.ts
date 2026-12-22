import type { CharacterId } from '../three/buildBlackDogModel';

export type FighterPose =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'crouch'
  | 'block'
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
    ultraName: 'SUPER TOMATE CÓSMICO',
    primaryColor: '#ff7eb6',
    secondaryColor: '#fff5fa',
    accentColor: '#ffe04d',
    auraColor: '#ff66b2',
    ultraColor: '#ff3b7a',
  },
  perrito: {
    id: 'perrito',
    name: 'Perrito',
    energyName: 'Perrito Espíritu',
    ultraName: 'JAURÍA DEL INFRAMUNDO',
    primaryColor: '#232433',
    secondaryColor: '#3f445a',
    accentColor: '#ff2b4a',
    auraColor: '#ff2952',
    ultraColor: '#ff1233',
  },
  turnoman: {
    id: 'turnoman',
    name: 'Turno Man',
    energyName: 'Energía Zordon',
    ultraName: 'PODER MORFÓSIS ZORDON',
    primaryColor: '#d9192b',
    secondaryColor: '#1a151c',
    accentColor: '#29f0ff',
    auraColor: '#ff2940',
    ultraColor: '#00f0ff',
  },
  robotina: {
    id: 'robotina',
    name: 'Robotina',
    energyName: 'Platillo Volador',
    ultraName: 'INVASIÓN PLATILLO DORADO',
    primaryColor: '#f5b82e',
    secondaryColor: '#ffe994',
    accentColor: '#4bf0ff',
    auraColor: '#ffcc33',
    ultraColor: '#ffaa00',
  },
  alfa5: {
    id: 'alfa5',
    name: 'Alfa-5',
    energyName: 'Platillo Plasma',
    ultraName: 'TORMENTA CÓSMICA ALFA',
    primaryColor: '#e6b12c',
    secondaryColor: '#7a8799',
    accentColor: '#3bf4ff',
    auraColor: '#38e8ff',
    ultraColor: '#ffe047',
  },
};

export const FIGHTER_ROSTER: CharacterId[] = [
  'nubelle',
  'perrito',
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
  r = 2
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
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

  // Cel shade bottom-right shadow
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.25, cy + ry * 0.35, rx * 1.05, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Core base reclaim
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.14, cy - ry * 0.14, rx * 0.85, ry * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  // 32-bit glossy rim highlight top-left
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
  ctx.lineWidth = 1.8;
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

/**
 * Draws a rich, articulated 32-bit Street-Fighter-style character sprite facing RIGHT.
 * Origin `(0, 0)` is the ground center right between the character's feet.
 */
export function drawFighterSprite32(
  ctx: CanvasRenderingContext2D,
  character: CharacterId,
  pose: FighterPose,
  poseTime: number,
  animTime: number,
  facing: 1 | -1,
  isBotGray = false,
  flashWhite = false,
  ultraActive = false
) {
  const meta = FIGHTER_META[character];
  ctx.save();
  ctx.scale(facing, 1);

  // Subtle breathing, recoil, crouch, lean & anime poses
  const breath = Math.sin(animTime * 5.2) * 2.5;
  const walkSwing = pose === 'walk' ? Math.sin(animTime * 15) : 0;
  let bodyX = 0;
  let bodyY = breath;
  let bodyRot = 0;
  let squashX = 1;
  let squashY = 1;

  let frontArmAng = 0.28 + Math.sin(animTime * 5) * 0.08;
  let backArmAng = -0.35;
  let frontArmExt = 0;
  let backArmExt = 0;
  let frontLegX = 14 + walkSwing * 16;
  let backLegX = -14 - walkSwing * 16;
  let frontLegLift = pose === 'walk' ? Math.max(0, -walkSwing) * 10 : 0;
  let backLegLift = pose === 'walk' ? Math.max(0, walkSwing) * 10 : 0;
  let smearColor: string | null = null;
  let smearType: 'jab' | 'hook' | 'upper' | 'grab' | 'blast' | null = null;

  switch (pose) {
    case 'crouch':
      bodyY = 22;
      squashX = 1.1;
      squashY = 0.8;
      frontLegX = 18;
      backLegX = -18;
      break;
    case 'block':
      bodyX = -4;
      bodyRot = -0.1;
      frontArmAng = -1.2;
      backArmAng = -1.0;
      break;
    case 'jump':
      bodyY = -8;
      squashX = 0.94;
      squashY = 1.07;
      frontLegX = 16;
      frontLegLift = 16;
      backLegX = -12;
      backLegLift = 8;
      frontArmAng = -0.9;
      backArmAng = -1.2;
      break;
    case 'jab1':
      bodyX = 14;
      bodyRot = 0.14;
      frontArmAng = 0.02;
      frontArmExt = 34;
      backArmAng = -0.7;
      smearColor = meta.accentColor;
      smearType = 'jab';
      break;
    case 'hook2':
      bodyX = 18;
      bodyRot = 0.2;
      backArmAng = -0.05;
      backArmExt = 42;
      frontArmAng = -0.8;
      frontLegX = 24;
      smearColor = meta.primaryColor;
      smearType = 'hook';
      break;
    case 'finisher3':
      bodyX = 20;
      bodyY = -12;
      bodyRot = -0.18;
      frontArmAng = -1.32;
      frontArmExt = 44;
      frontLegX = 22;
      frontLegLift = 18;
      smearColor = '#fff088';
      smearType = 'upper';
      break;
    case 'grab':
      bodyX = 22;
      bodyRot = 0.24;
      frontArmAng = -0.12;
      frontArmExt = 38;
      backArmAng = -0.25;
      backArmExt = 30;
      smearColor = '#ffffff';
      smearType = 'grab';
      break;
    case 'throw':
      bodyX = 8;
      bodyY = -6;
      bodyRot = -0.34;
      frontArmAng = -2.15;
      frontArmExt = 28;
      backArmAng = -1.8;
      backArmExt = 22;
      smearColor = meta.ultraColor;
      smearType = 'upper';
      break;
    case 'energy':
      bodyX = 10;
      bodyRot = 0.14;
      frontArmAng = -0.02;
      frontArmExt = 28;
      backArmAng = 0.08;
      backArmExt = 24;
      smearColor = meta.auraColor;
      smearType = 'blast';
      break;
    case 'ultra_charge':
      bodyY = -6 + Math.sin(animTime * 45) * 3;
      squashX = 1.06;
      squashY = 0.96;
      frontArmAng = -1.45;
      backArmAng = -1.65;
      break;
    case 'hurt':
      bodyX = -14;
      bodyRot = -0.26;
      frontArmAng = -0.9;
      backArmAng = -0.6;
      break;
    case 'knockdown':
      bodyY = -20;
      bodyRot = -1.42;
      break;
    case 'victory':
      bodyY = -Math.abs(Math.sin(animTime * 6.5)) * 12;
      frontArmAng = -2.3;
      backArmAng = -2.1;
      break;
    default:
      break;
  }

  // Ultra / Power-up Aura Ring behind character
  if (ultraActive || pose === 'ultra_charge') {
    const auraPulse = 1 + Math.sin(animTime * 28) * 0.14;
    const ag = ctx.createRadialGradient(bodyX, -58 + bodyY, 8, bodyX, -58 + bodyY, 92 * auraPulse);
    ag.addColorStop(0, '#ffffffcc');
    ag.addColorStop(0.35, meta.ultraColor + 'bb');
    ag.addColorStop(0.75, meta.auraColor + '44');
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(bodyX, -58 + bodyY, 74 * auraPulse, 96 * auraPulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical anime power flames licking upward
    ctx.strokeStyle = '#fff399';
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      const fx = bodyX + i * 16 + Math.sin(animTime * 24 + i) * 5;
      const fh = 68 + ((i * 23 + Math.floor(animTime * 25) * 17) % 58);
      ctx.beginPath();
      ctx.moveTo(fx, 0);
      ctx.quadraticCurveTo(fx + Math.sin(animTime * 20 + i) * 12, -fh * 0.5, fx, -fh);
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(bodyX, bodyY);
  ctx.rotate(bodyRot);
  ctx.scale(squashX, squashY);

  // Palette per character (supporting metallic gray bot tint for Robotina/Alfa-5!)
  const outline = '#120918';

  const drawLimbPalette = () => {
    if (character === 'nubelle') {
      return {
        limb: '#ffe3f1',
        limbShade: '#e5aac8',
        glove: '#ff529a',
        boot: '#c94382',
      };
    }
    if (character === 'perrito') {
      return {
        limb: '#242533',
        limbShade: '#11121a',
        glove: '#e61e3e',
        boot: '#171824',
      };
    }
    if (character === 'turnoman') {
      const shift = 0.5 + 0.5 * Math.sin(animTime * 4.5);
      return {
        limb: shift > 0.5 ? '#c81427' : '#1d1b24',
        limbShade: '#110d14',
        glove: '#f5f7ff',
        boot: '#ff293e',
      };
    }
    if (character === 'robotina') {
      return isBotGray
        ? { limb: '#9aa4b2', limbShade: '#5d6572', glove: '#d5dde8', boot: '#4a525e' }
        : { limb: '#f0b62b', limbShade: '#a36b00', glove: '#fff4c4', boot: '#9e6800' };
    }
    return isBotGray
      ? { limb: '#8e98a6', limbShade: '#525b68', glove: '#38e8ff', boot: '#404854' }
      : { limb: '#e3a522', limbShade: '#915c00', glove: '#4bf0ff', boot: '#8a5900' };
  };
  const lp = drawLimbPalette();

  // Flowing Cape / Tail / Scarf behind body
  const flutter = Math.sin(animTime * 11) * 8;
  if (character === 'nubelle') {
    // Rainbow flowing fighting scarf!
    const bands = ['#ff5e99', '#ffad42', '#ffe659', '#6ee892', '#5ec8ff', '#b983ff'];
    bands.forEach((col, bi) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-6, -70 + bi * 2.5);
      ctx.quadraticCurveTo(-34, -76 + bi * 4 + flutter * 0.6, -54, -56 + bi * 4.5 + flutter);
      ctx.stroke();
    });
  } else if (character === 'turnoman') {
    // Heroic crimson battle cape
    ctx.fillStyle = '#c41226';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-10, -76);
    ctx.quadraticCurveTo(-38, -56 + flutter * 0.5, -52, -14 + flutter);
    ctx.lineTo(-22, -22 + flutter * 0.4);
    ctx.lineTo(-8, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (character === 'perrito') {
    // Fierce wagging black tail
    ctx.strokeStyle = '#1d1e2b';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -38);
    ctx.quadraticCurveTo(-40, -54 + flutter, -34, -72 + flutter * 0.6);
    ctx.stroke();
  }

  // Back Arm
  ctx.save();
  ctx.translate(-8, -62);
  ctx.rotate(backArmAng);
  drawPxRect(ctx, -6, -8, 30 + backArmExt, 16, lp.limbShade, outline, 6);
  drawShadedEllipse(ctx, 26 + backArmExt, 0, 11, 10, lp.glove, lp.limbShade, '#ffffff', outline);
  ctx.restore();

  // Back Leg
  drawPxRect(ctx, backLegX - 10, -34 - backLegLift, 20, 32, lp.limbShade, outline, 6);
  drawPxRect(ctx, backLegX - 11, -10 - backLegLift, 27, 13, lp.boot, outline, 5);

  // Front Leg
  drawPxRect(ctx, frontLegX - 10, -34 - frontLegLift, 20, 32, lp.limb, outline, 6);
  drawPxRect(ctx, frontLegX - 11, -10 - frontLegLift, 29, 13, lp.boot, outline, 5);
  // Boot sheen highlight
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(frontLegX - 4, -8 - frontLegLift, 14, 3);

  // === TORSO & HEAD (Detailed 32-bit character-specific artwork) ===
  if (character === 'nubelle') {
    // Fluffy pastel cloud-sheep body with rainbow rim & golden star belt
    drawShadedEllipse(ctx, -18, -56, 17, 19, '#ffe3f1', '#e8a2c4', '#ffffff', outline);
    drawShadedEllipse(ctx, 18, -56, 17, 19, '#e0f4ff', '#9ecbed', '#ffffff', outline);
    drawShadedEllipse(ctx, 0, -54, 28, 27, '#fff7fb', '#f2cbe0', '#ffffff', outline);
    // Pastel rainbow chest sash & golden star emblem
    drawPxRect(ctx, -20, -48, 40, 10, '#ff77b7', outline, 3);
    drawStarIcon(ctx, 4, -43, 10, 4.5, '#ffe04d', outline);

    // Cute puffy cloud head with pastel curls
    drawShadedEllipse(ctx, -20, -100, 14, 14, '#ffe5f2', '#e8b0cc', '#ffffff', outline);
    drawShadedEllipse(ctx, 20, -100, 14, 14, '#e5f7ff', '#9ad2f2', '#ffffff', outline);
    drawShadedEllipse(ctx, 0, -108, 19, 14, '#fff8fc', '#f0d0e4', '#ffffff', outline);
    drawShadedEllipse(ctx, 2, -92, 24, 21, '#fff3f8', '#f2c8dd', '#ffffff', outline);
    // Rosy fighter cheeks & determined eyes
    ctx.fillStyle = 'rgba(255, 105, 165, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-6, -86, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(17, -86, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#24152e';
    ctx.beginPath();
    ctx.ellipse(-2, -93, 4.2, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -93, 4.2, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-3.2, -95, 1.8, 0, Math.PI * 2);
    ctx.arc(12.8, -95, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Determined brows + fighting headband
    drawPxRect(ctx, -22, -105, 48, 8, '#ff4d94', outline, 3);
    ctx.fillStyle = '#ffe04d';
    ctx.fillRect(-10, -103, 24, 3);
  } else if (character === 'perrito') {
    // Sleek black Roblox-style Chihuahua fighter
    drawPxRect(ctx, -24, -76, 48, 46, '#1c1d29', outline, 7);
    ctx.fillStyle = '#32364a';
    ctx.fillRect(-18, -70, 18, 34);
    // Spiked crimson fighting collar
    drawPxRect(ctx, -25, -78, 50, 9, '#cf1938', outline, 2);
    for (let s = -16; s <= 16; s += 11) {
      ctx.fillStyle = '#e8ecf5';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(s - 3, -76);
      ctx.lineTo(s, -85);
      ctx.lineTo(s + 3, -76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Boxy glossy Chihuahua head
    drawPxRect(ctx, -23, -118, 48, 42, '#1f202e', outline, 8);
    // Pointed ears
    [-16, 12].forEach((ex, ei) => {
      ctx.fillStyle = '#1c1d29';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex - 9, -114);
      ctx.lineTo(ex + (ei === 0 ? -4 : 8), -140);
      ctx.lineTo(ex + 9, -114);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8c445c';
      ctx.beginPath();
      ctx.moveTo(ex - 4, -116);
      ctx.lineTo(ex + (ei === 0 ? -3 : 6), -131);
      ctx.lineTo(ex + 4, -116);
      ctx.closePath();
      ctx.fill();
    });
    // Fierce glowing Chihuahua eyes + snout + iconic little blep tongue!
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-2, -99, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.ellipse(15, -99, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d0814';
    ctx.beginPath();
    ctx.arc(0, -99, 3.2, 0, Math.PI * 2);
    ctx.arc(17, -99, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Slanted intense brows
    ctx.strokeStyle = '#ff2947';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, -106);
    ctx.lineTo(3, -103);
    ctx.moveTo(22, -106);
    ctx.lineTo(10, -103);
    ctx.stroke();
    // Nose & little blep tongue
    drawShadedEllipse(ctx, 8, -90, 6, 4, '#0c0c12', '#000', '#4d5166', outline);
    drawPxRect(ctx, 5, -86, 7, 8, '#ff5c8a', outline, 3);
  } else if (character === 'turnoman') {
    // Sleek black & crimson ranger/armor fighter (continuous subtle shift!)
    const redBody = Math.sin(animTime * 4.5) > 0;
    const mainCol = redBody ? '#d41629' : '#1b1a24';
    const trimCol = redBody ? '#1d1a24' : '#e61e34';

    drawPxRect(ctx, -23, -78, 46, 48, mainCol, outline, 8);
    // Iconic White/Gold 'V' chest emblem
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -72);
    ctx.lineTo(0, -48);
    ctx.lineTo(16, -72);
    ctx.lineTo(9, -72);
    ctx.lineTo(0, -58);
    ctx.lineTo(-9, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shoulder pads
    drawShadedEllipse(ctx, -22, -72, 12, 10, trimCol, '#12080c', '#ff7082', outline);
    drawShadedEllipse(ctx, 22, -72, 12, 10, trimCol, '#12080c', '#ff7082', outline);

    // Sleek armored helmet + glowing red/cyan visor
    drawShadedEllipse(ctx, 2, -98, 22, 23, mainCol, '#0d0a12', '#ff6b7a', outline);
    drawPxRect(ctx, -6, -104, 30, 11, '#ff1f38', outline, 4);
    ctx.fillStyle = '#8ef6ff';
    ctx.fillRect(-1, -101, 20, 4);
    // Helmet fin
    ctx.fillStyle = trimCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -118);
    ctx.lineTo(10, -124);
    ctx.lineTo(4, -108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (character === 'robotina') {
    const mainCol = isBotGray ? '#98a2b0' : '#ffcb3d';
    const shadeCol = isBotGray ? '#58616e' : '#bf8000';
    const hiCol = isBotGray ? '#e4ebf5' : '#fff5bd';

    // Retro maid-bot skirt + crisp white apron
    ctx.fillStyle = mainCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-18, -74);
    ctx.lineTo(18, -74);
    ctx.lineTo(29, -32);
    ctx.lineTo(-29, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Apron
    ctx.fillStyle = '#f8fbff';
    ctx.beginPath();
    ctx.moveTo(-9, -70);
    ctx.lineTo(14, -70);
    ctx.lineTo(19, -36);
    ctx.lineTo(-10, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing chest core star/heart
    drawStarIcon(ctx, 4, -56, 8, 4, isBotGray ? '#38e8ff' : '#ff2e58', outline);

    // Glossy domed helmet head
    drawShadedEllipse(ctx, 2, -96, 23, 21, mainCol, shadeCol, hiCol, outline);
    // Cute maid frill crown
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4, -117, 7, Math.PI, 0);
    ctx.arc(6, -117, 7, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    // Dark visor + bright cyan digital eyes
    drawPxRect(ctx, -4, -102, 26, 13, '#1e2633', outline, 4);
    ctx.fillStyle = '#52f4ff';
    ctx.beginPath();
    ctx.arc(4, -95, 3.6, 0, Math.PI * 2);
    ctx.arc(15, -95, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Alfa-5 — iconic retro disc-head sentinel bot!
    const mainCol = isBotGray ? '#8c96a6' : '#e6a81c';
    const shadeCol = isBotGray ? '#4e5663' : '#9c6600';
    const hiCol = isBotGray ? '#dae2ed' : '#fff0ab';

    // Armored sentinel torso + lightning bolt emblem
    drawPxRect(ctx, -21, -76, 42, 46, mainCol, outline, 8);
    drawPxRect(ctx, -25, -78, 50, 10, '#2a3342', outline, 4);
    ctx.fillStyle = '#3ef0ff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -67);
    ctx.lineTo(-4, -55);
    ctx.lineTo(2, -55);
    ctx.lineTo(-2, -41);
    ctx.lineTo(10, -58);
    ctx.lineTo(4, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wide saucer-disc visor helmet!
    drawShadedEllipse(ctx, 2, -100, 30, 14, mainCol, shadeCol, hiCol, outline);
    drawShadedEllipse(ctx, 2, -108, 18, 10, mainCol, shadeCol, hiCol, outline);
    // Glowing electric cyan visor slit
    drawPxRect(ctx, -10, -104, 34, 8, '#17202e', outline, 3);
    ctx.fillStyle = '#47f6ff';
    ctx.fillRect(-4, -102, 24, 4);
    // Side antenna fin
    ctx.fillStyle = shadeCol;
    ctx.beginPath();
    ctx.arc(0, -120, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front Arm
  ctx.save();
  ctx.translate(10, -64);
  ctx.rotate(frontArmAng);
  drawPxRect(ctx, -6, -8, 30 + frontArmExt, 16, lp.limb, outline, 6);
  drawShadedEllipse(ctx, 26 + frontArmExt, 0, 12, 11, lp.glove, lp.limbShade, '#ffffff', outline);
  ctx.restore();

  // Dynamic 32-bit attack smear arcs!
  if (smearColor && smearType) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    if (smearType === 'jab') {
      ctx.fillStyle = smearColor;
      ctx.beginPath();
      ctx.ellipse(58, -62, 34, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(66, -62, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (smearType === 'hook') {
      ctx.strokeStyle = smearColor;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(18, -60, 56, -0.9, 0.85);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.stroke();
    } else if (smearType === 'upper') {
      ctx.strokeStyle = smearColor;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(18, -68, 62, -2.1, -0.2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (smearType === 'grab') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(54 + i * 8, -62, 16 + i * 5, -0.7, 0.7);
        ctx.stroke();
      }
    } else if (smearType === 'blast') {
      const bg = ctx.createRadialGradient(54, -62, 4, 54, -62, 32);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.5, smearColor);
      bg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(54, -62, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hit flash overlay
  if (flashWhite) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillRect(-90, -160, 180, 180);
  }

  ctx.restore();
  ctx.restore();
  void poseTime;
}

/**
 * Draws the character's signature SPHERICAL ENERGY ORB projectile with rich
 * rotating particles, inner core details, and dramatic Ultra alterations!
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

  // Altered Ultra lightning rings & outer aura halo
  const haloR = radius * (isUltra ? 2.15 : 1.55);
  const halo = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, haloR);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.4, (isUltra ? meta.ultraColor : meta.auraColor) + 'cc');
  halo.addColorStop(0.75, meta.primaryColor + '55');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();

  if (isUltra) {
    // Rotating hyper-energy double vortex rings
    ctx.save();
    ctx.strokeStyle = '#fff399';
    ctx.lineWidth = 4;
    ctx.rotate(time * 8);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.55, radius * 0.45, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = meta.ultraColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.65, radius * 0.5, -0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Jagged electric lightning arcs crackling around the Ultra sphere
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 3;
    for (let b = 0; b < 4; b++) {
      const a = time * 14 + b * (Math.PI * 0.5);
      ctx.beginPath();
      const r0 = radius * 0.7;
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(
        Math.cos(a + 0.35) * radius * 1.35,
        Math.sin(a + 0.35) * radius * 1.35
      );
      ctx.lineTo(
        Math.cos(a + 0.1) * radius * 1.85,
        Math.sin(a + 0.1) * radius * 1.85
      );
      ctx.stroke();
    }
  }

  // Orbiting mini-particles
  const orbCount = isUltra ? 10 : 5;
  for (let i = 0; i < orbCount; i++) {
    const a = time * (isUltra ? 11 : 6.5) + (i / orbCount) * Math.PI * 2;
    const dist = radius * (1.12 + (i % 2) * 0.28);
    const ox = Math.cos(a) * dist;
    const oy = Math.sin(a) * dist * 0.82;
    ctx.fillStyle = i % 2 === 0 ? '#fff5a6' : meta.accentColor;
    ctx.beginPath();
    ctx.arc(ox, oy, isUltra ? 5.5 : 3.5, 0, Math.PI * 2);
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
    // Spinning green tomato crown leaves
    ctx.fillStyle = '#38d968';
    ctx.strokeStyle = '#0e3d1c';
    ctx.lineWidth = 2;
    for (let l = -1; l <= 1; l++) {
      ctx.beginPath();
      ctx.ellipse(l * radius * 0.26, -radius * 0.72, radius * 0.22, radius * 0.12, l * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Cute rainbow shimmer band
    ctx.strokeStyle = isUltra ? '#ffe64d' : '#ff9ee0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.56, -1.2, 1.2);
    ctx.stroke();
    if (isUltra) {
      // Orbiting mini tomatoes for Ultra!
      for (let m = 0; m < 3; m++) {
        const ma = time * 9 + (m * Math.PI * 2) / 3;
        drawShadedEllipse(
          ctx,
          Math.cos(ma) * radius * 1.35,
          Math.sin(ma) * radius * 1.1,
          10,
          9,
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
      '#20182b',
      '#0b0712',
      '#ff4768',
      '#ff2952'
    );
    // Pointed glowing Chihuahua ears on the orb
    [-radius * 0.45, radius * 0.45].forEach((ex, ei) => {
      ctx.fillStyle = '#1b1326';
      ctx.strokeStyle = '#ff2952';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 9, -radius * 0.42);
      ctx.lineTo(ex + (ei === 0 ? -8 : 8), -radius * 1.05);
      ctx.lineTo(ex + 9, -radius * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    // Glowing fierce eyes & blep tongue
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, -radius * 0.1, radius * 0.14, 0, Math.PI * 2);
    ctx.arc(radius * 0.25, -radius * 0.1, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5c8a';
    ctx.beginPath();
    ctx.roundRect(-radius * 0.12, radius * 0.2, radius * 0.24, radius * 0.28, 4);
    ctx.fill();
  } else if (character === 'turnoman') {
    // Holographic Zordon Energy Sphere ("un zordon")!
    const zg = ctx.createRadialGradient(0, -radius * 0.1, 2, 0, 0, radius);
    zg.addColorStop(0, '#e0ffff');
    zg.addColorStop(0.55, '#29d8ff');
    zg.addColorStop(1, '#0d4e8a');
    ctx.fillStyle = zg;
    ctx.strokeStyle = isUltra ? '#ffe04d' : '#a6f8ff';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stylized holographic wise Zordon head silhouette inside the energy globe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.05, radius * 0.36, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Glowing energy eyes + wise brow line
    ctx.fillStyle = '#093c70';
    ctx.fillRect(-radius * 0.22, -radius * 0.14, radius * 0.16, radius * 0.09);
    ctx.fillRect(radius * 0.06, -radius * 0.14, radius * 0.16, radius * 0.09);
    // Horizontal holographic scanlines
    ctx.fillStyle = 'rgba(0, 255, 255, 0.32)';
    for (let sy = -radius * 0.7; sy < radius * 0.7; sy += 6) {
      ctx.fillRect(-radius * 0.72, sy + ((time * 22) % 6), radius * 1.44, 2);
    }
  } else {
    // Flying Saucer UFO Energy Sphere ("un platillo volador") for Robotina & Alfa-5!
    const domeCol = character === 'robotina' ? '#ffe066' : '#63f5ff';
    // Translucent outer energy bubble
    ctx.fillStyle = isUltra ? 'rgba(255, 224, 92, 0.28)' : 'rgba(75, 240, 255, 0.25)';
    ctx.strokeStyle = isUltra ? '#ffae00' : '#4bf0ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Saucer glass dome
    ctx.fillStyle = '#a8f8ff';
    ctx.strokeStyle = '#152033';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.08, radius * 0.38, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Metallic spinning UFO disc body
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
    // Blinking rainbow saucer rim lights!
    const rimCols = ['#ff3b6b', '#52ff9b', '#ffe04d', '#5ec8ff'];
    for (let i = -2; i <= 2; i++) {
      const idx = (i + 2 + Math.floor(time * 12)) % rimCols.length;
      ctx.fillStyle = rimCols[idx];
      ctx.beginPath();
      ctx.arc(i * radius * 0.25, radius * 0.08, isUltra ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Abduction tractor beam cone on Ultra!
    if (isUltra) {
      ctx.fillStyle = 'rgba(100, 255, 220, 0.38)';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.32, radius * 0.24);
      ctx.lineTo(radius * 0.32, radius * 0.24);
      ctx.lineTo(radius * 0.72, radius * 1.15);
      ctx.lineTo(-radius * 0.72, radius * 1.15);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
  ctx.restore();
}
