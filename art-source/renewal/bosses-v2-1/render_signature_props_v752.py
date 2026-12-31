"""Offline v752 signature projectile meshes. Shared calibrated cube-material library.
  blender -b -t 3 --python render_signature_props_v752.py -- --out /tmp/signature752 --ids E01,...,B12 --samples 12 --threads 3
Outputs transparent 256px master artwork; pack_signature_props_v752.py creates game strips.
"""
import bpy, math, os, sys
from math import pi, sin, cos
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import render_bosses as m
def col(hex,rough=.52,metal=0,emit=0):
 return m.mat(hex,hex,rough,metal,emit)
def box(n,l,d,c,p,r=.045,rot=None):return m.cube(n,l,d,c,p,r,rot)
def disk(n,l,r,h,c,p,axis='Z',verts=32):
 return m.cyl(n,l,r,h,c,p,axis=axis,verts=verts)
def p(n,x,z,w,h,c,root,y=-.30,r=.025):
 return m.plate(n,x,y,z,w,h,c,root,r,d=.025)
def rod(n,a,b,r,c,p):return m.rod(n,a,b,r,c,p)
def sphere(n,l,r,c,p,scale=None):
 return m.sphere(n,l,r,c,p,scale=scale or (1,1,1))
def ring(n,l,R,r,c,p,axis='Y'):return m.torus(n,l,R,r,c,p,axis)
def poly(n,pts,ma,p,y=-.2,d=.1,r=.02):return m.poly(n,pts,y,d,ma,p,r)
def g(hex):return col(hex,.26,.08,.16)
def star(n,x,z,s,c,p,y=-.27):return m.star(n,x,y,z,s,c,p)
def crumbs(root,items,c):
 for i,(x,z,s) in enumerate(items):box('worn flying fragment', (x,.02,z),(s,s*.8,s*.76), c,root,.018,(i*.3,.7,i*.17))
def rivets(root,w,h,y=-.30,ma=None):
 for x in [-w,w]:
  for z in [-h,h]:disk('metal fastener',(x,y,z),.045,.036,ma or m.METAL,root,'Y',16)
def liquid(root,c,light,dark,kind='drop'):
 if kind=='patch':
  pts=[(-.7,-.2),(-.50,-.38),(-.12,-.35),(.15,-.44),(.49,-.30),(.60,-.06),(.48,.03),(.61,.20),(.27,.34),(.02,.31),(-.22,.45),(-.48,.27),(-.38,.06)]
  poly('irregular glossy liquid body',pts,c,root,y=-.09,d=.22,r=.045)
  for x,z,s in [(-.28,.05,.16),(.16,.04,.21),(.42,-.15,.10)]:
   sphere('wet surface raised specular crest',(x,-.15,z),s,light,root,(1,.15,.44))
 else:
  pts=[(-.43,-.22),(-.52,-.04),(-.46,.16),(-.30,.26),(-.15,.42),(-.06,.65),(.07,.33),(.25,.20),(.50,.14),(.52,-.10),(.36,-.33),(.08,-.42),(-.20,-.38)]
  poly('splash crown',pts,c,root,y=-.13,d=.23,r=.07)
  sphere('liquid depth',(0,-.18,-.13),.30,dark,root,(1,.26,.65))
  for x,z,s in [(-.31,.08,.08),(-.21,.22,.065),(.13,-.22,.075)]:
   sphere('bright reflected highlight',(x,-.27,z),s,light,root,(1.1,.22,.46))
  for i,(x,z,s) in enumerate([(-.65,.34,.12),(.49,.46,.13),(.64,-.31,.095)]):
   sphere('escaped liquid droplet',(x,-.015,z),s,c,root,(.64,1,1.25))
def can(root,c,design='cola'):
 # tapered recyclable body, rolled aluminium rim and pull tab.
 disk('metal can wall',(0,0,0),.32,.68,c,root)
 disk('bottom rolled bright rim',(0,0,-.355),.327,.052,m.METAL,root)
 disk('top rolled rim',(0,0,.355),.327,.062,m.METAL,root)
 disk('inset aluminium top',(0,0,.39),.27,.03,col('D1D4C7',.31,.62),root)
 ring('pulltab ring',(.075,-.015,.43),.08,.028,m.METAL,root,'Z')
 disk('opened drinking hole',(-.10,.025,.424),.065,.012,m.DARK,root,'Z',16)
 # Printed raised label with bold star and contrast bands. Real mesh, not a text decal.
 for z in [-.24,.24]:box('ivory printed band',(0,-.303,z),(.43,.045,.055),m.CREAM,root,.008)
 p('printed cream logo plaque',0,.015,.42,.26,m.IVORY,root,-.327,.055)
 star('bold cola emblem',0,.015,.11,m.RED if design=='cola' else m.BLUE,root,-.35)
 for k in range(3):box('small vertical lot line',(-.09+k*.08,-.329,-.16),(.036,.018,.05),m.DARK,root,.003)
