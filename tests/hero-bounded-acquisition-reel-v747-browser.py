"""Actual menu entry, finite carousel mouse/touch/keyboard and game readiness."""
import functools
import http.server
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}/?lang=ko'
OUT=Path('bounded-reel-proof');OUT.mkdir(exist_ok=True)
ORDER=['ace','liam','ruby','scarlet']
ID={'ace':0,'ruby':1,'liam':2,'scarlet':4}

def entry(page,touch):
    # On desktop the actual title click opens the dedicated game window.
    # Subsequent reloads of that window auto-enter via zzGameWindow=1.
    desktop_game=not touch and 'zzGameWindow=1' in page.url
    page.goto(BASE+('&zzGameWindow=1' if desktop_game else ''),wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    if touch:
        page.locator('#boot-start').click(timeout=90000)
    elif not desktop_game:
        with page.expect_popup(timeout=30000) as popup:
            page.locator('#boot-start').click(timeout=90000)
        page=popup.value
        page.wait_for_function("new URL(location.href).searchParams.get('zzGameWindow')==='1'&&!document.documentElement.classList.contains('zz-launching')",timeout=90000)
    try:
        page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'&&document.querySelector('#overlay')?.dataset.screen==='selection'",timeout=90000)
    except Exception:
        print('Entry state',page.url,page.evaluate("()=>({boot:document.getElementById('boot-screen')?.hidden,phase:window.ZZScreenFX?.phase(),screen:document.querySelector('#overlay')?.dataset.screen,status:document.getElementById('boot-load-status')?.textContent})"),flush=True)
        raise
    return page

def info(page):
    return page.evaluate("""()=>({
        selected:HEROES[selectedHero].id,
        ids:[...document.querySelectorAll('#heroes .hero-reel-proxy:not([hidden])')].map(x=>HEROES[Number(x.dataset.reelHero)].id),
        center:document.querySelector('#heroes [data-reel-offset="0"]').dataset.reelHero,
        arrow:[...document.querySelectorAll('#heroes .reel-arrow')].map(x=>({hidden:x.hidden,disabled:x.disabled})),
        focus:document.querySelector('#heroes [data-reel-offset="0"]').dataset.reelFocus
    })""")

def assert_center(page,name,order):
    page.wait_for_function("""name=>HEROES[selectedHero].id===name&&document.querySelector('#heroes [data-reel-offset="0"]')?.dataset.reelFocus==='true'&&window.ZZScreenFX?.phase()==='idle'""",arg=name,timeout=10000)
    state=info(page)
    assert state['selected']==name and state['center']==str(ID[name]),state
    assert state['ids']==order and len(set(state['ids']))==len(state['ids']),state
    box=page.locator('#heroes [data-reel-offset="0"]').bounding_box()
    host=page.locator('#heroes .hero-options').bounding_box()
    assert box and host and abs((box['x']+box['width']/2)-(host['x']+host['width']/2))<1.5,(box,host)

def pull(page,context,direction,touch,expect_resistance=True):
    page.evaluate("""()=>{window.__reelTrace=[];if(window.__reelTraceInstalled)return;window.__reelTraceInstalled=true;
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture'])document.addEventListener(type,e=>{
       window.__reelTrace.push({type,target:e.target.className?.toString(),pointer:e.pointerId,x:e.clientX,y:e.clientY,capture:document.querySelector('#heroes')?.hasPointerCapture(e.pointerId)});
      },true);}""")
    card=page.locator('#heroes [data-reel-offset="0"]')
    box=card.bounding_box()
    x=box['x']+box['width']/2;y=box['y']+box['height']/2
    end=x+direction*min(130, x-8, page.viewport_size['width']-x-8)
    if touch:
        cdp=context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for i in range(1,5):
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(end-x)*i/4,'y':y}]})
            page.wait_for_timeout(18)
    else:
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(end,y,steps=5)
    page.wait_for_timeout(60)
    sample=card.evaluate(r"n=>{const t=n.style.transform,m=t.match(/translate3d\(\s*(-?(?:\d+(?:\.\d+)?|\.\d+))px/);return {transform:t,shift:m?Number(m[1]):null}}")
    shift=sample['shift']
    assert isinstance(shift,(float,int)),sample
    if expect_resistance:
        width=page.locator('#heroes .hero-options').evaluate('n=>n.clientWidth')
        assert shift*direction>1 and abs(shift)<=width*.265*.28+1, (sample,width,page.evaluate('window.__reelTrace'))
    if touch:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});cdp.detach()
    else:
        page.mouse.up()
    return shift

