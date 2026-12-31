/* Persistent ENDLESS-only ranks; one choice per cleared stage. */
'use strict';
((root,doc)=>{
 const legacy=[
  {id:'attack',asset:'strike',cap:5,weight:10,amount:8,art:3,color:'#ffb37c',name:['강타','STRIKE','強打'],effect:['직격 피해','Direct hit damage','直撃ダメージ'],suffix:'%'},
  {id:'guard',asset:'wide-racket',cap:5,weight:10,amount:3,art:7,color:'#8cf5bb',name:['와이드 라켓','WIDE RACKET','ワイドラケット'],effect:['반사 폭','Racket reach','反射範囲'],suffix:' px'},
  {id:'speed',asset:'turbo',cap:5,weight:9,amount:6,art:5,color:'#7ee0ff',name:['터보 엔진','TURBO ENGINE','ターボエンジン'],effect:['이동 속도','Move speed','移動速度'],suffix:'%'},
  {id:'duration',asset:'stopwatch',cap:5,weight:8,amount:8,art:11,color:'#dcb8ff',name:['시간 연장','EXTENDED SKILL','スキル延長'],effect:['스킬 지속','Skill duration','スキル持続'],suffix:'%'},
  {id:'resist',asset:'toxin-filter',cap:5,weight:7,amount:7,art:9,color:'#b5f875',name:['해독 필터','TOXIN FILTER','解毒フィルター'],effect:['중독 누적','Poison buildup','中毒蓄積'],suffix:'%',minus:true},
  {id:'life',asset:'extra-life',cap:2,weight:6,amount:1,art:'heart',color:'#ff8990',name:['추가 생명','EXTRA LIFE','追加ライフ'],effect:['최대 생명','Max hearts','最大ライフ'],suffix:''}
 ];
 const descriptions={rescue:["복귀 시간","Return delay","復帰時間",.4,"s",true],citizenArmor:["추가 방어","Extra guard","追加防御",1,"",false],citizenCrit:["치명타 확률","Critical chance","クリティカル率",2,"%",false],citizenPower:["투척 피해","Throw damage","投擲ダメージ",.04,"",false],bazookaPower:["폭발 피해","Blast damage","爆発ダメージ",.3,"",false],bazookaReload:["장전 시간","Reload time","装填時間",.08,"s",true],lastStand:["후퇴 거리","Retreat distance","後退距離",12,"px",false],poisonResist:["중독 누적","Poison buildup","中毒蓄積",4,"%",true],detox:["해독 속도","Detox speed","解毒速度",8,"%",false],recover:["안정화 시간","Recovery time","安定化時間",.1,"s",true],mental:["그로기 시간","Stagger time","硬直時間",.08,"s",true],comboFocus:["콤보 시간","Combo time","コンボ時間",.2,"s",false],itemMagnet:["회수 범위","Pickup reach","回収範囲",3,"px",false],sweetSpot:["반사 폭","Racket reach","反射範囲",2,"px",false],fire:["화염 범위","Fire radius","炎範囲",6,"px",false]};
 const defs=Object.freeze([...legacy,...(root.ZZProgression?.defs||[]).map(d=>{const x=descriptions[d.id]||["스킬 지속","Skill duration","スキル持続",3,"%",false];return {id:d.id,cap:3,weight:9,amount:x[3],art:d.passiveIcon,atlas:d.atlas,color:d.group==="weapon"?"#ffd084":d.group==="citizen"?"#86e7ae":"#a0dcff",catalogName:d.name,effect:x.slice(0,3),suffix:x[4],minus:x[5]}})]);
 const byId=Object.assign(Object.create(null),Object.fromEntries(defs.map(d=>[d.id,d])));
 const recover={id:'heal',asset:'recovery',cap:0,weight:7,amount:1,art:10,color:'#ff8990',name:['응급 치료','RECOVERY','応急治療'],effect:['생명 회복','Heal heart','ライフ回復'],suffix:''};
 let ranks=Object.create(null),lastChoiceWave=0,pending=null,dialog=null,preview=null,hud=null,hudSig="";
 const langIndex=()=>({ko:0,en:1,ja:2}[root.ZZLocale?.language||'ko']??1);
 const t=(ko,en,ja)=>[ko,en,ja][langIndex()];
 const level=id=>preview?.id===id?preview.level:(root.ZZProgression?.endlessRank?.(id)??ranks[id]??0);
 const name=d=>d.catalogName?(root.ZZWorkshopLocale?.t(d.catalogName)??d.catalogName):d.name[langIndex()];
 const bonus=id=>{const d=byId[id];return d?level(id)*d.amount:0};
 function reset(){
  lastChoiceWave=0;pending=null;preview=null;
  const old=dialog;dialog=null;if(old){try{old.close()}catch{}old.remove()}
 }
 function snapshot(){return {version:2,levels:Object.fromEntries(defs.map(d=>[d.id,level(d.id)])),lastChoiceWave,pending:pending?{wave:pending.wave,ids:pending.cards.map(d=>d.id)}:null};}
 function restore(data){
  if(!data||![1,2].includes(data.version)||!data.levels||typeof data.levels!=='object'||!Number.isSafeInteger(data.lastChoiceWave)||data.lastChoiceWave<0)return false;
  for(const d of defs){const n=data.levels[d.id]??0;if(!Number.isSafeInteger(n)||n<0||n>d.cap)return false;}
  let nextPending=null;
  if(data.pending!=null){
   const p=data.pending;
   if(!Number.isSafeInteger(p.wave)||p.wave<=data.lastChoiceWave||!Array.isArray(p.ids)||p.ids.length<1||p.ids.length>3||new Set(p.ids).size!==p.ids.length)return false;
   const cards=p.ids.map(id=>id==='heal'||data.version===1&&id==='recover'?recover:byId[id]);
   if(cards.some(d=>!d))return false;
   nextPending={wave:p.wave,cards};
  }
  reset();lastChoiceWave=data.lastChoiceWave;pending=nextPending;
  if(!root.ZZProgression?.endlessRank)for(const d of defs){const n=data.levels[d.id];if(Number.isInteger(n)&&n>=0&&n<=d.cap)ranks[d.id]=Math.max(ranks[d.id]||0,n);}
  return true;
 }
 function offer(wave,missing=0,random=Math.random){
  if(!Number.isSafeInteger(wave)||wave<=lastChoiceWave)return [];
  if(pending?.wave===wave){pending.cards=pending.cards.filter(d=>!d.cap||level(d.id)<d.cap);if(!pending.cards.length){pending=null;lastChoiceWave=wave;return []}return pending.cards.map(d=>d.id);}
  const pool=defs.filter(d=>level(d.id)<d.cap).slice();
  if(missing>0&&!pool.length)pool.push(recover);
  const cards=[];
  // Unselected branches remain likely, without preventing specialization.
  while(pool.length&&cards.length<3){
   const weights=pool.map(d=>(d.id==='recover'?d.weight+Math.min(3,missing)*4:d.weight*(1+.1*level(d.id))));
   const total=weights.reduce((a,b)=>a+b,0);
   let r=Math.max(0,Math.min(.999999,Number(random())||0))*total,idx=weights.length-1;
   for(let i=0;i<weights.length;i++){r-=weights[i];if(r<0){idx=i;break}}
   cards.push(pool.splice(idx,1)[0]);
  }
  if(cards.length)pending={wave,cards};else lastChoiceWave=wave;
  return cards.map(d=>d.id);
 }
 function choose(id,wave){
  if(!pending||pending.wave!==wave||wave<=lastChoiceWave)return null;
  const d=pending.cards.find(c=>c.id===id);if(!d)return null;
  if(root.ZZProgression?.endlessRank)return null;
  if(d.cap){if(level(id)>=d.cap)return null;ranks[id]=level(id)+1}
  lastChoiceWave=wave;pending=null;
  return {id,wave,level:level(id),amount:d.amount};
 }
 function add(parent,tag,text,className){
  const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;parent.appendChild(el);return el;
 }
 function art(parent,d){
  const el=add(parent,'span',undefined,'eg-icon');
  el.setAttribute('aria-hidden','true');
  if(d.asset){el.classList.add('eg-exclusive');el.style.backgroundImage="url('assets/ui/endless-exclusive/"+d.asset+".webp')";}
  else if(d.art==='heart')el.classList.add('eg-heart');
  else if(Number.isInteger(d.atlas)){el.classList.add('eg-active');el.style.backgroundPosition=d.atlas*100/7+'% 0%'}
  else{el.classList.add('eg-passive');el.style.backgroundPosition=(d.art%7)*100/6+'% '+Math.floor(d.art/7)*100+'%'}
 }
 function showChoice(wave,missing,onPick){
  if(dialog)return true;
  if(wave<=lastChoiceWave||!doc.body||typeof doc.createElement!=='function')return false;
  const panel=doc.createElement('dialog');
  if(typeof panel.showModal!=='function')return false;
  const options=offer(wave,missing);
  if(!options.length)return false;
  const candidates=pending.cards.slice();
  panel.id='endless-growth-dialog';
  panel.setAttribute('aria-labelledby','eg-title');
  panel.setAttribute('aria-describedby','eg-info');
  add(panel,'div','STAGE '+String(wave).padStart(2,'0')+' CLEAR','eg-clear');
  const title=add(panel,'h2',t('전투 강화','ENDLESS UPGRADE','バトル強化'));title.id='eg-title';
  const info=add(panel,'p',t('엔드리스 영구 강화 · 1개 선택','ENDLESS ONLY · PERSISTS','エンドレス専用 · 永続強化'),'eg-info');info.id='eg-info';
  const list=add(panel,'div',undefined,'eg-options');
  for(const d of candidates){
   const button=add(list,'button',undefined,'eg-card');button.type='button';button.style.setProperty('--eg-color',d.color);button.dataset.perk=d.id;
   art(button,d);
   const copy=add(button,'span',undefined,'eg-copy');
   add(copy,'strong',name(d));
   const prefix=d.minus?'−':'+';
   add(copy,'small',d.effect[langIndex()]+' '+prefix+d.amount+d.suffix);
   if(d.cap)add(copy,'span','Lv. '+level(d.id)+' → '+(level(d.id)+1===d.cap?'MAX':level(d.id)+1),'eg-rank');
   add(button,'b','›','eg-arrow');
   button.addEventListener('click',()=>{
    if(dialog!==panel)return;
    if(preview)return;
    if(!root.ZZProgression?.endlessRank){const result=choose(d.id,wave);if(!result)return;dialog=null;panel.close();panel.remove();onPick?.(result);return;}
    const prior=lastChoiceWave,previous=pending;
    preview={id:d.id,wave,level:d.cap?level(d.id)+1:0,amount:d.amount};lastChoiceWave=wave;pending=null;
    for(const b of list.children)b.disabled=true;
    const finish=ok=>{preview=null;if(ok===true){dialog=null;panel.close();panel.remove();return;}lastChoiceWave=prior;pending=previous;info.textContent=t('저장 충돌 · 새로고침 후 이어하기','SAVE CONFLICT · RELOAD TO RESUME','保存競合 · 再読み込みして再開');const reload=add(panel,'button',t('새로고침','RELOAD','再読み込み'),'eg-reload');reload.onclick=()=>root.location.reload();};
    try{const result=onPick?.(preview);if(result?.then)result.then(finish,()=>finish(false));else finish(result);}catch{finish(false);}

   });
  }
  panel.addEventListener('cancel',e=>e.preventDefault());
  panel.addEventListener('close',()=>{if(dialog===panel){dialog=null;panel.remove()}});
  // The browser's modal is top-layer, in the fullscreen root where required.
  (doc.fullscreenElement||doc.body).appendChild(panel);
  try{panel.showModal();dialog=panel;return true;}catch{panel.remove();return false;}
 }
 function updateHud(visible,onToggle){
  if(!doc.querySelector)return;
  if(!hud){const stage=doc.querySelector('.stage');if(!stage)return;hud=add(stage,'button',undefined,'eg-rank-hud');hud.type='button';hud.id='endless-rank-hud';hud.hidden=true;}
  const earned=defs.filter(d=>level(d.id)>0);hud.hidden=!visible||!earned.length;
  if(hud.hidden)return;
  const sig=langIndex()+':'+earned.map(d=>d.id+level(d.id)).join(',');
  if(sig!==hudSig){
   hudSig=sig;hud.replaceChildren();
   // Display only icon/rank pairs. The outer button owns the accessible label
   // and tap handler; the clipped decorative track has no pointer targets.
   const lane=add(hud,'span',undefined,'eg-hud-lane');lane.setAttribute('aria-hidden','true');
   const track=add(lane,'span',undefined,'eg-hud-marquee');
   const scrolling=earned.length>3;
   if(scrolling){track.classList.add('eg-hud-scroll');track.style.setProperty('--eg-scroll-duration',Math.max(5,earned.length*1.15)+'s');}
   const makeSet=()=>{const set=add(track,'span',undefined,'eg-hud-set');for(const d of earned){const item=add(set,'span',undefined,'eg-hud-item');art(item,d);add(item,'small',level(d.id)===d.cap?'M':String(level(d.id)));}};
   makeSet();if(scrolling)makeSet(); // identical second set for seamless 50% wrap
   hud.setAttribute('aria-label',t('엔드리스 강화 '+earned.length+'개 · 전체 목록','Endless ranks: '+earned.length+' skills · View all','エンドレス強化'+earned.length+'種類・一覧を表示'));
  }
  hud.onclick=()=>{if(dialog)return;const panel=doc.createElement('dialog');panel.id='endless-rank-detail';add(panel,'h2',t('엔드리스 강화','ENDLESS RANKS','エンドレス強化'));const grid=add(panel,'div',undefined,'eg-detail-grid');const note=add(panel,'p',t('아이콘 선택 · 효과 확인','Tap an icon for details','アイコンで詳細確認'));for(const d of earned){const b=add(grid,'button');b.type='button';b.setAttribute('aria-label',name(d)+' Lv. '+level(d.id));art(b,d);add(b,'b',level(d.id)===d.cap?'MAX':'+'+level(d.id));b.onclick=()=>{note.textContent=name(d)+' · '+d.effect[langIndex()]+' '+(d.minus?'−':'+')+Number((level(d.id)*d.amount).toFixed(2))+d.suffix;};}const close=add(panel,'button',t('닫기','CLOSE','閉じる'),'eg-reload');close.onclick=()=>panel.close();panel.addEventListener('close',()=>{dialog=null;panel.remove();onToggle?.()});(doc.fullscreenElement||doc.body).appendChild(panel);try{panel.showModal();dialog=panel;onToggle?.()}catch{panel.remove()}};
 }
 root.ZZEndlessGrowth=Object.freeze({version:2,updateHud,defs,reset,level,bonus,snapshot,restore,offer,choose,showChoice,pendingFor:wave=>pending?.wave===wave,isOpen:()=>!!dialog});
})(window,document);
