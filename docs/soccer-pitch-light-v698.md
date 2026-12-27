# Soccer pitch material and lighting pass
All ten match bitmaps are still 960×1520. Lighting, rail emitters and material
reflection are baked into the existing WebP; there are no lighting draw calls,
new texture requests, or changes to either goal or collision geometry.
The deck still requests and decodes only the current planned match's pitch.

To reproduce, extract v697 (9f0a9b760a316fbfeac5429b763f9af98e57ec6e)
`dist/soccer-pitches` to a temporary input directory, then run:
`python tools/bake-soccer-pitch-light-v698.py /path/to/v697/soccer-pitches art-source/soccer-material-atlas-v698.webp /path/to/output`
(Pillow and NumPy required.)

## v699 spotlight and surface wear
Bake the v699 pass with
`python tools/bake-soccer-spotlight-wear-v699.py /path/to/v698/soccer-pitches /path/to/output`.
The v698 inputs are available at commit 07f932efd083a733401c37c7a35c8b953d9e83e5.
Each pass retains both wheel-lane baselines, field markings, original geometry,
and the existing match-only image request. Wear and lighting are decorative.