def bottle(root,c,icy=False):
 box('molded cuboid bottle',(0,0,-.08),(.58,.46,.78),c,root,.12)
 box('sloped shoulder',(0,0,.34),(.44,.35,.19),c,root,.06)
 disk('neck',(0,0,.46),.115,.16,c,root)
 disk('ribbed bright cap',(0,0,.57),.151,.19,m.IVORY,root)
 for k in range(12):
  a=k*2*pi/12
  box('grip flute',(.148*cos(a),.148*sin(a),.57),(.04,.04,.15),m.CREAM,root,.009,(0,0,a))
 box('vintage label',(0,-.243,-.05),(.54,.035,.40),m.IVORY,root,.04)
 p('bold label badge',0,-.05,.36,.22,c,root,-.27,.06)
 star('contrast emblem',0,-.05,.10,m.IVORY,root,-.30)
 for x in [-.22,.22]:box('molded handle ridge',(x,-.231,-.33),(.055,.043,.095),c,root,.02)
 if icy:
  for x,z,s in [(-.23,.22,.12),(.23,-.29,.16),(.17,.35,.12)]:
   o=box('frost crystal',(x,-.24,z),(s,.12,s*1.2),g('C6F3FF'),root,.015,(.38,.4,.3))
def toast(root):
 crust=col('995027',.77);bread=col('F1BC71',.72);dark=col('713B21',.7)
 pts=[(-.48,-.54),(.48,-.54),(.48,.08),(.58,.30),(.47,.48),(.28,.59),(-.28,.59),(-.47,.48),(-.58,.30),(-.48,.08)]
 poly('thick baked rounded crust',pts,crust,root,y=-.16,d=.31,r=.058)
 poly('golden raised bread crumb',[(x*.84,z*.84) for x,z in pts],bread,root,y=-.205,d=.05,r=.044)
 for i,(x,z,s) in enumerate([(-.23,.26,.043),(.29,.10,.04),(-.33,-.16,.04),(.25,-.3,.036),(.12,.37,.045),(-.06,-.37,.038)]):
  sphere('toasted crumb pore',(x,-.236,z),s,dark,root,(1,.1,.8))
 for x in [-.15,.15]:
  p('square toast zombie eye',x,.08,.23,.25,m.IVORY,root,-.25,.06)
  p('red pupil',x,.07,.083,.105,m.RED,root,-.284,.015)
 p('dark grin',0,-.20,.37,.10,m.DARK,root,-.259,.03)
 p('little fang',-.12,-.158,.066,.11,m.IVORY,root,-.292,.012)
def tire(root):
 rubber=col('34353D',.79);tread=col('535360',.7)
 ring('chunky rubber tire', (0,0,0),.39,.18,rubber,root)
 ring('raised sidewall embossed ridge',(0,-.13,0),.39,.039,tread,root)
 for k in range(16):
  a=k*2*pi/16
  for off in [-1,1]:
   box('asymmetric tire tread lug',(.54*cos(a),.09*off,.54*sin(a)),(.16,.14,.10),tread,root,.018,(0,-a,off*.26))
 disk('silver inner hub',(0,.02,0),.20,.18,m.METAL,root,'Y')
 for k in range(5):
  a=k*2*pi/5
  disk('dark wheel lug',(.135*cos(a),-.089,.135*sin(a)),.045,.036,m.DARK,root,'Y',16)
 disk('gold center axle',(0,-.11,0),.082,.07,m.YELLOW,root,'Y')
