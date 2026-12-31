"""ZombieZero elite renewal E01-E18. Editable parametric geometry, V26 light/camera.
Render from each model's modular 3D rig: actual independently posed frames.
Usage: blender -b -t 4 --python build_elites.py -- --out ./elite --ids 1,2 --preview
"""
import bpy, math, sys, os, argparse, random, json
from mathutils import Vector
from math import sin,cos,pi
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/"tools/renewal"))
from illustrative_material import npr,ENABLED as NPR_ENABLED
p=argparse.ArgumentParser()
p.add_argument('--out',required=True);p.add_argument('--ids',default='1,2,3,4,5,6');p.add_argument('--preview',action='store_true');p.add_argument('--samples',type=int,default=16);p.add_argument('--size',type=int,default=168);p.add_argument('--threads',type=int,default=3);p.add_argument('--blend',action='store_true');p.add_argument('--engine',default='CYCLES');p.add_argument('--rows',default='');p.add_argument('--force',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
OUT=os.path.abspath(a.out);os.makedirs(OUT,exist_ok=True)
NPR_PLAN_PATH=Path(OUT).parents[1]/'enemy-plan.json'
NPR_PLAN=json.loads(NPR_PLAN_PATH.read_text())['plan'] if NPR_ENABLED and NPR_PLAN_PATH.exists() else None
NAMES=['toaster','sneaker','battery','umbrella','radio','vacuum','milk-carton','tin-can','broken-fan','paint-bucket','tissue-box','banana-peel','tire','paper-bag','broken-clock','soda-cup','leaky-hose','gamepad']
M={}
def srgb(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def mat(n,h,rough=.65,metal=0):
 if n in M:return M[n]
 m=bpy.data.materials.new(n);rgb=tuple(srgb(int(h[i:i+2],16)/255) for i in (0,2,4));m.diffuse_color=rgb+(1,);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=m.diffuse_color;bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;bs.inputs['Specular IOR Level'].default_value=.23;bs.inputs['Emission Color'].default_value=m.diffuse_color;bs.inputs['Emission Strength'].default_value=.045
 if a.engine=='CYCLES':
  nodes=m.node_tree.nodes;links=m.node_tree.links;bc=nodes.new('ShaderNodeRGB');bc.outputs[0].default_value=m.diffuse_color
  ao=nodes.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.14;ao.samples=8
  weight=nodes.new('ShaderNodeMath');weight.operation='MULTIPLY_ADD';weight.inputs[1].default_value=.24;weight.inputs[2].default_value=.76;links.new(ao.outputs['AO'],weight.inputs[0])
  mul=nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;links.new(bc.outputs[0],mul.inputs[1]);links.new(weight.outputs[0],mul.inputs[2]);links.new(mul.outputs[0],bs.inputs['Base Color'])
 npr(m,m.diffuse_color[:3],rough,metal)
 M[n]=m;return m
def color(h,rough=.65,metal=0):return mat(h,h,rough,metal)
def reset():
 global M,root,body,face,gimmick,limbs,frag,face_normal,face_hit,scene
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for group in (bpy.data.meshes,bpy.data.curves,bpy.data.materials,bpy.data.cameras,bpy.data.lights):
  for d in list(group):
   if d.users==0:group.remove(d)
 M={};root=empty('ROOT / feet origin');body=empty('BODY / main housing',parent=root);face=empty('FACE / expressions',parent=body);gimmick=empty('GIMMICK / independently animated',parent=body);limbs=[];frag=[];face_normal=[];face_hit=[];scene=bpy.context.scene
def empty(name,loc=(0,0,0),parent=None):
 o=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def obj(name,mesh,loc,material,parent):
 o=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(o);o.parent=parent;o.location=loc;o.data.materials.append(material);return o
def softmesh(name,dims,radius,puff=.014):
 # Same shallow convex broad planes as V26. Smooth local normal variation.
 h=[d/2 for d in dims];r=min(radius,min(h)*.38)
 sam=(-1,-.96,-.87,-.70,-.40,0,.40,.70,.87,.96,1);verts=[];faces=[];known={}
 def vertex(q):
  key=tuple(round(v,6) for v in q)
  if key not in known:known[key]=len(verts);verts.append(tuple(q))
  return known[key]
 for axis in range(3):
  u,v=[k for k in range(3) if k!=axis]
  for side in [-1,1]:
   grid=[]
   for x in sam:
    line=[]
    for y in sam:
     q=[0.,0.,0.];q[axis]=side*h[axis];q[u]=x*h[u];q[v]=y*h[v]
     b=[max(-h[k]+r,min(h[k]-r,q[k])) for k in range(3)]
     delta=Vector([q[k]-b[k] for k in range(3)]).normalized()*r
     q=[b[k]+delta[k] for k in range(3)];q[axis]+=side*min(puff,min(h)*.04)*(1-x*x)*(1-y*y);line.append(vertex(q))
    grid.append(line)
   for j in range(len(sam)-1):
    for k in range(len(sam)-1):
     ids=[grid[j][k],grid[j+1][k],grid[j+1][k+1],grid[j][k+1]]
     v0,v1,v2=[Vector(verts[i]) for i in ids[:3]]
     if (v1-v0).cross(v2-v0)[axis]*side<0:ids.reverse()
     faces.append(ids)
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
 for f in mesh.polygons:f.use_smooth=True
 return mesh
def cube(name,loc,dim,material,parent=None,r=.07,rot=(0,0,0)):
 if parent is None:parent=body
 if min(dim)>.13:
  o=obj(name,softmesh(name,dim,r),loc,material,parent)
 else:
  bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.name=name;o.parent=parent;o.location=loc;o.dimensions=dim
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
  if r:mod=o.modifiers.new('narrow bevel','BEVEL');mod.width=min(r,min(dim)*.35);mod.segments=3;o.modifiers.new('planar normals','WEIGHTED_NORMAL')
 o.rotation_euler=rot;return o
def mesh_poly(name,verts,faces,material,parent=None,bev=0,loc=(0,0,0),smooth=False):
 if parent is None:parent=body
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=obj(name,m,loc,material,parent)
 if smooth:
  for f in m.polygons:f.use_smooth=True
 if bev:mod=o.modifiers.new('soft edges','BEVEL');mod.width=bev;mod.segments=3;o.modifiers.new('planar normals','WEIGHTED_NORMAL')
 return o
def poly(name,points,y,depth,material,parent=None,bev=.012):
 n=len(points);vs=[(x,y,z) for x,z in points]+[(x,y+depth,z) for x,z in points];fs=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 return mesh_poly(name,vs,fs,material,parent,bev)
def cyl(name,loc,radius,depth,material,parent=None,axis='z',r=.025,vertices=64,scale=(1,1,1)):
 if parent is None:parent=body
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth);o=bpy.context.object;o.parent=parent;o.name=name;o.location=loc;o.scale=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if axis=='y':o.rotation_euler=(pi/2,0,0)
 if axis=='x':o.rotation_euler=(0,pi/2,0)
 o.data.materials.append(material)
 for f in o.data.polygons:
  if len(f.vertices)==4:f.use_smooth=True
 if r:mod=o.modifiers.new('rolled edges','BEVEL');mod.width=r;mod.segments=3;o.modifiers.new('weighted normals','WEIGHTED_NORMAL')
 return o
def profile(name,rings,material,parent=None,axis='z',n=64):
 # Arbitrary revolved housings/rims, closed tube if first and last rings equal.
 v=[];f=[]
 for h,r in rings:
  for i in range(n):
   t=2*pi*i/n
   v.append((r*cos(t),r*sin(t),h) if axis=='z' else (r*cos(t),h,r*sin(t)))
 for k in range(len(rings)-1):
  for i in range(n):
   j=(i+1)%n;f.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
 if rings[0][1]>0 and rings[0]!=rings[-1]:f.append(tuple(range(n-1,-1,-1)))
 if rings[-1][1]>0 and rings[0]!=rings[-1]:f.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
 return mesh_poly(name,v,f,material,parent,smooth=True)
def tube(name,points,rad,material,parent=None):
 if parent is None:parent=body
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=14;c.bevel_depth=rad;c.bevel_resolution=5
 s=c.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
 for b,pt in zip(s.bezier_points,points):b.co=pt;b.handle_left_type=b.handle_right_type='AUTO'
 o=bpy.data.objects.new(name,c);bpy.context.scene.collection.objects.link(o);o.parent=parent;o.data.materials.append(material);return o
def uv(name,loc,scale,material,parent=None):
 if parent is None:parent=body
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16);o=bpy.context.object;o.parent=parent;o.location=loc;o.scale=scale;o.name=name;o.data.materials.append(material)
 for f in o.data.polygons:f.use_smooth=True
 return o
