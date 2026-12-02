'use strict';
window.ZZCrane=(()=>{
 const LANES=5,W=400,H=480,FLOOR=387,STEP=53;
 const starters=['ace','ruby','liam'];
 const tiers={ace:0,ruby:0,liam:0,mechanic:1,luna:1,bunny:1,zero:2,riot:2,yuki:2,peach:2,glitch:2,bluff:2,scarlet:3};
 const tier=id=>tiers[id]??2;
 function shuffle(list,rng){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function migrate(data,roster){
  const ids=roster.map(h=>h.id);
  if(!Array.isArray(data.craneOwned))data.craneOwned=ids.filter((id,i)=>starters.includes(id)||(id==='mechanic'&&data.mechanic)||Number(data.xp?.[i])>0||Object.keys(data.loads?.[i]||{}).length>0);
  data.craneOwned=[...new Set([...starters.filter(id=>ids.includes(id)),...data.craneOwned])];
  if(data.mechanic&&!data.craneOwned.includes('mechanic'))data.craneOwned.push('mechanic');
  return data;
 }
 const owned=(data,id)=>starters.includes(id)||!!data?.craneOwned?.includes(id)||(id==='mechanic'&&!!data?.mechanic);
 function makeBoard(roster,rng=Math.random,round=1){
  const ids=roster.map(h=>h.id),lanes=Array.from({length:LANES},()=>[]),order=shuffle([0,1,2,3,4],rng);
  let n=0;
  const put=(lane,id)=>lanes[lane].push({id,serial:round+'-'+n++,dx:Math.round((rng()-.5)*14),angle:(rng()-.5)*.28});
  const deep=shuffle(ids.filter(id=>tier(id)>=2),rng).sort((a,b)=>tier(b)-tier(a));
  deep.forEach((id,i)=>put(order[i%LANES],id));
  shuffle(ids.filter(id=>tier(id)===1),rng).forEach((id,i)=>put(order[i%LANES],id));
  const common=shuffle(ids.filter(id=>tier(id)===0),rng),fill=common.length?common:ids;
  for(let lane=0;lane<LANES;lane++){while(lanes[lane].length<3)put(lane,fill[(lane+lanes[lane].length)%fill.length]);put(lane,fill[lane%fill.length])}
  return {version:1,round,lanes,last:null,attempts:0};
 }
 const empty=b=>!b||b.lanes.every(l=>!l.length);
 function valid(b,roster){const ids=new Set(roster.map(h=>h.id));return b?.version===1&&Array.isArray(b.lanes)&&b.lanes.length===LANES&&b.lanes.every(l=>Array.isArray(l)&&l.every(d=>d&&ids.has(d.id)&&Number.isFinite(d.dx)&&Number.isFinite(d.angle)))}
 function position(d,lane,level){return {x:52+lane*74+d.dx,y:FLOOR-level*STEP}}
 function exposed(b){return b.lanes.flatMap((l,lane)=>{if(!l.length)return [];const level=l.length-1,d=l[level];return [{...d,lane,level,...position(d,lane,level)}]})}
 function target(b,x){if(!Number.isFinite(x))return null;return exposed(b).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)||b.level-a.level)[0]||null}
 const tolerance=id=>[23,18,13,10][tier(id)]||13;
 function grab(data,roster,x){
  if(!Number.isFinite(x)||x<28||x>372||!valid(data.crane,roster)||empty(data.crane)||!Number.isInteger(data.tickets)||data.tickets<1)return undefined;
  const b=data.crane,hit=target(b,x),caught=!!hit&&Math.abs(hit.x-x)<=tolerance(hit.id);
  data.tickets--;b.attempts=(b.attempts||0)+1;
  const result={serial:b.attempts,x,target:hit,caught:null,newHero:false};
  if(caught){const d=b.lanes[hit.lane].pop(),i=roster.findIndex(h=>h.id===d.id),wasOwned=owned(data,d.id);
   result.caught=d.id;result.newHero=!wasOwned;
   if(!wasOwned){data.craneOwned.push(d.id);if(d.id==='mechanic')data.mechanic=true}
   else{data.badges=(data.badges||0)+1;data.xp[i]=(data.xp[i]||0)+1}
  }
  b.last=result;return 0;
 }
 function modify(data,action,id,roster,rng=Math.random){
  migrate(data,roster);
  if(action==='crane-init'){if(valid(data.crane,roster)&&!empty(data.crane))return undefined;data.crane=makeBoard(roster,rng,(data.crane?.round||0)+1);return 0}
  if(action==='crane-grab')return grab(data,roster,Number(id));
 }
 return {LANES,W,H,FLOOR,STEP,tier,owned,migrate,makeBoard,valid,empty,position,exposed,target,tolerance,modify};
})();