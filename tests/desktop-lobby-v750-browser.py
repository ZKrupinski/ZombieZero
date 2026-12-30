"""PC lobby proportional rendering and explicit-only fullscreen, actual Chromium."""
import functools,http.server,threading,json
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}/?lang=en'
def ready(p):
    p.wait_for_function("document.getElementById('boot-screen').hidden&&ZZScreenFX.phase()==='idle'",timeout=120000)
def measure(p):
    return p.evaluate("""()=>{const stage=document.querySelector('.stage').getBoundingClientRect(),o=document.querySelector('#overlay'),scale=stage.width/450;
    const rect=(q)=>{const r=document.querySelector(q).getBoundingClientRect();return [(r.x-stage.x)/scale,(r.y-stage.y)/scale,r.width/scale,r.height/scale]};
    const font=(q,pseudo=null)=>parseFloat(getComputedStyle(document.querySelector(q),pseudo).fontSize)*parseFloat(getComputedStyle(o).zoom||'1')/scale;
    const focus='.hero-reel-proxy[data-reel-focus=true]';
    return {scale,overlay:rect('#overlay'),card:rect(focus),stat:rect(focus+' .hero-mini-stat'),label:font(focus+' .hero-mini-label'),value:font(focus+' .hero-mini-value'),mode:font('#endless','::after'),dock:font('#main-dock>button'),modeRect:rect('#endless'),dockRect:rect('#main-dock')};}""")
def close(a,b,tolerance=3):
    assert abs(a-b)<=tolerance,(a,b)
def compare(a,b):
    for k in ('overlay','card','stat','modeRect','dockRect'):
        for x,y in zip(a[k],b[k]): close(x,y)
    for k in ('label','value','mode','dock'): close(a[k],b[k],.7)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=browser.new_context(viewport={'width':450,'height':710},screen={'width':2560,'height':1440},service_workers='block',locale='en-US')
    # Capture actual popup feature request, then open the real game in that same browser.
    ctx.add_init_script("""(()=>{Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});const native=window.open;window.open=function(url,name,features){window.__popupFeatures=features;return native.call(window,url,name,features)}})()""")
    page=ctx.new_page();page.goto(BASE,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&ZZScreenFX.phase()==='idle'",timeout=90000)
    with page.expect_popup(timeout=30000) as popup:
        page.locator('#boot-start').click()
    game=popup.value
    assert 'width=675,height=1065' in page.evaluate('window.__popupFeatures'),page.evaluate('window.__popupFeatures')
    ready(game)
    game.set_viewport_size({'width':450,'height':710});game.wait_for_timeout(450)
    assert not game.evaluate('!!document.fullscreenElement')
    a=measure(game);close(a['scale'],1,.02)
    game.set_viewport_size({'width':675,'height':1065});game.wait_for_timeout(450)
    assert not game.evaluate('!!document.fullscreenElement')
    b=measure(game);close(b['scale'],1.5,.02);compare(a,b)
    game.set_viewport_size({'width':900,'height':1420});game.wait_for_timeout(450)
    # Explicit option only. Headless fullscreen supports a user-activated request.
    game.locator('#options-toggle').click()
    game.locator('#fullscreen').click()
    game.wait_for_function('!!document.fullscreenElement',timeout=15000)
    game.locator('#options-close').click();game.wait_for_timeout(450)
    c=measure(game);compare(a,c)
    print(json.dumps({'original':a,'window150':b,'fullscreen':c}),flush=True)
    game.evaluate('async()=>{await document.exitFullscreen()}')
    game.wait_for_function('!document.fullscreenElement',timeout=15000)
    game.locator('#heroes [data-reel-offset="0"]').click()
    assert not game.evaluate('!!document.fullscreenElement')
    game.locator('#start').click(timeout=30000)
    game.wait_for_function("mode==='stageComic'||mode==='playing'",timeout=120000)
    assert not game.evaluate('!!document.fullscreenElement'), 'PC game start forced fullscreen'
    print('PASS actual desktop popup size, proportional menu, explicit fullscreen, windowed game start with touch-enabled desktop',flush=True)
    ctx.close();browser.close()
