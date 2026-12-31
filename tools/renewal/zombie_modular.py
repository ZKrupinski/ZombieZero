"""ZombieZero renewal v2.0 — editable modular Blender pilot.
Prototype only. Canonical approved visual reference: docs/36-zombie-renewal-design-v2.
Run: blender -b --factory-startup -t 4 --python zombie_modular.py -- --out ./renders
"""
import bpy, math, os, sys, argparse, json, shutil
from mathutils import Vector
from math import sin,cos,pi
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from illustrative_material import npr,ENABLED as NPR_ENABLED

a=argparse.ArgumentParser();a.add_argument('--out',default='renders');a.add_argument('--size',type=int,default=256);a.add_argument('--mode',default='preview',choices=['preview','walk','brain','all','check','proof','layers','quality','catalog','death','deathcatalog','hitcatalog','braincatalog']);a.add_argument('--face',type=int,default=4);a.add_argument('--hair',type=int,default=1);a.add_argument('--outfit',type=int,default=1);a.add_argument('--skin',type=int,default=1);a.add_argument('--samples',type=int,default=48);a.add_argument('--death-wide',action='store_true');a.add_argument('--motion-reference',action='store_true');a.add_argument('--death-part',choices=['head','face','hair','body','brain'],default='body');a.add_argument('--catalog-part',choices=['all','static','face','hair','head','body'],default='all');a.add_argument('--start',type=int,default=1);a.add_argument('--end',type=int,default=36);a.add_argument('--ids',default='');a.add_argument('--polish',action='store_true');a.add_argument('--dirs',default='front,left,right');a.add_argument('--resume',action='store_true');args=a.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
OUT=os.path.abspath(args.out);os.makedirs(OUT,exist_ok=True)
NPR_FRAME_PLAN=set(json.load(open(os.environ['ZZ_NPR_FRAME_PLAN']))) if NPR_ENABLED and os.environ.get('ZZ_NPR_FRAME_PLAN') else None
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
 if c.name!='Collection': bpy.data.collections.remove(c)
ROOT=bpy.context.scene.collection

def collection(name):
 c=bpy.data.collections.new(name);ROOT.children.link(c);return c
SC={n:collection(n) for n in ['SKIN_HEAD','FACE','HAIR','BRAIN','TORSO','LEGS','ARMS','RIG','LIGHT_CAMERA']}

def put(obj,group):
 for c in list(obj.users_collection): c.objects.unlink(obj)
 SC[group].objects.link(obj);return obj

def srgb(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
M={}
def material(name,h,rough=.67):
 if name in M:return M[name]
 rgb=tuple(int(h.lstrip('#')[i:i+2],16)/255 for i in (0,2,4))
 m=bpy.data.materials.new(name);m.diffuse_color=tuple(srgb(v) for v in rgb)+(1,);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=m.diffuse_color;bs.inputs['Roughness'].default_value=rough;bs.inputs['Emission Color'].default_value=m.diffuse_color;bs.inputs['Emission Strength'].default_value=.045;bs.inputs['Specular IOR Level'].default_value=.23
 # Short-range contact shadow plus a mild concavity tint, baked into PNG only.
 # No darkening pass on the whole sprite; preserve the original palette on open planes.
 nodes=m.node_tree.nodes;links=m.node_tree.links
 base_tint=nodes.new('ShaderNodeRGB');base_tint.name='Base tint';base_tint.outputs[0].default_value=m.diffuse_color
 ao=nodes.new('ShaderNodeAmbientOcclusion');ao.name='Subtle short-range contact AO';ao.inputs['Distance'].default_value=.14;ao.samples=8
 ao_weight=nodes.new('ShaderNodeMath');ao_weight.operation='MULTIPLY_ADD';ao_weight.inputs[1].default_value=.24;ao_weight.inputs[2].default_value=.76
 links.new(ao.outputs['AO'],ao_weight.inputs[0])
 geo=nodes.new('ShaderNodeNewGeometry');curv=nodes.new('ShaderNodeValToRGB');curv.name='Mild concavity and curvature shading'
 ramp=curv.color_ramp;ramp.interpolation='EASE';ramp.elements[0].position=.42;ramp.elements[0].color=(.88,.88,.88,1);ramp.elements[1].position=.59;ramp.elements[1].color=(1,1,1,1);ramp.elements.new(.50).color=(.992,.992,.992,1)
 links.new(geo.outputs['Pointiness'],curv.inputs[0])
 mul=nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1;links.new(base_tint.outputs[0],mul.inputs[1]);links.new(ao_weight.outputs[0],mul.inputs[2])
 shaded=nodes.new('ShaderNodeMixRGB');shaded.blend_type='MULTIPLY';shaded.inputs[0].default_value=1;links.new(mul.outputs[0],shaded.inputs[1]);links.new(curv.outputs[0],shaded.inputs[2]);links.new(shaded.outputs[0],bs.inputs['Base Color'])
 npr(m,m.diffuse_color[:3],rough)
 M[name]=m;return m
skin=material('P01 | grass green','68B745'); hair=material('H01 | dark warm charcoal','28221F'); ivory=material('Eye ivory','FFF9E8'); pupil=material('Pupil vermilion','D62B43'); nose=material('Nose red','E74A4B'); nostril=material('Nostril red shade','8C2028'); mouth=material('Mouth deep charcoal','211D17'); teeth=material('Small ivory fangs','FFF0D5'); red=material('C01 tomato red','C94339'); shorts=material('C01 charcoal','353333'); brain=material('BRAIN candy pink','F786AF'); brainline=material('Brain fold pink','D85E8E');
PALETTE=['68B745','A7C443','6B8F3D','A5D39B','6CAE92','5B7D39','779C99','A99DB0'];SKIN_MATS=[material('P%02d'% (i+1),h) for i,h in enumerate(PALETTE)]

def empty(name,loc=(0,0,0),parent=None,group='RIG'):
 o=bpy.data.objects.new(name,None);SC[group].objects.link(o);o.location=loc
 if parent:o.parent=parent
 return o
root=empty('ROOT | feet origin');body=empty('BODY | bob',(0,0,0),root);head=empty('HEAD | socket',(0,0,1.15),body);head.scale=(1.08,1.03,1.12);cap=empty('HAIR | independently movable',(0,0,1.07),head);core=empty('BRAIN | center recess',(0,0,1.055),head);face=empty('FACE | front plane',(0,0,0),head)
upper=empty('TORSO | garment',(0,0,0),body)
armL=empty('ARM_L | shoulder',(-.52,-.12,.95),body);armR=empty('ARM_R | shoulder',(.52,-.12,.95),body)
legL=empty('LEG_L | hip',(-.23,0,.45),root);legR=empty('LEG_R | hip',(.23,0,.45),root)

def set_parent(o,p):
 if p:o.parent=p

def soft_cube_mesh(name,dims,radius,puff):
 # A sculpted cube: retain six broad readable planes and an angular silhouette.
 # Only the narrow edge band is rounded. A very shallow per-face crown lets
 # normals create a gentle gradient, rather than a flat solid RGB panel.
 h=[float(d)/2 for d in dims];r=min(radius,min(h)*.36)
 samples=(-1,-.96,-.88,-.72,-.43,0,.43,.72,.88,.96,1)
 verts=[];faces=[];known={}
 def vertex(p):
  key=tuple(round(a,7) for a in p)
  if key not in known:known[key]=len(verts);verts.append(tuple(p))
  return known[key]
 for axis in range(3):
  u,v=[k for k in range(3) if k!=axis]
  for side in (-1,1):
   grid=[]
   for a in samples:
    row=[]
    for b in samples:
     p=[0.,0.,0.];p[axis]=side*h[axis];p[u]=a*h[u];p[v]=b*h[v]
     q=[max(-(h[k]-r),min(h[k]-r,p[k])) for k in range(3)]
     delta=Vector([p[k]-q[k] for k in range(3)]).normalized()*r
     for k in range(3):p[k]=q[k]+delta[k]
     # Crown is zero at the shared face perimeter and only about 1–2% deep.
     p[axis]+=side*puff*(1-a*a)*(1-b*b)
     row.append(vertex(p))
    grid.append(row)
   for j in range(len(samples)-1):
    for k in range(len(samples)-1):
     ids=[grid[j][k],grid[j+1][k],grid[j+1][k+1],grid[j][k+1]]
     p0,p1,p2=[Vector(verts[i]) for i in ids[:3]]
     if (p1-p0).cross(p2-p0)[axis]*side<0:ids.reverse()
     faces.append(ids)
 mesh=bpy.data.meshes.new(name+' | soft plane mesh');mesh.from_pydata(verts,[],faces);mesh.update()
 for f in mesh.polygons:f.use_smooth=True
 return mesh

def cube(name,loc,dims,mat,group,parent=None,bevel=.025,rot=None):
 # Sculpt only the large shape blocks, never tiny decals, eyebrows, mouth or
 # pupils. No changes to joints, skin masks, collider geometry or palette.
 main_head=name.startswith('HEAD | cube skin')
 soft=main_head or (group in {'SKIN_HEAD','HAIR','TORSO','LEGS','ARMS','BRAIN'} and min(dims)>=.17 and bevel>=.02)
 if soft:
  r=.094 if main_head else bevel*1.30
  puff=.021 if main_head else min(.012,min(dims)*.023)
  if name.startswith(('SKIN | rectangular hand','SKIN | foot')):puff=min(puff,.003)
  mesh=soft_cube_mesh(name,dims,r,puff);o=bpy.data.objects.new(name,mesh);SC[group].objects.link(o);o.location=loc
 else:
  bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  if bevel:
   mod=o.modifiers.new('small crisp bevel','BEVEL');mod.width=bevel;mod.segments=3;mod.limit_method='ANGLE';mod.harden_normals=True
   n=o.modifiers.new('weighted planar normals','WEIGHTED_NORMAL');n.keep_sharp=True;n.weight=50
  put(o,group)
 if rot:o.rotation_euler=rot
 o.data.materials.append(mat);set_parent(o,parent);return o

def polygon(name,pts,y,d,mat,group,parent=None,bevel=.008):
 # Front surface faces -Y; shape expressed in the x/z plane.
 verts=[(x,y,z) for x,z in pts]+[(x,y+d,z) for x,z in pts];n=len(pts)
 faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);SC[group].objects.link(o);mesh.materials.append(mat)
 if bevel:
  mod=o.modifiers.new('edge softness','BEVEL');mod.width=bevel;mod.segments=2
  o.modifiers.new('planar shading','WEIGHTED_NORMAL')
 set_parent(o,parent);return o

