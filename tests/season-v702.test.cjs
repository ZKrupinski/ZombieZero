'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let stored,blocked=false;
const heroes='ace ruby liam mechanic scarlet luna bunny zero riot yuki peach'.split(' ').map(id=>({id}));
function boot(){
 const ctx=vm.createContext({window:{},document:{getElementById:()=>null},localStorage:{
  getItem:()=>stored,setItem:(k,v)=>{if(blocked)throw Error('quota');stored=v}
 }});
 for(const name of ['crane','garage','season','progression'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx);
 ctx.window.ZZGarage.configureRoster(heroes);
 ctx.window.ZZGarage.enableCrane();
 return ctx.window;
}
const {ZZSeason:S,ZZGarage:G,ZZCrane:C,ZZProgression:P}=boot();
const sun=new Date(2025,11,28,23,59),mon=new Date(2025,11,29,0,0),jan=new Date(2026,0,1);
const data={};
for(let i=0;i<20;i++)S.track(data,'wave',sun);
assert.equal(S.goals(data,sun)[0].value,2);
assert.equal(S.goals(data,sun)[2].value,15);
assert(S.goals(data,mon).every(m=>!m.ready));
for(let i=0;i<3;i++)S.track(data,'boss',mon);
S.track(data,'grab',mon);
assert(S.goals(data,mon)[1].ready);
assert(!S.goals(data,jan)[1].ready);
assert(S.goals(data,jan)[3].ready);
S.claim(data,S.goals(data,jan)[3]);
assert(S.goals(data,mon)[3].done);
assert(!S.goals(data,new Date(2026,0,5))[3].done);
const compare=(a,b)=>b.score-a.score;
function record(hero,score,now=mon){return S.record(data,'campaign',{hero,score},compare,now)}
assert.equal(record('ace',10),1);
assert.equal(record('ace',7),0);
assert.equal(S.record(data,'campaign',{hero:'ace',score:5,clears:1},compare,mon),0);
S.record(data,'mini',{hero:'ace',score:10,clears:3},compare,mon);
assert.equal(S.board(data,mon).stamps.join(','),'ace');
assert.equal(S.board(data,jan).stamps.length,0);
assert.equal(record('ruby',10),2);
assert.equal(record('ruby',12),1);
assert.equal(S.board(data,mon).rows.campaign.length,2);
assert.equal(S.board(data,jan).winners.campaign.hero,'ruby');
assert.equal(S.board(data,jan).rows.campaign,undefined);
assert.equal(S.board(data,new Date(2026,1,1)).winners.campaign,undefined);
assert.equal(record('ace',3,jan),1);
assert.equal(S.board(data,jan).winners.campaign.score,12);

// Real crane transactions. One body opposite the claw makes all ten misses deterministic.
for(const h of heroes){
 const alpha=new Uint8Array(C.MASK*C.MASK);
 for(let y=24;y<72;y++)for(let x=24;x<72;x++)alpha[y*C.MASK+x]=255;
 C.registerMask(h.id,alpha);
}
const d=P.garage();
d.crane={version:C.BOARD_VERSION,round:1,bodies:[{id:'ace',serial:'far',x:310,y:500,a:0,vx:0,vy:0,w:0}],kicks:3,attempts:0,last:null};
const act=(a,command=null)=>P.garageAction('crane-'+a,command,0);
const attempt=()=>act('grab',{x:140,depth:520});
assert(!attempt());
assert(!P.missions()[1].ready);
for(let i=1;i<=10;i++){
 assert(act('insert'));
 assert(act('reserve'));
 if(i===10){
  blocked=true;
  assert(!attempt());
  assert.equal(P.garage().recruitStreak,9);
  assert(P.garage().craneReserved);
  assert(!G.isOwned(1,P.garage()));
  blocked=false;
 }
 assert(attempt());
 assert(!attempt());
 assert.equal(P.garage().recruitStreak,i%10);
 assert.equal(P.garage().craneOwned.length,i===10?2:1);
}
assert(P.garage().crane.last.rewards[0].guaranteed);
assert(G.isOwned(1,P.garage()));
assert.equal(P.garage().craneCaughtCounts.ruby,undefined);
assert.equal(P.garage().tickets,0);
const grab=P.missions()[1];
assert(grab.ready);
blocked=true;
assert(!P.claimGoal(grab.id));assert.equal(P.chips(),0);assert(P.missions()[1].ready);
blocked=false;
assert(P.claimGoal(grab.id));assert.equal(P.chips(),5);
assert(!P.claimGoal(grab.id));
P.startRun('campaign');
assert(P.grant('wave',1,10));assert(!P.grant('wave',1,10));
assert(!P.missions()[0].ready);
assert(P.grant('wave',2,10));
assert(P.claimGoal(P.missions()[0].id));
assert.equal(P.garage().tickets,3);
assert.equal(P.finishRun(123,0,'ace').seasonRank,1);
blocked=true;
assert(!P.purchase('dual'));
assert.equal(P.chips(),25);assert.equal(P.level('dual'),0);
blocked=false;
const restored=boot().ZZProgression;
assert.equal(restored.garage().season.rows.campaign[0].score,123);
assert(!restored.claimGoal(grab.id));assert(restored.missions()[0].done);
assert(G.isOwned(1,restored.garage()));

// A natural recruit resets the counter. Locked rares and unpaid movement do not advance it.
const d2=G.blank();
const settle=(action,...rewards)=>{
 d2.crane={last:{rewards}};return G.settlePrizes(d2,'crane-'+action);
};
d2.recruitStreak=9;
d2.craneOwned.push('ruby');
settle('grab',{id:'ruby',newHero:true});
assert.equal(d2.recruitStreak,0);
settle('kick');settle('reset');settle('settle');settle('wiggle');
assert.equal(d2.recruitStreak,0);
d2.craneOwned.push('liam');
d2.best.endless=30;d2.best.campaign=9;
for(let i=0;i<10;i++)settle('grab');
assert.equal(d2.craneOwned.length,3);assert.equal(d2.recruitStreak,0);
d2.best.campaign=10;
for(let i=0;i<80;i++)settle('grab');
assert(d2.mechanic);assert.equal(d2.craneOwned.length,11);
assert.equal(G.recruitOffer(d2).target,undefined);
d2.xp[0]=51;
assert.equal(settle('grab',{id:'ace'},{id:'ace'},{id:'z',zombie:true}),15);
assert.equal(d2.crane.last.rewards[0].chips,5);
assert.equal(d2.crane.last.rewards[1].chips,10);
assert.equal(d2.recruitStreak,0);
console.log('Season rollover, paid grabs, recruit guarantee, duplicate rewards, mission claims and save rollback verified');
