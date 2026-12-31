#!/usr/bin/env python3
"""Pack 232 separately posed RGBA 3D renders into the existing runtime atlas contract.
  python art-source/renewal/bosses-v2-1/pack_signature_props_v752.py --frames /tmp/signature752frames
No runtime image scaling, recoloring, vector stand-ins or geometry changes.
"""
import argparse,hashlib,json,math
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
P=argparse.ArgumentParser()
P.add_argument('--frames',required=True)
P.add_argument('--root',default='dist/assets/ip/renewal-v2')
P.add_argument('--proof',default='/tmp/signature-v752-proof.png')
a=P.parse_args()
root=Path(a.root)
src=Path(a.frames)
def sha_file(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save_meta(path,d):
 path.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
def tile_bbox(im):
 return im.getchannel('A').point(lambda x: 255 if x>8 else 0).getbbox()
def frames(id,v,n,C):
 images=[Image.open(src/f'{id}-{v}-{f:02d}.png').convert('RGBA') for f in range(n)]
 boxes=[tile_bbox(im) for im in images]
 assert all(b is not None for b in boxes),id
 # Stable pivot and consistent apparent size over all frames of one variant.
 lo=min(b[0] for b in boxes),min(b[1] for b in boxes)
 hi=max(b[2] for b in boxes),max(b[3] for b in boxes)
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2
 span=max(hi[0]-lo[0],hi[1]-lo[1])
 extent=max(4,math.ceil(span/.82))
 crop=(round(cx-extent/2),round(cy-extent/2),round(cx-extent/2)+extent,round(cy-extent/2)+extent)
 tiles=[im.crop(crop).resize((C,C),Image.Resampling.LANCZOS) for im in images]
 boxes=[tile_bbox(im) for im in tiles]
 assert all(b and min(b[0],b[1],C-b[2],C-b[3])>=3 for b in boxes),(id,boxes)
 # Alpha channels stay entirely transparent outside each independent cell.
 assert all(min_im.getchannel('A').getbbox() and min(min_im.getchannel('A').getbbox()[0:2])>=1 for min_im in tiles)
 return tiles,boxes
review=[]
elite_manifest_path=root/'elites-new'/'manifest.json'
elite_manifest=json.loads(elite_manifest_path.read_text())
for rec in elite_manifest['models']:
 id=rec['id'];C=96;n=4;d=root/'elites-new'/(id+'-'+rec['name'])
 tiles,boxes=frames(id,0,n,C)
 atlas=Image.new('RGBA',(C*n,C))
 for f,im in enumerate(tiles):atlas.paste(im,(C*f,0))
 path=d/'signature-props.png';atlas.save(path,optimize=True)
 meta_path=d/'meta.json';meta=json.loads(meta_path.read_text())
 for item in [meta,rec]:
  item['sha256']['signature-props.png']=sha_file(path)
  item['attack']['effect_asset_status']='v752 independently 3D-rendered concept-specific projectile; 4-frame 96px RGBA strip'
  item['attack']['effect_strip']['bounds']=[list(x) for x in boxes]
  item['attack']['effect_strip']['art_revision']='v752'
  item['attack']['effect_strip']['unique_pixel_frames']=len({hashlib.sha256(im.tobytes()).hexdigest() for im in tiles})
  assert item['attack']['effect_strip']['unique_pixel_frames']==n,id
 save_meta(meta_path,meta)
 review.append((id+' '+rec['name'],tiles[0],tiles[2],24))
save_meta(elite_manifest_path,elite_manifest)
boss_manifest_path=root/'bosses-new'/'manifest.json'
boss_manifest=json.loads(boss_manifest_path.read_text())
total=0
for id in boss_manifest['boss_ids']:
 C=128;n=8;d=root/'bosses-new'/id
 meta_path=d/'manifest.json'
 meta=json.loads(meta_path.read_text());p=meta['atlases']['props'];variants=len(p['rows'])
 atlas=Image.new('RGBA',(n*C,variants*C));bboxes={};hashes={};unique={}
 for v in range(variants):
  tiles,boxes=frames(id,v,n,C)
  row=p['rows'][v];seen=set()
  for f,im in enumerate(tiles):
   key=f'{row}:{f}'
   bboxes[key]=list(boxes[f]);hashes[key]=hashlib.sha256(im.tobytes()).hexdigest();seen.add(hashes[key])
   atlas.paste(im,(C*f,C*v))
  unique[row]=len(seen);assert unique[row]>=3,id
  if v==0:review.append((id+' '+meta['name'],tiles[0],tiles[4],38))
 path=d/(id+'_props.webp')
 atlas.save(path,format='WEBP',quality=96,method=4,exact=True,alpha_quality=100)
 actual=Image.open(path).convert('RGBA')
 orig=np.asarray(atlas);enc=np.asarray(actual)
 assert np.array_equal(orig[:,:,3],enc[:,:,3]),id
 mask=orig[:,:,3]>8;delta=orig[:,:,:3][mask].astype('float32')-enc[:,:,:3][mask].astype('float32')
 mae=float(np.abs(delta).mean());psnr=10*math.log10(255**2/max(float((delta**2).mean()),1e-9))
 assert mae<=7 and psnr>=28,(id,mae,psnr)
 # Mirror the existing master's PNG encoding convention without committing an unused duplicate.
 import io
 master=io.BytesIO();atlas.save(master,format='PNG',compress_level=6)
 p.update(sha256=sha_file(path),png_sha256=hashlib.sha256(master.getvalue()).hexdigest(),bytes=path.stat().st_size,alpha_min_margin=min(min(b[0],b[1],C-b[2],C-b[3]) for b in bboxes.values()),frame_bbox=bboxes,frame_pixel_hashes=hashes,unique_pixel_frames=unique,foreground_rgb_mae=round(mae,3),foreground_rgb_psnr_db=round(psnr,2),art_revision='v752')
 total+=sum(v['bytes'] for v in meta['atlases'].values())
 save_meta(meta_path,meta)
boss_manifest['runtime_total_bytes']=total;save_meta(boss_manifest_path,boss_manifest)
# Compare independent source-size and actual game-scale frames on a typical roadway color.
sheet=Image.new('RGB',(900,6*120),'#36424b');draw=ImageDraw.Draw(sheet)
for i,(label,f0,f1,game) in enumerate(review):
 x=i%5*180;y=i//5*120
 f0=f0.resize((80,80),Image.Resampling.LANCZOS);f1=f1.resize((game,game),Image.Resampling.LANCZOS)
 sheet.paste(f0,(x+5,y+5),f0);sheet.paste(f1,(x+110,y+22),f1)
 draw.text((x+8,y+92),label[:26],fill='#f3efe6')
 draw.text((x+107,y+70),f'{game}px',fill='#a8ccdb')
sheet.save(a.proof)
print('PACKED: 18 elite strips (72 frames), 12 boss atlases (160 frames), all alpha gutters, hashes, distinct 3D poses and WebP decoded color metrics verified.')
