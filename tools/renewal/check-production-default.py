"""Default v730 game entry and safe legacy fallback, using disposable browser profiles.
Never writes production saves. Only the test soccer fixture forces a GRN matchup.
"""
import json
import time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173"
# A valid legacy garage snapshot: the real reward path writes new part levels
# and may advance a previous best. Keep tickets absent for the starter grant.
FIXTURE = {"version": 1, "legacyUnlockedModes": [], "garage": {"mechanic": False, "badges": 0, "levels": {}, "loads": [], "xp": [], "best": {"campaign": 3, "mini": 3, "fortress": 3, "endless": 3}}}
STATE = """()=>({mode,runMode,wave,green:foes.filter(z=>!z.boss&&z.form===0&&!Number.isInteger(z.eliteKind)).length,bridge:window.ZZRenewalBridge.status()})"""

def setup(browser, fail=False):
    context = browser.new_context(viewport={"width":450,"height":710}, device_scale_factor=1,
                                  is_mobile=True, has_touch=True, service_workers="block", locale="en-US")
    context.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
    context.add_init_script("""(()=>{const images=new Set();window.__clawMascotTestPixels=images;
      Object.defineProperty(window,'ZZRenewalCatalog',{configurable:true,set(catalog){
        Object.defineProperty(window,'ZZRenewalCatalog',{value:catalog,writable:true,configurable:true});
        const proto=catalog.RenewalRenderer.prototype,draw=proto.draw;
        proto.draw=function(ctx,v,d,f,x,y,scale){
          const ok=draw.call(this,ctx,v,d,f,x,y,scale);
          if(ok&&ctx.canvas.width===128&&ctx.canvas.height===128&&d==='front'&&f===0&&x===0&&y===0){
            const rgba=ctx.getImageData(0,0,128,128).data;let hash=2166136261;for(const b of rgba)hash=Math.imul(hash^b,16777619);images.add(hash>>>0);}
          return ok;
        };
      }});
    })();""")
    page = context.new_page()
    errors, bad = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: bad.append((r.status,r.url)) if r.status>=400 and "/renewal-v2/" in r.url else None)
    if fail:
        page.route("**/renewal-v2/walk/manifest.json*", lambda route: route.abort())
    else:
        def force_green(route):
            response = route.fetch()
            text = response.text()
            selection="const pair=elites.length?S.pickClubs(seed,lastClubs,elites,stage>=2&&stage<=19):S.pickClubs(seed,lastClubs);"
            assert selection in text
            route.fulfill(response=response,body=text.replace(selection,"const pair=[3,0];",1))
        page.route("**/zombie-soccer-view.js*",force_green)
    page.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    assert page.evaluate("ZZRenewalBridge.enabled && ZZRenewalBridge.status().packedCohort && !ZZRenewalBridge.status().active")
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
    page.locator("#boot-start").click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
    page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    return context,page,errors,bad

def first_death(page, critical=False):
    # The actual game's strike, death queue, timed hit-freeze, and draw loop.
    # No production save changes: a disposable browser profile is in use.
    before=page.evaluate("ZZRenewalBridge.status().death")
    assert before["packedFrames"]>=300 and before["pages"]==16 and before["sourceSheets"]==0,before
    result=page.evaluate("""async critical=>{
      const z=foes.filter(z=>ZZRenewalBridge.eligible(z))[1]||foes.find(z=>ZZRenewalBridge.eligible(z));
      if(!z)return null;
      const old=ZZRenewalBridge.status().death, started=performance.now(), intervals=[];
      let prev=started,first=null,frames=0;
      damage(z,z.hp,false,{x:0,y:-1},critical,false);
      if(!enemyDeaths.some(d=>d.source===z))throw Error('Actual death queue missing');
      return await new Promise((resolve,reject)=>{
        function sample(now){
          intervals.push(now-prev);prev=now;frames++;
          const d=enemyDeaths.find(d=>d.source===z),stats=ZZRenewalBridge.status().death;
          if(first===null&&stats.packedHits>old.packedHits)first=now-started;
          if(!d&&first!==null){resolve({before:old,after:stats,freezeInclusiveFirstMs:first,frames,maxInterval:Math.max(...intervals),critical});return;}
          if(now-started>12000){reject(Error('Death render or completion timeout '+JSON.stringify({mode,wave,clock,first,frames,stats,death:d&&{t:d.t,freeze:d.freeze,split:d.split,spriteMode:d.spriteMode},screen:ZZScreenFX.phase(),hidden:document.hidden})));return;}
          requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
    }""",critical)
    assert result["after"]["misses"]==result["before"]["misses"],result
    assert result["after"]["packedHits"]>result["before"]["packedHits"],result
    assert result["after"]["sourceSheets"]==0 and result["after"]["cacheMiB"]==0,result
    print("V745 actual first death",result,flush=True)

