/* Zombie Soccer prototype. No DOM, storage, network or wall clock in match rules.
   Run one fixed tick with two goalkeeper command frames; use the same seed
   and input timeline to reproduce matches or to drive a future server. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ZZSoccer=api;
})(globalThis,function(){
'use strict';
const W=480,H=760,X0=37,X1=443,Y0=58,Y1=702,CX=240,CY=380,G0=157,G1=323,DT=1/60,BALL_R=12,MAX_KICK=425,DIVE_TIME=.28;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dir=(x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d]};
const home=k=>k===0?Y1:Y0,attack=k=>k===0?Y0:Y1,sgn=k=>k===0?-1:1;
function rand(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296}
function emit(s,type,p=null){s.events.push({id:++s.eventId,tick:s.tick,type,team:p?.team??null,x:p?.x??s.ball.x,y:p?.y??s.ball.y});if(s.events.length>36)s.events.shift()}
function make(seed=492324,seconds=75){
 const s={rng:seed>>>0||1,tick:0,time:seconds,seconds,phase:'kickoff',wait:.85,score:[0,0],overtime:false,events:[],eventId:0,keep:[],z:[],ball:{},focus:null,ai:{x:CX,y:Y0+27,next:0,kick:false},stats:{pass:0,shot:0,save:0,foul:0,mishap:0,tumble:0,whiff:0,own:0,touch:0,last:null,lastTeam:null},restart:0,lastFoul:-200,lastTumble:-200};
 for(let team=0;team<2;team++){
  s.keep.push({id:team,team,x:CX,y:home(team)+sgn(team)*28,vx:0,vy:0,r:21,cool:0,lunge:0});
  [[139,142],[341,159],[98,252],[330,285]].forEach(([x,d],role)=>s.z.push({id:2+s.z.length,team,role,hx:team?W-x:x,hy:home(team)+sgn(team)*d,x,y:0,r:16,cool:0,stun:0,timer:0,tx:x,ty:0,mood:0,fall:0}));
 }
 resetPositions(s,0);return s;
}
function resetPositions(s,team){
 for(const k of s.keep){k.x=CX;k.y=home(k.team)+sgn(k.team)*28;k.vx=k.vy=k.lunge=0;k.cool=0}
 for(const p of s.z){p.x=p.hx;p.y=p.hy;p.stun=p.cool=p.fall=0;p.timer=0;p.posTime=0;p.mood=rand(s);p.kickWait=0;p.wind=null}
 const taker=s.z.find(p=>p.team===team&&p.role===3);taker.x=CX-14;taker.y=CY;
 s.ball={x:CX,y:CY,vx:0,vy:0,owner:null,touch:null,block:.25,loose:0};s.restart=team;
 s.stats.last=null;s.stats.lastTeam=null;s.focus=null;
}
function impulse(s,p,x,y,speed,type){
 const b=s.ball,[dx,dy]=dir(x-b.x,y-b.y);
 speed=Math.min(MAX_KICK,speed);b.owner=null;b.touch=p.id;b.vx=dx*speed;b.vy=dy*speed;b.block=.11;b.loose=0;
 s.stats.touch++;s.stats.last=p.id;s.stats.lastTeam=p.team;
 if(type){if(type in s.stats)s.stats[type]++;emit(s,type,p)}
}
function goal(s,team){
 const own=s.stats.lastTeam===1-team;
 if(own)s.stats.own++;
 s.score[team]++;emit(s,own?'own':'goal',{team,x:s.ball.x,y:s.ball.y});
 s.next=1-team;s.phase='goal';s.wait=1.28;
}
function keeperAI(s){
 const b=s.ball,k=s.keep[1],a=s.ai, danger=b.y<230&&(b.vy<-28||b.owner!==null);
 if(s.tick>=a.next){
  const dy=k.y-b.y,f=clamp(dy/Math.min(-1,b.vy),0,.48);
  const wobble=(rand(s)-.5)*(danger?66:20);
  const reflect=x=>x<X0?2*X0-x:x>X1?2*X1-x:x;
  a.x=danger?clamp(reflect(b.x+b.vx*f*.78)+wobble,G0-1,G1+1):mix(CX,clamp(b.x,G0,G1),.72)+wobble;
  a.y=danger&&b.y<124?clamp(b.y-16,Y0+16,Y0+66):Y0+31;
  a.kick=dist(b,k)<70&&(danger||b.y<114)&&rand(s)>.32;
  a.next=s.tick+(danger?11:12)+Math.floor(rand(s)*9);
 }
 return a;
}
function moveKeeper(s,k,c){
 const b=s.ball;
 let dx=Number.isFinite(c.x)?(clamp(c.x,G0-43,G1+43)-k.x)*7:clamp(Number(c.dx)||0,-1,1)*230;
 let dy=Number.isFinite(c.y)?(clamp(c.y,home(k.team)+(k.team?14:-87),home(k.team)+(k.team?87:-14))-k.y)*7:clamp(Number(c.dy)||0,-1,1)*188;
 const sp=Math.hypot(dx,dy),cap=k.team?199:259;if(sp>cap){dx*=cap/sp;dy*=cap/sp}
 k.cool=Math.max(0,k.cool-DT);k.lunge=Math.max(0,k.lunge-DT);
 if(c.kick&&k.cool===0){k.cool=.72;k.lunge=DIVE_TIME;emit(s,'dive',k)}
 if(k.lunge>0){dx*=1.3;dy*=1.22}
 k.vx=mix(k.vx,dx,.32);k.vy=mix(k.vy,dy,.32);
 k.x=clamp(k.x+k.vx*DT,G0-43,G1+43);k.y=clamp(k.y+k.vy*DT,home(k.team)+(k.team?14:-87),home(k.team)+(k.team?87:-14));
 if((b.owner===null||k.lunge>0)&&dist(k,b)<k.r+BALL_R-(k.team?5:0)+(k.lunge>0?12:0)&&b.touch!==k.id){
  const hard=k.lunge>0;
  let x=clamp(b.x+k.vx*(hard?.98:.52)+(b.x-k.x)*1.8+(rand(s)-.5)*(k.team?75:32),X0+8,X1-8);
  let y=k.y+sgn(k.team)*(hard?537:300);
  if(!hard&&rand(s)<.76){const options=s.z.filter(p=>p.team===k.team).sort((p,q)=>Math.abs(p.x-x)-Math.abs(q.x-x));x=options[0].x;y=options[0].y;}
  impulse(s,k,x,y,hard?MAX_KICK:255,'save');k.lunge=Math.max(k.lunge,.095);
 }
}
function choose(s,p){
 const b=s.ball, own=s.z.find(q=>q.id===b.owner), enemy=own&&own.team!==p.team, same=own&&own.team===p.team;
 let x=mix(p.hx,b.x,.25),y=clamp(p.hy+(b.y-CY)*.41,Y0+38,Y1-38);
 const ranked=s.z.filter(q=>q.team===p.team&&q.stun===0).sort((q,r)=>dist(q,b)-dist(r,b)||q.id-r.id);
 const rank=ranked.indexOf(p), tendency=p.role<2?.81:1;
 if(p===own){
  const side=(p.role%2===0?-1:1),nearest=s.z.filter(q=>q.team!==p.team).sort((q,r)=>dist(q,p)-dist(r,p))[0];
  x=clamp(mix(p.x,CX,.23)+(nearest&&dist(nearest,p)<64?side*47:side*13),X0+26,X1-26);
  y=clamp(p.y+sgn(p.team)*149,Y0+24,Y1-24);
 }else if(!own && rank>=0 && rank<2 || enemy&&rank===0){
  x=clamp(b.x+b.vx*.17,X0+16,X1-16);y=clamp(b.y+b.vy*.17,Y0+18,Y1-18);
  if(rank===1){x=clamp(x+(p.x<b.x?-1:1)*37,X0+16,X1-16);y=clamp(y-sgn(p.team)*26,Y0+18,Y1-18)}
 }else if(same){
  const side=p.hx<CX?-1:1;
  x=clamp(b.x+side*(p.role<2?111:96),X0+20,X1-20);
  y=clamp(b.y+sgn(p.team)*(p.role<2?-72:118)*tendency,Y0+36,Y1-36);
 }else if(enemy&&rank===1){
  x=mix(b.x,CX,.34)+(p.hx<CX?-40:40);y=mix(b.y,home(p.team),.4);
 }
 p.tx=x;p.ty=y;
}
function playerDecision(s,p){
 const b=s.ball,opp=s.keep[1-p.team],remaining=Math.abs(p.y-attack(p.team));
 const r=rand(s);
 if(r<.105){const roll=rand(s)>.5?1:-1;p.stun=.59;p.fall=.76;impulse(s,p,p.x+roll*92,p.y-sgn(p.team)*50,158,'mishap');return}
 if(r<.164&&Math.abs(p.y-home(p.team))<188){
  const k=s.keep[p.team],wide=k.x<CX?G1-15:G0+15;
  p.wind={x:wide,y:home(p.team)-sgn(p.team)*13,t:.43,life:.43,speed:348,kind:'wrong'};return
 }
 if(remaining<305&&(r<.80||remaining<129)){
  const x=clamp(CX+(opp.x<CX?54:-54)+(rand(s)-.5)*(remaining*.22+15),G0-12,G1+12);
  const life=.38+rand(s)*.12;
  p.cool=Math.max(p.cool,.23);p.wind={x,y:attack(p.team)+sgn(p.team)*14,t:life,life,speed:322+rand(s)*58,kind:rand(s)<.17?'whiff':'shot'};
  emit(s,'wind',p);return
 }
 const mates=s.z.filter(q=>q!==p&&q.team===p.team&&q.stun===0);
 let target,score=-1e5;
 for(const q of mates){
  const d=dist(p,q);if(d<38||d>290||(q.y-p.y)*sgn(p.team)<24)continue;
  const lane=s.z.filter(o=>o.team!==p.team).reduce((m,o)=>{
   const x=q.x-p.x,y=q.y-p.y,t=clamp(((o.x-p.x)*x+(o.y-p.y)*y)/(d*d),0,1);
   return Math.min(m,Math.hypot(o.x-p.x-t*x,o.y-p.y-t*y));
  },100);
  const value=(q.y-p.y)*sgn(p.team)*.40+lane*.8-d*.10+rand(s)*14;
  if(value>score){target=q;score=value}
 }
 if(target&&score>11&&r<.62){
  impulse(s,p,mix(target.x,target.tx,.20),mix(target.y,target.ty,.20),clamp(dist(target,p)*1.75,182,316),'pass');return
 }
 p.kickWait=.18+rand(s)*.37;
}
function zombies(s){
 const b=s.ball;
 for(const p of s.z){
  p.cool=Math.max(0,p.cool-DT);p.stun=Math.max(0,p.stun-DT);p.fall=Math.max(0,p.fall-DT);
  if(b.owner!==p.id)p.wind=null;
  if(p.stun>0||p.wind)continue;
  if((s.tick+p.id)%7===0)choose(s,p);
  const dx=p.tx-p.x,dy=p.ty-p.y,[ux,uy]=dir(dx,dy);
  const speed=(b.owner===p.id?128:136)+(p.role%2)*9;
  const d=Math.min(Math.hypot(dx,dy),speed*DT);
  p.x=clamp(p.x+ux*d,X0+13,X1-13);p.y=clamp(p.y+uy*d,Y0+16,Y1-16);
 }
 for(let i=0;i<s.z.length;i++)for(let j=i+1;j<s.z.length;j++){
  const p=s.z[i],q=s.z[j],d=dist(p,q);if(d>29||d<.001)continue;
  const [x,y]=dir(q.x-p.x,q.y-p.y),push=(29-d)*.41;
  p.x=clamp(p.x-x*push,X0+12,X1-12);q.x=clamp(q.x+x*push,X0+12,X1-12);
  p.y=clamp(p.y-y*push,Y0+15,Y1-15);q.y=clamp(q.y+y*push,Y0+15,Y1-15);
  const carrier=b.owner===p.id?p:b.owner===q.id?q:null, tackler=carrier===p?q:p;
  if(!carrier||carrier.cool>0||tackler.cool>0||tackler.stun>0)continue;
  carrier.cool=.43;tackler.cool=.58;
  if(carrier.team===tackler.team){
   if(rand(s)<.27&&s.tick-s.lastTumble>132){
    s.lastTumble=s.tick;carrier.stun=.63;carrier.fall=.83;tackler.stun=.52;tackler.fall=.75;
    impulse(s,carrier,carrier.x-x*71,carrier.y-y*72,148,'tumble');
   }
  }else if(rand(s)<.24&&s.tick-s.lastFoul>154){
   tackler.stun=1.15;tackler.fall=.78;s.lastFoul=s.tick;s.stats.foul++;emit(s,'foul',tackler);
   // Advantage: the fouled side keeps possession; no frozen sequence.
  }else{
   carrier.stun=.31;carrier.fall=.35;b.owner=tackler.id;tackler.cool=.69;tackler.kickWait=.29;
   emit(s,'tackle',tackler);
  }
 }
 const owner=s.z.find(p=>p.id===b.owner);
 if(owner){
  const [x,y]=dir((owner.tx-owner.x)*.75,(owner.ty-owner.y)*.67||sgn(owner.team));
  b.x=clamp(owner.x+x*19,X0+7,X1-7);b.y=clamp(owner.y+y*19,Y0+2,Y1-2);
  b.vx=b.vy=0;
  if(owner.wind){
   const w=owner.wind;
   w.t-=DT;
   if(w.t<=0){
    owner.wind=null;
    if(w.kind==='whiff'){
     const side=owner.x<CX?-1:1;
     owner.stun=.56;owner.fall=.76;
     impulse(s,owner,owner.x+side*61,owner.y-sgn(owner.team)*68,130,'whiff');
    }else impulse(s,owner,w.x,w.y,w.speed,w.kind);
   }
  }else{
   owner.kickWait-=DT;if(owner.kickWait<=0)playerDecision(s,owner);
  }
 }else if(b.block<=0){
  const speed=Math.hypot(b.vx,b.vy);
  let choice=null,near=Infinity;
  for(const p of s.z){
   if(p.stun>0)continue;
   const d=dist(b,p);if(d<near&&d<(speed>345?17:25)){near=d;choice=p}
  }
  if(choice){
   if(speed>345){
    const [x,y]=dir(b.x-choice.x,b.y-choice.y);
    impulse(s,choice,b.x+x*62,b.y+y*62,speed*.66,undefined);
    emit(s,'deflect',choice);
   }else{
    b.owner=choice.id;b.touch=choice.id;b.loose=0;choice.kickWait=.29+rand(s)*.61;choice.cool=Math.max(choice.cool,.22);
    s.stats.last=choice.id;s.stats.lastTeam=choice.team;
   }
  }
 }
}
function ballTick(s){
 const b=s.ball;if(b.owner!==null)return;
 b.x+=b.vx*DT;b.y+=b.vy*DT;b.vx*=.991;b.vy*=.991;
 if(b.x<X0+6||b.x>X1-6){b.x=clamp(b.x,X0+6,X1-6);b.vx*=-.83;emit(s,'wall')}
 if(b.y<Y0-4||b.y>Y1+4){
  if(b.x>G0+7&&b.x<G1-7){goal(s,b.y<Y0?0:1);return}
  b.y=clamp(b.y,Y0+4,Y1-4);b.vy*=-.78;emit(s,'wall');
 }
 if(Math.hypot(b.vx,b.vy)<19){
  b.loose+=DT;
  if(b.loose>2.25){b.loose=0;const [dx,dy]=dir(CX-b.x,CY-b.y);b.vx=dx*146;b.vy=dy*146;emit(s,'loose')}
 }else b.loose=0;
}
function tick(s,commands=[]){
 if(s.phase==='end')return s;
 s.tick++;
 if(s.phase==='kickoff'||s.phase==='goal'){
  s.wait-=DT;if(s.wait>0)return s;
  if(s.phase==='goal'){
   if(s.overtime){s.phase='end';emit(s,'end');return s;}
   resetPositions(s,s.next);s.phase='kickoff';s.wait=.73;return s;
  }
  s.phase='play';emit(s,'whistle');
 }
 s.time=Math.max(0,s.time-DT);
 if(s.time<=1e-7){
  if(s.score[0]===s.score[1]&&!s.overtime){s.time=18;s.overtime=true;emit(s,'overtime')}
  else{s.time=0;s.phase='end';emit(s,'end');return s;}
 }
 s.ball.block=Math.max(0,s.ball.block-DT);
 moveKeeper(s,s.keep[0],commands[0]||{});moveKeeper(s,s.keep[1],commands[1]??keeperAI(s));
 zombies(s);ballTick(s);return s;
}
return {W,H,X0,X1,Y0,Y1,CX,CY,G0,G1,DT,BALL_R,MAX_KICK,DIVE_TIME,make,tick};
});
