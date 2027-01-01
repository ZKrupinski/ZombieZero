"""Actual mobile title, menus, comic, stage and soccer transition lifecycle."""
import json,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path("screen-transition-qa");OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
# Complete valid save schema; first three part unlocks match the stage-clear reward.
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"mechanic":False,"tickets":10,"badges":0,"best":{"campaign":3,"mini":3,"fortress":3,"endless":3},"levels":{"grip":0,"wide":0,"cushion":0},"loads":[{"0":"grip"}],"xp":[12],"craneStarterGrant":10,"craneCredits":0,"craneReserved":False}}
def idle(p):p.wait_for_function("window.ZZScreenFX?.phase()==='idle'&&document.getElementById('zz-screen-wipe')?.hidden",timeout=20000)
def watch(p,hold=False):
    # Sample the real frame-paced polygon, never seek or pause it.
    p.evaluate("""hold=>{window.__wipeObserver?.disconnect();cancelAnimationFrame(window.__wipeSample||0);window.__wipeHistory=[];window.__wipeSamples=[];window.__wipeCaptured=false;window.__wipeHold=hold;window.__wipePair=[];const el=document.getElementById('zz-screen-wipe');
      const release=()=>{for(const a of window.__wipePair)a.play();window.__wipePair=[];};window.__wipeRelease=release;
      const rect=target=>{const r=target?.getBoundingClientRect();return r?{left:r.left,top:r.top,width:r.width,height:r.height}:null;};
      const coverage=clip=>{
        if(clip==='none')return 1;
        const n=[...clip.matchAll(/(-?[0-9.]+)%/g)].map(m=>Number(m[1])),pts=[];
        for(let i=0;i<n.length;i+=2)pts.push([n[i],n[i+1]]);
        if(pts.length<4)return -1;
        const contains=(x,y)=>{let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [a,b]=pts[i],[c,d]=pts[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;};
        let count=0;for(let y=5;y<100;y+=10)for(let x=5;x<100;x+=10)if(contains(x,y))count++;
        return count/100;
      };
      const sample=()=>{
        if(!['covering','revealing'].includes(el.dataset.phase)||el.hidden)return;
        const pair=document.getAnimations().filter(a=>/^zz-(mosaic-|block-)/.test(a.animationName||''));
        const st=getComputedStyle(el),art=getComputedStyle(el.querySelector('#zz-screen-wipe-art'));
        const fraction=coverage(art.clipPath);
        if(hold&&!window.__wipeCaptured&&pair.length>=1&&fraction>.18&&fraction<.82)window.__wipeCaptured=true;
        const gameState=typeof window.__qaMatchClock==='function'?window.__qaMatchClock():typeof mode==='string'&&typeof clock==='number'?{mode,clock,lives:typeof lives==='number'?lives:null}:null;
        const board=document.querySelector('#field')?.closest('.board')||document.getElementById('game');
        const animations=pair.map(a=>({name:a.animationName,progress:a.effect?.getComputedTiming()?.progress,duration:a.effect?.getTiming()?.duration}));
        window.__wipeSamples.push({phase:el.dataset.phase,ticket:window.ZZScreenFX.revealTicket(),scope:el.dataset.scope,box:rect(el),board:rect(board),viewport:{width:innerWidth,height:innerHeight},cellX:parseFloat(st.getPropertyValue('--zz-frame-cell-x')),cellY:parseFloat(st.getPropertyValue('--zz-frame-cell-y')),clip:st.clipPath,iris:art.clipPath,fraction,wipe:el.dataset.wipe,transitionId:el.dataset.transitionId,opacity:Number(art.opacity),style:el.dataset.style,mosaic:el.dataset.mosaic,mosaicReady:el.dataset.mosaicReady,mosaicOffset:el.dataset.mosaicOffset,background:art.backgroundImage,accent:art.animationName,at:performance.now(),animations,gameState});
      };
      const observer=new MutationObserver(()=>{window.__wipeHistory.push({phase:el.dataset.phase,engine:el.dataset.engine,style:el.dataset.style,at:performance.now(),hidden:el.hidden});sample();});
      observer.observe(el,{attributes:true,attributeFilter:['data-phase','data-engine','data-style','hidden']});window.__wipeObserver=observer;
      const loop=()=>{sample();window.__wipeSample=requestAnimationFrame(loop)};loop();
      window.__wipeClick=null;document.addEventListener('click',()=>{if(window.__wipeClick===null)window.__wipeClick=performance.now();},{once:true,capture:true});
    }""",hold)
