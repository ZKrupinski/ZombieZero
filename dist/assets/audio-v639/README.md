# ZombieZero Arcade Score v639

Original local synthesis with no third-party samples or music. Rebuild all ten stereo 44.1 kHz MP3 assets with `python tools/render-audio-v639.py` (NumPy, SciPy, FFmpeg with libmp3lame). Rebuild individual tracks with `python tools/render-audio-v639.py claw battle`. Source assets are authored note patterns; no external recording is required.

| Asset | BPM | Length | Arrangement |
|---|---:|---:|---|
| title.mp3 | 153 | 12.549s | Neon four-on-the-floor, chip hook and stereo brass stabs |
| upgrade.mp3 | 149 | 12.886s | Syncopated pitched lead and sculpted breakbeat |
| garage.mp3 | 148 | 12.973s | Organ comping, brass riff and chopped breakbeat |
| claw.mp3 | 156 | 12.308s | Immediate bright coin-pluck hook, shuffle and springy pick bass |
| comic.mp3 | 134 | 14.328s | Marimba, rim ticks and mischievous chase |
| battle.mp3 | 166 | 23.133s | 16-bar arcade breakbeat, mixed brass and gliding answers |
| boss.mp3 | 172 | 22.326s | 16-bar syncopated siege with brass and saturated bass |
| stage-start.mp3 | 166 | 1.164s | Compact rising percussion count-in |
| clear.mp3 | 157 | 2.408s | Bright, fast victory fanfare |
| game-over.mp3 | 153 | 2.235s | Short falling pitch callback and low final cadence |

The v638 loops ranged 102–132 BPM; this is a different score, not old music sped up. The new notes, per-scene groove grids, punchier layered claps/snares, first-beat leads, call-and-response fills and intentional lighter bars contribute independently of overall gain. A translation band above 920 Hz and small stereo offsets keep attacks more legible without filling the mix with reverb. The seven loops start within 40ms of their first downbeat; that brief lead-in keeps the MP3 splice away from the kick and supplies a verified low-step transition.

Verification: exact decoded sample counts through Chromium AudioContext, stereo 44.1 kHz; FFmpeg confirms decoded peaks no higher than −2.0 dBFS and all seven splice sample steps below −49.8 dBFS. The title/claw before→after excerpts in qa/ are RMS-matched −18.4 dBFS to remove overall level advantage. The browser engine decoded the files, not a substitute for mobile loudspeaker or in-game loudness judgments.