def next_stage_fixture(page, expected, ordinal=2):
    # End the disposable stage and let production prepare the next stage,
    # run its cinematic transition, and mount the real animation/FX state.
    # Advance exactly one stage from the actual run. Never synthesize a
    # high-wave reward or mutate the run's progression counter for this test.
    started=time.monotonic()
    prior=page.evaluate("wave")
    target=prior+1
    assert target==(ordinal+50 if expected=="endless" else ordinal)
    # Delay the actual next arena response. The load cover must be painted
    # before this request, and the old last death + clear announcement must
    # already be visible. No simulated immediate clear or synthetic rewards.
    delayed=[]
    image_glob="**/assets/stages/"+("bg-11.webp" if expected=="endless" else "bg-02.webp")
    def delay_arena(route):
        delayed.append(route.request.url)
        time.sleep(.65)
        route.continue_()
    page.route(image_glob,delay_arena)
    page.evaluate("""target=>{
      const z=foes.find(z=>ZZRenewalBridge.eligible(z));
      if(!z)throw Error('No actual last zombie');
      const t=window.__zzClearTrace={started:performance.now(),target,prior:wave,
        beforeCoins:ZZProgression.garage().tickets,beforeHits:ZZRenewalBridge.status().death.packedHits,
        banner:null,prep:null,commit:null};
      const announce=drawStageAnnouncement,prepare=prepareStageArt,advance=advanceStage,refill=refillEndlessWave;
      drawStageAnnouncement=function(word,...args){
        const out=announce.call(this,word,...args);
        const correct=runMode==='endless'?mode==='endlessShift'&&!endlessShiftSpawned:mode==='clearing'&&word.includes('CLEAR');
        if(correct&&wave===t.prior&&!enemyDeaths.length&&!t.banner)t.banner={at:performance.now(),word,hits:ZZRenewalBridge.status().death.packedHits};
        return out;
      };
      prepareStageArt=function(n,...args){
        if(n===target&&!t.prep){
          const root=document.getElementById('zz-mode-loader');
          t.prep={at:performance.now(),clock,mode,shown:nextStageLoad?.shown,visible:!!root&&!root.hidden&&getComputedStyle(root).visibility!=='hidden'&&!root.dataset.atomicPending,deaths:enemyDeaths.length};
        }
        return prepare.call(this,n,...args);
      };
      advanceStage=function(...args){if(wave===t.prior&&!t.commit)t.commit={at:performance.now(),clock};return advance.apply(this,args)};
      refillEndlessWave=function(...args){if(wave===t.prior&&!t.commit)t.commit={at:performance.now(),clock};return refill.apply(this,args)};
      window.__zzClearTraceRestore=()=>{drawStageAnnouncement=announce;prepareStageArt=prepare;advanceStage=advance;refillEndlessWave=refill;return {...t,afterCoins:ZZProgression.garage().tickets}};
      foes=[z];damage(z,z.hp,false,{x:0,y:-1},false,false);
      if(!enemyDeaths.some(d=>d.source===z)||!['clearing','endlessShift'].includes(mode))throw Error('Final kill did not enter clear with actual death queue');
      if(t.prep)throw Error('Premature next-stage preparation during last hit');
    }""",target)
    deadline=time.monotonic()+80
    while time.monotonic()<deadline:
        state=page.evaluate(STATE)
        if state["wave"]==target and state["mode"]=="playing":break
        # Endless now requires the player's run-only card selection before
        # starting the next-stage asset loader. Preserve the original trace
        # assertions and verify the modal did not hide the last death.
        if expected=="endless" and page.locator("#endless-growth-dialog").is_visible():
            choice=page.evaluate("""()=>({wave,prior:window.__zzClearTrace.prior,
              deaths:enemyDeaths.length,prep:window.__zzClearTrace.prep,
              levels:ZZEndlessGrowth.snapshot().levels})""")
            assert choice["wave"]==choice["prior"] and choice["deaths"]==0 and not choice["prep"],choice
            assert sum(choice["levels"].values())==0,choice
            page.locator("#endless-growth-dialog button").first.click(timeout=10000)
            page.evaluate("window.__zzClearTrace.growthPicked=ZZEndlessGrowth.snapshot().lastChoiceWave")
        if state["mode"]=="stageComic":
            page.evaluate("""()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}""")
        if state["mode"]=="building" and page.locator("#fortress-ready").is_visible() and page.locator("#fortress-ready").is_enabled():
            page.locator("#fortress-ready").click(timeout=10000)
        page.wait_for_timeout(125)
    page.wait_for_function("wave===%d&&mode==='playing'&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')"%target,timeout=30000)
    trace=page.evaluate("window.__zzClearTraceRestore()")
    page.unroute(image_glob,delay_arena)
    assert trace["banner"] and trace["prep"] and trace["commit"],trace
    if expected=="endless":
        assert trace.get("growthPicked")==trace["prior"]-50,trace
    assert trace["banner"]["hits"]>trace["beforeHits"],trace
    assert trace["started"]<trace["banner"]["at"]<trace["prep"]["at"]<trace["commit"]["at"],trace
    assert trace["prep"]["mode"]=="stageLoading" and trace["prep"]["shown"] and trace["prep"]["visible"] and trace["prep"]["deaths"]==0,trace
    assert trace["commit"]["clock"]==trace["prep"]["clock"],trace
    assert trace["afterCoins"]-trace["beforeCoins"]==1,trace
    assert trace["commit"]["at"]-trace["prep"]["at"]>=500,trace
    assert delayed,trace
    report={"stagePrepareMs":round(1000*(time.monotonic()-started),2),"state":page.evaluate(STATE),"effects":page.evaluate("preparedStage?.effects"),"clearTrace":trace}
    assert report["state"]["runMode"]==expected and report["state"]["bridge"]["active"],report
    assert report["effects"]["status"]=="ready",report
    assert report["state"]["bridge"]["death"]["packedMiB"]<=42 and report["state"]["bridge"]["count"]>0,report
    print("V745 fresh stage",report,flush=True)

