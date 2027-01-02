/* ZOMBIE ZERO — permanent progression v189. Shared by Campaign and Endless.
   Load before game.js. No gameplay changes until a skill is purchased. */
'use strict';
(function(){
 const L=(value,...args)=>window.ZZWorkshopLocale?.t(value,...args)??value.replace(/\{(\d+)\}/g,(token,i)=>args[i]??token);
 const STORE_KEY='zz-growth-v1';
 const MAX_LEVEL=5;
 const MODE_UNLOCK_STAGE=Object.freeze({campaign:0,mini:3,fortress:3,endless:3,soccer:3});
 const MODE_UNLOCK_FROM=Object.freeze({mini:'campaign',fortress:'mini',endless:'fortress',soccer:'endless'});
 const discoverableModes=Object.keys(MODE_UNLOCK_FROM);
 const MAX_ENDLESS_WAVE=Number.MAX_SAFE_INTEGER-1;
 const MAX_ENDLESS_STAGE=MAX_ENDLESS_WAVE-50;
 const PRICES=[15,30,55,90,145];
 const GROUPS=[
  {id:'weapon',name:'WEAPON',subtitle:'액티브 스킬'},
  {id:'citizen',name:'CITIZEN',subtitle:'시민 지원'},
  {id:'survival',name:'SURVIVAL',subtitle:'생존 훈련'}
 ];
 const defs=[
  {id:'dual',group:'weapon',name:'더블볼',tag:'BALL',atlas:1},
  {id:'triple',group:'weapon',name:'트리플볼',tag:'BALL',atlas:2},
  {id:'power',group:'weapon',name:'파워볼',tag:'POWER',atlas:3},
  {id:'fire',group:'weapon',name:'화염볼',tag:'FIRE',atlas:4},
  {id:'slow',group:'weapon',name:'슬로우',tag:'TIME',atlas:5},
  {id:'pierce',group:'weapon',name:'관통샷',tag:'PIERCE',atlas:6},
  {id:'shield',group:'weapon',name:'보호막',tag:'SHIELD',atlas:7},
  {id:'bazooka',group:'weapon',name:'시민 바주카 지속시간',tag:'ROCKET',atlas:0},
  {id:'rescue',group:'citizen',name:'신속 구조',tag:'RESCUE',passiveIcon:0},
  {id:'citizenArmor',group:'citizen',name:'시민 방어훈련',tag:'ARMOR',passiveIcon:1},
  {id:'citizenCrit',group:'citizen',name:'행운의 투척',tag:'LUCK',passiveIcon:2},
  {id:'citizenPower',group:'citizen',name:'전투 지원훈련',tag:'DAMAGE',passiveIcon:3},
  {id:'bazookaPower',group:'citizen',name:'바주카 개조',tag:'BLAST',passiveIcon:4},
  {id:'bazookaReload',group:'citizen',name:'신속 재장전',tag:'RELOAD',passiveIcon:5},
  {id:'lastStand',group:'survival',name:'최후의 저항',tag:'LAST STAND',passiveIcon:8},
  {id:'poisonResist',group:'survival',name:'중독 저항',tag:'RESIST',passiveIcon:9},
  {id:'detox',group:'survival',name:'해독 능력',tag:'DETOX',passiveIcon:10},
  {id:'recover',group:'survival',name:'빠른 안정화',tag:'RECOVER',passiveIcon:11},
  {id:'mental',group:'survival',name:'정신력',tag:'GROGGY',passiveIcon:12},
  {id:'comboFocus',group:'survival',name:'콤보 집중력',tag:'COMBO',passiveIcon:13},
  {id:'itemMagnet',group:'citizen',name:'보급품 회수',tag:'PICKUP',passiveIcon:6},
  {id:'sweetSpot',group:'survival',name:'라켓 스위트스폿',tag:'RACKET',passiveIcon:7},
 ];
 const funnyNames={dual:'공 하나 더!',triple:'공 셋이야!',power:'빡센볼!',fire:'화르륵볼!',slow:'질질볼!',pierce:'뚫어뻥샷!',shield:'철벽막!',bazooka:'오래쏴!',rescue:'번개구조!',citizenArmor:'안죽어요!',citizenCrit:'대박투척!',citizenPower:'강한시민!',bazookaPower:'크게쏴!',bazookaReload:'빨리쏴!',lastStand:'한판더!',poisonResist:'침참기!',detox:'독빼기!',recover:'멘탈회복!',mental:'깡다구!',comboFocus:'끊지마!',itemMagnet:'줍줍왕!',sweetSpot:'찰떡존!'};
 const detailJokes={
   dual:'공이 하나 더! 사장님, 인원 충원 대신 공을 뽑았습니다.',
   triple:'공이 세 개! 좀비보다 공들이 더 정신없이 출근합니다.',
   power:'한 방이 묵직! 이 공은 헬스장 3개월치를 끊었습니다.',
   fire:'강화할수록 점화·전염 범위와 동시에 불붙는 좀비 수 증가!',
   slow:'좀비도 침도 모조리 느릿느릿! 적들만 출근길 교통체증에 갇혔습니다. 공은 혼자 쌩쌩 질주 중!',
   pierce:'줄줄이 뻥! 앞줄 뒤줄 구분 없이 일괄 배송합니다.',
   shield:'잠깐 무적! 놓친 공도 바닥에서 반품 처리됩니다.',
   bazooka:'바주카 오래! 퇴근하려던 시민에게 야근을 부탁합니다.',
   rescue:'시민 후다닥! 도망갔던 발보다 복귀하는 발이 빠릅니다.',
   citizenArmor:'한 번 더! 시민들이 안전교육을 드디어 수료했습니다.',
   citizenCrit:'가끔 대박! 썩은 과일에도 치명적인 재능이 있습니다.',
   citizenPower:'투척 더 아프게! 시민들의 불만이 근력으로 바뀝니다.',
   bazookaPower:'더 세고 넓게! 폭발 반경만큼 시민의 자신감도 팽창!',
   bazookaReload:'장전 후딱! 시민의 두 손이 자동 장전기로 진화합니다.',
   lastStand:'아직 안 끝났어! 엔딩인 줄 알았지? 추가 근무다!',
   poisonResist:'침 맞아도 버텨! 우산 대신 굳센 멘탈을 펼칩니다.',
   detox:'독이 쏙쏙! 몸속 독소에게 조기 퇴근을 명령합니다.',
   recover:'회복 재빨리! 비틀거려도 휴게시간은 초 단위입니다.',
   mental:'그로기 짧게! 기절도 눈치 보며 빨리 끝냅니다.',
   comboFocus:'콤보 끊지 마! 연속 처치에는 퇴근 종이 없습니다.',
   itemMagnet:'멀리서도 줍줍! 허리는 안 굽혀도 보상은 챙깁니다.',
   sweetSpot:'라켓 더 넓게! 빗맞힌 공도 맞은 척해 줍니다.'
 };
 const skillJokes={dual:'공이 하나 더!',triple:'공이 세 개!',power:'한 방이 묵직!',fire:'좀비 구이!',slow:'좀비 느릿!',pierce:'줄줄이 뻥!',shield:'잠깐 무적!',bazooka:'바주카 오래!',rescue:'시민 후다닥!',citizenArmor:'한 번 더!',citizenCrit:'가끔 대박!',citizenPower:'투척 더 아프게!',bazookaPower:'더 세고 넓게!',bazookaReload:'장전 후딱!',lastStand:'아직 안 끝났어!',poisonResist:'침 맞아도 버텨!',detox:'독이 쏙쏙!',recover:'회복 재빨리!',mental:'그로기 짧게!',comboFocus:'콤보 끊지 마!',itemMagnet:'멀리서도 줍줍!',sweetSpot:'라켓 더 넓게!'};

 const map=Object.fromEntries(defs.map(d=>[d.id,d]));
 let state={version:1,chips:0,levels:{},claims:{},runSeq:0,legacyUnlockedModes:[],modeDiscoveries:{},checkpoints:{},endlessProgress:{version:1,levels:{}}};
 const endlessCaps={attack:5,guard:5,speed:5,duration:5,resist:5,life:2,...Object.fromEntries(defs.map(d=>[d.id,3]))};
 // Preserve all existing permanent ranks. Physical caps are retained by
 // ZZEndlessGrowth.baseRank; further ranks are safe, repeatable mastery.
 const ENDLESS_RANK_MAX=Number.MAX_SAFE_INTEGER-1;
 let endlessRevision=0;
 const endlessRank=id=>Object.hasOwn(endlessCaps,id)?int(state.endlessProgress.levels[id],0,ENDLESS_RANK_MAX):0;
 const endlessRanks=()=>Object.fromEntries(Object.keys(endlessCaps).map(id=>[id,endlessRank(id)]));
 let persistedRaw=null;
 let persistedCheckpoints={};
 function int(x,min,max){return Number.isFinite(Number(x))?Math.max(min,Math.min(max,Math.trunc(Number(x)))):min}
 // This is a stage opening, never a serialized live physics frame. Storage
 // remains in the original progression record so rewards and advancement share
 // a single localStorage transaction. Unknown fields are not trusted.
 const checkpointModes=['campaign','mini','fortress','endless'];
 function sanitizeCheckpoint(mode,v){
  if(!checkpointModes.includes(mode)||v?.version!==1||v.mode!==mode||
    typeof v.hero!=='string'||!/^[a-z][a-z0-9-]{0,48}$/.test(v.hero)||
    typeof v.runKey!=='string'||!/^[a-z0-9]+-[0-9]+-[a-z0-9]+$/.test(v.runKey)||
    !Number.isSafeInteger(v.wave)||v.wave<(mode==='endless'?51:1)||v.wave>(mode==='endless'?MAX_ENDLESS_WAVE:50)||
    !Number.isInteger(v.lives)||v.lives<1||v.lives>30||
    !Number.isFinite(v.score)||v.score<0||!Array.isArray(v.citizens)||v.citizens.length!==18||
    !v.career||v.career.mode!==mode)return null;
  const num=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(v,max)):0,used=new Set(),citizens=[];
  for(const c of v.citizens){
   if(!c||!Number.isInteger(c.identity)||c.identity<0||c.identity>=18||typeof c.alive!=='boolean'||c.alive&&used.has(c.identity))return null;
   if(c.alive)used.add(c.identity);
   citizens.push({identity:c.identity,alive:c.alive,absent:c.alive?0:num(c.absent,1e7),
    guardSpent:c.guardSpent===true,guardRemaining:c.alive?num(c.guardRemaining,.6):0});
  }
  const safeExtras={};
  for(const k of ['growth','citizenSupport','fortress']){
   const x=v.extras?.[k];
   if(x&&typeof x==='object'&&!Array.isArray(x))try{
    const packed=JSON.stringify(x);if(packed.length<=(k==='fortress'?24000:1024))safeExtras[k]=JSON.parse(packed);
   }catch{}
  }
  // Optional, bounded streak state; malformed or older extras cannot mint a combo.
  const streak=v.extras?.killStreak;
  if(Number.isSafeInteger(streak?.count)&&streak.count>0&&Number.isFinite(streak.remaining)&&streak.remaining>0&&streak.remaining<=8)
   safeExtras.killStreak={count:streak.count,remaining:streak.remaining};
  const pending=Number.isInteger(v.pendingGrowth)&&mode==='endless'&&v.pendingGrowth===v.wave-51&&v.pendingGrowth>0?v.pendingGrowth:0;
  return {version:1,mode,hero:v.hero,runKey:v.runKey,wave:v.wave,lives:v.lives,score:num(v.score,1e12),
    seconds:num(v.seconds,1e9),citizens,menuChips:int(v.menuChips,0,1e9),supportAge:num(v.supportAge,1e7),
    filterRemaining:num(v.filterRemaining,60),pendingGrowth:pending,extras:safeExtras,
    career:{mode,clears:int(v.career.clears,0,mode==='endless'?MAX_ENDLESS_STAGE:100000),coins:int(v.career.coins,0,1e9),rank:0}};
 }
 function read(){
  try{
   persistedRaw=localStorage.getItem(STORE_KEY);
   const raw=JSON.parse(persistedRaw||'null');
   if(!raw||raw.version!==1)return;
   if(raw.garage)state.garage=raw.garage;
   // Preserve unlocks earned under the former campaign 10/20/30 system.
   // Every new-format save writes this array even when it's empty.
   const legacyWave=int(raw.garage?.best?.campaign,0,100000);
   state.legacyUnlockedModes=Array.isArray(raw.legacyUnlockedModes)
    ?['mini','fortress','endless'].filter(mode=>raw.legacyUnlockedModes.includes(mode))
    :['mini','fortress','endless'].filter((_,i)=>legacyWave>=(i+1)*10);
   // New-mode discovery is part of the same record as the awarded clear.
   // Older profiles keep their unlocks; only provably unplayed combat modes
   // get a migration badge (Soccer has no comparable saved clear counter).
   for(const id of discoverableModes){
    const unlocked=state.legacyUnlockedModes.includes(id)||Number(raw.garage?.best?.[MODE_UNLOCK_FROM[id]]||0)>=MODE_UNLOCK_STAGE[id];
    if(!unlocked)continue;
    const prior=raw.modeDiscoveries?.[id];
    if(prior&&typeof prior==='object')state.modeDiscoveries[id]={notice:prior.notice===true,new:prior.new===true};
    else if(!raw.modeDiscoveries&&id!=='soccer'&&!raw.garage?.best?.[id]&&!raw.checkpoints?.[id])
     state.modeDiscoveries[id]={notice:false,new:true};
   }
   state.chips=int(raw.chips,0,1e9);
   state.runSeq=int(raw.runSeq,0,1e9);
   for(const mode of checkpointModes){const entry=sanitizeCheckpoint(mode,raw.checkpoints?.[mode]);if(entry)state.checkpoints[mode]=entry;}
   const oldGrowth=state.checkpoints.endless?.extras?.growth;
   const source=raw.endlessProgress?.version===1?raw.endlessProgress.levels:oldGrowth?.version===1?oldGrowth.levels:null;
   if(source&&typeof source==='object')for(const id of Object.keys(endlessCaps)){
    const value=source[id];if(Number.isSafeInteger(value)&&value>=0&&value<=ENDLESS_RANK_MAX)state.endlessProgress.levels[id]=value;
   }
   for(const d of defs)state.levels[d.id]=int(raw.levels&&raw.levels[d.id],0,5);
   if(raw.claims&&typeof raw.claims==='object'){
    const entries=Object.keys(raw.claims).slice(-1600);
    for(const k of entries)if(raw.claims[k])state.claims[k]=1;
   }
   const retiredRank=int(raw.levels?.earlyWarning,0,MAX_LEVEL);
   if(retiredRank){
    state.chips=int(state.chips+PRICES.slice(0,retiredRank).reduce((sum,price)=>sum+price,0),0,1e9);
    save();
   }
  }catch{}
 }
 function save(){
  try{const current=localStorage.getItem(STORE_KEY);if(current!==null&&current!==persistedRaw)return false;const next=JSON.stringify(state);localStorage.setItem(STORE_KEY,next);persistedRaw=next;persistedCheckpoints=JSON.parse(JSON.stringify(state.checkpoints));return true}
  catch{return false}
 }
 read();persistedCheckpoints=JSON.parse(JSON.stringify(state.checkpoints));
 let runKey='',runMode='',selectedSkill='dual';
 // All 22 upgrades are visible in one fixed 9:16 catalogue. Selecting an
 // entry opens its effects and one generously sized purchase button below.
 const $=id=>document.getElementById(id);
 function level(id){return map[id]?int(state.levels[id],0,MAX_LEVEL):0}
 function cost(id){const n=level(id);return n>=MAX_LEVEL?0:PRICES[n]}
 function chips(){return state.chips}
 // Career rewards are permanent. Keep them separate from the rolling wave claims.
 const careerModes=['campaign','mini','fortress','endless'];
 function goals(){
  const G=window.ZZGarage,d=garage();
  const owned=Array.from({length:G.rosterCount()},(_,i)=>i).filter(i=>G.isOwned(i,d));
  const values={
   campaign:int(d.best?.campaign,0,50),
   collection:owned.length,
   mastery:Math.max(0,...owned.map(i=>G.mastery(int(d.xp[i],0,1e9)))),
   upgrade:defs.reduce((n,def)=>n+level(def.id),0)
  };
  const tracks=[
   ['campaign',[1,5,10,20,30,40,50],'chips',[5,10,15,20,25,30,35]],
   ['upgrade',[1,5,15,30,60,100],'tickets',[2,2,3,3,4,5]],
   ['collection',[2,3,5,8,11],'chips',[15,15,20,25,30]],
   ['mastery',[1,3,5,7,10],'tickets',[2,2,3,4,5]]
  ];
  return tracks.map(([type,targets,currency,rewards])=>{
   const index=targets.findIndex(n=>d.milestones?.[type+n]!==true);
   const done=index<0,i=done?targets.length-1:index,target=targets[i];
   return {id:type+target,type,target,value:values[type],currency,amount:rewards[i],done,ready:!done&&values[type]>=target};
  });
 }
 function missions(){return window.ZZSeason?.goals(garage())||[]}
 function claimGoal(id){
  const goal=goals().concat(missions()).find(g=>g.id===id&&g.ready);
  if(!goal)return false;
  const d=garage(),before=state.chips;
  const draft={...d};
  if(goal.period)window.ZZSeason.claim(draft,goal);
  else draft.milestones={...d.milestones,[id]:true};
  if(goal.currency==='chips')state.chips=int(before+goal.amount,0,1e9);
  else draft.tickets=int(d.tickets+goal.amount,0,1e9);
  state.garage=draft;
  if(!save()){state.garage=d;state.chips=before;return false}
  refresh();return true;
 }
 let run=null,pendingCheckpoint=null;
 function checkpoint(mode){
  const cp=checkpointModes.includes(mode)?persistedCheckpoints[mode]:null;return cp?JSON.parse(JSON.stringify(cp)):null;
 }
 function makeCheckpoint(payload){
  if(!run||!runKey||!payload||payload.mode!==runMode)return null;
  return sanitizeCheckpoint(runMode,{...payload,version:1,runKey,career:run});
 }
 function saveCheckpoint(payload){
  const cp=makeCheckpoint(payload);if(!cp)return false;
  const old=state.checkpoints[runMode];state.checkpoints[runMode]=cp;
  if(save())return true;
  if(old)state.checkpoints[runMode]=old;else delete state.checkpoints[runMode];return false;
 }
 // The already-awarded clear, selected rank and next-stage boundary are
 // one transaction. Stale tabs cannot advance the pending card twice.
 function commitEndlessGrowth(payload,picked){
  const commit=()=>{
   const old=state.checkpoints.endless,cp=makeCheckpoint(payload);
   if(runMode!=='endless'||!cp||!old||old.runKey!==runKey||old.wave!==cp.wave||
     old.pendingGrowth!==picked?.wave||!old.pendingGrowth||cp.pendingGrowth||
     cp.extras.growth?.lastChoiceWave!==picked.wave)return false;
   const stored=localStorage.getItem(STORE_KEY);if(stored!==persistedRaw||!stored)return false;
   const offered=old.extras.growth?.pending;
   if(offered?.wave!==picked.wave||!offered.ids?.map(id=>old.extras.growth.version===1&&id==='recover'?'heal':id).includes(picked.id))return false;
   const id=picked.id,prior=endlessRank(id),ranked=Object.hasOwn(endlessCaps,id);
   if(ranked?(prior>=ENDLESS_RANK_MAX||picked.level!==prior+1||cp.extras.growth?.levels?.[id]!==picked.level):id!=='heal')return false;
   const ranks=state.endlessProgress.levels;
   state.endlessProgress.levels=ranked?{...ranks,[id]:prior+1}:ranks;
   state.checkpoints.endless=cp;
   if(save()){endlessRevision++;return true;}
   state.endlessProgress.levels=ranks;state.checkpoints.endless=old;return false;
  };
  const locks=typeof navigator!=='undefined'&&navigator.locks;
  return locks?.request?locks.request('zz-endless-growth-v2',commit):commit();
 }
 // The v767 offer could have only one card after a cap. Upgrade that
 // exact pending checkpoint atomically, preserving all originally offered
 // cards. No grant/rank/economy change, and a stale tab still cannot write.
 function repairEndlessOffer(wave,ids){
  const old=state.checkpoints.endless;
  if(runMode!=='endless'||old?.runKey!==runKey||old.pendingGrowth!==wave)return true;
  if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||ids.some(id=>!Object.hasOwn(endlessCaps,id)&&id!=='heal'))return false;
  const growth=old.extras?.growth,offer=growth?.pending;
  if(offer?.wave!==wave||!Array.isArray(offer.ids))return false;
  const prior=offer.ids.map(id=>growth.version===1&&id==='recover'?'heal':id);
  if(prior.length===ids.length&&prior.every((id,i)=>id===ids[i]))return true;
  if(![1,2].includes(growth.version)||prior.some((id,i)=>ids[i]!==id))return false;
  if(localStorage.getItem(STORE_KEY)!==persistedRaw)return false;
  const next={...old,extras:{...old.extras,growth:{...growth,version:3,pending:{wave,ids:ids.slice()}}}};
  state.checkpoints.endless=next;
  if(save())return true;
  state.checkpoints.endless=old;return false;
 }
 function resumeRun(mode,key){
  const cp=checkpoint(mode);
  if(!cp||cp.runKey!==key)return false;
  runKey=cp.runKey;runMode=mode;run={...cp.career};
  return true;
 }
 function suspendRun(){runKey='';runMode='';run=null;pendingCheckpoint=null;}
 function queueClearCheckpoint(payload){pendingCheckpoint=payload||null;}
 function hasActiveCheckpoint(){
  return !!runKey&&persistedCheckpoints[runMode]?.runKey===runKey;
 }

 function records(mode){
  if(!careerModes.includes(mode))return [];
  const rows=garage().records?.[mode];
  return Array.isArray(rows)?rows.slice(0,5).filter(r=>r&&typeof r.hero==='string').map(r=>({
   hero:r.hero,score:int(r.score,0,1e12),seconds:int(r.seconds,0,1e9),clears:int(r.clears,0,mode==='endless'?MAX_ENDLESS_STAGE:100000)
  })):[];
 }
 function finishRun(score,seconds,hero){
  if(!run)return null;
  const result={...run,hero};run=null;
  if(state.checkpoints[runMode]?.runKey===runKey)delete state.checkpoints[runMode];
  const d=garage(),rows=records(runMode);
  const row={hero:result.hero,score:int(score,0,1e12),seconds:int(seconds,0,1e9),clears:result.clears};
  if(row.score||row.clears||row.seconds){
   rows.push(row);
   const compare=(a,b)=>(runMode==='endless'?b.seconds-a.seconds:0)||b.score-a.score||b.clears-a.clears;
   rows.sort(compare);
   result.seasonRank=window.ZZSeason?.record(d,runMode,row,compare)||0;
   const rank=rows.indexOf(row)+1;
   if(rank<=5)result.rank=rank;
   d.records={...d.records,[runMode]:rows.slice(0,5)};
  }
  result.saved=save();
  return result;
 }
 function startRun(mode){
  state.runSeq=(state.runSeq+1)%1e9;pendingCheckpoint=null;
  if(checkpointModes.includes(mode))delete state.checkpoints[mode];
  runMode=mode;
  run=careerModes.includes(mode)?{mode,clears:0,coins:0,rank:0}:null;
  runKey=Date.now().toString(36)+'-'+state.runSeq+'-'+Math.floor(Math.random()*1e8).toString(36);
  save();refresh();
 }
 function grant(kind,wave,amount,heroIndex=0,nextCheckpoint=null){
  if(kind==='wave'){nextCheckpoint=nextCheckpoint||pendingCheckpoint;pendingCheckpoint=null;}
  if(!runKey||!['campaign','endless','mini','fortress'].includes(runMode))return false;
  const stage=int(wave,1,runMode==='endless'?MAX_ENDLESS_STAGE:100000);
  const key=runKey+':'+kind+':'+stage;
  if(state.claims[key]){
   // Replay of a previously granted clear can only roll forward the same run.
   if(nextCheckpoint)saveCheckpoint(nextCheckpoint);
   return false;
  }
  state.claims[key]=1;
  if(window.ZZSeason&&window.ZZGarage)window.ZZSeason.track(garage(),kind);
  if(kind==='wave'&&window.ZZGarage){
   const data=garage(),coins=data.tickets;
   const candidates=discoverableModes.filter(id=>MODE_UNLOCK_FROM[id]===runMode&&!modeUnlocked(id));
   window.ZZGarage.reward(data,runMode,stage,heroIndex);
   for(const id of candidates)if(modeUnlocked(id))state.modeDiscoveries[id]={notice:true,new:true};
   if(run){run.clears++;run.coins+=data.tickets-coins}
  }
  state.chips=int(state.chips+int(amount,0,1000),0,1e9);
  // Keep the newest 1600 awards. Run keys never recycle, so older runs are safe.
  const keys=Object.keys(state.claims);
  if(keys.length>1600){
   const pinned=new Set();
   for(const cp of Object.values(state.checkpoints)){
    pinned.add(cp.runKey+':boss:'+cp.wave);
    pinned.add(cp.runKey+':wave:'+(cp.mode==='endless'?cp.wave-50:cp.wave));
   }
   let excess=keys.length-1600;
   for(const old of keys){if(excess<=0)break;if(pinned.has(old))continue;delete state.claims[old];excess--;}
  }
  // An awarded clear can never persist without its corresponding boundary.
  // Boss-only awards keep the same boundary; update the career counts there
  // too so repeated partial-stage attempts do not duplicate rewards.
  const cp=makeCheckpoint(nextCheckpoint);
  if(cp)state.checkpoints[runMode]=cp;
  else if(state.checkpoints[runMode]?.runKey===runKey&&run)state.checkpoints[runMode].career={...run};
  save();refresh();
  return true;
 }
 function garage(){
  const data=state.garage||(state.garage=window.ZZGarage.blank());
  // Append only: preserve every existing slot and every saved reward.
  return window.ZZGarage.expandRoster(data);
 }
 function modeUnlocked(mode){
  if(!Object.prototype.hasOwnProperty.call(MODE_UNLOCK_STAGE,mode))return false;
  if(mode==='campaign'||state.legacyUnlockedModes.includes(mode))return true;
  const prerequisite=MODE_UNLOCK_FROM[mode];
  return Number(garage().best?.[prerequisite]||0)>=MODE_UNLOCK_STAGE[mode];
 }
 function pendingModeUnlock(source,stage=Infinity){
  return discoverableModes.find(id=>MODE_UNLOCK_FROM[id]===source&&stage>=MODE_UNLOCK_STAGE[id]&&state.modeDiscoveries[id]?.notice&&modeUnlocked(id))||null;
 }
 function modeNew(id){return discoverableModes.includes(id)&&modeUnlocked(id)&&state.modeDiscoveries[id]?.new===true;}
 function acknowledgeModeUnlock(id){
  if(!discoverableModes.includes(id)||!state.modeDiscoveries[id]?.notice)return false;
  state.modeDiscoveries[id].notice=false;save();return true;
 }
 function visitMode(id){
  if(!modeNew(id))return false;
  state.modeDiscoveries[id]={notice:false,new:false};save();return true;
 }
 function garageAction(action,id,hero){
  if(!window.ZZGarage.isOwned(hero,garage()))return false;
  const draft=JSON.parse(JSON.stringify(garage()));
  const spent=window.ZZGarage.modify(draft,action,id,hero,state.chips);
  if(spent===undefined)return false;
  const previous=state.garage,balance=state.chips;
  let bonus=0;
  if(['crane-grab','crane-settle','crane-reset','crane-kick','crane-wiggle'].includes(action)){
   bonus=window.ZZGarage.settlePrizes(draft,action);
   if(action==='crane-grab')window.ZZSeason?.track(draft,'grab');
  }
  state.garage=draft;state.chips=int(balance-spent+bonus,0,1e9);
  if(!save()){state.garage=previous;state.chips=balance;return false}
  refresh();return true;
 }
 function purchase(id){
  if(!map[id]||level(id)>=MAX_LEVEL||state.chips<cost(id))return false;
  const before=state.chips,rank=level(id);
  state.chips-=cost(id);state.levels[id]=rank+1;
  if(!save()){state.chips=before;state.levels[id]=rank;return false}
  refresh();
  try{window.ZZProgressionSound?.()}catch{}
  return true;
 }
 const baseDuration={bazooka:12,dual:16,triple:16,power:14,fire:10,slow:14,pierce:10,shield:18};
 function duration(skill,hero=1){
  const base=baseDuration[skill];
  return (base===undefined?0:base*(1+level(skill)*.06))*(Number.isFinite(hero)?hero:1);
 }
 // V347: [direct radius, spread radius, direct targets, simultaneous burns].
 const FIRE_GROWTH=[[82,52,2,5],[104,65,3,7],[128,80,4,9],[152,95,5,12],[176,110,6,16],[200,130,8,20]];
 function fireProfile(l=level('fire')){
  const [directRadius,spreadRadius,directTargets,maxActive]=FIRE_GROWTH[int(l,0,MAX_LEVEL)];
  return {directRadius,spreadRadius,directTargets,maxActive};
 }
 function rescueKills(){return level('rescue')>=3?4:5}
 function rescueAbsent(){return 8-level('rescue')*.5}
 function citizenGuardChance(){return level('citizenArmor')*.2}
 function citizenCriticalChance(){return level('citizenCrit')*.03}
 function citizenDamage(){return .25+level('citizenPower')*.05}
 function bazookaDamage(){return 8+level('bazookaPower')*.4}
 function bazookaRadiusBonus(){return Math.round(level('bazookaPower')*1.6)}
 function bazookaInterval(){return 3-level('bazookaReload')*.08}
 const standDistances=[60,80,100,120,145,170];
 function lastStandDistance(){return standDistances[level('lastStand')]}
 function lastStandUses(){return level('lastStand')>=5?3:level('lastStand')>=3?2:1}
 function poisonFactor(){return 1-level('poisonResist')*.06}
 function detoxRate(){return 5.5*(1+level('detox')*.12)}
 function poisonGrace(){return 2.35-level('recover')*.22}
 function groggySeconds(){return 1.85-level('mental')*.10}
 function comboSeconds(){return 6+level('comboFocus')*.24}
 function pickupWidth(){return 65+level('itemMagnet')*4}
 function paddleBonus(){return level('sweetSpot')*2}
 function example(id,l){
  if(id==='fire'){const f=fireProfile(l);return L('{0}초 · 반경 {1}px · 최대 {2}마리',(10*(1+l*.06)).toFixed(1).replace(/\.0$/,''),f.directRadius,f.maxActive)}
  if(baseDuration[id]!==undefined)return L('{0}초 지속',(baseDuration[id]*(1+l*.06)).toFixed(1).replace(/\.0$/,''));
  switch(id){
   case 'rescue':return L('{0}킬 복귀 · 대기 {1}초',l>=3?4:5,(8-l*.5).toFixed(1));
   case 'citizenArmor':return l===0?L('기본 1회 피격 희생'):L('{0}% 확률로 첫 피격 방어',Math.round(l*20));
   case 'citizenCrit':return L('크리티컬 {0}% · 피해 3배',l*3);
   case 'citizenPower':return L('시민 투척 피해 {0}',(.25+l*.05).toFixed(2));
   case 'bazookaPower':return L('바주카 피해 {0} · 반경 +{1}px',(8+l*.4).toFixed(1),Math.round(l*1.6));
   case 'bazookaReload':return L('발사 간격 {0}초',(3-l*.08).toFixed(2));
   case 'lastStand':return L('밀어내기 {0}px · {1}회/웨이브',standDistances[l],l>=5?3:l>=3?2:1);
   case 'poisonResist':return L('중독 누적량 -{0}%',l*6);
   case 'detox':return L('해독 {0}/초',(5.5*(1+l*.12)).toFixed(2));
   case 'recover':return L('회복 대기 {0}초',(2.35-l*.22).toFixed(2));
   case 'mental':return L('그로기 {0}초',(1.85-l*.1).toFixed(2));
   case 'comboFocus':return L('콤보 유지 {0}초',(6+l*.24).toFixed(2));
   case 'itemMagnet':return L('아이템 판정 +{0}px',l*4);
   case 'sweetSpot':return L('반사 폭 +{0}px',l*4);
  }
  return '';
 }
 function iconHTML(d){
  if(d.atlas!==undefined)return '<span class="zz-upgrade-icon zz-upgrade-bitmap" style="background-position:'+((d.atlas/7)*100).toFixed(4)+'% 50%" aria-hidden="true"></span>';
  const col=d.passiveIcon%7,row=Math.floor(d.passiveIcon/7);
  return '<span class="zz-upgrade-icon zz-passive-art" style="background-position:'+col*100/6+'% '+row*100+'%" aria-hidden="true"></span>';
 }
 function refresh(){
  const balance=$('upgrade-chip-count'),wallet=$('upgrade-wallet');
  if(balance)balance.textContent=state.chips.toLocaleString('ko-KR');
  if(wallet)wallet.textContent=state.chips.toLocaleString('ko-KR');
  const panel=$('upgrade-list');if(panel&&$('upgrade-dialog')?.open)renderList();
 }
 function renderDetail(){
  const d=map[selectedSkill]||defs[0];
  const n=level(d.id),max=n>=MAX_LEVEL,c=cost(d.id),affordable=state.chips>=c;
  const title=$('upgrade-detail-name'),rank=$('upgrade-detail-level');
  const current=$('upgrade-detail-current'),next=$('upgrade-detail-next'),buy=$('upgrade-detail-buy');
  const icon=$('upgrade-detail-icon'),flavor=$('upgrade-detail-joke');
  if(icon)icon.innerHTML=iconHTML(d);
  if(title)title.textContent=L(funnyNames[d.id]||d.name);
   if(flavor)flavor.textContent=L(detailJokes[d.id]||skillJokes[d.id]||'');
  const preview=Math.min(n+1,MAX_LEVEL);
  if(rank)rank.textContent=max?'MAX 5/5':'LV'+preview+'/5';
  const meter=$('upgrade-preview-pips');
  if(meter)meter.innerHTML=Array.from({length:MAX_LEVEL},(_,i)=>'<i class="'+(i<n?'filled':i<preview?'preview':'')+'"></i>').join('');
  if(current)current.textContent=example(d.id,n);
  if(next)next.textContent=max?L('성장 완료'):example(d.id,n+1);
  if(buy){
   buy.disabled=max||!affordable;
   if(buy.dataset)buy.dataset.shortfall=!max&&!affordable?L('칩 {0} 부족',c-state.chips):'';
   buy.textContent=max?L('MAX LEVEL'):L('강화 · {0} Z',c);
   buy.setAttribute('aria-label',L(d.name)+(max?L(' 최고 레벨'):L(' 강화 {0} Z-CHIP',c)));
  }
 }
 function renderList(){
  const list=$('upgrade-list');if(!list)return;
  // Each category distributes its available height among its own skills.
  list.innerHTML=GROUPS.map(group=>{
   const entries=defs.filter(d=>d.group===group.id).map(d=>{
    const n=level(d.id),max=n===MAX_LEVEL,selected=d.id===selectedSkill;
    const pips=Array.from({length:5},(_,i)=>'<i'+(i<n?' class="filled"':'')+'></i>').join('');
    return '<button type="button" class="zz-upgrade-card'+(selected?' selected':'')+
     '" data-select="'+d.id+'" aria-pressed="'+String(selected)+'"'+
     ' aria-label="'+L(d.name)+L(', 레벨 {0}/5, ',n)+(max?L('최대 강화'):L('다음 강화 {0} Z-CHIP',cost(d.id)))+'">'+
     iconHTML(d)+'<span class="zz-upgrade-compact-copy"><b>'+L(funnyNames[d.id]||d.name)+'</b>'+ '<small class="zz-upgrade-joke">'+L(skillJokes[d.id]||'')+'</small>'+
     '<span class="zz-upgrade-mini-level">LV'+n+'<span class="zz-upgrade-pips">'+pips+
     '</span></span></span></button>';
   }).join('');
   return '<section class="zz-upgrade-column zz-group-'+group.id+'" aria-label="'+L(group.subtitle)+'">'+
    '<h3><span>'+L(group.name)+'</span><small>'+L(group.subtitle)+'</small></h3>'+entries+'</section>';
  }).join('');
  renderDetail();
 }
 // v221: Decode all upgrade CSS images and original bitmap sprites before
 // opening the native dialog. The 9:16 upgrade artwork itself is unchanged.
 const UPGRADE_IMAGES=[
  'assets/ui/upgrade-sign-v198.webp',
  'assets/ui/upgrade-close-v198.webp',
  'assets/ui/upgrade-wallet-v198.webp',
  'assets/ui/upgrade-count-v198.webp',
  'assets/ui/upgrade-weapon-column-v198.webp',
  'assets/ui/upgrade-citizen-column-v198.webp',
  'assets/ui/upgrade-survival-column-v198.webp',
  'assets/ui/upgrade-weapon-tab-v198.webp',
  'assets/ui/upgrade-citizen-tab-v198.webp',
  'assets/ui/upgrade-survival-tab-v198.webp',
  'assets/ui/upgrade-weapon-row-v198.webp',
  'assets/ui/upgrade-citizen-row-v198.webp',
  'assets/ui/upgrade-survival-row-v198.webp',
  'assets/ui/upgrade-weapon-selected-v198.webp',
  'assets/ui/upgrade-citizen-selected-v198.webp',
  'assets/ui/upgrade-survival-selected-v198.webp',
  'assets/ui/upgrade-detail-v198.webp',
  'assets/ui/upgrade-gold-button-v198.webp',
  'assets/ui/upgrade-footer-v198.webp',
  'assets/ui/upgrade-spotlights-v198.webp',
  'assets/ui/upgrade-barrier-v198.webp',
  'assets/ui/upgrade-skyline-v200.webp',
  'assets/ui/upgrade-marquee-v200.webp',
  'assets/ui/passive-icons-v203.webp',
  'assets/ui/close-v203.webp',
  'assets/ui/purse-v203.webp',
  'assets/ui/chip-v203.webp',
  'assets/ui/promote-v203.webp',
  'assets/ui/upgrade-horde-v206.webp',
  'assets/ui/lamp-off-v206.webp',
  'assets/ui/lamp-on-v206.webp',
  'assets/ui/lamp-next-v206.webp',
  'assets/ip/item-icons-v56.png?v=56-clean-alpha-crates',
  'assets/ip/hero-idle-v55.png?v=55-approved-cast',
  'assets/ui/garage-v621/portraits-v757.webp?v=757',
  'assets/ip/v2/green_zombie.png',
  'assets/ip/v2/red_brain_cube.png'
 ];
 let upgradeAssetsReady=false,upgradeAssetsPromise=null,upgradeOpenBusy=false;
 function loadUpgradeImage(src){
  const Img=window.Image||(typeof Image==='function'?Image:null);
  if(!Img)return Promise.resolve(); // DOM-free regression test shim
  function attempt(){
   return new Promise((resolve,reject)=>{
    const img=new Img();let finished=false;
    const timer=setTimeout(()=>done(false),25000);
    function done(ok){
     if(finished)return;
     finished=true;clearTimeout(timer);
     img.onload=null;img.onerror=null;
     if(ok)resolve();else reject(new Error('Failed upgrade image: '+src));
    }
    img.onload=()=>{
     try{
      if(typeof img.decode==='function')Promise.resolve(img.decode()).then(()=>done(true),()=>done(false));
      else done(true);
     }catch{done(false)}
    };
    img.onerror=()=>done(false);
    img.src=src;
   });
  }
  return attempt().catch(()=>attempt());
 }
 function ensureUpgradeAssets(){
  if(upgradeAssetsReady)return Promise.resolve();
  if(!upgradeAssetsPromise){
   upgradeAssetsPromise=(async()=>{
    if(document.fonts&&typeof document.fonts.load==='function'){
     await document.fonts.load("12px 'Press Start 2P'");
     await document.fonts.ready;
    }
    await Promise.all(UPGRADE_IMAGES.map(loadUpgradeImage));
    upgradeAssetsReady=true;
   })().catch(error=>{upgradeAssetsPromise=null;throw error});
  }
  return upgradeAssetsPromise;
 }
 function upgradeLaunchState(state){
  const launch=$('upgrade-open');
  if(!launch)return;
  if(state){
   launch.dataset.upgradeLoad=state;
   launch.disabled=state==='loading';
   launch.setAttribute('aria-busy',String(state==='loading'));
  }else{
   delete launch.dataset.upgradeLoad;
   launch.disabled=false;
   launch.setAttribute('aria-busy','false');
  }
 }
 function open(){
  const modal=$('upgrade-dialog'),overlay=$('overlay');
  if(!modal||!overlay||overlay.hidden||!['selection','results'].includes(overlay.dataset.screen))return false;
  if(modal.open||upgradeOpenBusy)return true;
  // In DOM-free tests there is no Image constructor, so keep old sync logic.
  if(!window.Image&&typeof Image!=='function'){
   selectedSkill='dual';renderList();refresh();modal.showModal();return true;
  }
  const loader=window.ZZModeLoading;
  if(loader?.beginMenu&&!loader.beginMenu('upgrade'))return false;
  upgradeOpenBusy=true;
  upgradeLaunchState('loading');
  loader?.phase?.(34);
  ensureUpgradeAssets().then(async()=>{
   // Do not open if the player began a run during the download.
   if(overlay.hidden||!['selection','results'].includes(overlay.dataset.screen)||modal.open)return;
   selectedSkill='dual';renderList();refresh();
   loader?.phase?.(67);
   if(loader?.finish)await loader.finish();
   if(overlay.hidden||!['selection','results'].includes(overlay.dataset.screen)||modal.open)return;
   modal.showModal();
   upgradeLaunchState(null);
  }).catch(error=>{
   console.warn('Upgrade resources not ready:',error);
   upgradeLaunchState('error'); // retry on next tap, no incomplete modal
  }).finally(()=>{
   loader?.endMenu?.('upgrade');void window.ZZScreenFX?.reveal?.();
   upgradeOpenBusy=false;
   if($('upgrade-open')?.dataset.upgradeLoad==='loading')upgradeLaunchState(null);
  });
  return true;
 }
 function close(){const modal=$('upgrade-dialog');if(modal?.open)modal.close()}
 function initUI(){
  const launch=$('upgrade-open'),dialog=$('upgrade-dialog'),list=$('upgrade-list');
  if(!launch||!dialog||!list)return;
  launch.addEventListener('click',open);
  $('upgrade-close')?.addEventListener('click',close);
  list.addEventListener('click',event=>{
   const card=event.target.closest?.('button[data-select]');
   if(!card||!map[card.dataset.select])return;
   selectedSkill=card.dataset.select;renderList();
   list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  });
  $('upgrade-detail-buy')?.addEventListener('click',()=>{
   if(purchase(selectedSkill)){
    const button=$('upgrade-detail-buy');
    button.classList.remove('bought');
    void button.offsetWidth;
    button.classList.add('bought');
   };
  });
  document.addEventListener?.('zz-language-change',()=>{if(dialog.open)renderList();});
  refresh();
 }
 if(typeof document!=='undefined')initUI();
 window.ZZProgression={
  goals,missions,claimGoal,records,finishRun,endlessRank,endlessRanks,endlessRevision:()=>endlessRevision,repairEndlessOffer,commitEndlessGrowth,checkpoint,saveCheckpoint,resumeRun,suspendRun,hasActiveCheckpoint,queueClearCheckpoint,
  version:1,garage,garageAction,modeUnlocked,pendingModeUnlock,modeNew,acknowledgeModeUnlock,visitMode,MODE_UNLOCK_STAGE,MODE_UNLOCK_FROM,defs,level,chips,cost,purchase,startRun,grant,refresh,open,
  duration,fireProfile,rescueKills,rescueAbsent,citizenGuardChance,citizenCriticalChance,citizenDamage,
  bazookaDamage,bazookaRadiusBonus,bazookaInterval,lastStandDistance,lastStandUses,
  poisonFactor,detoxRate,poisonGrace,groggySeconds,comboSeconds,pickupWidth,paddleBonus,
  debug:()=>({chips:state.chips,levels:{...state.levels},runKey,claims:Object.keys(state.claims).length})
 };
})();