def fx(name,loc,dims,material,parent=None):
 o=cube(name,loc,dims,material,parent,.04);return o
def round_rect_points(x,z,w,h,r,n=7):
 r=min(r,w/2-.001,h/2-.001);pts=[]
 for cx,cz,start in [(x+w/2-r,z+h/2-r,0),(x-w/2+r,z+h/2-r,90),(x-w/2+r,z-h/2+r,180),(x+w/2-r,z-h/2+r,270)]:
  for j in range(n):t=math.radians(start+90*j/(n-1));pts.append((cx+r*cos(t),cz+r*sin(t)))
 return pts
def face_make(x,y,z,w,h,style='normal'):
 # y is the green face's visible frontal plane. Model exactly as reference:
 # oversize warm-white squared eyes, red pupils, small red nostrilled nose,
 # thick charcoal sloping brows, black smile and lower-jaw ivory fangs.
 green=color('6AB73B');iv=color('FFF0D0');dark=color('271F19');red=color('D92F31');nose=color('E94F44');nost=color('862823')
 poly('Inset green face',round_rect_points(x,z,w,h,min(w,h)*.14),y-.012,.15,green,face,.027)
 for mode in ['normal','hit']:
  group=empty('normal expression' if mode=='normal' else 'hit expression',parent=face)
  (face_normal if mode=='normal' else face_hit).append(group)
  for j,xx in enumerate([-w*.235,w*.235]):
   eye_x=x+xx;eye_z=z+h*.07
   poly('Eye ivory',round_rect_points(eye_x,eye_z,w*.405,h*.46,min(w,h)*.10),y-.075,.065,iv,group,.022)
   wink=(mode=='hit') or style=='squint' or(style=='wink' and j==1)
   if wink:
    sign=1 if j==0 else -1
    tube('Squint crease',[(eye_x-sign*w*.085,y-.086,eye_z+h*.065),(eye_x+sign*w*.071,y-.093,eye_z),(eye_x-sign*w*.085,y-.086,eye_z-h*.065)],w*.027,dark,group)
   else:cube('Square red pupil',(eye_x,y-.082,eye_z),(w*.095,.027,h*.089),red,group,.009)
   angle=(.25 if j==0 else -.25) if mode=='normal' else (-.38 if j==0 else .38)
   cube('Thick angled brow',(eye_x+(.025 if j==0 else -.025),y-.058,z+h*.41),(w*.42,.115,h*.126),dark,group,.034,(0,angle,0))
  if mode=='hit':
   cube('Open shock mouth',(x,y-.038,z-h*.30),(w*.40,.07,h*.23),dark,group,.06)
  else:
   poly('Connected black smile',[(x-w*.36,z-h*.20),(x-w*.18,z-h*.255),(x+w*.18,z-h*.255),(x+w*.36,z-h*.20),(x+w*.32,z-h*.38),(x-w*.30,z-h*.38)],y-.045,.035,dark,group)
  cube('Small red square nose',(x,y-.105,z-h*.105),(w*.26,.14,h*.155),nose,group,.034)
  for nx in [-w*.061,w*.061]:cube('Recess nostril',(x+nx,y-.183,z-h*.105),(w*.047,.016,h*.069),nost,group,.008)
  if mode=='normal':
   for vx in [-w*.25,w*.25]:poly('Lower fang',[(x+vx-w*.047,z-h*.38),(x+vx+w*.047,z-h*.38),(x+vx,z-h*.245)],y-.090,.027,iv,group,.012)
   if style=='tongue':
    cube('Pink tongue',(x+w*.14,y-.109,z-h*.36),(w*.20,.10,h*.17),color('E88D91'),group,.06,(0,-.25,0))
  group.hide_render=(mode=='hit')
  for o in group.children_recursive:o.hide_render=(mode=='hit')
def make_limbs(x=.88,y=-.64,z=.72,feet=.48):
 green=color('7DC243');dark=color('4A7D2B')
 for i,sign in enumerate([-1,1]):
  arm=empty('ARM_%s'%i,(sign*x,y,z),body);leg=empty('LEG_%s'%i,(sign*feet,-.50,.35),root)
  cube('Forearm',(0,.07,0),(.37,.30,.35),green,arm,.09);cube('Square fist',(sign*.03,-.13,0),(.44,.39,.41),green,arm,.09)
  cube('Shallow finger groove',(sign*.025,-.329,-.04),(.023,.014,.17),dark,arm,.006)
  cube('Block leg',(0,0,-.07),(.32,.33,.28),green,leg,.065);cube('Round-edge rectangular foot',(0,-.09,-.225),(.46,.52,.24),green,leg,.075)
  limbs.append((arm,leg))
def make_toaster():
 red=color('C84B3E');metal=color('CBC5B7',.44,.22);cream=color('F3D7AA');dark=color('372C25');brown=color('AE6C35');bread=color('DCAB64');green=color('9AC33C')
 cube('Red rounded toaster shell',(0,0,1.05),(1.91,1.23,1.49),red,body,.17)
 cube('Silver face plate',(0,-.595,1.08),(1.73,.16,1.33),metal,body,.13)
 cube('Two-slice recessed black slot',(0,0,1.81),(1.31,.72,.055),dark,body,.04)
 for i,x in enumerate([-.39,.39]):
  part=empty('Toast slice '+str(i),(x,-.08,1.85),gimmick)
  cube('Brown crust',(0,0,.29),(.63,.29,.63),brown,part,.14)
  cube('Golden baked crumb',(0,-.154,.29),(.53,.065,.51),bread,part,.10)
  cube('Green zombified toast face',(0,-.190,.29),(.42,.045,.40),green,part,.07)
  for j in [-.115,.115]:
   cube('Tiny ivory eye',(j,-.219,.33),(.13,.035,.17),cream,part,.014);cube('Tiny red pupil',(j,-.241,.33),(.045,.020,.062),color('DF3D39'),part,.005)
 face_make(0,-.695,1.18,1.18,.95)
 for z in [.57,.43]:cube('Dark toaster vent',(-.30,-.694,z),(.58,.05,.075),dark,body,.021)
 cyl('Orange rim dial',(.42,-.735,.53),.145,.10,red,body,'y',.024);cyl('Cream timer core',(.42,-.801,.53),.112,.065,cream,body,'y',.018)
 cube('Lever vertical track',(0.971,.03,1.11),(.035,.15,.72),dark,body,.029)
 cube('Cream side lever',(1.042,.03,1.20),(.27,.40,.18),cream,gimmick,.06)
 make_limbs(.89,-.64,.63,.51)
 body.location.z=.12;body.location.y=.15
 for arm,leg in limbs:leg.location.y=0

def shoe_shell(name,sections,material,parent=None):
 # y axis along shoe length, variable width and z-height real loft sections.
 n=24;verts=[];faces=[]
 for y,w,lo,hi in sections:
  for j in range(n):
   t=2*pi*j/n;verts.append((w*cos(t),y,(hi+lo)/2+(hi-lo)/2*sin(t)))
 for k in range(len(sections)-1):
  for j in range(n):i=k*n+j;l=k*n+(j+1)%n;faces.append((i,l,l+n,i+n))
 faces.extend([tuple(range(n-1,-1,-1)),tuple(range((len(sections)-1)*n,len(sections)*n))]);return mesh_poly(name,verts,faces,material,parent,smooth=True)
