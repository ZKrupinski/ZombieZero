'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('dist/crane-ui.js','utf8'),css=fs.readFileSync('dist/crane.css','utf8');
const pose=vm.runInNewContext(ui.slice(ui.indexOf(' function controlsPose('),ui.indexOf(' function hud(){'))+'; controlsPose');
function check(credits,coins,kind,reserved,empty,pop,button,guide,insert){
 const p=pose(credits,coins,kind,reserved,empty,pop);
 assert.deepEqual([p.button,p.guide,p.insert],[button,guide,insert]);
}
check(0,10,null,false,false,false,'dark',true,true);
check(1,9,null,false,false,false,'ready',false,true);
check(1,9,'settle',false,false,false,'ready',false,true);
check(0,9,'grab',true,false,false,'held',false,false);
check(0,9,null,false,false,true,'return',false,true);
check(0,9,null,false,false,false,'dark',true,true);
check(1,8,null,false,false,true,'ready',false,true);
check(0,0,null,false,false,false,'dark',false,false);
check(1,9,'reset',false,false,false,'dark',false,false);
assert(ui.includes("completed.command.kind==='grab'&&ok"));
assert(css.includes('transform:translateY(12.8%)'));
assert(css.includes('.grab-front{')&&css.includes('clip-path:polygon(0 51%'));
assert(ui.includes('class="grab-front"')&&ui.includes('class="crane-pocket"'));
assert(css.includes('left:-7.6%;bottom:64%;transform:scaleX(-1)'));
assert(ui.includes('if(wallet.value!==pockets)')&&ui.includes('Inserted credit: '));

for(const img of ['coin-hand.png','front-mounts.webp'])assert(fs.statSync('dist/assets/ui/crane-v599/'+img).size>3000);
console.log('PASS coin guide, continuous ready blink, held lamp, result return pulse, and cabinet art');
