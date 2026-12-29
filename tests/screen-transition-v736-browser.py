"""Actual mobile title, menus, comic, stage and soccer transition lifecycle."""
import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path("screen-transition-qa");OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
# Complete valid save schema; first three part unlocks match the stage-clear reward.
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"mechanic":False,"tickets":10,"badges":0,"best":{"campaign":3,"mini":3,"fortress":3,"endless":3},"levels":{"grip":0,"wide":0,"cushion":0},"loads":[{"0":"grip"}],"xp":[12],"craneStarterGrant":10,"craneCredits":0,"craneReserved":False}}
def idle(p):p.wait_for_function("window.ZZScreenFX?.phase()==='idle'&&document.getElementById('zz-screen-wipe')?.hidden",timeout=20000)
def watch(p,hold=False):
    # Slow software-rendered CI can miss all intermediate rAF callbacks.
    # Capture the genuine browser snapshot animation at its 40% keyframe,
    # then resume the same running animations, never alter the scene itself.
    p.evaluate("""hold=>{window.__wipeObserver?.disconnect();cancelAnimationFrame(window.__wipeSample||0);window.__wipeHistory=[];window.__wipeSamples=[];window.__wipeCaptured=false;window.__wipeHold=hold;window.__wipePair=[];const el=document.getElementById('zz-screen-wipe');
      const release=()=>{for(const a of window.__wipePair)a.play();window.__wipePair=[];};window.__wipeRelease=release;
      const record=()=>{const a=getComputedStyle(document.documentElement,'::view-transition-old(root)'),b=getComputedStyle(document.documentElement,'::view-transition-new(root)');
        const animations=document.getAnimations().filter(x=>typeof x.animationName==='string'&&x.animationName.startsWith('zz-')).map(x=>({name:x.animationName,progress:x.effect?.getComputedTiming()?.progress,keyframes:x.effect?.getKeyframes()?.map(k=>({offset:k.offset,opacity:k.opacity}))}));
        const rect=target=>{const r=target?.getBoundingClientRect();return r?{left:r.left,top:r.top,width:r.width,height:r.height}:null;};
        const board=document.querySelector('#field')?.closest('.board')||document.getElementById('game');
        const g=getComputedStyle(document.documentElement,'::view-transition-group(zz-block-veil)');
        window.__wipeSamples.push({scope:el.dataset.scope,box:rect(el),board:rect(board),viewport:{width:innerWidth,height:innerHeight},cellX:parseFloat(getComputedStyle(el).getPropertyValue('--zz-frame-cell-x')),cellY:parseFloat(getComputedStyle(el).getPropertyValue('--zz-frame-cell-y')),clip:g.clipPath,old:Number(a.opacity),next:Number(b.opacity),oldName:a.animationName,nextName:b.animationName,style:el.dataset.style,mosaic:el.dataset.mosaic,mosaicReady:el.dataset.mosaicReady,mosaicOffset:el.dataset.mosaicOffset,background:getComputedStyle(el).backgroundImage,at:performance.now(),animations});};
      let sampled=false;const sample=()=>{
        if(el.dataset.overlap==='true'){
          if(!sampled){const pair=document.getAnimations().filter(a=>/^zz-(shot|menu|return|comic|play|load)-(in|out)$/.test(a.animationName||'')||/^zz-block-(forward|back|comic|impact|loader)$/.test(a.animationName||''));
            if(pair.length===3){sampled=true;for(const a of pair){a.pause();a.currentTime=Number(a.effect.getTiming().duration)*.40;}window.__wipePair=pair;
              record();window.__wipeCaptured=true;if(!window.__wipeHold)release();else setTimeout(release,850);}
          }
          record();
        }else sampled=false;
      };
      const observer=new MutationObserver(()=>{window.__wipeHistory.push({phase:el.dataset.phase,engine:el.dataset.engine,style:el.dataset.style,at:performance.now(),hidden:el.hidden,overlap:el.dataset.overlap,skip:el.dataset.skip});sample();});
      observer.observe(el,{attributes:true,attributeFilter:['data-phase','data-engine','data-style','data-overlap','data-skip','hidden']});window.__wipeObserver=observer;
      const loop=()=>{sample();window.__wipeSample=requestAnimationFrame(loop)};loop();}""",hold)
