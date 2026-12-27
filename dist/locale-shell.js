'use strict';
(()=>{
 const entries={
  '설치형 전체화면':['アプリの全画面表示','Installed fullscreen'],
  '이미 설치형 전체화면 모드입니다. 시스템 바가 남아 있다면 Android 또는 브라우저의 표시 정책에 의해 제한된 상태일 수 있습니다.':['すでにアプリの全画面表示です。システムバーが残る場合は、端末やブラウザーの制限をご確認ください。','The app is already fullscreen. If system bars remain, your device or browser may be limiting fullscreen.'],
  '주소창 없이 플레이':['アドレスバーを隠す','Play without the address bar'],
  '이 브라우저에서는 전체화면 버튼을 지원하지 않습니다. Safari는 공유 → 홈 화면에 추가, Android Chrome은 메뉴 → 앱 설치 또는 홈 화면에 추가를 사용해 주세요.':['このブラウザーは全画面ボタンに対応していません。Safariは共有から、Android版Chromeはメニューからホーム画面に追加してください。','This browser does not support the fullscreen button. In Safari, use Share → Add to Home Screen. In Android Chrome, use Install app or Add to Home screen.'],
  '전체화면 실행 안내':['全画面表示について','Fullscreen help'],
  '현재 브라우저에서 전체화면 요청이 허용되지 않았습니다. Chrome 또는 Safari에서 이 링크를 직접 열고, 홈 화면에 추가한 뒤 실행해 주세요.':['全画面表示が許可されませんでした。ChromeまたはSafariでリンクを開き、ホーム画面に追加して起動してください。','Fullscreen was blocked. Open this link in Chrome or Safari, add it to your home screen, then launch it there.'],
  '설치형으로 실행 중':['アプリとして起動中','Running as an installed app'],
  '현재 주소창 없는 앱 모드입니다. 홈 화면의 ZOMBIE BALLS 아이콘으로 다시 실행할 수 있습니다. 시스템 바가 보이면 옵션의 전체화면 버튼을 한 번 눌러 주세요. 자동 전환은 최초 1회만 요청합니다.':['すでにアプリ表示です。ホーム画面のZOMBIE BALLSアイコンから再起動できます。システムバーが残る場合は設定の全画面ボタンを押してください。','You are already in app mode. Relaunch from the ZOMBIE BALLS icon on your home screen. If the system bars remain, tap Fullscreen in Settings.'],
  '앱 설치 안내':['アプリのインストール','Install the app'],
  '브라우저 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택해 주세요.':['ブラウザーのメニューからインストール、またはホーム画面への追加を選んでください。','Choose Install app or Add to Home screen in your browser menu.'],
  '홈 화면에 설치':['ホーム画面に追加','Add to Home Screen'],
  'Safari에서 게임 링크를 열고 공유 버튼 → 홈 화면에 추가 → 추가를 누르세요. 홈 화면의 ZOMBIE BALLS 아이콘으로 실행하면 주소창 없이 플레이합니다.':['Safariでゲームを開き、共有 → ホーム画面に追加を選びます。追加したアイコンから起動するとアドレスバーなしで遊べます。','Open the game in Safari and choose Share → Add to Home Screen. Launch it from the new icon to play without the address bar.'],
  'Chrome 또는 Safari에서 이 링크를 직접 열어주세요.':['ChromeまたはSafariでこのリンクを開いてください。','Open this link in Chrome or Safari.'],
  'PC Chrome/Edge는 주소창의 설치 아이콘을 사용할 수 있습니다.':['パソコンではChromeまたはEdgeのアドレスバーからインストールできます。','On desktop Chrome or Edge, use the install icon in the address bar.'],
  '앱 내부 브라우저라면 먼저 외부 브라우저로 열어 주세요.':['アプリ内ブラウザーの場合は、まず外部ブラウザーで開いてください。','If you are in an in-app browser, open the game in your browser first.'],
  'Chrome 메뉴 → 앱 설치 또는 홈 화면에 추가를 선택해 주세요. PC Chrome/Edge는 주소창의 설치 아이콘을 사용할 수 있습니다. 앱 내부 브라우저라면 먼저 외부 브라우저로 열어 주세요.':['Chromeのメニューからアプリをインストールするか、ホーム画面に追加してください。パソコンではChromeやEdgeのアドレスバーからインストールできます。アプリ内ブラウザーの場合は、まず外部ブラウザーで開いてください。','In Chrome, choose Install app or Add to Home screen. On desktop Chrome or Edge, use the install icon in the address bar. If you are in an in-app browser, open it in your browser first.'],
  '초기화 실패':['リセット失敗','Reset failed'],
  '게임 기록을 삭제하지 못했습니다. 다시 시도하세요.':['プレイ記録を削除できませんでした。もう一度お試しください。','Could not erase your game data. Please try again.'],
  '시작 이미지 로딩 실패 · 새로고침하여 다시 시도하세요.':['タイトル画像を読み込めませんでした。ページを再読み込みしてください。','Could not load the title artwork. Refresh and try again.'],
  '방벽':['バリケード','Barricade'],'두더지 차단봉':['モグラバリア','Mole Bumper'],'꽥꽥 유인기':['アヒルデコイ','Duck Decoy'],'빙글 톱날':['回転ノコギリ','Spin Saw'],'꽁꽁 포획기':['氷結トラップ','Freeze Trap'],
  '연속 드래그 설치 · 적과 공 차단':['ドラッグで連続設置。敵とボールを止める','Drag to place a row. Blocks enemies and balls.'],
  '드래그 연속 설치 · 솟을 때 밀치고 길을 막음':['ドラッグで連続設置。飛び出して敵を押し返す','Drag to place a row. Pops up to shove enemies back.'],
  '수직 스프링 점프 · 위쪽 90° 부채꼴 넉백':['真上へ跳び、前方90°の敵を弾く','Springs upward and knocks enemies back in a 90° arc.'],
  '주변 좀비 최대 3마리에 반복 피해':['周囲のゾンビ最大3体に連続ダメージ','Repeatedly damages up to 3 nearby zombies.'],
  '최대 4마리 당겨 결빙 · 대기 중 피해 절반':['最大4体を引き寄せて凍結。待機中の被ダメージ半減','Pulls in and freezes up to 4 zombies. Takes half damage while idle.'],
  '아이콘 드래그 또는 빈칸 드래그: 설치 · 기존 구조물 터치: 철거':['ドラッグで設置・設置済みの装置をタップで撤去','Drag to build. Tap an existing device to remove it.'],
  '놓으면 즉시 적용 · 전장 밖으로 놓으면 아이콘 설치 취소':['離して設置。戦場の外で離すとキャンセル','Release to place, or release outside the arena to cancel.'],
  '{0}칸 · {1} · 아이콘 직접 드래그 · 기존 구조물 터치: 철거':['{0}マス · {1} タップで撤去。','{0} tiles · {1} Tap a device to remove it.'],
  '기존 구조물 철거로 자재 확보 가능':['装置を撤去すると資材が戻る','Remove an existing device to recover materials.'],
  '설치 공간 부족':['設置スペース不足','Not enough space'],
  '설치 +{0} (자재 -{1}) · 철거 -{2} (환급 +{3})':['設置 +{0}（資材 −{1}）・撤去 −{2}（返却 +{3}）','Build +{0} (cost −{1}) · Remove −{2} (refund +{3})'],
  ' · 자재/공간 부족':['・資材かスペースが不足',' · Not enough materials or space'],
  'Claw machine playfield':['クレーンゲームのプレイエリア','Claw machine playfield'],
  'Inserted credit: {0}':['投入クレジット：{0}','Inserted credit: {0}'],
  'Insert one coin':['コインを1枚入れる','Insert one coin'],
  'Insert one coin · {0} available':['コインを1枚入れる（残り{0}枚）','Insert one coin · {0} available'],
  'Uninserted coins':['手持ちコイン','Uninserted coins'],
  'Move claw left or right':['クレーンを左右に動かす','Move claw left or right'],
  'Grab':['つかむ','Grab'],
  'Reset pile, costs {0} nuts':['景品を入れ直す（ナット{0}個）','Reset pile, costs {0} nuts'],
  'CREDIT':['投入','CREDIT'],'COINS':['コイン','COINS'],'PRIZES':['景品','PRIZES'],'PRIZE':['景品','PRIZE'],'REFILL':['補充','REFILL'],'RESET':['リセット','RESET'],'NUT':['ナット','NUT'],
  'READY':['準備OK','READY'],'SAVE ERROR':['保存エラー','SAVE ERROR'],'NEW PILE':['景品補充','NEW PILE'],'LOAD ERROR':['読込エラー','LOAD ERROR'],
  'SETTLING...':['整列中…','SETTLING…'],'ALIVE!':['動いた！','IT MOVED!'],'SHAKE!':['揺れた！','SHAKE!'],'GRABBING...':['キャッチ中…','GRABBING…'],
  'INSERT COIN':['コインを入れて','INSERT COIN'],'CREDIT +1':['クレジット +1','CREDIT +1'],
  'LUCKY GET {0}':['ラッキー！ {0}ゲット','LUCKY GET: {0}'],'GET {0}':['ゲット：{0}','GOT {0}'],
  'ALIVE':['動いた','IT MOVED'],'SHAKE':['揺れた','SHAKE'],'ESCAPED':['逃げられた','ESCAPED'],'SLIPPED':['すり抜けた','SLIPPED'],'MISS':['ハズレ','MISS'],
  'ZOMBIE':['ゾンビ','ZOMBIE'],' +{0} NUT':[' ナット +{0}',' +{0} NUT'],' NEW':[' 新登場',' NEW'],
  'FPS 진단 ON':['FPS表示 ON','FPS overlay ON'],'FPS 진단 OFF':['FPS表示 OFF','FPS overlay OFF'],
 };
 function t(source,...args){
  const lang=window.ZZLocale?.language;
  const value=entries[source]?.[lang==='ja'?0:lang==='en'?1:-1]??source;
  return args.length?value.replace(/\{(\d+)\}/g,(raw,i)=>args[i]??raw):value;
 }
 window.ZZShellLocale=Object.freeze({t});
})();
