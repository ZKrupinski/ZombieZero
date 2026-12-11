"""Rasterize the Zombie Soccer rolling ball and two independently lit goal atlases."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT=Path(__file__).resolve().parents[1]/'dist'
def norm(v): return v/np.linalg.norm(v)
def mix(a,b,t): return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def atlas(im,name): im.save(OUT/name,lossless=True,method=5)

# Sphere panels follow an icosahedral layout. The spin rotates its surface
# through screen depth, not merely the same five-sided patches in 2D.
phi=(1+math.sqrt(5))/2
ico=np.array([norm(np.roll([0,a,b*phi],i)) for i in range(3) for a in [-1,1] for b in [-1,1]])
hexes=[norm(ico[i]+ico[j]+ico[k]) for i in range(12) for j in range(i+1,12) for k in range(j+1,12) if min(ico[i]@ico[j],ico[j]@ico[k],ico[k]@ico[i])>.44]
seeds=np.vstack([ico,hexes])
N=128; B=Image.new('RGBA',(64*12,64))
yy,xx=np.mgrid[:N,:N]; x=(xx+.5-N/2)/(N*.451); y=(yy+.5-N/2)/(N*.451)
z=np.sqrt(np.maximum(0,1-x*x-y*y)); points=np.stack([x,y,z],axis=-1)
light=np.clip(points@norm(np.array([-.53,-.68,.83])),0,1)
spec=np.clip(points@norm(np.array([-.26,-.37,1.])),0,1)**42
for f in range(12):
 a=2*math.pi*f/12;c=math.cos(a);s=math.sin(a)
 moved=points@np.array([[c,0,s],[0,1,0],[-s,0,c]])
 sdot=moved@seeds.T
 idx=sdot.argmax(-1); best=np.partition(sdot,-2,axis=-1)[...,-2:]
 seam=np.clip((best[...,1]-best[...,0])/.021,0,1)
 dark=idx<12
 base=np.where(dark[...,None],np.array([30,42,49]),np.array([252,246,216]))
 base=base*(.53+.47*(np.round(light*8)/8)[...,None])+np.array([53,62,67])*(.19*(1-light[...,None]))
 base=base*(.54+.46*seam[...,None])+spec[...,None]*np.where(dark[...,None],64,19)
 base=np.where((x*x+y*y>.943)[...,None],base*.48,base)
 data=np.dstack([np.clip(base,0,255),np.where(x*x+y*y<1,255,0)]).astype('uint8')
 B.paste(Image.fromarray(data).resize((64,64),Image.Resampling.LANCZOS),(64*f,0))
atlas(B,'soccer-ball.webp')

# A single solid model viewed by the same high orthographic camera from
# opposite ends of the pitch. Only painted end accents change per side.
GW,GH=496,224
DEPTH=38
POST=35
waves=[0,.66,1,.59,-.25,-.15,.06,0]
def goal(team,lane,frame):
 im=Image.new('RGBA',(GW,GH));d=ImageDraw.Draw(im)
 direction=1 if team==0 else -1
 paint=(73,155,178) if team==0 else (187,96,64)
 def P(x,v,z):return (GW/2+x*2,GH/2+(v*direction-z*.29)*2)
 def line(points,c,w):d.line(points,fill=c,width=w,joint='curve')
 def pt(u,v,h,mesh=True):
  # Anchor the net against both rear corners. The impulse pulls slack away
  # along the shot axis, rather than lifting the frame or shifting the posts.
  pulse=waves[frame]*math.exp(-((u-lane)*2.65)**2)*(1-u*u)**.5 if mesh else 0
  return P(u*(104-2*v),DEPTH*v+pulse*(11*v*v)*(.4+.6*math.sin(h*math.pi)),h*(POST-3.3*v)-pulse*2.4*v*h)
 def fill(poly,c):d.polygon(poly,fill=c)
 def span(a,b):return [a+(b-a)*i/28 for i in range(29)]
 def net(points,main=(225,224,191,194),shade=(57,73,59,120)):
  line([(x+.7,y+.8) for x,y in points],shade,3)
  line(points,main,2)
 def pipe(a,b,width=12,trim=False):
  line([(x,y+2) for x,y in [a,b]],(59,63,49,218),width+5)
  line([a,b],(160,163,149,255),width)
  line([(x,y-2) for x,y in [a,b]],(240,232,197,255),max(2,width//3))
  if trim:
   for u in [.032,.084,.916,.968]:
    x1=a[0]+(b[0]-a[0])*(u-.016);x2=a[0]+(b[0]-a[0])*(u+.016)
    yy=a[1];line([(x1,yy+1),(x2,yy+1)],paint+(255,),width-3)
    line([(x1,yy-2),(x2,yy-2)],mix(paint,(249,238,196),.32)+(255,),3)
 # Painted mouth on the playing plane and quiet contact shadow, with no
 # solid front panel or heavy bottom rail across the opening.
 d.polygon([P(-109,0,0),P(108,0,0),P(107,DEPTH+3,0),P(-105,DEPTH+3,0)],fill=(34,51,28,63))
 line([P(-105,0,0),P(105,0,0)],(240,229,175,227),4)
 fill([pt(-1,1,0),pt(1,1,0),pt(1,1,1),pt(-1,1,1)],(40,61,41,75))
 fill([pt(-1,0,1),pt(1,0,1),pt(1,1,1),pt(-1,1,1)],(222,224,180,30))
 # Rear panel, then thin nylon roof and paired side panels.
 for i in range(17):
  u=-1+i/8
  net([pt(u,1,h) for h in span(0,1)],(206,217,183,190))
 for h in [.18,.37,.56,.76,.95]:
  net([pt(u,1,h) for u in span(-1,1)],(217,222,187,200))
 for i in range(17):
  u=-1+i/8
  net([pt(u,v,1) for v in span(0,1)],(240,233,198,185))
 for v in [.2,.4,.6,.8]:
  net([pt(u,v,1) for u in span(-1,1)],(236,231,195,195))
 for u in [-1,1]:
  for j in range(1,5):
   h=j/5; net([pt(u,v,h) for v in span(0,1)],(226,222,187,176))
   v=j/5; net([pt(u,v,h) for h in span(0,1)],(231,218,182,180))
  # Rear upright/stanchion and solid side support, kept visually slimmer
  # than the mouth. Real ground anchors, not a giant lower front bar.
  pipe(pt(u,1,0,False),pt(u,1,1,False),6)
  pipe(pt(u,0,1,False),pt(u,1,1,False),7)
  for v in [0,1]:
   x,y=pt(u,v,0,False)
   d.ellipse((x-9,y-2,x+9,y+5),fill=(63,69,55,211))
   d.rounded_rectangle((x-7,y-4,x+7,y+2),2,fill=(181,178,145,255))
  a,b=pt(u,0,0,False),pt(u,0,1,False)
  pipe(a,b,13)
  x,y=a;d.rectangle((x-5,y-9,x+5,y-5),fill=paint+(255,))
 pipe(pt(-1,0,1,False),pt(1,0,1,False),13,True)
 return im
for team,name in [(0,'home'),(1,'away')]:
 out=Image.new('RGBA',(GW*8,GH*3))
 for row,lane in enumerate([-.58,0,.58]):
  for f in range(8):
   out.paste(goal(team,lane,f),(GW*f,GH*row))
 atlas(out,'soccer-goal-'+name+'.webp')
