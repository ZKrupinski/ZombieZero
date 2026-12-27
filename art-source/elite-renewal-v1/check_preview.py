"""Validate staged elite resources from repo root, then actual isolated browser playback."""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import json,hashlib,math
root=Path('dist/assets/ip/renewal-v2/elites-new').resolve()
manifest=json.loads((root/'manifest.json').read_text())
models=manifest['models'];sockets=json.loads((root/'signature-sockets.json').read_text())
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
 event=sockets[m['id']];assert event['frame']==3 and event['sockets']
 assert all(0<=v<=168 for s in event['sockets'] for v in s['cell_px']),(m['id'],'socket')
 if manifest.get('complete'):assert meta['ground_contact_px']==event['neutral_feet_contact_px'] and meta['attack']['active_pose_sockets']==event['sockets']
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
 # Frame distinctness and phase-matched facing continuity at actual draw scale.
 atlas=Image.open(base/'atlas.png').convert('RGBA')
 centroids={}
 for r in range(7):
  cells=[atlas.crop((c*168,r*168,(c+1)*168,(r+1)*168)) for c in range(8)]
  hashes={hashlib.sha256(c.tobytes()).hexdigest() for c in cells}
  assert len(hashes)>=(5 if r<4 else 6),(m['id'],r,len(hashes))
  if r<4:
   xy=[]
   for cell in cells:
    mask=cell.getchannel('A');weighted=[(i%168,i//168,a) for i,a in enumerate(mask.getdata()) if a>=100];total=sum(v[2] for v in weighted);xy.append((sum(v[0]*v[2] for v in weighted)/total,sum(v[1]*v[2] for v in weighted)/total))
   centroids[r]=xy
   step=max(math.dist(xy[i],xy[(i+1)%8])/3 for i in range(8));assert step<5,(m['id'],r,'walk temporal step px',step)
 for r in [2,3]:
  delta=max(math.dist(centroids[1][i],centroids[r][i])/3 for i in range(8));assert delta<10,(m['id'],r,'facing center delta px',delta)
 print('ALPHA',m['id'],'verified; unique poses and centroid bounds OK')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=root.parents[3]))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(args=['--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True)
  failures=[];page.on('pageerror',lambda e:failures.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/assets/ip/renewal-v2/elites-new/preview.html')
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
  # Isolated sprite workload: 3 current species, 144 rendered enemies,
  # 6 diagnostic balls, same full-cell dimensions and drawImage crop as game.
  # This measures CI browser rendering only (not gameplay/Android FPS).
  pressure=page.evaluate("""async()=>{const m=await fetch('manifest.json').then(r=>r.json());
    const selected=[m.models[0],m.models[Math.floor(m.models.length/2)],m.models.at(-1)];
    const load=src=>new Promise((ok,bad)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=bad;i.src=src});
    const imgs=await Promise.all(selected.map(v=>load(v.id+'-'+v.name+'/atlas.png')));
    const fallback=await load('missing-test-new-asset.png').catch(()=>load('../../v2/elites/trash-bag-v145.png'));
    const c=document.createElement('canvas');c.width=450;c.height=710;document.body.replaceChildren(c);const x=c.getContext('2d');
    x.drawImage(fallback,0,0,168,168,0,0,56,56);
    const fallbackPaint=x.getImageData(0,0,56,56).data.some((n,i)=>i%4===3&&n>0);
    let draws=[],intervals=[],last=0,count=0;
    await new Promise(resolve=>{function f(now){if(last)intervals.push(now-last);last=now;let t=performance.now();x.clearRect(0,0,450,710);x.fillStyle='#27313c';x.fillRect(0,0,450,710);
     for(let j=0;j<144;j++){const im=imgs[j%3],row=1+(j%3),col=(Math.floor(now/125)+j)%8,px=(j%12)*35-3,py=Math.floor(j/12)*53+22;
      x.drawImage(im,col*168,row*168,168,168,px,py,56,56)}
     for(let j=0;j<6;j++){x.beginPath();x.arc((now*.08+j*65)%450,30+(now*.11+j*102)%650,7,0,Math.PI*2);x.fillStyle=['#ef9263','#d8f8ff','#ffe281'][j%3];x.fill()}
     draws.push(performance.now()-t);if(++count<120)requestAnimationFrame(f);else resolve()}requestAnimationFrame(f)})
    const quant=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.floor((a.length-1)*q)];return {draws:count,actors:144,balls:6,loadedSpecies:imgs.length,fallbackPaint,frameMedian:quant(intervals,.5),frameP95:quant(intervals,.95),drawP95:quant(draws,.95)}
  }""")
  assert pressure['draws']==120 and pressure['actors']==144 and pressure['loadedSpecies']==3 and pressure['fallbackPaint'],pressure
  assert not failures,failures
  print('ISOLATED DRAW LOAD (not gameplay or physical-device FPS)',pressure)
  browser.close()
finally:server.shutdown()
