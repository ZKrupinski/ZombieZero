import os,functools,http.server,threading,json
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':450,'height':710},device_scale_factor=2,service_workers='block')
 p.route('**/comic-qa.html',lambda route:route.fulfill(content_type='text/html; charset=utf-8',body='<html><head><meta charset="utf-8"><link rel="stylesheet" href="comic-layer.css"><script src="comic-layout.js"></script><script src="comic-copy.js"></script><script src="comic-layer.js"></script></head><body style="margin:0;background:black"></body></html>'))
 p.goto(BASE+'/comic-qa.html')
 report=p.evaluate("""async()=>{const results=[];for(const [w,h] of [[450,710],[360,640],[675,1065]]){for(const lang of ['ko','en','ja'])for(const [stage,page] of Object.entries(ZZComicLayout)){if(!page.regions.some(r=>r.kind==='sub'))continue;
 window.ZZLocale={language:lang};const panel=document.createElement('div');panel.style.cssText='display:flex;align-items:center;justify-content:center;width:'+w+'px;height:'+h+'px;position:fixed;inset:0';document.body.append(panel);const img=document.createElement('img');const s=ZZComicLayer.mount(panel,img,stage);await s.ready();
 const el=panel.querySelector('.zz-comic-letter.sub'),inner=el.firstElementChild,box=el.getBoundingClientRect(),ink=inner.getBoundingClientRect(),fs=parseFloat(getComputedStyle(inner).fontSize),style=getComputedStyle(inner);
 results.push({w,h,stage,lang,copy:inner.textContent,fs,ratio:fs/parseFloat(getComputedStyle(el).fontSize),width:ink.width/box.width,height:ink.height/box.height,overflow:inner.scrollWidth-inner.clientWidth,clip:Math.min(ink.left-box.left,box.right-ink.right,ink.top-box.top,box.bottom-ink.bottom),stroke:style.webkitTextStrokeWidth,whiteSpace:style.whiteSpace,font:style.fontFamily});
 s.destroy();panel.remove();}}return results}""")
 failures=[x for x in report if x['clip']<-.1 or x['overflow']>1 or float(x['stroke'].replace('px',''))<=0]
 print('cases',len(report),'failures',failures[:10], 'stage9', [x for x in report if x['stage']=='9' and x['w']==450],flush=True)

 # The reported Korean stage 09 must use a substantially larger, heavier display face.
 target=next(x for x in report if x['stage']=='9' and x['w']==450 and x['lang']=='ko')

 out=Path('comic-subtitle-proof');out.mkdir(exist_ok=True)
 (out/'report.json').write_text(json.dumps(report,indent=2))
 p.evaluate("""async()=>{window.ZZLocale={language:'ko'};const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:black';document.body.append(panel);const img=document.createElement('img');const s=ZZComicLayer.mount(panel,img,9);img.src=s.art||'assets/stages/comics/stage-09.jpg';await img.decode();await s.ready();}""")
 p.screenshot(path=str(out/'stage9-after.png'))
 assert len(report)==414 and not failures
 assert target['copy']=='생수통의 역습!',target
 assert target['fs']>=(710*420/746)*.04114*1.35,target
 assert target['width']>=.76,target
 # Exercise the game's actual stage 9 comic entry on a fresh mobile context.
 # Title-to-selection and normal campaign transitions are separately covered
 # by the real-screen transition smoke. Seed just the current stage here.
 p.close()
 ctx=b.new_context(viewport={'width':450,'height':710},device_scale_factor=2,is_mobile=True,has_touch=True,locale='ko-KR',service_workers='block')
 p=ctx.new_page()
 p.goto(BASE+'/?lang=ko',wait_until='load',timeout=120000)
 p.wait_for_function("typeof showCampaignComic==='function'&&window.ZZComicLayer&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
 p.evaluate("()=>{runMode='campaign';wave=9;mode='playing';showCampaignComic();}")
 p.wait_for_function("mode==='stageComic'&&document.querySelector('.zz-comic-sheet')?.style.opacity==='1'&&ZZScreenFX.phase()==='idle'",timeout=30000)
 assert p.locator('.zz-comic-letter.sub').inner_text().strip()=='생수통의 역습!'
 p.screenshot(path=str(out/'stage9-actual.png'))
 b.close()
