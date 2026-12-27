#!/usr/bin/env python3
"""Pack actual rendered boss poses as 256px shadow-free compatible atlas + extras.
This script never synthesizes or alters animation geometry. Downsamples supersampling,
packs, verifies cell alpha margins/decoded WebP, records hashes and pivots.
"""
import argparse,json,hashlib,os,shutil,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
P=argparse.ArgumentParser();P.add_argument('--frames',default='finalframes');P.add_argument('--out',default='deliverable');P.add_argument('--ids',default=','.join('B%02d'%i for i in range(1,13)));P.add_argument('--allow-partial',action='store_true');P.add_argument('--resume',action='store_true');A=P.parse_args()
src=Path(A.frames);dst=Path(A.out);runtime=dst/'runtime';masters=dst/'masters';qa=dst/'qa';model=dst/'models'
for p in [runtime,masters,qa,model]:p.mkdir(parents=True,exist_ok=True)
CLIPS={'main':['idle','front','left','hit','death'],'right':['right'],'actions':['attack','special_b','critical']}
heights={'B01':128,'B02':136,'B03':132,'B04':143,'B05':134,'B06':149,'B07':137,'B08':139,'B09':149,'B10':148,'B11':133,'B12':132}
ids=A.ids.split(',')
def bbox(img,th=8):
 return img.getchannel('A').point(lambda x:255 if x>th else 0).getbbox()
def load_cell(path,cell):
 im=Image.open(path).convert('RGBA')
 if im.size!=(cell,cell):
  if im.width<cell or im.height<cell:raise AssertionError(f'Undersized source: {path} {im.size}')
  # Lanczos handles subpixel silhouette; transparent compositing is premultiplied by Pillow.
  im=im.resize((cell,cell),Image.Resampling.LANCZOS)
 b=bbox(im)
 if not b:raise AssertionError(f'Blank: {path}')
 margin=min(b[0],b[1],cell-b[2],cell-b[3])
 if margin<3:raise AssertionError(f'Edge clip risk: {path} margin {margin}, box {b}')
 return im,b,margin
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def pack(id,kind,rows,cell=256):
 out=Image.new('RGBA',(cell*8,cell*len(rows)));bboxes={};margins=[];hashes={};different={}
 for y,clip in enumerate(rows):
  seen=set()
  for f in range(8):
   path=src/id/f'{clip}_{f:02}.png';im,b,margin=load_cell(path,cell)
   out.paste(im,(f*cell,y*cell))
   bboxes[f'{clip}:{f}']=list(b);margins.append(margin)
   pix=hashlib.sha256(im.tobytes()).hexdigest();seen.add(pix);hashes[f'{clip}:{f}']=pix
  different[clip]=len(seen)
  if len(seen)<3:raise AssertionError(f'Not animated {id} {clip} unique {len(seen)}')
 png=masters/id/f'{id}_{kind}.png';web=runtime/id/f'{id}_{kind}.webp'
 png.parent.mkdir(parents=True,exist_ok=True);web.parent.mkdir(parents=True,exist_ok=True)
 out.save(png,compress_level=6)
 out.save(web,format='WEBP',quality=96,method=4,exact=True,alpha_quality=100)
 actual=Image.open(web).convert('RGBA')
 if actual.size!=out.size:raise AssertionError('Bad decoded WebP')
 if actual.getchannel('A').tobytes()!=out.getchannel('A').tobytes():raise AssertionError(f'WebP alpha changed: {web}')
 return {'file':f'{id}/{web.name}','master_png':f'{id}/{png.name}','cell':cell,'width':out.width,'height':out.height,'rows':rows,'sha256':sha(web),'png_sha256':sha(png),'bytes':web.stat().st_size,'alpha_min_margin':min(margins),'frame_bbox':bboxes,'unique_pixel_frames':different,'frame_pixel_hashes':hashes},out
