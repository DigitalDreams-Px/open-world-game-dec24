# open-world-game-dec24

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/DigitalDreams-Px/open-world-game-dec24/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/DigitalDreams-Px/open-world-game-dec24/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Saltwind Courier** — an open-world delivery adventure across the isle of
Vessalia. You are the new courier for the Saltwind depot at Brinehaven
Harbour. Six parcels are waiting, and each one carries you further across the
island: up the coast road to Brinewatch Lighthouse, east through the pine
forest to Pinefall Village, south past Lake Mirren to Windmill Hill, on to the
spice stalls of Embermarket Town, across the red Duneveil desert to its oasis,
and finally north to the Sunspire Observatory before the stars come out.

## The world

- **10 named landmarks** — harbour, lighthouse, pine village, windmill, lake
  ferry, market town, ruined towers, desert oasis, observatory and a wrecked
  salt barge at Gullrock Cove — joined by a road network you can cross on
  foot or on the Brasshopper steam trike.
- **6 sequential deliveries**, each picked up from a named person and carried
  to another, with a task card, dotted ground trail, compass, minimap route
  and a full parchment map (M) with a courier ledger.
- **Living island** — wandering townsfolk, grazing sheep, gulls, a sailing
  boat, drifting cloud shadows, a full day cycle (dawn to starry night, with
  lit lamps and a sweeping lighthouse beam) and passing weather fronts.
- **Collectibles** — sun-coins scattered along the roads and moonherbs in the
  forest and desert, plus gold for every delivery.
- **Original synthesised sound** — WebAudio oscillator chimes, a delivery
  bell arpeggio, the trike's puttering engine and harbour ambience. No audio
  files, no external assets, zero network requests.

## How to play

| Input | Action |
| --- | --- |
| WASD / arrow keys | Walk or ride |
| Shift | Sprint on foot / boost the trike |
| E | Collect a parcel, deliver it, mount or dismount the trike |
| M | Full map and courier ledger |
| Mouse | Hold to steer toward the cursor; wheel zooms |
| N | Mute / unmute sound |
| Enter | Start, or free-roam after finishing |
| R | Ride the route again after finishing |

Follow the brass dots on the ground, the dashed route on the minimap and the
gold star. When the ledger is complete you can free-roam the whole island.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is plain static files under `game/` with no build step — any static
HTTP server works, and it plays fully offline in desktop Chrome.

To build the make.fun dossier (copies `game/` and `screenshots/` to the
output directory and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node.js 22.18 or later. MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
