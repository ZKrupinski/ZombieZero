'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const baseNames='click close toggle confirm denied upgrade equip unlock comicTurn stageReady trashThrow trashHit trashBreak wallPlace wallRemove wallHit wallBreak saw ice lure mole deviceHit skillFire skillPierce skillPower skillSlow skillDouble skillTriple skillBig skillShield skillExpire fire hit kill powerhit bosshit'.split(' ');
(async()=>{
 const w={window:{},setTimeout};vm.runInNewContext(read('dist/audio-fx.js'),w);
 const audio={createBuffer(ch,length,rate){const samples=new Float32Array(length);return {rate,length,ch,samples,getChannelData(){return samples}}}};
 const bank=await w.window.ZZAudioFXBank.render(audio);
 const director=read('dist/audio-director.js'),v=director.match(/assets\/audio-v(\d+)\//)?.[1];
 assert(v);
 const revised=Number(v)>=639;
 const expected=revised?[...baseNames,'pierceHit']:baseNames;
 assert.deepEqual(Object.keys(bank).sort(),expected.sort());
 assert.equal(bank,await w.window.ZZAudioFXBank.render(audio));
 let memory=0;
 for(const [name,value] of Object.entries(bank)){
  const variants=Array.isArray(value)?value:[value];assert.ok(variants.length>=1&&variants.length<=4,name);
  for(const b of variants){
   let peak=0;for(const x of b.samples)peak=Math.max(peak,Math.abs(x));
   assert.ok(b.ch===1&&b.rate>=22050&&b.rate<=48000&&b.length>=1000&&peak>.1&&peak<.99,name);
   memory+=b.samples.byteLength;
  }
 }
 assert.ok(memory<3.8*1024*1024,'sample bank remains bounded');
 const game=read('dist/game.js'),fortress=read('dist/fortress-mode.js'),index=read('dist/index.html');
 for(const token of ["'stageReady'","'stageStart'","'gameOver'","'comicTurn'","'trashThrow'","'trashHit'","'deviceHit'"])assert.ok(game.includes(token),token);
 for(const token of ["'wallPlace'","'wallRemove'","'wallBreak'","'mole'","ZZAudioCue?.(w.kind"])assert.ok(fortress.includes(token),token);
 const fx=index.indexOf('audio-fx.js?v='+v),mix=index.indexOf('audio-director.js?v='+v);
 assert.ok(fx!==-1&&mix!==-1&&fx<mix&&mix<index.indexOf('<script src="game.js?'));
 const tracks=['title','upgrade','garage','claw','comic','stage-start','clear','game-over',...(revised?['battle','boss']:[])];
 let size=0;
 for(const name of tracks){
  const asset=fs.readFileSync(path.join(root,'dist/assets/audio-v'+v,name+'.mp3'));
  assert.ok(asset.length>5000&&(asset.subarray(0,3).toString()==='ID3'||asset[0]===255),name);size+=asset.length;
 }
 assert.ok(size<2.2*1024*1024,'music stays lightweight');
 if(revised){
  assert.ok(game.includes("if(piercing)globalThis.ZZAudioCue?.('pierceHit'"));
  assert.ok(director.includes('candidates.length>5')&&director.includes('active.size>=9'));
  assert.ok((Array.isArray(bank.hit)?bank.hit.length:1)>=2,'repeated impacts have distinct alternating takes');
 }
 console.log('PASS '+tracks.length+' original tracks, '+expected.length+' cached cues, asset budgets and sound hooks');
})().catch(error=>{console.error(error);process.exitCode=1});
