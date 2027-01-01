'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math,performance:{now:()=>Date.now()}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/crane.js','utf8'),ctx);vm.runInContext(fs.readFileSync('dist/garage.js','utf8'),ctx);
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,roster=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'].map(id=>({id}));
G.configureRoster(roster);G.enableCrane();
// Procedural test fixtures only; production registers alpha from original sprite pixels.
assert(!C.masksReady(roster));
for(const h of [...roster,...C.ZOMBIES]){
 const alpha=new Uint8Array(C.MASK*C.MASK);
 for(let y=0;y<C.MASK;y++)for(let x=0;x<C.MASK;x++){
  const size=C.dollSize(h.id)/C.ART,xx=(x-47.5)/size,yy=(y-47.5)/size;
  if((Math.abs(xx)<21&&yy>-36&&yy<7)||(Math.abs(xx)<34&&yy>3&&yy<32)||(xx<-23&&xx>-36&&yy>-22&&yy<5)||(h.id==='bunny'&&yy<-31&&yy>-42&&Math.abs(Math.abs(xx)-12)<4))alpha[y*C.MASK+x]=255;
 }
 C.registerMask(h.id,alpha);
}
assert(C.masksReady(roster));
assert(C.material('z_big_zombie').mass>C.material('z_green_zombie').mass,'large doll has greater mass');
assert(C.material('z_trash-bag').friction>C.material('z_water-bottle').friction,'bag grips better than smooth bottle');
const hole=new Uint8Array(C.MASK*C.MASK);
for(let y=25;y<71;y++)for(let x=25;x<71;x++)if(x<40||x>55||y<40||y>55)hole[y*C.MASK+x]=255;
C.registerMask('hole',hole);
assert(C.distance({id:'hole',x:100,y:100,a:0},100,100)>5,'transparent hole is not solid');
assert(C.distance({id:'hole',x:100,y:100,a:0},80,100)<0,'opaque contour is solid');

