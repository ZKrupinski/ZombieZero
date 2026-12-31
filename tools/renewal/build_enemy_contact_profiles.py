#!/usr/bin/env python3
"""Bake alpha-derived live contact strips from approved enemy bitmap cels.

Each strip uses the actual visible pixels, not the transparent atlas square.
No image readback, allocations, or alpha scans during gameplay.
"""
import json,re,sys
from pathlib import Path
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
runtime=ROOT/'dist/new-enemy-runtime.js'
src=runtime.read_text()
catalog=json.loads(re.search(r'const catalog=Object.freeze\((\{.*?\})\);',src).group(1))
data={}
for name,c in catalog.items():
    files={k:Image.open(ROOT/'dist'/v).convert('RGBA') for k,v in c['files'].items() if k not in ('props','critical')}
    poses={'idle':('main',0),'front':('main',1),'left':('main',2),'right':('right',0),'hit':('main',3),'attack':('actions',0),'special_b':('actions',1)} if c['boss'] else {p:('main',i) for i,p in enumerate(('idle','front','left','right','attack','hit'))}
    size=c['cell']; d={}
    for pose,(key,row) in poses.items():
        frames=[]
        for f in range(8):
            alpha=files[key].crop((f*size,row*size,(f+1)*size,(row+1)*size)).getchannel('A').point(lambda n:255 if n>=128 else 0)
            bounds=alpha.getbbox()
            assert bounds,(name,pose,f)
            # ~3 logical px per band, retaining the exact top/bottom of each band.
            stride=8 if size==168 else 10
            groups=[]
            for y in range(bounds[1],bounds[3],stride):
                end=min(y+stride,bounds[3])
                box=alpha.crop((0,y,size,end)).getbbox()
                if box:groups.extend([box[0],y+box[1],box[2],y+box[3]])
            # 0..256 values encoded as character code + 32 (printable or Unicode).
            frames.append(''.join(chr(n+32) for n in groups))
        d[pose]=frames
    data[name]=d
line='const contactProfiles='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';'
start='/* GENERATED LIVE CONTACT PROFILES */'
end='/* END LIVE CONTACT PROFILES */'
block=start+'\n'+line+'\n'+end
if start in src:
    edited=re.sub(re.escape(start)+r'.*?'+re.escape(end),lambda _:block,src,flags=re.S)
else:
    edited=src.replace('const ids=Object.keys(catalog)',block+'\nconst ids=Object.keys(catalog)',1)
if '--verify' in sys.argv:
    assert src==edited,'contact profiles need regeneration'
else:
    runtime.write_text(edited)
print(f'{len(data)} IDs, {sum(len(v)*8 for v in data.values())} live cels, {len(line):,} chars')
