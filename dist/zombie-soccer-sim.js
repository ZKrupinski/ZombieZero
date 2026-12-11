/* Zombie Soccer arcade. No DOM or wall clock: seed + fixed tick +
   two independent keeper commands reproduce the same match. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZSoccer=api;
})(globalThis,function(){
'use strict';
const W=480,H=760,X0=37,X1=443,Y0=58,Y1=702,CX=240,CY=380,G0=135,G1=345,DT=1/60,BALL_R=12,MAX_BALLS=5;
// Two mirrored 4–4–2 formations; the ten field players use one species per club.
const FORMATION=[
 [84,130],[178,129],[302,129],[396,130],
 [105,221],[191,214],[289,214],[375,221],
 [177,288],[303,288]
];
const COUNT=20;
const CLUBS=[
 {code:'GRN',pace:1,press:1},
 {code:'BLK',pace:.89,press:1.24},
 {code:'WHT',pace:.94,press:1.14},
 {code:'PET',pace:1.15,press:.89}
];
const HERO_CLUB={ace:0,ruby:3,liam:1,mechanic:2,scarlet:2,luna:0,bunny:3,zero:1,riot:1,yuki:3,peach:0};
function profile(h={},team=0){
 return {id:h.id||'ace',kind:HERO_CLUB[h.id]??(team?1:0),
  top:(team?197:271)*clamp(Math.sqrt((Number(h.speed)||480)/480),.82,1.34),
  r:clamp(22+((Number(h.reach)||82)-82)*.18,14.5,28),
  force:clamp(1+((Number(h.power)||1)-1)*.063,.95,1.16),
  duration:clamp(Number(h.duration)||1,.85,1.45)};
}
const SKILLS=['power','pierce','multi'];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sign=t=>t===0?-1:1,base=t=>t===0?Y1:Y0;
const keeperY=team=>base(team)+sign(team)*39;
const axis=v=>clamp(Number(v)||0,-1,1);
function rng(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296}
function emit(s,type,p=null,skill){
 s.events.push({id:++s.eventId,tick:s.tick,type,team:p?.team??null,x:p?.x??CX,y:p?.y??CY,skill});
 if(s.events.length>36)s.events.shift();
}
function ball(s,x,y,vx,vy,team=-1,life=0){
 return {id:++s.ballId,x,y,vx,vy,team,life,extra:life>0,kind:null,charge:0,owner:null,carry:0,lock:0,inv:0,loose:0,last:-1,speedMark:0,pass:null,links:0,touchTeam:team};
}
function serve(s,team=s.serveTeam){
 const dy=team? -1:1, vx=(rng(s)-.5)*106;
 s.balls.push(ball(s,CX+(rng(s)-.5)*57,CY+dy*12,vx,dy*314));
 s.serveTeam=1-team;
}
function item(s,k,kind){
 // Same sequence and equivalent near-goal lanes for both teams.
 const cycle=s.itemOrder[k.team],lane=[-74,74,-56,56][cycle%4]*(k.team?-1:1);
 return {id:++s.itemId,team:k.team,x:CX+lane,y:base(k.team)+sign(k.team)*(55+cycle%2*4),kind,phase:rng(s)*6.28,spawn:s.tick};
}
function make(seed=492324,seconds=120,heroes=[{id:'ace'},{id:'liam',speed:375,reach:49,power:2.2}]){
 const s={rng:seed>>>0||1,tick:0,time:seconds,halfSeconds:seconds,half:1,phase:'kickoff',wait:.42,score:[0,0],streak:[0,0],overtime:false,restart:null,events:[],eventId:0,ballId:0,itemId:0,keep:[],z:[],balls:[],items:[],serveTeam:0,
  ai:{x:CX,next:0},nextItem:[8,8],itemOrder:[0,0],rareAt:9,volleyAt:5.5,volley:null,lastComic:-1e3,shape:null,clubs:[],tackleAt:[0,0],
  stats:{returns:[0,0],skills:[0,0],loot:[0,0],banks:0,bumps:0,tumble:0,whiff:0,dribble:0,volleys:0,passes:[0,0],receives:[0,0],tackles:[0,0],shots:[0,0],own:0,lastTeam:null}};
 for(let team=0;team<2;team++){
  const h=profile(heroes[team],team);s.clubs[team]=h.kind;
  const k={id:team,team,x:CX,y:keeperY(team),vx:0,vy:0,r:h.r,hit:0,bag:[],armed:null,profile:h};
  s.keep.push(k);
  FORMATION.forEach(([x,d],slot)=>{
   const hx=team?W-x:x,hy=base(team)+sign(team)*d,id=2+s.z.length;
   const kind=h.kind,role=slot<4?0:slot<8?1:2;
   s.z.push({id,kind,team,role,x:hx,y:hy,tx:hx,ty:hy,hx,hy,r:kind>=4?19:15,kx:0,ky:0,stun:0,fall:0,phase:rng(s)*7,spin:id%2?-1:1});
  });
  s.items.push(item(s,k,SKILLS[0]));
 }
 return s;
}
function wallX(x){
 const l=X0+BALL_R,r=X1-BALL_R,d=r-l,a=((x-l)%(2*d)+2*d)%(2*d);
 return l+(a>d?2*d-a:a);
}
function keeperAI(s){
 const a=s.ai,k=s.keep[1];if(s.tick<a.next)return a;
 const list=s.balls.filter(b=>b.owner===null);
 const incoming=list.filter(b=>b.vy<-65).sort((l,r)=>(l.y-k.y)/-l.vy-(r.y-k.y)/-r.vy)[0];
 const nearby=list.filter(b=>b.y<248).sort((l,r)=>dist(l,k)-dist(r,k))[0];
 const b=incoming||nearby,alert=!!b&&b.y<260;
 const pickup=s.items.find(i=>i.team===1&&k.bag.length<2);
 if(alert){
  const dt=clamp((k.y-b.y)/Math.min(-40,b.vy),0,.64);
  const t=wallX(b.x+b.vx*dt*.86),error=(rng(s)-.5)*(alert?72:27);
  const bias=k.armed==='pierce'?8*(k.x<CX?1:-1):0;
  a.x=clamp(t+error+bias,X0+28,X1-28);
 }else a.x=pickup?.x??CX+(Math.sin(s.tick/142)*23);
 a.next=s.tick+(alert?11:15)+Math.floor(rng(s)*11);
 return a;
}
function activate(s,k){
 const kind=k.bag[0];if(!kind)return;
 if(kind==='multi'){
  if(s.balls.length>MAX_BALLS-2)return;
  const dy=sign(k.team);
  for(const side of [-1,1]){
   const b=ball(s,clamp(k.x+side*22,X0+BALL_R,X1-BALL_R),k.y+dy*42,side*132+k.vx*.16,dy*321,k.team,13*k.profile.duration);
   b.inv=.18;b.lock=.12;b.last=k.id;b.kind='multi';s.balls.push(b);
  }
 }else{
  if(k.armed)return;
  k.armed=kind;
 }
 k.bag.shift();s.stats.skills[k.team]++;emit(s,'skill',k,kind);
}
function moveKeeper(s,k,c){
 const dx=Number.isFinite(c.x)?(clamp(c.x,X0+24,X1-24)-k.x)*8:axis(c.dx)*k.profile.top;
 const cap=k.profile.top;
 k.hit=Math.max(0,k.hit-DT);
 k.vx=mix(k.vx,clamp(dx,-cap,cap),.41);k.vy=0;
 k.x=clamp(k.x+k.vx*DT,X0+24,X1-24);k.y=keeperY(k.team);
 // Automatic skills: powers stay on the keeper until the next return.
 // If multiball is temporarily full, retain the crate rather than wasting it.
 if(s.phase==='play'&&k.bag.length&&!k.armed)activate(s,k);
}
function setVelocity(b,x,y,speed){
 const d=Math.hypot(x,y)||1;b.vx=x/d*speed;b.vy=y/d*speed;
}
function keeperReturn(s,k,b){
 if((b.last===k.id&&b.lock>0)||dist(k,b)>k.r+BALL_R+3-(k.team?4:0))return false;
 if(b.owner===null&&b.vy*sign(k.team)>22&&b.last===k.id&&Math.abs(b.y-k.y)>8)return false;
 const dy=sign(k.team),offset=clamp((b.x-k.x)/(k.r+13),-1,1);
 const hard=Math.abs(k.vx)>132||Math.abs(offset)<.22;
 const bend=clamp(offset*(hard?.92:.74)+k.vx*(hard?.0026:.0017),-1.13,1.13);
 const contact={team:k.team,x:b.x,y:b.y};
 const kind=k.armed,incoming=Math.hypot(b.vx,b.vy);
 const speed=kind==='power'?557:kind==='pierce'?476:hard?Math.max(480,Math.min(522,incoming*.78+132)):Math.max(411,Math.min(472,incoming*.78+107));
 b.pass=null;b.links=0;b.y=k.y+dy*(k.r+BALL_R+1);b.x=clamp(b.x,X0+BALL_R,X1-BALL_R);
 // The strike angle comes from where the ball hits the body, plus keeper momentum.
 // A centered stationary return is straight. Edge contacts and motion create banks.
 b.kind=kind||(b.extra?'multi':null);b.charge=kind==='pierce'?4:0;b.owner=null;b.team=k.team;b.touchTeam=k.team;b.last=k.id;b.lock=.12;b.inv=.075;b.loose=0;b.boost=(hard||kind)?.52:.38;
 setVelocity(b,bend,dy,speed*k.profile.force);
 k.armed=null;k.hit=.18;
 s.stats.returns[k.team]++;s.stats.lastTeam=k.team;emit(s,'return',contact,kind);return true;
}
function volleyPrep(s){
 if(s.phase!=='play'){s.volley=null;return;}
 if(s.volley){
  const v=s.volley,z=s.z.find(e=>e.id===v.z),b=s.balls.find(e=>e.id===v.b);
  if(!z||z.stun>.14||!b||b.owner!==null||b.kind||b.pass||s.tick>v.end)s.volley=null;
  return;
 }
 if(s.tick%4||s.tick*DT<s.volleyAt)return;
 for(const z of s.z){
  if(z.role!==2||z.stun>0)continue;
  for(const b of s.balls){
   if(b.kind||b.pass||b.owner!==null||Math.abs(b.vy)<110||Math.abs(b.y-CY)>185)continue;
   const dx=b.x+b.vx*.224-z.x,dy=b.y+b.vy*.224-z.y,d=Math.hypot(dx,dy);
   if(d<29||d>88||d>dist(z,b)+22||rng(s)>.52)continue;
   s.volley={z:z.id,b:b.id,prep:s.tick+9,end:s.tick+26,dir:Math.sign(b.vy)};
   s.volleyAt=s.tick*DT+9.5+rng(s)*6.5;
   emit(s,'volleyReady',z);return;
  }
 }
}
function volleyStep(s,z){
 const v=s.volley;if(v?.z!==z.id)return false;
 const b=s.balls.find(e=>e.id===v.b);if(!b)return true;
 if(s.tick<v.prep)return true;
 const dx=b.x+b.vx*.065-z.x,dy=b.y+b.vy*.065-z.y,d=Math.hypot(dx,dy)||1;
 const move=Math.min(d,552*DT);z.x=clamp(z.x+dx/d*move,X0+z.r,X1-z.r);z.y=clamp(z.y+dy/d*move,Y0+58,Y1-58);
 if(dist(z,b)>z.r+BALL_R+4)return true;
 const at={team:z.team,x:b.x,y:b.y},target=CX+(rng(s)-.5)*178,vy=sign(z.team);
 const steep=Math.max(.30,Math.min(.92,Math.abs((vy>0?Y1:Y0)-z.y)/295));
 const vx=clamp((target-z.x)/232+(rng(s)-.5)*.20,-.88,.88);
 setVelocity(b,vx,vy*steep,517+rng(s)*54);
 b.x=clamp(b.x+Math.sign(b.vx)*2,X0+BALL_R,X1-BALL_R);
 b.y=z.y+vy*(z.r+BALL_R+2);b.last=z.id;b.team=z.team;b.touchTeam=z.team;b.pass=null;b.lock=.24;b.inv=.14;b.boost=.28;
 z.stun=.10;z.fall=.16;s.volley=null;s.stats.volleys++;emit(s,'volley',at);return true;
}
// One presser and one outlet per side; the rest slide as a block.
function teamShape(s){
 if(s.phase!=='play'){s.shape=null;return;}
 if(s.tick%5&&s.shape)return;
 const b=s.balls.find(b=>!b.extra&&!b.kind);
 if(!b){s.shape=null;return;}
 const carrier=s.z.find(z=>z.id===b.owner),target=s.z.find(z=>z.id===b.pass?.to);
 const bx=carrier?.x??wallX(b.x+b.vx*.15),by=carrier?.y??clamp(b.y+b.vy*.15,Y0+75,Y1-75);
 const runner=[null,null],support=[null,null],duty=(z,x,y)=>Math.hypot(z.x-x,z.y-y);
 for(let team=0;team<2;team++){
  let choice=Infinity,help=Infinity;
  for(const z of s.z){
   if(z.team!==team||z.stun>0||z===carrier||z===target)continue;
   const cost=duty(z,bx,by)+Math.abs(z.hy-by)*.21+(z.role===0?14:0);
   if(cost<choice){choice=cost;runner[team]=z.id}
   const outletX=clamp(bx+(bx<CX?109:-109),X0+25,X1-25),outletY=by+sign(team)*59;
   const supportCost=duty(z,outletX,outletY)+(z.role===0?39:0);
   if(supportCost<help){help=supportCost;support[team]=z.id}
  }
 }
 s.shape={bx,by,runner,support,carrier,target,pass:b.pass};
}
function teamTackle(s,z,b){
 if(!b||s.tick<s.tackleAt[z.team]||z.stun||b.carry>.62)return false;
 const owner=s.z.find(e=>e.id===b.owner);
 if(!owner||owner.team===z.team||dist(z,owner)>z.r+owner.r+7)return false;
 s.tackleAt[z.team]=s.tick+155;
 const dx=owner.x-z.x,dy=owner.y-z.y,d=Math.hypot(dx,dy)||1;
 // A reckless lunge opens space instead of starting a stoppage.
 if(rng(s)<.19){z.stun=.43;z.fall=.57;s.stats.whiff++;emit(s,'whiff',z);return false;}
 owner.kx=dx/d*230;owner.ky=dy/d*230;owner.stun=.45;owner.fall=.63;
 b.owner=z.id;b.last=z.id;b.team=z.team;b.touchTeam=z.team;b.carry=.42+rng(s)*.22;b.carryDir=sign(z.team);b.links=0;
 s.stats.tackles[z.team]++;emit(s,'tackle',z);return true;
}
function outlet(s,z,b){
 let best=null,rank=-Infinity;
 for(const p of s.z){
  if(p.team!==z.team||p===z||p.stun>.12)continue;
  const d=dist(p,z),up=(p.y-z.y)*sign(z.team);
  if(d<45||d>208||up< -38)continue;
  // Avoid a pass that's immediately blocked; leave longer lanes interruptible.
  let blocked=false;
  const dx=p.x-z.x,dy=p.y-z.y;
  for(const other of s.z){
   if(other.team===z.team||other.stun>.19)continue;
   const t=((other.x-z.x)*dx+(other.y-z.y)*dy)/(d*d);
   if(t>.18&&t<.66&&Math.hypot(z.x+dx*t-other.x,z.y+dy*t-other.y)<27){blocked=true;break;}
  }
  if(blocked)continue;
  const value=up*.86+Math.abs(dx)*.24-d*.26+(p.role===2?26:0);
  if(value>rank){rank=value;best=p;}
 }
 return best;
}
function releaseCarry(s,z,b){
 b.owner=null;b.team=z.team;b.touchTeam=z.team;b.last=z.id;b.inv=.075;b.lock=.24;
 const ready=z.stun===0,p=ready&&(b.links||0)<1?outlet(s,z,b):null;
 if(p&&(z.role!==2||rng(s)<.52)){
  const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy)||1,pace=344;
  b.x=z.x+dx/d*(z.r+BALL_R+1);b.y=z.y+dy/d*(z.r+BALL_R+1);
  setVelocity(b,dx,dy,pace);
  b.links=(b.links||0)+1;b.pass={to:p.id,end:s.tick+Math.ceil(d/pace*60)+16};
  s.stats.passes[z.team]++;emit(s,'teamPass',z);return;
 }
 b.pass=null;
 const sloppy=!ready||rng(s)<.11,dy=sign(z.team)*(sloppy?-1:1);
 const goalX=clamp((s.keep[1-z.team].x<CX?299:181)+(rng(s)-.5)*84,G0+12,G1-12);
 b.x=z.x;b.y=z.y+dy*(z.r+BALL_R+1);
 setVelocity(b,sloppy?(rng(s)-.5)*1.65:(goalX-z.x)/(Math.abs(base(1-z.team)-z.y)||1),dy,sloppy?276:z.role===2?455:387);
 if(sloppy&&ready){z.stun=.42;z.fall=.6;s.stats.whiff++}else if(!sloppy)s.stats.shots[z.team]++;
 emit(s,sloppy?'whiff':'surprise',z);
}
function stepZombies(s){
 volleyPrep(s);teamShape(s);const loose=s.balls.find(b=>!b.kind&&!b.extra);
 for(const z of s.z){
  z.stun=Math.max(0,z.stun-DT);z.fall=Math.max(0,z.fall-DT);
  const carrier=s.balls.find(b=>b.owner===z.id);
  if(carrier&&z.stun===0){
   const dx=59*Math.sin(s.tick*.069+z.phase);z.x=clamp(z.x+dx*DT,X0+19,X1-19);
   z.y=clamp(z.y+carrier.carryDir*112*CLUBS[z.kind].pace*DT,Y0+75,Y1-75);continue;
  }
  if(z.stun>0||Math.abs(z.kx)+Math.abs(z.ky)>8){
   const nx=z.x+z.kx*DT,ny=z.y+z.ky*DT;
   z.x=clamp(nx,X0+17,X1-17);z.y=clamp(ny,Y0+21,Y1-21);
   z.kx*=nx===z.x?.914:-.44;z.ky*=ny===z.y?.914:-.44;
   continue;
  }
  if(volleyStep(s,z))continue;
  const t=s.tick*DT,shape=s.shape,press=shape?.runner[z.team]===z.id,assist=shape?.support[z.team]===z.id,receive=shape?.target?.id===z.id;
  let tx=z.hx+Math.sin(t*.91+z.phase)*11,ty=z.hy+Math.cos(t*.76+z.phase)*11,pace=66+z.role*7;
  if(shape){
   const ally=shape.carrier?.team===z.team;
   tx+=(shape.bx-CX)*(.22+z.role*.026);ty+=clamp((shape.by-CY)*.18,-49,49);
   if(receive){tx=z.x;ty=z.y;pace=92;}
   else if(press&&!ally){
    tx=clamp(shape.bx,z.hx-122,z.hx+122);ty=clamp(shape.by,z.hy-132,z.hy+132);
    pace=(shape.carrier?183:126)*CLUBS[z.kind].press;
   }else if(assist&&ally){
    tx=clamp(shape.bx+(shape.bx<CX?105:-105),z.hx-115,z.hx+115);
    ty=clamp(shape.by+sign(z.team)*58,z.hy-127,z.hy+127);pace=122;
   }
  }
  z.tx=clamp(tx,X0+18,X1-18);z.ty=clamp(ty,Y0+82,Y1-82);
  const dx=z.tx-z.x,dy=z.ty-z.y,d=Math.hypot(dx,dy)||1,f=Math.min(1,pace*CLUBS[z.kind].pace*DT/d);
  z.x+=dx*f;z.y+=dy*f;
  if(press&&shape.carrier&&shape.carrier.team!==z.team)teamTackle(s,z,loose);
 }
 for(let i=0;i<s.z.length;i++)for(let j=i+1;j<s.z.length;j++){
  const p=s.z[i],q=s.z[j],d=dist(p,q);const separation=p.r+q.r-2;if(d<.01||d>separation)continue;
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
function zombieContact(s,b){
 if(b.inv>0)return;
 for(const z of s.z){
  if(z.stun>.19||b.last===z.id&&b.lock>0||s.volley?.z===z.id&&s.volley?.b===b.id)continue;
  const dx=b.x-z.x,dy=b.y-z.y,d=Math.hypot(dx,dy);if(d>=z.r+BALL_R)continue;
  const speed=Math.hypot(b.vx,b.vy),pierce=b.kind==='pierce'&&b.charge>0,power=b.kind==='power';
  const receiving=b.pass&&b.pass.to===z.id&&b.pass.end>=s.tick;
  if(!pierce&&!power&&!b.extra&&(receiving||(!b.pass&&s.tick>=s.rareAt*60&&rng(s)<.27))&&b.owner===null){
   if(receiving){s.stats.receives[z.team]++;emit(s,'receive',z);}
   else{s.rareAt=s.tick*DT+10+rng(s)*6;s.stats.dribble++;b.links=0;emit(s,'dribble',z);}
   b.pass=null;b.owner=z.id;b.team=z.team;b.touchTeam=z.team;b.carryDir=sign(z.team);b.carry=receiving?.27+rng(s)*.25:.56+rng(s)*.4;b.last=z.id;b.vx=b.vy=0;return;
  }
  const ux=b.vx/(speed||1),uy=b.vy/(speed||1);
  const hit=power?429:pierce?281:clamp(173+speed*.43,181,336);
  z.kx=ux*hit;z.ky=uy*hit;z.spin=dx<0?-1:1;z.stun=power?.79:.57;z.fall=power?.88:.62;
  s.stats.bumps++;b.last=z.id;b.touchTeam=z.team;b.lock=.16;b.pass=null;
  emit(s,pierce?'pierced':'bump',{x:b.x,y:b.y},b.kind);
  if(pierce){
   b.charge--;b.inv=0;if(b.charge===0)b.kind=null;
   continue;
  }
  let nx=dx/(d||1),ny=dy/(d||1);if(d<.01){nx=-ux;ny=-uy}
  const dot=ux*nx+uy*ny,f=clamp(dot,-1,-.2)*2;
  const v=clamp(speed*(power?.87:.94),250,power?476:446),wobble=(rng(s)-.5)*.35;
  const vx=ux-f*nx+wobble,vy=uy-f*ny;
  b.x=clamp(z.x+nx*(z.r+BALL_R+1),X0+BALL_R,X1-BALL_R);
  b.y=clamp(z.y+ny*(z.r+BALL_R+1),Y0+1,Y1-1);
  setVelocity(b,vx,Math.abs(vy)<.16?(rng(s)<.5?-.26:.26):vy,v);
  b.kind=b.extra?'multi':null;b.inv=.045;return;
 }
}
function takeItem(s,k,i){
 if(k.bag.length>=2)return false;
 k.bag.push(i.kind);s.stats.loot[k.team]++;s.items.splice(s.items.indexOf(i),1);s.nextItem[k.team]=s.tick*DT+7.4;
 emit(s,'pickup',{team:k.team,x:i.x,y:i.y},i.kind);return true;
}
function itemsTick(s){
 for(const i of [...s.items]){
  const k=s.keep[i.team];
  if(dist(i,k)<36||s.balls.some(b=>b.team===i.team&&b.owner===null&&dist(b,i)<BALL_R+19))takeItem(s,k,i);
 }
 for(const k of s.keep){
  if(s.tick*DT<s.nextItem[k.team]||s.items.some(i=>i.team===k.team))continue;
  const idx=++s.itemOrder[k.team];s.items.push(item(s,k,SKILLS[idx%3]));
 }
}
function threeGoalRestart(s,team){
 for(const k of s.keep){k.bag.length=0;k.armed=null;k.hit=0;}
 s.items.length=0;s.nextItem=[s.tick*DT+4,s.tick*DT+4];s.balls.length=0;s.streak=[0,0];
 const k=s.keep[team],held=ball(s,k.x,k.y+sign(team)*37,0,0,team);held.held=team;
 s.balls.push(held);s.restart={team,wait:.40};s.phase='serve';emit(s,'reset',k);
}
function restartTick(s){
 const r=s.restart,k=s.keep[r.team],b=s.balls[0],dy=sign(k.team);
 b.x=k.x;b.y=k.y+dy*40;
 r.wait-=DT;
 if(r.wait<=0&&(r.request||r.wait<(r.team===0?-.76:-.24))){
  b.held=null;b.inv=.11;b.lock=.22;b.last=k.id;b.team=k.team;
  setVelocity(b,clamp(k.vx*.0028+(k.x-CX)*.0010,-.8,.8),dy,378);
  s.restart=null;s.phase='play';emit(s,'serve',k);
 }
}
function goal(s,b,team){
 const own=b.last>1&&(b.touchTeam??b.team)===1-team;if(own)s.stats.own++;
 s.score[team]++;emit(s,own?'own':'goal',{team,x:b.x,y:b.y});
 if(s.overtime){s.phase='end';emit(s,'end');return;}
 s.streak[team]++;s.streak[1-team]=0;
 if(s.streak[team]>=3){threeGoalRestart(s,1-team);return;}
 s.balls.splice(s.balls.indexOf(b),1);
 if(!b.extra)serve(s,1-team);
}
function stepBall(s,b){
 b.inv=Math.max(0,b.inv-DT);b.lock=Math.max(0,b.lock-DT);
 if(b.extra&&(b.life-=DT)<=0){s.balls.splice(s.balls.indexOf(b),1);emit(s,'expire',b);return}
 if(b.owner!==null){
  const z=s.z.find(p=>p.id===b.owner);b.x=z.x+Math.sin(s.tick*.25)*10;b.y=z.y+22*b.carryDir;b.carry-=DT;
  if(b.carry>0&&z.stun===0){for(const k of s.keep)if(keeperReturn(s,k,b))return;return;}
  releaseCarry(s,z,b);
  return;
 }
 if(b.pass&&b.pass.end<s.tick)b.pass=null;
 b.x+=b.vx*DT;b.y+=b.vy*DT;
 const speed=Math.hypot(b.vx,b.vy);
 b.boost=Math.max(0,(b.boost||0)-DT);
 if(speed>238){
  // Clean rebounds retain a short burst of pace, without speeding up serves
  // or rare zombie dribbles. Contact and wall direction calculations stay intact.
  const u=Math.max(238,speed*(b.boost>0?.999:b.kind==='power'?.996:.995))/speed;b.vx*=u;b.vy*=u;
 }
 if(b.x<X0+BALL_R||b.x>X1-BALL_R){
  b.x=clamp(b.x,X0+BALL_R,X1-BALL_R);b.vx*=-1;s.stats.banks++;emit(s,'wall',{team:b.team,x:b.vx>0?X0:X1,y:b.y},b.kind);
 }
 if(b.y<Y0-3||b.y>Y1+3){
  if(b.x>G0+7&&b.x<G1-7){goal(s,b,b.y<Y0?0:1);return}
  b.y=b.y<Y0?Y0+4:Y1-4;b.vy*=-1;s.stats.banks++;emit(s,'wall',{team:b.team,x:b.x,y:b.vy>0?Y0:Y1},b.kind);
 }
 for(const k of s.keep)if(keeperReturn(s,k,b))return;
 zombieContact(s,b);
 if(Math.abs(b.vy)<65){b.loose+=DT;if(b.loose>.74){b.vy=(b.y<CY?1:-1)*171;b.loose=0;}}
 else b.loose=0;
}
function tick(s,commands=[]){
 if(s.phase==='end')return s;s.tick++;
 if(s.phase==='kickoff'){
  s.wait-=DT;
  if(s.wait<=0){s.phase='play';serve(s);emit(s,'whistle');}
 }else if(s.phase==='play'&&!s.overtime){
  s.time=Math.max(0,s.time-DT);
  if(s.time<=1e-7){
   if(s.half===1){s.half=2;s.time=s.halfSeconds;emit(s,'half');}
   else if(s.score[0]===s.score[1]){s.time=0;s.overtime=true;emit(s,'overtime')}
   else{s.time=0;s.phase='end';emit(s,'end');return s}
  }
 }
 moveKeeper(s,s.keep[0],commands[0]||{});moveKeeper(s,s.keep[1],commands[1]??keeperAI(s));
 stepZombies(s);
 if(s.phase==='serve'){
  if(commands[s.restart.team]?.serve)s.restart.request=true;
  restartTick(s);return s;
 }
 for(const b of [...s.balls]){
  stepBall(s,b);if(s.phase==='end'||s.phase==='serve')break;
 }
 if(s.phase!=='end'&&s.phase!=='serve')itemsTick(s);
 return s;
}
return {W,H,X0,X1,Y0,Y1,CX,CY,G0,G1,DT,BALL_R,MAX_BALLS,SKILLS,COUNT,CLUBS,HERO_CLUB,make,tick};
});
