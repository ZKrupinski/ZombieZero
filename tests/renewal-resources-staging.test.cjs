'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve('dist/assets/ip/renewal-v2');
const read=(d,f)=>JSON.parse(fs.readFileSync(path.join(root,d,f),'utf8'));
let bytes=0,cells=0,empty=0,files=0;
function checkPack(dir,p,cell){
 assert(Array.isArray(p.size)&&p.size.length===2&&p.size.every(n=>n>0&&n<=4096));
 for(const [f,hash] of [[p.file,p.sha256],[p.mask_file,p.mask_sha256]]){
  if(!f)continue;assert.equal(path.basename(f),f);assert(/\.(webp|png)$/.test(f));
  const data=fs.readFileSync(path.join(root,dir,f));assert.equal(crypto.createHash('sha256').update(data).digest('hex'),hash);bytes+=data.length;files++;
 }
 for(const e of Object.values(p.entries)){
  cells++;if(e.empty){empty++;continue}
  const [x,y,w,h]=e.rect,[ox,oy]=e.offset;
  assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=p.size[0]&&y+h<=p.size[1]);
  assert(ox>=0&&oy>=0&&ox+w<=cell[0]&&oy+h<=cell[1]);
 }
}
const walk=read('walk','manifest.json');assert.equal(walk.outfit_ids.length,36);assert.equal(walk.face_ids.length,36);assert.equal(walk.hair_ids.length,18);assert.equal(walk.palette.length,8);
assert.equal(walk.model_version,'quality-v1.5-soft-plane-contact');assert.equal(walk.projection,'perspective');assert(walk.camera_span>4);assert.deepEqual(walk.directions,['front','left','right']);assert.equal(Object.keys(walk.body).length,36);
for(const p of Object.values(walk.body)){assert.equal(Object.keys(p.entries).length,24);assert(p.mask_file);checkPack('walk',p,[walk.cell,walk.cell])}
for(const p of [walk.head,walk.face,walk.hair])checkPack('walk',p,[walk.cell,walk.cell]);
for(const [kind,modules,expected,emptyCount] of [['hit',92,184,0],['brain',92,736,2],['death',93,1488,10]]){
 const m=read(kind,kind+'_manifest.json');assert.equal(m.source_model_version,'quality-v1.5-soft-plane-contact');assert.equal(m.modules.length,modules);assert.equal(m.total_cells,expected);assert.equal(m.empty_cells,emptyCount);
 const before=cells;for(const p of Object.values(m.packs))checkPack(kind,p,m.cell);assert.equal(cells-before,expected);
 assert(m.packs.faceTone.mask_file&&!m.packs.face.mask_file);assert.equal(Object.keys(m.packs.faceTone.entries).length,m.frames*m.kinds.length*2);
 for(let n=1;n<=36;n++){const c='C'+String(n).padStart(2,'0');assert(m.packs[c].mask_file);for(const k of m.kinds)for(let f=0;f<m.frames;f++)assert(m.packs[c].entries[c+'/'+k+'/'+f])}
}
assert.equal(empty,12);assert(bytes<=12_000_000,'lossless atlas byte budget');assert.equal(files,311);
const hitManifest=read('hit','hit_manifest.json'),deathManifest=read('death','death_manifest.json');
assert(hitManifest.packs.brain.entries['BRAIN/hit/0']);assert(hitManifest.cell[1]>128);
assert(deathManifest.packs.burst.entries['BURST/critical/3']);assert(deathManifest.cell[0]>240);assert.equal(deathManifest.reference_height,112);assert(Math.abs(deathManifest.reference_height*deathManifest.display_scale-140*(100/240))<.001);assert(deathManifest.source_reference_height<=112);
const adapterCode=fs.readFileSync(path.join(root,'renewal_game_adapter.js'),'utf8');
const adapterSandbox={};vm.createContext(adapterSandbox);vm.runInContext(adapterCode,adapterSandbox);
const motion=adapterSandbox.ZZRenewalStaging.frameOf;
for(const expression of ['','half-lid','heart-eyes','raised-brow']){assert.equal(motion({recoil:.29,expression},0).kind,'hit');assert.equal(motion({recoil:.29,expression},0).frame,0);assert.equal(motion({recoil:.10,expression},0).frame,1);assert.equal(motion({recoil:0,expression},0).kind,'walk')}
const bridge=fs.readFileSync(path.join(root,'renewal_stage_bridge.js'),'utf8');
let fetches=0;const sandbox={URL,URLSearchParams,location:{search:'',href:'https://example.test/'},fetch(){fetches++;throw Error('default must not fetch')}};sandbox.parent=sandbox;vm.createContext(sandbox);vm.runInContext(bridge,sandbox);
assert.equal(sandbox.ZZRenewalBridge.enabled,true);assert.equal(sandbox.ZZRenewalBridge.status().packedCohort,true);assert.equal(fetches,0,'title startup must not eagerly decode renewal assets');
const fallbackSandbox={URL,URLSearchParams,location:{search:'?renewalLegacy=1',href:'https://example.test/?renewalLegacy=1'},fetch(){fetches++;throw Error('legacy must not fetch')}};fallbackSandbox.parent=fallbackSandbox;vm.createContext(fallbackSandbox);vm.runInContext(bridge,fallbackSandbox);
assert.equal(fallbackSandbox.ZZRenewalBridge.enabled,false);assert.equal(fallbackSandbox.ZZRenewalBridge.requestStage(1,'campaign'),null);assert.equal(fetches,0);
const embedded={URL,URLSearchParams,location:{search:'?embedded=1',href:'https://example.test/zombie-soccer.html?embedded=1'},parent:fallbackSandbox};vm.createContext(embedded);vm.runInContext(bridge,embedded);assert.equal(embedded.ZZRenewalBridge.enabled,false,'legacy parent policy inherited');
const bridgeApi=sandbox.ZZRenewalBridge;
// Exact shelf pack simulation for the actual walk cells. The current 16 MiB
// cache fits every direction/frame without falling back to layered drawings.
function packedPageCount(pool,side=1024){
 let pages=1,sx=2,sy=2,row=0;
 for(const d of walk.directions)for(const v of pool)for(let f=0;f<8;f++){
  const body=walk.body['C'+String(v.outfit).padStart(2,'0')].entries[d+'/'+f],
    face=walk.face.entries['A'+String(v.face).padStart(2,'0')+'/'+d],
    hair=walk.hair.entries['H'+String(v.hair>30?v.hair-30:v.hair>18?v.hair-18:v.hair).padStart(2,'0')+'/'+d],
    head=walk.head.entries[d],offset=walk.head_frame_offsets[d][f].map(Math.round),
    all=[[body,[0,0]],[head,offset],[face,offset],[hair,offset]];
  const x=Math.min(...all.map(([e,o])=>e.offset[0]+o[0])),y=Math.min(...all.map(([e,o])=>e.offset[1]+o[1])),
    right=Math.max(...all.map(([e,o])=>e.offset[0]+o[0]+e.rect[2])),bottom=Math.max(...all.map(([e,o])=>e.offset[1]+o[1]+e.rect[3])),w=right-x,h=bottom-y;
  if(sx+w+2>side){sx=2;sy+=row+4;row=0}
  if(sy+h+2>side){pages++;sx=2;sy=2;row=0}
  sx+=w+4;row=Math.max(row,h)
 }
 return pages;
}
const parts=['outfit','face','hair','skin'],base=[1,4,1,1];
const signature=v=>parts.map(part=>v[part]).join(':');
for(const [mode,start] of [['campaign',1],['mini',1],['fortress',1],['endless',51]]){
 const seen=new Set();
 for(let i=0;i<50;i++){
  const stage=start+i,tier=bridgeApi.tierForStage(stage,mode),ids=Array.from(bridgeApi.wardrobeBank(stage,mode)),pool=bridgeApi.stageCohort(ids,stage,mode);
  assert.equal(tier,i>=8?3:i>=3?2:1);
  assert(ids.includes(1)&&ids.length===12);for(const id of ids){seen.add(id);assert(bridgeApi.styleTier('outfit',id)<=tier)}
  assert.equal(pool.length,21);assert.equal(new Set(pool.map(signature)).size,21);
  for(const [j,v] of pool.entries()){assert(ids.includes(v.outfit));for(const part of parts)assert(bridgeApi.styleTier(part,v[part])<=tier);if(j>0)assert(parts.filter((p,k)=>v[p]!==base[k]).length>=2)}
  assert(packedPageCount(pool)<=4,'budget-preserving fallback must fit existing 16 MiB');
  assert.equal(packedPageCount(pool,2048),1,'all 504 cells must fit one immutable 2048px page');
  const actors=Array.from({length:144},(_,x)=>bridgeApi.appearanceFor(stage,mode,pool,{seed:x*.12345+.02},x));
  const canon=actors.filter(v=>signature(v)===base.join(':')).length;
  assert(canon>=12&&canon<=48,'canonical mascot remains common individually without dominating');
  assert(new Set(actors.map(signature)).size>=18,'visibly diverse 144 actor formation');
  assert.equal(new Set(actors.slice(0,7).map(signature)).size,7,'small formations must contain differing appearances');
  if([0,3,8].includes(i))assert(parts.some(part=>bridgeApi.styleTier(part,pool[1][part])===tier),'new tier spotlight');
  if(i===0)assert(parts.every(part=>new Set(actors.map(v=>v[part])).size>=4),'early variety across every component');
  assert(actors.some(v=>v.hair>=19&&v.hair<=30)&&actors.some(v=>v.hair>=31&&v.hair<=42),'red and yellow visible every stage');
 }
 assert.equal(seen.size,36);
}