def make_sneaker():
 blue=color('305BB6');deep=color('203C81');cream=color('EAD7B1');sole=color('D6BB91');dark=color('342B27')
 shoe_shell('Cream rubber outsole',[(-1.06,.06,.30,.54),(-.96,.46,.27,.58),(-.62,.71,.27,.60),(.35,.68,.27,.61),(.75,.49,.28,.60),(.84,.06,.34,.56)],sole)
 shoe_shell('Blue sneaker main upper',[(-1.00,.08,.51,.77),(-.86,.47,.50,.97),(-.48,.63,.48,1.13),(.04,.60,.48,1.50),(.44,.57,.48,1.90),(.69,.48,.48,1.85),(.77,.23,.48,1.65)],blue)
 shoe_shell('Cream rubber toe cap',[(-1.04,.04,.56,.77),(-.91,.45,.55,.95),(-.68,.56,.56,1.06),(-.49,.55,.57,1.05)],cream)
 cube('Raised blue heel cuff',(0,.47,1.77),(1.10,.56,.45),blue,body,.15)
 cube('Padded cream collar',(0,.48,1.83),(1.22,.61,.17),cream,body,.08)
 cube('Blue tongue',(0,-.08,1.74),(1.12,.40,1.01),deep,body,.15,(.19,0,0))
 face_make(0,-.35,1.71,.94,.87)
 for i in range(3):
  z=.93+i*.15;y=-.72+i*.16
  for s in [-1,1]:
   cyl('Cream eyelet',(s*.48,y,z),.068,.065,cream,body,'y',.018)
  tube('Lace cross A',[( -.49,y-.025,z+.08),(0,y-.08,z+.025),(.49,y-.01,z-.065)],.047,cream,gimmick)
  tube('Lace cross B',[( .49,y-.01,z+.08),(0,y-.09,z+.015),(-.49,y-.02,z-.065)],.047,cream,gimmick)
 for s in [-1,1]:
  for i in range(2):cube('White side stripe',(s*.60,.02+i*.24,1.18+i*.04),(.08,.18,.43),cream,body,.025,(.39,0,0))
 for i in range(8):cube('Outsole tread groove',(-.45+.13*i,-.96,.38),(.035,.035,.12),dark,body,.007)
 make_limbs(.64,-.48,.88,.39)
 body.location.z=.19;body.location.y=.25
 for arm,leg in limbs:leg.location.y=0;leg.location.x*=1.10

