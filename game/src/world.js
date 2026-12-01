// Sprout & Seasons — the garden simulation: plots, crops, water, pests,
// weather, seasons, coins and the gardener. Pure state + rules; rendering
// lives in render.js and input in input.js.
import { BEDS, CAN_MAX, CROPS, CROP_BY_ID, DAYS_PER_SEASON, DAY_SECONDS, GARDEN, PANEL, PLOT, POND, SEASONS, START_COINS, START_SEEDS, WEATHER } from './config.js';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOO = 'shoo';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pixel rectangle of plot `index` (0..23) inside the garden. */
export function plotRect(index) {
  const perBed = BEDS.plotsCols * BEDS.plotsRows;
  const bedIndex = Math.floor(index / perBed);
  const bedCol = bedIndex % BEDS.cols;
  const bedRow = Math.floor(bedIndex / BEDS.cols);
  const within = index % perBed;
  const plotCol = within % BEDS.plotsCols;
  const plotRow = Math.floor(within / BEDS.plotsCols);
  const bedX = GARDEN.x + bedCol * (BEDS.bedWidth + BEDS.gapX);
  const bedY = GARDEN.y + bedRow * (BEDS.bedHeight + BEDS.gapY);
  return {
    x: bedX + 12 + plotCol * (PLOT.width + 10),
    y: bedY + 12 + plotRow * (PLOT.height + 10),
    width: PLOT.width,
    height: PLOT.height,
  };
}

export function bedRect(bedCol, bedRow) {
  return {
    x: GARDEN.x + bedCol * (BEDS.bedWidth + BEDS.gapX),
    y: GARDEN.y + bedRow * (BEDS.bedHeight + BEDS.gapY),
    width: BEDS.bedWidth,
    height: BEDS.bedHeight,
  };
}

export function createWorld(seed = 20261201) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows * BEDS.plotsCols * BEDS.plotsRows; i += 1) {
    plots.push({ cropId: null, progress: 0, moisture: 0.35, pest: false, sparkle: rng() * 6 });
  }
  return {
    rng,
    seed,
    seasonIndex: 0,
    day: 1,
    dayTimer: 0,
    weather: 'sunny',
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots,
    water: CAN_MAX,
    tool: TOOL_PLANT,
    selectedCrop: 'carrot',
    gardener: { x: GARDEN.x + GARDEN.width / 2, y: GARDEN.y + GARDEN.height - 60, tx: null, ty: null, facing: 1, walking: false, action: null, actionT: 0 },
    floaters: [],
    particles: [],
    sounds: [],
    stats: { planted: 0, harvested: 0, earned: 0, watered: 0, pestsShooed: 0 },
    message: '',
    messageT: 0,
    finished: false,
    finalScore: 0,
    daySales: null,
  };
}

export function seasonOf(world) { return SEASONS[Math.min(world.seasonIndex, SEASONS.length - 1)]; }
export function weatherOf(world) { return WEATHER[world.weather]; }
export function isInSeason(crop, seasonId) { return crop.seasons.includes(seasonId); }

export function growthRate(world, plot) {
  const crop = CROP_BY_ID[plot.cropId];
  if (!crop) return 0;
  const seasonFactor = isInSeason(crop, seasonOf(world).id) ? 1 : 0.5;
  return (seasonFactor * weatherOf(world).growth) / (crop.growDays * DAY_SECONDS);
}

export function plotAt(world, x, y) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) return i;
  }
  return -1;
}

export function pondHit(x, y) {
  return x >= POND.x && x < POND.x + POND.width && y >= POND.y && y < POND.y + POND.height;
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.6 });
}

function say(world, text) {
  world.message = text;
  world.messageT = 3;
}

export function gardenerGoTo(world, x, y) {
  world.gardener.tx = x;
  world.gardener.ty = y;
}

export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.cropId) return false;
  const crop = CROP_BY_ID[world.selectedCrop];
  if ((world.seeds[crop.id] ?? 0) <= 0) { say(world, `No ${crop.name} seeds — buy more in the shop!`); world.sounds.push('error'); return false; }
  world.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.progress = 0;
  plot.moisture = Math.max(plot.moisture, 0.4);
  plot.pest = false;
  world.stats.planted += 1;
  world.sounds.push('plant');
  const r = plotRect(index);
  gardenerGoTo(world, r.x + r.width / 2, r.y + r.height + 26);
  world.gardener.action = 'plant';
  world.gardener.actionT = 0.5;
  addFloater(world, r.x + r.width / 2, r.y + 8, `${crop.name} planted`, '#2f7d32');
  return true;
}

export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.cropId) return false;
  if (world.water <= 0) { say(world, 'Can is empty — click the pond to refill!'); world.sounds.push('error'); return false; }
  if (plot.moisture >= 0.99) { say(world, 'That soil is already soaked.'); return false; }
  world.water -= 1;
  plot.moisture = 1;
  world.stats.watered += 1;
  world.sounds.push('water');
  const r = plotRect(index);
  gardenerGoTo(world, r.x + r.width / 2, r.y + r.height + 26);
  world.gardener.action = 'water';
  world.gardener.actionT = 0.7;
  for (let i = 0; i < 14; i += 1) {
    world.particles.push({
      kind: 'drop', x: r.x + 14 + world.rng() * (r.width - 28), y: r.y + 6,
      vx: (world.rng() - 0.5) * 20, vy: 120 + world.rng() * 80, life: 0.7 + world.rng() * 0.3, max: 1,
    });
  }
  return true;
}

