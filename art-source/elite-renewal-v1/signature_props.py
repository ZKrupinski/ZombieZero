"""Isolated 3D signature prop/FX strips. Not a runtime effect engine.
Use with build_elites.py alongside this file:
blender -b -t 2 --python signature_props.py -- --out ./fx --ids 1,2,3 --size 96 --samples 16
"""
import importlib.util, pathlib, sys, math, os
from math import sin,cos,pi
from mathutils import Vector
path=pathlib.Path(__file__).with_name('build_elites.py')
if not path.exists():path=pathlib.Path(__file__).with_name('build_elites_refined.py')
spec=importlib.util.spec_from_file_location('elite',path);e=importlib.util.module_from_spec(spec);spec.loader.exec_module(e)
bpy=e.bpy
def glow(hex,alpha=1.0):
 m=e.color(hex,.45)
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Emission Strength'].default_value=.55;bs.inputs['Alpha'].default_value=alpha
 return m
def arc(name,r,start,end,z,color,radius=.027):
 pts=[(r*cos(start+(end-start)*k/18),r*sin(start+(end-start)*k/18),z) for k in range(19)]
 return e.tube(name,pts,radius,color)
def blob(name,loc,sc,color):return e.uv(name,loc,sc,color)
def lightning(x,z,s=.45):
 gold=glow('FBD64D');white=glow('FFF4B7')
 pts=[(x+.03,z+.32*s),(x-.20*s,z-.02*s),(x-.02*s,z+.01*s),(x-.12*s,z-.34*s),(x+.22*s,z+.07*s),(x+.05*s,z+.025*s)]
 e.poly('Electric golden bolt',pts,0,.045,gold,bev=.01);e.tube('Bright electric core',[(x+.01,0,z+.28*s),(x-.11*s,0,z+.01*s),(x+.06*s,0,z+.01*s)],.015,white)
def paper(f):
 ivory=glow('F7EFE1',.65);n=18;m=8;vs=[];fs=[]
 for j in range(m):
  u=j/(m-1)
  for k in range(n):
   t=k/(n-1);vs.append(((t-.5)*.74,(u-.5)*.6,.98+.13*sin(t*4*pi+f*pi/3)+.10*sin(u*pi)))
 for j in range(m-1):
  for k in range(n-1):q=j*n+k;fs.append((q,q+1,q+n+1,q+n))
 o=e.mesh_poly('Fluttering translucent paper',vs,fs,ivory,smooth=True);o.modifiers.new('thin paper','SOLIDIFY').thickness=.015
def puddle(f,hex='FFF1D0'):
 m=e.color(hex,.24);r=.15+.13*f;n=40;vs=[(0,0,1)]
 for j in range(n):
  t=j*2*pi/n;rad=r*(1+.15*sin(t*3)+.08*cos(t*5));vs.append((rad*cos(t),rad*sin(t),1.023+.01*cos(t*2)))
 e.mesh_poly('Glossy irregular liquid puddle',vs,[(0,1+j,1+(j+1)%n) for j in range(n)],m,smooth=True)