def history(p,name):
    h=p.evaluate("window.__wipeHistory");phases=[x["phase"] for x in h]
    samples=p.evaluate("window.__wipeSamples")
    assert "covering" in phases and "covered" in phases and "revealing" in phases and phases[-1]=="idle",(name,h)
    assert all(x.get("engine")=="compositor" for x in h),(name,h)
    mixed=[x for x in samples if any(a["name"].startswith("zz-mosaic-") and a["duration"] in [650,780] for a in x["animations"])]
    assert mixed,(name,"no active live mosaic animation",h,samples[:12])
    for phase in ("covering","revealing"):
        frames=[x for x in mixed if x["phase"]==phase and x["iris"].startswith("polygon(")]
        assert len(frames)>=3,(name,phase,"no visible polygon animation")
        assert any(.12<x["fraction"]<.88 for x in frames),(name,phase,"missing intermediate aperture",[(x["fraction"],x["wipe"],x["at"],x["animations"]) for x in frames])
        assert max(x["fraction"] for x in frames)-min(x["fraction"] for x in frames)>.25,(name,phase,"aperture did not move")
        for x,y in zip(frames,frames[1:]):
            if x["transitionId"]==y["transitionId"]:
                assert (y["fraction"]>=x["fraction"]-.015 if phase=="covering" else y["fraction"]<=x["fraction"]+.015),(name,phase,"non-monotonic coverage",x["fraction"],y["fraction"])
    # A live reveal blocks input; any two adjacent reveal samples with the
    # same committed game phase must have identical simulation clocks.
    for a,b in zip(mixed,mixed[1:]):
        if a['phase']==b['phase']=='revealing' and a['ticket']==b['ticket'] and a['ticket']>0 and a['gameState'] and b['gameState'] and a['gameState'].get('mode')==b['gameState'].get('mode'):
            assert a['gameState']==b['gameState'],(name,'simulation advanced during reveal',a['gameState'],b['gameState'])
    assert any(x.get("mosaicReady")=="true" and "face-mosaic-v783-"+str(x.get("mosaic"))+".webp?v=783" in x.get("background","") for x in mixed),(name,"tilted face mosaic not decoded",mixed[:3])
    if name=="title → selection":
        assert all(s["scope"]=="title" and abs(s["box"]["width"]-s["viewport"]["width"])<2 and abs(s["box"]["height"]-s["viewport"]["height"])<2 for s in mixed),(name,mixed[:2])
    else:
        for s in mixed:
            assert s["scope"]=="board" and s["board"],(name,s)
            assert all(abs(s["box"][k]-s["board"][k])<2 for k in ["left","top","width","height"]),(name,s)
            assert abs(s["box"]["width"]*710/s["box"]["height"]-450)<2,(name,s)
            assert abs(s["cellX"]*7-s["box"]["width"])<1 and abs(s["cellY"]*11-s["box"]["height"])<1,(name,s)
            assert s["clip"]!="none",(name,s)
    timing=[];previous=None
    for item in h:
        if previous and previous["phase"]!=item["phase"]:timing.append({"from":previous["phase"],"to":item["phase"],"ms":round(item["at"]-previous["at"],1)})
        if not previous or previous["phase"]!=item["phase"]:previous=item
    timing_click=p.evaluate("window.__wipeClick")
    first=next(x for x in h if x["phase"]=="covering")
    first_visible=next((x for x in mixed if .05<x["fraction"]<.95),None)
    metrics={"click_to_cover_ms":round(first["at"]-timing_click,1) if timing_click is not None else None,"click_to_partly_visible_ms":round(first_visible["at"]-timing_click,1) if first_visible and timing_click is not None else None,"phases":timing}
    print("PASS",name,"styles",sorted({x["style"] for x in mixed}),"timing",metrics,flush=True)
    return {"phases":phases,"mixed":mixed,"timing":metrics}
