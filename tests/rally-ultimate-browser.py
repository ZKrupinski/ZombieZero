"""Real mobile game entry, compact gauge and live racket collision integration.
A deterministic in-stage ball fixture exercises the genuine update() collision.
No online leaderboard or player records are touched."""
import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path("rally-ultimate-qa"); OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 c=b.new_context(viewport={"width":450,"height":710},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
 page=c.new_page(); errors=[]; page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto("http://127.0.0.1:4173/?lang=en",wait_until="domcontentloaded",timeout=120000)
 page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
 page.locator("#boot-start").click(timeout=90000)
 page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
 page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
 page.locator("#start").wait_for(state="visible",timeout=90000)
 page.wait_for_function("!document.querySelector('#start').disabled",timeout=30000)
 assert page.locator("#rally-ultimate-meter").is_hidden()
 page.locator("#start").click(timeout=60000)
 page.wait_for_function("['playing','stageComic','stageNumber'].includes(mode)",timeout=120000)
 end=time.monotonic()+100
 while time.monotonic()<end and page.evaluate("mode")!="playing":
  if page.evaluate("mode")=="stageComic":
   page.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
  page.wait_for_timeout(150)
 page.wait_for_function("mode==='playing'",timeout=30000)
 page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
 meter=page.locator("#rally-ultimate-meter"); meter.wait_for(state="visible")
 assert meter.get_attribute("aria-valuenow")=="0"
 ready=page.evaluate("""()=>{ZZRallyUltimate.restore({version:1,charge:100});draw();const r=document.querySelector('#rally-ultimate-meter').getBoundingClientRect();const h=document.querySelector('.hud').getBoundingClientRect();const s=document.querySelector('.hud-center-stats').getBoundingClientRect();return {w:r.width,h:r.height,inside:r.x>=h.x&&r.right<=h.right&&r.bottom<=h.bottom+1,clear:r.right<s.left};}""")
 assert ready["w"]>45 and ready["h"]>6 and ready["inside"] and ready["clear"],ready
 assert meter.get_attribute("aria-valuenow")=="100" and meter.get_attribute("data-ready")=="1"
 assert meter.inner_text().strip()=="" and meter.evaluate("e=>getComputedStyle(e.querySelector(\'.rally-bolt\')).clipPath!==\'none\'")
 assert meter.evaluate("e=>getComputedStyle(e.querySelector(\'.rally-charge\')).animationName===\'rally-ready-pulse\'")
 assert meter.get_attribute("aria-label") and "Next racket return activates" in meter.get_attribute("aria-label")
 page.screenshot(path=str(OUT/"ready.png"))
 result=page.evaluate("""()=>{const rally=ZZRallyUltimate;
  // Observe a real physics callback from a ball crossing the paddle.
  const original=rally.onReturn;let result=null;
  rally.onReturn=(...args)=>{result=original(...args);return result};
  const radius=heroBallRadius();mode='playing';target=car;
  balls=[newBall(car,heroRacketY()-radius-2,0,360,false)];
  update(.02);rally.onReturn=original;
  const ball=balls[0];const charge=rally.snapshot().charge;
  const shot=!!result&&result.ball===ball&&result.profile===rally.getProfile(hero().id);
  draw();
  return {shot,charge,upward:ball.vy<0,armedScene:mode};
 }""")
 assert result=={"shot":True,"charge":0,"upward":True,"armedScene":"playing"},result
 assert meter.get_attribute("aria-valuenow")=="0" and meter.inner_text().strip()==""
 assert page.evaluate("!fx.some(f=>/rally/i.test(String(f.text||\'\')))"), "No new floating Rally gameplay label"
 page.screenshot(path=str(OUT/"rally-strike.png"))
 # Exercise the real contact update in all four mode rule sets with the
 # same browser session and six balls; exactly one ball may carry a shot.
 physical=page.evaluate("""()=>{const original=foes.find(z=>!z.boss&&z.form===0)||foes[0],cases=[];
  function foe(x,y){return {...original,x,y,w:33,h:44,row:2,col:Math.floor(x/44),hp:100,max:100,kind:0,form:0,seed:2,flash:0,burn:0,burnTick:0,spreadTick:0,knockTime:0,hitHold:0,recoil:0,eliteKind:undefined,newEnemyId:undefined,arrivalTime:undefined,breakoutTime:undefined,eliteMotion:null};}
  for(const m of ['campaign','mini','fortress','endless']){
   runMode=m;mode='playing';clearSkills();resetCitizenProfessionSupport();Math.random=()=>.999;
   const a=foe(145,150),b=foe(335,150);foes=[a,b];target=car;combo=0;
   const r=heroBallRadius(),bottom=heroRacketY();
   ZZRallyUltimate.restore({version:1,charge:100});
   balls=Array.from({length:6},(_,i)=>newBall(car+(i-2.5)*2,bottom-r-2,0,360,false));
   const api=ZZRallyUltimate,originalReturn=api.onReturn;let shot=null;
   api.onReturn=(...args)=>{const v=originalReturn(...args);if(v)shot=v;return v};
   update(.02);api.onReturn=originalReturn;
   if(!shot)throw Error('No rally return in '+m);
   const marked=shot.ball,count=balls.filter(ball=>ball.vy<0).length;
   // Move only the returned ball to a definite baseline-enemy contact;
   // remaining five stay safely away. The next update() consumes it.
   marked.x=a.x+a.w/2;marked.y=a.y+a.h+r+1.8;marked.vx=0;marked.vy=-440;
   balls.filter(v=>v!==marked).forEach((v,i)=>{v.x=340+i*9;v.y=515;v.vx=0;v.vy=0;});
   const prior=a.hp,armedCharge=ZZRallyUltimate.snapshot().charge;
   update(.035);
   const delta=prior-a.hp,charge=ZZRallyUltimate.snapshot().charge;
   cases.push({m,count,armedCharge,delta,charge,spent:!ZZRallyUltimate.consume(m,'playing',marked,clock)});
  }
  runMode='campaign';mode='playing';ZZRallyUltimate.reset();draw();return cases;
 }""")
 for case in physical:
  assert case['count']>=1 and case['armedCharge']==0 and case['delta']>1 and case['charge']==0 and case['spent'],case
 # Paused mode does not expose/advance the in-game gauge.
 page.locator("#pause").click()
 page.wait_for_function("mode==='paused'",timeout=5000)
 meter.wait_for(state="hidden",timeout=3000)
 assert meter.is_hidden()
 assert page.evaluate("ZZRallyUltimate.snapshot().charge")==0
 assert not errors,errors
 (OUT/"report.json").write_text(json.dumps({"ready":ready,"physicalRacketPath":result,"fourModes":physical,"errors":errors},indent=2))
 print("PASS: mobile entry, gauge fit and readiness, real racket collision auto-activation, pause isolation",flush=True)
 c.close();b.close()