def arc_stroke(name,points,width,y,mat,group,parent=None):
 # Round-ended planar strips, no external outlines; points specify expressive glyph.
 # A tiny bevel on true polygon strips is stable at sprite scales.
 if len(points)<2:return
 for i in range(len(points)-1):
  x0,z0=points[i];x1,z1=points[i+1];dx=x1-x0;dz=z1-z0;length=math.hypot(dx,dz)
  if length<1e-4:continue
  nx=-dz/length*width/2;nz=dx/length*width/2
  polygon(name+str(i),[(x0+nx,z0+nz),(x1+nx,z1+nz),(x1-nx,z1-nz),(x0-nx,z0-nz)],y,.012,mat,group,parent,.004)

def surf_rect(name,x,z,w,h,y,mat,group='FACE',parent=face,bev=.035,rot=0):
 return cube(name,(x,y,z),(w,.049,h),mat,group,parent,bev,(0,rot,0))

# Cubic head with a tiny recessed top socket (about 15% head width). Boolean before bevel.
head_obj=cube('HEAD | cube skin',(0,0,.535),(1.45,1.28,1.07),skin,'SKIN_HEAD',head,0)
# Boolean cutter coordinates local to head. Apply while in world pose using world matrix.
cutter=cube('TEMP | center socket',(0,0,1.06),(.285,.285,.19),skin,'SKIN_HEAD',head,0)
bpy.context.view_layer.update();bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=head_obj;head_obj.select_set(True);m=head_obj.modifiers.new('center recess','BOOLEAN');m.operation='DIFFERENCE';m.object=cutter;bpy.ops.object.modifier_apply(modifier=m.name);bpy.data.objects.remove(cutter,do_unlink=True)
m=head_obj.modifiers.new('subtle socket lip bevel','BEVEL');m.width=.009;m.segments=3;m.limit_method='ANGLE';m.angle_limit=.85
for x,side in [(-.805,'L'),(.805,'R')]:cube('EAR_'+side,(x,-.005,.60),(.29,.42,.40),skin,'SKIN_HEAD',head,.052)
# Core defaults hidden by cap geometry (also explicit render visibility toggle).
cube('BRAIN | tiny cube',(0,0,-.025),(.205,.205,.176),brain,'BRAIN',core,.022)
for x in [-.047,.047]:cube('BRAIN fold | top',(x,0,.068),(.012,.14,.008),brainline,'BRAIN',core,.003)
cube('BRAIN fold | top bridge',(0,-.026,.068),(.11,.01,.008),brainline,'BRAIN',core,.002)
# Hair H01 base slab + four studs & front notches by using thin front fringe blocks.
cube('H01 | slab',(0,0,.155),(1.49,1.32,.36),hair,'HAIR',cap,.035)
# Lower hairline teeth: three wide rectangles with tiny gaps, same haircut silhouette.
for x,w in [(-.50,.41),(0,.45),(.50,.41)]:cube('H01 | short fringe',(x,-.586,-.020),(w,.14,.12),hair,'HAIR',cap,.012)
for x in [-.43,.43]:
 for y in [-.35,.35]:cube('H01 | top square stud',(x,y,.352),(.20,.20,.095),hair,'HAIR',cap,.015)
# Base outfit. Model torso box, pelvis and separate sleeve/arm/foot groups.
cube('C01 | torso',(0,0,.81),(1.00,.67,.62),red,'TORSO',upper,.055)
cube('C01 | pelvis',(0,0,.425),(.91,.61,.20),shorts,'LEGS',root,.024)
for a0,side in [(armL,'L'),(armR,'R')]:
 cube('C01 | sleeve '+side,(0,-.11,0),(.34,.29,.36),red,'ARMS',a0,.045)
 cube('SKIN | forearm '+side,(0,-.43,0),(.29,.44,.27),skin,'ARMS',a0,.042)
 cube('SKIN | rectangular hand '+side,(0,-.69,0),(.38,.29,.34),skin,'ARMS',a0,.048)
 # Two shallow grooves imply a simple block hand, not five detailed fingers.
 for x in [-.062,.062]:cube('HAND groove '+side,(x,-.839,-.025),(.014,.008,.20),material('Skin groove','486B27'),'ARMS',a0,.003)
for l,side in [(legL,'L'),(legR,'R')]:
 cube('C01 | leg shorts '+side,(0,0,-.075),(.42,.56,.24),shorts,'LEGS',l,.022)
 cube('SKIN | foot '+side,(0,-.055,-.295),(.41,.49,.31),skin,'LEGS',l,.048)

# Face variations created on demand from rigid aligned face primitives.
def clear_group(name):
 for o in list(SC[name].objects):
  if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)

def rounded_points(x,z,w,h,r):
 pts=[]
 for cx,cz,start in [(x+w/2-r,z+h/2-r,0),(x-w/2+r,z+h/2-r,90),(x-w/2+r,z-h/2+r,180),(x+w/2-r,z-h/2+r,270)]:
  for k in range(6):
   t=math.radians(start+90*k/5);pts.append((cx+r*cos(t),cz+r*sin(t)))
 return pts

def mouth_shape(kind):
 # A04 default: gently shallow broad smile. Mapped to the same mouth envelope.
 if kind=='o': return [(math.cos(i*2*pi/32)*.104,.19+math.sin(i*2*pi/32)*.105) for i in range(32)]
 if kind=='flat':return [(-.40,.18),(.40,.18),(.40,.12),(-.40,.12)]
 if kind=='sad':return [(-.43,.115),(-.28,.18),(0,.235),(.28,.18),(.43,.115),(.41,.055),(0,.155),(-.41,.055)]
 if kind=='open':return [(-.44,.225),(-.30,.26),(.30,.26),(.44,.225),(.39,.05),(0,.012),(-.39,.05)]
 if kind=='grin':return [(-.46,.26),(-.25,.18),(0,.15),(.25,.18),(.46,.26),(.39,.07),(0,.025),(-.39,.07)]
 return [(-.45,.22),(-.27,.185),(0,.172),(.27,.185),(.45,.22),(.40,.095),(.23,.075),(0,.064),(-.23,.075),(-.40,.095)]

# shape, mouth, brow angles L/R, pupil x/y offsets. More IDs follow in the production pass.
FACE_PARAMS={
 1:('wide','smile',-.34,.34,0,0),2:('asym','flat',-.03,.31,.06,.06),3:('half','smile',0,0,.0,-.08),4:('wide','smile',-.39,.39,0,0),5:('wide','smile',.44,-.44,-.06,-.07),6:('asym','grin',-.30,.10,.075,.035),7:('wide','o',0,0,0,0),8:('half','smile',0,0,0,0),9:('half','flat',0,0,0,-.05),10:('squint','grin',-.35,.35,0,0),11:('wide','sad',-.35,.35,0,.0),12:('wide','smile',.40,-.40,0,-.005),13:('laugh','open',.18,-.18,0,0),14:('wink','smile',0,.33,.08,.0),15:('wide','flat',.15,-.1,0,.03),16:('wide','open',.04,-.04,0,.055),17:('wide','sad',.4,-.4,0,-.10),18:('squint','sad',-.3,.3,0,0),19:('half','smile',0,.25,.07,0),20:('half','flat',0,0,-.10,.03),21:('wide','smile',.40,-.40,.09,-.02),22:('wide','grin',-.3,.3,.02,0),23:('asym','sad',0,-.3,0,0),24:('wide','sad',.3,-.3,0,0),25:('spiral','sad',.3,-.3,0,0),26:('x','o',0,0,0,0),27:('half','grin',-.5,.5,0,0),28:('half','o',0,0,0,0),29:('squint','open',-.3,.3,0,0),30:('half','open',0,0,0,-.06),31:('closed','smile',0,0,0,0),32:('wide','flat',-.4,.4,0,-.10),33:('heart','smile',.35,-.35,0,0),34:('half','sad',0,0,0,.08),35:('asym','grin',-.5,.35,.06,0),36:('asym','sad',0,-.25,0,0)}

