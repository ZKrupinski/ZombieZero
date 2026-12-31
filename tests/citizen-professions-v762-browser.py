"""Mobile actual campaign entry: role cooldown gating, real support throw and visual cue."""
import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path("citizen-recovery-qa")/"profession-support-v766";OUT.mkdir(parents=True,exist_ok=True)
BASE="http://127.0.0.1:4173"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":450,"height":710},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("""(()=>{window.__roleCues=[];window.__roleWords=[];const origText=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(/POWER TOSS|경찰 강투|警官 強投|OFFICE COVER|셰프 해독|BACKUP \+1/.test(String(t)))window.__roleWords.push(t);return origText.call(this,t,...args)};const orig=CanvasRenderingContext2D.prototype.drawImage;
       CanvasRenderingContext2D.prototype.drawImage=function(t,...args){if(/passive-icons-v203|citizen-role-symbols-v766/.test(t?.src||'')&&args.length===8&&args[5]>650){window.__roleCues.push(t.src);if(window.__roleCues.length>24)window.__roleCues.shift()}return orig.call(this,t,...args)}})();""")
    page=c.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
    page.locator("#boot-start").click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
    page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    page.locator("#start").wait_for(state="visible",timeout=90000)
    page.wait_for_function("!document.querySelector('#start').disabled",timeout=30000)
    # Render the actual guide from its shared pager and check all 18 entries fit.
    for lang, expected in [("ko","시민 지원"),("en","Citizen support"),("ja","市民援護")]:
        page.evaluate("lang=>{ZZLocale.setChoice(lang);ZZHelpPager.showCitizenSupport()}",lang)
        assert expected in page.locator("#zz-help-title").inner_text()
        assert page.locator("#zz-help-body .zz-help-instruction").count()==6
        page.screenshot(path=str(OUT/f"role-guide-{lang}.png"))
        page.evaluate("document.getElementById('help-dialog').close()")
    page.evaluate("ZZLocale.setChoice('en');ZZHelpPager.showCitizenSupport()")
    for i in range(3):
        assert page.locator("#zz-help-body .zz-help-instruction").count()==6
        assert page.locator("#zz-help-body .zz-help-instruction span").count()==6
        assert page.evaluate("""()=>{const a=document.querySelector('#zz-help-body').getBoundingClientRect();return [...document.querySelectorAll('#zz-help-body .zz-help-instruction')].every(el=>{const r=el.getBoundingClientRect();return r.top>=a.top-1&&r.bottom<=a.bottom+1&&r.height>25})}""")
        page.screenshot(path=str(OUT/f"role-guide-{i+1}.png"))
        if i<2: page.locator("#zz-help-next").click()
    page.evaluate("document.getElementById('help-dialog').close()")
    page.locator("#start").click(timeout=60000)
    page.wait_for_function("['playing','stageComic','stageNumber'].includes(mode)",timeout=120000)
    end=time.monotonic()+100
    while time.monotonic()<end and page.evaluate("mode")!="playing":
        if page.evaluate("mode")=="stageComic":
            page.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
        page.wait_for_timeout(150)
    page.wait_for_function("mode==='playing'&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=30000)
    page.wait_for_function("window.ZZCitizenCast18?.ready",timeout=30000)
    assert page.evaluate("citizenProfessionStates.every(s=>s.charge===0)")
    # Play input is dispatched at the real canvas; then only advance the cooldown
    # in the test harness, preserving the production update and drawing path.
    page.locator("#game").tap()
    page.wait_for_function("balls.some(b=>!b.held)",timeout=10000)
    report=page.evaluate("""()=>{const police=citizenProfessionStates[3],actor=citizens.find(p=>p.identity===16);
      if(!actor||!actor.alive)throw Error('police actor missing');
      const oldCharge=police.charge,heldAlive=actor.alive;
      actor.alive=false;updateCitizenProfessions(3);const frozen=police.charge===oldCharge;
      actor.alive=heldAlive;police.charge=14;crowdTimer=0;junk=[];updateCrowd(.001);draw();
      const shot=junk[0],front=foes.reduce((a,z)=>a.y+a.h>=z.y+z.h?a:z),oldFX=fxEnabled;
      const previousCueCount=__roleCues.length;fxEnabled=false;draw();const lightCue=__roleCues.length>previousCueCount;fxEnabled=oldFX;
      return {frozen,actor:actor.identity,originalArt:citizenSpriteFrame(actor,false)?.atlas.src,
       activated:police.uses===1,projectiles:junk.length,bonus:shot?.professionBonus,
       leadTarget:shot?.target===front,actorX:actor.x,shotX:shot?.sx,lightCue,poseTime:actor.supportTime,legacyText:__roleWords.length};
    }""")
    assert report["frozen"] and report["activated"] and report["actor"]==16
    assert report["projectiles"]==1 and report["bonus"]==.75 and report["leadTarget"]
    assert report["actorX"]==report["shotX"] and report["lightCue"]
    assert report["poseTime"]==.88 and report["legacyText"]==0
    assert "citizen-17.webp" in report["originalArt"]
    page.screenshot(path=str(OUT/"actual-role-cue.png"))
    # Capture the real launched projectile mid-flight and its larger raster
    # sprite trail in LIGHT, then exercise its actual drawing path.
    shot=page.evaluate("""()=>{fxEnabled=false;const j=junk[0];if(!j||!j.professionBonus)throw Error('professional toss disappeared');
      const original=drawThrowable,seen=[];drawThrowable=(kind,x,y,size,angle)=>{seen.push({x,y,size});return original(kind,x,y,size,angle)};
      try{j.t=.45;draw()}finally{drawThrowable=original;}
      return {seen,duration:j.duration};}""")
    assert len(shot["seen"])>=3 and max(x["size"] for x in shot["seen"])>31 and shot["duration"]==1.4
    page.screenshot(path=str(OUT/"actual-police-throw.png"))
    report["police_visual"]=shot
    assert page.evaluate("__roleWords.length===0")
    # Draw groups on the live game canvas, with role icon only. This supports
    # coverage of every cell independent of actual time-to-trigger.
    for offset in range(0,18,4):
        proof=page.evaluate("""offset=>{fxEnabled=false;citizenRoleCues.length=0;__roleCues.length=0;
          const group=citizenProfessionStates.slice(offset,offset+4);
          for(const s of group){const actor=citizens.find(p=>p.identity===s.rule.id);if(!actor)throw Error('missing identity');useCitizenProfession(s,actor);}
          draw();return {wanted:group.length,drawn:__roleCues.length};}""",offset)
        assert proof['drawn']>=proof['wanted'],proof
        page.screenshot(path=str(OUT/f"all-role-bitmap-{offset//4+1}.png"))
    report["roles"]=18
    # Role-update cost only (not physical device FPS), with six balls, 144
    # zombies and max-rank ENDLESS read hooks. No writes to save storage.
    report["role_update_stress"]=page.evaluate("""()=>{const oldF=foes,oldBalls=balls,oldRun=runMode,oldGrowth=window.ZZEndlessGrowth;
      runMode='endless';window.ZZEndlessGrowth={...oldGrowth,level:id=>oldGrowth.defs.find(d=>d.id===id)?.cap||0};
      const template=oldF[0];foes=Array.from({length:144},(_,i)=>({...template,x:20+i%18*22,y:120+Math.floor(i/18)*28,hp:20,boss:false}));
      balls=Array.from({length:6},()=>newBall(225,400,100,-300,false));resetCitizenProfessionSupport();
      const samples=[];for(let i=0;i<600;i++){const start=performance.now();updateCitizenProfessions(1/60);samples.push(performance.now()-start)}
      samples.sort((a,b)=>a-b);foes=oldF;balls=oldBalls;runMode=oldRun;window.ZZEndlessGrowth=oldGrowth;
      return {p95:samples[Math.floor(samples.length*.95)],samples:samples.length,foes:144,balls:6};}""")
    assert report["role_update_stress"]["p95"]<3,report["role_update_stress"]
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps(report,indent=2))
    print("PASS v766 actual touch campaign, frozen absent role, exact citizen-17 art, one +.75 frontline throw, FX LIGHT cue",flush=True)
    c.close();b.close()
