#!/usr/bin/env python3
"""Motion QA reel rendered exclusively from decoded staged atlases; no tweening."""
import json,subprocess,math,argparse
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
P=argparse.ArgumentParser();P.add_argument('--deliverable',default='deliverable');P.add_argument('--out',default='Boss_Motion_Preview.mp4');A=P.parse_args()
root=Path(A.deliverable)/'runtime';index=json.loads((root/'manifest.json').read_text())
actors=[]
for f in index['files']:
 m=json.loads((root/f['manifest']).read_text());a={k:Image.open(root/v['file']).convert('RGBA') for k,v in m['atlases'].items()}
 actors.append((m,a))
cw=264;ch=242;cols=4;rows=(len(actors)+cols-1)//cols;W=cols*cw;H=70+rows*ch
if H%2:H+=1
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=ImageFont.truetype(font,16);t=ImageFont.truetype(bold,27);sm=ImageFont.truetype(font,13)
clip_map={'idle':('main',0),'front':('main',1),'left':('main',2),'right':('right',0),'attack':('actions',0),'special_b':('actions',1),'hit':('main',3),'death':('main',4),'critical':('actions',2)}
labels={'idle':'IDLE','front':'FRONT WALK','left':'TRUE LEFT 3D WALK','right':'TRUE RIGHT 3D WALK','attack':'SIGNATURE ACTION A','special_b':'SIGNATURE ACTION B','hit':'HIT EXPRESSION','death':'NORMAL DEATH • PART SCATTER','critical':'CRITICAL DEATH • PART SCATTER'}
fps=20
proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-video_size',f'{W}x{H}','-r',str(fps),'-i','-','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',A.out],stdin=subprocess.PIPE)
def frame_for(meta,clip,ms):
 c=meta['clips'][clip];times=c.get('frame_ms',[1000/c.get('fps',10)]*8);i=0
 if c.get('loop'):ms=ms%sum(times)
 for j,x in enumerate(times):
  if ms<x:return j
  ms-=x
 return 7
for clip,duration in [('idle',.9),('front',1),('left',.9),('right',.9),('attack',3.7),('special_b',3.7),('hit',.55),('death',.85),('critical',.85)]:
 for fi in range(round(duration*fps)):
  image=Image.new('RGB',(W,H),'#24352f');d=ImageDraw.Draw(image);d.rectangle((0,0,W,69),fill='#182723');d.text((20,6),'ZOMBIE ZERO • NEW BOSS MOTION QA',font=t,fill='#f1e1bd');d.text((20,44),labels[clip]+'  | actual atlas frames • fixed pivot • not live gameplay',font=sm,fill='#dfd9be')
  for i,(m,a) in enumerate(actors):
   x=(i%cols)*cw;y=70+(i//cols)*ch;d.rounded_rectangle((x+5,y+4,x+cw-5,y+ch-5),10,fill='#4b5741')
   d.text((x+10,y+8),m['id']+' '+m['name'],font=f,fill='#f3e6cd')
   kind,row=clip_map[clip];k=frame_for(m,clip,fi*1000/fps);cell=256
   im=a[kind].crop((k*cell,row*cell,(k+1)*cell,(row+1)*cell))
   # Test real game display width/height with stable pivot (no per-frame crop)
   scale=m['suggested_cell_scale_at_game_height']
   # All cards have a fixed preview scale adjustment only if necessary to fit the card.
   scale=min(scale,.84)
   size=int(cell*scale);im=im.resize((size,size),Image.Resampling.LANCZOS)
   pivot=m['pivot'];gx=x+cw//2;gy=y+ch-28;xx=round(gx-pivot[0]*scale);yy=round(gy-pivot[1]*scale)
   image.paste(im,(xx,yy),im)
   d.text((x+12,y+ch-21),f'frame {k+1}/8 • {m["proposed_game_height_px"]} px target',font=sm,fill='#dcdcc5')
  proc.stdin.write(image.tobytes())
proc.stdin.close();rc=proc.wait()
if rc:raise SystemExit(rc)
