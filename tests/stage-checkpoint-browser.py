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

def legacy_charge(page, mode, charge):
    # Simulate a real pre-v773 saved checkpoint, only in disposable test storage.
    page.evaluate("""([id,charge])=>{const key='zz-growth-v1',s=JSON.parse(localStorage.getItem(key));
      if(!s.checkpoints[id])throw Error('Missing old checkpoint');
      s.checkpoints[id].extras.rally={version:1,charge};localStorage.setItem(key,JSON.stringify(s));
    }""", [mode,charge])

def no_old_charge(page, mode):
    assert page.evaluate("id=>typeof ZZRallyUltimate==='undefined'&&ZZProgression.checkpoint(id)?.extras?.rally===undefined",mode)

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
    assert 'rally' not in snapshot['extras'] and snapshot['wave']==2 and snapshot['score']==1450 and snapshot['lives']==2
    coins=page.evaluate("ZZProgression.garage().tickets")
    # Interrupt after award, simulating a v772 legacy charge in the saved boundary.
    legacy_charge(page,'campaign',76)
    menu(page,False)
    no_old_charge(page,'campaign')
    page.locator('#start').click(timeout=30000)
    d=page.locator('#zz-checkpoint-dialog')
    d.wait_for(timeout=15000)
    assert 'STAGE 02' in d.locator('.checkpoint-data').inner_text()
    assert '1450' in d.locator('.checkpoint-data').inner_text()
    assert '17/18' in d.locator('.checkpoint-data').inner_text()
    assert 'STAGE 02\n1450' in d.locator('.checkpoint-data').inner_text(), 'intentional metadata rows, no split Korean citizen label'
    geometry=d.evaluate("""d=>{let r=d.getBoundingClientRect();return{fit:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,scroll:d.scrollHeight>d.clientHeight+1,buttons:[...d.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height)}}""")
    assert geometry['fit'] and not geometry['scroll'] and all(h>=34 for h in geometry['buttons']),geometry
    d.screenshot(path=str(OUT/'continue-mobile.png'))
    d.locator('.checkpoint-primary').click()
    can_play(page)
    assert page.evaluate("wave===2&&score===1450&&lives===2&&!citizens[0].alive&&ZZProgression.checkpoint('campaign').runKey")==snapshot['runKey']
    no_old_charge(page,'campaign')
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
    assert 'rally' not in growth['extras'] and growth['pendingGrowth']==1 and growth['extras']['growth']['pending']['ids']==['attack','guard','speed']
    economy=page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")
    # Reload a v772 legacy charge with the growth card still unresolved.
    legacy_charge(page,'endless',92)
    menu(page,False)
    no_old_charge(page,'endless')
    page.locator('#endless').click(timeout=30000);d.wait_for(timeout=15000);d.locator('.checkpoint-primary').click()
    card=page.locator('#endless-growth-dialog')
    card.wait_for(timeout=90000)
    assert card.locator('.eg-card').evaluate_all("nodes=>nodes.map(n=>n.dataset.perk)")==['attack','guard','speed']
    card.screenshot(path=str(OUT/'endless-pending-choice-mobile.png'))
    card.locator('[data-perk="attack"]').click()
    can_play(page)
    assert page.evaluate("wave===52&&score===730&&lives===2&&ZZEndlessGrowth.level('attack')===1&&ZZFortress.getWallCount()===0")
    no_old_charge(page,'endless')
    assert page.evaluate("ZZProgression.checkpoint('endless').pendingGrowth")==0
    assert page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")==economy
    # A second reload preserves the chosen perk and never reopens that card.
    menu(page,False)
    page.locator('#endless').click(timeout=30000);d.wait_for(timeout=15000);d.locator('.checkpoint-primary').click()
    can_play(page)
    assert not card.count()
    no_old_charge(page,'endless')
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
    assert 'rally' not in defense['extras'] and defense['wave']==2 and defense['extras']['fortress']['stock']==23 and len(defense['extras']['fortress']['walls'])==1
    economy=page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")
    legacy_charge(page,'fortress',100)
    menu(page,False)
    no_old_charge(page,'fortress')
    page.locator('#fortress-horde').click(timeout=30000);d.wait_for(timeout=15000);d.locator('.checkpoint-primary').click()
    page.wait_for_function("mode==='building'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    no_old_charge(page,'fortress')
    assert page.evaluate("wave===2&&ZZFortress.getWallCount()===1&&ZZFortress.getStock()===23")
    assert page.evaluate("[ZZProgression.garage().tickets,ZZProgression.garage().xp[0],ZZProgression.chips()]")==economy
    assert not page.evaluate("ZZProgression.grant('wave',1,10,0)")
    page.screenshot(path=str(OUT/'defense-resumed-mobile.png'))
    assert not errors,errors
    print('PASS actual mobile Defense build, deploy, stage clear and next-stage stock/structures restore exactly once',flush=True)

    # Real narrow viewport and all three selectable languages. Only the
    # checkpoint modal is opened; no saved campaign or other mode is replaced.
    narrow=browser.new_context(viewport={'width':320,'height':640},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko',storage_state=ctx.storage_state())
    np=narrow.new_page();narrow_errors=[]
    np.on('pageerror',lambda e:narrow_errors.append(str(e)))
    menu(np,True)
    for lang,heading,citizen in [('ko','이어하기','시민'),('en','CONTINUE RUN','CITIZENS'),('ja','コンティニュー','市民')]:
        np.evaluate("lang=>ZZLocale.setChoice(lang)",lang)
        np.locator('#start').click(timeout=30000)
        dialog=np.locator('#zz-checkpoint-dialog')
        dialog.wait_for(timeout=15000)
        assert dialog.locator('h2').inner_text()==heading
        data=dialog.locator('.checkpoint-data')
        assert 'STAGE 02\n1450' in data.inner_text() and citizen+' 17/18' in data.inner_text()
        geometry=dialog.evaluate("""d=>{
          const data=d.querySelector('.checkpoint-data'),note=d.querySelector('.checkpoint-note'),r=d.getBoundingClientRect(),b=data.getBoundingClientRect(),range=document.createRange();
          range.selectNodeContents(data);
          const rects=[...range.getClientRects()].filter(q=>q.width>1);
          const rows=new Set(rects.map(q=>Math.round(q.top)));
          return {inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,scroll:d.scrollHeight>d.clientHeight+1,rows:rows.size,
           textInside:rects.every(q=>q.left>=b.left-.5&&q.right<=b.right+.5),wordBreak:getComputedStyle(data).wordBreak,noteWordBreak:getComputedStyle(note).wordBreak,
           buttons:[...d.querySelectorAll('button')].map(button=>button.getBoundingClientRect().height)};
        }""")
        assert geometry['inside'] and not geometry['scroll'] and geometry['rows']==2 and geometry['textInside'],(lang,geometry)
        assert geometry['wordBreak']=='keep-all' and geometry['noteWordBreak']=='keep-all' and all(x>=34 for x in geometry['buttons']),(lang,geometry)
        dialog.screenshot(path=str(OUT/f'continue-narrow-{lang}.png'))
        dialog.locator('button').nth(2).click()
        assert not dialog.count()
        print('PASS 320px localized checkpoint',lang,geometry,flush=True)
    assert not narrow_errors,narrow_errors
    browser.close()
