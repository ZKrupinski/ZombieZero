"""Resume render-only batches for the perspective revision. No publishing."""
import argparse, subprocess, concurrent.futures, json, time
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--workers',type=int,default=2);p.add_argument('--samples',type=int,default=16);p.add_argument('--only',choices=['walk','hit','brain','death']);p.add_argument('--shards',type=int,default=1);p.add_argument('--shard',type=int,default=0);a=p.parse_args()
O=Path(a.out).resolve();O.mkdir(parents=True,exist_ok=True);script=Path(__file__).with_name('zombie_modular.py').resolve()
jobs=[]
def add(kind,part,i,j):
 d=O/f'{kind}-{part}-{i:02d}-{j:02d}';jobs.append((kind,part,i,j,d))
add('walk','static',1,36)
for i in range(1,37,6):add('walk','body',i,min(36,i+5))
for kind in ('hit','death','brain'):
 for part,num,step in [('head',1,1),('brain',1,1),('hair',12,6),('face',36,6),('body',36,4)]:
  for i in range(1,num+1,step):add(kind,part,i,min(num,i+step-1))
jobs=[j for j in jobs if a.only is None or j[0]==a.only]
# Keep exact matching base-death reference for the wider cell calibration.
if a.only in (None,'death'):jobs.insert(0,('death','reference',1,1,O/'death-reference'))
# Split render jobs deterministically across CI workers with balanced estimated
# PNG counts. All shards use the same source, camera and sample count.
if a.shards>1:
 assert 0<=a.shard<a.shards
 def weight(j):
  kind,part,start,end,_=j;n=end-start+1
  if kind=='walk':return 170 if part=='static' else n*3*8*2
  if part=='reference':return 16
  if kind=='hit':return n*2*(2 if part=='body' else 1)
  if kind=='brain' and part in ('body','head','face'):return n*(2 if part=='body' else 1)
  return n*(13 if kind=='death' else 8)*(2 if part=='body' else 1)
 buckets=[[] for _ in range(a.shards)];loads=[0]*a.shards
 for j in sorted(jobs,key=weight,reverse=True):
  index=min(range(a.shards),key=lambda i:(loads[i],i));buckets[index].append(j);loads[index]+=weight(j)
 print('render shard',a.shard,'of',a.shards,'estimated loads',loads,flush=True)
 jobs=buckets[a.shard]

def run(j):
 kind,part,i,n,d=j;d.mkdir(exist_ok=True)
 marker=d/'COMPLETE.json'
 if marker.is_file():return ('already',d.name)
 log=d/'blender.log'
 cmd=['blender','-b','--factory-startup','-t','4','--python',str(script),'--','--out',str(d),'--size','192','--samples',str(a.samples),'--polish','--resume']
 if kind=='walk':cmd+=['--mode','catalog','--catalog-part',part]
 elif part=='reference':cmd+=['--mode','death','--death-wide']
 else:cmd+=['--mode',kind+'catalog','--death-part',part]
 cmd+=['--start',str(i),'--end',str(n)]
 start=time.time()
 with log.open('ab') as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
 # Blender may return success despite a Python error, so require generated metadata.
 if kind=='walk':ok=bool(list(d.glob('catalog_'+part+'_*.json')))
 elif part=='reference':ok=(d/'death_meta.json').exists() and len(list(d.glob('death_*_f*.png')))==16
 else:ok=(d/f'{kind}_{part}_{i:02d}_{n:02d}.json').exists()
 if not ok or r.returncode:raise RuntimeError(f'Failed {d.name} (see {log})')
 marker.write_text(json.dumps({'job':d.name,'seconds':round(time.time()-start,1)}));print('COMPLETED',d.name,flush=True);return ('rendered',d.name)
with concurrent.futures.ThreadPoolExecutor(max_workers=a.workers) as ex:
 for result in ex.map(run,jobs):print(*result,flush=True)
print('ALL BATCHES COMPLETE',len(jobs),flush=True)
