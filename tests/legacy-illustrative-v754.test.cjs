'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..','dist'),dir='assets/ip/v2/legacy-illustrative-v754';
const manifest=JSON.parse(fs.readFileSync(path.join(root,dir,'manifest.json')));
const win={};vm.runInNewContext(fs.readFileSync(path.join(root,'assets/ip/v2/legacy-illustrative-v754.js'),'utf8'),{window:win});
const api=win.ZZLegacyIllustrative,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(manifest.totalFiles,61);assert.equal(manifest.totalCells,1040);
if(manifest.partialFamilies){
 assert.deepEqual(manifest.partialFamilies,['volume_bag','wooden_crate']);
 assert.equal(manifest.reusedFiles,52);assert.equal(manifest.renderedFiles,9);
 assert.equal(manifest.reused.length,52);assert.equal(manifest.partialAudit.length,9);
 for(const r of manifest.reused){const f=manifest.files.find(v=>v.source===r.source);assert(f&&f.sha256===r.sha256);}
 assert(manifest.partialAudit.filter(a=>a.id==='volume_bag'||a.id==='roster').every(a=>a.opaqueRGBDiff===0));
 assert(manifest.partialAudit.some(a=>a.id==='roster'&&a.untargetedRowBytes===2*768*768*4));
}
assert.equal(manifest.files.reduce((a,r)=>a+r.bytes,0),manifest.totalBytes);
assert(manifest.totalBytes<2*manifest.originalBytes); // compressed originals stay intact; no runtime allocation increase.
for(const r of manifest.files){
 const src=fs.readFileSync(path.join(root,r.source)),variant=fs.readFileSync(path.join(root,r.variant));
 assert.equal(src.length,r.sourceBytes);assert.equal(variant.length,r.bytes);
 assert.equal(sha(src),r.sourceSha256);assert.equal(sha(variant),r.sha256);
 assert(r.alphaExact);assert.equal(r.codecRGBRmse,0);
 assert.equal(r.width/r.cellWidth*r.height/r.cellHeight,r.cells);
 assert.equal(api.route(r.source).split('?')[0],r.variant);
 assert.equal(api.route('./'+r.source+'?old=1').split('?')[0],r.variant);
 const im={naturalWidth:r.width,naturalHeight:r.height};assert(api.valid(im,r.source));
 assert(!api.valid({...im,naturalHeight:r.height+1},r.source));
}
const unchanged=['assets/ip/v2/green_zombie.png','assets/ip/new-enemies/E01.webp','https://example.net/trash-bag-v145.png','other/trash-bag-v145.png','assets/ip/v2/modular/base.webp'];
for(const src of unchanged)assert.equal(api.route(src),src);
const src='assets/ip/v2/elites/trash-bag-v145.png';let loads=0,errors=0;
const img={naturalWidth:1344,naturalHeight:1176,onload(){loads++},onerror(){errors++}};
api.assign(img,src);assert.equal(img.src,api.route(src));img.onload();assert.equal(loads,1);
api.assign(img,src);img.onerror();assert.equal(img.src,src);assert.equal(errors,0);img.onload();assert.equal(loads,2);
api.assign(img,src);img.naturalWidth=1;img.onload();assert.equal(img.src,src);assert.equal(loads,2);img.onerror();assert.equal(errors,1);
const soccer={};api.tracked(soccer,'./soccer-roster.webp?v=659');assert.equal(api.original(soccer),'./soccer-roster.webp?v=659');assert(soccer.src.includes(dir));
(async()=>{
 const im={naturalWidth:1344,naturalHeight:1176,decode:async function(){if(this.src!==src)throw Error('variant missing')}};
 await api.decode(im,src);assert.equal(im.src,src);
 const texts=['assets/ip/v2/elite-zombies-v145.js','assets/ip/v2/large-bosses-v146.js','assets/ip/v2/object-zombies.js','assets/ip/death-strips-v307.js','crane-ui.js','zombie-soccer-view.js'];
 for(const file of texts)assert(fs.readFileSync(path.join(root,file),'utf8').includes('ZZLegacyIllustrative'),file);
 for(const file of ['index.html','zombie-soccer.html'])assert(fs.readFileSync(path.join(root,file),'utf8').includes('legacy-illustrative-v754.js'));
 console.log('Legacy illustrative: 61 immutable originals, 1040 exact-alpha cells, all routes, no unrelated paths, success/error/bad-geometry fallback');
})().catch(err=>{console.error(err);process.exitCode=1;});
