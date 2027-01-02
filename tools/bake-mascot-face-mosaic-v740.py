"""Bake transition-only mosaics from the approved modular front-facing game sprites.

No generated substitute art or runtime asset composition: the head, expression and
hairstyle are the exact walk atlas rectangles/offsets and renderer colour palettes.
"""
from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import numpy as np,json,hashlib,random,re
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'dist/assets/ip/renewal-v2/walk'; OUT=ROOT/'dist/assets/ip/renewal-v2/transition'; OUT.mkdir(parents=True,exist_ok=True)
m=json.loads((SRC/'manifest.json').read_text())
for name in ('head','face','hair'):
    meta=m[name]
    assert hashlib.sha256((SRC/meta['file']).read_bytes()).hexdigest()==meta['sha256']
imgs={k:Image.open(SRC/m[k]['file']).convert('RGBA') for k in ('head','face','hair')}
# Identical wardrobe combinations from the 36 approved CLAW mascot variants; omit bodies.
looks=[(1,4,1,1),(2,1,19,1),(3,6,31,2),(4,9,22,1),(5,12,34,3),(12,15,2,5),
(14,19,32,1),(17,20,13,6),(1,32,14,1),(3,5,15,1),(4,7,7,2),(5,10,25,1),
(12,11,37,3),(14,14,6,1),(17,17,24,7),(2,18,36,1),(3,21,4,4),(4,23,20,1),
(5,24,10,5),(12,27,40,1),(14,28,16,2),(17,30,17,1),(2,34,18,6),(1,35,8,8),
(3,3,21,2),(4,8,33,1),(5,13,23,5),(12,16,35,1),(14,22,26,3),(17,25,38,1),
(1,26,27,7),(2,29,39,1),(3,31,28,6),(4,33,29,1),(5,36,41,4),(12,2,42,1)]
# Match the production palette and hair tone transforms.
HAIR_LUMA=[[26,64,95],[61,100,132],[125,195,219],[35,80,103],[93,143,167],[33,87,98],[35,67,106],[62,98,126],[144,219,245],[47,87,131],[91,150,185],[52,86,123]]
RAMP={'red':np.array([[113,23,25],[183,44,43],[244,100,83]]),'gold':np.array([[143,88,22],[233,183,48],[255,237,122]])}
def rgb(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
def crop(k,key,skin=1,hair=0):
    tone=None
    if k=='hair' and hair>18:
        tone='red' if hair<=30 else 'gold';hair-=18 if tone=='red' else 30
        key=f'H{hair:02d}/front'
    meta=m[k]['entries'][key]
    if meta.get('empty'):return Image.new('RGBA',(1,1)),(0,0)
    x,y,w,h=meta['rect'];a=np.array(imgs[k].crop((x,y,x+w,y+h)))
    if skin!=1:
        ratio=rgb(m['palette'][skin-1])/rgb(m['palette'][0])
        a[:,:,:3]=np.floor(np.clip(a[:,:,:3]*ratio,0,255)+.5).astype('uint8')
    if tone:
        c=a[:,:,:3].astype(float);r,g,b=c[:,:,0],c[:,:,1],c[:,:,2]
        lum=.2126*r+.7152*g+.0722*b
        lo,mid,hi=HAIR_LUMA[hair-1];dark=lum<mid
        u=np.minimum(1.25,np.abs(lum-mid)/np.maximum(np.where(dark,mid-lo,hi-mid),12))
        ramp=RAMP[tone];arr=ramp[1]+u[:,:,None]*(np.where(dark[:,:,None],ramp[0],ramp[2])-ramp[1])
        preserve=(r>g*1.6)&(b>g*.7)&(hair==11)
        a[:,:,:3]=np.where(preserve[:,:,None],c,np.floor(np.clip(arr,0,255)+.5)).astype('uint8')
    a[a[:,:,3]==0,:3]=0
    return Image.fromarray(a),tuple(meta['offset'])
heads=[]
for _,f,h,p in looks:
    im=Image.new('RGBA',(128,128))
    for part,key,s,hh in [('head','front',p,0),('face',f'A{f:02d}/front',p if f in (8,28) else 1,0),('hair',f'H{h:02d}/front',1,h)]:
        tile,pos=crop(part,key,s,hh);im.alpha_composite(tile,pos)
    heads.append(im)
# Same proportional camera/scale for all faces; retain entire hair silhouette.
union=[min(im.getbbox()[0] for im in heads),min(im.getbbox()[1] for im in heads),max(im.getbbox()[2] for im in heads),max(im.getbbox()[3] for im in heads)]
print('Common head bounds',union)
CELL=72;N=8
def cell(im,look):
    _,f,h,p=look
    use=im.crop(union)
    scale=(CELL-5)/max(use.size)
    use=use.resize(tuple(round(n*scale) for n in use.size),Image.Resampling.LANCZOS)
    tile=Image.new('RGBA',(CELL,CELL))
    d=ImageDraw.Draw(tile)
    # A restrained, almost black recess behind the original cube silhouette.
    # Existing soft cube volumes, palette and expressions stay the focal point.
    c=rgb(m['palette'][p-1]); bg=tuple((c*.13+np.array([10,17,25])).astype(int))+(188,)
    d.rounded_rectangle((1,1,CELL-2,CELL-2),radius=3,fill=bg,outline=(88,125,129,116),width=1)
    d.line((4,2,CELL-5,2),fill=(194,230,205,100),width=1)
    x=(CELL-use.width)//2;y=(CELL-use.height)//2
    mask=Image.new('L',tile.size);mask.paste(use.getchannel('A'),(x+1,y+2));mask=mask.filter(ImageFilter.GaussianBlur(1.2))
    shadow=Image.new('RGBA',tile.size,(0,0,0,0));shadow.putalpha(mask.point(lambda v:int(v*.64)));tile.alpha_composite(shadow)
    tile.alpha_composite(use,(x,y))
    return tile
def main():
    tiles=[cell(i,l) for i,l in zip(heads,looks)]
    preview=Image.new('RGBA',(6*CELL,6*CELL))
    for i,t in enumerate(tiles):preview.alpha_composite(t,(i%6*CELL,i//6*CELL))
    # The compact preview is only a development artifact; runtime uses the three mosaics.
    patterns=[]
    for k in range(3):
        rng=random.Random(74017+k*163)
        # Cover every approved variant, then a second shuffled bag without neighbouring duplicates.
        order=[]
        while len(order)<N*N:
            pool=list(range(len(tiles)));rng.shuffle(pool)
            while pool and len(order)<N*N:
                above=order[len(order)-N] if len(order)>=N else -1
                left=order[-1] if len(order)%N else -1
                eligible=[i for i in pool if i not in (above,left)]
                i=eligible[0] if eligible else pool[0]
                pool.remove(i);order.append(i)
        assert len(set(order))==36
        atlas=Image.new('RGBA',(N*CELL,N*CELL))
        for at,i in enumerate(order):atlas.alpha_composite(tiles[i],(at%N*CELL,at//N*CELL))
        path=OUT/f'face-mosaic-{k}.webp';atlas.save(path,'WEBP',quality=86,method=6,exact=True)
        patterns.append({'file':path.name,'size':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'order':order})
    (OUT/'mosaics.json').write_text(json.dumps({'source':{k:m[k]['sha256'] for k in ('head','face','hair')},'looks':looks,'grid':N,'cell':CELL,'patterns':patterns},indent=2))
    print([p['size'] for p in patterns])

if __name__=="__main__": main()
