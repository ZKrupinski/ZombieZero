"""Copy the exact approved first idle cel of all 30 added enemy families into one lossless cabinet atlas."""
import hashlib,json,re
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1];DIST=ROOT/'dist';OUT=DIST/'assets/ui/crane-codex-v798';OUT.mkdir(exist_ok=True)
catalog=json.loads(re.search(r'const catalog=Object.freeze\((.*?)\);',(DIST/'new-enemy-runtime.js').read_text()).group(1))
models=list(catalog);assert models==[f'E{i:02}' for i in range(1,19)]+[f'B{i:02}' for i in range(1,13)]
sheet=Image.new('RGBA',(6*256,5*256))
for i,id in enumerate(models):
 c=catalog[id];im=Image.open(DIST/c['files']['main']).convert('RGBA');cell=im.crop((0,0,c['cell'],c['cell']))
 assert cell.getchannel('A').getbbox()
 sheet.paste(cell,(i%6*256+(256-c['cell'])//2,i//6*256+(256-c['cell'])//2))
p=OUT/'models.webp';sheet.save(p,'WEBP',lossless=True,method=6,exact=True)
print(p.name,p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
