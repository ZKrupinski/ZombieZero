"""ZombieZero v2.1 new boss production resource. Editable procedural 3D scene.
All shapes are actual meshes; no painted reference cutouts. Front -Y. 
Run: blender -b -t 3 --factory-startup --python render_bosses.py -- --out ./frames --ids B01 --preview
"""
import bpy, math, os, sys, argparse, json, random
from mathutils import Vector
from math import sin,cos,pi
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"tools/renewal"))
from illustrative_material import npr,ENABLED as NPR_ENABLED
P=argparse.ArgumentParser();P.add_argument('--out',required=True);P.add_argument('--ids',default='B01');P.add_argument('--preview',action='store_true');P.add_argument('--poses',default='idle:0,left:3,attack:3,special_b:4,hit:1,death:4');P.add_argument('--samples',type=int,default=12);P.add_argument('--threads',type=int,default=3);P.add_argument('--size',type=int,default=256);P.add_argument('--render-percent',type=int,default=100);P.add_argument('--eevee',action='store_true');P.add_argument('--save-models',action='store_true');P.add_argument('--clips',default='idle,front,left,right,hit,death,attack,special_b,critical')
A=P.parse_args(sys.argv[sys.argv.index('--')+1:]);os.makedirs(A.out,exist_ok=True)
NPR_PLAN_PATH=Path(A.out).resolve().parents[1]/'enemy-plan.json'
NPR_PLAN=json.loads(NPR_PLAN_PATH.read_text())['plan'] if NPR_ENABLED and NPR_PLAN_PATH.exists() else None
def rgb(h):
 def lin(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
 return tuple(lin(int(h[i:i+2],16)/255) for i in (0,2,4))
M={}
def mat(n,h,rough=.57,metal=0,emit=0):
 if n in M:return M[n]
 m=bpy.data.materials.new(n);m.use_nodes=True;m.diffuse_color=(*rgb(h),1)
 s=m.node_tree.nodes.get('Principled BSDF');s.inputs['Base Color'].default_value=m.diffuse_color;s.inputs['Roughness'].default_value=rough;s.inputs['Metallic'].default_value=metal;s.inputs['Specular IOR Level'].default_value=.27
 s.inputs['Emission Color'].default_value=m.diffuse_color;s.inputs['Emission Strength'].default_value=emit
 # Local contact AO, preserving open-plane hue instead of globally crushing midtones.
 nodes=m.node_tree.nodes;links=m.node_tree.links
 ao=nodes.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.16;ao.samples=4
 tint=nodes.new('ShaderNodeRGB');tint.outputs[0].default_value=m.diffuse_color
 weight=nodes.new('ShaderNodeMath');weight.operation='MULTIPLY_ADD';weight.inputs[1].default_value=.18;weight.inputs[2].default_value=.82;links.new(ao.outputs['AO'],weight.inputs[0])
 mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;links.new(tint.outputs[0],mix.inputs[1]);links.new(weight.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],s.inputs['Base Color'])
 npr(m,m.diffuse_color[:3],rough,metal,emit)
 M[n]=m;return m
def glass(name,tint='EAF4F4'):
 # A thin real optical cover, not a flat white highlight. Only over a solid chamber.
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*rgb(tint),1)
 nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=m.diffuse_color;b.inputs['Roughness'].default_value=.20;b.inputs['Metallic'].default_value=.05
 # 96% transparent lobe ensures colorful contents remain legible at 110px.
 # The narrow glossy lobe and accent strips convey the acrylic highlight.
 t=nodes.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=(.98,.98,.98,1)
 mix=nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=.04
 links.new(t.outputs[0],mix.inputs[1]);links.new(b.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],nodes.get('Material Output').inputs['Surface'])
 return m
def empty(name,loc=(0,0,0),p=None):
 o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);o.parent=p;o.location=loc;return o
def mesh(name,verts,faces,loc,ma,p,bevel=0):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.parent=p;o.location=loc;o.data.materials.append(ma)
 if bevel:
  b=o.modifiers.new('rounded narrow plane edges','BEVEL');b.width=bevel;b.segments=4;b.limit_method='ANGLE'
  n=o.modifiers.new('weighted soft plane normals','WEIGHTED_NORMAL');n.keep_sharp=True;n.weight=50
 return o
def softbox(name,loc,dims,radius,puff,material,p):
 # Gently rounded sculpted planes; shared vertices prevent face seams.
 h=[d*.5 for d in dims];r=min(radius,min(h)*.36);steps=(-1,-.96,-.88,-.72,-.43,0,.43,.72,.88,.96,1)
 verts=[];faces=[];keys={}
 def add(v):
  k=tuple(round(c,7) for c in v)
  if k not in keys:keys[k]=len(verts);verts.append(tuple(v))
  return keys[k]
 for axis in range(3):
  u,v=[k for k in range(3) if k!=axis]
  for side in (-1,1):
   grid=[]
   for a in steps:
    row=[]
    for b in steps:
     q=[0.,0.,0.];q[axis]=side*h[axis];q[u]=a*h[u];q[v]=b*h[v]
     c=[max(-h[k]+r,min(h[k]-r,q[k])) for k in range(3)]
     delta=Vector([q[k]-c[k] for k in range(3)]).normalized()*r
     for k in range(3):q[k]=c[k]+delta[k]
     q[axis]+=side*puff*(1-a*a)*(1-b*b);row.append(add(q))
    grid.append(row)
   for j in range(len(steps)-1):
    for k in range(len(steps)-1):
     ids=[grid[j][k],grid[j+1][k],grid[j+1][k+1],grid[j][k+1]]
     v0,v1,v2=[Vector(verts[i]) for i in ids[:3]]
     if (v1-v0).cross(v2-v0)[axis]*side<0:ids.reverse()
     faces.append(ids)
 o=mesh(name,verts,faces,loc,material,p)
 for f in o.data.polygons:f.use_smooth=True
 return o
def cube(n,l,d,m,p=None,r=.055,rot=None):
 if min(d)>.23 and r>=.045:
  o=softbox(n,l,d,r*1.13,min(.025,min(d)*.026),m,p)
  if rot:o.rotation_euler=rot
  return o
 x,y,z=[c*.5 for c in d];v=[(-x,-y,-z),(-x,-y,z),(-x,y,-z),(-x,y,z),(x,-y,-z),(x,-y,z),(x,y,-z),(x,y,z)]
 o=mesh(n,v,[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)],l,m,p,min(r,min(d)*.42))
 if rot:o.rotation_euler=rot
 return o
def cyl(n,l,r,d,m,p=None,axis='Z',verts=32,r2=None):
 # Real rounded cylinder mesh
 v=[(ra*cos(i*2*pi/verts),ra*sin(i*2*pi/verts),z) for ra,z in [(r,-d/2),(r if r2 is None else r2,d/2)] for i in range(verts)]
 faces=[tuple(range(verts-1,-1,-1)),tuple(range(verts,2*verts))]+[(i,(i+1)%verts,(i+1)%verts+verts,i+verts) for i in range(verts)]
 o=mesh(n,v,faces,l,m,p,min(.035,d*.2,r*.15))
 for f in o.data.polygons:
  if len(f.vertices)==4:f.use_smooth=True
 if axis=='Y':o.rotation_euler[0]=pi/2
 if axis=='X':o.rotation_euler[1]=pi/2
 return o
def sphere(n,l,r,m,p=None,scale=(1,1,1)):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=r);o=bpy.context.object;o.name=n;o.parent=p;o.location=l;o.scale=scale;o.data.materials.append(m)
 for q in o.data.polygons:q.use_smooth=True
 return o
def rod(n,a,b,r,m,p=None):
 va=Vector(a);vb=Vector(b);delta=vb-va;o=cyl(n,(va+vb)/2,r,delta.length,m,p,verts=16);o.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return o
def torus(n,l,R,r,m,p=None,axis='Y'):
 bpy.ops.mesh.primitive_torus_add(major_segments=40,minor_segments=10,major_radius=R,minor_radius=r);o=bpy.context.object;o.name=n;o.parent=p;o.location=l;o.data.materials.append(m)
 if axis=='Y':o.rotation_euler.x=pi/2
 for f in o.data.polygons:f.use_smooth=True
 return o
def plate(n,x,y,z,w,h,m,p,r=.035,rot=0,d=.06):
 # True round-corner face-plane profile. Eyes preserve broad flat faces with generous
 # ivory corners, instead of limiting visual rounding by their thin depth.
 radius=min(w*.49,h*.49,r*2.0)
 pts=[]
 for cx,cz,a0 in [(w/2-radius,h/2-radius,0),(-w/2+radius,h/2-radius,90),(-w/2+radius,-h/2+radius,180),(w/2-radius,-h/2+radius,270)]:
  for i in range(6):
   a=math.radians(a0+90*i/5);pts.append((cx+radius*cos(a),cz+radius*sin(a)))
 num=len(pts);verts=[(xx,yy,zz) for yy in [-d/2,d/2] for xx,zz in pts]
 o=mesh(n,verts,[tuple(range(num)),tuple(range(2*num-1,num-1,-1))]+[(i,(i+1)%num,(i+1)%num+num,i+num) for i in range(num)],(x,y,z),m,p,min(.012,d*.18,r*.40))
 o.rotation_euler.y=rot
 return o
