'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const names='click close toggle confirm denied upgrade equip unlock comicTurn stageReady trashThrow trashHit trashBreak wallPlace wallRemove wallHit wallBreak saw ice lure mole deviceHit skillFire skillPierce skillPower skillSlow skillDouble skillTriple skillBig skillShield skillExpire fire hit kill powerhit bosshit'.split(' ');
(async()=>{
 const w={window:{},setTimeout};vm.runInNewContext(read('dist/audio-fx.js'),w);
 const audio={createBuffer(ch,length,rate){const samples=new Float32Array(length);return {rate,length,ch,samples,getChannelData(){return samples}}}};
 const bank=await w.window.ZZAudioFXBank.render(audio);
 assert.deepEqual(Object.keys(bank).sort(),names.sort());
 assert.equal(bank,await w.window.ZZAudioFXBank.render(audio));
 for(const [name,b] of Object.entries(bank)){
  let peak=0;for(const x of b.samples)peak=Math.max(peak,Math.abs(x));
  assert.ok(b.ch===1&&b.rate===24000&&b.length>=1000&&peak>.1&&peak<.65,name);
 }
 const game=read('dist/game.js'),fortress=read('dist/fortress-mode.js'),index=read('dist/index.html');
 for(const token of ["'stageReady'","'stageStart'","'gameOver'","'comicTurn'","'trashThrow'","'trashHit'","'deviceHit'"])assert.ok(game.includes(token),token);
 for(const token of ["'wallPlace'","'wallRemove'","'wallBreak'","'mole'","ZZAudioCue?.(w.kind"])assert.ok(fortress.includes(token),token);
 assert.ok(index.indexOf('audio-fx.js?v=638')<index.indexOf('audio-director.js?v=638'));
 assert.ok(index.indexOf('audio-director.js?v=638')<index.indexOf('<script src="game.js?'));
 for(const name of ['title','upgrade','garage','claw','comic','stage-start','clear','game-over']){
  const asset=fs.readFileSync(path.join(__dirname,'../dist/assets/audio-v638',name+'.mp3'));
  assert.ok(asset.length>6000&&(asset.subarray(0,3).toString()==='ID3'||asset[0]===255),name);
 }
 console.log('PASS original score assets, canonical hook names and 36 cached sound cues');
})().catch(error=>{console.error(error);process.exitCode=1});
