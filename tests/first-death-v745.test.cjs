'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root='dist/assets/ip/renewal-v2/';
const manifest=JSON.parse(fs.readFileSync(root+'death/death_manifest.json','utf8'));
let creations=0,reads=0,closed=0,reject=false;
const fakeContext=()=>({drawImage(){},getImageData(){reads++;return {data:new Uint8ClampedArray([110,155,62,255])}},putImageData(){}});
const sandbox={URL,URLSearchParams,location:{href:'https://example.test/',search:''},
 document:{createElement(){creations++;return {width:0,height:0,getContext:fakeContext}}},
 async createImageBitmap(cv){if(reject)throw Error('simulated unsupported');return {packed:true,width:cv.width,height:cv.height,close(){closed++}};}};
sandbox.parent=sandbox;vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(root+'renewal_renderer.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync(root+'renewal_stage_bridge.js','utf8'),sandbox);
const {RenewalMotionRenderer:R}=sandbox.ZZRenewalCatalog,B=sandbox.ZZRenewalBridge;
function assets(){const images={};for(const meta of Object.values(manifest.packs)){images[meta.file]={file:meta.file,pixels:meta.size[0]*meta.size[1]};if(meta.mask_file)images[meta.mask_file]={file:meta.mask_file,pixels:meta.size[0]*meta.size[1]};}return images;}
function tracked(){const stats={blits:0,largest:0,direct:0};return {stats,drawImage(img){stats.blits++;stats.largest=Math.max(stats.largest,img.width&&img.height?img.width*img.height:img.pixels||0);if(img.file)stats.direct++;}};}
const reacted=(v,f)=>f<2?{...v,face:29}:f===2?{...v,face:26}:v;
async function main(){
 let baselinePeak=0,baselineMisses=0,oldFirstBlits=0,newFirstBlits=0,packedPeak=0,firstPagePeak=0,largestPage=0,checked=0,frames=0;
 for(const [mode,start] of [['campaign',1],['mini',1],['fortress',1],['endless',51]])for(let i=0;i<50;i++){
   const stage=start+i,pool=B.stageCohort(B.wardrobeBank(stage,mode),stage,mode);
   const baseline=new R(manifest,assets(),{maxBytes:8*1024*1024});baseline.warmMotion(pool);
   const oldCalls=tracked(),oldReads=reads,oldMiss=baseline.stats.misses;
   for(const v of [pool[0],pool[1]])for(const k of manifest.kinds)assert(baseline.drawMotion(oldCalls,reacted(v,0),k,0,100,100,.52));
   baselinePeak=Math.max(baselinePeak,oldCalls.stats.largest);baselineMisses+=baseline.stats.misses-oldMiss;oldFirstBlits+=oldCalls.stats.blits;
   assert(oldCalls.stats.direct>0);void oldReads;
   const packed=new R(manifest,assets(),{maxBytes:8*1024*1024});
   const warm={count:0,save(){},restore(){},setTransform(){},drawImage(img,sx,sy,w,h,dx,dy,dw,dh){assert(img.packed);assert(sx>=2&&sy>=2);assert(w>0&&h>0);assert(sx+w<=img.width&&sy+h<=img.height);assert.equal(dx,0);assert.equal(dy,0);assert.equal(dw,1);assert.equal(dh,1);assert.equal(this.globalCompositeOperation,'destination-over');this.count++;}};
   let before=closed;
   const count=await packed.warmPackedDeathSprites(pool,warm);
   assert(count>=300&&count<=336,{mode,stage,count});
   assert.equal(packed.packedPages.length,16);assert.equal(warm.count,16);assert(packed.packedBytes<=42*1024*1024);
   packedPeak=Math.max(packedPeak,packed.packedBytes);
   firstPagePeak=Math.max(firstPagePeak,packed.packedPages[0].width*packed.packedPages[0].height*4);
   largestPage=Math.max(largestPage,...packed.packedPages.map(q=>q.width*q.height*4));
   assert.equal(Object.keys(packed.images).length,0);assert.equal(packed.cacheBytes,0);
   const afterReads=reads,afterCreations=creations,misses=packed.stats.misses;
   const calls=tracked();
   for(const v of pool)for(const k of manifest.kinds){
     assert(packed.available(v,k));
     for(let f=0;f<manifest.frames;f++){
       assert(packed.drawMotion(calls,reacted(v,f),k,f,100,100,.52));frames++;
     }
   }
   assert.equal(calls.stats.blits,336);assert.equal(calls.stats.direct,0);
   assert.equal(packed.stats.misses,misses);assert.equal(reads,afterReads);assert.equal(creations,afterCreations);
   const first=tracked();for(const v of [pool[0],pool[1]])for(const k of manifest.kinds)assert(packed.drawMotion(first,reacted(v,0),k,0,100,100,.52));newFirstBlits+=first.stats.blits;
   packed.resetCaches();assert.equal(closed-before,16);assert.equal(packed.packedBytes,0);
   checked++;
 }
 const pool=B.stageCohort(B.wardrobeBank(1,'campaign'),1,'campaign');
 const fallback=new R(manifest,assets(),{maxBytes:8*1024*1024});reject=true;
 assert.equal(await fallback.warmPackedDeathSprites(pool),0);assert(Object.keys(fallback.images).length>0);
 fallback.warmMotion(pool);assert(fallback.drawMotion(tracked(),reacted(pool[0],0),'normal',0,0,0,.52));
 console.log(JSON.stringify({checked,frames,baselinePeakMiB:baselinePeak*4/1048576,baselineMisses,oldFirstBlits,newFirstBlits,packedPeakMiB:packedPeak/1048576,firstPagePeakMiB:firstPagePeak/1048576,largestPageMiB:largestPage/1048576,released:true,fallback:true}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
