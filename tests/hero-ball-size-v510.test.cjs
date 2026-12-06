'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/game.js','utf8');
const body=s.slice(s.indexOf('function drawHeroBallSprite(b,r,col){'),s.indexOf('// Hit reaction stays attached'));
for(const [id,factor] of [[7,1.22],[6,1.18]]){
 const calls=[],g={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(...a){calls.push(a)},beginPath(){},arc(...a){calls.push(a)},fill(){}};
 const draw=new Function('g','selectedHero','$','ballSpritePose','drawSkillTintedFrame',body+';return drawHeroBallSprite')(g,id,()=>({naturalWidth:256,naturalHeight:256}),()=>({rotation:0,sx:1,sy:1,spin:0}),()=>false);
 const ball={x:50,y:100,held:false},before=JSON.stringify(ball);draw(ball,8,'red');
 assert(Math.abs(calls[0][3]-8*3.1*factor)<1e-9);
 assert.equal(JSON.stringify(ball),before);
}
console.log('PASS: Zero and Bunny bitmap size only; collision radius unchanged.');
