"""Actual SWARM renderer A/B at the same dense piercing-hit scene."""
import base64,json,re,sys,time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
import io
OUT=Path("pierce-impact-qa");OUT.mkdir(exist_ok=True)
BASE="http://127.0.0.1:4173"
BASELINE=Path(sys.argv[1])
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"best":{"campaign":3}}}
def run(browser,old,synergy_on=False):
    c=browser.new_context(viewport={"width":450,"height":710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    c.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
    if old:c.route(re.compile(r"/game\.js(?:\?.*)?$"),lambda route:route.fulfill(path=str(BASELINE),content_type="application/javascript"))
    if not synergy_on:
        # Isolate the historical visual-only comparison from the newer,
        # intentionally damaging skill-combination feature. The script still
        # loads normally for the boot tracker. A third run below enables it.
        c.route(re.compile(r"/skill-synergy\.js(?:\?.*)?$"),lambda route:route.fulfill(body="/* isolate original hit-readability A/B */",content_type="application/javascript"))
    page=c.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
    page.locator("#boot-start").click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
    page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
    page.locator("#mini-horde").wait_for(state="visible",timeout=90000)
    page.wait_for_function("!document.querySelector('#mini-horde').disabled",timeout=30000)
    page.locator("#mini-horde").click(timeout=60000)
    page.wait_for_function("mode==='playing'&&runMode==='mini'",timeout=120000)
    info=page.evaluate("""async ()=>{mode='paused';Math.random=()=>.42;wave=38;preparedStage=null;const plan=prepareStageArt(wave,runMode);
      const deadline=performance.now()+15000;while(preparedArtLoading(plan)&&performance.now()<deadline)await new Promise(r=>setTimeout(r,25));
      // This is a controlled fixed 144-body A/B, not a live progression
      // density test. Keep the exact historical rack size in both arms;
      // v774's actual denser late-stage rack is tested separately.
      if(typeof swarmRows==='function')swarmRows=()=>8;
      rack();resetBalls();for(const z of foes)delete z.arrivalTime;
      stageDelay=0;active={pierce:10,fire:10,power:10,dual:10,triple:10};
      balls=Array.from({length:6},(_,i)=>newBall(82+i*55,315,-10+i*4,-500,false));
      const targets=foes.filter(z=>!z.boss&&z.form!==1).slice(0,30);
      const n=foes.length;const beforeScore=score;
      draw();const clean=c.toDataURL('image/png');
      mode='playing';for(let i=0;i<targets.length;i++){const z=targets[i],b=balls[i%6];b.contactAt=clock-.10;
       spawnContact(b,z.x+z.w/2,z.y+z.h/2,0,1,'enemy',true);hit(z,{x:0,y:-1},true);}
      mode='paused';for(const f of hitFlashes)f.t=.045;for(const f of ballContactFX)f.t=.045;for(const f of fx)f.t=.045;
      draw();const hitFrame=c.toDataURL('image/png');
      return {clean,hitFrame,targets:targets.length,foesBefore:n,foesAfter:foes.length,scoreDelta:score-beforeScore,
       hitFlashes:hitFlashes.length,particles:particles.length,balls:balls.length,active:Object.keys(active),synergyModule:!!window.ZZSkillSynergy,newIds:[...new Set(foes.map(z=>z.newEnemyId).filter(Boolean))]};}""")
    assert info["targets"]==30 and info["foesBefore"]==144 and info["balls"]==6 and info["newIds"],info
    assert not errors,errors
    assert info["synergyModule"]==synergy_on,info
    label="before" if old else "synergy" if synergy_on else "after"
    images={}
    for key in ("clean","hitFrame"):
        raw=base64.b64decode(info.pop(key).split(",",1)[1]);im=Image.open(io.BytesIO(raw)).convert("RGB")
        images[key]=im
        im.save(OUT/(label+"-"+key+".png"))
    # Count newly near-white pixels in the actual field (exclude HUD and bottom UI).
    # This projection ignores the preexisting white character highlights/background.
    a,b=images["clean"],images["hitFrame"];w,h=a.size
    a=a.crop((int(w*.08),int(h*.075),int(w*.92),int(h*.44)))
    b=b.crop((int(w*.08),int(h*.075),int(w*.92),int(h*.44)))
    oldpix=list(a.getdata());newpix=list(b.getdata())
    info["newWhitePixels"]=sum(min(q)>=235 and min(p)<225 for p,q in zip(oldpix,newpix))
    info["meanAddedLuma"]=sum(max(0,(.2126*(q[0]-p[0])+.7152*(q[1]-p[1])+.0722*(q[2]-p[2]))) for p,q in zip(oldpix,newpix))/len(oldpix)
    print("PASS actual SWARM", label, json.dumps(info),flush=True);c.close();return info
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    try: a=run(b,True);n=run(b,False);s=run(b,False,True)
    finally:b.close()
for key in ("targets","foesBefore","foesAfter","scoreDelta","balls","active"):assert a[key]==n[key],(key,a,n)
assert a["newWhitePixels"]>0 and n["newWhitePixels"]<a["newWhitePixels"]*.8,(a,n)
assert n["meanAddedLuma"]<a["meanAddedLuma"],(a,n)
# Keep the original exact outcome and readability comparison above. With
# synergies genuinely enabled, the same 30 physical direct hits and 144 foes
# gain exactly two 25-point nonlethal splash hits at this clock instant;
# the extra damage is intentional and never duplicates direct hit flashes.
for key in ("targets","foesBefore","foesAfter","balls","active","hitFlashes"):assert s[key]==n[key],(key,s,n)
assert s["scoreDelta"]==n["scoreDelta"]+50,(s,n)
assert s["newWhitePixels"]<a["newWhitePixels"]*.8 and s["meanAddedLuma"]<a["meanAddedLuma"],(s,a)
(OUT/"report.json").write_text(json.dumps({"baseline":a,"v735":n,"skillSynergy":s},indent=2))
print("PASS identical isolated hit/score outcomes; real stacked synergies have exactly +50 secondary damage score and remain readable",flush=True)