def make_battery():
 yellow=color('EAB92D');dark=color('362F2D');cream=color('FFF0D0');red=color('D74C42');blue=color('456CB3')
 cube('Yellow battery case',(0,0,1.09),(1.88,1.16,1.44),yellow,body,.12)
 cube('Black top cap',(0,0,1.78),(1.99,1.23,.25),dark,body,.10)
 cube('Black base shoe',(0,0,.42),(1.91,1.16,.24),dark,body,.09)
 for x,c,s in [(-.49,red,1),(.49,blue,0)]:
  cube('Terminal seat',(x,.04,1.93),(.56,.56,.09),dark,gimmick,.04)
  cube('Colored terminal',(x,.04,2.11),(.46,.42,.35),c,gimmick,.075)
  cube('Terminal minus',(x,-.191,2.12),(.25,.027,.072),cream,gimmick,.01)
  if s:cube('Terminal plus',(x,-.193,2.12),(.074,.027,.23),cream,gimmick,.01)
 face_make(0,-.61,1.12,1.29,1.08,'squint')
 for s in [-1,1]:
  pts=[(.0,1.57),(-.25,1.13),(-.04,1.16),(-.18,.79),(.25,1.27),(.05,1.23),(.20,1.57)]
  # same icon on each real side, not a flipped flattened image
  vs=[(s*.954,y,z) for y,z in pts]+[(s*.966,y,z) for y,z in pts];n=len(pts);fs=[tuple(range(n)),tuple(range(n*2-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)];mesh_poly('Embossed lightning',vs,fs,dark,body,.006)
 make_limbs(.93,-.63,.65,.54)
def make_umbrella():
 teal=color('369F98');darker=color('246F70');seam=color('5FBAB0');cream=color('E4C99A');gold=color('F5B538')
 cube('Green cube under umbrella',(0,0,1.05),(1.15,.86,1.13),color('70B840'),body,.13)
 face_make(0,-.48,1.16,1.06,.99)
 # Radial canopy with eight planar fabric petals and pointed ragged lower rim.
 apex=Vector((0,0,2.06));n=8
 for i in range(n):
  t0=2*pi*i/n;t1=2*pi*(i+1)/n;t=(t0+t1)/2
  rim=lambda ang,rad,z:(rad*cos(ang),rad*sin(ang)*.79,z)
  v=[tuple(apex),rim(t0,.75,1.73),rim(t,.81,1.69),rim(t1,.75,1.73),rim(t0,1.12,1.24),rim(t,1.16,1.34),rim(t1,1.12,1.24)]
  # front canopy deliberately arched above facial features
  if sin(t)<-.25:
   v=[(x,y,z+.44 if j>=4 else z) for j,(x,y,z) in enumerate(v)]
  o=mesh_poly('Umbrella petal %02d'%i,v,[(0,1,2),(0,2,3),(1,4,5,2),(2,5,6,3)],teal if i%2 else color('419F96'),gimmick,.012)
  sol=o.modifiers.new('fabric thickness','SOLIDIFY');sol.thickness=.045
  tube('Raised canopy seam',[tuple(apex),v[1],v[4]],.013,seam,gimmick)
  if i%2==0:uv('Ivory rib tip',v[4],(.055,.055,.075),cream,gimmick)
 for i in range(n):
  t=2*pi*i/n;u=t+pi/n;v=t+2*pi/n
  pts=[(.52*cos(t),.34*sin(t),.71),(.70*cos(u),.42*sin(u),.42),(.56*cos(v),.34*sin(v),.71),(.42*cos(u),.29*sin(u),.83)]
  o=mesh_poly('Torn teal cape',pts,[(0,1,2,3)],darker,body,.012);o.modifiers.new('cloth thickness','SOLIDIFY').thickness=.035
 cyl('Black handle base',(0,0,2.18),.105,.24,color('4C3730'),gimmick,'z',.02)
 tube('Yellow umbrella J handle',[(0,0,2.25),(.04,0,2.60),(.25,0,2.79),(.46,0,2.69),(.46,0,2.50)],.105,gold,gimmick)
 make_limbs(.64,-.47,.65,.39)
def make_radio():
 pur=color('8C508F');cream=color('F2D3A3');dark=color('43372D');metal=color('B3ACA5',.40,.25)
 cube('Purple radio body',(0,0,1.08),(2.28,1.02,1.40),pur,body,.17)
 cube('Cream center bezel',(0,-.51,1.18),(1.20,.14,1.02),cream,body,.115)
 face_make(0,-.61,1.18,1.01,.84)
 for x in [-.82,.82]:
  cyl('Speaker beige rim',(x,-.554,1.20),.295,.13,cream,body,'y',.027)
  cyl('Speaker dark cone',(x,-.635,1.20),.249,.045,dark,body,'y',.014)
  for j in range(-2,3):
   d=.046+j*0;pos=j*.087;span=2*math.sqrt(max(0,.22**2-pos**2))
   cube('Speaker lattice vertical',(x+pos,-.667,1.20),(.024,.028,span),color('937C5D'),body,.006)
   cube('Speaker lattice horizontal',(x,-.671,1.20+pos),(span,.027,.024),color('937C5D'),body,.006)
  cyl('Tuning dial',(x*.84,-.582,.66),.145,.11,cream,gimmick,'y',.024)
 for j in range(3):cube('Preset square button',((j-1)*.23,-.59,.64),(.19,.13,.18),cream,gimmick,.047)
 tube('Rounded radio carrying handle',[(-.73,0,1.79),(-.69,0,2.07),(-.46,0,2.15),(.48,0,2.15),(.73,0,2.07),(.75,0,1.80)],.081,cream,gimmick)
 tube('Silver antenna',[(.19,.12,1.86),(.42,.14,2.18),(.73,.16,2.52)],.036,metal,gimmick);uv('Antenna knob',(.73,.16,2.52),(.08,.07,.065),metal,gimmick)
 make_limbs(1.02,-.50,.64,.62)
def make_vacuum():
 mint=color('68B393');cream=color('EAD6B3');orange=color('E88235');dark=color('332C29')
 profile('Mint vacuum body',[(.25,0),(.26,.87),(.30,1.00),(.60,1.05),(.89,1.01),(1.01,.84),(1.01,0)],mint)
 profile('Black lower bumper',[(.24,.78),(.24,.93),(.30,1.02),(.36,1.01),(.34,.88),(.24,.78)],dark)
 profile('Cream upper collar',[(.93,.71),(.96,.99),(1.04,1.04),(1.13,.99),(1.15,.73),(1.09,.68),(.93,.71)],cream)
 cyl('Dark recessed well',(0,0,1.055),.72,.07,dark,body,'z',.02)
 cube('Mascot cube inside vacuum',(0,-.04,1.36),(1.12,.96,.86),color('6BB63C'),body,.145)
 face_make(0,-.555,1.38,1.00,.78)
 pivot=empty('Orange hinged lid',(0,.47,1.74),gimmick)
 lid=profile('Curved orange vacuum hood',[(0,.62),(0,.70),(.055,.74),(.13,.73),(.21,.68),(.27,.55),(.30,.35),(.31,0)],orange,pivot);lid.location=(0,.16,.12);lid.scale=(1,.73,1);lid.rotation_euler.x=-.40
 underside=cyl('Dark recessed inner flap',(0,.18,.106),.62,.036,color('99512D'),pivot,'z',.020,scale=(1,.73,1));underside.rotation_euler.x=-.40
 for s in [-1,1]:
  cyl('Black wheel',(s,.02,.56),.32,.23,dark,body,'x',.042);cyl('Orange wheel hub',(s*1.135,.02,.56),.208,.09,orange,body,'x',.025)
 cube('Front orange power switch',(0,-1.065,.69),(.42,.12,.34),orange,body,.074)
 tube('Power icon arc',[(.09*cos(t),-1.136,.69+.09*sin(t)) for t in [pi*.66,pi,pi*1.35,pi*1.72,pi*2,pi*2.34]],.013,cream,body);cube('Power stem',(0,-1.14,.77),(.025,.019,.10),cream,body,.006)
 for x in [-.49,.49]:cube('Wide black bumper slot',(x,-.92,.42),(.36,.10,.10),dark,body,.027)
 make_limbs(.93,-.59,.68,.51)
def make_milk():
 sky=color('6BAEDC');cream=color('FFF0D2');deep=color('3B7DAB')
 # Crimped carton bottom/body with folded triangular shoulder panels.
 rings=[(.31,.72,.43),(.50,.78,.48),(1.45,.72,.44),(1.78,.76,.44)]
 vs=[];fs=[]
 for z,x,y in rings:vs.extend([(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)])
 for k in range(3):
  for i in range(4):j=(i+1)%4;fs.append((k*4+i,k*4+j,(k+1)*4+j,(k+1)*4+i))
 fs.extend([(3,2,1,0),(12,13,14,15)]);mesh_poly('Blue carton irregular body',vs,fs,sky,body,.10)
 verts=[(-.76,-.44,1.74),(.76,-.44,1.74),(.76,.44,1.74),(-.76,.44,1.74),(-.60,.06,2.19),(.60,.06,2.19)]
 mesh_poly('Folded blue carton top',verts,[(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],sky,gimmick,.045)
 cube('Rolled carton seam',(0,.06,2.22),(1.30,.22,.19),sky,gimmick,.070)
 # Raised milk-print splash on upper panel, clearly above the brows.
 pts=[(-.64,1.70),(-.57,1.78),(-.42,1.81),(-.28,1.76),(-.10,1.82),(.04,1.83),(.17,1.79),(.18,1.74),(.30,1.76),(.43,1.79),(.58,1.75),(.54,1.68),(.38,1.67),(.24,1.64),(.09,1.65),(-.07,1.67),(-.22,1.61),(-.36,1.65),(-.47,1.68),(-.58,1.62)]
 poly('Organic cream milk print',pts,-.49,.032,cream,body,.024)
 uv('Small detached milk drop',(.53,-.49,1.84),(.063,.019,.038),cream,body)
 pts=[(-.66,.44),(-.48,.51),(-.26,.45),(-.08,.55),(.12,.49),(.29,.45),(.60,.50),(.58,.36),(-.66,.35)]
 poly('Lower milk print',pts,-.49,.025,cream,body,.022)
 face_make(0,-.50,1.07,1.02,.96,'wink')
 make_limbs(.66,-.48,.69,.42)
def make_tin():
 orange=color('DC742A');metal=color('B9B1A6',.43,.22);cream=color('FFF0D0');dark=color('40382F')
 profile('Orange cylindrical tin',[(.29,0),(.29,.63),(.37,.80),(1.87,.80),(1.92,.70),(1.92,0)],orange)
 for j in range(7):
  z=.43+j*.20;profile('Rolled corrugation '+str(j),[(z-.064,.79),(z-.028,.825),(z+.025,.843),(z+.061,.795),(z-.064,.79)],orange)
 for z in [.30,1.94]:
  profile('Metal edge rolled rim',[(z-.06,.72),(z-.04,.84),(z+.04,.85),(z+.065,.76),(z-.06,.72)],metal)
 cyl('Dark opened interior',(0,0,1.936),.74,.053,dark,body,'z',.015)
 pivot=empty('Bent tin lid hinge',(0,.54,1.99),gimmick)
 cyl('Bent lid disc',(0,-.18,.08),.74,.07,metal,pivot,'z',.02);pivot.rotation_euler.x=.33
 tube('Pull ring',[(0,-.48,.15),(-.19,-.36,.21),(-.17,-.17,.28),(0,-.11,.29),(.17,-.17,.28),(.19,-.36,.21),(0,-.48,.15)],.051,metal,pivot)
 face_make(0,-.84,1.16,1.11,.91,'tongue')
 for j in range(3):
  t=j*2*pi/3;xx=.12*cos(t);zz=.51+.12*sin(t);cube('Recycling arrow segment',(xx,-.841,zz),(.15,.024,.054),cream,body,.006,(0,-t-.4,0))
 make_limbs(.79,-.62,.73,.43)
 body.location.z=.12;body.location.y=.15
 for arm,leg in limbs:leg.location.y=0

def make_fan():
 teal=color('66AFA7');iv=color('EBD9B4');red=color('D74A3C');dark=color('3A4A42')
 # Vertical circular housing with bezel and real rotor in front of dark core.
 center=empty('Fan housing',(0,0,1.46),body)
 ring=profile('Teal fan casing',[(-.29,.80),(-.30,.95),(-.16,1.03),(.18,1.03),(.29,.93),(.27,.80),(-.29,.80)],teal,center,'y')
 cyl('Dark interior',(0,.12,0),.82,.15,dark,center,'y',.02)
 rotor=empty('ROTATING fan blades',(0,-.12,0),gimmick);rotor.location.z=1.46
 for j in range(5):
  t=2*pi*j/5;pts=[]
  for x,z in [(.10,-.11),(.35,-.32),(.68,-.28),(.77,-.12),(.67,.11),(.32,.17)]:pts.append((x*cos(t)-z*sin(t),x*sin(t)+z*cos(t)))
  poly('Curved red blade',pts,-.08,.09,red,rotor,.042)
 rim=profile('Ivory circular front guard',[(-.31,.80),(-.32,.92),(-.40,.93),(-.42,.83),(-.35,.78),(-.31,.80)],iv,center,'y')
 for j in range(9):
  t=2*pi*j/9
  if j==1:continue
  tube('Protective radial grille',[(.48*cos(t),-.40,.48*sin(t)),(.83*cos(t),-.39,.83*sin(t))],.034,iv,center)
 cyl('Central green hub',(0,-.42,0),.52,.14,color('69B83D'),center,'y',.06)
 face_make(0,-.52,1.46,.88,.82,'squint')
 cube('Teal fan base',(0,.02,.36),(1.47,.77,.29),teal,body,.10)
 for i,x in enumerate([-.30,0,.30]):cyl('Control knob',(x,-.397,.41),.092,.08,red if i==2 else iv,body,'y',.02)
 make_limbs(.86,-.52,.76,.43)
def paint_drop(name,x,y,z,color0,parent=body if False else None):
 # Teardrop laid onto surface, visible as raised enamel not flat sprite.
 tube(name,[(x,y,z+.09),(x,y,z-.02),(x+.02,y,z-.17)],.050,color0,parent)
 uv(name+' bulb',(x+.02,y,z-.17),(.057,.043,.074),color0,parent)
def make_paint():
 pur=color('9258A7');metal=color('BCB8B4',.48,.15);paint=color('F1C434');iv=color('E7CDA6')
 profile('Purple paint bucket',[(.28,0),(.28,.58),(.32,.73),(1.62,.82),(1.76,.79),(1.76,0)],pur)
 profile('Silver top rim',[(1.65,.72),(1.67,.84),(1.75,.85),(1.80,.75),(1.65,.72)],metal)
 cyl('Paint surface',(0,0,1.77),.72,.05,paint,body,'z',.018)
 pivot=empty('Lifted paint lid pivot',(0,.50,1.79),gimmick);pivot.rotation_euler.x=.28
 cyl('Silver lid',(0,-.07,.12),.78,.09,metal,pivot,'z',.022)
 cyl('Purple inner lid',(0,-.07,.17),.66,.025,pur,pivot,'z',.01)
 tube('Bucket handle',[(-.81,0,1.57),(-.75,0,2.02),(-.39,0,2.29),(0,0,2.38),(.39,0,2.29),(.75,0,2.02),(.81,0,1.57)],.055,iv,gimmick)
 cube('Purple handle grip',(0,0,2.37),(.54,.17,.17),pur,gimmick,.06)
 for x,z in [(-.53,1.65),(-.22,1.65),(.63,1.60),(.58,.58),(-.52,.48)]:paint_drop('Glossy yellow paint drip',x,-.76,z,paint,body)
 face_make(0,-.82,1.10,1.12,.91,'tongue')
 make_limbs(.79,-.63,.72,.46)
def make_tissue():
 cream=color('F3DFBF');pink=color('E98FA7');dark=color('A35270');white=color('FFEFDA')
 cube('Cream tissue carton',(0,0,1.01),(1.83,1.10,1.36),cream,body,.12)
 cube('Pink lower carton wrap',(0,0,.68),(1.84,1.11,.70),pink,body,.08)
 cube('Pink oval slot',(0,-.025,1.72),(1.14,.43,.06),pink,body,.06)
 cube('Dark tissue slit',(0,-.025,1.756),(.93,.27,.03),dark,body,.05)
 # Soft cloth modeled as a rippled tapered ribbon, actual thickness.
 verts=[];faces=[];n=18;m=10
 for j in range(m):
  u=j/(m-1);w=.25+.47*u
  for k in range(n):
   t=k/(n-1);x=(t*2-1)*w;y=-.025+.15*sin(t*4*pi)*(u*.7+.3)+.11*sin(u*pi)
   z=1.75+.79*u+.11*cos(t*2*pi)*u
   verts.append((x,y,z))
 for j in range(m-1):
  for k in range(n-1):q=j*n+k;faces.append((q,q+1,q+n+1,q+n))
 o=mesh_poly('Fluttering tissue ribbon',verts,faces,white,gimmick,smooth=True);sol=o.modifiers.new('tissue thickness','SOLIDIFY');sol.thickness=.021;sub=o.modifiers.new('soft paper folds','SUBSURF');sub.levels=1
 face_make(0,-.57,1.10,1.14,.94,'wink')
 for x,z in [(-.72,1.12),(.72,.72)]:
  for j in range(5):
   t=j*2*pi/5;uv('Flower petal',(x+.077*cos(t),-.565,z+.077*sin(t)),(.052,.012,.072),cream,body)
  uv('Flower center',(x,-.582,z),(.047,.016,.047),color('EDB242'),body)
 make_limbs(.86,-.52,.65,.5)
def make_banana():
 gold=color('F3C92A');inner=color('EED6A1');brown=color('95602F')
 cube('Green mascot within peel',(0,0,1.06),(1.14,.88,1.12),color('72B93C'),body,.14)
 face_make(0,-.50,1.13,1.03,.90,'tongue')
 # Rounded tapered peel shell and four independent flaring lobes.
 shell=profile('Banana peel crown',[(1.35,.48),(1.58,.60),(1.85,.53),(2.12,.35),(2.33,.14),(2.39,.10)],gold)
 # Keep green face visible: hood crown ends above eye area.
 cyl('Brown banana stem',(0,0,2.40),.16,.32,brown,gimmick,'z',.04).rotation_euler.y=-.21
 for i,t in enumerate([-.28,pi+.28,pi/2,-pi/3,-2*pi/3]):
  pvt=empty('Peel petal '+str(i),(0,0,.83),gimmick)
  verts=[];faces=[];n=12;m=8
  for j in range(m):
   u=j/(m-1);r=.43+(1.04 if i<3 else .38)*u;z=(.97 if i<3 else .65)-.36*u+.19*sin(pi*u);width=.44 if i<3 else .27*sin(pi*(.13+.87*u))+.055
   for k in range(n):
    v=(k/(n-1)*2-1)*width;x=r*cos(t)-v*sin(t);y=r*sin(t)+v*cos(t);verts.append((x,y,z-.83+.15*(v/(width+.001))**2*u))
  for j in range(m-1):
   for k in range(n-1):q=j*n+k;faces.append((q,q+1,q+n+1,q+n))
  o=mesh_poly('Golden peel curved lobe',verts,[tuple(reversed(f)) for f in faces],gold,pvt,smooth=True);o.data.materials.append(inner);sol=o.modifiers.new('cream inner peel','SOLIDIFY');sol.thickness=.058;sol.material_offset=1;sol.material_offset_rim=1;sub=o.modifiers.new('soft peel edges','SUBSURF');sub.levels=1
 for x,z in [(-.23,2.09),(.23,1.9)]:uv('Brown peel spot',(x,-.34,z),(.048,.018,.075),brown,gimmick)
 make_limbs(.66,-.54,.66,.40)
def make_tire():
 dark=color('332E2C');tread=color('413B36');rim=color('524940')
 cen=empty('Rubber tire wheel',(0,0,1.24),gimmick)
 profile('Thick tire sidewall',[(-.42,.52),(-.46,.70),(-.40,.92),(-.25,1.03),(.25,1.03),(.43,.90),(.45,.70),(.39,.52),(-.42,.52)],dark,cen,'y')
 profile('Molded sidewall inner rim',[(-.45,.50),(-.48,.56),(-.47,.61),(-.43,.60),(-.45,.50)],rim,cen,'y')
 for j in range(14):
  t=j*pi/7
  for k in [-1,1]:
   cube('Herringbone tire tread',(1.015*cos(t),k*.20,1.015*sin(t)),(.24,.40,.115),tread,cen,.026,(0,pi/2-t,.20*k))
 cyl('Green tire hub',(0,-.38,1.24),.55,.14,color('6DB73E'),body,'y',.055)
 face_make(0,-.50,1.24,.91,.87)
 make_limbs(.80,-.55,.69,.44)
def make_paper():
 paper=color('BF9760');inner=color('9B784B');ink=color('B95B42');dark=color('53402F')
 # Tilted irregular vertical rectangular sections; downfold occludes an open seam.
 vs=[];fs=[]
 for z,x,y in [(.29,.66,.42),(.49,.74,.47),(1.1,.69,.43),(1.84,.63,.39),(2.13,.57,.32)]:
  vs.extend([(-x,-y,z),(x,-y+.04,z+.02),(x+.03,y,z-.025),(-x,y,z)])
 for k in range(4):
  for j in range(4):q=(j+1)%4;fs.append((k*4+j,k*4+q,(k+1)*4+q,(k+1)*4+j))
 fs.extend([(3,2,1,0),(16,17,18,19)]);mesh_poly('Brown folded paper bag',vs,fs,paper,body,.065)
 serr=[(-.69,2.14),(-.66,1.86),(-.54,1.79),(-.43,1.86),(-.32,1.78),(-.20,1.86),(-.10,1.79),(0,1.87),(.12,1.78),(.24,1.86),(.35,1.78),(.47,1.86),(.58,1.80),(.68,1.89),(.67,2.14)]
 poly('Serrated folded top flap',serr,-.46,.16,paper,gimmick,.028)
 face_make(0,-.46,1.17,1.03,.96)
 cube('Printed burger icon base',(0,-.496,.58),(.43,.02,.08),ink,body,.025)
 uv('Printed burger top',(0,-.49,.73),(.23,.026,.09),ink,body)
 cube('Printed stripe',(.39,-.49,.60),(.20,.022,.05),ink,body,.01)
 make_limbs(.71,-.48,.69,.43)
def make_clock():
 red=color('CE5347');cream=color('F4D7A4');gold=color('F0B932');dark=color('46382D')
 cube('Rounded red clock case',(0,0,1.15),(1.81,.99,1.63),red,body,.25)
 cyl('Ivory clock dial',(0,-.51,1.22),.77,.13,cream,body,'y',.025)
 cyl('Green clock face',(0,-.59,1.22),.52,.11,color('70B83C'),body,'y',.042)
 face_make(0,-.67,1.23,.88,.84,'squint')
 for j in range(12):
  t=j*pi/6;cube('Clock dial hour index',(.68*cos(t),-.596,1.22+.68*sin(t)),(.10,.033,.055),dark,body,.013,(0,-t,0))
 for s in [-1,1]:
  bell=empty('Bell assembly '+str(s),(s*.55,.01,2.02),gimmick);bell.rotation_euler.y=s*.40
  p=profile('Yellow alarm bell',[(0,.03),(.02,.30),(.12,.31),(.23,.25),(.31,.12),(.33,0)],gold,bell);cyl('Bell stem',(0,0,-.04),.06,.18,dark,bell,'z',.015);cyl('Bell top button',(0,0,.34),.07,.07,dark,bell,'z',.017)
 cyl('Center bell hammer',(0,.05,2.10),.055,.35,dark,gimmick,'z',.018);cube('Hammer cap',(0,.05,2.31),(.28,.16,.12),dark,gimmick,.04)
 tube('Visible clock glass crack',[(.52,-.615,.69),(.39,-.619,.84),(.46,-.620,.96),(.35,-.622,1.05)],.015,dark,body)
 make_limbs(.86,-.53,.67,.48)
def make_soda():
 cream=color('EDD7AF');red=color('D94E3C');amber=color('CA8732');iv=color('FFF0CE')
 profile('Cream tapered soda cup',[(.28,0),(.28,.52),(.32,.59),(1.79,.79),(1.82,.77),(1.82,0)],cream)
 # True diagonal wrap strips on tapered cup front and sides.
 for j in range(3):
  n=48;vs=[];fs=[]
  for k in range(n+1):
   t=2*pi*k/n;z=.48+j*.44+.15*sin(t)
   for z0 in [z,z+.20]:
    r=.59+(z0-.32)*(.2/1.47)+.012;vs.append((r*cos(t),r*sin(t),z0))
  for k in range(n):q=k*2;fs.append((q,q+2,q+3,q+1))
  mesh_poly('Diagonal red paper wrap',vs,fs,red,body)
 profile('Cream cup lid',[(1.73,.72),(1.73,.83),(1.84,.85),(1.91,.77),(1.94,.54),(1.92,.50),(1.73,.72)],iv,gimmick)
 cyl('Straw opening',(0,0,1.934),.13,.036,color('6D4E32'),gimmick,'z',.008)
 # Real bent straw segments; alternating red/cream with slight elbow bend.
 pts=[(0,0,1.93),(.03,0,2.12),(.10,0,2.29),(.20,0,2.43),(.36,0,2.45),(.53,0,2.43)]
 for i in range(len(pts)-1):tube('Striped straw segment',pts[i:i+2],.091,red if i%2==0 else iv,gimmick)
 paint_drop('Caramel lid drip',-.55,-.62,1.75,amber,body)
 face_make(0,-.76,1.10,1.03,.91)
 make_limbs(.70,-.58,.69,.43)
def make_hose():
 teal=color('43AFA8');gold=color('E5AE34');iv=color('D8C5A1');dark=color('493A2C')
 cube('Green cube within coils',(0,0,1.02),(1.16,.87,1.10),color('6FB73A'),body,.12)
 for j in range(3):
  z=[.43,.91,1.65][j]
  pts=[(.73*cos(k*2*pi/20),.47*sin(k*2*pi/20),z+.04*sin(k*2*pi/20)) for k in range(21)]
  if j==1:pts=pts[:12]+[(.64,-.22,z+.06),(.72,.02,z+.04)] # leave the front face window open
  tube('Teal hose ring '+str(j),pts,.16,teal,body)
 tube('Top free hose nozzle line',[(.70,.05,1.35),(.53,.20,1.66),(.30,.1,1.87),(.80,.0,1.95)],.16,teal,gimmick)
 cyl('Ivory nozzle coupling',(.90,0,1.96),.18,.22,iv,gimmick,'x',.025)
 cyl('Yellow spray nozzle',(1.14,0,1.96),.17,.31,gold,gimmick,'x',.035)
 cyl('Dark nozzle hole',(1.306,0,1.96),.087,.033,dark,gimmick,'x',.006)
 face_make(0,-.52,1.08,1.04,.85)
 make_limbs(.83,-.60,.64,.43)
def make_gamepad():
 pur=color('9D78B9');cream=color('E8D2AA');dark=color('4B4147');grey=color('766B6B')
 # One rounded controller shell with side bulges; front face in the center.
 cube('Purple central controller shell',(0,0,1.06),(2.05,.87,1.20),pur,body,.26)
 for x in [-.74,.74]:cube('Round controller grip',(x,0,.84),(.82,.91,.88),pur,body,.26,(0,-.15 if x<0 else .15,0))
 for x in [-.67,.67]:cube('Cream shoulder trigger',(x,.12,1.72),(.49,.50,.20),cream,gimmick,.085)
 face_make(0,-.46,1.19,.93,.83)
 for x in [-.77,.77]:cyl('Dark control well',(x,-.48,1.27),.28,.055,dark,body,'y',.019)
 for dims in [(.33,.065,.11),(.11,.065,.33)]:cube('Ivory directional pad',(-.77,-.535,1.27),dims,cream,gimmick,.024)
 for j,(x,z) in enumerate([(.77,1.43),(.93,1.27),(.77,1.11),(.61,1.27)]):
  cyl('Colored face button',(x,-.54,z),.081,.07,color(['E9B341','E34F43','438DCA','7AB940'][j]),gimmick,'y',.018)
 for x in [-.40,.40]:
  cyl('Analog stick cream mount',(x,-.49,.65),.235,.075,cream,body,'y',.026)
  cyl('Dark analog thumbstick',(x,-.56,.65),.17,.11,grey,gimmick,'y',.024)
 for x in [-.12,.12]:cube('Select/start cream button',(x,-.508,.62),(.17,.07,.08),cream,gimmick,.024)
 make_limbs(1.00,-.51,.65,.57)
BUILD=[make_toaster,make_sneaker,make_battery,make_umbrella,make_radio,make_vacuum,make_milk,make_tin,make_fan,make_paint,make_tissue,make_banana,make_tire,make_paper,make_clock,make_soda,make_hose,make_gamepad]
def setup_camera():
 global scene,cam,pivot
 scene=bpy.context.scene;scene.render.engine=a.engine
 if a.engine=='CYCLES':
  scene.cycles.samples=a.samples;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.055;scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2;scene.cycles.use_denoising=False;scene.cycles.device='CPU'
 scene.render.threads_mode='FIXED';scene.render.threads=a.threads
 scene.render.resolution_x=scene.render.resolution_y=round(a.size*1.5);scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
 scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
 scene.world.use_nodes=True;bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.4,.42,.4,1);bg.inputs['Strength'].default_value=.48
 data=bpy.data.cameras.new('V26 gameplay perspective');cam=bpy.data.objects.new('V26 gameplay perspective',data);scene.collection.objects.link(cam);scene.camera=cam;data.type='PERSP';data.lens=72;data.sensor_width=36
 target=Vector((0,0,1.32));direction=Vector((0,-8,3.99)).normalized();cam.location=target+direction*7.1;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 def light(n,loc,power,size):
  d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1.2))-o.location).to_track_quat('-Z','Y').to_euler()
 light('Key soft top left',(-3.6,-4.2,6.2),480,3.4);light('Fill soft front right',(4,-3,3),145,4);light('Rim soft top rear',(1.2,4.2,5.2),225,3.5)
 from bpy_extras.object_utils import world_to_camera_view
 bpy.context.view_layer.update();pt=world_to_camera_view(scene,cam,Vector((0,0,0)));pivot=[round(pt.x*a.size,2),round((1-pt.y)*a.size,2)]