def poly(n,pts,y,d,m,p,bevel=.008):
 v=[(x,y,z) for x,z in pts]+[(x,y+d,z) for x,z in pts];l=len(pts)
 return mesh(n,v,[tuple(range(l-1,-1,-1)),tuple(range(l,l*2))]+[(i,(i+1)%l,(i+1)%l+l,i+l) for i in range(l)],(0,0,0),m,p,bevel)
def lines(n,pts,y,w,m,p):
 for i in range(len(pts)-1):
  x,z=pts[i];xx,zz=pts[i+1];rod(n+str(i),(x,y,z),(xx,y,zz),w,m,p)
def recycle(x,y,z,s,m,p):
 for a in range(3):
  a0=pi/2+a*2*pi/3; dx,dz=cos(a0),sin(a0);tx,tz=-dz,dx
  cx,cz=x+dx*s*.26,z+dz*s*.26
  pts=[(cx+tx*s*.23+dx*s*.07,cz+tz*s*.23+dz*s*.07),(cx+tx*s*.05+dx*s*.07,cz+tz*s*.05+dz*s*.07),(cx+tx*s*.05-dx*s*.09,cz+tz*s*.05-dz*s*.09),(cx-tx*s*.22,cz-tz*s*.22),(cx+tx*s*.05+dx*s*.23,cz+tz*s*.05+dz*s*.23),(cx+tx*s*.05+dx*s*.12,cz+tz*s*.05+dz*s*.12)]
  poly('recycle-arrow',pts,y,.015,m,p,.003)
def star(n,x,y,z,s,m,p):
 pts=[(x+(s if i%2==0 else s*.44)*cos(pi/2+i*pi/5),z+(s if i%2==0 else s*.44)*sin(pi/2+i*pi/5)) for i in range(10)]
 return poly(n,pts,y,.035,m,p)
def slits(x,y,z,n,w,step,m,p):
 for i in range(n):plate('vent',x,y,z-i*step,w,.065,m,p,.013)
def hazard(x,y,z,w,h,p):
 plate('hazard yellow',x,y,z,w,h,YELLOW,p,.03)
 for i in range(5):
  a=x-w*.43+i*w*.18
  poly('hazard stripe',[(a-w*.035,z-h*.44),(a+w*.065,z-h*.44),(a+w*.14,z+h*.44),(a+w*.04,z+h*.44)],y-.04,.012,DARK,p,.003)
def materials():
 global GREEN,GREEN_D,GREEN_B,CREAM,IVORY,RED,RED_D,NOSE,PUPIL,DARK,BROW,TEAL,TEAL_D,BLUE,BLUE_D,PURPLE,PURPLE_D,YELLOW,ORANGE,BROWN,BROWN_D,BLACK,METAL,LIGHT,MAGENTA,TAN,WHITE
 M.clear()
 GREEN=mat('zombie lime','78B82B');GREEN_D=mat('dark lime','4A7919');GREEN_B=mat('zombie face','6EB52B');CREAM=mat('aged ivory','E9D5B0');IVORY=mat('tooth white','FFF1D1');RED=mat('cabinet red','DC4638');RED_D=mat('dark red','B9352D');NOSE=mat('nose vermilion','D74934');PUPIL=mat('eye vermilion','D82428');DARK=mat('recess charcoal','302F2B');BROW=mat('warm charcoal eyebrow','3A3028');TEAL=mat('petrol teal','3E9695');TEAL_D=mat('teal shadow','2C6265');BLUE=mat('blue','4678C1');BLUE_D=mat('deep blue','2D568D');PURPLE=mat('violet casing','8860A0');PURPLE_D=mat('dark violet','54395A');YELLOW=mat('yellow','F4AF24');ORANGE=mat('orange','DF792D');BROWN=mat('wood brown','7A4838');BROWN_D=mat('brown shadow','4D3027');BLACK=mat('rubber','3B3B3B');METAL=mat('warm chrome','A99D88',.35,.22);LIGHT=mat('gold light','FFDA69',.34,0,.45);MAGENTA=mat('claw pink','D34D81');TAN=mat('paper tan','C39460');WHITE=mat('gloss cream','F9EAD3',.35)
def puffy_eye(n,x,y,z,w,h,p):
 # The original approved eyes are pillowy almost-square ivory blocks, NOT flat panels.
 radius=min(w,h)*.25;pts=[]
 for cx,cz,a0 in [(w/2-radius,h/2-radius,0),(-w/2+radius,h/2-radius,90),(-w/2+radius,-h/2+radius,180),(w/2-radius,-h/2+radius,270)]:
  for i in range(8):
   a=math.radians(a0+90*i/7);pts.append((cx+radius*cos(a),cz+radius*sin(a)))
 count=len(pts)
 # Rounded rear, widest silhouette, curved inset front. Real geometry produces a gentle gradient.
 rings=[(.87,.034),(1,-.01),(.965,-.052),(.85,-.095),(.60,-.119),(.27,-.128)]
 verts=[(xx*scale,depth,zz*scale) for scale,depth in rings for xx,zz in pts];faces=[tuple(range(count-1,-1,-1))]
 for j in range(len(rings)-1):
  for i in range(count):faces.append((j*count+i,j*count+(i+1)%count,(j+1)*count+(i+1)%count,(j+1)*count+i))
 faces.append(tuple(range((len(rings)-1)*count,len(rings)*count)))
 o=mesh(n,verts,faces,(x,y,z),IVORY,p)
 for f in o.data.polygons:f.use_smooth=True
 return o
def fface(x,y,z,w,h,p,render_frame=False):
 face=empty('Face | expression controls',(x,y,z),p)
 if render_frame:plate('bezel',0,.05,0,w+.18,h+.16,DARK,face,.085,d=.11)
 plate('green face',0,0,0,w,h*1.05,GREEN_B,face,.075,d=.105)
 eys=[];pups=[];brows=[]
 for side in [-1,1]:
  o=puffy_eye('eye ivory',side*w*.235,-.075,h*.12,w*.410,h*.685,face);eys.append(o)
  o=plate('red square pupil',side*w*.205,-.213,h*.12,w*.080,h*.115,PUPIL,face,.012,d=.032);pups.append(o)
  o=plate('angry brow',side*w*.235,-.208,h*.565,w*.39,h*.105,BROW,face,.027,rot=-side*math.radians(15),d=.08);brows.append(o)
 mouth=plate('black mouth',0,-.080,-h*.345,w*.74,h*.20,DARK,face,.04,d=.055)
 tooth=[]
 for side in [-1,1]:
  xx=side*w*.285
  o=poly('ivory fang',[(xx-w*.065,-h*.405),(xx+w*.065,-h*.405),(xx,-h*.255)],-.14,.06,IVORY,face,.009);tooth.append(o)
 nos=plate('square red nose',0,-.235,-h*.115,w*.27,h*.18,NOSE,face,.04,d=.11)
 for side in [-1,1]:plate('nostril',side*w*.057,-.299,-h*.115,w*.045,h*.085,RED_D,face,.004,d=.014)
 return dict(root=face,eyes=eys,pupils=pups,brows=brows,mouth=mouth,teeth=tooth)
def arms(root,body,half=1.05,z=1.16,shoulder=TEAL if False else None,hand=.70):
 arr=[]
 for side in [-1,1]:
  a=empty('Arm pivot '+str(side),(side*half,-.12,z),body)
  cube('sleeve',(side*.16,-.10,-.07),(.66,.72,.68),shoulder or TEAL,a,.13,(0,side*.20,side*.11))
  cube('green hand',(side*.26,-.47,-.26),(hand,hand*.84,hand),GREEN,a,.10,(0,side*.13,0))
  # two narrow indent cues; not outlines
  plate('hand fold',side*.26+.07,-.47-hand*.43-.012,-.38,.025,.23,GREEN_D,a,.006,d=.016)
  arr.append(a)
 feet=[]
 for side in [-1,1]:
  f=empty('Foot pivot '+str(side),(side*half*.67,0,.24),root)
  cube('green boot',(0,-.14,-.04),(.84,.89,.47),GREEN,f,.085)
  feet.append(f)
 return arr,feet
def junk(n,loc,shape,color,p,rot=0,scale=1):
 if shape=='can':
  q=cyl(n,loc,.15*scale,.37*scale,color,p)
  q.rotation_euler=(.1,.3,rot)
  cyl(n+' top',(loc[0],loc[1],loc[2]+.19*scale),.139*scale,.025*scale,METAL,p)
  return q
 if shape=='bottle':
  o=empty(n,loc,p);o.rotation_euler=(.18,.14,rot)
  cube('bottle', (0,0,0),(.25*scale,.24*scale,.41*scale),color,o,.065)
  cyl('neck cap',(0,0,.24*scale),.09*scale,.09*scale,WHITE,o)
  return o
 o=cube(n,loc,(.36*scale,.33*scale,.35*scale),color,p,.045,(.16,.19,rot));return o
