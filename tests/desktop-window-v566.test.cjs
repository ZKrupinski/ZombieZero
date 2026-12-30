'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync('dist/app.js','utf8');
const section=app.slice(app.indexOf('const desktopWindowScale='),app.indexOf('// Position the retry control'));
function harness({query='',touch=0,ua='Desktop Chrome',fine=true,blocked=false}={}){
 const opened=[],sizes=[],vars={},popup={closed:false,focus(){this.focused=true}};
 const window={innerWidth:1200,innerHeight:900,outerWidth:1216,outerHeight:980,location:{search:query,href:'https://example.test/game/'+query},screen:{availWidth:2560,availHeight:1440},matchMedia:q=>({matches:fine&&q==='(pointer: fine)'}),open(...args){opened.push(args);return blocked?null:popup},resizeTo(...a){sizes.push(a)}};
 const document={fullscreenElement:null},root={classList:{toggle(){}},style:{setProperty(k,v){vars[k]=v}}};
 const ctx=vm.createContext({window,document,root,navigator:{maxTouchPoints:touch,userAgent:ua},URL,Math,Number,console,standalone:()=>false,resizeCanvas(){},placeOverlayFullscreen(){},clearTimeout,setTimeout});
 vm.runInContext(section,ctx);
 return {window,document,opened,sizes,vars,run:s=>vm.runInContext(s,ctx)};
}
const desktop=harness();assert.equal(desktop.run('openDesktopGame()'),true);assert.equal(desktop.opened.length,1);assert.match(desktop.opened[0][0],/zzGameWindow=1/);assert.match(desktop.opened[0][2],/width=675,height=1065/);assert.match(desktop.opened[0][2],/resizable=yes/);assert.equal(desktop.run('openDesktopGame()'),true);assert.equal(desktop.opened.length,1);
const child=harness({query:'?zzGameWindow=1'});assert.equal(child.run('openDesktopGame()'),false);child.window.innerWidth=1600;child.window.innerHeight=1300;child.window.outerWidth=1616;child.window.outerHeight=1380;child.run('fit()');assert.equal(child.vars['--board-width'],'675px');assert.equal(child.vars['--board-height'],'1065px');child.run('restoreDesktopWindow()');assert.deepEqual(child.sizes[0],[691,1145]);for(let i=0;i<20;i++){child.window.innerWidth=449+i%2;child.window.innerHeight=709+i%2;child.run('restoreDesktopWindow()');}assert.equal(child.sizes.length,1,'DPI oscillation cannot issue repeated resizeTo');child.window.innerWidth=1200;child.window.innerHeight=900;child.document.fullscreenElement={};child.run('fit()');assert(Math.abs(parseFloat(child.vars['--board-height'])-900)<1e-6);child.run('restoreDesktopWindow()');assert.equal(child.sizes.length,1);child.document.fullscreenElement=null;child.run('fit()');assert(Math.abs(parseFloat(child.vars['--board-height'])-900)<1e-6);
const phone=harness({ua:'Android Chrome',touch:1,fine:false});assert.equal(phone.run('openDesktopGame()'),false);assert.equal(phone.opened.length,0);phone.run('fit()');assert(Math.abs(parseFloat(phone.vars['--board-height'])-900)<1e-6);
const blocked=harness({blocked:true});assert.equal(blocked.run('openDesktopGame()'),false);assert(Math.abs(parseFloat(blocked.vars['--board-width'])-450*900/710)<1e-6);
const small=harness();small.window.screen={availWidth:1920,availHeight:1080};assert.equal(small.run('openDesktopGame()'),true);assert.match(small.opened[0][2],/width=644,height=1016/);
assert(!app.includes('scheduleDesktopRestore')&&app.includes("window.addEventListener('resize',fit)"),'resize never requests another OS window resize');
assert(app.includes('if(openDesktopGame())return;'),'launcher still opens the child synchronously');
const autoStartAt=app.indexOf('  if(desktopPopup||soccerReturn){');
const autoStartTo=app.indexOf("  window.addEventListener('keydown'",autoStartAt);
assert(autoStartAt>=0&&autoStartTo>autoStartAt);
const autoStart=app.slice(autoStartAt,autoStartTo);
for(const [desktopPopup,soccerReturn] of [[true,false],[false,true],[false,false]]){
 const queue=[],calls=[];
 vm.runInNewContext(autoStart,{desktopPopup,soccerReturn,
  restoreDesktopWindow(){calls.push('resize')},bootStart:{click(){calls.push('click')}},
  setTimeout(fn,delay){assert.equal(delay,0);queue.push(fn)}});
 assert.deepEqual(calls,[],'auto-start lets the current script finish first');
 assert.equal(queue.length,desktopPopup||soccerReturn?1:0);
 for(const callback of queue)callback();
 assert.deepEqual(calls,desktopPopup?['resize','click']:soccerReturn?['click']:[],
  'popup and Soccer return can start without window load or decorative artwork');
}
console.log('PASS v750: desktop 1.5x popup, small monitor constraint, fullscreen return, mobile and blocked-popup fallback');