def history(p,name):
    h=p.evaluate("window.__wipeHistory");phases=[x["phase"] for x in h]
    samples=p.evaluate("window.__wipeSamples")
    assert "covering" in phases and "covered" in phases and "revealing" in phases and phases[-1]=="idle",(name,h)
    # Chromium does not always expose animated opacity via getComputedStyle
    # for view-transition pseudo-elements; inspect the CSSAnimation itself.
    def simultaneous(sample):
        if sample["old"]>.4 and .08<sample["next"]<.94 and sample["oldName"].startswith("zz-") and sample["nextName"].startswith("zz-"):return True
        old=next((a for a in sample["animations"] if a["name"].endswith("-out")),None)
        incoming=next((a for a in sample["animations"] if a["name"].endswith("-in")),None)
        return bool(old and incoming and old["progress"] is not None and incoming["progress"] is not None and .08<incoming["progress"]<.68 and old["progress"]<.7 and str(old["keyframes"][0].get("opacity"))=="1" and str(incoming["keyframes"][0].get("opacity"))=="0")
    mixed=[x for x in samples if simultaneous(x)]
    assert mixed,(name,"no actual old/new overlap",h,samples[:12])
    # Require an actual independent named block-veil animation at the overlap midpoint.
    veils=[a for sample in mixed for a in sample["animations"] if a["name"].startswith("zz-block-") and a["progress"] is not None and .08<a["progress"]<.92]
    assert veils,(name,"no active cube-texture sweep",mixed[:3])
    assert any(x.get("mosaicReady")=="true" and "face-mosaic-"+str(x.get("mosaic"))+".webp?v=740" in x.get("background","") for x in mixed),(name,"face mosaic not decoded",mixed[:3])
    if name=="title → selection":
        assert all(s["scope"]=="title" and abs(s["box"]["width"]-s["viewport"]["width"])<2 and abs(s["box"]["height"]-s["viewport"]["height"])<2 for s in mixed),(name,mixed[:2])
    else:
        for s in mixed:
            assert s["scope"]=="board" and s["board"],(name,s)
            assert all(abs(s["box"][k]-s["board"][k])<2 for k in ["left","top","width","height"]),(name,s)
            assert abs(s["box"]["width"]*710/s["box"]["height"]-450)<2,(name,s)
            assert abs(s["cellX"]*7-s["box"]["width"])<1 and abs(s["cellY"]*11-s["box"]["height"])<1,(name,s)
            assert s["clip"]!="none",(name,"veil overscan must be clipped",s)
    print("PASS",name,"overlap",len(mixed),"styles",sorted({x["style"] for x in mixed}),"veils",sorted({a["name"] for a in veils}),flush=True)
    return {"phases":phases,"mixed":mixed}
def capture_overlap(p,name,surface=None):
    try:
        p.wait_for_function("window.__wipeCaptured===true",timeout=45000)
        print("MIDFRAME",name,p.evaluate("window.__wipeSamples.slice(-2)"),flush=True)
        (surface or p).screenshot(path=str(OUT/(name+"-overlap.png")))
    except Exception:
        print("CAPTURE FAILED",name,p.evaluate("()=>({h:window.__wipeHistory,samples:window.__wipeSamples?.slice(0,12),native:typeof document.startViewTransition,fullscreen:!!document.fullscreenElement,hidden:document.hidden,phase:ZZScreenFX.phase()})"),flush=True)
        (surface or p).screenshot(path=str(OUT/(name+"-capture-failed.png")))
        raise
    finally:
        p.evaluate("()=>{window.__wipeHold=false;window.__wipeRelease?.()}")