def late_swarm_death_benchmark(page):
    # Exercise the real high-wave art/adapter with 144 actors, independent of
    # progression rewards. The active mini stage and disposable save are
    # unchanged. This executes actual Canvas draws from the decoded atlas.
    result=page.evaluate("""async()=>{
      const stateBefore={wave,mode,score,best:JSON.stringify(ZZProgression.garage().best)};
      const started=performance.now(),plan=ZZRenewalBridge.requestStage(31,'mini');
      await plan.promise;
      if(plan.status!=='ready')throw Error('Late swarm preparation '+plan.status);
      const a=plan.adapter,cv=document.createElement('canvas');cv.width=450;cv.height=710;
      const ctx=cv.getContext('2d');
      const actors=Array.from({length:144},(_,i)=>({seed:i*.293+1,form:0,x:10+(i%16)*26,y:10+Math.floor(i/16)*60,w:33,h:44}));
      const count=a.prepare(actors),d=a.death,missing=d.stats.misses,before=d.stats.packedHits;
      const prewarmMs=performance.now()-started;
      let paints=0,visible=false,peakMs=0;
      for(const critical of [false,true])for(let f=0;f<8;f++){
        ctx.clearRect(0,0,450,710);const time=performance.now();
        for(const z of actors)if(a.drawDeath(ctx,z,critical,(f+.25)*(critical?.58:.52)/8,.6))paints++;
        peakMs=Math.max(peakMs,performance.now()-time);
        if(f===0)visible||=ctx.getImageData(0,0,450,710).data.some((v,i)=>i%4===3&&v>0);
      }
      return {stateBefore,stateAfter:{wave,mode,score,best:JSON.stringify(ZZProgression.garage().best)},count,paints,visible,prewarmMs,peakMs,packedMiB:d.packedBytes/1048576,misses:d.stats.misses-missing,hits:d.stats.packedHits-before};
    }""")
    assert result["stateBefore"]==result["stateAfter"],result
    assert result["count"]==144 and result["paints"]==result["hits"]==2304 and result["visible"],result
    assert result["misses"]==0 and result["packedMiB"]<=42,result
    print("V745 late Swarm 144-actor real bitmap death benchmark",result,flush=True)

