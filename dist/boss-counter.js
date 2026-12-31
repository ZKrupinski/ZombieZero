/* ZOMBIE ZERO — optional, identity-specific boss counterplay. */
(function(root){
'use strict';
const LEGACY=Object.freeze(['stop','bank','bank','stop']);
const RENEWED=Object.freeze({
 B01:'guard',B02:'bank',B03:'bank',B04:'stop',B05:'bank',B06:'stop',
 B07:'stop',B08:'bank',B09:'stop',B10:'stop',B11:'bank',B12:'stop'
});
const PROFILE=Object.freeze({
 bank:Object.freeze({cap:2}),
 stop:Object.freeze({cap:1.5}),
 power:Object.freeze({cap:2.5})
});
const COOLDOWN=1.1; // bonus only, ordinary damage remains unrestricted
const allowed=mode=>mode==='campaign'||mode==='mini'||mode==='fortress'||mode==='endless';
function bossType(z){return z?.boss?(z.newEnemyId?RENEWED[z.newEnemyId]:LEGACY[z.bossForm]):null}
function windup(z){
 if(z.newEnemyId){
  const s=z.newSignature;
  return !!(s&&Number.isFinite(s.elapsed)&&s.t?.length&&!s.fired&&s.elapsed<s.t[0]);
 }
 return (z.throwWindup||0)>0||(z.spitWindup||0)>0;
}
function guardWindow(z){
 const s=z.newSignature;
 return !!(z.newEnemyId==='B01'&&s?.clip==='special_b'&&Number.isFinite(s.elapsed)&&s.t?.length&&
  // Only the real shield action, before/during release; never its recovery.
  s.elapsed<s.t[0]+s.t[1]);
}
function windowType(mode,z,now){
 const type=bossType(z);
 if(!allowed(mode)||!type||!(z.hp>0)||now<(z.counterReadyAt||0))return null;
 if(type==='bank')return 'bank';
 if(type==='guard')return guardWindow(z)?'power':windup(z)?'stop':null;
 return windup(z)?'stop':null;
}
function ballImpact(ball,kind){
 if(!ball||ball.held)return;
 // A wall or ceiling arms precisely ONE subsequent enemy contact.
 // Car/racket/citizen/shield/other balls all reset it; enemy contact consumes
 // at the collision entry point before its velocity is reflected.
 ball.bossBankShot=kind==='wall'||kind==='ceiling';
}
function takeBank(ball){
 if(!ball)return false;
 const bank=!ball.held&&ball.bossBankShot===true;
 ball.bossBankShot=false;
 return bank;
}
function hit(mode,z,impact,power,now,normalDamage){
 const type=windowType(mode,z,now);
 if(!type||!Number.isFinite(normalDamage)||normalDamage<=0)return null;
 if(type==='bank'&&impact?.bossBank!==true)return null;
 if(type==='power'&&(!power||!(z.counterShieldBreakUntil>now)))return null;
 const bonus=Math.min(normalDamage*.5,PROFILE[type].cap);
 z.counterReadyAt=now+COOLDOWN;
 emit(mode,type,z,now,impact?.counterX,impact?.counterY,impact?.x,impact?.y);
 // The actual damage path still owns reactions, score, death and FX.
 return {type,bonus,interrupt:type==='stop'};
}
function breakShield(mode,z,ball,power,now,x,y){
 // Only the fired fridge guard's source-mounted effect uses this exception.
 // It is a physical opening, not damage; direct body impact still owns the
 // capped bonus and rewards. Non-power and all other projectile contacts
 // retain their original reflection.
 if(!power||ball?.held||!(ball?.vy<0)||!z.newSignature?.fired||
   !allowed(mode)||!(z.hp>0)||!guardWindow(z))return false;
 z.counterShieldBreakUntil=now+.46;
 emit(mode,'break',z,now,x??ball.x,y??ball.y,ball.vx,ball.vy);
 ball.bossBankShot=false;
 return true;
}
// No passive marker, boss nameplate, text, canvas label or extra glow.
// Successful counterplay alone emits crisp, cached bitmap debris, anchored
// to the actual body/guard contact. All stamps are constructed once at boot.
const MAX_EVENTS=6, LIFE=.56, events=[];
const palettes={
 bank:['#18354b','#1e779e','#55d4ee','#d7f9ff'],
 stop:['#54271e','#c46c26','#ffb03d','#fff2bd'],
 power:['#612f32','#c46c43','#ffbb59','#fff0bf'],
 break:['#243846','#6b93ac','#b9e4f0','#f7ffff']
};
function stamp(colors,kind){
 if(!root.document?.createElement)return null;
 const c=root.document.createElement('canvas');c.width=c.height=20;
 const p=c.getContext('2d');if(!p)return null;
 // Tiny beveled chips with hard dark edges and individually shaded facets,
 // not vector pointers or a luminous full-silhouette overlay.
 const rows=kind==='break'?['........000.........','......0011100.......','....00112221100.....','..00112222221100....','..01122223322110....','..01122333322110....','...011233322110.....','....01123221100.....','.....011221100......','......011100........','........00..........']:
 ['.........00.........','........0110........','.......012210.......','......01233210......','.....0123333210.....','....012333333210....','...0122333332210....','....01223332210.....','.....012232210......','......0122210.......','.......01210........','........010.........','.........0..........'];
 for(let y=0;y<rows.length;y++)for(let x=0;x<rows[y].length;x++){const v=rows[y][x];if(v!=='.'){p.fillStyle=colors[+v];p.fillRect(x,y+3,1,1);}}
 return c;
}
const stamps=Object.fromEntries(Object.entries(palettes).map(([k,p])=>[k,stamp(p,k)]));
function clear(){events.length=0;}
function prune(now,mode){for(let i=events.length-1;i>=0;i--)if(events[i].mode!==mode||now<events[i].start||now-events[i].start>=LIFE)events.splice(i,1);}
function emit(mode,type,z,now,x,y,dx,dy){
 if(!allowed(mode)||!Number.isFinite(now))return;
 const cx=Number.isFinite(x)?x:(z.x+z.w*.5),cy=Number.isFinite(y)?y:(z.y+z.h*.5);
 if(!Number.isFinite(cx)||!Number.isFinite(cy))return;
 prune(now,mode);if(events.length>=MAX_EVENTS)events.shift();
 const scale=Math.max(.66,Math.min(1,z.miniScale||1));
 events.push({mode,type,start:now,x:cx,y:cy,scale,angle:Math.atan2(dy||-1,dx||0)});
}
function paint(ctx,mode,now){
 if(!allowed(mode)){clear();return 0;}
 prune(now,mode);if(!events.length)return 0;
 let painted=0;
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.shadowBlur=0;ctx.imageSmoothingEnabled=false;
 for(const e of events){
  const img=stamps[e.type];if(!img)continue;
  const t=(now-e.start)/LIFE;
  // Delayed second accent remains readable after the ordinary contact flash.
  // Keep the debris away from the ball and never draw more than 7 per event.
  const n=e.type==='break'?7:6,spread=e.type==='break'?43:e.type==='stop'?38:41;
  const fade=Math.max(0,Math.min(1,(1-t)*2.6));
  for(let i=0;i<n;i++){
   const u=(i+.5)/n,delay=i%2*.10,progress=Math.max(0,t-delay);
   if(t<delay)continue;
   let a=e.type==='bank'?e.angle+Math.PI+(u-.5)*2.9:e.type==='stop'?-Math.PI*(.16+.68*u):Math.PI*2*u;
   const radius=(16+spread*Math.min(1,progress*1.8))*e.scale;
   const x=e.x+Math.cos(a)*radius,y=e.y+Math.sin(a)*radius+(e.type==='stop'?23*progress*progress:0)*e.scale;
   const size=(e.type==='break'?18:15)*(1-.28*progress)*e.scale*(i%2?.78:1);
   ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(a+.8*progress*(i%2?1:-1));ctx.globalAlpha=fade;
   ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();painted++;
  }
 }
 ctx.restore();return painted;
}
function activeEffects(mode,now){prune(now,mode);return events.map(e=>({...e}));}
function manual(lang){
 const rows={
  ko:['보스 약점',[['벽 반사','벽과 천장에 튕긴 공으로 보스를 바로 맞히면 추가 피해. 푸른 파편이 튑니다.'],['공격 끊기','공격 준비 중 맞히면 공격이 취소되고 추가 피해. 금빛 불꽃이 튑니다.'],['방패 부수기','파워볼로 냉장고 보스의 방패를 부순 뒤 몸통을 맞히면 추가 피해. 일반 공도 피해를 줍니다.']]],
  en:['Boss weak points',[['Wall rebound','Hit a boss right after a wall or ceiling bounce for bonus damage and blue sparks.'],['Interrupt','A hit during the windup interrupts the attack and deals bonus damage with golden sparks.'],['Break the guard','Break the fridge boss’s guard with Power Ball, then hit its body for bonus damage. Normal balls still deal damage.']]],
  ja:['ボスの弱点',[['壁反射','壁や天井で跳ね返ったボールをボスに直接当てると追加ダメージ。青い火花が散る。'],['攻撃の中断','攻撃準備中に当てると攻撃を止め、金色の火花とともに追加ダメージ。'],['ガード破壊','パワーボールで冷蔵庫ボスの盾を破ってから本体に当てると追加ダメージ。通常のボールでもダメージを与えられる。']]]
 };
 return rows[lang]||rows.en;
}
const api=Object.freeze({LEGACY,RENEWED,PROFILE,COOLDOWN,allowed,bossType,windup,guardWindow,windowType,ballImpact,takeBank,hit,breakShield,clear,paint,activeEffects,manual});
root.ZZBossCounter=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
