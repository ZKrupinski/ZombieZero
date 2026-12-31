"""Real game mode entry, stage-scoped reload, bitmap rendering and fallback proof."""
import json, os, time, re, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get("ENEMY_QA_OUT","legacy-v755-qa"));OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:"+os.environ.get("LEGACY_ELITE_PORT","4174")
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"best":{"campaign":3,"mini":3,"fortress":3,"endless":3}}}
def setup(browser, fail=False):
    c=browser.new_context(viewport={"width":450,"height":710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
    c.add_init_script("""(()=>{const draws=window.__eliteDraws={},fallback=window.__eliteOriginals={},orig=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
       const url=img?.src||img?.__eliteSource||'';
       const living=/(trash-bag-v145|volume-bag-v145|water-bottle-v145)\.(png|webp)/.test(url);
       const death=/(trash_bag-death|volume_bag-death|water_bottle-death)\.webp/.test(url);
       // The production white-bag/bottle isolation canvases preserve source
       // geometry. Propagate the exact URL through 168px tile and 1344x1176
       // clean-atlas copies, then count only actual destination draw calls.
       const cleaning=living&&((this.canvas.width===168&&this.canvas.height===168)||(this.canvas.width===1344&&this.canvas.height===1176));
       if(cleaning)this.canvas.__eliteSource=url;
       if((living||death)&&!cleaning){const f=url.split('/').pop().split('?')[0],map=url.includes('/legacy-illustrative-v754/')?draws:fallback;map[f]=(map[f]||0)+1;}
       return orig.call(this,img,...args);
      };})();""")
    def expose_cleanup(route):
        response=route.fetch()
        source=response.text()
        old='window.ZZEliteSprites={cache,SPECS,CLIPS,retain,request,requestForStage,available,draw,drawDeath};'
        new='window.ZZEliteSprites={cache,SPECS,CLIPS,retain,request,requestForStage,available,draw,drawDeath,qaClean:(img,kind)=>kind===1?isolateVolumeBagAtlas(img):kind===2?isolateBottleAtlas(img):img};'
        assert old in source
        route.fulfill(response=response,body=source.replace(old,new,1))
    c.route(re.compile(r'/assets/ip/v2/elite-zombies-v145\.js(?:\?.*)?    p=c.new_page();errors=[]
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

),expose_cleanup)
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


ELITES=['trash-bag-v145','volume-bag-v145','water-bottle-v145']
def natural(page,wave):
    return page.evaluate("""async waveNumber=>{
      mode='paused';wave=waveNumber;preparedStage=null;const plan=prepareStageArt(wave,runMode);
      const deadline=performance.now()+18000;
      while(preparedArtLoading(plan)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
      rack();resetBalls();
      for(const map of [window.__eliteDraws,window.__eliteOriginals])for(const k of Object.keys(map))delete map[k];
      draw();
      const selected=[...new Set(foes.filter(z=>!z.boss&&Number.isInteger(z.eliteKind)&&!z.newEnemyId).map(z=>z.eliteKind))];
      return {wave,selected,draws:window.__eliteDraws,originalFallback:window.__eliteOriginals};
    }""",wave)
def proof(page):
    return page.evaluate("""async()=>{
      const api=ZZEliteSprites;
      for(let k=0;k<3;k++)api.request(k);
      const deadline=performance.now()+18000;
      while(api.cache.some(s=>!s.ready||!s.death?.ready)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
      const c=document.createElement('canvas');c.width=900;c.height=710;const q=c.getContext('2d');
      const bg=new Image();bg.src='assets/stages/bg-01.webp';await bg.decode();
      q.drawImage(bg,0,0,450,710);q.drawImage(bg,450,0,450,710);
      q.fillStyle='#10151f';q.fillRect(0,0,900,34);q.font='bold 16px sans-serif';q.fillStyle='#fff';
      q.fillText('BEFORE • original living sprites',12,23);q.fillText('AFTER • planar illustration',462,23);
      const names=['Black bag','White 50L bag','PET bottle'],rows=[];
      const alphaData=im=>{const cv=document.createElement('canvas');cv.width=im.naturalWidth||im.width;cv.height=im.naturalHeight||im.height;const cx=cv.getContext('2d');cx.drawImage(im,0,0);return cx.getImageData(0,0,cv.width,cv.height).data;};
      for(let kind=0;kind<3;kind++){
       const s=api.cache[kind];if(!s.ready||!s.death?.ready||!s.death.strip)throw Error('Missing elite '+kind);
       const variant=s.image,clean=s.cleanImage||variant,source=new Image();
       source.src='assets/ip/v2/elites/'+s.file;await source.decode();
       const original=api.qaClean(source,kind)||source;
       const a=alphaData(original),b=alphaData(clean);let alphaMismatch=0,rgbChanged=0;
       if(a.length!==b.length)throw Error('Clean geometry changed '+kind);
       for(let p=0;p<a.length;p+=4){if(a[p+3]!==b[p+3])alphaMismatch++;if(a[p+3]>150&&(a[p]!==b[p]||a[p+1]!==b[p+1]||a[p+2]!==b[p+2]))rgbChanged++;}
       if(alphaMismatch||rgbChanged<5000)throw Error('Elite QA '+kind+' alpha '+alphaMismatch+' changed '+rgbChanged);
       const titleY=62+kind*210;
       q.fillStyle='#10151f';q.font='bold 15px sans-serif';q.fillText(names[kind],18,titleY);q.fillText(names[kind],468,titleY);
       const base={eliteKind:kind,boss:false,x:65,y:titleY+38,w:33,h:44,flash:0,seed:0,moveDir:0};
       const phases=[{}, {moveDir:1}, {throwWindup:1,spitWindup:1}, {hitHold:1}];
       const savedImage=s.image,savedClean=s.cleanImage;
       for(const [i,phase] of phases.entries()){
        const z={...base,...phase,x:70+i*85};
        s.image=source;s.cleanImage=original===source?null:original;api.draw(q,z,0.11);
        s.image=savedImage;s.cleanImage=savedClean;api.draw(q,{...z,x:z.x+450},0.11);
       }
       const deathCanvas=document.createElement('canvas');deathCanvas.width=450;deathCanvas.height=200;
       const dc=deathCanvas.getContext('2d');for(let f=0;f<8;f++)api.drawDeath(dc,{...base,x:80,y:55},.025+f*.05,.40);
       const variantURL=variant.src,deathURL=s.death.strip.image.src;
       if(!variantURL.includes('/legacy-illustrative-v754/')||!deathURL.includes('/legacy-illustrative-v754/'))throw Error('Wrong routed elite '+kind);
       rows.push({kind,name:names[kind],url:variantURL,death:deathURL,alphaMismatch,rgbChanged,cleanAtlas:[clean.naturalWidth||clean.width,clean.naturalHeight||clean.height],livingDraws:window.__eliteDraws[s.file.replace('.png','.webp')]||0,deathDraws:window.__eliteDraws[s.id+'-death.webp']||0});
      }
      if(rows.some(r=>r.livingDraws<4||r.deathDraws<8))throw Error(JSON.stringify(rows));
      return {rows,drawing:c.toDataURL('image/png')};
    }""")
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    results={'natural':[]}
    try:
        context,page,errors=setup(browser);enter(page,'#endless','endless')
        seen=set()
        # Repeat ordinary wave-1 racks with their original random selection;
        # no fixture alters weights or enemy identity. Both bags are eligible.
        for _ in range(8):
            r=natural(page,51);results['natural'].append(r)
            for kind in r['selected']:
                assert r['draws'].get(ELITES[kind]+'.webp',0)>0 and not r['originalFallback'].get(ELITES[kind]+'.png',0)>0,r
                seen.add(kind)
            if {0,1}<=seen:break
        assert {0,1}<=seen,results
        page.screenshot(path=str(OUT/'endless-natural-legacy-bags.png'))
        # A real subsequent wave may also select the PET bottle; no forced
        # change to normal stage roster. Its exact frames are always fixture-verified.
        r=natural(page,53);results['natural'].append(r)
        for kind in r['selected']:
            assert r['draws'].get(ELITES[kind]+'.webp',0)>0,r
        f=proof(page)
        (OUT/'elite-bags-before-after-actual-scale.png').write_bytes(base64.b64decode(f.pop('drawing').split(',',1)[1]))
        results['fixture']=f;assert not errors,errors
        print('V755 ACTUAL LEGACY ELITES',json.dumps(results),flush=True)
        (OUT/'legacy-elite-route-report.json').write_text(json.dumps(results,indent=2))
        context.close()
    finally:browser.close()
