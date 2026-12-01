# Sprout & Seasons 🌱

[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/feriyansyahlubis/gardening-game-20261201/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/feriyansyahlubis/gardening-game-20261201/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original 2D gardening game for the [make.fun](https://make.fun) **best gardening game** bounty (`best-gardening-game-20261201-2200`). Pure canvas, no libraries, no network requests — every pixel and sound is drawn and synthesised by the game's own code.

## Play

You are the gardener of a small plot through a full year — Spring, Summer, Autumn, Winter — five days a season.

- **Plant** — pick a seed (keys `1`–`6` or the seed shop) and click a bed.
- **Water** — your can holds 12 waters; dry soil stops growth. Refill it at the pond.
- **Harvest** — ripe crops go to your basket and sell at the market when the day ends.
- **Pests** — bugs nibble your crops; click them to shoo them away.
- **Seasons matter** — every crop has seasons it loves and grows twice as fast in. Carrots like Spring and Autumn, tomatoes and sunflowers love Summer, pumpkins rule Autumn, frostberries brave Winter.
- **Weather** — sunny days dry the soil fast, rain waters every bed for free.

End the day with `Space` (or the End Day button). After Winter's last day you get your year-end report and a gardener grade.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Open http://localhost:8080 in a desktop browser. No build step, no network.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — canvas size, seasons, crops, economy
- `game/src/world.js` — garden simulation (plots, growth, water, pests, weather, market)
- `game/src/render.js` — all drawing: beds, plants at every stage, the gardener with her watering can, HUD, season calendar
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio sound effects and music, synthesised
- `game/src/shots.js` — staged scenes for the screenshots
- `game/src/main.js` — game loop and screens
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
