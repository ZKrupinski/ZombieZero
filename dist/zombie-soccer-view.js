(() => {
'use strict';
const S=window.ZZSoccer,$=id=>document.getElementById(id),c=$('field'),g=c.getContext('2d');
const {W,H,DT,CX,CY,Y1,BALL_R,MATCH_SECONDS}=S;
const RESULT_SECONDS=4,GOAL_STRIKE=window.ZZSoccerAudio?.GOAL_CONTACT_SECONDS??.095,GOAL_VISUAL=.73,GOAL_LABEL_SECONDS=1.8;
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
const reducedTransparency=window.matchMedia?.('(prefers-reduced-transparency: reduce)');
const cameraWorld=c.parentElement,controlBoard=c.closest('.board'),goalScreen=document.querySelector('.soc-goal-flash');
let cameraActive=false,flashRendered=false,lastScreenFlashAt=-Infinity,flashHit=null,lastFlashCandidate=null;
// Same presentation resolution as the default campaign; retain the neutral
// soccer sim coordinates and exact hit/goal positions without rescaling physics.
g.setTransform(c.width/W,0,0,c.height/H,0,0);
const params=new URLSearchParams(location.search),requested=params.get('lang');
const embedded=params.get('embedded')==='1'&&window.parent!==window;
const host=action=>{
 if(!embedded)return null;
 try{return window.parent.ZZSoccerHost?.(window,action)??null;}catch{return null;}
};
const fallback=[
 {id:'ace',name:'ACE',speed:480,reach:82,power:1,duration:1},
 {id:'ruby',name:'RUBY',speed:720,reach:46,power:1,duration:1.35},
 {id:'liam',name:'RIA',speed:375,reach:49,power:2.2,duration:1}
];
const heroArt={
 ace:[0],ruby:[1],liam:[2],mechanic:['wrench-idle-v264.webp','wrench-swing-v306.webp'],
 scarlet:['scarlet-idle-v278.webp','scarlet-attack-v280.webp'],
 luna:['luna-idle-v502.webp','luna-attack.webp'],bunny:['bunny-idle-v506.webp','bunny-attack-v506.webp'],
 zero:['zero-idle-v509.webp','zero-attack-v509.webp'],riot:['riot-idle-v511.webp','riot-attack-v511.webp'],
 yuki:['yuki-idle-v513.webp','yuki-attack-v513.webp'],peach:['peach-idle-v516.webp','peach-attack-v516.webp']
};
for(const id of window.ZZHeroExpansion?.ids??[])heroArt[id]=['hero-expansion-v759/'+id+'-poses.webp'];
let linked=null;
try{if(params.get('from')==='main')linked=JSON.parse(sessionStorage.getItem('zz-soccer-v654')||'null');}catch{}
const cast=Array.isArray(linked?.roster)?linked.roster.filter(h=>h&&Object.hasOwn(heroArt,h.id)):fallback;
const chosen=cast.find(h=>h.id===linked?.character)||fallback[0];
const rivals=cast.filter(h=>h.id!==chosen.id);
const matchRivals=rivals.length?rivals:fallback.filter(h=>h.id!==chosen.id);

const supported=['ko','ja','en'],langKey='zz-language-v1';
const langBase=x=>String(x||'').toLowerCase().split(/[-_]/)[0];
const deviceLang=()=>[...(navigator.languages||[]),navigator.language].map(langBase).find(l=>supported.includes(l))||'en';
let langChoice='auto';try{const saved=localStorage.getItem(langKey);if(supported.includes(saved))langChoice=saved;}catch{}
let lang=supported.includes(langBase(requested))?langBase(requested):langChoice==='auto'?deviceLang():langChoice;
const teamWords={
 artLoading:['Preparing match…','試合を準備中…'],loadHeading:['Preparing match','試合の準備中'],loadDetail:['Getting the players and pitch ready.','選手とピッチを準備しています。'],loadFailedHeading:['Match not ready','試合を開始できません'],artFailed:['Could not load the match artwork.','試合の画像を読み込めませんでした。'],retry:['Try again','再試行'],settings:['Settings','設定'],options:['Game options','ゲーム設定'],close:['Close options','設定を閉じる'],mainMenu:['Main Menu','メインメニュー'],language:['Language','言語'],device:['Device language','端末の言語'],attack:['ATTACK','攻撃'],defend:['DEFEND','守備'], remaining:['Time remaining','残り時間'], title:['Zombie Soccer','ゾンビサッカー'],home:['YOU','自分'],ready:['Kick off','キックオフ'],resume:['Resume','再開'],rematch:['Next match','次の試合'],firstWin:['1 WIN','1勝'],streak:['{0} WIN STREAK!','{0}連勝！'],pause:['Pause','一時停止'],paused:['Paused','一時停止'],win:['Victory','勝利'],lose:['Defeat','敗北'],draw:['Draw','引き分け'],
 sndOn:['Sound on','音あり'],sndOff:['Sound off','消音'],save:['Save','セーブ'],overtime:['Golden goal','ゴールデンゴール'],whistle:['Kickoff','キックオフ']
};
const tr=(k,ko)=>(lang==='en'?teamWords[k]?.[0]:lang==='ja'?teamWords[k]?.[1]:null)||ko;
document.documentElement.lang=['ko','en','ja'].includes(lang)?lang:'ko';
document.title=tr('title','좀비축구')+' | ZOMBIE ZERO';
$('sound').textContent=tr('sndOn','소리 켬');

const superArt={
 fire:['#ff642d','#ffd461','#fff7d3','불꽃 캐논','FIRE CANNON','炎のキャノン'],
 pierce:['#45bcff','#90ffff','#ebffff','번개 관통슛','LIGHTNING DRIVE','稲妻ドライブ'],
 power:['#dcaf36','#fff185','#fffbea','파워볼','POWER BALL','パワーボール'],
 dual:['#3686c8','#9fe9ff','#f2ffff','더블볼','DOUBLE BALL','ダブルボール'],
 triple:['#8661cf','#d9b2ff','#f7e8ff','트리플볼','TRIPLE BALL','トリプルボール']
};
const colors=['#70d5ff','#ff7777'],fills=['#2588ac','#bc5660'];
const art=src=>window.ZZLegacyIllustrative?window.ZZLegacyIllustrative.tracked(new Image(),src):Object.assign(new Image(),{src});
let pitch=$('pitch-art');
const ballArt=art('./soccer-ball.webp?v=653');
const goals=['home','away'].map(end=>art('./soccer-goal-'+end+'.webp?v=653')),netImpulse=[null,null],goalLabels=[null,null];
let resultHold=0,goldenBallId=null,lastGoalBuzz=-Infinity;
const scoredBalls=[],retiredBalls=[],RETIRE_SECONDS=.55;
let roster=null,whiteBag=null;
// A compact, independent copy of the same campaign frames keeps both sides
// visible if a full-resolution sheet or its geometry is delayed or unavailable.
const clubStandby=null,CLUB_THUMB=80;
const regularClubs=new Map();
function clubImage(kind){
 const spec=S.clubFor(kind);
 if(spec?.newId)return null;
 if(!spec?.asset)return kind===1?(whiteBag??=art('./soccer-white-bag-v660.webp')):(roster??=art('./soccer-roster.webp?v=659'));
 if(!regularClubs.has(kind)){
  regularClubs.set(kind,art('assets/ip/v2/'+spec.asset+'.png'));
 }
 return regularClubs.get(kind);
}
// Original campaign boss sheets. Foot baselines are measured per clip.
const bossSheets=new Map();
function bossImages(form){
 if(form>=4)return [];
 if(!bossSheets.has(form)){
  const stem=['big_zombie_hd','trash_can_hd','bosses/water_jug','bosses/large_trash'][form];
  const path='assets/ip/v2/'+stem;
  bossSheets.set(form,form<2?[art(path+'.png')]:[art(path+'-v146.png'),art(path+'-right-v147.webp')]);
 }
 return bossSheets.get(form);
}
const impactHD=art('assets/fx/impact-bursts-v457-approved.png');
let impactSmall=null,matchImpact=null;
const impactFX=[],itemBirths=window.ZZItemDropFX?.createBirths();
const campaignRatio=W/450;
// Width, opaque height and wheel baseline read from each shipped bitmap cell.
const keeperPose={
 ace:[[[139,163,184],[139,159,184],[139,163,184],[139,164,184],[139,162,184],[139,161,184],[138,164,184],[138,163,184]],[[144,171,184],[145,171,184],[144,171,184],[144,172,184],[144,170,183],[149,170,184],[144,170,184],[144,170,184]]],
 ruby:[[[130,151,184],[130,147,184],[130,147,184],[130,152,184],[130,151,184],[130,150,184],[130,148,184],[130,150,184]],[[144,167,184],[143,167,184],[143,167,184],[146,167,184],[147,170,184],[144,172,184],[144,169,184],[144,169,184]]],
 liam:[[[146,172,184],[146,172,184],[146,172,184],[146,172,184],[146,172,184],[146,171,184],[146,172,184],[146,171,184]],[[140,165,184],[141,165,184],[140,166,184],[141,165,184],[140,164,183],[141,164,183],[141,161,184],[140,165,184]]],
 mechanic:[[[146,171,189],[146,170,186],[146,169,184],[145,168,188],[146,164,191],[146,168,188],[145,168,185],[145,168,186]],[[145,167,189],[146,169,189],[145,169,188],[145,171,187],[146,170,189],[145,168,189],[145,167,189],[144,167,189]]],
 scarlet:[[[156,171,182],[157,172,182],[156,171,182],[157,172,182],[156,171,182],[157,172,182],[156,171,182],[157,172,182]],[[158,171,182],[160,173,182],[159,174,183],[160,175,182],[171,174,182],[163,173,182],[160,173,182],[158,172,182]]],
 luna:[[[155,173,183],[156,171,183],[157,172,183],[160,172,182],[156,176,183],[156,174,183],[155,173,184],[155,170,183]],[[152,176,184],[153,173,184],[156,171,184],[162,170,184],[162,177,184],[148,175,184],[154,173,184],[153,178,184]]],
 bunny:[[[123,160,185],[124,160,184],[129,162,184],[130,162,184],[127,161,184],[126,159,184],[122,158,184],[122,159,185]],[[138,167,184],[136,167,184],[125,167,185],[131,166,184],[129,167,184],[127,167,184],[126,167,184],[129,167,184]]],
 zero:[[[158,151,183],[160,154,184],[161,157,184],[159,152,183],[160,151,184],[160,152,184],[160,151,184],[159,151,184]],[[150,152,184],[138,161,184],[138,168,183],[156,151,184],[165,148,184],[145,150,184],[154,152,184],[154,152,184]]],
 riot:[[[142,171,184],[141,173,184],[140,176,184],[141,176,184],[141,174,184],[142,170,184],[143,166,184],[143,164,184]],[[134,160,184],[134,160,184],[133,160,184],[141,170,184],[140,166,184],[146,163,184],[150,161,184],[134,161,184]]],
 yuki:[[[145,172,184],[146,169,184],[158,158,184],[147,168,184],[148,168,184],[148,166,184],[146,172,184],[146,172,184]],[[138,163,184],[142,166,184],[147,166,184],[152,166,184],[142,164,184],[143,161,184],[146,160,184],[142,163,184]]],
 peach:[[[122,171,184],[121,174,184],[121,173,184],[122,171,184],[122,171,184],[120,169,184],[121,171,184],[122,174,184]],[[121,166,184],[121,166,184],[121,167,184],[120,168,184],[128,166,185],[132,163,183],[124,164,184],[120,164,184]]],
};
// The HD atlas has twice the source density but keeps the same logical size and foot anchor.
const Z_TILE=192,Z_FOOT=158,zombieBody=[120,116,120],campaignZombie=[46,47,47];
let nativeY=1,renderScale=c.width/W;
function fitRenderSurface(){
 const {width,height}=controlBoard.getBoundingClientRect();
 if(width<=0||height<=0)return;
 nativeY=Math.max(.50,Math.min(1.65,(width/W)/(height/H)));
 const dpr=Math.max(1,window.devicePixelRatio||1);
 // Keep high DPI on typical phones and foldables, with a hard surface budget
 // on very large displays. Only the moving layer uses a canvas per frame.
 const density=Math.min(dpr,3,2304/Math.max(width,height),Math.sqrt(2250000/(width*height)));
 const rw=Math.max(1,Math.floor(width*density)),rh=Math.max(1,Math.floor(height*density));
 if(c.width!==rw)c.width=rw;
 if(c.height!==rh)c.height=rh;
 restoreRenderTransform();
}
// Canvas state may be reset by Android's GPU/context recovery without a
// resize. Always restore the absolute logical-to-backing-store transform.
function restoreRenderTransform(){
 if(g.isContextLost?.())return false;
 renderScale=c.width/W;
 g.setTransform(renderScale,0,0,c.height/H,0,0);
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
 return true;
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(fitRenderSurface).observe(c);

const keys=new Set(),sparks=[],paths=new Map(),pulses=[],soundAt=new Map();
let match=[chosen,matchRivals[0]],state=S.make(492324,MATCH_SECONDS,match),playing=false,paused=false,inputX=null,ptr=null,lastPointerX=0,seen=0,previous=0,acc=0;
let nextMatchAt=0,lastRival=null,prepared=null,lastClubs=[],wantsMatch=false,hasMatch=false;
// A run is the current Soccer entry, not other visits on this device.
let winStreak=0;
const finishedMatches=new WeakSet();
function recordMatchResult(result){
 if(finishedMatches.has(result))return;
 finishedMatches.add(result);
 const [player,rival]=result.score;
 winStreak=player>rival?Math.min(Number.MAX_SAFE_INTEGER,winStreak+1):0;
}
function prepareNextClubs(){
 const seed=(Math.random()*4294967295)>>>0||1,stage=winStreak+1,api=window.ZZNewEnemySprites;
 const elites=api?.eligibleElites(stage,'soccer')??[],bosses=api?.eligibleBosses(stage,'soccer')??[];
 const pair=elites.length?S.pickClubs(seed,lastClubs,elites,stage>=2&&stage<=19):S.pickClubs(seed,lastClubs);
 const bossPair=S.pickBosses(seed,bosses,stage>=4&&stage<=15,pair);
 return {seed,pair,bossPair,stage,newIds:[...pair.map(k=>S.clubFor(k)?.newId),...bossPair.map(S.bossId)].filter(Boolean)};
}
let muted=linked?.sound===false,ac=null;
let soccerMusic=null,musicEnabled=true;
try{const preference=localStorage.getItem('zz-soccer-bgm');musicEnabled=preference===null?(embedded?window.parent.document.getElementById('bgm')?.getAttribute('aria-pressed')!=='false':true):preference!=='off';}catch{}
function syncSoccerMusic(){
 if(!ac||!window.ZZSoccerMusic)return;
 try{
  const active=playing&&!paused&&!muted&&musicEnabled&&!document.hidden&&!options.open;
  if(active&&!soccerMusic)soccerMusic=window.ZZSoccerMusic.create(ac);
  soccerMusic?.sync(active);
 }catch{}
}
function updateSoccerMusicButton(){const button=$('soc-bgm');if(button){button.textContent=musicEnabled?'BGM ON':'BGM OFF';button.setAttribute('aria-pressed',String(musicEnabled));}}
$('sound').textContent=muted?tr('sndOff','소리 끔'):tr('sndOn','소리 켬');
$('sound').setAttribute('aria-pressed',String(!muted));
const sheets=new Map(),keeperVictoryAge=[Infinity,Infinity];
function keeperSheets(id){
 const spec=heroArt[id]||heroArt.ace;
 if(!sheets.has(id)){
  if(window.ZZHeroExpansion?.get(id)){const im=art('assets/ip/'+spec[0]);sheets.set(id,[im,im,2,art(window.ZZHeroExpansion.path(id)+'-motions.webp')]);}
  else if(typeof spec[0]==='number'){
   // A single lossless sheet holds this keeper’s original frames, idle above swing.
   const im=art('assets/ip/soccer-keeper-'+(heroArt[id]?id:'ace')+'-v689.webp');
   sheets.set(id,[im,im,0]);
  }else sheets.set(id,[...spec.map(f=>art('assets/ip/'+f)),-1]);
 }
 return sheets.get(id);
}

let sfxBank=null,sfxMaster=null,sfxVoices=0,matchBank=null,matchSoundReady=null;
const matchVoices=new Set();
const root=document.documentElement,mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||'')||(!matchMedia('(pointer:fine)').matches&&(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0));
if(mobile)root.classList.add('soc-mobile');
let fullPending=false,lastAutoFullscreenAt=-Infinity;
const full=()=>host('fullscreen-state')??(document.fullscreenElement||document.webkitFullscreenElement);
const appFull=()=>matchMedia('(display-mode: fullscreen)').matches&&!full();
function fitFull(){
 root.style.setProperty('--soc-vh',Math.round(window.visualViewport?.height||window.innerHeight)+'px');fitRenderSurface();
 const on=!!full()||appFull(),button=$('fullscreen'),label=on?(lang==='ja'?'全画面を終了':lang==='en'?'Exit fullscreen':'전체화면 닫기'):(lang==='ja'?'全画面':lang==='en'?'Fullscreen':'전체화면');
 button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',label);button.title=label;button.textContent='⛶  '+label;
}
async function screen(explicit=false){
 if(fullPending||appFull()||document.hidden||(!explicit&&(!mobile||full())))return false;
 if(!explicit){
  if(navigator.userActivation&&!navigator.userActivation.isActive)return false;
  const now=Date.now();
  if(now-lastAutoFullscreenAt<250)return false;
  lastAutoFullscreenAt=now;
 }
 if(embedded){
  fullPending=true;
  try{return await (explicit?host('fullscreen-toggle'):host('fullscreen-ensure'))===true;}finally{fullPending=false;fitFull()}
 }
 const leave=!!full(),fn=leave?(document.exitFullscreen||document.webkitExitFullscreen):(root.requestFullscreen||root.webkitRequestFullscreen);
 if(typeof fn!=='function'){fitFull();return false}
 fullPending=true;
 try{await fn.call(leave?document:root,...(leave?[]:[{navigationUI:'hide'}]));return true}
 catch{return false}finally{fullPending=false;fitFull()}
}
function restoreMobileFullscreen(e){
 if(!mobile||e.isTrusted!==true||e.target?.closest?.('#fullscreen'))return;
 if(e.type==='keydown'&&(e.repeat||e.key==='Escape'||e.ctrlKey||e.metaKey||e.altKey))return;
 if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
 if(e.type.startsWith('pointer')&&e.isPrimary===false)return;
 void screen();
}
for(const type of ['pointerdown','pointerup','touchend','click','keydown'])
 document.addEventListener(type,restoreMobileFullscreen,{capture:true,passive:true});
$('fullscreen').onclick=()=>{void screen(true)};
const fullChanged=()=>{if(!full())lastAutoFullscreenAt=-Infinity;fitFull();};
document.addEventListener('fullscreenchange',fullChanged);
document.addEventListener('webkitfullscreenchange',fullChanged);
window.addEventListener('zz-soccer-fullscreen',fullChanged);window.addEventListener('resize',fitFull);window.visualViewport?.addEventListener('resize',fitFull);fitFull();
function initSound(){
 if(muted)return;
 try{
  if(!ac){ac=host('audio-context')||new (window.AudioContext||window.webkitAudioContext)();
   sfxMaster=ac.createGain();sfxMaster.gain.value=.39;sfxMaster.connect(ac.destination);
   matchBank=window.ZZSoccerAudio?.build(ac);
   const crowd=window.ZZSoccerAudio?.loadCelebrations(ac,matchBank);
   const effects=window.ZZAudioFXBank?.render(ac).then(bank=>{sfxBank=bank}).catch(()=>{});
   matchSoundReady=Promise.all([crowd,effects]);
  }
  if(ac.state==='suspended')void ac.resume().catch(()=>{});
 }catch{}
}
function syncMatchSound(){
 if(sfxMaster)sfxMaster.gain.setTargetAtTime(muted||paused?0:.39,ac.currentTime,.008);
 if(muted||paused)for(const {source} of matchVoices)try{source.stop(ac.currentTime+.024);}catch{}
}
function matchCue(name,seed,x,gain,priority=0){
 const bank=matchBank?.[name];if(!bank)return false;
 if(priority>=3){
  for(const v of matchVoices){
   if(v.priority<3)continue;
   if(v.priority>priority&&ac.currentTime-v.started<.22)return true;
   // Replace the previous score instead of letting long celebrations pile up.
   try{v.level.gain.setTargetAtTime(0,ac.currentTime,.012);v.source.stop(ac.currentTime+.045);}catch{}
   matchVoices.delete(v);
  }
 }
 if(matchVoices.size>=4){
  const old=[...matchVoices].filter(v=>v.priority<priority).sort((a,b)=>a.priority-b.priority)[0];
  if(!old)return false;
  try{old.source.stop();}catch{}
  matchVoices.delete(old);
 }
 const source=ac.createBufferSource(),level=ac.createGain(),voice={source,priority,name,level,started:ac.currentTime};
 source.buffer=bank[seed%bank.length];level.gain.value=gain;
 source.connect(level);
 const pan=source.buffer.numberOfChannels===1&&ac.createStereoPanner?ac.createStereoPanner():null;
 if(pan){pan.pan.value=Math.max(-.53,Math.min(.53,(x-CX)/W));level.connect(pan);pan.connect(sfxMaster);}
 else level.connect(sfxMaster);
 matchVoices.add(voice);source.onended=()=>{matchVoices.delete(voice);source.disconnect();level.disconnect();pan?.disconnect();};source.start();
 return true;
}
function originalCue(name,seed){
 const b=sfxBank?.[name];
 if(!b||sfxVoices>=6)return false;
 const source=ac.createBufferSource();source.buffer=Array.isArray(b)?b[seed%b.length]:b;
 source.connect(sfxMaster);sfxVoices++;source.onended=()=>{sfxVoices--;source.disconnect()};source.start();return true;
}
function cue(type,seed=0,e={}){
 if(muted||!ac||ac.state!=='running')return;
 const quiet=['wall','bump','bodyBump','return','volley','teamPass','tackle','receive'].includes(type);
 const scoring=type==='goal'||type==='own';
 const direct=scoring&&e.team===0&&e.direct===true;
 const gate=scoring?(direct?'score-direct':'score-contact'):type==='return'?'return:'+e.team:type;
 if(ac.currentTime-(soundAt.get(gate)??-10)<(type==='bump'?.18:type==='return'?.14:quiet?.11:.22))return;
 soundAt.set(gate,ac.currentTime);
 const x=e.x??CX;
 if(type==='whistle'&&matchCue('whistle',seed,CX,.62,2))return;
 if(scoring&&matchCue(e.team===0?(direct?'crowdDirect':'crowd'):'away',seed,CX,e.team===0?1.12:1.02,direct?4:3))return;
 if(type==='bump')matchCue('groan',seed,x,.49);
 if(type==='return'||type==='superShot'){
  const voice=window.ZZSoccerAudio?.effortCueForHero(match[e.team]?.id);
  if(voice)matchCue(voice,seed,x,e.team===0?.80:.65,1);
 }
 if(type==='superReady'&&originalCue({fire:'skillFire',pierce:'skillPierce',power:'skillPower',dual:'skillDouble',triple:'skillTriple'}[e.skill],seed))return;
 if(type==='superShot'&&originalCue({fire:'skillFire',pierce:'skillPierce',power:'skillPower'}[e.skill],seed))return;
 if(type==='superBreak'&&originalCue(e.skill==='fire'?'fire':e.skill==='power'?'powerhit':'pierceHit',seed))return;
 const main=({return:'hit',volley:'powerhit',bump:'trashHit',bodyBump:'trashHit',wall:'hit',teamPass:'hit',receive:'hit',intercept:'hit',tackle:'trashHit',shot:'hit'})[type];
 if(main&&originalCue(main,seed))return;
 const patterns={superSupply:[510,680],superReady:[659,880,1047],superShot:[282,140,79],superBreak:[192,95],whistle:[920,1180],half:[680,890],reset:[485,410,295],serve:[290,490],wall:[444],bump:[154,93],bodyBump:[190,101],return:[220,358],teamPass:[311,477],receive:[467],tackle:[96,53],dribble:[230,330],shot:[312,158],intercept:[235,416],goal:[392,523,659,784],own:[587,392,294],tumble:[308,198,117],whiff:[481,202],overtime:[555,800,1000],end:[840,630,450]};
 const f=patterns[type];if(!f)return;
 f.forEach((hz,i)=>{const t=ac.currentTime+.069*i,o=ac.createOscillator(),amp=ac.createGain();o.type=quiet?'triangle':'sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*((type==='mishap'||type==='whiff'||type==='tumble')?.67:.94),t+.077);amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(type==='goal'?.082:quiet?.026:.048,t+.011);amp.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(amp);amp.connect(sfxMaster);o.start(t);o.stop(t+.13);});
}
const options=$('options-dialog'),langSelect=$('soc-language');
function localize(){
 document.documentElement.lang=lang;
 document.title=tr('title','좀비축구')+' | ZOMBIE ZERO';
 const labels={'title':tr('paused','일시정지'),'start':tr('resume','계속하기'),'pause-settings':tr('settings','설정'),'pause-main-menu':tr('mainMenu','메인 메뉴'),'play':tr('rematch','다음 경기'),'options-title':tr('options','게임 옵션'),'language-label':tr('language','언어 변경')};
 for(const [id,text] of Object.entries(labels))$(id).textContent=text;
 $('pause').setAttribute('aria-label',tr('pause','일시정지'));$('options-toggle').setAttribute('aria-label',tr('options','게임 옵션 열기'));
 $('match-time').setAttribute('aria-label',tr('remaining','남은 경기 시간'));
 $('options-close').setAttribute('aria-label',tr('close','옵션 닫기'));
 langSelect.options[0].textContent=tr('device','기기 언어');langSelect.value=langChoice;
 $('sound').textContent=muted?tr('sndOff','소리 끔'):tr('sndOn','소리 켬');$('sound').setAttribute('aria-pressed',String(!muted));
 $('back').href='./?v=666&return=soccer';fitFull();
}
langSelect.onchange=()=>{
 langChoice=langSelect.value;
 lang=langChoice==='auto'?deviceLang():langChoice;
 try{if(langChoice==='auto')localStorage.removeItem(langKey);else localStorage.setItem(langKey,langChoice);}catch{}
 localize();
 if(state.phase==='end'&&!resultHold)menu('end');
};
function menu(mode){
 $('overlay').hidden=mode!=='pause';$('end-card').hidden=mode!=='end';
 if(mode!=='end')return;
 const [player,rival]=state.score,won=player>rival;
 $('headline').textContent=player===rival?tr('draw','무승부'):won?tr('win','승리'):tr('lose','패배');
 $('score-player').textContent=player;$('score-rival').textContent=rival;
 $('result-score').toggleAttribute('data-wide',player>=100||rival>=100);
 $('win-streak').hidden=!won;
 $('win-streak').textContent=won?(winStreak===1?tr('firstWin','1승'):tr('streak','{0}연승!').replace('{0}',winStreak)):'';
}
// Hold a plan for exactly one match. Nothing is painted or simulated until
// all of its original visual resources have decoded, including the scoreboard.
const assetSources=new WeakMap(),decodedAssets=new WeakSet();
const MIN_MATCH_LOADING_MS=2000;let matchLoadingUntil=0;
const pitchIds=['park','junkyard','rooftop','frost','desert','sewer','temple','neon','moon','harbor'];
let pitchDeck=[],lastPitchId=null;
function nextPitch(){
 if(!pitchDeck.length){
  pitchDeck=pitchIds.slice();
  for(let i=pitchDeck.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [pitchDeck[i],pitchDeck[j]]=[pitchDeck[j],pitchDeck[i]];
  }
  if(pitchDeck.at(-1)===lastPitchId)[pitchDeck[0],pitchDeck[pitchDeck.length-1]]=[pitchDeck.at(-1),pitchDeck[0]];
 }
 const id=pitchDeck.pop(),src='./soccer-pitches/'+id+'.webp?v=699-v712-approved-pitches';
 return {id,image:art(src)};
}
function commitPitch(next){
 const im=next.image;
 im.id='pitch-art';im.width=960;im.height=1520;im.alt='';
 im.setAttribute('aria-hidden','true');
 pitch.replaceWith(im);
 pitch=im;lastPitchId=next.id;root.dataset.socPitch=lastPitchId;
}
let assetRetry=0,arcadeReady=null;
function deadline(work,ms){
 let timeout;
 return Promise.race([work,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Soccer asset timed out')),ms)})])
  .finally(()=>clearTimeout(timeout));
}
function waitImage(im){
 let cleanup=()=>{};
 const loaded=new Promise((resolve,reject)=>{
  if(im.complete){sharpImage(im)?resolve():reject(new Error(im.src));return;}
  const onLoad=()=>sharpImage(im)?resolve():reject(new Error(im.src));
  const onError=()=>reject(new Error(im.src));
  cleanup=()=>{im.removeEventListener('load',onLoad);im.removeEventListener('error',onError);};
  im.addEventListener('load',onLoad);im.addEventListener('error',onError);
 });
 return deadline(loaded.then(()=>typeof im.decode==='function'?im.decode():undefined),6500).finally(cleanup);
}
async function matchImage(im,retry=true){
 if(!im||!im.src)throw new Error('Missing soccer artwork');
 if(decodedAssets.has(im)&&sharpImage(im))return im;
 const original=window.ZZLegacyIllustrative?.original(im);
 const src=assetSources.get(im)||original||im.src;assetSources.set(im,src);
 // A just-requested variant can report complete without decoded dimensions.
 // Retry the same approved variant once; original art is only the last
 // fallback after a definitive routed asset failure.
 const attempts=retry?(original?3:2):1;
 for(let i=0;i<attempts;i++){
  try{
   if(i||im.complete&&!sharpImage(im)){
    const fallback=original&&i>0&&i===attempts-1;
    const retrySrc=original&&!fallback?window.ZZLegacyIllustrative.route(original):src;
    const url=new URL(retrySrc,location.href);url.searchParams.set('socRetry','v684-'+Date.now()+'-'+(++assetRetry));im.src=url.href;
   }
   await waitImage(im);if(!sharpImage(im)||original&&!window.ZZLegacyIllustrative.valid(im,original))throw new Error(src);
   decodedAssets.add(im);return im;
  }catch(err){if(i+1>=attempts)throw err;}
 }
}
function matchFont(){
 return arcadeReady??=(async()=>{
  if(!document.fonts)throw new Error('Soccer font unavailable');
  try{
   const faces=await deadline(document.fonts.load(scoreFont,'0123456789:GOAL !'),3800);
   if(!faces.length)throw new Error('Soccer font missing');
  }catch(error){
   if(typeof FontFace!=='function')throw error;
   const source='./assets/fonts/press-start-2p-latin-v657.woff2?socRetry='+Date.now();
   const font=await deadline(new FontFace('Press Start 2P','url("'+source+'")',{weight:'400'}).load(),3800);
   document.fonts.add(font);
  }
 })().catch(err=>{arcadeReady=null;throw err});
}
function loadingUI(){
 const error=prepared?.status==='failed',busy=wantsMatch&&!error;
 const progress=prepared?.progress;
 const percent=progress?.total?Math.floor(100*progress.done/progress.total):null;
 $('soc-load-heading').textContent=error?tr('loadFailedHeading','경기 준비 실패'):tr('loadHeading','경기 준비 중');
 $('soc-load-text').textContent=error?tr('artFailed','경기 리소스를 불러오지 못했어요.'):tr('loadDetail','선수와 경기장을 준비하고 있어요.');
 $('soc-load-meter-wrap').hidden=error;
 for(const id of ['soc-load-meter','soc-rematch-meter']){
  const meter=$(id);
  if(percent===null)meter.toggleAttribute('value',false);else meter.value=percent;
 }
 $('soc-load-percent').textContent=percent===null?'':percent+'%';
 $('soc-rematch-meter').hidden=!(hasMatch&&wantsMatch&&!error);
 $('soc-retry').hidden=!error;
 $('soc-retry').textContent=tr('retry','다시 시도');
 $('soc-loading-back').textContent=tr('mainMenu','메인 메뉴');
 const play=$('play');
 play.disabled=busy;play.toggleAttribute('aria-busy',busy);
 play.textContent=error?tr('retry','다시 시도'):busy?tr('artLoading','경기 준비 중…'):tr('rematch','다음 경기');
 $('soc-rematch-status').hidden=!error;
 $('soc-rematch-status').textContent=error?tr('artFailed','경기 리소스를 불러오지 못했어요.'):'';
}
function prepareMatch(){
 if(!prepared){
  let next=matchRivals.filter(h=>h.id!==lastRival);
  if(!next.length)next=matchRivals;
  prepared=prepareNextClubs();
  prepared.pitch=nextPitch();
  prepared.heroes=[chosen,next[Math.floor(Math.random()*next.length)]];
 }
 const plan=prepared;
 if(plan.status==='loading'||plan.status==='ready')return;
 const attempt=plan.progress={done:0,total:0};
 const track=job=>Promise.resolve(job).then(value=>{
  if(plan.progress===attempt&&plan.status==='loading'){
   attempt.done++;
   if(prepared===plan&&wantsMatch)loadingUI();
  }
  return value;
 });
 plan.status='loading';loadingUI();
 (async()=>{
  const atlas=window.ZZItemIcons;
  const api=window.ZZNewEnemySprites;
  // Only the selected two family/striker assets, never the entire roster.
  // On decode failure replace the entire match plan with legacy art before
  // reveal, not a mixture of temporary sprites or partially loaded silhouettes.
  if(plan.newIds?.length){
   // Reserve a conservative initial work count; when exact selected images
   // are known the meter can only advance, never flash 100% and drop.
   attempt.total=32;loadingUI();
   let ok=false;
   try{ok=await track(api?.request(plan.newIds,'soccer-next'))&&plan.newIds.every(id=>api.ready(id));}catch{}
   if(!ok){
    api?.retain([],'soccer-next');plan.pair=S.pickClubs(plan.seed,lastClubs);
    plan.bossPair=S.pickBosses(plan.seed);plan.newIds=[];
    console.warn('Soccer extended art unavailable; using existing complete match roster');
   }
  }
  const clubs=plan.pair;
  if(clubs.some(k=>{const spec=S.clubFor?.(k)??S.CLUBS[k];return spec.asset&&!window.ZZSpriteGeometry?.[spec.asset]?.walkUnion;}))
   throw new Error('Missing soccer sprite geometry');
  const images=new Set([plan.pitch.image,ballArt,...goals,atlas?.image,...clubs.map(clubImage).filter(Boolean),...(plan.bossPair?.flatMap(bossImages)??plan.bossArt??[]),
     ...plan.heroes.flatMap(h=>{const [a,b,,motions]=keeperSheets(h.id);return motions?[a,b,motions]:[a,b]})]);
  const impacts=matchImage(impactHD,false)
    .catch(()=>matchImage(impactSmall??=art('assets/fx/impact-bursts-mono-v123.png')));
  const useRenewal=window.ZZRenewalBridge?.enabled&&clubs.some(k=>(S.clubFor?.(k)??S.CLUBS[k]).code==='GRN');
  attempt.total=attempt.done+images.size+3+(useRenewal?1:0); // selected bitmaps plus impact/font and optional renewal
  loadingUI();
  const [effects]=await Promise.all([track(impacts),track(matchFont()),...Array.from(images,im=>track(matchImage(im))),...(useRenewal?[track(window.ZZRenewalBridge.requestSoccer())]:[])]);
  if(!atlas?.ready||S.SUPERS.some(skill=>!atlas.keys.includes(skill)))throw new Error('Missing soccer item icons');
  await track(prepareMatchEffects());
  plan.impact=effects;plan.status='ready';loadingUI();
 })().catch(error=>{plan.status='failed';console.warn('Soccer match assets:',error);loadingUI();});
}
// Match-specific derived textures: the soccer ball always uses these 12
// frames. Prepare all seven existing skill combinations once while the
// match art is still covered, instead of rasterizing on the first pickup.
let matchEffectsReady=false;
async function prepareMatchEffects(){
 if(!matchEffectsReady){
  const skin=window.ZZBallSkin;
  if(skin&&sharpImage(ballArt)){
   for(let mask=1;mask<=7;mask++){
    const ramp=skin.rampFor({fire:mask&1,pierce:mask&2,power:mask&4});
    for(let col=0;col<12;col++)skin.frame(ballArt,col*64,0,64,64,ramp);
    await new Promise(r=>setTimeout(r,0));
   }
  }
  if(typeof beginTrailLight==='function')beginTrailLight();
  if(typeof groundStamp==='function'&&typeof superArt!=='undefined')for(const color of ['#0a0d16','#ffe5b4',...Object.values(superArt).map(a=>a[0])])groundStamp(color);
  matchEffectsReady=true;
 }
 // The parent/user gesture owns the AudioContext. Do not force autoplay;
 // a suspended/muted browser keeps the existing silent/fallback behavior.
 if(typeof matchSoundReady!=='undefined'&&matchSoundReady)await deadline(matchSoundReady,9000).catch(()=>{});
}
let matchWipeBusy=false;
function start(retry=false){
 const covered=arguments[1]===true,screenFX=window.ZZScreenFX;
 if(hasMatch&&covered!==true&&screenFX){
  if(!matchWipeBusy){matchWipeBusy=true;void screenFX.swap(()=>{matchWipeBusy=false;start(retry,true)},'load');}
  return;
 }
 nextMatchAt=0;wantsMatch=true;
 const now=Date.now(),entry=Number(new URL(location.href).searchParams.get('entryAt'));
 // Count the already-visible same-art parent cover towards the two seconds.
 // Retries/rematches begin a new hold; slower asset preparation adds no wait.
 const began=!hasMatch&&!retry&&entry>0&&entry<=now&&now-entry<60000?entry:now;
 matchLoadingUntil=began+MIN_MATCH_LOADING_MS;
 $('soc-loading').hidden=false;
 if(!hasMatch&&!retry&&window.ZZSoccerLoadingReady){
  // Cover duration begins only when the complete composed cover can be shown.
  matchLoadingUntil=Infinity;
  void window.ZZSoccerLoadingReady.then(visibleAt=>{if(wantsMatch&&!hasMatch&&matchLoadingUntil===Infinity)matchLoadingUntil=visibleAt+MIN_MATCH_LOADING_MS;});
 }
 if(prepared?.status!=='failed'||retry)prepareMatch();
 loadingUI();
}
function revealMatch(){
 const covered=arguments[0]===true,plan=prepared;
 if(!wantsMatch||plan?.status!=='ready'||document.hidden||options.open||Date.now()<matchLoadingUntil)return;
 const screenFX=window.ZZScreenFX;
 if(covered!==true&&screenFX){
  if(!matchWipeBusy){matchWipeBusy=true;void screenFX.swap(()=>{matchWipeBusy=false;if(prepared===plan)revealMatch(true)},'play');}
  return;
 }
 const {seed,pair,heroes,impact,bossPair}=plan;
 commitPitch(plan.pitch);
 match=heroes;lastRival=heroes[1].id;lastClubs=pair;matchImpact=impact;
 prepared=null;wantsMatch=false;hasMatch=true;
 if(bossPair)state=S.make(seed,MATCH_SECONDS,match,pair,S.difficultyForStreak(winStreak),bossPair);
 else state=S.make(seed,MATCH_SECONDS,match,pair,S.difficultyForStreak(winStreak));
 window.ZZNewEnemySprites?.retain(plan.newIds??[],'soccer-active');
 window.ZZNewEnemySprites?.retain([],'soccer-next');
 itemBirths?.clear();soundAt.clear();seen=0;paths.clear();netImpulse.fill(null);goalLabels.fill(null);keeperVictoryAge.fill(Infinity);scoredBalls.length=retiredBalls.length=0;resultHold=0;goldenBallId=null;pulses.length=sparks.length=impactFX.length=0;
 acc=0;inputX=null;ptr=null;keys.clear();playing=true;paused=false;
 scoreBoards.fill(null);fitRenderSurface();render();
 menu('play');loadingUI();root.dataset.socVisible='true';
 c.closest('.stage').removeAttribute('aria-hidden');$('soc-loading').hidden=true;
 c.focus({preventScroll:true});
}
function pause(force){
 if(!playing||state.phase==='end'||options.open)return;
 const next=force??!paused;
 if(next===paused)return;
 paused=next;keys.clear();inputX=null;ptr=null;acc=0;if(paused)resetSoccerCamera();menu(paused?'pause':'play');
 syncMatchSound();
 if(!paused){initSound();c.focus({preventScroll:true})}else $('start').focus({preventScroll:true});
}
let resumeOnClose=false;
function showOptions(){
 if(options.open)return;
 resumeOnClose=playing&&!paused;
 if(resumeOnClose)pause(true);
 options.showModal();
}
options.addEventListener('close',()=>{if(resumeOnClose){resumeOnClose=false;pause(false);}else if(paused)$('pause-settings').focus();});
$('play').onclick=()=>{const b=$('play');b.classList.add('zz-mode-activated');setTimeout(()=>b.classList.remove('zz-mode-activated'),120);void screen();initSound();start(true)};
$('pause').onclick=()=>pause();$('start').onclick=()=>pause(false);
$('options-toggle').onclick=$('pause-settings').onclick=showOptions;
$('options-close').onclick=()=>options.close();
function returnToMain(){if(host('close')===true)return;const go=()=>location.assign($('back').href);if(window.ZZScreenFX)void window.ZZScreenFX.cover(false,'return').then(go);else go();}
$('pause-main-menu').onclick=returnToMain;
$('soc-loading-back').onclick=returnToMain;
$('soc-retry').onclick=()=>{void screen();initSound();start(true)};
$('back').addEventListener('click',e=>{if(embedded){e.preventDefault();returnToMain();}});
$('sound').onclick=()=>{muted=!muted;localize();if(!muted)initSound();syncMatchSound();syncSoccerMusic();};
$('soc-bgm').onclick=()=>{musicEnabled=!musicEnabled;try{localStorage.setItem('zz-soccer-bgm',musicEnabled?'on':'off');}catch{}updateSoccerMusicButton();if(musicEnabled)initSound();syncSoccerMusic();};
const kickAccess=()=>{void screen();initSound();};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('button,a,select,dialog'))kickAccess();},{capture:true});
const plays=new Set(['ArrowLeft','ArrowRight','KeyA','KeyD']);
window.addEventListener('keydown',e=>{
 if(options.open)return;
 if(e.code==='Escape'){e.preventDefault();pause();return;}
 if(!playing||paused)return;
 if(plays.has(e.code)){kickAccess();e.preventDefault();inputX=null;keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
// Keep the current match and its manual pause across mobile app switches.
function suspendSoccerSurface(){
 pause(true);previous=0;acc=0;syncSoccerMusic();
}
function recoverSoccerSurface(){
 if(document.hidden)return;
 previous=0;acc=0;
 resetSoccerCamera();fitFull();
 if(playing&&paused&&!options.open)menu('pause');
 syncSoccerMusic();
}
window.addEventListener('blur',suspendSoccerSurface);
window.addEventListener('focus',recoverSoccerSurface);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendSoccerSurface();else recoverSoccerSurface();});
window.addEventListener('pageshow',recoverSoccerSurface);
window.addEventListener('pagehide',()=>{suspendSoccerSurface();soccerMusic?.stop(true);});
c.addEventListener('contextlost',suspendSoccerSurface);
c.addEventListener('contextrestored',()=>{
 // Cached offscreen GPU bitmaps can have been discarded as well.
 scoreBoards.fill(null);groundStamps.clear();trailLight=null;
 recoverSoccerSurface();
});
const touchZone=c.closest('.stage'),pinned=x=>Math.max(S.X0+24,Math.min(S.X1-24,x));
touchZone.append(goalScreen);
function slide(e){
 const r=controlBoard.getBoundingClientRect();
 inputX=pinned((inputX??state.keep[0].x)+(e.clientX-lastPointerX)*W/(r.width||W));lastPointerX=e.clientX;
}
touchZone.onpointerdown=e=>{
 if(!playing||paused||e.button!==0||e.target.closest('button,a'))return;
 if(ptr!==null){if(e.pointerType==='touch'&&e.pointerId!==ptr)pause(true);return;}
 ptr=e.pointerId;keys.clear();lastPointerX=e.clientX;inputX=state.keep[0].x;
 e.preventDefault();touchZone.setPointerCapture(ptr);initSound();
};
touchZone.onpointermove=e=>{
 if(!playing||paused)return;
 if(e.pointerId===ptr){slide(e);e.preventDefault();}
 else if(ptr===null&&e.pointerType==='mouse'&&!keys.size&&e.target===c){
  const r=controlBoard.getBoundingClientRect();inputX=pinned((e.clientX-r.left)*W/(r.width||W));
 }
};
touchZone.onpointerup=e=>{
 if(e.pointerId!==ptr)return;
 slide(e);ptr=null;
 
};
touchZone.onlostpointercapture=touchZone.onpointercancel=e=>{if(e.pointerId===ptr){ptr=null;inputX=null;}};
function command(){const on=(a,b)=>Number(keys.has(a)||keys.has(b));return inputX!==null?{x:inputX}:{dx:on('ArrowRight','KeyD')-on('ArrowLeft','KeyA')};}
function buzzGoal(team){
 if(document.hidden||typeof navigator.vibrate!=='function')return;
 try{
  const saved=localStorage.getItem('zz-device-haptics-mode');
  const mode=['off','player','full'].includes(saved)?saved:
   ({'0':'off','1':'full'})[localStorage.getItem('zz-device-haptics-enabled')]||'player';
  const now=performance.now();
  if(mode==='off'||(mode==='player'&&team!==0)||now-lastGoalBuzz<140)return;
  if(navigator.vibrate(team===0?[62,28,70]:[60,28,42]))lastGoalBuzz=now;
 }catch{}
}
function event(e){
 if(e.type==='ballRetire'){rememberRetiredBall(e);return;}
 if(e.type==='ballPair'){cue('wall',e.id,e);if(pulses.length<14)pulses.push({x:e.x,y:e.y,color:'#f2f4cc',r:9,life:.13});return;}
 if(e.type==='superSupply')itemBirths?.add(e.x,e.y,40,superArt[e.skill][1],e.tick*DT);
 if(e.type==='bonk'){
  impactFX.push({x:e.x,y:e.y,t:0,id:e.id,kind:'bonk'});
  if(impactFX.length>36)impactFX.shift();
  cue('bodyBump',e.id,e);return;
 }
 cue(e.type==='kickoff'?'whistle':e.type,e.id,e);
 if(e.type==='wall'||e.type==='superShot'||e.type==='return'||e.type==='bump'||e.type==='bodyBump'||e.type==='volley'||e.type==='tackle'||e.type==='kickoff'){
  const x=Math.max(36,Math.min(W-36,e.x)),y=Math.max(31,Math.min(H-31,e.y));
  impactFX.push({x,y,t:0,id:e.id,kind:e.type,skill:e.skill});if(impactFX.length>36)impactFX.shift();
 }
 if(e.type==='goal'||e.type==='own'){
  keeperVictoryAge[e.team]=0;
  const end=e.y<CY?1:0;
  const oldPath=paths.get(e.ballId),angle=oldPath?.angle??(end?-Math.PI/2:Math.PI/2);
  const hit={age:0,end,start:Math.abs(e.y-(end?S.Y0:Y1)),x:e.x,lane:e.x<CX-31?0:e.x>CX+31?2:1,
   spin:oldPath?.spin??0,angle,drift:Math.cos(angle)*12,color:colors[e.team],ballId:e.ballId};
  netImpulse[end]=hit;
  goalLabels[end]={age:0,color:hit.color};
  scoredBalls.push(hit);if(scoredBalls.length>8)scoredBalls.shift();
  buzzGoal(e.team);
 }
 if(['wall','bump','bodyBump','goal','own','return','tumble','whiff','volley','teamPass','tackle','receive','intercept','shot','superShot','superBreak','superReady'].includes(e.type)){
  const n=e.type==='goal'||e.type==='own'?16:state.balls.length>3?4:e.type==='superShot'?16:e.type==='superBreak'?10:e.type==='wall'?5:e.type==='tumble'?10:6;
  const color=superArt[e.skill]?.[1]||colors[e.team]||'#ffe2a0';
  pulses.push({x:e.x,y:e.y,color,r:e.type==='wall'?12:e.type==='goal'?25:20,life:.24});
  if(pulses.length>14)pulses.shift();
  for(let j=0;j<n&&sparks.length<105;j++){const a=j*2.39996,p=(j*119+e.id*23)%69;sparks.push({x:e.x,y:e.y,vx:Math.cos(a)*(48+p),vy:Math.sin(a)*(48+p),age:.23+(j%4)*.052,color})}
 }
}
function ring(x,y,rx,ry,color,w=1){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 if(w){g.strokeStyle=color;g.lineWidth=w;g.stroke()}else{g.fillStyle=color;g.fill()}
}
function sharpImage(im){return !!im?.complete&&im.naturalWidth>0}
function fallbackField(){
 g.fillStyle='#152130';g.fillRect(0,0,W,H);
 for(let y=S.Y0,i=0;y<Y1;y+=46,i++){g.fillStyle=i%2?'#2d6459':'#286055';g.fillRect(S.X0,y,S.X1-S.X0,Math.min(46,Y1-y))}
 g.strokeStyle='#afc6a9';g.lineWidth=2;g.strokeRect(S.X0,S.Y0,S.X1-S.X0,Y1-S.Y0);g.strokeRect(S.X0,CY,S.X1-S.X0,1);ring(CX,CY,59,59,'#afc6a9',2);
}
function zombieTilt(z){
 const beat=z.cheer?state.tick-z.cheer.start:-1;
 const recent=z.bonk?state.tick-z.bonk.tick:99;
 if(recent<10){
  const force=z.bonk.dir*Math.sin(Math.PI*recent/10);
  return {dx:force*7,dy:0,angle:force*.42,hurt:true};
 }
 if(z.swat&&state.tick-z.swat.tick<10){
  const reach=z.swat.dir*Math.sin(Math.PI*(state.tick-z.swat.tick+1)/11);
  return {dx:reach*10,dy:0,angle:reach*.24};
 }
 if(beat>=0&&(!z.cheer.own||beat<60)){
  const u=Math.min(1,beat/(z.cheer.own?60:98)),wave=u*Math.PI*(z.cheer.own?3:5);
  return {dx:Math.sin(wave*2)*4,dy:0,angle:Math.sin(wave*2)*.19,jump:Math.abs(Math.sin(wave))*15};
 }
 if(beat>=60&&z.cheer.own)return {dx:0,dy:0,angle:.06*Math.sin(beat),hurt:true};
 const lunge=state.volley?.z===z.id&&state.tick>=state.volley.prep?-4:0;
 if(z.run&&!z.stun&&!z.fall){
  const age=state.tick-z.run.start,prep=z.run.prep;
  const crouch=age<prep?Math.sin(Math.PI*age/prep):0;
  return {dx:0,dy:3*crouch,angle:Math.max(-.17,Math.min(.17,z.vx*.00065))};
 }
 const fall=z.fall>0?Math.sin(Math.min(Math.PI/2,z.fall*2.6)):0,dir=z.spin||1;
 return {dx:dir*5*fall,dy:lunge-2*fall,angle:dir*.72*fall};
}
function ballBehindZombie(b,zombiePoses){
 if(b.goalMouth!=null)return false;
 for(const [z,pose] of zombiePoses){
  const x=b.x-z.x-pose.dx,y=(b.y-z.y)/nativeY-pose.dy+(pose.jump||0);
  if(Math.abs(x)>56||y>35||y< -84)continue;
  const c=Math.cos(pose.angle),s=Math.sin(pose.angle);
  // When a piercing ball or a pileup still intersects a body, occlude just
  // the part behind the sprite instead of painting the ball over its torso.
  if(S.zombieBallOverlap(S.bodyKind(z),x*c+y*s,y*c-x*s,ballStampSize(b)*.45))return true;
 }
 return false;
}
function actor(p,keeper,t,pose=null){
 g.save();g.translate(p.x,p.y);g.scale(1,nativeY);
 const col=colors[p.team],lunge=state.volley?.z===p.id&&!keeper;
 if(!keeper){
  pose??=zombieTilt(p);
  const {dx,dy,angle}=pose;
  // Rigid pose only: never stretch/squash campaign sprites.
  g.translate(dx,dy-(pose.jump||0));if(angle)g.rotate(angle);
 }
 if(keeper){
  const id=match[p.team].id,[idleSheet,strikeSheet,row,motions]=keeperSheets(id);
  const ex=window.ZZHeroExpansion?.get(id),victory=!!ex&&keeperVictoryAge[p.team]<1.35;
  // A real ball contact interrupts the celebration; the other keeper keeps driving.
  const busy=p.hit>0&&sharpImage(strikeSheet);
  const motionReady=!!ex&&!busy&&sharpImage(motions),im=busy?strikeSheet:motionReady?motions:idleSheet;
  const frame=busy?Math.max(0,Math.min(7,Math.floor((1-p.hit/p.hitSpan)*8))):Math.floor(t*7+p.team*3)%8;
  if(sharpImage(im)){
   if(p.team)g.scale(-1,1);
   const cel=motionReady?window.ZZHeroExpansion.motionFrame(victory,victory?keeperVictoryAge[p.team]:t+p.team*.37):null;
   const exFrame=ex?window.ZZHeroExpansion.frame(busy,frame/8):0;
   const sx=cel?cel.sx:(ex?exFrame:row>=0?frame:frame%4)*192,sy=cel?cel.sy:ex?0:(row>=0?(busy?1:0):Math.floor(frame/4))*192;
   const [w,h,base]=ex?[ex.geometry.keeperGeom[0],ex.geometry.keeperGeom[1],ex.geometry.foot]:(keeperPose[id]||keeperPose.ace)[busy?1:0][frame];
   const n=p.faceScale??Math.min(S.KEEPER_HEIGHT*p.artScale/h,p.widthCap/w);
   const draw=192*n,origin=(p.team?S.AWAY_ANCHOR:0)-base*n;
   g.drawImage(im,sx,sy,192,192,-draw/2,origin,draw,draw);
   if(p.team)g.scale(-1,1);
  }
  else {g.fillStyle=fills[p.team];g.fillRect(-19,-18,38,24);g.fillStyle=col;g.fillRect(-15,-16,30,5);g.fillStyle='#f6d9b2';g.fillRect(-8,-32,16,14)}
 }else{
  const vx=p.tx-p.x,k=p.kind??0,id=S.clubFor(k).asset;
  const clip=(pose.hurt||p.stun||lunge)&&k!==2?3:Math.abs(vx)<10?0:vx<0?1:2;
  const newId=S.modelId(p),api=window.ZZNewEnemySprites;
  if(newId&&api?.ready(newId)){
   const descriptor=api.catalog[newId],size=S.newSpriteSize(newId);
   const f=Math.floor(t*(p.cheer?12:7.2)+p.id*1.73)%8;
   let action=clip===3?'hit':clip===1?'left':clip===2?'right':Math.hypot(p.vx,p.vy)<8?'idle':'front';
   let frame=f;
   const sigAge=state.tick-(p.signature?.start??-999),runAge=state.tick-(p.run?.start??-999);
   if(!pose.hurt&&!p.stun&&(sigAge>=0&&sigAge<30||p.run&&runAge>=0&&runAge<24||lunge)){
    action=p.signature?.variant==='special_b'&&sigAge<30?'special_b':'attack';
    frame=Math.min(7,Math.max(0,Math.floor((lunge?20:sigAge>=0&&sigAge<30?sigAge:runAge)*8/30)));
   }
   api.drawAt(g,newId,action,frame,0,5,size/descriptor.size);
  }else if(p.boss==null&&!newId)drawClubZombie(p,k,id,clip,t);
  else if(p.boss!=null&&!newId)drawBossStriker(p,pose.hurt||p.stun?3:clip,t);
 }
 g.restore();
}
const bossFeet=[[233,229,225,209],[235,228,242,200],[225,233,240,231],[230,225,229,234]];
// Transparent gutters between the intended sprite and disconnected atlas
// fragments. Keep the original 256px cell pivot, including the hurt accents.
const bossCellInsets=[
 {10:[0,208],19:[48,256]},
 {19:[60,256],22:[0,256,214],25:[44,256]}
];
function drawBossStriker(p,clip,t){
 const form=p.boss,[sheet,right]=bossImages(form);
 const extra=form>=2,strip=extra&&clip===2,idle=extra&&clip===0&&!p.cheer&&Math.abs(p.vy)<8;
 const row=strip||idle?0:extra&&clip<3?clip+1:clip;
 const f=Math.floor(t*(p.cheer?12:7.2)+p.id*1.73)%(clip===3?2:8);
 const foot=idle?(form===2?235:229):bossFeet[form][clip];
 const n=[.275,.27,.30,.305][form]*campaignRatio;
 const cut=bossCellInsets[form]?.[row*8+f];
 const left=cut?.[0]??0,w=(cut?.[1]??256)-left,h=cut?.[2]??256;
 g.drawImage(strip?right:sheet,256*f+left,256*row,w,h,(left-128)*n,5-foot*n,w*n,h*n);
}
function drawClubZombie(p,k,id,pose,t){
 const step=Math.floor(t*(p.stun?5:7.2)+p.id*1.73);
 if(S.CLUBS[k]?.code==='GRN'&&window.ZZRenewalBridge?.drawSoccer(g,p,pose,step,0.54455*campaignRatio))return;
 if(id){
  const im=clubImage(k),geom=window.ZZSpriteGeometry?.[id];
  const group=['down','left','right','hurt'][pose];
  const box=geom?.[group],walk=geom?.walkUnion;
  if(sharpImage(im)&&box&&walk){
   const [l,y,w,h]=box,[,,aw,ah]=walk;
   const f=step%(pose===3?2:8),n=Math.min(55/ah,43/aw)*campaignRatio;
   g.drawImage(im,f*128+l,pose*128+y,w,h,-w*n/2,5-h*n,w*n,h*n);
   return;
  }
  if(sharpImage(clubStandby)){
   const [,,aw,ah]=walk??[0,0,100,118];
   const n=Math.min(55/ah,43/aw)*campaignRatio;
   const baseline=box?box[1]+box[3]:125,size=128*n;
   g.drawImage(clubStandby,(step%4)*CLUB_THUMB,((k-3)*4+pose)*CLUB_THUMB,
     CLUB_THUMB,CLUB_THUMB,-size/2,5-baseline*n,size,size);
   return;
  }
 }else{
  const f=step%4,im=k===1&&sharpImage(whiteBag)?whiteBag:roster;
  if(sharpImage(im)){
   const n=campaignZombie[k]*campaignRatio*Z_TILE/zombieBody[k];
   g.drawImage(im,f*Z_TILE,((im===whiteBag?0:k*4)+pose)*Z_TILE,Z_TILE,Z_TILE,-n/2,5-n*Z_FOOT/Z_TILE,n,n);
   return;
  }
 }
 // Last resort if all bitmap requests fail: keep the actual collision target
 // visible and distinguish the sides without adding overhead team markers.
 g.fillStyle='#63764e';g.fillRect(-13,-9,9,13);g.fillRect(4,-9,9,13);
 g.fillStyle=p.team?'#79534f':'#46666b';g.fillRect(-20,-41,40,32);
 g.fillStyle='#ecf2c7';g.fillRect(-12,-31,9,6);g.fillRect(3,-31,9,6);
 g.fillStyle='#512f29';g.fillRect(-6,-20,12,5);
}
// All football trails share one small bloom layer. The core and face still
// render at native resolution, with no per-ball filters on the main canvas.
let trailLight=null;
function beginTrailLight(){
 if(!trailLight){
  const im=document.createElement('canvas');im.width=W/3;im.height=Math.ceil(H/3);
  const ctx=im.getContext('2d');if(!ctx)return null;
  const soft=document.createElement('canvas');soft.width=im.width;soft.height=im.height;
  const blur=soft.getContext('2d');
  trailLight={im,ctx,used:false,soft,edges:[],blur:typeof blur?.filter==='string'?blur:null};
 }
 const {ctx,im}=trailLight;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,im.width,im.height);
 ctx.setTransform(im.width/W,0,0,im.height/H,0,0);
 trailLight.used=false;trailLight.edges.length=0;
 return trailLight;
}
function shadeBallTrail(layer,edge,pal,skill,opacity=1){
 const {ctx}=layer;
 const halo=pal?.[0]??'#fff0c6';
 const bright=pal?.[1]??'#fff9e6';
 const width=skill==='pierce' ? .82 : .88;
 layer.edges.push(edge);
 // Blurred outer light plus a softer inner envelope. Engines without
 // Canvas filters still get the same two falloff bands, not a missing glow.
 for(const [spread,alpha,color] of [
  [width,pal ? .49 : .44,halo],
  [width*.63,pal ? .62 : .40,bright]
 ]){
  ctx.globalAlpha=alpha*opacity;ctx.fillStyle=color;
  ctx.beginPath();
  traceTrailRibbon(ctx,edge,spread);ctx.fill();
 }
 layer.used=true;
}
function compositeTrailLight(layer){
 if(!layer?.used)return;
 const {im,soft,blur}=layer;
 if(blur){
  blur.clearRect(0,0,soft.width,soft.height);blur.save();
  // Blurring may soften light INSIDE the limit, never grow the silhouette.
  blur.setTransform(soft.width/W,0,0,soft.height/H,0,0);
  blur.beginPath();
  for(const edge of layer.edges)traceTrailRibbon(blur,edge,1);
  blur.clip();
  blur.setTransform(1,0,0,1,0,0);
  blur.filter='blur(2.45px)';blur.drawImage(im,0,0);blur.restore();blur.filter='none';
 }
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=.87;
 g.drawImage(blur?soft:im,0,0,W,H);g.restore();
}
// Only a real charged shot changes the trail. Normal football stays ivory.
function paintBall(b,glow,retired=null,ground=null){
 const path=retired?.path??paths.get(b.id)?.path;
 const opacity=retired?.fade??1;
 if(!path?.length||b.owner!==null)return;
 const points=[b];
 let last=b,length=0;
 for(let j=path.length-1;j>=0;j--){
  const p=path[j],step=Math.hypot(p.x-last.x,p.y-last.y);
  if(step>36)break; // Never draw across a restart or other discontinuity.
  if(step<.2)continue;
  length+=step;points.push(p);last=p;
 }
 if(length<1.5)return;
 const {skill,team}=b.special??{},mix=b.special?.fire&&skill!=='fire'?'fire':b.special?.power&&skill!=='power'?'power':null;
 const reach=Math.min(1,length/20),edge=[];
 const halfWidth=trailHalfWidth(retired?.size??ballStampSize(b));
 let travelled=0;
 for(let j=0;j<points.length;j++){
  const p=points[j],front=points[Math.max(0,j-1)],rear=points[Math.min(points.length-1,j+1)];
  if(j)travelled+=Math.hypot(front.x-p.x,front.y-p.y);
  let dx=front.x-rear.x,dy=(front.y-rear.y)/nativeY,dist=Math.hypot(dx,dy);
  if(dist<.2){dx=front.x-p.x;dy=(front.y-p.y)/nativeY;dist=Math.hypot(dx,dy);}
  const r=reach*halfWidth*Math.pow(Math.max(0,1-travelled/length),.84)/(dist||1);
  edge.push({x:p.x,y:p.y,nx:-dy*r,ny:dx*r*nativeY});
 }
 g.save();
 const pal=skill&&superArt[skill];
 if(ground&&b.goalMouth==null)groundTrail(ground,edge,pal,opacity);
 if(glow)shadeBallTrail(glow,edge,pal,skill,opacity);
 const core=skill==='pierce'?.60:skill==='fire'?.75:skill==='power'?.73:.77;
 for(const [width,alpha,color] of pal?[[core*(mix?1.13:1.04),.72,colors[team]],[core,.48,mix?superArt[mix][0]:pal[0]],[core*.72,.73,pal[1]],[core*.28,.90,pal[2]]]:[[core,.25,'#ffe8a0'],[core*.77,.46,'#ffe8a0'],[core*.40,.69,'#fff3ce']]){
  g.globalAlpha=alpha*opacity;g.fillStyle=color;g.beginPath();
  traceTrailRibbon(g,edge,width);g.fill();
 }
 if(pal&&state.balls.length<=3){
  g.globalAlpha=.84*opacity;g.fillStyle=pal[1];g.strokeStyle=pal[1];g.lineCap='round';g.lineWidth=halfWidth*.16;
  if(skill==='fire'){
   edge.slice(2,8).forEach((p,j)=>{const side=j%2?1:-1,tail=edge[j+3]??p;g.beginPath();
    g.moveTo(p.x-p.nx*.18*side,p.y-p.ny*.18*side);
    g.quadraticCurveTo(p.x+p.nx*.96*side,p.y+p.ny*.96*side,tail.x+tail.nx*.70*side,tail.y+tail.ny*.70*side);
    g.lineTo(p.x+p.nx*.47*side,p.y+p.ny*.47*side);g.fill();
   });
  }else{
   for(let j=1;j<edge.length-1;j+=2){
    const p=edge[j],q=edge[j+1],a=skill==='pierce'?(j%4===1?.84:-.84):.82;
    g.beginPath();g.moveTo(p.x+p.nx*a,p.y+p.ny*a);
    g.lineTo(q.x-q.nx*a*.27,q.y-q.ny*a*.27);
    if(skill==='pierce')g.lineTo(q.x+q.nx*a*.92,q.y+q.ny*a*.92);else g.lineTo(p.x-p.nx*a,p.y-p.ny*a);g.stroke();
   }
  }
 }
 g.restore();
}
function traceTrailRibbon(ctx,edge,width,vertical=1){
 for(let j=0;j<edge.length;j++){
  const p=edge[j],x=p.x+p.nx*width,y=p.y+p.ny*width*vertical;
  if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);
 }
 for(let j=edge.length-1;j>=0;j--){
  const p=edge[j];ctx.lineTo(p.x-p.nx*width,p.y-p.ny*width*vertical);
 }
 ctx.closePath();
}
function ballStampSize(b){
 const scale=b?.visualScale;
 return 31*(Number.isFinite(scale)&&scale>0?scale:1);
}
function trailHalfWidth(size){
 // All twelve 64 px ball frames have a 58 px opaque silhouette.
 // The full trail, including glow, tops out at 91% of that diameter.
 return size*(58/64)*.91*.5;
}
function ballStamp(x,y,spin,angle,size=ballStampSize(),skill=null){
 if(!sharpImage(ballArt)){
  ring(x,y,size*.45,size*.45,'#f3eee0',0);ring(x,y,size*.17,size*.17,'#1b334c',0);return;
 }
 const col=((Math.floor(spin*12/(2*Math.PI))%12)+12)%12;
 g.save();g.translate(x,y);g.scale(1,nativeY);g.rotate(angle);
 g.drawImage(ballArt,col*64,0,64,64,-size/2,-size/2,size,size);
 const skin=window.ZZBallSkin,ramp=skin?.rampFor(skill);
 const emission=ramp&&skin.frame(ballArt,col*64,0,64,64,ramp);
 if(emission){g.globalCompositeOperation='lighter';g.drawImage(emission,-size/2,-size/2,size,size);}
 g.restore();
}
function paintBallFace(b){
 const d=paths.get(b.id);
 ballStamp(b.x,b.y,d?.spin??0,d?.angle??0,ballStampSize(b),b.special);
}
function rememberRetiredBall(e){
 const d=paths.get(e.ballId);
 retiredBalls.push({age:0,ball:{id:e.ballId,x:e.x,y:e.y,owner:e.owner,special:e.special,visualScale:d?.visualScale},
  vx:e.vx||0,vy:e.vy||0,spin:d?.spin??0,angle:d?.angle??Math.atan2(e.vy||0,e.vx||0),
  path:d?.path.slice(-12)??[]});
 if(retiredBalls.length>10)retiredBalls.shift();
}
function retiredBallPose(f){
 const p=Math.min(1,f.age/RETIRE_SECONDS),a=1-p;
 const drift=.067*(1-a*a);
 const DX=Math.max(-18,Math.min(18,f.vx*drift)),DY=Math.max(-18,Math.min(18,f.vy*drift));
 const calm=reducedMotion?.matches;
 return {b:{...f.ball,x:f.ball.x+(calm?0:DX),y:f.ball.y+(calm?0:DY)},
  angle:f.angle,spin:f.spin+(calm?0:p*.9),size:ballStampSize(f.ball)*(calm?1:1-.64*p*p),
  path:calm?f.path:f.path.slice(Math.floor(p*p*f.path.length)),fade:a*a*(1+2*p),p};
}
function paintRetiredBall(f){
 g.save();g.globalAlpha=f.fade;
 ballStamp(f.b.x,f.b.y,f.spin,f.angle,f.size,f.b.special);g.restore();
 if(reducedMotion?.matches||f.p<.09)return;
 const t=(f.p-.09)/.91;
 const color=superArt[f.b.special?.skill]?.[1]??'#c8fff3';
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<7;i++){
  const angle=i*2.39996+(f.b.id%5)*.4,dist=5+(13+i%3*7)*Math.sqrt(t);
  const size=(i%3===0?4:2.8)*(1-.65*t);
  g.globalAlpha=Math.min(1,t*5)*Math.pow(1-t,1.1)*(i%2?.67:.91);
  g.fillStyle=i%3===0?'#fffbe4':color;
  g.fillRect(f.b.x+Math.cos(angle)*dist,f.b.y+Math.sin(angle)*dist,size,size);
 }
 g.restore();
}
function paintGoals(){
 for(let end=0;end<2;end++){
  const y=end?S.Y0:Y1,net=goals[end],hit=netImpulse[end];
  if(!sharpImage(net)){
   const j=end?-22:22;g.strokeStyle=colors[end];g.lineWidth=4;
   g.beginPath();g.moveTo(S.G0,y);g.lineTo(S.G0+4,y+j);g.lineTo(S.G1-4,y+j);g.lineTo(S.G1,y);g.stroke();continue;
  }
  // Keep the scoring ball visible between crossing the line and settling
  // against the net. Multiple scored balls can settle in the same opening.
  for(const b of scoredBalls)if(b.end===end){
   const recoil=Math.max(0,b.age-GOAL_STRIKE),side=end?-1:1;
   const inward=b.age<GOAL_STRIKE?b.start+(36-b.start)*(1-Math.pow(1-b.age/GOAL_STRIKE,1.7)):
    36+(reducedMotion?.matches?0:13*Math.sin(Math.PI*Math.min(1,recoil/.115)))-
    9*(1-Math.exp(-7*recoil));
   const x=goalImpactX(b);
   g.save();g.globalAlpha=Math.min(1,(GOAL_VISUAL-b.age)/.16);
   ballStamp(x,y+side*inward,b.spin+2.1*(1-Math.exp(-21*b.age)),b.angle);
   g.restore();
  }
  const age=hit?hit.age-GOAL_STRIKE:-1;
  const col=age>=0?Math.min(7,Math.floor(age/.056)+1):0;
  const jolt=age>=0&&!reducedMotion?.matches?Math.exp(-age*8.6)*Math.cos(age*39):0;
  const dx=(hit?.lane===0?-1:hit?.lane===2?1:.36)*14*jolt,dy=(end?-1:1)*18*jolt;
  const srcX=col*496,srcY=(hit?.lane??1)*256,dstX=CX-124+dx,dstY=y-64+dy;
  g.drawImage(net,srcX,srcY,496,256,dstX,dstY,248,128);
  if(age>=0&&age<.32){
   // One strong exposure on the goal frame, followed by a smooth decay.
   // No screen-wide fill, strobe, or camera movement.
   g.save();g.globalCompositeOperation='screen';
   const quiet=reducedMotion?.matches;
   g.globalAlpha=(quiet?.20:.96)*Math.pow(1-age/.32,1.70);
   g.filter=quiet?'brightness(1.20)':'brightness(2.05) saturate(.72)';
   g.drawImage(net,srcX,srcY,496,256,dstX,dstY,248,128);g.restore();
  }
  // One accent per net even when several balls score on the same tick.
  if(hit)paintGoalStrike(hit,y+(end?-32:32));
 }
}
function goalImpactX(hit){
 return Math.max(S.G0+BALL_R,Math.min(S.G1-BALL_R,hit.x+hit.drift*Math.min(1,hit.age/GOAL_STRIKE)));
}
function paintGoalAddBloom(color,age,dir,calm){
 // Paint light, not an opaque shape. A hot center and a wider falloff
 // share one brief impulse; neither ever flashes the whole screen.
 const t=Math.min(1,age/.45),tail=1-t;
 if(tail<=0)return;
 g.save();g.globalCompositeOperation='lighter';
 for(const [radius,xscale,offset,strength] of [
  [68+46*t,1.36,dir*(21+21*t),.35*tail*tail],
  [30+38*t,1.12,dir*7,.77*Math.pow(tail,3.2)]
 ]){
  g.save();g.translate(0,offset);g.scale(xscale,.68);
  const layer=g.createRadialGradient(0,0,0,0,0,radius);
  layer.addColorStop(0,'#fffdf0');layer.addColorStop(.25,'#fff8df');
  layer.addColorStop(.53,color);layer.addColorStop(1,'transparent');
  g.globalAlpha=strength*(calm?.36:1);
  g.fillStyle=layer;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
 }
 g.restore();
}
function paintGoalStrike(hit,y){
 const age=hit.age-GOAL_STRIKE,calm=reducedMotion?.matches;
 if(age<0||age>.61)return;
 const x=goalImpactX(hit),p=age/.61,f=1-p,dir=hit.end?1:-1;
 const hot=Math.pow(1-Math.min(1,age/.18),2);
 g.save();g.translate(x,y);g.scale(1,nativeY);g.globalCompositeOperation='screen';
 // A tapered flare and a small white contact core make the impact read
 // from a distance without flattening the pitch to one white frame.
 const rx=79+51*p,ry=54+46*p;
 // Aim the broad afterglow into the playable field, not off the edge
 // behind the net. Its soft edge never hides a keeper or ball.
 g.save();g.translate(0,dir*(calm?13:27+23*p));g.scale(1,ry/rx);
 const glow=g.createRadialGradient(0,0,0,0,0,rx);
 glow.addColorStop(0,'#ffffff');glow.addColorStop(.18,'#fff4cc');
 glow.addColorStop(.47,hit.color);glow.addColorStop(1,'transparent');
 g.globalAlpha=(calm?.38:.88)*Math.pow(f,1.48);
 g.fillStyle=glow;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();
 paintGoalAddBloom(hit.color,age,dir,calm);
 if(!calm){
  // A compact, flattened impact halo starts at the contact point and
  // ripples along the net. Makes the collision feel physical, not just bright.
  const thump=Math.min(1,age/.23),wave=1-(1-thump)*(1-thump);
  if(thump<1){
   g.globalAlpha=.92*(1-thump);ring(0,6*dir,22+60*wave,5+19*wave,'#fff8e3',4.4*(1-thump)+.7);
   g.globalAlpha=.76*(1-thump);ring(0,7*dir,30+74*wave,8+21*wave,hit.color,4.6*(1-thump)+.8);
  }
  g.globalAlpha=.85*f;ring(0,(28+25*p)*dir,25+96*p,13+61*p,hit.color,5.5*f+.8);
  g.globalAlpha=.60*f;ring(0,(24+21*p)*dir,18+66*p,9+46*p,'#fff3bc',2.6);
  g.globalAlpha=.95*hot;g.fillStyle='#fff8dc';g.beginPath();
  g.moveTo(-54,0);g.lineTo(-9,-5);g.lineTo(0,-28);g.lineTo(10,-5);
  g.lineTo(53,0);g.lineTo(9,5);g.lineTo(0,23);g.lineTo(-9,5);g.closePath();g.fill();
  g.lineCap='round';
  for(let i=0;i<17;i++){
   // Fan sparks back out onto the pitch so they stay visible at either end.
   const a=(i/16-.5)*2.88,d=11+(69+i%4*9)*(1-Math.pow(f,2.25));
   const vx=Math.sin(a),vy=dir*Math.cos(a),length=8+i%4*5;
   g.globalAlpha=(i%3===0?.94:.73)*Math.pow(f,1+i%3*.44);
   g.strokeStyle=i%3===0?'#fff5c7':hit.color;g.lineWidth=i%3===0?3.8:2.4;
   g.beginPath();g.moveTo(vx*d,vy*d);g.lineTo(vx*(d+length),vy*(d+length));g.stroke();
  }
 }
 g.restore();
}
// The score stays in the clock HUD, outside the camera and pitch canvas.
const scoreBoards=[null,null],scoreFont='400 27px "Press Start 2P", monospace';
const scorePop=[
 'none','translate(-.055em,-.16em) scale(1.18)','translate(.06em,-.22em) scale(1.29)',
 'translate(-.045em,-.23em) scale(1.26)','translate(.03em,-.20em) scale(1.2)',
 'translate(-.015em,-.15em) scale(1.13)','translateY(-.07em) scale(1.07)',
 'translateY(.025em) scale(.98)','none'
];
function updateScore(team,value){
 const old=scoreBoards[team];
 if(old===value)return;
 const node=$(team?'live-rival':'live-player'),label=String(value);
 node.textContent=label;
 node.dataset.digits=label.length;
 node.toggleAttribute('data-wide',label.length>2);
 node.getAnimations?.().forEach(a=>a.cancel());
 if(old!==null&&value>old&&!reducedMotion?.matches)
  node.animate?.({transform:scorePop},{duration:410,easing:'ease-out'});
 scoreBoards[team]=value;
}
function paintGoalLetters(){
 // Independent label lifetimes keep either scored net readable after
 // the short ball/net impact has finished, including rapid opposite goals.
 for(let end=0;end<2;end++){
  const hit=goalLabels[end];
  if(!hit)continue;
  const age=hit.age,life=GOAL_LABEL_SECONDS,delay=.095;
  if(age<delay||age>=life)continue;
  const t=age-delay,quiet=reducedMotion?.matches;
  const fade=Math.min(1,t/.055,(life-age)/.32);
  const kick=quiet?0:Math.exp(-t*12);
  const x=CX+4.8*kick*Math.sin(t*92),y=(end?S.Y0-26:S.Y1+26)+3.8*kick*Math.sin(t*72);
  const scale=1+.28*kick;
  g.save();g.translate(x,y);g.scale(scale,scale*nativeY);
  g.font='400 22px "Press Start 2P", monospace';g.textAlign='center';g.textBaseline='middle';
  g.lineJoin='round';g.globalAlpha=fade;
  g.strokeStyle='#101b2a';g.lineWidth=5;g.strokeText('GOAL !',0,0);
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha=fade*(quiet?.24:.48+.27*kick);
  g.shadowColor=hit.color;g.shadowBlur=(quiet?10:23+8*kick)*renderScale;
  g.fillStyle=hit.color;g.fillText('GOAL !',0,0);
  g.restore();g.fillStyle=hit.color;g.fillText('GOAL !',0,0);g.restore();
 }
}
function scoreboard(){
 const sec=Math.max(0,Math.ceil(state.time-1e-7)),clock=state.overtime?'GG':Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
 $('match-time').toggleAttribute('data-golden',state.overtime);
 const timeLabel=state.overtime?tr('overtime','골든골'):tr('remaining','남은 경기 시간');
 if($('match-time').getAttribute('aria-label')!==timeLabel)$('match-time').setAttribute('aria-label',timeLabel);
 if($('match-time').textContent!==clock)$('match-time').textContent=clock;
 updateScore(0,state.score[0]);
 updateScore(1,state.score[1]);
}
// Same alpha bitmap and key lookup as the main game's pickups.
function drawSkillIcon(id,size){
 const atlas=window.ZZItemIcons,ix=atlas?.keys.indexOf(id)??-1;
 if(atlas?.ready&&ix>=0){
  g.drawImage(atlas.image,ix*atlas.cell,0,atlas.cell,atlas.cell,-size/2,-size/2,size,size);
  return;
 }
 const [,light]=superArt[id];g.fillStyle='#112435';g.strokeStyle=light;
 g.lineWidth=1.5;g.fillRect(-size*.43,-size*.36,size*.86,size*.72);g.strokeRect(-size*.43,-size*.36,size*.86,size*.72);
 g.fillStyle=light;g.font='900 11px system-ui';g.textAlign='center';g.textBaseline='middle';
 g.fillText({fire:'F',pierce:'P',power:'+',dual:'×2',triple:'×3'}[id],0,0);
}
function drawSuperSupport(){
 const now=state.tick*DT;itemBirths?.paint(g,now);
 for(const [team,{item,active}] of state.support.entries()){
  const keeper=state.keep[team];
  if(item){
   const {skill,x,y,start}=item;
   window.ZZItemDropFX?.halo(g,x,y,40,superArt[skill][1],now,start*.017+team);
   g.save();g.translate(x,y);g.scale(1,nativeY);
   drawSkillIcon(skill,40);g.restore();
  }
  const keys=S.SUPERS.filter(id=>(active[id]||0)>state.tick);
  if(!keys.length)continue;
  const step=25,half=(keys.length-1)*step*.5,y=keeper.y+(team?S.AWAY_ANCHOR:0)*nativeY+18;
  const center=Math.max(half+16,Math.min(W-half-16,keeper.x));
  for(const [i,id] of keys.entries()){
   const left=active[id]-state.tick,ratio=Math.min(1,left*DT/S.SKILL_SECONDS[id]),[edge,light]=superArt[id];
   g.save();g.translate(center-half+i*step,y);g.scale(1,nativeY);
   g.globalAlpha=.96;
   ring(0,0,12.2,12.2,'#101f2bd9',0);
   drawSkillIcon(id,21);
   ring(0,0,12.2,12.2,'#607183c0',1.45);
   g.strokeStyle=light;g.lineWidth=1.8;g.lineCap='round';
   g.beginPath();g.arc(0,0,12.2,-Math.PI/2,-Math.PI/2+Math.PI*2*ratio);g.stroke();
   g.restore();
  }
 }
}
// Balls and reflected light use soft bitmap stamps. All actors have angular contact shadows.
const pitchSurface=Object.freeze({
 park:[.18,1.00],junkyard:[.54,.95],rooftop:[.42,1.06],
 frost:[.91,.82],desert:[.13,1.13],sewer:[.68,1.0],
 temple:[.27,1.07],neon:[.93,1.05],moon:[.16,1.16],harbor:[.73,.98]
});
const groundStamps=new Map();
function groundStamp(color){
 if(groundStamps.has(color))return groundStamps.get(color);
 const im=document.createElement('canvas');im.width=64;im.height=64;
 const ctx=im.getContext('2d');if(!ctx)return null;
 const ramp=ctx.createRadialGradient(32,32,0,32,32,31);
 ramp.addColorStop(0,color);ramp.addColorStop(.38,color);
 ramp.addColorStop(.75,color+'65');ramp.addColorStop(1,color+'00');
 ctx.fillStyle=ramp;ctx.fillRect(0,0,64,64);
 groundStamps.set(color,im);return im;
}
function groundBlot(color,x,y,rx,ry,alpha){
 const im=groundStamp(color);if(!im||alpha<=0)return;
 g.globalAlpha=alpha;g.drawImage(im,x-rx,y-ry*nativeY,2*rx,2*ry*nativeY);
}
function cropGround(){
 g.beginPath();g.rect(44,60,W-88,H-120);g.clip();
}
function zombieFootprint(x,y,w,d,alpha){
 const dx=Math.min(17,d*.95+4),dy=Math.min(14,d*.72+4)*nativeY;
 d*=nativeY;
 g.globalAlpha=alpha*.73;g.fillStyle='#0a1117';
 g.beginPath();
 g.moveTo(x-w*.80,y-d*.43);
 g.lineTo(x+w*.64,y-d*.43);
 g.lineTo(x+w*.78+dx,y+dy*.75);
 g.lineTo(x-w*.26+dx,y+dy);
 g.lineTo(x-w*.80,y+nativeY);
 g.closePath();g.fill();
 g.globalAlpha=alpha;g.fillStyle='#0c141a';
 g.beginPath();
 g.moveTo(x-w*.77,y-d*.53);
 g.lineTo(x+w*.68,y-d*.53);
 g.lineTo(x+w,y-d*.13);
 g.lineTo(x+w*.74,y+d*.92+1.5*nativeY);
 g.lineTo(x-w*.75,y+d*.92+1.5*nativeY);
 g.lineTo(x-w,y-d*.10);
 g.closePath();g.fill();
}
function keeperFootprint(k,strength){
 // Keep the wheel contact anchored to the rendered bitmap baseline for both
 // teams. Width follows the same matched art cap used by actor(), not the
 // collision radius or swinging racket, so the shadow never pulses with poses.
 const span=k.widthCap||78;
 const foot=k.y+(k.team?S.AWAY_ANCHOR:0)*nativeY;
 zombieFootprint(k.x,foot-7.5*nativeY,span*.46,11.5*span/78,.33*strength);
}
function groundShadows(surface,zombiePoses,balls,fading){
 const [,strength]=surface;
 g.save();cropGround();
 // Match game.js drawHardGroundShadow: fixed upper-left light across midfield.
 g.save();g.globalCompositeOperation='source-over';g.shadowBlur=0;g.shadowColor='transparent';
 for(const [z,pose] of zombiePoses){
  const x=z.x+pose.dx-Math.sin(pose.angle)*5,y=z.y+(pose.dy+5*Math.cos(pose.angle))*nativeY;
  const newId=(z.kind>=11||z.boss>=4)?S.modelId(z):null,api=newId?window.ZZNewEnemySprites:null;
  if(newId&&api?.ready(newId)){
   // Draw in logical pitch coordinates, exactly once; renderer owns the
   // shape-matched angular footprint and uses the same scale as the bitmap.
   g.save();g.translate(x,y);g.scale(1,nativeY);
   api.shadowAt(g,newId,0,0,S.newSpriteSize(newId)/api.catalog[newId].size,.31*strength);
   g.restore();continue;
  }
  const w=(z.boss!=null?(z.boss===2?53:62):z.kind<3?campaignZombie[z.kind]:43)*campaignRatio*.44;
  zombieFootprint(x,y,w,9.5*campaignRatio,.31*strength);
 }
 // The goalkeepers use the same fixed-light, two-layer polygon footprint;
 // do not add the old three overlapping radial stamps.
 for(const k of state.keep)keeperFootprint(k,strength);
 g.restore();
 for(const b of balls)ballGroundShadow(b,ballStampSize(b),1,strength);
 for(const f of fading)ballGroundShadow(f.b,f.size,f.fade,strength);
 g.restore();
}
function ballGroundShadow(b,size,alpha,strength){
 if(b.goalMouth!=null||alpha<=0)return;
 const y=b.y+size*.30*nativeY;
 groundBlot('#0a0d16',b.x+(b.x<W*.5?3:-3),y,size*.52,size*.214,.52*alpha*strength);
 groundBlot('#0a0d16',b.x,y,size*.31,size*.125,.30*alpha*strength);
}
function groundTrail(surface,edge,pal,opacity){
 const [gloss]=surface;if(edge.length<2||opacity<=0)return;
 // Reuse the real trail's taper and colour, including split, bank, and retire.
 // A small offset and vertically compressed cross section keep it on the floor.
 g.save();cropGround();
 g.translate(2,10*nativeY);
 g.globalCompositeOperation='multiply';g.fillStyle='#171c28';
 g.globalAlpha=(.11+.055*(1-gloss))*opacity;g.beginPath();traceTrailRibbon(g,edge,.55,.56);g.fill();
 g.globalCompositeOperation='screen';g.fillStyle=pal?.[0]??'#ffe4ae';
 g.globalAlpha=(.07+.21*gloss)*(pal?1:.76)*opacity;
 g.beginPath();traceTrailRibbon(g,edge,.72,.56);g.fill();
 g.fillStyle=pal?.[1]??'#ffeec1';g.globalAlpha=(.04+.17*gloss)*(pal?1:.69)*opacity;
 g.beginPath();traceTrailRibbon(g,edge,.31,.56);g.fill();g.restore();
}
function groundBallLight(surface,balls,fading){
 const [gloss]=surface;
 g.save();cropGround();g.globalCompositeOperation='screen';
 for(const b of balls)groundBallGlint(b,ballStampSize(b),paths.get(b.id)?.spin??0,1,gloss);
 for(const f of fading)groundBallGlint(f.b,f.size,f.spin,f.fade,gloss);
 g.restore();
}
function groundBallGlint(b,size,spin,alpha,gloss){
 if(b.goalMouth!=null||alpha<=0)return;
 const pal=superArt[b.special?.skill],y=b.y+size*.50*nativeY;
 const col=((Math.floor(spin*12/(2*Math.PI))%12)+12)%12;
 groundBlot(pal?.[0]??'#ffe5b4',b.x+2,y,size*(pal ? .85 : .65),size*.29,
  alpha*(.12+.31*gloss)*(pal?1:.63));
 if(!sharpImage(ballArt)||gloss<.35)return;
 g.globalAlpha=alpha*gloss*.23;
 g.drawImage(ballArt,col*64,0,64,64,b.x+2-size*.38,y-size*.085*nativeY,size*.76,size*.17*nativeY);
}
// Presentation-only camera: one strongest impulse, never cumulative.
const cameraWeights={wall:[.007,.155],bump:[.008,.155],bodyBump:[.011,.18],
 return:[.019,.215],volley:[.025,.235],superShot:[.034,.26]};
function soccerCameraPose(goal,impacts){
 if(goal&&goal.age>=GOAL_STRIKE&&goal.age<GOAL_STRIKE+.52){
  const t=goal.age-GOAL_STRIKE,u=t/.52;
  const zoom=.091*(.81+.19*Math.min(1,t/.043))*(1-u)**1.6;
  const x=Math.max(.20,Math.min(.80,goal.x/W)),y=goal.end?.135:.865;
  return cameraTransform(x,y,zoom,Math.sin(t*80)*zoom*.33,Math.cos(t*72)*zoom*.48*(goal.end?1:-1));
 }
 let score=0,active=null,zoom=0;
 for(const f of impacts){
  const profile=cameraWeights[f.kind];if(!profile||f.t>=profile[1])continue;
  const q=profile[0]*(1-f.t/profile[1])**2;
  if(q>score){score=q;active=f;zoom=q;}
 }
 if(!active)return null;
 const x=Math.max(.24,Math.min(.76,active.x/W)),y=Math.max(.23,Math.min(.77,active.y/H));
 return cameraTransform(x,y,zoom,Math.cos(active.t*105+active.id)*zoom*.46,Math.sin(active.t*92+1)*zoom*.42);
}
function cameraTransform(x,y,zoom,dx,dy){
 // Clamp at the current overscan margins. Shaking never reveals empty
 // strips at the viewport edges, even at the most off-center net contact.
 return {x,y,zoom:1+zoom,dx:Math.max(-zoom*(1-x),Math.min(zoom*x,dx)),
  dy:Math.max(-zoom*(1-y),Math.min(zoom*y,dy))};
}
function soccerFlashEnvelope(age){
 // Only one soft lift per goal contact. No recurring blink or pure-white
 // frame; keep the ball, field and time/controls legible.
 return age>=0&&age<.24?.20*Math.min(1,age/.025)*(1-age/.24)**1.65:0;
}
function resetSoccerCamera(){
 if(cameraActive){cameraWorld.style.transform='';cameraWorld.style.transformOrigin='';cameraActive=false;}
 if(flashRendered){goalScreen.style.opacity='0';flashRendered=false;}
}
function updateSoccerCamera(){
 if(paused||document.hidden||options.open||reducedMotion?.matches){flashHit=null;resetSoccerCamera();return;}
 const goal=netImpulse.reduce((first,hit)=>hit&&hit.age>=GOAL_STRIKE&&(!first||hit.age<first.age)?hit:first,null);
 const pose=soccerCameraPose(goal,impactFX);
 if(pose){
  cameraWorld.style.transformOrigin=pose.x*100+'% '+pose.y*100+'%';
  cameraWorld.style.transform='translate('+pose.dx*100+'%, '+pose.dy*100+'%) scale('+pose.zoom+')';
  cameraActive=true;
 }else if(cameraActive){cameraWorld.style.transform='';cameraWorld.style.transformOrigin='';cameraActive=false;}
 if(goal&&goal!==lastFlashCandidate){
  lastFlashCandidate=goal;
  const now=performance.now();
  if(!reducedTransparency?.matches&&now-lastScreenFlashAt>500&&goal.age-GOAL_STRIKE<.075){
   lastScreenFlashAt=now;flashHit={at:now,contactAge:goal.age-GOAL_STRIKE};
   goalScreen.style.background=goal.end?'#def3ff':'#ffe1d7';
  }
 }
 const flashAge=flashHit?(performance.now()-flashHit.at)/1000+flashHit.contactAge:1;
 const alpha=flashHit&&!reducedTransparency?.matches?soccerFlashEnvelope(flashAge):0;
 if(alpha||flashRendered){goalScreen.style.opacity=String(alpha);flashRendered=!!alpha;}
 if(flashHit&&flashAge>=.24)flashHit=null;
}
function render(){
 if(!restoreRenderTransform())return;
 // Clear the entire backing store even after an identity-transform frame.
 if(sharpImage(pitch))g.clearRect(0,0,W,H);else fallbackField();
 paintGoals();
 const t=state.phase==='kickoff'?0:Math.max(0,state.tick*DT-S.KICKOFF_HOLD);
 const visibleBalls=goldenBallId===null?state.balls:state.balls.filter(b=>b.id!==goldenBallId);
 const fading=retiredBalls.map(retiredBallPose);
 const zombiePoses=new Map(state.z.map(z=>[z,zombieTilt(z)]));
 const surface=pitchSurface[lastPitchId]??pitchSurface.park;
 groundShadows(surface,zombiePoses,visibleBalls,fading);
 groundBallLight(surface,visibleBalls,fading);
 const trailGlow=(fading.some(f=>f.path.length&&f.b.owner===null)||visibleBalls.some(b=>b.owner===null&&paths.get(b.id)?.path.length))?beginTrailLight():null;
 for(const f of fading)paintBall(f.b,trailGlow,f,surface);
 for(const b of visibleBalls)paintBall(b,trailGlow,null,surface);
 compositeTrailLight(trailGlow);
 const fieldBalls=[],occludedBalls=[];
 for(const b of visibleBalls)(ballBehindZombie(b,zombiePoses)?occludedBalls:fieldBalls).push(b);
 for(const b of occludedBalls)paintBallFace(b);
 for(const q of [...state.z,...state.keep].sort((a,b)=>a.y-b.y))actor(q,q.id<2,t,zombiePoses.get(q));
 drawSuperSupport();
 for(const f of fading)paintRetiredBall(f);
 for(const b of fieldBalls)paintBallFace(b);
 for(const p of pulses){
  g.save();g.globalAlpha=p.life*2.35;const r=p.r*(1.6-p.life*3);
  ring(p.x,p.y,r,r*.76,p.color,1.8);g.restore();
 }
 drawImpactFX();
 for(const q of sparks){g.globalAlpha=Math.min(1,q.age*3);g.fillStyle=q.color;g.fillRect(q.x,q.y,3,3)}
 g.globalAlpha=1;
 g.globalAlpha=1;scoreboard();paintGoalLetters();updateSoccerCamera();
}
// Original campaign hit bubbles, including the stepped trailing silhouette.
function drawImpactFX(){
 const im=matchImpact;
 if(!im)return;
 const size=im.naturalWidth/4;
 for(const f of impactFX){
  const variant=(f.id*7+(f.kind==='return'?2:f.kind==='wall'?7:0))%12;
  const sx=variant%4*size,sy=Math.floor(variant/4)*size;
  const exit=f.t>.201,shake=exit?0:Math.max(0,1-f.t/.165);
  const dir=Math.floor(f.t/.033)%2?-1:1,angle=(f.id%2?-.11:.11);
  const w=f.kind==='bonk'?46:f.kind==='superShot'?107:f.kind==='volley'?88:f.kind==='bodyBump'?66:f.kind==='wall'?65:74;
  g.save();g.translate(f.x+dir*9*shake,f.y+dir*6*shake);g.scale(1,nativeY);
  if(exit){
   g.save();g.rotate(angle);g.globalAlpha=.23;
   g.drawImage(im,sx,sy,size,size,-w*.415,-w*.415,w*.83,w*.83);g.restore();
  }
  g.rotate(angle+(exit?.42:dir*Math.PI/9*shake));if(exit)g.scale(.60,.60);
  g.drawImage(im,sx,sy,size,size,-w/2,-w/2,w,w);
  g.globalCompositeOperation='lighter';g.globalAlpha=.12;
  g.drawImage(im,sx,sy,size,size,-w/2,-w/2,w,w);g.restore();
 }
}
function trackBallPath(d,b,tick){
 // Charge is a distinct payload per return. Never repaint the old path in
 // the other keeper's colors or keep a charged trail after it wears off.
 if(d.charge!==b.special){d.path.length=0;d.charge=b.special;}
 if(b.owner!==null){d.path.length=0;return;}
 if(tick%2===0){d.path.push({x:b.x,y:b.y});if(d.path.length>12)d.path.shift();}
}
function frame(now){
 if(document.hidden){previous=0;acc=0;requestAnimationFrame(frame);return;}
 // revealMatch renders the prepared pitch before the veil opens. Do not
 // advance the match clock or ball while the veil still blocks controls.
 if(window.ZZScreenFX?.blocksGameplay?.()||embedded&&host('transition-blocked')===true){previous=now;acc=0;requestAnimationFrame(frame);return;}
 const dt=Math.min(.065,Math.max(0,(now-(previous||now))/1000));previous=now;
 if(resultHold>0&&state.z?.some(z=>z.cheer)&&!options.open){
  acc+=dt;
  while(acc>=DT){
   S.finishCelebration(state);acc-=DT;
   for(const e of state.events)if(e.id>seen){event(e);seen=e.id;}
  }
  for(let j=impactFX.length-1;j>=0;j--)if((impactFX[j].t+=dt)>.242)impactFX.splice(j,1);
 }
 if(resultHold>0&&!document.hidden&&!options.open){
  resultHold=Math.max(0,resultHold-dt);
  if(!resultHold){menu('end');nextMatchAt=RESULT_SECONDS;}
 }
 if(nextMatchAt>0&&!document.hidden&&!options.open){
  nextMatchAt=Math.max(0,nextMatchAt-dt);
  if(!nextMatchAt)start();
 }
 revealMatch();
 if(playing&&!paused){
  acc+=dt;
  while(acc>=DT&&playing){
   S.tick(state,[command()]);acc-=DT;
   for(const e of state.events){if(e.id>seen){event(e);seen=e.id}}
   if(state.phase==='end'){
    playing=false;recordMatchResult(state);
    const goldenStrike=state.overtime?scoredBalls.find(hit=>hit.age===0):null;
    if(goldenStrike){goldenBallId=goldenStrike.ballId;resultHold=GOAL_LABEL_SECONDS;}else{nextMatchAt=RESULT_SECONDS;menu('end');}
    if(goldenStrike&&state.z){
     for(const z of state.z)if(z.cheer)resultHold=Math.max(resultHold,(z.cheer.end-state.tick)*DT);
    }
    prepareMatch();break;
   }
   for(const b of state.balls){
    let d=paths.get(b.id);if(!d){d={path:[],spin:0,angle:Math.atan2(b.vy,b.vx),x:b.x,y:b.y};paths.set(b.id,d)}
    trackBallPath(d,b,state.tick);
    const dx=b.x-d.x,dy=b.y-d.y,rolled=Math.hypot(dx,dy);
    if(rolled>.12){d.spin+=Math.min(1.2,rolled/BALL_R);d.angle=Math.atan2(dy,dx);}
    d.x=b.x;d.y=b.y;d.visualScale=b.visualScale;
   }
   for(const id of paths.keys())if(!state.balls.some(b=>b.id===id))paths.delete(id);
  }
  for(let j=sparks.length-1;j>=0;j--){const q=sparks[j];q.age-=dt;if(q.age<=0)sparks.splice(j,1);else{q.x+=q.vx*dt;q.y+=q.vy*dt}}
  for(let j=impactFX.length-1;j>=0;j--){if((impactFX[j].t+=dt)>.242)impactFX.splice(j,1);}
  for(let j=pulses.length-1;j>=0;j--){if((pulses[j].life-=dt)<=0)pulses.splice(j,1)}
 }
 // Render-only clock continues through a golden-goal freeze, but not pause.
 if(!paused&&!document.hidden)for(let team=0;team<2;team++)keeperVictoryAge[team]+=dt;
 if(!paused&&!document.hidden){
  for(let j=retiredBalls.length-1;j>=0;j--)if((retiredBalls[j].age+=dt)>=RETIRE_SECONDS)retiredBalls.splice(j,1);
  for(let j=scoredBalls.length-1;j>=0;j--)if((scoredBalls[j].age+=dt)>=GOAL_VISUAL)scoredBalls.splice(j,1);
  for(let end=0;end<2;end++){
   if(netImpulse[end]?.age>=GOAL_VISUAL)netImpulse[end]=null;
   if(goalLabels[end]&&(goalLabels[end].age+=dt)>=GOAL_LABEL_SECONDS)goalLabels[end]=null;
  }
 }
 if(typeof syncSoccerMusic==='function')syncSoccerMusic();
 if(hasMatch)render();requestAnimationFrame(frame);
}
localize();updateSoccerMusicButton();if(embedded)initSound();start();requestAnimationFrame(frame);
})();
