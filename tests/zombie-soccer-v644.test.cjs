'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../dist/zombie-soccer-sim.js');
const iso=()=>{const s=S.make(201);s.phase='play';s.z.forEach((z,i)=>{z.x=z.hx=i%2?410:70;z.y=z.hy=210+i*36;z.stun=3});return s;};
const b=(x,y,vx,vy,extra={})=>({id:50,x,y,vx,vy,owner:null,lock:0,inv:0,last:-1,loose:0,team:-1,touchTeam:-1,pass:null,links:0,...extra});
const run=(s,k={},ai={})=>S.tick(s,[k,ai]);
const speed=q=>Math.hypot(q.vx,q.vy);
{
 const s=S.make(9),x=s.keep[0].x,rows=s.keep.map(k=>k.y);
 for(let i=0;i<7;i++)run(s,{dx:1,dy:-1,y:210,kick:true,skill:true},{dy:1,y:490});
 assert.equal(s.phase,'kickoff');assert.ok(s.keep[0].x>x+8);assert.deepEqual(s.keep.map(k=>k.y),rows);
 for(let i=0;i<30;i++)run(s,{skill:true});
 assert.equal(s.balls.length,1);
 for(const k of s.keep)assert.ok(!('bag' in k)&&!('armed' in k));
 assert.ok(!('items' in s));
}
{
 const s=iso();s.balls=[b(S.X0+S.BALL_R+1,350,-340,90)];run(s);
 assert.ok(s.balls[0].vx>0);assert.equal(s.stats.banks,1);
 s.balls=[b(74,S.Y0-2,-50,-340)];run(s);
 assert.ok(s.balls[0].vy>0);assert.equal(s.stats.banks,2);
}
{
 const hit=(motion,offset,angle=0)=>{const s=iso(),k=s.keep[0];k.vx=motion;
  s.balls=[b(k.x+offset,k.y-25,angle,317)];run(s,{dx:Math.sign(motion)});
  assert.equal(s.stats.returns[0],1);const q=s.balls[0];assert.ok(q.vy<0);return{v:speed(q),vx:q.vx};};
 const centered=hit(0,0),swept=hit(240,12),reverse=hit(-240,-12),opposed=hit(-160,25),aligned=hit(160,25),oblique=hit(0,0,240);
 assert.ok(swept.v>centered.v+60&&swept.vx>160&&reverse.vx<-160);
 assert.ok(Math.abs(swept.v-reverse.v)<1e-5);
 assert.ok(aligned.v>opposed.v+30&&aligned.vx>opposed.vx);
 assert.ok(oblique.vx>0&&centered.vx===0);
 for(const q of [centered,swept,reverse,opposed,aligned,oblique])assert.ok(q.v>=330&&q.v<=630);
}
{
 const s=iso(),p=s.z[0];p.x=p.hx=240;p.y=p.hy=270;p.stun=0;
 s.balls=[b(240,298,0,-530)];run(s);const old=p.y;
 assert.ok(s.balls[0].vy>0&&p.stun>0&&p.ky<0);assert.equal(s.z.length,10);
 for(let i=0;i<10;i++)run(s);
 assert.ok(p.y<old-16);
 for(let i=0;i<64;i++)run(s);
 assert.equal(s.z.length,10);assert.equal(p.stun,0);
}
{
 const s=iso(),k=s.keep[0];
 const score=team=>{s.balls=[team===0?b(295,S.Y0+1,0,-430,{team,touchTeam:team}):b(295,S.Y1-1,0,430,{team,touchTeam:team})];run(s);};
 score(1);score(1);assert.equal(s.phase,'play');score(0);assert.deepEqual(s.streak,[1,0]);
 score(1);score(1);assert.equal(s.phase,'play');score(1);
 assert.deepEqual(s.score,[1,5]);assert.equal(s.restart.team,0);assert.equal(s.balls.length,1);
 const waiting=s.time,x=k.x;for(let i=0;i<29;i++)run(s,{dx:1});
 assert.equal(s.time,waiting);assert.ok(k.x>x+27);
 run(s,{serve:true});assert.equal(s.phase,'play');assert.ok(s.balls[0].vy<0);
}
{
 const s=iso();assert.equal(s.time,120);s.time=S.DT/3;s.score=[3,3];
 run(s);assert.equal(s.half,2);assert.equal(s.time,120);
 s.time=S.DT/3;run(s);assert.equal(s.overtime,true);
 for(let i=0;i<1500;i++)run(s);assert.notEqual(s.phase,'end');
 s.balls=[b(298,S.Y0+1,0,-410,{team:0})];run(s);assert.equal(s.phase,'end');assert.deepEqual(s.score,[4,3]);
}
{
 const s=iso(),k=s.keep[0];s.balls=[b(k.x,k.y-27,0,323)];run(s,{dx:1});
 const first=speed(s.balls[0]);for(let i=0;i<17;i++)run(s,{dx:1});assert.ok(speed(s.balls[0])>first*.93);
}
{
 const s=iso();s.tick=400;s.volleyAt=0;
 const striker=s.z.find(z=>z.role===2);striker.x=203;striker.y=354;striker.stun=0;
 const q=b(240,351,-20,430);s.balls=[q];
 s.volley={z:striker.id,b:q.id,prep:400,end:425,dir:1};
 for(let i=0;i<7&&!s.stats.volleys;i++)run(s);
 assert.equal(s.stats.volleys,1);assert.ok(speed(q)>=512);assert.equal(q.team,striker.team);assert.equal(q.last,striker.id);
}
{
 const a=S.make(4,15),b=S.make(4,15);
 for(let i=0;i<1100;i++){const c=[{dx:i%120<60?1:-1},{x:230+i%115}];S.tick(a,c);S.tick(b,c);}
 assert.equal(JSON.stringify(a),JSON.stringify(b));
}
{
 const ace={id:'ace',speed:480,reach:82,power:1},ruby={id:'ruby',speed:720,reach:46,power:1};
 const a=S.make(123,120,[ace,ruby]),r=S.make(123,120,[ruby,ace]),gear=S.make(123,120,[{...ace,speed:540,reach:94,power:1.3},ruby]);
 assert.deepEqual(a.clubs,[0,3]);assert.deepEqual(r.clubs,[3,0]);
 assert.ok(a.keep[0].r>r.keep[0].r);assert.ok(gear.keep[0].r>a.keep[0].r&&gear.keep[0].profile.force>a.keep[0].profile.force);
 for(let i=0;i<17;i++){run(a,{dx:1});run(r,{dx:1});run(gear,{dx:1});}
 assert.ok(r.keep[0].x>gear.keep[0].x&&gear.keep[0].x>a.keep[0].x);
 assert.equal(a.keep[0].y,r.keep[0].y);
 for(let t=0;t<2;t++){
  const z=a.z.filter(z=>z.team===t);assert.equal(z.length,5);
  assert.deepEqual([0,1,2].map(role=>z.filter(q=>q.role===role).length),[2,2,1]);
  assert.ok(z.every(q=>q.kind===a.clubs[t]&&q.kind<4));
 }
}
const totals={banks:0,bumps:0,dribble:0,volleys:0,returns:[0,0],goals:[0,0],passes:[0,0],receives:[0,0],tackles:[0,0],shots:[0,0]};
function follow(s,t){
 const k=s.keep[0],p=s.balls[0];const x0=S.X0+S.BALL_R,x1=S.X1-S.BALL_R,d=x1-x0;
 const reflect=x=>{const a=((x-x0)%(2*d)+2*d)%(2*d);return x0+(a>d?2*d-a:a)};
 const x=p&&p.vy>60?reflect(p.x+p.vx*Math.max(0,Math.min(.65,(k.y-p.y)/p.vy)))+Math.sin(t/91)*38:240;
 return {x};
}
let begun=0,tight=0,ticks=0;
for(let seed=2;seed<42;seed++){
 const s=S.make(seed,35);let t=0;
 while(s.phase!=='end'&&t++<10000){
  S.tick(s,[follow(s,t)]);
  assert.ok(s.balls.length<=1);if(s.tick>30)assert.equal(s.balls.length,1);assert.equal(s.z.length,10);
  for(const b of s.balls)assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y)&&Math.hypot(b.vx,b.vy)<660);
  for(const z of s.z)if(z.role===0&&!z.stun&&Math.abs(z.ky)<.1)assert.ok(z.team===0?z.y>S.CY-5:z.y<S.CY+5);
  if(s.shape&&t%12===0){
   ticks++;const p=s.balls[0],near=s.z.filter(z=>Math.hypot(z.x-p.x,z.y-p.y)<42).length;if(near>=3)tight++;
   if(s.shape.possession!==null){begun++;const q=s.z.find(z=>z.id===s.shape.press);if(q)assert.notEqual(q.team,s.shape.possession);}
  }
 }
 assert.equal(s.phase,'end');
 for(const k of ['banks','bumps','dribble','volleys'])totals[k]+=s.stats[k];
 for(let n=0;n<2;n++){totals.goals[n]+=s.score[n];totals.returns[n]+=s.stats.returns[n];for(const k of ['passes','receives','tackles','shots'])totals[k][n]+=s.stats[k][n];}
}
console.log('40 seeded 5v5 matches',totals,'crowding',tight,ticks,'possessions',begun);
for(const k of ['passes','receives','tackles','shots','goals'])assert.ok(totals[k].every(n=>n>12),k+' occurs for both teams');
assert.ok(totals.volleys>8&&totals.banks>500&&begun>250&&tight/ticks<.09);
const html=fs.readFileSync('dist/zombie-soccer.html','utf8'),view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
assert.match(html,/id="field" width="450" height="710"/);
assert.doesNotMatch(html,/item-icons|아이템 자동 사용/);
assert.doesNotMatch(view.slice(view.indexOf('function actor('),view.indexOf('function paintBall(')),/ring\(|scale\(1\s*\+|scale\(1\s*-/);
assert.match(fs.readFileSync('dist/index.html','utf8'),/id="soccer-entry" data-mode-name="SOCCER"/);
console.log('PASS v655 5v5 formation, single-ball, movement-angle pace, rigid sprites and match rules');