def visible(o,state):
 o.hide_render=not state
 for c in o.children_recursive:c.hide_render=not state
def pose(i,row,f,baselines):
 for name,(loc,rot,scale,hide) in baselines.items():
  o=bpy.data.objects.get(name);o.location=loc;o.rotation_euler=rot;o.scale=scale;o.hide_render=hide
 phase=f*pi/4;direction={'front':0,'left':-.48,'right':.48}.get(row,0)
 root.rotation_euler.z=direction
 if row in ('idle','front','left','right'):
  speed=1 if row!='idle' else .16
  bounce=.045*(1-cos(2*phase))*speed
  if i in (1,2,6):bounce*=1.6
  body.location.z+=bounce
  body.rotation_euler.y=.05*sin(phase)*speed
  if i==2:body.rotation_euler.x=.15*sin(phase)*speed
  if i==4:body.rotation_euler.y=.12*sin(phase)*speed
  if i==5:body.rotation_euler.z=.06*cos(phase)*speed
  if i==6:body.rotation_euler.z=.14*sin(phase)*speed
  if i==7:body.rotation_euler.y=.10*sin(phase)*speed
  if i==8:body.location.z+=.055*max(0,sin(phase))*speed;gimmick.rotation_euler.x=.055*cos(phase)*speed
  if i==9:
   body.rotation_euler.z=.13*sin(phase)*speed
   for o in gimmick.children:
    if 'ROTATING' in o.name:o.rotation_euler.y=phase
  if i==10:gimmick.rotation_euler.y=.09*sin(phase)*speed
  if i==11:body.location.z+=.07*max(0,sin(phase*2))*speed;gimmick.rotation_euler.y=.07*sin(phase)
  if i==12:body.rotation_euler.y=.17*sin(phase)*speed;body.rotation_euler.z=.09*sin(phase)*speed
  if i==13:
   for o in gimmick.children:
    if 'tire wheel' in o.name:o.rotation_euler.y=.20*sin(phase)
  if i==14:body.rotation_euler.y=.08*sin(phase)*speed;gimmick.rotation_euler.x=.08*cos(phase)
  if i==15:gimmick.rotation_euler.y=.09*sin(phase*2)
  if i==16:gimmick.rotation_euler.y=.10*sin(phase)
  if i==17:body.rotation_euler.y=.085*sin(phase)*speed;gimmick.rotation_euler.x=.09*cos(phase)
  if i==18:body.rotation_euler.y=.09*sin(phase*2)*speed
  for j,(arm,leg) in enumerate(limbs):
   t=phase+j*pi;arm.rotation_euler.x=.12*sin(t)*speed
   leg.location.y=-.095*sin(t)*speed;leg.location.z+=max(0,.10*sin(t))*speed;leg.rotation_euler.x=.22*sin(t)*speed
  if i==1:
   for part in gimmick.children:
    if part.type=='EMPTY':part.location.z+=.035*sin(phase)
  if i==4:gimmick.rotation_euler.y=.035*sin(phase)
 elif row=='attack':
  # Anticipation / active / return. Each family uses its actual rigid gimmick.
  u=[0,.12,.42,1,.90,.58,.18,0][f]
  prep=[0,.70,1,.15,0,0,0,0][f]
  if i==1:
   body.location.z+=.12*u;body.rotation_euler.x=-.12*prep
   for part in gimmick.children:
    if part.type=='EMPTY':part.location.z+=u*.18;part.rotation_euler.y=u*(-.18 if part.location.x<0 else .18)
  elif i==2:
   body.rotation_euler.x=.21*u-.11*prep;body.rotation_euler.y=.08*sin(pi*f/7);body.location.y=-.06*u;body.location.z+=.13*u
   for j,(arm,leg) in enumerate(limbs):leg.rotation_euler.x=(.47 if j else -.42)*u;leg.location.y+=(-.10 if j else .10)*u;arm.rotation_euler.x=.29*u
  elif i==3:
   body.rotation_euler.x=.27*u-.10*prep;body.location.y=-.18*u
   for part in gimmick.children:
    if 'Colored terminal' in part.name:part.location.z+=.10*prep
  elif i==4:
   gimmick.rotation_euler.x=-.22*prep+.12*u;gimmick.scale=(1+.16*u,1+.16*u,1)
   body.rotation_euler.x=.18*u;body.location.y=-.10*u
  elif i==5:
   body.rotation_euler.y=.15*sin(f*pi/2);gimmick.rotation_euler.y=.08*cos(f*pi/2)
   for part in gimmick.children:
    if 'Preset' in part.name:part.location.y+=.035*u
  elif i==6:
   body.rotation_euler.x=.13*prep-.10*u;body.location.y=-.13*u
   for part in gimmick.children:
    if part.type=='EMPTY':part.rotation_euler.x=-.58*u
  elif i==7:
   body.rotation_euler.y=.18*u-.10*prep;gimmick.rotation_euler.y=.11*u
  elif i==8:
   body.location.z+=.17*u;body.rotation_euler.x=.13*u
   for o in gimmick.children:
    if 'lid hinge' in o.name:o.rotation_euler.x+=.45*u
  elif i==9:
   body.rotation_euler.z=.20*(-prep+u)
   for o in gimmick.children:
    if 'ROTATING' in o.name:o.rotation_euler.y=f*pi*.65
  elif i==10:
   body.rotation_euler.y=.32*u-.10*prep;gimmick.rotation_euler.y=-.20*u
  elif i==11:
   gimmick.location.z=.27*u;gimmick.rotation_euler.y=.23*sin(f*pi/4)
  elif i==12:
   body.rotation_euler.y=.17*u;body.rotation_euler.x=.13*u;body.location.y=-.09*u
   for o in gimmick.children:
    if 'Peel petal' in o.name:o.rotation_euler.y=.12*u*(1 if '1' in o.name else -1)
  elif i==13:
   body.rotation_euler.y=.16*u;body.location.y=-.22*u
   for o in gimmick.children:
    if 'tire wheel' in o.name:o.rotation_euler.y=2*pi*f/8
  elif i==14:
   body.rotation_euler.x=.24*u-.12*prep;gimmick.rotation_euler.x=.35*u
  elif i==15:gimmick.rotation_euler.y=.25*sin(f*pi/2);body.rotation_euler.x=.25*u
  elif i==16:
   gimmick.location.z=.13*u;gimmick.rotation_euler.y=.22*u;body.rotation_euler.y=-.12*prep+.18*u
  elif i==17:
   gimmick.rotation_euler.z=-.24*prep+.45*u;body.rotation_euler.y=.11*u
  elif i==18:
   body.rotation_euler.y=.23*sin(f*pi/3)*u;body.location.y=-.13*u
   for j,o in enumerate(gimmick.children):
    if 'button' in o.name.lower():o.location.y+=.035*u*(1 if j%2==f%2 else 0)
  for j,(arm,leg) in enumerate(limbs):arm.rotation_euler.x=-.34*prep+.36*u;leg.location.z+=.09*u
 elif row=='hit':
  u=[.35,1,.67,.47,.27,.14,.05,0][f];body.rotation_euler.x=-.27*u;body.rotation_euler.y=.13*u;body.location.z+=.095*u;gimmick.rotation_euler.x=-.22*u
  for j,(arm,leg) in enumerate(limbs):arm.rotation_euler.y=(-.38 if j else .38)*u;arm.rotation_euler.x=-.45*u;leg.location.z+=.075*u
  for o in face_normal:visible(o,f>=6)
  for o in face_hit:visible(o,f<6)
 elif row in ('death','critical'):
  for o in face_normal:visible(o,False)
  for o in face_hit:visible(o,True)
  power=1.2 if row=='critical' else 1
  u=[0,.16,.36,.52,.70,.85,.98,1.12][f]
  body.rotation_euler.x=-.18*min(u*3,1);body.location.z+=(-.09*min(u*3,1) if i==2 else 0 if i==4 else .08)
  # Separate solid housings, animated attachments, and limb groups. Mesh fragments
  # are actual colored parts, not cloned pixels or a rectangle wipe.
  for j,o in enumerate(list(body.children)):
   if o==face or o in [arm for arm,leg in limbs] or o==gimmick:continue
   if o.type not in ('MESH','CURVE','EMPTY'):continue
   theta=j*2.39996;speed=.26+.11*(j%3)
   o.location.x+=cos(theta)*u*speed*power;o.location.y+=sin(theta)*u*.32*power;o.location.z+=sin(pi*min(u,1))* .32+(u*.03)
   o.rotation_euler.x+=u*(.6 if j%2 else -.6);o.rotation_euler.y+=u*cos(theta)*.9
   if f>=7:o.hide_render=True
  face.location.z+=.28*u;face.location.y-=.18*u;face.rotation_euler.y=.25*u;gimmick.location.z+=(-.28 if i==4 else .38)*u;gimmick.rotation_euler.x=(-.28 if i==4 else -.72)*u
  for j,(arm,leg) in enumerate(limbs):
   sign=1 if j else -1;arm.location.x+=sign*(.24 if i in [3,5,6,13,18] else .42)*u;arm.location.z+=.24*sin(pi*u);arm.rotation_euler.y+=sign*1.2*u;leg.location.x+=sign*(.28 if i in [3,5,6,13,18] else .46)*u;leg.location.z+=.13*sin(pi*u);leg.rotation_euler.x+=.85*u
  # The housing breaks into a ring of 8 separately modelled colored shell
  # shards. Keep signature appendages, feet and the exposed expression
  # until the breakup; suppress the full-size plates after the impact.
  if f>=3:
   for o in body.children:
    if o!=gimmick and o not in [arm for arm,leg in limbs]:visible(o,False)
   for j,o in enumerate(frag):
    o.hide_render=False;theta=j*2.39996+.25*sin(j*3.1)
    radius=(.24+(.46+.12*(j%3))*u)*power
    o.location=(radius*cos(theta),-.10+.20*cos(2*theta),.89+radius*sin(theta)*.78+sin(pi*min(u,1))*.22)
    o.rotation_euler=(u*(.5+j*.13),u*(1.1 if j%2 else -.95),theta+u*.7)
    if f>=6:o.scale=(.65,.65,.65)
   if f>=5:visible(gimmick,False)
  if f<3:
   for o in frag:o.hide_render=True
  if f>=7:
   for child in root.children_recursive:child.hide_render=True
 bpy.context.view_layer.update()
