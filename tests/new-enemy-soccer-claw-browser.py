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
arg.add_argument('--out',default='enemy-mode-qa')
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

def patch_soccer(context,stage):
    def intercept(route):
      res=route.fetch()
      source=res.text()
      assert 'let winStreak=0;' in source
      source=source.replace('let winStreak=0;',f'let winStreak={stage-1};')
      body='api.drawAt(g,newId,action,frame,0,5,size/descriptor.size);'
      shadow='api.shadowAt(g,newId,0,0,S.newSpriteSize(newId)/api.catalog[newId].size,.31*strength);'
      assert body in source and shadow in source
      source=source.replace(body,'if('+body[:-1]+')window.__zzQaDraws.add(newId);')
      source=source.replace(shadow,shadow+'window.__zzQaShadows.add(newId);')
      source=source.replace('const S=window.ZZSoccer,','window.__zzQaDraws=new Set();window.__zzQaShadows=new Set();const S=window.ZZSoccer,',1)
      diagnostic="""
      window.__zzSoccerQA=()=>({
       hasMatch,playing,paused,wantsMatch,winStreak,phase:state.phase,time:state.time,
       z:state.z.map(z=>({kind:z.kind,team:z.team,id:S.modelId(z),boss:z.boss??null})),
       clubs:state.clubs,keeps:state.keep.map(k=>({id:k.profile.id,width:k.widthCap,artScale:k.artScale})),
       ready:[...new Set(state.z.map(S.modelId).filter(Boolean))].every(id=>window.ZZNewEnemySprites?.ready(id)),
       draw:[...window.__zzQaDraws],shadow:[...window.__zzQaShadows],
       canvas:[c.width,c.height],canvasVisible:root.dataset.socVisible==='true',
       contrast:S.kitsDistinct(state.clubs[0],state.clubs[1]),
      });
      """
      before,after=source.rsplit('})();',1)
      route.fulfill(response=res,body=before+diagnostic+'})();'+after)
    context.route(re.compile(r'/zombie-soccer-view\.js(?:\?.*)?$'),intercept)

def patch_crane(context):
    def intercept(route):
      res=route.fetch()
      source=res.text()
      diag="""
      window.__zzClawQA=async (key,model)=>{
       const tile=zombieArt.get(key),spec=window.ZZNewEnemySprites?.catalog[model];
       if(!tile||!spec)return {ready:false};
       const img=new Image();img.src=spec.files.main;await img.decode();
       const other=document.createElement('canvas');other.width=other.height=spec.cell;
       other.getContext('2d').drawImage(img,0,0,spec.cell,spec.cell,0,0,spec.cell,spec.cell);
       const a=tile.getContext('2d').getImageData(0,0,spec.cell,spec.cell).data,
         b=other.getContext('2d').getImageData(0,0,spec.cell,spec.cell).data;
       let mismatch=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])mismatch++;
       const pop=body.querySelector('.crane-prize-pop'),bounds=spriteBounds(key,tile,false,0);
       return {ready:true,mismatch,mask:C.shapes(key).length,sourceCell:spec.cell,
         bounds,prizeVisible:!!pop?.classList.contains('prize-visible')};
      };
      """
      before,after=source.rsplit('})();',1)
      route.fulfill(response=res,body=before+diag+'})();'+after)
    context.route(re.compile(r'/crane-ui\.js(?:\?.*)?$'),intercept)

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

