from pathlib import Path
from PIL import Image
import json
root=Path(__file__).resolve().parent/'finalframes'
clips=['idle','front','left','right','hit','death','attack','special_b','critical']
out=[]
for n in range(1,13):
 id=f'B{n:02}';d=root/id;done=0;bad=[]
 for c in clips:
  for f in range(8):
   p=d/f'{c}_{f:02}.png'
   if p.is_file():
    try:
     im=Image.open(p);im.verify()
     if im.size!=(320,320):raise ValueError('bad size')
     done+=1
    except Exception:bad.append(p.name)
 out.append({'id':id,'body_frames':done,'expected':72,'metadata_ready':(d/'meta.json').is_file(),'props':len(list(d.glob('prop*.png'))),'bad':bad})
print(json.dumps({'boss_body_rendered':sum(o['body_frames'] for o in out),'expected':864,'prop_rendered':sum(o['props'] for o in out),'expected_props':160,'bosses':out},indent=2))
