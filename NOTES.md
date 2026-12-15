# Notes — Twin Tide

- Fresh-authored for best-spot-the-difference-game-20261215-0400 ($100, deadline 2026-12-16T04:00Z).
- Scene rendering is seeded per level (mulberry32); both panels consume the same RNG
  sequence, so scattered detail (stars, sparkles, window lights) matches exactly and
  only the listed differences diverge.
- Differences are data (`game/src/levels.js`): id + centre + click radius + label.
  `scene.js` branches on the id when painting the twin (side 1).
- Screenshot states are built in: `game/index.html?shot=cover|level2|level3|complete`
  freezes the timer and pre-marks finds, so shots are reproducible real renders.
- `window.__game` exposes state/mark/hint/loadLevel for automated click tests.
- Sound is synthesised WebAudio; there are no binary assets in game/ at all.
