"""Real game mode entry, stage-scoped reload, bitmap rendering and fallback proof."""
import json, os, time, re, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get("ENEMY_QA_OUT","enemy-runtime-qa"));OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"best":{"campaign":3,"mini":3,"fortress":3,"endless":3}}}
def setup(browser, fail=False):
    c=browser.new_context(viewport={"width":450,"height":710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
    c.add_init_script("""(()=>{const seen=window.__enemyDraws={};const original=CanvasRenderingContext2D.prototype.drawImage;
       CanvasRenderingContext2D.prototype.drawImage=function(img,...args){const url=img?.src||'';
       if(url.includes('/elites-new/')||url.includes('/bosses-new/')){const match=url.match(/(?:E|B)[0-9]{2}/);if(match)seen[match[0]]=(seen[match[0]]||0)+1;}
       return original.call(this,img,...args)}})();""")
    p=c.new_page();errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    if fail:p.route(re.compile(r"/elites-new/E01-toaster/critical\.png(?:\?.*)?$"),lambda r:r.abort())
    p.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
    p.locator("#boot-start").click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
    p.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    return c,p,errors
def enter(p,sel,expected):
    p.locator(sel).wait_for(state="visible",timeout=90000)
    p.wait_for_function("sel=>!document.querySelector(sel).disabled && getComputedStyle(document.querySelector(sel)).pointerEvents!==\'none\'",arg=sel,timeout=30000)
    p.locator(sel).click(timeout=60000)
    p.wait_for_function("['playing','building','stageComic','stageNumber'].includes(mode)",timeout=120000)
    end=time.monotonic()+100
    defense_clicked=False
    while time.monotonic()<end:
        m=p.evaluate("mode")
        if m=="playing":break
        if m=="stageComic": p.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
        if m=="building" and not defense_clicked and p.locator("#fortress-ready").is_visible() and p.locator("#fortress-ready").is_enabled():
            p.locator("#fortress-ready").click(timeout=10000)
            defense_clicked=True
        p.wait_for_timeout(150)
    p.wait_for_function("mode==='playing'",timeout=30000);assert p.evaluate("runMode")==expected
    p.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
def legacy_probe(context,page):
    source='assets/ip/v2/elites/trash-bag-v145.png'
    query="""async src=>{const im=new Image();await ZZLegacyIllustrative.decode(im,src);return {url:im.src,width:im.naturalWidth,height:im.naturalHeight}}"""
    good=page.evaluate(query,source)
    assert '/legacy-illustrative-v754/trash-bag-v145.webp' in good['url'] and [good['width'],good['height']]==[1344,1176],good
    pattern=re.compile(r'/legacy-illustrative-v754/trash-bag-v145\.webp')
    context.route(pattern,lambda r:r.abort())
    fallback=page.evaluate(query,source)
    assert '/elites/trash-bag-v145.png' in fallback['url'] and [fallback['width'],fallback['height']]==[1344,1176],fallback
    context.unroute(pattern)
    print('V754 LEGACY BITMAP/FALLBACK',good,fallback,flush=True)

def stage(p,n):
    return p.evaluate("""async n=>{mode='paused';wave=runMode==='endless'?n+50:n;preparedStage=null;const plan=prepareStageArt(wave,runMode);
    const deadline=performance.now()+10000;while(preparedArtLoading(plan)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
    const status=plan.newEnemies.status;const planned=plan.newEnemies.ids.slice();rack();
    resetBalls();draw();const actors=foes.filter(z=>z.newEnemyId);
    return {wave,planned,status,actual:[...new Set(actors.map(z=>z.newEnemyId))],actors:actors.map(z=>({id:z.newEnemyId,boss:!!z.boss,w:z.w,h:z.h})),loaded:ZZNewEnemySprites.stats().loaded,draws:window.__enemyDraws,legacy:foes.filter(z=>Number.isInteger(z.eliteKind)&&!z.newEnemyId).length};
    }""",n)
def signature(p):
    return p.evaluate("""()=>{const a=foes.find(z=>z.newEnemyId);if(!a)return null;const S=ZZNewEnemySprites,c=S.catalog[a.newEnemyId];
    const x=a.x,y=a.y;a.newSignatureNext=clock;signatureSharedNextAt=0;for(let i=0;i<Math.ceil((c.timing[0]+.08)/.016);i++)S.stepSignature(a,.016,clock+i*.016,{foes,canMove:canKnockback,minX:zombieMinX(),maxX:zombieMaxX,bottom:DEFENSE_Y-18,canLaunch:canStartSignatureShot,launchHostile:launchSignatureShot});draw();return {id:a.newEnemyId,frame:a.newSignature?.frame,effects:bossTrashShots.filter(p=>p.type==='signature').length,finite:Number.isFinite(a.x+a.y),delta:[a.x-x,a.y-y]};}""")
def collision_probe(p):
    # Enter the actual game loop, not just a synthetic geometry calculation.
    return p.evaluate("""async()=>{const api=ZZNewEnemySprites;await api.request(['B12'],'v752-probe');
      const base=foes.find(z=>z.boss)||foes[0],a={...base,newEnemyId:'B12',boss:true,bossForm:0,kind:4,x:190,y:130,w:66,h:88,miniScale:1,miniBaseW:66,miniBaseH:88,hp:50,max:50,knockTime:0,hitHold:0,recoil:0,arrivalTime:undefined,newSignature:null,newSignatureNext:clock+99,moveDir:0};
      foes=[a];clearSkills();api.reset();let profile=api.contactProfile(a,enemyAnimationClock);
      const gap=profile.y-a.y,r=8;
      if(gap<r+4)throw Error('Expected B12 transparent top margin: '+gap);
      balls=[newBall(a.x+a.w*.5,a.y+1,0,-450,false)];mode='playing';update(.002);mode='paused';
      const blankHP=a.hp;if(blankHP!==50)throw Error('Ghost hit in blank head area: '+blankHP);
      profile=api.contactProfile(a,enemyAnimationClock);
      const bands=profile.bands,i=4*Math.floor(bands.length/8),x=profile.originX+(bands[i]+bands[i+2])*.5*profile.unit,y=profile.originY+(bands[i+1]+bands[i+3])*.5*profile.unit;
      balls=[newBall(x,y,0,-450,false)];mode='playing';update(.002);mode='paused';
      if(a.hp>=blankHP)throw Error('Game-loop visible hit failed');
      draw();api.retain([],'v752-probe');return {gap,blankHP,visibleHP:a.hp};}""")
def hostile_probe(p):
    return p.evaluate("""async()=>{const api=ZZNewEnemySprites;await api.request(['E01'],'v753-probe');
      const mini=isMiniHorde()?.5:1,c=api.catalog.E01;
      const original=foes.find(z=>z.newEnemyId)||foes[0];
      function launch(victim,intercept,shield=false){
       mode='playing';clearSkills();if(shield)active={shield:5};
       poison=poisonGrace=groggyTime=poisonFlash=0;car=target=intercept?victim.x:225;
       for(const p of citizens){p.alive=p===victim;p.dying=0;p.guardSpent=false;p.guardUntil=0;p.absent=0;}
       const a={...original,newEnemyId:'E01',boss:false,bossForm:0,x:intercept?car-16.5*mini:55,y:100,w:c.baseWidth*mini,h:c.baseHeight*mini,miniScale:mini,miniBaseW:c.baseWidth,miniBaseH:c.baseHeight,hp:50,max:50,knockTime:0,recoil:0,hitHold:0,newSignature:null,newSignatureSeq:0,newSignatureNext:clock,arrivalTime:undefined};
       foes=[a];bossTrashShots.length=0;api.reset();signatureSharedNextAt=0;trashContactFX.length=0;
       balls=[newBall(car,PY,0,0,true)];
       const ctx={foes,canMove:()=>true,minX:16,maxX:()=>420,bottom:DEFENSE_Y-18,canLaunch:canStartSignatureShot,launchHostile:launchSignatureShot};
       for(let i=0;i<Math.ceil((c.timing[0]+.06)/.016);i++)api.stepSignature(a,.016,clock+i*.016,ctx);
       if(!bossTrashShots.length)throw Error('No actual shared hostile projectile');
       return {shot:bossTrashShots[0],a};
      }
      const side=citizens[0],spawn=launch(side,false);
      for(let i=0;i<36;i++)updateBossTrashShots(1/60);
      if(!bossTrashShots.includes(spawn.shot)||!side.alive)throw Error('Premature disappearance or damage');
      const midway=bossTrashProjectilePosition(spawn.shot);
      for(let i=0;i<240;i++)updateBossTrashShots(1/60);
      if(side.alive||!trashContactFX.some(f=>f.target===side))throw Error('No citizen impact');
      const center=citizens[8];launch(center,true);
      for(let i=0;i<240;i++)updateBossTrashShots(1/60);
      const toxic=poison;if(!center.alive||toxic<=0||!trashContactFX.some(f=>f.target==='hero'))throw Error('No intercepted poison/impact');
      launch(center,true,true);for(let i=0;i<240;i++)updateBossTrashShots(1/60);
      if(!center.alive||poison!==0)throw Error('Shield regression');
      mode='paused';api.retain([],'v753-probe');return {mini,midwayY:midway.y,deadCitizen:true,toxic,protected:true};}""")
def counter_probe(p):
    # Verify the actual combat entrypoint in each mode, not a detached damage calculator.
    return p.evaluate("""async()=>{const C=ZZBossCounter,S=ZZNewEnemySprites;
      if(!C.allowed(runMode)||!C||!S)throw Error('Missing boss counterplay runtime');
      const mini=isMiniHorde()?MINI_HORDE_SCALE:1;
      function boss(form=0,id=null){
       return {newEnemyId:id,boss:true,bossForm:form,form:3,kind:4,x:192,y:120,w:66*mini,h:88*mini,miniScale:mini,miniBaseW:66,miniBaseH:88,
 distance:0,hp:100,max:100,row:-1,col:4,knockTime:0,hitHold:0,recoil:0,burn:0,burnTick:0,spreadTick:0,seed:0,
 bossHomeY:120,bossNextMove:clock+99,newSignature:null,newSignatureNext:clock+99};
      }
      const proof={};introFadeAt=-100;let visualDraws=0;
      const orig=CanvasRenderingContext2D.prototype.fillText,origStroke=CanvasRenderingContext2D.prototype.strokeText,bad=[];
      const trace=(fn)=>function(t,...args){if(/^(BANK|STOP|POWER|WEAK!|BREAK!)$/.test(String(t)))bad.push(String(t));return fn.call(this,t,...args)};
      CanvasRenderingContext2D.prototype.fillText=trace(orig);CanvasRenderingContext2D.prototype.strokeText=trace(origStroke);
      function photo(key,dt=0){
       const at=clock,state=mode,origFx=hitFlashes.map(f=>f.t);
       mode='paused';resumeMode='playing';clock=at+dt;for(const f of hitFlashes)f.t=Math.min(f.life-.001,f.t+dt);
       draw();proof[key]=c.toDataURL('image/png').split(',')[1];
       for(let i=0;i<hitFlashes.length;i++)hitFlashes[i].t=origFx[i];clock=at;mode=state;
      }
      clearSkills();for(const r of citizenProfessionStates)r.charge=0;mode='playing';let z=boss(2);foes=[z];hit(z,{x:0,y:-350});const normal=100-z.hp;
      if(!(normal>0&&normal<10)||C.activeEffects(runMode,clock).length)throw Error('Unexpected normal damage or feedback '+normal);photo('normal',.20);
      z=boss(2);foes=[z];photo('idle');
      if(C.activeEffects(runMode,clock).length)throw Error('Passive boss marker');
      const b=newBall(225,300,0,-400,false);
      ballImpact(b,'x',1,'wall');
      if(!b.bossBankShot)throw Error('Real ball impact did not arm bank');
      // In non-building Campaign, let the game's physical overlap and wall token
      // consumption exercise the live collision path; no synthetic bonus invocation.
      if(runMode==='campaign'){
       b.x=z.x+z.w/2;b.y=z.y+z.h/2;balls=[b];update(.002);
      }else{
       let impact={x:0,y:-400,bossBank:C.takeBank(b)};hit(z,impact);
      }
      const bank=100-z.hp,expected=normal+Math.min(normal*.5,2);
      if(C.activeEffects(runMode,clock).map(e=>e.type).join()!=='bank')throw Error('Bank spark missing');photo('bank',.24);
      if(Math.abs(bank-expected)>1e-6||b.bossBankShot)throw Error('Bank failed '+bank+' '+expected);
      const same=z.hp;hit(z,{x:0,y:-400,bossBank:true});
      if(Math.abs(same-z.hp-normal)>1e-6)throw Error('Cooldown affected ordinary damage');
      // Legacy boss with an actual queued spit/throw cannot launch it after a stop.
      C.clear();z=boss(3);foes=[z];z.throwWindup=.5;z.throwTarget=citizens[0];
      hit(z,{x:0,y:-350});const stopped=100-z.hp;
      if(z.throwWindup!==0||z.throwTarget!==null||!(z.throwAt>clock)||Math.abs(stopped-(normal+Math.min(normal*.5,1.5)))>1e-6)throw Error('Queued throw not interrupted');
      if(C.activeEffects(runMode,clock).map(e=>e.type).join()!=='stop')throw Error('Interrupt spark missing');photo('interrupt',.22);
      z=boss(0);foes=[z];z.spitWindup=.5;z.spitTarget=citizens[0];
      hit(z,{x:0,y:-350});
      if(z.spitWindup!==0||z.spitTarget!==null||!(z.spitAt>clock))throw Error('Queued spit not interrupted');
      // Source-mounted shield: obtain the genuine signature from the existing runtime.
      C.clear();mode='paused';resumeMode='playing';await S.request(['B01'],'counter-proof');
      if(!S.ready('B01'))throw Error('Missing B01 actual art');
      z=boss(0,'B01');foes=[z];z.newSignatureNext=clock;z.newSignatureSeq=1;signatureSharedNextAt=0;bossTrashShots.length=0;S.reset();
      const ctx={foes,canMove:()=>true,minX:16,maxX:()=>420,bottom:DEFENSE_Y-18,canLaunch:()=>true,launchHostile:launchSignatureShot};
      for(let i=0;i<Math.ceil((S.catalog.B01.timing[0]+.03)/.016);i++)S.stepSignature(z,.016,clock+i*.016,ctx);
      if(z.newSignature?.clip!=='special_b'||!z.newSignature.fired||C.windowType(runMode,z,clock)!=='power')throw Error('Wrong actual guard window');
      mode='paused';resumeMode='playing';draw();photo('guard-before');
      const before=z.hp;mode='playing';active={power:4};
      // The real source-mounted guard must stop reflecting a power ball.
      const cd=S.catalog.B01,unit=cd.size/cd.cell*S.scaleFor(z,cd)*mini;
      const shieldX=z.x+z.w/2+(cd.socketB[0]-cd.anchor[0])*unit;
      const shieldY=z.y+z.h+2*mini+(cd.socketB[1]-cd.anchor[1])*unit+8;
      if(S.stats().effects!==1)throw Error('Actual shield missing');
      const normalGuardBall=newBall(shieldX,shieldY,0,-400,false);
      S.updateEffects(.001,[normalGuardBall],DEFENSE_Y-10,8*mini,null,(b,a)=>C.breakShield(runMode,a,b,false,clock));
      if(S.stats().effects!==1||normalGuardBall.vy<=0)throw Error('Normal ball did not reflect from actual shield');
      // Guard is a one-contact shield in the original runtime. Start a second genuine
      // special-B signature to compare the same fresh guard with a Power Ball.
      S.reset();z.newSignature=null;z.newSignatureNext=clock;z.newSignatureSeq=1;signatureSharedNextAt=0;bossTrashShots.length=0;
      for(let i=0;i<Math.ceil((S.catalog.B01.timing[0]+.03)/.016);i++)S.stepSignature(z,.016,clock+i*.016,ctx);
      if(z.newSignature?.clip!=='special_b'||!z.newSignature.fired||S.stats().effects!==1)throw Error('Fresh guard missing');
      const guardBall=newBall(shieldX,shieldY,0,-400,false);
      S.updateEffects(.001,[guardBall],DEFENSE_Y-10,12*mini,null,(b,a,x,y)=>C.breakShield(runMode,a,b,true,clock,x,y));
      if(S.stats().effects!==0||guardBall.vy!==-400||!(z.counterShieldBreakUntil>clock))throw Error('Power failed to break active shield');
      if(C.activeEffects(runMode,clock).map(e=>e.type).join()!=='break')throw Error('Guard debris missing');photo('guard-break',.22);
      hit(z,{x:0,y:-350});const power=before-z.hp;
      if(z.newSignature!==null||Math.abs(power-(normal*2+Math.min(normal,2.5)))>1e-6)throw Error('Guard weak hit failed '+power);
      mode='paused';resumeMode='playing';draw();photo('power-hit',.24);
      if(C.activeEffects(runMode,clock).map(e=>e.type).join()!=='break,power')throw Error('Power hit feedback missing');
      const probe=document.createElement('canvas').getContext('2d');
      visualDraws=C.paint(probe,runMode,clock+.24);
      if(visualDraws<10||visualDraws>14)throw Error('Bitmap draw budget '+visualDraws);
      if(bad.length)throw Error('Battle head text: '+bad.join());
      CanvasRenderingContext2D.prototype.fillText=orig;CanvasRenderingContext2D.prototype.strokeText=origStroke;
      return {mode:runMode,normal,bank,stopped,power,shieldCancelled:true,visualDraws,noBossText:true,proof};
    }""")
def boss_fire_probe(p,name):
    # Actual game renderer, all twelve renewal atlases in Campaign, and
    # the two largest foot offsets in each mini/defense/endless renderer.
    ids=[f'B{i:02}' for i in range(1,13)] if name=='campaign' else ['B09','B06']
    out=p.evaluate("""async ids=>{
      const S=ZZNewEnemySprites,scale=isMiniHorde()?MINI_HORDE_SCALE:1,rows=[],photos={};
      const forms=[1,2,3,0,2,3,0,1,3,0,1,2];
      mode='paused';resumeMode='playing';fxEnabled=true;killCombo=0;killTimer=0;comboDisplayTime=0;introFadeAt=-Infinity;
      clearSkills();active={fire:10};S.reset();bossTrashShots.length=0;hitFlashes.length=0;fx.length=0;particles.length=0;
      screenShake.until=0;screenShake.zoom=0;screenShake.power=0;
      const original=CanvasRenderingContext2D.prototype.drawImage,oldWaves=drawFireWaves,oldDepth=drawDepthZombie,oldSpill=drawSoftLightSpill;
      try{
       for(const id of ids){
        if(!await S.request([id],'boss-fire-proof')||!S.ready(id))throw Error('Missing actual '+id+' atlas');
        const form=forms[Number(id.slice(1))-1],bw=form===3?112:66,bh=form===3?124:88;
        const z={newEnemyId:id,boss:true,bossForm:form,kind:4,form:3,x:225-bw*scale*.5,y:142,w:bw*scale,h:bh*scale,miniScale:scale,miniBaseW:bw,miniBaseH:bh,hp:40,max:40,row:-1,col:4,seed:0,moveDir:0,burn:0,burnVisualDelay:0,knockTime:0,hitHold:0,recoil:0,newSignature:null};
        foes=[z];fireWaves.length=0;balls=[newBall(225,PY,0,0,true)];enemyDeaths.length=0;enemyAnimationClock=0;mode='paused';resumeMode='playing';
        const profile=S.contactProfile(z,enemyAnimationClock),foot=profile.y+profile.h;
        if(Math.abs(bossFireFoot(z)-foot)>1e-6)throw Error('Foot differs from actual cel '+id);
        if(applyFireImpact(z,z.x+z.w/2,z.y+z.h/2,0)!==1)throw Error('Real fire ignition failed '+id);
        const wave=fireWaves[0];wave.t=.12;
        const trace=[],atlas=burningFlameAtlas(true),stamp=atlas.canvas;
        CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
         if(img===stamp&&a.length===8)trace.push({kind:'flame',base:a[5]+atlas.base*scale});
         return original.call(this,img,...a);
        };
        drawFireWaves=function(pass){trace.push({kind:'wave',pass:pass||'air'});return oldWaves(pass)};
        drawDepthZombie=function(a){if(a===z)trace.push({kind:'body'});return oldDepth(a)};
        drawSoftLightSpill=function(x,y,r,color,...rest){if(color===BURN_GROUND_COLOR)trace.push({kind:'glow',x,y});return oldSpill(x,y,r,color,...rest)};
        draw();
        const body=trace.findIndex(t=>t.kind==='body'),ground=trace.findIndex(t=>t.kind==='wave'&&t.pass==='ground'),glow=trace.findIndex(t=>t.kind==='glow');
        const flames=trace.filter(t=>t.kind==='flame');
        if(body<0||ground<0||glow<0||ground>=body||glow>=body||trace[glow].x!==0||trace[glow].y!==0||!flames.length||!flames.every(t=>Math.abs(t.base-(foot-4*scale))<1e-5))throw Error('Actual paint order/anchor '+id+' '+JSON.stringify(trace));
        if(!wave.ground||Math.abs(wave.y-foot)>1e-6)throw Error('Wave not at visible foot '+id);
        rows.push({id,scale,form,foot,oldFlameBase:z.y+z.h-4*scale,actualFlameBase:flames[0].base,oldWaveY:z.y+z.h/2,actualWaveY:wave.y,baseBloomPasses:flames.length,groundBeforeBody:true});
        photos[id]=c.toDataURL('image/png').split(',')[1];
        CanvasRenderingContext2D.prototype.drawImage=original;drawFireWaves=oldWaves;drawDepthZombie=oldDepth;drawSoftLightSpill=oldSpill;
       }
      }finally{CanvasRenderingContext2D.prototype.drawImage=original;drawFireWaves=oldWaves;drawDepthZombie=oldDepth;drawSoftLightSpill=oldSpill;}
      return {rows,photos};
    }""",ids)
    for key,png in out.pop('photos').items():(OUT/f'{name}-fire-foot-{key}.png').write_bytes(base64.b64decode(png))
    (OUT/f'{name}-fire-foot.json').write_text(json.dumps(out['rows'],indent=2))
    assert len(out['rows'])==len(ids) and all(r['groundBeforeBody'] and r['actualWaveY']>r['oldWaveY'] and r['actualFlameBase']>r['oldFlameBase'] for r in out['rows']),out
    print('V797 ACTUAL BOSS FIRE FOOT',name,out['rows'],flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    try:
        result={}
        selected=os.environ.get("ENEMY_QA_MODE","")
        for selector,name in [("#start","campaign"),("#mini-horde","mini"),("#fortress-horde","fortress"),("#endless","endless")]:
            if selected and selected!=name:continue
            context,page,errors=setup(browser);enter(page,selector,name);reports=[]
            for n in [4,6,38,45]:
                report=stage(page,n);reports.append(report);assert report["status"]=="ready",report
                assert report["actual"] and set(report["actual"])<=set(report["planned"]),report
                assert set(report["loaded"])==set(report["actual"]),report
                assert all(report["draws"].get(id,0)>0 for id in report["actual"]),report
                if n in [6,45]:assert any(a["boss"] for a in report["actors"]),report
                if n in [6,38]:
                    sig=signature(page);assert sig and sig["effects"]>0 and sig["finite"],sig
                    page.screenshot(path=str(OUT/f"{name}-{n}-action.png"))
                else:page.screenshot(path=str(OUT/f"{name}-{n}.png"))
            if name=='campaign':
                legacy_probe(context,page)
                probe=collision_probe(page);print('V752 ACTUAL CONTACT',probe,flush=True);page.screenshot(path=str(OUT/'campaign-contact-v752.png'))
            hostile=hostile_probe(page);print('V753 ACTUAL HOSTILE',name,hostile,flush=True)
            counter=counter_probe(page)
            for key,png in counter.pop('proof').items(): (OUT/f'{name}-counter-{key}.png').write_bytes(base64.b64decode(png))
            print('BOSS COUNTER ACTUAL',name,counter,flush=True);page.screenshot(path=str(OUT/f'{name}-boss-counter.png'))
            boss_fire_probe(page,name)
            assert not errors,errors;result[name]=reports;print("V732 ACTUAL",name,len(reports),"encounters",flush=True);context.close()
        if not selected or selected=="campaign":
            context,page,errors=setup(browser,True);enter(page,"#start","campaign");fallback=stage(page,4)
            assert fallback["status"]=="failed" and not fallback["actual"] and fallback["legacy"]>0,fallback
            assert not errors,errors;context.close();result["fallback"]=fallback
        (OUT/"report.json").write_text(json.dumps(result,indent=2))
    finally:browser.close()
