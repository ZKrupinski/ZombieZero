"""Validate staged elite resources from repo root, then actual isolated browser playback."""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import json,hashlib
root=Path('dist/assets/ip/renewal-v2/elites-new').resolve()
manifest=json.loads((root/'manifest.json').read_text())
models=manifest['models']
assert len(models)>0 and len({m['id'] for m in models})==len(models)
def hash_file(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def test_cell(im,c,r,n):
 tile=im.crop((c*n,r*n,(c+1)*n,(r+1)*n))
 b=tile.getchannel('A').getbbox()
 return b
for m in models:
 base=root/(m['id']+'-'+m['name'])
 meta=json.loads((base/'meta.json').read_text())
 assert meta['id']==m['id'] and not meta['qa']['clipping_or_blank_errors'],m['id']
 assert meta['pivot'][0]==84 and 0<meta['pivot'][1]<168
 if 'ground_contact_px' in meta:
  assert 0<meta['ground_contact_px'][0]<168 and 0<meta['ground_contact_px'][1]<168
 for f,sha in meta['sha256'].items():assert hash_file(base/f)==sha,(m['id'],f)
 for f,size,rows,cell in [('atlas.png',(1344,1176),7,168),('critical.png',(1344,168),1,168),('signature-props.png',(384,96),1,96)]:
  im=Image.open(base/f);assert im.size==size and im.mode=='RGBA',(m['id'],f)
  for r in range(rows):
   for c in range(size[0]//cell):
    b=test_cell(im,c,r,cell)
    if (f=='critical.png' or f=='atlas.png' and r==6) and c==7:assert b is None
    else:assert b and min(b[0],b[1],cell-b[2],cell-b[3])>=1,(m['id'],f,r,c,b)
 print('ALPHA',m['id'],'verified')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(args=['--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True)
  failures=[];page.on('pageerror',lambda e:failures.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/preview.html')
  page.wait_for_function('(n)=>document.querySelectorAll(".card").length===n',arg=len(models),timeout=90000)
  for row in ['idle','front','left','right','attack','hit','death','critical']:
   page.select_option('#row',row);page.wait_for_timeout(100)
   # DOM and pixel checks at the requested game draw rectangle, full 56x56.
   state=page.evaluate("""()=>Array.from(document.querySelectorAll('.card')).map(card=>{
      const c=card.querySelectorAll('canvas')[1],pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      return {width:c.width,height:c.height,painted:pixels.some((n,i)=>i%4===3&&n>0)};})""")
   assert all(s['width']==56 and s['height']==56 and s['painted'] for s in state),(row,state)
   assert not failures,failures
  print('BROWSER',len(models),'models x 8 independently loaded motion rows, exact 56px full-cell rendering')
  page.select_option('#row','attack');page.wait_for_timeout(700)
  page.screenshot(path='elite-staging-proof.png',full_page=True)
  browser.close()
finally:server.shutdown()
