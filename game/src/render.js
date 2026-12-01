// Sprout & Seasons — everything the player sees, drawn on one 2D canvas.
// No images: sky, grass, beds, plants, the gardener and the HUD are all
// drawn with canvas shapes, so the game ships as plain code.
import { BEDS, CROPS, CROP_BY_ID, DAYS_PER_SEASON, DAY_SECONDS, GARDEN, PANEL, PLOT, POND, SEASONS, STAGE_NAMES, VIEW, growthStage } from './config.js';
import { bedRect, isInSeason, plotRect, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT_UI = '600 13px system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_BIG = '700 15px system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,253,245,0.94)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, s, x, y, font = FONT_UI, color = '#3a2c14', align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Hit areas the game loop needs: HUD buttons, tool buttons, seed rows. */
export function hitAreas() {
  const tools = [
    { tool: 'plant', x: PANEL.x + 12, y: PANEL.y + 34, w: 158, h: 42, label: 'Plant (T)' },
    { tool: 'water', x: PANEL.x + 178, y: PANEL.y + 34, w: 158, h: 42, label: 'Water (Q)' },
    { tool: 'harvest', x: PANEL.x + 12, y: PANEL.y + 84, w: 158, h: 42, label: 'Harvest (E)' },
    { tool: 'shoo', x: PANEL.x + 178, y: PANEL.y + 84, w: 158, h: 42, label: 'Shoo pest (F)' },
  ];
  const seedRows = CROPS.map((crop, i) => ({
    crop,
    x: PANEL.x + 12,
    y: PANEL.y + 236 + i * 40,
    w: 324,
    h: 40,
    buy: { x: PANEL.x + 268, y: PANEL.y + 242 + i * 40, w: 56, h: 28 },
  }));
  return {
    endDay: { x: 1100, y: 14, w: 92, h: 40 },
    pause: { x: PANEL.x + 12, y: PANEL.y + 656, w: 158, h: 30 },
    mute: { x: PANEL.x + 178, y: PANEL.y + 656, w: 158, h: 30 },
    tools,
    seedRows,
  };
}

function inRect(x, y, r) {
  return r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}
export function hitTest(x, y) {
  const areas = hitAreas();
  if (inRect(x, y, areas.endDay)) return { kind: 'endDay' };
  if (inRect(x, y, areas.pause)) return { kind: 'pause' };
  if (inRect(x, y, areas.mute)) return { kind: 'mute' };
  for (const t of areas.tools) if (inRect(x, y, t)) return { kind: 'tool', tool: t.tool };
  for (const row of areas.seedRows) {
    if (inRect(x, y, row.buy)) return { kind: 'buy', crop: row.crop.id };
    if (inRect(x, y, row)) return { kind: 'selectCrop', crop: row.crop.id };
  }
  return null;
}

// ---- plants ---------------------------------------------------------------

function drawSprout(ctx, x, y, s, color) {
  leaf(ctx, x, y, 14 * s, -0.7, color);
  leaf(ctx, x, y, 14 * s, -2.4, color);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 10 * s);
  ctx.stroke();
}

