"""Actual mobile/desktop Chromium proof for one static screen-space CRT.
No hardware FPS claim: paired rAF timings are software-browser snapshots."""
import functools, http.server, io, json, os, statistics, threading, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
FAST=os.environ.get('CRT_SOCCER_ONLY')=='1'
DESKTOP_ONLY=os.environ.get('CRT_DESKTOP_ONLY')=='1'
MOBILE_ONLY=os.environ.get('CRT_MOBILE_ONLY')=='1'
OUT=Path('crt-soccer-proof' if FAST else 'crt-desktop-proof' if DESKTOP_ONLY else 'crt-screen-proof'); OUT.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}'
FIXTURE={"version":1,"legacyUnlockedModes":["mini","fortress","endless","soccer"],"garage":{"mechanic":False,"tickets":10,"badges":0,"best":{"campaign":3,"mini":3,"fortress":3,"endless":3},"levels":{"grip":0,"wide":0,"cushion":0},"loads":[{"0":"grip"}],"xp":[12],"craneStarterGrant":10,"craneCredits":0,"craneReserved":False}}
report={}
def idle(p):p.wait_for_function("window.ZZScreenFX?.phase()==='idle'&&document.getElementById('zz-screen-wipe')?.hidden",timeout=60000)
def settle(p):p.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
def rect(p,selector):
    return p.locator(selector).evaluate("e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
def match(a,b,tol=2):
    assert all(abs(x-y)<tol for x,y in zip(a,b)),(a,b)
def surface(p,board=None):
    layer=p.locator('#zz-crt-screen')
    assert layer.count()==1
    a=layer.evaluate("e=>{const c=getComputedStyle(e);return {pointer:c.pointerEvents,background:c.backgroundImage,animation:c.animationName,display:c.display,visibility:c.visibility,filter:c.filter,hidden:e.getAttribute('aria-hidden')}}")
    assert a['pointer']=='none' and a['animation']=='none' and a['filter']=='none' and a['hidden']=='true' and a['display']!='none',a
    assert 'repeating-linear-gradient' in a['background'] and 'data:image/png' in a['background'],a
    if board:match(rect(p,'#zz-crt-screen'),rect(p,board))
    return rect(p,'#zz-crt-screen')
def modal(p,id):
    a=p.locator(id).evaluate("e=>{const s=getComputedStyle(e,'::after');return {modal:e.matches(':modal'),display:s.display,pointer:s.pointerEvents,content:s.content,background:s.backgroundImage}}")
    assert a['modal'] and a['display']=='block' and a['pointer']=='none' and a['content']=='""' and 'radial-gradient' in a['background'],(id,a)
def click(p,selector):
    p.locator(selector).click(timeout=90000)
def freeze_css(p):
    p.evaluate("()=>{window.__crtPaused=document.getAnimations().filter(a=>a.playState==='running');window.__crtPaused.forEach(a=>a.pause())}")
def resume_css(p):
    p.evaluate("()=>{(window.__crtPaused||[]).forEach(a=>a.play());delete window.__crtPaused}")
def pair(p,name,region=None,frames=()):
    # Freeze CSS animation clocks while observing the actual live canvas and
    # DOM. A/B uses identical game data and changes only the glass class.
    freeze_css(p)
    for f in frames:freeze_css(f)
    images=[]
    try:
        for disabled in (True,False):
            p.evaluate("off=>document.documentElement.classList.toggle('zz-crt-off',off)",disabled)
            settle(p)
            image=Image.open(io.BytesIO(p.screenshot(animations='allow',timeout=60000))).convert('RGB')
            if region:
                w=p.evaluate("innerWidth");h=p.evaluate("innerHeight")
                x,y,rw,rh=region; sx=image.width/w; sy=image.height/h
                image=image.crop((round(x*sx),round(y*sy),round((x+rw)*sx),round((y+rh)*sy)))
            images.append(image)
        a,b=images
        a.save(OUT/f'{name}-off.png');b.save(OUT/f'{name}-on.png')
        delta=ImageStat.Stat(ImageChops.difference(a,b)).mean
        # Non-trivial global color/scanline effect, never a blackout.
        assert sum(delta)/3>1 and sum(delta)/3<45,(name,delta)
        fa,fb=a.copy(),b.copy()
        if fa.width>550:
            fa.thumbnail((550,1300));fb.thumbnail((550,1300))
        panel=Image.new('RGB',(fa.width*2,fa.height+30),'#172335')
        panel.paste(fa,(0,30));panel.paste(fb,(fa.width,30))
        d=ImageDraw.Draw(panel);d.text((8,9),'BEFORE / ORIGINAL',fill='white');d.text((fa.width+8,9),'AFTER / CRT',fill='white')
        panel.save(OUT/f'{name}-ab.jpg',quality=94)
        report[name]={"rgb_delta":delta,"pixel_size":a.size,"surface":region}
        if name in ('title','campaign','radio','soccer'):
            # Exact prior v780 glass values, same frozen scene and viewport;
            # this comparison retains the already approved scanlines/grain.
            p.evaluate("""()=>{const s=document.documentElement.style;s.setProperty('--zz-crt-color','linear-gradient(rgba(169,158,174,.065),rgba(169,158,174,.065))');s.setProperty('--zz-crt-vignette','radial-gradient(ellipse farthest-corner at 50% 49%,transparent 42%,rgba(20,19,35,.018) 58%,rgba(14,16,31,.065) 78%,rgba(11,12,24,.155) 100%)')}""")
            settle(p)
            prior=Image.open(io.BytesIO(p.screenshot(animations='allow',timeout=60000))).convert('RGB')
            if region:
                w=p.evaluate("innerWidth");h=p.evaluate("innerHeight")
                x,y,rw,rh=region;sx=prior.width/w;sy=prior.height/h
                prior=prior.crop((round(x*sx),round(y*sy),round((x+rw)*sx),round((y+rh)*sy)))
            p.evaluate("""()=>{const s=document.documentElement.style;s.removeProperty('--zz-crt-color');s.removeProperty('--zz-crt-vignette')}""")
            prior.save(OUT/f'{name}-v780.png')
            dd=ImageStat.Stat(ImageChops.difference(prior,b)).mean
            assert .2<sum(dd)/3<12,(name,dd)
            pa,pb=prior.copy(),b.copy()
            if pa.width>550:pa.thumbnail((550,1300));pb.thumbnail((550,1300))
            grade=Image.new('RGB',(pa.width*2,pa.height+30),'#172335');grade.paste(pa,(0,30));grade.paste(pb,(pa.width,30))
            g=ImageDraw.Draw(grade);g.text((8,9),'v780 APPROVED',fill='white');g.text((pa.width+8,9),'v781 REFINED',fill='white')
            grade.save(OUT/f'{name}-grade-ab.jpg',quality=96)
            report[name]['v780_to_v781_rgb_delta']=dd
        print('PASS A/B',name,delta,flush=True)
    finally:
        p.evaluate("()=>document.documentElement.classList.remove('zz-crt-off')")
        resume_css(p)
        for f in frames:resume_css(f)
def stop_combat(p):
    # Only proof fixture: keep real live draw functions/state and freeze
    # simulation for the two same-state screen captures. No production hook.
    p.evaluate("()=>{window.__crtPrev=mode;mode='paused';resumeMode='playing';draw()}")
def start_combat(p):
    p.evaluate("()=>{mode=window.__crtPrev||'playing';delete window.__crtPrev}")
def benchmark(p):
    measurements=[]
    for off in [True,False,False,True]:
        values=p.evaluate("""off=>new Promise(resolve=>{
          document.documentElement.classList.toggle('zz-crt-off',off);
          let n=0,last=0,ds=[];function sample(t){if(last&&n>8)ds.push(t-last);last=t;
          if(++n<41)requestAnimationFrame(sample);else resolve(ds)}requestAnimationFrame(sample)
        })""",off)
        measurements.append({"off":off,"median_ms":statistics.median(values),"p95_ms":sorted(values)[int(len(values)*.95)],"frames":len(values)})
    p.evaluate("()=>document.documentElement.classList.remove('zz-crt-off')")
    report['software_chromium_live_rAF']=measurements
    print('Software Chromium rAF only',measurements,flush=True)
with sync_playwright() as pw:
    args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']
    launch={"args":args}
    if os.environ.get('CHROMIUM_PATH'):launch['executable_path']=os.environ['CHROMIUM_PATH']
    b=pw.chromium.launch(**launch)
    if not DESKTOP_ONLY:
        c=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
        c.add_init_script("if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(FIXTURE))+");")
        # Test-only freeze of the real Soccer renderer for same-state screenshot A/B.
        # No substitutions to the game physics, colors, sprites, HUD or view.
        def install_soccer_freeze(route):
            res=route.fetch();src=res.text();anchor="function frame(now){"
            assert src.count(anchor)==1
            route.fulfill(response=res,body=src.replace(anchor,anchor+"if(window.__crtQAFrozen){previous=now;acc=0;requestAnimationFrame(frame);return;}",1))
        c.route("**/zombie-soccer-view.js*",install_soccer_freeze)
        p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
        if p.locator('#zz-launch-cover').is_visible():surface(p)
        p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=120000);idle(p)
        if not FAST:pair(p,'title',surface(p))
        if not FAST:
            # Inspect the actual optical glass at a deterministic moment:
            # the base glass is static; only the prepainted tape plate moves.
            # Restart the *same* production keyframes with a negative
            # delay. A CSS pseudo-element animation can be replaced by
            # Chromium during screenshot/viewport compositing; do not
            # retain or scrub a stale Animation object across captures.
            def tape_frame(delay):
                p.evaluate("""delay=>{let s=document.getElementById('crt-qa-tape');
                  if(!s){s=document.createElement('style');s.id='crt-qa-tape';document.head.appendChild(s)}
                  s.textContent='#zz-crt-screen::before{animation:none!important}';
                  const e=document.querySelector('#zz-crt-screen');getComputedStyle(e,'::before').animationName;
                  s.textContent='#zz-crt-screen::before{animation:zz-crt-tape-v793 19.7s linear -'+delay+'ms infinite paused!important}';
                }""",delay)
                settle(p)
                return p.locator('#zz-crt-screen').evaluate("e=>{const s=getComputedStyle(e,'::before');return {opacity:+s.opacity,filter:s.filter,name:s.animationName}}")
            tape=tape_frame(0)
            assert tape['name']=='zz-crt-tape-v793' and tape['opacity']==0 and tape['filter']=='none',tape
            p.screenshot(path=str(OUT/'tape-quiet.png'),timeout=60000)
            tape=tape_frame(19700*.132)
            assert tape['opacity']>.45,tape
            p.screenshot(path=str(OUT/'tape-chromatic-dropout.png'),timeout=60000)
            p.evaluate("()=>document.getElementById('crt-qa-tape').remove()")
            p.emulate_media(reduced_motion='reduce')
            assert p.locator('#zz-crt-screen').evaluate("e=>getComputedStyle(e,'::before').display")=='none'
            p.emulate_media(reduced_motion='no-preference')
            report['tape_chromatic_dropout']=tape
            # The optical probe intentionally restarts/pauses CSS pseudo-element
            # animations and changes Chromium media emulation. A fresh page
            # tests the ordinary boot gesture without inheriting the probe's
            # compositor state. Keep the same actual mobile context and routes.
            assert not errors,errors
            p.close()
            p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
            p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=120000);idle(p)
            surface(p)

        p.locator('#boot-start').tap(timeout=90000)
        p.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000);idle(p)
        board=surface(p,'#game')
        if not FAST:p.screenshot(path=str(OUT/'selection-on.png'))
        if not FAST:
            # Native top-layer menu and shop, genuine taps, special full-window Crane.
            for name in ('garage','upgrade','radio'):
                click(p,'#'+name+'-open')
                if name=='garage':
                    p.locator('#zz-mode-loader').wait_for(state='visible',timeout=45000)
                    surface(p,'#game');p.screenshot(path=str(OUT/'garage-loading.png'),timeout=60000)
                p.wait_for_function("id=>document.getElementById(id)?.open",arg=name+'-dialog',timeout=90000);idle(p)
                p.wait_for_timeout(400);modal(p,'#'+name+'-dialog')
                if name=='radio':pair(p,name,board)
                else:p.screenshot(path=str(OUT/f'{name}-on.png'))
                click(p,'#'+name+'-close')
                p.wait_for_function("id=>!document.getElementById(id).open",arg=name+'-dialog',timeout=30000);p.wait_for_timeout(300)
            click(p,'#options-toggle');p.locator('#options-dialog[open]').wait_for(state='visible');p.wait_for_timeout(350);modal(p,'#options-dialog')
            pair(p,'options',board);click(p,'#options-close');p.wait_for_timeout(300)
            click(p,'#start')
            p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=150000);idle(p)
            pair(p,'comic',surface(p,'#game'))
            p.wait_for_function("performance.now()>=campaignComicSession.readyAt",timeout=12000)
            p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
            p.wait_for_function("mode==='playing'",timeout=90000);idle(p)
            board=surface(p,'#game');stop_combat(p);pair(p,'campaign',board);start_combat(p)
            # Real input cannot be blocked by this decoration.
            x,y,w,h=board;hit=p.evaluate("([x,y])=>document.elementFromPoint(x,y)?.id",[x+w/2,y+h*.7])
            assert hit=='game',hit
            initial=p.evaluate("car")
            p.mouse.move(x+w*.5,y+h*.75);p.mouse.down();p.mouse.move(x+w*.73,y+h*.75,steps=7);p.wait_for_timeout(160);p.mouse.up()
            moved=p.evaluate("car");assert abs(moved-initial)>8,(initial,moved)
            p.keyboard.down('ArrowLeft');p.wait_for_timeout(220);p.keyboard.up('ArrowLeft')
            assert p.evaluate("car")<moved-2,(moved,p.evaluate("car"))
            click(p,'#pause');p.wait_for_function("mode==='paused'");p.wait_for_timeout(350)
            p.screenshot(path=str(OUT/'pause-on.png'))
            click(p,'#pause-main-menu');p.wait_for_function("mode==='menu'",timeout=90000);idle(p)
            click(p,'#mini-horde');p.wait_for_function("mode==='playing'&&runMode==='mini'",timeout=150000);idle(p)
            assert p.evaluate('foes.length')>=100
            stop_combat(p);pair(p,'swarm',surface(p,'#game'));start_combat(p)
            benchmark(p)
            click(p,'#pause');p.wait_for_function("mode==='paused'");click(p,'#pause-main-menu');p.wait_for_function("mode==='menu'",timeout=90000);idle(p)
            click(p,'#fortress-horde');p.wait_for_function("mode==='building'||(mode==='playing'&&runMode==='fortress')",timeout=150000);idle(p)
            surface(p,'#game')
            # Builder is a real, still-interactive board overlay.
            report['defense']={'mode':p.evaluate('mode'),'surface':rect(p,'#zz-crt-screen')}
            if p.evaluate("mode==='building'"):
                p.locator('#fortress-ready').click(timeout=90000)
                p.wait_for_function("mode==='playing'&&runMode==='fortress'",timeout=120000)
            idle(p);stop_combat(p);surface(p,'#game');p.screenshot(path=str(OUT/'defense-on.png'));start_combat(p)
            click(p,'#pause');p.wait_for_function("mode==='paused'");click(p,'#pause-main-menu');p.wait_for_function("mode==='menu'",timeout=90000);idle(p)
            click(p,'#endless');p.wait_for_function("mode==='playing'&&runMode==='endless'",timeout=150000);idle(p)
            stop_combat(p);surface(p,'#game');p.screenshot(path=str(OUT/'endless-on.png'));start_combat(p)
            click(p,'#pause');p.wait_for_function("mode==='paused'");click(p,'#pause-main-menu');p.wait_for_function("mode==='menu'",timeout=90000);idle(p)
        click(p,'#soccer-entry')
        p.wait_for_function("window.ZZSoccerFrameActive?.()",timeout=60000)
        p.wait_for_function("document.getElementById('zz-soccer-host')?.style.visibility==='visible'",timeout=90000);idle(p)
        frame=next((f for f in p.frames if 'zombie-soccer.html' in f.url),None)
        assert frame
        frame.wait_for_function("document.documentElement.dataset.socVisible==='true'",timeout=150000);idle(frame)
        assert frame.evaluate("document.documentElement.classList.contains('zz-crt-embedded')&&getComputedStyle(document.getElementById('zz-crt-screen')).display==='none'")
        match(surface(p),rect(p,'#zz-soccer-host>iframe'))
        assert p.locator('#zz-crt-screen').evaluate("e=>e.parentElement.id==='zz-soccer-host'")
        # Pause Soccer through its real in-frame button; the outer layer still
        # covers gameplay and the embedded options modal exactly once.
        frame.evaluate('()=>window.__crtQAFrozen=true');pair(p,'soccer',surface(p),[frame]);frame.evaluate('()=>window.__crtQAFrozen=false')
        click(frame,'#options-toggle');frame.locator('#options-dialog[open]').wait_for(state='visible');frame.wait_for_timeout(350)
        assert frame.locator('#options-dialog').evaluate("e=>getComputedStyle(e,'::after').display==='none'")
        pair(p,'soccer-options',surface(p),[frame]);click(frame,'#options-close')
        # Actual fullscreen root/mobile state and exact board scope.
        report['mobile_fullscreen']=p.evaluate("!!document.fullscreenElement")
        assert report['mobile_fullscreen'], 'mobile fullscreen lost during mode entry'
        click(frame,'#pause');click(frame,'#pause-main-menu')
        p.wait_for_function("!window.ZZSoccerFrameActive?.()",timeout=60000);idle(p)
        surface(p,'#game');assert p.locator('#zz-crt-screen').evaluate("e=>e.parentElement===document.body")
        assert not errors,errors
        c.close()
    if not MOBILE_ONLY:
        # PC window and explicit fullscreen; no layer on the decorative gutters.
        d=b.new_context(viewport={"width":675,"height":1065},device_scale_factor=1,service_workers='block',locale='en-US')
        if not FAST:
            q=d.new_page();q.goto(BASE+'/?zzGameWindow=1&lang=en',wait_until='domcontentloaded',timeout=120000)
            q.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
            # zzGameWindow=1 starts itself; a click here races the auto-start.
            q.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000);idle(q)
            surface(q,'#game')
            q.set_viewport_size({'width':1280,'height':720});q.wait_for_timeout(550);surface(q,'#game')
            click(q,'#options-toggle');click(q,'#fullscreen');q.wait_for_function('!!document.fullscreenElement',timeout=15000)
            click(q,'#options-close');q.wait_for_timeout(350);surface(q,'#game')
            report['desktop_fullscreen']=True
            pair(q,'desktop-fullscreen',surface(q,'#game'))
            q.evaluate("async()=>{await document.exitFullscreen()}")
            q.wait_for_function("!document.fullscreenElement",timeout=15000)
        direct=d.new_page()
        direct.goto(BASE+'/zombie-soccer.html?lang=en',wait_until='domcontentloaded',timeout=90000)
        direct.wait_for_function("document.documentElement.dataset.socVisible==='true'",timeout=150000)
        assert not direct.evaluate("document.documentElement.classList.contains('zz-crt-embedded')")
        surface(direct,'#field')
        report['standalone_soccer_surface']=rect(direct,'#zz-crt-screen')
        d.close()
    b.close()
(OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print('PASS CRT actual route, input, fullscreen and same-board proof', 'desktop' if DESKTOP_ONLY else 'soccer' if FAST else 'mobile' if MOBILE_ONLY else 'all',flush=True)
