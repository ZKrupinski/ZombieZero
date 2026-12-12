/* Zombie Soccer arcade. No DOM or wall clock: seed + fixed tick +
   two independent keeper commands reproduce the same match. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./hero-play-profiles.js'):root.ZZHeroPlay);if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZSoccer=api;
})(globalThis,function(HeroPlay){
'use strict';
const W=480,H=760,X0=37,X1=443,Y0=58,Y1=702,CX=240,CY=380,G0=135,G1=345,DT=1/60,BALL_R=12,MAX_BALLS=1;
// Each club keeps two backs, two wide midfielders and one striker.
const FORMATION=[[136,167],[344,167],[106,286],[374,348],[195,409]];
const COUNT=10,KICKOFF_HOLD=.90,MATCH_SECONDS=90;
const CLUBS=[
 // Black bags press high and shoot early; white bags protect the goal
 // and connect short passes; bottles stretch the pitch and counter wide.
 {code:'BLK',pace:1.02,press:1.31,lanes:.88,shape:[15,21,19],hold:[0,9,22],
  attack:[38,86,91],defend:[-24,-27,-16],passRange:251,passBias:.54,links:1,passPace:345,passWidth:.18,passUp:1.13,tackle:136,tacklePower:278,shot:1.10,volley:.66,volleyInterval:6.5},
 {code:'WHT',pace:.94,press:1.04,lanes:.93,shape:[-15,-19,-14],hold:[-22,-26,-12],
  attack:[18,51,55],defend:[-52,-94,-59],passRange:218,passBias:.94,links:3,passPace:304,passWidth:.22,passUp:.58,tackle:187,tacklePower:217,shot:.96,volley:.39,volleyInterval:10},
 {code:'PET',pace:1.18,press:.94,lanes:1.19,shape:[0,15,4],hold:[0,0,3],
  attack:[24,71,61],defend:[-36,-65,-47],passRange:329,passBias:.78,links:2,passPace:355,passWidth:.92,passUp:.81,tackle:210,tacklePower:201,shot:1.03,volley:.58,volleyInterval:7.8}
];
const HERO_CLUB={ace:1,ruby:2,liam:0,mechanic:1,scarlet:1,luna:1,bunny:2,zero:0,riot:0,yuki:2,peach:0};
function profile(h={},team=0){
 const id=h.id||'ace',innate=HeroPlay.get(id);
 const pace=HeroPlay.soft((Number(h.speed)||innate.speed)/innate.speed-1,.15);
 const guard=HeroPlay.soft((Number(h.reach)||innate.reach)-innate.reach,innate.reach*.21);
 const force=HeroPlay.soft(((Number(h.power)||innate.power)/innate.power-1)*.30,.095);
 const r=clamp(22+(innate.reach*innate.guard+guard-82)*.23,13,28);
 return {id,kind:HERO_CLUB[id]??(team?0:1),top:(team?206:271)*Math.pow(innate.speed/480,.70)*(1+pace),
  r,force:innate.force*(1+force),response:innate.response,curve:innate.curve,
  coverage:1+Math.max(0,r-15)*.016};
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sign=t=>t===0?-1:1,base=t=>t===0?Y1:Y0;
const keeperY=team=>base(team)+sign(team)*39;
const axis=v=>clamp(Number(v)||0,-1,1);
function rng(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296}
function emit(s,type,p=null){
 s.events.push({id:++s.eventId,tick:s.tick,type,team:p?.team??null,x:p?.x??CX,y:p?.y??CY});
 if(s.events.length>36)s.events.shift();
}
function ball(s,x,y,vx,vy,team=-1){
 return {id:++s.ballId,x,y,vx,vy,team,owner:null,carry:0,lock:0,inv:0,loose:0,last:-1,pass:null,links:0,touchTeam:team,playTeam:team,cleanKick:team>=0,goalMouth:null};
}
function kickoff(s,team){
 const striker=s.z.find(z=>z.team===team&&z.role===2);
 // Match opening: freeze on the center spot, then start with a real pass.
 striker.x=CX;striker.y=CY-sign(team)*22;
 const teammate=s.z.filter(z=>z.team===team&&z.role===1).sort((a,b)=>dist(a,{x:CX,y:CY})-dist(b,{x:CX,y:CY}))[0];
 const b=s.balls[0];b.team=b.touchTeam=b.playTeam=team;
 setVelocity(b,teammate.x-CX,teammate.y-CY,287);
 b.pass={to:teammate.id,end:s.tick+Math.ceil(Math.hypot(teammate.x-CX,teammate.y-CY)/287*60)+17};
 b.last=striker.id;b.lock=.24;b.inv=.11;b.cleanKick=false;b.links=1;
 striker.fall=.10;
 s.stats.passes[team]++;emit(s,'kickoff',{team,x:CX,y:CY});
}
function recycleAfterGoal(s,team){
 // The conceding team restarts from center, but never toward its own goal.
 // Lead with a broad wing pass instead of another shot through the middle.
 const dir=sign(team),center={x:CX,y:CY};
 const winger=s.z.filter(z=>z.team===team&&z.role===1&&z.stun<.15&&
   Math.abs(z.x-CX)>=66&&(z.y-CY)*dir>=Math.abs(z.x-CX)*.28&&(z.y-CY)*dir<=Math.abs(z.x-CX)*.39)
  .sort((a,b)=>dist(a,center)-dist(b,center))[0];
 const flank=winger?Math.sign(winger.x-CX):rng(s)<.5?-1:1;
 const outward=winger?Math.abs((winger.y-CY)/(winger.x-CX)):.32;
 const b=s.balls[0]=ball(s,CX,CY,0,0,team);
 setVelocity(b,flank,dir*outward,284);
 b.inv=.10;b.cleanKick=false;b.links=1;
 if(winger)b.pass={to:winger.id,end:s.tick+Math.ceil(dist(winger,center)/284*60)+17};
}
function make(seed=492324,seconds=MATCH_SECONDS,heroes=[{id:'ace'},{id:'liam',speed:375,reach:49,power:2.2}]){
 const s={rng:seed>>>0||1,tick:0,time:seconds,phase:'kickoff',wait:KICKOFF_HOLD,score:[0,0],overtime:false,events:[],eventId:0,ballId:0,keep:[],z:[],balls:[],
  ai:{x:CX,next:0},claimAt:1.8,volleyAt:5.5,volley:null,lastComic:-1e3,shape:null,clubs:[],tackleAt:[0,0],
  stats:{returns:[0,0],banks:0,bumps:0,tumble:0,whiff:0,dribble:0,volleys:0,passes:[0,0],receives:[0,0],tackles:[0,0],shots:[0,0],own:0,lastTeam:null}};
 for(let team=0;team<2;team++){
  const h=profile(heroes[team],team);
  if(team&&h.kind===s.clubs[0])h.kind=(h.kind+1)%CLUBS.length;
  s.clubs[team]=h.kind;
  const k={id:team,team,x:CX,y:keeperY(team),vx:0,vy:0,r:h.r,prevX:CX,hit:0,profile:h};
  s.keep.push(k);
  FORMATION.forEach(([x,d],slot)=>{
   const kind=h.kind,role=slot<2?0:slot<4?1:2,club=CLUBS[kind];
   const hx=CX+((team?W-x:x)-CX)*club.lanes,hy=base(team)+sign(team)*(d+club.shape[role]),id=2+s.z.length;
   s.z.push({id,kind,team,role,x:hx,y:hy,tx:hx,ty:hy,hx,hy,r:17,vx:0,vy:0,kx:0,ky:0,stun:0,fall:0,phase:rng(s)*7,spin:id%2?-1:1});
  });
 }
 s.balls.push(ball(s,CX,CY,0,0));
 return s;
}
function wallX(x){
 const l=X0+BALL_R,r=X1-BALL_R,d=r-l,a=((x-l)%(2*d)+2*d)%(2*d);
 return l+(a>d?2*d-a:a);
}
function keeperAI(s){
 const a=s.ai,k=s.keep[1];if(s.tick<a.next)return a;
 const b=s.balls[0],alert=b&&b.owner===null&&b.vy<-45&&b.y<336&&b.y>=k.y;
 if(alert){
  const t=clamp((k.y-b.y)/b.vy,0,.76);
  a.x=clamp(wallX(b.x+b.vx*t)+(rng(s)-.5)*32,X0+28,X1-28);
 }else a.x=CX+clamp(((b?.x??CX)-CX)*.31,-48,48);
 a.next=s.tick+(alert?8:14)+Math.floor(rng(s)*7);
 return a;
}
function moveKeeper(s,k,c){
 const dx=Number.isFinite(c.x)?(clamp(c.x,X0+24,X1-24)-k.x)*8:axis(c.dx)*k.profile.top;
 const cap=k.profile.top;
 k.hit=Math.max(0,k.hit-DT);
 k.prevX=k.x;k.vx=mix(k.vx,clamp(dx,-cap,cap),k.profile.response);k.vy=0;
 const prev=k.x;k.x=clamp(k.x+k.vx*DT,X0+24,X1-24);k.vx=(k.x-prev)/DT;k.y=keeperY(k.team);

}
function setVelocity(b,x,y,speed){
 const d=Math.hypot(x,y)||1;b.vx=x/d*speed;b.vy=y/d*speed;
}
// Hand-tuned bands measured from the opaque pixels in the eight idle
// atlas tiles (head, shoulders, hands/body, chassis). No transparent tile
// margins. The upper player uses the same mirrored X and +22Y as its sprite.
const KEEPER_BANDS={
 ace:[[-20,22],[-29,26],[-32,33],[-37,36]],
 ruby:[[-23,36],[-23,36],[-33,36],[-37,37]],
 liam:[[-28,25],[-27,31],[-33,32],[-37,37]],
 mechanic:[[-17,31],[-14,38],[-32,39],[-35,37]],
 scarlet:[[-18,35],[-28,38],[-33,35],[-39,34]],
 luna:[[-37,33],[-36,37],[-32,33],[-38,33]],
 bunny:[[-13,29],[-30,34],[-19,29],[-27,27]],
 zero:[[-45,34],[-34,36],[-28,40],[-34,36]],
 riot:[[-22,28],[-32,31],[-27,33],[-36,28]],
 yuki:[[-26,35],[-34,33],[-25,34],[-36,35]],
 peach:[[-13,22],[-29,24],[-22,29],[-28,30]]
};
const KEEPER_Y=[-92,-67,-45,-22,0],ZOMBIE_Y=[-42,-25,-9,5];
const ZOMBIE_BANDS=[
 [[-16,15],[-16,16],[-16,16]],
 [[-16,16],[-18,16],[-17,17]],
 [[-15,14],[-16,15],[-15,15]]
];
function sweptActor(q,b,px,py,keeper){
 const sx=q.prevX??q.x,sy=keeper?q.y:q.prevY??q.y;
 const x=px-sx,y=py-sy,ux=b.x-q.x,uy=b.y-q.y;
 const flip=keeper&&q.team===1,anchor=flip?22:0;
 const bands=keeper?(KEEPER_BANDS[q.profile.id]??KEEPER_BANDS.ace):ZOMBIE_BANDS[q.kind];
 const yy=keeper?KEEPER_Y:ZOMBIE_Y,k=keeper?q.profile.coverage:1;
 const max=keeper?56:20;
 if(Math.min(x,ux)>max+BALL_R||Math.max(x,ux)<-max-BALL_R||
    Math.min(y,uy)>yy.at(-1)+anchor+BALL_R||Math.max(y,uy)<yy[0]+anchor-BALL_R)return null;
 let best=Infinity,box=null;
 for(let i=0;i<bands.length;i++){
  const [a,c]=bands[i],l=(flip?-c:a)*k,r=(flip?-a:c)*k;
  const t=Math.max(Y0-q.y,yy[i]+anchor),d=Math.min(Y1-q.y,yy[i+1]+anchor);
  if(t>=d)continue;
  const hit=HeroPlay.sweepBox(x,y,ux,uy,l,t,r,d,BALL_R);
  if(hit<best){best=hit;box={l,r,t,d};}
 }
 if(!box)return null;
 return {x:mix(px,b.x,best),y:mix(py,b.y,best),cx:mix(sx,q.x,best),cy:mix(sy,q.y,best),box};
}
function keeperReturn(s,k,b,px=b.x,py=b.y){
 const dy=sign(k.team);
 if((b.last===k.id&&b.lock>0)||b.goalMouth!=null||(py-base(k.team))*dy<0||
    (b.owner===null&&b.vy*dy>22))return false;
 const hit=sweptActor(k,b,px,py,true);
 if(!hit)return false;
 const offset=clamp((hit.x-hit.cx)/(k.r+13),-1,1);
 const incoming=Math.hypot(b.vx,b.vy);
 // Same left/right controls, but a moving bat transfers momentum continuously.
 // Head-on returns keep pace. Moving into the outgoing angle adds pace; moving
 // counter to it takes that contribution away, so a glancing save isn't a smash.
 const bend=clamp(offset*.93*k.profile.curve+k.vx*.00215+b.vx*.00032,-1.19,1.19);
 const face=Math.abs(b.vy)/Math.max(85,incoming),clean=1-Math.abs(offset);
 const along=k.vx*bend/Math.hypot(bend,dy);
 const drive=Math.abs(k.vx)*(.19+.12*clean)+clamp(along,-115,235)*.34;
 const pace=clamp((329+incoming*.19+42*face+22*clean+drive)*k.profile.force,330,630);
 const contact={team:k.team,x:hit.x,y:hit.y};
 const front=k.y+(dy<0?hit.box.t:hit.box.d);
 b.pass=null;b.links=0;b.y=front+dy*(BALL_R+1);b.x=clamp(hit.x,X0+BALL_R,X1-BALL_R);
 b.owner=null;b.team=k.team;b.touchTeam=k.team;b.playTeam=k.team;b.cleanKick=true;b.last=k.id;b.lock=.13;b.inv=.075;b.loose=0;b.boost=clamp((pace-390)/370,.18,.54);
 setVelocity(b,bend,dy,pace);
 k.hit=.18;s.stats.returns[k.team]++;s.stats.lastTeam=k.team;emit(s,'return',contact);return true;
}
function volleyPrep(s){
 if(s.phase!=='play'){s.volley=null;return;}
 if(s.volley){
  const v=s.volley,z=s.z.find(e=>e.id===v.z),b=s.balls.find(e=>e.id===v.b);
  if(!z||z.stun>.14||!b||b.owner!==null||b.pass||s.tick>v.end)s.volley=null;
  return;
 }
 if(s.tick%4||s.tick*DT<s.volleyAt)return;
 for(const z of s.z){
  if(z.role!==2||z.stun>0)continue;
  for(const b of s.balls){
   if(b.pass||b.owner!==null||Math.abs(b.vy)<110||Math.abs(b.y-CY)>185)continue;
   const dx=b.x+b.vx*.224-z.x,dy=b.y+b.vy*.224-z.y,d=Math.hypot(dx,dy);
   if(d<29||d>88||d>dist(z,b)+22||rng(s)>CLUBS[z.kind].volley)continue;
   s.volley={z:z.id,b:b.id,prep:s.tick+9,end:s.tick+26,dir:Math.sign(b.vy)};
   s.volleyAt=s.tick*DT+(s.overtime?3.5:CLUBS[z.kind].volleyInterval)+rng(s)*(s.overtime?2.5:5);
   emit(s,'volleyReady',z);return;
  }
 }
}
function openGoalX(s,team){
 const keeper=s.keep[1-team],corner=keeper.x<CX?G1-BALL_R-10:G0+BALL_R+10;
 // Same aperture and physical return; read the keeper, not their input.
 const loose=s.overtime?8:26;
 return clamp(corner+(rng(s)-.5)*loose,G0+BALL_R+5,G1-BALL_R-5);
}
function volleyStep(s,z){
 const v=s.volley;if(v?.z!==z.id)return false;
 const b=s.balls.find(e=>e.id===v.b);if(!b)return true;
 if(s.tick<v.prep)return true;
 const dx=b.x+b.vx*.065-z.x,dy=b.y+b.vy*.065-z.y,d=Math.hypot(dx,dy)||1;
 const move=Math.min(d,552*DT);z.x=clamp(z.x+dx/d*move,X0+z.r,X1-z.r);z.y=clamp(z.y+dy/d*move,Y0+58,Y1-58);
 if(dist(z,b)>z.r+BALL_R+4)return true;
 const at={team:z.team,x:b.x,y:b.y},target=openGoalX(s,z.team),vy=sign(z.team);
 const steep=1;
 const vx=clamp((target-z.x)/Math.max(90,Math.abs(base(1-z.team)-z.y))+(rng(s)-.5)*.07,-1.45,1.45);
 setVelocity(b,vx,vy*steep,(517+rng(s)*54)*CLUBS[z.kind].shot);
 b.x=clamp(b.x+Math.sign(b.vx)*2,X0+BALL_R,X1-BALL_R);
 b.y=z.y+vy*(z.r+BALL_R+2);b.last=z.id;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.cleanKick=true;b.pass=null;b.lock=.24;b.inv=.14;b.boost=.28;
 z.stun=.10;z.fall=.16;s.volley=null;s.stats.volleys++;emit(s,'volley',at);return true;
}
// In open play exactly one defender closes down. The other backs stay
// goal-side. With possession, one wide midfielder gets into a passing lane.
function teamShape(s){
 const b=s.balls[0];
 if(s.phase!=='play'||!b){s.shape=null;return;}
 if(s.tick%7&&s.shape&&s.shape.owner===b.owner&&s.shape.receiver===b.pass?.to&&s.shape.playTeam===b.playTeam)return;
 const carrier=s.z.find(z=>z.id===b.owner),target=s.z.find(z=>z.id===b.pass?.to);
 const possession=carrier?.team??target?.team??null;
 const flight=b.vy<-92?0:b.vy>92?1:null;
 // A real pass, interception or bank changes the flow; a grazing contact does not
 // flip the whole formation for a frame. Neutral serves follow the flight.
 const deepFlight=flight!==null&&(flight===0?b.y<CY-125:b.y>CY+125)?flight:null;
 const attack=possession??(flight!==null&&b.playTeam===flight?flight:(deepFlight??s.shape?.attack??flight));
 const bx=carrier?.x??(target?b.x:wallX(b.x+b.vx*.17));
 const by=carrier?.y??clamp(b.y+b.vy*.135,Y0+75,Y1-75);
 const weak=bx<CX?1:-1, outletX=CX+weak*123;
 let press=null,support=null,best=Infinity,help=Infinity;
 for(const z of s.z){
  if(z.stun>0||z===carrier||z===target)continue;
  const depth=(by-base(z.team))*sign(z.team);
  if((possession===null||z.team!==attack)&&(z.role!==0||depth<250)){
   const cost=Math.hypot(z.x-bx,z.y-by)/CLUBS[z.kind].press+Math.max(0,depth-330)*.22
      +(z.role===0?37:0)+(possession===null&&z.team===attack?34:0)-(s.shape?.press===z.id?22:0);
   if(cost<best){best=cost;press=z.id;}
  }
  if(z.team===attack&&z.role===1){
   const cost=Math.abs(z.hx-outletX)*.7+Math.abs(z.y-(by+sign(z.team)*82))+(z.role===2?34:0);
   if(cost<help){help=cost;support=z.id;}
  }
 }
 s.shape={bx,by,owner:b.owner,receiver:b.pass?.to,carrier,target,possession,playTeam:b.playTeam,attack,press,support,outletX};
}
function teamTackle(s,z,b){
 if(!b||s.tick<s.tackleAt[z.team]||z.stun||b.carry>.62)return false;
 const owner=s.z.find(e=>e.id===b.owner);
 if(!owner||owner.team===z.team||dist(z,owner)>z.r+owner.r+3)return false;
 const club=CLUBS[z.kind];s.tackleAt[z.team]=s.tick+club.tackle;
 const dx=owner.x-z.x,dy=owner.y-z.y,d=Math.hypot(dx,dy)||1;
 // A reckless lunge opens space instead of starting a stoppage.
 if(rng(s)<.19){z.stun=.43;z.fall=.57;s.stats.whiff++;emit(s,'whiff',z);return false;}
 owner.kx=dx/d*club.tacklePower;owner.ky=dy/d*club.tacklePower;owner.stun=.45;owner.fall=.63;
 b.owner=z.id;b.last=z.id;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.cleanKick=true;b.carry=.54+rng(s)*.22;b.carryDir=sign(z.team);b.links=0;
 s.stats.tackles[z.team]++;emit(s,'tackle',z);return true;
}
function outlet(s,z,b){
 const club=CLUBS[z.kind];let best=null,rank=-Infinity;
 for(const p of s.z){
  if(p.team!==z.team||p===z||p.stun>.12)continue;
  const d=dist(p,z),up=(p.y-z.y)*sign(z.team);
  if(d<58||d>club.passRange||up< -94)continue;
  // Avoid a pass that's immediately blocked; leave longer lanes interruptible.
  let blocked=false;
  const dx=p.x-z.x,dy=p.y-z.y;
  for(const other of s.z){
   if(other.team===z.team||other.stun>.19)continue;
   const t=((other.x-z.x)*dx+(other.y-z.y)*dy)/(d*d);
   if(t>.18&&t<.66&&Math.hypot(z.x+dx*t-other.x,z.y+dy*t-other.y)<27){blocked=true;break;}
  }
  if(blocked)continue;
  const value=up*club.passUp+Math.abs(dx)*club.passWidth-d*(club.code==='WHT'?.44:.21)+(p.role===2?30:0);
  if(value>rank){rank=value;best=p;}
 }
 return best;
}
function releaseCarry(s,z,b){
 b.owner=null;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.cleanKick=true;b.last=z.id;b.inv=.075;b.lock=.24;
 const club=CLUBS[z.kind],ready=z.stun===0,p=ready&&(b.links||0)<club.links?outlet(s,z,b):null;
 if(p&&(z.role!==2||(z.y-CY)*sign(z.team)<12)&&rng(s)<club.passBias*(s.overtime?.66:1)){
  const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy)||1,pace=club.passPace;
  b.x=z.x+dx/d*(z.r+BALL_R+1);b.y=z.y+dy/d*(z.r+BALL_R+1);
  setVelocity(b,dx,dy,pace);
  b.links=(b.links||0)+1;b.pass={to:p.id,end:s.tick+Math.ceil(d/pace*60)+17};
  s.stats.passes[z.team]++;emit(s,'teamPass',z);return;
 }
 b.pass=null;
 const sloppy=!ready||rng(s)<.11,dy=sign(z.team)*(sloppy?-1:1);
 const goalX=openGoalX(s,z.team);
 b.x=z.x;b.y=z.y+dy*(z.r+BALL_R+1);
 setVelocity(b,sloppy?(rng(s)-.5)*1.65:(goalX-z.x)/(Math.abs(base(1-z.team)-z.y)||1),dy,sloppy?276:(z.role===2?455:387)*club.shot);
 if(sloppy&&ready){z.stun=.42;z.fall=.6;s.stats.whiff++}else if(!sloppy)s.stats.shots[z.team]++;
 emit(s,sloppy?'whiff':'shot',z);
}
function stepZombies(s){
 volleyPrep(s);teamShape(s);const loose=s.balls[0];
 for(const z of s.z){
  z.stun=Math.max(0,z.stun-DT);z.fall=Math.max(0,z.fall-DT);
  z.prevX=z.x;z.prevY=z.y;z.vx=z.vy=0;
  const carrier=loose?.owner===z.id?loose:null;
  if(carrier&&z.stun===0){
   const mark=s.z.find(q=>q.id===s.shape?.press);
   const dx=mark&&dist(z,mark)<78?(z.x<mark.x?-1:1)*55:34*Math.sin(s.tick*.053+z.phase);
   z.x=clamp(z.x+dx*DT,X0+19,X1-19);
   z.y=clamp(z.y+carrier.carryDir*101*CLUBS[z.kind].pace*DT,Y0+82,Y1-82);continue;
  }
  if(z.stun>0||Math.abs(z.kx)+Math.abs(z.ky)>8){
   const nx=z.x+z.kx*DT,ny=z.y+z.ky*DT;
   z.x=clamp(nx,X0+17,X1-17);z.y=clamp(ny,Y0+21,Y1-21);
   z.kx*=nx===z.x?.914:-.44;z.ky*=ny===z.y?.914:-.44;
   continue;
  }
  if(volleyStep(s,z))continue;
  const t=s.tick*DT,shape=s.shape,press=shape?.press===z.id,assist=shape?.support===z.id,receive=shape?.target?.id===z.id;
  const club=CLUBS[z.kind],forward=sign(z.team),goal=base(z.team),home=(z.hy-goal)*forward;
  let tx=z.hx+Math.sin(t*.83+z.phase)*5,depth=home,pace=73+z.role*10;
  if(shape){
   const ally=shape.attack===z.team,threat=shape.attack===1-z.team;
   const ballDepth=(shape.by-goal)*forward;
   const lane=clamp((ballDepth-300)*.21,-51,62);
   tx+=(shape.bx-CX)*(z.role===0?.42:.22);
   // Backs cover a lane; outside mids overlap or fall back. The striker
   // stays available beyond midfield rather than joining a swarm around the ball.
   depth+=lane+(ally?club.attack[z.role]:threat?club.defend[z.role]:0);
   if(s.overtime&&z.role===0){depth+=42;tx=CX+(tx-CX)*1.17;}
   if(ally||threat)pace=112+z.role*21;
   if(receive){
    tx=z.x;depth=(z.y-goal)*forward;pace=38;
   }else if(press){
    tx=clamp(shape.bx,z.hx-171,z.hx+171);depth=ballDepth-(shape.carrier?9:0);
    pace=(shape.carrier?222:159)*CLUBS[z.kind].press;
   }else if(assist){
    tx=CX+(shape.outletX-CX)*club.lanes;depth=ballDepth+(club.code==='WHT'?56:club.code==='PET'?88:72);pace=167;
   }else if(ally&&z.role===2){
    tx=CX+(shape.bx<CX?64:-64);depth=Math.max(377+club.hold[2],ballDepth+124+club.hold[2]);pace=163;
   }
  }
  const lo=z.role===0?94:z.role===1?156:247;
  const hi=z.role===0?263:z.role===1?479:544;
  z.tx=clamp(tx,X0+21,X1-21);z.ty=goal+forward*clamp(depth,lo,hi);
  const dx=z.tx-z.x,dy=z.ty-z.y,d=Math.hypot(dx,dy)||1,f=Math.min(1,pace*CLUBS[z.kind].pace*DT/d);
  z.vx=dx*f/DT;z.vy=dy*f/DT;z.x+=dx*f;z.y+=dy*f;
  if(press&&shape.carrier&&shape.carrier.team!==z.team)teamTackle(s,z,loose);
 }
 for(let i=0;i<s.z.length;i++)for(let j=i+1;j<s.z.length;j++){
  const p=s.z[i],q=s.z[j],d=dist(p,q);const separation=(p.team===q.team?11:3)+p.r+q.r;if(d<.01||d>separation)continue;
  const x=(q.x-p.x)/d,y=(q.y-p.y)/d,push=(separation-d)*.36;
  p.x=clamp(p.x-x*push,X0+17,X1-17);q.x=clamp(q.x+x*push,X0+17,X1-17);
  p.y=clamp(p.y-y*push,Y0+20,Y1-20);q.y=clamp(q.y+y*push,Y0+20,Y1-20);
  if(Math.max(Math.hypot(p.kx,p.ky),Math.hypot(q.kx,q.ky))>165&&Math.min(p.stun,q.stun)<.12){
   p.kx-=x*68;p.ky-=y*68;q.kx+=x*68;q.ky+=y*68;
   p.stun=q.stun=.47;p.fall=q.fall=.68;
   if(s.tick-s.lastComic>32){s.lastComic=s.tick;s.stats.tumble++;emit(s,'tumble',q)}
  }
 }
}
function zombieContact(s,b,px,py){
 if(b.inv>0)return;
 for(const z of s.z){
  if(z.stun>.19||b.last===z.id&&b.lock>0||s.volley?.z===z.id&&s.volley?.b===b.id)continue;
  const cross=sweptActor(z,b,px,py,false);
  if(!cross)continue;
  const {box,cx,cy}=cross,rx=cross.x-cx,ry=cross.y-cy;
  const dx=rx-clamp(rx,box.l,box.r),dy=ry-clamp(ry,box.t,box.d),d=Math.hypot(dx,dy);
  const speed=Math.hypot(b.vx,b.vy);
  const receiving=b.pass&&b.pass.to===z.id&&b.pass.end>=s.tick;
  const intercept=b.pass&&!receiving&&z.team!==b.touchTeam&&speed<354;
  const settling=!b.pass&&s.tick>=s.claimAt*60&&speed<473&&
    ((s.shape?.press===z.id&&rng(s)<.76)||rng(s)<.34);
  if((receiving||intercept||settling)&&b.owner===null){
   if(receiving){s.stats.receives[z.team]++;emit(s,'receive',z);}
   else{s.claimAt=s.tick*DT+2.7+rng(s)*2.1;s.stats.dribble++;b.links=0;emit(s,intercept?'intercept':'dribble',z);}
   b.pass=null;b.owner=z.id;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.cleanKick=true;b.carryDir=sign(z.team);
   b.carry=receiving?.32+rng(s)*.22:.61+rng(s)*.36;b.last=z.id;b.vx=b.vy=0;return;
  }
  const ux=b.vx/(speed||1),uy=b.vy/(speed||1);
  const hit=clamp(102+speed*.36,168,324),moveX=z.vx,moveY=z.vy;
  z.kx=ux*hit;z.ky=uy*hit;z.spin=dx<0?-1:1;z.stun=.46;z.fall=.52;
  s.stats.bumps++;b.cleanKick=false;b.last=z.id;b.touchTeam=z.team;b.lock=.16;b.pass=null;
  emit(s,'bump',{team:z.team,x:b.x,y:b.y});
  let nx=dx/(d||1),ny=dy/(d||1);if(d<.01){nx=-ux;ny=-uy}
  const dot=ux*nx+uy*ny,f=clamp(dot,-1,-.2)*2;
  const drive=clamp(moveX*nx+moveY*ny,-60,165);
  const v=clamp(speed*(.83+.105*Math.abs(dot))+drive*.41,236,515);
  const vx=ux-f*nx+(rng(s)-.5)*.23,vy=uy-f*ny;
  b.x=clamp(cross.x+nx*2,X0+BALL_R,X1-BALL_R);
  b.y=clamp(cross.y+ny*2,Y0+1,Y1-1);
  setVelocity(b,vx,Math.abs(vy)<.16?(rng(s)<.5?-.26:.26):vy,v);
  b.inv=.045;return;
 }
}
function goal(s,b,team){
 const own=b.cleanKick===true&&b.playTeam===1-team;if(own)s.stats.own++;
 s.score[team]++;emit(s,own?'own':'goal',{team,x:b.x,y:b.y});
 if(s.overtime){s.phase='end';emit(s,'end');return;}
 recycleAfterGoal(s,1-team);
}
function stepBall(s,b){
 b.inv=Math.max(0,b.inv-DT);b.lock=Math.max(0,b.lock-DT);
 if(b.owner!==null){
  const z=s.z.find(p=>p.id===b.owner);b.x=z.x+Math.sin(s.tick*.25)*10;b.y=z.y+22*b.carryDir;b.carry-=DT;
  if(b.carry>0&&z.stun===0){for(const k of s.keep)if(keeperReturn(s,k,b))return;return;}
  releaseCarry(s,z,b);
  return;
 }
 if(b.pass&&b.pass.end<s.tick)b.pass=null;
 const px=b.x,py=b.y;
 b.x+=b.vx*DT;b.y+=b.vy*DT;
 const speed=Math.hypot(b.vx,b.vy);
 b.boost=Math.max(0,(b.boost||0)-DT);
 if(speed>238){
  // Clean rebounds retain a short burst of pace, without speeding up serves
  // or rare zombie dribbles. Contact and wall direction calculations stay intact.
  const u=Math.max(238,speed*(b.boost>0?.999:.995))/speed;b.vx*=u;b.vy*=u;
 }
 if(b.x<X0+BALL_R||b.x>X1-BALL_R){
  b.x=clamp(b.x,X0+BALL_R,X1-BALL_R);b.vx*=-1;s.stats.banks++;emit(s,'wall',{team:b.team,x:b.vx>0?X0:X1,y:b.y});
 }
 // Enter through the aperture, not through the surrounding wall. Confirm
 // only once the trailing edge of the ball has cleared the goal line.
 const clearMouth=x=>x>=G0+BALL_R&&x<=G1-BALL_R;
 if(b.goalMouth==null)for(const k of s.keep)if(keeperReturn(s,k,b,px,py))return;
 const crossed=b.vy<0&&py>=Y0&&b.y<Y0?0:b.vy>0&&py<=Y1&&b.y>Y1?1:null;
 if(crossed!==null){
  const line=crossed===0?Y0:Y1,x=px+(b.x-px)*((line-py)/(b.y-py));
  if(clearMouth(x)&&clearMouth(b.x))b.goalMouth=crossed;
 }
 if(b.goalMouth===0||b.goalMouth===1){
  const end=b.goalMouth,line=end===0?Y0:Y1,dir=end===0?-1:1;
  if((b.y-line)*dir>=0&&clearMouth(b.x)){
   if((b.y-line)*dir>=BALL_R){goal(s,b,end);return;}
   return; // In the goal mouth: don't allow a keeper reach behind the line.
  }
  b.goalMouth=null;
 }
 if(b.y<Y0+BALL_R||b.y>Y1-BALL_R){
  const top=b.y<Y0+BALL_R,outward=top?b.vy<0:b.vy>0;
  // The opening has no front wall, so don't stop an aligned ball above the line.
  if(outward&&(!clearMouth(b.x)||b.y<Y0||b.y>Y1)){
   b.y=top?Y0+BALL_R:Y1-BALL_R;b.vy*=-1;s.stats.banks++;
   emit(s,'wall',{team:b.team,x:b.x,y:top?Y0:Y1});
  }
 }
 zombieContact(s,b,px,py);
 if(Math.abs(b.vy)<65){b.loose+=DT;if(b.loose>.74){b.vy=(b.y<CY?1:-1)*171;b.loose=0;}}
 else b.loose=0;
}
function tick(s,commands=[]){
 if(s.phase==='end')return s;s.tick++;
 if(s.phase==='kickoff'){
  s.wait-=DT;
  if(s.wait<=1e-8){s.wait=0;s.phase='play';kickoff(s,rng(s)<.5?0:1);}
  // Keep both teams, the ball and the four-minute clock still until the whistle.
  return s;
 }else if(s.phase==='play'&&!s.overtime){
  s.time=Math.max(0,s.time-DT);
  if(s.time<=1e-7){
   if(s.score[0]===s.score[1]){s.time=0;s.overtime=true;emit(s,'overtime')}
   else{s.time=0;s.phase='end';emit(s,'end');return s}
  }
 }
 moveKeeper(s,s.keep[0],commands[0]||{});moveKeeper(s,s.keep[1],commands[1]??keeperAI(s));
 stepZombies(s);
 if(s.balls[0])stepBall(s,s.balls[0]);
 return s;
}
return {W,H,X0,X1,Y0,Y1,CX,CY,G0,G1,DT,BALL_R,MAX_BALLS,COUNT,KICKOFF_HOLD,MATCH_SECONDS,CLUBS,HERO_CLUB,make,tick};
});
