"""Pack the corrected 50 L soccer atlas at 2×, leaving other clubs untouched."""
from pathlib import Path
from PIL import Image, ImageFilter
import sys
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist/assets/ip/v2'
# Soccer intentionally uses three elite clubs, not the old green sprite or bosses.
scale=48
spec=('elites/volume-bag-v145.png',168,[1,2,3,4])
def read(p):
 f=src/p
 return Image.open(f if f.exists() else src/Path(p).name).convert('RGBA')
def trim_volume_bag_frame(tile):
 # Mirror the campaign's approved v253 white-bag alpha cleanup before
 # resampling. Preserve opaque pixels and every frame's original anchor.
 alpha=tile.getchannel('A')
 strong=alpha.point(lambda a:255 if a>=216 else 0)
 edge=strong.filter(ImageFilter.MaxFilter(3))
 alpha.putdata([
  a if a>=216 else max(0,round((a-90)*1.7)) if near else 0
  for a,near in zip(alpha.getdata(),edge.getdata())
 ])
 tile.putalpha(alpha)
 return tile

N=192
K=N/96
out=Image.new('RGBA',(4*N,4*N))
fn,cell,rows=spec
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
 tile=trim_volume_bag_frame(tile)
 tile=tile.crop(b)
 r=K*min(86/tile.width,80/tile.height,scale*1.22/med)
 tile=tile.resize((round(tile.width*r),round(tile.height*r)),Image.Resampling.LANCZOS)
 # Shared center/foot anchor; keep relative size changes during animation.
 out.alpha_composite(tile,(k%4*N+(N-tile.width)//2,(k//4)*N+round(79*K)-tile.height))
out.save(root/'dist/soccer-white-bag-v660.webp',lossless=True,method=6)
