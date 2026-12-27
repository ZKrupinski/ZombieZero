# V26 baked hit/flash sprites — staging only

V25 actual Android SWARM stress screenshot received 2026-12-27 at 14:19 KST:
- B: 1646 frames in 20s (82.3 avg FPS), median 8.5 ms, p95 25.5 ms, >33 ms 63/1646 (3.83%), update p95 2.6 ms, draw p95 10.5 ms.
- Prior V23 A: 2085 frames/20s, 104.25 avg FPS, p95 17.0 ms, >33 ms 12/2085. Prior V23 B 1785 frames, p95 25.5, >33ms 4/1785. Different runs/no thermal control, so cause of regression not established. V25 screenshot shows red/golden-yellow hair distributed among differing hairstyles; physical FPS needs improvement.

V26 retains all V25 art, colors, gameplay, size, timing and 21 cohorts. In the existing packed QA path, during stage loading, bake both A29/A26 reaction faces in normal and existing brightness(1.42)/saturate(1.08) flash states, using the same layer compositor. One 1024×1024 immutable image, 4 MiB replacing the existing hit tint cache allocation (released only after complete successful bake); deduplicating identical reaction identities yields 76–84 unique cels. Each packed hit actor uses a single drawImage, not five separate layers and repeated live canvas filter setup. Original layer/filter path remains fallback if asset availability, packing or ImageBitmap fails. No effect removal, no frame/position/collider/stat change. V24 walk atlas and V25 color aliases unchanged, death renderer unchanged.

Mock actual renderer geometry and packed draw routing on 200 cohorts, all 84 requested reaction/flash draws per cohort, 76–84 unique cells each; all 4 MiB atlas bounds and fallback checks pass. Actual pixel-level WebView and device frame pacing remain unverified; don't claim real FPS gains. Existing public release unchanged, draft staging QA only.
