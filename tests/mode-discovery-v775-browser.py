"""Real game stage-clear flow, popup confirmation and persistent NEW badge."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=os.getenv('ZZ_TEST_URL','http://127.0.0.1:4187')
OUT=Path(os.getenv('ZZ_TEST_OUTPUT','/tmp/zz-mode-discovery-v775'));OUT.mkdir(parents=True,exist_ok=True)
def menu(page,first=False):
    if first: page.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    else: page.reload(wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    page.locator('#boot-start').click(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
def playing(page):
    page.wait_for_function("mode==='playing'||mode==='building'||(mode==='stageComic'&&campaignComicSession&&performance.now()>=campaignComicSession.readyAt)",timeout=90000)
    if page.evaluate("mode==='stageComic'"):
        page.evaluate("campaignComicSession.panel.id='test-comic'")
        page.locator('#test-comic').click()
    page.wait_for_function("['playing','building'].includes(mode)&&ZZScreenFX.phase()==='idle'",timeout=30000)
def popup(page,name):
    d=page.locator('#mode-unlock-dialog')
    page.wait_for_function("()=>{let d=document.getElementById('mode-unlock-dialog');return d?.open&&!d.dataset.atomicPending&&d.querySelector('img')?.naturalWidth>0}",timeout=30000)
    assert d.locator('h2').inner_text()==name
    before=page.evaluate("[runMode,wave,score,lives]")
    page.wait_for_timeout(450)
    assert page.evaluate("[runMode,wave,score,lives]")==before
    assert d.locator('button').is_visible()
    d.screenshot(path=str(OUT/f'{name}-notice.png'))
    return d
def badge(page,button):
    b=page.locator(button)
    assert b.get_attribute('data-mode-new')=='true'
    badge=b.locator('.zz-mode-new-badge')
    assert badge.is_visible()
    g=badge.evaluate("""e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return {animation:s.animationName,fit:r.x>=p.x-1&&r.y>=p.y-1&&r.right<=p.right+1&&r.bottom<=p.bottom+1,w:r.width,bg:s.backgroundImage}}""")
    assert g['animation']=='zz-new-mode-pulse' and g['fit'] and g['w']>20 and 'mode-new-v775.svg' in g['bg'],g
    b.screenshot(path=str(OUT/f'{button[1:]}-new.png'))
    print('PASS badge',button,g,flush=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--no-sandbox'])
    ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko')
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
    menu(page,True)
    for m,button,newId,newButton,label in [('campaign','#start','mini','#mini-horde','SWARM'),('mini','#mini-horde','fortress','#fortress-horde','DEFENSE'),('fortress','#fortress-horde','endless','#endless','ENDLESS'),('endless','#endless','soccer','#soccer-entry','SOCCER')]:
        assert page.locator(newButton).is_disabled()
        page.locator(button).click(timeout=30000);playing(page)
        if m!='campaign': assert not page.evaluate("id=>ZZProgression.modeNew(id)",m)
        # Seed only the proven first 2 awards and enter stage 3 in the actual
        # run; use the real completion routine and real animation/loading path.
        page.evaluate("""m=>{ZZProgression.grant('wave',1,10,selectedHero);ZZProgression.grant('wave',2,10,selectedHero);wave=m==='endless'?53:3;mode='playing';foes=[];beginClear()}""",m)
        d=popup(page,label)
        assert page.evaluate("id=>ZZProgression.modeNew(id)",newId)
        coins=page.evaluate("ZZProgression.garage().tickets")
        if m=='campaign':
            # Interrupt the process after grant but before confirming the modal.
            menu(page);badge(page,newButton)
            page.locator(button).click();page.locator('#zz-checkpoint-dialog .checkpoint-primary').click()
            d=popup(page,label)
        d.locator('button').click()
        if m=='endless':
            c=page.locator('#endless-growth-dialog');c.wait_for(timeout=90000);c.locator('.eg-card').first.click()
        playing(page)
        assert page.evaluate("m=>runMode===m&&wave===(m==='endless'?54:4)",m)
        assert page.evaluate("ZZProgression.garage().tickets")==coins
        assert not page.evaluate("m=>ZZProgression.pendingModeUnlock(m)",m)
        page.locator('#pause').click();page.locator('#pause-main-menu').click()
        page.wait_for_function("mode==='menu'&&ZZScreenFX.phase()==='idle'",timeout=30000)
        badge(page,newButton)
        print('PASS mode',m,'confirmed within original run',flush=True)
        if m=='endless':
            menu(page);badge(page,newButton)
            page.locator(newButton).click()
            page.wait_for_function("!!document.getElementById('zz-soccer-host')",timeout=30000)
            assert not page.evaluate("ZZProgression.modeNew('soccer')")
    assert not errors,errors
    browser.close()