def wave(root,base,highlight,metal=None):
 # Solid crescent of flowing energy, surrounding radial debris. Wide luminous body not a UI arrow.
 for i in range(3):
  o=m.empty('concentric rippling shell',(0,.045*i,0),root);o.rotation_euler.y=.14*i
  R=.30+i*.13
  pts=[]
  for j in range(21):
   a=-pi*.55+2*pi*.79*j/20;pts.append((R*cos(a),R*sin(a)))
  for j in range(20,-1,-1):
   a=-pi*.55+2*pi*.79*j/20;ri=R-(.12 if i==2 else .075)*(1-.35*abs(j/10-1));pts.append((ri*cos(a),ri*sin(a)))
  poly('thick rippled luminous surface',pts,base if i%2==0 else highlight,o,y=-.09,d=.15,r=.026)
 for j in range(4):
  a=.6+j*1.5;s=.06+.026*(j%2)
  box('energized voxel spark',(.63*cos(a),.01,.63*sin(a)),(s,s,s),highlight,root,.01,(j,.25,j))
 if metal:
  disk('central loudspeaker magnet',(0,.06,0),.22,.19,metal,root,'Y')
  disk('central cone',(0,-.07,0),.17,.12,base,root,'Y')
  disk('central dome',(0,-.145,0),.078,.10,highlight,root,'Y')
def electricity(root):
 c=g('F9B632');hi=g('FFF3A2');edge=col('C97627',.36,.12)
 pts=[(-.22,.67),(.20,.67),(.06,.17),(.44,.20),(-.18,-.66),(-.05,-.09),(-.44,-.13)]
 poly('thick golden zig-zag charge',pts,edge,root,y=-.07,d=.18,r=.04)
 poly('bright inset charge',( [(x*.82,z*.85) for x,z in pts]),c,root,y=-.12,d=.07,r=.03)
 poly('hot electric core',[(-.14,.52),(.06,.52),(-.08,.09),(.13,.10),(-.07,-.39),(-.08,-.02),(-.24,-.04)],hi,root,y=-.17,d=.03,r=.012)
 crumbs(root,[(-.47,.36,.09),(.45,.44,.12),(.25,-.38,.08),(-.45,-.34,.075)],c)
def paint(root):
 liquid(root,col('F8B926',.26),col('FFF1A1',.25),col('CF7022',.30))
def paper(root,brown=False):
 base=m.TAN if brown else col('FAF3DD',.71);shade=m.BROWN if brown else col('D3CBB8',.76)
 # folded irregular sheet with volume and creased ridges
 verts=[(-.58,-.04,-.40),(-.24,-.25,-.20),(.14,.10,-.54),(.49,-.03,-.36),(.66,.09,.32),(.25,-.20,.52),(-.03,-.08,.28),(-.51,.12,.42)]
 center=(0,-.22,.01);verts.append(center)
 for i in range(8):
  pts=[center,verts[i],verts[(i+1)%8]]
  obj=m.mesh('folded paper facet',pts,[(0,1,2)],(0,0,0),base if i%3 else shade,root)
  sol=obj.modifiers.new('sheet thickness','SOLIDIFY');sol.thickness=.025
 for j in range(4):
  a=verts[j*2];rod('paper crease',a,center,.016,shade,root)
 if brown:
  for x in [-.17,.12]:
   p('bag fold seal',x,-.14,.065,.22,m.CREAM,root,-.245,.012)
def banana(root):
 yellow=col('F6C52D',.55);inside=col('FFF1A0',.69);brown=col('8C5132',.62)
 for i,a in enumerate([-.98,.02,1.02]):
  o=m.empty('banana peel fold',(0,.03,-.15),root);o.rotation_euler.y=a
  pts=[(-.16,0),(-.25,.26),(-.23,.47),(-.08,.66),(.08,.73),(.15,.54),(.12,.29),(.20,.08)]
  poly('thick yellow banana skin',pts,yellow,o,y=-.12,d=.19,r=.035)
  poly('pale soft inner peel',[(x*.68,z*.93) for x,z in pts],inside,o,y=-.164,d=.038,r=.022)
  box('brown peel end',(0,-.10,.68),(.10,.16,.09),brown,o,.025)
 box('banana stem',(0,0,-.33),(.21,.22,.28),brown,root,.035)
def fan(root):
 silver=col('B4CAD0',.3,.46);teal=col('5CAEA5',.35,.12)
 for i in range(3):
  o=m.empty('detached rotating vane',(0,0,0),root);o.rotation_euler.y=i*2*pi/3
  poly('curved folded fan blade',[(-.10,.08),(-.26,.36),(-.18,.58),(.12,.58),(.34,.35),(.18,.17)],teal,o,y=-.03,d=.19,r=.038)
  poly('polished ridge',[(-.12,.34),(-.02,.52),(.12,.50),(.15,.32),(-.02,.16)],silver,o,y=-.088,d=.045,r=.021)
 disk('metal bearing housing',(0,0,0),.21,.27,m.DARK,root,'Y')
 disk('center cap',(0,-.17,0),.155,.11,silver,root,'Y')
 rivets(root,.085,.06,-.23,m.DARK)
