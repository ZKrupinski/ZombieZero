/* ZOMBIE ZERO — lifetime enemy discovery and defeat records.
   No save schema change; no per-hit storage, no live combat rendering. */
'use strict';
(function(root){
 const KEY='zz-enemy-codex-v1',MAX=Number.MAX_SAFE_INTEGER;
 const MODES=['campaign','mini','fortress','endless'];
 const rows=[["green-zombie",["그린 좀비","Green zombie","グリーンゾンビ"],0],["red-barrel",["빨간 드럼통 좀비","Red barrel zombie","赤ドラム缶ゾンビ"],1],["black-barrel",["검은 드럼통 좀비","Black barrel zombie","黒ドラム缶ゾンビ"],2],["red-brain-cube",["빨간 브레인 큐브","Red brain cube","赤ブレインキューブ"],3],["cardboard-box",["포장 상자 좀비","Cardboard zombie","段ボールゾンビ"],4],["wooden-crate",["나무 상자 좀비","Wooden crate zombie","木箱ゾンビ"],5],["black-brain-cube",["검은 브레인 큐브","Black brain cube","黒ブレインキューブ"],6],["yellow-brain-cube",["노란 브레인 큐브","Yellow brain cube","黄ブレインキューブ"],7],["black-bag",["검은 쓰레기봉투 좀비","Black trash bag","黒ゴミ袋ゾンビ"],null,"assets/ip/v2/elites/trash-bag-v145.png",168],["white-bag",["50L 쓰레기봉투 좀비","White trash bag","白ゴミ袋ゾンビ"],null,"assets/ip/v2/elites/volume-bag-v145.png",168],["small-bottle",["작은 생수병 좀비","Small water bottle","小型ペットボトルゾンビ"],null,"assets/ip/v2/elites/water-bottle-v145.png",168],["E01",["토스터 좀비","Toaster zombie","トースターゾンビ"]],["E02",["운동화 좀비","Sneaker zombie","スニーカーゾンビ"]],["E03",["건전지 좀비","Battery zombie","電池ゾンビ"]],["E04",["우산 좀비","Umbrella zombie","傘ゾンビ"]],["E05",["라디오 좀비","Radio zombie","ラジオゾンビ"]],["E06",["청소기 좀비","Vacuum zombie","掃除機ゾンビ"]],["E07",["우유팩 좀비","Milk carton zombie","牛乳パックゾンビ"]],["E08",["통조림 좀비","Tin can zombie","缶詰ゾンビ"]],["E09",["선풍기 좀비","Broken fan zombie","扇風機ゾンビ"]],["E10",["페인트통 좀비","Paint bucket zombie","ペンキ缶ゾンビ"]],["E11",["휴지 상자 좀비","Tissue box zombie","ティッシュ箱ゾンビ"]],["E12",["바나나 껍질 좀비","Banana peel zombie","バナナの皮ゾンビ"]],["E13",["타이어 좀비","Tire zombie","タイヤゾンビ"]],["E14",["종이봉투 좀비","Paper bag zombie","紙袋ゾンビ"]],["E15",["시계 좀비","Broken clock zombie","時計ゾンビ"]],["E16",["음료컵 좀비","Soda cup zombie","ドリンクカップゾンビ"]],["E17",["호스 좀비","Leaky hose zombie","ホースゾンビ"]],["E18",["게임패드 좀비","Gamepad zombie","ゲームパッドゾンビ"]],["big-zombie",["빅 좀비","Big zombie","ビッグゾンビ"],8],["garbage-zombie",["쓰레기통 좀비","Garbage can zombie","ゴミ箱ゾンビ"],9],["water-jug",["대형 생수통 좀비","Water jug zombie","大型ウォータータンクゾンビ"],null,"assets/ip/v2/bosses/water_jug-v146.png",256],["large-trash",["거대 쓰레기봉투 좀비","Giant trash bag","巨大ゴミ袋ゾンビ"],null,"assets/ip/v2/bosses/large_trash-v146.png",256],["B01",["냉장고 왕","Fridge King","冷蔵庫キング"]],["B02",["브라운관 대왕","CRT Overlord","ブラウン管大王"]],["B03",["자판기 괴수","Vending Beast","自販機怪獣"]],["B04",["고철 분쇄기","Scrap Crusher","スクラップクラッシャー"]],["B05",["세탁기 보스","Washing Machine","洗濯機ボス"]],["B06",["덤프트럭 보스","Dump Truck","ダンプカーボス"]],["B07",["껌볼 왕","Gumball King","ガムボールキング"]],["B08",["고물 피아노","Piano Wreck","壊れたピアノ"]],["B09",["도로 청소차","Street Sweeper","ロードスイーパー"]],["B10",["뽑기기계 보스","Claw Machine","クレーンゲームボス"]],["B11",["여행가방 거인","Suitcase Titan","スーツケース巨人"]],["B12",["에어컨 보스","Wrecked Air Conditioner","エアコンボス"]]];
 const catalog=Object.freeze(rows.map(([id,labels,classic,src,cell])=>Object.freeze({id,labels:Object.freeze(labels),classic,src,cell})));
 const byId=new Map(catalog.map((entry,i)=>[entry.id,i]));
 const forms=catalog.slice(0,8).map(e=>e.id);
 const elites=['black-bag','white-bag','small-bottle'];
 const bosses=['big-zombie','garbage-zombie','water-jug','large-trash'];
 const seen=new WeakSet();
 const add=(a,b)=>Math.min(MAX,a+b);
 const firstValid=f=>f&&MODES.includes(f.mode)&&Number.isSafeInteger(f.stage)&&f.stage>=1&&
  Number.isSafeInteger(f.at)&&f.at>=0;
 function read(){
  try{
   const raw=root.localStorage?.getItem(KEY);
   if(raw==null)return {ok:true,rows:Object.create(null)};
   const parsed=JSON.parse(raw);
   if(parsed?.version!==1||!parsed.entries||typeof parsed.entries!=='object'||Array.isArray(parsed.entries))return {ok:false,rows:Object.create(null)};
   const data=Object.create(null);
   for(const {id} of catalog){
    const v=parsed.entries[id];
    if(v&&Number.isSafeInteger(v.count)&&v.count>0&&firstValid(v.first))
     data[id]={count:v.count,first:{mode:v.first.mode,stage:v.first.stage,at:v.first.at}};
   }
   return {ok:true,rows:data};
  }catch{return {ok:false,rows:Object.create(null)}}
 }
 let saved=read().rows,pending=Object.create(null),pendingCount=0,timer=0,idle=0;
 function typeOf(z){
  if(!z||typeof z!=='object')return null;
  // Runtime IDs take precedence over the underlying fallback elite/boss
  // index, which otherwise describes a different illustrated enemy.
  if(typeof z.newEnemyId==='string'&&byId.has(z.newEnemyId)&&
    (z.boss?/^B\d\d$/.test(z.newEnemyId):/^E\d\d$/.test(z.newEnemyId)))return z.newEnemyId;
  if(z.boss)return Number.isInteger(z.bossForm)?bosses[z.bossForm]||null:null;
  if(Number.isInteger(z.eliteKind))return elites[z.eliteKind]||null;
  return Number.isInteger(z.form)?forms[z.form]||null:null;
 }
 function stageFor(mode,wave){
  if(!Number.isSafeInteger(wave))return 0;
  const stage=mode==='endless'?wave-50:wave;
  return stage>=1?stage:0;
 }
 function merged(base,delta){
  const out=Object.create(null);
  for(const {id} of catalog){
   const old=base[id],fresh=delta[id];
   if(old||fresh)out[id]=old&&fresh?{count:add(old.count,fresh.count),first:old.first.at<=fresh.first.at?old.first:fresh.first}:old||fresh;
  }
  return out;
 }
 function schedule(){
  if(timer||idle||typeof root.setTimeout!=='function')return;
  // Batched writes are not on the damage/animation call stack. Keep the
  // previous frame budget even when a barrel/rocket removes 144 zombies.
  timer=root.setTimeout(()=>{timer=0;if(typeof root.requestIdleCallback==='function')idle=root.requestIdleCallback(()=>{idle=0;flush()},{timeout:1200});else flush()},1200);
 }
 function flush(){
  if(timer){root.clearTimeout?.(timer);timer=0}if(idle){root.cancelIdleCallback?.(idle);idle=0}
  if(!pendingCount)return true;
  const current=read();if(!current.ok)return false;
  const next=merged(current.rows,pending);
  try{
   if(!root.localStorage)return false;
   root.localStorage.setItem(KEY,JSON.stringify({version:1,entries:next}));
   saved=next;pending=Object.create(null);pendingCount=0;return true;
  }catch{return false}
 }
 function recordDefeat(z,runMode,mode,wave){
  if(mode!=='playing'||!MODES.includes(runMode)||!z||!Number.isFinite(z.hp)||z.hp>0||seen.has(z))return false;
  const id=typeOf(z),stage=stageFor(runMode,wave);
  if(!id||!stage)return false;
  seen.add(z);
  const entry=pending[id];
  if(entry)entry.count=add(entry.count,1);
  else pending[id]={count:1,first:saved[id]?.first||{mode:runMode,stage,at:Date.now()}};
  pendingCount++;schedule();return true;
 }
 function snapshot(){
  const current=read();if(current.ok)saved=current.rows;
  // Return a detached view; UI cannot mutate stored data.
  return JSON.parse(JSON.stringify(merged(saved,pending)));
 }
 function reset(){
  if(timer)root.clearTimeout?.(timer);if(idle)root.cancelIdleCallback?.(idle);timer=idle=0;pending=Object.create(null);pendingCount=0;saved=Object.create(null);
  try{root.localStorage?.removeItem(KEY);return true}catch{return false}
 }
 root.addEventListener?.('pagehide',flush);
 root.addEventListener?.('storage',event=>{
  if(event.key!==KEY)return;
  // Respect explicit game-data reset in another tab without restoring
  // pending old-session records on its subsequent pagehide.
  if(event.newValue===null){if(timer)root.clearTimeout?.(timer);timer=0;pending=Object.create(null);pendingCount=0}
  saved=read().rows;
 });
 root.document?.addEventListener?.('visibilitychange',()=>{if(root.document.visibilityState==='hidden')flush()});

// Reuse original reference atlas for its ten approved zombie cards. Only the
// current discovered supplemental page requests real idle-frame assets, one
// at a time. Keep at most eight 96px tiles; never retain animation atlases.
const TILE=96,tiles=new Map();let artVersion=0,artQueue=Promise.resolve();
const local=(lang,ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en;
function number(n,lang){return n.toLocaleString(lang==='ja'?'ja-JP':lang==='ko'?'ko-KR':'en-US')}
function genericArt(doc,index=0){
 const art=doc.createElement('span');art.className='canon-art zz-codex-reference';
 const atlas=root.ZZObjectCast?.galleryAtlas||root.ZZObjectCast?.atlas;
 if(atlas?.src)art.style.backgroundImage='url("'+atlas.src+'")';
 art.style.backgroundPosition=(index%4*100/3)+'% '+(Math.floor(index/4)*100/3)+'%';
 art.setAttribute('aria-hidden','true');return art;
}
function buildCard(doc,spec,data,lang){
 const card=doc.createElement('article');card.className='canon-card zz-codex-card';
 const visual=doc.createElement('div');visual.className='zz-codex-visual';
 const label=doc.createElement('strong'),count=doc.createElement('b'),first=doc.createElement('small');
 if(!data){
  card.classList.add('zz-codex-locked');card.dataset.locked='true';
  const shade=genericArt(doc);shade.classList.add('zz-codex-silhouette');
  const unknown=doc.createElement('span');unknown.className='zz-codex-unknown';unknown.textContent='?';unknown.setAttribute('aria-hidden','true');
  visual.append(shade,unknown);
  label.textContent=local(lang,'미발견','Undiscovered','未発見');
  first.textContent=local(lang,'첫 처치 시 해금','Defeat to discover','初撃破で解放');
  card.append(visual,label,first);return card;
 }
 card.dataset.codexId=spec.id;
 label.textContent=spec.labels[lang==='ko'?0:lang==='ja'?2:1];
 if(Number.isInteger(spec.classic))visual.append(genericArt(doc,spec.classic));
 else{
  const placeholder=genericArt(doc);placeholder.classList.add('zz-codex-silhouette');
  const canvas=doc.createElement('canvas');canvas.width=canvas.height=TILE;canvas.className='zz-codex-portrait';canvas.dataset.portraitId=spec.id;canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
  visual.append(placeholder,canvas);
 }
 count.className='zz-codex-count';
 count.textContent=number(data.count,lang);
 count.style.setProperty('--codex-count-size',Math.max(13,26-1.6*Math.max(0,count.textContent.length-7))+'px');
 count.setAttribute('aria-label',local(lang,'누적 처치 ','Total defeats ','累計撃破 ')+count.textContent);
 const modeName={campaign:'CAMPAIGN',mini:'SWARM',fortress:'DEFENSE',endless:'ENDLESS'}[data.first.mode];
 first.className='zz-codex-first';
 first.textContent=local(lang,'첫 처치','First defeat','初撃破')+' · '+modeName+' '+String(data.first.stage).padStart(2,'0');
 first.title=first.textContent;
 card.append(visual,label,count,first);return card;
}
function buildPages(doc,lang){
 const data=snapshot(),discovered=Object.keys(data).length,pages=[];
 for(let i=0;i<catalog.length;i+=4){
  const page=doc.createElement('div');page.className='zz-help-canon zz-codex-page';page.dataset.discovered=String(discovered);
  page.setAttribute('aria-label',local(lang,'좀비 도감','Zombie codex','ゾンビ図鑑')+' '+(i/4+1)+' / '+Math.ceil(catalog.length/4));
  for(const spec of catalog.slice(i,i+4))page.append(buildCard(doc,spec,data[spec.id],lang));
  pages.push(page);
 }
 return {pages,discovered,total:catalog.length};
}
function invalidateArt(){artVersion++}
function activePage(page){return !!page?.isConnected&&page.closest?.('dialog')?.open}
function portraitSpec(id){
 const spec=catalog[byId.get(id)];if(!spec)return null;
 if(spec.src)return {src:spec.src,cell:spec.cell,legacy:true};
 const renewal=root.ZZNewEnemySprites?.catalog?.[id];
 return renewal?.files?.main&&Number.isInteger(renewal.cell)?{src:renewal.files.main,cell:renewal.cell,legacy:false}:null;
}
function paint(canvas,tile){
 canvas.getContext('2d')?.drawImage(tile,0,0);
 canvas.hidden=false;const placeholder=canvas.previousElementSibling;if(placeholder)placeholder.hidden=true;
}
function renderPage(page){
 const sequence=++artVersion;
 if(!activePage(page))return;
 const jobs=[...page.querySelectorAll('[data-portrait-id]')];
 artQueue=artQueue.catch(()=>{}).then(async()=>{
  for(const canvas of jobs){
   if(sequence!==artVersion||!activePage(page))break;
   const id=canvas.dataset.portraitId,old=tiles.get(id);
   if(old){tiles.delete(id);tiles.set(id,old);paint(canvas,old);continue}
   const spec=portraitSpec(id);if(!spec||typeof root.Image!=='function')continue;
   const img=new root.Image();img.decoding='async';let timeout=0;
   try{
    const decode=spec.legacy&&root.ZZLegacyIllustrative?.decode?root.ZZLegacyIllustrative.decode(img,spec.src):(()=>{img.src=spec.src;return img.decode()})();
    await Promise.race([decode,new Promise((_,reject)=>{timeout=root.setTimeout(()=>reject(Error('Codex portrait timeout')),4500)})]);
    if(sequence!==artVersion||!activePage(page)||img.naturalWidth!==spec.cell*8||img.naturalHeight<spec.cell)continue;
    const tile=page.ownerDocument.createElement('canvas');tile.width=tile.height=TILE;
    const ctx=tile.getContext('2d');if(!ctx)continue;
    ctx.drawImage(img,0,0,spec.cell,spec.cell,0,0,TILE,TILE);
    tiles.set(id,tile);while(tiles.size>8)tiles.delete(tiles.keys().next().value);paint(canvas,tile);
   }catch{/* silhouette remains if a portrait is temporarily unavailable */}
   finally{root.clearTimeout?.(timeout);img.src=''}
  }
 });
}
 root.ZZEnemyCodex=Object.freeze({KEY,catalog,typeOf,recordDefeat,snapshot,flush,reset,buildPages,renderPage,invalidateArt});
})(typeof window==='undefined'?globalThis:window);
