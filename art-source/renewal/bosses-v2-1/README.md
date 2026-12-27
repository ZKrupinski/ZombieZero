# ZOMBIE ZERO · New Boss Production Resources v2.1
**Status: staging only.** No gameplay loader, spawn schedule, collision, progression,
or balance is altered. Do not deploy a staging branch as the live game.

## Approved design references
docs/36-zombie-renewal-design-v2/README.md §14/16 and art/enemy-concepts:
B01 fridge, B02 CRT, B03 vending, B04 scrap crusher, B05 washing machine,
B06 dump truck, B07 gumball machine, B08 piano, B09 street sweeper,
B10 claw machine, B11 suitcase titan, B12 AC unit. Each has independently
authored mesh geometry, distinct signature mechanisms and material colors.
The shared face uses sculpted puffy ivory eyes, tiny red square pupils,
inward angled brows, cheeky fanged mouth; body planes retain a rounded
cube aesthetic with contact AO. No concept-sheet cutouts or reused mirrored
sprite frames.

## Reproducible Blender render
Blender 4.3.2 CPU Cycles; Standard color, 72 mm perspective lens, 28° elevation,
actual 3D root facings 0° / −32° / +32°. Every pose is preflight-projected to
guarantee conservative safe margins under a single fixed camera and ground
anchor per boss. 320px supersampling maps down to 256px runtime cells.
The editable geometry hierarchy and script-driven pose controls are saved
as individual .blend files. The source script is the motion authoring master.
No cast shadow is baked. Game camera uses the existing stage scale, separate
runtime shadow and effects.

Run these commands with Blender and Pillow available:

    blender -b --factory-startup -t 3 --python render_bosses.py -- --out ./frames --ids B01,B02,B03,B04,B05,B06,B07,B08,B09,B10,B11,B12 --size 256 --render-percent 125 --samples 32 --threads 3 --save-models
    blender -b --factory-startup -t 3 --python render_props.py -- --out ./frames --ids B01,B02,B03,B04,B05,B06,B07,B08,B09,B10,B11,B12 --size 128 --samples 24 --threads 3
    python pack_bosses.py --frames ./frames --out ./deliverable

## Sprite atlas contract
Per completed boss:
- main: 2048×1280, 8 columns × 5 rows, idle/front/left/hit/death;
- right: 2048×256, true right-facing 8 cells (not horizontal mirroring);
- actions: 2048×768, 3 rows: signature attack A, action B, critical death;
- props: 1024×128 or 1024×384, 128×128 cells, 8-frame separate actual rendered
  prop loops; variants B01/B02/B03/B07 are physically separate color renders.
- per-model manifest contains per-frame safe alpha bounds, fixed foot pivot,
  suggested display height, action phases/event sockets/cooldown proposals,
  frame/atlas hashes, and decoded WebP alpha-equality checks.

The pose assets are a visual resource; special attacks' damage, trajectories,
additional NPCs and AI are **not** implemented. Actual game runtime QA must
be performed separately when approved. Existing save data and game rules
remain untouched. Asset implementation may use actor transform for stage
translation but never scales sprites frame-by-frame.

Original transparent master PNGs and Blender model files are retained in the
deliverable archive; compact WebP assets stage separately.
