'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8'),ui=fs.readFileSync('dist/crane-ui.js','utf8');
const a=game.indexOf('const CRANE_MOTOR_PROFILES='),b=game.indexOf('// Original cabinet music',a);assert(a>=0&&b>a);
const notes=[],params=[],stops=[];
const param=()=>({value:0,setTargetAtTime(v){this.value=v;params.push(v)},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
const node=()=>({gain:param(),frequency:param(),Q:param(),connect(){},disconnect(){},start(){},stop(t){stops.push(t)}});
const audio={currentTime:1,sampleRate:1000,createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})};
const ctx={audio,master:node(),sound:true,window:{},document:{hidden:false},audioRunning:()=>true,unlockAudio(){},tone:(...args)=>notes.push(args)};
vm.createContext(ctx);vm.runInContext(game.slice(a,b)+';this.profiles=CRANE_MOTOR_PROFILES;this.motor=()=>craneMotor;',ctx);
const motor=ctx.window.ZZCraneMotor,event=ctx.window.ZZCraneAudioEvent;
let pitches=[];
for(const phase of ['idle','down','close','lift','release']){audio.currentTime+=1;motor({phase,motion:.65});assert(ctx.motor());pitches.push(Math.round(ctx.motor().osc.frequency.value));}
assert.equal(new Set(pitches).size,5,'distinct motor pitch for each stage');
motor({phase:'fall',motion:1});assert.equal(ctx.motor(),null);assert(stops.length>=2);
const signatures=[];
for(const name of ['button','joystick','contact','land','stall','tension','brake','release','prize','kick']){notes.length=0;audio.currentTime+=1;event(name);assert(notes.length>0,name);signatures.push(JSON.stringify(notes));}
assert.equal(new Set(signatures).size,signatures.length);
ctx.sound=false;motor({phase:'lift',motion:1});assert.equal(ctx.motor(),null);notes.length=0;event('release');assert.equal(notes.length,0);
assert(ui.includes('jawTravel')&&ui.includes("event('jawStart')")&&ui.includes("event('downStart')"));
assert(!game.slice(a,b).includes("noise("),'no broadband generic noise calls');
console.log('PASS distinct crane motor profiles, mechanical transients, phase hooks and mute');
