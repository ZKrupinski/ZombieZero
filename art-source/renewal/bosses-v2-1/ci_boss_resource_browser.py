#!/usr/bin/env python3
"""Dedicated staging browser QA. Does NOT import game.js or alter live game logic.
Actual Chromium mobile logical Canvas 2D, current approved basic zombie compositor,
and existing stage background. Per-frame alpha bboxes checked against source manifests.
"""
import os,json,threading,http.server,socketserver,argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--repo',default='.');P.add_argument('--out',default='boss-qa-artifacts');A=P.parse_args()
root=Path(A.repo).resolve();out=Path(A.out).resolve();out.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):super().__init__(*a,directory=str(root),**k)
 def log_message(self,*a):pass
server=socketserver.ThreadingTCPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_address[1]}'
FIXTURE='''<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;background:#202b24}canvas{display:block;width:450px;height:710px;max-width:100vw;max-height:100vh}</style><canvas id="scene" width="450" height="710"></canvas><script src="/dist/assets/ip/renewal-v2/renewal_renderer.js"></script>'''
js=r"""
async ({id})=>{
 const root='/dist/assets/ip/renewal-v2/bosses-new/', walk='/dist/assets/ip/renewal-v2/walk/';
 const get=async u=>{const res=await fetch(u);if(!res.ok)throw Error(u+' '+res.status);return res.json()};
 const decode=async src=>{const im=new Image();im.src=src;await im.decode();return im};
 const m=await get(root+id+'/manifest.json'),img={};
 const start=performance.now();
 await Promise.all(Object.entries(m.atlases).map(async ([k,v])=>{img[k]=await decode(root+v.file);if(img[k].naturalWidth!==v.width||img[k].naturalHeight!==v.height)throw Error('dimensions '+id+' '+k)}));
 const decode_ms=performance.now()-start;
 const off=document.createElement('canvas'),q=off.getContext('2d',{willReadFrequently:true});
 let count=0,minMargin=Infinity;
 // Every cell is explicitly decoded/drawn/read back in real Chromium. No 0-opacity frames,
 // atlas-neighbour bleed or mismatch with the actual PNG alpha bounds from asset packing.
 for(const [kind,a] of Object.entries(m.atlases)){
  const cell=a.cell;off.width=cell;off.height=cell;
  for(let row=0;row<a.rows.length;row++)for(let f=0;f<8;f++){
   q.clearRect(0,0,cell,cell);q.drawImage(img[kind],f*cell,row*cell,cell,cell,0,0,cell,cell);
   const px=q.getImageData(0,0,cell,cell).data;let x0=cell,y0=cell,x1=0,y1=0,visible=0;
   for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
    const alpha=px[(y*cell+x)*4+3];
    if((x<2||y<2||x>=cell-2||y>=cell-2)&&alpha!==0)throw Error(id+' edge alpha '+kind+' '+row+' '+f);
    if(alpha>8){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);visible++;}
   }
   if(!visible)throw Error('blank '+id+' '+kind+' '+row+' '+f);
   const expected=a.frame_bbox[a.rows[row]+':'+f], actual=[x0,y0,x1,y1];
   if(actual.some((v,i)=>v!==expected[i]))throw Error('alpha bbox mismatch '+id+' '+a.rows[row]+':'+f+' '+actual+' expected '+expected);
   minMargin=Math.min(minMargin,x0,y0,cell-x1,cell-y1);count++;
  }
 }
 // Single-boss preload scenario, current production basic zombie renderer (not a drawn mock);
 // packed immutable cels of two actual modular mascot looks for 16 surrounding zombies.
 const baseManifest=await get(walk+'manifest.json');
 const renderer=await ZZRenewalCatalog.load(baseManifest,n=>walk+n,{outfitIds:[1],maxBytes:1024*1024});
 const variants=[{outfit:1,face:4,hair:1,skin:1},{outfit:1,face:16,hair:19,skin:1}];
 await renderer.warmPackedSprites(variants,['front','left','right']);
 const background=await decode('/dist/assets/stages/bg-01.webp');
 const c=document.getElementById('scene'),ctx=c.getContext('2d');
 const rawDraw=ctx.drawImage.bind(ctx);let drawCalls=0;ctx.drawImage=(...a)=>{drawCalls++;return rawDraw(...a)};
 const clips={idle:['main',0],front:['main',1],left:['main',2],right:['right',0],attack:['actions',0],special_b:['actions',1],hit:['main',3],death:['main',4],critical:['actions',2]};
 function stamp(clip,f,withHud=true){
  drawCalls=0;ctx.clearRect(0,0,450,710);ctx.drawImage(background,0,0,450,710);
  for(let i=0;i<16;i++){
   const v=variants[i%2],dir=['front','left','right'][i%3],x=32+(i%7)*64,y=182+Math.floor(i/7)*66;
   // Existing game's approved foot-based current renderer and recommended game scale.
   if(!renderer.drawAtFoot(ctx,v,dir,(f+i)%8,x,y,baseManifest.recommended_game_scale))throw Error('current mascot renderer missing cell');
  }
  const [kind,row]=clips[clip],scale=m.suggested_cell_scale_at_game_height;
  const foot=[225,470],px=foot[0]-m.pivot[0]*scale,py=foot[1]-m.pivot[1]*scale;
  ctx.drawImage(img[kind],f*256,row*256,256,256,px,py,256*scale,256*scale);
  // Six independent prop sprites, one bitmap draw each; multiple-color variants use rows.
  const p=m.atlases.props,pscale=m.proposed_event_contract.prop_suggested_display_px/128;
  for(let i=0;i<6;i++){
    const xx=64+i*64,yy=525+(i%2)*33;
    ctx.drawImage(img.props,((f+i)%8)*128,(i%p.rows.length)*128,128,128,xx-64*pscale,yy-64*pscale,128*pscale,128*pscale);
  }
  // Sample normal game ball silhouettes and trails without invoking gameplay physics.
  for(let i=0;i<6;i++){const xx=25+i*77,yy=606+Math.sin(f*.5+i)*20;ctx.strokeStyle='rgba(255,194,90,.75)';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(xx-15,yy-30);ctx.lineTo(xx,yy);ctx.stroke();ctx.fillStyle='#fff2c5';ctx.beginPath();ctx.arc(xx,yy,5,0,Math.PI*2);ctx.fill();}
  if(withHud){ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillRect(0,0,450,40);ctx.fillStyle='#fff6e5';ctx.font='bold 15px sans-serif';ctx.fillText(id+' '+m.name+' • '+clip.toUpperCase()+' '+(f+1)+'/8',12,25);}
  return drawCalls;
 }
 let times=[],draws=[];
 // Warm up browser raster before measure. This is logical draw cost, not physical FPS.
 for(let i=0;i<20;i++)stamp('front',i%8,false);
 for(let i=0;i<120;i++){const cc=['front','left','right','attack','special_b','hit','death','critical'][i%8],t=performance.now();draws.push(stamp(cc,i%8,false));times.push(performance.now()-t);}
 times.sort((a,b)=>a-b);
 stamp('attack',3);
 // Keep only one boss loaded at once; screenshot is taken by Python before navigating.
 window.__bossFixture={stamp,m};
 return {id,decoded_atlas_frames:count,min_alpha_margin:minMargin,decode_ms:Math.round(decode_ms),decoded_boss_bytes:Object.values(m.atlases).reduce((n,v)=>n+v.width*v.height*4,0),draw_image_count_range:[Math.min(...draws),Math.max(...draws)],js_draw_ms_p50:times[59],js_draw_ms_p95:times[113],current_basic_packed_hits:renderer.stats.packedHits,device_pixel_ratio:devicePixelRatio,logical_canvas:[c.width,c.height],scenario:'1 new boss, 16 existing renewed basic zombies, 6 actual props, 6 simulated ball silhouettes + stage background; no gameplay rules or device FPS'};
}
"""
errors=[];reports=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':450,'height':710},device_scale_factor=2.625,is_mobile=True,has_touch=True)
  page.on('pageerror',lambda e:errors.append(str(e)))
  for n in range(1,13):
   id=f'B{n:02}';page.goto(url+'/dist/assets/ip/renewal-v2/bosses-new/manifest.json')
   page.set_content(FIXTURE,wait_until='load')
   result=page.evaluate(js,{'id':id});reports.append(result)
   page.screenshot(path=str(out/f'{id}_mobile_attack_A.png'))
   page.evaluate("()=>window.__bossFixture.stamp('special_b',4)")
   page.screenshot(path=str(out/f'{id}_mobile_action_B.png'))
   page.evaluate("()=>window.__bossFixture.stamp('hit',1)")
   page.screenshot(path=str(out/f'{id}_mobile_hit.png'))
   page.evaluate("()=>window.__bossFixture.stamp('death',4)")
   page.screenshot(path=str(out/f'{id}_mobile_death.png'))
   print(id,result,flush=True)
  b.close()
finally:server.shutdown()
assert not errors,errors
assert len(reports)==12 and sum(x['decoded_atlas_frames'] for x in reports)==1024
assert all(x['logical_canvas']==[450,710] and x['current_basic_packed_hits']>0 for x in reports)
summary={'all_12_models':True,'decoded_atlas_frames':sum(x['decoded_atlas_frames'] for x in reports),'actual_chromium_mobile_logical_canvas':True,'gameplay_integration':False,'physical_device_fps_verified':False,'reports':reports,'page_errors':errors}
(out/'browser_qa.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print('BOSS STAGING BROWSER QA PASSED',flush=True)