PROPSIZE={'B01':31,'B02':31,'B03':29,'B04':38,'B05':32,'B06':40,'B07':34,'B08':27,'B09':30,'B10':30,'B11':43,'B12':28}
def connected_count(mask,min_area=8):
 # 8-connected alpha fragments. Union-find avoids optional image packages.
 h,w=mask.shape;parents=[];areas=[];labels=[[-1]*w for _ in range(h)]
 def root(i):
  while parents[i]!=i:parents[i]=parents[parents[i]];i=parents[i]
  return i
 for y in range(h):
  for x in range(w):
   if not mask[y,x]:continue
   near=[labels[yy][xx] for yy,xx in [(y,x-1),(y-1,x-1),(y-1,x),(y-1,x+1)] if 0<=yy<h and 0<=xx<w and labels[yy][xx]>=0]
   if not near:
    j=len(parents);parents.append(j);areas.append(1);labels[y][x]=j
   else:
    j=root(near[0]);labels[y][x]=j;areas[j]+=1
    for n in near[1:]:
     k=root(n)
     if k!=j:parents[k]=j;areas[j]+=areas[k];areas[k]=0
 return sum(areas[i]>=min_area and parents[i]==i for i in range(len(parents)))
def enrich_metadata(md):
 import numpy as np
 id=md['id'];t=md['timing_ms'];events=md['special_move_proposal']['events']
 # Runtime color compression quality over actual visible pixels (RGB under fully
 # transparent pixels is irrelevant). Reject any alpha-channel changes.
 for a in md['atlases'].values():
  if 'foreground_rgb_mae' in a:continue
  m=np.asarray(Image.open(masters/a['master_png']).convert('RGBA'))
  w=np.asarray(Image.open(runtime/a['file']).convert('RGBA'))
  assert np.array_equal(m[:,:,3],w[:,:,3]),(id,a['file'],'alpha mismatch')
  mask=m[:,:,3]>8;delta=m[:,:,:3][mask].astype('float32')-w[:,:,:3][mask].astype('float32')
  mae=float(np.abs(delta).mean());mse=float((delta**2).mean());psnr=10*math.log10(255**2/max(mse,1e-9))
  if mae>7 or psnr<28:raise AssertionError((id,a['file'],'WebP color degradation',mae,psnr))
  a['foreground_rgb_mae']=round(mae,3);a['foreground_rgb_psnr_db']=round(psnr,2)
  c=a['cell']
  for y in range(0,a['height'],c):
   for x in range(0,a['width'],c):
    al=w[y:y+c,x:x+c,3]
    if any(v.any() for v in (al[:2],al[-2:],al[:,:2],al[:,-2:])):raise AssertionError((id,a['file'],'nonzero outer 2px alpha'))

 gait={}
 for clip in ('idle','front','left','right'):
  a=md['atlases']['right' if clip=='right' else 'main'];boxes=[a['frame_bbox'][f'{clip}:{i}'] for i in range(8)]
  centers=[((b[0]+b[2])/2,(b[1]+b[3])/2) for b in boxes]
  jump=max(math.dist(centers[i-1],centers[i]) for i in range(8))
  ground=max(b[3] for b in boxes)-min(b[3] for b in boxes)
  sizes=[(b[2]-b[0])*(b[3]-b[1]) for b in boxes];ratio=max(sizes)/min(sizes)
  if jump>10 or ground>18 or ratio>1.20:raise AssertionError((id,clip,'motion continuity',jump,ground,ratio))
  gait[clip]={'max_adjacent_bbox_center_delta_px':round(jump,2),'max_ground_bbox_delta_px':ground,'bbox_area_ratio':round(ratio,3)}
 main=np.asarray(Image.open(runtime/md['atlases']['main']['file']).convert('RGBA'));act=np.asarray(Image.open(runtime/md['atlases']['actions']['file']).convert('RGBA'))
 def frame(arr,col,row):return arr[row*256:(row+1)*256,col*256:(col+1)*256]
 def diff(a,b):
  mask=(a[:,:,3]>8)|(b[:,:,3]>8);return float((np.abs(a.astype('int16')-b.astype('int16'))[mask].max(axis=1)>20).mean())
 ab=diff(frame(act,3,0),frame(act,4,1));hit=diff(frame(main,0,0),frame(main,1,3))
 death=connected_count(frame(main,4,4)[:,:,3]>20);critical=connected_count(frame(act,4,2)[:,:,3]>20)
 if ab<.30 or hit<.20 or death<6 or critical<6:raise AssertionError((id,'motion distinctness',ab,hit,death,critical))
 md['motion_qa']={'gait':gait,'signature_a_vs_b_foreground_changed_fraction':round(ab,3),'hit_vs_idle_foreground_changed_fraction':round(hit,3),'normal_death_midframe_connected_fragments':death,'critical_death_midframe_connected_fragments':critical,'note':'Pixel/bbox continuity check complements human visual review; movement is posed in 3D, no game simulation.'}
 md['proposed_event_contract']={
  'status':'visual_assets_only_gameplay_not_implemented',
  'phase_ms':dict(anticipation=t[0],active=t[1],recovery=t[2],cooldown_after_recovery=t[3]),
  'direction':'lock announced world-space direction at anticipation; no tracking during activation',
  'socket_coordinate_space':'pixel location within 256px sprite cell, apply fixed sprite placement transform and actor world position',
  'A':{'clip':'attack','events':[dict(e,socket_px=md['event_socket_px']['attack'][e['frame']]) for e in events]},
  'B':{'clip':'special_b','event_frame':md['special_b_proposal']['event_frame'],'socket_px':md['event_socket_px']['special_b'][md['special_b_proposal']['event_frame']]},
  'prop_atlas':md['atlases']['props']['file'],'prop_suggested_display_px':PROPSIZE[id],
  'prop_variants':len(md['atlases']['props']['rows']),
  'runtime_caution':'Actual projectile release, collision, spawn, wind/pulse effect, invulnerability, and interruption handling remain future tested gameplay logic.'}
 decoded=sum(v['width']*v['height']*4 for v in md['atlases'].values())
 md['runtime_preload_note']='Load only the upcoming/current boss. Decode main/right and required prop/action sheets before revealing stage; release previous boss assets when no active reference. Avoid eager loading all 12 bosses.'
 md['decoded_rgba_bytes_all_atlases']=decoded
 return md
