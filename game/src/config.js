// Sprout & Seasons — configuration: canvas size, seasons, crops, economy.
// All tuning lives here so the rest of the game reads one source of truth.
export const VIEW = { width: 1280, height: 800 };

// One in-game day lasts this long in real seconds while playing.
export const DAY_SECONDS = 40;
export const DAYS_PER_SEASON = 5;

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', color: '#7ec850', sky: ['#bfe8a8', '#e8f7d8'], icon: 'blossom' },
  { id: 'summer', name: 'Summer', short: 'SUM', color: '#f2b705', sky: ['#ffe9a8', '#fff6d8'], icon: 'sun' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', color: '#e07b39', sky: ['#f7c98f', '#fbeed3'], icon: 'leaf' },
  { id: 'winter', name: 'Winter', short: 'WIN', color: '#7fb3d5', sky: ['#dfeef7', '#f4fafd'], icon: 'snow' },
];

export const WEATHER = {
  sunny: { name: 'Sunny', dryRate: 1.0, growth: 1.0 },
  cloudy: { name: 'Cloudy', dryRate: 0.6, growth: 0.9 },
  rainy: { name: 'Rainy', dryRate: 0.0, growth: 1.1 },
};

// Crops: growDays is how many watered days a crop needs from seed to ripe.
// inSeason lists the seasons where it grows at full speed; out of season it
// still grows, but at half speed — the season is the real planting choice.
export const CROPS = [
  { id: 'carrot', name: 'Carrot', seedCost: 4, sell: 9, growDays: 3, seasons: ['spring', 'autumn'], leaf: '#3f9e4d', fruit: '#e8822e', key: '1' },
  { id: 'lettuce', name: 'Lettuce', seedCost: 3, sell: 7, growDays: 2, seasons: ['spring'], leaf: '#6fbf4a', fruit: '#a8d94e', key: '2' },
  { id: 'tomato', name: 'Tomato', seedCost: 6, sell: 15, growDays: 4, seasons: ['summer'], leaf: '#2f7d32', fruit: '#d9382b', key: '3' },
  { id: 'sunflower', name: 'Sunflower', seedCost: 5, sell: 12, growDays: 3, seasons: ['summer'], leaf: '#4c8a3f', fruit: '#f7c948', key: '4' },
  { id: 'pumpkin', name: 'Pumpkin', seedCost: 8, sell: 22, growDays: 5, seasons: ['autumn'], leaf: '#3e7d32', fruit: '#e07b1f', key: '5' },
  { id: 'frostberry', name: 'Frostberry', seedCost: 7, sell: 18, growDays: 4, seasons: ['winter'], leaf: '#5b7fa6', fruit: '#7fb3e8', key: '6' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const CAN_MAX = 12;
export const START_COINS = 50;
export const START_SEEDS = { carrot: 4, lettuce: 3, tomato: 2, sunflower: 1, pumpkin: 1, frostberry: 0 };

// Garden geometry (logical pixels on the 1280x800 canvas).
export const GARDEN = { x: 24, y: 86, width: 868, height: 596 };
export const BEDS = { cols: 2, rows: 2, bedWidth: 400, bedHeight: 286, gapX: 44, gapY: 24, plotsCols: 3, plotsRows: 2 };
export const PLOT = { width: 118, height: 122 };
export const POND = { x: 700, y: 700, width: 168, height: 66 };
export const PANEL = { x: 908, y: 86, width: 348, height: 690 };

// Stage thresholds on growth progress 0..1.
export function growthStage(progress) {
  if (progress <= 0) return 0;
  if (progress < 0.34) return 1;
  if (progress < 0.67) return 2;
  if (progress < 1) return 3;
  return 4;
}

export const STAGE_NAMES = ['Empty', 'Sprout', 'Young', 'Growing', 'Ready!'];
