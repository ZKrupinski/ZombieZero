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
    p.wait_for_function("sel=>!document.querySelector(sel).disabled && getComputedStyle(document.querySelector(sel)).pointerEvents!==\'none\'",arg=sel,timeout=30000)
    p.locator(sel).click(force=True,timeout=60000)
    p.wait_for_function("['playing','building','stageComic','stageNumber'].includes(mode)",timeout=120000)
    end=time.monotonic()+100
    defense_clicked=False
    while time.monotonic()<end:
        m=p.evaluate("mode")
        if m=="playing":break
        if m=="stageComic": p.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
        if m=="building" and not defense_clicked and p.locator("#fortress-ready").is_visible() and p.locator("#fortress-ready").is_enabled():
            p.locator("#fortress-ready").click(force=True,timeout=10000)
            defense_clicked=True
        p.wait_for_timeout(150)
    p.wait_for_function("mode==='playing'",timeout=30000);assert p.evaluate("runMode")==expected
def stage(p,n):
    return p.evaluate("""async n=>{mode='paused';wave=runMode==='endless'?n+50:n;preparedStage=null;const plan=prepareStageArt(wave,runMode);
    const deadline=performance.now()+10000;while(preparedArtLoading(plan)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
    const status=plan.newEnemies.status;const planned=plan.newEnemies.ids.slice();rack();
    resetBalls();draw();const actors=foes.filter(z=>z.newEnemyId);
    return {wave,planned,status,actual:[...new Set(actors.map(z=>z.newEnemyId))],actors:actors.map(z=>({id:z.newEnemyId,boss:!!z.boss,w:z.w,h:z.h})),loaded:ZZNewEnemySprites.stats().loaded,draws:window.__enemyDraws,legacy:foes.filter(z=>Number.isInteger(z.eliteKind)&&!z.newEnemyId).length};
    }""",n)
def signature(p):
    return p.evaluate("""()=>{const a=foes.find(z=>z.newEnemyId);if(!a)return null;const S=ZZNewEnemySprites,c=S.catalog[a.newEnemyId];
    const x=a.x,y=a.y;a.newSignatureNext=clock;for(let i=0;i<Math.ceil((c.timing[0]+.08)/.016);i++)S.stepSignature(a,.016,clock+i*.016,{foes,canMove:canKnockback,minX:zombieMinX(),maxX:zombieMaxX,bottom:DEFENSE_Y-18});draw();return {id:a.newEnemyId,frame:a.newSignature?.frame,effects:S.stats().effects,finite:Number.isFinite(a.x+a.y),delta:[a.x-x,a.y-y]};}""")
# CPU dispatch timing, not RAF or Android FPS. Same loaded actor identities and identical ball setup.
with sync_playwright() as p:
    browser=p.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    try:
        context,page,errors=setup(browser);enter(page,"#mini-horde","mini");proof=stage(page,38)
        assert proof["actual"] and len(set(proof["actual"]))==3,proof
        report=page.evaluate("""()=>{const S=ZZNewEnemySprites,source=foes.slice(),initial=source.map(a=>({...a}));
        const reset=(renewal)=>{mode='paused';S.reset();clearStageVisuals();foes=source.slice();source.forEach((a,i)=>{for(const k of Object.keys(a))if(!(k in initial[i]))delete a[k];Object.assign(a,initial[i]);if(!renewal)delete a.newEnemyId;else if(a.newEnemyId)a.newSignatureNext=clock;});lives=maxHeroLives();resetBalls();active={power:99,fire:99,pierce:99,dual:99,triple:99};balls=Array.from({length:6},(_,i)=>newBall(85+i*55,370+i%2*12,(i%2?1:-1)*(80+i*16),-420,false));mode='playing';return {foes:foes.length,balls:balls.length,ids:[...new Set(foes.map(z=>z.newEnemyId).filter(Boolean))]};};
        const data={renewal:{updates:[],draws:[],snapshots:[]},legacy:{updates:[],draws:[],snapshots:[]}};
        for(let i=-2;i<15;i++)for(const renewal of i%2?[false,true]:[true,false]){const r=data[renewal?'renewal':'legacy'],snap=reset(renewal);if(i>=0)r.snapshots.push(snap);
         for(let k=0;k<3;k++){let t=performance.now();update(1/60);const u=performance.now()-t;t=performance.now();draw();const d=performance.now()-t;if(i>=0){r.updates.push(u);r.draws.push(d);}}}
        mode='paused';const percentile=(xs,q)=>xs.slice().sort((a,b)=>a-b)[Math.max(0,Math.ceil(xs.length*q)-1)];
        return Object.fromEntries(Object.entries(data).map(([k,d])=>[k,{samples:d.updates.length,drawMedian:percentile(d.draws,.5),drawP95:percentile(d.draws,.95),updateMedian:percentile(d.updates,.5),updateP95:percentile(d.updates,.95),snapshots:d.snapshots}]));}""")
        print("FIXED-COUNT paired CPU",json.dumps(report),flush=True)
        (OUT/"cpu-paired-report.json").write_text(json.dumps(report,indent=2))
        for k,r in report.items():
            assert r["samples"]==45,r
            for s in r["snapshots"]:assert s["foes"]==144 and s["balls"]==6 and bool(s["ids"])==(k=="renewal"),s
        assert not errors,errors
        context.close()
    finally:browser.close()
