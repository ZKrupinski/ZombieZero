'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve('dist/assets/ip/renewal-v2');
const read=(d,f)=>JSON.parse(fs.readFileSync(path.join(root,d,f),'utf8'));
let bytes=0,cells=0,empty=0,files=0;
function checkPack(dir,p,cell){
 assert(Array.isArray(p.size)&&p.size.length===2&&p.size.every(n=>n>0));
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
const walk=read('walk','manifest.json');assert.equal(walk.outfit_ids.length,36);assert.equal(walk.face_ids.length,36);assert.equal(walk.hair_ids.length,12);assert.equal(walk.palette.length,8);
assert.deepEqual(walk.directions,['front','left','right']);assert.equal(Object.keys(walk.body).length,36);
for(const p of Object.values(walk.body)){assert.equal(Object.keys(p.entries).length,24);assert(p.mask_file);checkPack('walk',p,[walk.cell,walk.cell])}
for(const p of [walk.head,walk.face,walk.hair])checkPack('walk',p,[walk.cell,walk.cell]);
for(const [kind,modules,expected,emptyCount] of [['hit',85,170,0],['brain',86,688,2],['death',86,1376,6]]){
 const m=read(kind,kind+'_manifest.json');assert.equal(m.modules.length,modules);assert.equal(m.total_cells,expected);assert.equal(m.empty_cells,emptyCount);
 const before=cells;for(const p of Object.values(m.packs))checkPack(kind,p,m.cell);assert.equal(cells-before,expected);
 for(let n=1;n<=36;n++){const c='C'+String(n).padStart(2,'0');assert(m.packs[c].mask_file);for(const k of m.kinds)for(let f=0;f<m.frames;f++)assert(m.packs[c].entries[c+'/'+k+'/'+f])}
}
assert.equal(empty,8);assert(bytes<=12_000_000,'lossless atlas byte budget');assert.equal(files,306);
const bridge=fs.readFileSync(path.join(root,'renewal_stage_bridge.js'),'utf8');
let fetches=0;const sandbox={URL,URLSearchParams,location:{search:'',href:'https://example.test/'},fetch(){fetches++;throw Error('default must not fetch')}};sandbox.parent=sandbox;vm.createContext(sandbox);vm.runInContext(bridge,sandbox);
assert.equal(sandbox.ZZRenewalBridge.enabled,false);assert.equal(sandbox.ZZRenewalBridge.requestStage(1,'campaign'),null);assert.equal(fetches,0);
for(const [mode,start] of [['campaign',1],['mini',1],['fortress',1],['endless',51]])assert.equal(new Set([0,1,2].flatMap(i=>Array.from(sandbox.ZZRenewalBridge.wardrobeBank(start+i,mode)))).size,36);
const web=fs.readFileSync('dist/game.js','utf8');assert(web.includes('ZZRenewalBridge?.beginStage(wave,runMode,foes)'));assert(web.includes('ZZRenewalBridge?.drawDeath'));assert(web.includes('ZZRenewalBridge?.draw(g,z,enemyAnimationClock)'));
const soccer=fs.readFileSync('dist/zombie-soccer-view.js','utf8');assert(soccer.includes("S.CLUBS[k]?.code==='GRN'&&window.ZZRenewalBridge?.drawSoccer"));
const workflow=fs.readFileSync('.github/workflows/renewal-qa-android.yml','utf8');assert(workflow.includes('branches: [renewal-resource-staging]'));assert(workflow.includes("com.rebeltree.zombieballs.renewalqa"));assert(!workflow.includes('gh release'));
console.log({pass:true,atlasFiles:files,atlasBytes:bytes,logicalCells:cells,transparentCells:empty,defaultNoFetch:true,bankRotation:true,qaPackageIsolated:true});
