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
        if m=='campaign':
            # Actual production HUD, not a fake isolated banner. The same
            # recordKill entry point is used for every milestone. Freeze the
            # stage clock only for visual measurement; restore state afterwards.
            # Playwright cannot resize a fullscreen browser window. Leave fullscreen
            # explicitly before testing the responsive HUD in this same live stage.
            p.evaluate("async()=>{if(document.fullscreenElement)await document.exitFullscreen()}")
            p.wait_for_function("!document.fullscreenElement",timeout=10000)
            cdp=ctx.new_cdp_session(p)
            window_id=cdp.send('Browser.getWindowForTarget')['windowId']
            cdp.send('Browser.setWindowBounds',{'windowId':window_id,'bounds':{'windowState':'normal'}})
            p.emulate_media(reduced_motion='reduce')
            p.evaluate("""()=>{window.__comboProofState={mode,killCombo,killTimer,comboDisplayTime,comboPop,comboCelebratedTier};mode='paused'}""")
            tiers=p.evaluate("COMBO_STEPS.map(({min,word})=>[min,word])")
            assert len(tiers)==40 and tiers[5]==[30,'LEGENDARY!'] and tiers[-1]==[5000,'BEYOND!'],tiers
            high=[]
            for w,h in ((320,568),(390,844),(675,1065)):
                p.set_viewport_size({'width':w,'height':h})
                p.evaluate("async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}")
                results=p.evaluate("""(tiers)=>{
                  let rows=[];let el=$('combo-overlay'),em=el.querySelector('.zz-combo-emblem'),word=$('combo-praise'),num=$('combo-number'),score=el.querySelector('.zz-combo-score');
                  const fits=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
                  for(const [idx,[threshold,label]] of tiers.entries()){
                    killTimer=6;killCombo=threshold-1;recordKill();drawKillCombo();
                    const box=em.getBoundingClientRect(),wr=word.getBoundingClientRect(),sr=score.getBoundingClientRect();
                    rows.push({idx,count:num.textContent,label:word.textContent,tier:el.dataset.tier,color:getComputedStyle(el).getPropertyValue('--combo-core').trim(),visible:!el.hidden,fit:fits(wr,box)&&fits(sr,box)&&word.scrollWidth<=word.clientWidth+1,font:parseFloat(getComputedStyle(word).fontSize),burst:el.classList.contains('zz-combo-tier-rise')});
                  }
                  // Even very long carried counts retain every digit.
                  killCombo=100000;killTimer=6;comboDisplayTime=1.45;drawKillCombo();
                  const huge={count:num.textContent,fit:fits(score.getBoundingClientRect(),em.getBoundingClientRect())};
                  return {rows,huge};
                }""",tiers)
                assert all(r['visible'] and r['fit'] and r['label']==tiers[r['idx']][1] and r['count']==str(tiers[r['idx']][0]) and r['tier']==str(r['idx']) for r in results['rows']),[r for r in results['rows'] if not r['fit']]
                assert len({r['label'] for r in results['rows']})==40
                assert len({r['color'] for r in results['rows'][6:]})>=30
                assert results['huge']=={'count':'100000','fit':True},results['huge']
                assert all(r['font']==results['rows'][5]['font'] for r in results['rows'][6:]),results
                high.append({'viewport':[w,h],**results})
            p.set_viewport_size({'width':390,'height':844})
            p.evaluate("async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}")
            for threshold in [30,35,50,100,200,500,1000,5000]:
                p.evaluate("(n)=>{killCombo=n;killTimer=6;comboDisplayTime=1.45;drawKillCombo()}",threshold)
                p.screenshot(path=str(OUT/f'prestige-{threshold:04}.png'))
            p.evaluate("""()=>{killTimer=0;killCombo=0;drawKillCombo();killCombo=34;killTimer=6;recordKill();drawKillCombo();
                if(!$('combo-overlay').classList.contains('zz-combo-tier-rise'))throw Error('new tier did not pulse');
                comboDisplayTime=0;drawKillCombo();recordKill();drawKillCombo();
                if($('combo-overlay').classList.contains('zz-combo-tier-rise'))throw Error('same tier replayed milestone pulse');
                ({mode,killCombo,killTimer,comboDisplayTime,comboPop,comboCelebratedTier}=window.__comboProofState);
                delete window.__comboProofState;drawKillCombo()}""")
            p.emulate_media(reduced_motion='no-preference')
            (OUT/'prestige-layout.json').write_text(json.dumps(high,indent=2))
            print('PASS 40 prestige tiers × 3 actual responsive HUD sizes, 6-digit count and one-shot milestone',flush=True)
        p.evaluate("killTimer=.02;update(.03)");assert state(p)['killCombo']==0
        p.evaluate("killCombo=9;killTimer=6;lives=2;balls=[newBall(225,H+80,0,400,false)];update(.016)")
        missed=state(p);assert missed['killCombo']==0 and missed['killTimer']==0 and missed['held'],missed
        assert not errors,errors
        reports.append({'mode':m,'clear':clear,'carried':carried,'restored':restored,'nextKill':hit,'miss':missed});print('PASS stage combo carry',m,flush=True)
        ctx.close()
    b.close()
(OUT/'report.json').write_text(json.dumps(reports,indent=2))
