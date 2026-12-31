"""Real mobile game entry and full charged-ultimate rollback proof.
A deterministic in-stage ball fixture exercises the genuine update() collision.
No online leaderboard or player records are touched."""
import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path("rally-removal-qa"); OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 c=b.new_context(viewport={"width":450,"height":710},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
 page=c.new_page(); errors=[]; requests=[]; page.on("pageerror",lambda e:errors.append(str(e))); page.on("request",lambda r:requests.append(r.url))
 page.goto("http://127.0.0.1:4173/?lang=en",wait_until="domcontentloaded",timeout=120000)
 page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
 page.locator("#boot-start").click(timeout=90000)
 page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
 page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
 page.locator("#start").wait_for(state="visible",timeout=90000)
 page.wait_for_function("!document.querySelector('#start').disabled",timeout=30000)
 assert page.locator("#rally-ultimate-meter").count()==0
 page.locator("#start").click(timeout=60000)
 page.wait_for_function("['playing','stageComic','stageNumber'].includes(mode)",timeout=120000)
 end=time.monotonic()+100
 while time.monotonic()<end and page.evaluate("mode")!="playing":
  if page.evaluate("mode")=="stageComic":
   page.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
  page.wait_for_timeout(150)
 page.wait_for_function("mode==='playing'",timeout=30000)
 page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
 assert page.locator("#rally-ultimate-meter").count()==0
 assert page.evaluate("typeof ZZRallyUltimate==='undefined'&&!document.querySelector('.rally-bolt,.rally-charge')")
 page.screenshot(path=str(OUT/"normal-hud.png"))
 physical=page.evaluate("""()=>{const base=foes.find(z=>!z.boss&&z.form===0)||foes[0],report=[];
  function foe(x,y){return {...base,x,y,w:33,h:44,row:2,col:Math.floor(x/44),hp:100,max:100,kind:0,form:0,seed:2,flash:0,burn:0,burnTick:0,spreadTick:0,knockTime:0,hitHold:0,recoil:0,eliteKind:undefined,newEnemyId:undefined,arrivalTime:undefined,breakoutTime:undefined,eliteMotion:null};}
  function strike(ball,a){const r=heroBallRadius();ball.x=a.x+a.w/2;ball.y=a.y+a.h+r+1.8;ball.vx=0;ball.vy=-440;
   const hp=a.hp,scoreBefore=score;update(.035);return {damage:hp-a.hp,points:score-scoreBefore};}
  for(const m of ['campaign','mini','fortress','endless']){
   runMode=m;wave=m==='endless'?51:1;mode='playing';clearSkills();resetCitizens();resetCitizenProfessionSupport();Math.random=()=>.999;
   let a=foe(145,150),b=foe(335,150);foes=[a,b];target=car;combo=0;
   balls=[newBall(225,500,0,-440,false)];const baseline=strike(balls[0],a);
   citizens[0].alive=false;citizens[0].absent=8.1;
   let returns=0;
   // Twelve real, separately timed returns would previously fill the
   // removed feature. No hidden state, rescue, projectile or extra damage now.
   for(let i=0;i<12;i++){
    clock+=.31;foes=[foe(145,150),foe(335,150)];target=car;
    const r=heroBallRadius(),bottom=heroRacketY();
    balls=[newBall(car,bottom-r-2,0,360,false)];update(.02);
    if(balls[0].vy<0)returns++;
   }
   a=foe(145,150);b=foe(335,150);foes=[a,b];target=car;
   const r=heroBallRadius(),bottom=heroRacketY();
   clock+=.31;balls=Array.from({length:6},(_,i)=>newBall(car+(i-2.5)*2,bottom-r-2,0,360,false));
   update(.02);const multi=balls.filter(ball=>ball.vy<0).length,marked=balls[0];
   balls.slice(1).forEach((v,i)=>{v.x=340+i*9;v.y=515;v.vx=0;v.vy=0;});
   const after=strike(marked,a);
   report.push({mode:m,baseline,after,returns,multi,citizenStillAbsent:!citizens[0].alive,noGauge:!document.querySelector('#rally-ultimate-meter'),noModule:typeof ZZRallyUltimate==='undefined'});
  }
  runMode='campaign';wave=1;mode='playing';draw();return report;
 }""")
 for case in physical:
  assert case['returns']==12 and case['multi']==6 and case['citizenStillAbsent'] and case['noGauge'] and case['noModule'],case
  assert case['baseline']==case['after'] and case['baseline']['damage']==1 and case['baseline']['points']==25,case
 page.screenshot(path=str(OUT/"normal-after-returns.png"))
 page.locator("#pause").click()
 page.wait_for_function("mode==='paused'",timeout=5000)
 assert page.locator("#rally-ultimate-meter").count()==0
 assert not any("rally-ultimate." in u for u in requests),requests
 assert not errors,errors
 (OUT/"report.json").write_text(json.dumps({"fourModes":physical,"errors":errors,"noResourceRequests":True},indent=2))
 print("PASS full removal: actual mobile HUD no module or asset request; four modes 12+6 real returns, same 1 damage/25 points, no rescue",physical,flush=True)
 c.close();b.close()
