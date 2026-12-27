"""Pack catalog PNG renders to compact transparent 128-cell-compatible atlases.
Independent visual module packs with trim metadata and bounded composite cache preview.
Run after complete catalog batches. No live game files are touched.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import argparse,json,math,base64,hashlib,functools,os,re
import numpy as np
from hair_colors import HAIR_COLORS,variant as hair_color_variant
p=argparse.ArgumentParser();p.add_argument('--static',required=True);p.add_argument('--body',nargs='+',required=True);p.add_argument('--out',required=True);p.add_argument('--cell',type=int,default=128);p.add_argument('--verify',action='store_true');p.add_argument('--allow-overrides',action='store_true');a=p.parse_args()
S=Path(a.static);Bs=[Path(x) for x in a.body];O=Path(a.out);O.mkdir(parents=True,exist_ok=True);CELL=a.cell
meta_static=sorted(S.glob('catalog_static_*.json'));assert len(meta_static)==1,'wait for static render batch completion';sm=json.loads(meta_static[0].read_text());
D=['front','left','right'];P=sm['palette'];assert sm['directions']==D and sm['model_version']=='quality-v1.5-soft-plane-contact';assert sm['face_ids']==list(range(1,37));assert sm['hair_ids']==list(range(1,13));hair_ids=sm['hair_ids']+list(HAIR_COLORS);
body_files={};bids=[];body_meta=[]
for B in Bs:
 for f in sorted(B.glob('catalog_body_*.json')):
  m=json.loads(f.read_text());body_meta.append(m);assert m['cell']==sm['cell'] and m['model_version']==sm['model_version'] and m['palette']==P and m['directions']==D
  for i in m['body_ids']:
   if i in body_files:
    assert a.allow_overrides and m.get('costume_polish') is True,('unexpected duplicate body',i)
   else:bids.append(i)
   body_files[i]=B;assert m['body_frames'][f'C{i:02d}']==8
assert bids,'no completed outfit animation builds';bids.sort()
ratio=CELL/sm['cell'];offsets={d:[[round(x*ratio,4),round(y*ratio,4)] for x,y in sm['head_offsets'][d]] for d in D}

@functools.lru_cache(maxsize=4096)
def load(path):
 im=Image.open(path).convert('RGBA');assert im.size==(sm['cell'],sm['cell']),path
 im=im.resize((CELL,CELL),Image.Resampling.LANCZOS)
 # Zero hidden colors outside alpha for stable hashing and compression.
 arr=np.array(im);arr[arr[:,:,3]==0,:3]=0;return Image.fromarray(arr,'RGBA')
def get(p):assert p.exists(),p;return load(str(p))
def bbox(im):
 bb=im.getchannel('A').getbbox();assert bb and all([bb[0]>0,bb[1]>0,bb[2]<CELL,bb[3]<CELL]),bb;return bb

# Stable shelf atlas packing, 2px transparent gutters, exact rect and cell offsets.
def pack(name,entries,width=1024):
 atlas_entries={};rows=[];x=y=2;row_h=0;pending=[]
 for key,im in entries:
  b=bbox(im);cropped=im.crop(b);ww,hh=cropped.size
  if x+ww+2>width:x=2;y+=row_h+4;row_h=0
  atlas_entries[key]={'rect':[x,y,ww,hh],'offset':[b[0],b[1]]};pending.append((x,y,cropped));x+=ww+4;row_h=max(row_h,hh)
 height=y+row_h+2;atlas=Image.new('RGBA',(width,height),(0,0,0,0))
 for xx,yy,img in pending:atlas.alpha_composite(img,(xx,yy))
 f=O/f'{name}.png';atlas.save(f,optimize=True);return {'file':f.name,'size':[width,height],'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'entries':atlas_entries}

# Masks are cropped using the matching beauty bounds for precise shader/CPU composition.
# Keep mask atlas spatial entries consistent with beauty rather than deducing alpha from black pixels.
def pack_body(i):
 bdir=body_files[i];entries=[];masks={}
 for d in D:
  for f in range(8):
   key=f'{d}/{f}';img=get(bdir/f'C{i:02d}_{d}_f{f:02d}.png');mask=get(bdir/f'C{i:02d}_{d}_f{f:02d}_skinmask.png');entries.append((key,img));masks[key]=mask
 packinfo=pack(f'C{i:02d}_body',entries,512);m=Image.new('RGBA',tuple(packinfo['size']))
 for k,e in packinfo['entries'].items():
  ox,oy=e['offset'];x,y,w,h=e['rect'];c=masks[k].crop((ox,oy,ox+w,oy+h));m.alpha_composite(c,(x,y))
 f=O/f'C{i:02d}_mask.png';m.save(f,optimize=True);packinfo['mask_file']=f.name;packinfo['mask_sha256']=hashlib.sha256(f.read_bytes()).hexdigest();return packinfo
heads=pack('head',[(d,get(S/f'HEAD_{d}.png')) for d in D],256)
faces=pack('faces',[(f'A{i:02d}/{d}',get(S/f'A{i:02d}_{d}.png')) for i in range(1,37) for d in D],512)
@functools.lru_cache(maxsize=100)
def hair_image(i,d):
 return hair_color_variant(get(S/f'H01_{d}.png'),i) if i in HAIR_COLORS else get(S/f'H{i:02d}_{d}.png')
hairs=pack('hairs',[(f'H{i:02d}/{d}',hair_image(i,d)) for i in hair_ids for d in D],512)
# Mirror face mask crop rects in a matching atlas with same cell offsets.
face_mask=Image.new('RGBA',tuple(faces['size']))
for i in (8,28):
 for d in D:
  e=faces['entries'][f'A{i:02d}/{d}'];ox,oy=e['offset'];x,y,w,h=e['rect'];ms=get(S/f'A{i:02d}_{d}_skinmask.png');face_mask.alpha_composite(ms.crop((ox,oy,ox+w,oy+h)),(x,y))
fm=O/'faces_mask.png';face_mask.save(fm,optimize=True);faces['mask_file']=fm.name;faces['mask_sha256']=hashlib.sha256(fm.read_bytes()).hexdigest()
body={f'C{i:02d}':pack_body(i) for i in bids}
manifest={'version':'renewal-v2-qa-catalog-v22','model_version':sm['model_version'],'cell':CELL,'source_cell':sm['cell'],'directions':D,'face_ids':sm['face_ids'],'hair_ids':hair_ids,'square_hair_colors':{str(i):h for i,h in HAIR_COLORS.items()},'outfit_ids':bids,'palette':P,'head_frame_offsets':offsets,'fps':6.4,'head':heads,'face':faces,'hair':hairs,'body':body,'notes':'Production-resource staging preview; not yet live-game art. Trim coordinates are relative to 128-cell anchor. Camera shared, no runtime geometry replaced.'}
(O/'manifest.json').write_text(json.dumps(manifest,indent=2))

@functools.lru_cache(maxsize=10000)
def paint(path,p,maskp=None):
 im=load(path); arr=np.array(im,dtype=np.float32);base=np.array([int(P[0][i:i+2],16) for i in (0,2,4)],dtype=np.float32);target=np.array([int(P[p-1][i:i+2],16) for i in (0,2,4)],dtype=np.float32)
 weight=1.0 if not maskp else np.array(load(maskp),dtype=np.float32)[:,:,:3].mean(axis=2)[:,:,None]/255
 arr[:,:,:3]=arr[:,:,:3]*(1-weight)+np.minimum(255,arr[:,:,:3]*target/base)*weight
 result=np.clip(arr+.5,0,255).astype(np.uint8);result[result[:,:,3]==0,:3]=0;return Image.fromarray(result,'RGBA')
def compose(c,i,h,p,d,f):
 B=body_files[c];bp=B/f'C{c:02d}_{d}_f{f:02d}.png';mp=B/f'C{c:02d}_{d}_f{f:02d}_skinmask.png';b=paint(str(bp),p,str(mp)).copy();off=tuple(round(x) for x in offsets[d][f]);b.alpha_composite(paint(str(S/f'HEAD_{d}.png'),p),off)
 fp=S/f'A{i:02d}_{d}.png';mask=S/f'A{i:02d}_{d}_skinmask.png';fa=paint(str(fp),p,str(mask)) if i in (8,28) else get(fp);b.alpha_composite(fa,off);b.alpha_composite(hair_image(h,d),off);return b

# Logical world origin projects to the shared camera at the actual floor anchor (orthographic).
pitch=math.atan2(4.6-1.43,8);foot=[CELL/2,CELL*(.5+1.43*math.cos(pitch)/sm['orthographic_scale'])]
base_boxes=[bbox(compose(bids[0],4,1,1,d,f)) for d in D for f in range(8)]
wu=[min(b[0] for b in base_boxes),min(b[1] for b in base_boxes),max(b[2] for b in base_boxes),max(b[3] for b in base_boxes)]
manifest['world_origin_projection']=[round(x*ratio,4) for x in sm.get('world_origin_projection',[v/ratio for v in foot])];manifest['projection']=sm.get('projection','orthographic');manifest['camera_span']=sm['orthographic_scale'];manifest['foot_anchor']=[CELL/2,wu[3]];manifest['base_walk_union']=wu;manifest['recommended_game_scale']=round(min(55/(wu[3]-wu[1]),43/(wu[2]-wu[0])),5);manifest['geometry_status']='fixed visible-foot union anchor, world-origin projection retained; live collider and mobile visual QA pending';(O/'manifest.json').write_text(json.dumps(manifest,indent=2))
# Actual art review contact sheets from independent sources. No representation generated from a design illustration.
def grid(name,items,cols=6):
 rows=math.ceil(len(items)/cols);board=Image.new('RGB',(CELL*cols,150*rows),(232,241,224));d=ImageDraw.Draw(board)
 for j,(label,im) in enumerate(items):
  x=(j%cols)*CELL;y=(j//cols)*150;board.paste(im,(x,y),im);d.text((x+8,y+130),label,fill=(25,46,24))
 board.save(O/name)
grid('Face_Catalog_A01-A36.png',[(f'A{i:02d}',compose(bids[0],i,1,1,'front',0)) for i in range(1,37)])
grid('Hair_Catalog_H01-H18.png',[(f'H{i:02d}',compose(bids[0],4,i,1,'front',0)) for i in hair_ids])
grid('Outfit_Catalog.png',[(f'C{i:02d}',compose(i,4,1,1,'left',0)) for i in bids])
grid('Combination_Catalog.png',[(f'C{c:02d}/A{i:02d}/H{h:02d}/P{p:02d}',compose(c,i,h,p,'left',j%8)) for j,(c,i,h,p) in enumerate([(c,i,h,p) for c in bids for i,h,p in [(4,1,1),(21,11,4),(25,12,7),(32,5,2)]])],cols=4)
if a.verify:
 # Prove bounds across full static variants × currently complete outfit IDs. Limit frame set to selected f7 on combination matrix, plus walk/mask checks separately.
 count=0;unique=set();max_comp_delta=0
 # Test the complete matrix efficiently: the alpha-over stack is associative; head/face/hair
 # are shared across outfits, so compose it once per direction/palette/identity. Guard bounds
 # for every component plus each union; compare a representative set to direct 4-layer draw.
 # Actual PNG output hashes are retained only as digests, not giant combination textures.
 for d in D:
  off=tuple(round(x) for x in offsets[d][7])
  for p in range(1,9):
   bodies=[]
   for c in bids:
    B=body_files[c];bp=B/f'C{c:02d}_{d}_f07.png';mp=B/f'C{c:02d}_{d}_f07_skinmask.png';body_img=paint(str(bp),p,str(mp));bbox(body_img);bodies.append((c,body_img))
   head=paint(str(S/f'HEAD_{d}.png'),p)
   for i in range(1,37):
    fp=S/f'A{i:02d}_{d}.png';fm=S/f'A{i:02d}_{d}_skinmask.png';fa=paint(str(fp),p,str(fm)) if i in (8,28) else get(fp)
    headface=Image.new('RGBA',(CELL,CELL));headface.alpha_composite(head,off);headface.alpha_composite(fa,off)
    for h in hair_ids:
     stack=headface.copy();stack.alpha_composite(hair_image(h,d),off);bbox(stack)
     for c,body_img in bodies:
      im=body_img.copy();im.alpha_composite(stack);count+=1
      # The union cannot exceed the checked component bounds under alpha-over.
      unique.add(hashlib.sha256(im.tobytes()).digest())
      if p in (1,8) and i in (4,8,28,36) and h in (1,12) and c in (bids[0],bids[-1]):
       direct=compose(c,i,h,p,d,7);aa=np.array(direct,dtype=np.float32);bb=np.array(im,dtype=np.float32);aa[:,:,:3]*=aa[:,:,3:4]/255;bb[:,:,:3]*=bb[:,:,3:4]/255;delta=np.abs(aa-bb);max_comp_delta=max(max_comp_delta,int(math.ceil(float(delta.max()))));assert max_comp_delta<=5,(c,i,h,p,d,max_comp_delta)
 for c in bids:
  for d in D:
   for f in range(8):
    b=body_files[c]/f'C{c:02d}_{d}_f{f:02d}.png';m=body_files[c]/f'C{c:02d}_{d}_f{f:02d}_skinmask.png';src=np.array(get(b));dst=np.array(paint(str(b),8,str(m)));mask=np.array(get(m))[:,:,:3].mean(2);assert np.array_equal(src[:,:,3],dst[:,:,3]);assert np.array_equal(src[mask==0],dst[mask==0]);bbox(compose(c,4,1,1,d,f))
 qa={'combinations_sample_frame7':count,'unique_output_hashes':len(unique),'representative_associative_composite_max_premultiplied_channel_delta':max_comp_delta,'body_cells':len(bids)*3*8,'face_cells':108,'hair_cells':len(hair_ids)*3,'body_ids':bids,'skin_mask_untouched_outside':True,'runtime_integrated':False};(O/'QA.json').write_text(json.dumps(qa,indent=2));print(json.dumps(qa))
print('PACK COMPLETE',O)