def tap_next_card(page,touch):
    side=page.locator('#heroes [data-reel-offset="1"]:not([hidden])')
    point=side.evaluate("""n=>{const r=n.getBoundingClientRect();for(const fx of [.85,.70,.90,.6,.95])for(const fy of [.42,.25,.65]){
      const x=r.left+r.width*fx,y=r.top+r.height*fy;
      if(document.elementFromPoint(x,y)?.closest('[data-reel-offset]')===n)return [x,y];
    }return null;}""")
    assert point,'side card must expose a real clickable area'
    if touch:page.touchscreen.tap(*point)
    else:page.mouse.click(*point)

def seed(page,order):
    page.evaluate("order=>{const garage=ZZProgression.garage();garage.craneOwned=order.slice();localStorage.setItem('zz-growth-v1',JSON.stringify({version:1,chips:0,garage,legacyUnlockedModes:[]}))}",order)

def start_game(page,hero):
    page.locator('#start').click(timeout=30000)
    page.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    page.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    page.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    page.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    assert page.evaluate('HEROES[selectedHero].id')==hero

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for touch in (True,False):
        ctx=browser.new_context(viewport={'width':390,'height':844} if touch else {'width':1024,'height':768},device_scale_factor=2.625 if touch else 1,is_mobile=touch,has_touch=touch,service_workers='block',locale='ko-KR')
        errors=[];ctx.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
        page=ctx.new_page()
        page=entry(page,touch)
        assert_center(page,'ace',['ace'])
        assert all(a['hidden'] and a['disabled'] for a in info(page)['arrow'])
        for direction in (-1,1):
            pull(page,ctx,direction,touch);assert_center(page,'ace',['ace'])
        page.screenshot(path=str(OUT/('mobile-fresh.png' if touch else 'desktop-fresh.png')))
        # Simulate save data already earned through the cabinet. No live user save
        # is touched: this is a disposable browser profile with a controlled fixture.
        seed(page,['ace','liam'])
        page=entry(page,touch);assert_center(page,'ace',['ace','liam'])
        pull(page,ctx,-1,touch,expect_resistance=False);assert_center(page,'liam',['ace','liam'])
        pull(page,ctx,1,touch,expect_resistance=False);assert_center(page,'ace',['ace','liam'])
        seed(page,ORDER)
        page=entry(page,touch);assert_center(page,'ace',ORDER)
        pull(page,ctx,1,touch);assert_center(page,'ace',ORDER)
        page.wait_for_timeout(400)
        tap_next_card(page,touch);assert_center(page,'liam',ORDER)
        focused=page.locator('#heroes [data-reel-offset="0"]')
        focused.focus();focused.press('ArrowRight');assert_center(page,'ruby',ORDER)
        focused.focus();focused.press('ArrowRight');assert_center(page,'scarlet',ORDER)
        assert info(page)['arrow'][1]['disabled']
        pull(page,ctx,-1,touch);assert_center(page,'scarlet',ORDER)
        focused.focus();focused.press('ArrowRight');assert_center(page,'scarlet',ORDER)
        page.screenshot(path=str(OUT/('mobile-end.png' if touch else 'desktop-end.png')))
        assert page.evaluate("JSON.parse(localStorage.getItem('zz-growth-v1')).garage.craneOwned") == ORDER
        if touch:start_game(page,'scarlet')
        assert not errors,errors
        print('PASS', 'mobile touch' if touch else 'desktop mouse', 'first/last resistance, unique acquisition order, tap and keyboard',flush=True)
        ctx.close()
    browser.close()