function drawPlant(ctx, crop, stage, cx, baseY, s, time) {
  const sway = Math.sin(time * 1.4 + cx * 0.05) * 0.06;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (crop.id === 'carrot') {
    if (stage === 1) drawSprout(ctx, 0, 0, 0.9, crop.leaf);
    else {
      const n = stage === 2 ? 3 : 5;
      for (let i = 0; i < n; i += 1) leaf(ctx, 0, -6 * s, (16 + stage * 4) * s, -2.6 + i * 0.65, crop.leaf);
      if (stage >= 3) { ctx.fillStyle = crop.fruit; ellipse(ctx, 0, -2 * s, 9 * s, 6 * s); }
      if (stage === 4) { ctx.fillStyle = '#f5a623'; ellipse(ctx, -6 * s, 2 * s, 4 * s, 3 * s); ellipse(ctx, 7 * s, 2 * s, 4 * s, 3 * s); }
    }
  } else if (crop.id === 'lettuce') {
    const r = (10 + stage * 7) * s;
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, 0, -r * 0.55, r, r * 0.75);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, -r * 0.3, -r * 0.7, r * 0.55, r * 0.45);
    ellipse(ctx, r * 0.3, -r * 0.6, r * 0.5, r * 0.4);
    if (stage === 4) { ctx.strokeStyle = '#fff8'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -r * 0.55, r * 0.8, 0.3, 2.4); ctx.stroke(); }
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -(18 + stage * 10) * s); ctx.stroke();
    leaf(ctx, 0, -14 * s, 16 * s, -0.9, crop.leaf);
    leaf(ctx, 0, -22 * s, 16 * s, -2.2, crop.leaf);
    if (stage >= 2) leaf(ctx, 0, -30 * s, 15 * s, -1.5, crop.leaf);
    const fruits = stage === 4 ? 3 : stage === 3 ? 1 : 0;
    for (let i = 0; i < fruits; i += 1) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, (i - 1) * 11 * s, -(24 + i * 6) * s, 7 * s, 7 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, (i - 1) * 11 * s - 2 * s, -(26 + i * 6) * s, 2 * s, 2 * s);
    }
  } else if (crop.id === 'sunflower') {
    const h = (26 + stage * 14) * s;
    ctx.strokeStyle = '#4c8a3f';
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4 * s, -h * 0.6, 0, -h); ctx.stroke();
    leaf(ctx, 0, -h * 0.45, 18 * s, -0.8, crop.leaf);
    leaf(ctx, 0, -h * 0.6, 18 * s, -2.3, crop.leaf);
    const headR = stage >= 3 ? 13 * s : 7 * s;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * headR * 1.15, -h + Math.sin(a) * headR * 1.15, headR * 0.55, headR * 0.55);
    }
    ctx.fillStyle = stage >= 3 ? '#6b4423' : '#8a6d3b';
    ellipse(ctx, 0, -h, headR * 0.85, headR * 0.85);
    if (stage === 4) { ctx.fillStyle = '#3d2b12'; for (let i = 0; i < 5; i += 1) ellipse(ctx, (i - 2) * 4 * s, -h + (i % 2) * 4 * s - 2 * s, 1.6 * s, 1.6 * s); }
  } else if (crop.id === 'pumpkin') {
    if (stage === 1) drawSprout(ctx, 0, 0, 1.1, crop.leaf);
    else {
      for (let i = 0; i < 3 + stage; i += 1) leaf(ctx, 0, -4 * s, 20 * s, -2.8 + i * 0.7, crop.leaf);
      if (stage >= 3) {
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, 4 * s, -6 * s, (12 + stage * 2) * s, (9 + stage * 1.5) * s);
        ctx.strokeStyle = '#b85c14';
        ctx.lineWidth = 1.5 * s;
        ctx.beginPath(); ctx.moveTo(4 * s, -16 * s); ctx.quadraticCurveTo(10 * s, -12 * s, 4 * s, 2 * s); ctx.stroke();
      }
    }
  } else if (crop.id === 'frostberry') {
    if (stage === 1) drawSprout(ctx, 0, 0, 0.9, '#7fa3c8');
    else {
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, 0, -12 * s, (14 + stage * 3) * s, (10 + stage * 2.5) * s);
      ctx.fillStyle = '#4a6b8a';
      ellipse(ctx, -8 * s, -16 * s, 8 * s, 6 * s);
      const berries = stage === 4 ? 5 : stage === 3 ? 2 : 0;
      for (let i = 0; i < berries; i += 1) {
        ctx.fillStyle = crop.fruit;
        ellipse(ctx, (i - 2) * 8 * s, (-14 + (i % 2) * 7) * s, 4.5 * s, 4.5 * s);
        ctx.fillStyle = '#fff';
        ellipse(ctx, (i - 2) * 8 * s - 1.5 * s, (-15.5 + (i % 2) * 7) * s, 1.4 * s, 1.4 * s);
      }
      if (stage >= 2) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ellipse(ctx, -6 * s, -20 * s, 5 * s, 2.5 * s); ellipse(ctx, 8 * s, -18 * s, 4 * s, 2 * s); }
    }
  }
  ctx.restore();
}

