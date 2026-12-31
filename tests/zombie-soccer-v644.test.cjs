'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../dist/zombie-soccer-sim.js');
const ids=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
const make=(seed,seconds,heroes,clubs=[1,0])=>S.make(seed,seconds,heroes,clubs);
const iso=()=>{const s=make(201);s.phase='play';s.balls=[];s.z.forEach((z,i)=>{z.x=z.hx=i%2?410:70;z.y=z.hy=210+i*36;z.stun=3});return s;};
const b=(x,y,vx,vy,extra={})=>({id:50,x,y,vx,vy,owner:null,lock:0,inv:0,last:-1,loose:0,team:-1,touchTeam:-1,pass:null,links:0,...extra});
const run=(s,k={},ai={})=>S.tick(s,[k,ai]);
const speed=q=>Math.hypot(q.vx,q.vy);
{
 const s=make(9),x=s.keep[0].x,rows=s.keep.map(k=>k.y),formation=s.z.map(z=>[z.x,z.y]);
 for(let i=0;i<53;i++)run(s,{dx:1,dy:-1,y:210,kick:true,skill:true},{dy:1,y:490});
 assert.equal(s.phase,'kickoff');assert.equal(s.keep[0].x,x);assert.deepEqual(s.z.map(z=>[z.x,z.y]),formation);
 assert.deepEqual([s.balls[0].x,s.balls[0].y,s.balls[0].vx,s.balls[0].vy],[S.CX,S.CY,0,0]);
 assert.equal(s.time,90);assert.equal(s.events.length,0);
 run(s,{dx:1});assert.equal(s.phase,'play');assert.equal(s.time,90);
 assert.deepEqual(s.events.map(e=>e.type),['kickoff']);
 assert.deepEqual([s.balls[0].x,s.balls[0].y],[S.CX,S.CY]);
 for(let i=0;i<9;i++)run(s,{dx:1,skill:true});
 assert.ok(s.keep[0].x>x+8);assert.deepEqual(s.keep.map(k=>k.y),rows);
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
 s.balls=[b(240,294,0,-530)];run(s);const old=p.y;
 assert.ok(s.balls[0].vy>0&&p.stun>0&&p.ky<0);assert.equal(s.z.length,10);
 for(let i=0;i<10;i++)run(s);
 assert.ok(p.y<old-16);
 for(let i=0;i<64;i++)run(s);
 assert.equal(s.z.length,10);assert.equal(p.stun,0);
}
{
 const s=iso(),k=s.keep[0];
 const score=team=>{s.balls=[team===0?b(295,S.Y0+1,0,-430,{team,touchTeam:team}):b(295,S.Y1-1,0,430,{team,touchTeam:team})];for(let i=0;i<3;i++)run(s);};
 score(1);score(1);assert.equal(s.phase,'play');score(0);
 const time=s.time;
 score(1);score(1);score(1);
 assert.deepEqual(s.score,[1,5]);assert.equal(s.phase,'play');assert.equal(s.balls.length,1);
 assert.ok(s.time<time);assert.deepEqual([s.balls[0].x,s.balls[0].y],[S.CX,S.CY]);
 assert.ok(!s.events.some(e=>['reset','serve','half'].includes(e.type)));
}
// No one touches the restart: both ends used to concede again from
// the automatic ball alone. Test both without a goalkeeper in the lane.
for(const side of [0,1]){
 const dir=side===0?-1:1,line=side===0?S.Y0:S.Y1;
 for(let j=0;j<18;j++){
  const s=iso();s.rng=j+31;
  for(const k of s.keep)k.x=side===0?65:415;
  s.z.forEach((z,i)=>{z.stun=3;z.x=z.hx=i%2?415:65;});
  const wide=s.z.find(z=>z.team===1-side&&z.role===1);
  if(j%3===0){wide.x=wide.hx=S.CX+109;wide.y=wide.hy=S.CY-dir*36;wide.stun=0;}
  s.balls=[b(S.CX,line-dir,0,dir*510,{team:side,playTeam:side,cleanKick:true})];
  for(let k=0;k<4&&!s.score[side];k++)run(s);
  assert.equal(s.phase,'play');assert.equal(s.score[side],1);
  const q=s.balls[0],time=s.time;
  assert.deepEqual([q.x,q.y],[S.CX,S.CY]);
  assert.ok(q.vy*dir<0,'restart goes away from the just-scored goal');
  assert.ok(Math.abs(q.vx)>2.5*Math.abs(q.vy),'restart leads wide');
  assert.equal(q.cleanKick,false);
  assert.equal(q.team,1-side);
  if(j%3===0)assert.equal(q.pass?.to,wide.id);
  for(let k=0;k<72;k++)run(s);
  assert.deepEqual(s.score,side===0?[1,0]:[0,1]);
  assert.equal(s.events.filter(e=>e.type==='kickoff').length,0);
  assert.ok(s.time<time-1.19);
 }
}
{
 const s=iso();assert.equal(s.time,90);s.time=S.DT/3;s.score=[3,3];
 run(s);assert.equal(s.overtime,true);assert.equal(s.time,0);
 for(let i=0;i<1500;i++)run(s);assert.notEqual(s.phase,'end');
 s.balls=[b(298,S.Y0+1,0,-430,{team:0})];run(s);run(s);run(s);assert.equal(s.phase,'end');assert.deepEqual(s.score,[4,3]);
 const nonTie=iso();nonTie.time=S.DT/2;nonTie.score=[2,1];run(nonTie);assert.equal(nonTie.phase,'end');
}
{
 const s=make(72);while(s.phase==='kickoff')run(s);
 assert.equal(s.events[0].type,'kickoff');
 assert.equal(s.events[0].x,S.CX);assert.equal(s.events[0].y,S.CY);
 assert.ok(s.balls[0].last>1&&s.balls[0].pass?.to>1);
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
 const a=make(4,15),b=make(4,15);
 for(let i=0;i<1100;i++){const c=[{dx:i%120<60?1:-1},{x:230+i%115}];S.tick(a,c);S.tick(b,c);}
 assert.equal(JSON.stringify(a),JSON.stringify(b));
}
{
 const ace={id:'ace',speed:480,reach:82,power:1},ruby={id:'ruby',speed:720,reach:46,power:1};
 const a=make(123,120,[ace,ruby],[1,2]),r=make(123,120,[ruby,ace],[2,1]),gear=make(123,120,[{...ace,speed:540,reach:94,power:1.3},ruby],[1,2]);
 assert.deepEqual(a.clubs,[1,2]);assert.deepEqual(r.clubs,[2,1]);
 assert.ok(a.keep[0].r>r.keep[0].r);assert.ok(gear.keep[0].r>a.keep[0].r&&gear.keep[0].profile.force>a.keep[0].profile.force);
 for(const s of [a,r,gear])while(s.phase==='kickoff')run(s);
 for(let i=0;i<17;i++){run(a,{dx:1});run(r,{dx:1});run(gear,{dx:1});}
 assert.ok(r.keep[0].x>gear.keep[0].x&&gear.keep[0].x>a.keep[0].x);
 assert.equal(a.keep[0].y,r.keep[0].y);
 for(let t=0;t<2;t++){
  const z=a.z.filter(z=>z.team===t);assert.equal(z.length,5);
  assert.deepEqual([0,1,2].map(role=>z.filter(q=>q.role===role).length),[2,2,1]);
  assert.ok(z.every(q=>q.kind===a.clubs[t]&&q.kind<3));
 }
}
// A post, partial crossing or incidental last touch must never announce an own goal.
for(const [team,line,dy] of [[0,S.Y0,-1],[1,S.Y1,1]]){
 const caseOf=(x,offset=4,meta={})=>{
  const s=iso();s.balls=[b(x,line-dy*offset,0,433*dy,{playTeam:1-team,cleanKick:true,last:1-team,...meta})];return s;
 };
 for(const x of [80,S.G0+S.BALL_R-1,S.G1-S.BALL_R+1,400]){
  const s=caseOf(x);for(let i=0;i<6;i++)run(s);
  assert.deepEqual(s.score,[0,0]);assert.equal(s.stats.own,0);assert.equal(s.stats.banks,1);
  assert.ok(!s.events.some(e=>e.type==='own'||e.type==='goal'));
 }
 const s=caseOf(296);
 run(s);run(s);assert.deepEqual(s.score,[0,0]);assert.equal(s.balls[0].goalMouth,team);
 while(!s.score[team]&&s.tick<5)run(s);assert.equal(s.score[team],1);assert.equal(s.stats.own,1);assert.equal(s.events.at(-1).type,'own');
 assert.ok((s.events.at(-1).y-line)*dy>=S.BALL_R);
 const deflect=caseOf(295,2,{last:8,touchTeam:1-team,cleanKick:false});
 for(let i=0;i<3;i++)run(deflect);
 assert.equal(deflect.score[team],1);assert.equal(deflect.stats.own,0);assert.equal(deflect.events.at(-1).type,'goal');
 const corner=caseOf(S.G0+S.BALL_R-3,5);corner.balls[0].vx=205;
 for(let i=0;i<8;i++)run(corner);
 assert.deepEqual(corner.score,[0,0]);assert.equal(corner.stats.banks,1);
}
{
 const s=make(201);s.phase='play';
 assert.ok(s.z.some(z=>z.team===0&&z.y<S.CY)&&s.z.some(z=>z.team===1&&z.y>S.CY));
 const midfielder=s.z.find(z=>z.team===0&&z.role===1);
 s.balls=[b(217,375,0,-415,{playTeam:0,team:0})];run(s);const advance=midfielder.ty;
 assert.equal(s.shape.attack,0);
 s.balls=[b(217,375,0,415,{playTeam:1,team:1})];run(s);
 assert.equal(s.shape.attack,1);assert.ok(midfielder.ty>advance+50);
}
// All selectable/a default keeper pairs use two distinct elite appearances.
for(const h of ids){
 for(const rival of ids){
  const s=make(61,10,[{id:h},{id:rival}]);assert.notEqual(s.clubs[0],s.clubs[1]);
  assert.equal(s.z.length,10);assert.ok(s.z.every(z=>z.kind===s.clubs[z.team]&&z.kind>=0&&z.kind<=2));
 }
}
assert.deepEqual(S.CLUBS.slice(0,3).map(c=>c.code),['BLK','WHT','PET']);
const totals={banks:0,bumps:0,dribble:0,volleys:0,returns:[0,0],goals:[0,0],passes:[0,0],receives:[0,0],tackles:[0,0],shots:[0,0]};
function follow(s,t){
 const k=s.keep[0],p=s.balls[0];const x0=S.X0+S.BALL_R,x1=S.X1-S.BALL_R,d=x1-x0;
 const reflect=x=>{const a=((x-x0)%(2*d)+2*d)%(2*d);return x0+(a>d?2*d-a:a)};
 const x=p&&p.vy>60?reflect(p.x+p.vx*Math.max(0,Math.min(.65,(k.y-p.y)/p.vy)))+Math.sin(t/91)*38:240;
 return {x};
}
let begun=0,tight=0,ticks=0;
for(let seed=2;seed<42;seed++){
 const s=make(seed,70);let t=0;
 while(s.phase!=='end'&&t++<23500){
  S.tick(s,[follow(s,t)]);
  assert.ok(s.balls.length>=1&&s.balls.length<=S.MAX_BALLS);assert.equal(s.z.length,10);
  for(const b of s.balls)assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y)&&Math.hypot(b.vx,b.vy)<970);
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
assert.match(html,/assets\/ip\/item-icons\.js/);
assert.doesNotMatch(html,/아이템 자동 사용/);
assert.doesNotMatch(view.slice(view.indexOf('function actor('),view.indexOf('function paintBall(')),/ring\(|scale\(1\s*\+|scale\(1\s*-/);
assert.match(fs.readFileSync('dist/index.html','utf8'),/id="soccer-entry" data-mode-name="SOCCER"/);
assert.match(html,/href=".\/pause-v620.css"/);
assert.match(html,/id="overlay" class="overlay" data-title="false" data-screen="pause"/);
assert.match(html,/id="pause-settings"/);assert.match(html,/id="pause-main-menu"/);
assert.match(html,/id="match-time"/);
assert.doesNotMatch(view,/state\.half|state\.restart|HOME.*AWAY/);
assert.doesNotMatch(view,/menu\('intro'\)/);
assert.doesNotMatch(view,/green_zombie|markerY|translate\(0,marker/);
assert.match(view,/soccer-roster\.webp\?v=659/);
assert.match(html,/left:max\(7px,env\(safe-area-inset-left\)\)/);
assert.match(html,/@font-face\{font-family:"Press Start 2P"/);
assert.match(view,/scoreFont='400 27px "Press Start 2P"/);
assert.match(html,/#match-status\{[^}]*text-shadow:/);
assert.doesNotMatch(view,/goalBoard\(/);
assert.match(view,/scoreBoards\[team\]/);
// The hosted mode never navigates the document that owns immersive/fullscreen.
const shell=fs.readFileSync('dist/app.js','utf8');
const index=fs.readFileSync('dist/index.html','utf8');
const game=fs.readFileSync('dist/game.js','utf8');
assert.match(game,/ZZOpenSoccer\?\.\(query,sound\)\)return;\s+window\.location\.assign/);
assert.match(game,/ZZSoccerFrameActive\?\.\(\).*requestAnimationFrame\(frame\)/);
assert.match(index,/#zz-soccer-host>iframe[^}]+left:var\(--board-offset-x[^}]+width:var\(--board-width/);
assert.match(html,/<div class="stage" aria-hidden="true"><div class="board"><div class="soc-world">\s*<img id="pitch-art"[^>]+>\s*<div id="pitch-tone" aria-hidden="true"><\/div>\s*<canvas id="field"/);
assert.match(view,/host\('fullscreen-toggle'\)/);
const vm=require('node:vm'),winEvents={},docEvents={};
const parentNode=()=>({appendChild(el){el.parentElement=this;},moveBefore(el){el.parentElement=this;}});
const document={fullscreenElement:parentNode(),body:parentNode(),addEventListener:(k,f)=>docEvents[k]=f,
 createElement(tag){return{tag,style:{},appendChild:parentNode().appendChild,contentWindow:{dispatchEvent(){}},setAttribute(){},focus(){},remove(){this.parentElement=null;}}}};
let restores=0,syncs=0;
const main={inert:false},root=document.fullscreenElement;
const history={state:null,pushState(next){this.state=next},back(){this.state=null;}};
const window={history,addEventListener:(k,f)=>winEvents[k]=f,ZZSyncAudioWindow:()=>syncs++};
const ctx=vm.createContext({window,document,main,root,Event,immersivePWA:()=>false,fit(){},updateLabels(){},button:()=>({focus(){restores++}}),enterMobileFullscreen:()=>true,soccerHost:null});
vm.runInContext(shell.slice(shell.indexOf(' function fullState()'),shell.indexOf(" for(const id of ['start','endless'])")),ctx);
assert.equal(window.ZZOpenSoccer('?v=658'),true);
const active=ctx.soccerHost;
assert.equal(active.host.parentElement,root);
assert.equal(main.inert,true);
assert.equal(history.state.zzSoccer,true);
assert.equal(window.ZZSoccerHost({},'close'),null);
assert.equal(window.ZZSoccerHost(active.frame.contentWindow,'fullscreen-state'),true);
document.fullscreenElement=null;docEvents.fullscreenchange();
assert.equal(ctx.soccerHost.frame,active.frame,'fullscreen exit never reloads the existing iframe');
assert.equal(window.ZZSoccerHost(active.frame.contentWindow,'close'),true);
assert.equal(ctx.soccerHost,null);assert.equal(main.inert,false);assert.equal(history.state,null);assert.equal(restores,1);assert.equal(syncs,2);
assert.match(view,/devicePixelRatio/);
assert.match(view,/2250000\/\(width\*height\)/);
assert.match(view,/g\.clearRect\(0,0,W,H\)/);
assert.doesNotMatch(view,/g\.drawImage\(pitch,/);
assert.match(view,/Z_TILE=192,Z_FOOT=158/);
assert.match(html,/#pitch-tone\{[^}]+pointer-events:none[^}]+mask-composite:intersect/);
assert.match(html,/\[data-soc-pitch="park"\] #pitch-tone\{background:rgba\(0,0,0,\.14\)\}/);
assert.match(game,/\?v=\d{3}&lang=/);
assert.match(view,/soccer-white-bag-v660\.webp/);
assert.match(view,/k===1&&sharpImage\(whiteBag\)\?whiteBag:roster/);
console.log('PASS v666: existing soccer rules, exact shared board, immersive frame entry and return');
// Ordinary soccer rebounds stay ivory; only a genuine special changes the trail.
const trailPath=Array.from({length:12},(_,i)=>({x:188+i*9,y:360}));
let drawn=[];
const graphics={
 save(){},restore(){},beginPath(){this.points=[]},
 moveTo(x,y){this.points.push([x,y])},lineTo(x,y){this.points.push([x,y])},closePath(){},
 fill(){drawn.push({points:this.points,alpha:this.globalAlpha,color:this.fillStyle})}
};
const trailContext=vm.createContext({nativeY:1,paths:new Map([[1,{path:trailPath}]]),g:graphics});
vm.runInContext(view.slice(view.indexOf('function paintBall('),view.indexOf('function ballStamp(')),trailContext);
const streak=(overrides={})=>{
 drawn=[];trailContext.paintBall({id:1,x:300,y:360,owner:null,vx:550,vy:0,...overrides});return drawn;
};
const normal=streak();
assert.equal(normal.length,3);
const headWidth=f=>f.points[0][1]-f.points.at(-1)[1];
assert.ok(headWidth(normal[0])>15&&headWidth(normal[0])<24.47);
assert.ok(Math.abs(headWidth(streak({visualScale:1.5})[0])/headWidth(normal[0])-1.5)<1e-9);
for(const flags of [{pass:true,touchTeam:0},{pass:true,touchTeam:1},{boost:1,vx:750},{vx:180}]){
 assert.deepEqual(streak(flags),normal);
}
assert.deepEqual(streak({owner:2}),[]);
assert.deepEqual(streak({x:420}),[]);

// Sweep completely through each goalie at an exaggerated velocity. An
// endpoint-only test fails all these even though rendering shows a hit.
for(const id of ids)for(const team of [0,1]){
 const s=make(717,90,[{id},{id}]),k=s.keep[team],direction=team?-1:1;
 s.phase='play';s.z=[];s.balls=[b(k.x,k.y-direction*113,0,direction*11400,{inv:.3})];
 run(s,{x:k.x},{x:k.x});
 assert.equal(s.stats.returns[team],1,id+' goalie '+team);
 assert.equal(s.balls[0].vy*direction<0,true);
 assert.deepEqual(s.score,[0,0]);
}
for(const [kind,club] of S.CLUBS.entries()){
 const s=make(52,90,[{id:'ace'},{id:'peach'}],[kind,(kind+1)%S.CLUBS.length]);s.phase='play';
 const z=s.z[0];s.z=[z];z.x=z.hx=240;z.y=z.hy=350;
 s.balls=[b(240,z.y+64,0,-7640)];run(s);
 assert.equal(s.stats.bumps,1,club.code+' club zombie sweep');
}
const innate=require('../dist/hero-play-profiles.js');
const heroIds=ids;
assert.equal(new Set(heroIds.map(id=>JSON.stringify(innate.chassisFor(id)))).size,11);
assert.equal(new Set(heroIds.map(id=>JSON.stringify(make(52,90,[{id},{}]).keep[0].profile))).size,11);
assert.ok(innate.move(375,1000)<innate.move(720,0));
assert.ok(innate.reach(46,'ruby',27)<innate.reach(82,'ace',0));
assert.ok(innate.serveSpeed('liam',385)>innate.serveSpeed('ruby',385));
assert.ok(innate.serveSpeed('scarlet',385)>innate.serveSpeed('liam',385)*1.10);
const K=id=>make(3,90,[{id},{id:'ace'}]).keep[0].profile;
const maxGear=make(3,90,[{id:'liam',speed:99999,reach:99999,power:99999},{id:'ace'}]).keep[0].profile;
assert.ok(K('ruby').top>maxGear.top&&K('ace').r>K('ruby').r&&K('liam').force>K('ruby').force*1.05&&K('scarlet').force>K('liam').force*1.10);
assert.equal(innate.sweepBox(-75,610,75,610,-34,598,36,628,8)<.5,true);
assert.equal(innate.sweepBox(-75,645,75,645,-34,598,36,628,8),Infinity);
assert.equal(innate.sweepBox(-53,580,53,580,-34,598,36,628,8),Infinity);
const clubSamples=['liam','ace','ruby'].map((id,k)=>make(917,90,[{id},{id:'peach'}],[k,(k+1)%3]));
assert.deepEqual(clubSamples.map(s=>S.CLUBS[s.clubs[0]].code),['BLK','WHT','PET']);
assert.ok(clubSamples[0].z[0].y<clubSamples[1].z[0].y,'black press line starts higher');
assert.ok(clubSamples[2].z[2].x<clubSamples[1].z[2].x,'bottle midfield opens wider');
assert.ok(S.CLUBS[1].links>S.CLUBS[0].links&&S.CLUBS[0].tackle<S.CLUBS[2].tackle);
assert.match(view,/const RESULT_SECONDS=4/);
assert.match(view,/clock=state.overtime\?'GG'/);
assert.match(html,/1:30<\/output>/);
assert.match(game,/const contactX=ox\+\(b.x-ox\)\*cross/);
assert.match(game,/api.sweepBox\(ox-oldCx/);
console.log('90s rules, golden goal, three club shapes, 11 natural profiles and 33 full-motion collision sweeps passed.');

// Every currently supported non-boss campaign/elite family is drawn on
// both sides; no goalkeeper changes the draw or repeats a side in succession.
assert.deepEqual(S.CLUBS.map(c=>c.asset??c.code),['BLK','WHT','PET','green_zombie','red_barrel','black_barrel','red_brain_cube','cardboard_box','wooden_crate','black_brain_cube','yellow_brain_cube']);
assert.equal(new Set(S.CLUBS.map(c=>JSON.stringify([c.shape,c.passBias,c.links,c.press,c.shot,c.passWidth,c.tackle]))).size,11);
let prev=[];const combinations=new Set(),homeCounts=Array(11).fill(0),awayCounts=Array(11).fill(0);
for(let seed=1;seed<=1100;seed++){
 const pair=S.pickClubs(seed,prev);
 assert.deepEqual(pair,S.pickClubs(seed,prev));
 assert.notEqual(S.CLUBS[pair[0]].kit,S.CLUBS[pair[1]].kit);
 assert.notEqual(pair[0],prev[0]);assert.notEqual(pair[1],prev[1]);
 const h=S.make(seed,90,[{id:'ace'},{id:'liam'}],pair),v=S.make(seed,90,[{id:'peach'},{id:'yuki'}],pair);
 assert.deepEqual(h.clubs,v.clubs);assert.deepEqual(h.clubs,pair);
 for(let team=0;team<2;team++){
  assert.equal(h.z.filter(q=>q.team===team&&q.kind===pair[team]).length,5);
 }
 combinations.add(pair.join(':'));homeCounts[pair[0]]++;awayCounts[pair[1]]++;prev=pair;
}
assert.equal(combinations.size,94);assert.ok([...homeCounts,...awayCounts].every(n=>n>=65));
assert.match(view,/S\.pickClubs\(seed,lastClubs\)/);
assert.match(view,/prepared=prepareNextClubs\(\)/);
assert.match(view,/art\('assets\/ip\/v2\/'\+spec.asset\+'\.png'\)/);
assert.match(html,/assets\/ip\/v2\/sprite-geometry\.js/);
console.log('11 current sprite families, 94 contrast-safe pairings, no kit clash or side repeat.');
