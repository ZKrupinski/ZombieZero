"""Actual campaign UI entry, live renderer, controlled repeatable trail samples."""
import base64,json
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('skill-trail-proof');OUT.mkdir(exist_ok=True)
BASE='http://127.0.0.1:4173'
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=browser.new_context(viewport={'width':450,'height':710}, device_scale_factor=1, is_mobile=True,has_touch=True,service_workers='block',locale='en-US')
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(BASE+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
    p.locator('#start').click(timeout=90000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=60000)
    p.wait_for_function("window.ZZHeroBallsV58?.ready?.[0]",timeout=30000)
    # Verify the actual decoded bitmap pixels at the game render scale, not
    # the transparent atlas cell sizes. Scarlet has eight glint frames.
    p.wait_for_function("""()=>ZZHeroBallsV58.ready.every(Boolean)&&HERO_BALL_BITMAP_GEOMETRY.every(spec=>!spec.key||document.getElementById(spec.key)?.naturalWidth>0)""",timeout=45000)
    proof=p.evaluate("""()=>{
      const previous={g,selectedHero,clock,active},buf=document.createElement('canvas');
      buf.width=11*192;buf.height=3*192;const out=buf.getContext('2d',{willReadFrequently:true});
      const report=[];const oldClock=clock;
      try{
        g=out;active={};out.setTransform(4,0,0,4,0,0);
        for(let h=0;h<11;h++)for(let row=0;row<3;row++){
          selectedHero=h;clock=row/12;const r=[8,12,4.8][row],x=h*48+24,y=row*48+24;
          // Held neutral pose, no lift in this measurement; actual live sprite renderer.
          drawHeroBallSprite({x,y,held:false,spinAngle:0,vx:0,vy:0},r,'#fff');
          const data=out.getImageData(h*192,row*192,192,192).data;
          let l=192,t=192,rr=-1,b=-1;
          for(let yy=0;yy<192;yy++)for(let xx=0;xx<192;xx++)if(data[4*(yy*192+xx)+3]>=100){l=Math.min(l,xx);t=Math.min(t,yy);rr=Math.max(rr,xx);b=Math.max(b,yy);}
          report.push({hero:h,r,width:(rr-l+1)/4,height:(b-t+1)/4,cx:(l+rr+1)/8,cy:(t+b+1)/8});
        }
        return {report,image:buf.toDataURL('image/png').split(',')[1]};
      }finally{g=previous.g;selectedHero=previous.selectedHero;clock=previous.clock;active=previous.active;}
    }""")
    for q in proof["report"]:
        target=27.324125*q["r"]/8
        assert abs(max(q["width"],q["height"])-target)<.65,q
        assert abs(q["cx"]-24)<.5 and abs(q["cy"]-24)<.5,q
    (OUT/'hero-ball-silhouettes.png').write_bytes(base64.b64decode(proof.pop('image')))
    (OUT/'hero-ball-silhouettes.json').write_text(json.dumps(proof["report"],indent=2))
    print("PASS all 11 actual decoded ball bitmaps at ordinary, powered and mini size",flush=True)
    results=[]
    for skills in (['fire'],['fire','power'],['fire','pierce','power']):
        sample=p.evaluate("""skills=>{
         // Use the live renderer (including the actual tinted ball sprite and bloom),
         // with a deterministic airborne ball path. Change only the disposable profile.
         active={};for(const k of skills)activate(k,car,PY-24);
         const b=newBall(127,458,-350,-430,false);
         b.trail=Array.from({length:35},(_,i)=>({x:127+(i+1)*2.2,y:458+(i+1)*2.6}));
         balls=[b];draw();
         const r=(has('power')?12:8)*miniBallScale(),path=getBallRenderTrailPath(b,r);
         const mask=Number(has('fire'))+2*Number(has('pierce'))+4*Number(has('power'));
         const edge=arcadeTrailEdge(path,r,mask).edge[0];
         return {skills,r,headWidth:2*Math.hypot(edge.nx,edge.ny),image:c.toDataURL('image/png').split(',')[1]};
        }""",skills)
        screenshot=sample.pop('image')
        (OUT/('-'.join(skills)+'.png')).write_bytes(base64.b64decode(screenshot))
        assert .75<=sample['headWidth']/(sample['r']*2)<=.85,sample
        results.append(sample)
    assert not errors,errors
    (OUT/'report.json').write_text(json.dumps(results,indent=2))
    print('PASS live campaign actual bitmap and fire/power/pierce trail widths',results,flush=True)
    ctx.close();browser.close()