def enter(page, selector, expected, fail=False):
    page.locator(selector).wait_for(state="visible",timeout=90000)
    page.wait_for_function("sel=>!document.querySelector(sel).disabled && getComputedStyle(document.querySelector(sel)).pointerEvents!=='none'",arg=selector,timeout=30000)
    page.locator(selector).click(timeout=60000)
    page.wait_for_function("['playing','building','stageComic','stageNumber'].includes(mode)",timeout=120000)
    end=time.monotonic()+100
    defense_clicked=False
    while time.monotonic()<end:
        state=page.evaluate(STATE)
        if state["mode"]=="playing": break
        if state["mode"]=="stageComic":
            page.evaluate("""()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}""")
        if state["mode"]=="building" and not defense_clicked and page.locator("#fortress-ready").is_visible() and page.locator("#fortress-ready").is_enabled():
            page.locator("#fortress-ready").click(timeout=10000)
            defense_clicked=True
        page.wait_for_timeout(150)
    page.wait_for_function("mode==='playing'",timeout=30000)
    page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    state=page.evaluate(STATE)
    assert state["runMode"]==expected, state
    if fail:
        assert state["green"]>0 and not state["bridge"]["active"],state
    else:
        assert state["green"]>0 and state["bridge"]["count"]==state["green"] and state["bridge"]["active"],state
        page.wait_for_function("ZZRenewalBridge.status().walk?.packedHits>0",timeout=15000)
    print("V730 ACTUAL",expected,"legacy fallback" if fail else "default packed",state["green"],flush=True)
    if not fail:
        assert page.evaluate("preparedStage?.effects?.status==='ready' && !!burningFlameAtlas.cache?.regular"),page.evaluate("preparedStage?.effects")
        first_death(page)
        next_stage_fixture(page,expected)
        first_death(page,critical=True)
        page.locator("#pause").click(timeout=60000)
        page.wait_for_function("mode==='paused'",timeout=15000)
        if expected=="mini":
            late_swarm_death_benchmark(page)
        page.locator("#pause-main-menu").click(timeout=60000)
        page.wait_for_function("mode==='menu'",timeout=30000)
        page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)

with sync_playwright() as p:
    browser=p.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    try:
        ctx,page,errors,bad=setup(browser)
        page.locator("#radio-open").wait_for(state="visible",timeout=90000)
        page.locator("#radio-open").click(timeout=60000)
        page.locator("#claw-canvas").wait_for(state="visible",timeout=90000)
        page.wait_for_function("document.querySelector('#radio-dialog').open && ZZCrane.shapes(ZZCrane.mascotLookKey(35)).length>0",timeout=90000)
        result=page.evaluate("""()=>{const C=ZZCrane,keys=Array.from({length:36},(_,i)=>C.visualKey('z_green_zombie','0-mix-'+i));
          const silhouettes=keys.map(k=>JSON.stringify(C.shapes(k)));
          const d=ZZProgression.garage(),board=d.crane;
          return {keys,distinct:new Set(silhouettes).size,pixels:window.__clawMascotTestPixels.size,allMasks:keys.every(k=>k.startsWith('z_green_zombie@')&&C.shapes(k).length>0),bodies:board.bodies.length,stock:C.CATALOG_ZOMBIES.length,legacyStock:C.ZOMBIES.length,newMasks:C.CATALOG_ADDITIONS.every(z=>C.shapes(z.id).length>0),
             green:board.bodies.filter(v=>v.id==='z_green_zombie'||v.id.startsWith('z_mascot_')).map(v=>C.visualKey(v.id,v.serial)),coins:d.tickets,credits:d.craneCredits};}""")
        assert result["allMasks"] and len(set(result["keys"]))==36 and result["distinct"]>=6 and result["pixels"]==36,result
        assert result["bodies"]>0 and result["stock"]==80 and result["legacyStock"]==15 and result["newMasks"] and len(set(result["green"]))>=12 and result["coins"]==10 and result["credits"]==0,result
        # Verify actual draw loop, not only the manifest: canvas is painted and shows stock.
        page.wait_for_function("""()=>{const c=document.getElementById('claw-canvas'),d=c.getContext('2d').getImageData(50,200,400,300).data;return d.some((v,i)=>i%4===3&&v>0)}""",timeout=15000)
        print("V731 ACTUAL CLAW",result,flush=True)
        page.locator("#radio-close").click(timeout=60000)
        page.wait_for_function("!document.querySelector('#radio-dialog').open && mode==='menu'",timeout=30000)
        for selector,name in [("#start","campaign"),("#mini-horde","mini"),("#fortress-horde","fortress"),("#endless","endless")]:
            enter(page,selector,name)
        page.locator("#soccer-entry").click(timeout=60000)
        page.frame_locator("#zz-soccer-host iframe").locator("#field").wait_for(state="visible",timeout=90000)
        frame=next(f for f in page.frames if "zombie-soccer.html" in f.url)
        frame.wait_for_function("ZZRenewalBridge.status().soccerStatus==='ready'&&ZZRenewalBridge.status().soccerDraws>0",timeout=90000)
        print("V730 ACTUAL SOCCER GRN",frame.evaluate("ZZRenewalBridge.status().soccerDraws"),flush=True)
        assert not errors,errors
        assert not bad,bad
        ctx.close()
        ctx,page,errors,bad=setup(browser,True)
        enter(page,"#start","campaign",True)
        assert not errors,errors
        ctx.close()
    finally:
        browser.close()
