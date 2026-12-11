"""Pack original campaign sprites into a small soccer-only mobile atlas."""
from pathlib import Path
from PIL import Image,ImageFilter
import sys
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist/assets/ip/v2'
scale=[42,48,48,48,61,62,70,66]
specs=[
 ('green_zombie.png',128,[0,1,2,3],None),
 ('elites/trash-bag-v145.png',168,[1,2,3,4],None),
 ('elites/volume-bag-v145.png',168,[1,2,3,4],None),
 ('elites/water-bottle-v145.png',168,[1,2,3,4],None),
 ('big_zombie_hd.png',256,[0,1,2,3],None),
 ('trash_can_hd.png',256,[0,1,2,3],None),
 ('bosses/water_jug-v146.png',256,[1,2,1,3],'bosses/water_jug-right-v147.webp'),
 ('bosses/large_trash-v146.png',256,[1,2,1,3],'bosses/large_trash-right-v147.webp'),
]
def read(p):
 f=src/p
 return Image.open(f if f.exists() else src/Path(p).name).convert('RGBA')
N=96
out=Image.new('RGBA',(4*N,32*N))
for j,(fn,cell,rows,right) in enumerate(specs):
 im=read(fn)
 other=read(right) if right else None
 cells=[]
 for p,row in enumerate(rows):
  for f in [0,2,4,6]:
   atlas=other if other is not None and p==2 else im
   y=0 if atlas is other else row*cell
   tile=atlas.crop((f*cell,y,(f+1)*cell,y+cell))
   bounds=tile.getchannel('A').point(lambda a:255 if a>46 else 0).getbbox()
   if not bounds:
    tile=im.crop((0,rows[0]*cell,cell,(rows[0]+1)*cell));bounds=tile.getchannel('A').getbbox()
   cells.append((tile,bounds))
 med=sorted(b[3]-b[1] for _,b in cells[:12])[6]
 for k,(tile,b) in enumerate(cells):
  tile=tile.crop(b)
  r=min(86/tile.width,80/tile.height,scale[j]*1.22/med)
  tile=tile.resize((round(tile.width*r),round(tile.height*r)),Image.Resampling.LANCZOS)
  # Shared center/foot anchor; keep relative size changes during animation.
  out.alpha_composite(tile,(k%4*N+(N-tile.width)//2,(j*4+k//4)*N+79-tile.height))
out.save(root/'dist/soccer-roster.webp',quality=88,method=6)
