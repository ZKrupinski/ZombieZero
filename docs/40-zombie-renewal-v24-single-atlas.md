# V24 — single immutable walk sheet (QA only)

Follow-up to V23; V23 visual design, rarity and all assets are unchanged. User supplied V23 Android A/B screenshots on 2026-12-27:
| Metric | A existing | B V23 |
|---|---:|---:|
| Frames / 20 seconds | 2085 | 1785 |
| Median | 8.5 ms | 8.5 ms |
| p95 | 17.0 ms | 25.5 ms |
| >33 ms | 12/2085 (0.58%) | 4/1785 (0.22%) |
| Update p95 | 2.1 ms | 1.7 ms |
| Draw p95 | 7.9 ms | 7.2 ms |

The screenshot shows V23's stronger skin/hair/clothing diversity. B has fewer severe stalls, but lower throughput and worse pacing; JS update/draw measures alone do not capture GPU/compositor time. No claim of actual performance improvement.

V24 makes a single 2048×2048 immutable image from the same 504 packed walk cells, replacing four 1024×1024 pages at exactly the same 16 MiB budget. This reduces source texture switches without changing actor draw order, crop, scale, color, resolution, collision, rarity, controls, save or other effects. A simulated 2048 ImageBitmap failure falls back to the four original pages. On complete packs, release references to temporary tinted walk crops (up to 12 MiB); do not clear fallback caches on incomplete packs.

Actual renderer's packing and draw routing checked with mock Canvas/ImageBitmap and the real 200 stage-cohort manifests (100,800 cells, 504 per cohort). Every cohort fits one page; all packed draws use same immutable source. Geometry test also checks four-page fallback, and simulated 2048 creation failure packs all 504 cells. No physical device FPS or actual GPU improvement claimed yet. Isolated QA APK only, do not merge/publish without user approval and satisfactory device review.
