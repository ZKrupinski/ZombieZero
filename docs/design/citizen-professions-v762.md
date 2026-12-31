# v762 — Citizen profession support (non-Soccer modes)

The existing approved 18-citizen character art is authoritative. The four role IDs below match the existing dialogue role table. No additional images, projectiles, mode unlock changes, save changes, character ownership changes, or upgrade-stat changes are introduced.

| Existing identity (zero-based) | Role | Effect (served active combat only) | Per-stage cap |
|---|---|---|---|
| 0 | Office worker | 18 s charge; one incoming civilian contact covered when normal armor did not protect it | 2 |
| 13 | Chef | 16 s charge; reduces poison by 15 when meter ≥15 and hero not stunned | 3 |
| 15 | Grandmother | 26 s charge; revives a civilian absent ≥12 s through existing unique-identity allocator | 1 |
| 16 | Police officer | 14 s charge; next existing crowd throw targets foremost enemy and adds +0.75 damage if it lands | 3 |

The cooldown is frozen when its identity is dead/missing; an identity that returns resumes its prior charge. No accumulation during pause, serve-wait, building, clearing, or Soccer. New stage resets charge and use counts. The old generic throw cadence, normal armor behavior, 5-kill return, and emergency bazooka remain.

A single compact localized support cue appears when a profession activates; no new permanent HUD or expensive additive flare. The help pager lists four support roles in KO/EN/JA. Bonus throw is subject to the same normal projectile-flight miss. The office cover does not consume the citizen's normal armor-protection charge. The chef does not cancel groggy.