def make_face(id):
 clear_group('FACE');kind,mk,a1,a2,px,pz=FACE_PARAMS[id]
 for j,x in enumerate([-.313,.313]):
  z=.565;w=.505 if id==4 else .535;h=.61 if id==4 else .585
  half=kind=='half' or (kind=='asym' and j==0)
  if kind!='closed':
   polygon('eye white',rounded_points(x,z if not half else z-.065,w,h if not half else .33,.211 if id==4 and not half else .165 if not half else .052),-.684,.036,ivory,'FACE',face,.009)
  # Glyph eyes (separate pieces, not skin distortion).
  k=kind
  if k=='wink' and j==1:k='wide'
  if k in ('squint','laugh','wink','closed'):
   if k=='closed':pts=[(x-.16,z-.03),(x,z-.065),(x+.16,z-.03)]
   elif k=='laugh':pts=[(x-.12,z-.02),(x-.06,z+.07),(x,z+.105),(x+.065,z+.05),(x+.12,z-.02)]
   else:pts=[(x-.10,z+.10),(x+.10,z),(x-.10,z-.10)] if j==0 else [(x+.10,z+.10),(x-.10,z),(x+.10,z-.10)]
   arc_stroke('Eye expression',pts,.048,-.704,mouth,'FACE',face)
  elif k=='spiral':
   pts=[(x-.13,z-.12),(x-.13,z+.12),(x+.13,z+.12),(x+.13,z-.10),(x-.065,z-.10),(x-.065,z+.045),(x+.055,z+.045),(x+.055,z-.025),(x-.005,z-.025)];arc_stroke('spiral',pts,.034,-.704,pupil,'FACE',face)
  elif k=='x':
   arc_stroke('X',[ (x-.11,z-.11),(x+.11,z+.11)],.061,-.704,pupil,'FACE',face);arc_stroke('X',[(x-.11,z+.11),(x+.11,z-.11)],.061,-.706,pupil,'FACE',face)
  elif k=='heart':
   pts=[(x,z-.13),(x-.16,z+.035),(x-.16,z+.10),(x-.10,z+.15),(x-.04,z+.15),(x,z+.08),(x+.04,z+.15),(x+.10,z+.15),(x+.16,z+.10),(x+.16,z+.035)];polygon('heart pupil',pts,-.705,.012,pupil,'FACE',face,.006)
  else:
   dx=px
   if id==36:dx=-.105 if j==0 else .105
   surf_rect('red square pupil',x+dx,z+pz if not half else z-.065+pz,.084 if id==4 else .110,.105 if id==4 else .120,-.711,pupil,bev=.008)
  angle=a1 if j==0 else a2
  # The default mascot's bigger eyes need a slightly longer inner brow.
  # Hold the outer end steady and keep a clear gap at the nose bridge.
  bx=x+(.036 if j==0 else -.036) if id==4 else x
  bz=.879 if id==4 else .894
  surf_rect('black eyebrow',bx,bz,.51 if id==4 else .43,.127,-.690,hair,bev=.030,rot=-angle)
 # Red square pig nose with two inset-looking front patches.
 surf_rect('red nose',0,.36,.32,.175,-.739,nose,bev=.025)
 for x in [-.064,.064]:surf_rect('nostril',x,.36,.064,.064,-.775,nostril,bev=.008)
 polygon('dark mouth',mouth_shape(mk),-.674,.022,mouth,'FACE',face,.009)
 if mk not in ('o','flat'):
  for x in [-.33,.33]:
   bottom=.085 if mk in ('smile','sad') else .047
   polygon('ivory lower jaw fang',[(x-.062,bottom),(x+.062,bottom),(x,bottom+.13)],-.701,.032,teeth,'FACE',face,.008)
 if id in (15,27):
  for x in [-.24,-.08,.08,.24]:surf_rect('clenched teeth',x,.15,.145,.07,-.705,teeth,bev=.005)
 if id in (13,29,30):
  surf_rect('tongue',0,.067,.21,.09,-.707,nose,bev=.035)
 if id in (18,22,24):
  blue=material('tears','55B7F0')
  if id==18:
   for x in [-.53,.53]:surf_rect('tear',x,.35,.105,.10,-.710,blue,bev=.02)
  elif id==22:surf_rect('drool',.31,.038,.09,.14,-.71,blue,bev=.022)
  else:surf_rect('sweat',.59,.75,.10,.14,-.685,blue,bev=.03)
 if id==21:
  blush=material('cheek blush','F799B6')
  for x in [-.52,.52]:surf_rect('blush',x,.31,.115,.08,-.680,blush,bev=.015)
 if id in (8,28):
  # modular cheek bulge, same basic square contour; distinct from ear tabs.
  for x in [-.53,.53]:surf_rect('cheek block',x,.28,.19,.18,-.68,skin,bev=.03)

# Independently replaceable material and hair/outfit libraries.
HAIRS=[('28221F','base'),('92522D','sidepart'),('EDBD50','quiff'),('38302D','centerpart'),('ED7D32','spikes'),('332C2A','bowl'),('3B302C','swoop'),('824E87','bob'),('E8D9B0','swept'),('61402C','curl'),('B7854A','buns'),('245B50','mohawk')]

def make_hair(i):
 clear_group('HAIR'); he,style=HAIRS[i-1];m=material('H%02d|' % i+style,he)
 def h(loc,dims,b=.023):return cube('H%02d | '%i+style,loc,dims,m,'HAIR',cap,b)
 if style=='base':
  h((0,0,.155),(1.49,1.32,.36),.045)
  for x,w in [(-.50,.41),(0,.45),(.50,.41)]:h((x,-.586,-.020),(w,.14,.12),.012)
  for x in [-.43,.43]:
   for y in [-.35,.35]:h((x,y,.352),(.20,.20,.095),.015)
 elif style in ('sidepart','quiff','swept','swoop'):
  h((0,0,.12),(1.48,1.32,.30))
  flip=-1 if style=='sidepart' else 1
  for j in range(3):
   x=(j-1)*.43*flip;h((x,-.30,.22+.07*j),( .52,.68,.21+.07*j))
  h((-.45*flip,-.62,.01),(.49,.20,.30));h((.37*flip,.10,.38 if style=='quiff' else .28),(.60,.75,.15 if style!='quiff' else .30))
 elif style=='centerpart':
  h((0,.20,.12),(1.47,.92,.29))
  for x in [-.38,.38]:h((x,-.23,.16),(.70,.91,.34));h((x,-.62,-.015),(.61,.20,.22))
 elif style=='spikes':
  h((0,0,.075),(1.46,1.27,.20))
  for j in range(3):
   for k in range(3):h(((j-1)*.43,(k-1)*.35,.22+(.05*((j+k)%3))),(.40,.33,.25+.10*((j+k)%3)))
 elif style=='bowl':
  h((0,0,.115),(1.48,1.315,.34),.04)
  for j in range(5):h(((j-2)*.275,-.60,-.02),(.265,.17,.26),.012)
 elif style=='bob':
  h((0,0,.16),(1.50,1.32,.42));h((0,.02,.43),(1.05,.9,.13));
  for j in range(4):h(((j-1.5)*.33,-.60,.015),(.31,.17,.22))
  for x in [-.67,.67]:h((x,.08,-.16),(.23,.96,.45))
 elif style=='curl':
  h((0,0,.10),(1.45,1.28,.26))
  for j in range(3):
   for k in range(3):h(((j-1)*.43,(k-1)*.36,.23+.05*((j+k)%2)),(.44,.42,.32+.08*((j+k)%2)),.06)
 elif style=='buns':
  h((0,0,.12),(1.47,1.30,.29));
  for j in range(4):h(((j-1.5)*.33,-.59,-.02),(.32,.18,.22))
  for x in [-.68,.68]:
   h((x,.10,.38),(.42,.49,.42));cube('H11 | hair tie',(x,.11,.22),(.44,.23,.10),material('H11 tie','C8484D'),'HAIR',cap,.015)
 elif style=='mohawk':
  h((0,0,.07),(1.45,1.3,.25))
  for j in range(5):h(((j-2)*.27,0,.19+.105*(2-abs(j-2))),(.27,1.04,.21+.18*(2-abs(j-2))),.018)

