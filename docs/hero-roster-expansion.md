# Character expansion contract (v501)
- Append entries to HEROES; never reorder or reuse existing IDs. Save arrays preserve historical indices.
- Garage registers the live roster, expands equipment/mastery slots automatically and derives radio eligibility from character metadata. The mechanic remains locked until first radio; Scarlet remains excluded from the radio by existing design.
- Main selection creates missing character buttons automatically; the carousel is virtualized. For future character portraits use art.portrait; loot weights may be supplied via loot.
- Each character still requires authored animation, ball art, combat passive and runtime drawing configuration. Do not claim a character works until these are verified. Do not hardcode total roster length in regression tests.
- Tests must verify prior characters by stable ID/slot and expected behavior, not an exact total number of characters or version string. Add tests for each new passive and art; run the complete suite before deployment.
- Never bypass failed tests or disable deployment gates. The expansion suite simulates 6, 7, 13, 30 and 50 characters, including old save migration and radio access.
