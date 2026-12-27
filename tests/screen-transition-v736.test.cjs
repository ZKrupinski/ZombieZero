'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/screen-transition-v736.js','utf8'),css=fs.readFileSync('dist/screen-transition-v736.css','utf8');
const layer={hidden:false,dataset:{},setAttribute(){}};const body={children:[],appendChild(el){this.children.push(el)}};
const w={matchMedia:()=>({matches:true})},ctx={window:w,document:{body,createElement:()=>layer},setTimeout,clearTimeout,requestAnimationFrame:f=>setTimeout(f,0)};
vm.runInNewContext(source,ctx);
(async()=>{
 const fx=w.ZZScreenFX;assert.equal(body.children.length,1);assert(layer.hidden);
 const a=fx.cover(),b=fx.cover();assert.equal(await a,await b);assert.equal(fx.phase(),'covered');assert(fx.busy());assert(!layer.hidden);
 await fx.reveal(await a);assert(layer.hidden);assert.equal(fx.phase(),'idle');
 let committed=0;await fx.swap(()=>{assert.equal(fx.phase(),'covered');committed++});await fx.reveal();assert.equal(committed,1);
 assert(layer.hidden);
 const old=await fx.cover();await fx.reveal(old);const current=await fx.cover();await fx.reveal(old);
 assert.equal(fx.phase(),'covered','stale reveal cannot uncover the next screen');await fx.reveal(current);
 assert.equal(fx.phase(),'idle');assert(layer.hidden);
 assert(css.includes('z-index:2147483647'));assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('dialog[open]'));assert(css.includes('zz-wipe-cover'));
 console.log('PASS screen wipe shared cover, black commit, stale token protection, reduced motion, no stuck pointer layer.');
})().catch(e=>{console.error(e);process.exitCode=1});
