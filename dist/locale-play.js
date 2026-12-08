'use strict';
// Runtime stage quips, citizen lines, round labels and the survivor roster.
(()=>{
 const rows=new Map([["신입 좀비 “앞줄이 명당이라면서요?”",["新人ゾンビ「最前列が特等席って言ったよね！？」","Rookie: “You said front row was the best!”"]],
["빅좀비 “내 등 뒤에서 단체 사진 찍지 마.”",["ビッグゾンビ「背中で何撮ってんだ？」","Big Zombie: “What are you filming back there?”"]],
["흰 봉투 “50L요. 자꾸 몇 킬로냐고 묻지 마요.”",["白い袋「50リットル。キロじゃないです」","White Bag: “Fifty liters. Not kilos.”"]],
["검은 봉투 “다쳤는데 왜 묶어 주시는 거죠?”",["黒い袋「痛いのに口を縛るんですか？」","Black Bag: “I'm hurt and you tie my mouth shut?”"]],
["생수병 “나 맞고 기절했는데 다들 원샷이래.”",["ペットボトル「気絶しただけなのに、イッキだって」","Bottle: “One hit. They called it a one-shot.”"]],
["대형 생수통 “살려 줘! 정수기가 날 알아봤어!”",["大型ボトル「シッ。サーバーが俺を探してる」","Jug: “Shh. The cooler's looking for me.”"]],
["나무상자 “눈 마주쳤잖아요. 개봉하지 마세요.”",["木箱「目、合ったよね？ 開けないで」","Crate: “We made eye contact. No opening me.”"]],
["쓰레기통 “입 벌리라더니 분리수거를 하네.”",["ゴミ箱「口は開けたけど、分別なんて聞いてないぞ」","Trash Can: “I opened wide. Nobody said recycling.”"]],
["드럼통 “세 대까진 폭행인데 네 대부터 박자가 맞아.”",["ドラム缶「3発は暴力。4発ならリズム」","Drum: “Three hits is assault. Four is rhythm.”"]],
["반쯤 감긴 눈 “윙크 아니에요. 부었어요.”",["半目ゾンビ「ウインクじゃないです。腫れてるんです」","Droopy Eyes: “I'm not winking. It's swollen.”"]],
["하트눈 좀비 “아까부터 날 노려. 우리 무슨 사이야?”",["ハート目ゾンビ「私ばっかり狙って…まさか」","Heart Eyes: “Only aiming at me? Don't tell me…”"]],
["금발 좀비 “탈색은 세 시간, 뚜껑 분리는 한 방.”",["金髪ゾンビ「ブリーチに3時間。フタは一撃」","Blond Zombie: “Three hours to bleach. One hit for the lid.”"]],
["빨간 머리 좀비 “내 뚜껑 누가 고추장 덮개로 썼냐.”",["赤毛ゾンビ「俺のフタ、なんでコチュジャンに？」","Redhead: “Why is my lid on the hot sauce?”"]],
["좀비 미용사 “앞머리만요? 뚜껑 맡기고 가세요.”",["ゾンビ美容師「前髪だけ？ フタは置いてって」","Stylist: “Just the bangs? Leave the lid.”"]],
["좀비 의사 “머리 여세요. 아, 벌써 열렸네요.”",["ゾンビ医師「頭を開けて。あ、もう開いてましたね」","Zombie Doctor: “Open your head. Oh, someone beat me to it.”"]],
["좀비 치과 “입만 벌리세요. 머리까지 말고요.”",["ゾンビ歯科医「口だけ開けてください。頭は開けなくていいです」","Zombie Dentist: “Open your mouth. Not your whole head.”"]],
["분실물 방송 “뇌 찾아가세요. 무슨 생각 했는지 대 보세요.”",["落とし物係「脳のお引き取りを。それ、ご自分の考えですよね？」","Lost & Found: “Claim your brain. Name one thought.”"]],
["좀비 유언 “내 뚜껑… 반찬통에 쓰지 마…”",["ゾンビの遺言「俺のフタ…保存容器には使うな…」","Last Words: “My lid… not for leftovers…”"]],
["좀비 보험 “사망 연도요? 가입 전이시네요.”",["ゾンビ保険「死亡日？ ご契約前ですね」","Insurance: “Date of death? Before coverage.”"]],
["좀비 인사팀 “평생직장 맞습니다. 죽고도 나오셨잖아요.”",["ゾンビ人事「終身雇用？ 死んでも出勤ですよ」","Zombie HR: “Job for life? You clock in dead, too.”"]],
["좀비 사장 “죽도록 일하랬지, 퇴근하랬어?”",["ゾンビ社長「死ぬ気で働け。帰れとは言ってない」","Boss: “Work yourself to death. No clocking out.”"]],
["좀비 식당 “산 사람 둘이요.” 전원이 숟가락을 놨다.",["ゾンビ食堂「生きてる人、2名です」ガチャッ。","Diner: “Two living guests.” Clatter."]],
["좀비 셀카 “하나, 둘, 뇌~ …야, 그걸 왜 꺼내.”",["ゾンビ自撮り「はい、脳みそ〜 …出すな！」","Selfie: “Say brains! …Don't take it out!”"]],
["좀비 명언 “머리를 맞대면 관통샷 한 방이다.”",["ゾンビの名言「頭を寄せれば貫通一発」","Proverb: “Heads together? One Piercing Shot.”"]],
["뒷줄 좀비 “관통이요? 앞줄 수당은 쟤가 받는데?”",["後列ゾンビ「なぜ俺まで？ 最前列手当はあいつなのに」","Back row: “Why me? He gets the front-row pay.”"]],
["벽 옆 좀비 “저 공 피했어! …누가 벽 세웠냐.”",["壁際ゾンビ「よけた！ …誰だ、壁を置いたの」","By the wall: “Dodged it! …Who built this wall?”"]],
["좀비 심판 “라인에 닿았습니다. 제 헤어라인에.”",["ゾンビ審判「ラインに触れました。私の生え際に」","Ref: “It hit the line. My hairline.”"]],
["좀비 코치 “공을 몸으로 막아!” 벤치가 텅 비었다.",["ゾンビコーチ「体で球を止めろ！」ベンチが無人になった。","Zombie Coach: “Block it with your body!” The bench emptied."]],
["좀비 주장 “맨 앞은 나한테 맡겨. 난 오늘 연차야.”",["ゾンビ主将「先頭は俺に任せろ。今日は有休だが」","Captain: “I'll take point. I'm off today, though.”"]],
["좀비 해설 “첫 안타입니다. 맞은 분은 안타깝고요.”",["ゾンビ実況「初ヒット！ 当たった人には痛い話です」","Announcer: “First hit! Rough for the guy it hit.”"]],
["에이스 “공에 사인해 줬더니 이마에 찍혔네.”",["エース「なんで俺のサインがおでこに？」","Ace: “Why's my autograph on your forehead?”"]],
["루비 “포수 누구야?” 좀비들이 일제히 뒤를 봤다.",["ルビー「捕るのは誰？」ゾンビが後ろを向いた。","Ruby: “Who's catching?” The zombies looked back."]],
["리아 “삑 소리 나는 공인데 왜 네가 삑 해?”",["リア「鳴くのはボールでしょ。なんでアンタが？」","Lia: “The ball squeaks. Why are you squeaking?”"]],
["렌치 “머리에서 나사 빠진 분! …한 줄로 서세요.”",["レンチ「頭のネジが外れた方、一列に！」","Wrench: “Screw loose? Single file, please.”"]],
["스칼렛 “다이아가 가짜라고? 그럼 왜 주워서 튀어?”",["スカーレット「偽物でしょ？ 持ち逃げする気？」","Scarlet: “It's fake. Why are you running with it?”"]],
["시민 “공 좀 주워 줘!” 좀비가 유언장을 접었다.",["市民「球、拾って！」ゾンビは遺言書を畳んだ。","Citizen: “Fetch the ball!” A zombie folded up its will."]],
["시민 “누가 밥솥 던졌어? 아직 취사 중이야!”",["市民「炊飯器は投げるな！ まだ炊いてる！」","Citizen: “Not the rice cooker! It's still cooking!”"]],
["시민 “썩은 사과 던져!” 한 입 베어 문 놈 누구냐.",["市民「腐ったリンゴを投げろ！」…誰がかじった？","Citizen: “Throw the rotten apple!” …Who bit it?"]],
["시민 “냉장고 던질 땐 자석 떼! 치킨집 번호!”",["市民「冷蔵庫はいい！ 唐揚げ屋の番号はダメ！」","Citizen: “Throw the fridge! Save the takeout number!”"]],
["좀비 응원단 “머리 위로 박수!” 뚜껑 셋이 닫혔다.",["ゾンビ応援団「頭の上で拍手！」フタが3つ閉まった。","Cheer Squad: “Clap overhead!” Three lids slammed shut."]],
["오리한테 밀린 좀비 “나 방금 가금류한테 졌어.”",["ゾンビ「俺…今、アヒルに負けた」","Zombie: “I… just lost to a duck.”"]],
["톱날 앞 좀비 “새치기하실 분? 오늘만 양보합니다.”",["ノコ刃の前のゾンビ「お先にどうぞ。今日だけ」","By the saw: “After you. Just this once.”"]],
["얼어붙은 좀비 “나 녹으면… 저 오리부터 불러.”",["凍ったゾンビ「溶けたら…アヒルを呼べ」","Frozen Zombie: “When I thaw… call the duck.”"]],
["두더지 “누가 내 초인종 밟았냐.” 좀비가 날아갔다.",["モグラ「チャイム踏んだの誰？」ゾンビが飛んだ。","Mole: “Who stepped on my doorbell?” A zombie flew."]],
["방벽 뒤 좀비 “여기 안전해.” 방벽에 금이 갔다.",["壁の裏のゾンビ「ここは安全だ」バキッ。","Behind the wall: “We're safe here.” Crack."]],
["불붙은 좀비 “생수병 어디 갔어!” 생수병이 뛰기 시작했다.",["燃えるゾンビ「ペットボトル！」ボトルは逃げた。","Flaming Zombie: “Water bottle!” It bolted."]],
["좀비 안과 “공이 셋으로 보여요.” 의사도 피했다.",["ゾンビ眼科「ボールが3つに見えます」医師もよけた。","Zombie eye clinic: “I see three balls.” The doctor ducked, too."]],
["좀비 점호 “머릿수는 맞는데 뚜껑이 하나 남습니다.”",["ゾンビ点呼「人数よし。フタ1個余り」","Roll Call: “Head count's right. One spare lid.”"]],
["좀비 장례식 “고인이 지각하셔서 잠시만 기다릴게요.”",["ゾンビ葬儀「故人が遅刻しております」","Funeral: “The deceased is running late.”"]],
["마지막 좀비 “나 하나 남았는데 왜 복식으로 쳐요?”",["最後のゾンビ「一人なのに、なんでダブルス？」","Last Zombie: “Just me. Why doubles?”"]],
["다시 왔어!",["また来たよ！","I'm back!"]],
["나만 믿어!",["任せて！","I got this!"]],
["한 번 더!",["もう一度！","One more!"]],
["돌아왔다!",["戻ったぞ！","I'm here!"]],
["복귀 완료!",["もう一度いくぞ！","Back at it!"]],
["아직 안 끝났어!",["まだだ！","Not yet!"]],
["내가 막을게!",["ここは任せて！","I'll stop it!"]],
["뒤를 부탁해!",["後ろは頼んだ！","Cover me!"]],
["으악! 막았다!",["あっ、止めた！","Whoa, got it!"]],
["이 몸이 막는다!",["ここは俺が！","I've got this side!"]],
["살신성인!",["体で止める！","Body block!"]],
["내가 지킨다!",["私が守る！","I'll hold here!"]],
["파이팅!",["がんばれ！","Go, go!"]],
["막아줘!",["止めて！","Stop it!"]],
["멋져!",["カッコいい！","Looking good!"]],
["최고야!",["最高！","You're the best!"]],
["조심해!",["気をつけて！","Watch out!"]],
["가자!",["いくぞ！","Let's go!"]],
["씩스쎄븐~!",["シックスセブン！","Six-seven!"]],
["사랑해요",["大好き！","Love you!"]],
["확간다",["突っ込め！","Full send!"]],
["통쾌!",["スカッとした！","Sweet!"]],
["쫌 치는데?",["やるじゃん？","Not bad, huh?"]],
["이 맛이지!",["これだよ！","That's it!"]],
["캬~ 시원해!",["スカッとした！","That hit the spot!"]],
["오늘 폼 뭐야?",["今日キレッキレ！","You're on fire!"]],
["나이스 샷!",["ナイスショット！","Nice shot!"]],
["가보자고!",["いこうぜ！","Here we go!"]],
["어우야!",["おおっと！","Whoa!"]],
["오, 제법인데?",["お、やるね！","Not bad!"]],
["짜릿하다!",["しびれる！","Electric!"]],
["실화냐?",["マジか？","For real?"]],
["이게 되네?",["これ、いけるの？","That worked?!"]],
["이거지 이거!",["これこれ！","That's the stuff!"]],
["오우~ 예!",["オーイェー！","Oh, yeah!"]],
["대박 사건!",["ヤバすぎ！","No way!"]],
["공 좀 친다!",["打つねぇ！","You can hit!"]],
["얼씨구!",["よっしゃ！","Heck yeah!"]],
["화끈하다!",["アツい！","On fire!"]],
["오, 보급이다!",["補給だ！","Supplies!"]],
["득템이다!",["アイテムゲット！","Nice loot!"]],
["선물 왔어요!",["お届け物です！","Present's here!"]],
["아이템 좋다!",["これは使える！","That'll do!"]],
["보스 잡았다!",["ボスを倒した！","Boss down!"]],
["드디어 끝났어!",["終わった！","It's over!"]],
["시민 +1 복귀!",["市民 +1","Citizen +1"]],
["광역 지원 사격!",["援護射撃！","Fire support!"]],
["공을 지켜냈다!",["ボールを守った！","Ball saved!"]],
["으악! 독침이야!",["毒針に注意！","Watch the stinger!"]],
["으악! 쓰레기다!",["ゴミが飛んでくる！","Flying trash!"]],
["한 방 간다!",["一発いくぞ！","Here it comes!"]],
["SWARM",["スウォーム","SWARM"]],
["DEFENSE",["ディフェンス","DEFENSE"]],
["ENDLESS",["エンドレス","ENDLESS"]],
["STAGE",["ステージ","STAGE"]],
["WAVE",["ウェーブ","WAVE"]],
["STAGE CLEAR !",["ステージクリア !","STAGE CLEAR !"]],
["LAST STAND!",["最後の抵抗！","LAST STAND!"]],
["BOSS WAVE",["ボスウェーブ","BOSS WAVE"]],
["PAUSED",["一時停止","PAUSED"]],
["GAME OVER",["ゲームオーバー","GAME OVER"]],
["VICTORY",["全ステージクリア","VICTORY"]],
["TRY AGAIN",["リトライ","TRY AGAIN"]],
["PLAY AGAIN",["もう一度","PLAY AGAIN"]],
["RESUME",["ゲームに戻る","RESUME"]],
["GAME START",["ゲーム開始","GAME START"]],
["CAMPAIGN",["キャンペーン","CAMPAIGN"]],
["SURVIVED",["生存時間","SURVIVED"]],
["BEST",["ベスト","BEST"]],
["SCORE",["スコア","SCORE"]],
["CLEARED",["クリア","CLEARED"]],
["NEW",["新登場","NEW"]],
["그린 좀비 · 드럼통 · 포장 박스",["グリーン・ドラム缶・段ボール","Green zombie · Oil drum · Cardboard box"]],
["그린 좀비 중심 대열",["グリーンゾンビ中心の隊列","Green zombie formation"]],
["그린 좀비",["グリーンゾンビ","Green Zombie"]],
["드럼통 좀비 · 레드",["ドラム缶ゾンビ・赤","Oil Drum Zombie · Red"]],
["드럼통 좀비 · 블랙",["ドラム缶ゾンビ・黒","Oil Drum Zombie · Black"]],
["브레인 큐브 · 레드",["ブレインキューブ・赤","Brain Cube · Red"]],
["일회용 포장 박스 좀비",["段ボールゾンビ","Cardboard Box Zombie"]],
["나무 상자 좀비",["木箱ゾンビ","Wooden Crate Zombie"]],
["브레인 큐브 · 블랙",["ブレインキューブ・黒","Brain Cube · Black"]],
["브레인 큐브 · 옐로",["ブレインキューブ・黄","Brain Cube · Yellow"]],
["빅 좀비",["ビッグゾンビ","Big Zombie"]],
["쓰레기통 좀비",["ゴミ箱ゾンビ","Trash Can Zombie"]],
["대형 생수통 좀비",["大型ボトルゾンビ","Water Jug Zombie"]],
["큰 쓰레기 좀비",["大型ゴミ袋ゾンビ","Giant Trash Bag Zombie"]],
["진군 속도",["進軍速度","March speed"]],
["출전할 생존자를 선택하세요.",["出撃する生存者を選んでください。","Choose a survivor."]],
["캐릭터 준비 중…",["キャラクターを準備中…","Loading character…"]],
["스테이지 준비 중…",["ステージを準備中…","Loading stage…"]],
["캐릭터 리소스 준비 실패",["キャラクター素材の読み込みに失敗","Could not load character assets"]],
["다시 시작하세요.",["もう一度お試しください。","Please try again."]],
["캐릭터 선택 화면으로 돌아가기",["キャラクター選択に戻る","Back to character selection"]],
["루나 · 초승달 호버카와 별봉",["ルナ・三日月ホバーカーと星の杖","Luna · Crescent hovercar and star wand"]],
["스포츠카와 명품백",["スポーツカーと高級バッグ","Sports car and designer handbag"]],
["차량과 전용 무기",["車両と専用武器","Vehicle and signature weapon"]],
["연속 처치",["連続撃破","kill streak"]],
["테니스공으로 좀비를 물리쳐 보세요!",["テニスボールでゾンビをやっつけよう！","Fight zombies with a tennis ball!"]],
["링크 복사 완료!",["リンクをコピーしました！","Link copied!"]],
["GUARDIAN",["ガーディアン","GUARDIAN"]],
["SPEEDSTER",["スピードスター","SPEEDSTER"]],
["BREAKER",["ブレイカー","BREAKER"]],
["TRICKSHOT",["トリックショット","TRICKSHOT"]],
["DIVA",["歌姫","DIVA"]],
["SPELL MIXER",["スペルミキサー","SPELL MIXER"]],
["SPEED RACER",["スピードレーサー","SPEED RACER"]],
["EXECUTIONER",["エグゼキューショナー","EXECUTIONER"]],
["ROCK STRIKER",["ロックストライカー","ROCK STRIKER"]],
["SNOW RACER",["スノーレーサー","SNOW RACER"]],
["BURGER CHEF",["バーガーシェフ","BURGER CHEF"]],
["넓은 라켓 · 코너 커버 · 안정적인 정타",["幅広ラケット・隅までカバー・安定した打点","Wide racket · Corner coverage · Accurate returns"]],
["스피드 720 · 정타 강타 · 스킬 +35%",["速度720・芯で強打・スキル+35%","Speed 720 · Strong centered hits · Skill duration +35%"]],
["해머 · 공격 2.2 · 2회 리턴마다 연쇄 타격",["ハンマー・攻撃2.2・2リターンごとに連鎖攻撃","Hammer · Attack 2.2 · Chain strike every 2 returns"]],
["스패너 · 넓은 반사각 · 벽 충전 연쇄 타격",["スパナ・広い反射角・壁反射で連鎖攻撃","Wrench · Wide angles · Wall bounces power chain strikes"]],
["명품백 · 속도 780 · 공격 2.0 · 체력 5 · 프리즘 강타",["高級バッグ・速度780・攻撃2.0・ライフ5・プリズム強打","Designer bag · Speed 780 · Attack 2.0 · 5 lives · Prism smash"]],
["별 마법봉 · 스킬 중첩마다 공격 +8% · 기존 공 스킬 연장",["星の杖・スキル重複ごとに攻撃+8%・発動中の効果を延長","Star wand · Attack +8% per stacked skill · Extends active ball skills"]],
["당근 배트 · 연속 리턴마다 공 속도 +4% · 최대 +20%",["ニンジンバット・連続リターンで球速+4%・最大+20%","Carrot bat · Ball speed +4% per consecutive return · Max +20%"]],
["흑염 대검 · 체력 25% 이하 적 공격 +50% · 보스 +25%",["黒炎の大剣・体力25%以下の敵に攻撃+50%・ボスには+25%","Blackflame blade · +50% attack at 25% HP or less · +25% vs bosses"]],
["V자 기타 · 적 5회 타격마다 베이스 충격파로 주변 좀비 넉백",["V字ギター・敵に5ヒットごとに低音の衝撃波で周囲をノックバック","V guitar · Bass shockwave pushes nearby zombies every 5 hits"]],
["하키 스틱 · 적 투사체 접근 시 0.8초 속도 +35% · 재발동 4초",["ホッケースティック・敵弾接近で速度+35%が0.8秒・再発動4秒","Hockey stick · Near enemy shots: +35% speed for 0.8s · 4s cooldown"]],
["프라이팬 · 타격한 적 2초간 감속 30% · 화염 전염 반경 +20%",["フライパン・当てた敵を2秒間30%減速・延焼半径+20%","Frying pan · Hit enemies −30% speed for 2s · Fire spread radius +20%"]],
["GUARDIAN · 최대 수비 범위 · 정교한 코너 컨트롤",["ガーディアン・最大の守備範囲・的確なコーナー操作","GUARDIAN · Widest defense · Precise corner control"]],
["SPEEDSTER · 중심 타격 넉백 · 스킬 +35%",["スピードスター・芯で打つとノックバック・スキル+35%","SPEEDSTER · Center hits knock back · Skill duration +35%"]],
["BREAKER · 파괴력 2.2 · 반사 2회마다 연쇄 충격",["ブレイカー・威力2.2・2リターンごとに連鎖衝撃","BREAKER · Attack 2.2 · Chain shock every 2 returns"]],
["TRICKSHOT · 특수 반사각 · 벽 반사 후 강화 및 연쇄 타격",["トリックショット・特殊な反射角・壁反射で強化し連鎖攻撃","TRICKSHOT · Unique angles · Power and chain hits after wall bounces"]],
["DIVA · 속도 780 · 공격 2.0 · 체력 5 · 3번째 리턴 프리즘 타격",["歌姫・速度780・攻撃2.0・ライフ5・3リターン目でプリズム攻撃","DIVA · Speed 780 · Attack 2.0 · 5 lives · Prism hit on third return"]],
["SPELL MIXER · 스킬 중첩 최대 +32% · 아이템 획득 시 공 스킬 +1초",["スペルミキサー・重複時最大+32%・アイテム獲得でボールスキル+1秒","SPELL MIXER · Up to +32% from stacking · Pickups add 1s to ball skills"]],
["SPEED RACER · 연속 리턴 속도 최대 +20% · 공마다 독립 적용",["スピードレーサー・連続リターンで最大球速+20%・ボールごとに適用","SPEED RACER · Return speed up to +20% · Tracked per ball"]],
["EXECUTION · 체력 25% 이하 적 추가 피해 · 파워/관통 특화",["処刑・体力25%以下の敵に追加ダメージ・パワー／貫通特化","EXECUTION · Extra damage at 25% HP or less · Power/Pierce specialist"]],
["BASS IMPACT · 5회 타격마다 주변 좀비 밀어내기",["ベースインパクト・5ヒットごとに周囲のゾンビを押し返す","BASS IMPACT · Pushes nearby zombies back every 5 hits"]],
["NINJA PANIC · 근접 투사체 회피 가속 · 질질볼 특화",["忍者パニック・敵弾接近で加速回避・スロー特化","NINJA PANIC · Speed burst near enemy shots · Slow specialist"]],
["ALL YOU CAN EAT · 적 감속 · 화염 전염 범위 증가",["食べ放題・敵を減速・延焼範囲拡大","ALL YOU CAN EAT · Slows enemies · Wider fire spread"]],
["시민 바주카",["市民のバズーカ","Citizen Bazooka"]],
["더블볼",["ダブルボール","Double Ball"]],
["트리플볼",["トリプルボール","Triple Ball"]],
["파워볼",["パワーボール","Power Ball"]],
["화염볼",["火炎ボール","Fire Ball"]],
["슬로우",["スロー","Slow"]],
["관통샷",["貫通ショット","Piercing Shot"]],
["보호막",["シールド","Shield"]],
["시민이 3초마다 희귀 광역 로켓 · 피해 8",["市民が3秒ごとに範囲ロケットを発射・ダメージ8","Citizen fires an area rocket every 3s · 8 damage"]],
["공 2개",["ボール2個","2 balls"]],
["공 3개",["ボール3個","3 balls"]],
["크기·공격력 ×2",["大きさ・攻撃力×2","Size and attack ×2"]],
["강화할수록 점화·전염 범위 및 연소 대상 증가",["強化で着火・延焼範囲と燃焼する敵の数が増加","Upgrades widen ignition and fire spread and burn more enemies"]],
["좀비와 적 투사체는 질질~ 공은 쌩쌩!",["ゾンビと敵弾はのろのろ、ボールはビュンビュン！","Zombies and enemy shots crawl. Your ball still flies!"]],
["10초간 적을 관통 · 충돌당 크리티컬 피해 ×2",["10秒間敵を貫通・命中ごとにクリティカルダメージ×2","Pierces enemies for 10s · Critical damage ×2 per hit"]],
["바닥에서 공 반사",["床でボールが跳ね返る","Bounces the ball off the floor"]],
["{0}초",["{0}秒","{0}s"]],
["MAIN MENU",["メインメニュー","MAIN MENU"]],
["{0} CLEARED",["{0}ステージクリア","{0} CLEARED"]],
["Stage {0} introduction",["ステージ{0}の導入","Stage {0} introduction"]],
["좀비도 잠깐 쉬는 중...<br>게임과 스킬 시간은 정지합니다.",["ゾンビもひと休み。<br>ゲームとスキルの残り時間は停止中です。","Even zombies need a breather.<br>Gameplay and skill timers are paused."]]]);
 // Raw Korean source strings remain stable keys for dialogue selection.
 const korean=new Map([
 [
  "신입 좀비 “앞줄이 명당이라면서요?”",
  "신입 좀비 “앞줄이 명당이라며?!”"
 ],
 [
  "빅좀비 “내 등 뒤에서 단체 사진 찍지 마.”",
  "빅좀비 “내 등 뒤에서 뭐 찍냐?”"
 ],
 [
  "흰 봉투 “50L요. 자꾸 몇 킬로냐고 묻지 마요.”",
  "흰 봉투 “50리터지, 킬로가 아니에요.”"
 ],
 [
  "검은 봉투 “다쳤는데 왜 묶어 주시는 거죠?”",
  "검은 봉투 “아픈데 입을 묶어요?”"
 ],
 [
  "생수병 “나 맞고 기절했는데 다들 원샷이래.”",
  "생수병 “기절한 건데, 원샷이래.”"
 ],
 [
  "대형 생수통 “살려 줘! 정수기가 날 알아봤어!”",
  "대형 생수통 “쉿. 정수기가 날 찾고 있어.”"
 ],
 [
  "나무상자 “눈 마주쳤잖아요. 개봉하지 마세요.”",
  "나무상자 “눈 마주쳤죠? 이제 열지 마요.”"
 ],
 [
  "쓰레기통 “입 벌리라더니 분리수거를 하네.”",
  "쓰레기통 “입 벌리랬지, 분리수거 하랬냐?”"
 ],
 [
  "드럼통 “세 대까진 폭행인데 네 대부터 박자가 맞아.”",
  "드럼통 “세 대는 폭행. 네 대면 박자.”"
 ],
 [
  "하트눈 좀비 “아까부터 날 노려. 우리 무슨 사이야?”",
  "하트눈 좀비 “왜 나만 노려? 설마…”"
 ],
 [
  "금발 좀비 “탈색은 세 시간, 뚜껑 분리는 한 방.”",
  "금발 좀비 “탈색 세 시간. 뚜껑은 한 방.”"
 ],
 [
  "빨간 머리 좀비 “내 뚜껑 누가 고추장 덮개로 썼냐.”",
  "빨간 머리 좀비 “내 뚜껑이 왜 고추장에 있어?”"
 ],
 [
  "좀비 미용사 “앞머리만요? 뚜껑 맡기고 가세요.”",
  "좀비 미용사 “앞머리만요? 뚜껑은 놓고 가세요.”"
 ],
 [
  "분실물 방송 “뇌 찾아가세요. 무슨 생각 했는지 대 보세요.”",
  "분실물 방송 “뇌 찾아가세요. 본인 생각 맞죠?”"
 ],
 [
  "좀비 유언 “내 뚜껑… 반찬통에 쓰지 마…”",
  "좀비 유언 “내 뚜껑… 반찬통엔 안 돼…”"
 ],
 [
  "좀비 보험 “사망 연도요? 가입 전이시네요.”",
  "좀비 보험 “사망일이요? 가입 전인데요.”"
 ],
 [
  "좀비 인사팀 “평생직장 맞습니다. 죽고도 나오셨잖아요.”",
  "좀비 인사팀 “평생직장요? 죽고도 출근인데.”"
 ],
 [
  "좀비 사장 “죽도록 일하랬지, 퇴근하랬어?”",
  "좀비 사장 “죽도록 일하랬지, 누가 퇴근하래?”"
 ],
 [
  "좀비 식당 “산 사람 둘이요.” 전원이 숟가락을 놨다.",
  "좀비 식당 “산 사람 둘이요.” 달그락."
 ],
 [
  "좀비 셀카 “하나, 둘, 뇌~ …야, 그걸 왜 꺼내.”",
  "좀비 셀카 “하나, 둘, 뇌~ …그걸 왜 꺼내!”"
 ],
 [
  "좀비 명언 “머리를 맞대면 관통샷 한 방이다.”",
  "좀비 명언 “머리 맞대면 관통샷 한 방.”"
 ],
 [
  "뒷줄 좀비 “관통이요? 앞줄 수당은 쟤가 받는데?”",
  "뒷줄 좀비 “왜 나까지? 앞줄 수당은 쟤가 받는데.”"
 ],
 [
  "벽 옆 좀비 “저 공 피했어! …누가 벽 세웠냐.”",
  "벽 옆 좀비 “피했다! …누가 벽 세웠냐.”"
 ],
 [
  "좀비 심판 “라인에 닿았습니다. 제 헤어라인에.”",
  "좀비 심판 “라인에 닿았습니다. 제 헤어라인에.”"
 ],
 [
  "좀비 주장 “맨 앞은 나한테 맡겨. 난 오늘 연차야.”",
  "좀비 주장 “맨 앞은 나한테 맡겨. 난 오늘 연차야.”"
 ],
 [
  "좀비 해설 “첫 안타입니다. 맞은 분은 안타깝고요.”",
  "좀비 해설 “첫 안타! 맞은 분은 안타깝고요.”"
 ],
 [
  "에이스 “공에 사인해 줬더니 이마에 찍혔네.”",
  "에이스 “내 사인이 왜 네 이마에?”"
 ],
 [
  "루비 “포수 누구야?” 좀비들이 일제히 뒤를 봤다.",
  "루비 “포수 누구야?” 좀비들이 뒤를 봤다."
 ],
 [
  "리아 “삑 소리 나는 공인데 왜 네가 삑 해?”",
  "리아 “공이 삑 해야지. 왜 네가 삑 해?”"
 ],
 [
  "렌치 “머리에서 나사 빠진 분! …한 줄로 서세요.”",
  "렌치 “나사 빠진 분! 한 줄로 서세요.”"
 ],
 [
  "스칼렛 “다이아가 가짜라고? 그럼 왜 주워서 튀어?”",
  "스칼렛 “가짜라며? 왜 들고 튀어?”"
 ],
 [
  "시민 “누가 밥솥 던졌어? 아직 취사 중이야!”",
  "시민 “밥솥 던지지 마! 아직 취사 중!”"
 ],
 [
  "시민 “썩은 사과 던져!” 한 입 베어 문 놈 누구냐.",
  "시민 “썩은 사과 던져!” …누가 한 입 먹었냐."
 ],
 [
  "시민 “냉장고 던질 땐 자석 떼! 치킨집 번호!”",
  "시민 “냉장고는 돼! 치킨집 번호는 안 돼!”"
 ],
 [
  "좀비 응원단 “머리 위로 박수!” 뚜껑 셋이 닫혔다.",
  "좀비 응원단 “머리 위로 박수!” 뚜껑 셋 닫힘."
 ],
 [
  "오리한테 밀린 좀비 “나 방금 가금류한테 졌어.”",
  "좀비 “나… 방금 오리한테 졌어.”"
 ],
 [
  "톱날 앞 좀비 “새치기하실 분? 오늘만 양보합니다.”",
  "톱날 앞 좀비 “먼저 가세요. 오늘만.”"
 ],
 [
  "얼어붙은 좀비 “나 녹으면… 저 오리부터 불러.”",
  "얼어붙은 좀비 “나 녹으면… 오리 불러.”"
 ],
 [
  "두더지 “누가 내 초인종 밟았냐.” 좀비가 날아갔다.",
  "두더지 “초인종 밟은 사람?” 좀비가 날았다."
 ],
 [
  "방벽 뒤 좀비 “여기 안전해.” 방벽에 금이 갔다.",
  "방벽 뒤 좀비 “여긴 안전해.” 쩍."
 ],
 [
  "불붙은 좀비 “생수병 어디 갔어!” 생수병이 뛰기 시작했다.",
  "불붙은 좀비 “생수병!” 생수병이 뛰었다."
 ],
 [
  "좀비 점호 “머릿수는 맞는데 뚜껑이 하나 남습니다.”",
  "좀비 점호 “인원 맞고, 뚜껑 하나 남습니다.”"
 ],
 [
  "좀비 장례식 “고인이 지각하셔서 잠시만 기다릴게요.”",
  "좀비 장례식 “고인이 지각 중입니다.”"
 ],
 [
  "마지막 좀비 “나 하나 남았는데 왜 복식으로 쳐요?”",
  "마지막 좀비 “나 혼자인데 왜 복식?”"
 ],
 [
  "복귀 완료!",
  "다시 간다!"
 ],
 [
  "아직 안 끝났어!",
  "아직이야!"
 ],
 [
  "으악! 막았다!",
  "앗, 막았다!"
 ],
 [
  "이 몸이 막는다!",
  "여긴 내가!"
 ],
 [
  "살신성인!",
  "몸으로 막아!"
 ],
 [
  "캬~ 시원해!",
  "캬, 시원하다!"
 ],
 [
  "오, 제법인데?",
  "오, 제법!"
 ],
 [
  "오, 보급이다!",
  "보급 왔다!"
 ],
 [
  "아이템 좋다!",
  "이건 쓸 만해!"
 ],
 [
  "드디어 끝났어!",
  "끝났다!"
 ],
 [
  "시민 +1 복귀!",
  "시민 +1"
 ],
 [
  "광역 지원 사격!",
  "지원 사격!"
 ],
 [
  "공을 지켜냈다!",
  "공을 살렸다!"
 ],
 [
  "으악! 독침이야!",
  "독침 조심!"
 ],
 [
  "으악! 쓰레기다!",
  "쓰레기 날아온다!"
 ]
]);
 function text(original,...args){
  const language=window.ZZLocale?.language;
  const pair=language==='ja'||language==='en'?rows.get(original):null;
  const result=language==='ko'?(korean.get(original)??original):(pair?.[language==='ja'?0:1]??original);
  return args.length?result.replace(/\{(\d+)\}/g,(m,i)=>args[i]??m):result;
 }
 window.ZZGameLocale=Object.freeze({text});
})();
