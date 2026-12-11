'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../dist/zombie-soccer-sim.js');
const iso=()=>{const s=S.make(201);s.phase='play';s.z.forEach((z,i)=>{z.x=z.hx=i%2?410:70;z.y=z.hy=210+i*36;z.stun=3});return s;};
const b=(x,y,vx,vy,extra={})=>({id:50,x,y,vx,vy,owner:null,lock:0,inv:0,last:-1,charge:0,loose:0,team:-1,life:0,extra:false,kind:null,...extra});
const run=(s,k={},ai={})=>S.tick(s,[k,ai]);
{
 const s=S.make(9),x=s.keep[0].x,rows=s.keep.map(k=>k.y);
 for(let i=0;i<7;i++)run(s,{dx:1,dy:-1,y:210,kick:true,skill:true},{dy:1,y:490});
 assert.equal(s.phase,'kickoff');assert.ok(s.keep[0].x>x+8);assert.deepEqual(s.keep.map(k=>k.y),rows);assert.ok(s.keep.every(k=>k.vy===0));
}
{
 const s=iso();s.balls=[b(S.X0+S.BALL_R+1,350,-340,90)];run(s);
 assert.ok(s.balls[0].vx>0);assert.equal(s.stats.banks,1);
 s.balls=[b(74,S.Y0-2,-50,-340)];run(s);
 assert.ok(s.balls[0].vy>0);assert.equal(s.stats.banks,2);
}
{
 const s=iso(),k=s.keep[0];k.x=210;s.balls=[b(230,k.y-34,0,315)];
 run(s,{dx:1});assert.ok(s.balls[0].vx>120&&s.balls[0].vy<0);
 assert.deepEqual(s.stats.returns,[1,0]);assert.equal(s.balls[0].team,0);
 s.balls=[b(302,S.Y0-1,-6,-392,{team:0,last:0}),b(380,495,18,-223,{id:51,life:5,extra:true})];
 const before=k.x;run(s,{dx:1});assert.deepEqual(s.score,[1,0]);assert.equal(s.phase,'play');assert.ok(k.x>before);
 assert.equal(s.balls.length,2);assert.equal(s.balls[0].id,51);
 assert.ok(s.balls.some(q=>!q.extra),'base ball re-enters immediately, extra stays in the rally');
}
{
 const s=iso(),p=s.z[0];p.x=p.hx=240;p.y=p.hy=270;p.stun=0;
 s.balls=[b(240,298,0,-340)];run(s);const old=p.y;
 assert.ok(s.balls[0].vy>0&&p.stun>0&&p.ky<0);assert.equal(s.z.length,20);
 for(let i=0;i<10;i++)run(s);
 assert.ok(p.y<old-16,'knockback moves the same zombie, not just its sprite');
 for(let i=0;i<64;i++)run(s);
 assert.equal(s.z.length,20);assert.equal(p.stun,0,'zombie gets up');
}
{
 const s=iso(),k=s.keep[0],ai=s.keep[1];
 for(const i of s.items){i.x=s.keep[i.team].x;i.y=s.keep[i.team].y}
 run(s);assert.deepEqual(k.bag,['power']);assert.deepEqual(ai.bag,['power']);ai.bag=['pierce'];
 s.balls=[b(245,k.y-31,0,387)];
 run(s,{skill:true},{skill:true});
 assert.equal(s.balls[0].kind,'power');assert.ok(Math.hypot(s.balls[0].vx,s.balls[0].vy)>540);
 assert.equal(k.armed,null);assert.equal(ai.armed,'pierce');
 s.balls=[b(240,ai.y+30,0,-380)];run(s);let q=s.balls[0];assert.equal(q.kind,'pierce');
 const z=s.z[0];z.x=z.hx=q.x;z.y=z.hy=q.y+22;z.stun=0;q.inv=0;
 run(s);assert.ok(q.vy>0&&q.charge===3&&z.stun>0,'pierce hits zombies without reflecting');
 k.bag=['multi'];run(s,{skill:true});assert.equal(s.balls.length,3);
 assert.equal(s.balls.filter(b=>b.extra&&b.team===0).length,2);
 ai.bag=['multi'];run(s,{}, {skill:true});assert.equal(s.balls.length,5);
 k.bag=['multi'];run(s,{skill:true});assert.deepEqual(k.bag,['multi'],'cannot waste a multiball at the cap');
}
{
 const s=iso();s.overtime=true;s.balls=[b(302,S.Y0-1,-6,-392,{team:0,last:0})];run(s);
 assert.equal(s.phase,'end');assert.deepEqual(s.score,[1,0]);
}
{
 const a=S.make(4,15),b=S.make(4,15);
 for(let i=0;i<1100;i++){const c=[{dx:i%120<60?1:-1,skill:i%22===0},{x:230+(i%115),skill:i%39===0}];S.tick(a,c);S.tick(b,c);}
 assert.equal(JSON.stringify(a),JSON.stringify(b));
}
{
 const s=iso(),me=s.keep[0],cpu=s.keep[1];
 const concede=side=>{s.balls=[side===0?b(295,S.Y1-1,0,430,{team:1}):b(295,S.Y0+1,0,-430,{team:0})];run(s);};
 me.bag=['power','multi'];cpu.armed='pierce';
 concede(0);concede(0);assert.equal(s.phase,'play');assert.equal(me.armed,'power');assert.deepEqual(me.bag,['multi']);assert.equal(cpu.armed,'pierce');
 concede(1);assert.deepEqual(s.streak,[1,0]);concede(0);concede(0);assert.equal(s.phase,'play');assert.deepEqual(s.streak,[0,2]);
 concede(0);assert.deepEqual(s.score,[1,5]);assert.equal(s.phase,'serve');assert.equal(s.restart.team,0);assert.deepEqual(s.streak,[0,0]);
 assert.equal(cpu.armed,null);assert.equal(me.bag.length,0);assert.equal(s.balls.length,1);
 const waiting=s.time,x=me.x;
 for(let i=0;i<29;i++)run(s,{dx:1});assert.equal(s.phase,'serve');assert.equal(s.time,waiting);assert.ok(me.x>x+28);
 run(s,{serve:true});assert.equal(s.phase,'play');assert.ok(s.balls[0].vy<0&&s.balls[0].team===0);
}
{
 const s=S.make(81);assert.equal(s.time,120);s.phase='play';s.time=S.DT/3;s.score=[3,3];s.keep[0].bag=['power'];
 run(s);assert.equal(s.half,2);assert.equal(s.time,120);assert.deepEqual(s.score,[3,3]);assert.equal(s.keep[0].armed,'power');
 s.time=S.DT/3;run(s);assert.equal(s.overtime,true);
 for(let i=0;i<1600;i++)run(s);assert.equal(s.phase,'play','golden goal has no timeout');
 s.balls=[b(298,S.Y0+1,0,-410,{team:0})];run(s);assert.equal(s.phase,'end');assert.deepEqual(s.score,[4,3]);
}
{
 const s=S.make(42),k=s.keep[0],opp=s.keep[1];
 const [home,away]=s.items;
 assert.equal(home.kind,away.kind);assert.equal(home.x+away.x,S.W);assert.equal(home.y+away.y,S.H);
 // An opponent's projectile cannot take the blue-side crate.
 s.phase='play';s.balls=[b(home.x,home.y,0,0,{team:1,inv:1})];run(s);
 assert.equal(k.bag.length,0);assert.ok(s.items.includes(home));
 s.balls[0].team=0;run(s);
 assert.deepEqual(k.bag,['power']);assert.ok(s.items.includes(away));run(s);assert.equal(k.armed,'power');assert.equal(opp.bag.length,0);
 assert.ok(s.events.some(e=>e.type==='pickup'&&e.team===0&&e.x===home.x&&e.y===home.y));
}
{
 const s=iso(),k=s.keep[0];s.balls=[b(k.x,k.y-34,0,323)];run(s);
 const first=Math.hypot(s.balls[0].vx,s.balls[0].vy);
 assert.ok(first>=480&&first<=522);assert.equal(s.balls[0].boost,.52);
 for(let j=0;j<17;j++)run(s);
 assert.ok(Math.hypot(s.balls[0].vx,s.balls[0].vy)>first*.96);
}
const totals={banks:0,bumps:0,dribble:0,volleys:0,returns:[0,0],skills:[0,0],goals:[0,0],passes:[0,0],receives:[0,0],tackles:[0,0],shots:[0,0]};
function follow(s,t){
 const k=s.keep[0],p=s.balls.filter(b=>b.owner===null&&b.vy>60).sort((a,b)=>(k.y-a.y)/a.vy-(k.y-b.y)/b.vy)[0];
 const x0=S.X0+S.BALL_R,x1=S.X1-S.BALL_R,d=x1-x0;
 const reflect=x=>{const a=((x-x0)%(2*d)+2*d)%(2*d);return x0+(a>d?2*d-a:a)};
 const x=p?reflect(p.x+p.vx*Math.max(0,Math.min(.65,(k.y-p.y)/p.vy)))+Math.sin(t/112)*21:s.items.find(i=>i.team===0)?.x??240;
 return {x};
}
for(let seed=2;seed<42;seed++){
 const s=S.make(seed,35);let t=0;while(s.phase!=='end'&&t++<10000){
  S.tick(s,[follow(s,t)]);
  assert.ok(s.balls.length<=S.MAX_BALLS);assert.equal(s.z.length,20);
  for(const b of s.balls)assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y));
 }
 assert.equal(s.phase,'end');assert.ok(s.stats.banks>10);
 assert.ok(s.stats.dribble<=12,'controlled zombie carries stay rare');
 for(const k of ['banks','bumps','dribble','volleys'])totals[k]+=s.stats[k];
 for(let n=0;n<2;n++){totals.goals[n]+=s.score[n];totals.returns[n]+=s.stats.returns[n];totals.skills[n]+=s.stats.skills[n];for(const k of ["passes","receives","tackles","shots"])totals[k][n]+=s.stats[k][n];}
}
assert.ok(totals.volleys>15&&totals.volleys<180,'occasional fast volley in ordinary seeded matches');
assert.ok(totals.dribble>20&&totals.bumps>totals.dribble*10);
for(const k of ['passes','receives','tackles','shots'])assert.ok(totals[k].every(n=>n>10),k+' occurs for both teams');
console.log('40-match aggregate',totals);assert.ok(totals.goals.every(g=>g>18)&&totals.returns.every(r=>r>500)&&totals.skills.every(n=>n>80));
assert.match(fs.readFileSync('dist/index.html','utf8'),/id="soccer-entry" data-mode-name="SOCCER"/);
assert.doesNotMatch(fs.readFileSync('dist/zombie-soccer.html','utf8'),/id="(?:skill|kick)"/);
console.log('PASS v654 teams, club tactics, stat linkage, mirrored pickups and rebound boost, continuous controls, wall banks, skill ownership, no zombie removal, three-goal reset, two halves and unlimited golden goal, deterministic 40-match balance',totals);
{
 assert.equal(S.G1-S.G0,210);
 for(const [team,y,dy] of [[0,S.Y0,-1],[1,S.Y1,1]]){
  for(const [x,isGoal] of [[120,false],[142,false],[145,true],[240,true],[335,true],[338,false],[360,false]]){
   const s=iso();s.keep[1-team].x=55;
   s.balls=[b(x,y+dy*2,0,dy*490)];
   run(s);
   assert.equal(s.score[team],Number(isGoal),'visible goal and solid end boards agree');
   const e=s.events.find(v=>v.type===(isGoal?'goal':'wall'));
   assert.ok(e);
   assert.equal(isGoal?e.y<S.CY:e.y===S.Y0,team===0);
  }
 }
}
{
 const s=iso();s.streak=[3,2];s.balls=[b(295,S.Y1-1,0,430,{team:1})];run(s);
 assert.equal(s.restart.team,0);
 for(let i=0;i<76;i++)run(s,{dx:i<45?1:-1});
 assert.equal(s.phase,'play','automatic serve if the player does not drag');
 assert.ok(s.balls.some(b=>b.team===0&&b.vy<0));
}

