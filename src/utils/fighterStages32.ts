import type { KartTrackTheme } from '../three/buildKartTrack';

export interface FighterStageChoice {
  id: KartTrackTheme;
  label: string;
  emoji: string;
  accent: string;
}

export const FIGHTER_STAGES: FighterStageChoice[] = [
  { id: 'volcano', label: 'Volcán de Lava', emoji: '🌋', accent: '#ff5226' },
  { id: 'ocean', label: 'Fondo del Mar', emoji: '🌊', accent: '#33b8ff' },
  { id: 'dessert', label: 'Mundo Postres', emoji: '🍭', accent: '#ff70b8' },
  { id: 'cemetery', label: 'Cementerio', emoji: '🪦', accent: '#42e07c' },
  { id: 'sky', label: 'Reino del Cielo', emoji: '☁️', accent: '#ffd966' },
  { id: 'jelly', label: 'Pista de Jalea', emoji: '🍇', accent: '#c952ff' },
  { id: 'snow_recta', label: 'Recta Nevada', emoji: '❄️', accent: '#9ae2ff' },
  { id: 'lava_fire', label: 'Núcleo de Fuego', emoji: '🔥', accent: '#ff7c1a' },
  { id: 'autumn_jump', label: 'Cañón de Otoño', emoji: '🍂', accent: '#f58a38' },
  { id: 'party_park', label: 'Parque de Fiestas', emoji: '🎪', accent: '#ff52a8' },
  { id: 'crimson_night', label: 'Reto Nocturno Carmesí', emoji: '🏍️', accent: '#ff1f4b' },
];

function drawLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  height: number,
  bulbColor: string,
  t: number,
  seed: number
) {
  ctx.fillStyle = '#181421';
  ctx.fillRect(x - 4, groundY - height, 8, height);
  ctx.fillRect(x - 11, groundY - height - 4, 22, 6);
  const pulse = 0.85 + 0.15 * Math.sin(t * 3.4 + seed);
  const g = ctx.createRadialGradient(x, groundY - height - 10, 4, x, groundY - height - 10, 56 * pulse);
  g.addColorStop(0, bulbColor);
  g.addColorStop(0.4, bulbColor + '55');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, groundY - height - 10, 56 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9df';
  ctx.beginPath();
  ctx.arc(x, groundY - height - 10, 7, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Renders a vibrant, multi-layered 32-bit parallax fighting stage based directly on
 * the 9 tracks from the kart racing minigame.
 */
export function drawFighterStage32(
  ctx: CanvasRenderingContext2D,
  theme: KartTrackTheme,
  w: number,
  h: number,
  groundY: number,
  t: number,
  camOffsetX: number
) {
  const px = (factor: number) => -camOffsetX * factor;

  if (theme === 'volcano' || theme === 'lava_fire') {
    const isCore = theme === 'lava_fire';
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, isCore ? '#210408' : '#2e0814');
    sky.addColorStop(0.55, isCore ? '#6e140c' : '#801c16');
    sky.addColorStop(1, '#d94814');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Distant volcanic peaks
    ctx.fillStyle = '#290a0c';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let i = 0; i <= 8; i++) {
      const mx = i * (w / 6) + px(0.15) - 60;
      const my = i % 2 === 0 ? groundY - 190 - (i % 3) * 35 : groundY - 115;
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(w + 120, groundY);
    ctx.closePath();
    ctx.fill();

    // Glowing magma rivers & lava bubbles
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 210 + px(0.4)) % (w + 160)) - 40;
      const swell = Math.sin(t * 2.8 + i * 1.4) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255, 118, 24, ${0.4 + swell * 0.45})`;
      ctx.beginPath();
      ctx.arc(bx, groundY - 4, 24 + swell * 34, Math.PI, 0);
      ctx.fill();
    }

    // Track floor (molten basalt asphalt with glowing red center stripes)
    ctx.fillStyle = isCore ? '#290c0a' : '#3a1111';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = isCore ? '#ff6214' : '#ff321e';
    ctx.fillRect(0, groundY, w, 7);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = isCore ? '#ffd24d' : '#ff5233';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }

    // Rising glowing sparks
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 71 + t * 24 * (i % 2 === 0 ? 1 : -0.6)) % w + w) % w;
      const sy = groundY - ((t * (48 + (i % 5) * 14) + i * 37) % (groundY + 20));
      ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#ff6214';
      ctx.fillRect(sx, sy, 4, 4);
    }

    drawLamp(ctx, w * 0.16, groundY, 128, '#ff7724', t, 0.4);
    drawLamp(ctx, w * 0.84, groundY, 128, '#ff7724', t, 2.2);
  } else if (theme === 'ocean') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#06264d');
    sky.addColorStop(0.5, '#0b528c');
    sky.addColorStop(1, '#1078ad');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Caustic diagonal sunlight shafts from the surface
    ctx.fillStyle = 'rgba(130, 232, 255, 0.12)';
    for (let i = 0; i < 5; i++) {
      const rx = i * 210 + Math.sin(t * 0.7 + i) * 28;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 65, 0);
      ctx.lineTo(rx - 45, groundY);
      ctx.lineTo(rx - 115, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Swimming pixel fish!
    for (let i = 0; i < 9; i++) {
      const fx = (((i * 140 + t * (28 + (i % 3) * 12)) % (w + 80)) - 40);
      const fy = 68 + (i * 41) % (groundY - 120) + Math.sin(t * 3 + i) * 8;
      ctx.fillStyle = i % 3 === 0 ? '#ffd452' : i % 3 === 1 ? '#ff7ab8' : '#7ef5ff';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy);
      ctx.lineTo(fx - 18, fy - 6);
      ctx.lineTo(fx - 18, fy + 6);
      ctx.closePath();
      ctx.fill();
    }

    // Coral arches
    ctx.fillStyle = '#0d3d66';
    for (let i = 0; i < 5; i++) {
      const cx = i * 250 + px(0.25);
      ctx.beginPath();
      ctx.arc(cx, groundY, 72, Math.PI, 0);
      ctx.fill();
    }

    // Rising bubbles
    ctx.strokeStyle = 'rgba(205, 246, 255, 0.72)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const bx = (i * 63 + Math.sin(t * 2 + i) * 18) % w;
      const by = groundY - ((t * (32 + (i % 4) * 9) + i * 47) % groundY);
      ctx.beginPath();
      ctx.arc(bx, by, 4 + (i % 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Blue asphalt floor with crisp white stripes
    ctx.fillStyle = '#0d4e8a';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#a8f0ff';
    ctx.fillRect(0, groundY, w, 6);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#e8fbff';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#5ce6ff', t, 0.8);
    drawLamp(ctx, w * 0.84, groundY, 128, '#5ce6ff', t, 3.1);
  } else if (theme === 'dessert') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#ffd4ec');
    sky.addColorStop(0.6, '#fff0b8');
    sky.addColorStop(1, '#ffc4e1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Giant red swirl lollipops in background!
    for (let i = 0; i < 5; i++) {
      const lx = i * 240 + 80 + px(0.2);
      ctx.fillStyle = '#f5f0e1';
      ctx.fillRect(lx - 7, groundY - 210, 14, 210);
      ctx.fillStyle = i % 2 === 0 ? '#ff3b5c' : '#ff70b8';
      ctx.beginPath();
      ctx.arc(lx, groundY - 215, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(lx, groundY - 215, 32, 0, Math.PI * 1.4);
      ctx.stroke();
    }
    // Floating colorful sprinkles
    const cols = ['#ff4d88', '#38d9a9', '#ffd43b', '#4dabf7', '#b197fc'];
    for (let i = 0; i < 28; i++) {
      const sx = (i * 53 + Math.sin(t + i) * 14) % w;
      const sy = (i * 37 + t * 20) % groundY;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t + i);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(-6, -2.5, 12, 5);
      ctx.restore();
    }
    // Cream-yellow asphalt with dark chocolate stripes
    ctx.fillStyle = '#f5d98a';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#ff6aa8';
    ctx.fillRect(0, groundY, w, 7);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#2b1e16';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#ff91c8', t, 0.2);
    drawLamp(ctx, w * 0.84, groundY, 128, '#ffe066', t, 1.9);
  } else if (theme === 'cemetery') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#07120e');
    sky.addColorStop(0.55, '#123026');
    sky.addColorStop(1, '#1d4a36');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Big pale haunted moon
    ctx.fillStyle = '#dcfce7';
    ctx.beginPath();
    ctx.arc(w * 0.72, 92, 46, 0, Math.PI * 2);
    ctx.fill();

    // Tombstones & spooky green mist
    for (let i = 0; i < 7; i++) {
      const tx = i * 165 + 45 + px(0.28);
      ctx.fillStyle = '#1b2b24';
      ctx.beginPath();
      ctx.roundRect(tx - 24, groundY - 82 - (i % 2) * 24, 48, 100, [24, 24, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#38d97c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Drifting green smoke
    for (let i = 0; i < 8; i++) {
      const gx = ((i * 150 + t * 22) % (w + 200)) - 100;
      ctx.fillStyle = 'rgba(72, 232, 130, 0.16)';
      ctx.beginPath();
      ctx.ellipse(gx, groundY - 12, 85, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Green track floor with white stripes
    ctx.fillStyle = '#1c4230';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#48e882';
    ctx.fillRect(0, groundY, w, 6);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#f0fff4';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#4eff8a', t, 0.5);
    drawLamp(ctx, w * 0.84, groundY, 128, '#4eff8a', t, 2.7);
  } else if (theme === 'sky') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#4ba8ff');
    sky.addColorStop(0.55, '#9ed9ff');
    sky.addColorStop(1, '#fff8db');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Radiant golden sun
    const sunG = ctx.createRadialGradient(w * 0.78, 88, 12, w * 0.78, 88, 118);
    sunG.addColorStop(0, '#fffce0');
    sunG.addColorStop(0.4, 'rgba(255, 226, 112, 0.6)');
    sunG.addColorStop(1, 'rgba(255, 226, 112, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(w * 0.78, 88, 118, 0, Math.PI * 2);
    ctx.fill();

    // Fluffy pixel clouds
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 210 + t * 14 + px(0.2)) % (w + 180)) - 90;
      const cy = 90 + (i % 3) * 58;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 56, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 28, cy + 8, 32, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 8, 34, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // White cloud floor with dark dashed stripes
    ctx.fillStyle = '#f2f7ff';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#ffd452';
    ctx.fillRect(0, groundY, w, 6);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#1f2433';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#ffe066', t, 0.1);
    drawLamp(ctx, w * 0.84, groundY, 128, '#ffe066', t, 1.4);
  } else if (theme === 'jelly') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#2a0944');
    sky.addColorStop(0.55, '#621996');
    sky.addColorStop(1, '#a940ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Dripping glossy jelly waves along top edge!
    ctx.fillStyle = '#c84dff';
    for (let i = 0; i < 14; i++) {
      const jx = i * (w / 12);
      const drip = 34 + Math.sin(t * 2.5 + i * 1.3) * 18;
      ctx.beginPath();
      ctx.arc(jx, drip, 24, 0, Math.PI * 2);
      ctx.fillRect(jx - 24, 0, 48, drip);
      ctx.fill();
    }
    // Wobbling purple jelly track floor with white stripes
    ctx.fillStyle = '#701ea8';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#e599ff';
    ctx.fillRect(0, groundY, w, 7);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#fff0ff';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#e36eff', t, 0.9);
    drawLamp(ctx, w * 0.84, groundY, 128, '#e36eff', t, 2.8);
  } else if (theme === 'snow_recta') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#162b4d');
    sky.addColorStop(0.55, '#4674a6');
    sky.addColorStop(1, '#a9d6f5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Towering snow-capped alpine mountain range!
    ctx.fillStyle = '#334d6e';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let i = 0; i <= 7; i++) {
      const mx = i * (w / 5) + px(0.18) - 40;
      const my = i % 2 === 0 ? groundY - 220 : groundY - 115;
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(w + 100, groundY);
    ctx.closePath();
    ctx.fill();
    // Bright white snow caps
    ctx.fillStyle = '#eef7ff';
    for (let i = 0; i <= 6; i += 2) {
      const mx = i * (w / 5) + px(0.18) - 40;
      ctx.beginPath();
      ctx.moveTo(mx, groundY - 220);
      ctx.lineTo(mx - 46, groundY - 155);
      ctx.lineTo(mx + 46, groundY - 155);
      ctx.closePath();
      ctx.fill();
    }
    // Falling snow flakes
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 59 + t * (16 + (i % 4) * 5)) % w + w) % w;
      const sy = ((t * (42 + (i % 5) * 10) + i * 31) % groundY);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    // Snowy asphalt floor
    ctx.fillStyle = '#2d3b4d';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#e6f4ff';
    ctx.fillRect(0, groundY, w, 9);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#d9edff';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#9ae2ff', t, 0.3);
    drawLamp(ctx, w * 0.84, groundY, 128, '#9ae2ff', t, 2.0);
  } else if (theme === 'party_park') {
    // party_park — Parque de Fiestas con túnel de colores, tina de pelotas, pasamanos y globos!
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#44b8ff');
    sky.addColorStop(0.65, '#8ee0ff');
    sky.addColorStop(1, '#ffe4f4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Rainbow Color Tunnel arches in background
    const tunnelCols = ['#ff477e', '#ff9f1c', '#ffe647', '#38d968', '#33b5ff', '#9c52ff'];
    for (let i = 0; i < tunnelCols.length; i++) {
      ctx.strokeStyle = tunnelCols[i];
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w * 0.5 + px(0.28), groundY, 145 - i * 15, Math.PI, 0);
      ctx.stroke();
    }

    // Overhead colorful monkey bars (Pasamanos)
    ctx.fillStyle = '#2a1f47';
    ctx.fillRect(w * 0.12 + px(0.45), groundY - 148, w * 0.76, 8);
    for (let b = 0; b < 9; b++) {
      const bx = w * 0.15 + b * (w * 0.088) + px(0.45);
      ctx.fillStyle = tunnelCols[b % tunnelCols.length];
      ctx.fillRect(bx - 5, groundY - 152, 10, 20);
    }

    // Giant trackside ball pit (Tina de pelotas)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w * 0.04, groundY - 34, w * 0.24, 34);
    for (let p = 0; p < 18; p++) {
      const bx = w * 0.06 + (p % 6) * 26 + ((p >> 2) % 2) * 8;
      const by = groundY - 10 - Math.floor(p / 6) * 10 + Math.sin(t * 4 + p) * 2;
      ctx.fillStyle = tunnelCols[p % tunnelCols.length];
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating party balloons
    for (let i = 0; i < 6; i++) {
      const bx = ((w * 0.14 + i * w * 0.15 + px(0.3)) % (w + 40)) - 20;
      const by = 48 + (i % 3) * 24 + Math.sin(t * 2.2 + i) * 7;
      ctx.fillStyle = tunnelCols[(i + 2) % tunnelCols.length];
      ctx.beginPath();
      ctx.ellipse(bx, by, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bright confetti carnival runway
    ctx.fillStyle = '#3f2e6e';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#ff52a8';
    ctx.fillRect(0, groundY, w, 8);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = tunnelCols[(i + 6) % tunnelCols.length];
      ctx.fillRect(rx, groundY + 24, 42, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#ff70c8', t, 0.5);
    drawLamp(ctx, w * 0.84, groundY, 128, '#4be3ff', t, 2.2);
  } else if (theme === 'crimson_night') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#070412');
    sky.addColorStop(0.58, '#1a0a28');
    sky.addColorStop(1, '#4a0c24');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stars
    ctx.fillStyle = 'rgba(255,244,224,0.82)';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 89 + 19) % w;
      const sy = (i * 53 + 11) % Math.max(40, groundY - 90);
      ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
    }

    // Distant night mountain ridge
    ctx.fillStyle = '#140821';
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let i = 0; i <= 8; i++) {
      const mx = i * (w / 6) + px(0.16) - 60;
      const my = i % 2 === 0 ? groundY - 210 - (i % 3) * 28 : groundY - 110;
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(w + 120, groundY);
    ctx.closePath();
    ctx.fill();

    // Glowing moon
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(w * 0.76, 82, 34, 0, Math.PI * 2);
    ctx.fill();

    // Crimson asphalt highway with pure white lines
    ctx.fillStyle = '#8c0f24';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, groundY, w, 7);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 134, '#ffc46b', t, 0.4);
    drawLamp(ctx, w * 0.84, groundY, 134, '#ffc46b', t, 2.3);
  } else {
    // autumn_jump — Cañón de Otoño con cañón gigante!
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#38162e');
    sky.addColorStop(0.55, '#a84220');
    sky.addColorStop(1, '#f5a642');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Silhouette of giant cannon behind the bridge
    ctx.save();
    ctx.translate(w * 0.5 + px(0.2), groundY - 38);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#241821';
    ctx.fillRect(-30, -24, 140, 48);
    ctx.fillRect(98, -32, 16, 64);
    ctx.restore();

    // Falling golden/crimson autumn leaves
    const leafCols = ['#ff5a36', '#ff9b24', '#ffd447', '#d93829'];
    for (let i = 0; i < 22; i++) {
      const lx = ((i * 67 + t * 28) % (w + 40)) - 20;
      const ly = ((t * (26 + (i % 4) * 8) + i * 33) % groundY);
      ctx.fillStyle = leafCols[i % leafCols.length];
      ctx.beginPath();
      ctx.ellipse(lx, ly, 7, 4, t * 2 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timber & asphalt canyon deck
    ctx.fillStyle = '#5c3118';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#ff9a38';
    ctx.fillRect(0, groundY, w, 7);
    for (let i = -2; i < 16; i++) {
      const rx = ((i * 96 + px(1.0)) % (w + 192)) - 96;
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(rx, groundY + 26, 48, 8);
    }
    drawLamp(ctx, w * 0.16, groundY, 128, '#ffb84d', t, 0.7);
    drawLamp(ctx, w * 0.84, groundY, 128, '#ffb84d', t, 2.5);
  }
}
