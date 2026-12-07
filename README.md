[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/luthfi130502/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/luthfi130502/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Charter

Fly the survey ship **SS Meridian** through the Verdan Reach and chart all
eight worlds orbiting the star Halcyon — then dock at Meridian Gate before
the 300-second mission clock runs out.

## How to play

- **Thrust** with WASD or arrow keys. Drift is real; fuel is not free.
- **Click a planet** to autopilot there. Hold **E** near a world to scan it,
  then keep holding E to harvest its resource.
- **Dock at Meridian Gate** (fly in slow and close) to refuel and sell cargo.
- **Beware** the asteroid belt and the shockwave rings of Pulsar Vey — both
  chew through hull.
- **Bonus:** scan the derelict SS Vagabond for recovered charts (+75 credits).
- **Win:** survey 8/8 worlds, then dock. **Lose:** hull destroyed, fuel
  exhausted adrift, or the clock expires.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files, and every sound is
synthesised in the browser with WebAudio.

## Screenshots

`?shot=start|play|end&seed=1` stages each scene (title, mid-expedition,
expedition lost) for a repeatable screenshot.
