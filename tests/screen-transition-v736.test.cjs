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
 assert(css.includes('z-index:2147483647'));assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('dialog[open]'));assert(css.includes('::view-transition-old(root)'));assert(css.includes('zz-menu-in'));assert(css.includes('zz-comic-in'));assert(css.includes('zz-play-in'));assert(!css.includes('zz-wipe-cover'));assert(css.includes('view-transition-name:zz-block-veil'));assert(css.includes('::view-transition-new(zz-block-veil)'));for(const name of ['zz-block-forward','zz-block-back','zz-block-comic','zz-block-impact','zz-block-loader'])assert(css.includes('@keyframes '+name));
 const fallbackLayer={hidden:false,dataset:{},setAttribute(){}},fallbackWin={matchMedia:()=>({matches:false})};
 vm.runInNewContext(source,{window:fallbackWin,document:{body:{appendChild(){}},documentElement:{dataset:{}},createElement:()=>fallbackLayer},setTimeout,clearTimeout});
 const legacy=fallbackWin.ZZScreenFX;
 const mosaicManifest=JSON.parse(fs.readFileSync('dist/assets/ip/renewal-v2/transition/mosaics.json','utf8'));
 const crypto=require('node:crypto');assert.equal(mosaicManifest.grid,8);assert.equal(mosaicManifest.looks.length,36);
 for(const m of mosaicManifest.patterns){const bytes=fs.readFileSync('dist/assets/ip/renewal-v2/transition/'+m.file);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.sha256);assert.equal(new Set(m.order).size,36);assert.equal(m.order.length,64);assert.ok(m.order.every((v,i)=>!(i%8&&v===m.order[i-1])&&!(i>=8&&v===m.order[i-8])));assert(css.includes(m.file+'?v=740'));}
 const start=await legacy.cover(false,'menu'),first=fallbackLayer.dataset.mosaic;assert(['0','1','2'].includes(first));await legacy.reveal(start);
 const next=await legacy.cover(false,'return');assert.notEqual(fallbackLayer.dataset.mosaic,first,'next transition changes mosaic');assert.match(fallbackLayer.dataset.mosaicOffset,/^-?\d+,-?\d+$/);await legacy.reveal(next);
 const ticket=await legacy.cover(false,'comic');assert.equal(legacy.phase(),'covered');assert.equal(fallbackLayer.dataset.engine,'fallback');assert.equal(fallbackLayer.dataset.style,'comic');
 await legacy.reveal(ticket);assert(fallbackLayer.hidden);assert.equal(legacy.phase(),'idle');
 console.log('PASS shared cover, stale token protection, reduced motion, cinematic overlap CSS and no stuck pointer layer.');
})().catch(e=>{console.error(e);process.exitCode=1});
