"""Generate isolated web & APK perf entry points; do not patch normal game files."""
import argparse
from pathlib import Path
import re
import shutil

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FILES = ("perf-bootstrap.js","perf-benchmark.js","perf-benchmark.css","perf-webgl-prototype.js")

def replace_one(text, old, new):
    if text.count(old) != 1:
        raise RuntimeError(f"Benchmark hook changed: {old}")
    return text.replace(old,new,1)

def generate(build):
    native = build == "apk"
    out = ROOT / ("native/android-shell/www" if native else "dist")
    for name in FILES:
        shutil.copyfile(HERE/name,out/name)
    index = out/"index.html"
    html = index.read_text(encoding="utf8")
    html = replace_one(html,'<meta charset="utf-8">','<meta charset="utf-8"><meta name="robots" content="noindex"><script>window.ZZ_PERF_SOURCE="'+("android" if native else "web")+'";</script><script src="perf-bootstrap.js?v=bench1"></script><link rel="stylesheet" href="perf-benchmark.css?v=bench1">')
    html,n = re.subn(r'<script id="zz-fresh-launch-v487">.*?</script>', '',html,flags=re.S)
    if n != 1:
        raise RuntimeError("Expected a single public service-worker boot script.")
    # The controlled render lab has no soundtrack or sample decode workload.
    html = re.sub(r'<script src="audio-(?:fx|director)\.js\?[^"]+"></script>', '', html)
    html,n = re.subn(r'<script src="game\.js\?[^"]+"></script>', '<script src="perf-benchmark.js?v=bench1"></script><script src="perf-webgl-prototype.js?v=bench1"></script><script src="perf-game.js?v=bench1"></script>', html)
    if n != 1:
        raise RuntimeError("Expected a single gameplay script.")
    html,n = re.subn(r'<script src="app\.js\?[^"]+"></script>', '<script src="perf-app.js?v=bench1"></script>', html)
    if n != 1: raise RuntimeError("Expected a single app shell.")
    html = re.sub(r'<title>[^<]+</title>', '<title>ZombieZero Performance Lab</title>', html, count=1)
    (index if native else out/"perf.html").write_text(html,encoding="utf8")
    app = (out/"app.js").read_text(encoding="utf8")
    app = replace_one(app,'function openDesktopGame(){','function openDesktopGame(){if(window.ZZ_PERF_DIAGNOSTIC)return false;')
    app = app.replace("if('serviceWorker' in navigator){","if(!window.ZZ_PERF_DIAGNOSTIC&&'serviceWorker' in navigator){")
    (out/"perf-app.js").write_text(app,encoding="utf8")
    game = (out/"game.js").read_text(encoding="utf8")
    game = replace_one(game,'function frame(t){','function frame(t){\n if(zzBenchBattle){zzBenchBattle.frame(t);requestAnimationFrame(frame);return}')
    # Route the actual sorted live/death body queue; preserve the separate
    # bloom pass and fire waves exactly once in both benchmark arms.
    game = replace_one(game,"drawEnemyDepth();drawBurningOverlays(null,'bloom');drawFireWaves();",
        "if(zzBenchBattle)zzBenchBattle.paintEnemies();else drawEnemyDepth();drawBurningOverlays(null,'bloom');drawFireWaves();")
    game = replace_one(game,'if(fxEnabled&&fxRenderer)fxRenderer.composite(g,stackedBallGlow());','if(fxEnabled&&fxRenderer){if(zzBenchBattle)zzBenchBattle.bloom();else fxRenderer.composite(g,stackedBallGlow());}')
    if native:
        game = replace_one(game,'const {width,height}=window.ZZNativePerf.backingSize(widthCss,heightCss,dpr);','const width=720,height=Math.round(width*H/W);')
    else:
        game = replace_one(game,'const width=Math.max(1,Math.round(widthCss*dpr));\n const height=Math.max(1,Math.round(heightCss*dpr));','const width=720,height=Math.round(width*H/W);')
    (out/"perf-game.js").write_text(game+'\n'+(HERE/"perf-battle.js").read_text(encoding="utf8"),encoding="utf8")
    # Native and Pages use identical diagnostic renderer and scenario code.
    if native:
        native_dir=ROOT/"native/android-shell/android/app"
        gradle=native_dir/"build.gradle"
        contents=gradle.read_text(encoding="utf8")
        contents=replace_one(contents,'applicationId "com.rebeltree.zombieballs"','applicationId "com.rebeltree.zombieballs.perf"')
        gradle.write_text(contents,encoding="utf8")
        strings=native_dir/"src/main/res/values/strings.xml"
        contents=strings.read_text(encoding="utf8")
        contents=re.sub(r'(<string name="(?:app_name|title_activity_main)">)[^<]+',r'\g<1>ZZ Performance Lab',contents)
        strings.write_text(contents,encoding="utf8")

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("variant",choices=["web","apk"])
    generate(p.parse_args().variant)