export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.cropId || plot.progress < 1) return false;
  const crop = CROP_BY_ID[plot.cropId];
  world.harvest[crop.id] += 1;
  world.stats.harvested += 1;
  world.sounds.push('harvest');
  const r = plotRect(index);
  gardenerGoTo(world, r.x + r.width / 2, r.y + r.height + 26);
  world.gardener.action = 'harvest';
  world.gardener.actionT = 0.5;
  addFloater(world, r.x + r.width / 2, r.y + 8, `+1 ${crop.name}`, '#b8860b');
  for (let i = 0; i < 10; i += 1) {
    world.particles.push({
      kind: 'spark', x: r.x + r.width / 2, y: r.y + r.height / 2,
      vx: (world.rng() - 0.5) * 160, vy: -40 - world.rng() * 90, life: 0.6 + world.rng() * 0.4, max: 1,
    });
  }
  plot.cropId = null;
  plot.progress = 0;
  plot.pest = false;
  return true;
}

export function shooPest(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  world.stats.pestsShooed += 1;
  world.sounds.push('shoo');
  const r = plotRect(index);
  addFloater(world, r.x + r.width / 2, r.y + 8, 'Pest shooed!', '#7a4a21');
  return true;
}

export function buySeed(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return false;
  if (world.coins < crop.seedCost) { say(world, `Not enough coins for ${crop.name} seeds.`); world.sounds.push('error'); return false; }
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  world.sounds.push('buy');
  return true;
}

export function refillCan(world) {
  if (world.water >= CAN_MAX) { say(world, 'The can is already full.'); return false; }
  world.water = CAN_MAX;
  world.sounds.push('water');
  say(world, 'Can refilled at the pond.');
  return true;
}

function rollWeather(world) {
  const roll = world.rng();
  world.weather = roll < 0.5 ? 'sunny' : roll < 0.8 ? 'cloudy' : 'rainy';
  if (world.weather === 'rainy') {
    for (const plot of world.plots) plot.moisture = 1;
    say(world, 'Rain showers — every bed is watered!');
  }
}

function spawnPests(world) {
  for (const plot of world.plots) {
    if (plot.cropId && plot.progress > 0.05 && plot.progress < 1 && !plot.pest && world.rng() < 0.12) {
      plot.pest = true;
    }
  }
  if (world.plots.some((p) => p.pest)) say(world, 'Pests in the garden! Click the bugs to shoo them.');
}

/** Sell the day's harvest at the market and advance to the next day. */
export function endDay(world) {
  let sold = 0;
  let gained = 0;
  const lines = [];
  for (const crop of CROPS) {
    const qty = world.harvest[crop.id];
    if (qty > 0) {
      sold += qty;
      gained += qty * crop.sell;
      lines.push(`${qty}× ${crop.name} — ${qty * crop.sell}c`);
      world.harvest[crop.id] = 0;
    }
  }
  world.coins += gained;
  world.stats.earned += gained;
  world.daySales = sold > 0 ? { sold, gained, lines } : null;
  if (gained > 0) world.sounds.push('coin');
  world.dayTimer = 0;
  world.day += 1;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.seasonIndex += 1;
    if (world.seasonIndex >= SEASONS.length) {
      world.finished = true;
      world.finalScore = world.stats.earned + world.stats.harvested * 5 + world.stats.planted * 2;
      world.sounds.push('win');
      return;
    }
    world.sounds.push('season');
    say(world, `${seasonOf(world).name} has arrived — check what grows best now!`);
  } else {
    world.sounds.push('dayEnd');
  }
  rollWeather(world);
  spawnPests(world);
}

/** Advance the simulation by `dt` seconds of play. */
export function stepWorld(world, dt) {
  if (world.finished) return;
  world.dayTimer += dt;
  const weather = weatherOf(world);
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    if (plot.cropId && plot.progress < 1) {
      if (plot.pest) {
        plot.progress = Math.max(0, plot.progress - 0.004 * dt);
      } else if (plot.moisture > 0.05) {
        const before = plot.progress;
        plot.progress = Math.min(1, plot.progress + growthRate(world, plot) * dt);
        if (before < 1 && plot.progress >= 1) {
          // A crop just ripened: celebrate it so the player notices.
          const r = plotRect(i);
          const crop = CROP_BY_ID[plot.cropId];
          addFloater(world, r.x + r.width / 2, r.y + 8, `${crop.name} is ready!`, '#b8860b');
          world.sounds.push('ready');
        }
      }
    }
    plot.moisture = Math.max(0, plot.moisture - (weather.dryRate * dt) / (DAY_SECONDS * 0.55));
    plot.sparkle += dt;
  }
  if (world.weather === 'rainy') {
    for (let i = 0; i < 2; i += 1) {
      world.particles.push({
        kind: 'rain', x: GARDEN.x + world.rng() * GARDEN.width, y: GARDEN.y - 10,
        vx: -20, vy: 320 + world.rng() * 120, life: 1.2, max: 1.2,
      });
    }
  }
  // Gardener walks toward the target point.
  const g = world.gardener;
  if (g.tx !== null && g.ty !== null) {
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    const speed = 280;
    if (dist < 6) { g.tx = null; g.ty = null; g.walking = false; }
    else {
      g.x += (dx / dist) * speed * dt;
      g.y += (dy / dist) * speed * dt;
      g.facing = dx >= 0 ? 1 : -1;
      g.walking = true;
    }
  }
  if (g.actionT > 0) {
    g.actionT -= dt;
    if (g.actionT <= 0) g.action = null;
  }
  for (const p of world.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) { f.y -= 26 * dt; f.life -= dt; }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.messageT > 0) world.messageT -= dt;
  if (world.dayTimer >= DAY_SECONDS) endDay(world);
}

export function panelHitAreas() {
  // Rows inside the right panel: seeds list starts below the tools block.
  const rows = [];
  CROPS.forEach((crop, i) => {
    rows.push({ crop, y: PANEL.y + 236 + i * 44, height: 40 });
  });
  return rows;
}
