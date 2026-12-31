"""Real game mode entry, stage-scoped reload, bitmap rendering and fallback proof."""
import json, os, time, re, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get("ENEMY_QA_OUT","legacy-v755-qa"));OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"best":{"campaign":3,"mini":3,"fortress":3,"endless":3}}}
def setup(browser, fail=False):
    c=browser.new_context(viewport={"width":450,"height":710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
    c.add_init_script("""(()=>{const seen=window.__enemyDraws={},legacy=window.__legacyDraws={},originals=window.__originalClassics={};const original=CanvasRenderingContext2D.prototype.drawImage;
       CanvasRenderingContext2D.prototype.drawImage=function(img,...args){const url=img?.src||'';
       if(url.includes('/legacy-illustrative-v754/')){const f=url.split('/').pop().split('?')[0];legacy[f]=(legacy[f]||0)+1;}
       if(/\/assets\/ip\/v2\/(?:red_barrel|black_barrel|red_brain_cube|cardboard_box|wooden_crate|black_brain_cube|yellow_brain_cube)\.png/.test(url)){const name=url.split('/').pop().split('?')[0];originals[name]=(originals[name]||0)+1;}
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

CLASSIC=['red_barrel','black_barrel','red_brain_cube','cardboard_box','wooden_crate','black_brain_cube','yellow_brain_cube']
def real_stage(page,name):
    return page.evaluate("""async name=>{mode='paused';wave=runMode==='endless'?51:38;preparedStage=null;const plan=prepareStageArt(wave,runMode);
    const deadline=performance.now()+18000;while(preparedArtLoading(plan)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
    rack();resetBalls();for(const k of Object.keys(window.__legacyDraws))delete window.__legacyDraws[k];for(const k of Object.keys(window.__originalClassics))delete window.__originalClassics[k];draw();
    const selected=[...new Set(foes.filter(z=>!z.boss&&!z.newEnemyId&&!(Number.isInteger(z.eliteKind)&&z.eliteKind>=0)).map(z=>ZZObjectSprite.normal[z.form]).filter(id=>id&&id!=='green_zombie'))];
    return {mode:runMode,wave,selected,draws:window.__legacyDraws,originalFallback:window.__originalClassics};}""",name)
def proof(page):
    return page.evaluate("""async ids=>{
      const api=ZZObjectSprite;
      api.prefetch(ids);
      const end=performance.now()+18000;
      while(api.loading(ids)&&performance.now()<end)await new Promise(r=>setTimeout(r,25));
      const report=ids.map(id=>({id,url:api.images[id]?.image?.src,ready:api.images[id]?.ready,death:Object.values(api.p1FinishedDeaths[id]||api.p2FinishedDeaths[id]||{}).map(a=>({ready:a.ready,url:a.strip?.image?.src||a.image?.src}))}));
      for(const r of report){if(!r.ready||!r.url?.includes('/legacy-illustrative-v754/')||r.death.length!==2||r.death.some(a=>!a.ready||!a.url?.includes('/legacy-illustrative-v754/')))throw Error(JSON.stringify(r));}
      // Use the game's actual drawFrame at its native 450px-wide scene scale,
      // onto an in-page comparison canvas. Source/routed art are identical
      // poses; two panels use the same actual stage background.
      const c=document.createElement('canvas');c.id='legacy-gallery';c.width=900;c.height=710;
      Object.assign(c.style,{position:'fixed',inset:'0',zIndex:999999,width:'900px',height:'710px'});
      // Offscreen capture avoids changing the fullscreen viewport.
      const q=c.getContext('2d'),bg=new Image();bg.src='assets/stages/bg-01.webp';await bg.decode();
      q.drawImage(bg,0,0,450,710);q.drawImage(bg,450,0,450,710);
      q.fillStyle='rgba(10,15,24,.75)';q.fillRect(0,0,900,38);q.font='bold 16px sans-serif';q.fillStyle='#fff';
      q.fillText('BEFORE • original raster',12,24);q.fillText('AFTER • actual game bitmap',462,24);
      for(const [i,id] of ids.entries()){
       const source=new Image();source.src='assets/ip/v2/'+id+'.png';await source.decode();
       const routed=api.images[id].image;
       const x=65+(i%3)*140,y=110+Math.floor(i/3)*195;
       const z={form:api.normal.indexOf(id),boss:false,x,y,w:33,h:44,flash:0};
       api.drawFrame(q,source,z,0);api.drawFrame(q,routed,{...z,x:x+450},0);
       // View other walk clip at same natural scale to verify pose consistency.
       api.drawFrame(q,source,{...z,y:y+58},8);api.drawFrame(q,routed,{...z,x:x+450,y:y+58},8);
       q.font='12px sans-serif';q.fillStyle='#fff';q.fillText(id.replaceAll('_',' '),x-12,y+126);q.fillText(id.replaceAll('_',' '),x+438,y+126);
      }
      for(const id of ids)if(!(window.__legacyDraws[id+'.webp']>0))throw Error('No rendered living '+id);
      // Exercise actual normal/critical death renderer with routed strips.
      const dead=document.createElement('canvas');dead.width=900;dead.height=300;const dc=dead.getContext('2d');
      for(const [i,id] of ids.entries()){const z={form:api.normal.indexOf(id),boss:false,x:i*90,y:30,w:33,h:44,flash:0};
       for(const crit of [false,true])for(let f=0;f<8;f++)api.drawDeath(dc,z,crit,.025+f*.05,.40);}
      for(const id of ids)for(const kind of ['normal','critical'])if(!(window.__legacyDraws[id+'-'+kind+'.webp']>0))throw Error('No rendered death '+id+' '+kind);
      return {report,deathDraws:window.__legacyDraws,image:c.toDataURL('image/png')};
    }""",CLASSIC)
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    results={}
    try:
        for selector,name in [("#start","campaign"),("#mini-horde","mini"),("#fortress-horde","fortress"),("#endless","endless")]:
            context,page,errors=setup(browser);enter(page,selector,name)
            report=real_stage(page,name)
            expected=[id+'.webp' for id in CLASSIC]
            assert report['selected'] and all(report['draws'].get(id+'.webp',0)>0 for id in report['selected']),report
            assert not any(report['originalFallback'].get(id+'.png',0)>0 for id in report['selected']),report
            page.screenshot(path=str(OUT/f'{name}-legacy-stage.png'))
            results[name]=report
            print("V755 ACTUAL LEGACY MODE",name,json.dumps(report),flush=True)
            if name=="endless":
                # Render exact original and revised cels in the real engine.
                gallery=proof(page)
                (OUT/'endless-before-after-actual-scale.png').write_bytes(base64.b64decode(gallery.pop('image').split(',',1)[1]))
                results['gallery']=gallery
                pattern=re.compile(r'/legacy-illustrative-v754/red_barrel\.webp')
                context.route(pattern,lambda r:r.abort())
                fallback=page.evaluate("""async()=>{const im=new Image();await ZZLegacyIllustrative.decode(im,'assets/ip/v2/red_barrel.png');return {url:im.src,width:im.naturalWidth,height:im.naturalHeight}}""")
                assert '/assets/ip/v2/red_barrel.png' in fallback['url'] and [fallback['width'],fallback['height']]==[1024,512],fallback
                context.unroute(pattern)
                results['classicFallback']=fallback
            assert not errors,errors
            context.close()
        print("V755 ACTUAL LEGACY DRAWS",json.dumps(results),flush=True)
        (OUT/'legacy-runtime-report.json').write_text(json.dumps(results,indent=2))
    finally: browser.close()
