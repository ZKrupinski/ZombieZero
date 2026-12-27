# ZombieZero modular renewal V23 — early variety and bounded walk cache

Staging-only follow-up to [V22](38-zombie-renewal-v22-visual-combat-and-rarity.md). User review on 2026-12-27: "희귀도가 너무 희귀하게 설정된듯. 오히려 기존이 다양해보이네 ㅠㅠ". No new artwork, texture, collision, enemy stats, save or progression modifications.

## Appearance
- Stage 01 immediately admits common and uncommon pieces, including multiple green/blue-green skin shades, various hair silhouettes and clothing. Rare tier starts stage 04 and striking tier stage 09; stage 16 and 28 increase weight. Original square green/red mascot remains the most frequent single look.
- Each non-default cohort look changes at least two parts. The first six non-default actors have differentiated looks, preventing small formations from appearing identical; the first actor retains the mascot. Stages 01, 04, 09 spotlight an eligible new-tier element.
- A deterministic 144-actor SWARM fixture (same seeds as QA stress button) changes from 130/144 exact base and 8 total combinations in V22 to 42/144 exact base and 21 combinations in V23; 8 outfits, 9 faces, 9 hairstyles, 6 skin shades. The stage 1 exact mascot remains ~29% of this fixture, and its individual recognizable parts remain common. These are fixture counts, not fixed spawn ratios.
- Soccer uniforms / team palette and all enemy types remain unchanged. Rarity is cosmetic only.
- 21 distinct looks per stage (not 26 with repetitions). 12 outfit bank maximum, 504 walk cells across 3 directions and 8 frames, all fit the existing four 1024px immutable atlas pages (16 MiB), validated for 4 modes × 50 stages (200 stage cohorts). Avoids the old partial packed-cache fallback without raising the texture budget. No claim of device speed improvement until measured.

## Actual Android V22 feedback (user screenshots)
Both completed the 20-second SWARM 144 actors / 6 balls test.
| Metric | A existing | B V22 |
|---|---:|---:|
| Frames | 2094 | 1879 |
| Median | 8.3 ms | 8.3 ms |
| p95 | 16.7 ms | 24.9 ms |
| >33 ms | 3/2094 (0.14%) | 12/1879 (0.64%) |
| Update p95 | 2.1 ms | 2.3 ms |
| Draw p95 | 6.1 ms | 7.2 ms |

B is less consistent than A; this adjustment keeps identical visual assets and avoids partial walking-atlas packing, but V23 physical performance remains unverified. No merge/public APK publication without user approval. Branch-only separate QA APK to be regenerated from V23 exact head; existing public app/save are unchanged.
