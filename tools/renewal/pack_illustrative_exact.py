"""Pack newly authored Blender NPR RGB into the original approved atlas contract.
Retain exact old alpha, geometry, aliases, pivots and masks; reject mismatched source.
"""
import argparse,hashlib,io,json,math
from pathlib import Path
from PIL import Image
import numpy as np
from scipy.ndimage import distance_transform_edt
from hair_colors import variant as hair_variant
from illustrative_plan import basic_name
P=argparse.ArgumentParser();P.add_argument('--frames',required=True,type=Path);P.add_argument('--root',type=Path,default=Path('dist/assets/ip/renewal-v2'));P.add_argument('--only',choices=['basic','elite','boss','props']);P.add_argument('--report',type=Path);P.add_argument('--ids');P.add_argument('--basic-kind',choices=['walk','hit','brain','death']);P.add_argument('--resume',action='store_true');A=P.parse_args();IDS=set(A.ids.split(',')) if A.ids else None
src=A.frames;root=A.root;REV='illustrative-npr-v4';report={'files':0,'cells':0,'exact_alpha':0,'worst_iou':1.,'sparse_antialias_accepted':0,'bytes_before':0,'bytes_after':0,'details':{}}
def sha(data):return hashlib.sha256(data).hexdigest()
def save_meta(p,d):p.write_text(json.dumps(d,indent=2,ensure_ascii=False)+'\n')
def source_files(folder):return {p.name:p for p in folder.rglob('*.png') if not p.name.endswith(('.partial.png','_skinmask.png'))}
def bbox_alpha(im):return im.getchannel('A').point(lambda a:255 if a>8 else 0).getbbox()
def lock(approved,rendered,label,threshold=.96):
 a=np.asarray(approved.convert('RGBA'));b=np.asarray(rendered.convert('RGBA')).copy();assert a.shape==b.shape,(label,a.shape,b.shape)
 oldmask=a[:,:,3]>16;newmask=b[:,:,3]>16;union=(oldmask|newmask).sum();intersection=(oldmask&newmask).sum();iou=intersection/max(union,1) if union else 1.
 if iou<threshold:
  # Tiny terminal fragments have high edge/area ratio. Only raw antialias
  # sampling may differ by a subpixel; verify symmetric 1.5px proximity.
  oa=int(oldmask.sum());na=int(newmask.sum());near_old=float((distance_transform_edt(~newmask)[oldmask]<=1.5).mean()) if oa else 0.;near_new=float((distance_transform_edt(~oldmask)[newmask]<=1.5).mean()) if na else 0.
  if not (max(oa,na)<2500 and abs(oa-na)/max(oa,na,1)<.13 and min(near_old,near_new)>=.985):raise ValueError((label,'SOURCE GEOMETRY MISMATCH',round(float(iou),4),int(intersection),int(union),near_old,near_new))
  report['sparse_antialias_accepted']+=1
 report['cells']+=1;report['worst_iou']=min(report['worst_iou'],float(iou))
 # Extend newly rendered fringe RGB at old covered edge subpixels only, then
 # restore exact old alpha. All interior color is actual source-rendered art.
 want=(a[:,:,3]>0)&(b[:,:,3]==0)
 if want.any():
  valid=b[:,:,3]>0
  if valid.any():
   nearest=distance_transform_edt(~valid,return_distances=False,return_indices=True);b[want,:3]=b[tuple(nearest)][want,:3]
  else:
   if oldmask.any():raise ValueError((label,'unexpected blank render'))
   b[want,:3]=a[want,:3]
 b[:,:,3]=a[:,:,3];b[a[:,:,3]==0,:3]=a[a[:,:,3]==0,:3]
 return Image.fromarray(b,'RGBA')
def encode(p,new,webp_lossy=False):
 old=Image.open(p).convert('RGBA');before=p.stat().st_size;assert old.size==new.size
 oldalpha=old.getchannel('A').tobytes();assert new.getchannel('A').tobytes()==oldalpha
 buf=io.BytesIO()
 if p.suffix=='.webp':
  settings={'quality':96,'method':4,'exact':True,'alpha_quality':100} if webp_lossy else {'lossless':True,'quality':65,'method':3,'exact':True}
  new.save(buf,'WEBP',**settings)
 else:new.save(buf,'PNG',optimize=True)
 data=buf.getvalue();decoded=Image.open(io.BytesIO(data)).convert('RGBA');assert decoded.size==old.size and decoded.getchannel('A').tobytes()==oldalpha,('alpha changed on encode',p)
 p.write_bytes(data);report['files']+=1;report['exact_alpha']+=1;report['bytes_before']+=before;report['bytes_after']+=len(data)
 return sha(data),len(data),decoded
