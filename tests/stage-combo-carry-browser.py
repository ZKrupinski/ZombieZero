"""Actual mobile Chromium four-mode clear, next-stage loading and checkpoint resume."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('stage-combo-proof');OUT.mkdir(exist_ok=True)
BASE='http://127.0.0.1:4188'
buttons={'campaign':'#start','mini':'#mini-horde','fortress':'#fortress-horde','endless':'#endless'}
def menu(page,first=False):
    if first:page.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    else:page.reload(wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    page.locator('#boot-start').click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=90000)
def ready(page,mode,wave):
    page.wait_for_function("""w=>wave===w&&((mode==='playing'||mode==='building')&&ZZScreenFX.phase()==='idle'||mode==='stageComic'&&campaignComicSession&&performance.now()>=campaignComicSession.readyAt)""",arg=wave,timeout=100000)
    if page.evaluate("mode==='stageComic'"):
        page.evaluate("campaignComicSession.panel.id='combo-proof-comic'")
        page.locator('#combo-proof-comic').click()
    if page.evaluate("mode==='building'"):
        page.locator('#fortress-ready').click(timeout=30000)
    page.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=90000)
def state(p):
    return p.evaluate("()=>({mode:runMode,wave,killCombo,killTimer,combo,display:comboDisplayTime,held:balls[0]?.held,alive:citizens.filter(q=>q.alive).length,tickets:ZZProgression.garage().tickets,chips:ZZProgression.chips(),xp:ZZProgression.garage().xp[0],score,lives})")
fixture={'version':1,'legacyUnlockedModes':['mini','fortress','endless'],'levels':{},'checkpoints':{}}
reports=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for m in buttons:
        ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
        ctx.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(fixture))+");")
        p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        menu(p,True);p.locator(buttons[m]).click(timeout=30000)
        first=51 if m=='endless' else 1
        ready(p,m,first)
        assert state(p)['killCombo']==0
        p.evaluate("""()=>{
           serve();Math.random=()=>.99;killCombo=3;killTimer=2.5;score=950;combo=0;citizens[0].alive=false;citizens[0].absent=20;
           foes=[foes[0]];foes[0].form=0;foes[0].boss=false;foes[0].hp=foes[0].max=1;
           if(runMode==='endless')ZZEndlessGrowth.offer(1,1,()=>0);
           damage(foes[0],1,true);
        }""")
        ck=p.evaluate("m=>ZZProgression.checkpoint(m)",m)
        assert ck['wave']==first+1 and ck['extras']['killStreak']=={'count':4,'remaining':6},ck
        assert ck['career']['clears']==1 and not ck['citizens'][0]['alive'],ck
        clear=state(p)
        if m=='endless':
            card=p.locator('#endless-growth-dialog');card.wait_for(timeout=90000)
            p.wait_for_timeout(1200);assert state(p)['killTimer']==6 and state(p)['killCombo']==4
            card.locator('[data-perk="attack"]').click()
        ready(p,m,first+1)
        p.wait_for_timeout(1300)
        carried=state(p)
        assert carried['killCombo']==4 and carried['killTimer']==6 and carried['held'] and carried['display']==0 and carried['combo']==0,carried
        assert carried['alive']==17 and carried['score']==ck['score'],carried
        for k in ['tickets','chips','xp']:assert carried[k]==clear[k],carried
        # Pause/reload at the persisted next-stage opening. Existing exactly-once
        # reward transaction must restore kill streak without replaying a kill.
        p.locator('#pause').click();p.wait_for_timeout(650)
        paused=state(p);assert paused['killTimer']==6 and paused['killCombo']==4,paused
        menu(p);p.locator(buttons[m]).click(timeout=30000)
        dlg=p.locator('#zz-checkpoint-dialog');dlg.wait_for(timeout=15000);dlg.locator('.checkpoint-primary').click()
        ready(p,m,first+1)
        restored=state(p);assert restored['killCombo']==4 and restored['killTimer']==6 and restored['alive']==17 and restored['held'],restored
        assert restored['score']==ck['score'] and p.evaluate("m=>ZZProgression.checkpoint(m).runKey",m)==ck['runKey']
        for k in ['tickets','chips','xp']:assert restored[k]==clear[k],restored
        assert not p.evaluate("([m,s])=>ZZProgression.grant('wave',s,10,0)",[m,1])
        p.evaluate("""()=>{serve();const test=foes[0];test.form=0;test.boss=false;test.hp=test.max=1;damage(test,1,true);drawKillCombo()}""")
        hit=state(p);assert hit['killCombo']==5 and hit['alive']==18 and hit['combo']==0,hit
        p.wait_for_function("document.getElementById('combo-number').textContent==='5'&&!document.getElementById('combo-overlay').hidden",timeout=5000)
        p.screenshot(path=str(OUT/(m+'-next-kill.png')))
        for k in ['tickets','chips','xp']:assert hit[k]==clear[k],hit
        p.evaluate("killTimer=.02;update(.03)");assert state(p)['killCombo']==0
        p.evaluate("killCombo=9;killTimer=6;lives=2;balls=[newBall(225,H+80,0,400,false)];update(.016)")
        missed=state(p);assert missed['killCombo']==0 and missed['killTimer']==0 and missed['held'],missed
        assert not errors,errors
        reports.append({'mode':m,'clear':clear,'carried':carried,'restored':restored,'nextKill':hit,'miss':missed});print('PASS stage combo carry',m,flush=True)
        ctx.close()
    b.close()
(OUT/'report.json').write_text(json.dumps(reports,indent=2))