function drawPest(ctx, x, y, time) {
  const wig = Math.sin(time * 9 + x) * 2;
  ctx.save();
  ctx.translate(x + wig, y);
  ctx.fillStyle = '#3b2a1a';
  ellipse(ctx, 0, 0, 8, 6);
  ctx.fillStyle = '#5a3d24';
  ellipse(ctx, 5, 0, 4, 3.5);
  ctx.strokeStyle = '#3b2a1a';
  ctx.lineWidth = 1.4;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath(); ctx.moveTo(-4, i * 3); ctx.lineTo(-10, i * 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, i * 3); ctx.lineTo(10, i * 5); ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ellipse(ctx, 7, -1.5, 1.3, 1.3);
  ctx.restore();
}

// ---- gardener -------------------------------------------------------------

function drawGardener(ctx, g, time) {
  const bob = g.walking ? Math.sin(time * 10) * 2.5 : Math.sin(time * 2) * 1;
  const x = g.x;
  const y = g.y + bob * 0.4;
  ctx.save();
  ctx.translate(x, y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, 0, 16, 18, 5);
  // legs
  ctx.strokeStyle = '#5b4636';
  ctx.lineWidth = 5;
  const step = g.walking ? Math.sin(time * 10) * 5 : 0;
  ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(-4 + step, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(4 - step, 16); ctx.stroke();
  // body: green apron overalls
  ctx.fillStyle = '#4a7c3a';
  rr(ctx, -11, -14, 22, 18, 6); ctx.fill();
  ctx.fillStyle = '#f2e3c6';
  rr(ctx, -11, -14, 22, 7, 6); ctx.fill();
  // arm holding the watering can out in front
  const reach = g.action === 'water' ? 26 : 20;
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(6 * g.facing, -10); ctx.lineTo((6 + reach) * g.facing, -4); ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#f0c297';
  ellipse(ctx, 0, -22, 9, 9);
  ctx.fillStyle = '#e8c95a';
  ellipse(ctx, 0, -28, 16, 4.5);
  ctx.fillStyle = '#c9a227';
  rr(ctx, -8, -32, 16, 5, 2); ctx.fill();
  // watering can in hand
  const canX = (6 + reach) * g.facing;
  const tilt = g.action === 'water' ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(canX, -2);
  ctx.rotate(tilt * g.facing);
  ctx.fillStyle = '#5b8db8';
  rr(ctx, -9, -8, 18, 13, 3); ctx.fill();
  ctx.fillStyle = '#4a7aa8';
  ctx.beginPath(); ctx.moveTo(9, -4); ctx.lineTo(20 * g.facing, 2); ctx.lineTo(9, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7fb3d5';
  ellipse(ctx, 20 * g.facing, 2, 3, 2.5);
  ctx.strokeStyle = '#4a7aa8';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(-11, -2, 5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
  // water drops while watering
  if (g.action === 'water') {
    ctx.fillStyle = '#7fc4e8';
    for (let i = 0; i < 3; i += 1) {
      const dy = ((time * 90 + i * 14) % 34);
      ellipse(ctx, canX + 20 * g.facing + (i - 1) * 4, 6 + dy, 2.2, 3.2);
    }
  }
  ctx.restore();
}

// ---- garden ---------------------------------------------------------------

function drawGarden(ctx, world, time, hoverPlot) {
  const season = seasonOf(world);
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // grass
  ctx.fillStyle = season.id === 'winter' ? '#e8f1f5' : '#8cc46a';
  ctx.fillRect(0, 78, VIEW.width, VIEW.height - 78);
  ctx.fillStyle = season.id === 'winter' ? '#d5e6ee' : '#7fb85e';
  for (let i = 0; i < 90; i += 1) {
    const gx = ((i * 137) % 1280);
    const gy = 96 + ((i * 89) % 680);
    ellipse(ctx, gx, gy, 7, 3);
  }
  // sun / clouds in the sky strip
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, 1180, 40, 24, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, 180, 36, 34, 12);
  ellipse(ctx, 210, 30, 26, 10);
  ellipse(ctx, 900, 44, 30, 10);

  for (let b = 0; b < 4; b += 1) {
    const r = bedRect(b % 2, Math.floor(b / 2));
    ctx.fillStyle = '#8a6a45';
    rr(ctx, r.x - 6, r.y - 6, r.width + 12, r.height + 12, 10); ctx.fill();
    ctx.fillStyle = '#a07d52';
    rr(ctx, r.x - 3, r.y - 3, r.width + 6, r.height + 6, 8); ctx.fill();
  }
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    const r = plotRect(i);
    const wet = plot.moisture;
    ctx.fillStyle = wet > 0.5 ? '#5d4126' : '#7a5230';
    rr(ctx, r.x, r.y, r.width, r.height, 8); ctx.fill();
    ctx.fillStyle = wet > 0.5 ? '#6b4c2e' : '#8a6238';
    for (let k = 0; k < 5; k += 1) {
      ellipse(ctx, r.x + 14 + k * 22, r.y + 18 + (k % 2) * 8, 5, 2.5);
      ellipse(ctx, r.x + 20 + k * 20, r.y + r.height - 22 - (k % 3) * 6, 5, 2.5);
    }
    if (plot.cropId) {
      const crop = CROP_BY_ID[plot.cropId];
      const stage = growthStage(plot.progress);
      const cx = r.x + r.width / 2;
      const baseY = r.y + r.height - 26;
      drawPlant(ctx, crop, stage, cx, baseY, 1, time);
      if (stage === 4) {
        const pulse = 0.5 + Math.sin(time * 3 + i) * 0.2;
        ctx.strokeStyle = `rgba(255,215,0,${pulse})`;
        ctx.lineWidth = 2.5;
        rr(ctx, r.x + 2, r.y + 2, r.width - 4, r.height - 4, 7); ctx.stroke();
        text(ctx, 'READY', cx, r.y + 13, '700 10px system-ui, sans-serif', '#7a5c00', 'center');
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      text(ctx, '+ plant', r.x + r.width / 2, r.y + r.height / 2, '600 11px system-ui, sans-serif', 'rgba(255,255,255,0.75)', 'center');
    }
    if (plot.pest) drawPest(ctx, r.x + r.width - 22, r.y + 22, time);
    // moisture bar
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rr(ctx, r.x + 8, r.y + r.height - 10, r.width - 16, 5, 2.5); ctx.fill();
    ctx.fillStyle = '#4da3d8';
    rr(ctx, r.x + 8, r.y + r.height - 10, (r.width - 16) * wet, 5, 2.5); ctx.fill();
    if (hoverPlot === i) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      rr(ctx, r.x - 2, r.y - 2, r.width + 4, r.height + 4, 9); ctx.stroke();
    }
  }
  // pond
  ctx.fillStyle = '#7fb3d5';
  ellipse(ctx, POND.x + POND.width / 2, POND.y + POND.height / 2, POND.width / 2, POND.height / 2);
  ctx.fillStyle = '#a8d0e8';
  ellipse(ctx, POND.x + POND.width / 2 - 10, POND.y + POND.height / 2 - 6, POND.width / 2 - 22, POND.height / 2 - 12);
  ctx.fillStyle = '#fff';
  ellipse(ctx, POND.x + 40, POND.y + 18, 18, 5);
  ellipse(ctx, POND.x + 110, POND.y + 44, 22, 5);
  text(ctx, 'POND — click to refill can', POND.x + POND.width / 2, POND.y + POND.height / 2 + 2, '700 11px system-ui, sans-serif', '#1f4d6b', 'center');

  drawGardener(ctx, world.gardener, time);

  // particles
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'drop' || p.kind === 'rain') {
      ctx.fillStyle = `rgba(90,160,220,${0.8 * a})`;
      ellipse(ctx, p.x, p.y, 2, 4);
    } else {
      ctx.fillStyle = `rgba(255,220,80,${a})`;
      ellipse(ctx, p.x, p.y, 3, 3);
    }
  }
  // floaters
  for (const f of world.floaters) {
    text(ctx, f.text, f.x, f.y, '700 14px system-ui, sans-serif', f.color, 'center');
  }
}

