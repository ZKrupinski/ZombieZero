(() => {
'use strict';
const S=window.ZZSoccer,$=id=>document.getElementById(id),c=$('field'),g=c.getContext('2d');
const {W,H,DT,CX,CY,Y1,BALL_R,DIVE_TIME}=S;
const names=['ACE','RUBY','RIA'];
const requested=new URLSearchParams(location.search).get('lang');
const lang=(requested||navigator.language||'ko').toLowerCase().split('-')[0];
const teamWords={
 title:['Zombie Soccer','ゾンビサッカー'],home:['YOU','自分'],ready:['Kick off','キックオフ'],resume:['Resume','再開'],rematch:['Rematch','再戦'],pause:['Pause','一時停止'],paused:['Paused','一時停止'],win:['Victory','勝利'],lose:['Defeat','敗北'],draw:['Draw','引き分け'],
 intro1:['Your goal. Your job.','ゴールは自分で守れ。'],intro2:['Teamwork? They’re zombies.','チームワーク？ 相手はゾンビだ。'],pausedText:['The match is paused.','試合を一時停止しました。'],
 how:['Move: arrows or drag · Dive: Space','移動：矢印キー／ドラッグ · ダイブ：Space'],move:['Arrows / WASD / Drag','矢印キー / WASD / ドラッグ'],dive:['Dive','ダイブ'],
 sndOn:['Sound on','音あり'],sndOff:['Sound off','消音'],save:['Save','セーブ'],pass:['Passes','パス'],fouls:['Fouls','ファウル'],fair:['Exhibition results do not affect your main game.','親善試合の結果は本編に影響しません。'],
 goal:['GOAL!','ゴール！'],own:['OWN GOAL!','オウンゴール！'],foul:['Foul · Advantage','ファウル · アドバンテージ'],mishap:['WHOOPS!','うわっ！'],tumble:['PILEUP!','どたばた！'],whiff:['WHIFF!','空振り！'],wrong:['Wrong goal!','ゴールが逆だ！'],overtime:['Golden goal','ゴールデンゴール'],whistle:['Kickoff','キックオフ']
};
const tr=(k,ko)=>(lang==='en'?teamWords[k]?.[0]:lang==='ja'?teamWords[k]?.[1]:null)||ko;
document.documentElement.lang=['ko','en','ja'].includes(lang)?lang:'ko';
document.title=tr('title','좀비축구')+' | ZOMBIE ZERO';
document.querySelector('.top strong').textContent=tr('title','좀비축구');
document.querySelector('.controls small').textContent=tr('move','방향키 / WASD / 드래그');
$('sound').textContent=tr('sndOn','소리 켬');

const colors=['#8de2ff','#ffa18e'],fills=['#2588ac','#bc5660'];
const art=src=>Object.assign(new Image(),{src});
const pitch=art('./zombie-soccer-pitch.webp?v=645'),zombies=art('assets/ip/v2/green_zombie.png');
const idle=art('assets/ip/hero-idle-v55.png'),attack=art('assets/ip/hero-attack-v55.png');
const keys=new Set(), banners=[], sparks=[], trail=[];
let state=S.make(),playing=false,paused=false,pick=0,other=1,input=null,ptr=null,queued=false,seen=0,previous=0,acc=0,lastHud='',lastKick=-1,lastBall=null;
let muted=false,ac=null,ballSpin=0,comicBeat=0;
function initSound(){if(muted)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')void ac.resume().catch(()=>{})}catch{}}
function cue(type){
 if(muted||!ac||ac.state!=='running')return;
 const patterns={whistle:[920,1180],pass:[380],shot:[148,100],save:[250,470],goal:[392,523,659,784],own:[587,392,294],foul:[1070,880],mishap:[306,173],tumble:[308,198,117],whiff:[481,202],wrong:[292,220],overtime:[555,800,1000],end:[840,630,450]};
 const f=patterns[type];if(!f)return;
 f.forEach((hz,i)=>{const t=ac.currentTime+.069*i,o=ac.createOscillator(),amp=ac.createGain();o.type=type==='shot'?'triangle':'sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*((type==='mishap'||type==='whiff'||type==='tumble')?.67:.94),t+.077);amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(type==='goal'?.082:type==='pass'?.026:.048,t+.011);amp.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(amp);amp.connect(ac.destination);o.start(t);o.stop(t+.13);});
}
function updateTeams(){$('home-label').textContent=tr('home','내 팀')+' · '+names[pick];$('away-label').textContent=names[other]+' · AI'}
const bullet=(tag,text)=>text?tag+' · '+text:tag;
function menu(mode){
 $('overlay').hidden=mode==='play';
 $('cast').hidden=mode==='pause';
 $('pause').disabled=mode==='intro'||mode==='end';
 $('pause').textContent=mode==='pause'?tr('resume','재개'):tr('pause','정지');
 $('play').textContent=mode==='intro'?tr('ready','킥오프'):mode==='pause'?tr('resume','계속하기'):tr('rematch','다시 경기');
 $('tag').textContent=mode==='pause'?'PAUSED':mode==='end'?'FULL TIME':'ZOMBIE ZERO / EXHIBITION';
 $('headline').textContent=mode==='pause'?tr('paused','잠깐 쉬어요'):mode==='end'?state.score[0]===state.score[1]?tr('draw','무승부'):state.score[0]>state.score[1]?tr('win','승리'):tr('lose','패배'):tr('title','좀비축구');
 $('caption').replaceChildren();
 const lines=mode==='end'?[state.score.join(' : '),bullet(tr('save','선방')+' '+state.stats.save,tr('pass','패스')+' '+state.stats.pass+' · '+tr('fouls','반칙')+' '+state.stats.foul)]:mode==='pause'?[tr('pausedText','경기는 그대로 멈춰 있어요.')]:[tr('intro1','내 골문은 내가 지킨다.'),tr('intro2','팀워크는 좀비들한테 기대하지 말 것.')];
 lines.forEach((l,i)=>{if(i)$('caption').append(document.createElement('br'));$('caption').append(document.createTextNode(l))});
 $('note').textContent=mode==='intro'?tr('how','골키퍼: 방향키 또는 드래그 · 강한 걷어내기: 스페이스'):mode==='end'?tr('fair','친선 경기 결과는 본편 진행에 영향을 주지 않아요.'):'';
}
function start(){
 if(paused){pause(false);return}
 initSound();state=S.make(Math.floor(Math.random()*4294967295)||1);other=(pick+1+Math.floor(Math.random()*2))%3;updateTeams();
 seen=0;trail.length=sparks.length=banners.length=0;lastBall=null;acc=0;ballSpin=0;comicBeat=0;lastHud='';queued=false;playing=true;paused=false;menu('play');c.focus({preventScroll:true});
}
function pause(force){
 if(!playing||state.phase==='end')return;
 paused=force??!paused;keys.clear();input=null;ptr=null;queued=false;acc=0;menu(paused?'pause':'play');
 if(!paused){initSound();c.focus({preventScroll:true})}
}
$('cast').addEventListener('click',e=>{
 const b=e.target.closest('[data-hero]');if(!b)return;
 pick=+b.dataset.hero;other=(pick+1)%3;
 for(const n of $('cast').querySelectorAll('button'))n.setAttribute('aria-pressed',String(n===b));updateTeams();
});
$('play').onclick=start;$('pause').onclick=()=>pause();
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?tr('sndOff','소리 끔'):tr('sndOn','소리 켬');$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)initSound()};
const plays=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space']);
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&playing){e.preventDefault();pause();return}
 if(playing&&!paused&&plays.has(e.code)&&!(e.code==='Space'&&e.target.tagName==='BUTTON')){
  e.preventDefault();if(e.code==='Space'&&!e.repeat){queued=true;initSound()}else if(e.code!=='Space'){input=null;keys.add(e.code)}
 }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>pause(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
function pointer(e){const r=c.getBoundingClientRect();input={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
c.onpointerdown=e=>{if(!playing||paused||ptr!==null)return;ptr=e.pointerId;keys.clear();pointer(e);c.setPointerCapture(ptr);initSound()};
c.onpointermove=e=>{if(e.pointerId===ptr)pointer(e)};
c.onlostpointercapture=c.onpointerup=e=>{if(e.pointerId===ptr)ptr=null};
c.onpointercancel=e=>{if(e.pointerId===ptr){ptr=null;input=null}};
$('kick').onclick=()=>{queued=true;initSound();if(matchMedia('(pointer:fine)').matches)c.focus({preventScroll:true})};
function command(){const on=(a,b)=>Number(keys.has(a)||keys.has(b));return input?{...input,kick:queued}:{dx:on('ArrowRight','KeyD')-on('ArrowLeft','KeyA'),dy:on('ArrowDown','KeyS')-on('ArrowUp','KeyW'),kick:queued}}
function event(e){
 const words={goal:'골!',own:'자책골!',foul:'삑! 반칙',mishap:['어어?!','미끌!','엇!'][e.id%3],tumble:'우당탕!',whiff:'헛발질!',wrong:'골대가 그쪽이 아닌데!',save:'철벽 선방!',overtime:'골든골',whistle:'킥오프'};
 if(['goal','own','save'].includes(e.type))comicBeat=e.type==='save'?.21:.56;
 const text=words[e.type]&&tr(e.type,words[e.type]);cue(e.type);
 if(text){
  const big=['goal','own','whistle','overtime'].includes(e.type);
  const show=big||!banners.some(b=>!b.big&&b.life>.49&&Math.hypot(b.x-e.x,b.y+42-e.y)<96);
  if(show){if(big)banners.length=0;banners.push({text,x:big?CX:Math.max(93,Math.min(W-93,e.x)),y:big?CY-85:e.y-42,life:big?1.06:e.type==='save'?.66:.84,age:0,big,team:e.team,type:e.type,tilt:e.id%2?-.10:.10});if(banners.length>6)banners.shift()}
 }
 if(['goal','own','shot','save','foul','mishap','tumble','whiff'].includes(e.type)){
  const n=e.type==='goal'||e.type==='own'?20:e.type==='tumble'||e.type==='save'?12:6;
  for(let j=0;j<n;j++){const a=j*2.39996,effect=(j*119+e.id*23)%69;const color=e.type==='foul'?'#ffda79':colors[e.team]||'#ffe2a0';sparks.push({x:e.x,y:e.y,vx:Math.cos(a)*(48+effect),vy:Math.sin(a)*(48+effect),age:.27+(j%4)*.065,color})}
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
 g.save();g.translate(p.x,p.y);
 const col=colors[p.team];
 ring(2,5,keeper?25:17,keeper?10:7,'#0e1c24aa',0);
 ring(0,3,keeper?28:18,keeper?11:8,col,keeper?2.4:1.8);
 if(keeper&&p.lunge>0){ring(0,3,31+p.lunge*19,13+p.lunge*7,p.team?'#ffc0aa82':'#a3ecff89',2)}
 if(!keeper&&p.fall>0){
  const fall=Math.sin(Math.min(Math.PI/2,p.fall*2.8)),sign=p.id%2?-1:1;
  g.translate(sign*7*fall,-3*fall);g.rotate(sign*1.06*fall);g.scale(1+fall*.13,1-fall*.13);
 }else if(!keeper&&p.wind){
  const load=Math.max(0,1-p.wind.t/p.wind.life);
  g.translate(0,3*load);g.rotate((p.wind.x<p.x?1:-1)*(.11+load*.26));g.scale(1+load*.21,1-load*.19);
 }
 if(keeper){
  const row=p.team?other:pick,busy=p.lunge>0,im=busy&&sharpImage(attack)?attack:idle,frame=busy?Math.min(7,Math.floor((DIVE_TIME-p.lunge)*36+1)):Math.floor(t*7+p.team*3)%8;
  if(sharpImage(im)){if(p.team)g.scale(-1,1);g.drawImage(im,frame*192,row*192,192,192,-41,-58,82,80);if(p.team)g.scale(-1,1)}
  else {g.fillStyle=fills[p.team];g.fillRect(-19,-18,38,24);g.fillStyle=col;g.fillRect(-15,-16,30,5);g.fillStyle='#f6d9b2';g.fillRect(-8,-32,16,14)}
  g.fillStyle='#102032';g.fillRect(-17,15,34,12);g.fillStyle=col;g.font='900 9px system-ui';g.textAlign='center';g.fillText(p.team?'AI':'YOU',0,24);
 }else{
  const vx=p.tx-p.x,group=Math.abs(vx)<13?0:vx<0?1:2;
  const f=(Math.floor(t*(p.stun?0:7.8)+p.id*1.73)%8);
  if(sharpImage(zombies))g.drawImage(zombies,f*128,group*128,128,128,-24,-42,48,47);
  else {g.fillStyle='#81aa64';g.fillRect(-10,-27,20,19);g.fillStyle='#d0d7a4';g.fillRect(-8,-12,16,12);g.fillStyle='#304336';g.fillRect(-5,-22,3,3);g.fillRect(3,-22,3,3)}
  // Distinct kit strip and same-colored ground marker, visible beneath the mascot.
  g.fillStyle='#102128';g.fillRect(-9,-6,18,8);g.fillStyle=col;g.fillRect(-8,-5,16,5);
 }
 g.restore();
}
function render(){
 if(sharpImage(pitch))g.drawImage(pitch,0,0,W,H);else fallbackField();
 const b=state.ball,t=state.tick*DT;
 for(const q of [...state.z,...state.keep].sort((a,b)=>a.y-b.y))actor(q,q.id<2,t);
 const loader=state.z.find(z=>z.wind&&z.id===b.owner);
 if(loader){
  // A big cartoon exclamation and three direction pips cue the incoming shot.
  // Pips are short, so this is a readable tell, not a perfect goalie assist.
  const w=loader.wind,u=1-w.t/w.life,angle=Math.atan2(w.y-b.y,w.x-b.x);
  g.save();g.globalAlpha=.62+u*.32;
  for(let j=1;j<=3;j++){const d=20+j*13;ring(b.x+Math.cos(angle)*d,b.y+Math.sin(angle)*d,4.5-j*.4,4.5-j*.4,'#fff0a6',0)}
  g.translate(loader.x,loader.y-54);g.rotate(-.1);
  g.font='1000 30px system-ui';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=4;g.strokeStyle='#172433';g.strokeText('!',0,0);g.fillStyle='#ffe380';g.fillText('!',0,0);
  g.restore();
 }
 if(b.owner!==null)ring(b.x,b.y,BALL_R+4,BALL_R+1,'#fff6ac8f',1.7);
 for(let j=0;j<trail.length;j++){
  const q=trail[j],a=(j+1)/(trail.length+1);g.globalAlpha=a*.34;ring(q.x,q.y,2+a*5,2+a*5,'#ffdc84',0);
 }
 g.globalAlpha=1;ring(b.x+3,b.y+7,12,6,'#0e1c24ac',0);
 ring(b.x,b.y,BALL_R+4,BALL_R+4,'#ffe78d26',0);
 ring(b.x,b.y,BALL_R+1,BALL_R+1,'#101927',0);
 const r=BALL_R-1,light=g.createRadialGradient(b.x-4,b.y-5,1,b.x,b.y,r);
 light.addColorStop(0,'#fffdf0');light.addColorStop(.66,'#fff4bd');light.addColorStop(1,'#eab56d');
 g.fillStyle=light;g.beginPath();g.arc(b.x,b.y,r,0,Math.PI*2);g.fill();
 g.save();g.translate(b.x,b.y);g.rotate(ballSpin);
 for(const [x,y,s] of [[0,0,4.3],[-6,4,2.5],[5,-5,2.85]]){
  g.beginPath();for(let j=0;j<5;j++){const a=j*2*Math.PI/5-.8,dx=x+Math.cos(a)*s,dy=y+Math.sin(a)*s;j?g.lineTo(dx,dy):g.moveTo(dx,dy)}g.closePath();g.fillStyle='#233147';g.fill();
 }
 g.restore();
 if(comicBeat>0){
  g.save();g.globalAlpha=Math.min(.48,comicBeat);
  const x=state.phase==='goal'?CX:b.x,y=state.phase==='goal'?CY:b.y;
  ring(x,y,19+(1-comicBeat)*16,12+(1-comicBeat)*9,'#ffda83',2);g.restore();
 }
 for(const q of sparks){g.globalAlpha=Math.min(1,q.age*3);g.fillStyle=q.color;g.fillRect(q.x,q.y,3,3)}
 g.globalAlpha=1;
 for(const b of banners){
  if(b.life<=0)continue;
  g.save();g.globalAlpha=Math.min(1,b.life*4);
  const center=b.big?b.y:b.y-(1-b.life)*11;
  const pop=Math.min(1,b.age/.12),size=.77+.23*pop+.16*Math.sin(Math.PI*pop);
  g.translate(b.x,center);g.rotate(b.big?-.04:b.tilt);g.scale(size,size);
  const comedy=['whiff','tumble','mishap','foul','wrong'].includes(b.type);
  const style=b.big?'1000 38px system-ui':comedy?'1000 18px system-ui':'900 16px system-ui';
  g.font=style;g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(b.text).width+(b.big?38:24),h=b.big?27:17;
  g.beginPath();g.moveTo(-w/2+7,-h);g.lineTo(w/2,-h+4);g.lineTo(w/2-5,h-2);
  g.lineTo(12,h);if(!b.big){g.lineTo(3,h+9);g.lineTo(-2,h);}g.lineTo(-w/2,h-4);g.closePath();
  const edge=comedy?'#ffc46e':colors[b.team]??'#fff0ae';
  g.lineWidth=b.big?3:2;g.strokeStyle=edge;g.fillStyle='#112435ee';g.fill();g.stroke();
  g.fillStyle=comedy?'#ffe3a0':edge;g.fillText(b.text,0,-1);g.restore();
 }
 g.globalAlpha=1;
}
function hud(){
 const left=Math.ceil(state.time),time=String(Math.floor(left/60))+':'+String(left%60).padStart(2,'0'),key=state.score.join('/')+time+state.overtime;
 if(key!==lastHud){lastHud=key;$('blue').textContent=state.score[0];$('red').textContent=state.score[1];$('time').textContent=(state.overtime?'OT ':'')+time;$('time').classList.toggle('ot',state.overtime);}
 const k=state.keep[0],disabled=!playing||paused||state.phase!=='play'||k.cool>.033,ms=disabled&&playing&&!paused?Math.ceil(k.cool*10):0;
 $('kick').disabled=disabled;
 if(lastKick!==ms){lastKick=ms;$('kick').firstChild.nodeValue=ms?tr('dive','다이빙')+' '+(ms/10).toFixed(1)+'s ':tr('dive','다이빙')+' '}
}
function frame(now){
 const dt=Math.min(.065,(now-(previous||now))/1000);previous=now;
 if(playing&&!paused){
  acc+=dt;
  while(acc>=DT&&playing){
   S.tick(state,[command()]);queued=false;acc-=DT;
   for(const e of state.events){if(e.id>seen){event(e);seen=e.id}}
   if(state.phase==='end'){playing=false;menu('end');break}
   if(state.phase==='play'){
    const b=state.ball;if(Math.hypot(b.vx,b.vy)>215&&state.tick%2===0){if(lastBall)trail.push(lastBall);if(trail.length>7)trail.shift()}
    else if(trail.length&&state.tick%2===0)trail.shift();
    if(lastBall)ballSpin+=Math.sign(b.vx||1)*Math.min(.38,Math.hypot(b.x-lastBall.x,b.y-lastBall.y)*.08);
    lastBall={x:b.x,y:b.y};
   }else{trail.length=0;lastBall=null}
  }
  for(let j=sparks.length-1;j>=0;j--){const q=sparks[j];q.age-=dt;if(q.age<=0)sparks.splice(j,1);else{q.x+=q.vx*dt;q.y+=q.vy*dt}}
  comicBeat=Math.max(0,comicBeat-dt);
  for(let j=banners.length-1;j>=0;j--){banners[j].life-=dt;banners[j].age+=dt;if(banners[j].life<=0)banners.splice(j,1)}
 }
 hud();render();requestAnimationFrame(frame);
}
updateTeams();menu('intro');render();requestAnimationFrame(frame);
})();
