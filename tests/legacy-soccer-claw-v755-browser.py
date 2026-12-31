#!/usr/bin/env python3
"""Playwright verification of actual Soccer/Claw entry. Integration branch only.

Test-only intercepted JS exposes local scene state and substitutes a late-match
streak, avoiding 90-minute test sessions. No fixture hooks ship in the game.
Controlled old save exercises genuine chute arrival/reward UI, not a mock popup.
"""
import argparse, functools, http.server, json, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

arg=argparse.ArgumentParser()
arg.add_argument('--repo',default='.')
arg.add_argument('--out',default='legacy-v755-qa')
arg.add_argument('--scenario',choices=['soccer-early-desktop','soccer-late-mobile','soccer-fallback','claw-mobile','claw-desktop','claw-fallback'])
a=arg.parse_args()
repo=Path(a.repo).resolve();out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
HEROES=['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach','scarlet']
def save_fixture(cabinet=False):
    def doll(id,serial,x,y):return dict(id=id,serial=serial,x=x,y=y,a=0,vx=0,vy=0,w=0)
    garage=dict(best={'campaign':40,'mini':3,'fortress':3,'endless':3},levels={},loads=[],xp=[],mechanic=True,
      tickets=10,craneStarterGrant=10,craneCredits=0,craneReserved=False,craneNuts=12,craneOwned=HEROES,
      craneCaughtCounts={'z_trash-bag':19})
    if cabinet:
      garage['crane']=dict(version=7,round=2,kicks=3,attempts=0,last=None,bodies=[
        doll('z_trash-bag','qa-chute~E01',45,575),
        doll('z_volume-bag','qa-elite~E02',167,505),
        doll('z_trash_can','qa-boss~B01',302,492),
        doll('z_green_zombie','qa-original-mascot',403,508),
      ])
    return {'version':1,'chips':5,'legacyUnlockedModes':[],'garage':garage}

def install_seed(context,save):
    context.add_init_script(f"""if(location.pathname==='/' || location.pathname.endsWith('index.html')){{
      if(!sessionStorage.getItem('zz-mode-fixture-seeded')){{
       localStorage.setItem('zz-growth-v1',JSON.stringify({json.dumps(save)}));
       sessionStorage.setItem('zz-mode-fixture-seeded','1');
      }}
    }}""")

