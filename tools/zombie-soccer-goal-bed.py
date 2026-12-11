"""Bake the two goal recesses into the approved orthographic background."""
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw, ImageFilter
root=Path(__file__).resolve().parents[1]/'dist'
source=Image.open(root/'soccer-park.webp').convert('RGB')
base=source.convert('RGBA')
rng=Random(917)
def rgb(t,n):return tuple(max(0,min(255,x+n)) for x in t)

for side in [0,1]:
    y=58 if side==0 else 702
    direct=-1 if side==0 else 1
    team=(156,89,61) if side==0 else (62,119,148)
    ctx=ImageDraw.Draw(base)
    def quad(x,depth): return (round(x*2), round((y+direct*depth)*2))
    def polygon(points,color):ctx.polygon([quad(*p) for p in points],fill=color)
    def line(points,color,width=2):ctx.line([quad(*p) for p in points],fill=color,width=width)
    # Deep inset: a warm slate trim around an irregular, desaturated stone bed.
    polygon([(134,-.2),(346,-.2),(349,41),(342,46),(138,46),(131,41)],(61,65,55,255))
    polygon([(139,2),(341,2),(345,37),(337,41),(143,41),(135,37)],(66,75,76,255))
    floor=Image.new('RGBA',(408,76));d=ImageDraw.Draw(floor)
    for row in range(4):
        for col in range(-1,10):
            x=col*49+(24 if row%2 else 0)
            bx=max(0,x+1);ex=min(407,x+47)
            if bx>=ex:continue
            t=(88,96,97) if row%2 else (90,98,99)
            if side==0:t=(92,87,79) if row%2 else (100,94,84)
            cl=rgb(t,rng.randrange(-9,10))
            d.rectangle((bx,row*19+1,ex,row*19+18),fill=cl+(255,))
            d.line((bx,row*19+2,ex-1,row*19+2),fill=rgb(cl,13)+(255,),width=1)
            d.line((bx,row*19+17,ex,row*19+17),fill=rgb(cl,-12)+(255,),width=2)
            for _ in range(18):
                rx=rng.randint(bx,ex);ry=row*19+rng.randint(3,15)
                w=rng.randint(1,7);h=rng.randint(1,3)
                d.rectangle((rx,ry,min(ex,rx+w),ry+h),fill=rgb(cl,rng.randrange(-10,11))+(255,))
    if side==0:floor=floor.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    base.alpha_composite(floor,(276,int((y-39 if side==0 else y+1)*2)))
    ctx=ImageDraw.Draw(base)
    # Side cheek foundations mate directly into the original wall ends.
    for x,dirx in [(134,1),(346,-1)]:
        def ch(coords,color):polygon([(x+dirx*w,z) for w,z in coords],color)
        ch([(-4,-1),(8,0),(8,38),(0,43),(-5,40)],(75,77,66,255))
        ch([(-5,0),(4,0),(4,39),(-2,43),(-7,40)],(157,153,131,255))
        ch([(-5,0),(4,0),(4,4),(-5,4)],(191,182,151,255))
        for at in [6,18,30]:
            line([(x-4*dirx,at),(x+4*dirx,at)],(109,105,85,255),2)
        # Front anchor plate partly set into turf, with a clear contact shadow.
        ch([(-9,-6),(7,-6),(10,-2),(10,6),(-8,7),(-11,3)],(67,71,55,255))
        ch([(-8,-5),(6,-5),(8,-2),(8,5),(-7,5),(-9,2)],(165,162,140,255))
        ch([(-6,-3),(5,-3),(5,2),(-6,2)],team+(255,))
        for wx in [-5,5]:
            for dz in [-2,2]:
                px,py=quad(x+wx, dz);ctx.rectangle((px-1,py-1,px+1,py+1),fill=(225,210,171,255))
        # Narrow inset coating ties the two team guides to the physical wall.
        line([(x+8*dirx,7),(x+8*dirx,32)],team+(255,),2)
    # Rear curb: same horizontal cap language as the existing end-board rails.
    polygon([(136,39),(344,39),(346,44),(342,47),(138,47),(134,44)],(90,88,72,255))
    polygon([(137,41),(343,41),(344,45),(341,47),(139,47),(136,45)],(160,152,125,255))
    line([(142,46),(338,46)],(206,189,150,255),2)
    for x in [158,181,205,232,258,284,311,335]:
        line([(x,42),(x,46)],(102,99,79,255),2)
    # Depth cue: broad cast shadow from the crossbar, darker in the back.
    shade=Image.new('RGBA',base.size)
    sd=ImageDraw.Draw(shade)
    def sha_poly(points,alpha):
        sd.polygon([quad(*p) for p in points],fill=(23,28,29,alpha))
    sha_poly([(137,34),(344,34),(344,40),(136,40)],111)
    sha_poly([(136,0),(149,0),(157,40),(145,40)],115)
    sha_poly([(331,0),(343,0),(343,40),(337,40)],77)
    sha_poly([(142,7),(339,7),(339,10),(143,10)],78)
    for x in range(153,337,13):
        sha_poly([(x,11),(x+1,11),(x+6,35),(x+5,35)],35)
    base=Image.alpha_composite(base,shade.filter(ImageFilter.GaussianBlur(1.55)))
    ctx=ImageDraw.Draw(base)
    line([(139,.5),(341,.5)],(224,213,167,255),4)
    line([(147,2),(330,2)],(189,172,133,255),1)
base.convert('RGB').save(root/'soccer-park-goals.webp',quality=91,method=6)
