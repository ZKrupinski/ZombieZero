"""Export actual first active pose sockets from 3D geometry; no live gameplay code."""
import importlib.util,pathlib,json,os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
path=pathlib.Path(__file__).with_name('build_elites_latest.py')
if not path.exists():path=path.with_name('build_elites.py')
spec=importlib.util.spec_from_file_location('elite',path);e=importlib.util.module_from_spec(spec);spec.loader.exec_module(e)
names=['Brown crust','Cream rubber toe cap','Colored terminal','Raised canopy seam','Speaker dark cone','Wide black bumper slot','Rolled carton seam','Bent lid disc','Central green hub','Paint surface','Fluttering tissue ribbon','Golden peel curved lobe','Thick tire sidewall','Serrated folded top flap','Yellow alarm bell','Striped straw segment','Dark nozzle hole','Colored face button']
events={}
for i in map(int,e.a.ids.split(',')):
 e.reset();e.BUILD[i-1]();e.build_shards(i);e.setup_camera()
 baseline={o.name:(o.location.copy(),o.rotation_euler.copy(),o.scale.copy(),o.hide_render) for o in e.root.children_recursive};baseline[e.root.name]=(e.root.location.copy(),e.root.rotation_euler.copy(),e.root.scale.copy(),e.root.hide_render)
 e.pose(i,'idle',0,baseline)
 contacts=[]
 for o in [x for x in e.root.children_recursive if x.name.startswith('Round-edge rectangular foot')]:
  pts=[o.matrix_world@Vector(q) for q in o.bound_box];floor=min(p.z for p in pts);low=[p for p in pts if abs(p.z-floor)<.0001];center=sum(low,Vector())/len(low);uv=world_to_camera_view(e.scene,e.cam,center);contacts.append({'world':[round(float(x),4) for x in center],'cell_px':[round(uv.x*168,2),round((1-uv.y)*168,2)]})
 center=[round(sum(v['cell_px'][k] for v in contacts)/len(contacts),2) for k in range(2)]
 e.pose(i,'attack',3,baseline)
 matches=[o for o in e.root.children_recursive if o.name.startswith(names[i-1]) and o.type in ('MESH','CURVE')]
 if i==16:matches=matches[-1:]
 sockets=[]
 for o in matches:
  v=sum((Vector(q) for q in o.bound_box),Vector())/8;p=o.matrix_world@v;uv=world_to_camera_view(e.scene,e.cam,p);sockets.append({'part':o.name,'cell_px':[round(uv.x*168,2),round((1-uv.y)*168,2)],'world':[round(float(x),4) for x in p]})
 if not sockets:raise RuntimeError('no sockets '+str(i))
 events['E%02d'%i]={'frame':3,'clip':'attack','cell':168,'pivot':e.pivot,'neutral_feet_contact_px':center,'individual_feet_contacts':contacts,'direction_world':[0,-1,0],'projection':'V26-derived fixed front elevated perspective','sockets':sockets,'runtime_status':'not implemented; actual modeled part centers to calibrate when integrating; transform by actor direction'}
with open(os.path.join(e.OUT,'signature-sockets.json'),'w') as f:json.dump(events,f,indent=2)
print('S O C K E T S',len(events))