def build(i,f):
 u=(f+1)/4
 if i==1:
  for j,sign in enumerate([-1,1]):
   x=sign*(.18+.22*u);z=.94+.22*sin(pi*u)
   parent=e.empty('Toast projectile '+str(j),(x,0,z),e.body);parent.rotation_euler.y=sign*(.12+.30*u)
   e.cube('Brown toast crust',(0,0,0),(.35,.15,.40),e.color('AD6C37'),parent,.08)
   e.cube('Golden bread crumb',(0,-.083,0),(.27,.032,.32),e.color('E2B66C'),parent,.054)
   e.cube('Green toast face',(0,-.102,0),(.20,.024,.23),e.color('9BC446'),parent,.045)
   for sign2 in [-1,1]:
    e.cube('Tiny white bread eye',(sign2*.052,-.116,.028),(.063,.023,.093),e.color('FFF0D0'),parent,.014);e.cube('Tiny square pupil',(sign2*.052,-.13,.027),(.025,.016,.034),e.color('D92F31'),parent,.005)
 elif i in (2,12,13):
  tint=['C8B89E','E7CB77','B6A58E'][[2,12,13].index(i)];dust=e.color(tint)
  for j in range(5):
   x=(j-2)*(.09+.06*u);z=.91+.05*sin(j+f);blob('Arcade skid dust',(x,-.02*(j%2),z),(.11+.03*u,.05,.05+.035*u),dust)
 elif i==3:
  for j in [-1,1]:lightning(j*(.13+.12*u),1,.66)
 elif i==4:
  c=glow('A7EFE6',.78)
  for j in range(2):arc('Umbrella deflect side sweep',.26+.16*u+j*.08,-pi*.20,pi*.80,.95+j*.05,c,.031)
 elif i==5:
  for j in range(2):
   arc('Radio sound pressure ring',.14+.19*u+j*.13,0,2*pi,.94,glow('C5A6EE',.80),.021)
 elif i==6:
  for j in range(5):
   off=(j-2)*.065;pts=[((j-2)*(.13+.08*u),.25,.85),((j-2)*.10,.03,.96),(off,-.24,1.06)];e.tube('Mint suction streak',pts,.016,glow('B0F3E1',.75))
 elif i==7:puddle(f)
 elif i==8:
  p=e.empty('Spinning tin lid',(0,0,1),e.body);p.rotation_euler=(.21+u*.72,.32*u,.8*u)
  m=e.color('BCB6AF',.40,.24);e.cyl('Silver tin cap',(0,0,0),.33,.055,m,p,'z',.014);e.tube('Pull tab',[(0,-.10,.05),(-.10,0,.10),(0,.13,.10),(.10,0,.10),(0,-.10,.05)],.025,m,p)
 elif i==9:
  for j in range(3):
   pts=[(-.32,.10,.88+j*.08),(-.10,-.06,.93+j*.08),(.19,.04,1.05+j*.08),(.35,.14,1.07+j*.08)];e.tube('Curved fan gust ribbon',pts,.023,glow('B0E9DE',.78))
 elif i==10:
  yellow=e.color('F0C536',.26)
  for j in [-1,1]:
   blob('Flying paint glob',(j*(.13+.13*u),0,1+.15*sin(pi*u)),(.12,.10,.15),yellow);blob('Trailing small paint droplet',(j*.10,.08,.85),(.055,.045,.070),yellow)
 elif i==11:paper(f)
 elif i==14:
  for j in range(3):arc('Paper gust arc',.14+.11*j+.08*u,pi*.1,pi*1.3,.96+j*.035,glow('E8C68D',.72))
  for j in [-1,1]:e.poly('Paper flutter chip',[(j*.22,.95),(j*.27,1.09),(j*.13,1.13)],0,.022,e.color('CEAA71'),bev=.009)
 elif i==15:
  for j in [-1,1]:
   e.tube('Alarm vibration dash',[(j*.14,0,.95),(j*.24,0,1.12),(j*.37,0,1.19)],.023,glow('F2C53D'))
   e.tube('Alarm second beat',[(j*.27,.03,.85),(j*.38,.03,1.00)],.019,glow('F2C53D'))
 elif i==16:
  for j in [-1,0,1]:blob('Fizzy soda bubble',(j*(.13+.09*u),0,.91+.29*u-abs(j)*.07),(.075,.075,.075),glow('F5BB63',.70))
 elif i==17:
  for j in range(4):
   x=-.20+j*.14;z=.95+.10*sin(j+u*2);blob('Water jet droplet',(x,.02*j,z),(.085,.04,.04),glow('62C6E9',.85))
  e.tube('Nozzle water stream',[(-.36,0,1),(-.13,0,1.04),(.12,.02,.98),(.34,.04,.89)],.03,glow('A4E9FB',.80))
 elif i==18:
  for j,h in enumerate(['E9B341','E34F43','438DCA','7AB940']):
   t=j*pi/2;r=.17+.10*u;e.cyl('Raised colored gamepad cue',(r*cos(t),-.03,.99+r*sin(t)),.074,.043,glow(h),axis='y',r=.014)
  direction=1 if f%2 else -1;e.poly('Directional cue arrow',[(direction*.08,.95),(direction*.15,.99),(direction*.08,1.04)],-.08,.033,e.color('FFF0D0'),bev=.005)
def run():
 for i in map(int,e.a.ids.split(',')):
  d=os.path.join(e.OUT,'E%02d-%s'%(i,e.NAMES[i-1]));os.makedirs(d,exist_ok=True)
  for f in range(4):
   e.reset();build(i,f);e.setup_camera();target=Vector((0,0,1.0));e.cam.location=target+Vector((0,-2.5,1.2)).normalized()*2.9;e.cam.rotation_euler=(target-e.cam.location).to_track_quat('-Z','Y').to_euler();e.render(os.path.join(d,'fx-%02d.png'%f))
if __name__=='__main__':run()