def soccer(browser,stage,mobile,fail_asset=False,embedded=True):
    ctx=browser.new_context(viewport={'width':393 if mobile else 1000,'height':852 if mobile else 850},
                            device_scale_factor=2.625 if mobile else 1,is_mobile=mobile,has_touch=mobile)
    install_seed(ctx,save_fixture())
    patch_soccer(ctx,stage)
    if fail_asset:ctx.route(re.compile(r'/assets/ip/renewal-v2/(?:elites-new|bosses-new)/'),lambda route:route.abort())
    p=ctx.new_page();errors=[];p.on('pageerror',lambda exc:errors.append(str(exc)))
    if embedded:
      p=open_menu(p,mobile,errors);p.locator('#soccer-entry').click(timeout=90000)
      print('soccer clicked',flush=True)
      p.wait_for_function("""()=>[...document.querySelectorAll('iframe')].some(f=>f.contentWindow?.__zzSoccerQA?.().hasMatch)""",timeout=120000)
      f=next(f for f in p.frames if 'zombie-soccer.html' in f.url)
    else:
      p.goto(url+'/zombie-soccer.html',wait_until='domcontentloaded')
      f=p.main_frame
      f.wait_for_function('()=>window.__zzSoccerQA?.().hasMatch',timeout=120000)
    f.wait_for_function('()=>window.__zzSoccerQA?.().canvasVisible&&window.__zzSoccerQA?.().phase==="play"',timeout=120000)
    q=f.evaluate('window.__zzSoccerQA()');print('soccer reveal',q,flush=True);new=set(z['id'] for z in q['z'] if z['id'])
    assert len(q['z'])==10 and q['contrast'] and q['playing'] and q['canvasVisible'],q
    assert q['ready'] and set(q['draw'])>=new and set(q['shadow'])>=new,q
    assert q['keeps'][1]['width']<=q['keeps'][0]['width'] and 0<q['time']<=90,q
    if stage==1 or fail_asset:assert not new,q
    else:
      assert any(i.startswith('E') for i in new),q
      assert any(i.startswith('B') for i in new),q
    assert not errors,errors
    label=f'soccer-{stage}-'+('mobile' if mobile else 'desktop')+('-fallback' if fail_asset else '')
    p.screenshot(path=str(out/(label+'.png')))
    # Actual pause and shared options remain usable in the integrated mode.
    f.locator('#pause').click()
    f.wait_for_function('()=>window.__zzSoccerQA().paused')
    t=f.evaluate('window.__zzSoccerQA().time');p.wait_for_timeout(250)
    assert f.evaluate('window.__zzSoccerQA().time')==t
    ctx.close();return dict(label=label,newIds=sorted(new),state=q,errors=errors)

