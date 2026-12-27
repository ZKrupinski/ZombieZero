"""Author a material-specific spotlight and wear pass over the v698 pitch set.
Usage: python bake.py INPUT_DIR OUTPUT_DIR (Pillow + NumPy).
"""
from pathlib import Path
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src,dst=map(Path,sys.argv[1:]); dst.mkdir(parents=True,exist_ok=True)
# (centre x/y, major/minor spread, angle, colour, strength).
# Non-mirrored compositions; size and edge definition follow each venue's emitters.
maps={
'junkyard': ([(.22,.23,194,94,-37,(255,166,66),.82),(.82,.47,151,64,28,(175,206,250),.65),(.30,.75,190,84,29,(250,111,51),.68)], 'rust', (109,56,31),(144,108,81),.63),
'rooftop':  ([(.30,.19,242,91,-25,(111,183,255),.76),(.77,.53,164,62,-20,(255,130,81),.85),(.28,.78,204,75,40,(161,146,254),.62)], 'asphalt',(32,42,60),(135,148,153),.55),
'frost':    ([(.63,.19,211,101,38,(172,232,255),.70),(.18,.49,170,54,-32,(114,164,255),.77),(.70,.77,242,101,-34,(148,253,243),.68)],'ice',(63,95,126),(147,197,224),.89),
'desert':   ([(.28,.22,280,120,-19,(255,204,130),.63),(.80,.63,184,90,30,(254,146,76),.80),(.37,.81,162,75,19,(255,220,170),.42)], 'sand',(126,77,46),(159,116,78),.06),
'sewer':    ([(.21,.26,148,66,-27,(181,237,94),.91),(.78,.52,206,80,35,(110,241,175),.77),(.31,.78,182,67,-30,(242,180,70),.79)], 'sludge',(47,70,38),(96,117,72),.81),
'temple':   ([(.30,.21,242,128,-41,(225,235,156),.71),(.75,.51,148,66,23,(255,168,59),.74),(.28,.75,214,80,-39,(146,216,135),.58)], 'stone',(66,83,47),(122,129,105),.22),
'neon':     ([(.22,.23,166,64,-34,(255,84,193),.98),(.76,.38,224,97,20,(65,202,255),.88),(.69,.70,155,64,-36,(182,105,255),.79),(.25,.82,170,80,21,(255,113,140),.64)], 'rubber',(44,33,67),(137,107,161),.96),
'moon':     ([(.24,.20,189,81,-30,(166,212,255),.79),(.78,.49,205,97,29,(235,212,165),.62),(.29,.78,205,77,20,(148,179,250),.67)], 'dust',(56,59,73),(124,131,147),.13),
'harbor':   ([(.23,.25,216,67,-31,(255,167,87),.85),(.78,.51,228,91,26,(111,220,239),.72),(.29,.79,168,59,27,(239,194,117),.61)], 'wood',(35,62,63),(134,128,98),.86),
'park':     ([(.30,.22,246,112,-32,(255,222,133),.62),(.73,.52,217,100,31,(205,239,169),.50),(.35,.78,223,96,-32,(255,187,96),.57)], 'grass',(105,82,43),(154,154,66),.07),
}
X,Y,W,H=88,120,783,1281
yy,xx=np.mgrid[:H,:W].astype('float32')
edge=np.minimum.reduce((xx,W-1-xx,yy,H-1-yy))
def fit(v): return np.clip(v,0,1)
def noise(rng,w,h):
 im=Image.fromarray(rng.integers(0,256,(h,w),dtype='uint8'))
 return np.asarray(im.resize((W,H),Image.Resampling.BICUBIC),dtype='float32')/127.5-1
def coords(x,y,a):
 c,s=math.cos(math.radians(a)),math.sin(math.radians(a))
 return (xx-x)*c+(yy-y)*s,(yy-y)*c-(xx-x)*s
def marks():
 m=Image.new('L',(960,1520));d=ImageDraw.Draw(m)
 d.rectangle((88,148,870,1389),outline=255,width=11)
 d.line((88,761,870,761),fill=255,width=14)
 d.ellipse((340,627,623,900),outline=255,width=13)
 d.ellipse((472,751,490,769),fill=255)
 for y,z in ((123,263),(1397,1263)):d.line((279,y,279,z,686,z,686,y),fill=255,width=13)
 return np.asarray(m.filter(ImageFilter.GaussianBlur(1.8)).crop((X,Y,X+W,Y+H)),dtype='float32')/255
chalk=marks()
def polychip(rng,x,y,sx,sy):
 return [(x+math.cos(a)*sx*r,y+math.sin(a)*sy*r) for a,r in zip(np.arange(6)*math.tau/6+rng.uniform(0,1),rng.uniform(.64,1.14,6))]
