'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('dist/app.js','utf8'),game=fs.readFileSync('dist/game.js','utf8');
const shell=app.slice(app.indexOf('const desktopWindowScale='),app.indexOf('const desktopBrowser='))+app.slice(app.indexOf('let desktopFixed='),app.indexOf('function restoreDesktopWindow()'));
const gate=game.slice(game.indexOf('let audioWindowAllowed='),game.indexOf('function audioRunning()'));
function make({child=false,blocked=false}={}){
 const popup={closed:false,focusCalls:0,focus(){this.focusCalls++}};
 let hush=0,fitCalls=0;
 const ctx={URL,Math,console,master:{gain:{value:.58}},musicBus:{gain:{value:.6}},sound:true,desktopPopup:child,desktopBrowser:()=>true,
 standalone:()=>false,fit:()=>fitCalls++,ZZAudioDirector:{hush:()=>hush++},
 location:{href:'https://test.example/ZombieZero/'},open:()=>blocked?null:popup};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(gate+shell,ctx);
 return {ctx,popup,hush:()=>hush,fits:()=>fitCalls,open:()=>vm.runInContext('openDesktopGame()',ctx)};
}
const a=make(),b=make({child:true});
assert.equal(a.open(),true);
assert.equal(a.ctx.master.gain.value,0);
assert.equal(a.ctx.musicBus.gain.value,0);
assert.equal(a.hush(),1);
assert.equal(b.ctx.ZZSyncAudioWindow(),true);
assert.equal(b.ctx.master.gain.value,.58);
assert.equal(b.open(),false);
assert.equal(a.open(),true);
assert.equal(a.hush(),1,'same popup does not restart parent audio');
assert.equal(a.popup.focusCalls,2);
a.popup.closed=true;
assert.equal(a.ctx.ZZSyncAudioWindow(),true);
assert.equal(a.ctx.master.gain.value,.58);
const c=make();c.open();c.ctx.sound=false;c.popup.closed=true;c.ctx.ZZSyncAudioWindow();
assert.equal(c.ctx.master.gain.value,0,'closing child never unmutes user preference');
const d=make({blocked:true});assert.equal(d.open(),false);assert.equal(d.fits(),1);assert.equal(d.ctx.ZZSyncAudioWindow(),true);
assert.equal(d.ctx.master.gain.value,.58,'popup blocker leaves in-tab sound');
assert.ok(game.includes('if(!syncAudioWindow())return;')&&game.includes('globalThis.ZZSyncAudioWindow?.()===false'));
console.log('PASS launcher relinquishes master and stage music; popup, close and blocked fallback route audio correctly');
