# Elite renewal v1 — SOURCE CHECKPOINT (E01–E18)

Concept references: official integrated design bible, chapter 13 and signature action chapter 16. The current production assets are not yet approved for the live game. These source tools create parametric editable 3D geometry and individual pose rigs for 18 new designs, not warped concept images. The assets will be added only after the 168px alpha/frame and visual QA gates. No existing runtime, balancing, progression, or deploy file has changed.

Render:
```sh
blender -b --factory-startup -t 3 --python art-source/elite-renewal-v1/build_elites.py -- --out ./renders --ids 1,2,3,4,5,6 --size 168 --samples 24 --threads 3 --blend
python art-source/elite-renewal-v1/pack.py --input ./renders --out ./packed
```

Install Blender 4.3+ and Pillow for the external Python command. The renderer uses true 3D models, transparent film, no floor, V26-derived fixed perspective, 8 poses per motion, independently rendered left and right, hit expression, 8 actual shell fragments, normal + critical death strips. It supersamples and downsamples to 168 px. Each model can be resumed per frame. The packer emits a full-cell RGBA atlas and critical strip, exact midpoint/foot anchor, per-frame alpha bounds and hashes, preview, actual scale view, and proposed signature clip timing with event/counterplay contract. Only full rendered models are packed. Separate gameplay VFX and attack implementation are not done by these pose resources. Final death frame intentionally blank.

This checkpoint is **work in progress** and design review required before integration. Do not merge or ship the source-only checkpoint as finished assets.