def cabinet(browser,mobile,fail_asset=False):
    ctx=browser.new_context(viewport={'width':393 if mobile else 1000,'height':852 if mobile else 850},
                            device_scale_factor=2.625 if mobile else 1,is_mobile=mobile,has_touch=mobile)
    install_seed(ctx,save_fixture(True));patch_crane(ctx)
    if fail_asset:ctx.route(re.compile(r'/assets/ip/renewal-v2/(?:elites-new|bosses-new)/'),lambda route:route.abort())
    p=ctx.new_page();errors=[];p.on('pageerror',lambda exc:errors.append(str(exc)))
    p=open_menu(p,mobile,errors);p.locator('#radio-open').click(timeout=90000)
    print('claw clicked',flush=True)
    p.locator('#radio-dialog[open]').wait_for(timeout=90000)
    print('claw dialog open',flush=True)
    p.wait_for_function('()=>window.ZZProgression.garage().craneCaughtCounts["z_trash-bag"]===20',timeout=120000)
    g=p.evaluate("""()=>{const d=ZZProgression.garage(),c=ZZCrane;return {
      nuts:d.craneNuts,credits:d.craneCredits,tickets:d.tickets,rewards:d.crane.last?.rewards,
      count:c.catchCount(d,'z_trash-bag'),remaining:c.remainingStock(d,'z_trash-bag'),
      excludedFromRegular:c.stockPolicy(d,HEROES).zombies.indexOf('z_trash-bag')===-1,
      body:d.crane.bodies.map(v=>({id:v.id,serial:v.serial,look:c.visualKey(v.id,v.serial),shape:c.shapes(c.visualKey(v.id,v.serial)).length})),
      prizeIds:c.ZOMBIES.length
    }}""")
    print('claw reward',g,flush=True)
    assert g['nuts']==15 and g['credits']==0 and g['tickets']==10 and g['remaining']==0 and g['excludedFromRegular'],g
    assert g['prizeIds']==15 and g['count']==20 and len(g['body'])>=2,g
    assert g['rewards'][0]['id']=='z_trash-bag' and g['rewards'][0]['nuts']==3,g
    if not fail_asset:
      assert g['rewards'][0].get('look')=='z_trash-bag@E01',g
      assert any(b['look']=='z_volume-bag@E02' for b in g['body']),g
      assert any(b['look']=='z_trash_can@B01' for b in g['body']),g
      p.locator('.crane-prize-pop.prize-visible').wait_for(timeout=5000)
      assert canvas_has_alpha(p,'.crane-prize-pop')
      p.screenshot(path=str(out/('claw-mobile-prize.png' if mobile else 'claw-desktop-prize.png')))
      for key,model in [('z_trash-bag@E01','E01'),('z_volume-bag@E02','E02'),('z_trash_can@B01','B01')]:
       check=p.evaluate('([k,m])=>window.__zzClawQA(k,m)',[key,model]);assert check['ready'] and check['mismatch']==0 and check['mask']>20,check
    else:
      assert not g['rewards'][0].get('look','').endswith('@E01'),g
    assert canvas_has_alpha(p,'#claw-canvas')
    assert p.locator('#claw-drop').is_disabled(),'no-credit grab must remain disabled'
    assert not errors,errors
    label='claw-'+('mobile' if mobile else 'desktop')+('-fallback' if fail_asset else '')
    p.screenshot(path=str(out/(label+'.png')))
    if not fail_asset:
      # A real saved capture and the continuing cosmetic identities survive
      # reload. The init script seeds only once per context.
      p.locator('#radio-close').click()
      p.reload(wait_until='domcontentloaded',timeout=120000)
      # Mobile intentionally returns to the title after reload. The desktop
      # zzGameWindow=1 popup auto-enters the lobby.
      if mobile:p.locator('#boot-start').tap(timeout=120000)
      p.wait_for_selector('html.zz-boot-complete',timeout=120000,state='attached')
      p.locator('#radio-open').click(timeout=120000)
      p.locator('#radio-dialog[open]').wait_for(timeout=120000)
      check=p.evaluate("""()=>{const d=ZZProgression.garage();return {count:d.craneCaughtCounts['z_trash-bag'],nuts:d.craneNuts,
       looks:d.crane.bodies.map(v=>ZZCrane.visualKey(v.id,v.serial)),serials:d.crane.bodies.map(v=>v.serial)}}""")
      assert check['count']==20 and check['nuts']==15,check
      assert 'z_volume-bag@E02' in check['looks'] and 'z_trash_can@B01' in check['looks'],check
      assert 'qa-elite~E02' in check['serials'] and 'qa-boss~B01' in check['serials'],check
      for key,model in [('z_volume-bag@E02','E02'),('z_trash_can@B01','B01')]:
       pixel_test=p.evaluate('([k,m])=>window.__zzClawQA(k,m)',[key,model])
       assert pixel_test['ready'] and pixel_test['mismatch']==0 and pixel_test['mask']>20,pixel_test
      print('claw reload exact same art and saved serials',check,flush=True)
      p.screenshot(path=str(out/(label+'-reload.png')))
    ctx.close();return dict(label=label,state=g,errors=errors)

reports=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  cases=[
   ('soccer-early-desktop',soccer,(1,False,False,True)),
   ('soccer-late-mobile',soccer,(8,True,False,True)),
   ('soccer-fallback',soccer,(8,True,True,False)),
   ('claw-mobile',cabinet,(True,False)),
   ('claw-desktop',cabinet,(False,False)),
   ('claw-fallback',cabinet,(True,True)),
  ]
  for name,fn,args in cases:
   if a.scenario and a.scenario!=name:continue
   print('SCENARIO',name,flush=True)
   try:
    r=fn(browser,*args);reports.append(r);print('PASS',r['label'],flush=True)
   except Exception:
    for ci,ctx in enumerate(browser.contexts):
     for pi,page in enumerate(ctx.pages):
      try:
       print('FAILURE PAGE',page.url,page.evaluate("()=>({ready:document.readyState,classes:document.documentElement.className,visible:Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth&&b.offsetHeight).map(b=>b.id||b.textContent.slice(0,30)).slice(0,24)})"),flush=True)
       page.screenshot(path=str(out/(f'{name}-failure-{ci}-{pi}.png')),timeout=12000)
      except Exception as exc:print('failure capture',str(exc),flush=True)
    raise
  browser.close()
finally:
 server.shutdown()
 (out/'mode-qa.json').write_text(json.dumps({'fixture_only':True,'physical_device_fps_verified':False,'reports':reports},indent=2),encoding='utf8')
assert len(reports)==(1 if a.scenario else 6)