def click(p,s):
    p.locator(s).wait_for(state="visible",timeout=90000);p.locator(s).click(timeout=90000)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":749,"height":832},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
    # Test-only control of the match clock, not of the DOM or transition engine.
    # The actual simulator tick, win result and next-match UI run unchanged.
    def seed_result(route):
        response=route.fetch();source=response.text()
        anchor="localize();updateSoccerMusicButton();if(embedded)initSound();start();requestAnimationFrame(frame);"
        assert source.count(anchor)==1
        control="window.__qaEndSoccer=()=>{state.time=.05;state.score[0]=1;state.score[1]=0;state.overtime=false;state.phase='play';};"
        route.fulfill(response=response,body=source.replace(anchor,control+anchor,1))
    c.route("**/zombie-soccer-view.js*",seed_result)
    p=c.new_page();errors=[];p.on("pageerror",lambda e:(errors.append(str(e)),print("PAGEERROR",e,flush=True)));reports={}
    p.on("console",lambda m:print("CONSOLE",m.type,m.text[:500],flush=True) if m.type in ("error","warning") else None)
    p.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000);idle(p);watch(p,True)
    click(p,"#boot-start");capture_overlap(p,"title");p.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000);idle(p)
    reports["title-selection"]=history(p,"title → selection")
    for mode,button in [("garage","garage-open"),("upgrade","upgrade-open"),("radio","radio-open")]:
        watch(p,mode=="garage");click(p,"#"+button)
        if mode=="garage":capture_overlap(p,"garage-loading")
        print("Menu click",mode,p.evaluate("()=>({mode,phase:ZZScreenFX.phase(),loader:document.getElementById('zz-mode-loader')?.dataset.mode,menuBusy:ZZModeLoading.menuBusy(),handler:!!document.getElementById('"+button+"').onclick})"),flush=True)
        try:
            p.wait_for_function("id=>document.getElementById(id).open",arg=mode+"-dialog",timeout=35000)
        except Exception:
            print("MENU STATE",p.evaluate("()=>({mode,phase:ZZScreenFX.phase(),menuBusy:ZZModeLoading.menuBusy(),loader:document.getElementById('zz-mode-loader')?.outerHTML.slice(0,500),h:window.__wipeHistory})"),flush=True)
            p.screenshot(path=str(OUT/("failed-"+mode+".png")))
            raise
        idle(p)
        reports[mode]=history(p,"selection → "+mode+" loader → page")
        animation=p.locator("#"+mode+"-dialog").evaluate("e=>getComputedStyle(e).animationName")
        assert animation=="zz-page-dialog-in",(mode,animation)
        p.screenshot(path=str(OUT/(mode+".png")))
        click(p,"#"+mode+"-close");p.wait_for_function("id=>!document.getElementById(id).open",arg=mode+"-dialog",timeout=30000);p.wait_for_timeout(250)
    click(p,"#options-toggle");p.locator("#options-dialog[open]").wait_for(state="visible")
    assert p.locator("#options-dialog").evaluate("e=>getComputedStyle(e).animationName")=="zz-popup-appear"
    click(p,"#options-close");p.wait_for_timeout(250)
    watch(p,True);click(p,"#start");capture_overlap(p,"campaign-loading")
    p.locator("#zz-mode-loader").wait_for(state="visible",timeout=60000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000);idle(p)
    reports["campaign-entry"]=history(p,"selection → loader → comic")
    p.screenshot(path=str(OUT/"comic.png"));watch(p,True)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt",timeout=12000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))");capture_overlap(p,"comic-play")
    p.wait_for_function("mode==='playing'",timeout=30000);idle(p);reports["comic-game"]=history(p,"comic → play")
    p.screenshot(path=str(OUT/"campaign.png"))
    # Drive the real campaign update loop with two already-independent balls.
    # No changes to the collision engine, power-up state or update function.
    p.evaluate("""()=>{active.dual=8; const a=newBall(175,500,760,0,false),b=newBall(225,500,-760,0,false);
        a.pairGrace=b.pairGrace=0;balls=[a,b];window.__qaPair={a,b};}""")
    p.wait_for_function("window.__qaPair.a.vx<0&&window.__qaPair.b.vx>0",timeout=8000)
    assert p.evaluate("window.__qaPair.a.x<window.__qaPair.b.x")
    assert p.evaluate("balls.length===2&&!!window.ZZBallPairs")
    p.screenshot(path=str(OUT/"ball-pair-campaign.png"))
    p.evaluate("()=>{delete active.dual;resetBalls();}")
    print("PASS live campaign two fast balls rebound with skills intact",flush=True)
    click(p,"#pause");p.wait_for_function("mode==='paused'");assert p.locator("#overlay").evaluate("e=>getComputedStyle(e).animationName")=="zz-overlay-in"
    watch(p,True);click(p,"#pause-main-menu");capture_overlap(p,"return-selection");p.wait_for_function("mode==='menu'",timeout=30000);idle(p);reports["back-selection"]=history(p,"pause → selection")
    watch(p,True);click(p,"#soccer-entry");capture_overlap(p,"soccer-entry");p.wait_for_function("window.ZZSoccerFrameActive?.()",timeout=60000)
    p.wait_for_function("document.getElementById('zz-soccer-host')?.style.visibility==='visible'",timeout=90000);idle(p)
    reports["soccer-entry"]=history(p,"selection → soccer loader")
    end=time.monotonic()+60;frame=None
    while time.monotonic()<end:
        frame=next((f for f in p.frames if "zombie-soccer.html" in f.url),None)
        if frame:break
        p.wait_for_timeout(100)
    assert frame
    frame.wait_for_function("document.documentElement.dataset.socVisible==='true'",timeout=120000);idle(frame)
    p.screenshot(path=str(OUT/"soccer.png"))
    frame.evaluate("()=>window.__qaEndSoccer()")
    frame.locator("#end-card").wait_for(state="visible",timeout=15000)
    assert frame.locator("#end-card").evaluate("e=>getComputedStyle(e).animationName")=="zz-overlay-in"
    watch(frame);click(frame,"#play")
    frame.locator("#soc-loading").wait_for(state="visible",timeout=30000)
    frame.locator("#soc-loading").wait_for(state="hidden",timeout=120000);idle(frame)
    reports["soccer-rematch"]=history(frame,"soccer result → loader → match")
    click(frame,"#pause");watch(p);click(frame,"#pause-main-menu");p.wait_for_function("!window.ZZSoccerFrameActive?.()",timeout=30000);idle(p)
    reports["soccer-back"]=history(p,"soccer → selection")
    # Confirm the true board rather than viewport on both tall mobile and
    # landscape/desktop-style letterboxing, without altering source scene geometry.
    p.evaluate("async()=>{if(document.fullscreenElement)await document.exitFullscreen();}")
    p.wait_for_function("!document.fullscreenElement")
    p.wait_for_timeout(750) # Chromium requires a normal window before viewport resize.
    for width,height in [(390,844),(1280,720)]:
        # V748: the preceding real UI gesture may restore mobile fullscreen.
        # Exit immediately before every intentional viewport resize.
        p.evaluate("async()=>{if(document.fullscreenElement)await document.exitFullscreen();}")
        p.wait_for_function("!document.fullscreenElement")
        p.wait_for_timeout(750)
        p.set_viewport_size({"width":width,"height":height});p.wait_for_timeout(500)
        watch(p,True);click(p,"#garage-open");capture_overlap(p,f"garage-{width}x{height}")
        p.locator("#garage-dialog[open]").wait_for(state="visible",timeout=60000);idle(p)
        reports[f"garage-{width}x{height}"]=history(p,f"garage {width}x{height}")
        click(p,"#garage-close");p.wait_for_function("!document.getElementById('garage-dialog').open",timeout=30000);p.wait_for_timeout(300)
    assert not errors,errors
    styles={x["style"] for route in reports.values() for x in route["mixed"]};assert {"menu","return","comic","play","load"}<=styles,styles
    veils={a["name"] for route in reports.values() for sample in route["mixed"] for a in sample["animations"] if a["name"].startswith("zz-block-")}
    assert {"zz-block-forward","zz-block-back","zz-block-comic","zz-block-impact","zz-block-loader"}<=veils,veils
    arrangements={(x.get("mosaic"),x.get("mosaicOffset")) for route in reports.values() for x in route["mixed"]};assert len(arrangements)>=4,arrangements
    (OUT/"report.json").write_text(json.dumps(reports,indent=2));print("PASS all screen routes, actual old/new overlap, five distinct styles, no stuck covers",flush=True)
    c.close();b.close()
