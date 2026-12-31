# Skill combinations (main four arcade modes)
Campaign, Swarm, Defense, Endless only; no Soccer change. Overlapping original
pickups enables a recipe automatically. Six small recipe-colored sparks appear
at the actual pickup only on first overlap, without a floating word or label;
existing bitmap status icons and cooldown rings remain unchanged.
No separate item, new skill lifetime, upgrade, drop weighting, or persistent save.

| Pair | Extra at direct contact | Global cooldown |
|---|---|---|
| Fire + Power | Blast ball chips at most two nearest regular/elite enemies for 0.8 HP within 62 px | 0.70 s |
| Fire + Pierce | Fire pierce adds one extra depth-1 ignition within 118 px, if the existing global burn cap permits; cannot propagate | 0.90 s |
| Slow + Double or Triple | Static chain chips at most two regular/elite enemies for 0.45 HP, holding them for 0.55 s within 76 px | 0.95 s |

Range follows existing smaller Swarm/Defense fire scale. Bosses are never
secondary targets (primary boss contact still applies the base skills).
Temporary cooldowns are shared by all balls and reset on stage/miss/new game
through clearSkills. No per-frame target search, no extra offscreen renderers.
One square-spark accent uses existing effects; each secondary damage event
has ordinary consequence/reward, but cannot enter the direct-contact combo or
trigger a new recipe. The baseline fire cap, propagation depth, ball radius,
skill durations, character stats, and all modes' existing score/reward rules remain.
Pause freezes the existing game clock and triggers no recipe.

QA: separate 144-actor bounded scan and deterministic gameplay VM tests plus
mobile Chromium full entry and real ball substep contact with three repeatable
controlled layouts. Synthetic desktop Chromium measurements are not physical
Android FPS.
