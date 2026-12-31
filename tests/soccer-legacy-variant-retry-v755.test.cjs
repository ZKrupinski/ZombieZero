'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const start=source.indexOf('async function matchImage('),end=source.indexOf('function matchFont(',start);
assert(start>=0&&end>start);
const run=new Function('window','location','sharpImage','waitImage','decodedAssets','assetSources','let assetRetry=0;'+source.slice(start,end)+';return matchImage;');
const orig='assets/ip/v2/wooden_crate.png',variant='assets/ip/v2/legacy-illustrative-v754/wooden_crate.webp?v=755-wood-white-edge3';
const location={href:'https://example.invalid/ZombieZero/zombie-soccer.html'};
async function scenario({tracked=true,initialComplete=false,failures=0,retry=true}){
 const calls=[],im={complete:initialComplete,naturalWidth:0,naturalHeight:0};
 let current=tracked?variant:'assets/fx/other.webp';
 Object.defineProperty(im,'src',{get:()=>current,set:value=>{current=value;im.complete=false;im.naturalWidth=im.naturalHeight=0}});
 const api={original:x=>tracked?orig:undefined,route:x=>x===orig?variant:x,valid:x=>x.naturalWidth===1024&&x.naturalHeight===512};
 const wait=async x=>{calls.push(x.src);if(calls.length<=failures)throw Error('decode failed');x.naturalWidth=1024;x.naturalHeight=512;x.complete=true;};
 const match=run({ZZLegacyIllustrative:api},location,x=>x.naturalWidth>0,wait,new WeakSet(),new WeakMap());
 if(!retry&&failures){await assert.rejects(match(im,retry));return calls;}
 await match(im,retry);return calls;
}
(async()=>{
 let a=await scenario({initialComplete:true});assert.equal(a.length,1);assert(a[0].includes('legacy-illustrative-v754/wooden_crate.webp'));
 a=await scenario({failures:1});assert.equal(a.length,2);assert(a.every(v=>v.includes('legacy-illustrative-v754/wooden_crate.webp')));
 a=await scenario({failures:2});assert.equal(a.length,3);assert(a[0].includes('legacy-illustrative-v754/wooden_crate.webp'));assert(a[1].includes('legacy-illustrative-v754/wooden_crate.webp'));assert(a[2].includes('assets/ip/v2/wooden_crate.png')&&!a[2].includes('legacy-illustrative'));
 a=await scenario({tracked:false,failures:1});assert.equal(a.length,2);assert(a.every(v=>v.includes('assets/fx/other.webp')));
 a=await scenario({retry:false,failures:1});assert.equal(a.length,1);
 console.log('PASS: legacy Soccer variant survives transient initial/first decode failure; original only after final routed failure; existing nonlegacy and no-retry behavior preserved.');
})().catch(e=>{console.error(e);process.exitCode=1;});
