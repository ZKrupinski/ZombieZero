/* Run with node tools/simulate-career.cjs. Deterministic pacing probes, not
   forecasts. Each run starts at stage 1. No random prizes, ads or purchases. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {join}=require('node:path');
const roster='ace ruby liam mechanic scarlet luna bunny zero riot yuki peach'.split(' ').map(id=>({id}));
function simulate(clears){
 let day=0;
 class Clock extends Date{
  constructor(...args){super(...(args.length?args:[2026,0,5+day,12]))} // Start on a Monday.
 }
 const context=vm.createContext({Date:Clock,window:{},document:{getElementById:()=>null},
  localStorage:{getItem:()=>null,setItem:()=>{}}});
 for(const script of ['crane','garage','season','progression']){
  vm.runInContext(fs.readFileSync(join(__dirname,'../dist',script+'.js'),'utf8'),context);
 }
 const {ZZProgression:p,ZZGarage:g,ZZCrane:c}=context.window;
 g.configureRoster(roster);g.enableCrane();
 // Model a completed empty grab, leaving award logic, ownership, credits,
 // upgrade prices, deadlines and objective checks in the game itself.
 const modify=c.modify;
 c.modify=(draft,action,...args)=>{
  if(action!=='crane-grab')return modify(draft,action,...args);
  assert(draft.craneCredits>0);draft.craneCredits--;
  draft.crane={last:{kind:'grab',rewards:[]}};
  return 0;
 };
 const owned=()=>p.garage().craneOwned.length;
 let spent=0,levels=0,attempts=0,allOwnedDay=null;
 function spend(){
  // Re-evaluate until all recursive grants (e.g. level -> coins -> roster)
  // and affordable skill levels are exhausted.
  for(;;){
   const goal=[...p.goals(),...p.missions()].find(m=>m.ready);
   if(goal){assert(p.claimGoal(goal.id));continue}
   const best=p.defs.filter(d=>p.cost(d.id)>0).sort((a,b)=>p.cost(a.id)-p.cost(b.id))[0];
   if(best&&p.cost(best.id)<=p.chips()){
    spent+=p.cost(best.id);levels++;assert(p.purchase(best.id));continue;
   }
   if(!p.garage().tickets)break;
   assert(p.garageAction('crane-insert',null,0));
   assert(p.garageAction('crane-grab',null,0));
   attempts++;
   if(owned()===roster.length&&!allOwnedDay)allOwnedDay=day+1;
  }
 }
 for(;day<30;day++){
  p.startRun('campaign');
  for(let stage=1;stage<=clears;stage++){
   if(stage%3===0)assert(p.grant('boss',stage,25));
   assert(p.grant('wave',stage,10,0));
  }
  p.finishRun(clears*100,0,'ace');
  spend();
  if([1,7,30].includes(day+1)){
   console.log([clears,day+1,spent+p.chips(),levels,attempts,owned(),g.mastery(p.garage().xp[0])].join('\t'));
  }
 }
 if(clears<5)assert.equal(owned(),3);
 else assert.equal(owned(),roster.length);
 if(clears===5)assert(allOwnedDay>=20&&allOwnedDay<=30,'steady players gain a gradual route, not instant collection');
 if(allOwnedDay)console.log('Full roster on day '+allOwnedDay);
}
console.log('Stages\tDay\tChips\tLevels\tPlays\tDrivers\tMastery');
for(const clears of [2,5,10])simulate(clears);
