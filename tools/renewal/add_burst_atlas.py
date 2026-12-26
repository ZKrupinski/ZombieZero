"""Bake a small shared comic-impact sprite sheet behind modular death pieces.
All lights/sparks are bitmap cels; no runtime per-particle allocation."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math, random, hashlib, json, sys
O=Path(sys.argv[1]);mf=O/'death_manifest.json';m=json.loads(mf.read_text())
w,h=m['cell'];unit=m.get('reference_height',140)/140;cx,cy=m['foot_anchor'][0],m['foot_anchor'][1]-100*unit
S=3
def effect(kind,f):
 im=Image.new('RGBA',(w*S,h*S))
 if f<2:return im.resize((w,h))
 critical=kind=='critical';strength=(1.22 if critical else 1)*unit
 r=[0,0,24,92,105,112,119,126][f]*strength
 opacity=[0,0,.65,1,.94,.78,.49,.22][f]
 def poly(canvas,pts,col):ImageDraw.Draw(canvas).polygon([(round(x*S),round(y*S)) for x,y in pts],fill=col)
 def rgba(c,a=1):return (*c,round(min(1,a*opacity)*255))
 glow=Image.new('RGBA',im.size);d=ImageDraw.Draw(glow)
 # Small warm center glow, distinct from the sharp gold/white pointed flash.
 center=[0,0,15,38,32,21,9,0][f]*strength
 if center:
  d.ellipse(((cx-center)*S,(cy-center)*S,(cx+center)*S,(cy+center)*S),fill=rgba((255,180,53),.92))
  im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(8*S*unit)))
 rng=random.Random(321 if critical else 159)
 if f in (3,4):
  rays=12;outer=r*.88;inner=outer*.20
  pts=[(cx+math.cos(i*math.pi/rays)*(outer if i%2==0 else inner),cy+math.sin(i*math.pi/rays)*(outer if i%2==0 else inner)) for i in range(2*rays)]
  poly(im,pts,rgba((255,171,36),.95))
  poly(im,[(cx+(x-cx)*.79,cy+(y-cy)*.79) for x,y in pts],rgba((255,251,202),.98))
 # Each ray has a different length and angular orientation; fades from gold into pinpoints.
 for j in range(11 if critical else 8):
  a=(j*2*math.pi/(11 if critical else 8))+rng.uniform(-.19,.19);dx,dy=math.cos(a),math.sin(a)
  nx,ny=-dy,dx;rr=r*rng.uniform(.60,1.08);inner=rr*(.14 if f<=3 else .48 if f==4 else .72);width=max(1,7.2*(1-(f-2)/6))*strength*rng.uniform(.6,1.4)
  pts=[(cx+dx*inner,cy+dy*inner),(cx+dx*(rr*.56)+nx*width,cy+dy*(rr*.56)+ny*width),(cx+dx*rr,cy+dy*rr),(cx+dx*(rr*.56)-nx*width,cy+dy*(rr*.56)-ny*width)]
  if f<=5:
   poly(im,pts,rgba((255,169,39),.86))
   poly(im,[(cx+dx*inner,cy+dy*inner),(cx+dx*(rr*.60)+nx*width*.38,cy+dy*(rr*.60)+ny*width*.38),(cx+dx*rr,cy+dy*rr),(cx+dx*(rr*.60)-nx*width*.38,cy+dy*(rr*.60)-ny*width*.38)],rgba((255,249,208),1))
  else:
   xx,yy=cx+dx*rr*.94,cy+dy*rr*.94;d=ImageDraw.Draw(im);sz=max(1.1,width*.6);d.ellipse(((xx-sz)*S,(yy-sz)*S,(xx+sz)*S,(yy+sz)*S),fill=rgba((255,206,81),.85))
 # Separate chunky white-hot stars from the flare: no identical concentric circle.
 for j in range(13 if critical else 8):
  a=rng.uniform(0,math.tau);rad=r*rng.uniform(.42,1.02);x=cx+math.cos(a)*rad;y=cy+math.sin(a)*rad;sz=unit*rng.uniform(1.4,4.8)*max(.2,1-(f-2)*.10)
  poly(im,[(x,y-sz*1.6),(x+sz,y),(x,y+sz*1.6),(x-sz,y)],rgba((255,248,201),.96))
 return im.resize((w,h),Image.Resampling.LANCZOS)
entries={};items=[];x=y=2;row=0;W=1024
for kind in m['kinds']:
 for f in range(m['frames']):
  im=effect(kind,f);bb=im.getchannel('A').getbbox();k=f'BURST/{kind}/{f}'
  if not bb:entries[k]={'empty':True,'rect':[0,0,0,0],'offset':[0,0]};continue
  iw,ih=bb[2]-bb[0],bb[3]-bb[1]
  assert all((bb[0]>0,bb[1]>0,bb[2]<w,bb[3]<h)),(k,bb)
  if x+iw+2>W:x=2;y+=row+4;row=0
  entries[k]={'rect':[x,y,iw,ih],'offset':[bb[0],bb[1]]};items.append((x,y,im.crop(bb)));x+=iw+4;row=max(row,ih)
atlas=Image.new('RGBA',(W,y+row+2))
for x,y,p in items:atlas.paste(p,(x,y))
path=O/'death_burst.png';atlas.save(path,optimize=True)
m['packs']['burst']={'file':path.name,'size':list(atlas.size),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'entries':entries}
m['modules']=sorted([x for x in m['modules'] if x!='BURST']+['BURST']);m['total_cells']=sum(len(v['entries']) for v in m['packs'].values());m['empty_cells']=sum(e.get('empty',False) for p in m['packs'].values() for e in p['entries'].values())
mf.write_text(json.dumps(m,indent=2));print('Shared burst frames',len(entries),atlas.size)
