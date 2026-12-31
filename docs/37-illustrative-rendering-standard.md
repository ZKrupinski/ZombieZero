# ZOMBIE ZERO — illustrated sprite rendering standard

Preserve approved cube silhouettes, modular components, motion, perspective, pivots,
identity and palettes. The target is an illustration-like matte graphic finish:
broad separated light/shadow planes, warm selective convex bevel highlights,
cooler shadow-facing surfaces, colored local seam AO, clean eye and material
readability at game scale. Never use thick external black outlines or noisy glossy
studio reflections. The style reference image is not a runtime animation cel.

The opt-in `tools/renewal/illustrative_material.py` shader uses actual model
normals, material palette, object-local bevels and occlusion. `ZZ_ILLUSTRATIVE_NPR=1`
enables it only in the existing source rig renderers. No runtime shader or
gameplay changes. Identical original pixel cels can share a new render; never
approximate different poses. The packer preserves original masks, atlas rects,
aliases, sparse slots, pivots and exact decoded alpha bytes. It validates
geometry before packing new RGB; antialias fringes of sparse death fragments
must match within 1.5 px. All masks remain byte-identical to the approved base.

```sh
python tools/renewal/render_illustrative_batch.py --out /path/to/persistent/master --workers 3 --threads 2 --samples 10
python tools/renewal/pack_illustrative_exact.py --frames /path/to/persistent/master --report /path/to/pack-qa.json --resume
python tools/renewal/calibrate_illustrative_hair.py
python tools/bake-mascot-face-mosaic-v740.py
python tools/renewal/verify_illustrative_alpha.py --base HEAD
python tools/renewal/build_enemy_contact_profiles.py --verify
node tests/renewal-resources-staging.test.cjs
node tests/new-boss-resources-stage.test.cjs
```

Use durable working storage, resume markers, isolated bounded CI shards and
per-shard artifacts so an interrupted computer cannot lose confirmed work.
Only art assets, source generation scripts, exact manifests and static painted
hair luminance anchors change. No stage-load dimensions, decoded working-set
budget, collider, game rule, saved game, menu behavior or animation timing changes.
