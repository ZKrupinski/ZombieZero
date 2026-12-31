"""Offline plan: only reuse cels whose exact original pixels/recorded master hash matched."""
from PIL import Image
import hashlib,json
from pathlib import Path
def enemy_plan(root):
 plan={};lookup={}
 el=json.loads((root/'elites-new/manifest.json').read_text());rows=['idle','front','left','right','attack','hit','death']
 for rec in el['models']:
  id=rec['id'];folder=id+'-'+rec['name'];hashes={}
  for file,clips in [('atlas.png',rows),('critical.png',['critical'])]:
   im=Image.open(root/'elites-new'/folder/file).convert('RGBA')
   for y,clip in enumerate(clips):
    for f in range(8):
     tile=im.crop((f*168,y*168,(f+1)*168,(y+1)*168));key=f'{clip}-{f:02d}.png';digest=hashlib.sha256(tile.tobytes()).hexdigest()
     if not tile.getchannel('A').getbbox():lookup[f'{id}/{key}']=None;continue
     lookup[f'{id}/{key}']=hashes.setdefault(digest,key)
  plan[id]=sorted(set(hashes.values()))
 for d in sorted((root/'bosses-new').glob('B[0-9]*')):
  id=d.name;m=json.loads((d/'manifest.json').read_text());hashes={}
  for kind in ['main','right','actions']:
   a=m['atlases'][kind]
   for clip in a['rows']:
    for f in range(8):
     key=f'{clip}_{f:02d}.png';digest=a['frame_pixel_hashes'][f'{clip}:{f}'];lookup[f'{id}/{key}']=hashes.setdefault(digest,key)
  plan[id]=sorted(set(hashes.values()))
 return {'plan':plan,'lookup':lookup}
def basic_name(kind,part,key):
 if kind=='walk':
  if part=='HEAD':return f'HEAD_{key}.png',None
  if part in ('FACE','HAIR'):
   tag,d=key.split('/');h=int(tag[1:]) if tag.startswith('H') else 0
   return f'{("H01" if h>=13 else tag)}_{d}.png',h if h>=13 else None
  d,f=key.split('/');return f'{part}_{d}_f{int(f):02d}.png',None
 tag,clip,f=key.split('/');f=int(f);h=int(tag[1:]) if tag.startswith('H') and tag[1:].isdigit() else 0
 if h>=13:tag='H01'
 if kind=='brain' and part!='brain' and (tag.startswith(('C','A')) or tag=='HEAD'):f=0
 if kind=='death' and clip=='critical' and f<(2 if tag.startswith('H') and tag!='HEAD' else 3):clip='normal'
 return f'{tag}_{clip}_f{f:02d}.png',h if h>=13 else None
def basic_plan(root):
 plan=set()
 for kind in ['walk','hit','brain','death']:
  m=json.loads((root/kind/('manifest.json' if kind=='walk' else kind+'_manifest.json')).read_text())
  recs=[('HEAD',m['head']),('FACE',m['face']),('HAIR',m['hair']),*m['body'].items()] if kind=='walk' else list(m['packs'].items())
  for part,rec in recs:
   if part.lower()=='burst':continue
   used=set()
   for key,e in rec['entries'].items():
    if e.get('empty'):continue
    loc=tuple(e['rect'])
    if loc in used:continue
    used.add(loc);plan.add(basic_name(kind,part,key)[0])
 return sorted(plan)