def wheel(x,y,z,p,r=.44):
 c=cyl('tire',(x,y,z),r,.35,BLACK,p,axis='X',verts=24)
 h=cyl('hub',(x+(.19 if x>0 else -.19),y,z),r*.54,.07,YELLOW,p,axis='X')
 for i in range(12):
  t=i*2*pi/12
  cube('tire tread',(x,y+r*.98*cos(t),z+r*.98*sin(t)),(.36,.105,.14),BLACK,p,.012,(t,0,0))
 return c
def model(id):
 materials();root=empty('Boss root (ground origin)');body=empty(id+' body',(0,0,0),root)
 gears=[];extra=[];actions=[];face=None
 def part(n,l=(0,0,0)):o=empty(n,l,body);extra.append(o);return o
 def chassis(n,c,w,h,d,z):return cube(n,(0,0,z),(w,d,h),c,body,.13)
 if id=='B01':
  # Cream double-door refrigerator, open lower right hinge. Exact approved shape and visible colored recyclables.
  chassis('ivory refrigerator',CREAM,2.18,2.90,1.27,1.88);cube('freezer seam',(0,-.65,1.88),(2.08,.08,.075),TEAL_D,body,.016)
  face=fface(.08,-.683,2.54,1.76,1.16,body)
  plate('freezer handle',-.94,-.79,2.55,.17,.98,TEAL,body,.05,d=.19)
  # black lined refrigerator cavity plus four real shelf objects
  plate('fridge recess',-.08,-.692,1.16,1.79,1.22,DARK,body,.08,d=.095)
  cube('bottom ledge',(-.12,-.81,.59),(1.66,.34,.14),CREAM,body,.025)
  p=part('lower door hinge',(.88,-.77,.60));p.rotation_euler.z=.42
  cube('hinged ivory door',(-.47,-.055,.61),(.92,.22,1.29),CREAM,p,.10)
  plate('door mint handle',-.81,-.21,.64,.15,.76,TEAL,p,.035,d=.14)
  recycle(-.41,-.182,.89,.34,mat('green recycle','68A934'),p);plate('yellow magnet',-.31,-.19,.25,.20,.19,YELLOW,p,.01,rot=-.12)
  for j,(x,z,c,sh) in enumerate([(-.56,1.26,RED,'can'),(-.15,1.18,BLUE,'bottle'),(-.62,.82,YELLOW,'box'),(-.24,.79,PURPLE,'box')]):junk('recycled '+str(j),(x,-.82,z),sh,c,body,scale=1.04)
  for x in [-.66,.66]:cube('top hinge cap',(x,.18,3.39),(.44,.63,.12),TEAL,body,.045)
  for z,c in [(2.49,YELLOW),(2.19,BLUE)]:plate('small magnet',1.01,-.705,z,.20,.21,c,body,.015,rot=.26)
  for i in range(4):cube('side vent',(1.068,.02,2.61-i*.11),(.04,.35,.055),BROWN_D,body,.009)
  ar,ft=arms(root,body,1.10,1.63,mat('sleeve mint','51946C'),.78)
  actions.append(('hinge',p))
 elif id=='B02':
  chassis('CRT lower rake',PURPLE_D,2.58,.44,1.35,.62);chassis('teal CRT monitor',TEAL,2.57,1.80,1.18,1.57)
  face=fface(-.18,-.65,1.65,1.94,1.37,body,True)
  for z in [1.50,1.08]:
   cyl('TV knob',(.96,-.65,z),.17,.11,METAL,body,axis='Y');plate('knob slot',.96,-.724,z,.035,.24,BROWN_D,body,.009,rot=.65)
  slits(0,-.756,.70,3,.70,.10,DARK,body)
  for x,z,angle,variant in [(-1.12,2.39,.14,0),(1.07,2.52,-.13,1),(0,2.96,0,2)]:
   p=part('satellite CRT '+str(variant),(x,.12,z));p.rotation_euler.y=angle;p.scale=(1.13,1.10,1.13)
   cube('purple TV',(0,0,0),(.99,.75,.83),PURPLE,p,.12)
   plate('dark monitor',0,-.40,.04,.79,.59,DARK,p,.06,d=.06)
   if variant==0:
    for xx in [-.19,.19]:
     for r in [-.80,.80]:plate('pink pixel X',xx,-.45,.04,.29,.065,MAGENTA,p,.005,r)
   elif variant==1:
    for i,c in enumerate([YELLOW,GREEN,TEAL,RED,MAGENTA]):plate('signal stripe',-.28+i*.14,-.45,.04,.13,.46,c,p,.003)
   else:
    lines('amber waveform',[(-.29,-.10),(-.16,.12),(-.04,-.05),(.10,.15),(.30,-.07)],-.46,.025,CREAM,p)
    g=empty('antenna pivot',(0,.10,.42),p)
    for side in [-1,1]:
     rod('antenna',(0,0,0),(side*.38,.02,.43),.033,METAL,g);cube('antenna cap',(side*.38,.02,.43),(.14,.13,.14),METAL,g,.03)
    actions.append(('antenna',g))
  ar,ft=arms(root,body,1.22,1.39,PURPLE_D,.83)
  actions.extend(('shake',x) for x in extra)
 elif id=='B03':
  chassis('red vending cabinet',RED,2.44,3.02,1.27,1.91);face=fface(-.20,-.675,2.64,1.81,1.18,body,True)
  plate('product bay',-.34,-.665,1.54,1.57,.92,DARK,body,.075,d=.105)
  for row in range(2):
   for i,c in enumerate([BLUE,YELLOW,PURPLE,ORANGE]):
    p=part('product '+str(row)+str(i),(-.91+.39*i,-.74,1.30+.43*row))
    cube('product block',(0,0,0),(.30,.20,.31),c,p,.045,(.1,0,0))
   plate('shelf edge',-.34,-.84,1.12+row*.43,1.48,.075,CREAM,body,.012)
  plate('selection screen',.86,-.73,1.90,.45,.29,YELLOW,body,.04);plate('selection inset',.86,-.79,1.90,.32,.17,DARK,body,.02)
  for x in [.76,.97]:
   for z in [1.51,1.28]:plate('selection button',x,-.73,z,.16,.16,CREAM,body,.022,d=.09)
  plate('dispense recess',-.2,-.69,.66,1.48,.42,RED_D,body,.07,d=.10);plate('dispense dark',-.2,-.751,.65,1.22,.27,DARK,body,.04)
  poly('down glyph',[(-.32,.72),(-.08,.72),(-.20,.58)],-.80,.024,CREAM,body)
  plate('coin slot',.87,-.72,.69,.38,.39,DARK,body,.045);plate('coin flap',.87,-.77,.47,.36,.11,CREAM,body,.02)
  for x in [-.65,.68]:cube('amber top lamps',(x,-.12,3.50),(.52,.46,.28),ORANGE,body,.075);plate('lamp',x,-.36,3.52,.39,.20,LIGHT,body,.05)
  ar,ft=arms(root,body,1.21,1.55,RED,.80)
  actions.extend(('product',x) for x in extra[:8])
 elif id=='B04':
  chassis('crusher base',DARK,2.78,.62,1.61,.66);chassis('yellow crusher shell',YELLOW,2.68,1.77,1.56,1.65)
  face=fface(0,-.825,2.03,2.00,1.20,body,True)
  p=part('crusher jaws',(0,-.80,1.25))
  for x in [-.68,-.23,.23,.68]:
   cube('steel jaw',(x,-.07,0),(.46,.62,.46),METAL,p,.075,(.32,0,0))
  plate('opening',0,-.855,1.06,2.16,.52,DARK,body,.075)
  for j,(x,z,c) in enumerate([(-.62,.91,BLUE),(-.19,.94,RED),(.30,.91,TAN),(.63,.88,CREAM)]):junk('junk packed'+str(j),(x,-.97,z),'box',c,body,scale=1.19)
  hazard(0,-1.01,.78,2.72,.38,body);plate('recycle badge',0,-1.08,.78,.71,.34,YELLOW,body,.055);recycle(0,-1.13,.78,.30,IVORY,body)
  for x in [-.96,.96]:
   cube('lamp support',(x,-.19,2.83),(.56,.53,.34),METAL,body,.07);plate('lamp',x,-.46,2.84,.43,.25,LIGHT,body,.035)
  p2=part('top trash hopper',(0,.36,2.66))
  cube('hopper', (0,.1,0),(2.28,1.17,.31),BROWN_D,p2,.075)
  for j,(x,z,c) in enumerate([(-.72,.34,TAN),(-.25,.52,GREEN),(.14,.50,RED),(.62,.48,TAN)]):junk('loose top waste '+str(j),(x,.0,z),'box',c,p2,rot=j*.2,scale=1.1)
  sphere('tied trash bag',(.66,.26,.50),.42,BLUE_D,p2,scale=(.8,.8,1.2));cube('knot',(.66,.26,1.0),(.23,.24,.13),BLUE_D,p2,.04)
  ar,ft=arms(root,body,1.33,1.49,RED,.83);actions.extend([('jaw',p),('shake',p2)])
 elif id=='B05':
  chassis('cream washing machine',CREAM,2.45,2.92,1.37,1.90);cube('control cap',(0,-.10,2.93),(2.45,1.26,.82),CREAM,body,.12)
  face=fface(-.16,-.765,2.91,1.34,.71,body)
  for z,c in [(3.1,YELLOW),(2.75,PURPLE)]:plate('control button',-.99,-.74,z,.26,.24,c,body,.055,d=.11)
  cyl('cycle dial',(.89,-.74,2.91),.24,.15,CREAM,body,axis='Y');torus('dial trim',(.89,-.83,2.91),.20,.035,TEAL,body)
  plate('dial pointer',.89,-.88,3.02,.065,.19,TEAL_D,body,.02,rot=-.3)
  cyl('dark circular drum',(0,-.71,1.57),.81,.22,DARK,body,axis='Y')
  p=part('rotating laundry drum',(0,-.87,1.57))
  for j,c in enumerate([BLUE,YELLOW,RED,TAN,PURPLE]):
   a=j*2*pi/5;junk('drum cargo '+str(j),(.43*cos(a),-.071,.43*sin(a)),'can' if j==2 else 'box',c,p,rot=j,scale=.99)
  torus('teal door ring',(0,-.91,1.57),.758,.135,TEAL,body)
  cyl('clear washer door cover',(0,-1.03,1.57),.66,.023,glass('washer optical cover','EBFAFF'),body,axis='Y')
  plate('washer reflection',-.38,-1.06,1.91,.085,.37,WHITE,body,.025,rot=-.54,d=.012)
  plate('door grip',.71,-1.015,1.57,.15,.57,CREAM,body,.044,d=.10)
  for x in [-.79,.79]:slits(x,-.70,.77,2,.37,.14,DARK,body)
  cube('teal top carry lip',(0,.05,3.45),(1.39,.64,.20),TEAL,body,.075)
  ar,ft=arms(root,body,1.20,1.64,TEAL,.80);actions.append(('rotor',p))
 elif id=='B06':
  chassis('truck main chassis',BLUE,2.48,.48,2.02,.64)
  cube('front truck cabin',(0,-.49,1.65),(2.05,1.21,1.70),YELLOW,body,.15)
  face=fface(0,-1.12,1.98,1.72,.80,body,True)
  cube('blue bumper',(0,-1.05,.83),(2.37,.54,.47),BLUE,body,.11);hazard(0,-1.35,.83,1.51,.22,body)
  for x in [-.70,.70]:
   plate('headlamp',x,-1.15,1.315,.39,.29,LIGHT,body,.055,d=.11)
   cube('roof light',(x,-.51,2.60),(.44,.30,.30),ORANGE,body,.055);plate('roof lens',x,-.68,2.60,.32,.21,LIGHT,body,.03)
  slits(0,-1.17,1.37,3,.65,.11,METAL,body)
  for s in [-1,1]:
   wheel(s*1.22,.45,.6,body,.49);wheel(s*1.22,1.05,.6,body,.49)
  p=part('tipper bed hinge',(0,.53,1.85));p.rotation_euler.x=.38
  cube('dump bin bottom',(0,.25,.22),(2.32,1.58,.28),YELLOW,p,.08)
  for x in [-1.03,1.03]:cube('dump side wall',(x,.25,.65),(.25,1.62,.89),YELLOW,p,.075)
  cube('dump back wall',(0,.98,.64),(2.12,.18,.87),YELLOW,p,.06)
  for i,(x,y,c) in enumerate([(-.69,.24,RED),(-.18,.56,TAN),(.43,.18,TAN),(.71,.64,BLUE),(.08,.90,ORANGE)]):junk('tipper load '+str(i),(x,y,.85), 'box',c,p,rot=i*.2,scale=1.45)
  ar,ft=arms(root,body,1.12,1.47,BLUE,.78)
  for foot in ft:foot.location.y=-.73
  actions.append(('tip',p))
 elif id=='B07':
  chassis('red gumball base',RED,2.35,1.43,1.26,1.10);face=fface(0,-.68,1.29,1.36,.83,body,True)
  for x in [-.96,.96]:star('gold star',x,-.73,1.18,.19,YELLOW,body)
  plate('gum chute rim',0,-.71,.57,.72,.56,METAL,body,.07,d=.11);plate('gum chute interior',0,-.78,.57,.55,.42,DARK,body,.04)
  sphere('prize gum',(0,-.85,.55),.21,YELLOW,body)
  dial=part('rotating gumball dial',(.89,-.68,.62));cyl('turn dial',(0,0,0),.24,.13,METAL,dial,axis='Y');plate('coin slot',0,-.09,0,.08,.33,DARK,dial,.02,rot=.62);actions.append(('knob',dial))
  # clear chamber, actual rounded frame and colorful balls; side translucent tinted plastic rim
  p=part('gumball chamber',(0,0,2.47))
  cube('rear chamber',(0,.32,0),(2.24,.40,1.22),mat('pink clear backing','E4BEC6',.26),p,.20)
  for x in [-1.05,1.05]:cube('chamber rounded side',(x,-.09,0),(.14,.73,1.18),mat('clear rim','D6B3C2',.22),p,.058)
  cube('red top lip',(0,-.01,.71),(2.32,.94,.22),RED,p,.10)
  colors=[YELLOW,PURPLE,MAGENTA,GREEN,BLUE,ORANGE]
  for i,(x,z) in enumerate([(-.76,-.30),(-.38,-.18),(.08,-.29),(.56,-.23),(.81,.14),(.37,.22),(-.15,.26),(-.66,.25)]):
   g=empty('gumball bounce '+str(i),(x,-.07-.06*(i%2),z),p);sphere('candy ball',(0,0,0),.32,colors[i%6],g);actions.append(('bounce',g))
  plate('clear rounded candy window',0,-.425,0,2.1,1.22,glass('pink tinted candy window','F7E7EF'),p,.15,d=.025)
  plate('window narrow reflection',-.76,-.452,.30,.09,.48,WHITE,p,.026,rot=-.34,d=.013)
  cube('crown base',(0,0,.90),(.83,.48,.27),YELLOW,p,.055)
  for x,z in [(-.39,1.10),(0,1.26),(.39,1.10)]:rod('crown prong',(x*.7,0,.88),(x,0,z),.09,YELLOW,p);sphere('crown tip',(x,0,z),.12,YELLOW,p)
  plate('crown jewel',0,-.28,1.0,.22,.22,RED,p,.038)
  ar,ft=arms(root,body,1.16,1.32,RED,.79)
 elif id=='B08':
  chassis('upright piano case',BROWN,2.67,2.93,1.22,1.90);cube('top rounded mantel',(0,0,3.40),(2.87,1.31,.20),BROWN_D,body,.07)
  face=fface(0,-.65,2.83,1.65,.88,body,False)
  for s in [-1,1]:
   lines('gilded clef',[(s*.99,3.05),(s*1.16,3.16),(s*1.26,3.04),(s*1.13,2.91),(s*1.19,2.82)],-.69,.045,YELLOW,body)
  cube('keyboard board',(0,-.69,1.75),(2.62,.74,.34),BROWN_D,body,.075)
  for i in range(8):
   x=-1.07+i*.306;g=part('ivory key '+str(i),(x,-.83,1.98));cube('ivory key',(0,-.14,-.08),(.285,.62,.21),IVORY,g,.038);actions.append(('key',g))
   if i not in [2,6,7]:cube('black key',(x+.15,-.72,2.08),(.17,.38,.19),DARK,body,.025)
  for x in [-1.23,1.23]:cube('keyboard flank',(x,-.79,1.99),(.24,.85,.53),BROWN,body,.065)
  for x in [-.38,0,.38]:cube('gold pedal',(x,-.73,.60),(.20,.35,.18),YELLOW,body,.035,(.2,0,0))
  cube('music book',(0,.01,3.64),(.72,.20,.45),CREAM,body,.045,(.13,.11,0))
  lines('music note',[(.13,3.71),(.13,3.86),(.29,3.82)],-.13,.028,BROWN_D,body);sphere('note head',(.07,-.14,3.71),.07,BROWN_D,body,scale=(1,.35,.73))
  ar,ft=arms(root,body,1.31,1.59,BROWN,.83)
 elif id=='B09':
  chassis('sweeper base',ORANGE,2.43,.51,2.15,.73)
  cube('rear orange bin',(0,.64,1.77),(2.20,1.30,1.80),ORANGE,body,.13)
  cube('teal cab',(0,-.55,1.93),(2.03,1.20,1.74),TEAL,body,.14)
  face=fface(0,-1.183,2.13,1.72,.82,body,True)
  for x in [-.76,.76]:
   plate('headlamp',x,-1.16,1.52,.38,.29,LIGHT,body,.05,d=.10);cube('cab light',(x,-.54,2.92),(.45,.40,.24),ORANGE,body,.06);plate('roof lens',x,-.77,2.92,.32,.18,LIGHT,body,.035)
  hazard(0,-1.20,1.14,1.92,.30,body)
  for s in [-1,1]:
   wheel(s*1.14,.72,.65,body,.49);wheel(s*1.12,.19,.56,body,.38)
   g=part('spin brush '+str(s),(s*.69,-1.08,.32))
   cyl('brush base',(0,0,.15),.51,.19,METAL,g)
   for i in range(24):
    a=i*2*pi/24;rod('brush bristle',(.29*cos(a),.29*sin(a),.12),(.54*cos(a),.54*sin(a),-.15),.057,YELLOW,g)
   actions.append(('brush',g))
  path=[(-.62,.75,2.75),(-.62,.45,3.08),(-.32,.25,3.29),(.04,.04,3.23),(.50,-.12,2.91)]
  for i in range(len(path)-1):rod('vacuum hose',path[i],path[i+1],.15,BROWN_D,body)
  ar,ft=arms(root,body,1.22,1.71,TEAL,.77)
 elif id=='B10':
  chassis('pink crane cabinet',MAGENTA,2.33,3.08,1.28,1.91)
  cube('magenta marquee',(0,-.01,3.40),(2.62,1.30,.77),MAGENTA,body,.13);face=fface(0,-.69,3.43,1.43,.65,body,True)
  for x in [-1.07,1.07]:
   star('marquee gold star',x,-.70,3.44,.18,YELLOW,body)
   for z in [3.19,3.60]:sphere('round lamp',(x,-.74,z),.085,LIGHT,body)
  # Window dark purple backing and open framed front with separate claw and toys.
  plate('display chamber backing',0,-.66,2.43,2.0,1.30,PURPLE_D,body,.07,d=.08)
  for x in [-1.04,1.04]:cube('vertical window rail',(x,-.76,2.40),(.13,.15,1.47),MAGENTA,body,.033)
  for i,(x,z,c) in enumerate([(-.73,2.07,BLUE),(-.25,1.99,PURPLE),(.23,2.08,YELLOW),(.77,1.99,MAGENTA)]):
   sphere('toy ball',(x,-.76,z),.23,c,body)
   cube('tiny doll head',(x,-.71,z+.30),(.32,.22,.30),GREEN,body,.03);plate('tiny eye',x-.075,-.85,z+.32,.095,.09,IVORY,body,.012);plate('tiny eye',x+.075,-.85,z+.32,.095,.09,IVORY,body,.012);plate('tiny red nose',x,-.87,z+.25,.09,.08,NOSE,body,.014);plate('tiny hair',x,-.75,z+.45,.33,.11,BROW,body,.016)
  g=part('claw trolley',(0,-.77,2.99));rod('cable',(0,0,.18),(0,0,-.12),.024,METAL,g);cube('claw hub',(0,0,-.15),(.25,.20,.12),CREAM,g,.034)
  for s in [-1,1]:
   finger=empty('claw finger '+str(s),(s*.08,0,-.18),g)
   rod('claw upper finger',(0,0,0),(s*.17,0,-.13),.045,CREAM,finger);rod('curved claw lower',(s*.17,0,-.13),(s*.10,0,-.33),.045,CREAM,finger)
   actions.append(('finger',finger))
  # Real captured green doll under the rising claw; hidden in rest and B empty-grab.
  doll=empty('grabbed doll',(0,-.01,-.62),g)
  cube('captured tiny head',(0,0,0),(.37,.30,.34),GREEN,doll,.045)
  cube('captured tiny hair',(0,0,.16),(.38,.31,.12),BROW,doll,.027)
  for sx in [-.093,.093]:plate('captured ivory eye',sx,-.17,.015,.125,.138,IVORY,doll,.026);plate('captured red pupil',sx,-.20,.015,.044,.042,PUPIL,doll,.009)
  plate('captured tiny nose',0,-.20,-.065,.10,.069,NOSE,doll,.017)
  cube('captured tiny body',(0,0,-.24),(.24,.20,.21),RED,doll,.029)
  for sx in [-.07,.07]:cube('captured tiny foot',(sx,0,-.38),(.10,.12,.10),GREEN,doll,.018)
  for child in doll.children_recursive:child.hide_render=True
  actions.extend([('claw',g),('captured_doll',doll)])
  plate('clear claw window',0,-1.015,2.43,2.03,1.28,glass('claw machine window','EDF6FF'),body,.10,d=.025)
  plate('claw acrylic reflection',-.82,-1.04,2.65,.055,.56,WHITE,body,.019,rot=-.36,d=.012)
  cube('control console',(0,-.77,1.39),(1.35,.51,.36),MAGENTA,body,.08,(.20,0,0))
  cylinder=cyl('joystick base',(-.36,-.91,1.58),.14,.07,DARK,body);rod('joystick',(-.36,-.91,1.58),(-.36,-.91,1.80),.04,METAL,body);sphere('red joystick',(-.36,-.91,1.80),.11,RED,body)
  cyl('yellow button',(.36,-.91,1.61),.15,.08,YELLOW,body)
  plate('prize chute frame',0,-.73,.94,.87,.48,CREAM,body,.06,d=.12);plate('prize chute',0,-.81,.94,.69,.30,DARK,body,.04)
  plate('coin slot',.88,-.74,1.20,.34,.41,YELLOW,body,.055,d=.08);plate('dark slot',.88,-.79,1.20,.065,.25,DARK,body,.014)
  ar,ft=arms(root,body,1.17,1.93,MAGENTA,.79)
 elif id=='B11':
  chassis('orange main suitcase',ORANGE,2.35,1.54,1.29,1.66)
  face=fface(0,-.70,1.80,1.57,1.04,body)
  def buckle(p,x,y,z,s=.22):
   plate('gold buckle',x,y,z,s,s*.83,YELLOW,p,.04,d=.09);plate('dark buckle hole',x,y-.055,z,s*.55,s*.40,BROWN_D,p,.012)
  for x in [-.93,.93]:plate('leather vertical belt',x,-.71,1.68,.21,1.50,BROWN_D,body,.035);buckle(body,x,-.78,2.09)
  cube('bottom cream suitcase',(0,.0,.68),(2.48,1.33,.64),CREAM,body,.12)
  for x in [-.89,.89]:plate('bottom belt',x,-.72,.68,.20,.60,BROWN,body,.026);buckle(body,x,-.79,.70,.20)
  rod('carry handle',(-.24,-.75,.72),(.24,-.75,.72),.062,BROWN_D,body)
  p=part('green top suitcase',(-.48,.08,2.72));cube('green case',(0,0,0),(1.53,1.11,.79),mat('suitcase olive','718A46'),p,.11)
  g=part('tan top suitcase',(.73,.14,2.62));cube('beige case',(0,0,0),(.92,.90,.88),CREAM,g,.105)
  for x in [-.49,.50]:plate('upper belt',x,-.59,0,.15,.76,BROWN,p,.026);buckle(p,x,-.66,.05,.18)
  plate('upper luggage tag',.24,-.62,.13,.41,.27,CREAM,p,.027,rot=-.14)
  for x in [-.27,.28]:plate('tan latch',x,-.49,.13,.14,.15,YELLOW,g,.025,d=.09)
  for x in [-.20,.20]:rod('top handle post',(x,0,.35),(x,0,.56),.065,BROWN_D,p)
  rod('top handle',(-.20,0,.56),(.20,0,.56),.065,BROWN_D,p)
  ar,ft=arms(root,body,1.16,1.52,RED,.81);actions.extend([('case',p),('case',g)])
 elif id=='B12':
  chassis('AC unit casing',CREAM,2.83,2.23,1.38,1.61)
  face=fface(-.65,-.745,1.92,1.31,1.02,body,True)
  cyl('fan recess',(.69,-.72,1.89),.70,.16,DARK,body,axis='Y');p=part('AC rotor',(.69,-.83,1.89))
  for i in range(5):
   a=i*2*pi/5;pts=[(.12*cos(a),.12*sin(a)),(.34*cos(a-.24),.34*sin(a-.24)),(.65*cos(a-.4),.65*sin(a-.4)),(.66*cos(a+.18),.66*sin(a+.18)),(.34*cos(a+.45),.34*sin(a+.45))]
   poly('rotor blade',pts,-.021,.10,BLUE,p,.023)
  cyl('fan hub',(0,-.10,0),.17,.08,BLUE_D,p,axis='Y')
  torus('blue fan rim',(.69,-.88,1.89),.71,.085,BLUE,body)
  for i in range(4):
   a=i*pi/2;rod('grille brace',(.69+.1*cos(a),-.95,1.89+.1*sin(a)),(.69+.7*cos(a),-.95,1.89+.7*sin(a)),.022,METAL,body)
  slits(-.64,-.73,.97,3,.75,.12,DARK,body)
  for x in [-1.02,-.46]:plate('AC light',x,-.745,2.59,.26,.16,LIGHT,body,.023,d=.09)
  plate('blue ID plate',.48,-.75,.82,1.35,.34,BLUE_D,body,.036)
  for a in range(6):
   t=a*pi/3;rod('snowflake',(.93,-.79,.82),(.93+.16*cos(t),-.79,.82+.16*sin(t)),.014,WHITE,body)
  path=[(-1.48,.37,1.48),(-1.48,.37,2.50),(-1.34,.37,2.84),(-.95,.37,2.96),(-.65,.37,2.96)]
  for i in range(len(path)-1):rod('air pipe',path[i],path[i+1],.10,BLUE,body)
  for x,zz in [(1.03,1.20),(.79,1.20),(.16,.59)]:cyl('little icicle',(x,-.88,zz-.18),.086,.37,mat('ice','B9E1EC',.24),body,r2=.018)
  ar,ft=arms(root,body,1.42,1.49,BLUE,.80);actions.append(('rotor',p))
 else:raise ValueError(id)
 # Additional minor details are real shape surfaces. Every actor's body has separate poses.
 return root,body,ar,ft,face,extra,actions

