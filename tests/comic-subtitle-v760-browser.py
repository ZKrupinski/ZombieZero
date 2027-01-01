"""All authored comic layers, all locales/sizes, plus actual visible artwork.
Proof captures every page and all 20 localizable SFX windows.
"""
import os,functools,http.server,threading,json,io
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}'
out=Path('comic-subtitle-proof');out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':450,'height':710},device_scale_factor=1,service_workers='block')
 p.route('**/comic-qa.html',lambda route:route.fulfill(content_type='text/html; charset=utf-8',body='<html><head><meta charset="utf-8"><link rel="stylesheet" href="comic-layer.css"><script src="comic-layout.js"></script><script src="comic-copy.js"></script><script src="comic-layer.js"></script></head><body style="margin:0;background:black"></body></html>'))
 p.goto(BASE+'/comic-qa.html')
 report=p.evaluate("""async()=>{const results=[];for(const [w,h] of [[450,710],[360,640],[675,1065]]){for(const lang of ['ko','en','ja'])for(const [stage,page] of Object.entries(ZZComicLayout)){
 window.ZZLocale={language:lang};const panel=document.createElement('div');panel.style.cssText='display:flex;align-items:center;justify-content:center;width:'+w+'px;height:'+h+'px;position:fixed;inset:0';document.body.append(panel);const img=document.createElement('img');const s=ZZComicLayer.mount(panel,img,stage);await s.ready();
 for(const el of panel.querySelectorAll('.zz-comic-letter')){
 const inner=el.firstElementChild,box=el.getBoundingClientRect(),ink=inner.getBoundingClientRect(),fs=parseFloat(getComputedStyle(inner).fontSize),style=getComputedStyle(inner);
 results.push({w,h,stage,lang,id:el.dataset.line,kind:el.classList.contains('fx')?'fx':el.classList.contains('sub')?'sub':'speech',copy:inner.textContent,fs,ratio:fs/parseFloat(getComputedStyle(el).fontSize),width:ink.width/box.width,height:ink.height/box.height,overflow:inner.scrollWidth-inner.clientWidth,clean:el.classList.contains('fx')?panel.querySelectorAll('.zz-comic-clean-patch:not([hidden])').length:null,clip:Math.min(ink.left-box.left,box.right-ink.right,ink.top-box.top,box.bottom-ink.bottom),stroke:style.webkitTextStrokeWidth,whiteSpace:style.whiteSpace,font:style.fontFamily,fx:el.dataset.fx||null,angle:Number(el.dataset.bubbleAngle||0),safeInset:el.dataset.safeInset===undefined?null:Number(el.dataset.safeInset)});
 }s.destroy();panel.remove();}}return results}""")
 failures=[x for x in report if (x['kind']!='speech' and x['clip']<-.1) or x['overflow']>__import__('math').ceil(x['fs']*.16)+1 or float(x['stroke'].replace('px',''))<=0]
 small=sorted([x for x in report if x['w']==360],key=lambda x:x['fs'])[:20]
 target=next(x for x in report if x['stage']=='9' and x['w']==450 and x['lang']=='ko' and x['kind']=='sub')
 print('cases',len(report),'failures',failures[:10],'smallest',[(x['id'],x['lang'],round(x['fs'],1)) for x in small],'stage9',target,flush=True)
 (out/'report.json').write_text(json.dumps(report,indent=2))
 assert len(report)==1836 and not failures
 unsafe=[x for x in report if x['kind']=='speech' and (x['safeInset'] is None or x['safeInset']<.5)]
 assert not unsafe,unsafe[:15]
 tilted=[x for x in report if x['stage']=='8' and x['kind']=='speech']
 assert len(tilted)==27 and all(-10<x['angle']<-4 for x in tilted),tilted
 print('PASS all speech polygons and original stage 8 tilt',flush=True)
 assert target['copy']=='생수통의 역습!',target
 assert target['fs']>=(710*420/746)*.04114*1.35,target
 assert target['width']>=.76,target
 assert all(x['fx'] and x['clean']>0 for x in report if x['kind']=='fx')
 assert min(x['fs'] for x in report if x['w']==450 and x['id']=='comic.08.p2.sfx.01')>=18
 assert min(x['fs'] for x in report if x['w']==360)>=8,small
 assert min(x['fs'] for x in report if x['w']==450 and x['stage']=='8' and x['lang']=='en' and x['kind']=='speech')>=15
 assert min(x['fs'] for x in report if x['w']==450 and x['id']=='comic.08.p2.sfx.01' and x['lang']=='ja')>=24
 print('PASS all 50 pages × 3 languages × 3 actual view sizes',flush=True)
 # Full actual illustrations, all pages. Save contact sheets plus large stage 8.
 p.set_viewport_size({'width':360,'height':640})
 for lang in ('ko','en','ja'):
  sheet=Image.new('RGB',(180*5,332*10),'#101016');draw=ImageDraw.Draw(sheet)
  fxsheet=Image.new('RGB',(240*4,150*6),'#17151e');fd=ImageDraw.Draw(fxsheet);fxn=0
  for stage in range(1,51):
   info=p.evaluate("""async({lang,stage})=>{window.__comicProof?.destroy();document.body.replaceChildren();window.ZZLocale={language:lang};const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:black';document.body.append(panel);const img=document.createElement('img');const s=ZZComicLayer.mount(panel,img,stage);window.__comicProof=s;img.src=s.art||'assets/stages/comics/stage-'+String(stage).padStart(2,'0')+([10,11].includes(stage)?'.png':'.jpg');await img.decode();await s.ready();let r=panel.querySelector('.zz-comic-sheet').getBoundingClientRect();let fx=Array.from(panel.querySelectorAll('.zz-comic-letter.fx')).map(el=>{const a=el.getBoundingClientRect();return {left:a.left,top:a.top,right:a.right,bottom:a.bottom,id:el.dataset.line}});return {r:{left:r.left,top:r.top,right:r.right,bottom:r.bottom},fx}}""",{'lang':lang,'stage':stage})
   shot=Image.open(io.BytesIO(p.screenshot(scale='css'))).convert('RGB')
   r=info['r'];crop=shot.crop((round(r['left']),round(r['top']),round(r['right']),round(r['bottom'])))
   thumb=crop.copy();thumb.thumbnail((180,310));i=stage-1;sheet.paste(thumb,(i%5*180+(180-thumb.width)//2,i//5*332));draw.text((i%5*180+5,i//5*332+312),f'STAGE {stage:02}',fill='white')
   for fx in info['fx']:
    im=shot.crop((max(0,int(fx['left'])-12),max(0,int(fx['top'])-12),min(shot.width,int(fx['right'])+12),min(shot.height,int(fx['bottom'])+12)))
    im=im.resize((im.width*2,im.height*2));im.thumbnail((232,126));fxsheet.paste(im,(fxn%4*240+(240-im.width)//2,fxn//4*150));fd.text((fxn%4*240+6,fxn//4*150+128),fx['id'],fill='white');fxn+=1
   if stage in (8,9,49,50):crop.save(out/f'stage-{stage:02}-{lang}-mounted.png')
  sheet.save(out/f'all-pages-{lang}.jpg',quality=88);fxsheet.save(out/f'all-sfx-{lang}.jpg',quality=94)
  print('PASS actual art',lang,'50 pages',fxn,'SFX',flush=True)
  assert fxn==20
 p.close()
 # Real live entry, not simply isolated mount. Verify requested stage08 every locale.
 for lang in ('ko','en','ja'):
  ctx=b.new_context(viewport={'width':450,'height':710},device_scale_factor=2,is_mobile=True,has_touch=True,locale={'ko':'ko-KR','en':'en-US','ja':'ja-JP'}[lang],service_workers='block')
  p=ctx.new_page()
  p.goto(BASE+'/?lang='+lang,wait_until='load',timeout=120000)
  p.wait_for_function("typeof showCampaignComic==='function'&&window.ZZComicLayer&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
  p.evaluate("()=>{runMode='campaign';wave=8;mode='playing';showCampaignComic();}")
  p.wait_for_function("mode==='stageComic'&&document.querySelector('.zz-comic-sheet')?.style.opacity==='1'&&ZZScreenFX.phase()==='idle'",timeout=45000)
  assert p.locator('.zz-comic-clean-patch:not([hidden])').count()==1
  assert p.locator('.zz-comic-letter.fx').inner_text().strip()=={'ko':'파직!','en':'ZAP!','ja':'バチッ！'}[lang]
  p.screenshot(path=str(out/f'stage8-actual-{lang}.png'))
  for stage in (49,50):
   p.goto(BASE+'/?lang='+lang,wait_until='load',timeout=120000)
   p.wait_for_function("typeof showCampaignComic==='function'&&window.ZZComicLayer&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
   p.evaluate("stage=>{runMode='campaign';wave=stage;mode='playing';showCampaignComic();}",stage)
   p.wait_for_function("mode==='stageComic'&&document.querySelector('.zz-comic-sheet')?.style.opacity==='1'&&ZZScreenFX.phase()==='idle'",timeout=45000)
   assert p.locator('.zz-comic-mask:not([hidden])').count()==0
   assert p.locator('.zz-comic-letter').count()==4
   assert p.locator('.zz-comic-sheet>img').get_attribute('src')==f'assets/stages/comics/stage-{stage}.jpg?v=785'
   assert p.locator('.zz-comic-sheet>img').evaluate('img=>img.naturalWidth===866&&img.naturalHeight===1536')
   p.screenshot(path=str(out/f'stage{stage}-actual-{lang}.png'))
  ctx.close()
 b.close()