def pack_basic():
 for kind in ['walk','hit','brain','death']:
  if A.basic_kind and kind!=A.basic_kind:continue
  kroot=root/kind;manifest=kroot/('manifest.json' if kind=='walk' else kind+'_manifest.json');m=json.loads(manifest.read_text())
  recs=[('HEAD',m['head']),('FACE',m['face']),('HAIR',m['hair']),*m['body'].items()] if kind=='walk' else list(m['packs'].items())
  sources=source_files(src/'basic'/kind);stat=[]
  for part,rec in recs:
   if part.lower()=='burst':continue
   p=kroot/rec['file']
   if A.resume and rec.get('illustrative_source')==REV:assert sha(p.read_bytes())==rec['sha256'];continue
   old=Image.open(p).convert('RGBA');new=old.copy();used=set()
   for key,e in rec['entries'].items():
    if e.get('empty'):continue
    loc=tuple(e['rect'])
    if loc in used:continue
    used.add(loc);x,y,w,h=loc;ox,oy=e['offset'];name,hair=basic_name(kind,part,key)
    path=sources.get(name);assert path and path.exists(),(kind,part,key,name,'missing raw source cell');raw=Image.open(path).convert('RGBA');assert raw.size==(m['source_cell'],)*2
    if kind=='walk':
     rendered=raw.resize((m['cell'],)*2,Image.Resampling.LANCZOS)
     if hair:rendered=hair_variant(rendered,hair)
    else:
     if hair:raw=hair_variant(raw,hair)
     s=round(m['source_cell']*m['source_scale']);rendered=Image.new('RGBA',tuple(m['cell']));rendered.alpha_composite(raw.resize((s,s),Image.Resampling.LANCZOS),tuple(m['source_offset']))
    approvedcell=Image.new('RGBA',rendered.size);approvedcell.paste(old.crop((x,y,x+w,y+h)),(ox,oy));packed=lock(approvedcell,rendered,f'{kind}/{part}/{key}')
    new.paste(packed.crop((ox,oy,ox+w,oy+h)),(x,y))
   rec['sha256'],_,_=encode(p,new);rec['illustrative_source']=REV
   if rec.get('mask_file'):assert sha((kroot/rec['mask_file']).read_bytes())==rec['mask_sha256'],('mask changed',part,kind)
   stat.append((part,len(used)))
  m['art_revision']=REV;save_meta(manifest,m);report['details'][kind]=stat;print('VERIFIED',kind,sum(n for p,n in stat),'unique atlas rects',flush=True)
def prop_frames(id,v,n,C):
 paths=source_files(src/'props');images=[Image.open(paths[f'{id}-{v}-{f:02d}.png']).convert('RGBA') for f in range(n)]
 boxes=[bbox_alpha(im) for im in images];assert all(boxes)
 lo=min(b[0] for b in boxes),min(b[1] for b in boxes);hi=max(b[2] for b in boxes),max(b[3] for b in boxes)
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;span=max(hi[0]-lo[0],hi[1]-lo[1]);extent=max(4,math.ceil(span/.82));crop=(round(cx-extent/2),round(cy-extent/2),round(cx-extent/2)+extent,round(cy-extent/2)+extent)
 return [im.crop(crop).resize((C,C),Image.Resampling.LANCZOS) for im in images]