NAMES={'B01':'Fridge King','B02':'CRT Overlord','B03':'Vending Beast','B04':'Scrap Crusher','B05':'Washing Machine','B06':'Dump Truck','B07':'Gumball King','B08':'Piano Wreck','B09':'Street Sweeper','B10':'Claw Machine','B11':'Suitcase Titan','B12':'Wrecked Air Conditioner'}
# Animation frames deliberately share the exact grounded camera and consistent anchor.
SPECIAL={
'B01':dict(name='Chill Door',phases=[0,1,2,3,4,5,6,7],events=[{'frame':2,'cue':'door fully opens; reveal core'},{'frame':3,'cue':'cold container toss'},{'frame':6,'cue':'door closes and freeze attack ends'}],telegraph='freezer handle wiggles, door cracks before opening',active='door fully opens, chills/expels colored recyclable',recovery='open core exposed; stationary, re-latch',counterplay='sidestep marked lane; vulnerable during open-core pause',prop='frosted bottle'),
'B02':dict(name='Signal Sequence',events=[{'frame':1,'cue':'satellite CRT warning'},{'frame':3,'cue':'left/top pulse'},{'frame':5,'cue':'right pulse'}],telegraph='satellites and antenna twitch in sequence',active='alternate visibly signaled pulse lanes',recovery='scrambled monitor tilts, stops',counterplay='observe display pattern and stand in unlit lane',prop='pixel pulse plate'),
'B03':dict(name='Product Rain',events=[{'frame':2,'cue':'first product drops'},{'frame':3,'cue':'second product toss'},{'frame':4,'cue':'third drop'}],telegraph='selection lamps and products shift in tray',active='short staggered chute ejections',recovery='return to closed chamber stance',counterplay='avoid marked column, attack during reload',prop='packaged drink'),
'B04':dict(name='Crush and Toss',events=[{'frame':2,'cue':'jaw clamps'},{'frame':3,'cue':'compressed trash expelled'}],telegraph='jaw rises, hopper jolts, headlights blink',active='jaw compresses then ejects waste cube',recovery='jaw opens and holds',counterplay='wait outside chute lane; hit during open jaw',prop='compressed mixed trash'),
'B05':dict(name='Spin Cycle',events=[{'frame':2,'cue':'drum speed-up'},{'frame':4,'cue':'centrifugal trash throw'}],telegraph='drum starts rotating and cabinet winds sideways',active='rotating drum and left/right sweep, toss waste arc',recovery='dramatic deceleration and stagger',counterplay='stand off sweeping arc; approach during slowdown',prop='spinning laundry trash'),
'B06':dict(name='Tipper Scatter',events=[{'frame':2,'cue':'bed rises'},{'frame':4,'cue':'load released'}],telegraph='backward roll then tipper rattles',active='hinged bed lifts, local scatter of cargo',recovery='hopper lowers; vehicle stationary',counterplay='observe raised-bed direction, flank unload zone',prop='box from load'),
'B07':dict(name='Gumball Split',events=[{'frame':2,'cue':'knob turns'},{'frame':3,'cue':'first color ball rolls'},{'frame':4,'cue':'second ball rolls'},{'frame':5,'cue':'third ball rolls'}],telegraph='candy balls bounce and turn dial',active='staggered colored balls on separated paths',recovery='balls settle',counterplay='time gaps between rolling balls',prop='gumball'),
'B08':dict(name='Broken Chord',events=[{'frame':2,'cue':'left chord'},{'frame':3,'cue':'center chord'},{'frame':4,'cue':'right chord'}],telegraph='alternating piano keys dip before first chord',active='three beats, distinct marked columns',recovery='keys release; hold open idle',counterplay='move between the flashing column cues',prop='note glyph'),
'B09':dict(name='Brush Sweep',events=[{'frame':2,'cue':'brushes spin up'},{'frame':3,'cue':'side sweep begins'},{'frame':5,'cue':'sweep stops'}],telegraph='brush tips jitter and warning lamps lean',active='double rotating brush side sweep',recovery='brushes slow and chassis stalls',counterplay='stay clear of projected side sweep; hit idle brush',prop='swept junk'),
'B10':dict(name='Claw Grab',events=[{'frame':2,'cue':'trolley over target'},{'frame':3,'cue':'claw descends'},{'frame':4,'cue':'grabs doll and rises'},{'frame':5,'cue':'releases doll'}],telegraph='window claw slides visibly to marked target',active='lower -> close -> rise -> toss a small zombie',recovery='claw returns top center, miss pose',counterplay='avoid telegraphed drop target; counter while claw retracts',prop='small doll'),
'B11':dict(name='Unstack Toss',events=[{'frame':2,'cue':'cases shift'},{'frame':3,'cue':'one case thrown'},{'frame':5,'cue':'cases land'}],telegraph='top stack rocks apart',active='one small case jumps/tilts and gets tossed',recovery='stack recombines',counterplay='avoid case landing, strike lower shell while unstacked',prop='small suitcase'),
'B12':dict(name='Frost Gust',events=[{'frame':1,'cue':'fan warning ramp'},{'frame':3,'cue':'gust plus frost'},{'frame':5,'cue':'wind dissipates'}],telegraph='fan accelerates; icy vanes wind up',active='cold gust into marked lane, lingering frost area',recovery='fan decelerates',counterplay='move sideways before gust; use open recovery',prop='ice shard')
}
def setup_scene(size):
 s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=A.samples;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.05;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=1;s.cycles.transparent_max_bounces=8;s.cycles.use_denoising=False;s.cycles.device='CPU'
 if A.eevee:s.render.engine='BLENDER_EEVEE_NEXT';s.eevee.taa_render_samples=64
 s.render.resolution_x=size;s.render.resolution_y=size;s.render.resolution_percentage=A.render_percent;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='8'
 s.render.threads_mode='FIXED';s.render.threads=A.threads;s.view_settings.view_transform='Standard';s.view_settings.look='None';s.world.color=(.26,.26,.26)
 def light(name,loc,power,size):
  dat=bpy.data.lights.new(name,'AREA');dat.energy=power;dat.shape='DISK';dat.size=size
  o=bpy.data.objects.new(name,dat);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.9))-o.location).to_track_quat('-Z','Y').to_euler()
 light('Soft studio top-left',(-4.6,-5.6,8.5),950,5.0);light('Face fill',(5.1,-4.7,5.3),300,5.2);light('Back rim',(2,5.5,7.0),365,4.2)
 dat=bpy.data.cameras.new('Gameplay 72mm fixed camera');dat.type='PERSP';dat.lens=72;dat.sensor_width=36
 cam=bpy.data.objects.new('Gameplay camera',dat);bpy.context.collection.objects.link(cam);s.camera=cam
 return s,cam
