// Sprout & Seasons — entry point: game loop, screens, clicks and keys.
// The world simulates in world.js; this file only wires input to actions
// and draws the right screen each frame.
import { VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { createInput, keyActions } from './input.js';
import {
  TOOL_HARVEST, TOOL_PLANT, TOOL_SHOO, TOOL_WATER,
  buySeed, createWorld, endDay, harvestPlot, plantSeed, plotAt, pondHit,
  refillCan, shooPest, stepWorld, waterPlot,
} from './world.js';
import {
  SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE,
  drawOver, drawPause, drawPlay, drawTitle, hitTest,
} from './render.js';
import { freshShotWorld, stageTitleGarden } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selfTest = params.get('selftest') === '1';

const sounds = new SoundBank();
const input = createInput(canvas);
input.attach();

const ui = {
  screen: SCREEN_TITLE,
  hoverPlot: -1,
  mouseX: 0,
  mouseY: 0,
  muted: false,
  time: 0,
  titleWorld: stageTitleGarden(),
};

let world = createWorld(20261201);
let shotWorld = null;
if (shotName) {
  const staged = freshShotWorld(shotName);
  shotWorld = staged.world;
  ui.screen = staged.screen;
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
  document.title = `Sprout & Seasons — ${text}`;
}

function drainSounds() {
  for (const name of world.sounds) {
    if (typeof sounds[name] === 'function') sounds[name]();
  }
  world.sounds.length = 0;
}

function startGame() {
  world = createWorld(20261201 + Math.floor(Math.random() * 100000));
  ui.screen = SCREEN_PLAY;
  sounds.ensure();
  sounds.startMusic();
  setStatus('playing');
}

function doClick(x, y) {
  if (ui.screen === SCREEN_TITLE) { startGame(); return; }
  if (ui.screen === SCREEN_OVER) { startGame(); return; }
  if (ui.screen === SCREEN_PAUSE) { ui.screen = SCREEN_PLAY; return; }
  const hit = hitTest(x, y);
  if (hit) {
    if (hit.kind === 'endDay') { endDay(world); world.daySales = world.daySales; setTimeout(() => { world.daySales = null; }, 3500); }
    else if (hit.kind === 'pause') ui.screen = SCREEN_PAUSE;
    else if (hit.kind === 'mute') { ui.muted = sounds.toggleMute(); }
    else if (hit.kind === 'tool') world.tool = hit.tool;
    else if (hit.kind === 'selectCrop') { world.selectedCrop = hit.crop; world.tool = TOOL_PLANT; }
    else if (hit.kind === 'buy') buySeed(world, hit.crop);
    drainSounds();
    return;
  }
  if (pondHit(x, y)) { refillCan(world); drainSounds(); return; }
  const plotIndex = plotAt(world, x, y);
  if (plotIndex < 0) return;
  const plot = world.plots[plotIndex];
  // Smart action: a pest is shooed first, a ripe crop harvested next,
  // otherwise the active tool decides (plant on empty, water on thirsty).
  if (plot.pest) { shooPest(world, plotIndex); }
  else if (plot.cropId && plot.progress >= 1) { harvestPlot(world, plotIndex); }
  else if (world.tool === TOOL_WATER) { waterPlot(world, plotIndex); }
  else if (world.tool === TOOL_HARVEST) { harvestPlot(world, plotIndex); }
  else if (world.tool === TOOL_SHOO) { shooPest(world, plotIndex); }
  else if (world.tool === TOOL_PLANT) {
    if (!plot.cropId) plantSeed(world, plotIndex);
    else waterPlot(world, plotIndex);
  }
  drainSounds();
}

function doKeys(pressed) {
  for (const action of keyActions(pressed, world)) {
    if (action.type === 'endDay' && ui.screen === SCREEN_PLAY) {
      endDay(world);
      setTimeout(() => { world.daySales = null; }, 3500);
    } else if (action.type === 'pause') {
      if (ui.screen === SCREEN_PLAY) ui.screen = SCREEN_PAUSE;
      else if (ui.screen === SCREEN_PAUSE) ui.screen = SCREEN_PLAY;
    } else if (action.type === 'mute') {
      ui.muted = sounds.toggleMute();
    } else if (action.type === 'refill' && ui.screen === SCREEN_PLAY) {
      refillCan(world);
    } else if (action.type === 'tool' && ui.screen === SCREEN_PLAY) {
      world.tool = action.tool;
    } else if (action.type === 'selectCrop' && ui.screen === SCREEN_PLAY) {
      world.selectedCrop = action.crop;
      world.tool = TOOL_PLANT;
    }
  }
  if (pressed.has('Enter')) {
    if (ui.screen === SCREEN_TITLE || ui.screen === SCREEN_OVER) startGame();
  }
  drainSounds();
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  ui.time += dt;

  if (shotWorld) {
    // Frozen staged frame for screenshots: same renderer, fixed time.
    const frozen = 2.4;
    if (ui.screen === SCREEN_OVER) {
      drawPlay(ctx, shotWorld, ui, frozen);
      drawOver(ctx, shotWorld);
    } else {
      drawPlay(ctx, shotWorld, ui, frozen);
    }
    return;
  }

  const pressed = input.takePressed();
  if (pressed.size > 0) doKeys(pressed);
  const click = input.takeClick();
  if (click) doClick(click.x, click.y);

  // Arrow keys / WASD walk the gardener around the beds.
  if (ui.screen === SCREEN_PLAY) {
    const g = world.gardener;
    let dx = 0;
    let dy = 0;
    if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) dx -= 1;
    if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) dx += 1;
    if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) dy -= 1;
    if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      g.tx = Math.max(40, Math.min(880, g.x + (dx / len) * 90));
      g.ty = Math.max(120, Math.min(680, g.y + (dy / len) * 90));
    }
    stepWorld(world, dt);
    ui.mouseX = input.mouse.x;
    ui.mouseY = input.mouse.y;
    ui.hoverPlot = plotAt(world, input.mouse.x, input.mouse.y);
    if (world.finished && ui.screen === SCREEN_PLAY) {
      ui.screen = SCREEN_OVER;
      setStatus('season complete');
    }
    if (world.daySales && world.daySalesT === undefined) world.daySalesT = ui.time;
  }

  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (ui.screen === SCREEN_TITLE) drawTitle(ctx, ui.titleWorld, ui.time);
  else if (ui.screen === SCREEN_PLAY) drawPlay(ctx, world, ui, ui.time);
  else if (ui.screen === SCREEN_PAUSE) { drawPlay(ctx, world, ui, ui.time); drawPause(ctx); }
  else if (ui.screen === SCREEN_OVER) { drawPlay(ctx, world, ui, ui.time); drawOver(ctx, world); }
  requestAnimationFrame(frame);
}
frame.last = performance.now();

