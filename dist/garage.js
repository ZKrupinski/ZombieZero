'use strict';
window.ZZGarage = (() => {
 const parts = [
  {id:'grip',slot:0,name:'공격 그립',label:'공격',base:12,step:3,unit:'%'},
  {id:'wide',slot:0,name:'와이드 라켓',label:'수비',base:12,step:3,unit:'px'},
  {id:'cushion',slot:1,name:'스피드볼',label:'공 속도',base:12,step:3,unit:'%'},
  {id:'heavy',slot:1,name:'파워볼',label:'공격',base:20,step:4,unit:'%'},
  {id:'steer',slot:2,name:'터보 엔진',label:'이동 속도',base:18,step:4,unit:'%'},
  {id:'filter',slot:2,name:'방어 차체',label:'내성',base:20,step:4,unit:'%'}
 ];
 const prices=[10,25,45,75,120];
 const byId=Object.fromEntries(parts.map(p=>[p.id,p]));
 // Standalone legacy roster for early save initialization and isolated tests.
 // game.js registers the complete live roster before the player can interact.
 let roster=['ace','ruby','liam','mechanic','scarlet','luna'].map(id=>({id}));
 let craneMode=false,craneOwnership=false;
 // The shipped game requires ownership even if downloading the crane script fails.
 // Keep the standalone legacy radio API separate from the live selection rule.
 const enableCrane=()=>{craneOwnership=true;craneMode=typeof window.ZZCrane?.owned==='function'};
 const craneEnabled=()=>craneMode;
 const requiresCraneOwnership=()=>craneOwnership;
 function configureRoster(heroes){
  if(!Array.isArray(heroes)||!heroes.length||heroes.some(h=>!h?.id)||new Set(heroes.map(h=>h.id)).size!==heroes.length)throw Error('Invalid hero roster');
  // Saved loadout and mastery slots are append-only; never reorder old IDs.
  roster=heroes.slice();
 }
 const rosterCount=()=>roster.length;
 const radioPool=()=>roster.flatMap((h,i)=>h.radioEligible===false||h.id==='scarlet'&&h.radioEligible!==true?[]:[i]);
 const isOwned=(i,data)=>{
  if(!Number.isInteger(i)||i<0||i>=roster.length)return false;
  const id=roster[i].id;
  if(craneMode)return window.ZZCrane.owned(data,id);
  if(craneOwnership)return id==='ace'||(Array.isArray(data?.craneOwned)&&data.craneOwned.includes(id))||(id==='mechanic'&&!!data?.mechanic);
  return id!=='mechanic'||!!data?.mechanic;
 };
 const CRANE_STARTER_COINS=10;
 function migrateCraneStarter(data){
  const has=key=>Object.prototype.hasOwnProperty.call(data,key);
  if(has('craneStarterGrant'))return;
  const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
  // Old wallets lacked starter coins. On the first paid board, coins,
  // credits and attempts account for all withdrawals since the starter grant.
  const preCredit=!has('craneCredits')&&!has('craneReserved');
  const pile=data.crane;
  const firstBoard=pile==null||[7,window.ZZCrane.BOARD_VERSION].includes(pile.version)&&pile.round===1&&nonnegative(pile.attempts);
  const provenLow=firstBoard&&nonnegative(data.tickets)&&nonnegative(data.craneCredits)&&typeof data.craneReserved==='boolean'&&data.tickets+data.craneCredits+Number(data.craneReserved)+(pile?.attempts??0)<CRANE_STARTER_COINS;
  const grant=preCredit||provenLow;
  data.craneStarterGrant=grant?CRANE_STARTER_COINS:null;
  if(grant)data.tickets=Math.min(1e9,(nonnegative(data.tickets)?data.tickets:0)+CRANE_STARTER_COINS);
 }
 function expandRoster(data){
  if(!Array.isArray(data.loads))data.loads=[];
  if(!Array.isArray(data.xp))data.xp=[];
  while(data.loads.length<rosterCount())data.loads.push({});
  while(data.xp.length<rosterCount())data.xp.push(0);
  if(craneMode){migrateCraneStarter(data);window.ZZCrane.migrate(data,roster);}
  return data;
 }
 const blank=()=>expandRoster({mechanic:false,tickets:craneOwnership?CRANE_STARTER_COINS:0,badges:0,best:{},levels:{},loads:[],xp:[],...(craneOwnership?{craneStarterGrant:CRANE_STARTER_COINS,craneCredits:0,craneReserved:false}:{})});
 let equipped={},activeData,activeHero;
 const masteryStep=5,masteryCap=10;
 function mastery(xp){return Math.min(masteryCap,Math.floor((xp||0)/masteryStep))}
 function masteryDefense(){return mastery(activeData?.xp?.[activeHero])}
 function value(part,level){return part.base+part.step*level}
 function load(hero,data){
  equipped={};activeData=data;activeHero=hero;
  for(const id of Object.values(data?.loads?.[hero]||{})){
   if(byId[id]&&Number.isInteger(data.levels[id]))equipped[id]=value(byId[id],data.levels[id]);
  }
 }

 // Exactly one equipped part per slot. Each part has a clear primary stat.
 function statBoosts(gear){
  const grip=gear('grip')||0,wide=gear('wide')||0,cushion=gear('cushion')||0,heavy=gear('heavy')||0,steer=gear('steer')||0,filter=gear('filter')||0;
  return {attack:grip+heavy,guard:wide,resist:filter,speed:steer,shot:cushion,lives:Number(filter>0)};
 }
 function combatStats(){return statBoosts(id=>equipped[id]||0)}
 const L=(value,...args)=>window.ZZWorkshopLocale?.t(value,...args)??value.replace(/\{(\d+)\}/g,(token,i)=>args[i]??token);
 function partBenefits(part,level){
  if(!part)return {stat:'',unique:''};
  const n=value(part,level),b=statBoosts(id=>id===part.id?n:0),stats=[];
  if(b.attack)stats.push(L('공격 +{0}%',b.attack));
  if(b.guard)stats.push(L('수비 +{0}px',b.guard));
  if(b.speed)stats.push(L('속도 +{0}%',b.speed));
  if(b.shot)stats.push(L('공 속도 +{0}%',b.shot));
  if(b.resist)stats.push(L('내성 +{0}%',b.resist));
  if(b.lives)stats.push(L('체력 +{0}♥',b.lives));
  const uniques={
   grip:L('정타 범위 확대 · 정타 추가 피해 +{0}%',n),
   wide:L('놓치기 쉬운 옆 공까지 받아치기'),
   cushion:L('벽 반사 넉백 +{0}%',n),
   heavy:L('첫 충돌 추가 피해 +{0}%',Math.round(n*.4*10)/10),
   steer:L('빠른 이동으로 멀리 있는 공 회수'),
   filter:L('8초마다 독침 중독 -{0}%',n*.5)
  };
  return {stat:stats.join(' · '),unique:uniques[part.id]};
 }
 function reward(data,mode,stage,hero){
  data.xp[hero]=(data.xp[hero]||0)+1;
  // In the active crane economy, every completed stage pays one coin,
  // even when replaying an earlier stage in a new run. Legacy radio tests
  // retain their original first-clear economy when crane mode is absent.
  if(craneOwnership){
   data.tickets=Math.min(1e9,(data.tickets||0)+1);
   // Only awarded normal-mode clears count; never infer historical replays
   // from currency, XP or crane activity. A legacy best is a proven floor.
   if(mode==='campaign'&&craneMode)data.campaignClears=Math.min(1e9,window.ZZCrane.campaignClearCount(data)+1);
  }
  if(stage<=(data.best[mode]||0))return;
  data.best[mode]=stage;
  if(!craneOwnership)data.tickets++;
  for(const [index,p] of parts.entries())if(stage>=index+1 && !(p.id in data.levels))data.levels[p.id]=0;
  if(stage===1 && !('cushion' in data.levels))data.levels.cushion=0;
 }
 // Recruitment is a bonus outside the physical pile. Never fabricate
 // chute catches or consume limited stock for a guaranteed recruit.
 const recruitLimit=10;
 function recruitOffer(data){
  const C=window.ZZCrane;
  const pool=craneMode?C.stockPolicy(data,roster).heroes.filter(id=>!C.owned(data,id)):[];
  const streak=Number.isInteger(data.recruitStreak)?Math.max(0,Math.min(recruitLimit-1,data.recruitStreak)):0;
  return {target:pool[0],streak,limit:recruitLimit};
 }
 function settlePrizes(data,action){
  const rewards=data.crane.last.rewards;
  let chips=0;
  const counts={};
  // Rewind the XP delta so multi-catches crossing the cap pay correctly.
  for(let i=rewards.length-1;i>=0;i--){
   const prize=rewards[i];
   if(prize.zombie||prize.newHero)continue;
   const index=roster.findIndex(h=>h.id===prize.id);
   counts[index]=(counts[index]||0)+1;
   prize.chips=mastery(data.xp[index]-counts[index])>=masteryCap?10:5;
   chips+=prize.chips;
  }
  if(rewards.some(p=>p.newHero))data.recruitStreak=0;
  else if(action==='crane-grab'){
   const {target,streak,limit}=recruitOffer(data);
   if(target){
    data.recruitStreak=streak+1;
    if(data.recruitStreak===limit){
     data.craneOwned.push(target);
     if(target==='mechanic')data.mechanic=true;
     data.recruitStreak=0;
     rewards.push({id:target,newHero:true,guaranteed:true});
    }
   }
  }
  return chips;
 }
 function modify(data,action,id,hero,chips){
  if(craneMode){if(action==='crane-init'||action==='crane-grab'||action==='crane-kick'||action==='crane-wiggle'||action==='crane-settle'||action==='crane-reset'||action==='crane-insert'||action==='crane-reserve'||action==='crane-cancel'||action==='crane-collection-claim')return window.ZZCrane.modify(data,action,id,roster);}
  if(craneOwnership&&(action==='radio'||action==='batch'))return undefined;
  const p=byId[id];
  if(action==='batch' || action==='radio'){
   const count=action==='batch'?10:1;
   if(data.tickets<count)return;
   data.tickets-=count;data.calls=[];
   for(let i=0;i<count;i++){
    const pool=radioPool(),mechanic=roster.findIndex(h=>h.id==='mechanic');
    const survivor=data.mechanic||mechanic<0?pool[Math.floor(Math.random()*pool.length)]:mechanic;
    if(data.mechanic||mechanic<0){
     data.badges++;
     data.xp[survivor]=(data.xp[survivor]||0)+1;
    }else data.mechanic=true;
    data.calls.push(survivor);
   }
   return 0;
  }
  if(!p)return;
  if(action==='craft' && !(id in data.levels) && data.badges>=2){
   data.badges-=2;data.levels[id]=0;return 0;
  }
  if(!(id in data.levels))return;
  if(action==='equip'){data.loads[hero][p.slot]=id;return 0}
  const cost=prices[data.levels[id]];
  if(action==='upgrade' && cost!==undefined && chips>=cost){
   data.levels[id]++;return cost;
  }
 }
 function strike(ball,hero,offset){
  // Real class steering: Wrench's aim spreads more with ordinary offsets.
  ball.bank=false;ball.first=true;ball.returns=(ball.returns||0)+1;
  const centered=Math.abs(offset)<=.28+(equipped.grip||0)/100+0;
  // Grip is a real precision modifier for every hero, not just Ruby.
  // It widens the centered contact window and adds a conditional hit bonus.
  ball.precision=!!equipped.grip&&centered;
  ball.slam=hero===1&&centered;ball.echo=hero===2&&ball.returns%2===0;
  // Scarlett: the third successful return charges one jewel-bright impact.
  ball.gemReady=hero===4&&ball.returns%3===0;
  const edge=Math.abs(offset)>=.68-(equipped.grip||0)/100;
  if(hero===3)return Math.sign(offset)*Math.min(1.29,Math.pow(Math.abs(offset),.74)*1.34);
  if(hero===0)return offset*(edge?1.22:.93);
  if(hero===2)return offset*.95;
  if(hero>=11&&roster[hero])return Math.sign(offset)*Math.min(1.29,Math.abs(offset)*(window.ZZHeroPlay?.get(roster[hero].id)?.curve??1.09));
  return offset*1.09;
 }
 function contact(ball,hero,impact){
  if(ball.bank && (hero===3||equipped.cushion)){
   if(hero===3){
    impact.x=Math.sign(impact.x||ball.vx||1);impact.y=0;
    impact.ricochet=true;impact.power=1.55;
   }
   impact.push=(hero===3?2.15:1)*(1+(equipped.cushion||0)/100);
  }
  if(ball.precision){
   impact.power=(impact.power||1)*(1+(equipped.grip||0)/100);
  }
  if(hero>=11&&roster[hero]&&ball.first!==false){const f=window.ZZHeroPlay?.get(roster[hero].id)?.force??1;impact.push=(impact.push||1)*f;}
  if(ball.slam){
   impact.push=(impact.push||1)*1.9;
   impact.power=(impact.power||1)*1.15;
  }
  if(ball.first!==false && equipped.heavy){
   // Heavy core boosts first contact damage only. Never drain the ball's
   // kinetic speed: a 4% penalty per rally compounded into late-game slow motion.
   impact.power=(impact.power||1)*(1+equipped.heavy*.4/100);
  }
  if(hero===4&&ball.gemReady){
   impact.power=(impact.power||1)*1.45;
   impact.sparkle=true;
  }
  impact.echo=!!ball.echo;
  ball.first=false;ball.slam=false;ball.bank=false;ball.echo=false;ball.precision=false;ball.gemReady=false;
 }

 // Core and special bonuses share one formula between the game, selection and garage.
 // Unique first-hit damage stays on the gear badge; permanent attack is shown separately.
 function heroStats(hero,data,progression,index){
  const loads=data?.loads?.[index]||{},levels=data?.levels||{};
  const gear=id=>{
   const part=byId[id];
   return part&&loads[part.slot]===id&&Number.isInteger(levels[id])
    ?value(part,levels[id]):0;
  };
  const extraSweet=(progression?.level?.('sweetSpot')||0)*2;
  const boosted=statBoosts(gear);
  const baseSpeed=Number(hero?.speed)||500;
  const baseDamage=Number(hero?.damage)||1;
  const baseLives=Number(hero?.lives)||3;
  const basePaddle=Number(hero?.paddle)||60;
  const baseResist=Number(hero?.resist)||0,baseShot=100*(window.ZZHeroPlay?.get(hero?.id)?.shot??1);
  return [
   {id:'speed',icon:'⚡',name:L('속도'),base:baseSpeed,bonus:Math.round(baseSpeed*boosted.speed/100),cap:1100,unit:''},
   {id:'attack',icon:'✦',name:L('공격'),base:baseDamage,bonus:baseDamage*boosted.attack/100,cap:4,unit:'',precision:2},
   {id:'hp',icon:'♥',name:L('체력'),base:baseLives,bonus:boosted.lives,cap:Math.max(8,baseLives+boosted.lives),unit:''},
   {id:'guard',icon:'↔',name:L('수비'),base:basePaddle,bonus:boosted.guard+extraSweet+mastery(data?.xp?.[index]),cap:135,unit:'px'},
   {id:'resist',icon:'✚',name:L('내성'),base:baseResist,bonus:Math.min(75-baseResist,boosted.resist),cap:75,unit:'%'},
    {id:'shot',icon:'●',name:L('공 속도'),base:baseShot,bonus:baseShot*boosted.shot/100,cap:160,unit:'%'}
  ];
 }
 // Secondary effects are conditional in combat and must not be misrepresented
 // as permanent damage, health or speed. Read from this hero's equipped slots.
 function heroGearStats(data,index){
  const loads=data?.loads?.[index]||{},levels=data?.levels||{};
  const slotLabels=['무기','공','차량'];
  return slotLabels.map((slot,idx)=>{
   const part=byId[loads[idx]],active=!!part&&Number.isInteger(levels[part.id]);
   const label=active?({grip:'공격',wide:'수비',cushion:'공 속도',heavy:'공격',steer:'속도',filter:'내성'}[part.id]):slot;
   return {id:active?part.id:'slot'+idx,name:L(label),
    bonus:active?value(part,levels[part.id]):0,unit:active?part.unit:'',
    description:active?L(part.label)+L(' · 추가 기본 스탯 강화 적용'):L('장착한 장비 없음')};
  });
 }
 function heroStatMarkup(hero,data,progression,index){
  const rows=heroStats(hero,data,progression,index),segments=12;
  return '<div class="hero-mini-stats" aria-label="'+L('기본 능력치와 장비 강화분')+'">'+rows.map(row=>{
   const rounded=n=>row.precision?n.toFixed(row.precision):String(Math.round(n));
   const baseSegments=Math.min(segments,Math.round(row.base/row.cap*segments));
   const bonusSegments=row.bonus>0?Math.max(1,Math.ceil(row.bonus/row.cap*segments)):0;
   const maxBonus=Math.min(segments-baseSegments,bonusSegments);
   const suffix=row.unit==='%'?'%':'';
   const desc=(row.id==='hp'?L('체력(최대 하트)'):row.name)+L(' 기본 {0}',rounded(row.base)+suffix)+(row.bonus>0?L(' 강화 +{0}',rounded(row.bonus)+(row.id==='hp'?'♥':suffix)):'');
   const blocks=Array.from({length:segments},(_,n)=>{
    const kind=n<baseSegments?'base':n<baseSegments+maxBonus?'boost':'empty';
    return '<i class="hero-stat-cell '+kind+'"></i>';
   }).join('');
   return '<div class="hero-mini-stat" role="img" aria-label="'+desc+'" title="'+desc+'">'+
    '<span class="hero-mini-icon" aria-hidden="true">'+row.icon+'</span>'+
    '<span class="hero-mini-label" aria-hidden="true">'+row.name+'</span>'+
    '<span class="hero-mini-track" aria-hidden="true">'+blocks+'</span>'+
    '<span class="hero-mini-value'+(row.bonus>0?' boosted':'')+'" aria-hidden="true">'+rounded(row.base+row.bonus)+suffix+'</span>'+
    '<span class="hero-mini-bonus'+(row.bonus>0?' active':'')+'" aria-hidden="true">'+(row.bonus>0?'+'+rounded(row.bonus)+suffix:'·')+'</span></div>';
  }).join('')+
   '<div class="hero-gear-traits" aria-label="'+L('캐릭터 장착 장비의 특수 효과')+'">'+
   heroGearStats(data,index).map(row=>{
    const active=row.bonus>0;
    const label=row.name+' '+(active?'+'+row.bonus+row.unit:'—');
    return '<span class="hero-gear-trait'+(active?' active':'')+'" title="'+row.description+
     (active?L(' · 현재 +{0}',row.bonus+row.unit):L(' · 장비 미장착'))+
     '" aria-label="'+label+'">'+label+'</span>';
   }).join('')+'</div></div>';
 }
 return {recruitOffer,settlePrizes,configureRoster,enableCrane,craneEnabled,requiresCraneOwnership,rosterCount,radioPool,isOwned,expandRoster,mastery,masteryDefense,masteryStep,masteryCap,parts,prices,blank,load,value,reward,modify,strike,contact,bonus:id=>equipped[id]||0,combatStats,statBoosts,partBenefits,heroStats,heroGearStats,heroStatMarkup};
})();
