/* Device-local calendar. Use calendar dates (including Monday starts), not
   fixed-duration timers. Save counters in the same transaction as the event. */
'use strict';
window.ZZSeason=(()=>{
 const missions=[
  ['day','wave',2,'tickets',1],
  ['day','grab',1,'chips',5],
  ['week','wave',15,'tickets',4],
  ['week','boss',3,'chips',20]
 ];
 const pad=n=>String(n).padStart(2,'0');
 function periods(now=new Date()){
  const year=now.getFullYear(),month=now.getMonth(),day=now.getDate();
  const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const monday=new Date(year,month,day-(now.getDay()+6)%7);
  return {day:key(now),week:key(monday),month:key(now).slice(0,7)};
 }
 function bucket(data,period,id){
  const saved=data.calendar?.[period];
  // Do not reopen past rewards when the local date moves backwards.
  if(/^\d{4}-\d{2}-\d{2}$/.test(saved?.id)&&saved.id>=id&&saved.counts&&saved.claimed)return saved;
  return {id,counts:{},claimed:{}};
 }
 function track(data,event,now){
  const keys=periods(now);
  for(const [period,kind,target] of missions){
   if(kind!==event)continue;
   const part=bucket(data,period,keys[period]);
   part.counts[kind]=Math.min(target,(part.counts[kind]||0)+1);
   (data.calendar??={})[period]=part;
  }
 }
 function goals(data,now){
  const keys=periods(now);
  return missions.map(([period,type,target,currency,amount])=>{
   const part=bucket(data,period,keys[period]);
   const value=part.counts[type]||0,done=!!part.claimed[type];
   return {period,type,target,currency,amount,value,done,ready:!done&&value>=target,id:period+'-'+part.id+'-'+type};
  });
 }
 function claim(data,goal){
  const part=data.calendar[goal.period];
  data.calendar={...data.calendar,[goal.period]:{...part,claimed:{...part.claimed,[goal.type]:true}}};
 }
 // One personal best per driver and mode. Retain the previous month's
 // winners as a target, independent of the permanent top-five table.
 function board(data,now){
  const id=periods(now).month;
  const saved=/^\d{4}-\d{2}$/.test(data.season?.id)&&data.season.rows&&data.season.winners?data.season:null;
  if(saved?.id>=id)return saved;
  const winners={};
  if(saved){
   const [year,month]=id.split('-').map(Number);
   if(saved.id===periods(new Date(year,month-2,1)).month)
    for(const [mode,rows] of Object.entries(saved.rows))winners[mode]=rows[0];
  }
  return {id,winners,rows:{},stamps:[]};
 }
 function record(data,mode,row,compare,now){
  const season=board(data,now),rows=season.rows[mode]||[];
  // A completed stage counts even if this run misses the driver's high score.
  // Replaying with the same driver in a second mode never adds a second stamp.
  if(row.clears>0){
   season.stamps??=[];
   if(!season.stamps.includes(row.hero))season.stamps.push(row.hero);
  }
  const previous=rows.find(r=>r.hero===row.hero);
  if(previous&&compare(row,previous)>=0)return 0;
  const sorted=rows.filter(r=>r!==previous);
  sorted.push(row);sorted.sort(compare);
  season.rows[mode]=sorted;
  data.season=season;
  return sorted.indexOf(row)+1;
 }
 return {periods,goals,track,claim,board,record};
})();
