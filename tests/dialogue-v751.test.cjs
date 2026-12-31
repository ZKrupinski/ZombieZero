'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const data=fs.readFileSync('docs/dialogue-v751.tsv','utf8').split(/\r?\n/).filter(l=>l&&!l.startsWith('#')).map(l=>l.split('|'));
assert.equal(data.length,340);assert(data.every(r=>r.length===5&&r.every(Boolean)));
for(const col of [2,3,4])assert.equal(new Set(data.map(r=>r[col])).size,340,'no duplicate copy in any locale');
const code=fs.readFileSync('dist/game.js','utf8'),locale=fs.readFileSync('dist/locale-play.js','utf8');
const ctx={window:{ZZLocale:{language:'ko'},ZZCitizenCast18:{preview:{}}},console,Math:Object.create(Math),mode:'playing',citizens:[],bubbles:[],bubbleTimer:0,car:225,W:450,H:710,PY:605,cheerTime:0,clamp:(x,a,b)=>Math.min(b,Math.max(a,x))};
ctx.Math.random=()=>.25;
vm.createContext(ctx);
vm.runInContext(locale,ctx);
ctx.zzGameText=(s)=>ctx.window.ZZGameLocale.text(s);
vm.runInContext(code.slice(code.indexOf('const WAVE_QUIPS='),code.indexOf('function beginEndlessShift()')),ctx);
vm.runInContext(code.slice(code.indexOf("let lastCitizenLine=''"),code.indexOf('function drawBubbles()')),ctx);
const run=s=>vm.runInContext(s,ctx);
for(const [role,kind,ko,en,ja] of data){
 for(const [language,want] of [['ko',ko],['ja',ja],['en',en]]){ctx.window.ZZLocale.language=language;assert.equal(ctx.zzGameText(ko),want,ko+' '+language)}
 assert(run(role==='joke'?'WAVE_QUIPS.includes('+JSON.stringify(ko)+')':(role==='shared'?'CITIZEN_REACTIONS':'CITIZEN_PERSONAL_REACTIONS['+JSON.stringify(role)+']')+'['+JSON.stringify(kind)+'].includes('+JSON.stringify(ko)+')'),ko+' live pool');
}
assert.equal(run('WAVE_QUIPS.length'),100);
let first=[];for(let i=0;i<100;i++){run('pickWaveQuip()');first.push(run('waveQuip'))}assert.equal(new Set(first).size,100);run('pickWaveQuip()');assert.notEqual(run('waveQuip'),first.at(-1));
const roles=['office','student','man','man','woman','woman','woman','man','man','grandpa','man','man','woman','chef','woman','grandma','police','man'];for(let i=0;i<18;i++)assert.equal(run('citizenReactionRole({identity:'+i+',style:7})'),roles[i]);
assert.equal(run('citizenReactionRole({identity:99,style:0})'),null);
ctx.window.ZZCitizenCast18={};assert.equal(run('citizenReactionRole({identity:9})'),null);ctx.window.ZZCitizenCast18={preview:{}};
for(const lang of ['ko','en','ja']){
 ctx.window.ZZLocale.language=lang;run('resetCitizenSpeech();recentCitizenReactions=[]');
 ctx.citizens=[{identity:13,alive:true,x:70,y:680},{identity:16,alive:true,x:380,y:680}];
 run('updateBubbles(0)');assert.equal(ctx.bubbles.length,0);
 const seen=[];let last=-1;
 for(let i=0;i<30;i++){
  const kind=['critical','combo','item','boss'][i%4];run('updateBubbles(3,'+JSON.stringify(kind)+')');
  assert.equal(ctx.bubbles.length,1);const q=ctx.bubbles[0];assert.equal(q.life,1.6);assert.equal(ctx.bubbleTimer,2.7);assert.notEqual(q.citizen.identity,last);last=q.citizen.identity;
  assert(data.some(r=>r[1]===kind&&r[2]===q.text&&(r[0]==='shared'||r[0]===roles[last])),'identity and trigger specific');
  assert(!seen.slice(-12).includes(q.text),'recent repeat suppressed');seen.push(q.text);
  run('updateBubbles(.1,"critical")');assert.equal(ctx.bubbles.length,1);
 }
 run('resetCitizenSpeech();recentCitizenReactions=[]');ctx.citizens=[{identity:13,alive:false,x:70,y:680}];run('updateBubbles(0,"boss")');assert.equal(ctx.bubbles.length,0);assert.equal(run('recentCitizenReactions.length'),0,'unshown copy not consumed');
 ctx.citizens=[{identity:9,alive:true,x:70,y:680}];run('citizenCue(citizens[0],true)');assert.equal(ctx.bubbles[0].event,'return');assert.equal(ctx.bubbles[0].life,2.1);
}
console.log('PASS 340 distinct trilingual entries, 100 nonrepeating quips, 18 identities, 4 triggers, recent-repeat protection, existing event gates and return cue');