def set_camera(cam,root):
 import bpy_extras
 from bpy_extras.object_utils import world_to_camera_view
 sc=bpy.context.scene;bpy.context.view_layer.update()
 bounds=[]
 for o in root.children_recursive:
  if o.type=='MESH':
   for co in o.bound_box:bounds.append(o.matrix_world@Vector(co))
 minx=min(v.x for v in bounds);maxx=max(v.x for v in bounds);maxz=max(v.z for v in bounds);miny=min(v.y for v in bounds);maxy=max(v.y for v in bounds)
 # Safe edge margin for 3D turning and rigging movement, preserving larger-than-normal silhouettes.
 extent=max(maxx-minx,maxz,(maxy-miny)*1.15)
 d=max(9.25,extent*2.55)
 if root.children[0].name.startswith('B09'):d*=1.13
 target=Vector((0,0,maxz*.48))
 cam.location=target+Vector((0,-d*cos(math.radians(28)),d*sin(math.radians(28))));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.shift_y=0;bpy.context.view_layer.update();co=world_to_camera_view(sc,cam,Vector((0,0,0)));cam.data.shift_y=co.y-(.225 if root.children[0].name.startswith('B09') else .19);bpy.context.view_layer.update()
 co=world_to_camera_view(sc,cam,Vector((0,0,0)))
 return [round(co.x*A.size,3),round((1-co.y)*A.size,3)]