// ---- HUD ------------------------------------------------------------------

function drawSeasonIcon(ctx, kind, x, y, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (kind === 'blossom') {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4, 4);
    }
    ctx.fillStyle = '#fff2a8';
    ellipse(ctx, x, y, 3, 3);
  } else if (kind === 'sun') {
    ellipse(ctx, x, y, 7, 7);
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); ctx.stroke();
    }
  } else if (kind === 'leaf') {
    ctx.beginPath(); ctx.ellipse(x, y, 9, 5, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 8, y + 4); ctx.lineTo(x + 8, y - 4); ctx.stroke();
  } else {
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); ctx.stroke();
    }
  }
}

function drawHUD(ctx, world, muted) {
  ctx.fillStyle = 'rgba(58,44,20,0.92)';
  ctx.fillRect(0, 0, VIEW.width, 70);
  text(ctx, '🌱 Sprout & Seasons', 24, 26, '700 20px Georgia, serif', '#ffe9a8');
  text(ctx, 'A year in your garden', 24, 50, '600 11px system-ui, sans-serif', '#d8c49a');
  // coins
  ctx.fillStyle = '#f7c948';
  ellipse(ctx, 268, 35, 12, 12);
  text(ctx, '¢', 268, 35, '700 13px system-ui, sans-serif', '#7a5c00', 'center');
  text(ctx, `${world.coins}`, 288, 35, '700 18px system-ui, sans-serif', '#fff');
  text(ctx, `earned ${world.stats.earned}¢`, 288, 55, '600 10px system-ui, sans-serif', '#d8c49a');
  // season calendar
  const calX = 400;
  SEASONS.forEach((s, i) => {
    const cx = calX + i * 112;
    const current = i === world.seasonIndex;
    ctx.fillStyle = current ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)';
    rr(ctx, cx, 8, 104, 54, 8); ctx.fill();
    if (current) { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; rr(ctx, cx, 8, 104, 54, 8); ctx.stroke(); }
    drawSeasonIcon(ctx, s.icon, cx + 14, 26, s.color);
    text(ctx, s.name, cx + 28, 26, '700 13px system-ui, sans-serif', '#fff');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const done = current ? d < world.day - 1 : i < world.seasonIndex;
      const isToday = current && d === world.day - 1;
      ctx.fillStyle = isToday ? '#ffe9a8' : done ? s.color : 'rgba(255,255,255,0.3)';
      ellipse(ctx, cx + 22 + d * 16, 48, isToday ? 6 : 4.5, isToday ? 6 : 4.5);
    }
  });
  // weather
  const weatherName = world.weather === 'rainy' ? '🌧 Rainy' : world.weather === 'cloudy' ? '⛅ Cloudy' : '☀ Sunny';
  text(ctx, weatherName, 880, 26, '600 13px system-ui, sans-serif', '#fff');
  const dayLeft = Math.max(0, DAY_SECONDS - world.dayTimer);
  text(ctx, `Day ${world.day}/${DAYS_PER_SEASON} • ends in ${Math.ceil(dayLeft)}s`, 880, 50, '600 11px system-ui, sans-serif', '#d8c49a');
  // day progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 852, 58, 130, 6, 3); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, 852, 58, 130 * (world.dayTimer / DAY_SECONDS), 6, 3); ctx.fill();
  // water can gauge
  text(ctx, '💧 Water', 990, 26, '600 12px system-ui, sans-serif', '#fff');
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 990, 36, 100, 10, 5); ctx.fill();
  ctx.fillStyle = '#4da3d8';
  rr(ctx, 990, 36, 100 * (world.water / 12), 10, 5); ctx.fill();
  text(ctx, `${world.water}/12`, 990, 58, '600 10px system-ui, sans-serif', '#d8c49a');
  // buttons
  const areas = hitAreas();
  ctx.fillStyle = '#e8a33d';
  rr(ctx, areas.endDay.x, areas.endDay.y, areas.endDay.w, areas.endDay.h, 8); ctx.fill();
  text(ctx, 'End Day ⏎', areas.endDay.x + 46, areas.endDay.y + 21, '700 13px system-ui, sans-serif', '#3a2c14', 'center');
  // message toast
  if (world.messageT > 0) {
    ctx.fillStyle = 'rgba(58,44,20,0.9)';
    const w = ctx.measureText(world.message).width + 28;
    rr(ctx, VIEW.width / 2 - w / 2, 78, w, 28, 14); ctx.fill();
    text(ctx, world.message, VIEW.width / 2, 93, FONT_UI, '#ffe9a8', 'center');
  }
}

