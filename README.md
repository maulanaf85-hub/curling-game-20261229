# BUTTON STORM — championship curling

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/maulanaf85-hub/curling-game-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/maulanaf85-hub/curling-game-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

**BUTTON STORM — sweep −42% friction, −50% curl · 32 rival skips · 16 arenas ·
48 strategy cards · 24 upgrades · 60 feats · 5 modes · 10 ends · 16 stones**

A complete, original, offline HTML5 curling game. Open `game/index.html` in a
desktop browser, or serve the folder with any static file server. No network
requests, no build step, no dependencies, no audio or image files — every
sound is procedural WebAudio and every pixel is canvas.

## The game

- **Real curling**: 8 stones per team (16 in play), house rings and button,
  hammer to the loser of each end, blank ends keep the hammer, hog-line,
  back-line and sideline removal, the five-rock free-guard rule, and scoring
  where only the closest stone's team counts.
- **Real physics**: pebbled-ice friction, rotation-driven curl that grows as
  the stone slows, near-elastic stone-on-stone collisions with spin transfer.
  Draw, guard, freeze, raise, take-out and peel weights all play differently.
- **Sweeping that matters**: hold `S` or scrub the mouse and the brush trail
  polishes the lane — friction drops 42% and curl straightens by 50%, live,
  with two sweepers, ice spray and broom audio.
- **A rival skip who thinks**: the AI reads the house, chooses draw / guard /
  take-out / freeze / raise / peel by end, score and hammer, then searches
  hundreds of simulated deliveries. 32 named rivals, skill 42–94%.
- **5 modes**: Championship (8 ends), Tournament (8 rounds through the
  32-rival ladder), Marathon (full 10 ends + extra end), 24 Last-Stone
  Puzzles, and Practice & Tutorial with a coach overlay.
- **Depth between ends**: draft 1 of 48 strategy cards, earn 24 upgrades,
  chase 60 feats. 16 arenas each bend friction and curl differently.
- **Polish**: house-cam inset, predicted curl line, counting-stone glow,
  shot calls, replay (`R`), procedural rumble/clack/swish/chime audio.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Aim the delivery line |
| Drag back + release, or `SPACE` | Throw (drag length = weight) |
| `W` / `S` arrows, `↑` / `↓` | Fine weight control |
| `Q` / `E` | In-turn / out-turn rotation |
| Hold `S` or scrub mouse while sliding | **Sweep** |
| `1`–`5` | Switch mode |
| `R` replay · `C` house-cam · `H` help · `M` mute | |

## Layout

- `game/` — the playable static game (`index.html` + `src/` modules split by
  job: config/arenas/rivals/cards, stone physics, AI skip, WebAudio, render,
  match engine).
- `screenshots/` — four real renders of the game (cover: hammer stone being
  swept into a crowded house in end 7).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
