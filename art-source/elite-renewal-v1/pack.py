from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import argparse,json,hashlib,zipfile,shutil
p=argparse.ArgumentParser();p.add_argument('--input',required=True);p.add_argument('--out',required=True);p.add_argument('--ids',default='all');p.add_argument('--preview-only',action='store_true');p.add_argument('--fx');p.add_argument('--sockets');a=p.parse_args()
source=Path(a.input);dst=Path(a.out);dst.mkdir(parents=True,exist_ok=True);sockets=json.loads(Path(a.sockets).read_text()) if a.sockets else {}
rows=['idle','front','left','right','attack','hit','death'];C=168
DATA=[
 ('spring-hop','toast fan',.65,.36,.60,5.5,'toast slot / independent slices','two toast objects, fan angle','Strike exposed toaster after pop'),
 ('zigzag steps','straight rush',.42,.32,.55,4.4,'lace and foot','fixed facing 1.5 body widths','Counter on landing'),
 ('charge and pause','electric dash',.85,.35,.78,6.5,'red/blue terminals','fixed lane single dash','Interrupt charge'),
 ('folded umbrella run','canopy deflection',.45,.85,.65,6.8,'canopy ribs','one reflected ball maximum','Use side/after fold'),
 ('rhythmic sidestep','pulse pair',.70,.72,.55,6.4,'speaker cones','two pulse rings max','Attack between pulses'),
 ('S sweep','brief suction cone',.60,.75,.65,6.2,'front inlet / lid','bounded near-ball attraction','Use outside inlet angle'),
 ('tilt waddle','milk spill',.65,.40,.65,6.8,'top fold','one puddle expires 1.5 s','Use outside wet patch'),
 ('tin can hop','lid pop ricochet',.45,.30,.60,4.8,'lid hinge and pull tab','one body-width leap','Strike on landing'),
 ('oscillating fan','wind sweep',.65,.75,.80,7.2,'rotor','one left-right sweep','Use edge of air arc'),
 ('handle wobble','paint splatter',.75,.45,.70,7.0,'lid / rim','two splatters max','Stay outside marked spots'),
 ('stop and pop','flutter decoy',.60,.55,.60,6.5,'paper slot','one-to-two translucent tissues, 0.8 s, never obscure ball','Counter between papers'),
 ('curved skate','slip and stumble',.40,.50,.90,5.0,'peel lobes / feet','one 1.25W slip','Strike during stumble'),
 ('rolling turn','rolling charge',.75,.60,.90,6.8,'tire tread','one fixed 2W lane roll','Evade lane; hit recovery'),
 ('gust lurch','folded bag shove',.58,.38,.65,6.0,'paper flap','one fixed direction shove','Hit after unfolds'),
 ('rhythmic pause','bell dash',.90,.28,.72,6.5,'bells / hammer','three rings then one 1W move','Read last ring'),
 ('slosh sidestep','fizz fan',.60,.42,.65,6.0,'straw / lid','three brief bubbles','Use gap between bubbles'),
 ('coil turn','water sweep',.75,.70,.78,7.5,'nozzle','single fixed-direction sweep','Evade locked arc'),
 ('button step combo','two-step dash',.80,.50,.72,7.0,'four controls / sticks','two directional steps with gap','Read glyphs; counter between steps')]
