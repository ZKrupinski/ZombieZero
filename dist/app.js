'use strict';
(()=>{
const root=document.documentElement,main=document.querySelector('main'),machine=document.querySelector('.machine'),stage=document.querySelector('.stage'),bar=document.querySelector('.app-bar'),button=id=>document.getElementById(id);
let installPrompt=null;
const immersivePWA=()=>window.matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement;
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||immersivePWA()||navigator.standalone===true;
const shellText=(message,...args)=>window.ZZShellLocale?.t(message,...args)??message;
function inform(title,message){if(mode==='playing'||mode==='clearing')pause();button('app-title').textContent=shellText(title);button('app-message').textContent=shellText(message);button('app-dialog').showModal()}
const options=button('options-dialog'),optionsActions=button('options-actions');
// No bottom app bar or independent sound/FX row during play.
// Retain their real controls (and keyboard handlers) inside the options dialog.
for(const id of ['sound','bgm','fx','haptics-toggle','fullscreen','install','share','zz-language-option','share-url']){
 const item=button(id);
 if(item)optionsActions.appendChild(item);
}
// V133: decorate the existing controls; their original handlers and state
// text remain the authority. Async audio/fullscreen/install updates re-decorate.
if(typeof MutationObserver!=='undefined'&&optionsActions.querySelector){
 const paths={
  sound:'M11 5 6 9H3v6h3l5 4V5Z M15 8c3 2 3 6 0 8 M18 5c5 4 5 10 0 14',
  bgm:'M9 18V5l11-2v13 M9 8l11-2 M9 18c0 4-6 4-6 1s6-4 6-1 M20 16c0 4-6 4-6 1s6-4 6-1',
  fx:'m13 2-9 12h7l-1 8 10-13h-7l1-7Z',
  fullscreen:'M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5',
  install:'M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5',
  share:'M8 12 16 7 M8 12l8 5 M8 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0 M22 5a3 3 0 1 0-6 0 3 3 0 0 0 6 0 M22 19a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
  'haptics-toggle':'M5 9v6h4l5 4V5L9 9H5z M17 9a5 5 0 0 1 0 6 M20 6a9 9 0 0 1 0 12'
 };
 const opt=(key,original)=>window.ZZLocale?.t(key,original)??original;
 const names=()=>({sound:opt('uiSound','전체 소리'),bgm:opt('uiMusic','배경음악'),fx:opt('uiFx','화면 효과'),'haptics-toggle':opt('uiHaptics','기기 진동'),fullscreen:opt('uiFullscreen','전체화면'),install:opt('uiInstall','앱 설치'),share:opt('uiShare','공유하기')});
 const descriptions=()=>({share:opt('shareDesc','게임 링크 보내기')});
 const rawLabels=new WeakMap();
 function decorate(refresh=false){
  const labels=names(),detail=descriptions();
  for(const id of Object.keys(labels)){
   const el=button(id);if(!el)continue;
   const decorated=el.querySelector('.option-copy');if(decorated&&refresh!==true)continue;
   const raw=decorated?(rawLabels.get(el)||''):el.textContent;
   rawLabels.set(el,raw);
   const off=/OFF|LIGHT/.test(raw),retry=raw.includes('재생');
   let state=detail[id]||'';
   if(id==='sound'||id==='bgm')state=retry?opt('soundRetry','눌러서 재생'):off?opt('off','꺼짐'):opt('on','켜짐');
   if(id==='haptics-toggle')state=el.dataset?.mode==='off'?opt('vibrationOff','진동 없음'):
     el.dataset?.mode==='full'?opt('vibrationFull','풀 진동'):opt('vibrationPlayer','플레이어 중심');
   if(id==='fx')state=off?opt('fxLight','가벼운 효과'):opt('fxFull','전체 효과');
   if(id==='fullscreen')state=raw.includes('앱 화면')?opt('fullscreenApp','설치형 화면 유지'):raw.includes('복귀')?opt('fullscreenBack','기본 화면으로'):opt('fullscreenEnter','화면 가득 보기');
   if(id==='install')state=/설치됨|실행 중/.test(raw)?opt('installed','설치 완료'):opt('installHome','홈 화면에 추가');
   el.classList.add('option-tile');
   el.dataset.state=id==='haptics-toggle'?(el.dataset.mode==='off'?'off':'on'):
     (id==='sound'||id==='bgm'||id==='fx')?(retry?'retry':off?'off':'on'):'action';
   el.setAttribute('aria-label',labels[id]+' · '+state);
   if(id==='sound'||id==='haptics-toggle')
    el.setAttribute('aria-pressed',String(id==='haptics-toggle'?el.dataset.mode!=='off':!off));
   el.innerHTML='<span class="option-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg></span><span class="option-copy"><span class="option-name">'+labels[id]+'</span><span class="option-status">'+state+'</span></span>';
  }
 }
 document.addEventListener('zz-language-change',()=>decorate(true));
 const observer=new MutationObserver(()=>decorate());
 observer.observe(optionsActions,{childList:true,subtree:true});
 decorate();
}
// Desktop uses a 1.5x logical game window, constrained by available screen space.
const desktopWindowScale=1.5,desktopBoardWidth=450,desktopBoardHeight=710;
function desktopWindowSize(){
 const aw=Number(window.screen?.availWidth)||desktopBoardWidth*desktopWindowScale;
 const ah=Number(window.screen?.availHeight)||desktopBoardHeight*desktopWindowScale;
 // Leave space for browser/OS chrome on ordinary 1080p displays.
 const scale=Math.max(.1,Math.min(desktopWindowScale,(aw-24)/desktopBoardWidth,(ah-64)/desktopBoardHeight));
 return {width:Math.round(desktopBoardWidth*scale),height:Math.round(desktopBoardHeight*scale)};
}
const desktopBrowser=()=>!(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||''))&&
 (!navigator.maxTouchPoints||window.matchMedia('(pointer: fine)').matches);
const desktopPopup=desktopBrowser()&&/(?:^|[?&])zzGameWindow=1(?:&|$)/.test(window.location?.search||'');
let desktopFixed=desktopPopup,desktopGameWindow=null,desktopSizeApplied=false,lastFitKey='';
// A launcher and its play window must never own the audio at the same time.
let soccerHost=null;
window.ZZMayPlayAudio=()=>!soccerHost&&(!desktopGameWindow||desktopGameWindow.closed);
window.ZZSoccerFrameActive=()=>!!soccerHost;
function openDesktopGame(){
 if(!desktopBrowser()||desktopPopup||desktopFixed||standalone()||typeof window.open!=='function'||!window.location?.href)return false;
 try{
  if(desktopGameWindow&&!desktopGameWindow.closed){window.ZZSyncAudioWindow?.();desktopGameWindow.focus();return true;}
  const url=new URL(window.location.href);url.searchParams.set('zzGameWindow','1');url.hash='';
  const {width,height}=desktopWindowSize();
  const left=Math.round(((window.screen?.availWidth||width)-width)/2+(window.screen?.availLeft||0));
  const top=Math.round(((window.screen?.availHeight||height)-height)/2+(window.screen?.availTop||0));
  const popup=window.open(url.href,'ZZGameWindow','popup=yes,width='+width+',height='+height+',left='+left+',top='+top+',resizable=yes,scrollbars=no,menubar=no,toolbar=no,location=no,status=no');
  if(popup){desktopGameWindow=popup;window.ZZSyncAudioWindow?.();popup.focus();return true;}
 }catch(error){console.warn('Desktop game window:',error)}
 // Browser blocked the popup: stay playable in the current tab at native size.
 desktopFixed=true;fit();return false;
}
function restoreDesktopWindow(){
 // A single correction on popup launch (or explicit fullscreen exit).
 // Never resizeTo in a resize-event feedback loop: OS chrome/DPI rounding
 // can alternate between two client sizes indefinitely.
 if(!desktopPopup||document.fullscreenElement||desktopSizeApplied||typeof window.resizeTo!=='function')return;
 desktopSizeApplied=true;
 const w=window.innerWidth,h=window.innerHeight,{width,height}=desktopWindowSize();
 if(Math.abs(w-width)<=2&&Math.abs(h-height)<=2)return;
 if(Number.isFinite(window.outerWidth)&&Number.isFinite(window.outerHeight)){
  try{window.resizeTo(width+Math.max(0,window.outerWidth-w),height+Math.max(0,window.outerHeight-h));}catch{}
 }
}
function fit(){
 const width=Math.max(1,window.visualViewport?.width||window.innerWidth);
 const height=Math.max(1,window.visualViewport?.height||window.innerHeight);
 const key=[width,height,desktopFixed,!!document.fullscreenElement,window.devicePixelRatio||1].join(':');
 if(key===lastFitKey)return;
 lastFitKey=key;
 // The former 1.3 height/width threshold excluded many square foldables.
 // Any tall-or-square screen now fills the entire available width AND height.
 const portrait=height>=width;
 root.classList.toggle('compact-app',true);
 root.classList.toggle('portrait-play',portrait);
 root.classList.toggle('landscape-game',!portrait);
 // Fullscreen belongs to the application shell, not the gameplay world.
 // Contain the original 450:710 board at ONE uniform scale, with symmetric
 // decorative letterboxing instead of stretching the physical arena.
 const scale=desktopFixed&&!document.fullscreenElement?Math.min(desktopWindowScale,width/450,height/710):Math.min(width/450,height/710);
 const boardWidth=450*scale,boardHeight=710*scale;
 root.classList.toggle('zz-compact-hud',boardWidth<=330);
 root.style.setProperty('--app-height',height+'px');
 root.style.setProperty('--board-width',boardWidth+'px');
 root.style.setProperty('--board-height',boardHeight+'px');
 root.style.setProperty('--board-offset-x',((width-boardWidth)/2)+'px');
 root.style.setProperty('--board-offset-y',((height-boardHeight)/2)+'px');
 // Use precisely the same scale for the HUD and canvas so foldable/tall
 // phones don't change control placements or gameplay distances.
 root.style.setProperty('--ui-scale',String(scale));
 // The lobby was mixing board-relative images with capped CSS-pixel fonts.
 // At enlarged desktop sizes, lay out the original 450x710 menu once and
 // zoom it uniformly, including glyphs, borders and all stat rows.
 root.classList.toggle('zz-desktop-lobby-scale',desktopBrowser()&&scale>=1);
 root.style.setProperty('--desktop-lobby-scale',String(scale));
 resizeCanvas();
 placeOverlayFullscreen();
}
// Position the retry control beside the logo, not after the bottom menu.
// The absolute element never consumes vertical space or shifts cards/actions.
// Re-measure after screen changes, font/image loads, or a window resize.
function placeOverlayFullscreen(){
 const overlay=button('overlay'),retry=button('overlay-fullscreen');
 if(!overlay||!retry||retry.hidden||overlay.hidden||
    overlay.dataset?.screen!=='selection')return;
 const logo=overlay.querySelector?.('.overlay-logo'),heroes=button('heroes');
 if(!logo||!heroes||typeof overlay.getBoundingClientRect!=='function'||
    typeof logo.getBoundingClientRect!=='function'||
    typeof heroes.getBoundingClientRect!=='function')return;
 const box=overlay.getBoundingClientRect();
 const logoBox=logo.getBoundingClientRect();
 const heroesBox=heroes.getBoundingClientRect();
 if(!box.height||!logoBox.height||!heroesBox.height)return;
 // Follow the REAL bottom edge of the ZOMBIE ZERO image at any viewport.
 // On short phones, tuck upward rather than overlapping the hero selector.
 const buttonHeight=Math.max(28,retry.getBoundingClientRect?.().height||28);
 const belowLogo=logoBox.bottom-box.top+3;
 const beforeCards=heroesBox.top-box.top-buttonHeight-4;
 const y=Math.max(0,Math.round(Math.min(belowLogo,beforeCards)));
 retry.style.setProperty('--logo-fullscreen-top',y+'px');
}
function updateLabels(){
 button('fullscreen').textContent=document.fullscreenElement?'⛶ 화면 복귀':immersivePWA()?'✓ 앱 화면':'⛶ 전체화면';
 button('install').textContent=standalone()?'✓ 설치 실행 중':'↓ 앱 설치';
 // Android in-app browsers can revoke native fullscreen on game end.
 // Offer a visible one-tap, user-gesture retry rather than claiming success.
 const retry=button('overlay-fullscreen');
 if(retry)retry.hidden=!!document.fullscreenElement||immersivePWA();
 placeOverlayFullscreen();
}

 // V748: every eligible mobile game gesture may restore fullscreen.
 // Browsers require transient user activation, so never poll or force it
 // from a background task. Fullscreen gestures do not consume game input.
 const mobileDevice=()=>!desktopBrowser()&&(navigator.maxTouchPoints>0||
   /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||''));
 let fullscreenPending=false,lastAutoFullscreenAt=-Infinity;
 async function enterMobileFullscreen(force=false){
  if(immersivePWA()||document.hidden||(!force&&!mobileDevice()))return false;
  if(document.fullscreenElement||document.webkitFullscreenElement||fullscreenPending)return false;
  const fn=root.requestFullscreen||root.webkitRequestFullscreen;
  if(typeof fn!=='function')return false;
  if(!force){
   if(navigator.userActivation&&!navigator.userActivation.isActive)return false;
   const now=Date.now();
   if(now-lastAutoFullscreenAt<250)return false;
   lastAutoFullscreenAt=now;
  }
  fullscreenPending=true;
  try{
   await fn.call(root,{navigationUI:'hide'});
   return true;
  }catch{return false}
  finally{fullscreenPending=false;fit();updateLabels()}
 }
 function restoreMobileFullscreen(e){
  if(!mobileDevice()||e.isTrusted!==true||e.target?.closest?.('#fullscreen,#overlay-fullscreen'))return;
  if(e.type==='keydown'&&(e.repeat||e.key==='Escape'||e.ctrlKey||e.metaKey||e.altKey))return;
  if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
  if(e.type.startsWith('pointer')&&e.isPrimary===false)return;
  void enterMobileFullscreen();
 }
 for(const type of ['pointerdown','pointerup','touchend','click','keydown'])
  document.addEventListener(type,restoreMobileFullscreen,{capture:true,passive:true});

 // Keep the top document alive. Navigating it used to revoke fullscreen
 // and let the soccer HUD anchor to the browser edges instead of the board.
 function fullState(){return !!(document.fullscreenElement||document.webkitFullscreenElement)||immersivePWA();}
 function closeSoccer(undoEntry){
  const active=soccerHost;if(!active||active.closing)return;active.closing=true;
  const commit=()=>{if(soccerHost!==active)return;
   // Fullscreen may place the Soccer host outside the body's stacking
   // context. Return the one CRT sheet before destroying that host.
   const crt=active.host.querySelector?.('#zz-crt-screen');if(crt?.parentElement===active.host)document.body.prepend(crt);
   const veil=active.host.querySelector?.('#zz-screen-wipe');if(veil?.parentElement===active.host)document.body.appendChild(veil);
   soccerHost=null;active.host.remove();main.inert=active.wasInert;
   void active.audio?.close().catch(()=>{});window.ZZSyncAudioWindow?.();
   if(undoEntry&&active.history&&window.history.state?.zzSoccer)window.history.back();
   fit();updateLabels();button('soccer-entry')?.focus({preventScroll:true});
  };
  if(window.ZZScreenFX)void window.ZZScreenFX.swap(commit,'return');else commit();
 }
 function moveCRTIntoSoccer(host){
  // Fullscreen may attach host outside body. Keep the single sheet on
  // the outgoing scene until the atomic host reveal, then move it once.
  const crt=button('zz-crt-screen');if(crt?.parentElement&&crt.parentElement!==host)host.appendChild(crt);
  const veil=button('zz-screen-wipe');if(veil?.parentElement&&veil.parentElement!==host)host.appendChild(veil);
 }
 function revealSoccerHost(active){
  const show=()=>{if(soccerHost!==active||active.closing||active.shown)return;
   active.shown=true;active.coverVisibleAt=Date.now();moveCRTIntoSoccer(active.host);active.host.style.visibility='visible';
   void window.ZZScreenFX?.reveal?.();
  };
  if(active.wipe)void active.wipe.then(show);else show();
 }
 window.ZZOpenSoccer=(query,soundEnabled=true)=>{
  if(soccerHost)return true;
  const wipe=window.ZZScreenFX?.cover?.(false,'load');
  const host=document.createElement('div'),frame=document.createElement('iframe');
  if(wipe)host.style.visibility='hidden';
  host.id='zz-soccer-host';frame.title='Zombie Soccer';frame.setAttribute('allow','autoplay');
  frame.src='./zombie-soccer.html'+query+'&embedded=1&entryAt='+Date.now();
  host.appendChild(frame);
  const loading=window.ZZLaunchCover?.soccer(()=>closeSoccer(true));
  if(loading){
   loading.dataset.atomicPending='true';
   if(wipe)host.style.visibility='hidden';
   host.appendChild(loading);
  }
  // Prime on the real mode-button gesture, before the new iframe exists.
  // This context belongs to the match alone, never to main-game music.
  let audio=null;
  if(soundEnabled)try{audio=new (window.AudioContext||window.webkitAudioContext)();void audio.resume().catch(()=>{});}catch{}
  soccerHost={host,frame,audio,loading,wasInert:main.inert,history:false,wipe,shown:false};main.inert=true;
  try{window.history.pushState({...window.history.state,zzSoccer:true},'');soccerHost.history=true;}catch{}
  // During an asynchronous wipe, keep CRT on the outgoing lobby until
  // revealSoccerHost's synchronous show. The no-wipe path is immediate.
  if(!wipe)moveCRTIntoSoccer(host);
  (document.fullscreenElement||document.webkitFullscreenElement||document.body).appendChild(host);
  const active=soccerHost;
  if(loading){
   void (window.ZZModeLoading?.show(loading,'soccer',()=>soccerHost===active&&loading.isConnected,active.wipe)??Promise.resolve()).then(()=>{
    if(soccerHost===active&&loading.isConnected)revealSoccerHost(active);
   });
  }else revealSoccerHost(active);
  frame.focus({preventScroll:true});
  window.ZZSyncAudioWindow?.();
  return true;
 };
 window.ZZSoccerHost=(source,action)=>{
  if(!soccerHost||source!==soccerHost.frame.contentWindow)return null;
  if(action==='close'){closeSoccer(true);return true;}
  if(action==='loading-shell-ready'){const active=soccerHost;active.loading?.remove();revealSoccerHost(active);return active.coverVisibleAt||Date.now()+(active.wipe?170:0);}
  if(action==='audio-context')return soccerHost.audio;
  if(action==='fullscreen-state')return fullState();
  if(action==='transition-blocked')return window.ZZScreenFX?.blocksGameplay?.()===true;
  if(action==='fullscreen-ensure')return enterMobileFullscreen();
   if(action==='fullscreen-toggle'){
   const active=document.fullscreenElement||document.webkitFullscreenElement;
   if(active){
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    return typeof exit==='function'?Promise.resolve(exit.call(document)).then(()=>true,()=>false):false;
   }
   return enterMobileFullscreen(true);
  }
  return null;
 };
 window.addEventListener('popstate',e=>{if(soccerHost&&!e.state?.zzSoccer)closeSoccer(false);});
 function syncSoccerFrame(){
  if(!soccerHost)return;
  const mount=document.fullscreenElement||document.webkitFullscreenElement||document.body;
  const current=soccerHost.host.parentElement;
  // For the normal root-fullscreen path leave the connected iframe untouched:
  // moving an iframe (even in the same document) can reload a live match.
  if(mount!==root&&mount!==document.body&&current!==mount&&typeof mount.moveBefore==='function')mount.moveBefore(soccerHost.host,null);
  try{soccerHost.frame.contentWindow?.dispatchEvent(new Event('zz-soccer-fullscreen'));}catch{}
 }
 document.addEventListener('fullscreenchange',syncSoccerFrame);
 document.addEventListener('webkitfullscreenchange',syncSoccerFrame);
 for(const id of ['start','endless'])
  button(id)?.addEventListener('click',()=>enterMobileFullscreen(),{capture:true});
 button('overlay-fullscreen')?.addEventListener('click',()=>enterMobileFullscreen(true),{capture:true});

 // v80: A genuine standalone title scene. The game board remains visually
 // hidden until every asset needed by the hero picker and first play frame is
 // loaded and decoded; the user's click is still the native fullscreen gesture.
 const boot=button('boot-screen'),bootScene=button('boot-scene');
 const bootStart=button('boot-start'),bootStatus=button('boot-load-status'),
       bootMeter=button('boot-load-meter'),bootFill=button('boot-load-fill');
 let sceneLoading=false;
 function collectInitialImages(){
  const found=new Set(),images=[];
  const add=img=>{
   if(!img||!img.src||typeof img.addEventListener!=='function'||found.has(img))return;
   found.add(img);images.push(img);
  };
  for(const img of Array.from(document.images||[]))if(!img.hidden&&img.dataset?.bootOptional!=='true'&&!img.closest?.('#heroes'))add(img);
  const hero=window.ZZHeroAnimationsV55;
  add(hero?.idle);add(hero?.attack);
  add(window.ZZHeroCarAttack?.image);
  add(window.ZZCitizenCast?.cheer);add(window.ZZCitizenCast?.attack);
  add(window.ZZGreenWalk?.image);
  add(window.ZZItemIcons?.image);
  // Later-stage objects, death art and individual hero action sheets do not block title.
  // Other stage backgrounds continue to load in their normal stage pipeline.
  // Only the first frame's background must block hero selection.
  add(window.ZZStageArt?.images?.[0]);
  return images;
 }
 function awaitDecodedImage(img,strict=false){
  // Reload the SAME image object on failure so the original loader's onload
  // handler updates its ready flags and restores approved sprite art.
  const source=img.src;
  const oneTry=()=>new Promise((resolve,reject)=>{
   if(img.complete){
    if(img.naturalWidth>0){resolve();return}
    reject(new Error('이미지를 불러오지 못했습니다'));return;
   }
   let done=false,timer;
   const cleanup=()=>{
    img.removeEventListener('load',onLoad);
    img.removeEventListener('error',onError);
    if(timer)clearTimeout(timer);
   };
   const onLoad=()=>{if(done)return;done=true;cleanup();img.naturalWidth>0?resolve():reject(new Error('이미지 크기 오류'))};
   const onError=()=>{if(done)return;done=true;cleanup();reject(new Error('이미지 요청 실패'))};
   img.addEventListener('load',onLoad);
   img.addEventListener('error',onError);
   timer=setTimeout(onError,8000);
  });
  return (async()=>{
   for(let attempt=0;attempt<3;attempt++){
    if(attempt){
     if(strict){img.removeAttribute?.('src');img.src=source;}
     else img.src=source+(source.includes('?')?'&':'?')+'zz_scene_retry='+attempt+'_'+Date.now();
    }
    try{
     await oneTry();
     if(typeof img.decode==='function'){
      let timer;try{await Promise.race([img.decode(),new Promise((resolve,reject)=>{timer=setTimeout(()=>strict?reject(new Error('이미지 디코딩 대기 초과')):resolve(),strict?8000:2000)})]);}catch(error){if(strict||!img.naturalWidth)throw error}finally{if(timer)clearTimeout(timer)}
     }
     if(img.naturalWidth>0)return;
    }catch(error){
     if(attempt===2)throw new Error('리소스 로딩 실패: '+source.split('/').pop(),{cause:error});
    }
   }
  })();
 }
 async function preloadInitialScene(extraImages=[]){
  const assets=[...new Set([...collectInitialImages(),...extraImages])],visible=new Set(extraImages);
  let loaded=0;
  const progress=()=>{
   const percent=assets.length?Math.round(100*loaded/assets.length):100;
   if(bootStatus)bootStatus.textContent=window.ZZLocale?.t('loading','이미지 준비 중 {0} / {1} ({2}%)',loaded,assets.length,percent)??('이미지 준비 중 '+loaded+' / '+assets.length+' ('+percent+'%)');
   if(bootFill)bootFill.style.width=percent+'%';
  };
  progress();
  await Promise.all(assets.map(img=>awaitDecodedImage(img,visible.has(img)).then(()=>{loaded++;progress()})));
  // Image decode and original sprite onload handlers both complete before
  // the selection cards become visible. Do not expose procedural placeholders.
  const required=[
   [window.ZZHeroAnimationsV55,'주인공 애니메이션'],
   [window.ZZHeroCarAttack,'캐릭터 선택 이미지'],
   [window.ZZCitizenCast,'시민 스프라이트'],
   [window.ZZGreenWalk,'좀비 스프라이트'],
   [window.ZZStageArt?.ready?.[0],'첫 스테이지 배경'],
  ];
  for(const [pack,name] of required){
   if(pack===false||(pack&&typeof pack==='object'&&pack.ready===false))
    throw new Error(name+' 준비 실패');
  }
 }
 // Only the selected driver's authored art can block the start of that run.
 const heroAssetIds=id=>id==='mechanic'?['wrench-idle','wrench-swing','mechanic-art','wrench-ball-art']:id==='scarlet'?['scarlet-idle','scarlet-attack','scarlet-ball-art','scarlet-portrait']:Array.from(document.images||[]).filter(img=>img.hidden&&img.id?.startsWith(id+'-')).map(img=>img.id);
 const selectedHeroImages=id=>window.ZZHeroExpansion?.get(id)?window.ZZHeroExpansion.images(id):heroAssetIds(id).map(id=>document.getElementById(id)).filter(img=>img?.src);
 window.ZZHeroArtReady=id=>selectedHeroImages(id).every(img=>img.complete&&img.naturalWidth>0);
 window.ZZEnsureHeroArt=id=>Promise.all(selectedHeroImages(id).map(awaitDecodedImage));
 const selectionStartUrl='assets/ui/start-v567/idle-v690.webp';
 const selectionCritical=[
  selectionStartUrl,'assets/ui/mode-icons-v654.webp','assets/ui/garage-v621/portraits-v757.webp?v=757',
  ...['garage','upgrade','claw'].map(name=>'assets/ui/dock-v556/'+name+'.webp')
 ];
 const uiImages=new Map();
 function getUIArt(url,priority='high'){
  const src=new URL(url,document.baseURI).href;
  if(!uiImages.has(src)){
   const image=new Image();image.decoding='async';image.fetchPriority=priority;image.src=src;uiImages.set(src,image);
  }
  return uiImages.get(src);
 }
 function selectionVisibleImages(){
  const found=new Set(selectionCritical.map(url=>getUIArt(url)));
  if(typeof window.getComputedStyle!=='function')return [...found];
  const targets='#heroes .hero-reel-proxy .hero-vehicle-portrait,#overlay .overlay-logo,#overlay .zz-chip-mark';
  for(const node of document.querySelectorAll(targets)){
   if(node.closest?.('[data-reel-offset="-3"],[data-reel-offset="3"]'))continue;
   if(node.tagName==='IMG'&&node.src)found.add(node);
   for(const style of [window.getComputedStyle(node),window.getComputedStyle(node,'::before'),window.getComputedStyle(node,'::after')]){
    for(const m of style.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g))found.add(getUIArt(m[1]));
   }
  }
  return [...found];
 }
 let gameplayArtPromise;
 window.ZZGameplayArtReady=()=>window.ZZHeroBallsV58?.ready?.every(Boolean)??true;
 window.ZZEnsureGameplayArt=()=>gameplayArtPromise??=(Promise.all((window.ZZHeroBallsV58?.images||[]).map(img=>awaitDecodedImage(img,true))).finally(()=>{gameplayArtPromise=null}));
 let titleArtwork=Promise.resolve();
 if(boot&&bootStart){
  // The text start control is usable immediately. Upgrade it to the approved
  // bitmap only when decoding succeeds; decorative art never blocks play.
  const bootArt=bootStart.querySelector?.('.boot-idle');
  const prepareStartArt=async(img,onReady)=>{
   try{
    if(!img)return false;
    await awaitDecodedImage(img);
    if(!img.naturalWidth||!img.naturalHeight)return false;
    onReady();return true;
   }catch{return false}
  };
  const titleLogo=bootScene?.querySelector?.('.boot-logo-image');
  titleArtwork=Promise.all([
   prepareStartArt(bootArt,()=>bootStart.dataset.artReady='true'),
   prepareStartArt(titleLogo,()=>{}).then(ok=>{
    if(!ok&&titleLogo){titleLogo.hidden=true;const label=bootScene.querySelector('.boot-text-logo');if(label)label.hidden=false;}
   })
  ]);
  if(typeof Image==='function'&&document.baseURI){
   const selectionStartArt=getUIArt(selectionStartUrl);
   void prepareStartArt(selectionStartArt,()=>root.classList.add('zz-selection-start-art-ready'));
   for(const url of selectionCritical.slice(1))getUIArt(url,'auto');
  }
  let soccerReturn=false;try{soccerReturn=new URLSearchParams(location.search).get('return')==='soccer'&&!!sessionStorage.getItem('zz-soccer-v654')}catch{}
  bootStart.addEventListener('click',async()=>{
   if(sceneLoading||boot.hidden||bootStart.classList.contains('is-pressed'))return;
   bootStart.classList.add('is-pressed');
   const feedback=new Promise(resolve=>setTimeout(()=>{
    bootStart.classList.remove('is-pressed');
    resolve();
   },150));
   if(!soccerReturn){
    if(openDesktopGame())return; // synchronous user gesture, before any await
   }
   sceneLoading=true;
   if(!desktopFixed&&!soccerReturn)enterMobileFullscreen(); // One automatic attempt, before the first await.
   await feedback;
   root.classList.remove('zz-scene-title');
   root.classList.add('zz-scene-loading');
   bootStart.disabled=true;
   bootStart.setAttribute?.('aria-busy','true');
   if(bootStatus)bootStatus.hidden=false;
   if(bootMeter)bootMeter.hidden=false;
   try{
    // Stage the exact final CSS beneath the title cover so the initial portraits
    // and CSS-only dock artwork are fetched and decoded before any reveal.
    root.classList.add('zz-scene-selection');
    const visuals=typeof Image==='function'&&document.baseURI?selectionVisibleImages():[];
    await preloadInitialScene(visuals);
    if(visuals.length){
     // The first car sheet may just have installed its corrected portrait URL.
     await Promise.all(selectionVisibleImages().map(img=>awaitDecodedImage(img,true)));
     root.classList.add('zz-selection-start-art-ready');
    }
    // Commit the scene swap only when the first play-ready frame is complete.
    if(window.ZZScreenFX)await window.ZZScreenFX.cover(false,'menu');
    boot.hidden=true;
    if(bootScene)bootScene.hidden=true;
    root.classList.remove('zz-scene-loading');
    root.classList.add('zz-scene-selection','zz-boot-complete');
    updateLabels();fit();void window.ZZScreenFX?.reveal?.();
   }catch(err){
    void window.ZZScreenFX?.reveal?.();
    if(bootStatus)bootStatus.textContent=window.ZZLocale?.language!=='ko'&&window.ZZLocale?window.ZZLocale.t('loadError',''):'리소스 준비 실패 · '+(err?.message||'알 수 없는 오류')+' · GAME START를 눌러 다시 시도하세요.';
    root.classList.remove('zz-scene-loading');
    root.classList.remove('zz-scene-selection');
    root.classList.add('zz-scene-title');
    bootStart.disabled=false;
    bootStart.removeAttribute?.('aria-busy');
    console.warn('ZOMBIE ZERO scene preload:',err);
   }finally{sceneLoading=false;bootStart.removeAttribute?.('aria-busy')}
  });
  if(desktopPopup||soccerReturn){
   const begin=()=>{if(desktopPopup)restoreDesktopWindow();bootStart.click();};
   setTimeout(begin,0);
  }
  window.addEventListener('keydown',e=>{
   if(!boot.hidden&&(e.code==='Space'||e.key==='Enter')){
    e.preventDefault();e.stopImmediatePropagation?.();
    if(!e.repeat&&!sceneLoading)bootStart.click();
   }
  },true);
 }
 button('overlay-fullscreen')?.addEventListener('click',()=>{fit();updateLabels()});