def write_meta(md):
 id=md['id'];enrich_metadata(md)
 p=runtime/id/'manifest.json';p.write_text(json.dumps(md,ensure_ascii=False,indent=2))
 (masters/id/'manifest.json').write_text(json.dumps(md,ensure_ascii=False,indent=2))
 return md
def complete(id):
 return (src/id/'meta.json').is_file() and all((src/id/f'{row}_{f:02}.png').is_file() for row in sum(CLIPS.values(),[]) for f in range(8))
bosses=[]
for id in ids:
 if not complete(id):
  if A.allow_partial:print(f'PENDING {id}');continue
  raise AssertionError(f'Incomplete {id}')
 old=runtime/id/'manifest.json'
 if A.resume and old.is_file():
  old_meta=json.loads(old.read_text())
  if old_meta.get('atlases') and all(p.stat().st_mtime<=old.stat().st_mtime for p in (src/id).glob('*.png')) and all((runtime/v['file']).is_file() and sha(runtime/v['file'])==v['sha256'] and (masters/v['master_png']).is_file() and sha(masters/v['master_png'])==v['png_sha256'] for v in old_meta['atlases'].values()):
   bosses.append(write_meta(old_meta));print('REUSED VERIFIED',id,flush=True);continue
 md=json.loads((src/id/'meta.json').read_text());md['atlases']={}
 for kind,rows in CLIPS.items():
  data,_=pack(id,kind,rows);md['atlases'][kind]=data
 prop_rows=['prop'+str(v) for v in range(3 if id in ['B01','B02','B03','B07'] else 1)]
 data,_=pack(id,'props',prop_rows,128);md['atlases']['props']=data
 # Keep timing and proposed mechanic event separate from already-rendered pose data.
 md['proposed_game_height_px']=heights[id]
 md['neutral_bbox_px']=md['atlases']['main']['frame_bbox']['idle:0']
 md['rendered_boss_frames']=72;md['rendered_prop_frames']=len(prop_rows)*8
 md['stage_only']=True
 md['clip_layout_contract']='main rows idle/front/left/hit/death; right one row; actions A/B/critical; prop rows color variants'
 md['foot_pivot_cell_px']=md['pivot']
 neutral_height=md['neutral_bbox_px'][3]-md['neutral_bbox_px'][1]
 md['suggested_cell_scale_at_game_height']=round(heights[id]/neutral_height,4)
 # All proposal attack event sockets must be inside the fixed cell.
 for key,coords in md['event_socket_px'].items():
  if len(coords)!=8 or any(not (0<=x<256 and 0<=y<256) for x,y in coords):raise AssertionError(f'Invalid socket {id} {key}')
 if md['motion_projected_bounds'] is None:raise AssertionError('Missing camera preflight')
 write_meta(md)
 srcmodel=src/id/(id+'.blend')
 if srcmodel.is_file():shutil.copy2(srcmodel,model/srcmodel.name)
 bosses.append(md);print('VERIFIED',id,'frames',md['rendered_boss_frames'],md['rendered_prop_frames'],'margins',[v['alpha_min_margin'] for v in md['atlases'].values()],flush=True)
