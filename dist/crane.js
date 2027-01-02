'use strict';
window.ZZCrane=(()=>{
 const RESET_COST=5, RARE_CAMPAIGN_STAGE=10;
 // Preserve the original skill-based stage 10 shortcut. Persistent campaign
 // clears open the same rarities progressively for players stuck before it.
 const CAMPAIGN_MIN_STAGE=5, CAMPAIGN_RARITY_CLEARS=[30,60,100];
 const safeClearCount=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1e9):0;
 const campaignClearCount=d=>Math.max(safeClearCount(d?.campaignClears),safeClearCount(d?.best?.campaign));
 function rarityCap(d){
  const best=safeClearCount(d?.best?.campaign);
  if(best>=RARE_CAMPAIGN_STAGE)return 3;
  if(best<CAMPAIGN_MIN_STAGE)return 0;
  const clears=campaignClearCount(d);
  return CAMPAIGN_RARITY_CLEARS.filter(n=>clears>=n).length;
 }
 const FREE_PLAY=false; // inserted coin credit required
 const W=500,H=600,DT=1/120,FLOOR=534,LEFT=89,RIGHT=491,MAX_X=465,MAX_DEPTH=520,BOARD_SIZE=40,BOARD_VERSION=9,PILE_TOP=190,DIVIDER_TOP=FLOOR-82,CHUTE_RIGHT=LEFT-4;
 const starters=['ace'],tiers={ace:0,ruby:0,liam:0,mechanic:1,luna:1,bunny:1,zero:2,riot:2,yuki:2,peach:2,scarlet:3};
 const ZOMBIES=[
  ...['green_zombie','red_barrel','black_barrel','red_brain_cube','cardboard_box','wooden_crate','black_brain_cube','yellow_brain_cube','big_zombie','trash_can'].map(key=>({id:'z_'+key,src:'assets/ip/v2/'+key+'.png',cols:8,rows:4})),
  ...['trash-bag','volume-bag','water-bottle'].map(key=>({id:'z_'+key,src:'assets/ip/v2/elites/'+key+'-v145.png',cols:8,rows:7})),
  ...['water_jug','large_trash'].map(key=>({id:'z_'+key,src:'assets/ip/v2/bosses/'+key+'-v146.png',cols:8,rows:5}))
 ];
 // The original 15 prize IDs remain valid for every historical board.
 // New dolls are independent collection/stock IDs, not repeated aliases
 // of the old lifetime quotas. Their alpha art comes from existing sprites.
 const CATALOG_ADDITIONS=[
  ...Array.from({length:35},(_,i)=>({id:'z_mascot_'+String(i+1).padStart(2,'0'),group:'mascot',mascot:i+1,grade:0})),
  ...Array.from({length:18},(_,i)=>({id:'z_E'+String(i+1).padStart(2,'0'),group:'elite',model:'E'+String(i+1).padStart(2,'0'),grade:1})),
  ...Array.from({length:12},(_,i)=>({id:'z_B'+String(i+1).padStart(2,'0'),group:'boss',model:'B'+String(i+1).padStart(2,'0'),grade:2}))
 ];
 // Seven classic object forms are now elites in the live collection. Keep
 // the original legacy-only physics fixture/fallback economy until the complete
 // production catalogue is registered; no new charge or stock before assets load.
 const promotedObjects=new Set(['z_red_barrel','z_black_barrel','z_red_brain_cube','z_cardboard_box','z_wooden_crate','z_black_brain_cube','z_yellow_brain_cube']);
 const legacyGroup=id=>id==='z_green_zombie'?'mascot':/^z_(big_zombie|trash_can|water_jug|large_trash)$/.test(id)?'boss':'elite';
 const CATALOG_ZOMBIES=[...ZOMBIES.map(z=>({...z,group:legacyGroup(z.id),grade:legacyGroup(z.id)==='boss'?2:legacyGroup(z.id)==='elite'?1:0})),...CATALOG_ADDITIONS];
 const catalogById=new Map(CATALOG_ZOMBIES.map(z=>[z.id,z]));
 const isZombie=id=>catalogById.has(id),availableZombies=()=>CATALOG_ZOMBIES.filter(z=>geometry.has(z.id));
 const zombieNuts=id=>!isZombie(id)?0:promotedObjects.has(id)&&!catalogReady()?1:[1,3,5][catalogById.get(id).grade];
 let catalogPrepared=false;
 const catalogReady=()=>catalogPrepared||(catalogPrepared=geometry.has(mascotLookKey(0))&&CATALOG_ADDITIONS.every(z=>geometry.has(z.id)));
 const collectionMigrated=new WeakSet();
 const tier=id=>tiers[id]??window.ZZHeroExpansion?.get(id)?.tier??(isZombie(id)?0:2),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),copy=x=>JSON.parse(JSON.stringify(x));
 // 1 logical pixel per sample. The exact rendered alpha mask (including holes)
 // is the source of all contacts; there are no authored circle/box doll shapes.
 const MASK=96,ART=84,HALF=MASK/2,geometry=new Map();
 // Cabinet-only reduction: every zombie is 2/3 of its v761 size.
 // Keep hero dolls at 84px; render and collision use the same scale.
 const smallZombie=id=>isZombie(id)&&catalogById.get(id).grade<2;
 const v761ZombieSize=id=>/^z_B\d{2}$/.test(id)?90:/^z_E\d{2}$/.test(id)?88:id==='z_large_trash'?90:id==='z_water_jug'?84:id==='z_big_zombie'||id==='z_trash_can'?70:id==='z_trash-bag'||id==='z_volume-bag'||id==='z_water-bottle'?88:84;
 const dollSize=id=>!isZombie(id)?ART:v761ZombieSize(id)*2/3;
 const dollScale=(id,w,h)=>Math.min(dollSize(id)/Math.max(w,h),smallZombie(id)?(74*2/3)/w:Infinity);
 function registerMask(id,alpha){
  if(!alpha||alpha.length!==MASK*MASK)throw Error('Invalid silhouette '+id);
  const mask=Uint8Array.from(alpha,v=>v>=100?1:0),N=MASK,inside=new Float32Array(N*N),outside=new Float32Array(N*N);
  let count=0;for(let i=0;i<mask.length;i++){inside[i]=mask[i]?1e4:0;outside[i]=mask[i]?0:1e4;count+=mask[i]}
  if(count<20||count>N*N*.9)throw Error('Invalid alpha coverage '+id);
  function transform(d){
   for(let y=1;y<N;y++)for(let x=1;x<N-1;x++){const i=y*N+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-N]+1,d[i-N-1]+1.4142,d[i-N+1]+1.4142)}
   for(let y=N-2;y>=0;y--)for(let x=N-2;x>=1;x--){const i=y*N+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+N]+1,d[i+N-1]+1.4142,d[i+N+1]+1.4142)}
  }
  transform(inside);transform(outside);
  const field=new Float32Array(N*N),contour=[];
  for(let i=0;i<field.length;i++)field[i]=mask[i]?-(inside[i]-.5):outside[i]-.5;
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
   const i=y*N+x;if(!mask[i])continue;
   // Keep every exposed boundary cell. Pair solver samples alternate cells.
   if(!mask[i-1]||!mask[i+1]||!mask[i-N]||!mask[i+N])contour.push([x+.5-HALF,y+.5-HALF]);
  }
  if(!contour.length)throw Error('Empty silhouette '+id);
  // A negative bilinear sample must be within one grid cell of an opaque pixel.
  // Include opaque border pixels too, even when omitted from contour sampling.
  let radius=0;
  for(let i=0;i<mask.length;i++)if(mask[i])radius=Math.max(radius,Math.hypot(i%N+.5-HALF,Math.floor(i/N)+.5-HALF));
  const geo={field,contour,mask,radius:radius+2};geometry.set(id,geo);return geo;
 }
 const MASCOT_LOOK_COUNT=36,MASCOT_ID='z_green_zombie';
 // Render keys are deliberately outside ZOMBIES/stock IDs. Stable across saves
 // and animation frames, with no game RNG consumption or new prize identities.
 function mascotLook(id,serial){
  if(id!==MASCOT_ID||serial==null)return id;
  const s=String(serial);if(/~M00x*$/.test(s))return mascotLookKey(0);
  const parts=s.match(/^(\d+)-(?:mix|reset|exp)-(\d+)/);
  let n=0;if(parts)n=(Number(parts[1])*7+Number(parts[2])*5)%MASCOT_LOOK_COUNT;
  else{for(const ch of s)n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;n%=MASCOT_LOOK_COUNT;}
  return mascotLookKey(n);
 }
 const mascotLookKey=i=>MASCOT_ID+'@'+i;
 const aliasMask=(id,key)=>{if(!geometry.has(key))return false;geometry.set(id,geometry.get(key));return true;};
 const mascotKeys=new Map();
 // New enemy dolls are cosmetic variants of existing same-tier stock.
 // Stable per-doll suffix preserves replay/save/physics and does not add a
 // prize ID, alter stock weights, or create another lifetime allowance.
 const variantModel=serial=>String(serial??'').match(/~([EB][0-9]{2})x*$/)?.[1]??null;
 const variantKey=(id,model)=>id+'@'+model;
 const variantMatches=(id,model)=>!!model&&isZombie(id)&&(model[0]==='E'?stockTier(id)===1:model[0]==='B'&&stockTier(id)===2);
 function visualKey(id,serial){
  const model=variantModel(serial),newKey=model&&variantKey(id,model);
  if(variantMatches(id,model)&&geometry.has(newKey))return newKey;
  if(id!==MASCOT_ID||serial==null||!geometry.has(mascotLookKey(0)))return id;
  let key=mascotKeys.get(serial);
  if(!key){key=mascotLook(id,serial);if(mascotKeys.size>=256)mascotKeys.delete(mascotKeys.keys().next().value);mascotKeys.set(serial,key);}
  return geometry.has(key)?key:id;
 }
 const masksReady=roster=>roster.every(h=>geometry.has(h.id));
 const dropVariantMask=key=>{if(/@[EB][0-9]{2}$/.test(key))geometry.delete(key);};
 // Rotate only a compact set of stage-eligible looks per cabinet. Existing
 // rarity eligibility still controls whether *any* elite/boss stock appears.
 function plannedLookPool(d,grade){
  const api=window.ZZNewEnemySprites,stage=Math.floor(Number(d?.best?.campaign)||0),round=(Number(d?.crane?.round)||0)+1;
  if(!api||grade<1)return [];
  const choose=(ids,count)=>ids.length?Array.from({length:Math.min(ids.length,count)},(_,i)=>ids[(round+i)%ids.length]):[];
  return [...choose(api.eligibleElites(stage,'campaign'),3),...(grade>=2?choose(api.eligibleBosses(stage,'campaign'),2):[])];
 }
 function plannedDollLooks(d,roster){
  const {grade}=stockPolicy(d,roster),models=catalogReady()?[]:plannedLookPool(d,grade),out=new Map();
  const add=(id,model,saved=false)=>{
   if(!variantMatches(id,model))return;
   const key=variantKey(id,model);out.set(key,{id,model,key,saved:saved||out.get(key)?.saved===true});
  };
  // Existing visible cabinet masks must receive priority before optional new
  // stock. This also protects old saved looks on a slow mobile cold reload.
  for(const b of d?.crane?.bodies??[])add(b.id,variantModel(b.serial),true);
  for(const model of models)for(const z of ZOMBIES)add(z.id,model);
  return [...out.values()];
 }
 function selectVisualSerial(id,serial,pool,counts,catalog=false){
  if(catalog)return id===MASCOT_ID?serial+'~M00':serial;
  if(variantModel(serial))return serial;
  const group=stockTier(id),cap=group===1?2:group===2?1:0;
  if(!isZombie(id)||!cap||(counts[group]||0)>=cap)return serial;
  if(!Array.isArray(pool))return serial;
  const candidates=pool.filter(m=>variantMatches(id,m)&&geometry.has(variantKey(id,m)));
  if(!candidates.length)return serial;
  let h=2166136261;for(const ch of String(serial))h=Math.imul(h^ch.charCodeAt(0),16777619);
  // No RNG calls; stock and acquisition algorithm stay byte-for-byte in
  // their original order. The cap means at most three new visual dolls.
  counts[group]=(counts[group]||0)+1;
  return serial+'~'+candidates[(h>>>0)%candidates.length];
 }
 const shapes=id=>geometry.get(id)?.contour||[];
 function pose(b){
  const g=geometry.get(visualKey(b.id,b.serial));if(!g)throw Error('Silhouette not loaded: '+b.id);
  return {b,g,c:Math.cos(b.a),s:Math.sin(b.a),x:b.x,y:b.y};
 }
 function world(p,x,y){return [p.x+p.c*x-p.s*y,p.y+p.s*x+p.c*y]}
 function local(p,x,y){const dx=x-p.x,dy=y-p.y;return [dx*p.c+dy*p.s,-dx*p.s+dy*p.c]}
 function sdf(g,x,y){
  x+=HALF-.5;y+=HALF-.5;
  if(x<1||y<1||x>MASK-2||y>MASK-2)return 12+Math.hypot(Math.max(0,1-x,x-MASK+2),Math.max(0,1-y,y-MASK+2));
  const ix=x|0,iy=y|0,i=iy*MASK+ix,tx=x-ix,ty=y-iy,f=g.field;
  return (f[i]*(1-tx)+f[i+1]*tx)*(1-ty)+(f[i+MASK]*(1-tx)+f[i+MASK+1]*tx)*ty;
 }
 function distance(b,x,y){const p=pose(b),l=local(p,x,y);return sdf(p.g,l[0],l[1])}
 function normal(p,lx,ly){
  const dx=sdf(p.g,lx+1,ly)-sdf(p.g,lx-1,ly),dy=sdf(p.g,lx,ly+1)-sdf(p.g,lx,ly-1),d=Math.hypot(dx,dy)||1;
  return [(p.c*dx-p.s*dy)/d,(p.s*dx+p.c*dy)/d];
 }
 function points(b){const p=pose(b);return p.g.contour.map(([x,y])=>{const [wx,wy]=world(p,x,y);return {x:wx,y:wy,rx:wx-b.x,ry:wy-b.y,r:0}})}
 function extrema(b){
  const p=pose(b);let l=null,r=null,t=null,bot=null,lx=Infinity,rx=-Infinity,ty=Infinity,by=-Infinity;
  for(const v of p.g.contour){
   const x=p.x+p.c*v[0]-p.s*v[1],y=p.y+p.s*v[0]+p.c*v[1];
   if(x<lx){lx=x;l={x,y,rx:x-b.x,ry:y-b.y,r:0};}
   if(x>rx){rx=x;r={x,y,rx:x-b.x,ry:y-b.y,r:0};}
   if(y<ty){ty=y;t={x,y,rx:x-b.x,ry:y-b.y,r:0};}
   if(y>by){by=y;bot={x,y,rx:x-b.x,ry:y-b.y,r:0};}
  }return {l,r,t,bot};
 }
 function migrate(d,roster){
  d.craneCredits=Number.isFinite(d.craneCredits)?clamp(Math.floor(d.craneCredits),0,999):0;
  d.craneReserved=d.craneReserved===true;
  const counts=d.craneCaughtCounts;
  d.craneCaughtCounts=Object.fromEntries([...roster.map(h=>h.id),...CATALOG_ZOMBIES.map(z=>z.id)].filter(id=>Number.isFinite(counts?.[id])&&counts[id]>0).map(id=>[id,clamp(Math.floor(counts[id]),0,1e9)]));
  d.craneNuts=Number.isFinite(d.craneNuts)?Math.max(0,Math.min(1e9,Math.floor(d.craneNuts))):0;
  if(!Array.isArray(d.craneOwned))d.craneOwned=roster.filter((h,i)=>starters.includes(h.id)||(h.id==='mechanic'&&d.mechanic)||Number(d.xp?.[i])>0||Object.keys(d.loads?.[i]||{}).length>0).map(h=>h.id);
  d.craneOwned=[...new Set([...roster.filter(h=>starters.includes(h.id)).map(h=>h.id),...d.craneOwned])];
  if(d.mechanic&&!d.craneOwned.includes('mechanic'))d.craneOwned.push('mechanic');
  if(catalogReady()||d.craneCatalogVersion===1)migrateCollection(d);
  return d;
 }
 const owned=(d,id)=>starters.includes(id)||!!d?.craneOwned?.includes(id)||(id==='mechanic'&&!!d?.mechanic);
 function collectionId(id,look=id){
  if(!isZombie(id))return id;
  if(id===MASCOT_ID){const m=String(look).match(/^z_green_zombie@(\d+)$/),i=m?Number(m[1]):0;if(i>0&&i<36)return 'z_mascot_'+String(i).padStart(2,'0');}
  const m=String(look).match(/@([EB]\d{2})$/),model=m?'z_'+m[1]:null;
  return model&&catalogById.has(model)&&catalogById.get(model).grade===catalogById.get(id).grade?model:id;
 }
 // Historic saves prove the old prize identity, but do not prove which
 // cosmetic variant was caught. Keep all old counts, recover only explicitly
 // recorded last-prize variants, and never mark the rest as obtained.
 function historicalCollection(d){
  const counts={};for(const z of CATALOG_ZOMBIES){const n=safeClearCount(d.craneCaughtCounts?.[z.id]);if(n)counts[z.id]=n;}
  for(const r of d.crane?.last?.rewards||[])if(r.zombie&&isZombie(r.id)&&r.look){const id=collectionId(r.id,r.look);if(id!==r.id)counts[id]=Math.max(counts[id]||0,1);}
  return counts;
 }
 function migrateCollection(d){
  if(collectionMigrated.has(d))return;
  if(d.craneCatalogVersion!==1){d.craneCatalogCounts=historicalCollection(d);d.craneCatalogVersion=1;}
  const old=d.craneCatalogCounts||{};d.craneCatalogCounts=Object.fromEntries(CATALOG_ZOMBIES.filter(z=>safeClearCount(old[z.id])>0).map(z=>[z.id,safeClearCount(old[z.id])]));
  const claims=d.craneCatalogClaims||{};d.craneCatalogClaims=Object.fromEntries(['heroes-original','heroes-city','heroes-festival','heroes-adventure','mascot','object','elite','boss'].filter(id=>claims[id]===true).map(id=>[id,true]));collectionMigrated.add(d);
 }
 function collectionCount(d,id){
  if(!isZombie(id))return owned(d,id)?1:0;
  return safeClearCount(d.craneCatalogVersion===1?d.craneCatalogCounts?.[id]:historicalCollection(d)[id]);
 }
 function collectionGroups(d,roster){
  const heroIds=roster.map(h=>h.id),base=heroIds.slice(0,11),extra=heroIds.slice(11);
  const rows=[
   ['heroes-original','hero',base,12,6],['heroes-city','hero',extra.slice(0,8),8,4],['heroes-festival','hero',extra.slice(8,16),8,4],['heroes-adventure','hero',extra.slice(16,24),8,4],
   ['mascot','zombie',CATALOG_ZOMBIES.filter(z=>z.group==='mascot').map(z=>z.id),15,12],
   ['elite','zombie',CATALOG_ZOMBIES.filter(z=>z.group==='elite').map(z=>z.id),15,15],
   ['boss','zombie',CATALOG_ZOMBIES.filter(z=>z.group==='boss').map(z=>z.id),15,15]
  ];
  return rows.filter(r=>r[2].length).map(([id,kind,ids,coins,nuts])=>{
   const count=ids.filter(z=>collectionCount(d,z)>0).length,oldElite=d.craneCatalogClaims?.elite===true,oldObject=d.craneCatalogClaims?.object===true;
   const claimed=id==='elite'?oldElite&&oldObject:d.craneCatalogClaims?.[id]===true;
   // Merge the two old rewards without double-paying existing saves.
   const paid=id==='elite'?(oldElite?10:0)+(oldObject?5:0):0;
   return {id,kind,ids,coins:claimed?coins:coins-paid,nuts:claimed?nuts:nuts-paid,count,total:ids.length,claimed,ready:count===ids.length&&!claimed};
  });
 }
 function body(id,serial,x,y,a=0){return {id,serial,x,y,a,vx:0,vy:0,w:0}}
 const materials=new Map();
 function material(id){
  if(materials.has(id))return materials.get(id);
  const size=dollSize(id)/ART,z=isZombie(id),bag=/trash-bag|volume-bag|large_trash/.test(id),bottle=/water-bottle|water_jug/.test(id),box=/box|crate|cube/.test(id);
  const m={mass:z?clamp(.72+size*.42+((id==='z_big_zombie'||id==='z_water_jug')?.18:0),.85,1.36):1+tier(id)*.10,
   friction:bag?1.14:bottle?.80:box?1.08:1,inertia:z?clamp(.78+size*.26,.88,1.12):1,
   balance:z&&/green_zombie|brain_cube/.test(id)?-.09:0};
  materials.set(id,m);return m;
 }
 const inv=b=>1/material(b.id).mass,ii=b=>inv(b)/(700*material(b.id).inertia);
 function shift(b,nx,ny,rx,ry,k){
  const m=inv(b),i=ii(b),cross=rx*ny-ry*nx;b.x+=nx*k*m;b.y+=ny*k*m;b.a+=cross*k*i;
 }
 function pairContact(a,b){
  const A=pose(a),B=pose(b);let best=null;
  // Recover from deeply overlapping spawn poses before contour refinement.
  const dx=b.x-a.x,dy=b.y-a.y,reach=A.g.radius+B.g.radius;
  if(dx*dx+dy*dy>reach*reach&&dx*dx+dy*dy>=144)return;
  const dist=Math.hypot(dx,dy);
  if(dist<12){const nx=dist>.1?dx/dist:(String(a.serial)<String(b.serial)?1:-1),ny=dist>.1?dy/dist:0;const j=(12-dist)*.45;shift(a,-nx,-ny,0,0,j);shift(b,nx,ny,0,0,j);}
  function scan(src,dst,flip){
   const list=src.g.contour,limit=dst.g.radius*dst.g.radius;
   for(let i=0;i<list.length;i+=2){
    const v=list[i],wx=src.x+src.c*v[0]-src.s*v[1],wy=src.y+src.s*v[0]+src.c*v[1],dx=wx-dst.x,dy=wy-dst.y;
    if(dx*dx+dy*dy>limit)continue;
    const lx=dx*dst.c+dy*dst.s,ly=-dx*dst.s+dy*dst.c,d=sdf(dst.g,lx,ly);
    if(d<-.35&&(!best||-d>best.depth)){
     const n=normal(dst,lx,ly);if(Math.abs(n[0])+Math.abs(n[1])<.1)continue;
     best={x:wx,y:wy,nx:n[0]*flip,ny:n[1]*flip,depth:-d};
    }
   }
  }
  scan(A,B,-1);scan(B,A,1);
  if(!best)return;
  const {x,y,nx,ny,depth}=best,ax=x-a.x,ay=y-a.y,bx=x-b.x,by=y-b.y;
  const ca=ax*ny-ay*nx,cb=bx*ny-by*nx,den=inv(a)+inv(b)+ca*ca*ii(a)+cb*cb*ii(b);
  const j=Math.min(8,Math.max(0,depth-.25)*.85/den);
  shift(a,-nx,-ny,ax,ay,j);shift(b,nx,ny,bx,by,j);
 }
 function fixed(b,p,nx,ny,depth){
  if(depth<=0)return;
  const c=p.rx*ny-p.ry*nx,j=Math.max(0,depth-.2)*.85/(inv(b)+c*c*ii(b));
  shift(b,nx,ny,p.rx,p.ry,j);
 }
 // Shared tapered, articulated geometry for rendering and physical contact.
 const OPEN_GAP=42,DESCEND_GAP=42,CLOSED_GAP=16;
 const sideKey=sign=>sign<0?'leftGap':'rightGap';
 const blockKey=sign=>sign<0?'leftBlocked':'rightBlocked';
 function finger(c,sign){
  const gap=c[sideKey(sign)]??c.gap??OPEN_GAP;
  // One rigid curved steel finger, rotated only at its root. No telescoping
  // or intermediate joints. All lengths and thicknesses are invariant.
  const angle=clamp((gap-CLOSED_GAP)/(DESCEND_GAP-CLOSED_GAP),0,1)*.89,co=Math.cos(angle),si=Math.sin(angle);
  const tilt=c.tilt||0,ct=Math.cos(tilt),st=Math.sin(tilt);
  return [[0,0,4.5],[11,13,5],[12,28,3.5],[-5,43,1.2]].map(([x,y,r])=>{
   const u=sign*(10+x*co+y*si),v=-x*si+y*co;return {x:c.x+u*ct-v*st,y:c.y+u*st+v*ct,r};
  });
 }
 function jaws(c){
  if(!c||!c.active)return [];
  const out=[];
  for(const sign of [-1,1]){
   const f=finger(c,sign);
   for(let j=0;j<3;j++){
    const a=f[j],b=f[j+1],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/3);
    for(let i=0;i<=n;i++){const t=i/n;
     out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,r:a.r+(b.r-a.r)*t,sign,tip:j===2&&t>=.25});
    }
   }
  }
  return out;
 }
 // Each motor stops at its own first physical obstruction. Other dolls
 // can obstruct a finger but cannot be substituted as the selected prize.
 function fingerContact(c,sign,bodies,all=false){
  const samples=jaws({...c,active:true}).filter(q=>q.sign===sign);
  let best=null;
  for(const q of samples){
   const pen=Math.max(12-(q.x-q.r),q.x+q.r-RIGHT,q.y+q.r-FLOOR,0);
   if(pen>0&&(!best||pen>best.pen))best={id:'wall',pen,tip:q.tip};
  }
  for(const v of bodies){
   if(Math.abs(v.x-c.x)>115||Math.abs(v.y-c.y-25)>100)continue;
   const p=pose(v);
   for(const q of samples){
    const l=local(p,q.x,q.y),pen=q.r-sdf(p.g,l[0],l[1]);
    // Target shaft can seat gently; its distal contact provides the stop.
    // A neighboring doll, however, blocks the whole finger.
    if(!all&&v.serial===c.target&&!q.tip)continue;
    if(pen>.05&&(!best||pen>best.pen)){const [nx,ny]=normal(p,l[0],l[1]);best={id:v.serial,pen,tip:q.tip,x:q.x,y:q.y,nx,ny};}
   }
  }
  return best;
 }
 // Rail and head are distinct. Damped spring response gives lag, overshoot
 // and a decaying oscillation, rather than a periodic scripted idle sway.
 // The rope attachment translates; the rigid head has independent angular
 // inertia about its upper attachment. The lower tips sweep a larger arc.
 const ROPE_PIVOT=17;
 function pendulum(s,rail,dt){
  const t=clamp(dt,0,.05),steps=Math.max(1,Math.ceil(t/DT)),h=t/steps;
  s.w=Number(s.w)||0;s.tilt=Number(s.tilt)||0;
  for(let i=0;i<steps;i++){
   const oldV=s.v;
   s.v=clamp((s.v+(rail-s.x)*165*h)*Math.exp(-8.5*h),-320,320);
   s.x+=s.v*h;
   if(s.x<40||s.x>MAX_X){s.x=clamp(s.x,40,MAX_X);s.v*=.2;}
   // Rightward acceleration causes the heavy bottom to lag left.
   const accel=h>0?(s.v-oldV)/h:0;
   s.w=clamp((s.w+(accel*.021-48*s.tilt)*h)*Math.exp(-4.7*h),-6,6);
   s.tilt=clamp(s.tilt+s.w*h,-.58,.58);
   if(Math.abs(s.tilt)>=.58&&s.w*s.tilt>0)s.w*=.25;
  }return s;
 }
 function suspendedPose(s,y=56){
  const tilt=s.tilt||0;
  return {x:s.x-ROPE_PIVOT*Math.sin(tilt),y:y+ROPE_PIVOT*(Math.cos(tilt)-1),tilt,pivotX:s.x,pivotY:y-ROPE_PIVOT};
 }
 function attachment(c){const t=c.tilt||0;return {x:c.x+ROPE_PIVOT*Math.sin(t),y:c.y-ROPE_PIVOT*Math.cos(t)};}
 // Keep the rigid head inside the chamber without shortening the cable.
 function fitHead(c){
  const q=jaws({...c,active:true}),left=Math.min(...q.map(p=>p.x-p.r)),right=Math.max(...q.map(p=>p.x+p.r));
  if(left<12)c.x+=12-left;
  if(right>RIGHT)c.x-=right-RIGHT;
 }
 function seatHead(c,bodies,nextY,collect=null){
  // A descending claw is a moving rigid collider, not a static obstruction probe.
  const priorY=c.y;
  c.y=Math.max(priorY,nextY);fitHead(c);
  const left=fingerContact(c,-1,bodies,true),right=fingerContact(c,1,bodies,true);
  const lp=left&&left.id!=='wall'?left.pen:0,rp=right&&right.id!=='wall'?right.pen:0;
  if(lp||rp){c.pileTouched=true;if(!Number.isFinite(c.firstTouchY))c.firstTouchY=c.y;}
  if(c.pileTouched)step(bodies,{...c,descending:true,descentTravel:Math.max(0,c.y-priorY)},false,0,null,collect);
  if(lp||rp){
   const torque=clamp((lp-rp)*.009,-.045,.045);
   c.tilt=clamp((c.tilt||0)+torque*(c.pileBrake?.22:1),-.39,.39);fitHead(c);
   const l=fingerContact(c,-1,bodies,true),r=fingerContact(c,1,bodies,true);
   const pen=Math.max(l&&l.id!=='wall'?l.pen:0,r&&r.id!=='wall'?r.pen:0);
   // Resistance can slow payout, but cannot lift the head during descent.
   c.y=Math.max(priorY,c.y-Math.min(c.pileBrake?.55:1.65,Math.max(0,pen-.8)*.65));
   c.contactPressure=pen;
   c.contactSide=lp>rp+.3?-1:rp>lp+.3?1:0;
   c.contactLeft=lp;c.contactRight=rp;
   return true;
  }
  c.contactSide=0;c.contactLeft=c.contactRight=0;c.contactPressure=0;return false;
 }
 // Compare the jaw's actual rotation trajectory to the local silhouette
 // normal. Glancing contact can slide; head-on contact stalls the motor.
 function contactSlope(c,sign,hit){
  if(!hit||hit.id==='wall'||!Number.isFinite(hit.nx))return {slide:false,normal:1,tangent:0};
  const ct=Math.cos(c.tilt||0),st=Math.sin(c.tilt||0),rx=hit.x-c.x,ry=hit.y-c.y;
  const u=rx*ct+ry*st,v=-rx*st+ry*ct;
  const du=-sign*v,dv=sign*u-10;
  const dx=du*ct-dv*st,dy=du*st+dv*ct,len=Math.hypot(dx,dy)||1;
  const vn=-(dx*hit.nx+dy*hit.ny)/len,vt=Math.abs(dx*hit.ny-dy*hit.nx)/len;
  return {slide:vn<.63&&vt>.48,normal:vn,tangent:vt};
 }
 function closeFinger(c,sign,bodies,delta){
  const key=sideKey(sign),lock=blockKey(sign),slip=sign<0?'leftSliding':'rightSliding',count=sign<0?'leftSlipTravel':'rightSlipTravel';
  c[slip]=false;
  const old=c[key],next=Math.max(CLOSED_GAP,old-delta);
  if(next>=old)return;
  const hit=fingerContact(c,sign,bodies),angle=contactSlope(c,sign,hit);
  if(hit&&!angle.slide){c[lock]=hit.id;return;}
  // Re-evaluate the obstruction each tick: if it rotates or moves away the
  // corresponding motor can resume. Never permanently latch on first touch.
  if(!hit&&c[lock]){
   c[key]=Math.max(CLOSED_GAP,old-1.1);
   const probe=fingerContact(c,sign,bodies);c[key]=old;
   if(probe&&!contactSlope(c,sign,probe).slide)return;
  }
  c[lock]=null;
  c[key]=next;
  const contact=fingerContact(c,sign,bodies),slope=contactSlope(c,sign,contact);
  if(!contact){if(hit&&angle.slide)c[slip]=true;return;}
  // Shallow approach can travel along the surface within a small compliance
  // budget. The collision solver moves the contacted doll, not its sprite.
  if(slope.slide&&contact.pen<=Math.max(1.35,(hit?.pen||0)+.12)&&contact.pen<3.2){
   c[slip]=true;c[count]=(c[count]||0)+old-next;return;
  }
  let lo=next,hi=old;
  for(let i=0;i<6;i++){c[key]=(lo+hi)/2;if(fingerContact(c,sign,bodies))lo=c[key];else hi=c[key]}
  c[key]=lo;c[lock]=contact.id;
 }
 // When opposing jaws touch two different toys, make one modest seating
 // correction toward the aimed toy. The non-target is pushed outward by the
 // contacted jaw instead of being treated as another gripped prize.
 // Never synthesize a grip: the normal opposed-tip test still decides.
 function separateSplitGrip(c,bodies,anchorX){
  // Sliding tips may touch a different doll before either motor latches.
  // Use actual steel contacts too, not just a historical obstruction flag.
  if(bodies.length<2||!bodies.some(v=>smallZombie(v.id)&&Math.abs(v.x-c.x)<80&&Math.abs(v.y-c.y-35)<85))return false;
  const l=c.leftBlocked||fingerContact(c,-1,bodies)?.id,r=c.rightBlocked||fingerContact(c,1,bodies)?.id;
  if(!l||!r||l===r||l==='wall'||r==='wall')return false;
  const left=bodies.find(v=>v.serial===l),right=bodies.find(v=>v.serial===r);
  if(!left||!right||(!smallZombie(left.id)&&!smallZombie(right.id)))return false;
  if(right.x-left.x<6)return false;
  // If the aim ray was between two toys, pick the closer actual contact.
  // Once chosen, keep that identity for the rest of this close phase.
  if(!c.splitGripTarget)c.splitGripTarget=c.target===l||c.target===r?c.target:
   Math.abs(left.x-anchorX)<=Math.abs(right.x-anchorX)?l:r;
  if(c.splitGripTarget!==l&&c.splitGripTarget!==r)return false;
  const target=c.splitGripTarget===l?left:right,other=target===left?right:left,side=target===left?1:-1;
  c.target=target.serial;
  const dx=clamp(target.x-c.x,-.50,.50);
  c.x=clamp(c.x+dx,anchorX-18,anchorX+18);fitHead(c);
  // A bounded lateral velocity from the obstructed finger; gravity, pile
  // contacts, and divider still govern where the displaced toy lands.
  other.vx=clamp(other.vx+side*10,-150,150);
  c.splitGrip=true;
  return true;
 }
 function support(c,b,margin=2.6){
  const hits={l:[],r:[]};
  if(!c||!b)return hits;
  const p=pose(b);
  for(const q of jaws({...c,active:true})){
   if(!q.tip)continue;
   const l=local(p,q.x,q.y),d=sdf(p.g,l[0],l[1]);if(d>q.r+margin)continue;
   const [nx,ny]=normal(p,l[0],l[1]),dx=-nx,dy=-ny;
   if(q.sign*dx>-.12)continue;
   hits[q.sign<0?'l':'r'].push({x:q.x,y:q.y,under:dy<-.27,side:Math.abs(dx)>.52});
  }return hits;
 }
 function gripKind(c,b,margin=2.6){
  if(!b||Math.abs(b.x-c.x)>28)return null;
  if(c.leftBlocked==='wall'||c.rightBlocked==='wall')return null;
  const splitChosen=c.splitGripTarget===b.serial;
  if(!splitChosen&&((c.leftBlocked&&c.leftBlocked!==b.serial)||(c.rightBlocked&&c.rightBlocked!==b.serial)))return null;
  const h=support(c,b,margin);
  if(!h.l.length||!h.r.length)return null;
  for(const l of h.l)for(const r of h.r){
   const span=l.x<=b.x+3&&r.x>=b.x-3&&r.x-l.x>=12;
   if(span&&((l.under&&r.side)||(r.under&&l.side)))return 'hook';
   if(span&&l.side&&r.side&&Math.abs(l.y-r.y)<15)return 'pinch';
  }
  return null;
 }
 // Apply extra response only to real descending steel/doll contacts.
 // Small stock has lower effective inertia; keep the existing grip solver intact.
 const descentResponse=id=>clamp(Math.pow(ART/dollSize(id),.85),.94,1.8);
 function step(bodies,c=null,chute=false,shake=0,grip=null,collect=null){
  const prev=bodies.map(b=>[b.x,b.y,b.a]),touch=new Map(),jp=jaws(c?.descending?{...c,active:true}:c);
  for(const b of bodies){b.vx=(b.vx+shake*DT)*.993;b.vy=(b.vy+1080*DT)*.999;b.w=(b.w-clamp(b.a,-1,1)*7*DT)*.94;b.x+=b.vx*DT;b.y+=b.vy*DT;b.a+=b.w*DT}
  for(let iter=0;iter<5;iter++){
   for(let i=0;i<bodies.length;i++){
    const a=bodies[i];
    for(let j=i+1;j<bodies.length;j++){
     const b=bodies[j];if(Math.abs(a.x-b.x)>128||Math.abs(a.y-b.y)>128)continue;
     pairContact(a,b);
    }
    const dropped=c?.dropped===a.serial;
    const {l,r,t,bot}=extrema(a);
    // One physical low divider for every doll. Above its lip the whole
    // cabinet is open; no invisible vertical boundary through the pile.
    fixed(a,l,1,0,8-l.x);fixed(a,r,-1,0,r.x-RIGHT);
    if(bot.y>=DIVIDER_TOP){
     if(a.x<LEFT){fixed(a,r,-1,0,r.x-CHUTE_RIGHT);}
     else{fixed(a,l,1,0,LEFT-l.x);fixed(a,bot,0,-1,bot.y-FLOOR);}
    }
    fixed(a,t,0,1,25-t.y);
    if(c&&!dropped&&(c.descending||c.target===a.serial||c.closing&&(c.leftSliding||c.rightSliding))&&Math.abs(a.x-c.x)<115&&Math.abs(a.y-c.y-25)<100){
     for(const sign of [-1,1]){
      const p=pose(a);let best=null;
      for(const q of jp){if(q.sign!==sign||(!c.descending&&a.serial!==c.target&&!(sign<0?c.leftSliding:c.rightSliding)))continue;const l=local(p,q.x,q.y),d=sdf(p.g,l[0],l[1]),pen=q.r-d;
       if(pen>0&&(!best||pen>best.pen)){const [nx,ny]=normal(p,l[0],l[1]);if(Math.abs(nx)+Math.abs(ny)>.1)best={p:{rx:q.x-a.x,ry:q.y-a.y},nx:-nx,ny:-ny,pen}}
      }
      if(best){
        const {p,nx,ny,pen}=best,base=c.descending?1.7:grip?1.2:c.closing?.85:.6;
        const pushStock=c.descending&&(a.serial!==c.target||bodies.length>=3);
        const response=pushStock?descentResponse(a.id):1;
        fixed(a,p,nx,ny,Math.min(pen,base*(pushStock?1.26*response:1)));
        if(pushStock&&pen>.2&&c.descentTravel>.04){
         const old=touch.get(a.serial);
         if(!old||pen>old.pen)touch.set(a.serial,{p,nx,ny,pen,response});
        }
       }
     }
    }
   }
   // A limited friction grip arises only after simultaneous opposed jaw contacts.
   // No teleport/weld: correction is capped; an obstructed or unbalanced doll slips.
   if(grip&&c){
    const b=bodies.find(b=>b.serial===grip.serial);
    if(b){
     const ct=Math.cos(c.tilt||0),st=Math.sin(c.tilt||0),tx=c.x+grip.dx*ct-grip.dy*st,ty=c.y+grip.dx*st+grip.dy*ct,ex=tx-b.x,ey=ty-b.y;
     const mat=material(b.id),load=isZombie(b.id)?clamp(mat.friction/mat.mass,.65,1.25):1;
     const budget=(grip.kind==='hook'?1.5:1.2)/(1+tier(b.id)*.12)*load*(b.acting?Math.max(.25,.55-tier(b.id)*.08):1);
     b.x+=clamp(ex*.38,-budget,budget);b.y+=clamp(ey*.38,-budget,budget);
     b.a+=clamp((grip.angle+(c.tilt||0)-b.a+material(b.id).balance)*.10,-.012,.012);
    }
   }
  }
  for(let i=0;i<bodies.length;i++){
   const b=bodies[i],p=prev[i];
   b.a=clamp(b.a,-.82,.82);
   b.vx=clamp((b.x-p[0])/DT*.93,-520,520);const freeY=Math.abs(b.y-p[1]-b.vy*DT)<.01&&!grip; b.vy=clamp((b.y-p[1])/DT*(freeY?.992:.965),-950,950);b.w=clamp((b.a-p[2])/DT*.89,-11,11);
    // One bounded impulse per contacted body per physics step, never per solver iteration.
    const contact=touch.get(b.serial);
    if(contact){
     const {p,nx,ny,pen,response}=contact;
     const speed=Math.min(15,Math.max(0,c.descentTravel)*7+Math.min(3,pen)*2)*response;
     const side=Math.abs(nx)>.15?Math.sign(nx):Math.sign(b.x-c.x)||1;
     b.vx=clamp(b.vx+nx*speed+side*speed*.22,-520,520);
     b.vy=clamp(b.vy+ny*speed*.65+speed*.18,-950,950);
     b.w=clamp(b.w+clamp((p.rx*ny-p.ry*nx)*speed/700,-.48,.48),-11,11);
    }
    // Suppress solver-generated rebound after both jaws acquire the doll, not while sliding.
   if(grip?.serial===b.serial&&c?.closing&&!b.acting){b.vx*=.65;b.vy*=.65;b.w*=.55;}
   if(Math.abs(b.vx)<.08)b.vx=0;if(Math.abs(b.w)<.005)b.w=0;
   // Non-paying setup simulations recycle overflow. When a collector is
   // present, the physical exit is final regardless of how the doll got there.
   const prize=grip?.serial===b.serial||c?.dropped===b.serial||(chute&&c?.released===b.serial);
   if(!collect&&!prize&&b.x<LEFT&&b.y>FLOOR+50){b.x=RIGHT-55;b.y=225;b.a=0;b.vx=-45;b.vy=145;b.w=0;}
  }
  // Remove only after crossing the real chute exit; never award merely for jaw contact.
  if(collect)for(let i=0;i<bodies.length;){
   const v=bodies[i];
   if((v.x<77&&v.y>FLOOR+35)||(v.x<LEFT&&v.y>FLOOR+50)){
    bodies.splice(i,1);collect(v);
   }else i++;
  }
  return touch;
 }
 // A body is supported only if a chain of downward silhouette contacts
 // connects it to the physical floor. Mere proximity or side contact is not support.
 function unsupported(bodies){
  const poses=bodies.map(pose),grounded=new Set();
  const edges=bodies.map(()=>new Set());
  for(let i=0;i<bodies.length;i++){
   const b=bodies[i],p=poses[i],contour=p.g.contour;
   for(let k=0;k<contour.length;k++){
    const [x,y]=world(p,...contour[k]);
    if(x>=LEFT&&y>=FLOOR-2.5){grounded.add(i);continue}
    if(y<b.y-10)continue;
    for(let j=0;j<bodies.length;j++){
     if(i===j||bodies[j].y<b.y-5||Math.abs(x-bodies[j].x)>poses[j].g.radius+3||Math.abs(y-bodies[j].y)>poses[j].g.radius+3)continue;
     const q=poses[j],l=local(q,x,y+2.5);
     if(sdf(q.g,l[0],l[1])>1.2)continue;
     const n=normal(q,l[0],l[1]);if(n[1]<-.22)edges[i].add(j);
    }
   }
  }
  for(let pass=0;pass<bodies.length;pass++)for(let i=0;i<bodies.length;i++)if([...edges[i]].some(j=>grounded.has(j)))grounded.add(i);
  return bodies.filter((_,i)=>!grounded.has(i));
 }
 function* settleSteps(bodies,n=180,emit=null,collect=null){
  if(!bodies.length)return bodies;
  let quiet=0,prior=new Map(bodies.map(b=>[b.serial,[b.x,b.y,b.a]]));
  for(let i=0;i<Math.max(n,120)+600;i++){
   step(bodies,null,false,0,null,collect);if(emit)emit(i);yield;if(!bodies.length)break;
   if(i%30!==29)continue;
   const air=unsupported(bodies),motion=Math.max(0,...bodies.map(b=>{const q=prior.get(b.serial)||[b.x,b.y,b.a];return Math.hypot(b.x-q[0],b.y-q[1])+20*Math.abs(b.a-q[2]);}));
   prior=new Map(bodies.map(b=>[b.serial,[b.x,b.y,b.a]]));
   if(i>=n-1&&!air.length&&motion<1.8){if(++quiet>=2)break;}else quiet=0;
   for(const b of air){b.vy=Math.max(b.vy,50);b.w*=.8;}
  }
  return bodies;
 }
 function settle(bodies,n=180,emit=null){const it=settleSteps(bodies,n,emit);while(!it.next().done){}return bodies;}
 function shuffle(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 // Independent weighted draws with replacement: no guarantee of any individual doll.
 const HERO_STOCK_WEIGHTS=[78,17,4,1],ZOMBIE_STOCK_WEIGHTS=[82,15,3];
 const stockTier=id=>isZombie(id)?(zombieNuts(id)===5?2:zombieNuts(id)===3?1:0):tier(id);
 // One stable roll per acquired grip; animation, committed outcome and
 // replays share the same roll. Stock grade covers hero and zombie dolls.
 const ESCAPE_RATE=[0,.15,.25,.35];
 function rarityEscape(seed,v){
  const chance=ESCAPE_RATE[stockTier(v.id)]||0;
  if(!chance)return false;
  let h=(2166136261^seed)>>>0;
  for(const ch of String(v.serial).replace(/~[EB][0-9]{2}x*$/,''))h=Math.imul(h^ch.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296<chance;
 }
 // Lifetime capture totals are separate from combat XP and shared badges.
 const catchLimit=id=>promotedObjects.has(id)?30:([30,20,10,Infinity][stockTier(id)]??Infinity);
 const catchCount=(d,id)=>Math.max(Math.max(0,Math.floor(Number(d?.craneCaughtCounts?.[id])||0)),catalogById.has(id)&&d?.craneCatalogVersion===1?safeClearCount(d.craneCatalogCounts?.[id]):0);
 const remainingStock=(d,id)=>Math.max(0,catchLimit(id)-catchCount(d,id));
 // A mastered doll can make a rare one-copy return without refilling its old slots.
 const RETURNING_STOCK_CHANCE=.14;
 const capacity=(limits,id)=>limits?.[id]==null?Infinity:Math.max(0,limits[id]);
 function filterStock(bodies,policy){
  const allowed=new Set([...policy.heroes,...policy.zombies]),returning=new Set(policy.returning||[]),used=new Map();
  let keptReturning=false;
  return bodies.filter(v=>{
   if(v.preview&&!allowed.has(v.id)&&!returning.has(v.id))return false;
   if(returning.has(v.id)){
    if(keptReturning)return false;
    keptReturning=true;return true;
   }
   const n=used.get(v.id)||0;
   if(!allowed.has(v.id)||n>=capacity(policy.remaining,v.id)||(v.id===policy.featured&&n>=1))return false;
   used.set(v.id,n+1);return true;
  });
 }
 // Only actual normal-campaign clears count; other modes never unlock rarity.
 function stockPolicy(d,roster){
  const ids=roster.map(h=>h.id),common=ids.filter(id=>tier(id)===0);
  const expansion=window.ZZHeroExpansion,hasExpansion=ids.some(id=>expansion?.get(id));
  const cap=rarityCap(d),commonComplete=common.filter(id=>!hasExpansion||!expansion?.get(id)).every(id=>owned(d,id));
  let grade=0,featured=null;
  if(cap&&commonComplete){
   for(let n=1;n<=cap;n++){
    const group=ids.filter(id=>tier(id)===n&&(!hasExpansion||!expansion.get(id))),next=group.find(id=>!owned(d,id));
    grade=n;if(next){featured=next;break;}
   }
  }
  const expansionGrade=commonComplete?cap:0;
  if(hasExpansion&&!featured){
   // Guarantee the original early collection first, then rotate new unlocked
   // identities so 24 additions never require completing an enormous tier.
   const first=common.find(id=>!expansion.get(id)&&!owned(d,id));
   const choices=ids.filter(id=>expansion.get(id)&&tier(id)<=expansionGrade&&!owned(d,id));
   featured=first||choices[0]||null;
  }
  const eligibleHeroes=ids.filter(id=>tier(id)===0||(tier(id)<=grade&&owned(d,id))||id===featured||(hasExpansion&&expansion.get(id)&&tier(id)<=expansionGrade));
  const catalog=catalogReady();
  // Every zombie family can rotate into a new cabinet, while the existing
  // hero progression, next-tier preview and hero scarcity remain unchanged.
  const eligibleZombies=availableZombies().map(z=>z.id).filter(id=>catalog||ZOMBIES.some(z=>z.id===id)&&stockTier(id)<=grade);
  const heroes=eligibleHeroes.filter(id=>remainingStock(d,id)>0);
  const zombies=eligibleZombies.filter(id=>remainingStock(d,id)>0);
  const returning=[...eligibleHeroes,...eligibleZombies].filter(id=>id!==featured&&remainingStock(d,id)===0);
  const remaining=Object.fromEntries([...heroes,...zombies].filter(id=>Number.isFinite(catchLimit(id))).map(id=>[id,remainingStock(d,id)]));
  const preview=ids.find(id=>tier(id)===grade+1&&!owned(d,id)&&!eligibleHeroes.includes(id))||null;
  const api=window.ZZNewEnemySprites,stage=Math.floor(Number(d?.best?.campaign)||0);
  const eligible=api&&grade>=1?[...api.eligibleElites(stage,'campaign'),...(grade>=2?api.eligibleBosses(stage,'campaign'):[])]:[];
  const looks=[...new Set([...geometry.keys()].map(k=>k.match(/@([EB][0-9]{2})$/)?.[1]).filter(m=>eligible.includes(m)))];
  return {grade,featured,heroes,zombies,remaining,returning,preview,newHeroes:heroes.filter(id=>!owned(d,id)),unownedHeroes:ids.filter(id=>!owned(d,id)),...(catalog?{catalog:true,missing:zombies.filter(id=>!collectionCount(d,id))}:looks.length?{looks}:{})};
 }
 const hasStock=policy=>!!(policy.heroes.length||policy.zombies.length||policy.returning.length);
 function stockAllowed(board,policy){
  const bodies=board?.bodies||[],previews=bodies.filter(v=>v.preview);
  if(previews.length>1||previews.some(v=>v.id!==policy.preview))return false;
  const regular=bodies.filter(v=>!v.preview);
  return filterStock(regular,policy).length===regular.length;
 }
 function previewOutOfDate(bodies,policy){
  const previews=bodies.filter(v=>v.preview);
  return previews.length!==(policy.preview?1:0)||previews.some(v=>v.id!==policy.preview)
   ||(!!bodies.length&&bodies.every(v=>v.preview)&&hasStock(policy));
 }
 const needsPreviewRefresh=(board,d,roster)=>previewOutOfDate(board?.bodies||[],stockPolicy(d,roster));
 function needsStockRefresh(board,d,roster){
  const policy=stockPolicy(d,roster),bodies=board?.bodies||[];
  // A newly eligible hero waits for a paid refresh or natural depletion.
  // Reopening the cabinet can never reroll the selection for free.
  return !stockAllowed(board,policy)||previewOutOfDate(bodies,policy);
 }
 function resetCommand(d,roster,x=43){
  const policy=stockPolicy(d,roster);
  return {kind:'reset',x,roster:policy.heroes,zombies:policy.zombies,featured:policy.featured,remaining:policy.remaining,returning:policy.returning,preview:policy.preview,newHeroes:policy.newHeroes,...(policy.catalog?{catalog:true,missing:policy.missing}:policy.looks?.length?{looks:policy.looks}:{})};
 }
 function stockPick(ids,weights,rng){
  const buckets=weights.map((_,i)=>ids.filter(id=>stockTier(id)===i));
  const total=weights.reduce((n,w,i)=>n+(buckets[i].length?w:0),0);
  if(!total)return null;
  let roll=rng()*total;
  for(let i=0;i<weights.length;i++){
   const group=buckets[i];if(!group.length)continue;
   if(roll<weights[i]){
    // The mascot's visual variety now deserves more shelf space within
    // its existing common-zombie bucket, never changing the tier roll.
    if(group.includes(MASCOT_ID)){
     let pos=rng()*(group.length+2);
     for(const id of group){pos-=id===MASCOT_ID?3:1;if(pos<0)return id;}
     return group.at(-1);
    }
    return group[Math.min(group.length-1,Math.floor(rng()*group.length))];
   }
   roll-=weights[i];
  }
  return ids.at(-1);
 }
 function stockIds(heroes,zombies,count,rng,featured=null,limits=null,returning=[]){
  if(featured&&count>0&&heroes.includes(featured)&&capacity(limits,featured)>0){const rest=stockIds(heroes.filter(id=>id!==featured),zombies,count-1,rng,null,limits,returning);return shuffle([...rest,featured],rng);}
  const left={...limits};
  const outOfRegularStock=()=>![...heroes,...zombies].some(id=>capacity(left,id)>0);
  const comeback=count>0&&returning.length&&(outOfRegularStock()||rng()<RETURNING_STOCK_CHANCE)
   ?returning[Math.min(returning.length-1,Math.floor(rng()*returning.length))]:null;
  if(comeback)count--;
  const zCount=!zombies.length?0:!heroes.length?count:Math.round(count*(.40+rng()*.16));
  const ids=[];
  for(let i=0;i<count;i++){
   const zombie=i<zCount;
   const pool=(zombie?zombies:heroes).filter(id=>capacity(left,id)>0),other=(zombie?heroes:zombies).filter(id=>capacity(left,id)>0);
   const id=stockPick(pool,zombie?ZOMBIE_STOCK_WEIGHTS:HERO_STOCK_WEIGHTS,rng)||stockPick(other,zombie?HERO_STOCK_WEIGHTS:ZOMBIE_STOCK_WEIGHTS,rng);
   if(!id)break;ids.push(id);if(left[id]!=null)left[id]--;
  }
  // With two eligible common-zombie slots, avoid a visually empty
  // mascot shelf. Replace only normal same-tier one-NUT stock, never
  // a hero, preview, rarer zombie, returning item, or exhausted quota.
  let mascotCount=ids.filter(id=>id===MASCOT_ID).length;
  if(zombies.includes(MASCOT_ID)&&mascotCount<2){
   for(let i=ids.length-1;i>=0&&mascotCount<2&&capacity(left,MASCOT_ID)>0;i--){
    const id=ids[i];if(id===MASCOT_ID||!zombies.includes(id)||stockTier(id)!==stockTier(MASCOT_ID)||zombieNuts(id)!==zombieNuts(MASCOT_ID))continue;
    ids[i]=MASCOT_ID;mascotCount++;if(left[MASCOT_ID]!=null)left[MASCOT_ID]--;if(left[id]!=null)left[id]++;
   }
  }
  if(comeback)ids.push(comeback);
  return shuffle(ids,rng);
 }
 // Cabinet composition is separate from rarity eligibility and lifetime
 // stock. Never expose more than two different unowned catchable heroes
 // per pile (the existing single next-tier preview is independent). Each
 // new character gets exactly one body, and owned repeats stay scarce.
 const CABINET_HERO_LIMIT=6,CABINET_NEW_LIMIT=2,RESET_MIN=34,RESET_MAX=38;
 function cabinetStockIds(policy,count,rng,round=1){
  const heroes=policy.heroes||[],zombies=policy.zombies||[],newSet=new Set(policy.newHeroes||heroes.filter(id=>id!=='ace'));
  const left={...policy.remaining},ids=[],qty=new Map();
  const can=id=>capacity(left,id)>0,add=id=>{if(!id||!can(id)||ids.length>=count)return false;ids.push(id);qty.set(id,(qty.get(id)||0)+1);if(left[id]!=null)left[id]--;return true;};
  const eligibleNew=heroes.filter(id=>newSet.has(id)&&can(id));
  // Keep the next original/featured collectible, and rotate the other
  // eligible identity on actual refresh. Selection stays fixed while playing.
  const first=eligibleNew.includes(policy.featured)?policy.featured:eligibleNew[(Math.max(1,round)-1)%Math.max(1,eligibleNew.length)];
  if(first)add(first);
  const other=eligibleNew.filter(id=>id!==first);
  if(other.length&&CABINET_NEW_LIMIT>1)add(other[(Math.max(1,round)-1)%other.length]);
  const returning=policy.returning||[],regular=[...heroes,...zombies].some(can);
  const comeback=count>ids.length&&returning.length&&(!regular||rng()<RETURNING_STOCK_CHANCE)?returning[Math.min(returning.length-1,Math.floor(rng()*returning.length))]:null;
  const reserve=comeback?1:0,heroLimit=Math.min(CABINET_HERO_LIMIT-(comeback&&!isZombie(comeback)?1:0),count-reserve);
  const repeats=heroes.filter(id=>!newSet.has(id));
  while(ids.length<heroLimit){
   const id=stockPick(repeats.filter(id=>can(id)&&(qty.get(id)||0)<2),HERO_STOCK_WEIGHTS,rng);
   if(!add(id))break;
  }
  // A broad cross-section of normal zombie types before weighted filler.
  // Reserve two of the already-supported 36 mascot looks, then prioritize
  // distinct types, not clones; higher tiers remain weighted and gated.
  const normal=shuffle(zombies.filter(id=>stockTier(id)===0&&id!==MASCOT_ID),rng);
  const limit=count-reserve;
  if(policy.catalog){
   // Distinct rotating slots from the full catalogue. A small elite/boss
   // selection every refresh, majority basic, no change to hero odds.
   // Rotate by round rather than pinning one uncollected doll forever.
   const missing=new Set(policy.missing||[]),rot=(a,n)=>a.length?a.slice(n%a.length).concat(a.slice(0,n%a.length)):[];
   const choose=(group,n)=>{
    const candidates=zombies.filter(id=>catalogById.get(id)?.group===group&&can(id));
    const unseen=rot(candidates.filter(id=>missing.has(id)),(Math.max(1,round)-1)*n),seen=rot(candidates.filter(id=>!missing.has(id)),(Math.max(1,round)-1)*n);
    for(const id of [...unseen,...seen].slice(0,n)){if(ids.length>=limit)break;add(id);}
   };
   choose('boss',2);choose('elite',9);choose('mascot',19);
   while(ids.length<limit){
    const distinct=zombies.filter(id=>can(id)&&!qty.has(id));
    const id=stockPick(distinct.length?distinct:zombies.filter(can),ZOMBIE_STOCK_WEIGHTS,rng);
    if(!add(id))break;
   }
   if(comeback)ids.push(comeback);
   return shuffle(ids,rng);
  }
  if(zombies.includes(MASCOT_ID))for(let i=0;i<2&&ids.length<limit;i++)add(MASCOT_ID);
  for(const id of normal){if(ids.length>=limit)break;add(id);}
  while(ids.length<limit){
   const id=stockPick(zombies.filter(can),ZOMBIE_STOCK_WEIGHTS,rng);
   if(!add(id))break;
  }
  if(comeback)ids.push(comeback);
  return shuffle(ids,rng);
 }
 // Refresh only the invalid/preview stock in an already-open cabinet;
 // an earned hero does not instantly reveal the next normal collectible.
 function reconcileBoard(old,policy,rng){
  const b=copy(old),regular=b.bodies.filter(v=>!v.preview);
  // A physical doll on the prize side must keep its identity until settled.
  const chute=v=>v.x<LEFT&&v.y>=DIVIDER_TOP;
  const keep=new Set(filterStock(regular,policy).map(v=>v.serial));
  const existing=b.bodies.find(v=>v.preview&&v.id===policy.preview);
  const pendingPreview=b.bodies.find(v=>v.preview&&chute(v));
  b.bodies=regular.filter(v=>keep.has(v.serial)||chute(v));
  if(pendingPreview)b.bodies.push(pendingPreview);
  else if(existing)b.bodies.push(existing);
  else if(policy.preview){const d=body(policy.preview,(b.round||1)+'-preview-'+(b.attempts||0),300,160);d.preview=true;b.bodies.push(d);}
  // Do not reroll round, drop untouched stock, or award anything here.
  b.sizeReflow=true;return b;
 }
 // Migrate v8 shelf stock to the new smaller scale. Keep the current
 // most exposed two unowned heroes and up to six regular hero bodies;
 // replace only surplus stock, never any prize already moving down the chute.
 function migrateV8Board(old,policy,rng){
  const b=copy(old),chute=v=>v.x<LEFT&&v.y>=DIVIDER_TOP;
  const newSet=new Set(policy.unownedHeroes||policy.newHeroes),heroCount=new Map(),seenNew=new Set(),remove=new Set();
  let kept=0;
  for(const v of b.bodies.filter(v=>!v.preview&&!isZombie(v.id)&&!chute(v)).sort((a,b)=>a.y-b.y)){
   const novel=newSet.has(v.id),n=heroCount.get(v.id)||0;
   if(kept>=CABINET_HERO_LIMIT||novel&&(seenNew.size>=CABINET_NEW_LIMIT||seenNew.has(v.id))||!novel&&n>=2){remove.add(v.serial);continue;}
   kept++;heroCount.set(v.id,n+1);if(novel)seenNew.add(v.id);
  }
  const left={...policy.remaining};for(const v of b.bodies)if(!remove.has(v.serial)&&left[v.id]!=null)left[v.id]--;
  let replace=0;
  b.bodies=b.bodies.flatMap(v=>{
   if(!remove.has(v.serial))return [v];
   const id=stockPick(policy.zombies.filter(id=>capacity(left,id)>0),ZOMBIE_STOCK_WEIGHTS,rng);
   if(!id)return [];
   if(left[id]!=null)left[id]--;
   return [{...v,id,serial:(b.round||1)+'-mix-v776-'+replace++}];
  });
  b.version=BOARD_VERSION;b.sizeReflow=true;return b;
 }
 function populate(roster,rng,round,old=null,policy=null){
  const zombies=policy?.zombies||availableZombies().map(z=>z.id),heroes=policy?.heroes||roster.map(h=>h.id),featured=policy?.featured||null;
  const returning=policy?.returning||[],returnSet=new Set(returning),preview=policy?.preview||null,limit=BOARD_SIZE-(preview?1:0);
  let ids=old?filterStock(old.bodies,{heroes,zombies,featured,remaining:policy?.remaining,returning}).map(v=>v.id).slice(0,limit):[];
  if(!old&&featured&&!ids.includes(featured)&&ids.length>=limit)ids.pop();
  const missing=!old&&featured&&!ids.includes(featured)?featured:null;
  const left={...policy?.remaining};for(const id of ids)if(left[id]!=null)left[id]--;
  ids.push(...cabinetStockIds({heroes:old?[]:heroes.filter(id=>id!==featured||id===missing),zombies,featured:missing,remaining:left,returning:ids.some(id=>returnSet.has(id))?[]:old?returning.filter(isZombie):returning,newHeroes:old?[]:policy?.newHeroes,catalog:policy?.catalog,missing:policy?.missing},limit-ids.length,rng,round));
  const used=new Set(),oldById=new Map(),lookCounts={};
  for(const v of old?.bodies??[])if(variantModel(v.serial)){const g=stockTier(v.id);lookCounts[g]=(lookCounts[g]||0)+1;}
  if(old)for(const v of old.bodies){const q=oldById.get(v.id)||[];q.push(v.serial);oldById.set(v.id,q);}
  const bodies=[];
  ids=shuffle(ids,rng);if(preview)ids.push(preview);
  // Drop into a changing pile rather than choose evenly spaced empty lanes.
  // Each incoming figure starts just above the highest local surface.
  for(const [i,id] of ids.entries()){
   let x=LEFT+43+rng()*(RIGHT-LEFT-86);
   const heightAt=x=>Math.min(FLOOR,...bodies.filter(v=>Math.abs(v.x-x)<65).map(v=>v.y));
   let top=heightAt(x);if(top<150){for(let k=0;k<5;k++){const candidate=LEFT+43+rng()*(RIGHT-LEFT-86),height=heightAt(candidate);if(height>top){x=candidate;top=height;}}}
   const y=Math.max(70,top-95-rng()*35);
   const existing=oldById.get(id)?.shift();
   let serial=existing??selectVisualSerial(id,round+'-mix-'+i,policy?.looks,lookCounts,policy?.catalog);
   while(used.has(serial))serial+='x';used.add(serial);
   const d=body(id,serial,x,y,(rng()-.5)*1.6);
   if(id===preview)d.preview=true;
   d.vy=160+rng()*90;d.vx=(rng()-.5)*45;bodies.push(d);
   for(let j=0;j<22;j++)step(bodies);
  }
  settle(bodies,180);
  // Leave the upper operating zone empty. Remove only surplus duplicate stock
  // when capacity is exceeded, then settle again. No acquired rewards are changed.
  for(let pass=0;pass<12&&bodies.length>12;pass++){
   const high=bodies.filter(v=>extrema(v).t.y<PILE_TOP).sort((a,b)=>a.y-b.y);
   if(!high.length)break;
   const duplicate=v=>bodies.some(o=>o!==v&&o.id===v.id);
   const trimAny=v=>!v.preview&&v.id!==featured,mascots=bodies.filter(v=>v.id===MASCOT_ID).length;
   const protectMascots=mascots<=2&&bodies.some(v=>trimAny(v)&&v.id!==MASCOT_ID);
   const trim=v=>trimAny(v)&&(!protectMascots||v.id!==MASCOT_ID);
   const candidate=high.find(v=>trim(v)&&duplicate(v))||bodies.filter(v=>trim(v)&&duplicate(v)).sort((a,b)=>a.y-b.y)[0]||high.find(v=>trim(v)&&!returnSet.has(v.id))||high.find(trim)||bodies.filter(trim).sort((a,b)=>a.y-b.y)[0];
   if(!candidate)break;
   bodies.splice(bodies.indexOf(candidate),1);settle(bodies,120);
  }
  return {version:BOARD_VERSION,round,bodies,kicks:old?.kicks??3,attempts:old?.attempts||0,stirs:old?.stirs||0,last:null};
 }
 function makeBoard(roster,rng=Math.random,round=1,old=null,policy=null){
  if(!masksReady(roster))throw Error('Silhouettes not ready');
  if(old?.lanes){const bodies=old.lanes.flat().map((d,i)=>body(d.id,round+'-'+i,LEFT+65+rng()*(RIGHT-LEFT-130),65,(rng()-.5)*.95));settle(bodies,180);return {version:BOARD_VERSION,round,bodies,kicks:3,attempts:old.attempts||0,last:null};}
  return populate(roster,rng,round,null,policy);
 }
 const empty=b=>!b||!b.bodies?.length;
 function valid(b,roster){const ids=new Set([...roster.map(h=>h.id),...availableZombies().map(z=>z.id)]);return masksReady(roster)&&b?.version===BOARD_VERSION&&Array.isArray(b.bodies)&&b.bodies.length<=100&&b.bodies.every(d=>ids.has(d.id)&&[d.x,d.y,d.a,d.vx,d.vy,d.w].every(Number.isFinite))&&Number.isInteger(b.kicks)}
 // Aim at the first exposed silhouette along the vertical ray, not a different doll pushed into reach.
 function aimTarget(board,x,depth=MAX_DEPTH){
  if(!board?.bodies)return null;
  const hits=[];
  for(const b of board.bodies){
   for(const p of points(b)){
    const dx=Math.abs(x-p.x);if(dx>1.1)continue;
    const y=p.y;
    if(y<=depth+29)hits.push({serial:b.serial,id:b.id,y,centerY:b.y,x:b.x});
   }
  }
  hits.sort((a,b)=>a.y-b.y||Math.abs(a.x-x)-Math.abs(b.x-x));
  return hits[0]||null;
 }
 const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*ease(t);
 function* simulateSteps(board,command,trace=false,onState=null){
  const b=copy(board),frames=[],caught=[],caughtLooks=[],startX=clamp(Number(command.x)||240,40,MAX_X),depth=clamp(Number(command.depth)||MAX_DEPTH,100,MAX_DEPTH);
  if(onState)onState(b,frames,caught,caughtLooks);
  const collectLoose=v=>{caught.push(v.id);caughtLooks.push(visualKey(v.id,v.serial));};
  const gripPreview=(c,v)=>c.heldSerial===v.serial?(c.previewWriggle||0):0;
  const push=(i,c,k=0)=>{if(trace&&i%3===0)frames.push({bodies:b.bodies.map(v=>({id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a,acting:!!v.acting,preview:!!v.preview,wriggle:gripPreview(c,v)})),claw:{...c},shake:k,prizes:caught.slice(),prizeLooks:caughtLooks.slice()})};
  if(command.kind==='settle'){delete b.sizeReflow;yield* settleSteps(b.bodies,120,i=>push(i,{x:startX,y:56,gap:CLOSED_GAP}),collectLoose);return {board:b,frames,caught,caughtLooks};}
  const seed=(b.attempts||0)*17+(b.round||1)*31+(b.stirs||0)*13;
  if(command.kind==='reset'){
   // Deterministic fresh stock: old dolls are replaced, not re-awarded.
   let s=((b.round||1)*2654435761+(b.attempts||0)*97)>>>0;
   const rng=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
   const heroes=(command.roster||[]).filter(id=>!isZombie(id)&&geometry.has(id)),zombies=Array.isArray(command.zombies)?command.zombies.filter(id=>isZombie(id)&&geometry.has(id)):availableZombies().map(z=>z.id);
   const count=RESET_MIN+Math.floor(rng()*(RESET_MAX-RESET_MIN+1));
   const preview=geometry.has(command.preview)?command.preview:null;
   const ids=cabinetStockIds({heroes,zombies,featured:command.featured,remaining:command.remaining,returning:command.returning?.filter(id=>geometry.has(id)),newHeroes:command.newHeroes,catalog:command.catalog,missing:command.missing},count-(preview?1:0),rng,(b.round||0)+1);
   if(preview)ids.push(preview);
   const claw={x:startX,y:56,rail:startX,gap:CLOSED_GAP};
   // Only newly dropped stock can win; the old pile is discarded without rewards.
   const collectReset=collectLoose;
   for(let i=0;i<24;i++){push(i,claw);yield;}
   b.round=(b.round||0)+1;b.bodies=[];b.last=null;
   // Reset stock enters from the right half of the glass, away from the left prize chute. A gentle leftward velocity spreads the falling pile.
   const lookCounts={};
   for(let i=0;i<ids.length;i++){
    const id=ids[i],x=300+rng()*(RIGHT-48-300),y=238+rng()*54;
    const serial=selectVisualSerial(id,b.round+'-reset-'+i,command.looks,lookCounts,command.catalog);
    const d=body(id,serial,x,y,(rng()-.5)*1.2);
    if(id===preview)d.preview=true;
    d.vy=125+rng()*95;d.vx=-35-rng()*75;b.bodies.push(d);
    for(let j=0;j<9;j++){step(b.bodies,null,false,0,null,collectReset);push(j,claw);yield;}
   }
   yield* settleSteps(b.bodies,120,i=>push(i,claw),collectReset);
   if(trace)frames.push({bodies:b.bodies.map(v=>({id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a,preview:!!v.preview})),claw:{...claw},shake:0,prizes:caught.slice(),prizeLooks:caughtLooks.slice()});
   return {board:b,frames,caught,caughtLooks};
  }
  if(command.kind==='wiggle'){
   const list=b.bodies.slice().sort((a,b)=>a.y-b.y).slice(0,Math.max(1,Math.ceil(b.bodies.length*.45))),v=list[Math.abs(seed)%list.length],others=list.filter(d=>d!==v).slice(0,2);
   b.stirs=(b.stirs||0)+1;
   for(let i=0;i<150;i++){
    if(i===0||i===22){const dir=seed%2?1:-1;v.vx+=dir*(i===0?230:-115);v.vy-=i===0?315:180;v.w+=dir*5;}
    if(i===12||i===34)for(const [j,o] of others.entries()){o.vx+=(j?1:-1)*95;o.vy-=130;o.w+=(j?1:-1)*2;}v.acting=i<55;for(const o of others)o.acting=i>=12&&i<65;step(b.bodies,null,false,0,null,collectLoose);push(i,{x:startX,y:56,gap:CLOSED_GAP});yield;
   }delete v.acting;for(const o of others)delete o.acting;yield* settleSteps(b.bodies,120,i=>push(i,{x:startX,y:56,gap:CLOSED_GAP}),collectLoose);return {board:b,frames,caught,caughtLooks};
  }
  if(command.kind==='kick'){
   const sign=command.dir===-1?-1:1;b.kicks--;
   // Strong cabinet impulse: separate packed contacts vertically as well as sideways.
   for(const v of b.bodies){const height=clamp((FLOOR-v.y)/(FLOOR-84),0,1);v.vx+=sign*(320+150*height)+Math.sin(v.x*.13+v.y*.08)*110;v.vy-=490+150*height;v.w+=sign*(2+height*3);}
   for(let i=0;i<300;i++){
    const a=i<18?sign*3500*Math.sin(i/18*Math.PI):i<42?-sign*1900*Math.sin((i-18)/24*Math.PI):0;
    if(i===36)for(const v of b.bodies){v.vy-=440*(.35+.65*(v.y/FLOOR));v.vx-=sign*160;}
    step(b.bodies,null,false,a,null,collectLoose);push(i,{x:startX,y:57,gap:CLOSED_GAP},i<48?Math.sin(i*.75)*(1-i/48)*14:0);yield;
   }
   yield* settleSteps(b.bodies,120,i=>push(i,{x:startX,y:56,gap:CLOSED_GAP}),collectLoose);return {board:b,frames,caught,caughtLooks};
  }
  const rail=clamp(Number.isFinite(command.rail)?command.rail:startX,40,MAX_X),initialV=clamp(Number(command.swingV)||0,-320,320),initialTilt=clamp(Number(command.tilt)||0,-.58,.58),initialW=clamp(Number(command.swingW)||0,-6,6),initialPivot=Number.isFinite(command.pivotX)?clamp(command.pivotX,40,MAX_X):startX+ROPE_PIVOT*Math.sin(initialTilt);
  // Each player-initiated grab starts with a single synchronized toy shuffle.
  // No kick, camera shake, extra coin or independent transaction.
  let headMotion={x:initialPivot,v:initialV,tilt:initialTilt,w:initialW};
  if(command.preShuffle&&b.bodies.length){
   const standby=()=>({...suspendedPose(headMotion),rail,gap:CLOSED_GAP,leftGap:CLOSED_GAP,rightGap:CLOSED_GAP,active:false,preShuffle:true});
   push(0,standby());
   for(const [j,v] of b.bodies.entries()){
    const n=Math.sin((seed+1)*12.9898+(j+1)*78.233)*43758.5453,r=n-Math.floor(n),dir=r<.5?-1:1;
    const clearance=Math.max(0,v.y-PILE_TOP-48);
    v.vx+=dir*(45+r*55);v.vy-=Math.min(155+r*75,Math.sqrt(2*1080*clearance));v.w+=dir*(1.3+r*1.6);v.acting=true;
   }
   let quiet=0;
   for(let i=1;i<=150;i++){
    pendulum(headMotion,rail,DT);
    step(b.bodies,null,false,0,null,collectLoose);
    if(i===30)for(const v of b.bodies)delete v.acting;
    push(i,standby());yield;
    if(i>=60&&i%15===0){
     const air=unsupported(b.bodies),moving=b.bodies.some(v=>Math.abs(v.vy)>22||Math.abs(v.vx)>18);
     if(!air.length&&!moving){if(++quiet>=2)break;}else quiet=0;
    }
   }
   for(const v of b.bodies)delete v.acting;
  }
  const currentPose=suspendedPose(headMotion),target=aimTarget(b,currentPose.x,depth);
  let c={active:false,x:currentPose.x,y:56,gap:CLOSED_GAP,leftGap:CLOSED_GAP,rightGap:CLOSED_GAP,leftBlocked:null,rightBlocked:null,target:target?.serial,rail,tilt:headMotion.tilt},phase='down',phaseT=0,contactY=target?clamp(target.centerY-(smallZombie(target.id)&&target.id!==MASCOT_ID?52:42),56,Math.min(depth,FLOOR-46)):Math.min(depth,FLOOR-46),grip=null,gripFrames=0,gripCandidate=null,missed=0,liftX=startX,heldSerial=null,gripMode=null;
  const maxDepth=Math.min(depth,FLOOR-46),preferredY=contactY;
  let seatAnchorY=56,stalledFor=0,extraDescent=false,pileContactTime=0,pileResistance=0;
  const densePile=b.bodies.length>=3;
  let emptyReturn=null,liftSlack=0,liftTime=1.10,takeup=0,ropeSlack=0,ropeSupported=false;
  let previewEscaped=false,dropEvent=null,struggleAt=-1,struggleTicks=0,struggled=false,paidY=56,seatTime=0,seatTilt=0,seatX=currentPose.x;
  const advance=p=>{phase=p;phaseT=0};
  const collect=v=>{collectLoose(v);if(grip?.serial===v.serial)grip=null;if(heldSerial===v.serial)heldSerial=null;};
  if(trace){const p=suspendedPose(headMotion);frames.push({bodies:b.bodies.map(v=>({id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a,acting:!!v.acting,preview:!!v.preview,wriggle:gripPreview(c,v)})),claw:{...c,...p},shake:0});}
  for(let i=0;i<1900;i++){
   if(!grip&&(phase==='lift'||phase==='carry')){
    emptyReturn={x:c.x,y:c.y,rail:clamp(c.rail,40,MAX_X),tilt:c.tilt,left:c.leftGap,right:c.rightGap,slack:c.slack||0};
    c.active=false;c.rail=clamp(c.rail,40,MAX_X);advance('emptyReturn');
   }
   phaseT+=DT;
   if(phase==='emptyReturn'){
    c.previewWriggle=0;
    const t=phaseT/.45;
    // Failed grabs return directly to the same upper-left home as successful grabs.
    const rewind=emptyReturn.slack>1?Math.min(.12,emptyReturn.slack/150):0,up=clamp((phaseT-rewind)/(.45-rewind),0,1);
    const travel=clamp((up-.15)/.85,0,1);
    c.y=mix(emptyReturn.y,56,up);c.rail=mix(emptyReturn.rail,43,travel);c.x=mix(emptyReturn.x,43,travel);const ring=t<1?Math.sin(Math.PI*2*t)*Math.sin(Math.PI*t)*.045:0;c.tilt=mix(emptyReturn.tilt,0,t)+ring;
    c.slack=rewind?emptyReturn.slack*(1-ease(phaseT/rewind)):0;c.leftGap=mix(emptyReturn.left,CLOSED_GAP,t);c.rightGap=mix(emptyReturn.right,CLOSED_GAP,t);
    c.gap=(c.leftGap+c.rightGap)/2;
   }else if(phase==='down'){
    const contactLimit=densePile&&Number.isFinite(c.firstTouchY)?Math.min(maxDepth,c.firstTouchY+26):maxDepth;
    const limit=Math.min(extraDescent?maxDepth:preferredY,contactLimit);
    c.pileBrake=densePile&&c.pileTouched;
    paidY=Math.min(limit,paidY+(c.pileBrake?80:205)*DT);
    const oldSwing=headMotion.tilt;pendulum(headMotion,rail,DT);
    const suspended=suspendedPose(headMotion,paidY);c.x=suspended.x;
    // Preserve contact-induced lean separately from inertial rotation.
    c.tilt=clamp(headMotion.tilt+(c.tilt-oldSwing)*(c.pileBrake?.90:.96),-.65,.65);
    const openingTime=Math.max(.16,Math.min(.48,(maxDepth-56)/205*.75));
    const spread=mix(CLOSED_GAP,DESCEND_GAP,Math.min(1,phaseT/openingTime));
    for(const sign of [-1,1]){const key=sideKey(sign);let candidate=spread;c[key]=candidate;while(candidate>CLOSED_GAP&&finger(c,sign).some(p=>p.x-p.r<12||p.x+p.r>RIGHT)){candidate=Math.max(CLOSED_GAP,candidate-.5);c[key]=candidate;}}
    c.gap=(c.leftGap+c.rightGap)/2;
    const touched=seatHead(c,b.bodies,Math.min(suspended.y,c.y+(c.pileBrake?80:205)*DT),collect);
    // Payout error during free descent is not cable slack. Only a supported
    // head that has actually slowed against a doll can unload the cable.
    const supportedNow=touched&&(c.contactLeft>0||c.contactRight>0)&&paidY-c.y>2;
    const slackTarget=supportedNow?clamp((paidY-c.y-2)*.65,0,12):0;
    ropeSlack+=(slackTarget-ropeSlack)*(1-Math.exp(-DT*(supportedNow?7:12)));
    c.slack=ropeSlack;
    // Payout alone is not arrival. Continue descent while finding a physical seat.
    if(c.y>seatAnchorY+1.5){seatAnchorY=c.y;stalledFor=0;}else stalledFor+=DT;
    const opened=phaseT>=openingTime;
    if(c.pileBrake){pileContactTime+=DT;pileResistance=clamp(pileResistance+(touched&&(c.contactLeft>0&&c.contactRight>0||c.contactPressure>1.2)?DT:-DT*.5),0,.3);}
    const pileStop=opened&&c.pileBrake&&(c.y>=contactLimit-1.25||pileResistance>=.17||pileContactTime>=.42);
    if(pileStop){contactY=c.y;seatTilt=c.tilt;seatX=c.x;ropeSupported=!!touched||!!c.pileTouched;c.seatReason='supported';advance('close');c.active=true;}
    else if(opened&&paidY>=preferredY){
     const onSeat=c.y>=preferredY-1.25;
     const targetBody=b.bodies.find(v=>v.serial===c.target);
     const reachable=targetBody&&Math.abs(targetBody.x-c.x)<29&&targetBody.y-c.y>=12&&targetBody.y-c.y<=(smallZombie(targetBody.id)?65:53);
     if(!onSeat||(!reachable&&targetBody))extraDescent=true;
     if(!c.pileBrake&&extraDescent&&c.contactSide&&stalledFor>.10&&paidY-c.y>1.5){
      headMotion.x=clamp(headMotion.x-c.contactSide*.34,Math.max(40,rail-16),Math.min(MAX_X,rail+16));
      headMotion.v*=.8;c.x=suspendedPose(headMotion,paidY).x;fitHead(c);
     }
     const bottom=c.y>=maxDepth-1.25;
     const supported=!!touched&&(c.contactLeft>0&&c.contactRight>0||Math.abs(c.tilt)>.25||paidY>=maxDepth-.1);
     const hardStop=extraDescent&&supported&&stalledFor>.65&&paidY>=maxDepth-.1;
     if((!extraDescent&&onSeat&&(!targetBody||reachable))||bottom||hardStop)seatTime+=DT;else seatTime=0;
     if(seatTime>=.20){contactY=c.y;seatTilt=c.tilt;seatX=c.x;ropeSupported=!!touched&&(c.contactLeft>0||c.contactRight>0);c.seatReason=hardStop?'supported':bottom?'depth':'target';advance('close');c.active=true;}
    }
   }else if(phase==='close'){
    c.closing=true;
    // Once seated, a short extra payout gently relaxes the supported cable.
    if((c.leftBlocked&&c.leftBlocked!=='wall')||(c.rightBlocked&&c.rightBlocked!=='wall')||grip)ropeSupported=true;
    ropeSlack+=((ropeSupported?12:0)-ropeSlack)*(1-Math.exp(-DT*7));c.slack=ropeSlack;
    if(!grip)for(const sign of [-1,1]){const pressure=sign<0?c.contactLeft:c.contactRight;const resistance=densePile?clamp(1-(pressure||0)*.025,.88,1):1;closeFinger(c,sign,b.bodies,(DESCEND_GAP-CLOSED_GAP)*DT/.95*resistance);}
    if(!grip)separateSplitGrip(c,b.bodies,seatX);
    if(!grip&&!!c.leftBlocked!==!!c.rightBlocked){
     const bias=c.leftBlocked?-.045:.045;
     c.tilt=clamp(c.tilt+(bias-(c.tilt-seatTilt))*DT*3,seatTilt-.055,seatTilt+.055);fitHead(c);
    }
    c.gap=(c.leftGap+c.rightGap)/2;
    if(phaseT>=1.05+(c.splitGrip&&!grip? .22:0)){c.closing=false;c.leftSliding=c.rightSliding=false;seatX=c.x;seatTilt=c.tilt;liftSlack=clamp(c.slack||0,0,12);takeup=liftSlack?Math.min(.16,liftSlack/180):0;const v=b.bodies.find(v=>v.serial===grip?.serial);liftTime=1.10*(v&&isZombie(v.id)?clamp(.86+material(v.id).mass*.14,.95,1.08):1);advance('lift');liftX=rail}
   }else if(phase==='lift'){
    const t=clamp((phaseT-takeup)/liftTime,0,1);c.slack=takeup?liftSlack*(1-ease(phaseT/takeup)):0;c.y=mix(contactY,56,t);const jerkAge=phaseT-takeup,jerk=takeup&&jerkAge>0&&jerkAge<.20?Math.sin(jerkAge/.20*Math.PI*2)*(1-jerkAge/.20)*.018:0;c.tilt=mix(seatTilt,0,t)+jerk;c.x=mix(seatX,rail,t);
    const v=grip&&b.bodies.find(v=>v.serial===grip.serial);
    if(v&&grip.escape&&t>=.38){
     // A rarity roll can make the held doll wriggle free before carry.
     const u=clamp((t-.38)/.25,0,1),shake=Math.sin(u*Math.PI*6)*Math.sin(Math.PI*u);
     c.tilt+=shake*.085;grip.angle+=shake*.021;c.previewWriggle=shake;
     if(u>=1){
      const inward=v.x<250?1:-1;
      c.dropped=v.serial;c.previewEscape=true;previewEscaped=struggled=true;
      v.vx=inward*165;v.vy=38;v.w=inward*7;
      dropEvent={id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a,vx:v.vx,vy:v.vy,phase};
      grip=null;heldSerial=null;gripMode=null;
     }
    }
    if(phaseT>=liftTime+takeup){headMotion={x:c.x,v:0,tilt:0,w:0};advance('carry')}
   }else if(phase==='carry'){
    c.rail=mix(liftX,43,phaseT/1.20);c.y=56;
    const held=b.bodies.find(v=>v.serial===grip?.serial),massFactor=held&&isZombie(held.id)?clamp(Math.sqrt(material(held.id).mass),.92,1.16):1;pendulum(headMotion,c.rail,DT/massFactor);const loadedPose=suspendedPose({...headMotion,tilt:headMotion.tilt*.25*massFactor},56);c.x=loadedPose.x;c.y=loadedPose.y;c.tilt=loadedPose.tilt;
    if(phaseT>=1.95){c.releaseGap=c.gap;c.releaseLeft=c.leftGap;c.releaseRight=c.rightGap;advance('release')}
   }else if(phase==='release'){
    c.leftGap=mix(c.releaseLeft??CLOSED_GAP,OPEN_GAP,phaseT/.28);c.rightGap=mix(c.releaseRight??CLOSED_GAP,OPEN_GAP,phaseT/.28);c.gap=(c.leftGap+c.rightGap)/2;c.released=heldSerial;grip=null;c.active=false;
    if(phaseT>=.28){advance('fall');c.tilt=0;c.x=43;c.rail=43;}
   }else if(phase==='fall'){
    // Let the prize clear the tips, then return to the closed standby pose.
    c.leftGap=c.rightGap=c.gap=mix(OPEN_GAP,CLOSED_GAP,Math.max(0,phaseT-.40)/.40);
   }
   if(grip&&i>=struggleAt&&struggleAt>=0&&(phase==='lift'||phase==='carry')&&!struggled){
    const v=b.bodies.find(v=>v.serial===grip.serial);
    if(v){v.vx+=(seed%2?1:-1)*(155+tier(v.id)*55);v.vy+=155+tier(v.id)*25;v.w+=(seed%2?1:-1)*8;struggleTicks=32;struggled=true;}
   }
   for(const v of b.bodies)v.acting=!!grip&&v.serial===grip.serial&&struggleTicks>0;
   if(struggleTicks>0&&grip){const v=b.bodies.find(v=>v.serial===grip.serial);if(v){v.w+=(seed%2?1:-1)*.18;grip.angle+=Math.sin(struggleTicks*.5)*.013;}struggleTicks--;}
   if(phase!=='down')step(b.bodies,c,phase==='release'||phase==='fall',0,grip,collect);
   if(phase==='close'&&!grip&&!heldSerial&&!c.dropped){
    const v=b.bodies.find(v=>v.serial===c.target),kind=gripKind(c,v);
    if(kind){if(gripCandidate!==v.serial){gripFrames=0;gripCandidate=v.serial;}gripFrames++;if(gripFrames>=5){grip={serial:v.serial,dx:(v.x-c.x)*Math.cos(c.tilt)+(v.y-c.y)*Math.sin(c.tilt),dy:-(v.x-c.x)*Math.sin(c.tilt)+(v.y-c.y)*Math.cos(c.tilt),angle:v.a-c.tilt,gap:c.gap,kind,lost:0,escape:rarityEscape(seed,v)};heldSerial=v.serial;gripMode=kind;
      // Keep the existing occasional physical tug on common dolls only.
      const roll=((seed+String(v.serial).split('').reduce((s,k)=>s+k.charCodeAt(0),0))%19);
      if(stockTier(v.id)===0&&roll<3)struggleAt=i+28+roll*3;}}
    else gripFrames=0;
   }
   if(grip){
    const v=b.bodies.find(v=>v.serial===grip.serial);
    const kind=gripKind(c,v,4);
    grip.lost=kind?Math.max(0,grip.lost-2):grip.lost+1;
    if(!v||grip.lost>12||Math.hypot(c.x+grip.dx*Math.cos(c.tilt)-grip.dy*Math.sin(c.tilt)-v.x,c.y+grip.dx*Math.sin(c.tilt)+grip.dy*Math.cos(c.tilt)-v.y)>16||Math.abs(v.x-c.x)>42||Math.abs(v.a-grip.angle-c.tilt)>.65){if(v){c.dropped=v.serial;dropEvent={id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a,vx:v.vx,vy:v.vy,phase};}grip=null;heldSerial=null;gripMode=null;missed++}
   }
   c.phase=phase;c.ropeSide=rail>MAX_X*.77?-1:1;c.heldSerial=grip?.serial??null;c.heldId=grip?b.bodies.find(v=>v.serial===grip.serial)?.id:null;push(i,c);yield;
   if(phase==='emptyReturn'&&phaseT>=.45)break;
   if(phase==='fall'&&phaseT>.85&&!b.bodies.some(v=>v.serial===heldSerial||v.serial===c.dropped))break;
   if(phase==='fall'&&phaseT>2.7)break;
  }
   // Collect any displaced doll that reaches the chute during final settling as well.
  if(emptyReturn){
   // Keep simulating a falling prize; a grounded pile needs no extra playback.
   for(let k=0;k<720;k++){
    if(k%6===0&&!unsupported(b.bodies).length&&b.bodies.every(v=>Math.hypot(v.vx,v.vy)<24&&Math.abs(v.w)<1))break;
    step(b.bodies,null,false,0,null,collect);push(k,{...c,settling:true,missRecovery:k>=30&&!caught.length});yield;
   }
  }else yield* settleSteps(b.bodies,120,k=>push(k,{...c,settling:true}),collect);
  if(trace)frames.push({bodies:b.bodies.map(v=>({id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a,preview:!!v.preview})),claw:{...c},shake:0,prizes:caught.slice(),prizeLooks:caughtLooks.slice()});
  for(const v of b.bodies)delete v.acting;
  return {board:b,frames,caught,caughtLooks,gripMode,struggled,dropEvent,previewEscaped};
 }
 // One deterministic simulation, advanced in bounded slices by the UI.
 // A private result cache is consumed by the normal garage transaction.
 const prepared=new WeakMap();
 function simulate(board,command,trace=false){const it=simulateSteps(board,command,trace);let r;do{r=it.next()}while(!r.done);return r.value;}
 function startSimulation(board,command){
  const initial=JSON.stringify(board);let live=null,frames=[],prizes=[],prizeLooks=[],result=null,done=false;
  const it=simulateSteps(board,command,true,(b,f,caught,looks)=>{live=b;frames=f;prizes=caught;prizeLooks=looks});
  function advance(maxSteps=6,budget=7){
   const until=performance.now()+budget;let n=0;
   while(!done&&n++<maxSteps){const r=it.next();if(r.done){result=r.value;done=true;break;}if(performance.now()>=until)break;}
   return done;
  }
  function prepare(interrupt=false){
   if(interrupt&&!done&&(command.kind==='wiggle'||command.kind==='settle')&&live){
    const b=copy(live);for(const v of b.bodies)delete v.acting;
    result={board:b,caught:prizes.slice(),caughtLooks:prizeLooks.slice(),gripMode:null,struggled:false};done=true;it.return();
   }
   if(!done||!result)return false;
   prepared.set(command,{initial,result});return true;
  }
  return {advance,prepare,get frames(){return frames},get done(){return done}};
 }
 function awardCaught(d,caught,roster,looks=[]){
  if(!caught.length)return [];
  // Rarity and lifetime limits govern restocking, not a prize already through
  // the chute. The simulator removes each physical body before recording it.
  const rewards=[],knownHeroes=new Set(roster.map(h=>h.id));
  for(const [index,id] of caught.entries()){if(!knownHeroes.has(id)&&!isZombie(id))continue;d.craneCaughtCounts[id]=Math.min(1e9,catchCount(d,id)+1);if(isZombie(id)){const nuts=zombieNuts(id);d.craneNuts=Math.min(1e9,d.craneNuts+nuts);d.badges=(d.badges||0)+1;const look=looks[index];if(d.craneCatalogVersion===1){const collectible=collectionId(id,look);d.craneCatalogCounts[collectible]=Math.min(1e9,safeClearCount(d.craneCatalogCounts[collectible])+1);}rewards.push({id,zombie:true,newHero:false,nuts,...(look!==id&&geometry.has(look)&&(id===MASCOT_ID||look.startsWith(id+'@')&&variantMatches(id,look.slice(id.length+1)))?{look}: {})});continue;}const i=roster.findIndex(h=>h.id===id),was=owned(d,id);if(!was){d.craneOwned.push(id);if(id==='mechanic')d.mechanic=true}else{d.xp[i]=(d.xp[i]||0)+1;d.badges=(d.badges||0)+1}rewards.push({id,newHero:!was})}
  return rewards;
 }
 function modify(d,action,arg,roster,rng=Math.random){
  migrate(d,roster);
  if(action==='crane-collection-claim'){
   if(!catalogReady()||d.craneCatalogVersion!==1)return undefined;
   const group=collectionGroups(d,roster).find(g=>g.id===arg&&g.ready);
   if(!group)return undefined;
   d.craneCatalogClaims[group.id]=true;
   if(group.id==='elite')d.craneCatalogClaims.object=true; // both historic portions are settled
   d.tickets=Math.min(1e9,safeClearCount(d.tickets)+group.coins);
   d.craneNuts=Math.min(1e9,d.craneNuts+group.nuts);
   return 0;
  }
  if(action==='crane-insert'){
   if(!(d.tickets>0)||d.craneCredits>=999||d.craneReserved)return undefined;
   d.tickets--;d.craneCredits++;return 0;
  }
  if(action==='crane-reserve'){
   if(d.craneReserved||d.craneCredits<1||!valid(d.crane,roster)||empty(d.crane))return undefined;
   d.craneCredits--;d.craneReserved=true;return 0;
  }
  if(action==='crane-cancel'){
   if(!d.craneReserved)return undefined;
   d.craneReserved=false;d.craneCredits=Math.min(999,d.craneCredits+1);return 0;
  }
  if(action==='crane-init'){
   const policy=stockPolicy(d,roster);
   if(valid(d.crane,roster)&&!needsStockRefresh(d.crane,d,roster)&&(!empty(d.crane)||!hasStock(policy)))return undefined;
   if(!masksReady(roster))return undefined;
   const old=d.crane;
   if(valid(old,roster)&&!empty(old)){
    const regular=old.bodies.filter(v=>!v.preview);
    if(regular.length||old.bodies.some(v=>v.x<LEFT&&v.y>=DIVIDER_TOP)){d.crane=reconcileBoard(old,policy,rng);return 0;}
    d.crane=makeBoard(roster,rng,(old.round||0)+1,null,policy);return 0;
   }
   if([5,6,7,8].includes(old?.version)&&valid({...old,version:BOARD_VERSION},roster)&&old.bodies.length){
    d.crane=migrateV8Board(old,policy,rng);return 0;
   }
   if([5,6].includes(old?.version)&&old.bodies?.length){d.crane=populate(roster,rng,old.round||1,migrateV8Board(old,policy,rng),policy);return 0;}
   if([2,3,4].includes(old?.version)&&old.bodies?.length&&stockAllowed(old,policy)){d.crane={...old,version:BOARD_VERSION,kicks:old.version===2?3:old.kicks,last:null,bodies:old.bodies.map(v=>({...v,x:clamp(LEFT+(v.x-LEFT)*1.25,LEFT+35,RIGHT-35),y:v.y+120,a:clamp(Math.atan2(Math.sin(v.a),Math.cos(v.a)),-.65,.65),vx:0,vy:0,w:0}))};d.crane=migrateV8Board(d.crane,policy,rng);if(policy.preview){const d0=body(policy.preview,old.round+'-preview',300,120);d0.preview=true;d.crane.bodies.push(d0);}settle(d.crane.bodies,240);return 0;}
   d.crane=makeBoard(roster,rng,(old?.round||0)+1,null,policy);return 0;
  }
  if(action==='crane-reset'){
   if(d.craneNuts<RESET_COST||!valid(d.crane,roster)||!masksReady([...roster,...ZOMBIES]))return undefined;
   const cmd=resetCommand(d,roster,arg?.x);if(!cmd.roster.length&&!cmd.zombies.length&&!cmd.returning.length)return undefined;
   const p=arg&&typeof arg==='object'?prepared.get(arg):null;if(p)prepared.delete(arg);
   const sameRoster=Array.isArray(arg?.roster)&&JSON.stringify(arg.roster)===JSON.stringify(cmd.roster)&&JSON.stringify(arg.zombies)===JSON.stringify(cmd.zombies)&&arg.featured===cmd.featured&&JSON.stringify(arg.remaining)===JSON.stringify(cmd.remaining)&&JSON.stringify(arg.returning)===JSON.stringify(cmd.returning)&&arg.preview===cmd.preview&&JSON.stringify(arg.newHeroes??[])===JSON.stringify(cmd.newHeroes??[])&&JSON.stringify(arg.looks??[])===JSON.stringify(cmd.looks??[])&&!!arg.catalog===!!cmd.catalog&&JSON.stringify(arg.missing??[])===JSON.stringify(cmd.missing??[]);
   const result=p&&sameRoster&&p.initial===JSON.stringify(d.crane)?p.result:simulate(d.crane,cmd,false);
   d.crane=result.board;d.craneNuts-=RESET_COST;const rewards=awardCaught(d,result.caught,roster,result.caughtLooks);d.crane.last={kind:'reset',rewards};return 0;
  }
  if(!valid(d.crane,roster)||empty(d.crane))return undefined;
  const settleOnly=action==='crane-settle',wiggle=action==='crane-wiggle',kick=action==='crane-kick';if(!settleOnly&&!wiggle&&!kick&&action!=='crane-grab')return undefined;
  if(!settleOnly&&!wiggle&&(kick?d.crane.kicks<=0:!d.craneReserved&&d.craneCredits<1))return undefined;
  const cmd={...arg,kind:settleOnly?'settle':wiggle?'wiggle':kick?'kick':'grab'};
  if(!settleOnly&&!kick&&!wiggle&&(!Number.isFinite(cmd.x)||!Number.isFinite(cmd.depth)))return undefined;
  const p=arg&&typeof arg==='object'?prepared.get(arg):null;if(p)prepared.delete(arg);
  const r=p&&p.initial===JSON.stringify(d.crane)?p.result:simulate(d.crane,cmd,false);d.crane=r.board;
  if(!settleOnly&&!kick&&!wiggle){if(d.craneReserved)d.craneReserved=false;else d.craneCredits--;d.crane.attempts=(d.crane.attempts||0)+1}
  const rewards=awardCaught(d,r.caught,roster,r.caughtLooks);
  d.crane.last={kind:cmd.kind,rewards,gripMode:r.gripMode||null,struggled:!!r.struggled,dropped:!!r.dropEvent,previewEscaped:!!r.previewEscaped};return 0;
 }
 return {CATALOG_ZOMBIES,CATALOG_ADDITIONS,catalogReady,aliasMask,collectionId,collectionCount,collectionGroups,MASCOT_LOOK_COUNT,mascotLookKey,visualKey,plannedDollLooks,dropVariantMask,RARE_CAMPAIGN_STAGE,campaignClearCount,rarityCap,stockIds,cabinetStockIds,CABINET_HERO_LIMIT,CABINET_NEW_LIMIT,RESET_MIN,RESET_MAX,stockTier,catchLimit,catchCount,remainingStock,stockPolicy,stockAllowed,needsStockRefresh,needsPreviewRefresh,resetCommand,material,FREE_PLAY,RESET_COST,zombieNuts,ZOMBIES,isZombie,dollSize,dollScale,PILE_TOP,startSimulation,W,H,tier,owned,migrate,makeBoard,valid,empty,points,step,simulate,modify,shapes,aimTarget,finger,jaws,gripKind,OPEN_GAP,CLOSED_GAP,registerMask,masksReady,distance,MASK,ART,DESCEND_GAP,fingerContact,closeFinger,separateSplitGrip,unsupported,settle,pendulum,seatHead,contactSlope,suspendedPose,attachment,ROPE_PIVOT,FLOOR,LEFT,RIGHT,DIVIDER_TOP,CHUTE_RIGHT,MAX_X,MAX_DEPTH,BOARD_SIZE,BOARD_VERSION};
})();