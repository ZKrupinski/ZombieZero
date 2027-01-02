'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('dist/game.js','utf8'),runtime=fs.readFileSync('dist/new-enemy-runtime.js','utf8');
let S;
class Image{
 set src(v){v=v.split('?')[0];const c=Object.values(S.catalog).find(x=>Object.values(x.files).includes(v));const k=Object.keys(c.files).find(k=>c.files[k]===v);[this.naturalWidth,this.naturalHeight]=c.dims[k];queueMicrotask(()=>this.onload());}
 decode(){return Promise.resolve()}
}
const log=[],g={save(){log.push(['save'])},restore(){log.push(['restore'])},translate(...a){log.push(['translate',...a])},scale(...a){log.push(['scale',...a])},
 beginPath(){},arc(...args){log.push(['arc',...args])},stroke(){},fillRect(){},drawImage(...args){log.push(['bitmap',...args])}};
const ctx={g,window:{},Image,setTimeout,clearTimeout,foes:[],fxEnabled:true,clock:.13,enemyAnimationClock:0,isMiniHorde:()=>false,knockVisualPosition:z=>z.visual||z,
 BURN_GROUND_COLOR:[255,139,51],drawSoftLightSpill(...a){log.push(['light',...a])},captureBloom:f=>f(),luminous:f=>f()};
vm.createContext(ctx);vm.runInContext(runtime,ctx);S=ctx.window.ZZNewEnemySprites;
const pieces=src.slice(src.indexOf('const FIRE_MAX_ACTIVE='),src.indexOf('function fireTargetsNear('))+src.slice(src.indexOf('const SKILL_TRAIL_RAMPS='),src.indexOf('const BURN_GROUND_COLOR='))+src.slice(src.indexOf('function bossFireFoot('),src.indexOf('function drawBallVanish()'));
vm.runInContext(pieces,ctx);
vm.runInContext("burningFlameAtlas=()=>({canvas:'cached-flame',w:112,h:80,cx:56,base:54})",ctx);
(async()=>{
 let checks=0,delta={};
 for(const c of Object.values(S.catalog).filter(c=>c.boss)){
  assert(await S.request([c.id]));
  for(const pose of ['idle','front','left','right','hit','attack','special_b'])for(let frame=0;frame<8;frame++)for(const scale of [1,.6])for(const baseHeight of [88,124]){
   const z={x:170,y:100,w:66*scale,h:baseHeight*scale,boss:true,newEnemyId:c.id,miniScale:scale,miniBaseW:66,miniBaseH:baseHeight,seed:0,newSignature:{clip:pose,frame},burn:1,burnVisualDelay:0,hp:50,max:50};
   ctx.foes=[z];const expected=S.contactProfile(z,0);assert(expected);
   const foot=ctx.bossFireFoot(z);assert(Math.abs(foot-(expected.y+expected.h))<1e-8,[c.id,pose,frame,foot,expected.y+expected.h]);
   if(pose==='idle'&&frame===0&&scale===1&&baseHeight===88)delta[c.id]=+(foot-(z.y+z.h)).toFixed(2);
   log.length=0;ctx.drawBurningOverlays(z,'base');ctx.drawBurningOverlays(z,'bloom');
   const stamps=log.filter(a=>a[0]==='bitmap');
   assert.equal(stamps.length,2);assert(stamps.every(a=>Math.abs(a[7]+54*scale-(foot-4*scale))<1e-8),[c.id,pose,frame,stamps,foot]);
   log.length=0;ctx.drawBossBurnGroundSpills();
   assert(log.some(a=>a[0]==='translate'&&a[1]===z.x+z.w/2&&Math.abs(a[2]-foot)<1e-8));
   assert.equal(log.filter(a=>a[0]==='light').length,1);
   checks++;
  }
 }
 assert(delta.B06>16&&delta.B09>16&&Object.values(delta).every(v=>v>5),delta);
 // The spread target set remains at the collider center, not the new
 // visible wave origin. One target only inside old radius, another only
 // inside foot radius: the old target MUST burn.
 await S.request(['B06']);
 const boss={x:190,y:100,w:66,h:88,boss:true,newEnemyId:'B06',miniScale:1,miniBaseH:88,burn:0,hp:100,seed:0};
 const center={x:boss.x+boss.w/2-5,y:boss.y+boss.h/2-78-5,w:10,h:10,burn:0},down={x:boss.x+boss.w/2-5,y:boss.y+boss.h/2+95-5,w:10,h:10,burn:0};
 ctx.foes=[boss,center,down];const n=ctx.applyFireImpact(boss,boss.x+boss.w/2,boss.y+boss.h/2,0);
 assert.equal(n,2);assert(boss.burn>0&&center.burn>0&&down.burn===0);
 const waves=vm.runInContext('fireWaves',ctx);assert.equal(waves.length,1);const wave=waves[0];
 assert.equal(wave.radius,82);assert(wave.ground&&wave.y===ctx.bossFireFoot(boss)&&wave.x===boss.x+boss.w/2);
 log.length=0;ctx.drawFireWaves();assert.equal(log.filter(a=>a[0]==='arc').length,0);
 log.length=0;ctx.drawFireWaves('ground');assert.equal(log.filter(a=>a[0]==='arc').length,1);
 assert(log.some(a=>a[0]==='translate'&&a[1]===wave.x&&a[2]===wave.y));
 assert(log.some(a=>a[0]==='scale'&&a[1]===1&&a[2]===.62));
 // Existing legacy planted anchors and mini scale, original normal flames.
 for(let bossForm=0;bossForm<4;bossForm++)for(const miniScale of [1,.6]){
  const z={x:100,y:80,w:66*miniScale,h:88*miniScale,boss:true,bossForm,miniScale,burn:1};
  const foot=z.y+z.h+(2-(bossForm===3?18:bossForm===2?12:0))*miniScale;assert(Math.abs(ctx.bossFireFoot(z)-foot)<1e-8);
 }
 const normal={x:120,y:140,w:33,h:44,burn:1,miniScale:1};ctx.foes=[normal];log.length=0;ctx.drawBossBurnGroundSpills();assert(!log.length);
 // Frozen, delayed, and disabled effects must not leak a fire floor halo.
 for(const extra of [{burnVisualDelay:.2},{fortressFrozenUntil:1}]){
  ctx.foes=[{...boss,...extra}];log.length=0;ctx.drawBossBurnGroundSpills();assert(!log.length);
 }
 ctx.fxEnabled=false;log.length=0;ctx.drawBossBurnGroundSpills();ctx.drawFireWaves('ground');assert(!log.length);
 console.log('PASS',checks,'real baked boss cel anchors, both transforms/height classes, base+bloom+ground, original spread targeting, old bosses, FX gating',delta);
})().catch(e=>{console.error(e);process.exitCode=1});
