"""Actual mobile title, menus, comic, stage and soccer transition lifecycle."""
import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path("screen-transition-qa");OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
# Complete valid save schema; first three part unlocks match the stage-clear reward.
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"mechanic":False,"tickets":10,"badges":0,"best":{"campaign":3,"mini":3,"fortress":3,"endless":3},"levels":{"grip":0,"wide":0,"cushion":0},"loads":[{"0":"grip"}],"xp":[12],"craneStarterGrant":10,"craneCredits":0,"craneReserved":False}}
def idle(p):p.wait_for_function("window.ZZScreenFX?.phase()==='idle'&&document.getElementById('zz-screen-wipe')?.hidden",timeout=20000)
def watch(p):
    p.evaluate("""()=>{window.__wipeObserver?.disconnect();window.__wipeHistory=[];const el=document.getElementById('zz-screen-wipe');
      const observer=new MutationObserver(()=>{window.__wipeHistory.push({phase:el.dataset.phase,at:performance.now(),
       hidden:el.hidden,w:el.getBoundingClientRect().width,bg:getComputedStyle(el).backgroundColor})});
      observer.observe(el,{attributes:true,attributeFilter:['data-phase','hidden']});window.__wipeObserver=observer;}""")
def history(p,name):
    h=p.evaluate("window.__wipeHistory");phases=[x["phase"] for x in h]
    assert "covering" in phases and "covered" in phases and "revealing" in phases and phases[-1]=="idle",(name,h)
    assert any(x["phase"]=="covered" and x["w"]>0 and x["bg"]=="rgb(5, 7, 10)" for x in h),(name,h)
    print("PASS",name,phases,flush=True);return phases
def click(p,s):
    p.locator(s).wait_for(state="visible",timeout=90000);p.locator(s).click(timeout=90000)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":450,"height":710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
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
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000);idle(p);watch(p)
    click(p,"#boot-start");p.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000);idle(p)
    reports["title-selection"]=history(p,"title → selection")
    for mode,button in [("garage","garage-open"),("upgrade","upgrade-open"),("radio","radio-open")]:
        watch(p);click(p,"#"+button)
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
    watch(p);click(p,"#start")
    p.locator("#zz-mode-loader").wait_for(state="visible",timeout=60000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000);idle(p)
    reports["campaign-entry"]=history(p,"selection → loader → comic")
    p.screenshot(path=str(OUT/"comic.png"));watch(p)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt",timeout=12000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'",timeout=30000);idle(p);reports["comic-game"]=history(p,"comic → play")
    p.screenshot(path=str(OUT/"campaign.png"))
    click(p,"#pause");p.wait_for_function("mode==='paused'");assert p.locator("#overlay").evaluate("e=>getComputedStyle(e).animationName")=="zz-overlay-in"
    watch(p);click(p,"#pause-main-menu");p.wait_for_function("mode==='menu'",timeout=30000);idle(p);reports["back-selection"]=history(p,"pause → selection")
    watch(p);click(p,"#soccer-entry");p.wait_for_function("window.ZZSoccerFrameActive?.()",timeout=60000)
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
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps(reports,indent=2));print("PASS all screen routes, no stuck covers",flush=True)
    c.close();b.close()
