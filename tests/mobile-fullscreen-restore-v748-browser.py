"""Trusted touch on real game screen restores native fullscreen, including Soccer iframe."""
import functools, http.server, threading, json
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}/?lang=en'
FIXTURE={"version":1,"legacyUnlockedModes":[],"garage":{"mechanic":False,"badges":0,"levels":{},"loads":[],"xp":[],"best":{"campaign":3,"mini":3,"fortress":3,"endless":3}}}
def full(page):
    page.wait_for_function("document.fullscreenElement===document.documentElement",timeout=15000)
def exit_full(page):
    page.evaluate("async()=>{if(document.fullscreenElement)await document.exitFullscreen()}")
    page.wait_for_function("!document.fullscreenElement",timeout=15000)
def boot(page):
    page.goto(BASE,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&ZZScreenFX.phase()==='idle'",timeout=90000)
    page.locator('#boot-start').tap(timeout=90000)
    page.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=90000)
    full(page)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2.625,service_workers='block',locale='en-US')
    ctx.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+")")
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    boot(page)
    exit_full(page)
    page.locator('#heroes [data-reel-offset="0"]').tap();full(page)
    assert page.evaluate("HEROES[selectedHero].id")=='ace'
    exit_full(page)
    page.locator('#start').tap(timeout=30000);full(page)
    page.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    page.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    page.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    page.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    exit_full(page)
    # Real tap on the playfield, not a fullscreen-specific button.
    page.locator('#game').tap();full(page)
    assert page.evaluate("runMode==='campaign'&&wave===1")
    exit_full(page)
    # A genuine dialog button gesture also keeps the user's action intact.
    page.locator('#options-toggle').tap();full(page)
    assert page.locator('#options-dialog').evaluate('n=>n.open')
    page.locator('#options-close').tap()
    assert not errors,errors
    print('PASS mobile main trusted touches restore fullscreen: hero, start, game and options',flush=True)
    # Separate disposable match: do not require a gameplay pause menu after a
    # native fullscreen/Options focus transition merely to enter Soccer.
    page.close()
    page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    boot(page)
    # Enter Soccer from the real mode button and ensure child controls restore
    # the existing parent document, without changing match/frame identity.
    page.locator('#soccer-entry').tap(timeout=30000)
    frame=page.frame_locator('#zz-soccer-host iframe')
    frame.locator('#field').wait_for(state='visible',timeout=120000)
    page.wait_for_function("document.querySelector('#zz-soccer-host iframe')?.contentWindow",timeout=30000)
    page.evaluate("window.__originalSoccerFrame=document.querySelector('#zz-soccer-host iframe')")
    full(page);exit_full(page)
    frame.locator('#field').tap();full(page)
    assert page.evaluate("window.__originalSoccerFrame===document.querySelector('#zz-soccer-host iframe')")
    print('PASS repeated trusted mobile gestures: hero, options, start, gameplay, hosted Soccer; iframe preserved',flush=True)
    assert not errors,errors
    ctx.close();browser.close()
