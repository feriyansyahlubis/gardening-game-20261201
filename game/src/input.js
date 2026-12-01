// Sprout & Seasons — keyboard and mouse input, mapped to logical canvas
// coordinates. The game owns no DOM buttons: every click is hit-tested here.
import { CROPS, VIEW } from './config.js';
import { TOOL_HARVEST, TOOL_PLANT, TOOL_SHOO, TOOL_WATER } from './world.js';

export function createInput(canvas) {
  return {
    canvas,
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    click: null, // {x, y} consumed by the game loop once per frame
    pressed: new Set(), // keys pressed since last frame, consumed once
    attach() {
      const toLogical = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((clientX - rect.left) / rect.width) * VIEW.width,
          y: ((clientY - rect.top) / rect.height) * VIEW.height,
        };
      };
      canvas.addEventListener('pointermove', (e) => {
        const p = toLogical(e.clientX, e.clientY);
        this.mouse.x = p.x;
        this.mouse.y = p.y;
      });
      canvas.addEventListener('pointerdown', (e) => {
        const p = toLogical(e.clientX, e.clientY);
        this.mouse.x = p.x;
        this.mouse.y = p.y;
        this.mouse.down = true;
        this.click = p;
      });
      window.addEventListener('pointerup', () => { this.mouse.down = false; });
      window.addEventListener('keydown', (e) => {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
        if (!e.repeat) this.pressed.add(e.code);
        this.keys.add(e.code);
      });
      window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });
    },
    takeClick() { const c = this.click; this.click = null; return c; },
    takePressed() { const p = this.pressed; this.pressed = new Set(); return p; },
  };
}

/** Translate pressed keys into game commands. Returns a list of actions. */
export function keyActions(pressed, world) {
  const actions = [];
  for (const code of pressed) {
    if (code === 'Space') actions.push({ type: 'endDay' });
    else if (code === 'KeyP' || code === 'Escape') actions.push({ type: 'pause' });
    else if (code === 'KeyM') actions.push({ type: 'mute' });
    else if (code === 'KeyR') actions.push({ type: 'refill' });
    else if (code === 'KeyQ') actions.push({ type: 'tool', tool: TOOL_WATER });
    else if (code === 'KeyE') actions.push({ type: 'tool', tool: TOOL_HARVEST });
    else if (code === 'KeyF') actions.push({ type: 'tool', tool: TOOL_SHOO });
    else if (code === 'KeyT') actions.push({ type: 'tool', tool: TOOL_PLANT });
    else if (code.startsWith('Digit')) {
      const crop = CROPS.find((c) => c.key === code.slice(5));
      if (crop) actions.push({ type: 'selectCrop', crop: crop.id });
    }
  }
  return actions;
}
