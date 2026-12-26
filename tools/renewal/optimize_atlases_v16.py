"""Exact atlas deduplication+packing, lossless encoding, original PNG preserved.
Compare every beauty/mask cell including transparent pixels before marking output verified."""
import json,hashlib,math,copy
from pathlib import Path
from PIL import Image
from io import BytesIO
import argparse
parser=argparse.ArgumentParser();parser.add_argument('--source-root',type=Path);parser.add_argument('--out',type=Path);args=parser.parse_args()
P=Path(__file__).resolve().parent;B=args.source_root or P/'catalog_v11';O=args.out or B/'optimized_v16';O.mkdir(parents=True,exist_ok=True)
dirs={'walk':B/'pack01-36-polished','hit':B/'hit_modular_full_pack','brain':B/'brain_modular_full_pack','death':B/'death_modular_full_pack'}
def sha(b):return hashlib.sha256(b).hexdigest()
def encode(im,stem,dst):
 # Recover exact files from a previous interrupted pass, without re-encoding.
 existing=[]
 for ext in ['webp','png']:
  candidate=dst/(stem+'.'+ext)
  if candidate.exists():
   try:
    if Image.open(candidate).convert('RGBA').tobytes()==im.tobytes():existing.append(candidate)
   except Exception:pass
 if existing:
  f=min(existing,key=lambda q:q.stat().st_size);out=f.read_bytes();return f.name,sha(out),len(out)
 p=BytesIO();im.save(p,'PNG',compress_level=6);pb=p.getvalue()
 w=BytesIO();im.save(w,'WEBP',lossless=True,quality=65,method=3,exact=True);wb=w.getvalue()
 if len(wb)<len(pb) and Image.open(BytesIO(wb)).convert('RGBA').tobytes()==im.tobytes():out=wb;ext='webp'
 else:out=pb;ext='png'
 f=dst/(stem+'.'+ext);tmp=f.with_suffix(f.suffix+'.partial');tmp.write_bytes(out);tmp.replace(f);assert Image.open(f).convert('RGBA').tobytes()==im.tobytes()
 return f.name,sha(out),len(out)
def shelf(items,W):
 x=y=2;rowh=0;coords={}
 for key,im,mask in items:
  w,h=im.size
  if w+4>W:return None
  if x+w+2>W:x=2;y+=rowh+4;rowh=0
  coords[key]=(x,y,w,h);x+=w+4;rowh=max(rowh,h)
 return W,y+rowh+2,coords
def optimize(rec,sdir,tdir):
 old=Image.open(sdir/rec['file']).convert('RGBA');oldmask=Image.open(sdir/rec['mask_file']).convert('RGBA') if rec.get('mask_file') else None
 unique={};entries={};count=0
 for key,e in rec['entries'].items():
  if e.get('empty'):entries[key]=(None,e.copy());continue
  x,y,w,h=e['rect'];box=(x,y,x+w,y+h);im=old.crop(box);mask=oldmask.crop(box) if oldmask else None
  fingerprint=sha(str(im.size).encode()+im.tobytes()+(mask.tobytes() if mask else b''))
  if fingerprint in unique:
   a,b=unique[fingerprint];assert a.tobytes()==im.tobytes() and (not mask or b.tobytes()==mask.tobytes())
  else:unique[fingerprint]=(im,mask)
  entries[key]=(fingerprint,e.copy());count+=1
 items=sorted([(k,*v) for k,v in unique.items()],key=lambda q:(-q[1].height,-q[1].width,q[0]))
 if not items:raise ValueError('unexpected empty whole group')
 widths=[128,192,256,384,512,768,1024,1536,2048,2560,3072,4096]
 plans=[shelf(items,w) for w in widths if w>=max(t[1].width for t in items)+4]
 plans=[x for x in plans if x and x[1]<=4096];assert plans,(rec['file'],'atlas exceeds 4096x4096',len(items));W,H,coords=min(plans,key=lambda q:(q[0]*q[1],max(q[0],q[1])))
 atlas=Image.new('RGBA',(W,H));ma=Image.new('RGBA',(W,H)) if oldmask else None
 for k,im,mask in items:
  x,y,_,_=coords[k];atlas.paste(im,(x,y))
  if ma is not None:ma.paste(mask,(x,y))
 new=copy.deepcopy(rec);new['size']=[W,H];new['entries']={}
 f,h,n=encode(atlas,Path(rec['file']).stem,tdir);new['file']=f;new['sha256']=h
 if ma is not None:
  f,h,nm=encode(ma,Path(rec['mask_file']).stem,tdir);new['mask_file']=f;new['mask_sha256']=h;n+=nm
 for key,(k,e) in entries.items():
  if k:
   e['rect']=list(coords[k]);x,y,w,h=e['rect'];a,b=unique[k]
   assert atlas.crop((x,y,x+w,y+h)).tobytes()==a.tobytes()
   if ma is not None:assert ma.crop((x,y,x+w,y+h)).tobytes()==b.tobytes()
  new['entries'][key]=e
 oldbytes=sum((sdir/f).stat().st_size for f in (rec['file'],rec.get('mask_file')) if f)
 return new,{'cells':count,'unique':len(unique),'old_bytes':oldbytes,'new_bytes':n,'old_decode':old.width*old.height*4*(2 if oldmask else 1),'new_decode':W*H*4*(2 if ma is not None else 1),'webp':(new['file'].endswith('webp'))+bool(new.get('mask_file','').endswith('webp'))}
results={}
for kind,sdir in dirs.items():
 dst=O/kind;dst.mkdir(exist_ok=True);mf='manifest.json' if kind=='walk' else f'{kind}_manifest.json';m=json.loads((sdir/mf).read_text());results[kind]={}
 def process(k,rec):
  out,stat=optimize(rec,sdir,dst);results[kind][k]=stat;return out
 if kind=='walk':
  for k in ['head','face','hair']:m[k]=process(k,m[k])
  m['body']={k:process(k,rec) for k,rec in m['body'].items()}
 else:m['packs']={k:process(k,rec) for k,rec in m['packs'].items()}
 (dst/mf).write_text(json.dumps(m,indent=2))
 print(kind, {k:sum(s[k] for s in results[kind].values()) for k in ['cells','unique','old_bytes','new_bytes','old_decode','new_decode','webp']},flush=True)
totals={k:sum(s[k] for group in results.values() for s in group.values()) for k in ['cells','unique','old_bytes','new_bytes','old_decode','new_decode','webp']}
bank=[]
for ids in [range(1,13),range(13,25),range(25,37)]:
 selected={f'C{i:02d}' for i in ids}
 bank.append({str(min(ids)): {k:sum(s['new_decode'] for n,s in results[k].items() if n in selected or not n.startswith('C')) for k in ['walk','hit','death']}})
report={'exact_every_cell':True,'groups':results,'totals':totals,'stage_bank_decode_bytes_not_cache':bank,'original_preserved':True}
(O/'Optimization_QA.json').write_text(json.dumps(report,indent=2));print('TOTALS',totals,'bank',bank,flush=True)