# The palette changes only shared skin material and groove tint; never RGB-shift the full frame.
def set_skin(i):
 rgb=tuple(int(PALETTE[i-1][j:j+2],16)/255 for j in (0,2,4));rgba=tuple(srgb(v) for v in rgb)+(1,)
 skin.diffuse_color=rgba
 if NPR_ENABLED:npr(skin,rgba[:3])
 else:
  n=skin.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=rgba;n.inputs['Emission Color'].default_value=rgba;skin.node_tree.nodes['Base tint'].outputs[0].default_value=rgba
 g=M.get('Skin groove');gv=tuple(srgb(v*.57) for v in rgb)+(1,)
 if g:
  g.diffuse_color=gv
  if NPR_ENABLED:npr(g,gv[:3])
  else:
   gn=g.node_tree.nodes.get('Principled BSDF');gn.inputs['Base Color'].default_value=gv;gn.inputs['Emission Color'].default_value=gv;g.node_tree.nodes['Base tint'].outputs[0].default_value=gv

# C01–C36 modular garment data: primary, secondary, trim, recognizable cut.
# These are model approximations of the approved concept drawings; each style needs visual approval.
OUTFITS=[
('C94339','353333','C94339','tee'),('D83D36','F3CE59','353333','stripe'),('29867D','1F625D','E5DCC2','hoodie'),('AA3237','E5D9BA','F3E7D4','jacket'),('293235','F0E7D7','F0E7D7','sportstripe'),('254A67','F9CF3E','B6C7C5','vest'),('233951','F4E8D5','C73E41','sailor'),('775299','9A77C0','F9D88A','stars'),('E9DFCE','353333','272329','chef'),('EC852C','C56B28','E9D9BD','rain'),('E9D9B7','4A91C0','E4BC67','overalls'),('282D32','555A61','E8E5D6','street'),
('D68CA0','EDE3D8','353333','cardigan'),('3D7DAD','DFC18E','E8D8BD','denim'),('222327','F0E8D9','B8313B','tux'),('278E91','71539C','B9D9DE','tracksuit'),('D8CBAA','283849','C9B996','knit'),('657F42','695035','C3B48F','ranger'),('437EA8','E8E3D4','EAE5D8','nurse'),('354F78','E88845','EAAB4D','mechanic'),('EC8B2C','F7DA44','F6DD56','reflect'),('B94336','2D333C','FFCF42','firecoat'),('A771BD','74B8A8','F6D27A','painter'),('97C8D0','74533B','DCC4AA','apron'),
('C73F36','25282B','F3DDB6','festival'),('7651A2','441E77','E9C450','wizard'),('A3A4A2','3B557D','D9D3BF','armor'),('E7E0D4','306D9D','EB8635','space'),('E6C649','302F2A','D6A62C','bee'),('347653','E0CE80','F4CC66','dino'),('333437','E7D9BD','BD463A','pirate'),('D76D9F','F8D9CF','E58A9E','candy'),('6C449D','E2B743','F7DB87','arcade'),('38A9AD','D3B58B','E58B79','beach'),('C14C40','E5D5B5','E9DBBF','winter'),('345A83','EDE1C6','C54A43','hanbok')]