{
 const s=S.make(52);
 assert.equal(s.z.length,20);
 for(const flank of [s.z.slice(0,10),s.z.slice(10,20)]){
  assert.deepEqual([0,1,2].map(role=>flank.filter(z=>z.role===role).length),[4,4,2]);
  assert.deepEqual([...new Set(flank.map(z=>z.kind))],[s.clubs[flank[0].team]]);
  assert.ok(flank.every(z=>z.team===flank[0].team&&z.kind<4));
 }
 const html=fs.readFileSync('dist/zombie-soccer.html','utf8');
 assert.doesNotMatch(html,/<header|class="board"|id="(?:blue|red|time|home-label|away-label)"/);
}
{
 const s=iso();s.tick=400;s.volleyAt=0;
 const striker=s.z.find(z=>z.role===2);striker.x=203;striker.y=354;striker.stun=0;
 const q=b(240,351,-20,430);s.balls=[q];
 s.volley={z:striker.id,b:q.id,prep:400,end:425,dir:1};
 for(let i=0;i<7&&!s.stats.volleys;i++)run(s);
 assert.equal(s.stats.volleys,1);
 assert.ok(Math.hypot(q.vx,q.vy)>=512);
 assert.equal(q.team,striker.team);assert.equal(q.last,striker.id);
 assert.ok(s.events.some(e=>e.type==='volley'));
}

assert.match(fs.readFileSync("dist/zombie-soccer.html","utf8"),/id="field" width="450" height="710"/);

{
 const ace={id:'ace',speed:480,reach:82,power:1}, ruby={id:'ruby',speed:720,reach:46,power:1};
 const a=S.make(123,120,[ace,ruby]),r=S.make(123,120,[ruby,ace]),gear=S.make(123,120,[{...ace,speed:540,reach:94,power:1.3},ruby]);
 assert.deepEqual(a.clubs,[0,3]);assert.deepEqual(r.clubs,[3,0]);
 assert.ok(a.keep[0].r>r.keep[0].r);assert.ok(gear.keep[0].r>a.keep[0].r);assert.ok(gear.keep[0].profile.force>a.keep[0].profile.force);
 for(let i=0;i<17;i++){run(a,{dx:1});run(r,{dx:1});run(gear,{dx:1});}
 assert.ok(r.keep[0].x>gear.keep[0].x&&gear.keep[0].x>a.keep[0].x);
 assert.equal(a.keep[0].y,r.keep[0].y);
}