def open_menu(page,mobile,errors):
    page.goto(url+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    print('title loaded',mobile,page.url,flush=True)
    if mobile:
      page.locator('#boot-start').tap(timeout=120000)
    else:
      # Desktop intentionally launches the actual standalone game popup.
      with page.expect_popup(timeout=120000) as popup:
       page.locator('#boot-start').click(timeout=120000)
      page=popup.value
      print('desktop popup',page.url,flush=True)
      page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.wait_for_selector('html.zz-boot-complete',timeout=120000,state='attached')
    page.locator('#radio-open').wait_for(state='visible',timeout=90000)
    print('lobby ready',page.url,flush=True)
    return page

def canvas_has_alpha(page,selector):
    return page.locator(selector).evaluate("""c=>{const x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<x.length;i+=4)if(x[i]>90)return true;return false;}""")


CLASSIC=['red_barrel','black_barrel','red_brain_cube','cardboard_box','wooden_crate','black_brain_cube','yellow_brain_cube']
ELITE_BAGS=['trash-bag','volume-bag','water-bottle']
ALL=CLASSIC+ELITE_BAGS
def observe(ctx):
    ctx.add_init_script("""(()=>{const seen=window.__classicDraws={},orig=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(img,...args){const url=img?.src||'';if(url.includes('/legacy-illustrative-v754/')){const name=url.split('/').pop().split('?')[0];seen[name]=(seen[name]||0)+1;}return orig.call(this,img,...args)}})();""")
def soccer_classic(browser):
    ctx=browser.new_context(viewport={'width':393,'height':852},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block')
    install_seed(ctx,save_fixture());observe(ctx)
    def intercept(route):
        res=route.fetch();src=res.text()
        target='const pair=elites.length?S.pickClubs(seed,lastClubs,elites,stage>=2&&stage<=19):S.pickClubs(seed,lastClubs);'
        assert target in src
        src=src.replace(target,'const pair=[4,5];',1)
        diag="""
        window.__classicSoccerQA=()=>({hasMatch,playing,paused,phase:state.phase,clubs:state.clubs,canvasVisible:root.dataset.socVisible==='true',draws:window.__classicDraws});
        window.__classicSoccerAll=async()=>{const results=[];
          for(let k=4;k<=10;k++){const id=S.clubFor(k).asset,im=clubImage(k);await matchImage(im);
            g.save();g.translate(60+(k-4)*80,200);drawClubZombie(state.z[0],k,id,0,state.time);g.restore();
            results.push({id,url:im.src,dimensions:[im.naturalWidth,im.naturalHeight],draws:window.__classicDraws[id+'.webp']||0});
          }return results;
        };
        window.__classicSoccerRetryProbe=async()=>{const im=art('assets/ip/v2/wooden_crate.png');im.src=ZZLegacyIllustrative.route('assets/ip/v2/wooden_crate.png')+'&qaProbe='+Date.now();await matchImage(im);return {url:im.src,width:im.naturalWidth,height:im.naturalHeight};};
        window.__classicSoccerLegacyElites=async()=>{const results=[];for(let k=0;k<3;k++){const im=clubImage(k);await matchImage(im);g.save();g.translate(80+k*100,280);drawClubZombie(state.z[0],k,null,0,state.time);g.restore();const file=im.src.split('/').pop().split('?')[0];results.push({kind:k,url:im.src,dimensions:[im.naturalWidth,im.naturalHeight],draws:window.__classicDraws[file]||0});}return results;};
        """
        before,after=src.rsplit('})();',1);route.fulfill(response=res,body=before+diag+'})();'+after)
    ctx.route(re.compile(r'/zombie-soccer-view\.js(?:\?.*)?$'),intercept)
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p=open_menu(p,True,errors)
    p.locator('#soccer-entry').click(timeout=90000)
    p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>f.contentWindow?.__classicSoccerQA?.().hasMatch)",timeout=120000)
    f=next(f for f in p.frames if 'zombie-soccer.html' in f.url)
    f.wait_for_function("()=>window.__classicSoccerQA?.().canvasVisible&&window.__classicSoccerQA?.().phase==='play'",timeout=120000)
    natural=f.evaluate('window.__classicSoccerQA()')
    assert natural['clubs']==[4,5] and natural['draws'].get('red_barrel.webp',0)>0 and natural['draws'].get('black_barrel.webp',0)>0,natural
    p.screenshot(path=str(out/'soccer-classic-match.png'))
    # Additional roster probe is a preloading-like fixture, not a live-frame load.
    f.locator('#pause').click();f.wait_for_function('()=>window.__classicSoccerQA().paused',timeout=30000)
    all_rows=f.evaluate('window.__classicSoccerAll()')
    assert len(all_rows)==7 and set(row['id'] for row in all_rows)==set(CLASSIC),all_rows
    assert all('/legacy-illustrative-v754/' in row['url'] and row['dimensions']==[1024,512] and row['draws']>0 for row in all_rows),all_rows
    elite_rows=f.evaluate('window.__classicSoccerLegacyElites()')
    assert len(elite_rows)==3 and all('/legacy-illustrative-v754/' in row['url'] and row['draws']>0 for row in elite_rows),elite_rows
    assert [row['url'].split('/')[-1].split('?')[0] for row in elite_rows]==['soccer-roster.webp','soccer-white-bag-v660.webp','soccer-roster.webp'],elite_rows
    blocked=[]
    retry_pattern=re.compile(r'/legacy-illustrative-v754/wooden_crate\.webp')
    def abort_variant(route):
        blocked.append(route.request.url);route.abort()
    ctx.route(retry_pattern,abort_variant)
    fallback=f.evaluate('window.__classicSoccerRetryProbe()')
    ctx.unroute(retry_pattern)
    assert len(blocked)>=2 and '/assets/ip/v2/wooden_crate.png' in fallback['url'] and [fallback['width'],fallback['height']]==[1024,512],(blocked,fallback)
    assert not errors,errors
    print('V755 ACTUAL SOCCER CLASSIC AND LEGACY ELITES',json.dumps({'match':natural,'all':all_rows,'elite':elite_rows,'forcedFallback':fallback,'blockedVariantRequests':len(blocked)}),flush=True)
    ctx.close();return {'match':natural,'all':all_rows,'elite':elite_rows}
def claw_classic(browser):
    ctx=browser.new_context(viewport={'width':393,'height':852},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block')
    fixture=save_fixture(True)
    fixture['garage']['crane']['bodies']=[dict(id='z_'+id,serial=f'qa-classic-{i}',x=150+(i%4)*75,y=320+(i//4)*68,a=0,vx=0,vy=0,w=0) for i,id in enumerate(ALL)]
    install_seed(ctx,fixture);observe(ctx)
    def intercept(route):
        res=route.fetch();src=res.text()
        diag="""
        window.__classicClawReady=ids=>ids.every(id=>zombieArt.has('z_'+id)&&C.shapes('z_'+id).length>0);
        window.__classicClawProof=async ids=>{const results=[];
          for(const id of ids){const key='z_'+id,spec=C.ZOMBIES.find(z=>z.id===key),tile=zombieArt.get(key),im=new Image();
            await ZZLegacyIllustrative.decode(im,spec.src);const w=im.naturalWidth/spec.cols,h=im.naturalHeight/spec.rows;
            const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h,0,0,w,h);
            const a=tile.getContext('2d').getImageData(0,0,w,h).data,b=c.getContext('2d').getImageData(0,0,w,h).data;
            let mismatch=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])mismatch++;
            results.push({id,url:im.src,mismatch,mask:C.shapes(key).length,draws:window.__classicDraws[im.src.split('/').pop().split('?')[0]]||0});
          }return {results,bodies:ZZProgression.garage().crane.bodies.map(b=>C.visualKey(b.id,b.serial))};
        };
        """
        before,after=src.rsplit('})();',1);route.fulfill(response=res,body=before+diag+'})();'+after)
    ctx.route(re.compile(r'/crane-ui\.js(?:\?.*)?$'),intercept)
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p=open_menu(p,True,errors)
    p.locator('#radio-open').click(timeout=90000);p.locator('#radio-dialog[open]').wait_for(timeout=90000)
    p.wait_for_function('ids=>window.__classicClawReady?.(ids)',arg=ALL,timeout=120000)
    report=p.evaluate('ids=>window.__classicClawProof(ids)',ALL)
    assert len(report['results'])==10 and all('/legacy-illustrative-v754/' in row['url'] and row['mismatch']==0 and row['mask']>0 and row['draws']>0 for row in report['results']),report
    assert all('z_'+id in report['bodies'] for id in ALL),report
    assert canvas_has_alpha(p,'#claw-canvas') and not errors,errors
    p.screenshot(path=str(out/'claw-classic-cabinet.png'))
    print('V755 ACTUAL CLAW CLASSIC',json.dumps(report),flush=True)
    ctx.close();return report
reports={}
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        reports['soccer']=soccer_classic(browser);reports['claw']=claw_classic(browser)
        browser.close()
finally:
    server.shutdown()
    (out/'legacy-soccer-claw-report.json').write_text(json.dumps(reports,indent=2))
assert len(reports)==2