def capture_overlap(p,name,surface=None):
    try:
        p.wait_for_function("window.__wipeCaptured===true",timeout=45000)
        print("MIDFRAME",name,p.evaluate("window.__wipeSamples.slice(-2)"),flush=True)
        (surface or p).screenshot(path=str(OUT/(name+"-overlap.png")))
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
        control="window.__qaMatchClock=()=>({mode:state.phase,tick:state.tick,time:state.time});window.__qaEndSoccer=()=>{state.time=.05;state.score[0]=1;state.score[1]=0;state.overtime=false;state.phase='play';};"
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
    arrangements={(x.get("mosaic"),x.get("mosaicOffset")) for route in reports.values() for x in route["mixed"]};assert len(arrangements)>=4,arrangements
    # Real selection UI, production API and CSS: cover / reveal every one
    # of the nine directions exactly once using the natural shuffled bag.
    # No forced animation seek. The geometry is sampled from computed styles.
    def inside(clip,x,y):
        vals=[float(n) for n in re.findall(r"(-?[0-9.]+)%",clip)]
        pts=list(zip(vals[::2],vals[1::2]));v=False
        for i,(a,b) in enumerate(pts):
            c,d=pts[i-1]
            if ((b>y)!=(d>y)) and x<(c-a)*(y-b)/(d-b)+a:v=not v
        return v
    source_dest={"down":((50,8),(50,92)),"up":((50,92),(50,8)),"right":((8,50),(92,50)),"left":((92,50),(8,50)),"down-right":((8,8),(92,92)),"down-left":((92,8),(8,92)),"up-right":((8,92),(92,8)),"up-left":((92,92),(8,8))}
    directions=set();last_direction=None
    for n in range(17):
        watch(p,False)
        p.evaluate("()=>{void ZZScreenFX.cover(false,'menu')}")
        p.wait_for_function("()=>{let e=document.getElementById('zz-screen-wipe');return e.dataset.phase==='covering'&&window.__wipeSamples.some(s=>s.phase==='covering'&&s.fraction>.28&&s.fraction<.72)}",timeout=20000)
        direction=p.locator("#zz-screen-wipe").get_attribute("data-wipe")
        assert direction!=last_direction,("repeated adjacent wipe",direction);last_direction=direction
        new=direction not in directions
        if new:p.screenshot(path=str(OUT/(direction+"-cover.png")))
        p.wait_for_function("ZZScreenFX.phase()==='covered'",timeout=20000)
        assert p.evaluate("()=>{let e=document.getElementById('zz-screen-wipe');return getComputedStyle(e.firstElementChild).clipPath==='none'&&ZZScreenFX.blocksGameplay()}")
        p.evaluate("()=>{void ZZScreenFX.reveal()}")
        p.wait_for_function("()=>document.getElementById('zz-screen-wipe').dataset.phase==='revealing'&&window.__wipeSamples.some(s=>s.phase==='revealing'&&s.fraction>.28&&s.fraction<.72)",timeout=20000)
        if new:p.screenshot(path=str(OUT/(direction+"-reveal.png")))
        idle(p)
        route=history(p,"direction "+direction);reports["direction-"+str(n)]=route
        for phase in ("covering","revealing"):
            samples=[x for x in route["mixed"] if x["phase"]==phase and x["animations"] and .25<x["animations"][0]["progress"]<.75]
            assert samples,(direction,phase,"missing moving frame")
            mid=min(samples,key=lambda x:abs(x["animations"][0]["progress"]-.5))
            clip=mid["iris"]
            if direction=="iris":
                assert not inside(clip,50,50),(phase,clip)
                assert all(inside(clip,*q) for q in [(7,7),(93,7),(7,93),(93,93)]),(phase,clip)
            else:
                src,dst=source_dest[direction];assert inside(clip,*(src if phase=="covering" else dst)),(phase,direction,clip)
                assert not inside(clip,*(dst if phase=="covering" else src)),(phase,direction,clip)
        directions.add(direction)
        if len(directions)==9:break
    assert directions==set(source_dest)|{"iris"},directions
    print("PASS all 9 natural directions; true outside-in iris; both midframes in each; no adjacent repeat",flush=True)
    (OUT/"report.json").write_text(json.dumps(reports,indent=2));print("PASS all screen routes, live scene/veil overlap, all 9 directions, no stuck covers",flush=True)
    c.close();b.close()
