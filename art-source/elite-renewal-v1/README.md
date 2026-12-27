# New elite art production E01–E18 — isolated staging
Canonical design: unified v2.1 design bible, chapters 13 and 16. No public game integration or release in this branch; actual gameplay mechanics and physical FPS remain unverified.

## Source and asset contract
- 18 editable parametric Blender models: cube mascot faces with rounded-square eye geometry; original object-specific materials, housing shapes and independently attached limb/gimmick parts.
- V26-derived front-elevated 72mm perspective. Each atlas contains 8×7 cells (idle/front/left/right/attack/hit/death) at 168×168 RGBA. Left/right are actual separately rendered poses, not mirroring. Separate 8-frame critical strip; last death/critical cell intentionally transparent. Actual 3D breakup uses eight colored shell fragments plus independent physical parts.
- Signature bitmap props: 4×96 RGBA cells per type; metadata timings, active event index 3, actual active 3D part centers, and neutral foot-contact projection. Sounds, additive bloom, collisions, new attacks, damage and progression are future integration, not supplied by a bitmap.
- Keep the original renderer's full-cell 56×56 logical-pixel scale. For the new assets take draw origin from target ground XY minus measured neutral contact pixel XY × 56/168. This avoids vertical floating caused by bottom-aligning transparent cell margin. Root world pivot is also retained. Existing collision/rule values stay untouched.
- Decoded memory: one 1344×1176×RGBA atlas ≈6.03 MiB, 8×168 critical strip ≈0.86 MiB, 4×96 prop strip ≈0.14 MiB. All 18 simultaneously ≈126 MiB. Later runtime must decode only active stage species, retain about 7–21 MiB for 1–3 elite types, release inactive resources and use original compatible atlas on failure; no eager preloading or game rule changes in this staging code.
- The isolated preview draws the exact 56px full-cell game size next to enlarged art. CI validates alpha/frame bounds and checksums, motion-row distinctness and centroid continuity, measured sockets/anchors, browser rendering, a 3-species 144-actor/6-ball draw-only stress and a deliberately missing asset fallback test. This is not full gameplay or phone FPS QA.

## Reproduce
```sh
blender -b --factory-startup -t 3 --python art-source/elite-renewal-v1/build_elites.py -- --out ./renders --ids 1,2,3,4,5,6 --size 168 --samples 24 --threads 3 --blend
blender -b --factory-startup -t 2 --python art-source/elite-renewal-v1/signature_props.py -- --out ./fx --ids 1,2,3,4,5,6 --size 96 --samples 16 --threads 2
blender -b --factory-startup -t 2 --python art-source/elite-renewal-v1/signature_sockets.py -- --out ./fx --ids 1,2,3,4,5,6 --size 168 --samples 1 --threads 2
python art-source/elite-renewal-v1/pack.py --input ./renders --out ./packed --fx ./fx --sockets ./fx/signature-sockets.json
```

Blender 4.3+, Python Pillow, optional FFmpeg for combined proof. `--rows attack,death` and `--force` support targeted QA rerender. Rendering skips already-written complete frame cells; packer accepts only complete sets. Concept originals are preserved unchanged in design bible.