def render(file):
 if NPR_PLAN is not None and Path(file).name not in NPR_PLAN.get(Path(file).parent.name[:3],[]):return
 if not a.force and os.path.exists(file) and os.path.getsize(file)>500:return
 scene.render.filepath=file+'.partial.png';bpy.ops.render.render(write_still=True)
 import subprocess
 subprocess.run(['python','-c','from PIL import Image;import sys;im=Image.open(sys.argv[1]).convert("RGBA");im.resize((int(sys.argv[3]),int(sys.argv[3])),Image.Resampling.LANCZOS).save(sys.argv[2])',file+'.partial.png',file,str(a.size)],check=True)
 os.remove(file+'.partial.png')
def build_shards(i):
 # Model-specific material pairs; irregular solid shell pieces.
 palette=[('C84B3E','CBC5B7'),('305BB6','EAD7B1'),('EAB92D','362F2D'),('369F98','F5B538'),('8C508F','F2D3A3'),('68B393','E88235'),('6BAEDC','FFF0D2'),('DC742A','B9B1A6'),('66AFA7','D74A3C'),('9258A7','F1C434'),('F3DFBF','E98FA7'),('F3C92A','EED6A1'),('332E2C','524940'),('BF9760','B95B42'),('CE5347','F0B932'),('EDD7AF','D94E3C'),('43AFA8','E5AE34'),('9D78B9','E8D2AA')]
 for j in range(8):
  points=[(-.18,-.14,-.12),(.13,-.15,-.17),(.20,-.1,.06),(-.11,-.13,.18),(-.12,.11,-.13),(.16,.15,-.09),(.12,.10,.14),(-.18,.09,.10)]
  o=mesh_poly('Explosive shell fragment %02d'%j,points,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],color(palette[i-1][j%2]),root,.018)
  o.hide_render=True;frag.append(o)