def gamepad(root):
 purple=col('886AA9');iv=m.IVORY
 box('broken controller', (0,0,0),(.95,.36,.60),purple,root,.12)
 box('front recessed panel',(0,-.20,0),(.69,.05,.43),m.DARK,root,.07)
 for x,z,cc in [(.20,.11,m.RED),(.34,-.02,m.YELLOW),(.20,-.15,m.GREEN),(.06,-.02,m.BLUE)]:
  disk('raised colored control',(x,-.26,z),.072,.09,cc,root,'Y')
 for d in [(.21,.04,.08),(.08,.04,.21)]:box('D-pad',(-.24,-.26,.01),d,iv,root,.019)
 for x in [-.34,.34]:box('rubber thumb grip',(x,.0,-.30),(.31,.37,.25),purple,root,.08)
def speaker(root):
 wave(root,g('A377EC'),g('F4CEFF'),m.DARK)
def shoe(root):
 mat=col('487CC5');sole=m.CREAM
 box('thick rubber sneaker outsole',(0,0,-.34),(1.13,.48,.25),sole,root,.09)
 box('blue low-top upper',(.07,.0,-.07),(1.03,.43,.41),mat,root,.12)
 box('toe bumper',(-.39,-.008,-.12),(.38,.47,.25),m.WHITE,root,.10)
 box('heel collar',(.30,.02,.25),(.45,.45,.26),mat,root,.10)
 box('dark opening',(.30,0,.37),(.32,.27,.06),m.DARK,root,.045)
 for x in [-.16,.00,.16]:box('white crossing lace',(x,-.205,.13),(.17,.055,.045),m.WHITE,root,.01,(0,.43,0))
 for x in [-.41,-.18,.06,.31,.43]:box('rubber tread', (x,-.245,-.36),(.11,.035,.105),m.DARK,root,.01)
def umbrella(root):
 # Detached canopy shield with tangible braced ribs in the original teal style.
 verts=[(0,-.31,.50)]+[(.61*cos(i*2*pi/8),-.14+.10*sin(i*2*pi/8),.61*sin(i*2*pi/8)) for i in range(8)]
 # canopy bulges forward in Y; eight alternating color cloth panels
 verts=[(0,-.45,0)]+[(.67*cos(i*2*pi/8),.04,.67*sin(i*2*pi/8)) for i in range(8)]
 for i in range(8):
  obj=m.mesh('umbrella cloth panel', [verts[0],verts[i+1],verts[(i+1)%8+1]],[(0,1,2)],(0,0,0),col(['42AAA7','2A777F'][i%2]),root)
  o=obj.modifiers.new('canvas double face','SOLIDIFY');o.thickness=.038
  rod('piping rib',verts[0],verts[i+1],.02,m.CREAM,root)
 disk('brass canopy cap',(0,-.47,0),.10,.085,m.YELLOW,root,'Y')
def clock(root):
 disk('red alarm clock housing',(0,0,0),.49,.31,m.RED,root,'Y',48)
 disk('cream dial face',(0,-.18,0),.41,.068,m.CREAM,root,'Y',48)
 ring('chrome dial rim',(0,-.22,0),.42,.046,m.METAL,root)
 for k in range(12):
  a=k*2*pi/12
  box('hour tick',(.33*cos(a),-.235,.33*sin(a)),(.07,.026,.028),m.DARK,root,.003,(0,-a,0))
 rod('hour hand',(0,-.269,0),(-.10,-.269,.22),.035,m.DARK,root)
 rod('minute hand',(0,-.28,0),(.25,-.28,.05),.026,m.RED,root)
 for x in [-.28,.28]:
  sphere('alarm brass bell',(x,0,.48),.17,m.YELLOW,root,(1,.84,.77))
 box('black alarm handle',(0,0,.51),(.22,.15,.14),m.DARK,root,.03)
