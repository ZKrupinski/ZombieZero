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
