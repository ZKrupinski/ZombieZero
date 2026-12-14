# Soccer pitch material and lighting pass
All ten match bitmaps are still 960×1520. Lighting, rail emitters and material
reflection are baked into the existing WebP; there are no lighting draw calls,
new texture requests, or changes to either goal or collision geometry.
The deck still requests and decodes only the current planned match's pitch.

To reproduce, extract v697 (9f0a9b760a316fbfeac5429b763f9af98e57ec6e)
`dist/soccer-pitches` to a temporary input directory, then run:
`python tools/bake-soccer-pitch-light-v698.py /path/to/v697/soccer-pitches art-source/soccer-material-atlas-v698.webp /path/to/output`
(Pillow and NumPy required.)
