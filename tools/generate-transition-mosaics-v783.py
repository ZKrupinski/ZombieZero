"""Build randomized tilted mosaic sheets from the approved v740 art only.
Run from the ZombieZero repository root: python tools/generate-transition-mosaics-v783.py
Every sheet is opaque: the rotated card corners have a dark gridded backing.
"""
import base64, hashlib, io, json, random, sys, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw
PATH=Path("dist/assets/ip/renewal-v2/transition")
COLS,ROWS,CELL=8,12,72
PALETTES=[(19,34,42),(22,32,47),(26,40,31),(39,29,43),(37,33,28),(18,39,42)]
ANGLES=(-9,-7,-5,-3,3,5,7,9)
REMOTE="https://raw.githubusercontent.com/ZKrupinski/ZombieZero/f8bb20baa3f0704ad3f36fce5a80258da643dcb2/"
def read(name,remote=False):
    return urllib.request.urlopen(REMOTE+str(PATH/name),timeout=30).read() if remote else (PATH/name).read_bytes()
def source_tiles(remote=False):
    info=json.loads(read("mosaics.json",remote))
    tiles={}
    for s in info["patterns"]:
        data=read(s["file"],remote)
        assert hashlib.sha256(data).hexdigest()==s["sha256"]
        im=Image.open(io.BytesIO(data)).convert("RGBA")
        for i,face in enumerate(s["order"]):
            x,y=(i%8)*CELL,(i//8)*CELL
            tiles.setdefault(face,im.crop((x,y,x+CELL,y+CELL)))
    assert set(tiles)==set(range(36))
    return info,tiles
def arrangement(rng):
    # Balanced and toroidal adjacency: the scrolling repeated texture never
    # places an identical face across a row, column or wrap seam.
    for attempt in range(3000):
        result=[]
        while len(result)<COLS*ROWS:
            group=list(range(36));rng.shuffle(group);result.extend(group)
        result=result[:COLS*ROWS]
        if all(result[y*COLS+x]!=result[y*COLS+(x+1)%COLS] and result[y*COLS+x]!=result[((y+1)%ROWS)*COLS+x] for y in range(ROWS) for x in range(COLS)):
            return result
    raise RuntimeError("no arrangement")
def build(n,tiles):
    rng=random.Random(783000+n*173)
    order=arrangement(rng)
    angles=[rng.choice(ANGLES) for _ in order]
    sheet=Image.new("RGB",(COLS*CELL,ROWS*CELL),PALETTES[n])
    draw=ImageDraw.Draw(sheet)
    for i,(face,angle) in enumerate(zip(order,angles)):
        x,y=i%COLS*CELL,i//COLS*CELL
        palette=PALETTES[n]
        base=tuple(min(255,v+rng.randrange(-3,5)) for v in palette)
        draw.rectangle((x,y,x+CELL-1,y+CELL-1),fill=base)
        draw.line((x,y,x+CELL-1,y),fill=tuple(v+7 for v in palette))
        draw.line((x,y,x,y+CELL-1),fill=tuple(v+7 for v in palette))
        draw.line((x+CELL-1,y,x+CELL-1,y+CELL-1),fill=tuple(max(0,v-7) for v in palette))
        draw.line((x,y+CELL-1,x+CELL-1,y+CELL-1),fill=tuple(max(0,v-7) for v in palette))
        # Keep the original square card, silhouette, tones and border, with
        # one padded high-quality rotation per face, never a runtime transform.
        tile=tiles[face].resize((62,62),Image.Resampling.LANCZOS)
        tile=tile.rotate(angle,Image.Resampling.BICUBIC,expand=True)
        tx=x+(CELL-tile.width)//2;ty=y+(CELL-tile.height)//2
        sheet.paste(tile,(tx,ty),tile)
    out=io.BytesIO();sheet.save(out,format="WEBP",quality=88,method=6);data=out.getvalue()
    meta={"file":f"face-mosaic-v783-{n}.webp","size":len(data),"sha256":hashlib.sha256(data).hexdigest(),"order":order,"angles":angles,"palette":PALETTES[n]}
    return data,meta
def main():
    remote="--remote" in sys.argv
    info,tiles=source_tiles(remote)
    if remote:
        n=int(sys.argv[-1]);data,m=build(n,tiles)
        print(json.dumps({"meta":m,"base64":base64.b64encode(data).decode()}))
        return
    patterns=[]
    for n in range(len(PALETTES)):
        data,m=build(n,tiles)
        (PATH/m["file"]).write_bytes(data);patterns.append(m)
    (PATH/"mosaics-v783.json").write_text(json.dumps({"version":783,"source":info["source"],"looks":info["looks"],"cols":COLS,"rows":ROWS,"cell":CELL,"patterns":patterns},indent=2)+"\n")
if __name__=="__main__": main()
