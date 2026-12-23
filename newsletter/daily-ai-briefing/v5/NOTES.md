# v5: one body of beads (24 Dec 2026)
Files: v5/index.html (content), v5/scene.js (three.js r160, custom shaders).

## Idea
One set of 78k to 130k lit beads rearranges into each story. No separate worlds, no boxes or bars, no newspaper layout.
Order: one full-screen picture, then a reading sheet in the same colour. One focal point per screen, strongest story first, strong scene again near the end.

## Techniques
- Positions are computed in the vertex shader from a 4D low-discrepancy seed, so shapes stay even and fewer beads thin them evenly.
- Sphere impostors, per-bead shadow lookups from a depth map, soft contact shadow on the floor, colour bounce from the ground.
- Morphs are staggered per bead with a swirl in transit. Rendering stops while text covers the canvas.
- Quality drops by itself (pixel ratio, then bead count) if frames run over 24 ms.
- Type: Mona Sans, using its width axis. Colour: one flat field per story, contrast 6.7:1 or better.

## Each visual is the mechanism
- GLM-5.4: layer counts come from its config.json (26, 28 x 2, 24).
- Ruskin: 25 slabs = 397B weights at half a byte each, over 8 GB. Estimate, labelled as such.
- infer-climb: 0.01 tolerance over a 0.000004 peak = 2,500x zoom.
- SMAT: binary splitting up to the paper's peak of 147 agents.

## Sources that worked
Hacker News via hn.algolia.com (comments containing github.com, sorted low points first), export.arxiv.org API, huggingface.co/api/daily_papers, GitHub repository search by created date.
Blocked here: metr.org, kimi.ai, vectorware.com, openai.com, deepmind.google.

## Not done
Not tested on a real phone GPU. No daily pipeline yet: waiting for approval of the look.
