"""Actual mobile Canvas proof: identical physical states, different rigid render poses.
CPU timings in software Chromium are not real-device FPS."""
import base64, io, json, os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

OUT=Path('living-motion-proof'); OUT.mkdir(exist_ok=True)
ROOT='http://127.0.0.1:4193'
fixture={'version':1,'legacyUnlockedModes':['mini','fortress','endless'],'levels':{},'checkpoints':{}}

def ready_stage(p,stage):
    p.evaluate("""n=>{mode='paused';wave=n;prepareStageArt(n,'mini',true)}""",stage)
    p.wait_for_function("n=>preparedStage?.number===n&&!preparedArtLoading(preparedStage)",arg=stage,timeout=150000)
    p.evaluate("()=>{rack();hud();mode='paused';draw()}")

with sync_playwright() as pw:
    args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    browser=pw.chromium.launch(args=args,**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
    ctx.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(fixture))+");")
    p=ctx.new_page(); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(ROOT+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=90000)
    p.locator('#mini-horde').click(timeout=30000)
    p.wait_for_function("mode==='playing'&&runMode==='mini'&&ZZScreenFX.phase()==='idle'",timeout=150000)
    assert p.evaluate("foes.length===108")
    # The paired captures are of exactly the same live render state. For
    # the baseline, switch off the new rigid wrapper and use original ball
    # spin integration. Keep existing sprite frames, ripple and effects.
    p.evaluate("""()=>{
      mode='paused';resumeMode='playing';introFadeAt=0;
      window.poseProof={newDraw:drawLivingZombie,legacyDraw:(z,lift=0)=>{if(lift){g.save();g.translate(0,lift)};try{return zombie(z)}finally{if(lift)g.restore()}},
       oldSpin:0,oldVel:0,frames:[],angleMax:0,directionChanges:0};
      resetSwarmFlow();wormNextAt=.95;clock=0;enemyAnimationClock=0;
      balls=[newBall(265,423,285,-165,false)];
    }""")
    pairs=[]; motion=[]
    for i in range(24):
        frame=p.evaluate("""()=>{
          const q=poseProof;mode='playing';
          for(let k=0;k<5;k++){
            const prev=balls[0]?.spinDirection;
            update(1/60);
            const b=balls[0];if(!b||mode!=='playing')throw Error('unexpected end during motion proof');
            if(prev!==b.spinDirection)q.directionChanges++;
            q.oldVel+=(Math.hypot(b.vx,b.vy)/92-q.oldVel)*(1-Math.exp(-6.5/60));
            q.oldSpin+=q.oldVel/60;
          }
          mode='paused';const b=balls[0],actual=b.spinAngle,angles=foes.map(z=>z._bodyLean||0);
          q.angleMax=Math.max(q.angleMax,...angles.map(Math.abs));
          drawLivingZombie=q.legacyDraw;b.spinAngle=q.oldSpin;draw();
          const before=c.toDataURL('image/png').split(',')[1];
          drawLivingZombie=q.newDraw;b.spinAngle=actual;draw();
          const after=c.toDataURL('image/png').split(',')[1];
          return {before,after,maxAngle:q.angleMax,turns:q.directionChanges,active:angles.filter(a=>Math.abs(a)>.012).length};
        }""")
        motion.append({k:v for k,v in frame.items() if k not in ['before','after']})
        def im(k): return Image.open(io.BytesIO(base64.b64decode(frame[k]))).convert('RGB').resize((450,710),Image.Resampling.LANCZOS)
        a,b=im('before'),im('after')
        pair=Image.new('RGB',(900,710)); pair.paste(a,(0,0));pair.paste(b,(450,0));pairs.append(pair)
    pairs[10].save(OUT/'same-state-before-after.png')
    pairs[0].save(OUT/'same-state-before-after.gif',save_all=True,append_images=pairs[1:],duration=83,loop=0,optimize=False)
    assert max(r['active'] for r in motion)>20,motion
    assert max(r['maxAngle'] for r in motion)>.035,motion
    assert max(r['turns'] for r in motion)>0,motion
    ready_stage(p,20); assert p.evaluate("foes.length===180")
    stress=p.evaluate("""()=>{
      poseProof.newDraw=drawLivingZombie;mode='playing';clearSkills();
      activate('fire');activate('pierce');activate('power');
      balls=Array.from({length:6},(_,i)=>newBall(80+i*55,430+i%2*20,(i%2?-1:1)*120,-250,false));
      const rows=[];for(let i=0;i<72;i++){
        const t=performance.now();update(1/60);const u=performance.now();
        // Alternate order to avoid systematically biasing a warm second pass.
        let old,newer;
        if(i%2){drawLivingZombie=poseProof.legacyDraw;draw();old=performance.now()-u;const n=performance.now();drawLivingZombie=poseProof.newDraw;draw();newer=performance.now()-n}
        else {drawLivingZombie=poseProof.newDraw;draw();newer=performance.now()-u;const n=performance.now();drawLivingZombie=poseProof.legacyDraw;draw();old=performance.now()-n}
        rows.push([u-t,old,newer]);drawLivingZombie=poseProof.newDraw;
        if(mode!=='playing')break;
      }
      mode='paused';const p95=k=>rows.map(x=>x[k]).sort((a,b)=>a-b)[Math.floor(rows.length*.95)];
      return {frames:rows.length,updateP95Ms:p95(0),uprightDrawP95Ms:p95(1),motionDrawP95Ms:p95(2),remaining:foes.length};
    }""")
    image=p.evaluate("()=>{draw();return c.toDataURL('image/png').split(',')[1]}")
    (OUT/'stage-20-six-ball.png').write_bytes(base64.b64decode(image))
    report={'motion':motion,'sixBall':stress}
    print(json.dumps(report,indent=2),flush=True);(OUT/'report.json').write_text(json.dumps(report,indent=2))
    assert stress['frames']>=60 and stress['remaining']>100,stress
    assert not errors,errors
    browser.close()
