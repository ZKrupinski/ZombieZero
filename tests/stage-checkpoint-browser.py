"""Real mobile Chromium entry/clear interruption/save-and-resume proof."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=os.getenv("ZZ_TEST_URL","http://127.0.0.1:4187")
OUT=Path(os.getenv("ZZ_TEST_OUTPUT","/tmp/zz-stage-checkpoint"))
OUT.mkdir(parents=True,exist_ok=True)

def menu(page,navigate):
    if navigate: page.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    else: page.reload(wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    page.locator('#boot-start').click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)

def can_play(page):
    page.wait_for_function("mode==='playing'||(mode==='stageComic'&&campaignComicSession&&performance.now()>=campaignComicSession.readyAt)",timeout=90000)
    if page.evaluate("mode==='stageComic'"):
        page.evaluate("campaignComicSession.panel.id='test-comic'")
        page.locator('#test-comic').click()
    page.wait_for_function("mode==='playing'&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko')
    page=ctx.new_page(); errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    menu(page,True)
    page.locator('#start').click(timeout=90000)
    can_play(page)
    assert page.evaluate("ZZProgression.checkpoint('campaign')?.wave")==1
    page.evaluate("score=950;lives=2;citizens[0].alive=false;citizens[0].absent=17;foes=[];beginClear()")
    snapshot=page.evaluate("ZZProgression.checkpoint('campaign')")
    assert snapshot['wave']==2 and snapshot['score']==1450 and snapshot['lives']==2
    coins=page.evaluate("ZZProgression.garage().tickets")
    # Interrupt after award but before any next-stage asset/transition.
    menu(page,False)
    page.locator('#start').click(timeout=30000)
    d=page.locator('#zz-checkpoint-dialog')
    d.wait_for(timeout=15000)
    assert 'STAGE 02' in d.locator('.checkpoint-data').inner_text()
    assert '1450' in d.locator('.checkpoint-data').inner_text()
    assert '17/18' in d.locator('.checkpoint-data').inner_text()
    geometry=d.evaluate("""d=>{let r=d.getBoundingClientRect();return{fit:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,scroll:d.scrollHeight>d.clientHeight+1,buttons:[...d.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)}}""")
    assert geometry['fit'] and not geometry['scroll'] and all(h>=34 for h in geometry['buttons']),geometry
    d.screenshot(path=str(OUT/'continue-mobile.png'))
    d.locator('.checkpoint-primary').click()
    can_play(page)
    assert page.evaluate("wave===2&&score===1450&&lives===2&&!citizens[0].alive&&ZZProgression.checkpoint('campaign').runKey")==snapshot['runKey']
    assert page.evaluate("ZZProgression.garage().tickets")==coins
    assert not page.evaluate("ZZProgression.grant('wave',1,10,selectedHero)")
    page.locator('#pause').click()
    exit=page.locator('#pause-main-menu')
    assert '저장' in exit.inner_text()
    page.locator('#overlay').screenshot(path=str(OUT/'pause-save-mobile.png'))
    exit.click()
    page.wait_for_function("mode==='menu'&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
    assert page.evaluate("ZZProgression.records('campaign').length")==0
    page.locator('#start').click()
    d.wait_for(timeout=15000)
    d.locator('button').nth(2).click()
    assert not d.count(),'cancel leaves checkpoint intact'
    assert page.evaluate("ZZProgression.checkpoint('campaign').runKey")==snapshot['runKey']
    assert not errors,errors
    print('PASS actual 390×844 mobile title, mode selection, stage-clear interruption, reload, continue dialog dimensions, restored hero/citizens/hearts/score, duplicate reward and pause save/cancel',geometry,flush=True)

    # Unlock modes in this disposable test profile without touching any live saves.
    page.evaluate("ZZProgression.startRun('fortress');ZZProgression.grant('wave',3,10,0);ZZProgression.finishRun(0,0,'ace');endlessUI()")
    page.locator('#endless').click(timeout=30000)
    can_play(page)
    assert page.evaluate("ZZProgression.checkpoint('endless')?.wave")==51
    page.evaluate("ZZEndlessGrowth.offer(1,1,()=>0);lives=2;score=230;foes=[];beginClear()")
    growth=page.evaluate("ZZProgression.checkpoint('endless')")
    assert growth['pendingGrowth']==1 and growth['extras']['growth']['pending']['ids']==['attack','guard','speed']
    economy=page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")
    # Reload at the awarded-clear boundary, with the card still unresolved.
    menu(page,False)
    page.locator('#endless').click(timeout=30000);d.wait_for(timeout=15000);d.locator('.checkpoint-primary').click()
    card=page.locator('#endless-growth-dialog')
    card.wait_for(timeout=90000)
    assert card.locator('.eg-card').evaluate_all("nodes=>nodes.map(n=>n.dataset.perk)")==['attack','guard','speed']
    card.screenshot(path=str(OUT/'endless-pending-choice-mobile.png'))
    card.locator('[data-perk="attack"]').click()
    can_play(page)
    assert page.evaluate("wave===52&&score===730&&lives===2&&ZZEndlessGrowth.level('attack')===1&&ZZFortress.getWallCount()===0")
    assert page.evaluate("ZZProgression.checkpoint('endless').pendingGrowth")==0
    assert page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")==economy
    # A second reload preserves the chosen perk and never reopens that card.
    menu(page,False)
    page.locator('#endless').click(timeout=30000);d.wait_for(timeout=15000);d.locator('.checkpoint-primary').click()
    can_play(page)
    assert not card.count()
    assert page.evaluate("wave===52&&ZZEndlessGrowth.level('attack')===1&&ZZProgression.checkpoint('endless').runKey")==growth['runKey']
    assert page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")==economy
    assert not page.evaluate("ZZProgression.grant('wave',1,10,0)")
    print('PASS actual mobile Endless unresolved+selected card reload, exact choice IDs/rank and unchanged economy',flush=True)
    # Switch via the actual save-exit action, unlock Defense, and place a wall.
    page.locator('#pause').click();page.locator('#pause-main-menu').click()
    page.wait_for_function("mode==='menu'&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
    page.evaluate("ZZProgression.startRun('mini');ZZProgression.grant('wave',3,10,0);ZZProgression.finishRun(0,0,'ace');endlessUI()")
    page.locator('#fortress-horde').click(timeout=30000)
    page.wait_for_function("mode==='building'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    canvas=page.locator('#game')
    box=canvas.bounding_box()
    canvas.click(position={'x':box['width']*200/450,'y':box['height']*350/710},timeout=15000)
    assert page.evaluate("ZZFortress.getWallCount()===1&&ZZFortress.getStock()===15")
    page.locator('#fortress-ready').click(timeout=15000)
    page.wait_for_function("mode==='playing'",timeout=30000)
    assert page.evaluate("ZZProgression.checkpoint('fortress').extras.fortress.stock")==15
    page.evaluate("score=600;foes=[];beginClear()")
    defense=page.evaluate("ZZProgression.checkpoint('fortress')")
    assert defense['wave']==2 and defense['extras']['fortress']['stock']==23 and len(defense['extras']['fortress']['walls'])==1
    economy=page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")
    menu(page,False)
    page.locator('#fortress-horde').click(timeout=30000);d.wait_for(timeout=15000);d.locator('.checkpoint-primary').click()
    page.wait_for_function("mode==='building'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    assert page.evaluate("wave===2&&ZZFortress.getWallCount()===1&&ZZFortress.getStock()===23")
    assert page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")==economy
    assert not page.evaluate("ZZProgression.grant('wave',1,10,0)")
    page.screenshot(path=str(OUT/'defense-resumed-mobile.png'))
    assert not errors,errors
    print('PASS actual mobile Defense build, deploy, stage clear and next-stage stock/structures restore exactly once',flush=True)
    browser.close()
