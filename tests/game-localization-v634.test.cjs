'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/game.js','utf8');
const locale=fs.readFileSync('dist/locale-play.js','utf8');
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const canvasLines=[],announcementCalls=[];
const ctx={
 window:{ZZLocale:{language:'ko'}},
 g:{save(){},restore(){},fillText(...args){canvasLines.push(args)},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){}},
 W:450,H:710,clock:0,introFadeAt:Infinity,INTRO_FADE_SECONDS:2,mode:'playing',
 runMode:'campaign',wave:1,enemyDeaths:[],endlessShiftTime:.2,endlessShiftSpawned:false,
 arcadeGlowText(...args){announcementCalls.push(args)},
 drawStageAnnouncement(...args){announcementCalls.push(args)},
 citizenBubbleLayout:()=>({x:25,y:20,w:122,h:42}),
 citizenBubblePointer:()=>({baseX:50,tipX:51,tipY:78}),
 bubbles:[]
};
vm.createContext(ctx);
const run=code=>vm.runInContext(code,ctx);
run(locale);
run(cut('const zzGameText=', 'const HEROES='));
run(cut('const WAVE_QUIPS=', 'function pickWaveQuip'));
run(cut('const CHEERS=', 'function resetCitizenSpeech'));
run(cut('function drawStageIntro(){', '// Screen-space announcement:'));
run(cut('function drawClear(){','let inputPointer='));
run('function endlessWaveNumber(){return Math.max(1,wave-50)}');
run(cut('function drawBubbles(){', '// V159:'));
const quips=run('WAVE_QUIPS');
const citizenArea=cut('function citizenCue(', '// V129:')+
 cut('function drawBubbles(){', '// V159:')+
 ['으악! 독침이야!','으악! 쓰레기다!','한 방 간다!'].map(s=>"'"+s+"'").join(',');
const legacyCitizenLines=[...new Set([...citizenArea.matchAll(/'([^'\r\n]+)'/g)].map(m=>m[1]).filter(x=>/[가-힣]/.test(x)))];
const liveReactions=run('Object.values(CITIZEN_REACTIONS).flat().concat(Object.values(CITIZEN_PERSONAL_REACTIONS).flatMap(role=>Object.values(role).flat()))');
assert.equal(quips.length,100);
assert.equal(new Set(liveReactions).size,240);
assert.equal(legacyCitizenLines.length,45);
const citizenLines=[...new Set([...legacyCitizenLines,...liveReactions])];
for(const language of ['ko','ja','en']){
 ctx.window.ZZLocale.language=language;
 for(const line of quips){
  run('waveQuip='+JSON.stringify(line));
  canvasLines.length=announcementCalls.length=0;
  run('introFadeAt=clock;drawStageIntro()');
  assert.equal(canvasLines.length,1);
  const rendered=canvasLines[0][0];
  assert.equal(rendered,run('zzGameText(waveQuip)'));
  assert.equal(/[가-힣]/.test(rendered),language==='ko');
  assert(announcementCalls[0][0].startsWith('STAGE '));
  assert.equal(canvasLines[0][3],402);
 }
 const stage='STAGE';
 for(const [mode,wave,spawned,number] of [['playing',51,false,'01'],['endlessShift',51,false,'02'],['endlessShift',52,true,'02'],['playing',150,true,'100']]){
  Object.assign(ctx,{runMode:'endless',mode,wave,endlessShiftSpawned:spawned});
  canvasLines.length=announcementCalls.length=0;run('drawStageIntro()');
  assert.deepEqual(announcementCalls,[[stage+' '+number,'#ffffff',32]]);
  assert.deepEqual(canvasLines[0].slice(1),[225,389,402]);
 }
 for(const kind of ['campaign','mini','fortress','endless']){
  Object.assign(ctx,{runMode:kind,mode:'clearing'});announcementCalls.length=0;run('drawClear()');
  assert.deepEqual(announcementCalls,[['STAGE CLEAR !','#ffe32b',28]]);
 }
 Object.assign(ctx,{runMode:'campaign',mode:'playing',wave:1});
 for(const line of citizenLines){
  canvasLines.length=0;ctx.bubbles=[{event:'return',t:.8,life:2.1,text:line}];
  run('drawBubbles()');
  assert.equal(canvasLines.length,2);
  assert.equal(canvasLines[0][0],run('zzGameText('+JSON.stringify(line)+')'));
  assert.equal(/[가-힣]/.test(canvasLines[0][0]),language==='ko');
  assert.equal(canvasLines[0][3],106);
  assert.equal(/[가-힣]/.test(canvasLines[1][0]),language==='ko');
  assert.equal(ctx.bubbles[0].text,line,'keep the raw Korean line as the stable anti-repeat key');
 }
}
console.log('PASS: all 100 stage quips, 240 reactions and retained citizen cues use the active language in the real canvas functions, including live changes.');
