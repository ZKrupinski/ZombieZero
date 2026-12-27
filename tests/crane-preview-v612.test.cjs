'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math,performance:{now:()=>Date.now()}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/crane.js','utf8'),ctx);vm.runInContext(fs.readFileSync('dist/garage.js','utf8'),ctx);
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,roster=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'].map(id=>({id}));
G.configureRoster(roster);G.enableCrane();
// Procedural test fixtures only; production registers alpha from original sprite pixels.
assert(!C.masksReady(roster));
for(const h of [...roster,...C.ZOMBIES]){
 const alpha=new Uint8Array(C.MASK*C.MASK);
 for(let y=0;y<C.MASK;y++)for(let x=0;x<C.MASK;x++){
  const size=C.dollSize(h.id)/C.ART,xx=(x-47.5)/size,yy=(y-47.5)/size;
  if((Math.abs(xx)<21&&yy>-36&&yy<7)||(Math.abs(xx)<34&&yy>3&&yy<32)||(xx<-23&&xx>-36&&yy>-22&&yy<5)||(h.id==='bunny'&&yy<-31&&yy>-42&&Math.abs(Math.abs(xx)-12)<4))alpha[y*C.MASK+x]=255;
 }
 C.registerMask(h.id,alpha);
}
assert(C.masksReady(roster));
assert(C.material('z_big_zombie').mass>C.material('z_green_zombie').mass,'large doll has greater mass');
// Sparse stock makes deterministic physics QA fast; browser QA covers the full game pile.
const sparse=()=>{const d=G.blank();for(const h of [...roster,...C.ZOMBIES])if(C.stockTier(h.id)===0)d.craneCaughtCounts[h.id]=C.catchLimit(h.id)-(h.id==='ace'?1:0);return d;};
const save=sparse();
let seed=158;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),make=(s)=>C.makeBoard(roster,rng,1,null,C.stockPolicy(s,roster));
const peek=(b)=>b.bodies.filter(v=>v.preview);
const expected=(b,id)=>assert.equal(JSON.stringify(peek(b).map(v=>v.id)),JSON.stringify(id?[id]:[]));
const fresh=make(save);
expected(fresh,'mechanic');
assert.equal(fresh.bodies.filter(v=>C.stockTier(v.id)>0).length,1);
assert(!C.needsStockRefresh(fresh,save,roster));
const legacy={...fresh,bodies:fresh.bodies.filter(v=>!v.preview)};
assert(C.needsPreviewRefresh(legacy,save,roster));
save.crane=legacy;save.craneNuts=5;
assert.equal(C.modify(save,'crane-init',null,roster,rng),0);
expected(save.crane,'mechanic');
const reset=C.resetCommand(save,roster);
assert.equal(C.modify(save,'crane-reset',reset,roster,rng),0);
expected(save.crane,'mechanic');
assert(!save.crane.last.rewards.some(r=>r.id==='mechanic'));

const doll={id:'mechanic',serial:'locked-next-doll',x:240,y:502,a:0,vx:0,vy:0,w:0,preview:true};
const fixture={version:C.BOARD_VERSION,round:1,bodies:[doll],kicks:3,attempts:0,last:null};
const cmd={kind:'grab',x:240,depth:C.MAX_DEPTH};
// The same physical rare doll must have both outcomes across attempts.
const trials=Array.from({length:20},(_,attempts)=>{
 const board={...fixture,attempts},r=C.simulate(board,cmd,true);
 return {board,r};
});
const escaped=trials.find(({r})=>r.previewEscaped&&r.caught.length===0);
const won=trials.find(({r})=>r.caught.includes('mechanic'));
assert(escaped&&won,'a rare preview can escape or successfully reach the chute');
const escapeAttempts=(id,preview)=>Array.from({length:20},(_,attempts)=>{
 const board={...fixture,attempts,bodies:[{...doll,id,preview}]};
 return C.simulate(board,cmd).previewEscaped;
});
const rare=trials.map(({r})=>r.previewEscaped),epic=escapeAttempts('zero',false),legend=escapeAttempts('scarlet',false);
assert(rare.every((escaped,i)=>!escaped||epic[i])&&epic.every((escaped,i)=>!escaped||legend[i]),'higher stock tiers increase the same stable escape roll, without requiring a preview flag');
assert(rare.filter(Boolean).length<epic.filter(Boolean).length&&epic.filter(Boolean).length<legend.filter(Boolean).length,'the tiers exercise distinct escape odds');
const preview=escaped.r;
const first=preview.frames.find(f=>f.claw.phase==='lift'&&f.claw.heldId==='mechanic');
const drop=preview.dropEvent;
assert(first&&drop.phase==='lift'&&drop.y<first.bodies[0].y-80,'physically raised before escape');
assert(preview.frames.some(f=>f.bodies.some(v=>Math.abs(v.wriggle||0)>.25)),'escape visibly wriggles');
assert.equal(preview.caught.length,0);expected(preview.board,'mechanic');
assert.equal(C.simulate(escaped.board,cmd).previewEscaped,true,'same attempt replays deterministically');
save.crane=escaped.board;save.craneCredits=1;
assert.equal(C.modify(save,'crane-grab',cmd,roster),0);
assert.equal(save.craneCredits,0);assert.equal(C.catchCount(save,'mechanic'),0);assert(!C.owned(save,'mechanic'));
assert(save.crane.last.previewEscaped&&save.crane.last.rewards.length===0);

