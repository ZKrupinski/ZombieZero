'use strict';
// Preview locale, independent of gameplay saves and without a reload.
(()=>{
 const storageKey='zz-language-v1';
 const base=value=>String(value||'').toLowerCase().split(/[-_]/)[0];
 const supported=value=>value==='ko'||value==='ja'||value==='en';
 const preview=new URLSearchParams(location.search).get('lang');
 const explicit=base(preview);
 let initial='auto';
 try{const stored=localStorage.getItem(storageKey);if(supported(stored))initial=stored;}catch{}
 const device=()=>[...(navigator.languages||[]),navigator.language].map(base).find(supported)||'en';
 let choice=initial,language=supported(explicit)?explicit:(choice==='auto'?device():choice),temporary=supported(explicit);
 const catalog={
  currentStage:['ステージ','STAGE'], progress:['{0}/50 クリア','{0}/50 CLEARED'],
  hearts:['残りライフ：{0}','Lives remaining: {0}'],
  modeUnlock:['新モード解放','NEW MODE UNLOCKED'],
  modeAvailable:['メインメニューからプレイできます。','Available from the main menu.'],
  modeRequirement:['{0}のステージ{1}をクリア','CLEAR {0} STAGE {1}'],
  guideSwarm:["小さくても大群だ。角度をつけて打ち返せ。","Tiny zombies. Big swarm. Bank your shots."],
  guideDefense:["サーブ前に装置を置け。防衛ラインを守れ。","Build before you serve. Hold the line."],
  guideSoccer:['ボールを打ち返して相手ゴールを狙え！','Return the ball and aim for the rival goal!'],
  guideEndless:["敵は止まらない。何分もつ？","The waves don't stop. How long can you last?"],
  paused:["ひと休み。<br>ゲームとスキル時間は停止中。","Take a breather.<br>Game and skill timers paused."],
  win:['全50ステージクリア。','All 50 stages cleared.'],
  lostBoss:['ボスに防衛ラインを突破されました。','The boss broke through the defense line.'],
  lostHorde:['ゾンビに防衛ラインを突破されました。','Zombies broke through the defense line.'],
  lostLives:["残りライフ0。","No lives left."],
  danger:["防衛ラインが危ない！ 押し返せ！","Hold the line! Push them back!"],
  approaching:["ゾンビが防衛ラインに接近！","Zombies near the line!"],
  heldLine:["防衛ラインを守った！","Line held!"],
  breachMarker:['この敵が防衛ラインを突破しました','This enemy broke through the line'],
  breach:['防衛ライン突破！','DEFENSE BREACHED!'],
  missedLast:['最後のボールを落とした！','LAST BALL LOST!'],
  breachLine1:['ライフが残っていても','Even with lives remaining,'],
  breachLine2:['防衛ラインを突破されると敗北です。','a breach ends the run.'],
  missLine1:['残りライフが0になりました。','No lives remaining.'],
  missLine2:['ゲーム終了です。','The run is over.'],
  survival:['生存 {0}','SURVIVED {0}'],
  loading:['画像を読み込み中 {0}/{1}（{2}%）','Loading artwork {0}/{1} ({2}%)'],
  loadError:["読み込めません。もう一度お試しください。","Couldn't load. Try again."],
  uiSound:['サウンド','Sound'],uiMusic:['BGM','Music'],uiFx:['画面効果','Visual effects'],uiHaptics:['振動','Vibration'],
  uiFullscreen:['全画面','Fullscreen'],uiInstall:['インストール','Install app'],uiShare:['シェア','Share'],
  shareDesc:['ゲームのリンクを送る','Share the game link'],
  soundRetry:['タップして再生','Tap to play'],off:['オフ','Off'],on:['オン','On'],
  vibrationOff:['振動なし','No vibration'],vibrationFull:['すべて','All feedback'],vibrationPlayer:['プレイヤー中心','Player only'],
  fxLight:['軽量モード','Reduced effects'],fxFull:['すべて','All effects'],
  fullscreenApp:['アプリ表示を維持','Keep app view'],fullscreenBack:['通常表示へ','Exit fullscreen'],fullscreenEnter:['画面いっぱいに表示','Fill the screen'],
  installed:['インストール済み','Installed'],installHome:['ホーム画面に追加','Add to home screen'],
  resetConfirm:['すべてのプレイ記録を削除し、エースだけの初期状態に戻しますか？ この操作は取り消せません。','Delete all progress and start over with Ace only? This cannot be undone.'],
  language:['言語変更','Language'],autoLanguage:['端末の言語','Device language'],
  ace:['エース','Ace'],ruby:['ルビー','Ruby'],liam:['リア','Lia'],mechanic:['レンチ','Wrench'],
  scarlet:['スカーレット','Scarlet'],luna:['ルナ','Luna'],bunny:['バニー','Bunny'],zero:['ゼロ','Zero'],
  riot:['ライオット','Riot'],yuki:['ユキ','Yuki'],peach:['ピーチ','Peach']
 };
 const koreanCopy={
 "modeUnlock": "새 모드 해금!",
 "modeAvailable": "메인 메뉴에서 플레이할 수 있어요.",
 "guideSwarm": "작지만 많다. 공을 비스듬히 쳐서 뚫어라.",
 "guideDefense": "서브 전에 장치를 놓고 방어선을 지켜라.",
 "guideEndless": "끝없이 몰려온다. 얼마나 버틸래?",
 "paused": "쉬어 가자.<br>게임과 스킬 시간은 멈췄어.",
 "danger": "방어선 위기! 밀어내!",
 "approaching": "좀비가 방어선에 접근 중!",
 "heldLine": "방어선을 지켰다!",
 "lostLives": "남은 목숨 0.",
 "loadError": "불러오지 못했어요. 다시 시도해 주세요."
};
 function t(key,fallback,...args){
  const value=language==='ko'?(koreanCopy[key]??fallback):(catalog[key]?.[language==='ja'?0:1]??fallback);
  return args.length?value.replace(/\{(\d+)\}/g,(m,i)=>args[i]??m):value;
 }
 const originals=new WeakMap();
 function apply(){
  document.documentElement.lang=language;
  const n=language==='ja'?0:1;
  const text={
   '.score-compact small':['スコア','SCORE'],'#survival-metric small':['生存','SURVIVAL'],
   '#garage-open':['ガレージ','GARAGE'],'#boot-load-status':['読み込み準備中','Getting ready'],
   '#options-dialog h2':['設定','Settings'],'#reset-game-records small':['テスト用：すべての記録を初期化','Test only: reset all progress'],
   '#options-dialog .options-eyebrow':['設定','SETTINGS'],
   '#garage-heading':['ガレージ','GARAGE'],'#garage-close':['閉じる ×','Close ×'],
   '#radio-heading':['クレーンゲーム','CLAW MACHINE'],'#radio-open':['クレーン','CLAW'],'#app-close':['閉じる ✕','Close ✕'],
   '#result-options':['キャラと装備','DRIVER & TOOLS'],
   '.result-feature small':['スコア','SCORE'],'.result-record small':['最高スコア','BEST SCORE'],'.zz-results-chip small':['Zチップ','Z-CHIPS'],
   '#pause-settings':['設定','SETTINGS'],'#pause-main-menu':['メインメニュー','MAIN MENU'],
   '#fortress-ready>span':['防衛開始','START DEFENSE'],
   '#build-pick-wall>span':['バリケード','Barricade'],'#build-pick-bollard>span':['モグラバリア','Mole Bumper'],
   '#build-pick-ice>span':['氷結トラップ','Freeze Trap'],'#build-pick-lure>span':['アヒルデコイ','Duck Decoy'],'#build-pick-saw>span':['回転ノコギリ','Spin Saw'],
   '.options-hint':['振動：なし → プレイヤー中心 → すべて。設定を閉じるとゲームに戻ります。','Vibration cycles from Off to Player Only to All. Close settings to resume.']
  };
  const aria={
   '#game':['ドラッグまたは矢印キーで操作するゾンビアーケード','Zombie arcade game. Drag or use the arrow keys.'],
   '#pause':['一時停止','Pause'],'#options-toggle':['設定を開く','Open settings'],
   '#options-dialog':['設定','Settings'],'#options-close':['設定を閉じる','Close settings'],
   '.hero-options':['キャラクター選択','Character selection'],
   '.hero-options [data-step="-1"]':['前のキャラクター','Previous character'],
   '.hero-options [data-step="1"]':['次のキャラクター','Next character'],
   '#garage-close':['ガレージを閉じる','Close garage'],'#radio-close':['クレーンゲームを閉じる','Close claw machine'],
   '#upgrade-close':['強化画面を閉じる','Close upgrades'],
   '#upgrade-open':['強化','Upgrades'],'#garage-open':['ガレージ','Garage'],'#radio-open':['クレーンゲーム','Claw machine'],
   '#garage-heading':['ガレージ','Garage'],
   '#pause-settings':['設定を開く','Open settings'],
   '#overlay-fullscreen':['全画面表示に切り替える','Switch to fullscreen'],
   '#endless':['エンドレスを始める','Start Endless'],'#mini-horde':['スウォームを始める','Start Swarm'],'#fortress-horde':['ディフェンスを始める','Start Defense'],
   '#fortress-ready':['防衛開始','Start defense'],'#fortress-builder':['防衛設備の設置','Build defenses'],'#fortress-material':['使用資材 / 総資材','Materials used / total'],'#combo-overlay':['連続撃破コンボ','Kill combo'],
   '#results':['プレイ結果','Run summary'],'#share-url':['共有用ゲームリンク','Game link to share'],
   '#pause-main-menu':['メインメニューに戻る','Return to the main menu'],
   '#boot-scene':['ZOMBIE ZERO タイトル','ZOMBIE ZERO title'],
   '#boot-screen':['ZOMBIE ZERO ゲーム開始','Start ZOMBIE ZERO']
  };
  const set=(key,translations,attr)=>{
   const el=document.querySelector(key);if(!el)return;
   const data=originals.get(el)||{};
   if(!(attr in data))data[attr]=attr==='text'?el.textContent:el.getAttribute(attr);
   originals.set(el,data);
   const value=language==='ko'?data[attr]:translations[n];
   if(attr==='text'){if(el.textContent!==value)el.textContent=value;}
   else if(value===null)el.removeAttribute(attr);
   else el.setAttribute(attr,value);
  };
  for(const [k,v] of Object.entries(text))set(k,v,'text');
  for(const [k,v] of Object.entries(aria))set(k,v,'aria-label');
  // The button carries a nested wallet. Translate only its leading text node.
  const upgradeButton=document.getElementById('upgrade-open');
  const upgradeLabel=upgradeButton?.firstChild;
  if(upgradeLabel?.nodeType===3){
   if(!originals.has(upgradeLabel))originals.set(upgradeLabel,{text:upgradeLabel.nodeValue});
   upgradeLabel.nodeValue=language==='ja'?'強化 ':originals.get(upgradeLabel).text;
  }
  const select=document.getElementById('zz-language-select');
  if(select){
   select.value=temporary?language:choice;
   document.getElementById('zz-language-label').textContent=t('language','언어 변경');
   select.options[0].textContent=t('autoLanguage','기기 언어');
   const state=document.getElementById('zz-language-state');
   const selected=select.selectedOptions[0];
   state.textContent=selected.textContent;
   state.lang=selected.lang||language;
  }
 }
 function refresh(next){
  language=next;
  apply();
  document.dispatchEvent(new CustomEvent('zz-language-change',{detail:{language}}));
 }
 function setChoice(value){
  if(value!=='auto'&&!supported(value))return;
  choice=value;temporary=false;
  try{if(choice==='auto')localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,choice)}catch{}
  if(preview!==null)try{const uri=new URL(location.href);uri.searchParams.delete('lang');history.replaceState(history.state,'',uri)}catch{}
  refresh(choice==='auto'?device():choice);
 }
 document.documentElement.lang=language;
 window.ZZLocale=Object.freeze({get language(){return language},t,setChoice});
 document.addEventListener('DOMContentLoaded',()=>{
  apply();
  const select=document.getElementById('zz-language-select');
  select?.addEventListener('change',()=>setChoice(select.value));
 },{once:true});
 window.addEventListener('languagechange',()=>{if(!temporary&&choice==='auto')refresh(device())});
})();
