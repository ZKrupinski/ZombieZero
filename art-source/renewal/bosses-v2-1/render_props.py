"""Render isolated signature prop sprites using the same physical material library.
Run with Blender -- --out frames --ids B01,... --samples 32 --size 128.
"""
import os,sys,math,importlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import render_bosses as m
from mathutils import Vector
from math import pi
def build(id,variant):
 root=m.empty('detachable signature prop')
 if id=='B01':
  m.junk('chilled recyclable',(0,0,0),'bottle',[m.BLUE,m.TEAL,m.PURPLE][variant],root,scale=2.4)
  for x,z in [(-.21,.12),(.18,.18),(0,-.36)]:m.cube('ice patch',(x,-.31,z),(.10,.06,.16),m.WHITE,root,.028)
 elif id=='B02':
  # Screen-signal plate: 3D colored segmented effect, can be composited ADD at runtime.
  color=[m.YELLOW,m.TEAL,m.MAGENTA][variant]
  for i in range(3):m.cube('colored pulse segment',(0,0,(i-1)*.25),(.80-i*.13,.19,.18),color,root,.055)
 elif id=='B03':m.junk('vended drink',(0,0,0),'bottle',[m.ORANGE,m.BLUE,m.PURPLE][variant],root,scale=2.7)
 elif id=='B04':
  m.cube('compressed waste lock',(0,0,0),(.78,.78,.78),m.TAN,root,.10)
  for x,z,c in [(-.18,.15,m.BLUE),(.23,-.11,m.RED),(.0,-.24,m.CREAM)]:m.plate('scrap',x,-.415,z,.23,.16,c,root,.018)
 elif id=='B05':
  m.junk('spin wash trash',(0,0,0),'can',m.RED,root,scale=2.0)
  for x in [-.20,.20]:m.sphere('foam bubble',(x,-.22,.28),.14,m.WHITE,root)
 elif id=='B06':m.junk('discarded crate',(0,0,0),'box',m.TAN,root,scale=2.2);m.plate('packing tape',0,-.37,0,.18,.67,m.CREAM,root,.025)
 elif id=='B07':m.sphere('rolling gumball',(0,0,0),.52,[m.MAGENTA,m.YELLOW,m.BLUE][variant],root)
 elif id=='B08':
  m.rod('note stem',(.09,0,-.23),(.09,0,.42),.07,m.YELLOW,root);m.rod('note flag',(.09,0,.42),(.36,0,.26),.065,m.YELLOW,root);m.sphere('music note head',(-.08,0,-.24),.22,m.YELLOW,root,scale=(1,.6,.67))
 elif id=='B09':
  m.junk('swept can',(0,0,0),'can',m.BLUE,root,scale=1.8);m.junk('swept carton',(.31,0,-.18),'box',m.TAN,root,scale=1.15)
 elif id=='B10':
  m.cube('tiny mascot head',(0,0,.23),(.69,.58,.60),m.GREEN,root,.09);m.cube('tiny mascot hair',(0,0,.51),(.70,.58,.16),m.BROW,root,.03);m.cube('tiny mascot body',(0,0,-.23),(.44,.35,.39),m.RED,root,.055)
  for x in [-.18,.18]:m.plate('ivory eye',x,-.307,.28,.24,.27,m.IVORY,root,.05);m.plate('red pupil',x,-.36,.28,.075,.075,m.PUPIL,root,.01)
  m.plate('tiny nose',0,-.37,.16,.16,.11,m.NOSE,root,.024)
 elif id=='B11':
  m.cube('small tan suitcase',(0,0,0),(.93,.55,.76),m.CREAM,root,.11);m.plate('center strap',-.23,-.30,0,.13,.73,m.BROWN,root,.035);m.plate('center strap',.23,-.30,0,.13,.73,m.BROWN,root,.035)
  for x in [-.18,.18]:m.rod('handle supports',(x,0,.34),(x,0,.50),.055,m.BROWN_D,root)
  m.rod('handle',(-.18,0,.50),(.18,0,.50),.055,m.BROWN_D,root)
 elif id=='B12':
  ice=m.mat('chilly shard','94D3EA',.24)
  m.cyl('hex ice shard',(0,0,0),.27,.91,ice,root,verts=6,r2=.04)
  m.cube('ice sparkle',(.25,0,-.12),(.14,.13,.29),m.WHITE,root,.018)
 return root
for id in m.A.ids.split(','):
 folder=os.path.join(m.A.out,id);os.makedirs(folder,exist_ok=True)
 for variant in range(3 if id in ['B01','B02','B03','B07'] else 1):
  m.reset_scene();m.materials();root=build(id,variant)
  s,cam=m.setup_scene(128)
  # brighter than the full-size parent and fixed centered pivot for free-rotation sprite
  target=Vector((0,0,.06));d=3.8;cam.location=target+Vector((0,-d*math.cos(math.radians(28)),d*math.sin(math.radians(28))));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
  for i in range(8):
   f=os.path.join(folder,f'prop{variant}_{i:02}.png')
   if os.path.isfile(f) and os.path.getsize(f)>128:continue
   if id=='B07':
    # Gumball ball itself is symmetric; tiny true revolving top decal marks spin.
    if i==0:m.plate('candy shine dot',0,-.505,.22,.09,.085,m.WHITE,root,.03,d=.025)
   root.rotation_euler=(i*pi/9,i*pi/4,i*pi/7);m.bpy.context.view_layer.update();m.draw_frame(s,f)
 print('PROP_DONE',id,flush=True)