def make_outfit(i):
 # Delete ONLY apparel meshes, not the fixed skin or rig anchors.
 for o in list(bpy.data.objects):
  if o.type=='MESH' and o.name.startswith(('C01 |','OUTFIT |')):bpy.data.objects.remove(o,do_unlink=True)
 pri,sec,tri,style=OUTFITS[i-1];primary=material('C%02d main'%i,pri);secondary=material('C%02d secondary'%i,sec);trim=material('C%02d trim'%i,tri)
 pants=secondary if style in ['sportstripe','tracksuit','mechanic','reflect','firecoat','overalls','beach','denim','ranger','nurse','space','stars'] else shorts
 if i in (5,13,15):pants=shorts
 if i in (6,7,8,20,21,28,30):pants=primary
 if i in (23,27):pants=secondary
 def b(name,loc,dims,mat,group='TORSO',parent=upper,bev=.016):return cube('OUTFIT | '+name,loc,dims,mat,group,parent,bev)
 b('torso',(0,0,.81),(1.00,.67,.62),primary,bev=.052);b('pelvis',(0,0,.425),(.91,.61,.20),pants,'LEGS',root,.024)
 for arm in [armL,armR]:b('sleeve',(0,-.11,0),(.34,.29,.36),trim if i in (4,18) else primary,'ARMS',arm,.045)
 for l in [legL,legR]:b('leg',(0,0,-.075),(.42,.56,.24),pants,'LEGS',l,.022)
 # Details are sculpted low-profile panels on the uniform base torso; garment colors do not touch skin.
 def panel(name,x,z,w,h,mat,depth=.029):return b(name,(x,-.348-depth/2,z),(w,depth,h),mat,bev=.008)
 if style in ('stripe','bee'):
  for z in [.62,.88,1.04]:panel('wide stripe',0,z,.92,.10,secondary)
 if style=='sportstripe':
  for x in [-.32,0,.32]:panel('vert stripe',x,.79,.14,.51,secondary)
 if style in ('hoodie','rain','street','tracksuit','arcade'):
  panel('zipper',0,.81,.035,.51,trim)
  for x in [-.08,.08]:panel('draw cord',x,.99,.026,.18,trim)
  for x in [-.24,.24]:panel('pocket',x,.65,.27,.15,secondary)
 if style in ['jacket','cardigan','denim','tux','festival','pirate','winter','hanbok']:
  if i not in (35,36):panel('shirt or opening',0,.84,.30,.54,secondary)
  for x in [-.27,.27]:panel('lapel',x,1.02,.22,.15,trim);panel('pocket',x,.63,.20,.11,secondary)
  for z in [.81,.69]:panel('button',.17,z,.047,.047,trim)
  if style in ['tux','hanbok','pirate','festival']:panel('bow or belt',0,.96,.22,.07,trim)
 if style in ['vest','ranger','mechanic','reflect','firecoat','armor','space']:
  if style in ['reflect','firecoat','vest']:
   for z in [.66,.91]:panel('reflective band',0,z,.91,.09,trim)
  elif i not in (18,20,27,28):panel('central panel',0,.88,.64,.34,secondary)
  for x in [-.25,.25]:panel('pocket',x,.68,.24,.13,trim if style=='armor' else secondary)
 if style in ['overalls','apron','candy']:
  panel('bib',0,.76,.66,.44,secondary)
  for x in [-.24,.24]:panel('strap',x,1.00,.10,.27,secondary);panel('button',x,.89,.07,.07,trim)
  panel('pocket',0,.67,.37,.13,trim)
 if style=='sailor' or style=='nurse':
  panel('light collar',0,1.04,.61,.13,secondary);panel('badge',.20,.90,.11,.11,trim)
  if style=='sailor':panel('ribbon',0,.95,.16,.18,trim)
 if style=='chef':
  for x in [-.12,.12]:
   for z in [.70,.83,.96]:panel('button',x,z,.054,.054,trim)
 if style=='knit':
  for x in [-.34,-.19,0,.19,.34]:panel('rib knit',x,.80,.025,.48,trim)
 if style in ['painter','beach','wizard','arcade']:
  for j,(x,z) in enumerate([(-.26,.72),(.24,.93),(.05,.64),(-.08,1.03)]):
   if style=='wizard' and j>1:break
   panel('graphic',x,z,.105,.10,trim);panel('small crossbar',x,z,.16,.043,trim)
 if style=='dino':
  panel('belly',0,.79,.56,.48,secondary)
  for z in [.66,.80,.94]:panel('belly stripe',0,z,.52,.022,trim)
  for z in [.68,.92]:b('back spike',(0,.40,z),(.24,.14,.20),trim,bev=.022)
 # Art-specific details for unrendered C10–C36, traced to the approved outfit sheets.
 # All remain inside the common torso envelope and are rendered as independent garment details.
 def graphic(name,pts,mat):return polygon('OUTFIT | '+name,pts,-.385,.018,mat,'TORSO',upper,.005)
 def star(x,z,r,mat):
  pts=[(x+(r if j%2==0 else r*.42)*cos(pi/2+j*pi/5),z+(r if j%2==0 else r*.42)*sin(pi/2+j*pi/5)) for j in range(10)];graphic('star',pts,mat)
 if i==4:
  panel('varsity lower hem',0,.56,.95,.055,trim)
 if i==5:
  for leg in [legL,legR]:b('white uniform leg stripe',(0,-.285,-.10),(.055,.032,.19),trim,'LEGS',leg,.004)
 if i==6:
  panel('visibility vest',0,.81,.86,.47,secondary);panel('silver safety strip',0,.74,.88,.085,trim)
  for leg in [legL,legR]:b('cargo pocket',(0,-.30,-.07),(.22,.055,.12),primary,'LEGS',leg,.012)
 if i==7:
  graphic('sailor collar left',[(-.42,1.08),(-.18,1.09),(0,.92),(-.04,.87)],secondary);graphic('sailor collar right',[(.42,1.08),(.18,1.09),(0,.92),(.04,.87)],secondary)
  graphic('red necktie',[(-.075,.94),(.075,.94),(.04,.84),(.12,.73),(0,.78),(-.12,.73),(-.04,.84)],trim)
 if i==8:
  for x,z in [(-.24,.72),(.24,.91),(.06,.62)]:star(x,z,.076,trim)
  for leg in [legL,legR]:b('pajama gold hem',(0,-.285,-.18),(.43,.04,.027),trim,'LEGS',leg,.006)
 if i==9:
  gray=material('C09 chequer gray','817872')
  for leg in [legL,legR]:
   for j in range(4):
    for r in range(2):
     if (j+r)%2==0:b('chef check',((j-1.5)*.101,-.285,-.05-r*.09),(.096,.025,.08),gray,'LEGS',leg,.003)
 if i==12:
  graphic('lightning bolt',[(.20,.98),(.07,.81),(.18,.81),(.10,.63),(.30,.83),(.19,.83),(.31,.98)],trim)
 if i==13:
  # Pleated skirt silhouette separate from moving limbs; same common hip/foot pivots.
  b('cardigan skirt',(0,0,.435),(1.02,.66,.22),shorts,'LEGS',root,.034)
  for j in range(7):b('pleat',((j-3)*.14,-.337,.43),(.085,.025,.18),material('C13 skirt pleat','29262A'),'LEGS',root,.004)
 if i==14:
  for leg in [legL,legR]:b('denim cargo pocket',(0,-.285,-.06),(.23,.047,.12),secondary,'LEGS',leg,.012)
 if i==18:
  graphic('ranger cream collar',[(-.30,1.08),(0,.93),(.30,1.08)],trim);panel('ranger center seam',0,.79,.024,.38,secondary)
 if i==19:
  b('nurse dress hem',(0,0,.465),(1.04,.68,.23),primary,'LEGS',root,.035);b('nurse white edge',(0,0,.355),(1.045,.68,.045),secondary,'LEGS',root,.012)
 if i==20:
  graphic('mechanic orange collar',[(-.33,1.08),(0,.95),(.33,1.08),(.12,1.08),(0,1.02),(-.12,1.08)],secondary)
  for x in [-.24,.24]:panel('blue chest pocket',x,.92,.22,.15,primary)
  for leg in [legL,legR]:b('blue cargo pocket',(0,-.285,-.09),(.23,.044,.12),primary,'LEGS',leg,.009)
 if i==21:
  for leg in [legL,legR]:b('safety leg stripe',(0,0,-.145),(.43,.57,.067),trim,'LEGS',leg,.009)
 if i==10:
  # Raised rain hood/collar behind neck; no head-mounted object.
  b('rain collar',(0,.235,1.10),(.69,.20,.16),primary,bev=.035)
 if i==12:
  for x in [-.40,.40]:panel('sports shoulder tape',x,.97,.075,.23,trim)
 if i==15:
  # Red bow-tie triangle pair, white formal shirt under dark lapels.
  graphic('bow left',[(-.04,.99),(-.17,1.055),(-.17,.925)],trim);graphic('bow right',[(.04,.99),(.17,.925),(.17,1.055)],trim);panel('bow knot',0,.99,.07,.065,trim)
 if i==16:
  graphic('diagonal tracksuit color band',[(-.45,1.02),(-.10,.95),(.45,.75),(.45,.90),(-.10,1.07),(-.45,1.075)],secondary)
 if i==19:
  graphic('collar V',[(-.32,1.08),(0,.95),(.32,1.08),(.16,1.08),(0,1.01),(-.16,1.08)],secondary)
 if i==20:panel('mechanic zip',0,.84,.032,.42,trim)
 if i==23:
  paintcols=[material('C23 pink fleck','E7A1B8'),material('C23 mint fleck','76C9BE'),trim]
  for j,(x,z) in enumerate([(-.28,.68),(.25,.94),(.08,.83)]):panel('paint fleck',x,z,.105,.089,paintcols[j]);panel('paint fleck',x+.05,z+.05,.045,.04,paintcols[j])
 if i==24:panel('apron broad pocket',0,.64,.38,.16,primary)
 if i==25:
  for ix in range(6):
   for iz in range(2):
    if (ix+iz)%2==0:panel('happi checker',-.39+ix*.155,.59+iz*.10,.13,.085,trim)
  panel('festival sash',0,.72,.9,.065,trim);graphic('sash knot',[(-.10,.72),(0,.79),(.10,.72),(0,.65)],secondary)
 if i==26:
  # Crescent and five-point star, as approved wizard costume rather than random crosses.
  graphic('crescent moon',[(-.19,.96),(-.26,.87),(-.24,.78),(-.15,.72),(-.05,.73),(.02,.79),(-.08,.78),(-.15,.83),(-.16,.91),(-.10,.96)],trim);star(.22,.83,.088,trim)
 if i==27:
  # Squared silver plate edges, belt and shoulder strips; no weapons or helmets.
  panel('armor chest ridge',0,.95,.76,.055,trim);panel('armor belt',0,.66,.91,.10,secondary);panel('belt buckle',0,.66,.19,.13,trim)
  for arm in [armL,armR]:b('shoulder plate',(0,-.13,.115),(.40,.32,.16),primary,'ARMS',arm,.035)
 if i==28:
  panel('astronaut harness stripe',0,.64,.90,.075,secondary)
  for x in [-.22,.22]:panel('astronaut chest control',x,.88,.17,.15,trim if x>0 else secondary)
 if i==29:panel('bee jacket zip',0,.83,.043,.48,trim)
 if i==31:
  for x in [-.20,.20]:panel('gold vest trim',x,.82,.052,.42,trim)
  panel('pirate red sash',0,.62,.86,.08,trim);panel('sash tail',.27,.55,.12,.20,trim)
 if i==32:
  q=material('C32 candy pink','E25582');panel('candy square',0,.76,.19,.12,q);graphic('candy wrapper left',[(-.095,.76),(-.17,.83),(-.17,.69)],q);graphic('candy wrapper right',[(.095,.76),(.17,.69),(.17,.83)],q)
 if i==33:
  for x in [-.26,.26]:
   panel('arcade pixel motif',x,.71,.18,.10,trim);panel('pixel riser',x-.045,.81,.075,.09,trim)
  panel('arcade zipper',0,.83,.03,.49,trim)
 if i==34:
  for x,z in [(-.29,.74),(.26,.96),(.12,.65)]:
   panel('beach floral horizontal',x,z,.16,.065,trim);panel('beach floral vertical',x,z,.065,.16,trim);panel('flower center',x,z,.045,.045,secondary)
 if i==22:
  for leg in [legL,legR]:b('reflective leg band',(0,0,-.15),(.43,.57,.075),trim,'LEGS',leg,.009)
 if i==23:
  panel('smock lower seam',0,.58,.94,.055,primary)
 if i==26:
  panel('wizard gold hem',0,.56,.94,.075,trim)
 if i==27:
  for side,leg in [(-1,legL),(1,legR)]:b('skirt armor panel',(side*.08,-.29,-.11),(.28,.045,.19),secondary,'LEGS',leg,.012);b('skirt ivory border',(side*.08,-.317,-.19),(.29,.035,.045),trim,'LEGS',leg,.006)
 if i==28:
  for leg in [legL,legR]:b('astronaut blue leg band',(0,0,-.16),(.43,.57,.067),secondary,'LEGS',leg,.009)
 if i==32:
  b('candy dress hem',(0,0,.49),(1.03,.68,.17),primary,'LEGS',root,.035);b('candy apron lower',(0,-.35,.49),(.73,.045,.15),trim,'LEGS',root,.012)
 if i==35:
  panel('winter cream closure',0,.82,.055,.44,secondary)
  for zz in [.66,.80,.94]:panel('winter cream button',0,zz,.10,.085,secondary)
  panel('winter cream hem',0,.58,.96,.09,secondary)
  for arm in [armL,armR]:b('winter cuff trim',(0,-.23,0),(.35,.10,.35),secondary,'ARMS',arm,.018)
 if i==36:
  # Hanbok-like crossed lapel and ribbon, following the supplied silhouette.
  graphic('cross collar left',[(-.38,1.07),(-.18,1.10),(.24,.80),(.10,.73)],secondary);graphic('cross collar right',[(.38,1.07),(.18,1.10),(-.22,.86),(-.08,.79)],secondary)
  graphic('hanbok knot left',[(-.02,.83),(-.20,.89),(-.18,.76)],trim);graphic('hanbok knot right',[(.02,.83),(.20,.76),(.18,.89)],trim);panel('hanbok ribbon',.08,.72,.07,.19,trim);panel('hanbok hem',0,.58,.91,.07,secondary)
 # Sleeves: trim bands move with their arm anchors.
 if style not in ['tee','knit','painter']:
  for arm in [armL,armR]:b('sleeve cuff',(0,-.25,0),(.345,.069,.353),trim,'ARMS',arm,.012)

for val,maxval in [(args.face,36),(args.hair,12),(args.outfit,36),(args.skin,8)]:
 if not 1<=val<=maxval:raise ValueError(val)