// ---- side panel -----------------------------------------------------------

function drawPanel(ctx, world, ui) {
  panel(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
  text(ctx, 'TOOLS', PANEL.x + 14, PANEL.y + 20, '700 12px system-ui, sans-serif', '#7a5c2e');
  const areas = hitAreas();
  const toolNames = { plant: '🌱 Plant', water: '💧 Water', harvest: '🧺 Harvest', shoo: '🪲 Shoo pest' };
  for (const t of areas.tools) {
    const active = world.tool === t.tool;
    ctx.fillStyle = active ? '#4a7c3a' : 'rgba(90,60,20,0.12)';
    rr(ctx, t.x, t.y, t.w, t.h, 9); ctx.fill();
    if (active) { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; rr(ctx, t.x, t.y, t.w, t.h, 9); ctx.stroke(); }
    text(ctx, toolNames[t.tool], t.x + t.w / 2, t.y + t.h / 2 + 1, '700 13px system-ui, sans-serif', active ? '#fff' : '#3a2c14', 'center');
  }
  const sel = CROP_BY_ID[world.selectedCrop];
  text(ctx, `Planting: ${sel.name}  (keys 1–6 pick a seed)`, PANEL.x + 14, PANEL.y + 146, FONT_UI, '#3a2c14');
  text(ctx, 'Click a plot to plant • water • harvest', PANEL.x + 14, PANEL.y + 164, '600 11px system-ui, sans-serif', '#8a7a5c');

  text(ctx, 'SEED SHOP — click a row to select, BUY to stock up', PANEL.x + 14, PANEL.y + 196, '700 12px system-ui, sans-serif', '#7a5c2e');
  text(ctx, '★ grows best this season', PANEL.x + 14, PANEL.y + 214, '600 11px system-ui, sans-serif', '#8a7a5c');
  const season = seasonOf(world);
  for (const row of areas.seedRows) {
    const crop = row.crop;
    const inSeason = isInSeason(crop, season.id);
    const selected = world.selectedCrop === crop.id;
    ctx.fillStyle = selected ? 'rgba(74,124,58,0.18)' : 'rgba(90,60,20,0.06)';
    rr(ctx, row.x, row.y, row.w, row.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#4a7c3a'; ctx.lineWidth = 1.5; rr(ctx, row.x, row.y, row.w, row.h, 8); ctx.stroke(); }
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, row.x + 16, row.y + 20, 8, 8);
    text(ctx, `${crop.key}. ${crop.name}${inSeason ? ' ★' : ''}`, row.x + 30, row.y + 14, '700 13px system-ui, sans-serif', '#3a2c14');
    text(ctx, `${crop.growDays}d • sells ${crop.sell}¢`, row.x + 30, row.y + 30, '600 11px system-ui, sans-serif', '#8a7a5c');
    text(ctx, `×${world.seeds[crop.id]}`, row.x + 196, row.y + 20, '700 13px system-ui, sans-serif', '#3a2c14');
    const afford = world.coins >= crop.seedCost;
    ctx.fillStyle = afford ? '#e8a33d' : 'rgba(90,60,20,0.25)';
    rr(ctx, row.buy.x, row.buy.y, row.buy.w, row.buy.h, 6); ctx.fill();
    text(ctx, `${crop.seedCost}¢`, row.buy.x + 28, row.buy.y + 15, '700 12px system-ui, sans-serif', afford ? '#3a2c14' : '#fff', 'center');
  }

  const hy = PANEL.y + 492;
  text(ctx, 'HARVEST BASKET — sold at sunset', PANEL.x + 14, hy, '700 12px system-ui, sans-serif', '#7a5c2e');
  let total = 0;
  CROPS.forEach((crop, i) => {
    const qty = world.harvest[crop.id];
    total += qty * crop.sell;
    const x = PANEL.x + 14 + (i % 3) * 112;
    const y = hy + 22 + Math.floor(i / 3) * 30;
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, x + 6, y, 6, 6);
    text(ctx, `${crop.name} ×${qty}`, x + 16, y, FONT_UI, '#3a2c14');
  });
  text(ctx, total > 0 ? `Worth ${total}¢ at sunset` : 'Basket is empty — harvest ripe crops!', PANEL.x + 14, hy + 84, '600 12px system-ui, sans-serif', '#8a7a5c');

  text(ctx, 'HOW TO PLAY', PANEL.x + 14, PANEL.y + 606, '700 12px system-ui, sans-serif', '#7a5c2e');
  text(ctx, '1. Pick a seed, click a bed to plant it.', PANEL.x + 14, PANEL.y + 624, '600 11px system-ui, sans-serif', '#5c4a28');
  text(ctx, '2. Water it — dry soil stops growth.', PANEL.x + 14, PANEL.y + 640, '600 11px system-ui, sans-serif', '#5c4a28');
  ctx.fillStyle = 'rgba(90,60,20,0.12)';
  rr(ctx, areas.pause.x, areas.pause.y, areas.pause.w, areas.pause.h, 8); ctx.fill();
  text(ctx, 'Pause (P)', areas.pause.x + areas.pause.w / 2, areas.pause.y + 16, '700 12px system-ui, sans-serif', '#3a2c14', 'center');
  ctx.fillStyle = 'rgba(90,60,20,0.12)';
  rr(ctx, areas.mute.x, areas.mute.y, areas.mute.w, areas.mute.h, 8); ctx.fill();
  text(ctx, ui.muted ? 'Sound: Off (M)' : 'Sound: On (M)', areas.mute.x + areas.mute.w / 2, areas.mute.y + 16, '700 12px system-ui, sans-serif', '#3a2c14', 'center');
}