def crate(root,compact=False):
 base=col('B5824F');edge=col('785036')
 box('compressed waste bale' if compact else 'discarded slatted crate',(0,0,0),(.96,.75,.87),base,root,.08)
 for x in [-.28,.28]:box('wooden reinforced rim',(x,-.40,0),(.13,.09,.86),edge,root,.025)
 for z in [-.26,0,.26]:box('distinct slat',(0,-.39,z),(.87,.055,.18),col('D1A06B'),root,.02)
 if compact:
  for x,z,c in [(-.19,.12,m.BLUE),(.21,-.12,m.RED),(.02,-.30,m.IVORY)]:box('pressed scrap',(x,-.45,z),(.27,.065,.16),c,root,.022,(0,.25,0))
 else:
  box('wide vintage packing tape',(0,-.455,0),(.16,.025,.82),m.CREAM,root,.006)
  p('shipping tag',.24,.17,.25,.19,m.IVORY,root,-.42,.018)
  for i in range(3):box('shipping tag print',(.24,-.45,.12+i*.055),(.17,.016,.019),m.DARK,root,.003)
 rivets(root,.36,.33,-.47,m.METAL)
def gumball(root,c):
 sphere('glossy faceted candy',(0,0,0),.49,c,root)
 sphere('gloss specular daub',(-.16,-.421,.23),.14,m.IVORY,root,(1,.15,.6))
 sphere('smaller gleam',(-.28,-.32,.05),.057,m.IVORY,root,(1,.2,.6))
 # Broad icing ribbon follows spherical contour, giving colorful motion even at 24 px.
 for i in range(18):
  t=-1.12+i*2.24/17
  x=.42*sin(t);z=-.12+.14*cos(t)+.12*sin(t*1.7)
  y=-math.sqrt(max(.03,.497**2-x*x-z*z))
  sphere('molded cream candy ribbon',(x,y,z),.061,m.CREAM,root,(1.05,.28,.64))
 for x,z in [(-.19,-.30),(.22,.20),(.31,-.18)]:
  y=-math.sqrt(max(.015,.497**2-x*x-z*z))
  sphere('tiny frosted sugar sparkle',(x,y,z),.035,m.WHITE,root,(1,.22,1))
def suitcase(root):
 box('scuffed leather suitcase',(0,0,0),(1.10,.57,.79),col('D4A86D'),root,.115)
 box('raised inner panel',(0,-.30,0),(.96,.045,.66),col('E3BB84'),root,.07)
 for x in [-.29,.29]:
  box('dark strap',(x,-.342,0),(.112,.045,.77),m.BROWN_D,root,.017)
  box('metal buckle',(x,-.385,.10),(.18,.06,.13),m.METAL,root,.025)
  box('buckle hole',(x,-.422,.10),(.08,.015,.054),m.DARK,root,.009)
  for z in [-.30,.30]:box('brass corner protector',(x*1.48,-.346,z),(.19,.1,.13),m.METAL,root,.026)
 rod('handle left',(-.19,0,.40),(-.19,0,.54),.058,m.BROWN_D,root)
 rod('handle right',(.19,0,.4),(.19,0,.54),.058,m.BROWN_D,root)
 rod('handle grip',(-.19,0,.54),(.19,0,.54),.069,m.BROWN_D,root)
 p('travel sticker',.04,-.19,.22,.17,m.BLUE,root,-.34,.033)
 star('yellow travel mark',.04,-.19,.064,m.YELLOW,root,-.371)
def doll(root):
 box('tiny green cuboid doll head',(0,0,.21),(.78,.66,.67),m.GREEN,root,.10)
 box('dark squared hair cap',(0,0,.55),(.80,.66,.17),m.BROW,root,.055)
 box('red miniature shirt',(0,0,-.28),(.50,.45,.40),m.RED,root,.06)
 p('dark little grin',0,.025,.45,.13,m.DARK,root,-.357,.022)
 for x in [-.21,.21]:
  p('ivory doll eyes',x,.28,.28,.30,m.IVORY,root,-.36,.066)
  p('red eye pupils',x,.27,.085,.11,m.RED,root,-.397,.012)
  p('little fangs',x,.06,.075,.11,m.IVORY,root,-.397,.012)
  box('tiny green hand',(x*1.6,-.23,-.23),(.22,.24,.23),m.GREEN,root,.045)
  box('dark small shoe',(x*.60,0,-.49),(.23,.32,.15),m.DARK,root,.04)
 p('square red doll nose',0,.16,.19,.13,m.RED,root,-.41,.026)
