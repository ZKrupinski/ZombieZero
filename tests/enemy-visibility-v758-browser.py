"""Actual game stage 7 regression: both atlas routes unavailable, exact art remains."""
import json,os,re,time
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:4173'
OUT=Path(os.environ.get('ENEMY_QA_OUT','enemy-v758-qa'));OUT.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=browser.new_context(viewport={'width':450,'height':710},is_mobile=True,has_touch=True,service_workers='block',locale='en-US')
    p=c.new_page();errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route(re.compile(r'/assets/ip/v2/(?:legacy-illustrative-v754/)?yellow_brain_cube\.(?:png|webp)(?:\?.*)?$'),lambda route:route.abort())
    p.goto(BASE+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&ZZScreenFX.phase()==='idle'",timeout=120000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=120000)
    p.locator('#start').click(timeout=60000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    result=p.evaluate("""async()=>{
      mode='paused';wave=7;preparedStage=null;const plan=prepareStageArt(7,runMode);
      const until=performance.now()+22000;
      while(preparedArtLoading(plan)&&performance.now()<until)await new Promise(r=>setTimeout(r,25));
      rack();resetBalls();
      const actor=foes.find(z=>!z.boss&&z.form===7);if(!actor)throw Error('stage 7 missing yellow brain');
      if(ZZObjectSprite.activeImage(actor))throw Error('fault injection failed: primary yellow atlas loaded');
      const q=document.createElement('canvas');q.width=450;q.height=710;const cx=q.getContext('2d',{willReadFrequently:true});
      const real=g;g=cx;try{paintOriginalZombie(actor)}finally{g=real}
      const alpha=()=>cx.getImageData(0,0,450,710).data.filter((v,i)=>i%4===3&&v>20).length;
      const failedAtlasPixels=alpha();if(failedAtlasPixels<100)throw Error('invisible live stage-7 enemy');
      const all=Object.keys(ZZEnemyStandbyArt);if(all.length!==41)throw Error('standby set incomplete');
      ZZObjectSprite.prefetchEnemyStandby(all);
      const end=performance.now()+20000;while(ZZObjectSprite.enemyStandbyLoading(all)&&performance.now()<end)await new Promise(r=>setTimeout(r,25));
      const kinds=['green_zombie','red_barrel','black_barrel','red_brain_cube','cardboard_box','wooden_crate','black_brain_cube','yellow_brain_cube'];
      const samples=[];
      for(const id of all){
        const z={x:200,y:220,w:33,h:44,flash:0,seed:1,form:kinds.indexOf(id)};
        if(id.startsWith('elite-')){z.form=0;z.eliteKind=Number(id.slice(6))}
        if(/^[EB][0-9]+$/.test(id)){z.form=0;z.newEnemyId=id;if(id[0]==='B'){z.boss=true;z.w=66;z.h=88;}}
        cx.clearRect(0,0,450,710);
        if(!ZZObjectSprite.drawEnemyStandby(cx,z))throw Error('missing standby '+id);
        const pixels=alpha();if(pixels<80)throw Error('blank standby '+id);
        samples.push({id,pixels});
      }
      // Simulate losing the clean derived elite surface after a valid
      // stage load. Runtime should draw the approved underlying image.
      for(const kind of [1,2])ZZEliteSprites.request(kind);
      const end2=performance.now()+12000;while([1,2].some(k=>ZZEliteSprites.cache[k].loading)&&performance.now()<end2)await new Promise(r=>setTimeout(r,25));
      for(const kind of [1,2]){
        const entry=ZZEliteSprites.cache[kind];if(!entry.ready)throw Error('elite could not prepare '+kind);
        const prior=entry.cleanImage;
        entry.cleanImage={width:168,height:168,getContext(){return{isContextLost(){return true}}}};
        cx.clearRect(0,0,450,710);
        if(!ZZEliteSprites.draw(cx,{x:200,y:220,w:33,h:44,eliteKind:kind,seed:0},.2)||alpha()<80)throw Error('lost canvas left elite invisible '+kind);
        entry.cleanImage=prior;
      }
      // A cached texture may report success yet paint nothing. Simulate it
      // on a real remaining green actor, then verify the bounded audit
      // chooses its exact standby rather than leaving a shadow.
      const reg=foes.find(z=>z.form===0&&!z.boss&&!Number.isInteger(z.eliteKind));
      if(!reg)throw Error('stage green actor unavailable');
      const oldFoes=foes,oldMode=mode,oldDraw=ZZRenewalBridge.draw;
      try{
        foes=[reg];mode='playing';ZZRenewalBridge.draw=()=>true;reg.arrivalTime=.64;
        auditEnemyVisibility(true);
        if(!reg.enemyStandbyRecovered)throw Error('silent blank texture not recovered');
        cx.clearRect(0,0,450,710);g=cx;try{paintOriginalZombie(reg)}finally{g=real}
        if(alpha()<80)throw Error('recovered green remains invisible');
      }finally{ZZRenewalBridge.draw=oldDraw;foes=oldFoes;mode=oldMode}
      // Actual screenshot has both the formerly invisible character and
      // the red barrel. No changes to HP/collisions/formation.
      draw();
      return {stage:wave,form:actor.form,failedAtlasPixels,standbyCount:all.length,minimumPixels:Math.min(...samples.map(s=>s.pixels)),samples,alphaCheck:ZZObjectSprite.activeImage(actor)===null,silentBlankRecovered:reg.enemyStandbyRecovered===true};
    }""")
    (OUT/'stage7-visibility.json').write_text(json.dumps(result,indent=2));p.screenshot(path=str(OUT/'stage7-recovery.png'))
    print('V758 ACTUAL STAGE 7',json.dumps(result),flush=True)
    assert not errors,errors
    c.close();browser.close()