def pack_elites(props_only=False):
 d=root/'elites-new';mp=d/'manifest.json';m=json.loads(mp.read_text());lookup=json.loads((src/'enemy-plan.json').read_text())['lookup']
 for rec in m['models']:
  id=rec['id']
  if IDS and id not in IDS:continue
  folder=id+'-'+rec['name'];base=d/folder;p=base/'meta.json';meta=json.loads(p.read_text())
  revkey='props_art_revision' if props_only else 'body_art_revision'
  if A.resume and meta.get(revkey)==REV:
   for fname in (['signature-props.png'] if props_only else ['atlas.png','critical.png']):assert sha((base/fname).read_bytes())==meta['sha256'][fname]
   continue
  if not props_only:
   raws={q.name:q for q in (src/'elite').rglob('*.png') if q.parent.name==folder and not q.name.endswith('.partial.png')}
   for fname,rows in [('atlas.png',['idle','front','left','right','attack','hit','death']),('critical.png',['critical'])]:
    path=base/fname;old=Image.open(path).convert('RGBA');new=old.copy()
    for y,clip in enumerate(rows):
     seen=set()
     for f in range(8):
      box=(168*f,168*y,168*(f+1),168*(y+1));approved=old.crop(box);key=f'{clip}-{f:02d}.png';reuse=lookup[f'{id}/{key}']
      if reuse is None:assert not approved.getchannel('A').getbbox();seen.add(sha(approved.tobytes()));continue
      raw=raws.get(reuse);assert raw and raw.exists(),(id,key,reuse,'missing source')
      rendered=Image.open(raw).convert('RGBA');assert rendered.size==(168,168);tile=lock(approved,rendered,f'{id}/{key}');new.paste(tile,(168*f,168*y));seen.add(sha(tile.tobytes()))
     for q in (rec,meta):q['qa']['unique_pose_hashes'][clip]=len(seen)
    digest,_,_=encode(path,new)
    for q in (rec,meta):q['sha256'][fname]=digest
  else:
   path=base/'signature-props.png';old=Image.open(path).convert('RGBA');new=old.copy()
   for f,im in enumerate(prop_frames(id,0,4,96)):
    box=(96*f,0,96*(f+1),96);new.paste(lock(old.crop(box),im,f'{id}/prop/{f}'),(96*f,0))
   digest,_,_=encode(path,new)
   for q in (rec,meta):q['sha256']['signature-props.png']=digest;q['attack']['effect_strip']['art_revision']=REV
  for q in [meta,rec]:q[revkey]=REV
  save_meta(p,meta);print('VERIFIED',id,'props' if props_only else 'body',flush=True)
 m['art_revision']=REV+'-partial' if IDS else REV;save_meta(mp,m)
def pack_bosses(props_only=False):
 d=root/'bosses-new';mp=d/'manifest.json';m=json.loads(mp.read_text());lookup=json.loads((src/'enemy-plan.json').read_text())['lookup'];total=0
 for id in m['boss_ids']:
  p=d/id/'manifest.json';meta=json.loads(p.read_text())
  if IDS and id not in IDS:total+=sum(a['bytes'] for a in meta['atlases'].values());continue
  raws={q.name:q for q in (src/'boss'/id).rglob('*.png')}
  for kind,a in meta['atlases'].items():
   if (kind=='props')!=props_only:continue
   path=d/a['file']
   if A.resume and a.get('art_revision')==REV:assert sha(path.read_bytes())==a['sha256'];continue
   old=Image.open(path).convert('RGBA');new=old.copy();C=a['cell'];rows=a['rows'];unique={};hashes={}
   for y,clip in enumerate(rows):
    seen=set();tiles=prop_frames(id,y,8,C) if props_only else None
    for f in range(8):
     key=f'{clip}_{f:02d}.png';rect=(f*C,y*C,(f+1)*C,(y+1)*C)
     if props_only:rendered=tiles[f]
     else:
      reuse=lookup[f'{id}/{key}'];raw=raws.get(reuse);assert raw and raw.exists(),(id,key,reuse,'missing source');rendered=Image.open(raw).convert('RGBA').resize((C,C),Image.Resampling.LANCZOS)
     tile=lock(old.crop(rect),rendered,f'{id}/{key}');new.paste(tile,(f*C,y*C));digest=sha(tile.tobytes());seen.add(digest);hashes[f'{clip}:{f}']=digest
    unique[clip]=len(seen)
   digest,nbytes,decoded=encode(path,new,webp_lossy=True);b=io.BytesIO();new.save(b,'PNG',compress_level=6);master=np.asarray(new);enc=np.asarray(decoded);mask=master[:,:,3]>8
   delta=master[:,:,:3][mask].astype('float32')-enc[:,:,:3][mask].astype('float32');mae=float(np.abs(delta).mean());psnr=10*math.log10(255**2/max(float((delta**2).mean()),1e-9));assert mae<=7 and psnr>=28,(id,kind,'compression',mae,psnr)
   a.update(sha256=digest,png_sha256=sha(b.getvalue()),bytes=nbytes,unique_pixel_frames=unique,frame_pixel_hashes=hashes,foreground_rgb_mae=round(mae,3),foreground_rgb_psnr_db=round(psnr,2),art_revision=REV)
  total+=sum(a['bytes'] for a in meta['atlases'].values());save_meta(p,meta);print('VERIFIED',id,'props' if props_only else 'body',flush=True)
 m['runtime_total_bytes']=total;m['art_revision']=REV+'-partial' if IDS else REV;save_meta(mp,m)
if A.only in (None,'basic'):pack_basic()
if A.only in (None,'elite'):pack_elites()
if A.only in (None,'boss'):pack_bosses()
if A.only in (None,'props'):pack_elites(True);pack_bosses(True)
print('EXACT ART PACK',json.dumps({k:v for k,v in report.items() if k!='details'}),flush=True)
if A.report:save_meta(A.report,report)
