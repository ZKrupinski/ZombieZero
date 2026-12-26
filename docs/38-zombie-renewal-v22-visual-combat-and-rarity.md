# ZombieZero modular renewal V22 — staging only

This is the next visual QA candidate after the initial A/B Android test. It is NOT the public game and must not replace the public test APK or merge to main before physical Android review. The user reacted positively to the revised AO/curvature design comparison; this is not authorization to deploy.

## Art direction
- Retain the original green square mascot shape, original-like mild perspective (72mm camera), red canonical shirt, larger eyes and inward-lengthened brow, short forward-facing rectangular arms.
- Retain all approved modular design options. Add a **shallow** rounded plane crown and edge radius, mild baked short-range contact AO/curvature, directional lighting gradients. Head crown .021, radius .094; AO distance .14 and 24% weight. No runtime AO filter, no new gameplay collider.
- All V22 raw renders come from exact Blender 4.3.2 source commit `cb724a92d1cd1665a576239bb5f0382ff2d389e6`, render run [51999298559](https://github.com/ZKrupinski/ZombieZero/actions/runs/51999298559). No earlier raw assets mixed.
- Walk 36 outfits × 36 expressions × 18 hairstyles (6 extra muted square-lid recolors of the exact same shape) × 8 skin shades = 186,624 potential appearances across directions. Wardrobe banks stay bounded. Cosmetic styles expand at stage 4, 9, 16; stage 28 increases rarity gently. Canonical mascot remains prevalent. No damage, spawn/collision, acquisition or save rules changed; Soccer retains team clothing/skin contrast.

## Motion
- Every actor with visual recoil, including named expressions, uses a squint/open-mouth reaction (A29 with lid raised + tiny pink cube), followed by A26 X-eye recovery. Prior named-expression skip removed.
- Normal / critical death: face briefly reacts, 8 irregular pieces tumble radially, cap and small pink brain separate, limbs spread; shared gold/white burst sprites peak at the impact frame, then fade; no 2-half split.
- Death reference body height stays **58.33px on the same logical canvas** (112px atlas normal body × 100/192 scale instead of 140 × 100/240). Raw reference height 74px, so atlas still samples above source; no native source loss, crop loss or collider movement. Separate A08/A28 skin-tone face masks remove full-face-sheet mask decode; texture dimensions <=4096.
- See [actual renderer motion probe](renewal-qa-v22/actual-motion-probe.png) (walk, 2 hit frames, 3 normal and 3 critical death samples; actual game rendering functions, not a drawn mockup). [Swarm stage 1](renewal-qa-v22/swarm-stage-01.png) captures the predominantly original basic look.

## Verification / resource provenance
- 65 raw render batches, 8 shards; 559,872 unique walk variant samples, 864 body cells, 108 face cells, 54 hair cells.
- Hit 184 cells, brain 736, death 1,488 (including 16 shared burst cells); 3,437 logical cells, 12 explicit transparent cells. Exact crop/alpha guard and lossless atlas deduplication verified. 311 textures, 11,667,304 bytes under 12MB budget; decode total 77,719,296 bytes, active 12-outfit bank raw decode about 44.8 MiB before game caches. See [optimization report](renewal-qa-v22/optimization.json).
- Repack source `7b4d5767f54206a3d54d618d15dd72f48ae8e84f`, [verified artifact](https://github.com/ZKrupinski/ZombieZero/actions/runs/52000655447/artifacts/17932596277), SHA-256 3a4c94feb314e3315a04fc340460de6a4857058407994a12a96c3d4d94560bc9. Browser asset verification from this exact ZIP.
- Actual mobile Chromium 158 (450×710, DPR1), disposable save only: CAMPAIGN 16, SWARM 64, DEFENSE 64, ENDLESS 13 green actors; Soccer green team 52 draws; no JS errors or renewal asset HTTP errors. 9/9 actual renderer outputs verified, including correct faces 29 and 26 and normal/critical death paths. No real device FPS claim. Local test initially lacked unrelated generated v457 impact atlas; standard source packer then generated it and release/QA APK workflows already generate it. See [browser evidence](renewal-qa-v22/actual-modes.json).
- Local regression: **336/336** after workflow prerequisites. Dedicated isolated APK must build and sign with app ID com.rebeltree.zombieballs.renewalqa; no public save overwrite. Actual Android V22 A/B at 144 SWARM zombies + 6 stacked-skill balls still required before merge.
