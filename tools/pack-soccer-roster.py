"""Pack the original elite sprites at 2× without the old mobile downsample."""
from pathlib import Path
from PIL import Image
import sys
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist/assets/ip/v2'
# Soccer intentionally uses three elite clubs, not the old green sprite or bosses.
scale=[48,48,48]
specs=[
 ('elites/trash-bag-v145.png',168,[1,2,3,4]),
 ('elites/volume-bag-v145.png',168,[1,2,3,4]),
 ('elites/water-bottle-v145.png',168,[1,2,3,4]),
]
def read(p):
 f=src/p
 return Image.open(f if f.exists() else src/Path(p).name).convert('RGBA')
N=192
K=N/96
out=Image.new('RGBA',(4*N,len(specs)*4*N))
for j,(fn,cell,rows) in enumerate(specs):
 im=read(fn)
 cells=[]
 for row in rows:
  for f in [0,2,4,6]:
   y=row*cell
   tile=im.crop((f*cell,y,(f+1)*cell,y+cell))
   bounds=tile.getchannel('A').point(lambda a:255 if a>46 else 0).getbbox()
   if not bounds:
    tile=im.crop((0,rows[0]*cell,cell,(rows[0]+1)*cell));bounds=tile.getchannel('A').getbbox()
   cells.append((tile,bounds))
 med=sorted(b[3]-b[1] for _,b in cells[:12])[6]
 for k,(tile,b) in enumerate(cells):
  tile=tile.crop(b)
  r=K*min(86/tile.width,80/tile.height,scale[j]*1.22/med)
  tile=tile.resize((round(tile.width*r),round(tile.height*r)),Image.Resampling.LANCZOS)
  # Shared center/foot anchor; keep relative size changes during animation.
  out.alpha_composite(tile,(k%4*N+(N-tile.width)//2,(j*4+k//4)*N+round(79*K)-tile.height))
out.save(root/'dist/soccer-roster.webp',quality=96,alpha_quality=100,method=6)
