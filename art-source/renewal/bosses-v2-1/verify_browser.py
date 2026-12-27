"""Headless Chromium checks real image decode/canvas draw for all completed boss atlases."""
import argparse,json,threading,http.server,socketserver,os
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--deliverable',default='deliverable');P.add_argument('--chromium',default=None);A=P.parse_args();root=Path(A.deliverable).resolve()
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k): super().__init__(*a,directory=str(root),**k)
 def log_message(self,*a):pass
server=socketserver.TCPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
results=[]
try:
 with sync_playwright() as p:
  exe=A.chromium or ('/usr/lib/chromium/chromium' if Path('/usr/lib/chromium/chromium').is_file() else None)
  b=p.chromium.launch(executable_path=exe,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1180,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/qa/atlas_preview.html')
  page.wait_for_function('window.__qaReady || window.__qaError')
  if page.evaluate('window.__qaError'):raise RuntimeError(page.evaluate('window.__qaError'))
  for clip in ['idle','front','left','right','attack','special_b','hit','death','critical','prop0']:
   page.select_option('#clip',clip);page.wait_for_timeout(380)
   data=page.eval_on_selector_all('canvas','els=>els.map(c=>{const a=c.getContext("2d").getImageData(0,0,200,200).data;let n=0,z=0;for(let i=3;i<a.length;i+=4){if(a[i]>8)n++;else z++;}return [n,z];})')
   if not data or any(n<10 or z<10 for n,z in data):raise AssertionError((clip,data))
   results.append({'clip':clip,'actors':len(data),'visible_pixels_ranges':[min(x[0] for x in data),max(x[0] for x in data)]})
  page.select_option('#clip','idle');page.wait_for_timeout(100);page.screenshot(path=str(root/'qa'/'Browser_Atlas_Preview.png'),full_page=True)
  b.close()
  if errors:raise RuntimeError(errors)
finally:server.shutdown()
summary={'all_decoded':True,'all_clips_have_nonempty_transparent_canvas':True,'clips':results}
(root/'qa'/'browser_checks.json').write_text(json.dumps(summary,indent=2));print(json.dumps(summary))
