"""Offline source NPR render to resumable isolated batch directories.
Run on cloud or bounded isolated CI shards. Same cameras and poses.
"""
import argparse,json,os,subprocess,concurrent.futures,time,math
from pathlib import Path
from illustrative_plan import enemy_plan,basic_plan
R=Path(__file__).resolve().parents[2]
A=argparse.ArgumentParser();A.add_argument('--out',required=True,type=Path);A.add_argument('--workers',type=int,default=3);A.add_argument('--samples',type=int,default=10);A.add_argument('--threads',type=int,default=2);A.add_argument('--only',choices=['basic','elite','boss','props']);A.add_argument('--shards',type=int,default=1);A.add_argument('--shard',type=int,default=0);args=A.parse_args();OUT=args.out.resolve();OUT.mkdir(parents=True,exist_ok=True)
assets=R/'dist/assets/ip/renewal-v2'
ep=OUT/'enemy-plan.json';bp=OUT/'basic-plan.json'
if not ep.exists():ep.write_text(json.dumps(enemy_plan(assets),indent=2))
if not bp.exists():bp.write_text(json.dumps(basic_plan(assets),indent=2))
names=set(json.loads(bp.read_text()));enemies=json.loads(ep.read_text())['plan']
print('source beauty cels',len(names),sum(map(len,enemies.values())),flush=True)
jobs=[]
def add(kind,name,cmd,d,weight):
 if args.only not in (None,kind):return
 jobs.append((kind,name,cmd,d,weight))
base_script=R/'tools/renewal/zombie_modular.py';elite_script=R/'art-source/elite-renewal-v1/build_elites.py';boss_script=R/'art-source/renewal/bosses-v2-1/render_bosses.py';props_script=R/'art-source/renewal/bosses-v2-1/render_signature_props_v752.py'
def basic(kind,part,first,last):
 d=OUT/'basic'/kind/f'{part}-{first:02d}-{last:02d}'
 cmd=['--python',str(base_script),'--','--out',str(d),'--size','192','--samples',str(args.samples),'--polish','--resume','--start',str(first),'--end',str(last)]
 if kind=='walk':cmd+=['--mode','catalog','--catalog-part',part]
 else:cmd+=['--mode',kind+'catalog','--death-part',part]
 tags={'head':['HEAD'],'brain':['BRAIN'],'face':[f'A{i:02d}' for i in range(first,last+1)],'hair':[f'H{i:02d}' for i in range(first,last+1)],'body':[f'C{i:02d}' for i in range(first,last+1)]}[part]
 weight=sum(1 for fn in names if any(fn.startswith(t+'_') for t in tags) and ((kind=='walk' and ('_front' in fn or '_left' in fn or '_right' in fn)) or (kind=='death' and ('_normal' in fn or '_critical' in fn)) or (kind in ('hit','brain') and '_'+kind+'_' in fn)))
 add('basic',f'{kind}-{part}-{first:02d}-{last:02d}',cmd,d,max(3,weight*.40))
for start in range(1,37,3):basic('walk','body',start,min(36,start+2))
for part,maximum,step in [('head',1,1),('face',36,12),('hair',12,6)]:
 for start in range(1,maximum+1,step):basic('walk',part,start,min(maximum,start+step-1))
for kind in ('hit','brain','death'):
 for part,maximum,step in [('head',1,1),('brain',1,1),('hair',12,6),('face',36,6),('body',36,3)]:
  for start in range(1,maximum+1,step):basic(kind,part,start,min(maximum,start+step-1))
for n in range(1,19,2):
 ids=','.join(map(str,range(n,min(18,n+1)+1)));d=OUT/'elite'/f'E{n:02d}'
 add('elite',f'elite-{ids}',['--python',str(elite_script),'--','--out',str(d),'--ids',ids,'--samples',str(args.samples),'--size','168','--threads',str(args.threads)],d,sum(len(enemies[f'E{i:02d}']) for i in range(n,min(18,n+1)+1)))
for n in range(1,13):
 id=f'B{n:02d}';d=OUT/'boss'/id
 add('boss',id,['--python',str(boss_script),'--','--out',str(d),'--ids',id,'--samples',str(args.samples),'--size','256','--render-percent','125','--threads',str(args.threads)],d,len(enemies[id])*1.2)
for prefix,num in [('E',18),('B',12)]:
 for n in range(1,num+1,3):
  ids=','.join(f'{prefix}{i:02d}' for i in range(n,min(num,n+2)+1));d=OUT/'props'/f'{prefix}{n:02d}'
  weight=sum(4 if id.startswith('E') else 24 if id in ('B01','B02','B03','B07') else 8 for id in ids.split(','))*.72
  add('props',f'props-{ids}',['--python',str(props_script),'--','--out',str(d),'--ids',ids,'--samples',str(args.samples),'--threads',str(args.threads)],d,weight)
assert args.shards>=1 and 0<=args.shard<args.shards
if args.shards>1:
 groups=[[] for _ in range(args.shards)];loads=[0.]*args.shards
 for j in sorted(jobs,key=lambda q:(-q[-1],q[1])):
  i=min(range(args.shards),key=lambda k:(loads[k],k));groups[i].append(j);loads[i]+=j[-1]
 print('weighted shard loads',loads,flush=True);jobs=groups[args.shard]
else:
 groups={k:[j for j in jobs if j[0]==k] for k in ('basic','elite','boss','props')};jobs=[]
 for i in range(max(map(len,groups.values()))):
  for g in groups.values():
   if i<len(g):jobs.append(g[i])
def run(job):
 kind,name,cmd,d,_=job;d.mkdir(parents=True,exist_ok=True);marker=d/'NPR_COMPLETE.json'
 if marker.exists():return
 env=os.environ.copy();env['ZZ_ILLUSTRATIVE_NPR']='1';env['ZZ_RENDER_THREADS']=str(args.threads)
 if kind=='basic':env['ZZ_NPR_FRAME_PLAN']=str(bp)
 start=time.monotonic();log=d/'blender.log'
 with log.open('wb') as f:r=subprocess.run(['blender','-b','--factory-startup','-t',str(args.threads),*cmd],env=env,stdout=f,stderr=subprocess.STDOUT,cwd=R)
 text=log.read_text(errors='replace')
 if r.returncode or 'Traceback (most recent call last)' in text:raise RuntimeError(f'{name} failed, see {log}')
 count=len(list(d.rglob('*.png')))
 marker.write_text(json.dumps({'kind':kind,'name':name,'seconds':round(time.monotonic()-start,1),'rendered_png':count}))
 print('NPR',name,'done',count,'png',round(time.monotonic()-start,1),'s',flush=True)
print('jobs',len(jobs),'workers',args.workers,'threads',args.threads,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
 for result in ex.map(run,jobs):pass
print('NPR RENDER COMPLETE',flush=True)
