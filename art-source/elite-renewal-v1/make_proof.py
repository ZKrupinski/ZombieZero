"""Create one silent, side-by-side 18-species animation proof from final RGBA atlas cells."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,subprocess,sys
root=Path(sys.argv[1]);out=Path(sys.argv[2]);m=json.loads((root/'manifest.json').read_text());models=m['models'];assert len(models)==18
W,H=1440,864;cols=6;cw=240;ch=252;fps=12
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',19);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',27)
atlases={}
for v in models:
 b=root/(v['id']+'-'+v['name']);atlases[v['id']]=(Image.open(b/'atlas.png').convert('RGBA'),Image.open(b/'critical.png').convert('RGBA'),Image.open(b/'signature-props.png').convert('RGBA'))
rows=['idle','front','left','right','attack','hit','death','critical'];dur=[1.0,1.0,1.0,1.0,2.1,1.0,1.1,1.1]
proc=subprocess.Popen(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(fps),'-i','-','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],stdin=subprocess.PIPE)
for row,seconds in zip(rows,dur):
 for n in range(round(seconds*fps)):
  frame=Image.new('RGB',(W,H),(24,30,37));d=ImageDraw.Draw(frame)
  d.text((24,18),'ZOMBIEZERO · NEW ELITES E01–E18 · '+row.upper(),font=title,fill='#F4F5FA')
  d.text((25,54),'True 3D sprite cells · enlarged proof on left · exact game 56 px full cell on right · staged / no gameplay',font=small,fill='#A8BACC')
  for i,v in enumerate(models):
   x=i%cols*cw;y=88+i//cols*ch;d.rounded_rectangle((x+8,y,x+cw-8,y+ch-10),12,fill=(40,49,60),outline=(68,81,96))
   d.text((x+16,y+8),v['id']+'  '+v['name'].replace('-',' ').upper(),font=font,fill='#E4EBF2')
   a,crit,fx=atlases[v['id']];phase=''
   if row=='attack':
    elapsed=n/fps*1000;length=v['attack']['frame_ms'];f=7
    for j,ms in enumerate(length):
     if elapsed<ms:f=j;break
     elapsed-=ms
    phase='TELEGRAPH' if f<3 else 'ACTIVE' if f<5 else 'RECOVERY'
   else:f=min(7,int(n*8/max(1,round(seconds*fps))))
   r=0 if row=='critical' else rows.index(row);sheet=crit if row=='critical' else a
   im=sheet.crop((f*168,r*168,(f+1)*168,(r+1)*168));large=im.resize((150,150),Image.Resampling.LANCZOS);thumb=im.resize((56,56),Image.Resampling.LANCZOS)
   frame.paste(large,(x+13,y+31),large);frame.paste(thumb,(x+173,y+110),thumb)
   contact=v.get('ground_contact_px',v['pivot']);line_y=y+110+contact[1]*56/168;d.line((x+174,line_y,x+229,line_y),fill=(97,115,130))
   if row=='attack' and 3<=f<=6:
    prop=fx.crop(((f-3)*96,0,(f-2)*96,96)).resize((56,56),Image.Resampling.LANCZOS)
    frame.paste(prop,(x+173,y+40),prop)
   d.text((x+16,y+204),phase or ('FRAME %d/8'%(f+1)),font=small,fill='#F6D17A' if phase=='ACTIVE' else '#B4C2D2')
   d.text((x+173,y+176),'56 px',font=small,fill='#9DB0C4')
  proc.stdin.write(frame.tobytes())
proc.stdin.close();assert proc.wait()==0