// ---- hover tooltip --------------------------------------------------------

/** What the plot under the mouse holds: crop, stage, soil and pest state. */
function drawPlotTooltip(ctx, world, ui) {
  const plot = world.plots[ui.hoverPlot];
  if (!plot) return;
  const lines = [];
  if (!plot.cropId) {
    const crop = CROP_BY_ID[world.selectedCrop];
    lines.push(`Empty bed — click to plant ${crop.name}`);
    lines.push(`Seeds in hand: ${world.seeds[crop.id]}  •  ${crop.growDays} days to grow`);
    if (!isInSeason(crop, seasonOf(world).id)) lines.push('Out of season: grows at half speed');
  } else {
    const crop = CROP_BY_ID[plot.cropId];
    const stage = growthStage(plot.progress);
    lines.push(`${crop.name} — ${STAGE_NAMES[stage]}${stage === 4 ? '' : ` ${Math.floor(plot.progress * 100)}%`}`);
    const soil = plot.moisture > 0.6 ? 'Soil: wet' : plot.moisture > 0.2 ? 'Soil: damp' : 'Soil: dry — water it!';
    lines.push(soil);
    if (plot.pest) lines.push('Pest here! Click to shoo it away');
    else if (stage === 4) lines.push('Click to harvest');
    else if (!isInSeason(crop, seasonOf(world).id)) lines.push('Out of season: grows at half speed');
  }
  const w = Math.max(...lines.map((l) => { ctx.font = '600 12px system-ui, sans-serif'; return ctx.measureText(l).width; })) + 24;
  const h = lines.length * 20 + 14;
  let x = (ui.mouseX ?? 0) + 18;
  let y = (ui.mouseY ?? 0) + 14;
  if (x + w > VIEW.width - 8) x = (ui.mouseX ?? w) - w - 12;
  if (y + h > VIEW.height - 8) y = (ui.mouseY ?? h) - h - 12;
  panel(ctx, x, y, w, h, 'rgba(40,30,12,0.92)');
  lines.forEach((line, i) => text(ctx, line, x + 12, y + 16 + i * 20, '600 12px system-ui, sans-serif', i === 0 ? '#ffe9a8' : '#fff'));
}

