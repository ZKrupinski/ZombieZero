"""Actual mobile Canvas proof: identical physical states, different rigid render poses.
CPU timings in software Chromium are not real-device FPS."""
import base64, io, json, os
from pathlib import Path
from PIL import Image, ImageDraw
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
    # Reproduce v778's actual cosmetic pose calculation while the exact
    # same v779 physics state runs. Both columns use identical bitmap cels,
    # score, ball positions, effects, terrain and time.
    p.evaluate("""()=>{
      mode='paused';resumeMode='playing';introFadeAt=0;
      window.poseProof={newDraw:drawLivingZombie,legacyDraw:(z,lift=0)=>{
        const current=z._bodyLean;z._bodyLean=z._legacyLean||0;
        try{return poseProof.newDraw(z,lift)}finally{z._bodyLean=current}
      },legacyStep:(z,dt)=>{
        const dx=Number.isFinite(z._legacyX)?z.x-z._legacyX:0;z._legacyX=z.x;
        if(z.fortressFrozenUntil>clock||z.trashStopUntil>clock||z.moleHop||z.moleLaunch||z.arrivalTime>0){z._legacyLean=0;return}
        const height=Math.max(18,z.h*1.3),limit=Math.min(.105,(z.newEnemyId?1.5:z.boss?3:2.5)/height);
        const side=(z.seed||0)*.73+(z.col||0)*.61+(z.row||0)*1.19;
        const sway=Math.sin(enemyAnimationClock*4.6+side)*limit*.29;
        const activeKnock=(z.knockTime||0)>0||(z.recoil||0)>0;
        const target=activeKnock?(z.impactX||0)*limit*clamp((z.recoil||0)/.22,0,1):clamp(dx/dt*.002+sway,-limit,limit);
        z._legacyLean=clamp((z._legacyLean||0)+(target-(z._legacyLean||0))*Math.min(1,dt*14),-limit,limit);
      },frame:()=>{
        const q=poseProof;
        const angles=foes.map(z=>z._bodyLean||0),old=foes.map(z=>z._legacyLean||0);
        const motion=enemyDeaths.map(d=>d.motion);for(const d of enemyDeaths)d.motion=null;
        drawLivingZombie=q.legacyDraw;draw();
        const before=c.toDataURL('image/png').split(',')[1];
        enemyDeaths.forEach((d,i)=>d.motion=motion[i]);
        drawLivingZombie=q.newDraw;draw();
        const after=c.toDataURL('image/png').split(',')[1];
        return {before,after,maxAngle:Math.max(0,...angles.map(Math.abs)),oldMax:Math.max(0,...old.map(Math.abs)),active:angles.filter(a=>Math.abs(a)>.12).length};
      }};
      resetSwarmFlow();wormNextAt=.95;clock=0;enemyAnimationClock=0;
      balls=[newBall(265,423,285,-165,false)];
    }""")
    def pair_image(frame,crop=None,zoom=1):
        def im(k):
            a=Image.open(io.BytesIO(base64.b64decode(frame[k]))).convert('RGB').resize((450,710),Image.Resampling.LANCZOS)
            if crop:a=a.crop(crop)
            return a.resize((a.width*zoom,a.height*zoom),Image.Resampling.LANCZOS) if zoom!=1 else a
        a,b=im('before'),im('after')
        pair=Image.new('RGB',(a.width*2,a.height+26),'#15202b')
        pair.paste(a,(0,26));pair.paste(b,(a.width,26));text=ImageDraw.Draw(pair)
        text.text((8,6),'v778 BEFORE',fill='white');text.text((a.width+8,6),'v779 AFTER',fill='white')
        return pair
    pairs=[]; motion=[]
    for i in range(20):
        frame=p.evaluate("""()=>{
          mode='playing';const q=poseProof;
          for(let k=0;k<5;k++){for(const z of foes)q.legacyStep(z,1/60);update(1/60);if(mode!=='playing')throw Error('unexpected end during movement proof')}
          mode='paused';return q.frame();
        }""")
        motion.append({k:v for k,v in frame.items() if k not in ['before','after']});pairs.append(pair_image(frame,(25,43,425,330),1))
    pairs[9].save(OUT/'same-state-before-after.png')
    pairs[0].save(OUT/'same-state-before-after.gif',save_all=True,append_images=pairs[1:],duration=83,loop=0,optimize=False)
    assert max(r['active'] for r in motion)>20,motion
    assert max(r['maxAngle'] for r in motion)>.20,motion
    assert max(r['oldMax'] for r in motion)<.11,motion
    # Actual swept-ball collision in a tightly packed chain and a separate
    # lethal target. Test the exact same fixture in mini and Campaign with
    # the mode's own preloaded artwork and actor/ball sizes.
    impacts=[]
    for play_mode in ['mini','campaign']:
        p.evaluate("""m=>{runMode=m;mode='paused';wave=1;prepareStageArt(1,m,true)}""",play_mode)
        p.wait_for_function("preparedStage?.number===1&&!preparedArtLoading(preparedStage)",timeout=150000)
        p.evaluate("""()=>{
          rack();mode='paused';clearSkills();clock=0;enemyAnimationClock=0;introFadeAt=-20;
          const cast=foes.filter(z=>z.form===0&&!z.boss&&!Number.isInteger(z.eliteKind)).slice(0,5);
          const [a,b,d,lethal,guard]=cast,w=a.w,h=a.h;
          for(let k=0;k<cast.length;k++){const z=cast[k];z.hp=9;z.max=12;z.row=k<3?0:k;z.col=k;delete z.arrivalTime;delete z.wormParade;}
          a.x=118;a.y=200;b.x=a.x+w+1;b.y=200;d.x=b.x+w+1;d.y=200;
          lethal.x=230;lethal.y=345;lethal.hp=1;guard.x=365;guard.y=90;
          foes=cast;balls=[newBall(72,200+h*.5,420,0,false),newBall(180,345+h*.5,420,0,false)];
          poseProof.cast={a,b,d,lethal};poseProof.stats={direct:0,chain:0,wait:false,death:null};
        }""")
        contact_pairs=[]
        for i in range(20):
            frame=p.evaluate("""()=>{
              mode='playing';const q=poseProof,{a,b,lethal}=q.cast;
              for(let k=0;k<3;k++){
                for(const z of foes)q.legacyStep(z,1/60);
                update(1/60);
                if(a.hp<9)q.stats.direct=Math.max(q.stats.direct,a._bodyLean||0);
                if(b.knockChain&&b.knockTime>0){q.stats.chain=Math.max(q.stats.chain,b._bodyLean||0);if(knockMotionProgress(b)===0)q.stats.wait=true}
                q.stats.death??=enemyDeaths.find(d=>d.source===lethal)?.motion;
                if(mode!=='playing')throw Error('unexpected end in contact witness');
              }
              mode='paused';return q.frame();
            }""")
            contact_pairs.append(pair_image(frame,(35,130,415,415),1))
        contact_pairs[6].save(OUT/(play_mode+'-direct-chain.png'))
        contact_pairs[0].save(OUT/(play_mode+'-direct-chain-death.gif'),save_all=True,append_images=contact_pairs[1:],duration=50,loop=0,optimize=False)
        stats=p.evaluate("poseProof.stats");impacts.append({'mode':play_mode,**stats})
        assert stats['direct']>.19 and stats['chain']>.18 and stats['wait'],stats
        assert stats['death']['dx']>8 and stats['death']['angle']>.4,stats
    p.evaluate("runMode='mini'")
    ready_stage(p,20); assert p.evaluate("foes.length===180")
    stress=p.evaluate("""()=>{
      poseProof.newDraw=drawLivingZombie;mode='playing';clearSkills();
      activate('fire');activate('pierce');activate('power');
      balls=Array.from({length:6},(_,i)=>newBall(80+i*55,430+i%2*20,(i%2?-1:1)*120,-250,false));
      const rows=[];for(let i=0;i<72;i++){
        const t=performance.now();update(1/60);const u=performance.now();
        drawLivingZombie=poseProof.newDraw;draw();const newer=performance.now()-u;
        rows.push([u-t,newer]);
        if(mode!=='playing')break;
      }
      mode='paused';const p95=k=>rows.map(x=>x[k]).sort((a,b)=>a-b)[Math.floor(rows.length*.95)];
      return {frames:rows.length,updateP95Ms:p95(0),motionDrawP95Ms:p95(1),remaining:foes.length};
    }""")
    image=p.evaluate("()=>{draw();return c.toDataURL('image/png').split(',')[1]}")
    (OUT/'stage-20-six-ball.png').write_bytes(base64.b64decode(image))
    report={'motion':motion,'actualContacts':impacts,'sixBall':stress}
    print(json.dumps(report,indent=2),flush=True);(OUT/'report.json').write_text(json.dumps(report,indent=2))
    assert stress['frames']>=60 and stress['remaining']>100,stress
    assert not errors,errors
    browser.close()
