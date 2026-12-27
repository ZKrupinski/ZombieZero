# Zombie Zero — modular character resources v2.0 (staging)

The approved visual standard remains [design guide v2.0](36-zombie-renewal-design-v2/README.md). This branch is a **test-only implementation**. It does not replace the currently deployed game or artwork unless specifically enabled via the query parameter. The existing game remains the fallback.

## Asset inventory
- 36 independent facial expressions, 12 interchangeable hairstyles, 36 outfits, 8 skin palettes. 124,416 combinations possible; same common cube body, arms forward, tiny pink cube-brain under movable hair cap.
- 3-direction walk 8 frames: 864 outfit cells and masks; 373,248 sampled combination checks.
- Hit 2 frames: 85 modules/170 cells; 1,886 real compositing samples.
- Hair/cap brain opening 8 frames: 86 modules/688 cells (2 transparent brain states); 7,544 actual compositing samples.
- Normal + critical death 8 frames each: 86 modules/1,376 cells (6 explicit transparent brain cells); 15,088 actual compositing samples. Existing 65/72.5ms frame timing, death foot anchor, original external combat effects preserved.
- Exact duplicate cropped cells deduplicated, original transparent RGBA beauty and skin mask values retained. Lossless WebP and packing reduce compressed atlas bytes 19,532,238 → 11,792,116 (-39.6%). Decoded atlas byte total 133,170,176 → 84,576,768 (-36.5%). Per 12-outfit active bank walk/hit/death decoded pixels ~44.7 MiB before caches and game assets.

## Preview-only flags
Append `?renewal=1` (or `&renewal=1` when other flags present) to the staging build's entry URL; the default path does not load these atlases. Only basic green mascot art changes; other zombie/boss sprites, collisions, damage, enemy RNG, saves, progress and sound/music remain unchanged. SOCCER applies the same visual family only to GRN club, retaining the uniform green skin and red shirt for team contrast. Existing loaders prefetch the actual relevant bank; the stage uses the old visual set if required assets are incomplete, not a mid-stage switch.

Optional research branch flag `renewalPacked=1` plus `renewal=1`: 26 stable varied appearances per stage (12 base green, 2 per each other skin) rotated by stage. The first cels are exact immutable shared sprite bitmaps, capped 16 MiB; other cels use normal layers. This is **not default**, pending actual device performance comparison. The original independent actor appearance selection remains available. No fixed cohort is imposed on production gameplay.

## Verification gates (before any public release)
- Exact image and extents QA across all module sets; actual native CPU Canvas composition, guard bounds and mask recolor checks.
- 144 actor native staging bridge test (4,608 live + 2,304 death draws, 40 soccer draws; no actor mutation). Native CPU only, not device FPS.
- 335 existing game regression files: 332 initial passing, 2 generated throwables prerequisite files rebuilt using existing workflow tools, 1 legacy soccer source check kept by referencing the actual GRN club code; all 3 reruns passed. Re-run with workflow preparation when modifying again.
- Actual game browser entry, each mode, image loading, visual fit, 144-zombie/six-ball stress and physical device performance are separate gates. Do not equate resource QA with physical gameplay verification or publish the preview without these results.

## Location and continuity
Runtime assets: `dist/assets/ip/renewal-v2/` (walk, hit, brain, death directories, manifests, runtime renderer/bridge). Source artwork and design references remain unchanged. Opt-in hooks live at existing character paint/death and soccer rendering sites. Current staging does not change the game version or public APK.

## 리뉴얼 검증용 APK
브랜치 전용 `Build isolated ZOMBIE BALLS Renewal QA APK` 워크플로우는 일반 공개 배포와 분리됩니다. 기존 APK 대신 설치하지 않고 별도 앱 **ZOMBIE BALLS Renewal QA** (`com.rebeltree.zombieballs.renewalqa`)로 설치됩니다. 원래 게임 저장 데이터와 공개 최신 APK를 건드리지 않습니다. 새 렌더러와 압축 텍스처 방식이 활성화된 검증용 빌드입니다. 실제 기기에서 기존 앱 대비 SWARM/DEFENSE 144마리·6개 중첩스킬 공, 피격·사망·모드 전환, 앱 재개 속도 및 FPS 확인이 필요합니다.

## Isolated performance evidence
The immutable packed stage variant passed 181 representative pixel-equivalence comparisons with zero maximum premultiplied channel delta; 483 cached cells within 16 MiB. Native CPU Canvas microbenchmark with the exact optimized assets: 144 actors/4,608 live draws + 2,304 normal/critical death draws + 40 soccer draws, no actor mutation. Layered draw p50 16.96ms / p95 50.70ms; optional packed p50 10.17ms / p95 19.44ms; stage begin reduced from 3,902ms to 13ms with 2,110ms prewarm in asset loading. These results are **not whole-game or Android FPS**. The actual browser successfully entered SWARM through the title/menu in the original and renewal builds; software-rendered cloud stress with the legacy game was severely slower than a phone (144 actors, six balls over 20s, just 27 frame samples). Do not treat this cloud absolute FPS as physical performance. A physical A/B test is required.

## Generator continuity
`tools/renewal/` contains the modular model generator, atlas packers, lossless optimization and staging test-APK helper. Render originals and recovery archives (saved separately) are preserved; do not regenerate approved concept sheets. The runtime asset manifests are the exact source of crop rects, offsets, frame aliases, SHA-256 and palette metadata. Run `node tests/renewal-resources-staging.test.cjs` to check the packed inventory and fail-closed default flag without a browser.

QA 앱은 처음 실행할 때만 별도의 검증용 세이브에 5개 모드를 열어 두며, 기존 설치 앱의 세이브와는 무관합니다. 화면 위 작은 A/B 버튼으로 같은 APK 안에서 기존 / 새 리소스를 전환할 수 있습니다. SWARM을 시작한 뒤 `144/6 · 20초` 버튼을 누르면 144마리와 화염·관통·파워가 중첩된 6개 공을 동일 위치에서 3초마다 재배치합니다. 3초 준비 후 20초 실제 프레임 간격, update/draw p95를 표시합니다. 실제 주행과 세이브를 위한 앱이 아닌 비교 전용 빌드입니다. 이 UI는 생성된 검증 APK 안에만 주입되며 웹 배포와 기존 Android 앱에 포함되지 않습니다.

### Actual browser mode smoke — 2026-12-27
Chromium 158, mobile UA/touch, 450×710 logical display and DPR1, opt-in immutable packed variant. Actual app title/menu/comic and mode entry, then actual game picked up new sprites without missing renewal files or JavaScript errors. CAMPAIGN 16/16 green actors, SWARM 64/64, DEFENSE 64/64 after deploying queued actors, ENDLESS 13/13; SOCCER GRN vs BLK forced only in the disposable QA match, 52 actual renewal sprite draws. This is an entry/play and resource smoke test, not sustained device FPS. [Machine-readable evidence](renewal-qa-v17/actual-modes.json).

The CPU-only cloud emulation was unusably slow for both judging smartphone FPS and comparing 20-second legacy stress (27 frames, p95 ~2,967ms at foldable emulation), so do not treat those values as a production benchmark. Physical A/B test is the release gate; use the isolated debug APK. No production Pages/APK release changes are part of this draft.

To repeat the actual-mode test in an available local Chromium with Playwright installed: `node tools/renewal/qa_browser_modes_v17.cjs . /path/to/chromium --packed`. The local static test server serves QA-only hooks/green team fixture from memory; no production game files are edited. The browser harness uses a temporary private font cache and SwiftShader when running the headless shell used for the saved evidence.
