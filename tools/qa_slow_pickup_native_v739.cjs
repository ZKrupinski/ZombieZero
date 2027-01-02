'use strict';
// Browser/WebView-profile renderer QA. No user saves, no physical device claim.
// Run from repo root after installing Playwright Chromium:
//   node tools/qa_slow_pickup_native_v739.cjs
// v749 A/B: previous release with history versus current live-only rendering.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const dist=path.resolve('dist'),native=fs.readFileSync('native/android-shell/native-performance.js','utf8');
const nativeEdits=[
 ["function resizeCanvas(){","function resizeCanvas(drawNow=true){"],
 ["const width=Math.max(1,Math.round(widthCss*dpr));\n const height=Math.max(1,Math.round(heightCss*dpr));","const {width,height}=window.ZZNativePerf.backingSize(widthCss,heightCss,dpr);"],
 ["g.imageSmoothingEnabled=true;\n draw();\n}","g.imageSmoothingEnabled=true;\n if(drawNow!==false)draw();\n}"],
 ["warmTrailLighting();warmSelectedBallTint();draw();","if(window.ZZNativePerf.takeResize())resizeCanvas(false);\n warmTrailLighting();warmSelectedBallTint();draw();"],
 ["Object.assign(perfStats,{tier:perfTier,updateMs,drawMs,workMs});","Object.assign(perfStats,{tier:perfTier,updateMs,drawMs,workMs});\n window.ZZNativePerf.observe(t,elapsed,perfStats,mode,c,fxRenderer);"]
];
function nativeVersion(s){for(const [a,b] of nativeEdits){assert.equal(s.split(a).length,2,'native prepare anchor '+a);s=s.replace(a,b)}return s;}
const runs=[];
if(process.env.SLOW_BASE_REF)runs.push({name:'baseline',src:nativeVersion(execFileSync('git',['show',process.env.SLOW_BASE_REF+':dist/game.js'],{encoding:'utf8',maxBuffer:8*1024*1024}))});
runs.push({name:'candidate',src:nativeVersion(fs.readFileSync(path.join(dist,'game.js'),'utf8'))});
const hook=`
const qaSlowSamples=[],qaSlowSeen=new WeakSet();let qaSlowBakes=0,qaSlowStart=false,qaSlowPrev=0;
const qaRawTint=slowTintBitmap;
slowTintBitmap=function(...a){
 const result=qaRawTint(...a);if(result&&result!==a[0]&&typeof result==='object'&&!qaSlowSeen.has(result)){qaSlowSeen.add(result);qaSlowBakes++}return result;
};
let qaSlowActorDraws=0,qaSlowEchoBodies=0,qaSlowInEcho=false;
const qaRawZombie=zombie;
zombie=function(...a){qaSlowActorDraws++;if(qaSlowInEcho)qaSlowEchoBodies++;return qaRawZombie(...a)};
if(typeof drawSlowZombieEchoes==='function'){
 const qaRawEcho=drawSlowZombieEchoes;
 drawSlowZombieEchoes=function(){qaSlowInEcho=true;try{return qaRawEcho()}finally{qaSlowInEcho=false}};
}
const qaRawDraw=draw;
draw=function(){
 qaSlowActorDraws=0;qaSlowEchoBodies=0;const before=qaSlowBakes,start=performance.now();qaRawDraw();const end=performance.now();
 if(qaSlowStart){qaSlowSamples.push({active:has('slow'),clock,drawMs:end-start,rafMs:qaSlowPrev?start-qaSlowPrev:0,bakes:qaSlowBakes-before,pixels:slowTintPixels,actorDraws:qaSlowActorDraws,echoBodies:qaSlowEchoBodies,n:foes.length,tier:window.ZZNativePerf.tier});qaSlowPrev=start;}
};
window.__SLOWQA={
 state:()=>({mode,runMode,wave,clock,n:foes.length,renewal:window.ZZRenewalBridge?.status(),active:has('slow'),width:c.width,height:c.height}),
 stress:()=>{
  if(mode!=='playing'||runMode!=='mini'||!foes.length)throw Error('actual SWARM entry required');
  // Use real stage actors/appearance seed identities, not mock rectangles.
  // Keep a held serve to isolate the renderer and avoid unrelated game-over.
  const base=foes.slice();foes=Array.from({length:144},(_,i)=>({...base[i%base.length],x:foeStartX()+(i%18)*foePitch(),y:70+Math.floor(i/18)*foeRowPitch(),row:Math.floor(i/18),col:i%18,hp:100000,max:100000,flash:0,burn:0}));
  resetBalls();if(typeof resetSlowEchoHistory==="function")resetSlowEchoHistory();else resetSlowTintCache();return window.__SLOWQA.state();
 },
 item:()=>{qaSlowStart=true;qaSlowSamples.length=0;spawnFallingItem({x:car,y:PY-190},'slow',0)},
 report:()=>qaSlowSamples.slice()
};
`;
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.webmanifest':'application/manifest+json'};
let current=runs[0];
const server=http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://local');if(u.pathname==='/native-performance.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(native)}
 let f=path.resolve(dist,'.'+decodeURIComponent(u.pathname));if(!f.startsWith(dist+path.sep)&&f!==dist)throw Error('path');
 if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
 if(f.endsWith('/index.html'))return res.end(fs.readFileSync(f,'utf8').replace('<script src="game.js?','<script src="native-performance.js"></script><script src="game.js?'));
 if(f.endsWith('/game.js'))return res.end(current.src+hook);
 if(f.endsWith('/app.js'))return res.end(fs.readFileSync(f,'utf8').replace("if('serviceWorker' in navigator){","if(window.Capacitor?.isNativePlatform?.()!==true&&'serviceWorker' in navigator){"));
 fs.createReadStream(f).pipe(res);
}catch(e){res.writeHead(404);res.end('missing')}});
function percentile(a,p=.95){a=a.slice().sort((x,y)=>x-y);return a[Math.floor((a.length-1)*p)]}
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 const reports=[];
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']});
  for(const run of runs){
   current=run;
   const ctx=await browser.newContext({viewport:{width:450,height:710},deviceScaleFactor:2.625,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en-US',userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel Fold) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'});
   try{
    await ctx.addInitScript(()=>{localStorage.setItem('zz-growth-v1',JSON.stringify({version:1,legacyUnlockedModes:[],garage:{best:{campaign:3,mini:3,fortress:3,endless:3}}}));localStorage.setItem('zz-language-v1','en');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{}};Math.random=(()=>{let x=12345;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)})()});
    const pg=await ctx.newPage(),errors=[];pg.on('pageerror',e=>{errors.push(String(e));console.error('PAGEERROR',String(e))});
    await pg.goto(url+'/?lang=en&renewal=1',{waitUntil:'domcontentloaded',timeout:90000});
    await pg.waitForFunction(()=>!document.documentElement.classList.contains('zz-launching'),{},{timeout:90000});
    await pg.locator('#boot-start').click({timeout:90000});
    try{await pg.waitForFunction(()=>document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle',{},{timeout:90000});}catch(error){console.error('BOOT QA',run.name,await pg.evaluate(()=>({hidden:document.getElementById('boot-screen')?.hidden,phase:window.ZZScreenFX?.phase(),status:document.getElementById('boot-load-status')?.textContent,failedImages:Array.from(document.images).filter(i=>i.complete&&!i.naturalWidth&&i.src).map(i=>i.src.split('/').pop()).slice(0,15)})));throw error}
    await pg.locator('#mini-horde').waitFor({state:'visible',timeout:60000});
    await pg.waitForFunction(()=>!document.querySelector('#mini-horde')?.disabled&&getComputedStyle(document.querySelector('#mini-horde')).pointerEvents!=='none',{},{timeout:60000});
    await pg.locator('#mini-horde').click({timeout:90000});
    await pg.waitForFunction(()=>window.__SLOWQA?.state().mode==='playing',{},{timeout:120000});
    const entry=await pg.evaluate(()=>window.__SLOWQA.state());
    assert.equal(entry.runMode,'mini');assert(entry.renewal?.active,'renewal stage ready');
    const stress=await pg.evaluate(()=>window.__SLOWQA.stress());assert.equal(stress.n,144);
    await pg.waitForFunction(t=>window.__SLOWQA.state().clock>=t+3.5,stress.clock,{timeout:90000});await pg.evaluate(()=>window.__SLOWQA.item());
    await pg.waitForFunction(()=>window.__SLOWQA.report().filter(x=>x.active).length>=60,{},{timeout:120000});
    const report=await pg.evaluate(()=>window.__SLOWQA.report()),pre=report.filter(x=>!x.active),post=report.filter(x=>x.active);
    assert.equal(errors.length,0,errors.join('\n'));assert(post.every(x=>x.n===144));
    const summary={run:run.name,entry,stress,first:post[0],preFrames:pre.length,preWarmBakes:pre.reduce((a,x)=>a+x.bakes,0),peakActiveBakes:Math.max(...post.map(x=>x.bakes)),peakEchoBodies:Math.max(...post.map(x=>x.echoBodies)),medianActorDraws:percentile(post.map(x=>x.actorDraws),.5),maxFirst6Draw:Math.max(...post.slice(0,6).map(x=>x.drawMs)),p95ActiveDraw:percentile(post.map(x=>x.drawMs)),p95ActiveRAF:percentile(post.map(x=>x.rafMs)),firstFrames:post.slice(0,6)};
    if(run.name==='baseline')assert.equal(summary.peakEchoBodies,144,'baseline paints duplicate historical bodies');
    if(run.name==='candidate'){assert.equal(summary.peakEchoBodies,0,'no duplicate historical bodies');assert(post.every(x=>x.actorDraws>=144),'all live bodies remain drawn');assert(summary.preWarmBakes>0,'prewarm while falling');assert(summary.peakActiveBakes<=4,'active raster frame cap');assert(post.every(x=>x.pixels<=3500000),'cache bound')}
    reports.push(summary);console.log(JSON.stringify(summary));
   }finally{await ctx.close()}
  }
  if(process.env.SLOW_REPORT)fs.writeFileSync(process.env.SLOW_REPORT,JSON.stringify({physicalDevice:false,mode:'native-equivalent Chromium',reports},null,2));
 }finally{await browser?.close();server.close()}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1});
