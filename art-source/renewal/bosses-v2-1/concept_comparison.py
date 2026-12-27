"""Technical QA contact sheet from untouched approved concepts and final actual atlases."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
root=Path(__file__).resolve().parent
names=['exec-0580b474-997f-43d2-b1b0-0b461c87bc42.png','exec-0302f118-1310-4099-a1de-203924dd4b09.png','exec-6444f644-070b-4a15-a0cd-73e84f6a0431.png']
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
f=ImageFont.truetype(font,14);b=ImageFont.truetype(font,20)
for batch,name in enumerate(names):
 src=Image.open(root.parent/'generated_images'/name).convert('RGB')
 canvas=Image.new('RGB',(1260,780),'#e7eeeb');d=ImageDraw.Draw(canvas)
 d.text((20,15),'BOSS V2.1  /  approved concept vs. actual game-resolution sprites',font=b,fill='#24362d')
 for i in range(4):
  idx=batch*4+i+1;id=f'B{idx:02}';p=root/'deliverable/runtime'/id
  if not(p/'manifest.json').exists():continue
  m=json.loads((p/'manifest.json').read_text())
  x=15+(i%2)*625;y=60+(i//2)*350
  d.rounded_rectangle((x,y,x+607,y+337),radius=12,fill='#f8faf8',outline='#c7d1cd',width=1)
  d.text((x+14,y+10),id+'  '+m['name'],font=b,fill='#25382e')
  quad=src.crop(((i%2)*768,(i//2)*512,(i%2+1)*768,(i//2+1)*512))
  quad.thumbnail((315,250),Image.Resampling.LANCZOS);canvas.paste(quad,(x+7,y+43))
  main=Image.open(p/f'{id}_main.webp').convert('RGBA');right=Image.open(p/f'{id}_right.webp').convert('RGBA')
  scale=m['suggested_cell_scale_at_game_height'];sz=round(256*scale)
  for j,(img,clip,label) in enumerate(((main,1,'Front'),(right,0,'Right'))):
   sprite=img.crop((0,clip*256,256,clip*256+256)).resize((sz,sz),Image.Resampling.LANCZOS)
   cx=x+315+j*138;fy=y+252
   px=round(cx+69-m['pivot'][0]*scale);py=round(fy-m['pivot'][1]*scale)
   d.line((cx+3,fy,cx+135,fy),fill='#8eaa9a',width=1);canvas.paste(sprite,(px,py),sprite);d.text((cx+38,y+273),label,font=f,fill='#334d40')
  d.text((x+25,y+299),'Approved design',font=f,fill='#334d40')
  d.text((x+321,y+300),'Rendered at proposed game scale',font=f,fill='#334d40')
 canvas.save(root/'deliverable/qa'/f'Boss_Concept_Comparison_{batch+1}.png')