// ---- self test (?selftest=1): scripted play, results in #status -----------
if (selfTest) {
  window.addEventListener('load', () => {
    setTimeout(() => {
      const results = [];
      try {
        startGame();
        // Plant every crop once, water, force growth, harvest, buy, end days.
        const crops = ['carrot', 'lettuce', 'tomato', 'sunflower', 'pumpkin', 'frostberry'];
        for (const crop of crops) {
          if ((world.seeds[crop] ?? 0) <= 0) buySeed(world, crop);
        }
        crops.forEach((crop, i) => {
          world.selectedCrop = crop;
          if (!plantSeed(world, i)) results.push(`plant ${crop} FAILED`);
        });
        for (let i = 0; i < 6; i += 1) waterPlot(world, i);
        for (let i = 0; i < 6; i += 1) world.plots[i].progress = 1;
        for (let i = 0; i < 6; i += 1) { if (!harvestPlot(world, i)) results.push(`harvest ${crops[i]} FAILED`); }
        if (!buySeed(world, 'carrot')) results.push('buy FAILED');
        refillCan(world);
        // Natural growth path: plant, keep watered, step until it ripens.
        world.selectedCrop = 'carrot';
        world.sounds.length = 0;
        plantSeed(world, 10);
        let ripened = false;
        for (let s = 0; s < 400 && !ripened; s += 1) {
          if (s % 20 === 0) waterPlot(world, 10);
          stepWorld(world, 0.5);
          if (world.plots[10].progress >= 1) ripened = true;
        }
        if (!ripened) results.push('natural growth to ripe FAILED');
        if (!world.sounds.includes('ready')) results.push('ready chime missing');
        if (!world.floaters.some((f) => f.text.includes('is ready!'))) results.push('ready floater missing');
        // Play 25 days forward to reach the final summary.
        for (let d = 0; d < 25; d += 1) {
          for (let s = 0; s < 40; s += 1) stepWorld(world, 1);
        }
        if (!world.finished) results.push('game did not finish after 25 days');
        if (world.stats.harvested < 6) results.push('harvest count low');
        results.push(`coins=${world.coins} harvested=${world.stats.harvested} score=${world.finalScore} finished=${world.finished}`);
        // Render each screen once to catch draw errors.
        drawTitle(ctx, ui.titleWorld, 1);
        drawPlay(ctx, world, ui, 1);
        drawOver(ctx, world);
        results.push('render ok');
      } catch (err) {
        results.push(`ERROR: ${err && err.message}`);
      }
      setStatus(results.join(' | '));
      const div = document.createElement('div');
      div.id = 'selftest';
      div.textContent = results.join(' | ');
      document.body.appendChild(div);
    }, 300);
  });
}

requestAnimationFrame(frame);