let d=G.blank();d.tickets=40;d.craneCredits=1;assert(G.isOwned(0,d));assert(!G.isOwned(4,d));
const legacy={mechanic:true,xp:[0,0,0,0,0,7],loads:[],badges:2,tickets:3};G.expandRoster(legacy);
assert(G.isOwned(3,legacy)&&G.isOwned(5,legacy));assert(!G.isOwned(4,legacy));
assert.equal(G.modify(d,'radio',null,0,0),undefined);
let seed=143;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
d.crane=C.makeBoard(roster,rng,1,null,C.stockPolicy(d,roster));
assert(C.valid(d.crane,roster));assert(d.crane.bodies.length<=C.BOARD_SIZE&&d.crane.bodies.length>=22);assert(Math.min(...d.crane.bodies.flatMap(b=>C.points(b).map(p=>p.y)))>=C.PILE_TOP-1,'clear overhead travel zone');
assert(d.crane.bodies.some(b=>C.isZombie(b.id))&&d.crane.bodies.some(b=>!C.isZombie(b.id)),'mixed stock');
assert(new Set(d.crane.bodies.map(b=>b.id)).size<d.crane.bodies.length,'duplicates allowed');
const stockHeroes=roster.map(h=>h.id),stockZombies=C.ZOMBIES.map(z=>z.id);
const commonOnly=C.stockIds(stockHeroes,stockZombies,26,()=>0);
assert.equal(commonOnly.length,26);
assert(commonOnly.every(id=>C.stockTier(id)===0),'rare dolls can be completely absent');
let stockSeed=7621;const stockRng=()=>((stockSeed=(Math.imul(stockSeed,1664525)+1013904223)>>>0)/4294967296);
const heroFreq=[0,0,0,0],zombieFreq=[0,0,0];let noLegend=0,withLegend=0;
for(let n=0;n<1000;n++){const ids=C.stockIds(stockHeroes,stockZombies,26,stockRng);assert.equal(ids.length,26);for(const id of ids)(C.isZombie(id)?zombieFreq:heroFreq)[C.stockTier(id)]++;if(ids.includes('scarlet'))withLegend++;else noLegend++;}
assert(noLegend>700&&withLegend>40,'legendary stock is optional, not guaranteed');
assert(heroFreq[0]>heroFreq[1]&&heroFreq[1]>heroFreq[2]&&heroFreq[2]>heroFreq[3]);
assert(zombieFreq[0]>zombieFreq[1]&&zombieFreq[1]>zombieFreq[2]);assert.equal(C.dollSize('z_green_zombie'),C.ART*2/3);
assert(new Set(d.crane.bodies.map(b=>Math.floor(b.y/55))).size>=3,'multiple physical layers');
assert(new Set(d.crane.bodies.map(b=>Math.round(b.x))).size>10,'no lane positions');
assert(d.crane.bodies.some(b=>Math.abs(b.a)>.05),'bodies rotate while piling');assert(d.crane.bodies.every(b=>Math.abs(b.a)<=.82),'bounded tilt');
assert(C.shapes('bunny').length>C.shapes('ace').length,'character-specific pixel contours');
assert.equal(C.W,500);assert.equal(C.H,600);assert.equal(C.FLOOR,534);assert.equal(C.ART,84);const prior=JSON.stringify(d.crane);
assert.equal(G.modify(d,'crane-init',null,0,0),undefined);assert.equal(JSON.stringify(d.crane),prior);
const single={version:C.BOARD_VERSION,round:1,bodies:[{id:'mechanic',serial:'fixture',x:240,y:500,a:0,vx:0,vy:0,w:0}],kicks:3,attempts:0,last:null};
const miss=C.simulate(single,{kind:'grab',x:140,depth:520},true);
assert.equal(miss.caught.length,0,'off-center jaw misses');
assert.equal(miss.frames.at(-1).claw.rail,43,'empty claw returns to the upper-left home rail');
assert.equal(miss.frames.at(-1).claw.x,43,'empty claw head returns home');
assert(miss.frames.some(f=>!f.claw.active&&f.claw.y>56&&f.claw.rail<140&&f.claw.rail>43),'empty claw moves left during ascent');
assert.equal(miss.frames.at(-1).claw.y,56,'ready at rail height');
assert.equal(miss.frames.at(-1).claw.tilt,0,'empty head settles at home');
assert(miss.frames.some(f=>f.claw.phase==='emptyReturn'),'miss return state exposed to audio');
assert(miss.frames.length-miss.frames.findLastIndex(f=>f.claw.active)<25,'grounded miss recovers in under 25 playback frames');
const common={...single,bodies:[{...single.bodies[0],id:'ace',y:502}]};
const cmd={kind:'grab',x:240,depth:520};
const hit=C.simulate(common,cmd,true);
assert.equal(JSON.stringify(d.crane),prior,'preview cannot mutate inventory');
assert.equal(hit.caught.length,1,'centered physical grip delivers through chute');
assert(hit.frames.length>80&&hit.frames.some(f=>f.claw.y>100));
assert.equal(hit.board.bodies.length,0);
const selected=C.aimTarget(common,240,520);assert.equal(selected.serial,'fixture');
const descending=hit.frames.filter(f=>!f.claw.active&&f.claw.y<350&&f.claw.x===240).slice(0,30);
assert(descending.length>5);for(const f of descending)assert.equal(JSON.stringify(f.bodies),JSON.stringify(descending[0].bodies),'no movement before actual contact');
const two={...common,bodies:[{...common.bodies[0],id:'ace',serial:'wanted'},{id:'ruby',serial:'other',x:312,y:499,a:0,vx:0,vy:0,w:0}]};
const aimed=C.aimTarget(two,240,520);assert.equal(aimed.serial,'wanted');
const twoResult=C.simulate(two,cmd,true);
assert(twoResult.caught.every(id=>id==='ace')&&twoResult.board.bodies.some(b=>b.serial==='other'),'a neighbor that did not cross the chute stays in the pile');
const kicked=C.simulate(d.crane,{kind:'kick',x:240,dir:1});
assert(kicked.board.bodies.some((b,i)=>Math.hypot(b.x-d.crane.bodies[i].x,b.y-d.crane.bodies[i].y)>10),'meaningful kick displacement');
// Distal contact geometry is shared with the UI. Long tapered fingers
// must never capture a body that touches only the hub or an empty space.
const f=C.finger({x:240,y:100,gap:C.OPEN_GAP},1);
assert(f.at(-1).r<f[0].r/3);
assert.equal(C.gripKind({x:240,y:100,gap:30},common.bodies[0]),null);
const pin=C.simulate(common,{kind:'grab',x:230,depth:520},true);
assert.equal(pin.caught.length,1);assert.equal(pin.gripMode,'pinch');
assert.equal(hit.gripMode,'pinch');
const off=C.simulate(common,{kind:'grab',x:300,depth:520},true);
assert.equal(off.caught.length,0);
assert(C.jaws({x:240,y:100,gap:35,active:true}).some(p=>p.tip));
const escapeCandidates=[225,230,240,250,260].map(x=>C.simulate({...common,attempts:3,bodies:[{...common.bodies[0],id:'scarlet',a:.65,y:489}]},{kind:'grab',x,depth:520},true));
assert(escapeCandidates.some(r=>r.struggled&&r.frames.some(f=>f.bodies.some(v=>Math.abs(v.wriggle||0)>.25))),'rarity escape plays visibly in the held doll');
const idleBefore=JSON.stringify(d.crane.bodies),coins=d.tickets,kicks=d.crane.kicks;
assert.equal(G.modify(d,'crane-wiggle',{kind:'wiggle',x:240},0,0),0);
assert.notEqual(JSON.stringify(d.crane.bodies),idleBefore);assert.equal(d.tickets,coins);assert.equal(d.crane.kicks,kicks);
assert.equal(C.DESCEND_GAP,42);
const descent=hit.frames.filter(f=>!f.claw.active&&f.claw.x===240&&f.claw.y<347);
assert(descent[0].claw.leftGap< C.CLOSED_GAP+1,'starts nearly fully closed');
assert(descent.some(f=>f.claw.leftGap>20&&f.claw.leftGap<42),'progressive opening during descent');
assert(descent.every((f,i)=>i===0||f.claw.leftGap>=descent[i-1].claw.leftGap),'no premature closing');
assert.equal(hit.frames.at(-1).claw.leftGap,C.CLOSED_GAP);
assert.equal(hit.frames.at(-1).claw.rightGap,C.CLOSED_GAP);
assert(hit.frames.some(f=>!f.claw.active&&f.claw.y>100&&f.claw.leftGap===42&&f.claw.rightGap===42),'claw opens wider during descent');
const obstructed={...common,bodies:[...common.bodies,{id:'ruby',serial:'neighbor',x:165,y:475,a:0,vx:0,vy:0,w:0}]};
const blocked=C.simulate(obstructed,cmd,true);
assert(blocked.caught.every(id=>id==='ace')&&blocked.board.bodies.some(v=>v.serial==='neighbor'),'an obstacle still in the pile cannot be awarded');
assert(blocked.frames.some(f=>!f.claw.active&&f.claw.pileTouched),'physical contact before closing');
const edge=C.simulate(common,{...cmd,x:C.MAX_X,rail:C.MAX_X,pivotX:C.MAX_X,tilt:-.35},true);
const edgeDown=edge.frames.slice(0,edge.frames.findIndex(f=>f.claw.active));
assert(edgeDown.length>10&&edgeDown.some(f=>f.claw.y>200),'right edge descends');
assert(edgeDown.every((f,i)=>!i||f.claw.y>=edgeDown[i-1].claw.y-1e-6),'never retract on descent at right wall');
const pile=blocked.frames.slice(0,blocked.frames.findIndex(f=>f.claw.active));
assert(pile.some(f=>f.bodies.some(v=>v.serial==='neighbor'&&(Math.abs(v.x-165)>2||Math.abs(v.a)>.05))),'descending jaw physically moves neighboring dolls');
const crowded={...common,bodies:[...common.bodies,{...common.bodies[0],id:'ruby',serial:'left',x:192,y:470},{...common.bodies[0],id:'liam',serial:'right',x:288,y:470},{...common.bodies[0],id:'ace',serial:'top',x:240,y:410}]};
const crowdedRun=C.simulate(crowded,{...cmd,x:250},true);
const crowdedClose=crowdedRun.frames.find(f=>f.claw.active);
assert(crowdedClose&&Number.isFinite(crowdedClose.claw.firstTouchY),'pile contact leads to closing');
assert(crowdedClose.claw.y-crowdedClose.claw.firstTouchY<=28,'no drilling into pile after contact');
const firstClose=blocked.frames.findIndex(f=>f.claw.active);
assert(firstClose>0&&blocked.frames.slice(0,firstClose).every(f=>!f.claw.active),'closing only after descent');
// Hard, head-on obstacles stop a motor; a grazing surface does not latch it.
const probe={x:240,y:460,active:true,target:'fixture',leftGap:42,rightGap:42};
const hard=C.contactSlope(probe,-1,{id:'wall'});
assert(!hard.slide);
// Unit-test motor sliding on fixed contact poses, independently of the now-mobile descent.
function motorProbe(x,y){
 const c={x,y,tilt:0,active:true,target:'fixture',leftGap:42,rightGap:42,closing:true};
 let left=false,right=false;
 for(let i=0;i<120;i++){C.closeFinger(c,-1,common.bodies,.23);C.closeFinger(c,1,common.bodies,.23);left||=c.leftSliding&&!c.rightSliding;right||=c.rightSliding&&!c.leftSliding;}
 return {c,left,right};
}
const leftSlip=motorProbe(234,440),rightSlip=motorProbe(224,450);
assert(leftSlip.left&&leftSlip.c.leftSlipTravel>1,'left independently slides');
assert(rightSlip.right&&rightSlip.c.rightSlipTravel>1,'right independently slides');
assert(leftSlip.c.leftBlocked||leftSlip.c.rightBlocked,'steep contacts still stop');
const wall={x:460,y:460,leftGap:42,rightGap:42,active:true};
C.closeFinger(wall,1,[],.5);assert.equal(wall.rightBlocked,'wall');
const held=wall.rightGap;C.closeFinger(wall,1,[],.5);assert.equal(wall.rightGap,held);
C.closeFinger(wall,-1,[],.5);assert(wall.leftGap<42,'opposite motor remains independent');
wall.x=240;C.closeFinger(wall,1,[],.5);assert(wall.rightGap<held,'released obstruction allows motor to resume');
const extended=C.simulate(common,{...cmd,x:252},true);
const seat=extended.frames.find(f=>f.claw.active);
assert(seat&&seat.claw.y>460,'continues beyond nominal target depth when seating');
assert(seat.claw.seatReason==='supported'||seat.claw.seatReason==='depth');
assert(extended.frames.some(f=>!f.claw.active&&f.claw.y>460),'deeper travel happens before closing');
const pend={x:200,v:0,tilt:0};let peak=0,overshot=false;
for(let i=0;i<240;i++){C.pendulum(pend,260,1/120);peak=Math.max(peak,Math.abs(pend.tilt));if(pend.x>261)overshot=true;}
assert(overshot&&peak>.1&&Math.abs(pend.x-260)<1,'inertial overshoot and damping');
const tilted={x:240,v:50,w:1.3,tilt:.36},upright=C.suspendedPose({...tilted,tilt:0}),pose=C.suspendedPose(tilted);
const anchor=C.attachment(pose),tip=C.finger({...pose,gap:C.CLOSED_GAP},1).at(-1),tip0=C.finger({...upright,gap:C.CLOSED_GAP},1).at(-1);
assert(Math.abs(anchor.x-240)<1e-8&&Math.abs(anchor.y-39)<1e-8,'attachment is the fixed rotational pivot');
assert(Math.abs(tip.x-tip0.x)>Math.abs(pose.x-upright.x)*2,'lower end travels a wider arc');
const swinging=C.simulate(common,{...cmd,x:pose.x,rail:245,pivotX:240,swingV:50,swingW:1.3,tilt:.36},true);
assert(Math.abs(swinging.frames[0].claw.tilt-.36)<1e-8,'drop begins at the current swing angle');
assert(swinging.frames[1].claw.y>swinging.frames[0].claw.y&&swinging.frames[1].claw.tilt>.36,'descends without waiting for angular motion to stop');
assert(swinging.frames.some(f=>f.claw.active),'swinging descent still reaches closing phase');
const angled=C.simulate(common,{...cmd,x:218},true);
assert(angled.frames.some(f=>!f.claw.active&&f.claw.contactSide===1&&f.claw.tilt<-.03),'right contact raises right side');
assert(hit.frames.some(f=>Math.abs((f.claw.rail??f.claw.x)-f.claw.x)>3),'rail and head diverge during transport');
const asymmetric={x:240,y:100,leftGap:42,rightGap:25};
assert(C.finger(asymmetric,-1)[1].x<240-(C.finger(asymmetric,1)[1].x-240),'independent rigid root rotation');
const closed=C.finger({x:240,y:100,gap:C.CLOSED_GAP},1),opened=C.finger({x:240,y:100,gap:C.DESCEND_GAP},1);
for(let i=1;i<closed.length;i++){const len=(f,i)=>Math.hypot(f[i].x-f[i-1].x,f[i].y-f[i-1].y);assert(Math.abs(len(closed,i)-len(opened,i))<1e-8,'no telescoping');assert.equal(closed[i].r,opened[i].r);}
assert(C.unsupported(d.crane.bodies).length===0,'pile grounded');
const airborne={...common,bodies:[{...common.bodies[0],y:120}]};
assert.equal(C.unsupported(airborne.bodies).length,1);
const landed=C.simulate(airborne,{kind:'settle',x:240},true);
assert.equal(C.unsupported(landed.board.bodies).length,0);assert(landed.board.bodies[0].y>490);
assert(landed.frames.some(f=>f.bodies[0].y>200&&f.bodies[0].y<350),'fall is animated');
const free=G.blank();free.crane=airborne;free.tickets=0;assert.equal(G.modify(free,'crane-settle',{x:240},0,0),0);assert.equal(free.tickets,0);assert.equal(C.unsupported(free.crane.bodies).length,0);
// A failed airborne capture remains at its physical landing pose.
const slipBoard={...common,attempts:3,bodies:[{...common.bodies[0],id:'scarlet',a:-.65,y:489}]};
const slipCommand={kind:'grab',x:247,depth:520};
const slip=C.simulate(slipBoard,slipCommand,true);
assert(slip.dropEvent&&slip.dropEvent.y<460&&['lift','carry'].includes(slip.dropEvent.phase),'actually lifted before losing grip');
assert.equal(slip.caught.length,0);
assert.equal(slip.frames.at(-1).claw.rail,43,'slipped prize also returns to the home rail');
assert.equal(slip.frames.at(-1).claw.x,43);
assert.equal(slip.board.bodies.length,1);assert.equal(slip.board.bodies[0].serial,'fixture');
assert(slip.board.bodies[0].y>490&&Math.abs(slip.board.bodies[0].x-240)>5,'rests at new location, not origin');
assert.equal(C.unsupported(slip.board.bodies).length,0);
const afterDrop=slip.frames.filter(f=>f.claw.dropped==='fixture').map(f=>f.bodies.find(b=>b.serial==='fixture')).filter(Boolean);
assert(afterDrop.length>10&&afterDrop.some(v=>v.y>150&&v.y<460),'visible continuous fall');
assert(afterDrop.every((v,i)=>!i||Math.hypot(v.x-afterDrop[i-1].x,v.y-afterDrop[i-1].y)<22),'no return teleport');
const saved=G.blank();saved.tickets=2;saved.craneCredits=1;saved.best.campaign=50;saved.craneOwned=roster.map(h=>h.id);saved.crane=slipBoard;
assert.equal(G.modify(saved,'crane-grab',slipCommand,0,0),0);
assert.equal(saved.tickets,2);assert.equal(saved.crane.last.rewards.length,0);assert(saved.crane.last.dropped);
assert.equal(JSON.stringify(saved.crane.bodies),JSON.stringify(slip.board.bodies),'save exactly the final landed poses');
const snapshot=JSON.stringify(saved.crane.bodies);assert.equal(G.modify(saved,'crane-init',null,0,0),undefined);assert.equal(JSON.stringify(saved.crane.bodies),snapshot);
const shuffleCommand={...cmd,preShuffle:true};
const rearranged=C.simulate(two,shuffleCommand,true),pre=rearranged.frames.filter(f=>f.claw.preShuffle);
assert(pre.length>=20&&pre.length<=51,'one bounded shuffle before descent');
assert(pre.every(f=>!f.claw.active&&Math.abs(f.claw.y-56)<3),'claw stays above moving pile');
assert(pre.some(f=>f.bodies.every(v=>v.acting)),'all dolls move together');
assert(pre.at(-1).bodies.some((v,i)=>Math.hypot(v.x-pre[0].bodies[i].x,v.y-pre[0].bodies[i].y)>1),'pile changes physical positions');
const afterShuffle=rearranged.frames.find(f=>!f.claw.preShuffle);
assert(afterShuffle&&afterShuffle.claw.target===C.aimTarget({bodies:pre.at(-1).bodies},afterShuffle.claw.x,520)?.serial,'aim recomputed after shuffle');
assert(rearranged.board.kicks===two.kicks,'shuffle never spends kick');
assert.equal(JSON.stringify(rearranged.board),JSON.stringify(C.simulate(two,shuffleCommand).board),'shuffle replay deterministic');
// Legacy physics command is still supported, but interactive play never pre-shuffles.
const currentCraneUI=fs.readFileSync('dist/crane-ui.js','utf8');
assert(!currentCraneUI.includes('preShuffle:true'),'button descends immediately');
assert(!currentCraneUI.includes("execute('crane-wiggle'"),'no periodic ambient shuffle');
assert(currentCraneUI.includes('nudgeAt=performance.now();cancelAnimationFrame(raf)'),'one opening flinch');
const opening=currentCraneUI.slice(currentCraneUI.indexOf('async function show(){'),currentCraneUI.indexOf('function saveAnimation'));
assert(opening.indexOf('await prepareAll()')>=0&&opening.indexOf('await prepareAll()')<opening.indexOf('dialog.showModal()'),'all image preparation precedes opening');
assert(opening.indexOf('hud();draw();')>=0&&opening.indexOf('hud();draw();')<opening.indexOf('dialog.showModal()'),'complete initial canvas before opening');
assert(opening.indexOf("await Promise.all(Array.from(body.querySelectorAll('img'),decodeRequired))")>=0,'DOM image decode gate');
const craneCode=fs.readFileSync('dist/crane.js','utf8');
assert(craneCode.includes('a.serial!==c.target||bodies.length>=3'),'extra contact force limited to loose stock and dense piles, preserving isolated aimed capture');
assert(craneCode.includes('Math.pow(ART/dollSize(id),.85)'),'size-weighted contact response');
assert(currentCraneUI.includes("if(ok&&r?.kind==='grab'&&rewards.length){nudgeAt=performance.now();"),'only successful saved prize triggers next flinch');
assert(!currentCraneUI.includes('bodies.filter(v=>v.acting)'),'no visual acting accent lines');
assert(currentCraneUI.includes('if(preparation)return preparation')&&currentCraneUI.includes('if(C.masksReady(roster()))return Promise.resolve()'),'reuse pending and completed silhouette preparation');
assert(currentCraneUI.includes('Math.min(3,tasks.length)')&&currentCraneUI.includes('requestIdleCallback'),'bounded parallel preload');
const dollRenderer=currentCraneUI.slice(currentCraneUI.indexOf(' function doll('),currentCraneUI.indexOf(' function claw('));
assert(!/\bg\.(scale|transform|setTransform)\s*\(/.test(dollRenderer),'dolls only rotate and translate, never squash');
assert(dollRenderer.includes('dw=b.w*scale,dh=b.h*scale'),'one shared sprite scale preserves aspect ratio');
const cabinetCSS=fs.readFileSync('dist/crane.css','utf8');assert(!cabinetCSS.includes('object-fit:fill!important')&&cabinetCSS.includes('aspect-ratio:5/6!important'),'uniform 500x600 world projection');assert(cabinetCSS.includes('top:-7.5%!important;width:100%!important;height:auto!important;max-width:none!important;max-height:none!important;aspect-ratio:5/6!important'),'full-width glass coverage with uniform scale and crop');assert(cabinetCSS.includes('sculpted acrylic edge')&&!cabinetCSS.includes('background:#480c42!important'),'integrated logo, no dark plaque');
const same=C.simulate(common,cmd);
assert.equal(JSON.stringify(hit.board),JSON.stringify(same.board),'deterministic replay');
assert(!C.FREE_PLAY);const zero=G.blank();zero.tickets=0;zero.crane=common;assert.equal(G.modify(zero,'crane-grab',cmd,0,0),undefined);zero.craneCredits=1;assert.equal(G.modify(zero,'crane-grab',cmd,0,0),0);assert.equal(zero.tickets,0);assert.equal(zero.crane.attempts,1);assert.equal(zero.crane.last.rewards.length,1);
// Incremental simulation starts with a tiny slice and commits exactly its result.
const liveCommand={...cmd},session=C.startSimulation(common,liveCommand);
assert.equal(session.frames.length,0);assert.equal(session.advance(4,1000),false);
assert(session.frames.length>1&&session.frames.at(-1).claw.y>56,'first slice moves the head immediately');
while(!session.advance(120,1000)){}
assert(session.prepare());const incremental=G.blank();incremental.crane=common;incremental.tickets=0;incremental.craneCredits=1;
assert.equal(G.modify(incremental,'crane-grab',liveCommand,0,0),0);
assert.equal(JSON.stringify(incremental.crane.bodies),JSON.stringify(hit.board.bodies),'exact simulated board saved without second simulation');
const idleCommand={kind:'wiggle',x:240},idleSession=C.startSimulation(common,idleCommand);
idleSession.advance(12,1000);assert(idleSession.prepare(true),'ambient movement can be interrupted');
const interrupted=G.blank();interrupted.crane=common;assert.equal(G.modify(interrupted,'crane-wiggle',idleCommand,0,0),0);
assert.equal(interrupted.crane.bodies.length,1);assert.equal(interrupted.crane.bodies[0].serial,'fixture');
assert.equal(interrupted.crane.last.rewards.length,0);
const fastFall=[{...common.bodies[0],y:120,vy:0}];for(let i=0;i<60;i++)C.step(fastFall);assert(fastFall[0].y>220,'free fall accelerates promptly');
const zombieFixture=G.blank();zombieFixture.crane={...common,bodies:[{...common.bodies[0],id:C.ZOMBIES[0].id,y:502}]};zombieFixture.tickets=0;zombieFixture.craneCredits=1;const ownedBefore=JSON.stringify(zombieFixture.craneOwned);assert.equal(G.modify(zombieFixture,'crane-grab',cmd,0,0),0);assert.equal(zombieFixture.badges,1);assert.equal(zombieFixture.craneNuts,1);assert(zombieFixture.crane.last.rewards[0].zombie);assert(!zombieFixture.craneOwned.includes(C.ZOMBIES[0].id));
const fixture=G.blank();fixture.tickets=2;fixture.craneCredits=1;fixture.crane=common;
assert.equal(G.modify(fixture,'crane-grab',cmd,0,0),0);
assert.equal(fixture.tickets,2);assert.equal(fixture.crane.last.rewards.length,1);assert.equal(fixture.badges,1);
assert.equal(G.modify(d,'crane-grab',{kind:'grab',x:130,depth:385},0,0),0);
assert.equal(d.tickets,40);
const beforeKick=JSON.stringify(d.crane.bodies);assert.equal(G.modify(d,'crane-kick',{kind:'kick',x:240,dir:1},0,0),0);
assert.equal(d.tickets,40);assert.equal(d.crane.kicks,2);assert.notEqual(JSON.stringify(d.crane.bodies),beforeKick);assert(C.valid(d.crane,roster));
const oldBoard={version:1,round:3,lanes:[[{id:'scarlet'},{id:'ace'}],[],[],[],[]],attempts:4};
const migrated=C.makeBoard(roster,rng,4,oldBoard);assert.equal(migrated.bodies.length,2);assert.equal(migrated.attempts,4);
const migration=G.blank();migration.crane={...common,version:2,kicks:0,bodies:common.bodies.map(v=>({...v,y:v.y-120}))};migration.tickets=5;
assert.equal(G.modify(migration,'crane-init',null,0,0),0);
assert.equal(migration.crane.bodies.length,2);assert.equal(migration.crane.bodies.filter(v=>v.preview&&v.id==='mechanic').length,1);assert.equal(migration.crane.kicks,3);assert.equal(migration.tickets,5);
const game=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8'),ui=fs.readFileSync('dist/crane-ui.js','utf8');
assert(game.includes('enableCrane?.()'));const craneUIVersion=html.match(/\bcrane-ui\.js\?v=(\d+)\b/);assert(craneUIVersion&&Number(craneUIVersion[1])>=538,'crane UI must use a versioned script at least v538');assert(ui.includes('id="claw-coin-slot"')&&!ui.includes('id="claw-kick"'));assert(ui.includes('gap:C.CLOSED_GAP'),'standby closed');assert(ui.includes('g.bezierCurveTo'),'curved rope');assert(ui.includes('sampleFrame(frames,')&&ui.includes('lerp(d.x,e.x)'),'interpolated physical poses');
assert.equal(C.zombieNuts('z_green_zombie'),1);assert.equal(C.zombieNuts('z_trash-bag'),3);assert.equal(C.zombieNuts('z_water_jug'),5);assert.equal(C.zombieNuts('ace'),0);
const resetData=G.blank();resetData.crane=common;resetData.craneNuts=C.RESET_COST-1;const resetCmd=C.resetCommand(resetData,roster,43);assert.equal(G.modify(resetData,'crane-reset',resetCmd,0,0),undefined);resetData.craneNuts=C.RESET_COST;const resetSession=C.startSimulation(common,resetCmd);while(!resetSession.advance(120,1000)){}assert(resetSession.prepare());assert.equal(G.modify(resetData,'crane-reset',resetCmd,0,0),0);assert.equal(resetData.craneNuts,resetData.crane.last.rewards.reduce((n,r)=>n+(r.nuts||0),0));assert(resetData.crane.bodies.length+resetData.crane.last.rewards.length>=C.RESET_MIN&&resetData.crane.bodies.length+resetData.crane.last.rewards.length<=C.RESET_MAX);assert(resetData.crane.bodies.some(b=>C.isZombie(b.id))&&resetData.crane.bodies.some(b=>!C.isZombie(b.id)));assert(resetData.crane.bodies.every(b=>b.serial!=='fixture'));assert(resetSession.frames.some(f=>f.bodies.some(b=>b.serial.includes('-reset-')&&b.y>230&&b.y<330)));assert.equal(JSON.stringify(resetData.crane.last.rewards.map(r=>r.id)),JSON.stringify(resetSession.frames.at(-1).prizes),'reset preview and saved lucky rewards agree');
const firstSeen=new Map();for(const frame of resetSession.frames)for(const doll of frame.bodies)if(doll.serial.includes('-reset-')&&!firstSeen.has(doll.serial))firstSeen.set(doll.serial,doll);assert.equal(firstSeen.size,resetData.crane.bodies.length+resetData.crane.last.rewards.length,'every reset doll is either in the pile or awarded once');assert([...firstSeen.values()].every(d=>d.x>=285&&d.x<=455),'reset stock enters from the right half');
assert(currentCraneUI.includes('joy_socket.png')&&currentCraneUI.includes('joy_shaft.png')&&currentCraneUI.includes('joy_front.png'),'three independent joystick bitmap layers');assert(currentCraneUI.includes('button_socket.png')&&currentCraneUI.includes('button_cap.png'),'independent button cap');assert(cabinetCSS.includes('crane-ready-yellow')&&cabinetCSS.includes('crane-prize-arrival')&&cabinetCSS.includes('clip-path:inset(50%)'),'button lighting, prize popup and hidden status');assert(hit.frames.some(f=>f.prizes?.includes('ace')),'prize trace reports actual chute delivery');
console.log('PASS v549: layered arcade controls and prize arrival, right-side reset drop, paid reset, full-width glass viewport, bounded pile descent, rigid physical descent, cached parallel crane loading, rigid doll proportions, success-only repeat flinch, alpha silhouette distance-field rigid bodies, actual pile, deterministic jaw contact and chute, kicks, saved ownership and coins');
assert(/#claw-reset\{position:absolute;left:6%;right:auto;bottom:3\.5%/.test(cabinetCSS),'reset anchored lower left');
assert(/crane-v551\/kick-foot\.png/.test(currentCraneUI)&&fs.existsSync('dist/assets/ui/crane-v551/kick-foot.png'),'new bitmap kick resource');
assert(!currentCraneUI.includes('canvas.addEventListener('),'playfield does not handle pointer drag');

// The left airspace above the visible low partition must not push stock sideways.
// Start each silhouette clear of the real cabinet's outer left wall (x=8).
for(const [id,x] of [['ace',60],['z_green_zombie',60]]){
 const openLeft=[{...common.bodies[0],id,x,y:145,a:0,vx:0,vy:0,w:0}];
 assert(C.points(openLeft[0]).every(p=>p.x>8),'fixture starts clear of real outer wall');
 for(let i=0;i<12;i++)C.step(openLeft);
 assert(Math.abs(openLeft[0].x-x)<1,'no invisible wall above chute');
}
assert.equal(C.DIVIDER_TOP,C.FLOOR-82);
const returned=[{...common.bodies[0],x:43,y:C.FLOOR+45,a:0,vx:0,vy:400,w:0}];
for(let i=0;i<8;i++)C.step(returned);
assert(returned[0].x>300&&returned[0].y<C.FLOOR,'unclaimed stock recirculates from the right');
assert.equal(returned[0].serial,common.bodies[0].serial);

assert(currentCraneUI.includes('PRIZE_HOLD_MS=1750'),'prize holds after enlargement');
assert(currentCraneUI.includes('C.dollSize(id)/C.ART'),'prize scaling matches in-cabinet doll size');
assert(currentCraneUI.includes('[[0,1],[.115,.82],[.23,.65]]'),'three kick impact pulses');
assert(currentCraneUI.includes('else if(t<.50){tx=0;ty=0;angle=-8;scale=1;}'),'contact hold');
assert(/@keyframes crane-prize-arrival\{[^\n]*100%\{opacity:1/.test(cabinetCSS),'prize stays opaque until hold ends');

assert(currentCraneUI.includes('ty=112*(1-p);angle=64-72*p'),'upward rotating kick enters from below');
assert(cabinetCSS.includes('left:0%;bottom:0%;width:min(78%,calc(var(--crane-h) * .43875))')&&cabinetCSS.includes('ellipse at 70% 90%'),'kick aligned to board left edge and flash to lower cabinet toe');
assert(currentCraneUI.includes("body.appendChild(body.querySelector('.crane-kick-foot'))"),'kick overlay escapes cabinet crop but remains inside game board');
assert(cabinetCSS.includes('transform-origin:0% 0%;will-change:transform,opacity;'),'kick impact rotation keeps left edge inside board');

// A loose doll physically falling into the chute is a prize, even without a grip.
const displaced=[{...common.bodies[0],id:'z_green_zombie',serial:'loose',x:43,y:C.FLOOR+34,vx:0,vy:400,w:0}];
const loosePrizes=[];for(let i=0;i<12;i++)C.step(displaced,null,false,0,null,v=>loosePrizes.push(v.id));
assert.deepEqual(loosePrizes,['z_green_zombie']);assert.equal(displaced.length,0);
const looseBoard={...common,bodies:[{...common.bodies[0],id:'z_green_zombie',serial:'loose',x:43,y:C.FLOOR+34,vx:0,vy:400,w:0}]};
const looseSave=G.blank();looseSave.crane=looseBoard;looseSave.craneCredits=1;
assert.equal(G.modify(looseSave,'crane-grab',{kind:'grab',x:400,depth:520},0,0),0);
assert.equal(looseSave.craneNuts,1);assert.equal(looseSave.crane.last.rewards.length,1);assert.equal(looseSave.crane.bodies.length,0);

assert(!currentCraneUI.includes('g.setLineDash([3,7])')&&!currentCraneUI.includes('g.arc(c.x,target.y,6')&&!currentCraneUI.includes('C.aimTarget('),'no visual aiming assistance');
