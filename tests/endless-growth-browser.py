"""Mobile actual game: use live ENDLESS entry, then exercise the real clear path."""
import os, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE=os.getenv('ZZ_TEST_URL','http://127.0.0.1:4195/')
OUT=Path(os.getenv('ZZ_TEST_OUTPUT','endless-growth-qa'))
OUT.mkdir(parents=True,exist_ok=True)
titles={'ko':'전투 강화','en':'ENDLESS UPGRADE','ja':'バトル強化'}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('ZZ_CHROMIUM_PATH') or None,args=['--disable-dev-shm-usage','--no-sandbox'])
    for lang,width,height in [('ko',390,844),('en',320,568),('ja',390,844)]:
        context=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block',locale=lang)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(BASE+'?lang='+lang,wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
        page.locator('#boot-start').click(timeout=90000)
        page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
        # Test-only profile unlock, then same action as a player.
        page.evaluate("()=>{window.ZZProgression.garage().best.fortress=3;endlessUI()}")
        page.locator('#endless').click(timeout=30000)
        page.wait_for_function("runMode==='endless'&&mode==='playing'&&wave===51&&!waitingForStart&&window.ZZScreenFX?.phase()==='idle'",timeout=120000)
        state=page.evaluate("()=>({count:fortress.getWallCount(),foes:foes.length,levels:ZZEndlessGrowth.snapshot().levels})")
        assert state['count']==0 and state['foes']==36 and sum(state['levels'].values())==0,state
        page.screenshot(path=str(OUT/f'{lang}-stage01-open.png'))
        # Set up a genuine final death, then drive the regular clear code path.
        page.evaluate("""()=>{serve();foes=[foes[0]];enemyDeath(foes[0],false);
          enemyDeaths[0].split=enemyDeaths[0].freeze+.9;foes=[];beginClear();
          window.testEndlessBefore={wave,score};}""")
        assert not page.locator('#endless-growth-dialog').is_visible(),'last death must remain unobscured'
        panel=page.locator('#endless-growth-dialog')
        panel.wait_for(state='visible',timeout=15000)
        assert panel.locator('h2').inner_text()==titles[lang]
        assert panel.locator('button').count()==3
        geometry=panel.evaluate("""d=>({
          open:d.open,rect:d.getBoundingClientRect().toJSON(),cw:d.clientWidth,sw:d.scrollWidth,ch:d.clientHeight,sh:d.scrollHeight,
          vw:document.documentElement.clientWidth,vh:document.documentElement.clientHeight,
          cards:[...d.querySelectorAll('button')].map(b=>({
            box:b.getBoundingClientRect().toJSON(),cw:b.clientWidth,sw:b.scrollWidth,
            image:getComputedStyle(b.querySelector('.eg-icon')).backgroundImage,
            title:getComputedStyle(b.querySelector('strong')).fontSize
          }))})""")
        assert geometry['open'] and geometry['sw']<=geometry['cw']+1 and geometry['sh']<=geometry['ch']+1,geometry
        assert geometry['rect']['width']<=geometry['vw'] and geometry['rect']['height']<=geometry['vh'],geometry
        assert all(x['sw']<=x['cw']+1 and x['image']!='none' and float(x['title'][:-2])>=14 for x in geometry['cards']),geometry
        before=page.evaluate("()=>({wave,score,clock,survival:endlessSurvival,load:!!nextStageLoad,growth:ZZEndlessGrowth.snapshot()})")
        time.sleep(.8)
        after=page.evaluate("()=>({wave,score,clock,survival:endlessSurvival,load:!!nextStageLoad,growth:ZZEndlessGrowth.snapshot()})")
        assert before==after and before['wave']==51 and not before['load'] and sum(before['growth']['levels'].values())==0,before
        page.screenshot(path=str(OUT/f'{lang}-growth-cards.png'))
        card=panel.locator('button').first
        chosen=card.get_attribute('data-perk')
        card.tap()
        page.wait_for_function("mode==='playing'&&wave===52&&!waitingForStart&&window.ZZScreenFX?.phase()==='idle'",timeout=120000)
        played=page.evaluate("""()=>({wave,score,count:fortress.getWallCount(),held:balls[0]?.held,
           levels:ZZEndlessGrowth.snapshot().levels,last:ZZEndlessGrowth.snapshot().lastChoiceWave,delta:score-window.testEndlessBefore.score})""")
        assert played['count']==0 and played['held'] and played['last']==1 and played['levels'][chosen]==1 and sum(played['levels'].values())==1 and played['delta']==500,played
        assert not panel.is_visible()
        # Actual earned-rank badge, separate from temporary skills.
        badge=page.locator('#endless-rank-hud')
        assert badge.is_visible()
        badge_box=badge.evaluate("b=>{const a=b.getBoundingClientRect(),s=document.querySelector('.stage').getBoundingClientRect();return {top:(a.top-s.top)/s.height,bottom:(a.bottom-s.top)/s.height,left:(a.left-s.left)/s.width}}")
        assert badge_box['top']>=.045 and badge_box['bottom']<=.105 and badge_box['left']<.05,badge_box
        page.screenshot(path=str(OUT/f'{lang}-rank-badge.png'))
        badge.tap()
        detail=page.locator('#endless-rank-detail');assert detail.is_visible()
        page.screenshot(path=str(OUT/f'{lang}-rank-details.png'))
        detail.locator('.eg-reload').tap()
        assert not detail.is_visible()
        # Real menu return/new run carries persistent ranks, not old pending offer.
        page.evaluate("()=>{pause();backToSelection(true)}")
        page.wait_for_function("mode==='menu'&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
        assert page.evaluate("()=>Object.values(ZZEndlessGrowth.snapshot().levels).reduce((a,b)=>a+b,0)===1")
        page.locator('#endless').click(timeout=30000)
        # Checkpoints deliberately require an explicit fresh-run decision now.
        checkpoint=page.locator('#zz-checkpoint-dialog')
        checkpoint.wait_for(timeout=15000)
        expected={'ko':'새 게임','en':'NEW GAME','ja':'ニューゲーム'}
        assert checkpoint.locator('button').nth(1).inner_text()==expected[lang]
        checkpoint.locator('button').nth(1).click()
        page.wait_for_function("runMode==='endless'&&mode==='playing'&&wave===51&&!waitingForStart&&window.ZZScreenFX?.phase()==='idle'",timeout=120000)
        assert page.evaluate("()=>fortress.getWallCount()===0&&Object.values(ZZEndlessGrowth.snapshot().levels).reduce((a,b)=>a+b,0)===1")
        assert not errors,errors
        print('PASS',lang,width,height,chosen,geometry,played,flush=True)
        context.close()
    browser.close()