// ---- screens --------------------------------------------------------------

export function drawPlay(ctx, world, ui, time) {
  drawGarden(ctx, world, time, ui.hoverPlot);
  drawPanel(ctx, world, ui);
  drawHUD(ctx, world, ui.muted);
  if (ui.hoverPlot >= 0) drawPlotTooltip(ctx, world, ui);
  if (world.daySales) {
    const s = world.daySales;
    panel(ctx, VIEW.width / 2 - 190, 120, 380, 40 + s.lines.length * 20, 'rgba(255,253,245,0.96)');
    text(ctx, `Market: sold ${s.sold} crops for ${s.gained}¢`, VIEW.width / 2, 142, FONT_BIG, '#3a2c14', 'center');
    s.lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, 166 + i * 20, FONT_UI, '#5c4a28', 'center'));
  }
}

export function drawTitle(ctx, world, time) {
  drawGarden(ctx, world, time, -1);
  ctx.fillStyle = 'rgba(30,45,20,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 330, 130, 660, 430, 'rgba(255,253,245,0.97)');
  text(ctx, '🌱 Sprout & Seasons', VIEW.width / 2, 180, '700 40px Georgia, serif', '#3a6b2a', 'center');
  text(ctx, 'A year in your own garden', VIEW.width / 2, 216, '600 16px system-ui, sans-serif', '#7a5c2e', 'center');
  text(ctx, 'Plant seeds, water them, shoo the pests and sell your', VIEW.width / 2, 262, FONT_BIG, '#3a2c14', 'center');
  text(ctx, 'harvest — four seasons, six crops, one gardener: you.', VIEW.width / 2, 286, FONT_BIG, '#3a2c14', 'center');
  text(ctx, '★ Plant what the season loves — it grows twice as fast.', VIEW.width / 2, 322, FONT_UI, '#3a6b2a', 'center');
  text(ctx, '💧 Your can holds 12 waters. Refill it at the pond.', VIEW.width / 2, 346, FONT_UI, '#3a6b2a', 'center');
  text(ctx, '🪲 Pests nibble your crops. Click them to shoo them away.', VIEW.width / 2, 370, FONT_UI, '#3a6b2a', 'center');
  text(ctx, 'Mouse to plant, water & harvest  •  1–6 seeds  •  Space ends the day', VIEW.width / 2, 410, FONT_UI, '#5c4a28', 'center');
  ctx.fillStyle = '#4a7c3a';
  rr(ctx, VIEW.width / 2 - 130, 440, 260, 52, 12); ctx.fill();
  text(ctx, '▶  Start Gardening', VIEW.width / 2, 467, '700 18px system-ui, sans-serif', '#fff', 'center');
  text(ctx, 'Click anywhere or press Enter', VIEW.width / 2, 520, '600 12px system-ui, sans-serif', '#8a7a5c', 'center');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 180, 300, 360, 150, 'rgba(255,253,245,0.97)');
  text(ctx, 'Paused', VIEW.width / 2, 340, '700 28px Georgia, serif', '#3a2c14', 'center');
  text(ctx, 'Press P or click to keep gardening', VIEW.width / 2, 380, FONT_UI, '#5c4a28', 'center');
  text(ctx, 'M toggles sound', VIEW.width / 2, 406, '600 12px system-ui, sans-serif', '#8a7a5c', 'center');
}

