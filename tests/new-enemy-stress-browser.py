"""Real game mode entry, stage-scoped reload, bitmap rendering and fallback proof."""
import json, os, time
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
    if fail:p.route("**/elites-new/E01-toaster/critical.png",lambda r:r.abort())
    p.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    p.locator("#boot-start").click(force=True,timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
    return c,p,errors
def enter(p,sel,expected):
    p.locator(sel).wait_for(state="visible",timeout=90000)
    p.wait_for_function("sel=>!document.querySelector(sel).disabled",arg=sel,timeout=30000)
    p.locator(sel).click(force=True,timeout=60000)
    p.wait_for_function("['playing','building','stageComic','stageNumber'].includes(mode)",timeout=120000)
    end=time.monotonic()+100
    while time.monotonic()<end:
        m=p.evaluate("mode")
        if m=="playing":break
        if m=="stageComic": p.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
        if m=="building":p.locator("#fortress-ready").click(force=True,timeout=60000)
        p.wait_for_timeout(150)
    p.wait_for_function("mode==='playing'",timeout=30000);assert p.evaluate("runMode")==expected
def stage(p,n):
    return p.evaluate("""async n=>{mode='paused';wave=runMode==='endless'?n+50:n;preparedStage=null;const plan=prepareStageArt(wave,runMode);
    const deadline=performance.now()+10000;while(preparedArtLoading(plan)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
    const status=plan.newEnemies.status;const planned=plan.newEnemies.ids.slice();rack();
    if(isFortress())fortress?.begin(foes,wave);resetBalls();draw();const actors=foes.filter(z=>z.newEnemyId);
    return {wave,planned,status,actual:[...new Set(actors.map(z=>z.newEnemyId))],actors:actors.map(z=>({id:z.newEnemyId,boss:!!z.boss,w:z.w,h:z.h})),loaded:ZZNewEnemySprites.stats().loaded,draws:window.__enemyDraws,legacy:foes.filter(z=>Number.isInteger(z.eliteKind)&&!z.newEnemyId).length};
    }""",n)
def signature(p):
    return p.evaluate("""()=>{const a=foes.find(z=>z.newEnemyId);if(!a)return null;const S=ZZNewEnemySprites,c=S.catalog[a.newEnemyId];
    const x=a.x,y=a.y;a.newSignatureNext=clock;for(let i=0;i<Math.ceil((c.timing[0]+.08)/.016);i++)S.stepSignature(a,.016,clock+i*.016,{foes,canMove:canKnockback,minX:zombieMinX(),maxX:zombieMaxX,bottom:DEFENSE_Y-18});draw();return {id:a.newEnemyId,frame:a.newSignature?.frame,effects:S.stats().effects,finite:Number.isFinite(a.x+a.y),delta:[a.x-x,a.y-y]};}""")
# Real Canvas 2D stress with the identical renderer and live update loop.
with sync_playwright() as p:
    browser=p.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    try:
        context,page,errors=setup(browser);enter(page,"#mini-horde","mini")
        first=stage(page,38);assert first["actual"],first
        report=page.evaluate("""async()=>{const S=ZZNewEnemySprites;let data,fixture;const updateOriginal=update,drawOriginal=draw;
         let lastRAF=performance.now(),start=lastRAF;
         const measure=()=>{const now=performance.now();if(data)data.frame.push(now-lastRAF);lastRAF=now;if(now-start<22000)requestAnimationFrame(measure);};
         update=function(dt){const t=performance.now();try{return updateOriginal(dt);}finally{if(data)data.update.push(performance.now()-t);}};
         draw=function(){const t=performance.now();try{return drawOriginal();}finally{if(data)data.draw.push(performance.now()-t);}};
         const restore=(renewal)=>{mode='paused';rack();if(!renewal)for(const a of foes)delete a.newEnemyId;resetBalls();active={power:99,fire:99,pierce:99,dual:99,triple:99};
         balls=Array.from({length:6},(_,i)=>newBall(85+i*55,370+i%2*12,(i%2?1:-1)*(80+i*16),-420,false));mode='playing';
         return {foes:foes.length,balls:balls.length,newIds:[...new Set(foes.map(z=>z.newEnemyId).filter(Boolean))],loaded:S.stats().loaded,active:Object.keys(active)};};
         const p95=a=>{const sort=a.slice().sort((a,b)=>a-b);return sort[Math.max(0,Math.ceil(sort.length*.95)-1)]||0;};
         const result=[];requestAnimationFrame(measure);
         try{for(const renewal of [true,false]){const snapshots=[];for(let i=0;i<4;i++){snapshots.push(restore(renewal));await new Promise(r=>setTimeout(r,450));
         if(i===0)data={frame:[],update:[],draw:[]};await new Promise(r=>setTimeout(r,2050));}
         result.push({renewal,snapshots,samples:data.frame.length,frameP95:p95(data.frame),updateP95:p95(data.update),drawP95:p95(data.draw),over33:data.frame.filter(n=>n>33.4).length});data=null;}
         }finally{update=updateOriginal;draw=drawOriginal;mode='paused';}return result;}""")
        for r in report:
            assert r["samples"]>40,r
            for s in r["snapshots"]:
                assert s["foes"]==144 and s["balls"]==6,s
                assert bool(s["newIds"])==r["renewal"],s
                if r["renewal"]:assert set(s["newIds"])<=set(s["loaded"]),s
                assert set(s["active"])=={"power","fire","pierce","dual","triple"},s
        assert not errors,errors
        print("REAL BROWSER stress",json.dumps(report),flush=True)
        (OUT/"stress-report.json").write_text(json.dumps(report,indent=2))
        # Screenshot of actual loaded renewal stage rather than baseline.
        stage(page,38);page.screenshot(path=str(OUT/"stress-stage-38.png"));context.close()
    finally:browser.close()
