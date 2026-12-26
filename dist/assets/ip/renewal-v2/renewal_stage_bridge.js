/* Local opt-in stage adapter: ?renewal=1. Public release unchanged.
 * Only visual paths of the canonical green mascot. No RNG, HP, score, storage,
 * unlock, combat timing, collision, scene traversal, or input state modifications. */
(function(global){
'use strict';
const params=new URLSearchParams(location.search);
let parentEnabled=false;
try{parentEnabled=global.parent!==global&&global.parent.ZZRenewalBridge?.enabled===true;}catch{}
const enabled=params.get('renewal')==='1'||parentEnabled;
const headStacks=params.get('renewalHeads')==='1';
const packedCohort=params.get('renewalPacked')==='1';
const base=new URL('assets/ip/renewal-v2/',location.href);
const src=(kind,name)=>new URL(kind+'/'+name,base).href;
const plans=new Map();let active=null,loadingManifests=null,soccer=null,lastFailure=null;
const green=z=>!!z&&!z.boss&&(z.form??0)===0&&!Number.isInteger(z.eliteKind);
const modeIndex={campaign:0,mini:1,fortress:2,endless:0};
function wardrobeBank(number,mode){
 const ordinal=mode==='endless'?Math.max(1,number-50):Math.max(1,number);
 const bank=((ordinal-1+(modeIndex[mode]||0))%3+3)%3;
 return Array.from({length:12},(_,i)=>bank*12+i+1);
}
async function json(kind,name){
 const url=src(kind,name),r=await fetch(url,{cache:'force-cache'});
 if(!r.ok)throw Error('Renewal '+kind+' manifest '+r.status);
 return r.json();
}
function manifests(){
 if(!loadingManifests)loadingManifests=Promise.all([json('walk','manifest.json'),json('hit','hit_manifest.json'),json('death','death_manifest.json')]).then(([walk,hit,death])=>{
  if(walk.outfit_ids?.length!==36||walk.face_ids?.length!==36||walk.hair_ids?.length!==12||walk.palette?.length!==8||hit.modules?.length!==85||death.modules?.length!==86)throw Error('Incomplete renewal inventory');
  return {walk,hit,death};
 }).catch(err=>{loadingManifests=null;throw err});
 return loadingManifests;
}
// Optional performance route: 26 distinct appearances per stage, 12 canonical-green
// outfits plus two variations for each other skin, rotated deterministically by stage.
// User's entire modular library remains available; this bounds frame texture pages.
function stageCohort(ids,number,mode){
 const pool=[],offset=number*7+(modeIndex[mode]||0)*13;
 for(let skin=1;skin<=8;skin++)for(let i=0;i<(skin===1?12:2);i++){
  pool.push({outfit:ids[(i+(skin===1?0:skin*3+offset))%ids.length],face:1+(offset+i*11+skin*5)%36,hair:1+(offset+i*5+skin*3)%12,skin});
 }
 return pool;
}
function releasePlan(plan){
 if(!plan)return;
 if(plan.adapter){const a=plan.adapter;a.disable();for(const r of [a.walk,a.hit,a.death])if(r){r.resetCaches?.();r.images={};}plan.adapter=null;}
 plan.status='released';
}
function requestStage(number,mode){
 if(!enabled)return null;
 const key=mode+':'+number;
 if(plans.has(key))return plans.get(key);
 const outfitIds=wardrobeBank(number,mode),plan={key,outfitIds,status:'loading',adapter:null};
 plans.set(key,plan);
 // Keep only the actual stage and the requested next stage; no unbounded atlas accumulation.
 for(const [k,p] of plans)if(k!==key&&p!==active){plans.delete(k);releasePlan(p);}
 plan.promise=manifests().then(async m=>{
  const opts={outfitIds};
  const walkManifest={...m.walk,outfit_ids:outfitIds};
  const [walk,hit,death]=await Promise.all([
   ZZRenewalCatalog.load(walkManifest,n=>src('walk',n),{...opts,maxBytes:12*1024*1024}),
   ZZRenewalCatalog.loadMotion(m.hit,n=>src('hit',n),{...opts,maxBytes:4*1024*1024}),
   ZZRenewalCatalog.loadMotion(m.death,n=>src('death',n),{...opts,maxBytes:8*1024*1024})
  ]);
  if(packedCohort){
    const pool=stageCohort(outfitIds,number,mode);
    const variantsBySkin=new Map();for(const v of pool){const a=variantsBySkin.get(v.skin)||[];a.push(v);variantsBySkin.set(v.skin,a);}
    const resolver=(z,m)=>{const base=ZZRenewalStaging.variantFor(z,m),a=variantsBySkin.get(base.skin),seed=Math.abs(Number.isFinite(z.seed)?z.seed:0);return a[Math.floor(seed*1000003)%a.length];};
    const start=performance.now();walk.warmActors(pool.flatMap(v=>walk.m.directions.map(d=>({v,d}))));
    await walk.warmPackedSprites(pool);hit.warmMotion(pool);death.warmMotion(pool);
    plan.packedPrewarmMs=performance.now()-start;plan.cohortSize=pool.length;
    plan.adapter=new ZZRenewalStaging.Adapter(walk,hit,death,{variantResolver:resolver,skipWarm:true});
   }else plan.adapter=new ZZRenewalStaging.Adapter(walk,hit,death);
  if(plans.get(key)!==plan||plan.status==='released'){releasePlan(plan);return plan;}plan.status='ready';return plan;
 }).catch(err=>{if(plan.status!=='released'){plan.status='failed';plan.error=String(err);lastFailure=plan.error;}return plan;});
 return plan;
}
function beginStage(number,mode,actors){
 if(!enabled)return 0;
 const key=mode+':'+number,plan=plans.get(key);
 if(active&&active!==plan){plans.delete(active.key);releasePlan(active);}
 active=null;
 // Even a late decode must not visibly change a character during a stage.
 if(plan?.status!=='ready')return 0;
 plan.adapter.prepare(actors);const total=actors.filter(green).length,count=actors.filter(z=>green(z)&&plan.adapter.eligible(z)).length;
 if(count!==total){plan.adapter.disable();lastFailure='Incomplete actors '+count+'/'+total;return 0;}
 if(headStacks){
  const variants=actors.filter(green).map(z=>ZZRenewalStaging.variantFor(z,plan.adapter.walk.m));
  plan.adapter.walk.warmHeadStacks(variants);
 }
 plan.eligibleCount=count;active=plan;return count;
}
function eligible(z){return !!active?.adapter.eligible(z);}
function fail(err){lastFailure=String(err);if(active){plans.delete(active.key);releasePlan(active);}active=null;}
function draw(ctx,z,t){if(!green(z)||!eligible(z))return false;try{return active.adapter.draw(ctx,z,t);}catch(e){fail(e);return false;}}
function drawDeath(ctx,z,critical,t,scale=1){if(!green(z)||!eligible(z))return false;try{return active.adapter.drawDeath(ctx,z,critical,t,scale);}catch(e){fail(e);return false;}}
function status(){
 return {enabled,headStacks,packedCohort,active:active?.key??null,count:active?.eligibleCount??0,bank:active?.outfitIds??null,lastFailure,soccerStatus:soccer?.status??'idle',soccerDraws:soccer?.draws??0,
   plans:[...plans.values()].map(p=>({key:p.key,status:p.status,ids:p.outfitIds})),
   walk:active?{cacheMiB:active.adapter.walk.cacheBytes/1048576,headStackMiB:active.adapter.walk.headPageBytes/1048576,packedMiB:active.adapter.walk.packedBytes/1048576,packedHits:active.adapter.walk.stats.packedHits,cohort:active.cohortSize??null,packedPrewarmMs:active.packedPrewarmMs??null,paints:active.adapter.walk.stats.paints}:null};
}
// Soccer uses a uniform fixed C01 and P01 so green-vs-other team readability
// remains exactly defined. Face/hair identity changes deterministically by player id.
function requestSoccer(){
 if(!enabled)return Promise.resolve(false);
 if(soccer)return soccer.promise;
 soccer={status:'loading',walk:null,hit:null,draws:0};
 const state=soccer;
 state.promise=Promise.all([json('walk','manifest.json'),json('hit','hit_manifest.json')]).then(async ([wm,hm])=>{
  const opts={outfitIds:[1]};
  [state.walk,state.hit]=await Promise.all([
   ZZRenewalCatalog.load({...wm,outfit_ids:[1]},n=>src('walk',n),opts),
   ZZRenewalCatalog.loadMotion(hm,n=>src('hit',n),opts)
  ]);
  const variants=Array.from({length:10},(_,i)=>soccerVariant({id:i}));
  if(!variants.every(v=>state.hit.available(v,'hit')&&wm.directions.every(d=>state.walk.walkAvailable(v,d,0))))throw Error('Incomplete green soccer sprites');
  state.status='ready';return true;
 }).catch(err=>{state.status='failed';lastFailure=String(err);return false;});
 return state.promise;
}
function soccerVariant(p){const raw=Number.isFinite(p.id)?Math.floor(p.id):0,i=Math.abs(raw);return{outfit:1,face:1+(i*7+3)%36,hair:1+(i*5)%12,skin:1};}
function drawSoccer(ctx,p,pose,step,scale){
 if(!soccer||soccer.status!=='ready')return false;
 const v=soccerVariant(p);
 try{
  const ok=pose===3?soccer.hit.drawMotion(ctx,v,'hit',step%2,0,5,scale):soccer.walk.drawAtFoot(ctx,v,['front','left','right'][pose]||'front',step%8,0,5,scale);
  if(ok)soccer.draws++;return ok;
 }catch(err){soccer.status='failed';lastFailure=String(err);return false;}
}
global.ZZRenewalBridge={enabled,wardrobeBank,requestStage,beginStage,eligible,draw,drawDeath,status,requestSoccer,drawSoccer,get soccerStatus(){return soccer?.status??'idle';}};
})(typeof window!=='undefined'?window:globalThis);
