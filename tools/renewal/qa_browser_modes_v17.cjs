// Actual local browser game entry and render/physics stress. Browser is isolated, no existing user save.
// QA-only JS is appended by route to the local test response, not shipped in the game.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),http=require('http'),{chromium}=require('playwright');
const checkout=path.resolve(process.argv[2]||'../../ZombieZero_Renewal_Staging'),exe=process.argv[3]?path.resolve(process.argv[3]):undefined,dist=path.join(checkout,'dist');
const out=path.join(__dirname,'deliverables/browser-modes-v17');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.webmanifest':'application/manifest+json'};
const fixture=JSON.stringify({version:1,legacyUnlockedModes:[],garage:{best:{campaign:3,mini:3,fortress:3,endless:3}}});
let server=http.createServer((req,res)=>{try{let u=new URL(req.url,'http://local');let f=path.join(dist,decodeURIComponent(u.pathname));if(!f.startsWith(dist+path.sep)&&f!==dist)throw Error('path');if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});if(f.endsWith('/game.js'))res.end(fs.readFileSync(f,'utf8')+hook);else if(f.endsWith('/zombie-soccer-view.js')){
 let text=fs.readFileSync(f,'utf8');
 const pattern='pair=S.pickClubs(seed,lastClubs)';
 if(!text.includes(pattern))throw Error('soccer QA seed hook mismatch');
 text=text.replace(pattern,'pair=[3,0]');
 text=text.replace(/\}\)\(\);\s*$/, 'window.__ZZSocQA=()=>({playing,hasMatch,clubs:lastClubs,phase:state.phase,score:state.score,bridge:window.ZZRenewalBridge?.status()});})();');
 res.end(text);
} else fs.createReadStream(f).pipe(res)}catch(e){console.log('missing local HTTP asset',req.url);res.writeHead(404);res.end('not found')}});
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

async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const home=exe&&path.dirname(exe),env=home?{...process.env,HOME:path.join(home,'home'),XDG_CACHE_HOME:path.join(home,'home/cache'),FONTCONFIG_FILE:path.join(home,'fontconfig.xml'),LD_LIBRARY_PATH:home,VK_ICD_FILENAMES:path.join(home,'vk_swiftshader_icd.json'),NO_PROXY:'127.0.0.1,localhost',no_proxy:'127.0.0.1,localhost'}:process.env;
 const browser=await chromium.launch({executablePath:exe,headless:true,env,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--single-process','--no-zygote','--no-proxy-server']});
 const results=process.argv.includes('--remaining')&&fs.existsSync(path.join(out,'Actual_Modes_QA.json'))?JSON.parse(fs.readFileSync(path.join(out,'Actual_Modes_QA.json'))).results.filter(r=>r.mode==='campaign'||r.mode==='mini'):[],errors=[],bad=[];
 try{
  const ctx=await browser.newContext({viewport:{width:450,height:710},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en-US',userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel Fold) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36'});
  await ctx.addInitScript(({fixture})=>{if(!localStorage.getItem('zz-growth-v1'))localStorage.setItem('zz-growth-v1',fixture);localStorage.setItem('zz-language-v1','en')},{fixture});
  const pg=await ctx.newPage();pg.on('pageerror',e=>{errors.push(String(e));console.log('pageerror',String(e).slice(0,200))});pg.on('response',r=>{if(r.status()>=400&&r.url().includes('/renewal-v2/'))bad.push([r.status(),r.url()])});
  const save=()=>fs.writeFileSync(path.join(out,'Actual_Modes_QA.json'),JSON.stringify({results,errors,bad,browser:browser.version(),physicalDevice:false,viewport:{width:450,height:710,dpr:1}},null,2));
  await pg.goto(base+'/?lang=en&renewal=1'+(process.argv.includes('--packed')?'&renewalPacked=1':''),{waitUntil:'domcontentloaded',timeout:120000});
  await pg.locator('#boot-start').click({force:true,noWaitAfter:true,timeout:90000});
  await pg.waitForFunction(()=>document.getElementById('boot-screen')?.hidden,{},{timeout:120000});
  const enter=async (mode,id)=>{
   await pg.locator(id).waitFor({state:'visible',timeout:60000});await pg.waitForFunction(sel=>!document.querySelector(sel).disabled&&getComputedStyle(document.querySelector(sel)).pointerEvents!=='none',id,{timeout:30000});
   await pg.locator(id).click({force:true,noWaitAfter:true,timeout:60000}).catch(e=>console.log('mode click returned:',e.message.slice(0,100)));
   await pg.waitForFunction(()=>window.__ZZQA&&['playing','building','stageComic','stageNumber'].includes(window.__ZZQA.state().mode),{},{timeout:120000});
   let state=await pg.evaluate(()=>window.__ZZQA.state());
   assert.equal(state.runMode,mode);assert(state.bridge.active&&state.bridge.count>0&&(state.mode==='building'||state.bridge.count===state.green),JSON.stringify(state.bridge));
   results.push({mode,entry:state});save();console.log('ACTUAL MODE ENTRY verified',mode,state.mode,state.green,state.bridge.active);
   if(state.mode==='stageComic'){
    await pg.waitForFunction(()=>campaignComicSession&&performance.now()>=campaignComicSession.readyAt,{},{timeout:30000}).catch(()=>{});
    await pg.evaluate(()=>{const session=campaignComicSession;if(session&&mode==='stageComic'&&performance.now()>=session.readyAt)session.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));});
   }
   if(state.mode==='building'){await pg.locator('#fortress-ready').click({force:true,noWaitAfter:true,timeout:60000}).catch(()=>{});}
   await pg.waitForFunction(()=>window.__ZZQA.state().mode==='playing',{},{timeout:60000});
   state=await pg.evaluate(()=>window.__ZZQA.state());assert(state.green>0&&state.bridge.count===state.green,JSON.stringify(state));results.at(-1).playing=state.mode;results.at(-1).playState=state;save();console.log('ACTUAL PLAYING verified',mode);
   await pg.locator('#pause').click({force:true,noWaitAfter:true,timeout:60000});await pg.waitForFunction(()=>window.__ZZQA.state().mode==='paused',{},{timeout:10000});
   await pg.locator('#pause-main-menu').click({force:true,noWaitAfter:true,timeout:60000});await pg.waitForFunction(()=>window.__ZZQA.state().mode==='menu',{},{timeout:30000});
  };
  if(!process.argv.includes('--remaining')){await enter('campaign','#start');await enter('mini','#mini-horde');}
  await enter('fortress','#fortress-horde');
  await enter('endless','#endless');
  await pg.locator('#soccer-entry').click({force:true,noWaitAfter:true,timeout:60000});
  const frame=pg.frameLocator('#zz-soccer-host iframe');await frame.locator('#field').waitFor({state:'visible',timeout:90000});
  let soc=pg.frames().find(f=>f.url().includes('zombie-soccer.html'));assert(soc,'soccer iframe missing');
  await soc.waitForFunction(()=>window.__ZZSocQA&&window.__ZZSocQA().hasMatch&&window.__ZZSocQA().bridge?.soccerDraws>0,{},{timeout:90000});
  const state=await soc.evaluate(()=>window.__ZZSocQA());assert(state.clubs.includes(3));assert.equal(state.bridge.soccerStatus,'ready');results.push({mode:'soccer',entry:state});save();console.log('ACTUAL SOCCER GRN verified',state.bridge.soccerDraws);
  assert.equal(errors.length,0,errors.join('\n'));assert.equal(bad.length,0,JSON.stringify(bad));await ctx.close();
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1});