const chanceWin=sparse();chanceWin.crane=won.board;chanceWin.craneCredits=1;
assert.equal(C.modify(chanceWin,'crane-grab',cmd,roster),0);
assert.equal(C.catchCount(chanceWin,'mechanic'),1);
assert(C.owned(chanceWin,'mechanic'),'preview stock pays normally when the grip succeeds');
assert.equal(chanceWin.crane.bodies.length,0);

const chute={...doll,x:45,y:C.FLOOR+45,vx:0,vy:100};
const physical=[chute],exits=[];
C.step(physical,null,false,0,null,v=>exits.push(v.id));
assert.equal(physical.length,0);assert.deepEqual(exits,['mechanic']);
for(const kind of ['settle','grab']){
 const loose=sparse();loose.crane={...fixture,bodies:[chute]};loose.craneCredits=1;
 assert.equal(C.modify(loose,'crane-'+kind,{kind,x:400,depth:520},roster),0);
 assert.equal(loose.crane.last.rewards[0].id,'mechanic');
 assert.equal(loose.crane.bodies.length,0);
 assert.equal(C.catchCount(loose,'mechanic'),1);
 assert.equal(loose.craneCredits,kind==='settle'?1:0);
}
const interrupted=sparse();interrupted.crane={...fixture,bodies:[chute,{...doll,id:'ace',serial:'stays-in-pile'}]};
const settle={kind:'settle',x:240};
const session=C.startSimulation(interrupted.crane,settle);session.advance(1,1000);
assert(session.prepare(true),'interrupted idle settle can commit its partial result');
assert.equal(C.modify(interrupted,'crane-settle',settle,roster),0);
assert.equal(C.catchCount(interrupted,'mechanic'),1,'already collected prize survives interruption');
assert.equal(interrupted.crane.bodies.length,1);
assert.equal(C.modify(interrupted,'crane-settle',{kind:'settle',x:240},roster),0);
assert.equal(C.catchCount(interrupted,'mechanic'),1,'the same physical prize cannot pay twice');

const unlocked=sparse();for(const z of C.ZOMBIES)if(C.stockTier(z.id)===1)unlocked.craneCaughtCounts[z.id]=C.catchLimit(z.id);unlocked.best.campaign=50;unlocked.craneOwned=['ace','ruby','liam'];
const eligible=C.stockPolicy(unlocked,roster);
assert.equal(eligible.featured,'mechanic');assert.equal(eligible.preview,'zero');
const promoted=make(unlocked);
expected(promoted,'zero');
assert.equal(promoted.bodies.filter(v=>!v.preview&&v.id==='mechanic').length,1);
unlocked.crane={...won.board,bodies:[{...doll,serial:won.board.bodies[0].serial,preview:false}]};unlocked.craneCredits=1;
assert.equal(C.modify(unlocked,'crane-grab',cmd,roster),0);
assert(C.owned(unlocked,'mechanic'),'normal eligible doll remains catchable');
unlocked.craneOwned.push('luna','bunny');
assert.equal(C.stockPolicy(unlocked,roster).preview,'scarlet');
unlocked.craneOwned.push('zero','riot','yuki','peach');
assert.equal(C.stockPolicy(unlocked,roster).preview,null,'no invented tier beyond Legendary');
console.log('PASS one next-tier preview on init and reset, deterministic escape or win, physical preview chute reward, idle interruption and no duplicate payout');
