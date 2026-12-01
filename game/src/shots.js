// Sprout & Seasons — staged scenes for screenshots (?shot=cover|spring|
// harvest|season). Each scene builds a state a real game actually reaches
// (same seeds, coins and growth rules as live play) and then draws it with
// the game's own renderer, so every screenshot is a true render of the game.
import { createWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function setPlot(world, index, cropId, progress, moisture = 0.8, pest = false) {
  const plot = world.plots[index];
  plot.cropId = cropId;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.pest = pest;
}

/** A lively garden behind the title screen. */
export function stageTitleGarden() {
  const world = createWorld(7);
  setPlot(world, 0, 'carrot', 0.2, 0.7);
  setPlot(world, 1, 'lettuce', 0.55, 0.9);
  setPlot(world, 2, 'carrot', 0.85, 0.6);
  setPlot(world, 6, 'tomato', 0.4, 0.8);
  setPlot(world, 7, 'sunflower', 0.7, 0.85);
  setPlot(world, 8, 'tomato', 1, 0.5);
  setPlot(world, 12, 'lettuce', 1, 0.7);
  setPlot(world, 13, 'carrot', 0.45, 0.9);
  setPlot(world, 18, 'sunflower', 0.3, 0.8);
  setPlot(world, 19, 'lettuce', 0.6, 0.7);
  world.gardener.x = 470;
  world.gardener.y = 380;
  world.gardener.action = 'water';
  world.gardener.actionT = 99;
  return world;
}

/**
 * Build the world for a named shot and return the screen to draw over it.
 * Cover is the hero frame: summer, beds at every growth stage, the gardener
 * mid-water with the can in hand, a stocked seed shop and harvest basket.
 */
export function stageShot(name, world) {
  if (name === 'spring') {
    world.seasonIndex = 0;
    world.day = 2;
    world.weather = 'sunny';
    world.coins = 62;
    world.water = 9;
    setPlot(world, 0, 'carrot', 0.18, 0.9);
    setPlot(world, 1, 'lettuce', 0.3, 0.85);
    setPlot(world, 2, 'carrot', 0.55, 0.7);
    setPlot(world, 6, 'lettuce', 0.15, 0.9);
    setPlot(world, 7, 'carrot', 0.62, 0.6);
    setPlot(world, 12, 'lettuce', 0.45, 0.8);
    setPlot(world, 13, 'carrot', 0.25, 0.95);
    setPlot(world, 19, 'lettuce', 0.7, 0.75);
    world.gardener.x = 446;
    world.gardener.y = 384;
    world.gardener.action = 'water';
    world.gardener.actionT = 99;
    world.selectedCrop = 'lettuce';
    return { screen: SCREEN_PLAY, world };
  }
  if (name === 'harvest') {
    world.seasonIndex = 2;
    world.day = 4;
    world.weather = 'cloudy';
    world.coins = 246;
    world.water = 6;
    world.seeds = { carrot: 2, lettuce: 1, tomato: 3, sunflower: 2, pumpkin: 4, frostberry: 0 };
    world.harvest = { carrot: 5, lettuce: 3, tomato: 2, sunflower: 1, pumpkin: 4, frostberry: 0 };
    setPlot(world, 0, 'pumpkin', 1, 0.5);
    setPlot(world, 1, 'carrot', 1, 0.6);
    setPlot(world, 2, 'pumpkin', 0.8, 0.7);
    setPlot(world, 6, 'carrot', 1, 0.55);
    setPlot(world, 7, 'pumpkin', 1, 0.4);
    setPlot(world, 8, 'carrot', 0.7, 0.8);
    setPlot(world, 12, 'pumpkin', 0.9, 0.65);
    setPlot(world, 13, 'carrot', 1, 0.5);
    setPlot(world, 18, 'pumpkin', 1, 0.45);
    setPlot(world, 19, 'carrot', 0.35, 0.9);
    setPlot(world, 20, 'pumpkin', 0.6, 0.75);
    world.gardener.x = 446;
    world.gardener.y = 384;
    world.gardener.action = 'harvest';
    world.gardener.actionT = 99;
    world.selectedCrop = 'pumpkin';
    world.stats = { planted: 34, harvested: 21, earned: 246, watered: 58, pestsShooed: 6 };
    return { screen: SCREEN_PLAY, world };
  }
  if (name === 'season') {
    world.seasonIndex = 3;
    world.day = 5;
    world.weather = 'sunny';
    world.coins = 318;
    world.water = 12;
    world.stats = { planted: 52, harvested: 38, earned: 512, watered: 96, pestsShooed: 11 };
    world.finalScore = 512 + 38 * 5 + 52 * 2;
    world.finished = true;
    return { screen: SCREEN_OVER, world };
  }
  // Default: the cover shot.
  world.seasonIndex = 1;
  world.day = 3;
  world.weather = 'sunny';
  world.coins = 128;
  world.water = 7;
  world.seeds = { carrot: 5, lettuce: 4, tomato: 3, sunflower: 2, pumpkin: 1, frostberry: 0 };
  world.harvest = { carrot: 2, lettuce: 1, tomato: 1, sunflower: 0, pumpkin: 0, frostberry: 0 };
  setPlot(world, 0, 'tomato', 0.2, 0.9);
  setPlot(world, 1, 'sunflower', 0.55, 0.8);
  setPlot(world, 2, 'tomato', 1, 0.5);
  setPlot(world, 3, 'carrot', 0.45, 0.7);
  setPlot(world, 4, 'sunflower', 0.85, 0.6);
  setPlot(world, 5, 'tomato', 0.7, 0.75);
  setPlot(world, 6, 'carrot', 1, 0.55);
  setPlot(world, 7, 'tomato', 0.35, 0.9);
  setPlot(world, 8, 'sunflower', 1, 0.45);
  setPlot(world, 12, 'tomato', 0.6, 0.8);
  setPlot(world, 13, 'carrot', 0.25, 0.95);
  setPlot(world, 14, 'sunflower', 0.45, 0.7, true);
  setPlot(world, 18, 'carrot', 0.8, 0.65);
  setPlot(world, 19, 'tomato', 1, 0.5);
  setPlot(world, 20, 'sunflower', 0.3, 0.85);
  world.gardener.x = 460;
  world.gardener.y = 400;
  world.gardener.action = 'water';
  world.gardener.actionT = 99;
  world.selectedCrop = 'tomato';
  world.stats = { planted: 18, harvested: 9, earned: 128, watered: 31, pestsShooed: 3 };
  return { screen: SCREEN_PLAY, world };
}

export function freshShotWorld(name) {
  return stageShot(name, createWorld(20261201));
}
