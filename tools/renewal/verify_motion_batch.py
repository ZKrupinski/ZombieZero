import json,sys
from pathlib import Path
from PIL import Image
a,part,start,end,d=sys.argv[1:];start,end=int(start),int(end);d=Path(d)
try:
 m=json.loads((d/f'{a}_{part}_{start:02d}_{end:02d}.json').read_text())
 assert m['part']==part and m['ids']==list(range(start,end+1)) and m['cell']==192
 for i in m['ids']:
  id={'body':f'C{i:02d}','face':f'A{i:02d}','hair':f'H{i:02d}','head':'HEAD','brain':'BRAIN'}[part]
  for k in ['normal','critical'] if a=='death' else [a]:
   for f in range(2 if a=='hit' else 8):
    for suffix in ['.png','_skinmask.png'] if part=='body' or part=='face' and i in (8,28) else ['.png']:
     p=d/f'{id}_{k}_f{f:02d}{suffix}'
     with Image.open(p) as im: assert im.size==(192,192);im.load()
except Exception as e:
 sys.exit(1)
