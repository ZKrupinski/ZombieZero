"""Actual mobile Chromium game shell, pickups and physical contact, three isolated scenarios."""
import base64, json
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('skill-synergy-proof');OUT.mkdir(exist_ok=True)
BASE='http://127.0.0.1:4173'
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
    p.locator('#start').click(timeout=90000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'&&window.ZZSkillSynergy",timeout=60000)
    p.wait_for_function("window.ZZHeroBallsV58?.ready?.[0]",timeout=30000)
    sample=p.evaluate("""()=>{
      const cases=[['blast',['fire','power']],['flame',['fire','pierce']],['static',['dual','triple','slow']]];
      const report=[];
      const base=foes.find(z=>!z.boss&&z.form===0)||foes[0];
      function foe(x,y=150){return {...base,x,y,w:33,h:44,row:2,col:Math.floor(x/44),hp:18,max:20,kind:0,form:0,seed:2,flash:0,burn:0,burnTick:0,spreadTick:0,knockTime:0,hitHold:0,recoil:0,eliteKind:undefined,newEnemyId:undefined,arrivalTime:undefined,breakoutTime:undefined,eliteMotion:null};}
      for(const [name,skills] of cases){
        mode='playing';runMode='campaign';clearSkills();fx=[];particles=[];ballContactFX=[];hitFlashes=[];itemPickupFX=[];
        const a=foe(145),b=foe(198),d=foe(name==='flame'?238:92),e=foe(310,310);
        foes=[a,b,d,e];combo=0;balls=[newBall(225,500,0,-430,true)];
        for(const k of skills)activate(k,225,510);
        const labels=new Set(ZZSkillSynergy.recipes.flatMap(r=>[r.ko,r.en,r.ja]));
        const names=fx.filter(f=>labels.has(f.text)).map(f=>f.text);
        const color=ZZSkillSynergy.recipes.find(r=>r.id===name).color;
        const pickupSparks=particles.filter(p=>p.color===color).length;
        const r=heroBallRadius();
        balls=[newBall(a.x+a.w/2,a.y+a.h+r+1.8,0,-440,false)];
        if(name==='static')balls.push(newBall(345,510,-20,-440,false));
        // No direct hit() invocation: exercise the real ball substep collider.
        update(.035);
        const impact={name,names,pickupSparks,hitLabels:fx.filter(f=>labels.has(f.text)).map(f=>f.text),combo,primary:a.hp,neighbours:[b.hp,d.hp],burns:[a.burn,b.burn,d.burn],depth:d.burnDepth||0,
          holds:[b.trashStopUntil-clock,d.trashStopUntil-clock],far:e.hp};
        draw();impact.image=c.toDataURL('image/png').split(',')[1];report.push(impact);
      }
      const dense=Array.from({length:144},(_,i)=>({x:i%18*20,y:Math.floor(i/18)*26,w:16,h:22,hp:10,burn:0}));
      let scopes=0,procs=0;
      const actors=new Proxy(dense,{get(t,k){if(k===Symbol.iterator)scopes++;return Reflect.get(t,k,t)}});
      const test=ZZSkillSynergy.create(),t0=performance.now();
      for(let i=0;i<1000;i++)test.hit(7,1,actors,dense[10],210,40,.6,true,()=>true,()=>{procs++;return true});
      return {report,scopes,procs,sampleMs:performance.now()-t0};
    }""")
    for s in sample['report']:
        picture=s.pop('image'); (OUT/(s['name']+'.png')).write_bytes(base64.b64decode(picture))
        assert s['combo']==1,s
        assert s['primary']<18 and s['far']==18,s
        assert s['names']==[] and s['hitLabels']==[] and s['pickupSparks']==6,s
        if s['name']=='blast':
            assert all(abs(h-17.2)<.001 for h in s['neighbours']),s
        if s['name']=='flame':
            assert all(x>0 for x in s['burns']) and s['depth']==1,s
        if s['name']=='static':
            assert all(abs(h-17.55)<.001 for h in s['neighbours']),s
            assert all(h>.4 for h in s['holds']),s
    assert sample['scopes']==3 and sample['procs']<=5,sample
    assert not errors,errors
    (OUT/'report.json').write_text(json.dumps(sample,indent=2,ensure_ascii=False))
    print('PASS actual mobile Chromium game entry and ball collisions, bounded 144-enemy search:',sample,flush=True)
    ctx.close()
    # Independent max-rank save fixture (disposable browser context only).
    keys=['dual','triple','power','fire','slow','pierce','shield','bazooka','rescue','citizenArmor','citizenCrit','citizenPower','bazookaPower','bazookaReload','lastStand','poisonResist','detox','recover','mental','comboFocus','itemMagnet','sweetSpot']
    ranks={**dict.fromkeys(keys,3),**dict.fromkeys(['attack','guard','speed','duration','resist'],5),'life':2}
    fixture={'version':1,'levels':dict.fromkeys(keys,5),'endlessProgress':{'version':1,'levels':ranks}}
    ctx=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
    ctx.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(fixture))+");")
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
    p.locator('#start').click(timeout=90000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'&&window.ZZSkillSynergy&&window.ZZCitizenCast18?.ready",timeout=90000)
    stress=p.evaluate("""()=>{
      const startRanks=JSON.stringify(ZZProgression.endlessRanks()),startSave=localStorage.getItem('zz-growth-v1');
      runMode='endless';mode='playing';clearSkills();resetCitizenProfessionSupport();
      const base=foes.find(z=>!z.boss&&z.form===0)||foes[0];
      foes=Array.from({length:144},(_,i)=>({...base,x:Math.floor(i%18)*20+30,y:Math.floor(i/18)*26+100,w:16,h:22,row:Math.floor(i/18),col:i%18,hp:1000,max:1000,kind:0,form:0,boss:false,burn:0,burnTick:0,spreadTick:0,hitHold:0,flash:0,eliteKind:undefined,newEnemyId:undefined,arrivalTime:undefined,breakoutTime:undefined,eliteMotion:null}));
      for(let i=0;i<citizens.length;i++){const p=citizens[i];p.identity=i;p.alive=true;p.dying=0;p.absent=0;p.supportTime=0}
      for(const r of citizenProfessionStates)r.charge=r.rule.seconds;
      balls=Array.from({length:6},(_,i)=>newBall(82+i*55,315,0,-500,false));
      for(const k of ['fire','power','pierce','slow','dual','triple'])active[k]=30;
      combo=0;fx=[];particles=[];hitFlashes=[];ballContactFX=[];
      const beforeScore=score,started=performance.now();
      Math.random=()=>.999;
      for(let i=0;i<30;i++)hit(foes[i],{x:0,y:-1},i!==29);
      const elapsed=performance.now()-started;
      // One blast and one static proc (2 each), one capped extra ignition.
      // Not one proc per ball, per direct strike, per rank or per citizen.
      const delta=score-beforeScore,cap=fireProfile(growth('fire')).maxActive;
      const maxStack={actors:foes.length,balls:balls.length,combo,delta,burns:burningCount(),cap,hitFlashes:hitFlashes.length,fx:fx.length,particles:particles.length};
      draw();const image=c.toDataURL('image/png').split(',')[1];
      const bankBoss={...base,boss:true,bossForm:2,form:3,x:185,y:160,w:66,h:88,hp:1000,max:1000,burn:0,burnTick:0,spreadTick:0,newEnemyId:null};
      foes=[bankBoss,...foes.slice(0,143)];
      const starting=bankBoss.hp;hit(bankBoss,{x:0,y:-1},true);const normal=starting-bankBoss.hp;
      const before=bankBoss.hp;hit(bankBoss,{x:0,y:-1,bossBank:true},true);const weak=before-bankBoss.hp;
      const next=bankBoss.hp;hit(bankBoss,{x:0,y:-1,bossBank:true},true);const cooldown=next-bankBoss.hp;
      if(Math.abs(weak-normal-Math.min(normal*.5,2))>.00001||Math.abs(cooldown-normal)>.00001)throw Error('Max stacked boss bonus exceeded cap or affected ordinary hit '+JSON.stringify({normal,weak,cooldown}));
      // Rally flat bonus is independent of the max-rank counter multiplier.
      const rally=ZZRallyUltimate,ball=balls[0];
      rally.restore({version:1,charge:100});
      const weapon=rally.onReturn('endless','playing','zero',ball,clock,'#ffcf80');
      const shot=rally.consume('endless','playing',ball,clock);
      const beforeRally=bankBoss.hp;
      hit(bankBoss,{x:0,y:-1,rallyDirect:true,rallyUltimate:shot,bossBank:true},true);
      const rallyDelta=beforeRally-bankBoss.hp;
      if(shot!==weapon||!shot||rally.consume('endless','playing',ball,clock)||Math.abs(rallyDelta-normal-shot.profile.bonus)>.00001||rally.snapshot().charge!==0)throw Error('Rally stack not bounded '+JSON.stringify({rallyDelta,normal,shot}));
      return {rankCount:Object.keys(ZZProgression.endlessRanks()).length,allRanks:ZZEndlessGrowth.defs.every(d=>ZZProgression.endlessRank(d.id)===d.cap),allPermanent:ZZEndlessGrowth.defs.filter(d=>!d.asset).every(d=>growth(d.id)===5),roles:citizenProfessionStates.filter(r=>citizenProfessionActor(r)).length,roleHitUses:citizenRoleById[7].uses,...maxStack,bossStack:{normal,weak,cooldown,rallyDelta},elapsed,ranksUnchanged:startRanks===JSON.stringify(ZZProgression.endlessRanks()),saveUnchanged:startSave===localStorage.getItem('zz-growth-v1'),image};
    }""")
    (OUT/'all-max-stack.png').write_bytes(base64.b64decode(stress.pop('image')))
    assert stress['rankCount']==28 and stress['allRanks'] and stress['allPermanent'] and stress['roles']==18 and stress['roleHitUses']==1,stress
    assert stress['actors']==144 and stress['balls']==6 and stress['combo']==30 and stress['delta']==(30+4)*25,stress
    assert stress['burns']<=stress['cap'] and stress['hitFlashes']==30 and stress['ranksUnchanged'] and stress['saveUnchanged'],stress
    assert stress['fx']<=34 and stress['particles']<300,stress
    assert not errors,errors
    (OUT/'all-max-stack.json').write_text(json.dumps(stress,indent=2))
    print('PASS max 28 ranks + 22 permanent upgrades + 18 roles + six balls + 144 actors:',stress,flush=True)
    ctx.close();browser.close()