def reset_scene():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for mats in list(bpy.data.materials):bpy.data.materials.remove(mats)
 for meshes in list(bpy.data.meshes):
  if not meshes.users:bpy.data.meshes.remove(meshes)
def snapshot(root):
 return {o.name:(o.location.copy(),o.rotation_euler.copy(),o.scale.copy(),o.hide_render) for o in [root]+list(root.children_recursive)}
def restore(d):
 for name,v in d.items():
  o=bpy.data.objects.get(name)
  if o:o.location=v[0];o.rotation_euler=v[1];o.scale=v[2];o.hide_render=v[3]
def splash_fragments(body,id):
 # Separate shell-like geometric bits used only during destruction. Color matches body family.
 rng=random.Random(12030+int(id[1:]));frags=[]
 c={'B01':CREAM,'B02':PURPLE,'B03':RED,'B04':YELLOW,'B05':CREAM,'B06':BLUE,'B07':RED,'B08':BROWN,'B09':TEAL,'B10':MAGENTA,'B11':TAN,'B12':CREAM}[id]
 for i in range(12):
  t=i*2*pi/12;g=empty('explosive shell fragment '+str(i),(cos(t)*.56,-.2+sin(t)*.12,1.56+.5*sin(t)),body)
  s=rng.uniform(.15,.29);o=cube('chunk',(0,0,0),(s,s*.72,s*1.2),c if i%3 else GREEN,g,.021,(rng.random(),rng.random(),rng.random()));o.hide_render=True;frags.append(g)
 return frags
