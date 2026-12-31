# Boss counterplay phase (Campaign / Swarm / Defense / Endless)

This augments direct ball hits only. No attack, movement, drop, collider, baseline HP or Soccer rule changes; no save schema changes. All boss sprites retain their existing attacks and reaction frames.

| Counter | Boss identities | Window | Optional bonus (max) |
|---|---|---|---|
| BANK | Legacy trash can and water jug; B02 CRT, B03 vending, B05 drum, B08 piano, B11 stacked cases | Wall/ceiling rebound, consumed at next enemy contact; cleared by paddle/chassis/citizen/shield/ball pair | +50%, capped +2 |
| STOP | Legacy big zombie and large trash bag; B04 hopper, B06 tipper, B07 gumballs, B09 brushes, B10 claw, B12 rotor; B01 primary attack | Genuine attack windup before launch | +50%, capped +1.5; cancel queued legacy attack, new sprites already cancel on damage |
| POWER | B01 fridge guard | Actual special-B guard preparation / release, before recovery; Power Ball active; physical shield contact removes only that shield without a reflection, then direct body hits can qualify | +50%, capped +2.5 |

All bonus types share **1.1s per-boss** cooldown. Normal hits always work and cause full normal damage, even during cooldown or with no required item. No bonus on indirect citizen/rocket/fire/device damage or ordinary enemies. No forced item spawn. There is NO passive battle marker or text. Confirmed wall rebounds emit blue chips at actual body contact; confirmed windup interrupts emit gold chips with the existing canceled attack/recoil; real guard break emits metal chips at the original shield position, and a qualifying body hit emits orange chips. These are pre-baked tiny bitmap stamps, drawn only on a successful event after existing impact bloom; six active events maximum, seven chips maximum per event, no additive bloom, no arrows, no extra screen flash. Help keeps concise natural action descriptions in Korean, English and Japanese. Existing damage and progression pipelines own all kill and reward events.

Verification: pure contract tests cover 16 identities × four modes, live windows, ordinary-damage invariance and Soccer exclusion; the existing real-browser encounter suite exercises direct game damage, actual wall/contact token, canceled legacy attacks, and the loaded B01 shield signature. CI required before merge; physical device FPS unmeasured.
