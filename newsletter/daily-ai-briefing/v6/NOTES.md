# v6: scroll-driven, one palette (24 Dec 2026)
Replaces v5 after feedback: colours disliked, visuals did not move with the scroll, placement was off.

- Scroll position is the only clock. TRACK in scene.js lists, per beat, the camera, what must fit, and the state (step, slab, zoom, team size). Everything between beats is interpolated, so it plays backwards too.
- Palette: stone ground, white ceramic beads, graphite for limits (card, allowed error), one blue for the thing to watch. Pale blue = run once, deep blue = run twice.
- Placement: the scene measures the free space left by the words and fits the object into it. On phones the words sit below, on wide screens to the left. Beads thin out before they reach text.
- The canvas moves into the pinned section on screen, so it scrolls with the page and never lags behind it. Nothing renders while a list is on screen.
- Without WebGL or three.js the page falls back to plain stacked text.

Not tested on a real phone GPU. Daily pipeline waits for approval of the look.