dirs=sorted(d for d in source.iterdir() if d.is_dir() and d.name.startswith('E'))
if a.ids!='all':dirs=[d for d in dirs if int(d.name[1:3]) in set(map(int,a.ids.split(',')))]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11)
def frame(d,r,f):return Image.open(d/f'{r}-{f:02d}.png').convert('RGBA')
def paste(canvas,im,xy):canvas.alpha_composite(im,dest=xy)
def sha(q):return hashlib.sha256(q.read_bytes()).hexdigest()
def cropalpha(im):return im.getchannel('A').getbbox()
def preview(dirs,output,actual=False):
 cols=6;W=238 if not actual else 88;H=225 if not actual else 92;sheet=Image.new('RGBA',(cols*W,((len(dirs)+cols-1)//cols)*H),(30,35,43,255));draw=ImageDraw.Draw(sheet)
 for j,d in enumerate(dirs):
  x=(j%cols)*W;y=(j//cols)*H;im=frame(d,'idle',0)
  if actual:
   im=im.resize((56,)*2,Image.Resampling.LANCZOS);paste(sheet,im,(x+(W-im.width)//2,y+2));draw.text((x+5,y+H-15),d.name[:3],font=small,fill='white')
  else:
   im=im.resize((204,204),Image.Resampling.LANCZOS);paste(sheet,im,(x+17,y));draw.text((x+12,y+H-23),d.name.replace('-',' ',1).upper(),font=font,fill='white')
 sheet.convert('RGB').save(output)
if a.preview_only:preview(dirs,dst/'preview.png');preview(dirs,dst/'actual-size.png',True);raise SystemExit
manifest={'status':'staged artwork; no gameplay implementation or release','cell':C,'cols':8,'rows':rows,'critical_strip':True,'models':[]}
for d in dirs:
 if not (d/'meta.json').is_file() or any(not (d/f'{r}-{f:02d}.png').is_file() for r in [*rows,'critical'] for f in range(8)):continue
 meta=json.loads((d/'meta.json').read_text());n=int(d.name[1:3]);info=DATA[n-1];out=dst/d.name;out.mkdir(exist_ok=True)
 atlas=Image.new('RGBA',(C*8,C*7));critical=Image.new('RGBA',(C*8,C))
 metrics=[];bad=[];unique={}
 for row,r in enumerate([*rows,'critical']):
  hashes=set()
  for f in range(8):
   im=frame(d,r,f);assert im.size==(C,C)
   b=cropalpha(im);hashes.add(hashlib.sha256(im.tobytes()).hexdigest())
   if b and (min(b[0],b[1],C-b[2],C-b[3])<1):bad.append((r,f,b))
   if not b and not (r in ('death','critical') and f==7):bad.append((r,f,'unexpected blank'))
   metrics.append({'row':r,'frame':f,'alpha_bounds':b})
   if r=='critical':paste(critical,im,(f*C,0))
   else:paste(atlas,im,(f*C,row*C))
  unique[r]=len(hashes)
 atlas.save(out/'atlas.png',optimize=True);critical.save(out/'critical.png',optimize=True)
 if (d/'model.blend').exists():shutil.copy2(d/'model.blend',out/'model.blend')
 # Eight pose keys; 0–2 anticipate, 3–4 active, 5–7 recovery. Timings derived
 # from approved chapter 16; gameplay must implement separately.
 meta.update({'frames':8,'attack':{'movement':info[0],'signature':info[1],'telegraph_s':info[2],'active_s':info[3],'recovery_s':info[4],'cooldown_s':info[5],'event_frame':3,'pose_phases':{'telegraph':[0,1,2],'active':[3,4],'recovery':[5,6,7]},'frame_ms':[round(info[2]*1000/3)]*3+[round(info[3]*500)]*2+[round(info[4]*1000/3)]*3,'socket':info[6],'event_proposal':info[7],'counterplay':info[8],'cancel_on_hit_before_event':True,'lock_facing_during_telegraph':True,'apply_once_per_ball':True,'runtime_status':'not implemented','effect_asset_status':'gimmick embedded in 3D pose; separate gameplay FX not yet supplied'},'qa':{'frame_bounds':metrics,'clipping_or_blank_errors':bad,'unique_pose_hashes':unique,'pixel_alpha_mode':'RGBA','transparent_ground':True},'sha256':{'atlas.png':sha(out/'atlas.png'),'critical.png':sha(out/'critical.png')}})
 if a.fx:
  fx_dir=Path(a.fx)/d.name;props=[fx_dir/f'fx-{f:02d}.png' for f in range(4)]
  if all(q.is_file() for q in props):
   strip=Image.new('RGBA',(96*4,96));bounds=[]
   for f,q in enumerate(props):
    im=Image.open(q).convert('RGBA');assert im.size==(96,96);b=im.getchannel('A').getbbox();assert b
    if min(b[0],b[1],96-b[2],96-b[3])<1:bad.append(('fx',f,b))
    bounds.append(b);paste(strip,im,(96*f,0))
   strip.save(out/'signature-props.png',optimize=True);meta['attack']['effect_asset_status']='separate 4-frame 96px RGBA 3D prop strip; runtime not implemented'
   meta['attack']['effect_strip']={'file':'signature-props.png','cols':4,'cell':96,'event_frame':3,'bounds':bounds}
   meta['sha256']['signature-props.png']=sha(out/'signature-props.png')
 event=sockets.get(meta['id'])
 if event:
  meta['ground_contact_px']=event['neutral_feet_contact_px']
  meta['attack']['active_pose_sockets']=event['sockets']
  meta['render_contract']={'source_cell':168,'full_cell_logical_px':56,'scale':1/3,'draw_origin_formula':'target_ground_xy - ground_contact_px * (56/168)','legacy_runtime':'current renderer maps whole 168px cell to 56px; new actor needs metadata ground anchor, not a changed collider','root_pivot_px':meta['pivot']}
 (out/'meta.json').write_text(json.dumps(meta,indent=2));manifest['models'].append({k:meta[k] for k in ['id','name','pivot','attack','qa','sha256','ground_contact_px','render_contract'] if k in meta})
complete=[source/(m['id']+'-'+m['name']) for m in manifest['models']]
if complete:
 preview(complete,dst/'preview.png');preview(complete,dst/'actual-size.png',True)
 # large sprite inspection, sampled 8 animation states at original texel scale
 sheet=Image.new('RGBA',(C*8,(C+22)*len(complete)),(33,39,45,255));draw=ImageDraw.Draw(sheet)
 for j,d in enumerate(complete):
  for k,(r,f) in enumerate([('idle',0),('front',3),('left',2),('right',5),('attack',3),('hit',1),('death',4),('critical',4)]):
   paste(sheet,frame(d,r,f),(k*C,j*(C+22)));draw.text((k*C+5,j*(C+22)+C),d.name[:3]+' '+r,font=small,fill='white')
 sheet.convert('RGB').save(dst/'motion-proof.png')
 (dst/'manifest.json').write_text(json.dumps(manifest,indent=2))
 print('PACKED',len(complete),'error cells',sum(len(m['qa']['clipping_or_blank_errors']) for m in manifest['models']))
else:print('NO COMPLETE ATLAS YET')
