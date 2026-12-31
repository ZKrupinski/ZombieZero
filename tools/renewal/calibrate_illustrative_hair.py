"""Sample actual painted H01–12 hair crops and keep the existing red/gold tint ramps."""
from pathlib import Path
from PIL import Image
import numpy as np,json,re
R=Path(__file__).resolve().parents[2]
asset=R/'dist/assets/ip/renewal-v2/walk';m=json.loads((asset/'manifest.json').read_text());hairs=m['hair'];im=Image.open(asset/hairs['file']).convert('RGBA');ranges=[]
for n in range(1,13):
 pieces=[]
 for d in m['directions']:
  x,y,w,h=hairs['entries'][f'H{n:02d}/{d}']['rect'];a=np.asarray(im.crop((x,y,x+w,y+h)))
  r,g,b=a[:,:,:3].astype(np.float32).transpose(2,0,1);use=a[:,:,3]>235
  if n==11:use&=~((r>g*1.6)&(b>g*.7))
  pieces.extend((.2126*r+.7152*g+.0722*b)[use])
 lo,mid,hi=(int(round(v)) for v in np.percentile(pieces,[8,50,92]));assert 0<=lo<=mid<=hi<=255
 ranges.append([lo,mid,hi])
for p in [R/'dist/assets/ip/renewal-v2/renewal_renderer.js',R/'tools/bake-mascot-face-mosaic-v740.py']:
 s=p.read_text();s,n=re.subn(r'HAIR_LUMA=\[\[.*?\]\]','HAIR_LUMA='+json.dumps(ranges,separators=(',',':')),s,count=1);assert n==1,p;p.write_text(s)
print('illustrative hair alias luma anchors',ranges)
