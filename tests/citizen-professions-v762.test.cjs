'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/game.js','utf8');
const noop=()=>{},els={};
const cctx=new Proxy({},{get:(obj,key)=>obj[key]??noop,set:(obj,key,val)=>(obj[key]=val,true)});
function el(id){return els[id]??={hidden:false,innerHTML:'',textContent:'',style:{setProperty:noop},onclick:noop,
 setAttribute:noop,addEventListener:noop,getContext:()=>cctx,
 getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop};}
const sandbox={document:{getElementById:el,addEventListener:noop},navigator:{},
 window:{addEventListener:noop},localStorage:{getItem:()=>null,setItem:noop},
 requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,Math,console,Path2D:class{},assert};
vm.createContext(sandbox);
vm.runInContext(source+`
{
 start('campaign');serve();mode='playing';runMode='campaign';
 window.ZZCitizenCast18={ready:true,sheets:Array.from({length:18},()=>({})),cell:128};
 for(let i=0;i<citizens.length;i++){const p=citizens[i];p.identity=i;p.alive=true;p.dying=0;p.absent=0;p.supportTime=0;p.guardSpent=false;p.guardUntil=0}
 balls=[newBall()];balls[0].held=false;
 poison=0;groggyTime=0;
 assert.equal(CITIZEN_PROFESSION_RULES.length,18);assert.equal(new Set(CITIZEN_PROFESSION_RULES.map(r=>r.id)).size,18);assert.equal(new Set(CITIZEN_PROFESSION_RULES.map(r=>r.icon)).size,18);
 const [office,chef,backup,police]=citizenProfessionStates;
 for(const m of ['campaign','mini','fortress','endless']){
  resetCitizenProfessionSupport();runMode=m;updateCitizenProfessions(.25);
  assert(citizenProfessionStates.every(p=>p.charge===.25),m+' must charge once served');
 }
 resetCitizenProfessionSupport();runMode='soccer';updateCitizenProfessions(40);
 assert(citizenProfessionStates.every(p=>p.charge===0),'Soccer excluded');
 runMode='campaign';balls[0].held=true;updateCitizenProfessions(40);
 assert(citizenProfessionStates.every(p=>p.charge===0),'no serve, no charge');
 balls[0].held=false;mode='paused';updateCitizenProfessions(40);
 assert(citizenProfessionStates.every(p=>p.charge===0),'paused, no charge');
 mode='playing';updateCitizenProfessions(8);citizens[16].alive=false;
 updateCitizenProfessions(8);assert.equal(police.charge,8);
 citizens[16].alive=true;updateCitizenProfessions(6);assert.equal(police.charge,14);
 window.ZZCitizenCast18=null;resetCitizenProfessionSupport();updateCitizenProfessions(60);
 assert(citizenProfessionStates.every(p=>p.charge===0),'fallback art cannot be mislabeled');
 window.ZZCitizenCast18={ready:true,sheets:Array.from({length:18},()=>({})),cell:128};
 resetCitizenProfessionSupport();
 // Real guard entry point: stock guard unchanged; the office spends a separate charge.
 office.charge=18;const ally=citizens[2];assert(tryCitizenGuard(ally));assert.equal(office.uses,1);
 assert.equal(office.charge,0);assert.equal(ally.guardSpent,false);
 clock+=.36;office.charge=18;citizens[0].alive=false;assert(!tryCitizenGuard(ally));
 citizens[0].alive=true;assert(tryCitizenGuard(ally));assert.equal(office.uses,2);
 clock+=.36;office.charge=18;assert(!tryCitizenGuard(ally),'guard capped at two/stage');
 // Chef cannot clear groggy, uses only a meaningful 15-point detox.
 chef.charge=16;poison=40;groggyTime=1;updateCitizenProfessions(.01);assert.equal(poison,40);
 groggyTime=0;updateCitizenProfessions(.01);assert.equal(poison,25);assert.equal(chef.uses,1);
 chef.charge=16;poison=3;updateCitizenProfessions(.01);assert.equal(chef.uses,1);
 // Grandmother reuses the exact existing unique identity allocator.
 backup.charge=26;citizens[4].alive=false;citizens[4].absent=20;citizens[4].dying=0;
 updateCitizenProfessions(.01);assert(citizens[4].alive);assert.equal(backup.uses,1);
 assert.equal(new Set(citizens.filter(p=>p.alive).map(p=>p.identity)).size,18);
 backup.charge=26;citizens[5].alive=false;citizens[5].absent=20;citizens[5].dying=0;
 updateCitizenProfessions(.01);assert.equal(citizens[5].alive,false,'backup capped at once/stage');
 // The actual crowd update launches just one old-style projectile; the
 // chosen leading target receives +.75 instead of spawning new particles.
 resetCitizenProfessionSupport();police.charge=14;crowdTimer=0;junk=[];
 const front=foes.reduce((a,z)=>a.y+a.h>=z.y+z.h?a:z);front.hp=front.max=10;
 updateCrowd(.001);
 assert.equal(junk.length,1);assert.equal(junk[0].sx,citizens[16].x);assert.equal(junk[0].target,front);
 assert.equal(junk[0].professionBonus,.75);assert.equal(police.uses,1);assert.equal(citizens[16].supportTime,.88);assert.equal(junk[0].duration,1.4);
 const before=front.hp;updateCrowd(1.41);assert.equal(front.hp,before-1);
 // Ordinary throws still run without the role, bonus and projectile count unchanged.
 citizens[16].alive=false;crowdTimer=0;junk=[];police.charge=14;updateCrowd(.001);
 assert.equal(junk.length,1);assert.equal(junk[0].professionBonus,0);assert.equal(police.uses,1);
 // New compact role cue is separate from legacy speech localization and
 // remains readable with FX disabled in each of the three game languages.
 const cueText=[];g.fillText=(text)=>cueText.push(text);fxEnabled=false;
 citizenRoleArt[0]={complete:true,naturalWidth:896};citizenRoleArt[1]={complete:true,naturalWidth:640};
 let draws=0;g.drawImage=()=>draws++;citizenRoleCues.length=0;
 for(const role of citizenProfessionStates){useCitizenProfession(role,citizens[role.rule.id]);}
 drawCitizenProfessionCue();assert.equal(draws,4);assert.equal(cueText.length,0);
 resetCitizenProfessionSupport();for(const role of citizenProfessionStates)role.charge=role.rule.seconds;
 for(const citizen of citizens)citizen.alive=true;
 // Verify actual role effects and identity-gated activation independently.
 killCombo=3;killTimer=.4;updateExtraCitizenRoles();assert(killTimer>1.5);
 groggyTime=1;updateExtraCitizenRoles();assert.equal(groggyTime,.55);groggyTime=0;
 car=225;target=270;updateExtraCitizenRoles();assert.equal(citizenDriveRate,1.07);
 active.power=.3;updateExtraCitizenRoles();assert.equal(active.power,1.3);
 assert(citizenPickupRange({x:car+70}));assert.equal(citizenRoleById[2].uses,1);
 // Each remaining effect is exercised via actual production helper or event.
 const citizenVictim=citizens[7];office.uses=office.rule.cap;citizenVictim.guardUntil=0;
 assert.equal(defeatCitizenByTrash(citizenVictim),false);assert(citizenVictim.alive);assert.equal(citizenRoleById[3].uses,1);
 let front2=frontCitizenRoleTarget();front2.y=250;front2.trashStopUntil=0;
 citizenRoleById[1].uses=2;citizenRoleById[4].uses=1;citizenRoleById[5].uses=2;citizenRoleById[6].uses=2;
 updateExtraCitizenRoles();assert(front2.trashStopUntil>clock);assert.equal(citizenRoleById[8].uses,1);
 citizenRoleById[8].uses=2;front2.y=300;delete active.slow;
 updateExtraCitizenRoles();assert.equal(citizenTempoRate,.9);assert.equal(citizenRoleById[10].uses,1);
 const priorPoison=poison;poison=0;groggyTime=0;blockHostileShot({type:'trash',enemyScale:1},225,600);
 assert.equal(citizenRoleById[12].uses,1);assert(poison>0&&poison<20);
 // Real hit differential at the same unarmored target and RNG.
 const z=front2,oldRand=Math.random;Math.random=()=>.9999;active={};z.hp=z.max=100;const hp=z.hp;
 hit(z,null,false);const boosted=hp-z.hp;const hp2=z.hp;citizenRoleById[7].uses=citizenRoleById[7].rule.cap;
 hit(z,null,false);assert(Math.abs(boosted-(hp2-z.hp)-.4)<1e-8);
 const savedItems=items;items=[];stageLootCount=0;stageLootKinds=[];recentLootKinds=[];z.boss=false;z.max=10;
 drop(z);assert.equal(citizenRoleById[11].uses,1);assert.equal(items.length,1);items=savedItems;Math.random=oldRand;
 const savedF=foes;foes=[z];z.y=360;z.x=200;z.w=z.h=30;z.trashStopUntil=0;citizenRoleById[10].uses=1;
 const priorY=z.y;updateExtraCitizenRoles();assert.equal(z.y,priorY-12);assert.equal(citizenRoleById[14].uses,1);foes=savedF;
 const rebound=newBall(car+25,610,100,400,false);assert(carCollision(rebound,8,car,car+25,570,car));assert.equal(citizenRoleById[17].uses,1);assert(rebound.vy<0);
 // Real update sees the lost last ball, then provides a held serve instead of ending.
 const savedBalls=balls;balls=[newBall(225,H+35,0,400,false)];lives=1;update(.016);assert.equal(lives,1);assert(balls[0].held);assert.equal(citizenRoleById[9].uses,1);balls=savedBalls;
 for(const s of citizenProfessionStates){s.charge=s.rule.seconds;s.uses=0;const actor=citizens.find(p=>p.identity===s.rule.id);actor.alive=false;assert(!citizenProfessionReady(s));actor.alive=true;assert(citizenProfessionReady(s));}
 // Count fixed-cost role update under a worst-case horde; real FPS is separate.
 const savedFoes=foes,savedRun=runMode;runMode='endless';foes=Array.from({length:144},(_,i)=>({...front2,x:i%18*24,y:120+Math.floor(i/18)*22,hp:10,boss:false}));for(const s of citizenProfessionStates){s.uses=0;s.charge=0;}
 let saved=balls;balls=Array.from({length:6},()=>({...newBall(),held:false}));for(let i=0;i<1200;i++)updateCitizenProfessions(1/60);balls=saved;foes=savedFoes;runMode=savedRun;

 const frozen=citizenProfessionStates.map(p=>p.charge);mode='paused';updateCitizenProfessions(9);
 assert.deepEqual(citizenProfessionStates.map(p=>p.charge),frozen);
 mode='playing';rack();assert(citizenProfessionStates.every(p=>p.charge===0&&p.uses===0));
 assert.equal(citizenProfessionCue,null);assert.equal(citizenRoleCues.length,0);
}
`,sandbox);
console.log('PASS v766: 18 distinct live effect paths, all four non-Soccer modes, exact identity/paused/held gating, caps, 144-enemy/6-ball role update stress and stage reset');
