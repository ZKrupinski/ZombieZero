'use strict';
(function(root){
 const ASSET='assets/ui/crane-codex-v800/';
 const words={
 collection:['도감','COLLECTION','図鑑'],hero:['캐릭터','HEROES','キャラクター'],zombie:['좀비','ZOMBIES','ゾンビ'],all:['전체','ALL','すべて'],
 'heroes-original':['오리지널','ORIGINAL','オリジナル'],'heroes-city':['시티','CITY','シティ'],'heroes-festival':['페스티벌','FESTIVAL','フェスティバル'],'heroes-adventure':['모험','ADVENTURE','冒険'],
 mascot:['기본 좀비','MASCOTS','基本ゾンビ'],elite:['엘리트','ELITES','エリート'],boss:['보스','BOSSES','ボス'],
 reward:['수집 보상','SET REWARD','収集報酬'],claim:['받기','CLAIM','受取'],claimed:['받음','CLAIMED','受取済'],locked:['미완료','INCOMPLETE','未完成'],unknown:['미획득','UNKNOWN','未獲得'],empty:['아직 수집한 인형이 없어요','NO DOLLS YET','まだ獲得していません'],collected:['획득 완료','COLLECTED','獲得済'],count:['획득','CAUGHT','獲得'],back:['목록','BACK','戻る'],close:['닫기','CLOSE','閉じる'],error:['저장 실패','SAVE FAILED','保存失敗']
 };
 const lang=()=>{const l=(document.documentElement.lang||'').toLowerCase();return l.startsWith('ja')?2:l.startsWith('ko')?0:1;};
 const label=k=>words[k]?.[lang()]||k;
 const enemyNames={
 z_red_barrel:['빨간 드럼통','Red Barrel','赤ドラム缶'],z_black_barrel:['검은 드럼통','Black Barrel','黒ドラム缶'],z_red_brain_cube:['빨간 뇌 큐브','Red Brain Cube','赤い脳キューブ'],z_black_brain_cube:['검은 뇌 큐브','Black Brain Cube','黒い脳キューブ'],z_yellow_brain_cube:['노란 뇌 큐브','Yellow Brain Cube','黄色い脳キューブ'],z_cardboard_box:['종이 상자','Cardboard Box','段ボール箱'],z_wooden_crate:['나무 상자','Wooden Crate','木箱'],z_big_zombie:['대형 좀비','Giant Zombie','巨大ゾンビ'],z_trash_can:['쓰레기통','Trash Can','ゴミ箱'],z_water_jug:['대형 생수통','Water Jug','大型ボトル'],z_large_trash:['대형 쓰레기봉투','Giant Trash Bag','大型ゴミ袋'],'z_trash-bag':['검은 봉투','Black Bag','黒いゴミ袋'],'z_volume-bag':['흰 봉투','White Bag','白いゴミ袋'],'z_water-bottle':['생수병','Water Bottle','ペットボトル']
 };
 Object.assign(enemyNames,{"z_E01":["토스터","Toaster","トースター"],"z_E02":["운동화","Sneaker","スニーカー"],"z_E03":["건전지","Battery","電池"],"z_E04":["우산","Umbrella","傘"],"z_E05":["라디오","Radio","ラジオ"],"z_E06":["진공청소기","Vacuum","掃除機"],"z_E07":["우유갑","Milk Carton","牛乳パック"],"z_E08":["깡통","Tin Can","空き缶"],"z_E09":["고장 난 선풍기","Broken Fan","壊れた扇風機"],"z_E10":["페인트통","Paint Bucket","ペンキ缶"],"z_E11":["휴지 상자","Tissue Box","ティッシュ箱"],"z_E12":["바나나 껍질","Banana Peel","バナナの皮"],"z_E13":["타이어","Tire","タイヤ"],"z_E14":["종이봉투","Paper Bag","紙袋"],"z_E15":["고장 난 시계","Broken Clock","壊れた時計"],"z_E16":["음료 컵","Soda Cup","ドリンクカップ"],"z_E17":["물 새는 호스","Leaky Hose","水漏れホース"],"z_E18":["게임패드","Gamepad","ゲームパッド"],"z_B01":["냉장고 왕","Fridge King","冷蔵庫キング"],"z_B02":["CRT 대왕","CRT Overlord","ブラウン管大王"],"z_B03":["자판기 괴물","Vending Beast","自販機モンスター"],"z_B04":["고철 분쇄기","Scrap Crusher","スクラップクラッシャー"],"z_B05":["세탁기","Washing Machine","洗濯機"],"z_B06":["덤프트럭","Dump Truck","ダンプカー"],"z_B07":["껌볼 왕","Gumball King","ガムボールキング"],"z_B08":["고장 난 피아노","Piano Wreck","壊れたピアノ"],"z_B09":["도로 청소차","Street Sweeper","道路清掃車"],"z_B10":["인형뽑기 기계","Claw Machine","クレーンゲーム"],"z_B11":["여행가방 거인","Suitcase Titan","スーツケース巨人"],"z_B12":["고장 난 에어컨","Wrecked Air Conditioner","壊れたエアコン"]});
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const img=(src,cls)=>{const n=el('img',cls);n.src=src;n.alt='';n.draggable=false;return n;};
 const ICON_IDS=['book','chest','nut','hero','zombie','heroes-original','heroes-city','heroes-festival','heroes-adventure','mascot','elite','boss'];
 const icon=id=>{const i=ICON_IDS.indexOf(id),n=el('span','codex-icon');n.dataset.icon=id;n.setAttribute('aria-hidden','true');n.style.backgroundPosition=(i%4*100/3)+'% '+(Math.floor(i/4)*50)+'%';return n;};
 const button=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;};
 function create({C,P,heroes,drawPortrait,onClose}){
  const d=el('dialog','zz-codex');d.id='claw-codex-dialog';d.setAttribute('aria-labelledby','zz-codex-title');document.body.append(d);
  let kind='hero',group='heroes-original',selected=null,error=false,mascotScroll=0;
  const portrait=(id,size,hidden=false)=>{const c=el('canvas','codex-portrait');c.width=c.height=size;c.dataset.id=id;c.dataset.locked=String(hidden);drawPortrait(id,c,hidden);return c;};
  const name=id=>{
   if(!C.isZombie(id)){const h=heroes.find(v=>v.id===id);return typeof h?.name==='string'?h.name:id.toUpperCase();}
   if(id==='z_green_zombie'||/^z_mascot_/.test(id))return label('mascot')+' '+String(id==='z_green_zombie'?1:Number(id.slice(-2))+1).padStart(2,'0');
   if(enemyNames[id])return enemyNames[id][lang()];
   const model=id.slice(2),raw=root.ZZNewEnemySprites?.catalog?.[model]?.name;return raw?raw.replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase()):model;
  };
  function render(){
   if(!d.open)return;
   const data=P.garage(),groups=C.collectionGroups(data,heroes),sets=groups.filter(g=>g.kind===kind);
   let set=sets.find(g=>g.id===group)||sets[0];group=set.id;
   const header=el('header','codex-head'),book=img(ASSET+'book.webp','codex-book'),title=el('h2','',label('collection'));title.id='zz-codex-title';header.append(book,title);
   const close=button('codex-x','',()=>d.close());close.setAttribute('aria-label',label('close'));close.append(img('assets/ui/close-v203.webp'));header.append(close);
   const tabs=el('nav','codex-tabs');tabs.setAttribute('aria-label',label('collection'));
   for(const k of ['hero','zombie']){
    const related=groups.filter(g=>g.kind===k),cur=related.reduce((a,g)=>a+g.count,0),total=related.reduce((a,g)=>a+g.total,0);
    const b=button('codex-tab','',()=>{kind=k;group=k==='hero'?'heroes-original':'mascot';selected=null;error=false;render();});
    b.dataset.active=String(k===kind);b.setAttribute('aria-pressed',String(k===kind));b.setAttribute('aria-label',label(k)+' '+cur+'/'+total);b.append(icon(k),el('strong','',label(k)),el('b','',cur+'/'+total));tabs.append(b);
   }
   const filters=el('nav','codex-filters');filters.style.setProperty('--sets',sets.length);
   for(const g of sets){
    const b=button('codex-filter','',()=>{group=g.id;selected=null;error=false;render();});
    b.dataset.active=String(g.id===group);b.dataset.ready=String(g.ready);b.setAttribute('aria-pressed',String(g.id===group));
    b.setAttribute('aria-label',label(g.id)+' '+g.count+'/'+g.total);b.title=label(g.id);b.append(icon(g.id),el('b','',g.count+'/'+g.total));filters.append(b);
   }
   const content=el('section','codex-content');
   if(selected&&set.ids.includes(selected)){
    const id=selected,owned=C.collectionCount(data,id)>0,hidden=!owned&&group!=='mascot';
    const back=button('codex-back','‹ '+label('back'),()=>{selected=null;render();});content.append(back);
    const feature=el('div','codex-detail');feature.dataset.owned=String(owned);feature.append(portrait(id,340,hidden),el('h3','',hidden?'???':name(id)),el('strong','',owned?(kind==='zombie'?label('count')+' ×'+C.collectionCount(data,id):label('collected')):label('unknown')));content.append(feature);
   }else{
    selected=null;
    const grid=el('div','codex-grid');const items=group==='mascot'?set.ids.filter(id=>C.collectionCount(data,id)>0):set.ids;
    const cols=group==='mascot'?4:set.total>30?6:set.total>24?6:set.total>16?5:4;
    grid.style.setProperty('--cols',cols);grid.style.setProperty('--rows',Math.ceil(set.total/cols));if(group==='mascot'){content.dataset.scroll='true';grid.dataset.scroll='true';}
    if(!items.length)grid.append(el('div','codex-empty',label('empty')));
    items.forEach((id,i)=>{
     const owned=C.collectionCount(data,id)>0,hidden=!owned&&group!=='mascot';
     const b=button('codex-card','',()=>{if(group==='mascot')mascotScroll=content.scrollTop;selected=id;render();});b.dataset.id=id;b.dataset.owned=String(owned);b.setAttribute('aria-label',(hidden?'???':name(id))+' · '+label(owned?'collected':'unknown'));
     b.append(portrait(id,112,hidden),el('small','codex-number',String(set.ids.indexOf(id)+1).padStart(2,'0')),el('span','codex-mark',owned?'✓':hidden?'?':''));
     grid.append(b);
    });content.append(grid);
   }
   const footer=el('div','codex-footer');const chest=img(ASSET+'chest.webp','codex-chest');
   const status=el('div','codex-reward');status.append(el('b','',label('reward')+' · '+set.count+'/'+set.total));
   const meter=el('div','codex-meter');const fill=el('i');fill.style.width=(set.count/set.total*100)+'%';meter.append(fill);status.append(meter);
   const rewards=el('div','codex-currency');rewards.append(img('assets/ui/crane-v595/coin.png'),el('b','',String(set.coins)),img(ASSET+'nut.webp'),el('b','',String(set.nuts)));status.append(rewards);
   const claim=button('codex-claim',label(set.claimed?'claimed':set.ready?'claim':'locked'),()=>{if(!set.ready)return;error=!P.garageAction('crane-collection-claim',set.id,0);render();});
   claim.disabled=!set.ready;claim.dataset.claimed=String(set.claimed);footer.append(chest,status,claim);if(error)footer.append(el('small','codex-error',label('error')));
   const frame=el('div','codex-frame');frame.append(header,tabs,filters,content,footer);d.replaceChildren(frame);if(content.dataset.scroll==='true')content.scrollTop=mascotScroll;
  }
  d.addEventListener('close',()=>{selected=null;error=false;onClose?.();});
  return {open(){if(!d.open){d.showModal();render();d.querySelector('.codex-x').focus({preventScroll:true});}},close(){if(d.open)d.close();},isOpen:()=>d.open,refresh:render};
 }
 root.ZZCraneCodex={create,label};
})(window);
