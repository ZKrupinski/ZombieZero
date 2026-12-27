# ZombieZero Performance Lab

Run A (the original Canvas 2D draw path and stacked glow) then B (ordered WebGL zombie-sprite batching and the existing two-pass WebGL glow for the same effects mask) on one phone in its browser and this repository's separate .perf APK. Wait for each 3 s warm-up and 20 s measured window. Repeat in reverse order and use Copy Results. Neither page sends measurements anywhere. Avoid backgrounding the page or changing orientation.

Both builds load the same visual assets and the same 450×710 SWARM simulation with a 720×1136 backing canvas. A seeded 3-second fixture repeats 144 zombies and six live fire/pierce/power balls, with ordinary collision updates at fixed 60 Hz and a bounded catch-up budget. A fixture is not an ordinary campaign and intentionally disables audio and vibration. The display metrics reflect frame delivery, not GPU timestamps; update/draw p95 are CPU-side measurements. WebGL unavailability or fallback is labeled separately. Final visual and performance acceptance requires a real Android phone; software-rendered CI figures are smoke-test data only.

The browser route is generated alongside (not in place of) the ordinary entry. The diagnostic Android package uses a different application ID so it can be installed side by side and cannot overwrite normal progress. It is not the rolling game APK.
