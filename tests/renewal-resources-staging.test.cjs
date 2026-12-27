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
assert.equal(sandbox.ZZRenewalBridge.enabled,false);assert.equal(sandbox.ZZRenewalBridge.requestStage(1,'campaign'),null);assert.equal(fetches,0);
const bridgeApi=sandbox.ZZRenewalBridge;
// Exact shelf pack simulation for the actual walk cells. The current 16 MiB
// cache fits every direction/frame without falling back to layered drawings.
function packedPageCount(pool,side=1024){
 let pages=1,sx=2,sy=2,row=0;
 for(const d of walk.directions)for(const v of pool)for(let f=0;f<8;f++){
  const body=walk.body['C'+String(v.outfit).padStart(2,'0')].entries[d+'/'+f],
    face=walk.face.entries['A'+String(v.face).padStart(2,'0')+'/'+d],
    hair=walk.hair.entries['H'+String(v.hair).padStart(2,'0')+'/'+d],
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
 }
 assert.equal(seen.size,36);
}

const web=fs.readFileSync('dist/game.js','utf8');assert(web.includes('ZZRenewalBridge?.beginStage(wave,runMode,foes)'));assert(web.includes('ZZRenewalBridge?.drawDeath'));assert(web.includes('ZZRenewalBridge?.draw(g,z,enemyAnimationClock)'));
const soccer=fs.readFileSync('dist/zombie-soccer-view.js','utf8');assert(soccer.includes("S.CLUBS[k]?.code==='GRN'&&window.ZZRenewalBridge?.drawSoccer"));
const workflow=fs.readFileSync('.github/workflows/renewal-qa-android.yml','utf8');assert(workflow.includes('branches: [renewal-resource-staging]'));assert(workflow.includes("com.rebeltree.zombieballs.renewalqa"));assert(!workflow.includes('gh release'));
console.log({pass:true,atlasFiles:files,atlasBytes:bytes,logicalCells:cells,transparentCells:empty,defaultNoFetch:true,stageRarity:true,qaPackageIsolated:true});

async function checkSingleAtlas(){
 const rendererCode=fs.readFileSync(path.join(root,'renewal_renderer.js'),'utf8');
 let rejectLarge=false;
 const mock={document:{createElement(){return {width:0,height:0,getContext(){return {}}}}},async createImageBitmap(canvas){if(rejectLarge&&canvas.width===2048)throw Error('simulated 2048 bitmap unsupported');return {width:canvas.width,height:canvas.height,close(){}}}};
 vm.createContext(mock);vm.runInContext(rendererCode,mock);
 const Renderer=mock.ZZRenewalCatalog.RenewalRenderer;
 for(const [mode,start] of [['campaign',1],['mini',1],['fortress',1],['endless',51]])for(let j=0;j<50;j++){
  const stage=start+j,pool=bridgeApi.stageCohort(bridgeApi.wardrobeBank(stage,mode),stage,mode);
  const r=new Renderer(walk,{});r.walkAvailable=()=>true;let painted=0;r.drawLayers=()=>{painted++;return true};
  r.cache.set('mock-crop',{});r.cacheBytes=100;
  assert.equal(await r.warmPackedSprites(pool),504);assert.equal(painted,504);
  assert.equal(r.packedPages.length,1);assert.equal(r.packedPages[0].width,2048);assert.equal(r.packedBytes,16*1024*1024);
  assert.equal(r.cache.size,0);assert.equal(r.cacheBytes,0);
  let draws=0;const ctx={drawImage(bitmap,x,y,w,h,dx,dy,dw,dh){assert.equal(bitmap,r.packedPages[0]);assert(x>=0&&y>=0&&x+w<=2048&&y+h<=2048);assert(dw>0&&dh>0);draws++}};
  for(const d of walk.directions)for(const v of pool)for(let f=0;f<8;f++)assert(r.draw(ctx,v,d,f,100,90,.55));
  assert.equal(draws,504);assert.equal(r.stats.packedHits,504);
 }
 rejectLarge=true;const r=new Renderer(walk,{});r.walkAvailable=()=>true;r.drawLayers=()=>true;
 const pool=bridgeApi.stageCohort(bridgeApi.wardrobeBank(1,'mini'),1,'mini');
 assert.equal(await r.warmPackedSprites(pool),504);assert.equal(r.packedPages.length,4);assert.equal(r.packedBytes,16*1024*1024);
 console.log('V24: exact 200 stage cohort single-page packing, packed draw routing and 4-page fallback verified');
}
checkSingleAtlas().catch(err=>{console.error(err);process.exitCode=1});
