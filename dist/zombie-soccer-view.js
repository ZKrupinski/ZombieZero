(() => {
'use strict';
const S=window.ZZSoccer,$=id=>document.getElementById(id),c=$('field'),g=c.getContext('2d');
const {W,H,DT,CX,CY,Y1,BALL_R}=S;
// Same presentation resolution as the default campaign; retain the neutral
// soccer sim coordinates and exact hit/goal positions without rescaling physics.
g.setTransform(c.width/W,0,0,c.height/H,0,0);
const params=new URLSearchParams(location.search),requested=params.get('lang');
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
let linked=null;
try{if(params.get('from')==='main')linked=JSON.parse(sessionStorage.getItem('zz-soccer-v654')||'null');}catch{}
const cast=Array.isArray(linked?.roster)?linked.roster.filter(h=>h&&Object.hasOwn(heroArt,h.id)):fallback;
const chosen=cast.find(h=>h.id===linked?.character)||fallback[0];
const rivals=cast.filter(h=>h.id!==chosen.id&&S.HERO_CLUB[h.id]!==S.HERO_CLUB[chosen.id]);
const matchRivals=rivals.length?rivals:fallback.filter(h=>h.id!==chosen.id&&S.HERO_CLUB[h.id]!==S.HERO_CLUB[chosen.id]);

const lang=(requested||navigator.language||'ko').toLowerCase().split('-')[0];
const teamWords={
 title:['Zombie Soccer','ゾンビサッカー'],home:['YOU','自分'],ready:['Kick off','キックオフ'],resume:['Resume','再開'],rematch:['Rematch','再戦'],pause:['Pause','一時停止'],paused:['Paused','一時停止'],win:['Victory','勝利'],lose:['Defeat','敗北'],draw:['Draw','引き分け'],
 intro1:['Bank it. Beat the other keeper.','壁に当てて、相手ゴールへ。'],intro2:['Zombie squads pass, tackle and sometimes trip.','ゾンビがパス、タックル、時々すっころぶ。'],rules:['2 × 2 min · 3 straight goals reset items','前後半2分 · 3連続ゴールでアイテムリセット'],pausedText:['The match is paused.','試合を一時停止しました。'],
 how:['Drag left/right · Two fingers to pause','左右にドラッグ・2本指で一時停止'],shots:['Returns','打ち返し'],banks:['Wall bounces','壁バウンド'],bumps:['Bumps','衝突'],none:['No item','アイテムなし'],power:['POWER BALL','パワーボール'],pierce:['PIERCE SHOT','貫通ショット'],multi:['TRIPLE BALL','トリプルボール'],bump:['BONK!','ドカッ！'],pierced:['ZIP!','スパッ！'],dribble:['IT TOOK THE BALL!','ボールを取った！'],surprise:['SURPRISE SHOT!','いきなりシュート！'],half:['SECOND HALF','後半開始'],reset:['3 STRAIGHT · RESET','3連続 · リセット'],serve:['SERVE','サーブ'],yourServe:['YOUR SERVE','自分のサーブ'],otherServe:['AI SERVE','AIのサーブ'],
 sndOn:['Sound on','音あり'],sndOff:['Sound off','消音'],save:['Save','セーブ'],teamPass:['PASS!','パス！'],tackle:['TACKLE!','タックル！'],receive:['ONE-TWO!','ワンツー！'],pass:['Passes','パス'],tackles:['Tackles','タックル'],fouls:['Fouls','ファウル'],fair:['Exhibition results do not affect your main game.','親善試合の結果は本編に影響しません。'],
 volley:['VOLLEY!','ボレー！'],goal:['GOAL!','ゴール！'],own:['OWN GOAL!','オウンゴール！'],foul:['Foul · Advantage','ファウル · アドバンテージ'],mishap:['WHOOPS!','うわっ！'],tumble:['PILEUP!','どたばた！'],whiff:['WHIFF!','空振り！'],wrong:['Wrong goal!','ゴールが逆だ！'],overtime:['Golden goal','ゴールデンゴール'],whistle:['Kickoff','キックオフ']
};
const tr=(k,ko)=>(lang==='en'?teamWords[k]?.[0]:lang==='ja'?teamWords[k]?.[1]:null)||ko;
document.documentElement.lang=['ko','en','ja'].includes(lang)?lang:'ko';
document.title=tr('title','좀비축구')+' | ZOMBIE ZERO';
$('sound').textContent=tr('sndOn','소리 켬');

const colors=['#8de2ff','#ffa18e'],fills=['#2588ac','#bc5660'];
const art=src=>Object.assign(new Image(),{src});
const pitch=art('./soccer-park-goals.webp?v=653'),ballArt=art('./soccer-ball.webp?v=653');
const goals=['home','away'].map(end=>art('./soccer-goal-'+end+'.webp?v=653')),netImpulse=[null,null];
const roster=art('./soccer-roster.webp?v=653'),zombies=art('assets/ip/v2/green_zombie.png');
const impactHD=art('assets/fx/impact-bursts-v457-approved.png'),impactSmall=art('assets/fx/impact-bursts-mono-v123.png');
const impactFX=[],zSize=[42,48,48,48,61,62,70,66];
let nativeY=1;
const refreshAspect=()=>{const {width,height}=c.getBoundingClientRect();if(width>0&&height>0)nativeY=Math.max(.50,Math.min(1.65,(width/W)/(height/H)));};
if(typeof ResizeObserver!=='undefined')new ResizeObserver(refreshAspect).observe(c);
const idle=art('assets/ip/hero-idle-v55.png'),attack=art('assets/ip/hero-attack-v55.png');
const keys=new Set(),banners=[],sparks=[],paths=new Map(),pulses=[],soundAt=new Map();
let match=[chosen,matchRivals[0]],state=S.make(492324,120,match),playing=false,paused=false,inputX=null,ptr=null,lastPointerX=0,serveDrag=false,queued=false,seen=0,previous=0,acc=0;
let muted=linked?.sound===false,ac=null,comicBeat=0,previousHUD='';
$('sound').textContent=muted?tr('sndOff','소리 끔'):tr('sndOn','소리 켬');
$('sound').setAttribute('aria-pressed',String(!muted));
const sheets=new Map();
function keeperSheets(id){
 const spec=heroArt[id]||heroArt.ace;if(typeof spec[0]==='number')return [idle,attack,spec[0]];
 if(!sheets.has(id))sheets.set(id,[...spec.map(f=>art('assets/ip/'+f)),-1]);
 return sheets.get(id);
}
match.forEach(h=>keeperSheets(h.id));
const skillColor={power:'#f5d470',pierce:'#ffe88a',multi:'#c0a5ff'},skillGlyph={power:'⚡',pierce:'➤',multi:'•••'};
const skillAtlas={power:'power',pierce:'pierce',multi:'triple'};
const soundSkill={power:'skillPower',pierce:'skillPierce',multi:'skillTriple'};
const skillTrail={power:['#964200','#ffb409','#ffff94'],pierce:['#c0ffff','#00b8ff','#1824be'],multi:['#6752b5','#a78bf5','#e5d7ff']};
const pops=[];
let sfxBank=null,sfxMaster=null,sfxVoices=0;
const root=document.documentElement,mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||/Android|iPhone|iPad/i.test(navigator.userAgent);
if(mobile)root.classList.add('soc-mobile');
let fullTried=false,fullPending=false;
const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
const appFull=()=>matchMedia('(display-mode: fullscreen)').matches&&!full();
function fitFull(){
 root.style.setProperty('--soc-vh',Math.round(window.visualViewport?.height||window.innerHeight)+'px');
 const on=!!full()||appFull(),button=$('fullscreen'),label=on?(lang==='ja'?'全画面を終了':lang==='en'?'Exit fullscreen':'전체화면 닫기'):(lang==='ja'?'全画面':lang==='en'?'Fullscreen':'전체화면');
 button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',label);button.title=label;
}
async function screen(explicit=false){
 if(fullPending||appFull()||(!explicit&&(!mobile||fullTried||full())))return false;
 if(!explicit)fullTried=true;
 const leave=!!full(),fn=leave?(document.exitFullscreen||document.webkitExitFullscreen):(root.requestFullscreen||root.webkitRequestFullscreen);
 if(typeof fn!=='function'){fitFull();return false}
 fullPending=true;
 try{await fn.call(leave?document:root,...(leave?[]:[{navigationUI:'hide'}]));return true}
 catch{return false}finally{fullPending=false;fitFull()}
}
$('fullscreen').onclick=()=>{void screen(true)};
document.addEventListener('fullscreenchange',fitFull);
document.addEventListener('webkitfullscreenchange',fitFull);
window.addEventListener('resize',fitFull);window.visualViewport?.addEventListener('resize',fitFull);fitFull();
const skillName=k=>tr(k,{power:'파워볼',pierce:'관통샷',multi:'트리플볼'}[k]);
function initSound(){
 if(muted)return;
 try{
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
   sfxMaster=ac.createGain();sfxMaster.gain.value=.39;sfxMaster.connect(ac.destination);
   window.ZZAudioFXBank?.render(ac).then(bank=>{sfxBank=bank}).catch(()=>{});
  }
  if(ac.state==='suspended')void ac.resume().catch(()=>{});
 }catch{}
}
function originalCue(name,seed){
 const b=sfxBank?.[name];
 if(!b||sfxVoices>=6)return false;
 const source=ac.createBufferSource();source.buffer=Array.isArray(b)?b[seed%b.length]:b;
 source.connect(sfxMaster);sfxVoices++;source.onended=()=>{sfxVoices--;source.disconnect()};source.start();return true;
}
function cue(type,kind=null,seed=0){
 if(muted||!ac||ac.state!=='running')return;
 const quiet=['wall','bump','return','pierced','volley','teamPass','tackle','receive'].includes(type);
 if(ac.currentTime-(soundAt.get(type)??-10)<(quiet?.11:.22))return;
 soundAt.set(type,ac.currentTime);
 const main=type==='skill'?soundSkill[kind]:type==='pickup'?'confirm':type==='return'?kind==='power'?'powerhit':kind==='pierce'?'pierceHit':'hit':type==='pierced'?'pierceHit':type==='volley'?'powerhit':type==='bump'?'trashHit':type==='wall'||type==='teamPass'||type==='receive'?'hit':type==='tackle'?'trashHit':null;
 if(main&&originalCue(main,seed))return;
 const patterns={whistle:[920,1180],half:[680,890],reset:[485,410,295],serve:[290,490],wall:[444],bump:[154,93],return:[220,358],pierced:[567,844],teamPass:[311,477],receive:[467],tackle:[96,53],pickup:[494,698],skill:[331,660,880],dribble:[230,330],surprise:[312,158],goal:[392,523,659,784],own:[587,392,294],tumble:[308,198,117],whiff:[481,202],overtime:[555,800,1000],end:[840,630,450]};
 const f=patterns[type];if(!f)return;
 f.forEach((hz,i)=>{const t=ac.currentTime+.069*i,o=ac.createOscillator(),amp=ac.createGain();o.type=quiet?'triangle':'sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*((type==='mishap'||type==='whiff'||type==='tumble')?.67:.94),t+.077);amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(type==='goal'?.082:quiet?.026:.048,t+.011);amp.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(amp);amp.connect(ac.destination);o.start(t);o.stop(t+.13);});
}
const bullet=(tag,text)=>text?tag+' · '+text:tag;
function menu(mode){
 $('overlay').hidden=mode==='play';
 $('match-status').hidden=mode==='intro';
 $('play').textContent=mode==='intro'?tr('ready','킥오프'):mode==='pause'?tr('resume','계속하기'):tr('rematch','다시 경기');
 $('tag').textContent=mode==='pause'?'PAUSED':mode==='end'?'FULL TIME':'ZOMBIE ZERO / ARCADE RALLY';
 $('headline').textContent=mode==='pause'?tr('paused','잠깐 쉬어요'):mode==='end'?state.score[0]===state.score[1]?tr('draw','무승부'):state.score[0]>state.score[1]?tr('win','승리'):tr('lose','패배'):tr('title','좀비축구');
 $('caption').replaceChildren();
 const lines=mode==='end'?[state.score.join(' : '),tr('pass','패스')+' '+state.stats.passes.join(' : ')+' · '+tr('tackles','태클')+' '+state.stats.tackles.join(' : ')]:mode==='pause'?[tr('pausedText','경기는 그대로 멈춰 있어요.')]:[tr('intro1','벽에 튕겨, 상대 골문을 노려라.'),tr('intro2','좀비들이 패스하고, 태클하고, 가끔 넘어진다.'),tr('rules','전·후반 각 2분 · 3연속 골이면 리셋')];
 lines.forEach((l,i)=>{if(i)$('caption').append(document.createElement('br'));$('caption').append(document.createTextNode(l))});
 $('note').textContent=mode==='intro'?tr('how','좌우 드래그 · 두 손가락으로 일시정지'):mode==='end'?tr('fair','친선 경기 결과는 본편 진행에 영향을 주지 않아요.'):'';
}
function start(){
 if(paused){pause(false);return}
 void screen();initSound();
 match=[chosen,matchRivals[Math.floor(Math.random()*matchRivals.length)]];
 match.forEach(h=>keeperSheets(h.id));
 state=S.make(Math.floor(Math.random()*4294967295)||1,120,match);
 seen=0;paths.clear();netImpulse.fill(null);pops.length=pulses.length=sparks.length=banners.length=impactFX.length=0;acc=0;comicBeat=0;queued=false;inputX=null;ptr=null;serveDrag=false;keys.clear();playing=true;paused=false;menu('play');c.focus({preventScroll:true});
}
function pause(force){
 if(!playing||state.phase==='end')return;
 paused=force??!paused;keys.clear();inputX=null;ptr=null;serveDrag=false;queued=false;acc=0;menu(paused?'pause':'play');
 if(!paused){initSound();c.focus({preventScroll:true})}
}
$('play').onclick=start;
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?tr('sndOff','소리 끔'):tr('sndOn','소리 켬');$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)initSound()};
const plays=new Set(['ArrowLeft','ArrowRight','KeyA','KeyD']);
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){e.preventDefault();pause();return;}
 if(!playing||paused)return;
 if(e.code==='Space'&&state.restart?.team===0&&e.target.tagName!=='BUTTON'){
  e.preventDefault();if(!e.repeat){queued=true;initSound();}return;
 }
 if(plays.has(e.code)){e.preventDefault();inputX=null;keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>pause(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
const touchZone=c.parentElement,pinned=x=>Math.max(S.X0+24,Math.min(S.X1-24,x));
function slide(e){
 const r=c.getBoundingClientRect();
 inputX=pinned((inputX??state.keep[0].x)+(e.clientX-lastPointerX)*W/(r.width||W));lastPointerX=e.clientX;
}
touchZone.onpointerdown=e=>{
 if(!playing||paused||e.button!==0||e.target.closest('button,a'))return;
 if(ptr!==null){if(e.pointerType==='touch'&&e.pointerId!==ptr)pause(true);return;}
 ptr=e.pointerId;keys.clear();lastPointerX=e.clientX;inputX=state.keep[0].x;serveDrag=state.restart?.team===0;
 e.preventDefault();touchZone.setPointerCapture(ptr);initSound();
};
touchZone.onpointermove=e=>{
 if(!playing||paused)return;
 if(e.pointerId===ptr){slide(e);e.preventDefault();}
 else if(ptr===null&&e.pointerType==='mouse'&&!keys.size&&e.target===c){
  const r=c.getBoundingClientRect();inputX=pinned((e.clientX-r.left)*W/(r.width||W));
 }
};
touchZone.onpointerup=e=>{
 if(e.pointerId!==ptr)return;
 slide(e);ptr=null;
 if(serveDrag&&state.restart?.team===0)queued=true;
 serveDrag=false;
};
touchZone.onlostpointercapture=touchZone.onpointercancel=e=>{if(e.pointerId===ptr){ptr=null;serveDrag=false;inputX=null;}};
function command(){const on=(a,b)=>Number(keys.has(a)||keys.has(b));return inputX!==null?{x:inputX,serve:queued}:{dx:on('ArrowRight','KeyD')-on('ArrowLeft','KeyA'),serve:queued};}
function event(e){
 const words={teamPass:'패스!',tackle:'태클!',receive:'받았다!',volley:'발리슛!',goal:'골!',own:'자책골!',tumble:'우당탕!',whiff:'헛발질!',dribble:'공을 잡았다고?!',surprise:'깜짝 슛!',overtime:'골든골',whistle:'랠리 시작',half:'후반 시작',reset:'3연속 · 리셋',serve:'서브!'};
 const text=e.type==='skill'?skillName(e.skill)+'!':words[e.type]&&tr(e.type,words[e.type]);cue(e.type,e.skill,e.id);
 if(e.type==='wall'||e.type==='return'||e.type==='bump'||e.type==='pierced'||e.type==='volley'||e.type==='tackle'){
  const x=Math.max(36,Math.min(W-36,e.x)),y=Math.max(31,Math.min(H-31,e.y));
  impactFX.push({x,y,t:0,id:e.id,kind:e.type,skill:e.skill});if(impactFX.length>36)impactFX.shift();
 }
 if(e.type==='pickup'&&e.skill){
  pops.push({x:e.x,y:e.y,k:e.skill,t:0,life:.62});if(pops.length>8)pops.shift();
 }
 if(e.type==='goal'||e.type==='own'){
  const end=e.y<CY?1:0;
  netImpulse[end]={age:0,x:e.x,lane:e.x<CX-31?0:e.x>CX+31?2:1};
 }
 if(['goal','own','return','volley'].includes(e.type))comicBeat=e.type==='return'||e.type==='volley'?.15:.43;
 if(text){
  const big=['goal','own','whistle','overtime','half','reset'].includes(e.type);
  const show=big||!banners.some(b=>!b.big&&b.life>.39&&Math.hypot(b.x-e.x,b.y+42-e.y)<96);
  if(show){if(big)banners.length=0;banners.push({text,x:big?CX:Math.max(100,Math.min(W-100,e.x)),y:big?CY-87:Math.max(25,e.y-39),life:big?.82:.69,age:0,big,team:e.team,type:e.type,tilt:e.id%2?-.10:.10,skill:e.skill});if(banners.length>6)banners.shift()}
 }
 if(['wall','bump','pierced','pickup','goal','own','return','tumble','whiff','skill','volley','teamPass','tackle','receive'].includes(e.type)){
  const n=e.type==='goal'||e.type==='own'?16:e.type==='wall'?5:e.type==='tumble'||e.skill?10:6;
  const color=skillColor[e.skill]||colors[e.team]||'#ffe2a0';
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
function actor(p,keeper,t){
 g.save();g.translate(p.x,p.y);g.scale(1,nativeY);
 const col=colors[p.team],rz=keeper?25:Math.max(13,p.r);
 const lunge=state.volley?.z===p.id&&!keeper;
 if(lunge){
  const tick=state.tick,until=state.volley.prep,pre=tick<until;
  if(pre){
   ring(0,2,17+(until-tick)*1.1,8,'#ffde80',1.8);
   g.fillStyle='#fff2a3';g.fillRect(-1,-(zSize[p.kind]+9),3,9);g.fillRect(-1,-(zSize[p.kind]-3),3,3);
  } else {ring(0,4,Math.max(12,p.r),8,'#f8e7a89a',2);g.translate(0,-5);}
 }
 ring(2,5,rz,keeper?10:7,'#0e1c247d',0);
 if(!keeper){
  const lit=state.balls.some(b=>b.owner===p.id||b.pass?.to===p.id);
  ring(0,5,p.r-1,5,lit?col:col+'92',lit?2:1.4);
 }
 if(keeper&&p.armed)ring(0,4,33,13,skillColor[p.armed],3);
 if(keeper&&p.hit>0){ring(0,3,31+p.hit*19,13+p.hit*7,p.team?'#ffc0aa82':'#a3ecff89',2)}
 if(!keeper&&p.fall>0){
  const fall=Math.sin(Math.min(Math.PI/2,p.fall*2.8)),sign=p.id%2?-1:1;
  g.translate(sign*7*fall,-3*fall);g.rotate(sign*1.06*fall);g.scale(1+fall*.13,1-fall*.13);
 }else if(!keeper&&p.wind){
  const load=Math.max(0,1-p.wind.t/p.wind.life);
  g.translate(0,3*load);g.rotate((p.wind.x<p.x?1:-1)*(.11+load*.26));g.scale(1+load*.21,1-load*.19);
 }
 if(keeper){
  const [idleSheet,strikeSheet,row]=keeperSheets(match[p.team].id),busy=p.hit>0;
  const im=busy&&sharpImage(strikeSheet)?strikeSheet:idleSheet;
  const frame=busy?Math.min(7,Math.floor((.18-p.hit)*39+1)):Math.floor(t*7+p.team*3)%8;
  if(sharpImage(im)){
   if(p.team)g.scale(-1,1);
   const sx=(row>=0?frame:frame%4)*192,sy=(row>=0?row:Math.floor(frame/4))*192;
   g.drawImage(im,sx,sy,192,192,-41,-58,82,80);
   if(p.team)g.scale(-1,1);
  }
  else {g.fillStyle=fills[p.team];g.fillRect(-19,-18,38,24);g.fillStyle=col;g.fillRect(-15,-16,30,5);g.fillStyle='#f6d9b2';g.fillRect(-8,-32,16,14)}
  if(p.bag.length||p.armed){let x=-p.bag.length*8;for(const k of [p.armed,...p.bag])if(k){ring(x,34,5,4,skillColor[k],0);x+=13}}
 }else{
  const vx=p.tx-p.x,pose=(p.stun||lunge)&&p.kind!==3?3:Math.abs(vx)<10?0:vx<0?1:2;
  const f=Math.floor(t*(p.stun?5:7.2)+p.id*1.73)%4;
  if(sharpImage(roster)){
   const k=p.kind??0,n=83;
   g.drawImage(roster,f*96,(k*4+pose)*96,96,96,-n/2,-n*.80,n,n);
  }else if(sharpImage(zombies))g.drawImage(zombies,f*256,0,128,128,-24,-42,48,47);
  else {g.fillStyle='#81aa64';g.fillRect(-10,-27,20,19);g.fillStyle='#d0d7a4';g.fillRect(-8,-12,16,12);g.fillStyle='#304336';g.fillRect(-5,-22,3,3);g.fillRect(3,-22,3,3);}
 }
 g.restore();
}
function itemArtwork(ctx,k,x,y,size){
 const pack=window.ZZItemIcons,idx=pack?.keys.indexOf(skillAtlas[k])??-1;
 if(pack?.ready&&idx>=0){
  ctx.drawImage(pack.image,idx*128,0,128,128,x-size/2,y-size/2,size,size);
 }else{
  ctx.save();ctx.fillStyle='#172637';ctx.fillRect(x-size*.4,y-size*.4,size*.8,size*.8);
  ctx.fillStyle=skillColor[k];ctx.font='950 '+Math.ceil(size*.43)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(skillGlyph[k],x,y);ctx.restore();
 }
}
function showItem(i,t){
 const col=colors[i.team],y=i.y+Math.sin(t*3+i.phase)*3;
 const age=Math.max(0,t-i.spawn*DT);
 // Existing 46px falling-item bitmap, plus a team ring to make the home drop unmistakable.
 ring(i.x,i.y+13,25,6,'#101b2990',0);
 ring(i.x,i.y+3,24,24,col+'a6',2);
 if(age<1.35){g.save();g.globalAlpha=(1-age/1.35)*.62;ring(i.x,i.y,25+age*24,25+age*24,col,2.1);g.restore()}
 g.save();g.translate(i.x,y);g.scale(1,nativeY);g.rotate(Math.sin(t*3+i.phase)*.055);itemArtwork(g,i.kind,0,0,46);g.restore();
}
function originalItemPops(){
 // Same pickup lifeline as the main game: 0.62s, additive ring, original
 // crate artwork rises and grows, with six fading square particles.
 for(const f of pops){
  const t=Math.min(1,f.t/f.life),fade=Math.pow(1-t,1.3),color=skillColor[f.k];
  g.save();g.translate(f.x,f.y-18*t);g.globalCompositeOperation='lighter';g.globalAlpha=.5*fade;
  ring(0,0,12+28*t,12+28*t,color,2.4*(1-t)+.6);
  g.globalCompositeOperation='source-over';g.globalAlpha=fade;
  itemArtwork(g,f.k,0,-4-t*16,18+15*Math.sin(t*Math.PI));
  g.fillStyle=color;
  for(let i=0;i<6;i++){const a=i*Math.PI/3+.25,r=12+33*t;g.fillRect(Math.cos(a)*r-2,Math.sin(a)*r-2,4,4)}
  g.restore();
 }
}
function paintBall(b){
 const path=paths.get(b.id)?.path??[];
 if(path.length<2)return;
 const ramp=skillTrail[b.kind],scale=b.boost>0?1.22:1;
 for(let pass=0;pass<(ramp?2:1);pass++){
  g.save();g.lineCap='round';g.lineJoin='round';if(ramp)g.globalCompositeOperation='lighter';
  for(let j=1;j<path.length;j++){
   const a=j/path.length,p=path[j-1],q=path[j];
   const dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy);if(l>34||l<.2)continue;
   if(pass===1){
    const side=b.kind==='pierce'&&j<path.length-1?(j%3-1)*1.7:0;
    g.globalAlpha=a*.54;g.strokeStyle=b.kind==='pierce'?'#d9fdff':ramp[2];g.lineWidth=1.4;
    g.beginPath();g.moveTo(p.x+dy/l*side,p.y-dx/l*side);g.lineTo(q.x-dy/l*side,q.y+dx/l*side);g.stroke();
   }else{
    g.globalAlpha=.13+a*(ramp?.59:.43);g.strokeStyle=ramp?(a<.34?ramp[0]:a<.84?ramp[1]:ramp[2]):'#ffe79e';
    g.lineWidth=(1.3+a*(ramp?10:5.5))*scale;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke();
   }
  }
  g.restore();
 }
}
function ballStamp(x,y,spin,angle,size=27){
 if(!sharpImage(ballArt)){
  ring(x,y,size*.45,size*.45,'#f3eee0',0);ring(x,y,size*.17,size*.17,'#1b334c',0);return;
 }
 const col=((Math.floor(spin*12/(2*Math.PI))%12)+12)%12;
 g.save();g.translate(x,y);g.scale(1,nativeY);g.rotate(angle);
 g.drawImage(ballArt,col*64,0,64,64,-size/2,-size/2,size,size);
 g.restore();
}
function paintBallFace(b){
 const d=paths.get(b.id),col=skillTrail[b.kind]?.[1];
 ring(b.x+3,b.y+7,12,6,'#0e1c2490',0);
 if(col)ring(b.x,b.y,BALL_R+5,BALL_R+5,col+'84',2.5);
 ballStamp(b.x,b.y,d?.spin??0,d?.angle??0);
}
function paintGoals(){
 for(let end=0;end<2;end++){
  const y=end?S.Y0:Y1,net=goals[end],hit=netImpulse[end];
  if(!sharpImage(net)){
   const j=end?-22:22;g.strokeStyle=colors[end];g.lineWidth=4;
   g.beginPath();g.moveTo(S.G0,y);g.lineTo(S.G0+4,y+j);g.lineTo(S.G1-4,y+j);g.lineTo(S.G1,y);g.stroke();continue;
  }
  // A goal already counted in the sim keeps a short visual copy: the
  // same ball crosses the opening, strikes the back net, and drops inside.
  if(hit&&hit.age<.43){
   const side=end?-1:1,travel=hit.age<.113?4+33*Math.pow(hit.age/.113,.78):37-12*(1-Math.exp(-(hit.age-.113)*18));
   const depth=travel-(2.3+Math.sin(hit.age*12)*2.5),x=hit.x+7*Math.sin(Math.min(1,hit.age/.19)*.92);
   g.save();g.globalAlpha=Math.min(1,(.43-hit.age)/.12);
   ring(x+2,y+side*travel+4,9,4,'#101b24a0',0);
   ballStamp(x,y+side*depth,hit.age*28,side*1.57,25);
   g.restore();
  }
  const col=hit&&hit.age>=.10?Math.min(7,Math.floor((hit.age-.10)/.058)+1):0;
  g.drawImage(net,col*496,(hit?.lane??1)*256,496,256,CX-124,y-64,248,128);
 }
}
// A compact broadcast bug outside the left edge of the goal mouth.
function scoreboard(){
 if($('match-status').hidden)return;
 const sec=Math.max(0,Math.ceil(state.time-1e-7)),clock=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
 const phase=state.overtime?'GG':state.half===1?'1H':'2H',labels=state.clubs.map(i=>S.CLUBS[i].code);
 const line=labels[0]+' '+state.score[0]+' : '+state.score[1]+' '+labels[1]+' · '+phase+' '+(state.overtime?'':clock);
 if(previousHUD!==line){$('match-status').textContent=line;previousHUD=line;}
 g.save();g.translate(8,9);g.scale(1,nativeY);g.textBaseline='middle';
 g.fillStyle='#0c1525f5';g.beginPath();g.roundRect(0,0,122,46,5);g.fill();
 g.fillStyle='#294159';g.fillRect(0,24,122,1);
 g.fillStyle='#1b4559';g.fillRect(0,0,42,24);
 g.fillStyle='#6b3036';g.fillRect(80,0,42,24);
 g.fillStyle=colors[0];g.fillRect(0,22,42,2);
 g.fillStyle=colors[1];g.fillRect(80,22,42,2);
 g.textAlign='center';g.font='900 12px system-ui,sans-serif';
 g.fillStyle='#f0f6fd';g.fillText(labels[0],21,12);g.fillText(labels[1],101,12);
 g.font='1000 13px system-ui,sans-serif';g.fillText(state.score.join('–'),61,12,35);
 g.fillStyle=state.overtime?'#ffdb77':'#9be18e';g.fillRect(8,33,5,5);
 g.textAlign='left';g.font='850 10px system-ui,sans-serif';g.fillText(phase,18,36);
 g.textAlign='right';g.font='900 14px ui-monospace,monospace';g.fillStyle='#fff1c9';
 g.fillText(state.overtime?'GOLDEN':clock,114,36);g.restore();
}
function render(){
 if(sharpImage(pitch))g.drawImage(pitch,0,0,W,H);else fallbackField();
 paintGoals();
 const t=state.tick*DT;
 for(const i of state.items)showItem(i,t);
 for(const b of state.balls)paintBall(b);
 for(const q of [...state.z,...state.keep].sort((a,b)=>a.y-b.y))actor(q,q.id<2,t);
 for(const b of state.balls)paintBallFace(b);
 if(state.restart){
  const k=state.keep[state.restart.team],text=tr('serve','서브');
  g.save();g.font='900 14px system-ui';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(text).width+23,x=Math.max(w/2+5,Math.min(W-w/2-5,k.x)),y=k.y+(k.team?86:-83);
  g.fillStyle='#172636f5';g.fillRect(x-w/2,y-12,w,24);
  g.strokeStyle=colors[k.team];g.lineWidth=1.8;g.strokeRect(x-w/2,y-12,w,24);
  g.fillStyle=colors[k.team];g.fillText(text,x,y);g.restore();
 }
 for(const p of pulses){
  g.save();g.globalAlpha=p.life*2.35;const r=p.r*(1.6-p.life*3);
  ring(p.x,p.y,r,r*.76,p.color,1.8);g.restore();
 }
 originalItemPops();
 drawImpactFX();
 for(const q of sparks){g.globalAlpha=Math.min(1,q.age*3);g.fillStyle=q.color;g.fillRect(q.x,q.y,3,3)}
 g.globalAlpha=1;
 for(const b of banners){
  if(b.life<=0)continue;
  g.save();g.globalAlpha=Math.min(1,b.life*4);
  const center=b.big?b.y:b.y-(1-b.life)*11;
  const pop=Math.min(1,b.age/.12),size=.77+.23*pop+.16*Math.sin(Math.PI*pop);
  g.translate(b.x,center);g.scale(1,nativeY);g.rotate(b.big?-.04:b.tilt);g.scale(size,size);
  const comedy=['whiff','tumble','bump','pierced','dribble','surprise'].includes(b.type);
  const style=b.big?'1000 38px system-ui':comedy?'1000 18px system-ui':'900 16px system-ui';
  g.font=style;g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(b.text).width+(b.big?38:24),h=b.big?27:17;
  g.beginPath();g.moveTo(-w/2+7,-h);g.lineTo(w/2,-h+4);g.lineTo(w/2-5,h-2);
  g.lineTo(12,h);if(!b.big){g.lineTo(3,h+9);g.lineTo(-2,h);}g.lineTo(-w/2,h-4);g.closePath();
  const edge=skillColor[b.skill]||(comedy?'#ffc46e':colors[b.team]??'#fff0ae');
  g.lineWidth=b.big?3:2;g.strokeStyle=edge;g.fillStyle='#112435ee';g.fill();g.stroke();
  g.fillStyle=comedy?'#ffe3a0':edge;g.fillText(b.text,0,-1);g.restore();
 }
 g.globalAlpha=1;scoreboard();
}
// Original campaign hit bubbles, including the stepped trailing silhouette.
function drawImpactFX(){
 const im=sharpImage(impactHD)?impactHD:sharpImage(impactSmall)?impactSmall:null;
 if(!im)return;
 const size=im.naturalWidth/4;
 for(const f of impactFX){
  const variant=(f.id*7+(f.kind==='return'?2:f.kind==='wall'?7:0))%12;
  const sx=variant%4*size,sy=Math.floor(variant/4)*size;
  const exit=f.t>.201,shake=exit?0:Math.max(0,1-f.t/.165);
  const dir=Math.floor(f.t/.033)%2?-1:1,angle=(f.id%2?-.11:.11);
  const w=(f.skill==='power'||f.kind==='volley')?88:f.kind==='wall'?65:74;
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
function frame(now){
 const dt=Math.min(.065,(now-(previous||now))/1000);previous=now;
 if(playing&&!paused){
  acc+=dt;
  while(acc>=DT&&playing){
   S.tick(state,[command()]);queued=false;acc-=DT;
   for(const e of state.events){if(e.id>seen){event(e);seen=e.id}}
   if(state.phase==='end'){playing=false;menu('end');break}
   for(const b of state.balls){
    let d=paths.get(b.id);if(!d){d={path:[],spin:0,angle:Math.atan2(b.vy,b.vx),x:b.x,y:b.y};paths.set(b.id,d)}
    if(state.tick%2===0){if(b.owner===null){d.path.push({x:b.x,y:b.y});if(d.path.length>(b.kind||b.boost>0?13:10))d.path.shift()}else d.path.length=0;}
    const dx=b.x-d.x,dy=b.y-d.y,rolled=Math.hypot(dx,dy);
    if(rolled>.12){d.spin+=Math.min(1.2,rolled/BALL_R);d.angle=Math.atan2(dy,dx);}
    d.x=b.x;d.y=b.y;
   }
   for(const id of paths.keys())if(!state.balls.some(b=>b.id===id))paths.delete(id);
  }
  for(let j=sparks.length-1;j>=0;j--){const q=sparks[j];q.age-=dt;if(q.age<=0)sparks.splice(j,1);else{q.x+=q.vx*dt;q.y+=q.vy*dt}}
  comicBeat=Math.max(0,comicBeat-dt);
  for(let j=pops.length-1;j>=0;j--){if((pops[j].t+=dt)>=pops[j].life)pops.splice(j,1);}
  for(let j=impactFX.length-1;j>=0;j--){if((impactFX[j].t+=dt)>.242)impactFX.splice(j,1);}
  for(let j=pulses.length-1;j>=0;j--){if((pulses[j].life-=dt)<=0)pulses.splice(j,1)}
  for(let j=banners.length-1;j>=0;j--){banners[j].life-=dt;banners[j].age+=dt;if(banners[j].life<=0)banners.splice(j,1)}
 }
 if(!paused)for(let end=0;end<2;end++){const hit=netImpulse[end];if(hit&&(hit.age+=dt)>.52)netImpulse[end]=null;}
 render();requestAnimationFrame(frame);
}
menu('intro');render();requestAnimationFrame(frame);
})();
