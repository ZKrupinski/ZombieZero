"""Real title-lobby checkpoint badge + dialog image/geometry at narrow mobile and PC."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE=os.getenv("ZZ_TEST_URL","http://127.0.0.1:4187")
OUT=Path(os.getenv("ZZ_TEST_OUTPUT","/tmp/zz-stage-checkpoint"));OUT.mkdir(parents=True,exist_ok=True)
MODES={'campaign':'start','mini':'mini-horde','fortress':'fortress-horde','endless':'endless'}
SEED="""()=>{
 const p=ZZProgression;
 for(const mode of ['campaign','mini','fortress','endless']){
  p.startRun(mode);p.grant('wave',3,10,0);p.finishRun(0,0,'ace');
  p.startRun(mode);
  if(!p.saveCheckpoint({mode,hero:'ace',wave:mode==='endless'?53:2,lives:2,score:1450,seconds:10,
   citizens:Array.from({length:18},(_,identity)=>({identity,alive:identity!==0,absent:0})),extras:{}}))throw Error('fixture '+mode);
  p.suspendRun();
 }
 endlessUI();updateCheckpointControls();
}"""
def boot(page,desktop=False):
 page.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
 if desktop:
  # The real PC launcher opens a separate window, which auto-enters selection.
  # Never wait for the launcher itself to hide its own title.
  with page.expect_popup(timeout=30000) as popup_info:
   page.locator('#boot-start').click(timeout=90000)
  page=popup_info.value
  page.wait_for_load_state('domcontentloaded',timeout=90000)
  assert 'zzGameWindow=1' in page.url,page.url
 else:
  page.locator('#boot-start').click(timeout=90000)
 page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
 return page
def inspect(page,size):
 info=page.evaluate("""async (ids)=>{
  const files=['frame','resume','new','gold','blue'];
  await Promise.all(files.map(file=>{let i=new Image();i.src='assets/ui/checkpoint-arcade/'+file+'.webp';return i.decode()}));
  return ids.map(id=>{
   const b=document.getElementById(id),p=getComputedStyle(b,'::before'),r=b.getBoundingClientRect();
   const w=parseFloat(p.width),h=parseFloat(p.height),top=parseFloat(p.top),right=parseFloat(p.right);
   return {id,tag:b.dataset.checkpoint,aria:b.getAttribute('aria-description'),content:p.content,art:p.backgroundImage,
     transform:p.transform,w,h,inside:top>=0&&right>=0&&top+h<=r.height+.5&&right+w<=r.width+.5,visible:p.display!=='none'&&p.visibility!=='hidden'&&r.width>0,
     rect:[r.x,r.y,r.width,r.height]};
  })
 }""",list(MODES.values()))
 assert all(x['tag']=='true' and x['aria'] and x['inside'] and x['visible'] and x['transform']=='none' and x['w']>=17 and x['h']>=17 and '/resume.webp' in x['art'] for x in info),(size,info)
 assert not page.locator('#soccer-entry').get_attribute('data-checkpoint')
 print('PASS badges',size,info,flush=True)
 page.screenshot(path=str(OUT/f'checkpoint-badges-{size}.png'))
 for mode,id in MODES.items():
  # Open by clicking actual button; never change the fixture.
  page.locator('#'+id).click(timeout=30000)
  dlg=page.locator('#zz-checkpoint-dialog');dlg.wait_for(timeout=15000)
  for lang in (['ko','en','ja'] if mode=='campaign' else ['ko']):
   if lang!='ko':
    dlg.locator('button').nth(2).click()
    page.evaluate("lang=>ZZLocale.setChoice(lang)",lang)
    page.locator('#'+id).click(timeout=30000);dlg.wait_for(timeout=15000)
   dlg.evaluate("d=>Promise.allSettled(d.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished))")
   geom=dlg.evaluate("""d=>{
     const r=d.getBoundingClientRect(),data=d.querySelector('.checkpoint-data'),range=document.createRange();
     range.selectNodeContents(data);
     const rs=[...range.getClientRects()].filter(x=>x.width>1),b=data.getBoundingClientRect();
     const buttons=[...d.querySelectorAll('button')];
     return {inside:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,scroll:d.scrollHeight>d.clientHeight+1,
       rows:new Set(rs.map(x=>Math.round(x.top))).size,textInside:rs.every(x=>x.left>=b.left-.5&&x.right<=b.right+.5),
       frame:getComputedStyle(d).borderImageSource,
       bg:buttons.slice(0,2).map(x=>getComputedStyle(x).backgroundImage),
       icons:buttons.slice(0,2).map(x=>getComputedStyle(x,'::before').backgroundImage),
       buttons:buttons.map(x=>x.getBoundingClientRect().height)};
   }""")
   assert geom['inside'] and not geom['scroll'] and geom['rows']==2 and geom['textInside'] and min(geom['buttons'])>=34 and '/frame.webp' in geom['frame'],(size,mode,lang,geom)
   assert all('/'+f+'.webp' in a for a,f in zip(geom['bg'],['gold','blue'])) and all('/'+f+'.webp' in a for a,f in zip(geom['icons'],['resume','new'])),geom
   dlg.screenshot(path=str(OUT/f'checkpoint-dialog-{size}-{mode}-{lang}.png'))
   print('PASS dialog',size,mode,lang,geom,flush=True)
  dlg.locator('button').nth(2).click()
  page.evaluate("ZZLocale.setChoice('ko')")
 assert page.evaluate("Object.keys({campaign:0,mini:0,fortress:0,endless:0}).every(id=>ZZProgression.checkpoint(id)?.score===1450)")
def earned_rank_badge(page,size,mobile,count):
 # Only this disposable fixture is populated with all (or four) earned ranks.
 page.evaluate("""count=>{const k='zz-growth-v1',data=JSON.parse(localStorage.getItem(k));
 data.endlessProgress={version:1,levels:Object.fromEntries(ZZEndlessGrowth.defs.slice(0,count).map(d=>[d.id,d.id==='attack'?3:1]))};
 localStorage.setItem(k,JSON.stringify(data))}""",count)
 page.reload(wait_until='domcontentloaded',timeout=120000)
 page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
 if mobile:page.locator('#boot-start').click(timeout=90000)
 page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
 page.locator('#endless').click(timeout=30000)
 page.locator('#zz-checkpoint-dialog .checkpoint-primary').click(timeout=15000)
 page.wait_for_function("mode==='playing'&&runMode==='endless'&&ZZScreenFX.phase()==='idle'",timeout=90000)
 badge=page.locator('#endless-rank-hud');badge.wait_for(timeout=15000)
 assert badge.locator(':scope > b').count()==0 and 'E+' not in badge.inner_text()
 assert badge.locator('.eg-hud-set').count()==2
 assert badge.locator('.eg-hud-set').first.locator('.eg-hud-item small').all_inner_texts()==['3']+['1']*(count-1)
 assert str(count) in badge.get_attribute('aria-label')
 dims=badge.evaluate("""b=>{const r=b.getBoundingClientRect(),s=document.querySelector('.stage').getBoundingClientRect(),
 lane=b.querySelector('.eg-hud-lane'),track=b.querySelector('.eg-hud-marquee'),sets=[...track.children];
 return {inside:r.left>=s.left&&r.right<=s.right&&r.top>=s.top&&r.bottom<=s.bottom,
 scroll:b.scrollWidth>b.clientWidth+1,lane:lane.clientWidth,track:track.scrollWidth,width:r.width,
 clip:getComputedStyle(lane).overflowX,anim:getComputedStyle(track).animationName,
 equal:sets[0].scrollWidth===sets[1].scrollWidth,
 icons:[...sets[0].querySelectorAll('.eg-icon')].map(x=>getComputedStyle(x).backgroundImage)} }""")
 assert dims['inside'] and not dims['scroll'] and dims['lane']<=72 and dims['track']>dims['lane'] and dims['width']<=84.5 and dims['clip']=='hidden' and dims['anim']=='eg-rank-scroll' and dims['equal'],dims
 assert all('/endless-exclusive/' in x for x in dims['icons'][:min(count,6)])
 assert all('/endless-exclusive/' not in x for x in dims['icons'][6:])
 # Explicitly decode every new bitmap, including the capped-heal option.
 images=page.evaluate("""async ()=>{
  const files=['strike','wide-racket','turbo','stopwatch','toxin-filter','extra-life','recovery'];
  return await Promise.all(files.map(async f=>{const i=new Image();i.src='assets/ui/endless-exclusive/'+f+'.webp';await i.decode();return [i.naturalWidth,i.naturalHeight]}))
 }""")
 assert images==[[192,192]]*7,images
 track=badge.locator('.eg-hud-marquee')
 a=track.evaluate("x=>getComputedStyle(x).transform")
 page.screenshot(path=str(OUT/f'endless-scroll-{size}-{count}-a.png'))
 page.wait_for_timeout(650)
 b=track.evaluate("x=>getComputedStyle(x).transform")
 page.screenshot(path=str(OUT/f'endless-scroll-{size}-{count}-b.png'))
 assert a!=b,(size,count,a,b)
 page.emulate_media(reduced_motion='reduce')
 assert track.evaluate("x=>getComputedStyle(x).animationName")=='none'
 badge.click();detail=page.locator('#endless-rank-detail');detail.wait_for(timeout=15000)
 assert detail.locator('.eg-detail-grid button').count()==count
 assert all(detail.locator('.eg-detail-grid button').evaluate_all("nodes=>nodes.map(x=>x.getAttribute('aria-label'))"))
 assert detail.locator('.eg-exclusive').count()==min(count,6)
 detail.locator('.eg-detail-grid button').nth(3).click()
 assert '8%' in detail.locator('p').inner_text()
 detail.screenshot(path=str(OUT/f'endless-scroll-{size}-{count}-detail.png'))
 detail.locator('.eg-reload').click()
 assert page.evaluate("ZZEndlessGrowth.level('attack')===3&&ZZEndlessGrowth.level('duration')===1")
 print('PASS icon-only Endless marquee, smooth move, clipping, reduced motion, all detail options',size,count,dims,flush=True)
 # Reset motion preference for following contexts.
 page.emulate_media(reduced_motion='no-preference')

with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('ZZ_CHROMIUM_PATH') or None,args=['--disable-dev-shm-usage','--no-sandbox'])
 storage=None
 for size,mobile,w,h in [('320',True,320,640),('390',True,390,844),('675',False,675,1065)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,service_workers='block',locale='ko',storage_state=storage,screen={'width':w,'height':h} if mobile else {'width':1920,'height':1200})
  errors=[];ctx.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
  page=ctx.new_page();page=boot(page,desktop=not mobile)
  if storage is None:page.evaluate(SEED);storage=ctx.storage_state()
  inspect(page,size)
  if size=='320':earned_rank_badge(page,size,mobile,4)
  else:earned_rank_badge(page,size,mobile,28)
  assert not errors,errors
  ctx.close()
 browser.close()