def main():
 for i in [int(v) for v in a.ids.split(',')]:
  reset();BUILD[i-1]();build_shards(i);setup_camera()
  baseline={o.name:(o.location.copy(),o.rotation_euler.copy(),o.scale.copy(),o.hide_render) for o in root.children_recursive};baseline[root.name]=(root.location.copy(),root.rotation_euler.copy(),root.scale.copy(),root.hide_render)
  dest=os.path.join(OUT,'E%02d-%s'%(i,NAMES[i-1]));os.makedirs(dest,exist_ok=True)
  if a.blend:
   pose(i,'idle',0,baseline);bpy.ops.wm.save_as_mainfile(filepath=os.path.join(dest,'model.blend'))
  rows=['idle','front','left','right','attack','hit','death','critical']
  frames=([(r,f) for r,f in [('idle',0),('right',2),('attack',3),('hit',1),('death',4)] if not a.rows or r in a.rows.split(',')] if a.preview else [(r,f) for r in rows for f in range(8) if not a.rows or r in a.rows.split(',')])
  for row,f in frames:
   pose(i,row,f,baseline);render(os.path.join(dest,'%s-%02d.png'%(row,f)))
  with open(os.path.join(dest,'meta.json'),'w') as out:json.dump({'id':'E%02d'%i,'name':NAMES[i-1],'cell':a.size,'pivot':pivot,'rows':rows[:7],'critical':'separate','source':'editable Blender parametric geometry','camera':'V26-derived front perspective, elevation 26.5°, 72mm','angle_left_right':[ -27.5,27.5],'no_ground_shadow':True,'preview':a.preview},out,indent=2)
if __name__=='__main__':main()
