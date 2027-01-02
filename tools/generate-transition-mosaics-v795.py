"""Bake seamless head-only crowds from the approved modular game art.

The 36 exact heads are composited on a wrapped 8x12 lattice. The foreground
silhouettes overlap; a second shifted layer of heads fills the tiny interstices
without a card, border, flat backdrop or runtime per-face rendering.
"""
from pathlib import Path
import hashlib, io, json, random, runpy
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
base=runpy.run_path(str(ROOT/'tools/bake-mascot-face-mosaic-v740.py'))
layout=runpy.run_path(str(ROOT/'tools/generate-transition-mosaics-v783.py'))
heads, looks, manifest=base['heads'],base['looks'],base['m']
OUT=base['OUT']
COLS,ROWS,CELL=8,12,72
W,H=COLS*CELL,ROWS*CELL
PAD=160
SCALE=1.38
ANGLES=(-5,-4,-3,3,4,5)

def make_layer(order,angles,jitter,offset):
    # Every head shares the same physical scale; preserve all original art,
    # including eyes/teeth and hair volume. Draw bottom to top so eyes and
    # mouths sit in front of the next row's hair, not vice versa.
    images=[]
    for face,angle in zip(order,angles):
        head=heads[face].crop(heads[face].getbbox())
        head=head.resize(tuple(round(n*SCALE) for n in head.size),Image.Resampling.LANCZOS)
        images.append(head.rotate(angle,Image.Resampling.BICUBIC,expand=True))
    sheet=Image.new('RGBA',(W+2*PAD,H+2*PAD))
    for row in range(ROWS+1,-3,-1):
        for col in range(-2,COLS+2):
            i=(row%ROWS)*COLS+col%COLS
            head=images[i];dx,dy=jitter[i]
            x=PAD+col*CELL+CELL//2+dx+offset[0]-head.width//2
            y=PAD+row*CELL+CELL//2+dy+offset[1]-head.height//2
            sheet.alpha_composite(head,(x,y))
    return sheet

def build(n):
    rng=random.Random(795000+n*173)
    order=layout['arrangement'](rng)
    angles=[rng.choice(ANGLES) for _ in order]
    jitter=[(rng.randint(-2,2),rng.randint(-2,2)) for _ in order]
    box=(PAD,PAD,PAD+W,PAD+H)
    foreground=make_layer(order,angles,jitter,(0,0))
    fg_alpha=foreground.crop(box).getchannel('A').histogram()
    # A true head-only underlay, not an opaque field hidden behind the crowd.
    under=make_layer(order,angles,jitter,(CELL//2,CELL//2))
    under.alpha_composite(foreground)
    out=under.crop(box)
    alpha=out.getchannel('A').histogram()
    assert sum(alpha[:250])==0,(n,'uncovered pixel',sum(alpha[:250]))
    data=io.BytesIO()
    out.convert('RGB').save(data,'WEBP',quality=88,method=6)
    data=data.getvalue()
    name=f'face-mosaic-v795-{n}.webp'
    return data,dict(file=name,size=len(data),sha256=hashlib.sha256(data).hexdigest(),
                     order=order,angles=angles,foreground_coverage=round(sum(fg_alpha[250:])/(W*H),6),
                     uncovered_pixels=sum(alpha[:250]))

def main():
    patterns=[]
    for n in range(6):
        data,meta=build(n)
        (OUT/meta['file']).write_bytes(data)
        patterns.append(meta)
    (OUT/'mosaics-v795.json').write_text(json.dumps(dict(version=795,
      source={k:manifest[k]['sha256'] for k in ('head','face','hair')},looks=looks,
      cols=COLS,rows=ROWS,cell=CELL,layout='overlapping-heads-only',patterns=patterns),indent=2)+'\n')
    print([(x['size'],x['foreground_coverage'],x['uncovered_pixels']) for x in patterns])

if __name__=='__main__':main()
