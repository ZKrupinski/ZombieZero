"""Actual mobile campaign: prove retry and approved identity fallback, never a full roster rollback."""
import json, re, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

OUT=Path("citizen-recovery-qa");OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
ASSETS=Path("dist/assets/ip/citizens-v480")
preview=Image.open(ASSETS/"citizen-preview-v734.webp").convert("RGBA")
assert preview.size==(768,384)
for i in range(18):
    original=Image.open(ASSETS/f"citizen-{i+1:02}.webp").convert("RGBA").crop((0,0,128,128))
    x,y=i%6*128,i//6*128
    assert preview.crop((x,y,x+128,y+128)).tobytes()==original.tobytes()
print("18 lossless idle cells match approved source RGBA exactly",flush=True)

def run(browser,persistent):
    c=browser.new_context(viewport={"width":450,"height":710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("""(()=>{window.__citizensSeen={};const orig=CanvasRenderingContext2D.prototype.drawImage;
       CanvasRenderingContext2D.prototype.drawImage=function(img,...args){const src=img?.src||'';if(src.includes('citizen-')&&src.includes('/assets/ip/'))window.__citizensSeen[src]=(window.__citizensSeen[src]||0)+1;return orig.call(this,img,...args)}})();""")
    blocked=0
    pattern=re.compile(r".*/citizens-v480/citizen-03\.webp(?:\?.*)?$")
    def route(r):
        nonlocal blocked
        if persistent or not blocked:
            blocked+=1;r.abort()
        else:r.continue_()
    c.route(pattern,route)
    page=c.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
    page.locator("#boot-start").click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
    page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    page.locator("#start").wait_for(state="visible",timeout=90000)
    page.wait_for_function("!document.querySelector('#start').disabled",timeout=30000)
    page.locator("#start").click(timeout=60000)
    page.wait_for_function("['playing','stageComic','stageNumber'].includes(mode)",timeout=120000)
    end=time.monotonic()+100
    while time.monotonic()<end and page.evaluate("mode")!="playing":
        if page.evaluate("mode")=="stageComic":
            page.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
        page.wait_for_timeout(150)
    page.wait_for_function("mode==='playing'",timeout=30000)
    page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    page.wait_for_function("!window.ZZCitizenCast18.loading&&!!window.ZZCitizenCast18.preview",timeout=20000)
    info=page.evaluate("""()=>{const cast=ZZCitizenCast18;return {ready:cast.ready,count:cast.sheets.filter(Boolean).length,
        frames:citizens.map(p=>{const f=citizenSpriteFrame(p,false);return {identity:p.identity,src:f?.atlas?.src,frame:f?.frame,row:f?.row,individual:f?.individual}})}}""")
    assert len(info["frames"])==18 and len({f["identity"] for f in info["frames"]})==18,info
    assert all(f["individual"] and "citizens-v480" in f["src"] for f in info["frames"]),info
    assert info["count"]==(17 if persistent else 18) and info["ready"]== (not persistent),info
    target=next(f for f in info["frames"] if f["identity"]==2)
    assert ("preview-v734" in target["src"])==persistent,target
    if persistent: assert target["frame"]==2 and target["row"]==0,target
    seen=page.evaluate("()=>{window.__citizensSeen={};draw();return __citizensSeen}")
    assert len(seen)>0 and all("citizens-v480/" in u for u in seen),seen
    assert any(("preview-v734" in u)==persistent for u in seen),seen
    page.screenshot(path=str(OUT/("persistent-preview.png" if persistent else "transient-recovered.png")))
    if persistent:
        c.unroute(pattern,route)
        page.evaluate("()=>prepareStageArt(2,runMode)")
        page.wait_for_function("window.ZZCitizenCast18.ready",timeout=20000)
        verify=page.evaluate("()=>citizens.every(p=>citizenSpriteFrame(p,false)?.atlas===ZZCitizenCast18.sheets[p.identity])")
        assert verify
    assert not errors,errors
    print("PASS", "persistent identity preserved + next-stage recovery" if persistent else "transient retry", "blocked",blocked,flush=True)
    c.close();return info
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    try: reports={"transient":run(b,False),"persistent":run(b,True)}
    finally:b.close()
(OUT/"report.json").write_text(json.dumps(reports,indent=2))
