"""Pack, validate and copy candidate resources only after all raw render jobs finish."""
import argparse, subprocess, json, shutil, sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--raw',required=True,type=Path);p.add_argument('--out',required=True,type=Path);a=p.parse_args()
raw=a.raw.resolve();out=a.out.resolve();tools=Path(__file__).resolve().parent
assert len(list(raw.glob('walk-*/COMPLETE.json')))==7
for kind in ('hit','brain','death'):
 assert len([x for x in raw.glob(f'{kind}-*/COMPLETE.json') if x.parent.name!='death-reference'])==19, (kind,len(list(raw.glob(f'{kind}-*/COMPLETE.json')))) # head+brain+2 hair+6 face+9 body
assert (raw/'death-reference/COMPLETE.json').exists()
out.mkdir(parents=True,exist_ok=True)
# Preserve prior exact optimization/packer naming, but build in a separate candidate folder.
def call(name,*args):subprocess.run([sys.executable,str(tools/name),*map(str,args)],check=True)
walk=out/'pack01-36-polished';call('pack_catalog.py','--static',raw/'walk-static-01-36','--body',*sorted(raw.glob('walk-body-*')),'--out',walk,'--cell',128,'--verify')
for kind in ('hit','brain','death'):
 dst=out/f'{kind}_modular_full_pack';opts=['--reference',raw/'death-reference'] if kind=='death' else []
 call('pack_motion_catalog.py','--action',kind,'--batch',*[p.parent for p in sorted(raw.glob(f'{kind}-*/COMPLETE.json')) if p.parent.name!='death-reference'],'--out',dst,'--walking-manifest',walk/'manifest.json',*opts)
 if kind=='death':call('add_burst_atlas.py',dst)
call('optimize_atlases_v16.py','--source-root',out,'--out',out/'optimized_v18')
print('PACK COMPLETE',out/'optimized_v18')