def pose(id,rig,base,frags,clip,f):
 root,body,ar,ft,face,extra,actions=rig;restore(base)
 t=f/8;wave=sin(t*2*pi);coswave=cos(t*2*pi)
 root.rotation_euler.z={'front':0,'left':-.56,'right':.56}.get(clip,0)
 if clip=='idle':
  body.location.z=.025*(1-coswave);body.rotation_euler.y=.015*wave
  for i,a in enumerate(ar):a.rotation_euler.x+=.025*wave*(1 if i else -1)
 elif clip in ('front','left','right'):
  body.location.z=.045*(1-cos(t*4*pi));body.rotation_euler.y=.040*wave
  for i,a in enumerate(ar):a.rotation_euler.x+=.14*wave*(1 if i else -1)
  for i,g in enumerate(ft):
   w=wave*(1 if i else -1);g.location.y+=.20*w;g.location.z+=.135*max(0,w);g.rotation_euler.x=.13*w
 elif clip=='hit':
  p=[0,1,.90,.65,.35,.16,.06,0][f]
  body.rotation_euler.x=-.14*p;body.rotation_euler.y=.095*sin(f*2.4)*p;body.location.y=.12*p
  for a in ar:a.rotation_euler.x=-.24*p
  face['mouth'].scale.z=1+.35*p
  for e in face['eyes']:e.scale.z=1-.65*p
  for b in face['brows']:b.rotation_euler.y*=1-.6*p;b.location.z+=.07*p
 elif clip=='attack':
  # shared anticipation and recovery, independently animated signature parts.
  p=[0,.32,.85,1,.92,.66,.26,0][f];strike=[0,0,.15,1,.8,.45,.10,0][f]
  body.rotation_euler.x=.045*p-.12*strike;body.location.z=.045*p
  for i,a in enumerate(ar):
   a.rotation_euler.x+=.20*p-.36*strike;a.rotation_euler.y+=(1 if i else -1)*.075*p
  for eye in face['eyes']:eye.scale.z=1-.18*p
  for b in face['brows']:b.rotation_euler.y*=1+.18*p
  for j,(kind,o) in enumerate(actions):
   if kind=='hinge':o.rotation_euler.z=.42+1.03*p
   elif kind=='antenna':o.rotation_euler.y+=.34*sin(f*1.9)*p
   elif kind=='shake':o.rotation_euler.y+=.14*sin(f*1.7+j*.9)*p;o.location.z+=.09*p*sin(f+j)**2
   elif kind=='product':q=max(0,1-abs(f-(2+j%3))/1.5);o.location.z-=.19*q;o.location.y-=.12*q
   elif kind=='jaw':o.rotation_euler.x+=.54*p-.89*strike;o.location.z+=.18*p-.34*strike;o.location.y-=.14*strike
   elif kind=='rotor':o.rotation_euler.y+=f*(.13+.13*f)
   elif kind=='tip':o.rotation_euler.x+=.56*p;body.location.y+=.15*p
   elif kind=='knob':o.rotation_euler.y+=1.4*p
   elif kind=='bounce':o.location.z+=.13*abs(sin(f*.9+j))*p;o.location.x+=.08*sin(f*.9+j)*p
   elif kind=='key':q=max(0,1-abs(f-(2+j//3))/1.6);o.location.z-=.13*q;o.rotation_euler.x+=.15*q
   elif kind=='brush':o.rotation_euler.z+=(1 if j%2 else -1)*f*(.16+.08*f);o.location.x+=.12*p*(1 if j%2 else -1);body.location.x=.18*sin(f*pi/7)*p
   elif kind=='claw':o.location.x+=[0,.12,.34,.42,.42,.22,.05,0][f];o.location.z-=[0,0,.10,.48,.28,.05,0,0][f]
   elif kind=='finger':
    side=-1 if o.name.endswith('-1') else 1
    o.rotation_euler.y+=side*[0,0,0,.13,.43,.43,.06,0][f]
   elif kind=='captured_doll':
    for child in o.children_recursive:child.hide_render=f not in (4,5)
   elif kind=='case':o.location.z+=.24*p;o.rotation_euler.y+=(-1 if j%2 else 1)*.33*p;o.location.x+=(1 if j%2 else -1)*.18*p
  if id=='B05':body.rotation_euler.y=.13*sin(f*1.5)*p
 elif clip=='special_b':
  # Independent alternative action, not a mirrored attack-A strip.
  p=[0,.27,.77,1,.89,.52,.19,0][f];step=sin(f*pi/7);sign=1 if f<4 else -1
  for i,g in enumerate(ft):
   w=sin(f*pi/2+i*pi)*p;g.location.x+=.07*w;g.location.z+=.13*max(0,w)
  body.location.x=.18*step;body.rotation_euler.y=.065*step
  for e in face['eyes']:e.scale.z=1-.22*p
  for i,a in enumerate(ar):a.rotation_euler.x=.12*p*(1 if i else -1)
  for j,(kind,o) in enumerate(actions):
   if kind=='hinge':o.rotation_euler.z=.42+.84*p;body.rotation_euler.y=-.13*p;body.location.x=-.19*p
   elif kind=='antenna':o.rotation_euler.y=.30*sin(f*2.6)*p
   elif id=='B02' and kind=='shake':o.rotation_euler.y+=.19*sin(f*2.1+j)*p;o.location.z+=.11*abs(sin(f*2+j))*p
   elif kind=='product':o.location.y-=.26*p if j==3 else 0
   elif kind=='jaw':o.rotation_euler.x-=.60*p;o.location.y-=.21*p;body.location.z=-.15*p;body.rotation_euler.y=.12*p
   elif kind=='rotor':o.rotation_euler.y+=sign*f*.55;body.rotation_euler.y+=.10*sin(f*1.8)*p
   elif kind=='tip':o.rotation_euler.x=.38+.11*p;body.location.y+=.14*p
   elif kind=='bounce':o.location.x+=.16*sin(f*.9+j)*p;o.location.z+=.06*p
   elif kind=='key':o.location.z-=.15*p*abs(sin(f*pi/2+j*.7));o.rotation_euler.x+=.16*p
   elif kind=='brush':o.rotation_euler.z+=sign*f*.25;o.rotation_euler.y+=.45*p*(1 if j%2 else -1);o.location.x-=.15*p*(1 if j%2 else -1)
   elif kind=='claw':o.location.x-=.51*p;o.location.z-=.28*max(0,1-abs(f-3)/1.8)
   elif kind=='finger':
    side=-1 if o.name.endswith('-1') else 1;o.rotation_euler.y+=side*.40*max(0,1-abs(f-3)/1.8)
   elif kind=='case':o.location.z+=.28*p*(1 if j%2 else .7);o.location.x+=(1 if j%2 else -1)*.28*p;o.rotation_euler.y+=(-1 if j%2 else 1)*.37*p
  if id=='B10':
   for e in face['eyes']:e.scale.z=1-.66*p
   face['mouth'].scale.z=1+.3*p
  if id=='B07':body.rotation_euler.y=.16*sin(f*pi/3)*p
  if id=='B12':body.rotation_euler.y=.08*sin(f*2.5)*p
 elif clip in ('death','critical'):
  p=max(0,(f-1)/6);burst=1.22 if clip=='critical' else .91
  if f<=1:
   body.rotation_euler.x=-.10*f
   body.rotation_euler.y=.07*f
   for e in face['eyes']:e.scale.z=1-.78*f
  else:
   # Real independent components scatter along deterministic paths, preserving material identity.
   for k,o in enumerate(list(body.children)):
    if o in frags:continue
    l=base[o.name][0];a=(k*2.39996)%(2*pi);dx=.58*cos(a) if abs(l.x)<.25 else math.copysign(.70,l.x)
    dz=.38*sin(a);o.location.x+=dx*burst*sin(p*pi*.7);o.location.z+=burst*(.40*sin(p*pi)+dz*p);o.location.y+=.15*p*cos(a)
    o.rotation_euler.x+=burst*.85*p*cos(a);o.rotation_euler.y+=burst*.72*p*sin(a)
    q=max(.06,1-p*.91);o.scale=tuple(q*v for v in base[o.name][2])
   for i,g in enumerate(ft):
    g.location.x+=(1 if i else -1)*.68*p;g.location.z+=.26*sin(p*pi);g.rotation_euler.y+=(1 if i else -1)*p
    g.scale=tuple(max(.06,1-p*.95)*v for v in base[g.name][2])
   for i,g in enumerate(frags):
    t=i*2*pi/12;z=.85*sin(p*pi)+.40*sin(t)*p
    g.location.x+=(.62+burst*.20)*cos(t)*sin(p*pi*.8);g.location.y+=.40*sin(t)*p;g.location.z+=z
    g.rotation_euler.x+=p*(i%3+1);g.rotation_euler.y+=p*(i%5+1)
    g.scale=(1-p*.73,)*3
    for o in g.children:o.hide_render=False
 # continuous id-specific prop movement only where already intended; separate attack gives clear warning.
 if clip in ('idle','front','left','right'):
  for j,(kind,o) in enumerate(actions):
   if kind=='brush':o.rotation_euler.z+=f*.21*(1 if j%2 else -1)
   if kind=='rotor':o.rotation_euler.y+=f*.16
   if kind=='antenna':o.rotation_euler.y+=.07*wave
 bpy.context.view_layer.update()
TIMING={
'B01':[1050,850,1200,7000],'B02':[1100,1000,1100,7800],'B03':[1000,900,1000,7400],'B04':[1150,750,1350,8200],
'B05':[1200,1000,1300,8500],'B06':[1250,750,1300,8800],'B07':[1050,1000,1050,7800],'B08':[1100,900,1250,8000],
'B09':[1000,1050,1250,8000],'B10':[1200,1100,1350,9000],'B11':[1150,750,1350,8400],'B12':[1200,1000,1300,8600]}
def pattern_timing(id):
 a,b,c,_=TIMING[id];return [a//3,a//3,a-2*(a//3),b//3,b//3,b-2*(b//3),c//2,c-c//2]
PATTERN_B={
'B01':{'name':'Door Shield Sidestep','event_frame':3,'cue':'holds door sideways, moves in the other direction, core exposed on recovery'},
'B02':{'name':'Glitch Shuffle','event_frame':3,'cue':'satellite screens jitter, antenna tilts, lateral relocation to announced spot'},
'B03':{'name':'Chute Spit Sidestep','event_frame':4,'cue':'side shift then distant one-item ejection'},
'B04':{'name':'Low Jaw Sweep','event_frame':3,'cue':'low chassis slides and jaw closes once'},
'B05':{'name':'Alternating Spin','event_frame':3,'cue':'spin-reverse and brief horizontal body sweep; slows down to recover'},
'B06':{'name':'Lane Change','event_frame':3,'cue':'leaning slow body push; lower bed stays latched'},
'B07':{'name':'Tilted Ball Pair','event_frame':4,'cue':'rotate body and roll two balls from separated positions'},
'B08':{'name':'Alternating Chord Walk','event_frame':3,'cue':'alternating keys and slight side-step'},
'B09':{'name':'Brush Fold Traverse','event_frame':3,'cue':'fold brushes and perform visible short lateral path'},
'B10':{'name':'Empty Grab','event_frame':3,'cue':'trolley approaches empty slot, returns with distressed face'},
'B11':{'name':'Case Separation Hop','event_frame':3,'cue':'independent top cases rock apart and recombine'},
'B12':{'name':'Frost Shake','event_frame':3,'cue':'fan reverses and chassis shudders; independent frost shard releases'}}
SOCKETS={'B01':(-.4,-.92,1.25),'B02':(0,-.8,2.45),'B03':(-.2,-.8,.65),'B04':(0,-1.12,.93),'B05':(0,-1.04,1.57),'B06':(0,.83,2.3),'B07':(0,-.87,.55),'B08':(0,-1.0,1.94),'B09':(0,-1.19,.31),'B10':(0,-.8,2.43),'B11':(.67,.05,2.79),'B12':(.69,-.95,1.89)}
def fit_motion_camera(scene,cam,id,rig,base,frags):
 # Test all real 3D pose bounds before rasterizing. One invariant camera per character;
 # no per-frame resizing or shifting. Conservative box corners include safe shadow-free margin.
 from bpy_extras.object_utils import world_to_camera_view
 root=rig[0];goal=.225 if id=='B09' else .19
 clips=('idle','front','left','right','hit','death','critical','attack','special_b')
 for attempt in range(8):
  bounds=[1.,1.,0.,0.]
  for clip in clips:
   for i in range(8):
    pose(id,rig,base,frags,clip,i)
    for o in root.children_recursive:
     if o.type!='MESH' or o.hide_render:continue
     for c in o.bound_box:
      v=world_to_camera_view(scene,cam,o.matrix_world@Vector(c))
      bounds=[min(bounds[0],v.x),min(bounds[1],v.y),max(bounds[2],v.x),max(bounds[3],v.y)]
  if min(bounds[0],bounds[1],1-bounds[2],1-bounds[3])>=.025:break
  restore(base);bpy.context.view_layer.update()
  d=-cam.location.y/math.cos(math.radians(28));cam.location+=Vector((0,-cos(math.radians(28)),sin(math.radians(28))))*d*.06
  cam.data.shift_y=0;bpy.context.view_layer.update()
  co=world_to_camera_view(scene,cam,Vector((0,0,0)));cam.data.shift_y=co.y-goal;bpy.context.view_layer.update()
 restore(base);bpy.context.view_layer.update();co=world_to_camera_view(scene,cam,Vector((0,0,0)))
 return [round(co.x*A.size,3),round((1-co.y)*A.size,3)],list(map(lambda v:round(v,4),bounds))
def complete_png(path,size,percentage=100):
 try:
  with open(path,'rb') as f:
   header=f.read(24);f.seek(-12,2);footer=f.read(12)
  wh=int(size*percentage/100)
  return header[:8]==b'\x89PNG\r\n\x1a\n' and int.from_bytes(header[16:20],'big')==wh and int.from_bytes(header[20:24],'big')==wh and footer[4:8]==b'IEND'
 except (OSError,ValueError):return False
def draw_frame(s,path):
 s.render.filepath=path;bpy.ops.render.render(write_still=True)
def run():
 for id in A.ids.split(','):
  reset_scene();rig=model(id);root,body,*_=rig;frags=splash_fragments(body,id);base=snapshot(root)
  scene,cam=setup_scene(A.size);pivot=set_camera(cam,root)
  if not A.preview:pivot,motion_bounds=fit_motion_camera(scene,cam,id,rig,base,frags)
  else:motion_bounds=None
  folder=os.path.join(A.out,id);os.makedirs(folder,exist_ok=True)
  if A.save_models:
   restore(base);bpy.ops.wm.save_as_mainfile(filepath=os.path.join(folder,id+'.blend'))
  if A.preview:
   for clip,f in [(v.split(':')[0],int(v.split(':')[1])) for v in A.poses.split(',')]:
    pose(id,rig,base,frags,clip,f);draw_frame(scene,os.path.join(folder,f'{clip}_{f:02}.png'))
  else:
   for clip in A.clips.split(','):
    for f in range(8):
     path=os.path.join(folder,f'{clip}_{f:02}.png')
     if NPR_PLAN is not None and os.path.basename(path) not in NPR_PLAN.get(id,[]):continue
     if complete_png(path,A.size,A.render_percent):continue
     pose(id,rig,base,frags,clip,f);draw_frame(scene,path)
  from bpy_extras.object_utils import world_to_camera_view
  sockets={}
  for clip in ('attack','special_b'):
   screen=[]
   for f in range(8):
    pose(id,rig,base,frags,clip,f)
    v=world_to_camera_view(scene,cam,body.matrix_world@Vector(SOCKETS[id]))
    screen.append([round(v.x*A.size,2),round((1-v.y)*A.size,2)])
   sockets[clip]=screen
  meta={'motion_projected_bounds':motion_bounds,'render_percent':A.render_percent,'event_socket_px':sockets,'special_b_proposal':PATTERN_B[id],'timing_ms':TIMING[id],'id':id,'name':NAMES[id],'cell':A.size,'pivot':pivot,'camera':{'lens_mm':72,'elevation_deg':28,'actual_3d_facings_deg':[0,-32.1,32.1]},'clips':{'idle':{'frames':8,'fps':8,'loop':True},'front':{'frames':8,'fps':10,'loop':True},'left':{'frames':8,'fps':10,'loop':True},'right':{'frames':8,'fps':10,'loop':True},'hit':{'frames':8,'fps':20,'loop':False},'death':{'frames':8,'fps':12,'loop':False},'critical':{'frames':8,'fps':12,'loop':False},'attack':{'frames':8,'frame_ms':pattern_timing(id),'phase':['anticipation','anticipation','anticipation','active','active','active','recovery','recovery'],'loop':False},'special_b':{'frames':8,'frame_ms':pattern_timing(id),'phase':['anticipation','anticipation','anticipation','active','active','active','recovery','recovery'],'loop':False}},'special_move_proposal':SPECIAL[id], 'stage_only':True,'notes':'Pure rendered asset, not integrated AI. Effects and mechanics proposal. No separate cast shadow baked. All directions real 3D.'}
  with open(os.path.join(folder,'meta.json'),'w') as f:json.dump(meta,f,ensure_ascii=False,indent=2)
  print('BOSS_DONE',id,flush=True)
if __name__=='__main__':run()
