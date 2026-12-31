/* v730 modular green zombie renderer; legacy fallback remains available.
 * Only visual paths of the canonical green mascot. No RNG, HP, score, storage,
 * unlock, combat timing, collision, scene traversal, or input state modifications. */
(function(global){
'use strict';
const params=new URLSearchParams(location.search);
let parentEnabled=null;
try{if(global.parent!==global&&typeof global.parent.ZZRenewalBridge?.enabled==='boolean')parentEnabled=global.parent.ZZRenewalBridge.enabled;}catch{}
const enabled=parentEnabled===null?params.get('renewalLegacy')!=='1':parentEnabled;
const headStacks=params.get('renewalHeads')==='1';
const packedCohort=true;
const base=new URL('assets/ip/renewal-v2/',location.href);
const src=(kind,name)=>new URL(kind+'/'+name+'?v=730-v754-illustrative',base).href;
const plans=new Map();let active=null,loadingManifests=null,soccer=null,lastFailure=null;
const green=z=>!!z&&!z.boss&&(z.form??0)===0&&!Number.isInteger(z.eliteKind);
const modeIndex={campaign:0,mini:1,fortress:2,endless:0};
// Purely cosmetic progression. IDs classify visual prominence, not combat stats
// or the rarity/acquisition system used by the crane mode.
const STYLE_TIERS=Object.freeze({
 outfit:[[1,2,3,4,5,12,14,17],[6,7,10,11,13,15,16,18,20,24],[8,9,19,21,22,23,25,31,34,35],[26,27,28,29,30,32,33,36]],
 face:[[1,2,3,4,5,6,9,12,15,19,20,32],[7,8,10,11,14,17,18,21,23,24,27,28,30,34,35,36],[13,16,22,25,29,31],[26,33]],
 hair:[[1,13,14,15],[2,4,6,7,10,16,17,18,19,20,22,24,25,28,31,32,34,36,37,40],[3,5,9,11,21,23,27,29,33,35,39,41],[8,12,26,30,38,42]],
 skin:[[1],[2,3,5,6,7],[4],[8]]
});
const BASE_STYLE={outfit:1,face:4,hair:1,skin:1};
function stageOrdinal(number,mode){return Math.max(1,Math.floor(Number(number)||1)-(mode==='endless'?50:0));}
function tierForStage(number,mode){const n=stageOrdinal(number,mode);return n>=9?3:n>=4?2:1;}
function styleTier(part,id){return STYLE_TIERS[part].findIndex(ids=>ids.includes(id));}
function mix(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0;}
function randomIndex(seed,salt){return mix((seed^salt)>>>0)/4294967296;}
function stageKey(number,mode){return mix(stageOrdinal(number,mode)*1009+(modeIndex[mode]||0)*719);}
function wardrobeBank(number,mode){
 const n=stageOrdinal(number,mode),tier=tierForStage(number,mode);
 // Twelve active outfit textures maximum; canonical C01 is always loaded.
 const quotas=tier===1?[6,6]:tier===2?[5,4,3]:n<16?[4,3,3,2]:[3,3,3,3],ids=[1];
 for(let t=0;t<=tier;t++){
  const choices=STYLE_TIERS.outfit[t].filter(k=>k!==1),q=quotas[t]-(t===0?1:0),offset=((n-1)+(modeIndex[mode]||0)*3+t*5)%choices.length;
  for(let j=0;j<q;j++)ids.push(choices[(offset+j)%choices.length]);
 }
 return ids;
}
function poolElement(part,tier,ordinal,ids,seed,index){
 // A changed slot always selects a genuinely different part, not the base.
 const weights=tier===1?[.62,.38]:tier===2?[.46,.37,.17]:ordinal<16?[.40,.34,.19,.07]:ordinal<28?[.33,.32,.23,.12]:[.28,.30,.25,.17];
 const salts={outfit:0x211,face:0x455,hair:0x719,skin:0x999},u=randomIndex(seed,salts[part]+index*1949);
 let rank=0,sum=weights[0];while(rank<tier&&u>=sum)sum+=weights[++rank];
 const valid=t=>STYLE_TIERS[part][t].filter(x=>x!==BASE_STYLE[part]&&(part!=='outfit'||ids.includes(x)));
 const eligible=valid(rank).length?valid(rank):valid(1).length?valid(1):valid(0);
 return eligible[Math.floor(randomIndex(seed,salts[part]+index*7369+0x1234)*eligible.length)]??BASE_STYLE[part];
}
function stageCohort(ids,number,mode){
 const tier=tierForStage(number,mode),n=stageOrdinal(number,mode),seed=stageKey(number,mode),pool=[{...BASE_STYLE}];
 // Deliberate mixed cohorts. 21 maximum to fit all three directions in the existing 16 MiB packed-cache budget;
 // every alternate has at least two changed parts. Different silhouettes,
 // wardrobes, and skin shades are visible from STAGE 01.
 const pairs=[['outfit','skin'],['hair','face'],['skin','hair'],['outfit','face'],['skin','face'],['outfit','hair'],['skin','hair'],['skin','outfit']];
 const key=v=>[v.outfit,v.face,v.hair,v.skin].join(':');
 const seen=new Set([key(pool[0])]);
 for(let i=1;i<21;i++){
  let v;
  for(let attempt=0;attempt<64;attempt++){
   v={...BASE_STYLE};const pair=pairs[(i-1)%pairs.length],parts=(i%4===0)?[...pair,['outfit','face','hair','skin'].filter(p=>!pair.includes(p))[i%2]]:pair;
   for(let j=0;j<parts.length;j++){const part=parts[j];v[part]=poolElement(part,tier,n,ids,seed,i+j*77+attempt*251);}
   // Make both colors visible early, on different hairstyles, not only
   // on the classic square cap. Preserve the rest of each look and its tier.
   if([2,3,6,7].includes(i)){
    const eligible=[1,2,4,6,7,10,...(tier>=2?[3,5,9,11]:[]),...(tier>=3?[8,12]:[])];
    const offset=Math.floor(randomIndex(seed,0x52ba)*eligible.length);
    const geometry=eligible[(offset+([2,3,6,7].indexOf(i)))%eligible.length];
    v.hair=geometry+([2,7].includes(i)?18:30);
   }
   if(i===1&&[1,4,9].includes(n)){
    const featured=['outfit','hair','skin'][(modeIndex[mode]||0)%3];
    const opts=STYLE_TIERS[featured][tier].filter(x=>featured!=='outfit'||ids.includes(x));
    v[featured]=opts[Math.floor(randomIndex(seed,0xf378)*opts.length)];
   }
   if(!seen.has(key(v)))break;
  }
  seen.add(key(v));pool.push(v);
 }
 return pool;
}
function appearanceFor(number,mode,pool,z,index){
 const n=stageOrdinal(number,mode),tier=tierForStage(number,mode),seed=mix(Math.floor((Number.isFinite(z?.seed)?z.seed:0)*1000003)>>>0);
 // Small groups show the mascot and a few intentionally different looks,
 // even when random sampling would otherwise pick duplicates.
 if(index===0)return pool[0];
 if(index>=1&&index<=6)return pool[index];
 const baseChance=tier===1?.23:tier===2?.20:n<16?.18:n<28?.16:.14;
 if(randomIndex(seed,0x1ac9)<baseChance)return pool[0];
 return pool[1+Math.floor(randomIndex(seed,0x27ab)*(pool.length-1))];
}
async function json(kind,name){
 const url=src(kind,name),r=await fetch(url,{cache:'force-cache'});
 if(!r.ok)throw Error('Renewal '+kind+' manifest '+r.status);
 return r.json();
}
function manifests(){
 if(!loadingManifests)loadingManifests=Promise.all([json('walk','manifest.json'),json('hit','hit_manifest.json'),json('death','death_manifest.json')]).then(([walk,hit,death])=>{
  if(walk.outfit_ids?.length!==36||walk.face_ids?.length!==36||walk.hair_ids?.length!==18||walk.palette?.length!==8||hit.modules?.length!==92||death.modules?.length!==93)throw Error('Incomplete renewal inventory');
  return {walk,hit,death};
 }).catch(err=>{loadingManifests=null;throw err});
 return loadingManifests;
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
  const pool=stageCohort(outfitIds,number,mode);
  const resolver=(z,m,index)=>appearanceFor(number,mode,pool,z,index);
  plan.cohortSize=pool.length;plan.styleTier=tierForStage(number,mode);
  if(packedCohort){
    const start=performance.now();walk.warmActors(pool.flatMap(v=>walk.m.directions.map(d=>({v,d}))));
    await walk.warmPackedSprites(pool);hit.warmMotion(pool);await hit.warmPackedHitSprites(pool);
    const deathStart=performance.now();if(!await death.warmPackedDeathSprites(pool,global.document?.getElementById?.('game')?.getContext?.('2d')))death.warmMotion(pool);
    plan.deathPrewarmMs=performance.now()-deathStart;
    plan.packedPrewarmMs=performance.now()-start;
    plan.adapter=new ZZRenewalStaging.Adapter(walk,hit,death,{variantResolver:resolver,skipWarm:true});
   }else plan.adapter=new ZZRenewalStaging.Adapter(walk,hit,death,{variantResolver:resolver});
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
   walk:active?{cacheMiB:active.adapter.walk.cacheBytes/1048576,headStackMiB:active.adapter.walk.headPageBytes/1048576,packedMiB:active.adapter.walk.packedBytes/1048576,packedHits:active.adapter.walk.stats.packedHits,cohort:active.cohortSize??null,packedPrewarmMs:active.packedPrewarmMs??null,paints:active.adapter.walk.stats.paints}:null,
   death:active?{prewarmMs:active.deathPrewarmMs??null,packedMiB:active.adapter.death.packedBytes/1048576,packedFrames:active.adapter.death.packedSprites.size,pages:active.adapter.death.packedPages.length,cacheMiB:active.adapter.death.cacheBytes/1048576,misses:active.adapter.death.stats.misses,evictions:active.adapter.death.stats.evictions,packedHits:active.adapter.death.stats.packedHits,sourceSheets:Object.keys(active.adapter.death.images).length}:null};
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
  state.walk.warmActors(variants.flatMap(v=>wm.directions.map(d=>({v,d}))));state.hit.warmMotion(variants);
  state.status='ready';return true;
 }).catch(err=>{state.status='failed';lastFailure=String(err);return false;});
 return state.promise;
}
function soccerVariant(p){const raw=Number.isFinite(p.id)?Math.floor(p.id):0,i=Math.abs(raw);return{outfit:1,face:[4,4,1,2,3,5,6,9,12,15][i%10],hair:[1,19,31,20,32,1,24,36,15,13][i%10],skin:1};}
function drawSoccer(ctx,p,pose,step,scale){
 if(!soccer||soccer.status!=='ready')return false;
 const v=soccerVariant(p);scale*=soccer.walk.m.recommended_game_scale/.54455;
 try{
  const ok=pose===3?soccer.hit.drawMotion(ctx,{...v,face:step%2===0?29:26},'hit',step%2,0,5,scale):soccer.walk.drawAtFoot(ctx,v,['front','left','right'][pose]||'front',step%8,0,5,scale);
  if(ok)soccer.draws++;return ok;
 }catch(err){soccer.status='failed';lastFailure=String(err);return false;}
}
global.ZZRenewalBridge={enabled,wardrobeBank,stageCohort,tierForStage,styleTier,appearanceFor,requestStage,beginStage,eligible,draw,drawDeath,status,requestSoccer,drawSoccer,get soccerStatus(){return soccer?.status??'idle';}};
})(typeof window!=='undefined'?window:globalThis);
