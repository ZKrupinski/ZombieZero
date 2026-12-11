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

# Each net has three impact lanes and eight frames. Front metalwork stays
# fixed throughout; only the nylon mesh responds to the ball.
GW,GH=496,184
waves=[0,.62,1,.59,-.26,-.13,.07,0]
def goal(team,lane,frame):
 im=Image.new('RGBA',(GW,GH)); d=ImageDraw.Draw(im)
 dx=1 if team==0 else -1 # bottom or top end, respectively
 edge=82
 cool=(81,163,190) if team==0 else (197,109,74)
 def project(u,j,h):
  return (GW/2+u*2,(edge+j*dx-h*.67)*2-72)
 # Translate into a frame whose public anchor is (124,36) at 1x.
 # Orthographic direction is constant for both ends, not mirrored lighting.
 def p(u,j,h):
  a,b=project(u,j,h); return a,b
 def ln(points,col,w):
  d.line(points,fill=col,width=w,joint='curve')
 def rt(u,v,h): return p(u*104*(1-.086*v),34*v,h)
 d.polygon([p(-109,0,0),p(109,0,0),p(101,39,0),p(-101,39,0)],fill=(32,42,33,106))
 for i in range(15):
  u=-1+2*i/14
  for k in range(2):
   # Roof mesh + vertical back mesh, drawn in independent curves.
   line=[]
   for a in range(25):
    t=a/24
    v=t if k==0 else 1
    h=28-17*t if k==0 else 11*(1-t)
    impact=waves[frame]*math.exp(-((u-lane)*2.05)**2)
    bow=impact*(10*v*v if k==0 else 10*math.sin(t*math.pi)+6*(1-t))
    drop=impact*(5*math.sin(t*math.pi) if k==0 else math.sin(t*math.pi)*2)
    line.append(p(u*104*(1-.086*v),34*v+bow,h-drop))
   ln(line,(116,136,129,189),2);ln([(a,b-1) for a,b in line],(244,233,188,207),1)
 for k in range(8):
  v=k/8
  for rear in (False,True):
   line=[]
   for i in range(45):
    u=-1+i/22
    impact=waves[frame]*math.exp(-((u-lane)*2.05)**2)
    j=34+impact*(10*math.sin(v*math.pi)+6*(1-v)) if rear else 34*v+impact*10*v*v
    h=11*(1-v)-impact*math.sin(v*math.pi)*2 if rear else 28-17*v-impact*5*math.sin(v*math.pi)
    line.append(p(u*104*(1-.086*(1 if rear else v)),j,h))
   ln(line,(63,79,70,165),3);ln([(a,b-1) for a,b in line],(232,224,179,205),1)
 for u in [-1,1]:
  for k in range(6):
   line=[rt(u,a/18,(28-17*a/18)*k/5) for a in range(19)]
   ln(line,(212,210,175,189),1)
 for u in [-104,104]:
  post=[p(u,0,0),p(u,0,29),p(u*.914,34,11),p(u*.914,34,0)]
  ln(post,(44,57,54,244),18);ln(post,(157,159,139,255),13);ln([(x-1,y-2) for x,y in post],(237,225,181,255),6)
  px,py=p(u,0,0);d.rounded_rectangle((px-11,py-3,px+11,py+8),3,fill=(83,91,84,255),outline=(176,173,142,255),width=2)
 # Triple-width anodized crossbar with strips and metal connectors.
 bar=[p(-105,0,29),p(105,0,29)]
 ln([(x,y+3) for x,y in bar],(54,57,44,255),19);ln(bar,(196,186,146,255),14)
 ln([(x,y-4) for x,y in bar],(249,235,187,255),4)
 ln([(x,y+3) for x,y in bar],(139,137,112,255),4)
 for u in [-102,-92,-83,83,92,102]:
  x,y=p(u,0,29)
  d.rectangle((x-5,y-6,x+5,y+6),fill=cool+(255,))
  d.rectangle((x-5,y-6,x+5,y-4),fill=mix(cool,(255,240,193),.43)+(255,))
 for u in [-103,103]:
  x,y=p(u,0,1);d.rectangle((x-6,y-1,x+5,y+5),fill=cool+(255,))
 for u in [-64,-38,-6,21,49,71]:
  x,y=p(u,0,29);d.line((x-3,y+1,x+3,y-1),fill=(141,139,113,255),width=1)
 return im
for team,name in [(0,'home'),(1,'away')]:
 out=Image.new('RGBA',(GW*8,GH*3))
 for row,lane in enumerate([-.58,0,.58]):
  for f in range(8):
   out.paste(goal(team,lane,f),(GW*f,GH*row))
 atlas(out,'soccer-goal-'+name+'.webp')
