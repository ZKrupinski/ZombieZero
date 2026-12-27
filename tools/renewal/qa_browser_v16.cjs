// Actual local browser game entry and render/physics stress. Browser is isolated, no existing user save.
// QA-only JS is appended by route to the local test response, not shipped in the game.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),http=require('http'),{chromium}=require('playwright');
const checkout=path.resolve(process.argv[2]||'../../ZombieZero_Renewal_Staging'),exe=process.argv[3]?path.resolve(process.argv[3]):undefined,dist=path.join(checkout,'dist');
const out=path.join(__dirname,'deliverables/browser-v16');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.webmanifest':'application/manifest+json'};
const fixture=JSON.stringify({version:1,legacyUnlockedModes:[],garage:{best:{campaign:3,mini:3,fortress:3,endless:3}}});
let server=http.createServer((req,res)=>{try{let u=new URL(req.url,'http://local');let f=path.join(dist,decodeURIComponent(u.pathname));if(!f.startsWith(dist+path.sep)&&f!==dist)throw Error('path');if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});if(f.endsWith('/game.js'))res.end(fs.readFileSync(f,'utf8')+hook);else fs.createReadStream(f).pipe(res)}catch(e){console.log('missing local HTTP asset',req.url);res.writeHead(404);res.end('not found')}});
const hook=`
window.__ZZQA={
 state:()=>({mode,runMode,wave,foes:foes.length,balls:balls.length,active:{...active},green:foes.filter(z=>!z.boss&&z.form===0&&!Number.isInteger(z.eliteKind)).length,bridge:window.ZZRenewalBridge?.status()}),
 stress:()=>{
  if(runMode!=='mini'||mode!=='playing')throw Error('SWARM playing required');
  const base=foes.find(z=>!z.boss&&z.form===0&&!Number.isInteger(z.eliteKind));if(!base)throw Error('no green foe');
  foes=Array.from({length:144},(_,i)=>({...base,seed:.02+i*.12345,x:foeStartX()+(i%18)*foePitch(),y:70+Math.floor(i/18)*foeRowPitch(),row:Math.floor(i/18),col:i%18,hp:100000,max:100000,flash:0,burn:0,burnTick:0,spreadTick:0,expression:i%7===0?'half-lid':null,hairColor:i%9===0?'red':null}));
  window.ZZRenewalBridge?.beginStage(wave,runMode,foes);
  resetBalls();activate('dual');activate('triple');activate('power');activate('fire');activate('pierce');
  active.power=active.fire=active.pierce=active.dual=active.triple=120;
  if(balls.some(b=>b.held))serve();
  let count=balls.length;if(count!==6)throw Error('expected six native game balls: '+count);
  return window.__ZZQA.state();
 },
 repeat:()=>{
  // Stable repeatable 3-second stress scenario, using real game ball constructor and skill state.
  if(mode!=='playing')mode='playing';
  for(let i=0;i<foes.length;i++){const z=foes[i];z.x=foeStartX()+(i%18)*foePitch();z.y=70+Math.floor(i/18)*foeRowPitch();z.hp=z.max=100000;z.burn=0;}
  balls=Array.from({length:6},(_,i)=>newBall(80+i*58,Math.min(PY-40,DEFENSE_Y-40),(-1)**i*(104+i*14),-430,false));
  active.power=active.fire=active.pierce=active.dual=active.triple=120;
  return window.__ZZQA.state();
 }
};
`;
async function gameMode(browser,base,mode,renewal,stress=false){
 const ctx=await browser.newContext({viewport:process.argv.includes('--render720')?{width:450,height:710}:{width:749,height:832},deviceScaleFactor:process.argv.includes('--render720')?1.6:2.625,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en-US',userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel Fold) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'});
 await ctx.addInitScript(({fixture})=>{localStorage.setItem('zz-growth-v1',fixture);localStorage.setItem('zz-language-v1','en')},{fixture});
 const page=await ctx.newPage(),errors=[],bad=[];page.on('pageerror',e=>{errors.push(String(e));console.log('pageerror',String(e).slice(0,220))});page.on('response',r=>{if(r.status()>=400&&r.url().includes('/renewal-v2/'))bad.push([r.status(),r.url()]);});
 console.log('loading entry',mode,renewal);await page.goto(base+'/?lang=en'+(renewal?'&renewal=1'+(process.argv.includes('--packed')?'&renewalPacked=1':''):'&renewalLegacy=1'),{waitUntil:'domcontentloaded',timeout:90000});console.log('entry DOM ready');
 await page.locator('#boot-start').waitFor({state:'visible',timeout:60000});await page.locator('#boot-start').click({timeout:60000});console.log('title start clicked',await page.evaluate(()=>({ua:navigator.userAgent,touch:navigator.maxTouchPoints,pointer:matchMedia('(pointer: fine)').matches})));
 const selector={campaign:'#start',mini:'#mini-horde',fortress:'#fortress-horde',endless:'#endless'}[mode];
 await page.locator(selector).waitFor({state:'visible',timeout:90000});
 await page.waitForFunction(sel=>{const e=document.querySelector(sel);return e&&!e.disabled&&getComputedStyle(e).pointerEvents!=='none'&&document.getElementById('boot-screen')?.hidden;},selector,{timeout:60000}).catch(async e=>{
  console.log('selection info',await page.evaluate(sel=>({bootHidden:document.getElementById('boot-screen')?.hidden,bootStatus:document.getElementById('boot-load-status')?.textContent,overlayHidden:document.getElementById('overlay')?.hidden,message:document.getElementById('message')?.textContent,buttonDisabled:document.querySelector(sel)?.disabled,pointer:getComputedStyle(document.querySelector(sel)).pointerEvents,bridge:window.ZZRenewalBridge?.status()}),selector));await page.screenshot({path:path.join(out,'selection-failed.png')}).catch(()=>{});throw e;
 });
 console.log('mode button visible and enabled',selector);
 await page.locator(selector).click({force:true,noWaitAfter:true,timeout:60000}).catch(e=>console.log('click dispatched or pending',e.message.slice(0,100)));console.log('mode start clicked',mode);
 await page.waitForFunction(()=>window.__ZZQA&&['playing','building','stageComic','stageNumber'].includes(window.__ZZQA.state().mode),{},{timeout:60000});
 if(mode==='campaign'){
  await page.waitForFunction(()=>['stageComic','playing','stageNumber'].includes(window.__ZZQA.state().mode),{},{timeout:10000});
  if(await page.evaluate(()=>window.__ZZQA.state().mode==='stageComic')){
   await page.waitForFunction(()=>typeof campaignComicSession!=='undefined'&&campaignComicSession&&performance.now()>=campaignComicSession.readyAt,{},{timeout:18000}).catch(()=>{});
   const result=await page.evaluate(()=>{
     const session=typeof campaignComicSession!=='undefined'?campaignComicSession:null;
     if(session&&mode==='stageComic'&&performance.now()>=session.readyAt){session.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return 'comic click dispatched after read lock';}
     return 'comic state '+mode;
   });console.log(result);
  }
 }
 if(mode==='fortress'&&await page.evaluate(()=>window.__ZZQA.state().mode==='building')){
  await page.locator('#fortress-ready').click({force:true,timeout:60000});
 }
 await page.waitForFunction(()=>window.__ZZQA.state().mode==='playing',{},{timeout:60000}).catch(async e=>{console.log('mode did not enter playing',await page.evaluate(()=>({qa:window.__ZZQA?.state(),comic:typeof campaignComicSession!=='undefined'&&campaignComicSession?{ready:campaignComicSession.readyAt,now:performance.now()}:null,message:document.getElementById('message')?.textContent})));await page.screenshot({path:path.join(out,'mode-failed.png')}).catch(()=>{});throw e});
 let state=await page.evaluate(()=>window.__ZZQA.state());assert.equal(state.runMode,mode);
 if(renewal){assert(state.bridge.active&&state.bridge.count===state.green&&state.green>0,JSON.stringify(state.bridge));assert.equal(bad.length,0,JSON.stringify(bad))}
 if(!renewal)assert.equal(state.bridge.enabled,false);
 console.log('ACTUAL ENTRY verified',JSON.stringify({mode:state.mode,runMode:state.runMode,foes:state.foes,green:state.green,bridge:state.bridge}));
 fs.writeFileSync(path.join(out,mode+'-'+(renewal?(process.argv.includes('--packed')?'packed':'renewal'):'legacy')+'-Entry_QA.json'),JSON.stringify({state,errors,bad,actualBrowser:true,physicalDevice:false},null,2));
 if(process.argv.includes('--screens'))await page.screenshot({path:path.join(out,mode+(renewal?'-renewal':'-legacy')+'.png'),scale:'css',timeout:10000}).catch(e=>console.log('optional screenshot skipped',e.message.slice(0,100)));
 let perf=null;
 if(stress){
  const before=await page.evaluate(()=>window.__ZZQA.stress());
  console.log('STRESS scenario',JSON.stringify(before));assert.equal(before.foes,144);assert.equal(before.balls,6);
  if(renewal)assert.equal(before.bridge.count,144);
  perf=await page.evaluate(async()=>{
   const times=[],start=performance.now();let last=start,lastReset=start,frames=0;
   return await new Promise(resolve=>{function frame(t){
    if(t-start>20000){const a=times.sort((x,y)=>x-y);resolve({frames,median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],over33:a.filter(x=>x>33.3).length,actual:t-start,final:window.__ZZQA.state()});return}
    if(t-lastReset>3000){window.__ZZQA.repeat();lastReset=t;}
    if(t-start>3000){times.push(t-last);frames++}last=t;requestAnimationFrame(frame);
   }requestAnimationFrame(frame)});
  });
  console.log('ACTUAL STRESS verified',JSON.stringify(perf));
 if(process.argv.includes('--screens'))await page.screenshot({path:path.join(out,mode+(renewal?'-renewal-stress':'-legacy-stress')+'.png'),scale:'css',timeout:10000}).catch(()=>{});
 }
 assert.equal(errors.length,0,errors.join('\n'));
 const result={mode,renewal,state,perf,errors,bad};await ctx.close();console.log(JSON.stringify({mode,renewal,green:state.green,bridge:state.bridge.active,perf:perf&&{frames:perf.frames,median:perf.median,p95:perf.p95,over33:perf.over33}}));return result;
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const home=exe&&path.dirname(exe),env=home?{...process.env,HOME:path.join(home,'home'),XDG_CACHE_HOME:path.join(home,'home/cache'),FONTCONFIG_FILE:path.join(home,'fontconfig.xml'),LD_LIBRARY_PATH:home,VK_ICD_FILENAMES:path.join(home,'vk_swiftshader_icd.json'),NO_PROXY:'127.0.0.1,localhost',no_proxy:'127.0.0.1,localhost'}:process.env;
 const browser=await chromium.launch({executablePath:exe,headless:true,env,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--no-zygote','--no-proxy-server']});
 try{
 const results=[];const modes=process.argv.includes('--quick')?['campaign']:process.argv.includes('--mini-only')?['mini']:['campaign','mini','fortress','endless'];
 for(const m of modes){if(!process.argv.includes('--legacy-only'))results.push(await gameMode(browser,base,m,true,m==='mini'&&!process.argv.includes('--no-stress')));if(m==='mini'&&!process.argv.includes('--no-stress')&&!process.argv.includes('--no-legacy'))results.push(await gameMode(browser,base,m,false,true));}
 fs.writeFileSync(path.join(out,'Browser_Actual_Game_QA'+(process.argv.includes('--packed')?'_packed':process.argv.includes('--legacy-only')?'_legacy':'')+'.json'),JSON.stringify({results,browser:await browser.version(),physicalDevice:false,isolatedStaging:true},null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