make_face(args.face);make_hair(args.hair);make_outfit(args.outfit);set_skin(args.skin)
# Camera fixed elevation 28 degrees, front-dominant orthographic with transparent background.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=args.samples;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.020 if args.size<300 else .012;scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2;scene.cycles.use_denoising=False;scene.cycles.device='CPU'
scene.render.threads_mode='FIXED';scene.render.threads=int(os.environ.get('ZZ_RENDER_THREADS','4')) if NPR_ENABLED else 4
scene.render.resolution_x=scene.render.resolution_y=args.size;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.view_settings.view_transform='Standard';scene.view_settings.look='Medium High Contrast' if 'Medium High Contrast' in [x.name for x in scene.bl_rna.properties if False] else 'None'
scene.world.use_nodes=True; bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.40,.42,.40,1); bg.inputs['Strength'].default_value=.48
camdata=bpy.data.cameras.new('Gameplay orthographic');cam=bpy.data.objects.new('Gameplay orthographic',camdata);SC['LIGHT_CAMERA'].objects.link(cam);scene.camera=cam;camdata.type='PERSP';camdata.lens=72;camdata.sensor_width=36;camdata.ortho_scale=3.2
# Use fixed camera, rotate root for actual facings. target chosen below head midpoint to preserve feet.
def aim(o,target):
 # Match the former projected span at the target, but use a real perspective
 # camera; the elevated cube and face are closer to camera than the shoes.
 target=Vector(target)
 if o==cam:
  direction=(o.location-target).normalized()
  o.location=target+direction*(camdata.ortho_scale*camdata.lens/camdata.sensor_width)
 o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
cam.location=(0,-8,5.22);aim(cam,(0,0,1.23))
def light(name,loc,power,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);SC['LIGHT_CAMERA'].objects.link(o);o.location=loc;aim(o,(0,0,1.2))
light('Key | soft top left',(-3.6,-4.2,6.2),480,3.4);light('Fill | soft front right',(4.0,-3.0,3.0),145,4.0);light('Rim | soft top rear',(1.2,4.2,5.2),225,3.5)
# Motion rig: distinct rigid parts. Walk phase varies opposing legs and subtly swings extended arms.
def pose(frame=0,direction='front',action='walk'):
 root.rotation_euler=(0,0,{'front':0,'left':-.76,'right':.76,'concept':-.76}[direction]);phase=2*pi*frame/8
 body.location=(0,0,.022*(1-cos(2*phase))) if action=='walk' else (0,0,0)
 body.rotation_euler=(0,0,0);head.rotation_euler=(0,0,0);cap.location=(0,0,1.07);cap.rotation_euler=(0,0,0);core.location=(0,0,1.055)
 for i,(l,arm) in enumerate([(legL,armL),(legR,armR)]):
  t=phase+(pi if i else 0);l.rotation_euler=(.29*sin(t),0,0) if action=='walk' else (0,0,0)
  l.location.z=.45+(.04*max(0,sin(t)) if action=='walk' else 0)
  arm.rotation_euler=(.09*sin(t)+.02,0,0) if action=='walk' else (0,0,0)
 if action=='hurt':
  body.rotation_euler=(-.15 if frame==0 else .06,0,0)
  head.rotation_euler=(-.15 if frame==0 else .07,0,0)
  cap.location.z=1.07+(.44 if frame==0 else .15)
  cap.rotation_euler=(-.27 if frame==0 else -.08,.08 if frame==0 else 0,0)
  core.location.z=1.055+(.18 if frame==0 else .06)
 if action=='brain':
  t=[0,.14,.38,.68,.76,.56,.16,0][frame%8];cap.location.z=1.07+t;cap.rotation_euler=(-.13*sin(pi*frame/7),0,0);core.location.z=1.055+[0,0,.01,.055,.12,.075,.01,0][frame%8]
 # hide the tiny core at rest so no bleed through hair; reveal during opening.
 for o in SC['BRAIN'].objects:
  if o.type=='MESH':o.hide_render=(action not in ('brain','hurt') or (action=='brain' and frame in (0,7)))
 bpy.context.view_layer.update()

def render(path):
 if NPR_FRAME_PLAN is not None and path not in NPR_FRAME_PLAN:return
 final=os.path.join(OUT,path)
 if args.resume and os.path.isfile(final) and os.path.getsize(final)>512:return
 # Atomic rename protects checkpoints if the process is interrupted.
 tmp=final+'.partial.png';scene.render.filepath=tmp
 bpy.ops.render.render(write_still=True)
 os.replace(tmp,final)

# Save an editable pilot with neutral stance, all object collections and independent anchors.
pose(0,'concept','idle');scene.frame_set(1)
if NPR_FRAME_PLAN is None:bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'ZombieZero_Renewal_Modular_Pilot.blend'))
if args.mode=='quality':
 cam.location=(0,-8,3.48);camdata.ortho_scale=3.12;aim(cam,(0,0,1.28));pose(0,'concept','idle');render('quality_concept.png');pose(0,'front','idle');render('quality_front.png')
if args.mode=='check':
 camdata.ortho_scale=4.35;cam.location=(0,-8,5.22);aim(cam,(0,0,1.48))
 pose(0,'concept','idle');render('check_concept.png');pose(0,'front','idle');render('check_front.png')
if args.mode in ('preview','all'):
 for d in ['front','concept','left','right']:
  pose(0,d,'idle');render('preview_'+d+'.png')
 for id in [1,7,13,25,33]:
  make_face(id);pose(0,'concept','idle');render('face_A%02d.png'%id)
 make_face(args.face)
if args.mode in ('walk','all','proof'):
 for d in ['front','left','right']:
  for f in range(8):pose(f,d,'walk');render('walk_'+d+'_f%02d.png'%f)
 for f in range(2):pose(f,'front','hurt');render('hurt_f%02d.png'%f)
if args.mode in ('brain','all','proof'):
 # Brain cap is a higher excursion, use a dedicated wider camera and document the alternate anchor.
 old_scale=camdata.ortho_scale;old_location=cam.location.copy();cam.location=(0,-7,5.8);camdata.ortho_scale=4.0;aim(cam,(0,0,1.53))
 for f in range(8):pose(f,'concept','brain');render('brain_f%02d.png'%f)
 camdata.ortho_scale=old_scale;cam.location=old_location;aim(cam,(0,0,1.23))
if args.mode=='proof':
 for tag,ex,h,o,pal in [('base',4,1,1,1),('sport',32,5,5,2),('shy',21,11,13,4),('tech',25,12,28,7)]:
  make_face(ex);make_hair(h);make_outfit(o);set_skin(pal);pose(0,'concept','idle');render('combo_'+tag+'.png')
  pose(3,'front','walk');render('combo_'+tag+'_walk.png')
 make_face(args.face);make_hair(args.hair);make_outfit(args.outfit);set_skin(args.skin);pose(0,'concept','idle')
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'ZombieZero_Renewal_Modular_Pilot.blend'))

