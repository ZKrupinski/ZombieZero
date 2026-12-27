'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8'),director=fs.readFileSync('dist/audio-director.js','utf8');
assert.ok(game.includes("tone(130,.13,'sine',.31,delay,true,32)")&&game.includes('noise(.065,.105,delay,true)'));
assert.ok(game.includes('wet.gain.value=.16'));
assert.ok(!/battle:'battle'|boss:'boss'/.test(director),'battle and boss MP3s are not routed');
assert.ok(!director.includes("'stageStart','battle'"),'no unused battle preload');
for(const k of ['title','upgrade','garage','claw','comic','stageStart','clear','gameOver'])assert.ok(director.includes(k+':'));
const past=[],played=[],scores=[];
const element={getAttribute(){return null},set textContent(s){scores.push(s)}};
const c=vm.createContext({Math,audio:{currentTime:0},musicBus:{gain:{value:0}},mode:'playing',sound:true,musicEnabled:true,foes:[],runMode:'campaign',wave:1,musicTheme:'',beat:0,nextBeat:0,audioRunning:()=>true,
 hz:n=>440*Math.pow(2,(n-69)/12),tone:(...args)=>past.push(args),noise:()=>{},$:()=>element,
 document:{hidden:false,addEventListener(){}},window:{addEventListener(){},ZZAudioDirector:{play:()=>true}},
 ZZAudioDirector:{setScene:s=>played.push(s),playMusic:s=>played.push(s)}});
vm.runInContext(game.slice(game.indexOf('const THEMES='),game.indexOf('// V60 cube FX')),c);
const evalIn=s=>vm.runInContext(s,c);
evalIn('music()'); assert.ok(past.length>0&&scores[0].startsWith('♫ '));
assert.deepEqual(played.slice(0,2),['battle','stageStart']);
const first=evalIn('musicTheme');
evalIn('audio.currentTime=3;wave=2;music()');assert.equal(evalIn('musicTheme'),first,'same normal song through stages');
evalIn('audio.currentTime=4;music()');
assert.equal(c.musicBus.gain.value,.6);
evalIn('foes=[{boss:true}];music()');assert.ok(played.includes('boss')&&evalIn('MUSIC_BOSS.includes(musicTrack)'));
evalIn('mode="stageComic";music()');assert.equal(c.musicBus.gain.value,0);assert.equal(played.at(-1),'comic');
evalIn('mode="clearing";music()');assert.equal(played.at(-1),'clear');
assert.ok(game.includes("ZZAudioCue?.('pierceHit'"));
console.log('PASS original stage and boss rotation, new jingles and impact audio preserved');
