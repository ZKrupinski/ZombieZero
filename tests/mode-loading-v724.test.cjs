'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8'),index=fs.readFileSync('dist/index.html','utf8'),soc=fs.readFileSync('dist/zombie-soccer.html','utf8'),view=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),css=fs.readFileSync('dist/mode-loading-v724.css','utf8');
for(const key of ['campaign','swarm','defense','endless','soccer']){
 const art=fs.readFileSync('dist/assets/loading-v724/'+key+'.webp');
 assert.equal(art.subarray(0,4).toString(),'RIFF');assert.equal(art.subarray(8,12).toString(),'WEBP');
 assert(art.length<400000&&art.length>50000,'bounded full resolution loading art');
 // Generated lossy WebP contains a VP8 keyframe with explicit dimensions.
 const offset=art.indexOf(Buffer.from([0x9d,0x01,0x2a]),12);assert(offset>0);
 assert.equal(art.readUInt16LE(offset+3)&0x3fff,900);assert.equal(art.readUInt16LE(offset+5)&0x3fff,1420);
}
assert.match(index,/mode-loading-v724\.css\?v=725/);
assert.match(index,/mode-loading-v724\.js\?v=725/);
assert.match(index,/class="zz-load-cover zz-mode-art" data-mode="soccer"/);
assert.match(soc,/id="soc-loading" class="zz-mode-art" data-mode="soccer"/);
assert.match(view,/nextMatchAt=0;wantsMatch=true;[\s\S]*?\$\('soc-loading'\)\.hidden=false/);
assert.match(css,/object-fit:cover/);assert.match(css,/--board-offset-x/);
assert.match(game,/ZZModeLoading\?\.open\(selectedMode\)/);
assert.match(game,/ZZModeLoading\?\.phase\(34\)/);
assert.match(game,/ZZModeLoading\?\.phase\(67\)/);
assert.match(game,/loader\.finish\(\)\.then/);
function el(){return{hidden:false,style:{setProperty(k,v){this[k]=v}},dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},textContent:''}}
const image=el(),title=el(),percent=el(),track=el(),root=el(),host={children:[],appendChild(n){this.children.push(n)}};
root.querySelector=s=>({'.zz-mode-art-image':image,'.zz-mode-name':title,'.zz-mode-percent':percent,'.zz-mode-track':track}[s]);
let time=0,fail=false,decodeCount=0,requests=[];
Object.defineProperty(image,'src',{set(v){requests.push(v)}});
image.naturalWidth=900;image.decode=()=>{decodeCount++;return fail?Promise.reject(Error('missing art')):Promise.resolve()};
const win={};const c={window:win,document:{querySelector:()=>host,createElement:()=>root},performance:{now:()=>time},setTimeout(fn,ms){time+=ms;queueMicrotask(fn)}};
vm.runInNewContext(fs.readFileSync('dist/mode-loading-v724.js','utf8'),c);
(async()=>{
 const L=win.ZZModeLoading;
 for(const [mode,name,key] of [['campaign','CAMPAIGN','campaign'],['mini','SWARM','swarm'],['fortress','DEFENSE','defense'],['endless','ENDLESS','endless']]){
  const at=time;
  assert.equal(L.open(mode),true);assert.equal(root.hidden,false);assert.equal(title.textContent,name);
  assert.equal(L.open(mode),true,'recursive start must not re-request art');
  assert.equal(requests.at(-1),'./assets/loading-v724/'+key+'.webp');
  L.phase(34);L.phase(67);L.phase(34);assert.equal(percent.textContent,'67%');
  await L.finish();assert.equal(root.hidden,true);assert.equal(track.attrs['aria-valuenow'],'100');assert(time-at>=2000);
 }
 assert.equal(host.children.length,1);assert.equal(requests.length,4);
 L.open('campaign');time+=2600;const alreadySlow=time;await L.finish();assert.equal(time,alreadySlow,'no extra wait after a slow load');
 fail=true;L.open('mini');await L.finish();assert.equal(root.hidden,true,'decorative asset failure never traps user');
 L.open('endless');L.close();assert.equal(root.hidden,true);
 const called=[],phases=[],controls={};const flush=()=>new Promise(resolve=>setImmediate(resolve));
 const helper={open:m=>called.push('open:'+m),phase:p=>phases.push(p),close:()=>called.push('close'),finish:()=>new Promise(resolve=>setImmediate(resolve))};
 const gw={ZZModeLoading:helper,ZZHeroArtReady:()=>heroReady,ZZEnsureHeroArt:()=>Promise.resolve().then(()=>{heroReady=true}),ZZGameplayArtReady:()=>ballsReady,ZZEnsureGameplayArt:()=>Promise.resolve().then(()=>{ballsReady=true})};
 let heroReady=false,ballsReady=false;
 const scope={window:gw,campaignComicSession:null,canStartMode:()=>true,canUseHero:()=>true,selectedHero:0,HEROES:[{id:'ace'}],unlockAudio(){},$:id=>controls[id]??=(el()),zzGameText:s=>s,preparedStage:null,prepareStageArt:()=>({}),stageArtForWave:()=>0,preparedArtLoading:()=>false,startPrepared:m=>called.push('start:'+m),console,Date,requestAnimationFrame:f=>setImmediate(f)};
 vm.createContext(scope);vm.runInContext(game.slice(game.indexOf('let waitingForStart=false;'),game.indexOf('function startPrepared(selectedMode)')),scope);
 scope.start('fortress');scope.start('campaign');await flush();await flush();
 assert.deepEqual(called,['open:fortress','open:fortress','open:fortress','start:fortress'],'same mode recursion, no duplicate start');
 assert.deepEqual(phases,[34,34,67],'real readiness phases');
 heroReady=false;gw.ZZEnsureHeroArt=()=>Promise.reject(Error('delayed image'));scope.start('mini');await flush();
 assert.equal(called.at(-1),'close','critical asset failure restores existing selection');
  console.log('PASS five exact board ratio artworks, selected-only loading, mode mapping, measured phase updates, capped decorative failures, soccer shell and next-match cover');
})().catch(e=>{console.error(e);process.exitCode=1});