def ice(root):
 ice=col('8FDFEF',.19,.20,.1);ice2=col('E0FDFF',.16,.11,.08);blue=col('3C9CC4',.27,.19,.03)
 for i,(x,z,r,h,t) in enumerate([(-.22,-.02,.21,.75,-.34),(.14,.12,.23,.97,.15),(.40,-.14,.13,.52,.48)]):
  o=m.empty('faceted ice chunk',(x,0,z),root);o.rotation_euler.y=t
  m.cyl('hex ice prism',(0,0,0),r,h*.64,blue if i==0 else ice,o,verts=6,r2=r*.86)
  m.cyl('tapered crystal tip',(0,0,h*.40),r*.86,h*.22,ice2,o,verts=6,r2=.025)
  p('hard reflected frost facet',0,.02,r*.52,h*.41,ice2,o,-r*.87,.01)
 crumbs(root,[(-.55,.39,.10),(.47,.42,.075),(-.48,-.42,.07)],ice2)
def note(root):
 gold=col('F6BB30',.32,.22,.07)
 sphere('solid glowing note head',(-.18,0,-.27),.27,gold,root,(1,.67,.76))
 rod('tapered brass note stem',(.06,0,-.25),(.06,0,.53),.077,gold,root)
 poly('thick curled music flag',[(.03,.53),(.37,.43),(.44,.24),(.35,.10),(.29,.29),(.10,.30)],gold,root,-.07,.19,.027)
 star('small harmonic spark',-.38,.40,.13,m.IVORY,root,-.09)
 star('little harmonic glint',.44,-.32,.10,m.YELLOW,root,-.09)
def cyclone(root):
 blue=g('64CAD1');ice=g('D1F9F4');shade=col('30898F',.36,.13)
 for i in range(4):
  R=.47-i*.095;z=.36-i*.22
  verts=[(R*cos(t),R*.68*sin(t),z+.075*sin(t+i)) for t in [k*2*pi/20 for k in range(20)]]
  for j in range(18):rod('rolling suction wind crest',verts[j],verts[(j+1)%20],.056 if i<2 else .043,blue if i%2==0 else ice,root)
  o=box('caught floating grit',(R*.53,-R*.78,z),(.16,.13,.13),shade,root,.018,(i*.4,.1,i*.6))
 for x,z in [(-.49,.15),(.58,.48),(.20,-.49)]:
  box('small debris suspended in wind',(x,.04,z),(.09,.09,.10),m.TAN,root,.013,(.23,.12,.46))
def elect_wave(root,v):
 c=[g('F9BF35'),g('52C7D5'),g('D95D9D')][v]
 # CRT core with 3D collar and bright phosphor traces, flanked by stepped signal chips.
 box('dark CRT pulse casing',(0,0,0),(.69,.35,.66),m.DARK,root,.085)
 box('metal display inset',(0,-.192,0),(.58,.07,.55),m.METAL,root,.05)
 box('phosphor display glass',(0,-.244,0),(.48,.065,.45),c,root,.045)
 for j in range(3):
  box('glowing scan band',(0,-.287,-.14+j*.14),(.34-j*.06,.035,.043),g('FFF8DE'),root,.012)
 for side in [-1,1]:
  for j in range(2):
   box('emitted signal chunk',(side*(.43+j*.15),-.03,.12-j*.23),(.16,.12,.14),c,root,.027,(.12,.22,side*.25))
 box('top signal lamp',(0,-.02,.42),(.18,.15,.12),c,root,.025)
