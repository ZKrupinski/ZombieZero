"""Run both real performance-lab generators on isolated copies of shipping inputs."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
DIAGNOSTICS = ("prepare-perf.py", "perf-bootstrap.js", "perf-benchmark.js",
               "perf-benchmark.css", "perf-webgl-prototype.js", "perf-battle.js")
NORMAL = ("index.html", "game.js", "app.js", "sw.js")

def call(*args):
    subprocess.run([str(a) for a in args], check=True)

def copy_file(src, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)

with tempfile.TemporaryDirectory(prefix="zz-perf-generator-") as directory:
    root = Path(directory)
    dist = root / "dist"
    diagnostics = root / "diagnostics"
    shell = root / "native/android-shell"
    for f in NORMAL:
        copy_file(ROOT / "dist" / f, dist / f)
    for f in DIAGNOSTICS:
        copy_file(ROOT / "diagnostics" / f, diagnostics / f)
    for f in ("prepare.py", "native-performance.js"):
        copy_file(ROOT / "native/android-shell" / f, shell / f)
    shipping = {f: (dist / f).read_bytes() for f in NORMAL}
    # Actual native adapter prepares the diagnostic inputs, independent of
    # Gradle/SDK. Minimal generated Capacitor metadata is the only fixture.
    call(sys.executable, shell / "prepare.py", "web")
    www = shell / "www"
    native_before = {f: (www / f).read_bytes() for f in ("game.js", "app.js")}
    app = shell / "android/app"
    gradle = app / "build.gradle"
    strings = app / "src/main/res/values/strings.xml"
    strings.parent.mkdir(parents=True)
    gradle.write_text('android { defaultConfig { applicationId "com.rebeltree.zombieballs" } }', encoding="utf8")
    strings.write_text('<resources><string name="app_name">Zombie ZERO</string>'
                       '<string name="title_activity_main">Zombie ZERO</string></resources>', encoding="utf8")

    call(sys.executable, diagnostics / "prepare-perf.py", "web")
    call(sys.executable, diagnostics / "prepare-perf.py", "apk")

    for out, entry, source in [(dist, "perf.html", "web"), (www, "index.html", "android")]:
        html = (out / entry).read_text(encoding="utf8")
        assert f'window.ZZ_PERF_SOURCE="{source}"' in html
        assert 'perf-game.js?v=bench1' in html and 'perf-app.js?v=bench1' in html
        assert '<script src="game.js?' not in html
        assert 'id="zz-fresh-launch-v487"' not in html
        assert ('native-performance.js' in html) == (source == "android")
        game = (out / "perf-game.js").read_text(encoding="utf8")
        assert game.count("if(zzBenchBattle)zzBenchBattle.paintEnemies();else drawEnemyDepth();drawBurningOverlays(null,'bloom');drawFireWaves();") == 1
        assert "if(route!=='B'||!batch?.available||batchFailed){drawEnemyDepth();return}" in game
        assert "try{g=proxy;drawEnemyDepth()}" in game
        assert "if(zzBenchBattle)zzBenchBattle.bloom();else fxRenderer.composite(g,stackedBallGlow());" in game
        assert game.count("const width=720,height=Math.round(width*H/W);") == 1
        assert "resetSlowEchoHistory()" not in game
        for f in ("perf-game.js", "perf-app.js", "perf-bootstrap.js", "perf-benchmark.js", "perf-webgl-prototype.js"):
            call("node", "--check", out / f)
        print(f"PASS {source}: actual diagnostic generation, shared depth queue, distinct A/B routes, fixed canvas, JavaScript parse", flush=True)

    assert {f: (dist / f).read_bytes() for f in NORMAL} == shipping
    assert {f: (www / f).read_bytes() for f in native_before} == native_before
    assert 'applicationId "com.rebeltree.zombieballs.perf"' in gradle.read_text(encoding="utf8")
    assert strings.read_text(encoding="utf8").count("ZZ Performance Lab") == 2
    print("PASS isolated web and diagnostic APK entry points; normal dist/native scripts unchanged", flush=True)
