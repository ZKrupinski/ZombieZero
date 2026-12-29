'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
async function main(){
 const game=read('game.js');
 const source=game.slice(game.indexOf('function prepareStageEffects('),game.indexOf('// Only hold the short stage transition'));
 assert(game.includes("prepareStageArt(first,selectedMode,true)"));
 assert(game.includes("const prewarm=warm||mode==='clearing'||mode==='endlessShift'"));
 assert(game.includes("!skipEffects&&plan.effects?.status==='loading'"));
 const plan={gameMode:'fortress',boss:3,keys:['trash'],elites:[0,0]};
 const im={width:16,height:16,naturalWidth:16,naturalHeight:16,src:'selected.png',async decode(){decoded++}};
 let decoded=0,prepared=0,ball=0,light=0,flames=0,ice=0,feet=0,primes=0;
 const ramps=Array.from({length:8},(_,i)=>({stops:['a'+i,'b'+i,'c'+i]}));
 const sandbox={
  preparedStage:plan,selectedHero:4,mode:'paused',performance:{now:()=>0},sound:true,fxEnabled:true,
  window:{ZZThrowablesV159:{ready:true,image:im,request(){prepared++}},ZZAudioDirector:{async prepareStage(m){assert.equal(m,'fortress');prepared++}},
    ZZItemIcons:{image:im},ZZObjectSprite:{images:{trash:{image:im}},p1FinishedDeaths:{trash:{normal:{strip:{image:im}},critical:{strip:{image:im}}}}}},
  document:{createElement(){ice++;return {width:0,height:0}}},
  setTimeout:f=>setImmediate(f),
  trailWarmIndex:0,TRAIL_WARM_COLORS:[1,2,3],
  warmTrailLighting(force){assert(force);sandbox.trailWarmIndex++;light++},
  warmSelectedBallTint(force){assert(force);if(ball===56)return false;ball++;return true},
  SKILL_TRAIL_RAMPS:ramps,trailFlameStamp(){flames++;return im},
  burningFlameAtlas(boss){assert(typeof boss==='boolean');return {canvas:im}},
  frozenSpriteCanvas:null,heroCarShadowFoot(){feet++},preparedArtLoading(p,skip){assert.equal(p,plan);assert(skip);return false},
  contactAtlasHD:im,contactAtlasImage:im,
  g:{save(){},restore(){},drawImage(){primes++}},console
 };
 vm.createContext(sandbox);vm.runInContext(source,sandbox);sandbox.prepareStageEffects(plan);
 assert.equal(plan.effects.status,'loading');await plan.effects.promise;
 assert.equal(plan.effects.status,'ready');assert.equal(ball,56);assert.equal(light,3);assert.equal(flames,12);
 assert.equal(prepared,2);assert.equal(ice,1);assert.equal(feet,1);assert.equal(sandbox.frozenSpriteCanvas.width,792);assert(decoded>0&&primes>0);
 const soccer=read('zombie-soccer-view.js');
 const warm= soccer.slice(soccer.indexOf('let matchEffectsReady=false'),soccer.indexOf('let matchWipeBusy=false'));
 let draws=0,trail=0,ground=0,sounds=0;
 const soccerMock={window:{ZZBallSkin:{rampFor(){return {}},frame(img,x,y,w,h){assert(x%64===0&&x<768&&w===64&&h===64);draws++}}},
  ballArt:im,sharpImage:i=>!!i,beginTrailLight(){trail++},groundStamp(){ground++},
  superArt:{fire:['red'],pierce:['blue'],power:['yellow'],dual:['green'],triple:['purple']},
  matchSoundReady:Promise.resolve(),deadline(p){sounds++;return p},setTimeout:f=>setImmediate(f)};
 vm.createContext(soccerMock);vm.runInContext(warm,soccerMock);await soccerMock.prepareMatchEffects();await soccerMock.prepareMatchEffects();
 assert.equal(draws,84);assert.equal(trail,1);assert.equal(ground,7);assert.equal(sounds,2);
 assert(soccer.includes('await track(prepareMatchEffects())'));
 // A legacy loaded strip isn't "ready" while the browser decode is pending.
 let image,finish;
 class I{constructor(){image=this;}decode(){return new Promise(r=>{finish=r})}}
 const deathMock={window:{},Image:I};vm.createContext(deathMock);vm.runInContext(read('assets/ip/death-strips-v307.js'),deathMock);
 const entry={};deathMock.window.ZZDeathStrips.load(entry,'red_brain_cube-normal');
 image.naturalWidth=359*8;image.naturalHeight=358;image.onload();
 assert(entry.loading&&!entry.ready);finish();await Promise.resolve();assert(entry.ready&&!entry.loading);
 console.log('PASS stage-only warmup, selected 56 hero skill cels, four flame ramp combinations, freeze canvas, audio, legacy decode; 84 Soccer cels prepared once before match');
}
main().catch(e=>{console.error(e);process.exitCode=1});
