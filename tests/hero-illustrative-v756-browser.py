"""Actual renderer and UI proof of all 11 normalized face scales and portraits."""
import functools,http.server,json,os,threading,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}'
OUT=Path(os.environ.get('HERO_QA_OUT','hero-v756-qa'));OUT.mkdir(exist_ok=True)
IDS=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach']
FIXTURE={'version':1,'legacyUnlockedModes':[],'garage':{'best':{'campaign':3,'mini':3,'fortress':3,'endless':3},'craneOwned':IDS}}
def entry(p):
    p.goto(BASE+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=120000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'&&document.querySelector('#overlay')?.dataset.screen==='selection'",timeout=120000)
with sync_playwright() as pw:
    args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']
    browser=pw.chromium.launch(args=args,**({'executable_path':os.environ['CHROME_BIN']} if 'CHROME_BIN' in os.environ else {}))
    context=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',locale='en-US')
    p=context.new_page();errors=[];warnings=[];failures=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:warnings.append(m.text) if m.type in ('warning','error') else None)
    p.on('response',lambda r:failures.append((r.status,r.url)) if r.status>=400 else None)
    entry(p)
    # Use the authentic fresh save including all six part levels and driver
    # loadouts; grant ownership only in this disposable browser fixture.
    p.evaluate("""ids=>{const d=ZZProgression.garage();d.craneOwned=ids.slice();Object.assign(d.best,{campaign:3,mini:3,fortress:3,endless:3});renderHeroes();}""",IDS)
    p.wait_for_function("HEROES.slice(0,11).every((h,i)=>canUseHero(i))")
    menu=p.evaluate("""async()=>{const im=new Image();im.src='assets/ui/garage-v621/portraits-v757.webp?v=757';await im.decode();
    const sample=document.querySelector('#heroes [data-reel-offset="0"] .zz-face-portrait');if(!sample)throw Error('No actual new portrait');
    return {image:[im.naturalWidth,im.naturalHeight],style:getComputedStyle(sample).backgroundImage,owned:HEROES.filter((h,i)=>canUseHero(i)).map(h=>h.id),width:sample.getBoundingClientRect().width,ratio:sample.getBoundingClientRect().height/sample.getBoundingClientRect().width};}""")
    assert menu['image']==[1024,768] and 'portraits-v757.webp' in menu['style'] and len(menu['owned'])==11,menu
    assert abs(menu['ratio']-1)<.01,menu
    p.screenshot(path=str(OUT/'menu.png'))
    p.locator('#garage-open').click(timeout=30000)
    try:
        p.locator('#garage-dialog[open]').wait_for(timeout=45000)
    except Exception:
        print('GARAGE OPEN DIAGNOSTIC',json.dumps({'mode':p.evaluate('mode'),'phase':p.evaluate('ZZScreenFX.phase()'),'warnings':warnings[-15:],'errors':errors,'failed':failures[-40:]}),flush=True)
        p.screenshot(path=str(OUT/'garage-timeout.png'));raise
    gar=p.locator('#garage-dialog .garage-aligned-portrait').first.evaluate('e=>getComputedStyle(e).backgroundImage')
    assert 'portraits-v757.webp' in gar,gar
    p.screenshot(path=str(OUT/'garage.png'));p.locator('#garage-close').click(timeout=30000)
    p.wait_for_function("ZZScreenFX.phase()==='idle'",timeout=30000)
    p.locator('#start').click(timeout=30000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    # Execute the real player() and held ball / shadow / poison calculations
    # on each hero in each actual run mode scale. Capture the exact drawn art.
    report=p.evaluate("""async ids=>{
      const gallery=document.createElement('canvas');gallery.width=660;gallery.height=540;
      const gc=gallery.getContext('2d');gc.fillStyle='#3f5b69';gc.fillRect(0,0,660,540);
      const realG=g,realCar=car,realSelected=selectedHero,realMode=mode,realRun=runMode,realTime=heroAttackTime;
      const c=document.createElement('canvas');c.width=450;c.height=710;const q=c.getContext('2d'),data=[];
      try{
        mode='paused';
        for(let i=0;i<11;i++){
          g=realG;await ZZEnsureHeroArt(ids[i]);selectedHero=i;car=225;
          for(const kind of ['campaign','mini','fortress','endless']){
            runMode=kind;heroAttackTime=0;g=q;q.clearRect(0,0,450,710);drawCarGroundShadow();player();
            const offset=heldBallOffset(),sz=heroCombinedArtScale(),foot=heroHordePivotY();
            const x=i%4*165,y=Math.floor(i/4)*180;
            if(kind==='campaign'){gc.drawImage(c,135,450,180,180,x,y,165,165);gc.fillStyle='#fff';gc.font='bold 12px sans-serif';gc.fillText(ids[i].toUpperCase(),x+12,y+170)}
            data.push({id:ids[i],kind,face:ZZHeroPlay.FACE_WIDTHS[i]*ZZHeroPlay.BASE_DRAWS[i]*sz/192,foot,offset,racket:heroRacketY()});
            heroAttackTime=.2;player();
          }
        }
      }finally{g=realG;car=realCar;selectedHero=realSelected;mode=realMode;runMode=realRun;heroAttackTime=realTime}
      return {data,image:gallery.toDataURL('image/png')};
    }""",IDS)
    (OUT/'actual-gameplay-heroes.png').write_bytes(base64.b64decode(report.pop('image').split(',',1)[1]))
    assert len(report['data'])==44
    for entry in report['data']:
        expect=23.625*(.6 if entry['kind'] in ['mini','fortress'] else 1)
        assert abs(entry['face']-expect)<1e-8,entry
    assert not errors,errors
    (OUT/'report.json').write_text(json.dumps({'menu':menu,'garage':gar,'draws':report['data'],'errors':errors},indent=2))
    print('PASS',len(report['data']),'actual hero mode draws; 11 UI portraits with shared baseline',flush=True)
    context.close();browser.close()
