"""Independent validation against original approved Git assets after pack."""
import argparse,io,json,subprocess
from pathlib import Path
from PIL import Image
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--base',default='HEAD');P.add_argument('--out',type=Path);A=P.parse_args()
ROOT=Path(__file__).resolve().parents[2];R=ROOT/'dist/assets/ip/renewal-v2'
stats={'files':0,'changed_art_files':0,'exact_alpha_files':0,'exact_mask_files':0,'old_bytes':0,'new_bytes':0,'decoded_bytes':0,'logical_cels':0}
def baseline(path):return subprocess.check_output(['git','show',f'{A.base}:{path.relative_to(ROOT)}'],cwd=ROOT)
def verify(path,mask=False):
 old_bytes=baseline(path);new_bytes=path.read_bytes();old=Image.open(io.BytesIO(old_bytes)).convert('RGBA');new=Image.open(path).convert('RGBA')
 assert new.size==old.size,('dimensions changed',path);assert new.getchannel('A').tobytes()==old.getchannel('A').tobytes(),('alpha changed',path)
 if mask:assert old_bytes==new_bytes,('mask bytes changed',path);stats['exact_mask_files']+=1
 else:
  if old_bytes!=new_bytes:stats['changed_art_files']+=1
  delta=np.abs(np.asarray(old).astype(np.int16)[:,:,:3]-np.asarray(new).astype(np.int16)[:,:,:3]);active=np.asarray(old.getchannel('A'))>=128
  if old_bytes!=new_bytes and active.any():assert float(delta[active].mean())>.1,('not materially changed',path)
 stats['files']+=1;stats['exact_alpha_files']+=1;stats['old_bytes']+=len(old_bytes);stats['new_bytes']+=len(new_bytes);stats['decoded_bytes']+=new.width*new.height*4
for kind in ['walk','hit','brain','death']:
 d=R/kind;mp=d/('manifest.json' if kind=='walk' else kind+'_manifest.json');m=json.loads(mp.read_text());prior=json.loads(baseline(mp))
 recs=[(m[k],prior[k]) for k in ['head','face','hair']]+[(v,prior['body'][k]) for k,v in m['body'].items()] if kind=='walk' else [(v,prior['packs'][k]) for k,v in m['packs'].items()]
 for rec,old in recs:
  assert rec['entries']==old['entries'] and rec['size']==old['size'],(kind,rec['file'],'geometry changed');stats['logical_cels']+=len(rec['entries']);verify(d/rec['file'])
  if rec.get('mask_file'):verify(d/rec['mask_file'],True)
el=R/'elites-new';m=json.loads((el/'manifest.json').read_text())
for model in m['models']:
 d=el/(model['id']+'-'+model['name'])
 for name in ['atlas.png','critical.png','signature-props.png']:verify(d/name)
 stats['logical_cels']+=68
b=R/'bosses-new';m=json.loads((b/'manifest.json').read_text())
for id in m['boss_ids']:
 meta=json.loads((b/id/'manifest.json').read_text())
 for rec in meta['atlases'].values():verify(b/rec['file']);stats['logical_cels']+=8*len(rec['rows'])
print(json.dumps(stats,indent=2))
if A.out:A.out.write_text(json.dumps(stats,indent=2)+'\n')
