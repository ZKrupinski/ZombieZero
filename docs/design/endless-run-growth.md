# ENDLESS: per-run upgrades
- Random automatic walls/devices are no longer invoked in ENDLESS; Defense construction and all other modes remain unchanged.
- After clearing each stage, wait for final death animation and mode unlock notice; choose 1 of 3 unique weighted offers. No next-stage loading, score transition, play input, skill clock, or survival time while the card dialog is up.
- Six independent bounded branches: direct ball hit +8% (cap 5), racket half-reach +3 px (5), driving speed +6% (5), skill duration +8% (5), incoming poison accumulation -7% (5), max lives +1 with one heart recovery (2). The optional recovery-only offer appears when hurt. All percentages combine with existing hero/gear bonuses, without changing those records.
- Stage growth resets on any new run or returning to selection. Existing normal stage rewards, coins, character unlocks and five-stage healing remain.
- Render existing approved passive/item/heart icon assets with three compact cards. Text fully KO/EN/JA.
- Snapshot for the future boundary checkpoint API: `ZZEndlessGrowth.snapshot()` returns version, capped levels, lastChoiceWave and pending three IDs. `restore(data)` validates all fields atomically. Pre-roll occurs before clear grant; optional `window.ZZCheckpointAfterGrowth()` runs after selection, heal and HUD, before next-stage loader.
