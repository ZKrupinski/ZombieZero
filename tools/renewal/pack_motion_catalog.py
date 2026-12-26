"""Pack actual per-module hit, brain-popup or death frames with stable cell coordinates.
Empty alpha (brain hidden) is a real sparse entry, never an artificial visible sprite.
Motion packs use the same color-mask approach as walking. No live-game writes.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from hair_colors import HAIR_COLORS,variant as hair_color_variant
import argparse,json,hashlib,math,re
p=argparse.ArgumentParser();p.add_argument('--action',choices=('hit','brain','death'),required=True);p.add_argument('--batch',nargs='+',required=True);p.add_argument('--out',required=True);p.add_argument('--walking-manifest',required=True);p.add_argument('--reference',help='matched wider-camera full base death frames for stable foot calibration');args=p.parse_args();O=Path(args.out);O.mkdir(parents=True,exist_ok=True);wm=json.loads(Path(args.walking_manifest).read_text());parts={};metas=[]
for dn in args.batch:
 d=Path(dn)
 for f in sorted(d.glob(f'{args.action}_*.json')):
  m=json.loads(f.read_text());part=m['part'];assert part in ('head','brain','hair','face','body'),(f,part);metas.append(m)
  for i in m['ids']:
   k=({'head':'HEAD','brain':'BRAIN','hair':f'H{i:02d}','face':f'A{i:02d}','body':f'C{i:02d}'}[part]);assert k not in parts,(k,f);parts[k]=(d,m)
# H13-H18 reproduce the exact H01 movement/cap geometry with muted color only.
for idx in HAIR_COLORS:parts[f'H{idx:02d}']=parts['H01']
assert metas,'no completed motion batches';assert all(m.get('source_model_version')=='quality-v1.5-soft-plane-contact' for m in metas),'mixed or obsolete motion model';m0=metas[0];size=m0['cell'];camera=m0['camera_scale'];target=m0['target'] if args.action=='death' else m0['camera_target'];assert all((m['cell'],m['camera_scale'],m.get('target',m.get('camera_target')))==(size,camera,target) for m in metas),'mixed source camera/size'
frames=2 if args.action=='hit' else 8;kinds=['normal','critical'] if args.action=='death' else [args.action]
def load(p):
 src=Image.open(p).convert('RGBA');assert src.size==(size,size),(p,src.size);return src
# Establish shared coordinate transform once. Never rescale a module individually or by its bbox.
if args.action=='hit':
 # The lid must never be clipped on impact. Match the neutral character span
 # through the ratio of perspective camera scales and align the original floor.
 tw,th=176,208;scale=(128/wm.get("camera_span",3.85))/(size/camera);anchor=[88,166]
 origin=m0.get('world_origin_projection',[size/2, size*.81])
 foot_delta=wm['foot_anchor'][1]-wm['world_origin_projection'][1]
 offset=(round(anchor[0]-origin[0]*scale),round(anchor[1]-origin[1]*scale-foot_delta))

elif args.action=='brain':
 tw,th=208,256;scale=(128/wm.get("camera_span",3.85))/(size/camera);pitch=math.atan2(5.8-target[2],7);origin_y=m0.get('world_origin_projection',[size/2,size*(.5+target[2]*math.cos(pitch)/camera)])[1];anchor=[104,204];offset=(round(anchor[0]-size/2*scale),round(anchor[1]-origin_y*scale))
else:
 tw,th=288,320;anchor=[144,264]
 if not args.reference:raise ValueError('Provide matched base full reference renders for death anchor')
 ref=Path(args.reference);info=json.loads((ref/'death_meta.json').read_text());assert info['cell']==size and info['camera_scale']==camera and info['target']==target and info.get('source_model_version')=='quality-v1.5-soft-plane-contact'
 b=load(ref/'death_normal_f00.png').getchannel('A').point(lambda x:255 if x>8 else 0).getbbox();assert b;reference_height=b[3]-b[1];scale=112/reference_height;offset=(round(anchor[0]-size/2*scale),round(anchor[1]-b[3]*scale))

def convert(im):
 r=im.resize((round(size*scale),round(size*scale)),Image.Resampling.LANCZOS);c=Image.new('RGBA',(tw,th));c.alpha_composite(r,offset);ar=np.array(c);ar[ar[:,:,3]==0,:3]=0;return Image.fromarray(ar,'RGBA')

def png_name(k,kind,f,mask=False):return f'{k}_{kind}_f{f:02d}'+('_skinmask' if mask else '')+'.png'

# pack each body separately for lazy loading. Head / face / hair / brain packed by group.
grouped={}
for key,(d,m) in parts.items():
 group=key if key.startswith('C') else {'HEAD':'head','BRAIN':'brain','A08':'faceTone','A28':'faceTone'}.get(key,'face' if key.startswith('A') else 'hair');grouped.setdefault(group,[]).append((key,d,m))

packs={};total=0;empty=0
for group,modules in grouped.items():
 W=1024 if args.action=='death' else 512;x=y=2;rowh=0;entries={};pending=[];mask_pending=[]
 for key,d,m in sorted(modules):
  for kind in kinds:
   for f in range(frames):
    hair_idx=int(key[1:]) if key.startswith('H') and key[1:].isdigit() else 0
    source_key='H01' if hair_idx in HAIR_COLORS else key
    p=d/png_name(source_key,kind,f);assert p.is_file(),p;raw=load(p)
    if hair_idx in HAIR_COLORS:raw=hair_color_variant(raw,hair_idx)
    rb=raw.getchannel('A').point(lambda x:255 if x>8 else 0).getbbox()
    e=f'{key}/{kind}/{f}';total+=1
    if rb is None:entries[e]={'empty':True,'rect':[0,0,0,0],'offset':[0,0]};empty+=1;continue
    # Raw source must not clip; transformed result must have full significant alpha inside guard.
    assert rb[0]>0 and rb[1]>0 and rb[2]<size and rb[3]<size,(p,'raw clip',rb)
    im=convert(raw);b=im.getchannel('A').point(lambda x:255 if x>8 else 0).getbbox();assert b and b[0]>0 and b[1]>0 and b[2]<tw and b[3]<th,(p,'cell clip',b,scale,offset)
    # Detect significant alpha loss during transformation (allow rounding/antialias difference).
    srcmass=np.asarray(raw.getchannel('A'),dtype=np.float64).sum()*scale*scale;dstmass=np.asarray(im.getchannel('A'),dtype=np.float64).sum();assert dstmass>=srcmass*.975,(p,'alpha mass lost',dstmass/srcmass)
    crop=im.crop(b);w,h=crop.size
    if x+w+2>W:x=2;y+=rowh+4;rowh=0
    entries[e]={'rect':[x,y,w,h],'offset':[b[0],b[1]]};pending.append((x,y,crop));mp=d/png_name(key,kind,f,True)
    if mp.exists():mask_pending.append((x,y,convert(load(mp)).crop(b)))
    x+=w+4;rowh=max(rowh,h)
 H=y+rowh+2;atlas=Image.new('RGBA',(W,H))
 for x,y,im in pending:atlas.alpha_composite(im,(x,y))
 af=O/f'{args.action}_{group}.png';atlas.save(af,optimize=True);pack={'file':af.name,'size':[W,H],'sha256':hashlib.sha256(af.read_bytes()).hexdigest(),'entries':entries}
 if mask_pending:
  am=Image.new('RGBA',(W,H))
  for x,y,im in mask_pending:am.alpha_composite(im,(x,y))
  f=O/f'{args.action}_{group}_mask.png';am.save(f,optimize=True);pack['mask_file']=f.name;pack['mask_sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
 packs[group]=pack
manifest={'action':args.action,'source_model_version':'quality-v1.5-soft-plane-contact','source_cell':size,'cell':[tw,th],'source_scale':scale,'source_offset':list(offset),'foot_anchor':anchor,'camera':camera,'camera_target':target,'palette':wm['palette'],'kinds':kinds,'frames':frames,'order':['body','head','face','brain','hair'],'modules':sorted(parts),'total_cells':total,'empty_cells':empty,'packs':packs,'note':'Independent motion assets, staging only'}
if args.action=='death':manifest.update({'display_scale':100/192,'reference_height':112,'source_reference_height':reference_height})
(O/f'{args.action}_manifest.json').write_text(json.dumps(manifest,indent=2));print('motion atlas verified',args.action,'cells',total,'empty',empty,'scale',scale,'foot',anchor)