def wheel_tracks(kind,rng,fine,grain):
 # The keepers move only laterally: baselines follow the sprite's rendered
 # wheels (home y=663 and away y=97+22 in the 480×760 world, at 2× art).
 firm=kind not in ('grass','sand','dust','ice')
 wear={'grass':(91,68,37), 'sand':(107,71,43), 'dust':(52,50,63),
       'ice':(70,107,136), 'wood':(20,32,31)}.get(kind,(24,22,30))
 sediment={'grass':(140,122,59),'sand':(178,124,78),'dust':(124,127,143),
           'ice':(162,202,217),'wood':(132,115,85)}.get(kind,(93,84,85))
 masks=[Image.new('L',(W,H)) for _ in range(3)]
 d0,d1,d2=map(ImageDraw.Draw,masks)
 for yworld in (2*(97+22),2*663):
  centre=yworld-Y
  # Long weathered laps, then darker shorter braking strokes at side-to-side turn points.
  for k in range(23):
   width=float(rng.uniform(125,370) if k<10 else rng.uniform(58,218))
   start=float(rng.uniform(26,W-26-width))
   middle=centre+float(rng.normal(0,20))
   rise=float(rng.uniform(-22,22))
   slope=float(rng.uniform(-13,13))
   axle=float(rng.uniform(16,35))
   for side in (-.5,.5):
    n=max(12,int(width/4)); tilt=1 if k%2 else -1
    path=[]
    for j in range(n+1):
     t=j/n
     px=start+width*t
     py=middle+side*axle+slope*(t-.5)+rise*(t-.5)**2*2.4+2.1*math.sin(t*math.pi + k)
     path.append((px,py))
    for j in range(n):
     t=j/n
     taper=min(1,t*6,(1-t)*5)
     if taper<=0 or rng.random()<(.083 if k<10 else .053):continue
     alpha=int(taper*rng.uniform(33,68) if k<10 else taper*rng.uniform(79,158))
     d=d0 if k<10 else d1
     d.line(path[j:j+2],fill=alpha,width=max(1,round((8 if k<10 else 6)*taper)))
     if k>=10 and j%3!=1:
      x,y=path[j];ln=2.6+1.8*taper
      d.line(((x-1,y-ln*.55),(x+2.2*tilt,y+ln*.55)),fill=int(alpha*.67),width=1)
     if not firm and j%3==0:
      x,y=path[j]
      d2.line(((x,y+3.2),(x+4,y+3.4)),fill=int(alpha*.87),width=1)
 aged,fresh,ridge=(np.asarray(m,dtype='float32')/255 for m in (
  masks[0].filter(ImageFilter.GaussianBlur(1.9)),
  masks[1].filter(ImageFilter.GaussianBlur(.66)),
  masks[2].filter(ImageFilter.GaussianBlur(.66))))
 variation=fit(.79+.20*fine+.22*grain)
 return np.array(wear),np.array(sediment),fit((aged+fresh*1.16)*variation),ridge