if args.mode in ('layers','catalog'):
 # Leave guard space for taller hair caps and frame bob; preserve a fixed camera and anchor.
 camdata.ortho_scale=4.35;cam.location=(0,-8,5.22);aim(cam,(0,0,1.48))
 # Proof of independently composed sprites in the actual 128x128 cell contract.
 # Only body frame animation travels through the rig; rigid head and each face/hair option is separate.
 from bpy_extras.object_utils import world_to_camera_view
 def show(groups):
  for group in ['SKIN_HEAD','FACE','HAIR','BRAIN','TORSO','LEGS','ARMS']:
   for o in SC[group].objects:
    if o.type=='MESH':o.hide_render=(group not in groups)
 def emitmat(name,white):
  m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear();e=n.new('ShaderNodeEmission');e.inputs[0].default_value=(white,white,white,1);e.inputs[1].default_value=1;out=n.new('ShaderNodeOutputMaterial');m.node_tree.links.new(e.outputs[0],out.inputs['Surface']);return m
 maskwhite=emitmat('MASK | only skin',1);maskblack=emitmat('MASK | clothing',0)
 def skinmask(path,groups):
  mats=[];old=scene.cycles.samples
  for group in groups:
   for o in SC[group].objects:
    if o.type=='MESH':
     orig=o.data.materials[0];mats.append((o,orig));o.data.materials[0]=maskwhite if orig==skin or orig==M.get('Skin groove') else maskblack
  scene.cycles.samples=4;render(path)
  for o,m in mats:o.data.materials[0]=m
  scene.cycles.samples=old
 directions=args.dirs.split(',');assert all(d in ['front','left','right'] for d in directions)
 iscatalog=args.mode=='catalog';part=args.catalog_part if iscatalog else 'all'
 def chosen(n):return [i for i in (list(map(int,args.ids.split(','))) if args.ids else list(range(max(1,args.start),min(n,args.end)+1))) if 1<=i<=n]
 body_ids=chosen(36) if iscatalog else [1,13,28];face_ids=chosen(36) if iscatalog else [4,21,25,32];hair_ids=chosen(12) if iscatalog else [1,5,11,12];offsets={}
 set_skin(1)
 for d in directions:
  # All batches use the same camera, root pose, palette and offset table. Record neutral anchor.
  offsets[d]=[]
  for f in range(8):
   pose(f,d,'walk');co=world_to_camera_view(scene,cam,head.matrix_world.translation)
   if f==0:refp=co.copy()
   offsets[d].append([round((co.x-refp.x)*args.size,3),round(-(co.y-refp.y)*args.size,3)])
  if part in ('head','all','static'):
   pose(0,d,'idle');show({'SKIN_HEAD'});render(f'HEAD_{d}.png')
  if part in ('face','all','static'):
   for i in face_ids:
    make_face(i);pose(0,d,'idle');show({'FACE'});render(f'A{i:02d}_{d}.png')
    # Cheek forms in A08/A28 belong to exposed skin, not to dyed face marks.
    if i in (8,28):skinmask(f'A{i:02d}_{d}_skinmask.png',['FACE'])
  if part in ('hair','all','static'):
   for i in hair_ids:
    make_hair(i);pose(0,d,'idle');show({'HAIR'});render(f'H{i:02d}_{d}.png')
  if part in ('body','all'):
   for i in body_ids:
    make_outfit(i)
    nf=8 if iscatalog or i==1 else 1
    for f in range(nf):
     pose(f,d,'walk' if nf==8 else 'idle');show({'TORSO','LEGS','ARMS'})
     render(f'C{i:02d}_{d}_f{f:02d}.png');skinmask(f'C{i:02d}_{d}_f{f:02d}_skinmask.png',['TORSO','LEGS','ARMS'])
  if not iscatalog or part in ('head','static'):
   make_face(4);make_hair(1);make_outfit(1);pose(0,d,'idle');show({'SKIN_HEAD','FACE','HAIR','TORSO','LEGS','ARMS'});render(f'REFERENCE_{d}.png')
 # Batch metadata is additive instead of pretending all 36 modules were produced in this run.
 mf='layers.json' if not iscatalog else f'catalog_{part}_{"polish_" if args.polish else ""}{args.start:02d}_{args.end:02d}_{"-".join(directions)}.json'
 with open(os.path.join(OUT,mf),'w') as f:json.dump({'cell':args.size,'orthographic_scale':camdata.ortho_scale,'projection':'perspective','world_origin_projection':[round(world_to_camera_view(scene,cam,Vector((0,0,0))).x*args.size,3),round((1-world_to_camera_view(scene,cam,Vector((0,0,0))).y)*args.size,3)],'camera_target':[0,0,1.48],'directions':directions,'fps':6.4,'heads':['HEAD'] if part in ('all','head','static') else [],'face_ids':face_ids if part in ('all','face','static') else [],'hair_ids':hair_ids if part in ('all','hair','static') else [],'body_ids':body_ids if part in ('all','body') else [],'body_frames':{f'C{i:02d}':8 if iscatalog or i==1 else 1 for i in body_ids} if part in ('all','body') else {},'palette':PALETTE,'head_offsets':offsets,'layer_order':['body','head','face','hair'],'model_version':'quality-v1.5-soft-plane-contact','costume_polish':args.polish,'render_samples':args.samples,'notes':'Concept-derived pilot; masks recolor only skin. No live game integration.'},f,indent=2)

if args.mode in ('hitcatalog','braincatalog'):
 from bpy_extras.object_utils import world_to_camera_view
 # Independent animated layer packs for hit and cap-open; same selected IDs as walking.
 # Hit uses the walking catalog camera and two front frames, matching existing game hurt group.
 # Brain popup has a wider top-visible camera, so module assets stay aligned even for tall H12.
 action='hurt' if args.mode=='hitcatalog' else 'brain';prefix='hit' if action=='hurt' else 'brain';part=args.death_part
 groups={'head':{'SKIN_HEAD'},'face':{'FACE'},'hair':{'HAIR'},'brain':{'BRAIN'},'body':{'TORSO','LEGS','ARMS'}}[part]
 if action=='hurt':camdata.ortho_scale=5.0;cam.location=(0,-8,5.22);target=(0,0,1.76);direction='front';frames=2
 else:
  cam.location=(0,-7,5.8);camdata.ortho_scale=5.65;target=(0,0,1.88);direction='concept';frames=8
 aim(cam,target)
 if args.motion_reference:
  make_face(args.face);make_hair(args.hair);make_outfit(args.outfit);set_skin(args.skin)
  for f in range(frames):
   for group in ['SKIN_HEAD','FACE','HAIR','BRAIN','TORSO','LEGS','ARMS']:
    for obj in SC[group].objects:
     if obj.type=='MESH':obj.hide_render=False
   if action=='hurt':make_face(29 if f==0 else 26)
   pose(f,direction,action);render(f'{prefix}_reference_f{f:02d}.png')
  with open(os.path.join(OUT,'motion_reference.json'),'w') as f:json.dump({'action':prefix,'cell':args.size,'camera_scale':camdata.ortho_scale,'camera_target':list(target),'world_origin_projection':[round(world_to_camera_view(scene,cam,Vector((0,0,0))).x*args.size,3),round((1-world_to_camera_view(scene,cam,Vector((0,0,0))).y)*args.size,3)],'frames':frames},f,indent=2)
  print('MOTION REFERENCE COMPLETE:',OUT);sys.exit(0)
 max_id={'body':36,'face':36,'hair':12,'head':1,'brain':1}[part];ids=list(range(max(1,args.start),min(max_id,args.end)+1))
 def mm(name,val):
  m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;n.clear();e=n.new('ShaderNodeEmission');e.inputs[0].default_value=(val,val,val,1);o=n.new('ShaderNodeOutputMaterial');m.node_tree.links.new(e.outputs[0],o.inputs['Surface']);return m
 mw,mb=mm('Motion mask white',1),mm('Motion mask black',0)
 for i in ids:
  if part=='face':make_face(i)
  if part=='hair':make_hair(i)
  if part=='body':make_outfit(i)
  tag={'head':'HEAD','brain':'BRAIN','body':f'C{i:02d}','face':f'A{i:02d}','hair':f'H{i:02d}'}[part]
  for f in range(frames):
   for group in ['SKIN_HEAD','FACE','HAIR','BRAIN','TORSO','LEGS','ARMS']:
    for obj in SC[group].objects:
     if obj.type=='MESH':obj.hide_render=False
   pose(f,direction,action)
   # Only cap and brain move in this popup. Body/head/face renders are byte-identical after first frame.
   if action=='brain' and part in ('body','head','face') and f>0:
    for suff in ('.png','_skinmask.png'):
     src=os.path.join(OUT,f'{tag}_{prefix}_f00'+suff);dst=os.path.join(OUT,f'{tag}_{prefix}_f{f:02d}'+suff)
     if os.path.isfile(src):shutil.copyfile(src,dst)
    continue
   for group in ['SKIN_HEAD','FACE','HAIR','BRAIN','TORSO','LEGS','ARMS']:
    for obj in SC[group].objects:
     if obj.type=='MESH' and group not in groups:obj.hide_render=True
   key=f'{tag}_{prefix}_f{f:02d}';render(key+'.png')
   if part=='body' or (part=='face' and i in (8,28)):
    mats=[];samples=scene.cycles.samples
    for group in groups:
     for obj in SC[group].objects:
      if obj.type=='MESH':
       m=obj.data.materials[0];mats.append((obj,m));obj.data.materials[0]=mw if m==skin or m==M.get('Skin groove') else mb
    scene.cycles.samples=4;render(key+'_skinmask.png');scene.cycles.samples=samples
    for obj,m in mats:obj.data.materials[0]=m
 with open(os.path.join(OUT,f'{prefix}_{part}_{args.start:02d}_{args.end:02d}.json'),'w') as f:json.dump({'part':part,'ids':ids,'frames':frames,'cell':args.size,'camera_scale':camdata.ortho_scale,'camera_target':list(target),'world_origin_projection':[round(world_to_camera_view(scene,cam,Vector((0,0,0))).x*args.size,3),round((1-world_to_camera_view(scene,cam,Vector((0,0,0))).y)*args.size,3)],'direction':direction,'action':prefix,'palette':PALETTE,'source_model_version':'quality-v1.5-soft-plane-contact','note':'Isolated modular motion; no live game art replacement.'},f,indent=2)

