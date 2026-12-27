'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/index.html','utf8'),app=fs.readFileSync('dist/app.js','utf8');
const page=html.indexOf('id="zz-launch-cover"');
assert(page<html.indexOf('<script src=')&&page<html.indexOf('rel="stylesheet"'),'loading shell before external render blockers');
assert.match(html.slice(page,page+16500),/data:image\/webp;base64,/);
const block=html.match(/<script id="zz-launch-meter-v689">([\s\S]*?)<\/script>/)[1];
const keys=new Set(['zz-launching']),listeners={},callbacks=[];
const nodes=()=>({textContent:'',hidden:false,attrs:{},addEventListener(){},setAttribute(k,v){this.attrs[k]=v;}});
const meter=nodes(),cover={...nodes(),style:{setProperty(k,v){this[k]=v}},children:{'.zz-load-meter':meter},querySelector(k){return this.children[k]??=(nodes());}};
const C=vm.createContext({URL,URLSearchParams,window:{},navigator:{languages:['ko']},location:{href:'https://example.test/ZombieZero/',search:''},
 localStorage:{getItem:()=>null},setTimeout(fn){callbacks.push(fn);return callbacks.length;},clearTimeout(){},document:{documentElement:{classList:{remove:k=>keys.delete(k)}},
 getElementById:id=>id==='zz-launch-cover'?cover:null,addEventListener:(k,f)=>listeners[k]=f,removeEventListener:(k)=>delete listeners[k]}});
vm.runInContext(block,C);
assert.equal(meter.attrs['aria-valuenow'],undefined,'before known downloads, use an indeterminate bar');
listeners.load({target:{tagName:'SCRIPT',src:'https://example.test/ZombieZero/locale-preview.js?v=635'}});
const progress=Number(meter.attrs['aria-valuenow']);
assert(progress>0&&progress<100);
listeners.load({target:{tagName:'IMG',src:'https://example.test/some-optional.webp'}});
listeners.load({target:{tagName:'SCRIPT',src:'https://example.test/ZombieZero/locale-preview.js?v=635'}});
assert.equal(Number(meter.attrs['aria-valuenow']),progress,'optional and repeated files cannot advance real progress');
callbacks[0]();assert.equal(cover.children['.zz-load-action'].hidden,false);
C.window.ZZLaunchCover.ready();
assert.equal(meter.attrs['aria-valuenow'],'100');assert.equal(cover.hidden,true);assert(!keys.has('zz-launching'));
assert.match(app,/action==='loading-shell-ready'\)\{const active=soccerHost;active\.loading\?\.remove\(\);revealSoccerHost\(active\)/);
console.log('Inline load art, real milestones, stalled-launch recovery and Soccer handoff verified.');