sheet=Image.new('RGB',(1200,880),(19,24,31));label=ImageDraw.Draw(sheet)
for i,(name,(lamps,kind,dirt,chip,gloss)) in enumerate(maps.items()):
 rng=np.random.default_rng(8115+i)
 im=Image.open(src/(name+'.webp')).convert('RGB')
 old=np.asarray(im.crop((X,Y,X+W,Y+H)),dtype='float32')
 coarse=noise(rng,19,26);fine=noise(rng,161,237);grain=noise(rng,389,607)
 tone=np.zeros_like(old); lightness=np.zeros((H,W),dtype='float32')
 # Different edge roll-offs: projected pools, softer floodlights, rough broken sheen.
 for j,(px,py,rx,ry,a,c,energy) in enumerate(lamps):
  u,v=coords(px*W,py*H,a)
  t=(u/rx)**2+(v/ry)**2
  halo=np.exp(-t*.92)*.38
  pool=np.exp(-t**(1.16+j*.29)*2.15)*.75
  reflected=np.exp(-((u/(rx*.82))**2+(v/(ry*(.42 if j%2 else .63)))**2)*1.7)
  breakup=fit(.66+.27*coarse+.16*fine+.12*np.sin(u*.12+v*.06))
  term=energy*(31*(halo+pool)+50*gloss*reflected*breakup)
  tone+=term[:,:,None]*np.array(c,dtype='float32')/255
  lightness+=term
 shade=(7+13*fit(.50+.30*np.cos(xx/174+yy/265+i)+.28*coarse))*np.exp(-lightness/23)
 floor=old-shade[:,:,None]+tone
 free=fit((edge-10)/23)*(1-chalk)*np.where((abs(xx-W/2)<90)&(abs(yy-H/2)<109),.48,1.)
 # Wear forms are clustered and hand-offset instead of a regular tile or uniform overlay.
 clusters=[(.14,.20),(.79,.29),(.20,.44),(.75,.63),(.19,.76),(.80,.85)]
 for j,(cx,cy) in enumerate(clusters):
  x,y=W*(cx+rng.uniform(-.074,.074)),H*(cy+rng.uniform(-.041,.041))
  width,height=rng.uniform(35,76),rng.uniform(19,41)
  u,v=coords(x,y,rng.uniform(-43,40) if kind!='wood' else rng.uniform(-7,7))
  shape=(u/width)**2+(v/height)**2
  rag=fine*.20+coarse*.43+grain*.09
  patch=fit((1.05-shape+rag)*1.10)*free
  strength=.28 if kind in ('ice','grass','stone','sand','dust') else .39
  stain=(np.array(dirt,dtype='float32')+(grain*9)[:,:,None]+tone*.39)
  floor=floor*(1-strength*patch[:,:,None])+stain*(strength*patch[:,:,None])
  if kind in ('sludge','wood','ice','asphalt','rubber'):
   wet=fit((1.12-shape+rag)*3)*fit((shape-.48)*2.3)*patch
   wet*=fit((lightness-11)/24)*fit(.55+.38*fine+.27*np.sin(v*.2+u*.07))
   floor+=wet[:,:,None]*(12+tone*.46)
  # Flatten object-sized details; each cluster gets lifted chips and shallow scrapes.
  layer=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(layer,'RGBA')
  for k in range(int(rng.integers(8,16))):
   dx,dy=rng.normal(0,[width*.49,height*.50])
   sx=float(rng.uniform(1.5,5.3)); sy=float(rng.uniform(1.0,4.6))
   if kind in ('wood','rust','rubber','ice'): sx*=1.33
   px,py=x+dx,y+dy
   if not (13<px<W-13 and 13<py<H-13):continue
   pts=polychip(rng,px,py,sx,sy)
   local=lightness[int(py),int(px)]
   c=np.clip(np.array(chip)*rng.uniform(.72,1.13)+local*.24,0,214).astype(int)
   if kind in ('grass','sand','dust','ice','stone','rust'):
    d.polygon([(a+1,b+1.6) for a,b in pts],fill=(16,19,24,130))
   d.polygon(pts,fill=(*c, int(rng.integers(105,216))))
   d.line((pts[3],pts[4]),fill=(*np.minimum(c+24,221),115),width=1)
  for k in range(3):
   px,py=x+rng.uniform(-width,width),y+rng.uniform(-height,height)
   l=rng.uniform(10,34); tilt=rng.uniform(-.46,.38)
   if kind=='wood': tilt*=.17
   # Dark groove + offset edge catching light; broken into uneven segments.
   for t0,t1 in ((0,.36),(.44,.84)):
    vec=lambda shift: [(px+l*t,py+l*t*tilt+shift) for t in (t0,t1)]
    d.line(vec(0),fill=(20,23,29,113),width=2)
    d.line(vec(2),fill=(*chip,128),width=1)
  layer=np.asarray(layer,dtype='float32')
  op=layer[:,:,3:]/255*free[:,:,None]
  floor=floor*(1-op)+layer[:,:,:3]*op
 wear,sediment,skid,ridge=wheel_tracks(kind,rng,fine,grain)
 op=(skid*(.62 if kind=='ice' else .82))[:,:,None]
 floor=floor*(1-op)+(np.minimum(wear+tone*.13,floor*.69-2))*op
 op=(ridge*.6)[:,:,None]
 floor=floor*(1-op)+(sediment+tone*.17)*op
 # Protect the original line pigment and the exact perimeter, keep ceiling on
 # field brightness so the moving high-value white ball remains distinguishable.
 lum=np.sum(floor*np.array([.2126,.7152,.0722]),axis=2)
 floor-=np.maximum(0,lum-(148 if name in ('frost','desert','park') else 135))[:,:,None]*.92
 coverage=(fit(edge/20)*(1-chalk*.94))[:,:,None]
 result=old+(floor-old)*coverage
 im.paste(Image.fromarray(np.uint8(np.clip(result,0,255))),(X,Y))
 target=dst/(name+'.webp')
 for q in range(91,72,-2):
  im.save(target,quality=q,method=5)
  if target.stat().st_size<240000: break
 assert target.stat().st_size<245000
 l,t=(i%5)*240,(i//5)*440
 sheet.paste(im.resize((208,329),Image.Resampling.LANCZOS),(l+16,t+4))
 sheet.paste(im.crop((240,1282,560,1398)).resize((208,77),Image.Resampling.LANCZOS),(l+16,t+337))
 label.text((l+16,t+418),name.upper(),fill=(239,243,246))
 print(name,q,target.stat().st_size,flush=True)
sheet.save(dst.parent/'ZombieZero-Soccer-Spotlights-v699.jpg',quality=92)