def build(id,v,p):
 if id=='E01':toast(p)
 elif id=='E02':shoe(p)
 elif id=='E03':electricity(p)
 elif id=='E04':umbrella(p)
 elif id=='E05':speaker(p)
 elif id=='E06':cyclone(p)
 elif id=='E07':liquid(p,col('FFF0CF',.32),m.WHITE,col('E4C998',.40),'drop')
 elif id=='E08':
  disk('rolled tin lid',(0,0,0),.52,.14,col('B8C7C7',.25,.70),p,'Y',48)
  ring('rolled rim',(0,-.08,0),.49,.044,m.METAL,p)
  ring('inset pressed groove',(0,-.09,0),.35,.024,m.DARK,p)
  ring('lift tab',(.06,-.16,.06),.18,.051,m.METAL,p);disk('hinge pin',(.06,-.18,-.13),.055,.04,m.DARK,p,'Y')
 elif id=='E09':fan(p)
 elif id=='E10':paint(p)
 elif id=='E11':paper(p)
 elif id=='E12':banana(p)
 elif id=='E13':tire(p)
 elif id=='E14':paper(p,True)
 elif id=='E15':clock(p)
 elif id=='E16':can(p,m.RED)
 elif id=='E17':liquid(p,col('55C6E8',.21,.08),g('D6FAFF'),col('278EB8',.24,.12))
 elif id=='E18':gamepad(p)
 elif id=='B01':bottle(p,[m.BLUE,m.TEAL,m.PURPLE][v],True)
 elif id=='B02':elect_wave(p,v)
 elif id=='B03':bottle(p,[m.ORANGE,m.BLUE,m.PURPLE][v])
 elif id=='B04':crate(p,True)
 elif id=='B05':
  can(p,m.RED)
  for x,z,s in [(-.35,.30,.15),(.25,.50,.18),(.38,-.25,.11)]:sphere('detached washing foam bubble',(x,-.17,z),s,m.WHITE,p)
 elif id=='B06':crate(p)
 elif id=='B07':gumball(p,[m.MAGENTA,m.YELLOW,m.BLUE][v])
 elif id=='B08':note(p)
 elif id=='B09':
  a=m.empty('tumbling swept tin',(-.20,0,.13),p);a.scale=(.72,)*3;a.rotation_euler.y=-.47;can(a,m.BLUE,'blue')
  b=m.empty('tumbling paper bale',(.28,0,-.18),p);b.scale=(.56,)*3;b.rotation_euler.y=.35;crate(b)
 elif id=='B10':doll(p)
 elif id=='B11':suitcase(p)
 elif id=='B12':ice(p)
if __name__=='__main__':
 for id in m.A.ids.split(','):
  for v in range(3 if id in ['B01','B02','B03','B07'] else 1):
   n=4 if id.startswith('E') else 8
   files=[os.path.join(m.A.out,f'{id}-{v}-{f:02d}.png') for f in range(n)]
   if all(os.path.isfile(file) and os.path.getsize(file)>1000 for file in files):continue
   m.reset_scene();m.materials();root=m.empty('separate prop origin');build(id,v,root)
   s,cam=m.setup_scene(256)
   s.cycles.use_denoising=False;s.cycles.adaptive_threshold=.065
   s.world.color=(.38,.38,.38)
   # Every actual prop frame uses a true 3D pose, not a transformed flat primitive.
   # Pulses/shields glint and turn a little, while discarded objects tumble.
   pulse=id in {'E03','E04','E05','E06','E07','E10','E17','B02','B08','B12'}
   poses=[(.04+.10*sin(f*2*pi/n),-.14+(0.24 if pulse else .58)*sin(f*2*pi/n),.16+(0.12 if pulse else .38)*cos(f*2*pi/n)) for f in range(n)]
   if id in {'E09','E08','E13','B07'}:poses=[(.04+.12*sin(f*2*pi/n),-.14+f*2*pi/n,.16+.12*cos(f*2*pi/n)) for f in range(n)]
   bpy.context.view_layer.update()
   from bpy_extras.object_utils import world_to_camera_view
   coords=[]
   for pose in poses:
    root.rotation_euler=pose;bpy.context.view_layer.update()
    for o in root.children_recursive:
     if o.type in {'MESH','CURVE'}:
      for co in o.bound_box:coords.append(o.matrix_world@Vector(co))
   lo=Vector(tuple(min(v[k] for v in coords) for k in range(3)));hi=Vector(tuple(max(v[k] for v in coords) for k in range(3)))
   target=(lo+hi)*.5;extent=max(hi-lo)
   d=extent*2.9
   cam.location=target+Vector((-.12,-.88,.44)).normalized()*d
   cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
   # one shared camera and scale for each animated prop, ensure safe transparent gutters
   for j in range(5):
    bpy.context.view_layer.update();ps=[world_to_camera_view(s,cam,v) for v in coords]
    if min(min(p.x,p.y) for p in ps)>.10 and max(max(p.x,p.y) for p in ps)<.90:break
    cam.location=target+(cam.location-target)*1.15
   for o in bpy.data.objects:
    if o.type=='LIGHT':o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
   for f,file in enumerate(files):
    if os.path.isfile(file) and os.path.getsize(file)>1000:continue
    root.rotation_euler=poses[f];bpy.context.view_layer.update()
    s.render.filepath=file;bpy.ops.render.render(write_still=True)
   print('DONE',id,v,flush=True)