if args.mode in ('death','deathcatalog'):
 # Rigid, toy-like staged disassembly, inspired by existing eight-frame normal / critical clips.
 # No baked sparks: the existing game combat FX remain independent. Never modify combat resolution.
 make_face(args.face);make_hair(args.hair);make_outfit(args.outfit);set_skin(args.skin)
 # Irregular 8 chunky blocks from the original head, not two identical halves.
 fragments=[];chunks=[]
 for iy,y in enumerate((-.32,.32)):
  for iz,z in enumerate((.26,.79)):
   for ix,x in enumerate((-.365,.365)):
    j=len(fragments);pivot=Vector((x,y,z))
    frag=empty('BURST | chunk %02d'%j,pivot,head)
    block=cube('BURST | cube %02d'%j,(0,0,0),(.70,.61,.50),skin,'SKIN_HEAD',frag,.035)
    block.hide_render=True;fragments.append((frag,pivot));chunks.append(block)
 earobjs=[o for o in SC['SKIN_HEAD'].objects if o.name.startswith('EAR_')]
 faceobjs=[o for o in SC['FACE'].objects if o.type=='MESH']
 old=[(o,o.parent,o.location.copy(),o.rotation_euler.copy()) for o in earobjs+faceobjs]
 def reset_death():
  for g in ['TORSO','LEGS','ARMS','SKIN_HEAD','FACE','HAIR','BRAIN']:
   for x in SC[g].objects:
    if x.type=='MESH':x.hide_render=False
  for o,p,loc,rot in old:o.parent=p;o.location=loc;o.rotation_euler=rot;o.hide_render=False
  for f,pivot in fragments:f.location=pivot;f.rotation_euler=(0,0,0);f.scale=(1,1,1)
  for o in chunks:o.hide_render=True
  head_obj.hide_render=False;head.location=(0,0,1.15);upper.location=(0,0,0);upper.rotation_euler=(0,0,0)
  for arm,x in [(armL,-.52),(armR,.52)]:arm.location=(x,-.12,.95)
  for leg,x in [(legL,-.23),(legR,.23)]:leg.location=(x,0,.45)
  for o in SC['HAIR'].objects:
   if o.type=='MESH':o.hide_render=False
 def split(t,amplitude):
  head_obj.hide_render=True
  for o in chunks:o.hide_render=False
  for o,p,loc,rot in old:
   co=loc.copy()
   if o.type=='MESH' and len(o.data.vertices)>0:co+=sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices)
   # Give the eyes/brows to upper front chunks. Clearly separate all facial details.
   if p==face and abs(co.x)<.10:o.hide_render=True;continue
   ix=int(co.x>=0);iz=int(co.z>=.53);index=iz*2+ix
   f,pivot=fragments[index];o.parent=f;o.location=loc-pivot;o.rotation_euler=rot
  # A sharp initial blast then a decelerating outward spread. Vary each fragment's
  # pitch, roll and arc, so the pieces are visibly tumbling in three dimensions.
  travel=(1-(1-t)**2)*amplitude
  for j,(f,pivot) in enumerate(fragments):
   side=-1 if pivot.x<0 else 1;high=-1 if pivot.z<.53 else 1;depth=-1 if pivot.y<0 else 1
   f.location=pivot+Vector((side*(.48+.28*(j%3))*travel,depth*(.26+.24*((j+1)%3))*travel,high*(.39+.15*((j+2)%3))*travel+.28*sin(pi*t)+(.10 if j%2 else -.07)*travel))
   f.rotation_euler=(depth*(.35+j*.10)*t,side*(.45+(j%4)*.26)*t,(-1 if j%2 else 1)*(.58+j*.12)*t)
   unit=1-.22*max(0,(t-.55)/.45);f.scale=(unit,unit,unit)
 wide=args.mode=='deathcatalog' or args.death_wide;cscale=7.45 if wide else 6.2;ctarget=(0,0,1.95 if wide else 1.68);camdata.ortho_scale=cscale;cam.location=(0,-8,5.42);aim(cam,ctarget)
 def death_mask_mat(name,value):
  dm=bpy.data.materials.new(name);dm.use_nodes=True;dn=dm.node_tree.nodes;dn.clear();em=dn.new('ShaderNodeEmission');em.inputs[0].default_value=(value,value,value,1);out=dn.new('ShaderNodeOutputMaterial');dm.node_tree.links.new(em.outputs[0],out.inputs['Surface']);return dm
 dmaskwhite=death_mask_mat('DEATH skin mask',1);dmaskblack=death_mask_mat('DEATH clothes mask',0)
 max_id={'body':36,'face':36,'hair':12,'head':1,'brain':1}[args.death_part]
 ids=list(range(max(1,args.start),min(max_id,args.end)+1)) if args.mode=='deathcatalog' else [1]
 for ii in ids:
  reset_death()
  if args.mode=='deathcatalog':
   if args.death_part=='body':make_outfit(ii)
   if args.death_part=='face':make_face(ii)
   if args.death_part=='hair':make_hair(ii)
   # Capture anchor ownership after regeneration; old face meshes may have been deleted.
   earobjs=[o for o in SC['SKIN_HEAD'].objects if o.name.startswith('EAR_')];faceobjs=[o for o in SC['FACE'].objects if o.type=='MESH'];old=[(o,o.parent,o.location.copy(),o.rotation_euler.copy()) for o in earobjs+faceobjs]
  tag={'body':f'C{ii:02d}','face':f'A{ii:02d}','hair':f'H{ii:02d}','head':'HEAD','brain':'BRAIN'}[args.death_part]
  for critical,name in [(False,'normal'),(True,'critical')]:
   amplitude=1.0 if not critical else 1.4
   for f in range(8):
    # In isolated module renders, early frames are exactly identical between action types.
    # Reuse the actual normal PNG byte-for-byte instead of wasting render time.
    shared_count={'head':3,'face':3,'body':3,'hair':2,'brain':3}[args.death_part]
    if args.mode=='deathcatalog' and critical and f<shared_count:
     base=tag+f'_normal_f{f:02d}';dest=tag+f'_critical_f{f:02d}'
     for suffix in ('.png','_skinmask.png'):
      src=os.path.join(OUT,base+suffix);dst=os.path.join(OUT,dest+suffix)
      if os.path.isfile(src):shutil.copyfile(src,dst)
     continue
    reset_death();pose(0,'front','idle')
    # First 3 frames preserve full identity and provide compressive stagger via rigid rotations, not distorted body mesh.
    if f in (1,2):
     body.rotation_euler=(.055 if f==1 else -.08,0,.035 if f==1 else -.035);head.rotation_euler=(-.11*f,0,0)
    if f>=2:
     step=[0,0,.19,.72,1.06,1.20,1.15,1.02][f];cap.location.z=1.07+step*amplitude;cap.rotation_euler=(-.24*step,.21*step,.24*step)
     core.location.z=1.055+(.03 if f==2 else .14+.08*(f-3))*amplitude
     for o in SC['BRAIN'].objects:
      if o.type=='MESH':o.hide_render=f<3
    if f>=3:
     t=(f-2)/5
     split(t,amplitude);head.rotation_euler=(-.08*t,0,0)
     for side,arm in [(-1,armL),(1,armR)]:
      arm.location.x=side*(.52+.46*amplitude*t);arm.location.z=.95+.22*amplitude*t;arm.rotation_euler=(.26*t,side*.38*t,side*.58*t)
     for side,leg in [(-1,legL),(1,legR)]:
      leg.location.x=side*(.23+.24*amplitude*t);leg.location.z=.45-.12*t;leg.rotation_euler=(-.17*t,side*.32*t,side*.19*t)
     upper.rotation_euler=(.12*t,0,.10*t);upper.location.y=.05*t
    bpy.context.view_layer.update()
    if args.mode=='deathcatalog':
     selected_groups={'head':{'SKIN_HEAD'},'face':{'FACE'},'hair':{'HAIR'},'brain':{'BRAIN'},'body':{'TORSO','LEGS','ARMS'}}[args.death_part]
     for gi in ['TORSO','LEGS','ARMS','SKIN_HEAD','FACE','HAIR','BRAIN']:
      for obj in SC[gi].objects:
       if obj.type=='MESH' and gi not in selected_groups:obj.hide_render=True
     key=tag+'_'+name+f'_f{f:02d}';render(key+'.png')
     if args.death_part=='body' or (args.death_part=='face' and ii in (8,28)):
      if not args.resume or not os.path.isfile(os.path.join(OUT,key+'_skinmask.png')):
       mats=[];oldsample=scene.cycles.samples
       for gi in selected_groups:
        for obj in SC[gi].objects:
         if obj.type=='MESH':
          origm=obj.data.materials[0];mats.append((obj,origm));obj.data.materials[0]=dmaskwhite if origm==skin or origm==M.get('Skin groove') else dmaskblack
       scene.cycles.samples=4;render(key+'_skinmask.png');scene.cycles.samples=oldsample
       for obj,origm in mats:obj.data.materials[0]=origm
    else:render(f'death_{name}_f{f:02d}.png')
 reset_death();pose(0,'front','idle')
 with open(os.path.join(OUT,'death_meta.json' if args.mode=='death' else f'death_{args.death_part}_{args.start:02d}_{args.end:02d}.json'),'w') as f:json.dump({'part':args.death_part if args.mode=='deathcatalog' else 'full_base','ids':ids,'cell':args.size,'normal_count':8,'critical_count':8,'normal_frame_ms':65,'critical_frame_ms':72.5,'source_model_version':'quality-v1.5-soft-plane-contact','brain':'tiny central separable cube','camera_scale':cscale,'target':list(ctarget),'note':'Concept-derived sample, default selected model; no game integration.'},f,indent=2)

print('RENEWAL PILOT RENDER COMPLETE:',OUT)
