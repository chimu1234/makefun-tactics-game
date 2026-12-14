# Sproutfall Tactics — stand in the sun to charge, or shade your bloom and starve: 5 missions, 4 heroes, 5 pest types

![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/chimu1234/makefun-tactics-game/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/chimu1234/makefun-tactics-game/reward.svg)

Bounty: [make.fun bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game that plays offline in desktop
Chrome from its own files — open `game/index.html`, no network, no build step.

**5 missions · 4 heroes · 5 pest types · 4 signature skills · 2 objective
types.** Every count is computed from the content tables in
`game/src/heroes-pests-missions.js` (`COUNTS`) and quoted from there in the
footer of every screen, so the numbers never drift from the shipped game.

## The one tradeoff: stand in the sun to charge, or shade your bloom and starve

A two-column **sunbeam** sweeps the greenhouse grid, shifting one column
every round (telegraphed with a SUN arrow). Gardeners standing in it gain
charge and heal; pests standing in it scorch. But the beam rarely covers
the Mother Bloom — chase the light for power, or stay in the shade and
body-block the pests hunting her. Every system feeds that decision:
sunbeam charge fuels signature skills, skills and **Water** grow vine
walls, walls redirect pest movement, and red **! intent** markers show
exactly who each pest plans to bite before it acts.

## How it plays

- **Grid tactics:** 9x7 greenhouse, click a gardener, blue tiles are the
  BFS move range, red tiles are strike range. Undo a move before acting.
- **Deterministic forecast:** hovering a pest shows exact damage, KO,
  armor / thorn-cover reductions and counterattack. 100% hit, no hidden
  RNG — the forecast never lies.
- **Grow your own cover:** Water turns soil into a sprout; next round it
  is a 3-HP vine wall that blocks movement. Beetles chew through, moths
  fly over.
- **4 heroes:** Pruner Pip (melee Shear Arc), Sprinkler Sue (Rain Arc
  splash + Wet), Pollen Bard Bea (Bloom Song heal + Pollinate), Seed
  Slinger Sam (long-range Seed Bomb knockback).
- **5 pest types:** Aphid swarm, armored Beetle, flying Moth, slime Slug
  (leaves you Wet), and the Queen Aphid, who spawns an aphid every round
  she lives.
- **5 missions, teach to test:** First Sunbeam, Grow Your Walls, Moths
  Over the Glass, Hold the Bloom (protect 6 rounds), The Queen Arrives.
  Star ratings and progress save in localStorage; Cozy / Thorny difficulty.
- **Terrain:** pots block, thorn bushes give cover (-1 damage taken),
  water channels slow movement, vine walls are player-grown.
- **Feel:** bobbing gardeners, hit shake, leaf-particle KOs, floating
  damage numbers, round banners, WebAudio blips with a mute toggle.
- **Controls:** mouse, or arrows + Enter, 1-4 select hero, E end turn,
  Esc deselect.

## Source outline

- `game/src/heroes-pests-missions.js` — content tables and all unit art
- `game/src/sunbeam-vine-rules.js` — moving sunbeam, vine walls, BFS, damage
- `game/src/pest-intent-ai.js` — telegraphed intent scoring and pest turns
- `game/src/board-forecast-ui.js` — board, forecast-KO panel, input, sound,
  mission select, and the greedy auto-player used to playtest all 5 missions
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the kit's `buildDossier`

## Playtest proof

The built-in greedy auto-player (`?autoplay=1`) clears all 5 missions end
to end on Cozy: rounds 2 / 4 / 3 / 5 / 4, Mother Bloom standing every time.
