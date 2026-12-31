/* ZOMBIE ZERO — optional, identity-specific boss counterplay. */
(function(root){
'use strict';
const LEGACY=Object.freeze(['stop','bank','bank','stop']);
const RENEWED=Object.freeze({
 B01:'guard',B02:'bank',B03:'bank',B04:'stop',B05:'bank',B06:'stop',
 B07:'stop',B08:'bank',B09:'stop',B10:'stop',B11:'bank',B12:'stop'
});
const PROFILE=Object.freeze({
 bank:Object.freeze({label:'BANK',color:'#9de8ff',cap:2}),
 stop:Object.freeze({label:'STOP',color:'#ffe49c',cap:1.5}),
 power:Object.freeze({label:'POWER',color:'#ffb780',cap:2.5})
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
 z.counterFlashUntil=now+.42;
 // The actual damage path still owns reactions, score, death and FX.
 return {type,bonus,interrupt:type==='stop'};
}
function breakShield(mode,z,ball,power,now){
 // Only the fired fridge guard's source-mounted effect uses this exception.
 // It is a physical opening, not damage; direct body impact still owns the
 // capped bonus and rewards. Non-power and all other projectile contacts
 // retain their original reflection.
 if(!power||ball?.held||!(ball?.vy<0)||!z.newSignature?.fired||
   !allowed(mode)||!(z.hp>0)||!guardWindow(z))return false;
 z.counterShieldBreakUntil=now+.46;
 ball.bossBankShot=false;
 return true;
}
function badge(mode,z,now){
 if(!allowed(mode)||!(z.hp>0)||!bossType(z))return null;
 if(now<(z.counterFlashUntil||0))return {label:'WEAK!',color:'#d5ff9e'};
 if(now<(z.counterShieldBreakUntil||0))return {label:'BREAK!',color:'#ffdc89'};
 const type=windowType(mode,z,now);
 return type?PROFILE[type]:null;
}
// One compact label per real boss, no pointer, arrows, outline or bloom pass.
// Height and screen limits are board units, so mobile and PC align alike.
function draw(ctx,z,pos,mode,now){
 const b=badge(mode,z,now);
 if(!b||!pos)return false;
 const x=Math.round(Math.max(44,Math.min(406,pos.x+pos.w/2)));
 const y=Math.round(Math.max(43,Math.min(548,pos.y-5)));
 const w=b.label==='BREAK!'?64:b.label==='WEAK!'||b.label==='POWER'?58:46;
 ctx.save();
 ctx.fillStyle='rgba(13,25,34,.88)';ctx.fillRect(x-w/2,y-12,w,15);
 ctx.fillStyle=b.color;ctx.fillRect(x-w/2,y-12,2,15);
 ctx.font='400 9px "Press Start 2P",monospace';
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 ctx.fillText(b.label,x+1,y, w-5);
 ctx.restore();return true;
}
function manual(lang){
 const rows={
  ko:['보스 약점',[['BANK','벽·천장에 튕긴 공으로 보스를 바로 타격해 추가 피해.'],['STOP','공격 준비 중 표시될 때 타격하면 공격 취소 및 추가 피해.'],['POWER','냉장고 보스 방패를 파워볼로 깨고 몸통을 타격하면 추가 피해. 일반공도 유효합니다.']]],
  en:['Boss weak points',[['BANK','Direct boss hit after a wall or ceiling bounce grants bonus damage.'],['STOP','Hit during the attack windup to interrupt it and deal bonus damage.'],['POWER','Power Ball breaks the fridge guard and earns a bonus body hit. Normal balls still deal damage.']]],
  ja:['ボスの弱点',[['BANK','壁・天井で反射した球を直接当てると追加ダメージ。'],['STOP','攻撃準備中に当てると攻撃中断と追加ダメージ。'],['POWER','パワーボールで冷蔵庫ボスの盾を破り、本体に追加ダメージ。通常球も有効。']]]
 };
 return rows[lang]||rows.en;
}
const api=Object.freeze({LEGACY,RENEWED,PROFILE,COOLDOWN,allowed,bossType,windup,guardWindow,windowType,ballImpact,takeBank,hit,breakShield,badge,draw,manual});
root.ZZBossCounter=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
