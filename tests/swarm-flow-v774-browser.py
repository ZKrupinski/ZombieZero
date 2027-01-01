"""Real SWARM entry, continuous moving cohorts and dense late-stage render proof."""
import json, os, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('swarm-flow-proof');OUT.mkdir(exist_ok=True)
ROOT='http://127.0.0.1:4193'
fixture={'version':1,'legacyUnlockedModes':['mini'],'levels':{},'checkpoints':{}}
def capture(p,label):
    p.evaluate("draw()")
    p.screenshot(path=str(OUT/(label+'.png')),animations='disabled')
def simulate(p,stage):
    # Control time rather than wall-clock; the real march/dive/actor render
    # paths are exercised with the actual stage roster and loaded art.
    return p.evaluate("""stage=>{
      mode='playing';resumeMode='playing';clock=0;introFadeAt=0;resetSwarmFlow();
      balls=[newBall(225,410,0,0,false)];wormNextAt=.95;
      const a=foes.filter(z=>!z.boss&&!Number.isInteger(z.eliteKind));
      const motion=[];let old=a.map(z=>[z.x,z.y]),groups=new Map(),changed=0,maxGroups=0,
        overlaps=0,escapes=0,events=0,previous=null;const motifs=new Set(),frames=[];
      for(let i=0;i<720;i++){
       clock+=1/60;enemyAnimationClock+=1/60;const t=performance.now();march(1/60);frames.push(performance.now()-t);
       if(wormParade&&wormParade!==previous){events++;previous=wormParade;motifs.add(wormParade.motif)}
       if(i%30===29){
        let active=0;const unique=new Set();
        a.forEach((z,k)=>{if(Math.hypot(z.x-old[k][0],z.y-old[k][1])>2)active++;old[k]=[z.x,z.y];
         if(Number.isInteger(z.swarmFlowGroup)){
          unique.add(z.swarmFlowGroup);
          if(groups.has(z)&&groups.get(z)!==z.swarmFlowGroup)changed++;
          groups.set(z,z.swarmFlowGroup);
         }});
        motion.push(active/a.length);maxGroups=Math.max(maxGroups,unique.size);
        for(let j=0;j<foes.length;j++){const z=foes[j];
         if(z.x<zombieMinX()-.02||z.x>zombieMaxX(z)+.02||z.y<ENEMY_TOP_Y-.02||z.y+z.h>DEFENSE_Y+.02)escapes++;
         for(let k=j+1;k<foes.length;k++)if(zombieBoxesOverlap(z,z,foes[k],foes[k],-.02))overlaps++;
        }
       }
      }
      mode='paused';draw();frames.sort((a,b)=>a-b);
      return {stage,actors:foes.length,motion:motion.reduce((s,x)=>s+x,0)/motion.length,changed,maxGroups,events,motifs:[...motifs],overlaps,escapes,marchMedianMs:frames[Math.floor(frames.length*.5)],marchP95Ms:frames[Math.floor(frames.length*.95)],renewal:ZZRenewalBridge.status().active};
    }""",stage)
def readyStage(p,stage):
    p.evaluate("""n=>{mode='paused';wave=n;prepareStageArt(n,'mini',true)}""",stage)
    p.wait_for_function("n=>preparedStage?.number===n&&!preparedArtLoading(preparedStage)",arg=stage,timeout=150000)
    p.evaluate("""()=>{rack();hud();mode='paused';draw()}""")
with sync_playwright() as pw:
    args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    browser=pw.chromium.launch(args=args,**({'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}))
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
    ctx.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(fixture))+");")
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(ROOT+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=90000)
    p.locator('#mini-horde').click(timeout=30000)
    p.wait_for_function("mode==='playing'&&runMode==='mini'&&ZZScreenFX.phase()==='idle'",timeout=150000)
    assert p.evaluate("foes.length===108&&new Set(foes.map(z=>z.row)).size===6")
    capture(p,'stage-01-start')
    proof=[simulate(p,1)];capture(p,'stage-01-flow')
    readyStage(p,6)
    assert p.evaluate("new Set(foes.filter(z=>!z.boss).map(z=>z.row)).size===8")
    capture(p,'stage-06-start')
    readyStage(p,20)
    assert p.evaluate("foes.length===180&&new Set(foes.map(z=>z.row)).size===10")
    capture(p,'stage-20-start')
    proof.append(simulate(p,20));capture(p,'stage-20-flow')
    for r in proof:
        assert r['motion']>=.68,r
        assert r['changed']>=r['actors'],r
        assert r['maxGroups']>=6 and r['events']>=2,r
        assert r['overlaps']==0 and r['escapes']==0,r
        assert r['renewal']=='mini:'+str(r['stage']),r
    # A bounded six-ball mixed-skill stress in the actual late 180-body
    # board. Timings are browser CPU work, NOT physical Android FPS.
    stress=p.evaluate("""()=>{
      mode='playing';clearSkills();activate('fire');activate('pierce');activate('power');
      balls=Array.from({length:6},(_,i)=>newBall(80+i*55,430+i%2*20,(i%2?-1:1)*120,-250,false));
      const rows=[];for(let i=0;i<72;i++){
       const t=performance.now();update(1/60);const u=performance.now();draw();const d=performance.now();rows.push([u-t,d-u,d-t]);
       if(mode!=='playing')break;
      }
      mode='paused';const p95=k=>rows.map(x=>x[k]).sort((a,b)=>a-b)[Math.floor(rows.length*.95)];
      return {frames:rows.length,updateP95Ms:p95(0),drawP95Ms:p95(1),workP95Ms:p95(2),remaining:foes.length};
    }""")
    # Persist measured work before capture; canvas readback avoids a
    # Chromium compositor screenshot timeout under the dense stress fixture.
    print(json.dumps({'motion':proof,'sixBall':stress},indent=2),flush=True)
    (OUT/'report.json').write_text(json.dumps({'motion':proof,'sixBall':stress},indent=2))
    image=p.evaluate("()=>{draw();return c.toDataURL('image/png').split(',')[1]}")
    (OUT/'stage-20-six-ball.png').write_bytes(base64.b64decode(image))
    assert stress['frames']>=60 and stress['remaining']>100,stress
    assert not errors,errors
    browser.close()