button('fullscreen').onclick=async()=>{
 if(immersivePWA()){inform('설치형 전체화면','이미 설치형 전체화면 모드입니다. 시스템 바가 남아 있다면 Android 또는 브라우저의 표시 정책에 의해 제한된 상태일 수 있습니다.');return}
 if(fullscreenPending)return;
 if(document.fullscreenElement||document.webkitFullscreenElement){
  fullscreenPending=true;
  try{const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document)}catch{}finally{fullscreenPending=false;fit();updateLabels()}
 }else if(!(root.requestFullscreen||root.webkitRequestFullscreen)){
  inform('주소창 없이 플레이','이 브라우저에서는 전체화면 버튼을 지원하지 않습니다. Safari는 공유 → 홈 화면에 추가, Android Chrome은 메뉴 → 앱 설치 또는 홈 화면에 추가를 사용해 주세요.');
 }else if(!await enterMobileFullscreen(true)){
  inform('전체화면 실행 안내','현재 브라우저에서 전체화면 요청이 허용되지 않았습니다. Chrome 또는 Safari에서 이 링크를 직접 열고, 홈 화면에 추가한 아이콘으로 실행해 주세요.');
 }
};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;button('install').textContent='↓ 앱 설치'});
window.addEventListener('appinstalled',()=>{installPrompt=null;button('install').textContent='✓ 설치됨'});
button('install').onclick=async()=>{if(mode==='playing'||mode==='clearing')pause();if(standalone()){inform('설치형으로 실행 중','현재 주소창 없는 앱 모드입니다. 홈 화면의 ZOMBIE BALLS 아이콘으로 다시 실행할 수 있습니다. 시스템 바가 보이면 옵션의 전체화면 버튼을 한 번 눌러 주세요. 게임 화면을 조작할 때 자동 전체화면 복귀를 시도합니다.');return}if(installPrompt){const prompt=installPrompt;installPrompt=null;try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted')button('install').textContent='✓ 설치됨'}catch{inform('앱 설치 안내','브라우저 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택해 주세요.')}return}const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;inform('홈 화면에 설치',ios?'Safari에서 게임 링크를 열고 공유 버튼 → 홈 화면에 추가 → 추가를 누르세요. 생성된 아이콘으로 실행하면 주소창 없이 플레이합니다.':'Android Chrome에서 게임 링크를 직접 열고 ⋮ 메뉴 → 앱 설치 또는 홈 화면에 추가를 선택하세요. PC Chrome/Edge는 주소창의 설치 아이콘을 사용할 수 있습니다. 앱 내부 브라우저라면 먼저 외부 브라우저로 열어 주세요.')};
let resumeAfterOptions=false;
button('options-toggle').onclick=()=>{
 if(options.open)return;
 resumeAfterOptions=mode==='playing'||mode==='clearing';
 if(resumeAfterOptions)pause();
 options.showModal();
};
button('pause-settings')?.addEventListener('click',()=>button('options-toggle')?.click());
button('options-close').onclick=()=>options.close();
 // QA-only explicit destructive action. Remove only this game's save keys;
 // do not clear unrelated sites' storage or the user's device preferences.
 const resetRecords=button('reset-game-records');
 if(resetRecords)resetRecords.onclick=()=>{
  if(typeof window.confirm!=='function'||!window.confirm(window.ZZLocale?.t('resetConfirm','모든 게임 기록을 삭제하고 에이스만 있는 처음 상태로 돌아갈까요? 복구할 수 없습니다.')??'모든 게임 기록을 삭제하고 에이스만 있는 처음 상태로 돌아갈까요? 복구할 수 없습니다.'))return;
  try{
   for(const key of ['zz-growth-v1','zr-best','zz-endless-best-seconds','zb-endless-unlocked'])localStorage.removeItem(key);
   window.location.reload();
  }catch(error){inform('초기화 실패','게임 기록을 삭제하지 못했습니다. 다시 시도하세요.');console.warn(error);}
 };
options.addEventListener?.('close',()=>{
 if(resumeAfterOptions&&mode==='paused'&&!button('help-dialog').open&&!button('app-dialog').open)pause();
 resumeAfterOptions=false;
});
button('help').onclick=()=>{
 resumeAfterOptions=false;
 if(options.open)options.close();
 if(mode==='playing'||mode==='clearing')pause();
 document.querySelector('.guide').open=true;
 button('help-dialog').showModal();
};
button('help-close').onclick=()=>button('help-dialog').close();button('app-close').onclick=()=>button('app-dialog').close();
// Prevent vertical browser gestures on the play surface; modal contents keep their own scroll.
document.addEventListener('touchmove',e=>{if(root.classList.contains('compact-app')&&!e.target.closest('dialog,.overlay'))e.preventDefault()},{passive:false});
// Re-anchor only when the selection layout changes, not each game frame.
const selectionOverlay=button('overlay');
const selectionLogo=selectionOverlay?.querySelector?.('.overlay-logo');
selectionLogo?.addEventListener?.('load',placeOverlayFullscreen);
if(selectionOverlay&&typeof MutationObserver!=='undefined'){
 const placementObserver=new MutationObserver(placeOverlayFullscreen);
 placementObserver.observe(selectionOverlay,{
  attributes:true,attributeFilter:['hidden','data-screen']
 });
}
if(selectionLogo&&typeof ResizeObserver!=='undefined'){
 const placementSizer=new ResizeObserver(placeOverlayFullscreen);
 placementSizer.observe(selectionLogo);
 const cards=button('heroes');
 if(cards)placementSizer.observe(cards);
}
window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit);document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!document.webkitFullscreenElement)lastAutoFullscreenAt=-Infinity;lastFitKey='';if(desktopPopup&&!document.fullscreenElement){desktopSizeApplied=false;restoreDesktopWindow();}fit();updateLabels()});window.addEventListener('pageshow',()=>{fit();updateLabels()});
if('serviceWorker' in navigator){if(!window.ZZFreshBoot)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});}
fit();updateLabels();requestAnimationFrame(fit);
void titleArtwork.finally(()=>{window.ZZLaunchCover?.ready();window.ZZModeLoading?.prewarm();});
})();