const web=fs.readFileSync('dist/game.js','utf8');assert(web.includes('ZZRenewalBridge?.beginStage(wave,runMode,foes)'));assert(web.includes('ZZRenewalBridge?.drawDeath'));assert(web.includes('ZZRenewalBridge?.draw(g,z,enemyAnimationClock)'));
const soccer=fs.readFileSync('dist/zombie-soccer-view.js','utf8');assert(soccer.includes("S.CLUBS[k]?.code==='GRN'&&window.ZZRenewalBridge?.drawSoccer"));
const index=fs.readFileSync('dist/index.html','utf8'),soccerHtml=fs.readFileSync('dist/zombie-soccer.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
for(const name of ['renewal_renderer','renewal_game_adapter','renewal_stage_bridge']){assert(index.includes(name+'.js?v=730'));assert(soccerHtml.includes(name+'.js?v=730'))}
assert(index.includes('-v730-renewal-v732-new-enemies'));assert(index.includes('new-enemy-runtime.js?v=732'));assert(soccerHtml.includes('new-enemy-runtime.js?v=732'));assert(soccerHtml.includes('zombie-soccer-view.js?v='+JSON.parse(fs.readFileSync('VERSION.json','utf8')).release_version.slice(1)));assert(sw.includes("FRESH_VERSION='"+JSON.parse(fs.readFileSync("VERSION.json","utf8")).release_version+"'"));
assert(!web.includes('SWARM 144/6 · 20초'),'QA-only control excluded from public');
const workflow=fs.readFileSync('.github/workflows/renewal-qa-android.yml','utf8');assert(workflow.includes('branches: [renewal-resource-staging]'));assert(workflow.includes("com.rebeltree.zombieballs.renewalqa"));assert(!workflow.includes('gh release'));
console.log({pass:true,atlasFiles:files,atlasBytes:bytes,logicalCells:cells,transparentCells:empty,defaultRenewal:true,titleNoFetch:true,stageRarity:true,qaPackageIsolated:true});

async function checkSingleAtlas(){
 const rendererCode=fs.readFileSync(path.join(root,'renewal_renderer.js'),'utf8');
 let rejectLarge=false,rejectAll=false;
 const mock={document:{createElement(){return {width:0,height:0,getContext(){return {}}}}},async createImageBitmap(canvas){if(rejectAll||(rejectLarge&&canvas.width===2048))throw Error('simulated bitmap unsupported');return {width:canvas.width,height:canvas.height,close(){}}}};
 vm.createContext(mock);vm.runInContext(rendererCode,mock);
 const Renderer=mock.ZZRenewalCatalog.RenewalRenderer,api=mock.ZZRenewalCatalog;
 const srcHair=api.expandHairManifest(walk);assert.equal(srcHair.hair_ids.length,42);
 for(const kind of ['walk','hit','brain','death']){const raw=kind==='walk'?walk:read(kind,kind+'_manifest.json'),expanded=api.expandHairManifest(raw),oldPack=kind==='walk'?raw.hair:raw.packs.hair,pack=kind==='walk'?expanded.hair:expanded.packs.hair;
  for(const [k,e] of Object.entries(oldPack.entries)){const match=/^H(\d\d)\/(.+)$/.exec(k);if(!match||Number(match[1])>12)continue;const source=Number(match[1]);for(const [delta,tone] of [[18,'red'],[30,'gold']]){const alias=pack.entries['H'+String(source+delta).padStart(2,'0')+'/'+match[2]];assert(alias);assert.deepEqual(Array.from(alias.rect),Array.from(e.rect));assert.deepEqual(Array.from(alias.offset),Array.from(e.offset));assert.equal(alias.empty,e.empty);assert.equal(alias.hairTone,tone);assert.equal(alias.hairSource,source);}}
 }
 const seeded=new Uint8ClampedArray([60,50,40,255,100,90,80,127,0,0,0,0]);for(const tone of ['red','gold']){const p=new Uint8ClampedArray(seeded);api.recolorHairPixels(p,1,tone);assert.equal(p[3],255);assert.equal(p[7],127);assert.deepEqual(Array.from(p.slice(8)),[0,0,0,0]);assert(p[0]>p[1]&&p[0]>p[2]);if(tone==='red')assert(p[1]<100);else assert(p[1]>110);}
 const tie=new Uint8ClampedArray([220,80,90,255]);api.recolorHairPixels(tie,11,'gold');assert.deepEqual(Array.from(tie),[220,80,90,255]);
 // Check actual layer routing and cache reuse, including on a skin-1 actor.
 let reads=0,blits=0;mock.document.createElement=()=>({width:0,height:0,getContext(){return {drawImage(){},getImageData(x,y,w,h){reads++;if(w*h>1){const data=new Uint8ClampedArray(w*h*4);for(let i=3;i<data.length;i+=4)data[i]=255;return {data};}return{data:new Uint8ClampedArray([65,65,65,255])}},putImageData(){}}}});
 const rr=new Renderer(walk,{[walk.hair.file]:{}});rr.warmHair(rr.m.hair,'H19/front');rr.warmHair(rr.m.hair,'H19/front');assert.equal(reads,1);
 assert(rr.layer({drawImage(){blits++}},rr.m.hair,'H19/front',1,null,0,0,1));assert.equal(reads,1);assert.equal(blits,1);
 const hairSeen=new Set();let hitCells=0;
 for(const [mode,start] of [['campaign',1],['mini',1],['fortress',1],['endless',51]])for(let j=0;j<50;j++){
  const stage=start+j,pool=bridgeApi.stageCohort(bridgeApi.wardrobeBank(stage,mode),stage,mode);
  for(const v of pool)hairSeen.add(v.hair);
  const r=new Renderer(walk,{});r.walkAvailable=()=>true;let painted=0;r.drawLayers=()=>{painted++;return true};
  r.cache.set('mock-crop',{});r.cacheBytes=100;
  assert.equal(await r.warmPackedSprites(pool),504);assert.equal(painted,504);
  assert.equal(r.packedPages.length,1);assert.equal(r.packedPages[0].width,2048);assert.equal(r.packedBytes,16*1024*1024);
  assert.equal(r.cache.size,0);assert.equal(r.cacheBytes,0);
  let draws=0;const ctx={drawImage(bitmap,x,y,w,h,dx,dy,dw,dh){assert.equal(bitmap,r.packedPages[0]);assert(x>=0&&y>=0&&x+w<=2048&&y+h<=2048);assert(dw>0&&dh>0);draws++}};
  for(const d of walk.directions)for(const v of pool)for(let f=0;f<8;f++)assert(r.draw(ctx,v,d,f,100,90,.55));
  assert.equal(draws,504);assert.equal(r.stats.packedHits,504);
  const hit=new api.RenewalMotionRenderer(hitManifest,{}, {maxBytes:4*1024*1024});
  hit.available=()=>true;let layers=0;hit.drawMotion=()=>{layers++;return true};hit.cache.set('temp',{});hit.cacheBytes=128;
  const n=await hit.warmPackedHitSprites(pool);assert(n>=76&&n<=84);assert.equal(layers,n);hitCells+=n;
  assert.equal(hit.packedPages.length,1);assert.equal(hit.packedBytes,4*1024*1024);assert.equal(hit.cacheBytes,0);
  let actualDraws=0;const hitCtx={drawImage(bitmap,x,y,w,h,dx,dy,dw,dh){assert.equal(bitmap,hit.packedPages[0]);assert(x>=0&&y>=0&&x+w<=1024&&y+h<=1024);assert(dw>0&&dh>0);actualDraws++}};
  for(const v0 of pool)for(let f=0;f<2;f++)for(const flash of [false,true])assert(hit.drawPackedHit(hitCtx,{...v0,face:f===0?29:26},f,100,90,.55,flash));
  assert.equal(actualDraws,84);assert.equal(hit.stats.packedHits,84);

 }
 assert.equal(hairSeen.size,42,'all original and color variant styles appear across the four modes');
 rejectLarge=true;const r=new Renderer(walk,{});r.walkAvailable=()=>true;r.drawLayers=()=>true;
 const pool=bridgeApi.stageCohort(bridgeApi.wardrobeBank(1,'mini'),1,'mini');
 assert.equal(await r.warmPackedSprites(pool),504);assert.equal(r.packedPages.length,4);assert.equal(r.packedBytes,16*1024*1024);
 assert(hitCells>=76*200);
 rejectAll=true;const failedHit=new api.RenewalMotionRenderer(hitManifest,{}, {maxBytes:4*1024*1024});failedHit.available=()=>true;failedHit.drawMotion=()=>true;failedHit.cache.set('fallback-crop',{});failedHit.cacheBytes=42;
 assert.equal(await failedHit.warmPackedHitSprites(pool),0);assert.equal(failedHit.packedPages.length,0);assert.equal(failedHit.cacheBytes,42);assert.equal(failedHit.drawPackedHit({}, {...pool[0],face:29},0,0,0,.5,true),false);
 // The adapter must use the packed hit before a runtime filter or layered draw.
 const actor={seed:.123,form:0,recoil:.29,flash:.1,x:10,y:20,w:30,h:40},v0={outfit:1,face:4,hair:19,skin:1};let packed=0;
 const ad=new adapterSandbox.ZZRenewalStaging.Adapter({m:{recommended_game_scale:.5}},{drawPackedHit(ctx,v,f,x,y,scale,flash){assert.equal(v.face,29);assert.equal(f,0);assert.equal(flash,true);packed++;return true;},drawMotion(){throw Error('layered path called')}},null);
 ad.enabled=true;ad.allowed.add(ad.seedKey(actor));ad.actorVariants.set(ad.seedKey(actor),v0);
 assert(ad.draw({save(){throw Error('runtime filter reached')}},actor,0));assert.equal(packed,1);
 console.log('V26: 200 stage cohorts, single-page walk and hit flash; pre-baked hit draws, fallback, and alpha-preserving 42 hairstyles verified');
}
checkSingleAtlas().catch(err=>{console.error(err);process.exitCode=1});
