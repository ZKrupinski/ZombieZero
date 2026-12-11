# ZombieZero original cabinet score

All tracks were composed and rendered here from original note sequences and synthesized instruments. No samples, external recordings, or downloaded songs are used. Rebuild: `python render_score.py` (NumPy, SciPy, FFmpeg/libmp3lame). Keep the eight MP3s together.

| Asset | Use | Character | BPM | Decoded loop/duration |
|---|---|---|---:|---:|
| title.mp3 | Title and main selection | Four-on-the-floor neon chiptune hook | 132 | 14.545 s |
| upgrade.mp3 | Upgrade UI | Syncopated glass FM and tight circuitry | 114 | 16.842 s |
| garage.mp3 | Garage UI | Breakbeat with brass stabs | 104 | 18.462 s |
| claw.mp3 | Claw cabinet idle | Bright plucks, shuffle and springy bass | 123 | 15.610 s |
| comic.mp3 | Comic overlay | Half-time cartoon suspense, rim ticks and tape keys | 102 | 18.824 s |
| stage-start.mp3 | Battle entry | Short rising count-in | 144 | 1.667 s |
| clear.mp3 | Stage/campaign clear | Bright rising fanfare with an open ride | 142 | 3.380 s |
| game-over.mp3 | Loss/results | Descending arcade cadence | 112 | 3.214 s |

Five loops are full eight-bar phrases at distinct tempos, with phase-consistent audio wrap, a gentle splice taper before the first downbeat and sample-count verified MP3 gapless metadata. Use decoded AudioBuffer lengths rather than `ffprobe` container duration. Original percussion layers, DC/subsonic high-pass and conservative dynamics keep a clear transient profile with headroom. FFmpeg decoded all eight MP3s; approx. -18 dBFS RMS and peak below -2.5 dBFS. Worst post-decode splice sample step for a loop was below -48 dBFS. Browser/mobile speaker subjective listening wasn't verified by the scorer.