export function gradeFor(score) {
  if (score >= 700) return 'S — Master Gardener';
  if (score >= 500) return 'A — Green Thumb';
  if (score >= 320) return 'B — Keen Grower';
  if (score >= 180) return 'C — Sprouting Gardener';
  return 'D — First Season';
}

export function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(30,45,20,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 300, 140, 600, 470, 'rgba(255,253,245,0.98)');
  text(ctx, '🎉 The Year Is Done!', VIEW.width / 2, 190, '700 34px Georgia, serif', '#3a6b2a', 'center');
  text(ctx, 'Four seasons of planting, watering and harvesting.', VIEW.width / 2, 224, FONT_UI, '#5c4a28', 'center');
  const rows = [
    ['Coins earned', `${world.stats.earned}¢`],
    ['Crops harvested', `${world.stats.harvested}`],
    ['Seeds planted', `${world.stats.planted}`],
    ['Times watered', `${world.stats.watered}`],
    ['Pests shooed', `${world.stats.pestsShooed}`],
    ['Final score', `${world.finalScore}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 268 + i * 34;
    text(ctx, label, VIEW.width / 2 - 200, y, FONT_BIG, '#3a2c14');
    text(ctx, value, VIEW.width / 2 + 200, y, '700 15px system-ui, sans-serif', '#3a6b2a', 'right');
  });
  text(ctx, gradeFor(world.finalScore), VIEW.width / 2, 500, '700 22px Georgia, serif', '#b8860b', 'center');
  text(ctx, 'Press Enter to garden another year', VIEW.width / 2, 556, FONT_UI, '#8a7a5c', 'center');
}

export { inRect };
