# Launch candidate gameplay QA v743

Evidence baseline: v742 (d91f91bd46ff). This patch does not change core combat physics, characters, mode gates or skill values. It addresses persistent collection pacing and misleading career guidance.

## Findings and changed behavior

- The existing 30-day deterministic career probe reproduced a hard plateau for a player repeatedly clearing five stages: 3/11 drivers even after 236 paid grab attempts. Meanwhile the 10-stage player finishes by day 6 in the same pessimistic empty-grab model.
- Keep the former campaign stage-10 shortcut and starter trio requirement. A player who has cleared at least campaign stage 5 can also unlock successive rarity groups after 30, 60 and 100 cumulative awarded campaign clears. Normal repeated clears contribute; other modes, duplicate awards, boss awards, claw movements and unverified old play do not. A legacy campaign best is only a conservative minimum. Previously owned drivers, tickets, caught counts, ten-play recruit guarantee, physical chute rewards and one-next-tier preview remain unchanged.
- Existing career goals incorrectly report all modes open after ENDLESS is unlocked, even when Soccer is locked. Use the central predecessor map for the five-mode unlock hint; keep Soccer out of the pre-existing four-mode local records UI. Hide the obsolete exact rare gate in collection copy; keep the guide short in Korean, English and Japanese.
- Same deterministic empty-grab probe (no natural catches, all eligible rewards claimed, daily repeat from stage 1; not player forecasting):

| Clears each day | Before day 7 / day 30 | After day 7 / day 30 | After full roster |
|---|---|---|---|
| 2 | 3 / 3 | 3 / 3 | requires progression to 5 |
| 5 | 3 / 3 | 4 / 11 | day 21 |
| 10 | 11 / 11 | 11 / 11 | day 6, unchanged |

## Soccer full-match probe

36 deterministic games at difficulties 1, 5 and 9, same stock ACE on each side and one imperfect bot with 200ms reaction intervals. Actual simulator, normal 90s and golden goal (no forced goals or outcomes); 12 seeds per difficulty. v742 physics remained unchanged. Wins 11 / 10 / 5; goal margins +53 / +33 / 0. All games terminated, retained ten zombie players and finite ball state; three went to golden goal. This demonstrates a difficulty gradient in the specific fixture, not human win rate. No speculative soccer nerf based on simulation alone.

## Release gates still outstanding

Real beginner first-session effort / comprehension, stage 3/5/10 breakpoints across modes, physical Android and iOS frame times and input response on supported devices, human playtest retention, and late-game collection motivation remain unmeasured. Before changing any further physics or growth parameters, record those observed problems. Run the full regression suite and browser career test including actual three-language entry, clear, upgrade, crane and reload; compare the whole-match and 30-day probes again.
