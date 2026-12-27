'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8');
const start=game.indexOf('function drawBubbles(){'), end=game.indexOf('\n// V159:',start);
assert(start>=0&&end>start);
const draws=[], saved=[];
const g={globalAlpha:.9,fillStyle:'#123',save(){saved.push([this.globalAlpha,this.fillStyle])},
 restore(){[this.globalAlpha,this.fillStyle]=saved.pop()},beginPath(){},moveTo(){},lineTo(){},closePath(){},
 fill(){draws.push(['fill',this.fillStyle,this.globalAlpha])},
 stroke(){draws.push(['stroke',this.strokeStyle,this.globalAlpha])},
 fillText(text){draws.push(['text',this.fillStyle,this.globalAlpha,text])}};
const ctx={g,bubbles:[],citizenBubbleLayout:()=>({x:25,y:20,w:105,h:42}),
 citizenBubblePointer:()=>({baseX:50,tipX:51,tipY:78})};
vm.createContext(ctx); vm.runInContext(game.slice(start,end),ctx);
for(const [event,fill,stroke] of [[undefined,'255,246,216','#28374b'],['save','255,226,174','#974c35'],
 ['bazooka','255,226,174','#974c35'],['return','197,255,229','#287760']]){
 for(const [t,fade] of [[.06,.5],[.8,1]]){
  draws.length=0;ctx.bubbles=[{event,t,life:2.1,text:'테스트'}];
  ctx.drawBubbles();
  assert.deepEqual(draws[0],['fill','rgba('+fill+',.68)',fade]);
  assert.deepEqual(draws[1],['stroke',stroke,fade]);
  assert.deepEqual(draws[2],['text','#263449',fade,'테스트']);
  assert.equal(draws.length,event?4:3);
  if(event) assert.deepEqual(draws[3].slice(0,3),['text','#263449',fade]);
  assert.equal(g.globalAlpha,.9);
 }
}
for(const path of ['dist/index.html','dist/sw.js']) assert(fs.readFileSync(path,'utf8').includes('v630-translucent-citizen-bubbles'));
console.log('PASS v630: only the four citizen bubble fills are translucent, preserving text, outlines and fade.');
