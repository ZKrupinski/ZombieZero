/* One-choice-per-cleared-stage ENDLESS run perks; no persistent economy writes. */
'use strict';
((root,doc)=>{
 const defs=Object.freeze([
  {id:'attack',cap:5,weight:10,amount:8,art:3,color:'#ffb37c',name:['강타','STRIKE','強打'],effect:['직격 피해','Direct hit damage','直撃ダメージ'],suffix:'%'},
  {id:'guard',cap:5,weight:10,amount:3,art:7,color:'#8cf5bb',name:['와이드 라켓','WIDE RACKET','ワイドラケット'],effect:['반사 폭','Racket reach','反射範囲'],suffix:' px'},
  {id:'speed',cap:5,weight:9,amount:6,art:5,color:'#7ee0ff',name:['터보 엔진','TURBO ENGINE','ターボエンジン'],effect:['이동 속도','Move speed','移動速度'],suffix:'%'},
  {id:'duration',cap:5,weight:8,amount:8,art:11,color:'#dcb8ff',name:['시간 연장','EXTENDED SKILL','スキル延長'],effect:['스킬 지속','Skill duration','スキル持続'],suffix:'%'},
  {id:'resist',cap:5,weight:7,amount:7,art:9,color:'#b5f875',name:['해독 필터','TOXIN FILTER','解毒フィルター'],effect:['중독 누적','Poison buildup','中毒蓄積'],suffix:'%',minus:true},
  {id:'life',cap:2,weight:6,amount:1,art:'heart',color:'#ff8990',name:['추가 생명','EXTRA LIFE','追加ライフ'],effect:['최대 생명','Max hearts','最大ライフ'],suffix:''}
 ]);
 const byId=Object.assign(Object.create(null),Object.fromEntries(defs.map(d=>[d.id,d])));
 const recover={id:'recover',cap:0,weight:7,amount:1,art:10,color:'#ff8990',name:['응급 치료','RECOVERY','応急治療'],effect:['생명 회복','Heal heart','ライフ回復'],suffix:''};
 let ranks=Object.create(null),lastChoiceWave=0,pending=null,dialog=null;
 const langIndex=()=>({ko:0,en:1,ja:2}[root.ZZLocale?.language||'ko']??1);
 const t=(ko,en,ja)=>[ko,en,ja][langIndex()];
 const level=id=>ranks[id]||0;
 const bonus=id=>{const d=byId[id];return d?level(id)*d.amount:0};
 function reset(){
  ranks=Object.create(null);lastChoiceWave=0;pending=null;
  const old=dialog;dialog=null;if(old){try{old.close()}catch{}old.remove()}
 }
 function snapshot(){return {version:1,levels:Object.fromEntries(defs.map(d=>[d.id,level(d.id)])),lastChoiceWave,pending:pending?{wave:pending.wave,ids:pending.cards.map(d=>d.id)}:null};}
 function restore(data){
  if(!data||data.version!==1||!data.levels||typeof data.levels!=='object'||!Number.isSafeInteger(data.lastChoiceWave)||data.lastChoiceWave<0||data.lastChoiceWave>1000000)return false;
  const next=Object.create(null);let count=0;
  for(const d of defs){const n=data.levels[d.id]??0;if(!Number.isSafeInteger(n)||n<0||n>d.cap)return false;next[d.id]=n;count+=n;}
  if(count>data.lastChoiceWave)return false;
  let nextPending=null;
  if(data.pending!=null){
   const p=data.pending;
   if(!Number.isSafeInteger(p.wave)||p.wave<=data.lastChoiceWave||p.wave>1000000||!Array.isArray(p.ids)||p.ids.length<1||p.ids.length>3||new Set(p.ids).size!==p.ids.length)return false;
   const cards=p.ids.map(id=>id==='recover'?recover:byId[id]);
   if(cards.some(d=>!d||(d.cap&&next[d.id]>=d.cap)))return false;
   nextPending={wave:p.wave,cards};
  }
  reset();ranks=next;lastChoiceWave=data.lastChoiceWave;pending=nextPending;return true;
 }
 function offer(wave,missing=0,random=Math.random){
  if(!Number.isSafeInteger(wave)||wave<=lastChoiceWave)return [];
  if(pending?.wave===wave)return pending.cards.map(d=>d.id);
  const pool=defs.filter(d=>level(d.id)<d.cap).slice();
  if(missing>0)pool.push(recover);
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
  if(d.cap){if(level(id)>=d.cap)return null;ranks[id]=level(id)+1}
  lastChoiceWave=wave;pending=null;
  return {id,level:level(id),amount:d.amount};
 }
 function add(parent,tag,text,className){
  const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;parent.appendChild(el);return el;
 }
 function art(parent,d){
  const el=add(parent,'span',undefined,'eg-icon');
  el.setAttribute('aria-hidden','true');
  if(d.art==='heart')el.classList.add('eg-heart');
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
  const title=add(panel,'h2',t('전투 강화','RUN UPGRADE','バトル強化'));title.id='eg-title';
  const info=add(panel,'p',t('이번 판에서만 적용 · 1개 선택','THIS RUN ONLY · CHOOSE 1','今回のみ · 1つ選択'),'eg-info');info.id='eg-info';
  const list=add(panel,'div',undefined,'eg-options');
  for(const d of candidates){
   const button=add(list,'button',undefined,'eg-card');button.type='button';button.style.setProperty('--eg-color',d.color);button.dataset.perk=d.id;
   art(button,d);
   const copy=add(button,'span',undefined,'eg-copy');
   add(copy,'strong',d.name[langIndex()]);
   const prefix=d.minus?'−':'+';
   add(copy,'small',d.effect[langIndex()]+' '+prefix+d.amount+d.suffix);
   if(d.cap)add(copy,'span','Lv. '+level(d.id)+' → '+(level(d.id)+1),'eg-rank');
   add(button,'b','›','eg-arrow');
   button.addEventListener('click',()=>{
    if(dialog!==panel)return;
    const result=choose(d.id,wave);if(!result)return;
    dialog=null;panel.close();panel.remove();
    onPick?.(result);
   });
  }
  panel.addEventListener('cancel',e=>e.preventDefault());
  panel.addEventListener('close',()=>{if(dialog===panel){dialog=null;panel.remove()}});
  // The browser's modal is top-layer, in the fullscreen root where required.
  (doc.fullscreenElement||doc.body).appendChild(panel);
  try{panel.showModal();dialog=panel;return true;}catch{panel.remove();return false;}
 }
 root.ZZEndlessGrowth=Object.freeze({version:1,defs,reset,level,bonus,snapshot,restore,offer,choose,showChoice,pendingFor:wave=>pending?.wave===wave,isOpen:()=>!!dialog});
})(window,document);