index={'version':'2.1-boss-resource-stage','status':'staged_not_integrated','approved_concept':'canonical README v2.1 chapters 12–16','boss_ids':[m['id'] for m in bosses],'boss_frame_count':sum(m['rendered_boss_frames'] for m in bosses),'prop_frame_count':sum(m['rendered_prop_frames'] for m in bosses),'runtime_total_bytes':sum(v['bytes'] for m in bosses for v in m['atlases'].values()),'decoded_rgba_bytes_all_atlases':sum(m['decoded_rgba_bytes_all_atlases'] for m in bosses),'files':[{ 'id':m['id'],'manifest':m['id']+'/manifest.json'} for m in bosses]}
(runtime/'manifest.json').write_text(json.dumps(index,indent=2))
(qa/'aggregate.json').write_text(json.dumps(index,indent=2))
# Contact sheet on warm studio surface at real source 256 and game test height; actions
# are from final atlas decode, never from concept art.
if bosses:
 cols=4;rows=(len(bosses)+cols-1)//cols;cw=310;ch=370
 out=Image.new('RGB',(cw*cols,75+ch*rows),'#ebe5d5');d=ImageDraw.Draw(out)
 title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
 label=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
 d.text((18,15),'ZOMBIE ZERO • NEW BOSSES / VERIFIED GAME BITMAPS',font=title,fill='#302a22')
 for i,m in enumerate(bosses):
  id=m['id'];xx=(i%cols)*cw;yy=65+(i//cols)*ch
  d.text((xx+12,yy+8),id+'  '+m['name'],font=label,fill='#302a22')
  # Neutral center raw scale; second row displays A/B/hit/death at 68–86px.
  main=Image.open(runtime/id/f'{id}_main.webp').convert('RGBA');act=Image.open(runtime/id/f'{id}_actions.webp').convert('RGBA');right=Image.open(runtime/id/f'{id}_right.webp').convert('RGBA')
  def frame(sheet,col,row,size):
   im=sheet.crop((col*256,row*256,(col+1)*256,(row+1)*256));im.thumbnail((size,size));return im
  for j,(sheet,col,row,nm) in enumerate([(main,0,0,'FRONT'),(right,3,0,'RIGHT')]):
   im=frame(sheet,col,row,144);bx=xx+8+j*150;out.paste(im,(bx,yy+38),im);d.text((bx+35,yy+184),nm,font=label,fill='#302a22')
  for j,(sheet,col,row,nm) in enumerate([(act,3,0,'A'),(act,4,1,'B'),(main,1,3,'HIT'),(main,4,4,'DEATH')]):
   im=frame(sheet,col,row,75);bx=xx+j*76+3;out.paste(im,(bx,yy+210),im);d.text((bx+16,yy+287),nm,font=label,fill='#302a22')
  d.text((xx+8,yy+315),f"72 poses • pivot {m['pivot'][0]:.0f},{m['pivot'][1]:.0f} • prop {m['rendered_prop_frames']}",font=label,fill='#302a22')
 out.save(qa/'Bosses_Render_Contact_Sheet.png')
print(json.dumps(index,ensure_ascii=False),flush=True)
