'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('dist/crane-ui.js','utf8'),css=fs.readFileSync('dist/crane.css','utf8');
const pose=vm.runInNewContext(ui.slice(ui.indexOf(' const hasAimCredit='),ui.indexOf(' function hud(){'))+'; controlsPose');
function check(credits,coins,kind,reserved,empty,button,guide,insert,aim){
 const p=pose(credits,coins,kind,reserved,empty);
 assert.deepEqual([p.button,p.guide,p.insert,p.aimEnabled],[button,guide,insert,aim]);
}
check(0,10,null,false,false,'dark',true,true,false);
check(1,9,null,false,false,'ready',false,true,true);
check(1,9,'settle',false,false,'ready',false,true,true);
check(0,9,'grab',true,false,'held',false,false,false);
check(0,9,null,false,false,'dark',true,true,false);
check(1,8,'grab',true,false,'held',false,false,false);
check(1,8,null,false,false,'ready',false,true,true);
check(0,0,null,false,false,'dark',false,false,false);
check(1,9,'reset',false,false,'dark',false,false,false);
check(1,9,null,true,false,'dark',false,false,false);
check(1,9,null,false,true,'dark',false,true,false);

const vars={},handlers={},lever={style:{}},attributes={},current={craneCredits:0,craneReserved:false};
let captured=null,interruptions=0;
const joystick={
 parentElement:{style:{setProperty:(key,value)=>vars[key]=value}},
 querySelector:()=>lever,getBoundingClientRect:()=>({left:0,width:100}),
 setAttribute:(k,v)=>attributes[k]=v,addEventListener:(k,f)=>handlers[k]=f,
 setPointerCapture:id=>{captured=id},hasPointerCapture:id=>captured===id,releasePointerCapture:()=>{captured=null}
};
const sandbox={
 $:()=>joystick,joy:null,releaseJoystick:null,move:0,craneAiming:false,window:{},anim:null,
 data:()=>current,interruptIdle(){interruptions++;return true}
};
vm.runInNewContext(ui.slice(ui.indexOf(' const hasAimCredit='),ui.indexOf(' function controlsPose'))+
 ui.slice(ui.indexOf("  joy=$('claw-joystick');"),ui.indexOf("  dropBtn.addEventListener")),sandbox);
const drag={pointerId:7,clientX:75,preventDefault(){}},arrow={code:'ArrowRight',preventDefault(){},stopPropagation(){}};
handlers.pointerdown(drag);handlers.pointermove(drag);handlers.keydown(arrow);
assert.equal(interruptions,0,'unpaid inputs must not even interrupt settling');
assert.equal(captured,null);assert.equal(sandbox.move,0);
current.craneCredits=1;
handlers.pointermove(drag);
assert.equal(sandbox.move,0,'the unpaid drag cannot become active after a coin');
handlers.pointerdown(drag);
assert.equal(captured,7);assert(sandbox.move>0);
handlers.pointerup(drag);
assert.equal(captured,null);assert.equal(sandbox.move,0);
handlers.keydown(arrow);
assert.equal(sandbox.move,1);assert.equal(vars['--claw-grip'],'1');assert.equal(vars['--claw-reaching'],'1');
sandbox.releaseJoystick(false);
assert.equal(vars['--claw-grip'],'0');assert.equal(vars['--claw-reaching'],'0');assert.equal(attributes['aria-valuenow'],'0');assert.equal(lever.style.transform,'rotate(0deg)');
current.craneCredits=0;
handlers.keydown(arrow);
assert.equal(sandbox.move,0);
assert(css.includes('transform:translateY(12.8%)'));
assert(css.includes('.grab-front{')&&css.includes('clip-path:polygon(0 51%'));
assert(ui.includes('class="grab-front"')&&ui.includes('class="crane-pocket"'));
assert(css.includes('left:-7.6%;bottom:64%;transform:scaleX(-1)'));
assert(ui.includes('if(wallet.value!==pockets)')&&ui.includes('Inserted credit: '));

for(const img of ['coin-hand.png','front-mounts.webp'])assert(fs.statSync('dist/assets/ui/crane-v599/'+img).size>3000);
console.log('PASS coin guide, continuous ready blink, held lamp, dark lamp after the last attempt, and cabinet art');
