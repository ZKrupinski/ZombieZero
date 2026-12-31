/* Zombie Soccer arcade. No DOM or wall clock: seed + fixed tick +
   two independent keeper commands reproduce the same match. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./hero-play-profiles.js'):root.ZZHeroPlay,typeof module==='object'&&module.exports?require('./ball-pair-physics.js'):root.ZZBallPairs,typeof module==='object'&&module.exports?require('./hero-expansion-v759.js'):root.ZZHeroExpansion);if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZSoccer=api;
})(globalThis,function(HeroPlay,BallPairs,expansion){
'use strict';
const W=480,H=760,X0=37,X1=443,Y0=58,Y1=702,CX=240,CY=380,G0=135,G1=345,DT=1/60,BALL_R=14,MAX_BALLS=6;
// Each club keeps two backs, two wide midfielders and one striker.
const FORMATION=[[136,167],[344,167],[106,286],[374,348],[195,409]];
const COUNT=10,KICKOFF_HOLD=.90,MATCH_SECONDS=90;
const SUPERS=['fire','pierce','dual','triple','power'];
const SKILL_SECONDS={fire:8,pierce:8,power:9,dual:8,triple:7};
const SUPPLY_SPEED=162,SUPPLY_COOLDOWN=300,CATCH_DEPTH=13;
const KEEPER_HEIGHT=94,AWAY_ANCHOR=22;
const KEEPER_WIDTH={"ace":82.18,"ruby":83.13,"liam":80.26,"mechanic":83.68,"scarlet":85.8,"luna":87.44,"bunny":75.43,"zero":99.6,"riot":81.96,"yuki":94.0,"peach":67.06};
const keeperWidth=id=>KEEPER_WIDTH[id]??expansion?.get(id)?.geometry.keeperWidth??KEEPER_WIDTH.ace;
// Face-normalized fixed sprite scale across the whole match, constrained
// by the original player width cap and every authored attack/idle cel.
const KEEPER_FACE_GEOM=Object.freeze({
 ace:[149,172,163],ruby:[147,172,151],liam:[146,172,172],mechanic:[146,171,171],
 scarlet:[171,175,171],luna:[162,178,173],bunny:[138,167,160],zero:[165,168,151],
 riot:[150,176,171],yuki:[158,172,172],peach:[132,174,171]
});
function keeperFaceFit(id,cap){
 const [w,h,ref]=KEEPER_FACE_GEOM[id]??expansion?.get(id)?.geometry.keeperGeom??KEEPER_FACE_GEOM.ace;
 return {limit:Math.min(KEEPER_HEIGHT/h,cap/w)*(HeroPlay.faceWidth?.(id)??42),ref};
}

const CLUBS=[
 // Black bags press high and shoot early; white bags protect the goal
 // and connect short passes; bottles stretch the pitch and counter wide.
 {code:'BLK',kit:'charcoal',pace:1.02,press:1.31,lanes:.88,shape:[15,21,19],hold:[0,9,22],
  attack:[38,86,91],defend:[-24,-27,-16],support:72,shortPass:.21,passRange:251,passBias:.54,links:1,passPace:345,passWidth:.18,passUp:1.13,tackle:136,tacklePower:278,shot:1.10,volley:.66,volleyInterval:6.5},
 {code:'WHT',kit:'pale',pace:.94,press:1.04,lanes:.93,shape:[-15,-19,-14],hold:[-22,-26,-12],
  attack:[18,51,55],defend:[-52,-94,-59],support:56,shortPass:.44,passRange:218,passBias:.94,links:3,passPace:304,passWidth:.22,passUp:.58,tackle:187,tacklePower:217,shot:.96,volley:.39,volleyInterval:10},
 {code:'PET',kit:'pale',pace:1.18,press:.94,lanes:1.19,shape:[0,15,4],hold:[0,0,3],
  attack:[24,71,61],defend:[-36,-65,-47],support:88,shortPass:.21,passRange:329,passBias:.78,links:2,passPace:355,passWidth:.92,passUp:.81,tackle:210,tacklePower:201,shot:1.03,volley:.58,volleyInterval:7.8},
 // Regular campaign forms use the original living atlas. Strikers have their own boss artwork.
 {code:'GRN',kit:'green',asset:'green_zombie',pace:1.04,press:1.10,lanes:1,shape:[0,0,0],hold:[0,0,0],
  attack:[22,64,67],defend:[-36,-60,-48],support:70,shortPass:.27,passRange:264,passBias:.72,links:2,passPace:327,passWidth:.42,passUp:.78,tackle:170,tacklePower:228,shot:1,volley:.52,volleyInterval:8.2},
 {code:'RBR',kit:'red',asset:'red_barrel',pace:1.00,press:1.09,lanes:.98,shape:[7,12,26],hold:[0,0,29],
  attack:[17,78,105],defend:[-33,-46,-20],support:92,shortPass:.16,passRange:269,passBias:.47,links:1,passPace:350,passWidth:.36,passUp:1.06,tackle:169,tacklePower:258,shot:1.14,volley:.76,volleyInterval:6.1},
 {code:'BBR',kit:'charcoal',asset:'black_barrel',pace:.92,press:1.23,lanes:.80,shape:[-28,-11,4],hold:[0,0,8],
  attack:[12,61,74],defend:[-62,-90,-38],support:65,shortPass:.40,passRange:259,passBias:.69,links:2,passPace:343,passWidth:.26,passUp:.90,tackle:127,tacklePower:284,shot:1.06,volley:.47,volleyInterval:8.6},
 {code:'RBC',kit:'red',asset:'red_brain_cube',pace:1.16,press:1.17,lanes:1.04,shape:[13,25,31],hold:[0,0,23],
  attack:[33,83,101],defend:[-18,-32,-12],support:104,shortPass:.13,passRange:305,passBias:.66,links:2,passPace:366,passWidth:.47,passUp:1.27,tackle:151,tacklePower:230,shot:1.10,volley:.67,volleyInterval:6.9},
 {code:'BOX',kit:'gold-tan',asset:'cardboard_box',pace:1.13,press:.85,lanes:1.29,shape:[-3,4,-10],hold:[0,0,-16],
  attack:[15,57,44],defend:[-39,-54,-52],support:59,shortPass:.27,passRange:325,passBias:.89,links:3,passPace:314,passWidth:1.09,passUp:.49,tackle:201,tacklePower:186,shot:.93,volley:.44,volleyInterval:9.0},
 {code:'CRT',kit:'gold-tan',asset:'wooden_crate',pace:.88,press:.88,lanes:.79,shape:[-36,-39,-25],hold:[0,0,-3],
  attack:[10,44,64],defend:[-70,-102,-60],support:80,shortPass:.16,passRange:338,passBias:.70,links:1,passPace:353,passWidth:.30,passUp:1.09,tackle:160,tacklePower:291,shot:1.08,volley:.40,volleyInterval:10.5},
 {code:'BBC',kit:'charcoal',asset:'black_brain_cube',pace:1.07,press:1.35,lanes:.91,shape:[5,21,10],hold:[0,0,5],
  attack:[26,82,63],defend:[-39,-46,-24],support:77,shortPass:.31,passRange:234,passBias:.83,links:2,passPace:333,passWidth:.40,passUp:.66,tackle:115,tacklePower:243,shot:1.00,volley:.49,volleyInterval:8.4},
 {code:'YBC',kit:'gold-tan',asset:'yellow_brain_cube',pace:1.11,press:1.03,lanes:1.10,shape:[-8,9,-2],hold:[0,0,-8],
  attack:[22,74,49],defend:[-48,-72,-46],support:51,shortPass:.62,passRange:224,passBias:.97,links:4,passPace:344,passWidth:.53,passUp:.61,tackle:181,tacklePower:207,shot:.96,volley:.58,volleyInterval:7.8}
];
const clubIndices=CLUBS.map((_,i)=>i);
const padId=(prefix,n)=>prefix+String(n).padStart(2,'0');
// Conservative kit families reflect the models' prominent body materials.
// Each model has a distinctive existing tactics base and a bounded action style.
const EXTRA_SPECS=[
 ['toaster','red',0,'hop',.98,1.04,.95],
 ['sneaker','blue',2,'zigzag',1.08,.97,1.04],
 ['battery','gold-tan',0,'charge',.96,1.08,1.06],
 ['umbrella','blue',1,'cover',.99,.94,.95],
 ['radio','purple',3,'rhythm',1.01,1.05,1],
 ['vacuum','blue',7,'sweep',1.04,1.05,.96],
 ['milk-carton','blue',1,'waddle',.97,.95,.94],
 ['tin-can','gold-tan',4,'hop',1.02,1.02,1.04],
 ['broken-fan','blue',2,'sweep',1.03,.96,1],
 ['paint-bucket','purple',4,'sweep',.96,1.02,1.05],
 ['tissue-box','pale',1,'feint',1.01,1.03,.94],
 ['banana-peel','gold-tan',7,'zigzag',1.07,1.03,.99],
 ['tire','charcoal',5,'charge',1.02,1.05,1.04],
 ['paper-bag','gold-tan',1,'waddle',1.02,.98,.95],
 ['broken-clock','red',10,'rhythm',.98,1.04,1.01],
 ['soda-cup','pale',2,'zigzag',1.02,1,1],
 ['leaky-hose','blue',7,'sweep',1.01,.95,.98],
 ['gamepad','purple',6,'charge',1.01,1.03,1.03]
];
const EXTRA_CLUBS=EXTRA_SPECS.map(([name,kit,base,style,pace,press,shot],i)=>{
 const c=CLUBS[base];return {...c,code:padId('E',i+1),newId:padId('E',i+1),name,kit,asset:null,style,
   pace:c.pace*pace,press:c.press*press,shot:c.shot*shot};
});
const clubFor=k=>CLUBS[k]??EXTRA_CLUBS[k-CLUBS.length];
const kitFamily=k=>k==='blue'||k==='green'?'cool':k==='gold-tan'?'warm':k;
const EXTRA_ACCENTS=[['pale'],['pale'],['charcoal'],[],[],['pale'],[],[],[],['warm'],[],[],[],[],['warm'],['red'],[],[]];
function clubPalette(k){
 const c=clubFor(k);return [kitFamily(c.kit),...(c.newId?EXTRA_ACCENTS[k-CLUBS.length]:[])];
}
function kitsDistinct(a,b){
 // Preserve original seed behavior for two legacy clubs. Expanded pairing
 // rejects shared prominent accent colors as well as matching main colors.
 if(a<CLUBS.length&&b<CLUBS.length)return CLUBS[a].kit!==CLUBS[b].kit;
 return !clubPalette(a).some(color=>clubPalette(b).includes(color));
}
const BOSS_KIT=['cool','charcoal','cool','charcoal','pale','purple','red','warm','pale','warm','red','warm','cool','purple','warm','pale'];
const bossId=form=>form>=4&&form<16?padId('B',form-3):null;
const modelId=z=>z.boss!=null?bossId(z.boss):clubFor(z.kind)?.newId??null;
const BOSS_STYLES=['cover','rhythm','feint','charge','sweep','charge','zigzag','rhythm','sweep','feint','hop','cover'];
const modelStyle=z=>z.boss>=4?BOSS_STYLES[z.boss-4]:clubFor(z.kind)?.style;
function pickClubs(seed,previous=[],eligible=[],introduce=false){
 // Seeded shuffle per match, independent of heroes. For consecutive rounds
 // each side gets a different club from its last match. The main color
 // of the actual in-game bitmap acts like a kit; never draw matching kits.
 const scramble={rng:(Math.imul(seed>>>0,0x9e3779b1)^0x6d2b79f5)>>>0||1};
 const unlocked=EXTRA_CLUBS.map((c,i)=>eligible.includes(c.newId)?i+CLUBS.length:null).filter(i=>i!==null);
 const pool=[...clubIndices,...unlocked],fresh=unlocked.at(-1);
 // On an unlock match show the new family at least once, but randomize which
 // side receives it and always keep the other dominant object color distinct.
 if(introduce&&fresh!=null&&!previous.includes(fresh)){
  const side=Math.floor(rng(scramble)*2),opponents=pool.filter(i=>kitsDistinct(i,fresh)&&i!==previous[1-side]);
  const other=opponents[Math.floor(rng(scramble)*opponents.length)];
  return side?[other,fresh]:[fresh,other];
 }
 const homePool=pool.filter(i=>i!==previous[0]);
 const home=homePool[Math.floor(rng(scramble)*homePool.length)];
 const awayPool=pool.filter(i=>kitsDistinct(i,home)&&i!==previous[1]);
 return [home,awayPool[Math.floor(rng(scramble)*awayPool.length)]];
}
// Independent draw: club selection, player commands and match RNG stay reproducible.
function pickBosses(seed,eligible=[],introduce=false,clubs=null){
 const draw={rng:(Math.imul(seed,0x85ebca6b)^0xc23d9317)>>>0||1};
 const unlocked=Array.from({length:12},(_,i)=>eligible.includes(padId('B',i+1))?i+4:null).filter(i=>i!==null);
 const choices=[0,1,2,3,...unlocked];
 if(clubs&&(unlocked.length||clubs.some(k=>k>=CLUBS.length))){
  let pairs=choices.flatMap(a=>choices.filter(b=>a!==b&&BOSS_KIT[a]!==BOSS_KIT[b]&&!clubPalette(clubs[1]).includes(BOSS_KIT[a])&&!clubPalette(clubs[0]).includes(BOSS_KIT[b])).map(b=>[a,b]));
  // The less strict fallback still ensures two different silhouettes.
  if(!pairs.length)pairs=choices.flatMap(a=>choices.filter(b=>b!==a&&BOSS_KIT[a]!==BOSS_KIT[b]).map(b=>[a,b]));
  if(introduce&&unlocked.length){
   const fresh=unlocked.at(-1),preferred=pairs.filter(p=>p.includes(fresh));
   if(preferred.length)pairs=preferred;
   else pairs=choices.filter(b=>b!==fresh&&BOSS_KIT[b]!==BOSS_KIT[fresh]).flatMap(b=>[[fresh,b],[b,fresh]]);
  }
  if(pairs.length)return pairs[Math.floor(rng(draw)*pairs.length)];
 }
 if(introduce&&unlocked.length){
  const fresh=unlocked.at(-1),other=choices.filter(i=>i!==fresh&&BOSS_KIT[i]!==BOSS_KIT[fresh]);
  const side=Math.floor(rng(draw)*2),rival=other[Math.floor(rng(draw)*other.length)];
  return side?[rival,fresh]:[fresh,rival];
 }
 const a=Math.floor(rng(draw)*choices.length),b=Math.floor(rng(draw)*(choices.length-1));
 return [choices[a],choices[b+(b>=a?1:0)]];
}
function profile(h={},team=0){
 const id=h.id||'ace',innate=HeroPlay.get(id);
 const pace=HeroPlay.soft((Number(h.speed)||innate.speed)/innate.speed-1,.15);
 const guard=HeroPlay.soft((Number(h.reach)||innate.reach)-innate.reach,innate.reach*.21);
 const force=HeroPlay.soft(((Number(h.power)||innate.power)/innate.power-1)*.30,.095);
 const r=clamp(22+(innate.reach*innate.guard+guard-82)*.23,13,28);
 return {id,top:(team?206:271)*Math.pow(innate.speed/480,.70)*(1+pace),
  r,force:innate.force*(1+force),response:innate.response,curve:innate.curve,
  coverage:1+Math.max(0,r-15)*.016};
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sign=t=>t===0?-1:1,base=t=>t===0?Y1:Y0;
const keeperY=team=>base(team)+sign(team)*39;
const axis=v=>clamp(Number(v)||0,-1,1);
function rng(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296}
function emit(s,type,p=null){
 s.events.push({id:++s.eventId,tick:s.tick,type,team:p?.team??null,x:p?.x??CX,y:p?.y??CY,...(p?.skill?{skill:p.skill}:{}),...(p?.ballId!=null?{ballId:p.ballId}:{}),...(p?.stacked?{stacked:true}:{}),...(p?.direct?{direct:true}:{}),...(p?.scorer!=null?{scorer:p.scorer}:{}),...(type==='ballRetire'?{vx:p.vx,vy:p.vy,owner:p.owner,special:p.special}:{} )});
 if(s.events.length>36)s.events.shift();
}
function ball(s,x,y,vx,vy,team=-1){
 return {id:++s.ballId,x,y,vx,vy,pairGrace:.18,team,owner:null,carry:0,lock:0,inv:0,loose:0,last:-1,pass:null,links:0,touchTeam:team,playTeam:team,cleanKick:team>=0,directPlayerShot:false,goalMouth:null,special:null};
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
const MAX_DIFFICULTY=9;
function difficultyForStreak(wins){
 return Math.min(MAX_DIFFICULTY,1+Math.max(0,Math.floor(Number(wins)||0)));
}
function matchDifficulty(stage){
 const level=clamp(Math.floor(Number(stage)||1),1,MAX_DIFFICULTY),q=(level-1)/(MAX_DIFFICULTY-1);
 return {level,keeper:{zone:mix(.58,1,q),speed:mix(.52,1,q),aim:mix(.64,1,q),jitter:mix(111,43,q),specialJitter:mix(133,79,q),
   reaction:Math.round(mix(26,10,q)),idle:Math.round(mix(28,14,q)),shot:mix(.76,1,q)},
  zombie:[teamDifficulty(mix(.68,1,q)),teamDifficulty(mix(.32,1,q))]};
}
function teamDifficulty(read){
 return {read,pace:mix(.69,1,read),press:mix(.64,1,read),volley:mix(.34,1,read),
  shot:mix(.76,1,read),pass:mix(.56,1,read),tackle:mix(1.57,1,read)};
}
function make(seed=492324,seconds=MATCH_SECONDS,heroes=[{id:'ace'},{id:'liam',speed:375,reach:49,power:2.2}],pair=pickClubs(seed),stage=MAX_DIFFICULTY,bossPair=pickBosses(seed)){
 const s={bosses:bossPair,difficulty:matchDifficulty(stage),cpuRival:false,rng:seed>>>0||1,tick:0,time:seconds,phase:'kickoff',wait:KICKOFF_HOLD,score:[0,0],overtime:false,events:[],eventId:0,ballId:0,keep:[],z:[],balls:[],
  ai:{x:CX,next:0},claimAt:1.8,volleyAt:5.5,volley:null,lastComic:-1e3,shape:null,clubs:[],tackleAt:[0,0],
  support:[0,1].map(team=>({tackles:0,misses:0,shot:0,item:null,active:{},contest:null,clashes:0,lastContest:-999,lastGift:-900,seq:0,lastBlock:-999,first:((seed>>>0)+team)%SUPERS.length})),
  stats:{returns:[0,0],bodyBumps:[0,0],banks:0,bumps:0,tumble:0,whiff:0,dribble:0,volleys:0,passes:[0,0],receives:[0,0],tackles:[0,0],shots:[0,0],own:0,lastTeam:null}};
 const homeId=profile(heroes[0],0).id,awayId=profile(heroes[1],1).id;
 const homeCap=keeperWidth(homeId),awayCap=Math.min(homeCap,keeperWidth(awayId));
 const faceTarget=Math.min(22,keeperFaceFit(homeId,homeCap).limit,keeperFaceFit(awayId,awayCap).limit);
 for(let team=0;team<2;team++){
  const h=profile(heroes[team],team);
  const kind=clubFor(pair[team])&&pair[team]!==s.clubs[0]?pair[team]:clubIndices.find(i=>i!==s.clubs[0]);
  s.clubs[team]=kind;
  const width=keeperWidth(h.id),widthCap=team?Math.min(width,s.keep[0].widthCap):width;
  const faceScale=faceTarget/(HeroPlay.faceWidth?.(h.id)??42);
  const artScale=faceScale*keeperFaceFit(h.id,widthCap).ref/KEEPER_HEIGHT;
  const bands=KEEPER_BANDS[h.id]??expansion?.get(h.id)?.geometry.keeperBands??KEEPER_BANDS.ace;
  const left=Math.min(widthCap*.5,-Math.min(...bands.map(b=>b[0]))*h.coverage*artScale);
  const right=Math.min(widthCap*.5,Math.max(...bands.map(b=>b[1]))*h.coverage*artScale);
  const guardLeft=team?Math.min(right,s.keep[0].guardRight):left;
  const guardRight=team?Math.min(left,s.keep[0].guardLeft):right;
  const k={id:team,team,x:CX,y:keeperY(team),vx:0,vy:0,r:h.r,prevX:CX,hit:0,hitSpan:.18,profile:h,widthCap,artScale,faceScale,guardLeft,guardRight};
  s.keep.push(k);
  FORMATION.forEach(([x,d],slot)=>{
   const role=slot<2?0:slot<4?1:2,club=clubFor(kind);
   const hx=CX+((team?W-x:x)-CX)*club.lanes,hy=base(team)+sign(team)*(d+club.shape[role]),id=2+s.z.length;
   s.z.push({id,kind,team,role,...(role===2?{boss:s.bosses[team]}:{}),x:hx,y:hy,tx:hx,ty:hy,hx,hy,r:role===2?22:kind===7?18:17,vx:0,vy:0,kx:0,ky:0,stun:0,fall:0,phase:rng(s)*7,spin:id%2?-1:1});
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
 const a=s.ai,k=s.keep[1],tune=s.difficulty.keeper;if(s.tick<a.next)return a;
 let b=s.balls[0],soon=Infinity;
 for(const p of s.balls){
  if(p.owner!==null||p.goalMouth!=null||p.vy>=-45||p.y>=k.y+((p.special?275:312)-k.y)*tune.zone||p.y<k.y)continue;
  const eta=(p.y-k.y)/-p.vy;
  if(eta<soon){b=p;soon=eta;}
 }
 const alert=soon<Infinity;
 if(alert){
  const t=clamp((k.y-b.y)/b.vy,0,.76);
  a.x=clamp(mix(b.x,wallX(b.x+b.vx*t),tune.aim)+(rng(s)-.5)*(b.special?tune.specialJitter:tune.jitter),X0+28,X1-28);
 }else{
  const item=s.support[1].item,laneY=receivePoint(k).y;
  const eta=item?(item.y-laneY)/SUPPLY_SPEED:Infinity;
  // The rival has to move onto the same vertical lane. A credible shot
  // takes priority, but it can still be caught out during a pickup run.
  const travel=item?Math.abs(item.x-k.x)/(k.profile.top*tune.speed)+.28:0;
  a.x=item&&eta>=-.065&&eta<=Math.max(.48,travel)?item.x:
   CX+clamp(((b?.x??CX)-CX)*.31,-48,48);
 }
 a.next=s.tick+(alert?tune.reaction:tune.idle)+Math.floor(rng(s)*7);
 return a;
}
function moveKeeper(s,k,c,speed=1){
 const dx=Number.isFinite(c.x)?(clamp(c.x,X0+24,X1-24)-k.x)*8:axis(c.dx)*k.profile.top;
 const cap=k.profile.top*speed;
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
const KEEPER_Y=[-92,-67,-45,-22,0];
const ZOMBIE_TOP=[-42,-42,-42,-52,-51,-52,-50,-37,-46,-44,-44];
const ZOMBIE_BANDS=[
 [[-16,15],[-16,16],[-16,16]],
 [[-16,16],[-18,16],[-17,17]],
 [[-15,14],[-16,15],[-15,15]],
 [[-17,17],[-17,17],[-12,12]],
 [[-16,15],[-16,16],[-14,14]],
 [[-16,15],[-16,16],[-15,14]],
 [[-18,18],[-19,19],[-13,14]],
 [[-14,14],[-16,15],[-18,18]],
 [[-18,17],[-18,18],[-16,15]],
 [[-17,17],[-18,18],[-15,15]],
 [[-17,17],[-19,18],[-15,15]]
];
// Reuse the sprite-calibrated bands for clearance as well as swept contact.
const ZOMBIE_ROWS=ZOMBIE_TOP.map((top,i)=>i<3?[-42,-25,-9,5]:[top,-27,-11,5]);
// Extra indices are hit profiles only. Team tactics still use the original club.
const bodyKind=z=>z.boss==null?(z.kind<CLUBS.length?z.kind:15+z.kind-CLUBS.length)
 :z.boss<4?CLUBS.length+z.boss:33+z.boss-4;
ZOMBIE_BANDS.push([[-19,19],[-29,29],[-17,17]],[[-20,20],[-25,25],[-17,17]],
 [[-15,15],[-23,23],[-17,17]],[[-18,18],[-27,27],[-20,20]]);
ZOMBIE_ROWS.push([-49,-31,-10,5],[-53,-33,-11,5],[-60,-37,-12,5],[-59,-38,-12,5]);
// Six per-model silhouette bands cover every opaque living idle/walk pixel
// in all 32 directional atlas frames at the actual game sprite scale.
// Legacy four boss profiles remain at indices 11–14, then 18 elites and 12 bosses.
const NEW_BODY_PROFILES={"E01":{"size":63.34,"bands":[[-16.712,16.712],[-22.367,22.367],[-22.367,23.498],[-25.384,25.384],[-25.007,25.007],[-22.367,22.367]],"rows":[-42.856,-34.184,-25.136,-16.087,-7.415,1.256,10.305]},"E02":{"size":76.36,"bands":[[-25.044,21.863],[-25.044,21.863],[-21.863,20.954],[-23.681,25.044],[-20.954,22.772],[-16.863,17.317]],"rows":[-50.42,-40.421,-29.967,-19.512,-9.513,0.487,10.941]},"E03":{"size":61.33,"bands":[[-18.753,18.753],[-22.769,22.769],[-21.673,21.673],[-26.419,26.419],[-26.054,26.054],[-23.134,23.134]],"rows":[-35.131,-27.1,-19.433,-11.767,-3.736,4.295,11.962]},"E04":{"size":65.49,"bands":[[-10.246,20.381],[-16.093,19.991],[-27.398,27.008],[-26.618,26.618],[-23.499,24.279],[-20.381,20.381]],"rows":[-47.599,-37.853,-28.497,-18.752,-9.006,0.349,10.095]},"E05":{"size":58.11,"bands":[[-12.26,17.449],[-20.216,20.216],[-21.945,21.945],[-24.712,24.712],[-24.712,24.712],[-23.329,23.329]],"rows":[-37.867,-29.565,-21.61,-13.308,-5.007,2.949,11.25]},"E06":{"size":61.33,"bands":[[-18.023,18.023],[-18.023,18.023],[-19.118,19.118],[-25.689,25.689],[-25.324,25.324],[-23.499,23.499]],"rows":[-35.496,-27.83,-19.798,-12.132,-4.466,3.565,11.232]},"E07":{"size":78.86,"bands":[[-21.154,21.154],[-23.501,23.501],[-23.031,23.031],[-27.725,27.725],[-27.256,27.256],[-23.501,23.501]],"rows":[-46.602,-37.214,-27.356,-17.499,-8.11,1.278,11.135]},"E08":{"size":69.0,"bands":[[-21.446,21.446],[-21.446,21.446],[-20.214,20.214],[-25.964,25.964],[-25.554,25.554],[-21.857,21.857]],"rows":[-46.311,-36.864,-27.418,-17.971,-8.525,0.922,10.368]},"E09":{"size":65.49,"bands":[[-17.262,17.262],[-21.161,21.161],[-21.55,21.55],[-25.838,25.838],[-25.449,25.449],[-23.499,23.499]],"rows":[-39.802,-31.616,-23.04,-14.854,-6.667,1.909,10.095]},"E10":{"size":69.0,"bands":[[-23.5,23.5],[-24.321,24.321],[-22.268,22.268],[-27.607,27.607],[-27.607,27.607],[-23.089,23.089]],"rows":[-40.971,-32.346,-23.721,-14.686,-6.061,2.564,11.189]},"E11":{"size":65.49,"bands":[[-20.771,20.771],[-18.822,18.432],[-21.161,21.161],[-25.449,25.449],[-25.838,25.838],[-23.11,23.11]],"rows":[-44.48,-35.124,-26.158,-16.803,-7.447,1.519,10.875]},"E12":{"size":54.42,"bands":[[-10.542,10.218],[-13.781,13.781],[-18.64,18.64],[-22.851,22.851],[-23.823,23.823],[-23.823,23.823]],"rows":[-33.525,-26.398,-19.272,-11.822,-4.695,2.431,9.558]},"E13":{"size":67.79,"bands":[[-18.255,17.044],[-23.097,21.886],[-24.307,23.097],[-26.325,26.325],[-25.921,25.921],[-22.693,22.693]],"rows":[-39.358,-31.288,-22.814,-14.34,-6.27,1.8,10.274]},"E14":{"size":75.76,"bands":[[-22.597,22.597],[-22.146,22.146],[-18.989,19.44],[-27.106,27.106],[-27.106,27.106],[-23.048,23.048]],"rows":[-40.966,-32.397,-23.829,-14.81,-6.242,2.326,10.894]},"E15":{"size":65.49,"bands":[[-21.55,21.55],[-22.33,22.33],[-20.771,20.771],[-25.838,25.838],[-25.838,25.838],[-23.11,23.11]],"rows":[-38.633,-30.446,-22.26,-14.074,-5.888,2.299,10.485]},"E16":{"size":75.03,"bands":[[-8.986,21.491],[-24.617,24.617],[-25.063,25.063],[-27.296,27.296],[-27.743,27.743],[-22.83,22.83]],"rows":[-47.222,-37.396,-28.018,-18.192,-8.367,1.012,10.837]},"E17":{"size":60.38,"bands":[[-12.001,26.737],[-18.47,27.096],[-18.111,26.018],[-24.58,24.58],[-24.221,24.221],[-20.986,20.986]],"rows":[-33.431,-25.884,-18.336,-10.789,-3.601,3.947,11.494]},"E18":{"size":58.55,"bands":[[-18.623,18.623],[-21.062,21.062],[-23.85,23.85],[-25.244,25.244],[-24.547,24.547],[-22.805,22.805]],"rows":[-27.039,-20.417,-14.144,-7.522,-0.9,5.373,11.995]},"B01":{"size":92.04,"bands":[[-24.229,24.589],[-26.386,25.308],[-33.217,33.217],[-33.217,33.217],[-32.498,32.498],[-21.712,21.712]],"rows":[-52.654,-41.149,-29.644,-17.78,-6.275,5.23,16.735]},"B02":{"size":90.02,"bands":[[-13.511,15.972],[-29.335,28.983],[-30.389,30.389],[-32.499,32.499],[-32.851,32.851],[-25.115,25.115]],"rows":[-55.609,-43.653,-31.697,-19.39,-7.434,4.522,16.478]},"B03":{"size":81.92,"bands":[[-25.14,24.82],[-25.14,25.14],[-31.86,31.86],[-33.14,33.14],[-32.82,32.82],[-23.86,23.86]],"rows":[-50.155,-38.955,-28.075,-16.875,-5.675,5.205,16.405]},"B04":{"size":88.09,"bands":[[-15.985,21.146],[-24.587,24.587],[-31.469,31.469],[-33.19,32.846],[-33.19,33.19],[-25.275,25.275]],"rows":[-50.524,-39.513,-28.502,-17.49,-6.135,4.876,15.887]},"B05":{"size":87.15,"bands":[[-25.692,25.351],[-25.692,25.692],[-32.841,32.841],[-33.181,33.181],[-32.5,32.5],[-22.628,22.628]],"rows":[-49.591,-38.698,-27.463,-16.57,-5.676,5.558,16.452]},"B06":{"size":118.72,"bands":[[-30.18,30.18],[-31.107,30.644],[-33.89,33.89],[-33.426,33.426],[-32.035,32.035],[-30.18,30.18]],"rows":[-54.527,-41.542,-28.557,-16.036,-3.051,9.934,22.919]},"B07":{"size":91.02,"bands":[[-22.899,22.899],[-23.966,23.966],[-31.788,31.788],[-32.855,32.855],[-33.21,33.21],[-25.033,25.033]],"rows":[-53.793,-42.06,-30.327,-18.239,-6.505,5.228,16.961]},"B08":{"size":88.09,"bands":[[-27.34,27.684],[-27.684,27.684],[-31.813,31.813],[-33.19,33.19],[-32.846,32.846],[-24.243,24.243]],"rows":[-49.836,-38.825,-27.814,-16.802,-5.791,5.22,16.231]},"B09":{"size":87.15,"bands":[[-22.628,22.628],[-28.075,28.075],[-32.5,32.5],[-33.181,33.181],[-30.458,30.458],[-27.054,27.054]],"rows":[-46.881,-35.647,-24.413,-13.179,-1.945,9.289,20.524]},"B10":{"size":89.04,"bands":[[-27.282,27.282],[-27.282,27.282],[-32.847,32.847],[-33.194,33.194],[-31.803,31.803],[-21.021,21.021]],"rows":[-55.645,-43.471,-31.646,-19.82,-7.646,4.527,16.353]},"B11":{"size":87.15,"bands":[[-25.692,24.33],[-25.692,24.671],[-32.841,32.841],[-33.181,33.181],[-32.5,32.5],[-23.309,23.309]],"rows":[-46.868,-36.315,-25.761,-15.208,-4.655,5.899,16.452]},"B12":{"size":87.15,"bands":[[-23.99,23.309],[-25.692,26.373],[-31.82,31.82],[-33.181,33.181],[-32.16,32.16],[-24.33,24.33]],"rows":[-39.378,-30.187,-20.995,-11.804,-2.952,6.239,15.431]}};
for(const {bands,rows} of Object.values(NEW_BODY_PROFILES)){ZOMBIE_BANDS.push(bands);ZOMBIE_ROWS.push(rows);}
const newSpriteSize=id=>NEW_BODY_PROFILES[id]?.size??56;
function zombieBallOverlap(kind,x,y,r=BALL_R){
 const bands=ZOMBIE_BANDS[kind]??ZOMBIE_BANDS[0],rows=ZOMBIE_ROWS[kind]??ZOMBIE_ROWS[0];
 for(let i=0;i<bands.length;i++){
  const [l,h]=bands[i],dx=x-clamp(x,l,h),dy=y-clamp(y,rows[i],rows[i+1]);
  if(dx*dx+dy*dy<r*r)return true;
 }
 return false;
}
function clearZombieBall(z,b,dx,dy){
 const m=Math.hypot(dx,dy);
 const nx=m>.001?dx/m:(z.spin||1),ny=m>.001?dy/m:0;
 const x=b.x-z.x,y=b.y-z.y,r=BALL_R+2;
 if(!zombieBallOverlap(bodyKind(z),x,y,r))return;
 const bands=ZOMBIE_BANDS[bodyKind(z)]??ZOMBIE_BANDS[0],rows=ZOMBIE_ROWS[bodyKind(z)]??ZOMBIE_ROWS[0];
 let exit=0;
 // Walk out along the exit/rebound direction, not through the sprite's
 // center. All bands share this pad, including narrow feet and taller heads.
 for(let i=0;i<bands.length;i++){
  const [l,h]=bands[i],a=l-r,c=h+r,d=rows[i]-r,e=rows[i+1]+r;
  if(Math.abs(nx)<1e-6&&(x<a||x>c)||Math.abs(ny)<1e-6&&(y<d||y>e))continue;
  const tx=Math.abs(nx)<1e-6?[-Infinity,Infinity]:[(a-x)/nx,(c-x)/nx];
  const ty=Math.abs(ny)<1e-6?[-Infinity,Infinity]:[(d-y)/ny,(e-y)/ny];
  const t0=Math.max(0,Math.min(...tx),Math.min(...ty)),t1=Math.min(Math.max(...tx),Math.max(...ty));
  if(t1>=t0)exit=Math.max(exit,t1);
 }
 b.x=clamp(b.x+nx*(exit+.2),X0+BALL_R,X1-BALL_R);
 b.y=clamp(b.y+ny*(exit+.2),Y0+1,Y1-1);
}
function placeCarryBall(s,z,b){
 let side=b.carrySide??((b.x-z.x>3?1:b.x-z.x< -3?-1:z.spin)||1);
 // Keep touches on one foot; switch only when the touch would hit a sidewall.
 if(z.x+side*35<X0+BALL_R||z.x+side*35>X1-BALL_R)side=-side;
 b.carrySide=side;
 const bob=Math.sin(s.tick*.25)*2.1,forward=b.carryDir??sign(z.team);
 b.x=z.x;b.y=z.y;
 clearZombieBall(z,b,side,forward*(.32+bob*.022));
}
function sweptActor(q,b,px,py,keeper,radius=BALL_R){
 const sx=q.prevX??q.x,sy=keeper?q.y:q.prevY??q.y;
 const x=px-sx,y=py-sy,ux=b.x-q.x,uy=b.y-q.y;
 const flip=keeper&&q.team===1,anchor=flip?AWAY_ANCHOR:0,art=keeper?q.artScale:1;
 const bands=keeper?(KEEPER_BANDS[q.profile.id]??expansion?.get(q.profile.id)?.geometry.keeperBands??KEEPER_BANDS.ace):(ZOMBIE_BANDS[bodyKind(q)]??ZOMBIE_BANDS[0]);
 const yy=keeper?KEEPER_Y:(ZOMBIE_ROWS[bodyKind(q)]??ZOMBIE_ROWS[0]),k=keeper?q.profile.coverage:1;
 const max=keeper?56:modelId(q)?Math.max(...bands.flatMap(([l,r])=>[Math.abs(l),Math.abs(r)])):q.boss!=null?30:22;
 if(Math.min(x,ux)>max+radius||Math.max(x,ux)<-max-radius||
    Math.min(y,uy)>yy.at(-1)*art+anchor+radius||Math.max(y,uy)<yy[0]*art+anchor-radius)return null;
 let best=Infinity,box=null;
 for(let i=0;i<bands.length;i++){
  const [a,c]=bands[i];
  const l=Math.max(keeper?-q.guardLeft:-Infinity,(flip?-c:a)*k*art);
  const r=Math.min(keeper?q.guardRight:Infinity,(flip?-a:c)*k*art);
  const t=Math.max(Y0-q.y,yy[i]*art+anchor),d=Math.min(Y1-q.y,yy[i+1]*art+anchor);
  if(t>=d)continue;
  const hit=HeroPlay.sweepBox(x,y,ux,uy,l,t,r,d,radius);
  if(hit<best){best=hit;box={l,r,t,d};}
 }
 if(!box)return null;
 return {x:mix(px,b.x,best),y:mix(py,b.y,best),cx:mix(sx,q.x,best),cy:mix(sy,q.y,best),box};
}
function trackShot(s,team){
 const a=s.support[team];
 if(a.shot)a.misses++;
 a.shot=s.tick+150;
}
function loseShot(s,team){
 const a=s.support[team];if(a.shot){a.misses++;a.shot=0;}
}
function contestAt(s,team,p,hard=false){
 const a=s.support[team];
 if(s.tick-a.lastContest>=18){a.clashes++;a.lastContest=s.tick;}
 a.contest={x:p.x,y:p.y,tick:s.tick};
 if(hard&&s.tick-a.lastBlock>36){a.tackles++;a.lastBlock=s.tick;}
}
function contested(s,z,b){
 return s.z.some(q=>q.team!==z.team&&q.stun<.22&&Math.hypot(q.x-b.x,q.y-b.y)<69);
}
function hasSkill(s,team,skill){return (s.support[team].active[skill]||0)>s.tick;}
function teamBallCount(s,team){return (hasSkill(s,team,'dual')?2:1)*(hasSkill(s,team,'triple')?3:1);}
function multiCount(s){return Math.max(teamBallCount(s,0),teamBallCount(s,1));}
function receivePoint(k){return {x:k.x,y:k.y+(k.team?22:-31)};}
function fillExtraBalls(s,k){
 const target=multiCount(s),p=receivePoint(k),d=sign(k.team);
 const angles=[-.51,.53,-.32,.33,.17];
 while(s.balls.length<target){
  const j=s.balls.length-1,angle=angles[j],x=clamp(p.x+(j%2?10:-10),X0+BALL_R,X1-BALL_R);
  const b=ball(s,x,clamp(p.y+d*(34+(j>>1)*15),Y0+BALL_R,Y1-BALL_R),0,0,k.team);
  b.last=k.id;b.lock=.15;b.inv=.09;b.cleanKick=false;b.boost=.35;
  const special=shotEffects(s,k.team);
  if(special)b.special=special;
  setVelocity(b,Math.sin(angle),d*Math.cos(angle),(special?530:400)+j*12);
  s.balls.push(b);
 }
}
function stepSupport(s,team){
 const a=s.support[team],k=s.keep[team];
 if(a.shot&&s.tick>=a.shot)loseShot(s,team);
 if(a.item){
  const item=a.item,dir=-sign(team),p=receivePoint(k),from=(item.y-p.y)*dir;
  item.y+=dir*SUPPLY_SPEED*DT;
  const to=(item.y-p.y)*dir;
  if(from<=CATCH_DEPTH&&to>=-CATCH_DEPTH){
   const low=clamp((-CATCH_DEPTH-from)/(SUPPLY_SPEED*DT),0,1),high=clamp((CATCH_DEPTH-from)/(SUPPLY_SPEED*DT),0,1);
   const x1=mix(k.prevX,k.x,low),x2=mix(k.prevX,k.x,high);
   const left=Math.max(22,k.guardLeft*.72)+8,right=Math.max(22,k.guardRight*.72)+8;
   if(item.x>=Math.min(x1,x2)-left&&item.x<=Math.max(x1,x2)+right){
    const {skill,x,y}=item;a.active[skill]=s.tick+SKILL_SECONDS[skill]*60;a.item=null;
    emit(s,'superReady',{team,skill,x,y});
    if(skill==='dual'||skill==='triple')fillExtraBalls(s,k);
   }
  }
  if(a.item&&(item.y<Y0-12||item.y>Y1+12))a.item=null;
  return;
 }
 if(s.tick-a.lastGift<SUPPLY_COOLDOWN||!a.contest||s.tick-a.contest.tick>67)return;
 if(a.tackles<1&&a.misses<2&&a.clashes<2)return;
 const {x,y}=a.contest;
 if((y-receivePoint(k).y)*-sign(team)>-CATCH_DEPTH-10)return;
 const skill=SUPERS[(a.first+a.seq++)%SUPERS.length];
 a.item={skill,start:s.tick,x,y};
 a.lastGift=s.tick;a.contest=null;a.clashes=a.tackles=a.misses=0;
 emit(s,'superSupply',{team,skill,x,y});
}
function returnBend(k,b,offset){
 return clamp(offset*.93*k.profile.curve+k.vx*.00215+b.vx*.00032,-1.19,1.19);
}
function shotTarget(bend,offset){
 return CX+clamp(bend*.74+offset*.20,-1,1)*(G1-G0-2*BALL_R-12)*.5;
}
function shotEffects(s,team){
 const fire=hasSkill(s,team,'fire'),pierce=hasSkill(s,team,'pierce'),power=hasSkill(s,team,'power');
 if(!fire&&!pierce&&!power)return null;
 return {skill:pierce?'pierce':power?'power':'fire',fire,pierce,power,seconds:1.10,team,hits:(pierce?3:0)+(fire?1:0),hitIds:0};
}
function specialReturn(s,k,b,bend,offset,pace){
 // Assign a fresh payload from the returning keeper, not the arriving shot.
 // Multiple timers may stack within that side only; an unbuffed return clears it.
 b.special=shotEffects(s,k.team);
 if(!b.special)return false;
 const {fire,pierce,power}=b.special;
 const target=shotTarget(bend,offset);
 const dy=base(1-k.team)-b.y,dx=target-b.x;
 const speed=clamp(pace+Math.max(fire?340:0,pierce?272:0,power?308:0)+(fire&&power?16:0),645,930);
 setVelocity(b,dx,dy,speed*(k.team===1&&s.cpuRival?s.difficulty.keeper.shot:1));
 b.boost=1.10;
 return true;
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
 const bend=returnBend(k,b,offset);
 const face=Math.abs(b.vy)/Math.max(85,incoming),clean=1-Math.abs(offset);
 const along=k.vx*bend/Math.hypot(bend,dy);
 const drive=Math.abs(k.vx)*(.19+.12*clean)+clamp(along,-115,235)*.34;
 const pace=clamp((329+incoming*.19+42*face+22*clean+drive)*k.profile.force,330,630);
 const contact={team:k.team,x:hit.x,y:hit.y,ballId:b.id};
 const front=k.y+(dy<0?hit.box.t:hit.box.d);
 b.pass=null;b.links=0;b.y=front+dy*(BALL_R+1);b.x=clamp(hit.x,X0+BALL_R,X1-BALL_R);
 b.owner=null;b.team=k.team;b.touchTeam=k.team;b.playTeam=k.team;b.cleanKick=true;b.directPlayerShot=k.team===0;b.powerBlock=null;b.last=k.id;b.lock=.13;b.inv=.075;b.loose=0;b.boost=clamp((pace-390)/370,.18,.54);
 loseShot(s,1-k.team);
 const special=specialReturn(s,k,b,bend,offset,pace);
 if(!special)setVelocity(b,bend,dy,pace*(k.team===1&&s.cpuRival?s.difficulty.keeper.shot:1));
 if(special||Math.abs(bend)<.82)trackShot(s,k.team);
 k.hit=k.hitSpan=special?.27:.18;s.stats.returns[k.team]++;s.stats.lastTeam=k.team;
 if(special){
  const {skill,fire,pierce,power}=b.special;
  emit(s,'superShot',{...contact,skill,stacked:Number(fire)+Number(pierce)+Number(power)>1});
 }
 else emit(s,'return',contact);
 return true;
}
function volleyPrep(s){
 if(s.phase!=='play'){s.volley=null;return;}
 if(s.volley){
  const v=s.volley,z=s.z.find(e=>e.id===v.z),b=s.balls.find(e=>e.id===v.b);
  if(!z||z.stun>.14||!b||b.special||b.owner!==null||b.pass||s.tick>v.end)s.volley=null;
  return;
 }
 if(s.tick%4||s.tick*DT<s.volleyAt)return;
 for(const z of s.z){
  if(z.role!==2||z.stun>0||z.cheer||z.scold)continue;
  const tune=s.difficulty.zombie[z.team];
  for(const b of s.balls){
   if(b.special||b.pass||b.owner!==null||Math.abs(b.vy)<110||Math.abs(b.y-CY)>185)continue;
   const dx=b.x+b.vx*.224-z.x,dy=b.y+b.vy*.224-z.y,d=Math.hypot(dx,dy);
   if(d<29||d>88||d>dist(z,b)+22||rng(s)>clubFor(z.kind).volley*tune.volley)continue;
   s.volley={z:z.id,b:b.id,prep:s.tick+9+Math.round((1-tune.read)*9),end:s.tick+26,dir:Math.sign(b.vy)};
   s.volleyAt=s.tick*DT+(s.overtime?3.5:clubFor(z.kind).volleyInterval)+rng(s)*(s.overtime?2.5:5);
   emit(s,'volleyReady',z);return;
  }
 }
}
function openGoalX(s,team){
 const keeper=s.keep[1-team],corner=keeper.x<CX?G1-BALL_R-10:G0+BALL_R+10;
 // Same aperture and physical return; read the keeper, not their input.
 const read=s.difficulty.zombie[team].read,loose=(s.overtime?8:26)/read;
 return clamp(mix(CX,corner,read)+(rng(s)-.5)*loose,G0+BALL_R+5,G1-BALL_R-5);
}
function volleyStep(s,z){
 const v=s.volley;if(v?.z!==z.id)return false;
 const b=s.balls.find(e=>e.id===v.b);if(!b)return true;
 if(s.tick<v.prep)return true;
 const dx=b.x+b.vx*.065-z.x,dy=b.y+b.vy*.065-z.y,d=Math.hypot(dx,dy)||1;
 const move=Math.min(d,552*s.difficulty.zombie[z.team].pace*DT);z.x=clamp(z.x+dx/d*move,X0+z.r,X1-z.r);z.y=clamp(z.y+dy/d*move,Y0+58,Y1-58);
 if(dist(z,b)>z.r+BALL_R+4)return true;
 const at={team:z.team,x:b.x,y:b.y},target=openGoalX(s,z.team),vy=sign(z.team);
 const steep=1;
 const vx=clamp((target-z.x)/Math.max(90,Math.abs(base(1-z.team)-z.y))+(rng(s)-.5)*.07,-1.45,1.45);
 setVelocity(b,vx,vy*steep,(517+rng(s)*54)*clubFor(z.kind).shot*s.difficulty.zombie[z.team].shot);
 b.x=clamp(b.x+Math.sign(b.vx)*2,X0+BALL_R,X1-BALL_R);
 b.y=z.y+vy*(z.r+BALL_R+2);clearZombieBall(z,b,b.vx,b.vy);b.last=z.id;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.powerBlock=null;b.cleanKick=true;b.directPlayerShot=false;b.pass=null;b.lock=.24;b.inv=.14;b.boost=.28;
 if(modelId(z))z.signature={start:s.tick-11,style:modelStyle(z),variant:'attack'};
 z.stun=.10;z.fall=.16;s.volley=null;s.stats.volleys++;trackShot(s,z.team);emit(s,'volley',at);return true;
}
// In open play exactly one defender closes down. The other backs stay
// goal-side. With possession, one wide midfielder gets into a passing lane.
function teamShape(s){
 const b=s.balls.find(p=>p.owner!==null)??s.balls[0];
 if(s.phase!=='play'||!b){s.shape=null;return;}
 if(s.tick%(7+Math.round((1-s.difficulty.zombie[1].read)*8))&&s.shape&&s.shape.ball===b&&s.shape.owner===b.owner&&s.shape.receiver===b.pass?.to&&s.shape.playTeam===b.playTeam)return;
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
   const cost=Math.hypot(z.x-bx,z.y-by)/clubFor(z.kind).press+Math.max(0,depth-330)*.22
      +(z.role===0?37:0)+(possession===null&&z.team===attack?34:0)-(s.shape?.press===z.id?22:0);
   if(cost<best){best=cost;press=z.id;}
  }
  if(z.team===attack&&z.role===1){
   const cost=Math.abs(z.hx-outletX)*.7+Math.abs(z.y-(by+sign(z.team)*82))+(z.role===2?34:0);
   if(cost<help){help=cost;support=z.id;}
  }
 }
 s.shape={ball:b,bx,by,owner:b.owner,receiver:b.pass?.to,carrier,target,possession,playTeam:b.playTeam,attack,press,support,outletX};
}
function teamTackle(s,z,b){
 if(!b||s.tick<s.tackleAt[z.team]||z.stun||b.carry>.62||s.balls.some(p=>p.owner===z.id))return false;
 const owner=s.z.find(e=>e.id===b.owner);
 if(!owner||owner.team===z.team||dist(z,owner)>z.r+owner.r+3)return false;
 const club=clubFor(z.kind),tune=s.difficulty.zombie[z.team];s.tackleAt[z.team]=s.tick+Math.round(club.tackle*tune.tackle);
 const dx=owner.x-z.x,dy=owner.y-z.y,d=Math.hypot(dx,dy)||1;
 // A reckless lunge opens space instead of starting a stoppage.
 if(rng(s)<mix(.41,.19,tune.read)){z.stun=.43;z.fall=.57;s.stats.whiff++;emit(s,'whiff',z);return false;}
 owner.kx=dx/d*club.tacklePower;owner.ky=dy/d*club.tacklePower;owner.stun=.45;owner.fall=.63;
 b.owner=z.id;b.last=z.id;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.powerBlock=null;b.cleanKick=true;b.directPlayerShot=false;b.carry=.54+rng(s)*.22;b.carryDir=sign(z.team);b.links=0;b.carrySide=null;placeCarryBall(s,z,b);
 s.stats.tackles[z.team]++;contestAt(s,z.team,{x:(z.x+owner.x)*.5,y:(z.y+owner.y)*.5},true);loseShot(s,1-z.team);emit(s,'tackle',z);return true;
}
function outlet(s,z,b){
 const club=clubFor(z.kind);let best=null,rank=-Infinity;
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
  const value=up*club.passUp+Math.abs(dx)*club.passWidth-d*club.shortPass+(p.role===2?30:0);
  if(value>rank){rank=value;best=p;}
 }
 return best;
}
function releaseCarry(s,z,b){
 b.owner=null;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.powerBlock=null;b.cleanKick=true;b.directPlayerShot=false;b.last=z.id;b.inv=.075;b.lock=.24;
 const club=clubFor(z.kind),tune=s.difficulty.zombie[z.team],ready=z.stun===0,p=ready&&(b.links||0)<club.links?outlet(s,z,b):null;
 if(p&&(z.role!==2||(z.y-CY)*sign(z.team)<12)&&rng(s)<club.passBias*tune.pass*(s.overtime?.66:1)){
  const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy)||1,pace=club.passPace;
  b.x=z.x+dx/d*(z.r+BALL_R+1);b.y=z.y+dy/d*(z.r+BALL_R+1);
  setVelocity(b,dx,dy,pace);clearZombieBall(z,b,dx,dy);
  b.links=(b.links||0)+1;b.pass={to:p.id,end:s.tick+Math.ceil(d/pace*60)+17};
  s.stats.passes[z.team]++;emit(s,'teamPass',z);return;
 }
 b.pass=null;
 if(modelId(z))z.signature={start:s.tick-10,style:modelStyle(z),variant:'attack'};
 const sloppy=!ready||rng(s)<mix(.24,.11,tune.read),dy=sign(z.team)*(sloppy?-1:1);
 const goalX=openGoalX(s,z.team);
 b.x=z.x;b.y=z.y+dy*(z.r+BALL_R+1);
 setVelocity(b,sloppy?(rng(s)-.5)*1.65:(goalX-z.x)/(Math.abs(base(1-z.team)-z.y)||1),dy,sloppy?276:(z.role===2?455:387)*club.shot*tune.shot);
 clearZombieBall(z,b,b.vx,b.vy);
 if(sloppy&&ready){z.stun=.42;z.fall=.6;s.stats.whiff++}else if(!sloppy){s.stats.shots[z.team]++;trackShot(s,z.team);}
 emit(s,sloppy?'whiff':'shot',z);
}
// Distances are measured from the goal being attacked or protected.
// Lock the ball and the first movement so the keeper can read the run.
function boxRun(s,z,shape,club,tune){
 const attack=z.role===2,dir=sign(attack?z.team:1-z.team),line=dir<0?Y0:Y1;
 const gap=(line-z.y)*dir;
 let run=z.run,b;
 if(run){
  b=s.balls.find(p=>p.id===run.ball);
  if(!b||b.goalMouth!=null||s.tick>=run.end||(line-b.y)*dir>404||
     (b.owner!==null&&b.playTeam!==(attack?z.team:1-z.team))){
   z.run=null;return;
  }
 }else{
  if(s.tick<120||s.tick<(z.nextRun||0)||gap>315||(s.tick+z.id)%6)return;
  if(!attack&&(s.tick<(s.coverUntil?.[z.team]||0)||shape.press===z.id))return;
  let best=Infinity;
  for(const p of s.balls){
   const depth=(line-p.y)*dir;
   if(depth<60||depth>(attack?350:260)||p.goalMouth!=null||p.pass?.to===z.id)continue;
   const rebound=attack&&p.last===1-z.team&&p.vy*dir<0&&depth<205;
   if(!rebound&&(p.owner!==null?p.playTeam!==(attack?z.team:1-z.team):p.vy*dir<60))continue;
   const cost=dist(z,p)+depth*.32-(rebound?100:0);
   if(cost<best){best=cost;b=p;}
  }
  if(!b)return;
  const keeper=s.keep[attack?1-z.team:z.team],side=b.x<CX?-1:1;
  const weak=keeper.x<CX-12?1:keeper.x>CX+12?-1:-side;
  const wide=Math.abs(b.x-CX)>87;
  let choices;
  if(!attack)choices=['block','cover'];
  else if(b.vy*dir<0&&b.last===1-z.team)choices=['rebound'];
  else if(b.directPlayerShot)choices=['decoy','far'];
  else if(wide)choices=['near','far','cutback'];
  else choices=['feint','decoy','cutback',club.press>1?'near':'far'];
  if(choices.length>1)choices=choices.filter(k=>k!==z.lastRun);
  const style=modelId(z)&&modelStyle(z),wanted={hop:'rebound',zigzag:'feint',charge:'near',cover:'cover',rhythm:'decoy',sweep:'cutback',waddle:'block',feint:'far'}[style];
  if(wanted&&choices.includes(wanted)&&choices.length>1)choices.push(wanted,wanted);
  const kind=choices[Math.floor(rng(s)*choices.length)];
  const prep=kind==='rebound'?5:Math.round(15-6*tune.read);
  const duration=kind==='rebound'?36:attack?71:45;
  run=z.run={kind,ball:b.id,start:s.tick,end:s.tick+duration,prep,side,weak,x:z.x,gap};
  z.lastRun=kind;
  z.nextRun=run.end+Math.round((attack?108:162)+(1-tune.read)*80+rng(s)*78);
  if(!attack){s.coverUntil??=[0,0];s.coverUntil[z.team]=z.nextRun;}
 }
 const age=s.tick-run.start,wind=age<run.prep,side=run.side;
 const depth=(line-b.y)*dir,lead=wallX(b.x+b.vx*.15);
 let x=run.x,d=run.gap,speed=0;
 switch(run.kind){
  case 'near': x=CX+side*74;d=101;speed=290;break;
  case 'far': x=CX-side*76;d=120;speed=276;break;
  case 'decoy': x=CX+(age<30?side*42:-side*133);d=age<30?149:107;speed=278;break;
  case 'feint': x=age<27?run.x-run.weak*54:CX+run.weak*77;d=age<27?run.gap+15:108;speed=311;break;
  case 'cutback': x=age<34?CX+side*87:lead;d=age<34?110:192;speed=283;break;
  case 'rebound': x=lead;d=clamp(depth-b.vy*dir*.13,108,257);speed=318;break;
  case 'block': x=lead;d=clamp(depth-34,109,215);speed=247;break;
  case 'cover': x=CX+run.weak*71;d=101;speed=224;break;
 }
 if(attack&&b.directPlayerShot&&b.vy*dir>0&&depth>gap){
  // Leave the player's shooting lane open.
  const lane=wallX(b.x+b.vx*(depth-gap)/(b.vy*dir));
  if(Math.abs(x-lane)<52)x=lane+(z.x<lane?-60:60);
 }
 if(wind){x=run.x;d=run.gap;speed=0;}
 return {x,depth:attack?Y1-Y0-d:d,speed};
}
function celebrate(s,z,own){
 // One celebration per side, independent of how many balls remain in play.
 for(const p of s.z)if(p.team===z.team){p.cheer=null;p.scold=null;}
 z.cheer={start:s.tick,own,end:s.tick+(own?157:98)};z.run=null;
 if(!own)return;
 const mates=s.z.filter(p=>p.team===z.team&&p!==z&&!s.balls.some(b=>b.owner===p.id))
  .sort((a,b)=>dist(a,z)-dist(b,z)).slice(0,2);
 mates.forEach((p,i)=>{p.run=null;p.scold={target:z.id,side:i?1:-1,start:s.tick};});
}
function celebrationMove(s,z){
 if(z.cheer){
  if(s.tick>=z.cheer.end)z.cheer=null;
  else return true;
 }
 if(!z.scold)return false;
 const {target,side,start}=z.scold,age=s.tick-start;
 const q=s.z.find(p=>p.id===target);
 if(!q?.cheer||age>=147){z.scold=null;return false;}
 if(age<16)return false;
 const offset=q.x<X0+65||q.x>X1-65;
 const tx=clamp(q.x+(offset?(q.x<CX?1:-1)*39:side*46),X0+22,X1-22);
 const ty=clamp(q.y+(offset?side*34:5),Y0+65,Y1-65);
 const dx=tx-z.x,dy=ty-z.y,d=Math.hypot(dx,dy)||1;
 const f=Math.min(1,DT*390/d);
 z.tx=tx;z.ty=ty;z.vx=dx*f/DT;z.vy=dy*f/DT;z.x+=dx*f;z.y+=dy*f;
 // Alternating comic swats only at close range, never gameplay damage.
 if(age>=60&&(age-60)%22===(side===1?11:0)&&dist(q,z)<78){
  const dir=Math.sign(q.x-z.x)||-side;
  z.swat={tick:s.tick,dir};q.bonk={tick:s.tick,dir};
  emit(s,'bonk',{team:q.team,x:q.x-dir*12,y:q.y-33});
 }
 return true;
}
// A golden goal has already ended the match. Advance only the actors in
// the gag; the score, clock, ball positions and keeper inputs stay frozen.
function finishCelebration(s){
 if(s.phase!=='end')return;
 s.tick++;
 for(const z of s.z)if(z.cheer||z.scold)celebrationMove(s,z);
}
function stepZombies(s){
 volleyPrep(s);teamShape(s);const loose=s.shape?.ball??s.balls[0];
 for(const z of s.z){
  z.stun=Math.max(0,z.stun-DT);z.fall=Math.max(0,z.fall-DT);
  z.prevX=z.x;z.prevY=z.y;z.vx=z.vy=0;
  const carrier=s.balls.find(b=>b.owner===z.id);
  if(z.cheer&&s.tick>=z.cheer.end)z.cheer=null;
  if(z.scold&&s.tick-z.scold.start>=147)z.scold=null;
  if(carrier||z.stun>0||Math.abs(z.kx)+Math.abs(z.ky)>8||s.volley?.z===z.id||s.shape?.target===z)z.run=null;
  if(carrier&&z.stun===0){
   const mark=s.z.find(q=>q.id===s.shape?.press);
   const dx=mark&&dist(z,mark)<78?(z.x<mark.x?-1:1)*55:34*Math.sin(s.tick*.053+z.phase);
   z.x=clamp(z.x+dx*DT,X0+19,X1-19);
   // A back arriving at midfield distributes the ball instead of abandoning the half.
   if(z.role===0&&carrier.carryDir===sign(z.team)){
    const remaining=(CY-z.y)*sign(z.team);
    if(remaining>=26&&remaining-101*clubFor(z.kind).pace*DT<26)carrier.carry=0;
   }
   z.y=clamp(z.y+carrier.carryDir*101*clubFor(z.kind).pace*DT,Y0+82,Y1-82);continue;
  }
  if(z.stun>0||Math.abs(z.kx)+Math.abs(z.ky)>8){
   const nx=z.x+z.kx*DT,ny=z.y+z.ky*DT;
   z.x=clamp(nx,X0+17,X1-17);z.y=clamp(ny,Y0+21,Y1-21);
   z.kx*=nx===z.x?.914:-.44;z.ky*=ny===z.y?.914:-.44;
   continue;
  }
  if(celebrationMove(s,z)){z.run=null;continue;}
  if(volleyStep(s,z))continue;
  const t=s.tick*DT,shape=s.shape,press=shape?.press===z.id,assist=shape?.support===z.id,receive=shape?.target?.id===z.id;
  const club=clubFor(z.kind),tune=s.difficulty.zombie[z.team],forward=sign(z.team),goal=base(z.team),home=(z.hy-goal)*forward;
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
    pace=(shape.carrier?222:159)*clubFor(z.kind).press*tune.press;
   }else if(assist){
    tx=CX+(shape.outletX-CX)*club.lanes;depth=ballDepth+club.support*tune.read;pace=167;
   }else if(ally&&z.role===2){
    tx=CX+(shape.bx<CX?64:-64);depth=Math.max(377+club.hold[2],ballDepth+124+club.hold[2]);pace=163;
   }
  }
  const activeId=modelId(z),style=activeId&&modelStyle(z);
  const run=shape&&!receive&&z.role!==1&&boxRun(s,z,shape,club,tune);
  if(activeId&&shape&&!receive&&!run&&!press&&dist(z,loose)<135){
   if(s.tick>180&&(s.tick+z.id*23)%173===0)z.signature={start:s.tick,style,variant:z.boss>=4&&((s.tick+z.id)&1)?'special_b':'attack'};
   const age=s.tick-(z.signature?.start??-999);
   if(age>=0&&age<30){
    const u=age/30,pulse=Math.sin(Math.PI*u),flank=z.spin||1;
    if(style==='zigzag'||style==='sweep')tx+=Math.sin(u*Math.PI*2)*14*flank;
    if(style==='charge')pace*=age<9?.65:1+.16*pulse;
    if(style==='cover'||style==='waddle')depth-=14*pulse;
    if(style==='rhythm'||style==='feint')tx+=flank*(age<12?-12:12)*pulse;
    if(style==='hop')pace*=1+.08*pulse;
   }
  }
  if(run){tx=run.x;depth=run.depth;pace=run.speed;}
  const lo=z.role===0?94:z.role===1?156:247;
  const hi=z.role===0?263:z.role===1?479:run?550:544;
  z.tx=clamp(tx,X0+21,X1-21);z.ty=goal+forward*clamp(depth,lo,hi);
  const dx=z.tx-z.x,dy=z.ty-z.y,d=Math.hypot(dx,dy)||1,f=Math.min(1,pace*clubFor(z.kind).pace*tune.pace*DT/d);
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
// A compact zombie torso sweeps against the visible keeper body, not
// against the ball. Keepers retain their position and steering at both ends.
function keeperBodyContacts(s){
 for(const z of s.z){
  if((z.y>Y0+115&&z.y<Y1-155)&&(z.prevY>Y0+115&&z.prevY<Y1-155))continue;
  const k=s.keep[z.y<CY?1:0],forward=sign(k.team);
  const radius=z.r*.78,torso=13;
  const hit=sweptActor(k,{x:z.x,y:z.y-torso},z.prevX,z.prevY-torso,true,radius);
  if(!hit)continue;
  const side=Math.sign(hit.x-hit.cx)||Math.sign(k.vx)||z.spin;
  const anchor=k.team?AWAY_ANCHOR:0;
  const front=k.y+anchor+(k.team?0:KEEPER_Y[0]*k.artScale);
  const outY=front+forward*(radius+1)+torso;
  const outX=k.x+side*((side>0?k.guardRight:k.guardLeft)+radius+1);
  // Resolve at the nearer free edge, with a fieldward exit by the boards.
  if(outX>=X0+z.r&&outX<=X1-z.r&&Math.abs(outX-z.x)<Math.abs(outY-z.y))z.x=outX;
  else z.y=forward>0?Math.max(z.y,outY):Math.min(z.y,outY);
  if((z.bodyUntil??0)>s.tick)continue;
  z.bodyUntil=s.tick+19;
  // Brief, readable rebound (~40–60 court units), then resume formation.
  const strafe=clamp(Math.abs(k.vx)*.38,0,112);
  z.kx=side*(156+strafe);z.ky=forward*244;
  z.fall=Math.max(z.fall,.48);z.stun=Math.max(z.stun,.31);z.spin=side;
  if(s.volley?.z===z.id)s.volley=null;
  const b=s.balls.find(p=>p.owner===z.id);
  if(b){
   b.owner=null;b.carry=0;b.pass=null;b.special=null;b.links=0;
   b.x=clamp(z.x+side*7,X0+BALL_R,X1-BALL_R);
   b.y=clamp(z.y+forward*21,Y0+BALL_R,Y1-BALL_R);
   setVelocity(b,side*.48,forward,270);clearZombieBall(z,b,b.vx,b.vy);
   b.team=b.touchTeam=b.playTeam=-1;b.cleanKick=false;b.directPlayerShot=false;b.last=z.id;b.lock=.22;b.inv=.08;b.loose=0;b.boost=0;
  }
  s.stats.bodyBumps[k.team]++;
  emit(s,'bodyBump',{team:k.team,x:hit.x,y:hit.y});
 }
}
function powerPush(s,b,z,cross){
 const speed=Math.hypot(b.vx,b.vy)||1,ux=b.vx/speed,uy=b.vy/speed;
 const skill=b.special,x=cross.x,y=cross.y;
 let count=0;
 for(const q of s.z){
  const ahead=(q.x-x)*ux+(q.y-y)*uy;
  if(q!==z&&(Math.hypot(q.x-cross.cx,q.y-cross.cy)>83||ahead< -12||q.stun>.21))continue;
  const side=(q.x-x)*(-uy)+(q.y-y)*ux,flank=Math.sign(side)||q.spin;
  const force=q===z?405:240;
  q.kx=ux*force*.45-uy*flank*force;q.ky=uy*force*.45+ux*flank*force;
  q.spin=flank;q.stun=.50;q.fall=.60;count++;
 }
 // Resolve at the front of the sprite. Unlike the piercing shot, the power
 // shot collides, sheds energy and nudges sideways while zombies clear the lane.
 const side=Math.sign((cross.cx-x)*(-uy)+(cross.cy-y)*ux)||z.spin;
 b.x=clamp(x-ux*2,X0+BALL_R,X1-BALL_R);b.y=clamp(y-uy*2,Y0+1,Y1-1);
 const push=.10+Math.min(2,count-1)*.028;
 clearZombieBall(z,b,-ux,-uy);
 setVelocity(b,ux+uy*side*push,uy-ux*side*push,speed*Math.max(.62,.82-.045*(count-1)));
 b.last=z.id;b.powerBlock=z.id;b.lock=.16;b.inv=.028;
 skill.seconds-=.12;
 if(Math.hypot(b.vx,b.vy)<470||skill.seconds<=0)b.special=null;
 s.stats.bumps+=count;emit(s,'superBreak',{team:skill.team,x,y,skill:'power'});
}
function zombieContact(s,b,px,py){
 if(b.inv>0)return;
 for(const z of s.z){
  if(z.stun>.19||b.last===z.id&&b.lock>0||s.volley?.z===z.id&&s.volley?.b===b.id)continue;
  if(b.special&&(b.special.hitIds&(1<<z.id)))continue;
  const cross=sweptActor(z,b,px,py,false);
  if(!cross)continue;
  // A zombie touch cancels the clean player shot even if a skill pierces it.
  b.directPlayerShot=false;
  const incoming=b.playTeam===1-z.team&&b.vy*sign(z.team)< -155&&!b.pass&&(z.y-CY)*sign(z.team)<0;
  if(contested(s,z,b))contestAt(s,z.team,cross,incoming);
  if(b.special?.skill==='power'&&!b.special.pierce&&!b.special.hits){powerPush(s,b,z,cross);return;}
  if(b.special?.hits>0){
   const p=b.special,speed=Math.hypot(b.vx,b.vy)||1;
   p.hits--;p.hitIds|=1<<z.id;
   const ux=b.vx/speed,uy=b.vy/speed;
   z.kx=ux*304;z.ky=uy*304;z.stun=.46;z.fall=.54;
   if(p.power)for(const q of s.z){
    if(q===z||q.stun>.22||dist(q,z)>68)continue;
    const flank=Math.sign((q.x-z.x)*(-uy)+(q.y-z.y)*ux)||q.spin;
    q.kx=ux*100-uy*flank*245;q.ky=uy*100+ux*flank*245;q.stun=.46;q.fall=.54;
   }
   s.stats.bumps++;emit(s,'superBreak',{team:p.team,x:cross.x,y:cross.y,skill:p.skill});
   continue;
  }
  if(b.playTeam===1-z.team)loseShot(s,b.playTeam);
  // Only a timed touch on a loose, uncharged rebound can trigger a second shot.
  if(z.run?.kind==='rebound'&&z.run.ball===b.id&&s.tick>=z.run.start+z.run.prep&&
     !b.special&&!b.pass&&b.last===1-z.team&&b.vy*sign(z.team)<0&&Math.hypot(b.vx,b.vy)<545){
   const dir=sign(z.team),target=openGoalX(s,z.team);
   b.x=cross.x;b.y=cross.y;clearZombieBall(z,b,0,dir);
   setVelocity(b,target-b.x,base(1-z.team)-b.y,398*s.difficulty.zombie[z.team].shot);
   b.team=b.touchTeam=b.playTeam=z.team;b.powerBlock=null;b.cleanKick=true;b.last=z.id;b.lock=.21;b.inv=.07;b.links=0;
   z.run=null;z.stun=.22;z.fall=.16;s.stats.volleys++;trackShot(s,z.team);
   emit(s,'volley',{team:z.team,x:cross.x,y:cross.y,ballId:b.id});return;
  }
  const {box,cx,cy}=cross,rx=cross.x-cx,ry=cross.y-cy;
  const dx=rx-clamp(rx,box.l,box.r),dy=ry-clamp(ry,box.t,box.d),d=Math.hypot(dx,dy);
  const speed=Math.hypot(b.vx,b.vy);
  const receiving=b.pass&&b.pass.to===z.id&&b.pass.end>=s.tick;
  const intercept=b.pass&&!receiving&&z.team!==b.touchTeam&&speed<354;
  const settling=!b.pass&&s.tick>=s.claimAt*60&&speed<473&&
    ((s.shape?.press===z.id&&rng(s)<.76)||rng(s)<.34);
  if(!z.cheer&&!z.scold&&(receiving||intercept||settling)&&b.owner===null&&!s.balls.some(p=>p.owner===z.id)){
   if(receiving){s.stats.receives[z.team]++;emit(s,'receive',z);}
   else{s.claimAt=s.tick*DT+2.7+rng(s)*2.1;s.stats.dribble++;b.links=0;emit(s,intercept?'intercept':'dribble',z);}
   b.pass=null;b.special=null;b.owner=z.id;b.team=z.team;b.touchTeam=z.team;b.playTeam=z.team;b.powerBlock=null;b.cleanKick=true;b.carryDir=sign(z.team);
   b.carry=receiving?.32+rng(s)*.22:.61+rng(s)*.36;b.last=z.id;b.vx=b.vy=0;b.carrySide=null;placeCarryBall(s,z,b);return;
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
  clearZombieBall(z,b,nx,ny);
  setVelocity(b,vx,Math.abs(vy)<.16?(rng(s)<.5?-.26:.26):vy,v);
  b.special=null;b.inv=.045;return;
 }
}
function goal(s,b,team){
 for(const z of s.z)if(z.run?.ball===b.id)z.run=null;
 const own=b.cleanKick===true&&b.playTeam===1-team;if(own)s.stats.own++;
 Object.assign(s.support[team],{misses:0,shot:0});
 loseShot(s,1-team);
 const direct=team===0&&!own&&b.directPlayerShot===true;
 // Skill penetrations don't change the shooter. A physical deflection can
 // credit a teammate, but never turn an incidental block into an own goal.
 const scorer=s.z.find(z=>!(b.cleanKick&&b.powerBlock===z.id)&&z.id===b.last&&z.team===(own?1-team:team)&&(!b.cleanKick||b.playTeam===z.team));
 if(scorer)celebrate(s,scorer,own);
 s.score[team]++;emit(s,own?'own':'goal',{team,x:b.x,y:b.y,ballId:b.id,direct,scorer:scorer?.id});
 if(s.overtime){s.phase='end';emit(s,'end');return;}
 const at=s.balls.indexOf(b);
 if(at===0)recycleAfterGoal(s,1-team);
 else if(at>0){
  const flank=b.id%2?1:-1;
  const restart=ball(s,CX+flank*(27+at*8),CY,0,0);
  setVelocity(restart,flank,sign(1-team)*.37,270);
  restart.inv=.14;s.balls[at]=restart;
 }
}
function stepBall(s,b){
 b.inv=Math.max(0,b.inv-DT);b.lock=Math.max(0,b.lock-DT);
 if(b.owner!==null){
  const z=s.z.find(p=>p.id===b.owner);
  if(z){
   placeCarryBall(s,z,b);b.carry-=DT;
   if(b.carry>0&&z.stun===0){for(const k of s.keep)if(keeperReturn(s,k,b))return;return;}
   releaseCarry(s,z,b);return;
  }
  b.owner=null;
 }
 if(b.pass&&b.pass.end<s.tick)b.pass=null;
 const px=b.x,py=b.y;
 if(b.special){
  b.special.seconds-=DT;
  if(b.special.seconds<=0)b.special=null;
 }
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
   b.y=top?Y0+BALL_R:Y1-BALL_R;b.vy*=-1;b.special=null;s.stats.banks++;
   emit(s,'wall',{team:b.team,x:b.x,y:top?Y0:Y1});
  }
 }
 zombieContact(s,b,px,py);
 if(Math.abs(b.vy)<65){b.loose+=DT;if(b.loose>.74){b.directPlayerShot=false;b.vy=(b.y<CY?1:-1)*171;b.loose=0;}}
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
 const cap=multiCount(s);
 if(s.balls.length>cap){
  for(const b of s.balls.splice(cap)){
   // View-only exit event. The ball stops scoring and colliding on this tick.
   emit(s,'ballRetire',{ballId:b.id,x:b.x,y:b.y,vx:b.vx,vy:b.vy,owner:b.owner,special:b.special});
  }
 }
 for(const a of s.support)for(const skill of Object.keys(a.active))if(a.active[skill]<=s.tick)delete a.active[skill];
 s.cpuRival=commands[1]==null;
 moveKeeper(s,s.keep[0],commands[0]||{});
 moveKeeper(s,s.keep[1],commands[1]??keeperAI(s),s.cpuRival?s.difficulty.keeper.speed:1);
 stepZombies(s);
 keeperBodyContacts(s);
 const pairStarts=BallPairs?.capture(s.balls,DT);
 // Snapshot the balls that began this tick: no double movement of a
 // replacement, and the first completed golden goal is the final result.
 for(const b of s.balls.slice()){
  if(s.phase==='end')break;
  stepBall(s,b);
 }
 if(s.phase==='play'&&pairStarts&&s.balls.length>1){
  BallPairs.resolve(s.balls,pairStarts,DT,()=>BALL_R,{left:X0,right:X1,top:Y0,bottom:Y1},(a,b,p)=>{
   // A neutral ricochet changes direction, never the owning skill or scoring team.
   for(const q of [a,b]){q.pass=null;q.links=0;q.cleanKick=false;q.directPlayerShot=false;}
   emit(s,'ballPair',{x:p.x,y:p.y});
  });
 }
 if(s.phase==='play')for(const team of [0,1])stepSupport(s,team);
 return s;
}
return {W,H,X0,X1,Y0,Y1,CX,CY,G0,G1,DT,BALL_R,MAX_BALLS,COUNT,KICKOFF_HOLD,MATCH_SECONDS,SUPPLY_SPEED,CATCH_DEPTH,SKILL_SECONDS,SUPERS,receivePoint,KEEPER_HEIGHT,AWAY_ANCHOR,CLUBS,EXTRA_CLUBS,clubFor,kitsDistinct,bossId,modelId,newSpriteSize,pickClubs,pickBosses,bodyKind,difficultyForStreak,zombieBallOverlap,make,tick,finishCelebration};
});
