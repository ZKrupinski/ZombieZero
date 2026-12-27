/* STAGING adapter design only. Do not install on live gameplay without complete asset and visual QA.
 * Does not change spawn, damage, collision, stage progression, save or timing. */
(function(global){'use strict';
const EX={"half-lid":3,"raised-brow":2,"uneven-eyes":6,"extra-teeth":15,"slack-jaw":7,"heart-eyes":33,"heart-teeth":33,"uneven-jaw":23};const HA={chestnut:2,blond:3,red:5};
function hash(seed,salt){let x=(Math.floor(seed*1000000)^salt)>>>0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0;}
function skinFor(z,q){if(Number.isInteger(z?.renewalSkin)&&z.renewalSkin>=1&&z.renewalSkin<=8)return z.renewalSkin;
 // Retain the prior canonical-green majority and old saved palette groups, split only within related green/mint tones.
 const explicit=Number.isInteger(z?.paletteVariant);const groups=[[1],[2,3,6],[4,5],[7],[8]];let old;if(explicit)old=Math.max(0,Math.min(4,z.paletteVariant));else{const u=q<=0?0:(Math.sin(q*12.9898+78.233)*43758.5453)%1;const r=u<0?u+1:u;old=r<.55?0:r<.73?1:r<.87?2:r<.96?3:4;}const choices=groups[old];return choices[hash(q,0x9c03)%choices.length];}
function variantFor(z,m){const q=Number.isFinite(z?.seed)?z.seed:0;const choose=(xs,s)=>xs[hash(q,s)%xs.length];return{outfit:choose(m.outfit_ids,0x1642),face:EX[z?.expression]||choose(m.face_ids,0x27a1),hair:HA[z?.hairColor]||choose(m.hair_ids,0x44ef),skin:skinFor(z,q)};}
function frameOf(z,t){if((z.recoil||0)>.015)return{kind:'hit',frame:(z.recoil||0)>.17?0:1,direction:'front'};const d=(z.moveDir||0)<-.3?'left':(z.moveDir||0)>.3?'right':'front',seed=Number.isFinite(z.seed)?Math.max(0,z.seed):0,fps=6.4*(.92+.16*((seed*.61803398875)%1)),phase=((seed*.41421356237)%1)*8;return{kind:'walk',direction:d,frame:Math.floor((Math.max(0,t)*fps+phase)%8)};}
class Adapter {
 constructor(walk,hit,death,opts={}){this.walk=walk;this.hit=hit;this.death=death;this.enabled=false;this.allowPartial=opts.allowPartial===true;this.allowed=new Set();this.actorVariants=new Map();this.variantResolver=opts.variantResolver||variantFor;this.skipWarm=opts.skipWarm===true;}
 // Call only during a loading screen after all images have decoded. Freeze per-stage eligibility.
 // Without all hit/death asset coverage, no entity transitions from new walking art to old death art.
 prepare(actors){this.allowed.clear();this.actorVariants.clear();const variants=[];for(const z of actors){if(!z||z.boss||(z.form??0)!==0||Number.isInteger(z.eliteKind))continue;const v=this.variantResolver(z,this.walk.m,variants.length),key=this.seedKey(z);if(this.complete(v)){this.allowed.add(key);this.actorVariants.set(key,v);variants.push(v);}}
 const unique=[...new Map(variants.map(v=>[[v.outfit,v.face,v.hair,v.skin].join(':'),v])).values()];
 if(!this.skipWarm){this.walk.warmActors(unique.flatMap(v=>this.walk.m.directions.map(d=>({v,d}))));this.hit?.warmMotion(unique);this.death?.warmMotion(unique);}this.enabled=true;return this.allowed.size;}
 seedKey(z){return [z.seed,z.expression||'',z.hairColor||'',z.paletteVariant??'',z.renewalSkin||''].join('|');}
 complete(v){return this.walk.m.body['C'+String(v.outfit).padStart(2,'0')]&&(!this.walk.walkAvailable||this.walk.m.directions.every(d=>[0,1,2,3,4,5,6,7].every(f=>this.walk.walkAvailable(v,d,f))))&&(this.allowPartial||(this.hit?.available({...v,face:29},'hit')&&this.hit?.available({...v,face:26},'hit')&&this.death?.available(v,'normal')&&this.death?.available(v,'critical')));}
 eligible(z){return this.enabled&&!z.boss&&(z.form??0)===0&&!Number.isInteger(z.eliteKind)&&this.allowed.has(this.seedKey(z));}
 draw(ctx,z,t){if(!this.eligible(z))return false;const v=this.actorVariants.get(this.seedKey(z)),f=frameOf(z,t),x=z.x+z.w/2,y=z.y+z.h+2,scale=this.walk.m.recommended_game_scale;const flash=z.flash>.075;if(f.kind==='hit'&&this.hit?.drawPackedHit?.(ctx,{...v,face:f.frame===0?29:26},f.frame,x,y,scale,flash))return true;if(flash){ctx.save();ctx.filter='brightness(1.42) saturate(1.08)';}try{if(f.kind==='hit'){const hurt={...v,face:f.frame===0?29:26};if(!this.hit?.available(hurt,'hit'))return this.allowPartial&&this.walk.drawAtFoot(ctx,v,'front',0,x,y,scale);return this.hit.drawMotion(ctx,hurt,'hit',f.frame,x,y,scale);}return this.walk.drawAtFoot(ctx,v,f.direction,f.frame,x,y,scale);}finally{if(flash)ctx.restore();}}
 drawDeath(ctx,z,critical,t,scale=1){if(!this.eligible(z))return false;const v=this.actorVariants.get(this.seedKey(z)),kind=critical?'critical':'normal',duration=critical?.580:.520,f=Math.min(7,Math.max(0,Math.floor(t/duration*8))),x=z.x+z.w/2,y=z.y+z.h+2;if(!this.death?.available(v,kind))return false;const blend=Math.max(0,Math.min(1,t/.035));if(blend<1){ctx.save();ctx.globalAlpha=(ctx.globalAlpha??1)*(1-blend);this.draw(ctx,z,0);ctx.restore();}ctx.save();ctx.globalAlpha=(ctx.globalAlpha??1)*blend;try{const reacted=f<=1?{...v,face:29}:f===2?{...v,face:26}:v;return this.death.drawMotion(ctx,reacted,kind,f,x,y,(this.death.m.display_scale??100/240)*scale);}finally{ctx.restore();}}
 disable(){this.enabled=false;this.allowed.clear();this.actorVariants.clear();}
}
async function prepareStage(walkManifest,hitManifest,deathManifest,actors,source,opts={}){
 const v=actors.filter(z=>z&&!z.boss&&(z.form??0)===0&&!Number.isInteger(z.eliteKind)).map(z=>variantFor(z,walkManifest));const outfitIds=[...new Set(v.map(x=>x.outfit))];
 const loadOpts={...opts,outfitIds};const [walk,hit,death]=await Promise.all([ZZRenewalCatalog.load(walkManifest,n=>source('walk',n),{...loadOpts,maxBytes:opts.walkCacheBytes||12*1024*1024}),ZZRenewalCatalog.loadMotion(hitManifest,n=>source('hit',n),{...loadOpts,maxBytes:opts.hitCacheBytes||4*1024*1024}),ZZRenewalCatalog.loadMotion(deathManifest,n=>source('death',n),{...loadOpts,maxBytes:opts.deathCacheBytes||8*1024*1024})]);const a=new Adapter(walk,hit,death,opts);const count=a.prepare(actors);return {adapter:a,eligibleCount:count,outfitIds};
}
global.ZZRenewalStaging={Adapter,variantFor,frameOf,prepareStage};
})(typeof window!=='undefined'?window:globalThis);
