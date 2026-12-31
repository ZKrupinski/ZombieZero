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
 // v751: dialogue content and localized text are generated from docs/dialogue-v751.tsv.
 for(const [ko,ja,en] of [["떼끼, 이놈!","こらっ！","Take that!"],["아이고, 잘한다!","おお、上手だね！","That's my champ!"],["정신 차려라!","目を覚ましな！","Wake up, you!"],["속이 다 시원해!","すっきりしたよ！","What a relief!"],["한방에 갔네!","一発だね！","One good whack!"],["기운도 좋지!","元気だねえ！","Full of beans!"],["밥값 한다!","ご飯の分だ！","Earned dinner!"],["다 쓸어버려!","みんな片付けな！","Sweep them out!"],["이래야 내 손주지!","さすがだね！","My grandkid!"],["쉬엄쉬엄 해!","無理するな！","Don't wear out!"],["밥은 먹었냐?","ご飯食べた？","Had dinner yet?"],["이것도 먹어라!","これも食べな！","Have some more!"],["잘 챙겨라!","大事にしな！","Keep that safe!"],["복덩이 왔네!","福が来た！","Lucky find!"],["얼른 주워!","早く拾いな！","Pick it up!"],["이제 김장하자!","漬物でも作ろう！","Back to cooking!"],["집에 가자!","家に帰ろう！","Time to go home!"],["이제 밥 먹자!","ご飯にしよう！","Dinner time!"],["밥상 차려!","食卓の支度！","Set the table!"],["아이고, 살았다!","ああ、助かった！","We're saved!"],["아직 현역이야!","まだ現役だ！","Still got it!"],["이 정도는 껌이지!","朝飯前だ！","Easy as pie!"],["나 때는 말이야!","わしの頃はな！","Back in my day!"],["제법 하는구먼!","やるじゃないか！","Not bad at all!"],["잘 맞혔구먼!","見事じゃ！","Right on target!"],["다 덤벼!","かかってこい！","Bring it on!"],["이것도 운동이지!","いい運動だ！","Good exercise!"],["젊은 기운 좋군!","若さじゃな！","Youthful energy!"],["아직 끄떡없어!","まだまだだ！","Still standing!"],["차례차례 가세!","順番にな！","One by one!"],["이게 횡재지!","こりゃ得した！","What a windfall!"],["아껴 쓰게!","大事に使え！","Use it wisely!"],["내 몫도 있나?","わしの分は？","Any for me?"],["좋은 물건이군!","いい品だ！","Fine equipment!"],["보물 찾았네!","宝物だ！","Found treasure!"],["이제 장기 두자!","将棋でも指そう！","Chess time!"],["점심 먹으러 가세!","昼飯にしよう！","Let's get lunch!"],["허리 좀 펴자!","腰を伸ばそう！","Time to stretch!"],["한숨 돌리겠군!","ひと休みだ！","Finally a break!"],["오늘도 팔팔해!","今日も元気だ！","Fit as a fiddle!"],["전원 체포!","全員逮捕！","All arrested!"],["현행범 잡았다!","現行犯だ！","Caught you!"],["움직이지 마!","動くな！","Freeze!"],["딱 걸렸어!","確保だ！","Got you!"],["완벽한 제압!","制圧成功！","Suspect down!"],["한 놈씩 와!","一人ずつ来い！","One at a time!"],["줄 서세요!","一列に並べ！","Single file!"],["수갑이 부족해!","手錠が足りん！","Need more cuffs!"],["통제 중입니다!","制圧中！","Under control!"],["새치기 금지!","割り込み禁止！","No cutting in!"],["지원 도착!","援護到着！","Backup arrived!"],["장비 확보!","装備確保！","Gear secured!"],["보급 확인!","補給確認！","Supply confirmed!"],["증거품인가?","証拠品か？","Is that evidence?"],["지원 요청 성공!","応援確保！","Backup secured!"],["상황 종료!","状況終了！","All clear!"],["사건 해결!","事件解決！","Case closed!"],["순찰 끝!","巡回終了！","Patrol complete!"],["퇴근 좀 하자!","やっと退勤！","Off duty at last!"],["이상 무!","異常なし！","No further trouble!"],["상했잖아!","腐ってるぞ！","That one's rotten!"],["주문 취소!","注文取消！","Order canceled!"],["한 방에 다졌어!","みじん切りだ！","Finely chopped!"],["잘 익었네!","焼き加減よし！","Perfectly cooked!"],["위생 불량!","衛生違反！","Health code fail!"],["손님, 한 줄로!","お客さん、一列に！","Single file, folks!"],["주방 만석!","厨房は満員！","Kitchen's packed!"],["연속 주문이네!","注文が続く！","Orders piling up!"],["요리 속도 좋아!","手際がいい！","Chef's on fire!"],["다 익혀 버려!","全部焼いちまえ！","Cook 'em all!"],["재료 왔다!","食材が来た！","Ingredients in!"],["소금 좀 뿌려!","塩をひと振り！","Add some salt!"],["특제 소스다!","特製ソース！","Secret sauce!"],["오늘의 특선!","本日のおすすめ！","Today's special!"],["좋은 재료네!","いい食材だ！","Fresh ingredients!"],["식사 끝!","お食事終了！","Dinner's over!"],["주방 마감!","厨房終了！","Kitchen closed!"],["밥값 내고 가!","お会計だ！","Pay the bill!"],["오늘은 휴무야!","本日休業！","Closed for today!"],["디저트는 없어요!","デザートなし！","No dessert!"],["성과 좋습니다!","成果良好！","Great results!"],["이건 특근수당!","特勤手当だ！","Bonus pay, please!"],["칼퇴 각이다!","定時で帰れる！","Home on time!"],["보고 완료!","報告完了！","Report done!"],["한 건 처리!","一件処理！","Task completed!"],["업무 속도 최고!","仕事が速い！","Peak productivity!"],["회의 취소!","会議中止！","Meeting canceled!"],["줄줄이 처리!","次々処理！","Queue cleared!"],["월급 올려줘!","給料上げて！","Give us a raise!"],["오늘 야근 없지?","残業なしだよね？","No overtime?"],["커피 좀 줘!","コーヒーくれ！","Coffee, please!"],["보너스인가요?","ボーナスですか？","Is that a bonus?"],["비품 추가!","備品追加！","More supplies!"],["이건 복지다!","福利厚生だ！","Nice work perk!"],["지원 감사합니다!","支援感謝！","Much appreciated!"],["퇴근시켜 줘!","退勤させて！","Let me clock out!"],["사직서 어디 있지?","辞表どこだ？","My notice?"],["연차 쓸래!","有休取る！","Taking a day off!"],["저 먼저 갑니다!","お先に失礼！","I'm heading home!"],["내일도 출근이야?","明日も出勤？","Work tomorrow?"],["완전 대박!","マジすごい！","That was epic!"],["게임보다 멋져!","ゲームよりすごい！","Game, but cooler!"],["저거 실화야?","今の本物？","Was that real?"],["찍어서 올려야지!","動画に上げよ！","Gotta post that!"],["치트키 아니야?","チートじゃん！","Is that a cheat?"],["콤보 시험 만점!","コンボ満点！","Full combo marks!"],["체육시간이냐?!","体育の時間？","Gym class?!"],["숙제 끝난 기분!","宿題終わり気分！","Homework done!"],["선생님도 봤죠?","先生、見た？","Teacher, see that?"],["기록 갱신!","記録更新！","New high score!"],["내 간식이다!","おやつだ！","My snack!"],["레어템이다!","レアアイテム！","Rare loot!"],["이거 시험에 나와?","テストに出る？","On the test?"],["오, 선물!","わあ、プレゼント！","Ooh, a gift!"],["나도 갖고 싶어!","私も欲しい！","I want one too!"],["휴교다!","休校だ！","School's out!"],["급식 먹고 가자!","給食食べよう！","School lunch time!"],["학원 안 갈래!","塾行かない！","No cram school!"],["방학시켜 줘!","夏休みにして！","Make it vacation!"],["숙제는 내일!","宿題は明日！","Homework later!"],["공 좀 친다!","いい腕だ！","You've got aim!"],["이게 되네?","本当にできた！","That worked?"],["한방 제대로!","いい一撃！","What a hit!"],["별점 다섯 개!","星五つ！","Five stars!"],["속 시원하다!","気持ちいい！","So satisfying!"],["나 운동 안 해!","運動は苦手だ！","Too much cardio!"],["계속 가자!","その調子！","Keep it up!"],["저쪽도 부탁해!","あっちも頼む！","Over there too!"],["다리 풀리겠어!","足がガクガク！","My legs are jelly!"],["한꺼번에 가네!","まとめて飛んだ！","There they go!"],["내 지갑인 줄!","財布かと思った！","My wallet? Nope!"],["나이스 득템!","ナイスゲット！","Nice loot!"],["이거 공짜야?","これタダ？","Is that free?"],["하나 더 부탁!","もう一つ頼む！","One more, please!"],["럭키 찬스!","ラッキー！","Lucky break!"],["집에 갈래!","家に帰る！","I'm going home!"],["꿈 아니지?","夢じゃないよな？","Not a dream?"],["살려줘서 고마워!","助かったよ！","Thanks, hero!"],["살아서 다행!","生きててよかった！","Still alive!"],["이제 좀 쉬자!","少し休もう！","Let's take a break!"],["어머, 멋져!","わあ、素敵！","Oh, brilliant!"],["저거 날아갔어!","飛んでった！","There it goes!"],["이건 찍어야 해!","写真撮らなきゃ！","Need a picture!"],["진짜 통쾌해!","すっきりした！","That felt great!"],["딱 한방이네!","たった一発！","Just one hit!"],["가까이 오지 마!","近寄らないで！","Don't come closer!"],["줄 서서 와!","並んで来て！","Line up!"],["저쪽도 멋지다!","あっちもすごい！","Nice work there!"],["말도 안 돼!","信じられない！","Unbelievable!"],["내 머리 망했어!","髪がボサボサ！","My hair's a mess!"],["내 택배인가?","私の荷物？","My package?"],["선물 고마워!","プレゼントだ！","Thanks for the gift!"],["좋은 거 왔다!","いいの来た！","Something good!"],["나도 하나 줘!","私にも一つ！","One for me!"],["기회다, 잡아!","今だ、取って！","Grab it now!"],["오늘 약속 있는데!","今日予定あるの！","I've got plans!"],["다신 안 나올래!","もう外出しない！","I'm staying home!"],["휴, 끝났다!","ふう、終わった！","Phew, it's over!"],["이제 사진 찍자!","今なら写真撮れる！","Now take a photo!"],["드디어 안심!","やっと安心！","Safe at last!"],["정통으로 맞았다!","直撃だ！","Direct hit!"],["깔끔한 한 방!","きれいな一撃！","Clean hit!"],["크게 맞았네!","痛そう！","That had to hurt!"],["한 번에 뻥!","一発でドカン！","One big pop!"],["어우, 세다!","うわ、強い！","Whoa, powerful!"],["제대로 터졌다!","派手に決まった！","That went boom!"],["날아라 좀비!","飛んでけゾンビ！","Fly, zombie!"],["완벽한 타이밍!","タイミング完璧！","Perfect timing!"],["명중이다!","命中！","Bullseye!"],["이거 실력이지!","実力だね！","That's skill!"],["손맛 좋다!","いい手応え！","What a smack!"],["한 방 더!","もう一発！","Another hit!"],["멋진 반격!","いい反撃！","Great counter!"],["우와, 뚜껑!","うわ、頭のフタ！","Whoa, the lid!"],["공이 번쩍!","ボールが光った！","What a flash!"],["이야, 직격!","おお、直撃！","Wow, spot on!"],["기막힌 샷!","見事なショット！","Amazing shot!"],["박수 받아라!","拍手！","Take a bow!"],["한 방에 끝!","一発で終了！","One and done!"],["공이 다 했네!","ボールが大活躍！","What a ball!"],["계속 터진다!","次々ドカン！","Keep popping!"],["끝까지 가!","最後まで行け！","All the way!"],["연속 명중!","連続命中！","Hits in a row!"],["리듬 탄다!","リズムに乗ってる！","In the rhythm!"],["좀비 줄줄이!","ゾンビが次々！","Zombies in a row!"],["멈추지 마!","止まるな！","Don't stop!"],["다 쓸어!","一掃だ！","Clear them out!"],["콤보 이어가!","コンボを続けて！","Keep the combo!"],["한 놈 더!","もう一体！","One more!"],["공이 신났어!","ボールがノリノリ！","That ball's wild!"],["속도 붙었다!","勢いがついた！","Picking up speed!"],["쉬지 않고 팡팡!","ポンポンポン！","Pop, pop, pop!"],["물 만났네!","絶好調！","On a roll!"],["다 같이 박수!","みんな拍手！","Everyone, clap!"],["이대로 밀어!","このまま押せ！","Keep pushing!"],["분위기 최고!","盛り上がってる！","What a rush!"],["다음 좀비!","次のゾンビ！","Next zombie!"],["또 맞았다!","また当たった！","Hit again!"],["흐름 좋다!","いい流れ！","Great streak!"],["쭉쭉 간다!","どんどん行け！","Rolling on!"],["보급품이다!","補給品だ！","Supplies!"],["아이템 도착!","アイテム到着！","Loot incoming!"],["힘이 솟는다!","力が湧く！","More power!"],["오, 좋은 거!","お、いいやつ！","Oh, nice one!"],["선물 도착!","プレゼント到着！","Gift delivered!"],["기운 충전!","元気チャージ！","Energy boost!"],["오늘 운 좋네!","今日はツイてる！","Lucky day!"],["이제 반격이다!","反撃だ！","Time to fight back!"],["기회 놓치지 마!","チャンスだ！","Don't miss this!"],["아껴서 쓰자!","うまく使おう！","Make it count!"],["지원 고마워!","援護ありがとう！","Thanks, backup!"],["파워 충전!","パワー充電！","Power up!"],["좋은 타이밍!","いいタイミング！","Right on time!"],["득템 성공!","アイテム確保！","Loot secured!"],["이게 필요했어!","これが欲しかった！","Just what I need!"],["더 강해졌다!","強くなった！","Stronger now!"],["쓸 만하겠어!","役に立ちそう！","That'll help!"],["이번엔 우리 차례!","今度はこっちの番！","Our turn now!"],["대형 찬스!","大チャンス！","Big chance!"],["준비 끝!","準備完了！","Ready to go!"],["보스 쓰러졌다!","ボス撃破！","Boss down!"],["해냈다!","やった！","We did it!"],["우리가 이겼어!","勝った！","We won!"],["거인도 별거 없네!","巨体も怖くない！","Giant? Easy!"],["다들 무사해?","みんな無事？","Everyone okay?"],["한 고비 넘겼다!","一山越えた！","Made it through!"],["멋진 마무리!","見事な決着！","Great finish!"],["드디어 잡았네!","ついに倒した！","Finally got it!"],["큰 놈 끝!","大物撃破！","Big guy down!"],["이제 숨 좀 쉬자!","やっと息つける！","Breathe at last!"],["좀비도 놀랐겠다!","ゾンビもびっくり！","Zombies gasped!"],["우와, 이겼다!","わあ、勝った！","Wow, victory!"],["환호 준비!","歓声の準備！","Let's cheer!"],["오늘의 영웅!","今日のヒーロー！","Hero of the day!"],["저 큰 게 쓰러져!","あの巨体が倒れた！","Big guy fell!"],["막아냈어!","守り切った！","We held them off!"],["보스 안녕!","ボス、バイバイ！","Bye, boss!"],["집에 갈 수 있겠다!","家に帰れそう！","We can go home!"],["무서웠다, 휴!","怖かった、ふう！","Scary! Phew!"],["다음도 부탁해!","次も頼んだ！","Next one, too!"],["좀비가 모기에 물렸다. 모기가 토했다.","ゾンビを刺した蚊が吐いた。","A mosquito bit a zombie. It threw up."],["좀비가 샤워했다. 물이 먼저 도망갔다.","ゾンビがシャワー。水が逃げた。","A zombie showered. The water ran away."],["좀비가 운동화 끈을 묶었다. 두 발을 같이.","ゾンビが靴ひもを結んだ。両足まとめて。","A zombie tied its shoes. Together."],["좀비가 머리를 식혔다. 뚜껑을 열고.","ゾンビが頭を冷やす。フタを開けて。","A zombie cooled off. Lid open."],["좀비가 뇌를 꺼내 놨다. 깜빡할까 봐.","ゾンビが脳を取り出した。忘れないように。","A zombie took its brain out. So it wouldn't forget."],["좀비가 셀카를 찍었다. 얼굴 인식 실패.","ゾンビが自撮り。顔認識失敗。","A zombie took a selfie. Face not found."],["좀비가 향수를 뿌렸다. 향수가 기절했다.","ゾンビが香水をつけた。香水が気絶した。","A zombie wore perfume. The perfume fainted."],["좀비가 잠깐 누웠다. 장례식이 시작됐다.","ゾンビが昼寝。葬式が始まった。","A zombie took a nap. A funeral began."],["좀비가 헬스장에 갔다. 근육 대신 팔이 빠졌다.","ゾンビがジムへ。筋肉より先に腕が取れた。","A zombie hit the gym. Its arm fell off."],["좀비가 이발했다. 머리 전체가 없어졌다.","ゾンビが散髪。頭ごとなくなった。","A zombie got a haircut. Lost the whole head."],["좀비가 우산을 폈다. 바람에 뚜껑이 날았다.","ゾンビが傘を開いた。フタも飛んだ。","A zombie opened an umbrella. Its lid flew away."],["좀비가 수영장에 갔다. 수영장이 비었다.","ゾンビがプールへ。全員上がった。","A zombie went swimming. The pool emptied."],["좀비 구두집: 한 켤레요? 왼발만 두 개 주세요.","靴屋で「一足？左足用を二つください」","Shoe shop: One pair? Two left shoes, please."],["좀비의 윙크? 눈이 부어서 안 떠진다.","ゾンビのウインク？腫れて開かないだけ。","A zombie winked? No, its eye was swollen."],["좀비가 달리기 1등! 다른 선수는 도망 중.","ゾンビが徒競走で一位。他は逃走中。","A zombie won the race. Everyone else fled."],["좀비가 청소를 했다. 본인도 쓰레기통에 넣었다.","ゾンビが掃除。自分もゴミ箱へ。","A zombie tidied up. Put itself in the bin."],["시계 좀비: 제시간에 출근했어요. 어제 시간인데.","時計ゾンビ「時間通りです。昨日の」","Clock zombie: I'm on time. For yesterday."],["좀비에게 악수를 청했다. 손만 받았다.","ゾンビと握手。手だけもらった。","I shook a zombie's hand. It kept coming off."],["좀비가 다이어트했다. 몸무게보다 팔이 줄었다.","ゾンビがダイエット。体重より腕が減った。","A zombie dieted. Lost an arm, not weight."],["좀비가 마스크를 썼다. 이제 본인도 냄새를 맡는다.","ゾンビがマスク。自分の臭いに気づいた。","A zombie wore a mask. Now it smells itself."],["좀비가 버스에 탔다. 전원 다음 정류장에 내렸다.","ゾンビがバスに乗った。全員次で降りた。","A zombie boarded a bus. Everyone got off."],["좀비가 지하철을 탔다. 빈 좌석이 생겼다.","ゾンビが電車に乗った。席が空いた。","A zombie got on the subway. Seats opened up."],["좀비가 택시를 잡았다. 기사가 더 빨랐다.","ゾンビがタクシーを止めた。運転手が逃げた。","A zombie hailed a cab. The driver was faster."],["좀비가 엘리베이터를 탔다. 비상벨이 울렸다.","ゾンビがエレベーターへ。非常ベルが鳴った。","A zombie took the lift. The alarm went off."],["드럼통 좀비: 다섯 번 맞으면 공연료 주세요.","ドラム缶ゾンビ「5発なら出演料ください」","Drum zombie: Five hits? Pay me for the show."],["좀비가 회식에 갔다. 모두 갑자기 금주했다.","ゾンビが飲み会へ。全員禁酒した。","A zombie joined dinner. Everyone quit drinking."],["좀비가 회사에 갔다. 사장도 재택근무를 했다.","ゾンビが出社。社長も在宅勤務。","A zombie came to work. Even the boss went remote."],["좀비가 면접을 봤다. 죽도록 일하겠다고 했다.","ゾンビが面接。死ぬ気で働くと言った。","A zombie got an interview. Devoted beyond death."],["좀비가 연차를 냈다. 사유: 유통기한.","ゾンビが有休申請。理由は賞味期限。","A zombie asked for leave. Reason: expired."],["좀비가 엽서를 보냈다. 우체부가 반송했다.","ゾンビがはがきを送った。差出人に返送。","A zombie mailed a postcard. Return to sender!"],["좀비가 책을 샀다. 표지만 읽고 머리에 꽂았다.","ゾンビが本を買った。頭にしまい込んだ。","A zombie bought a book. Filed it in its head."],["좀비가 숙제를 했다. 뇌를 집에 두고 왔다.","ゾンビが宿題。脳を家に忘れた。","A zombie did homework. Left its brain at home."],["좀비가 시험을 봤다. 머릿속이 정말 비었다.","ゾンビが試験。頭の中は本当に空っぽ。","A zombie took a test. Its mind was literally blank."],["좀비가 일기를 썼다. 매일 똑같이 '으어'.","ゾンビの日記。毎日「ううう」。","A zombie kept a diary. Every day: 'Uuugh.'"],["좀비가 졸업했다. 아직 교실에 서 있다.","ゾンビが卒業。まだ教室に立っている。","A zombie graduated. Still standing in class."],["좀비가 노래방에 갔다. 마이크가 꺼졌다.","ゾンビがカラオケへ。マイクが切れた。","A zombie sang karaoke. The mic switched off."],["좀비가 영화관에 갔다. 관객 모두 공포 체험.","ゾンビが映画館へ。全員ホラー体験。","A zombie went to a movie. Free horror show."],["좀비가 유령의 집에 갔다. 유령이 사직했다.","ゾンビがお化け屋敷へ。お化けが辞職。","A zombie visited a haunted house. Ghosts quit."],["쓰레기통 좀비: 입 벌렸더니 분리수거를 하네.","ゴミ箱ゾンビ「口を開けたら分別された」","Trash can zombie: I opened up. They sorted recycling."],["생수병 좀비: 얼음은 빼 주세요. 추워요.","ペットボトルゾンビ「氷抜きで。寒いです」","Bottle zombie: No ice, please. I'm cold."],["좀비가 빵을 샀다. 빵부터 곰팡이가 폈다.","ゾンビがパンを買った。すぐカビが生えた。","A zombie bought bread. It instantly went moldy."],["우산 좀비: 비는 막아도 공은 못 막아요.","傘ゾンビ「雨は防げる。ボールは無理」","Umbrella zombie: Rain, yes. Balls, no."],["좀비가 고추를 먹었다. 눈에서 연기가 났다.","ゾンビが唐辛子を食べた。目から煙。","A zombie ate a chili. Smoke came from its eyes."],["좀비가 커피를 마셨다. 그래도 멍했다.","ゾンビがコーヒーを飲んだ。まだぼんやり。","A zombie drank coffee. Still spaced out."],["좀비가 레몬을 먹었다. 레몬이 인상을 썼다.","ゾンビがレモンを食べた。レモンが顔をしかめた。","A zombie ate a lemon. The lemon made a face."],["좀비가 요리했다. 냉장고가 문을 잠갔다.","ゾンビが料理。冷蔵庫が鍵をかけた。","A zombie cooked. The fridge locked itself."],["좀비가 김치찌개를 끓였다. 김치가 탈출했다.","ゾンビがキムチ鍋。キムチが脱走した。","A zombie made stew. The kimchi escaped."],["좀비가 배달 앱을 켰다. 가게가 전부 닫혔다.","ゾンビが出前アプリ。全店閉店。","A zombie opened a delivery app. Every shop closed."],["좀비가 케이크를 샀다. 초가 먼저 꺼졌다.","ゾンビがケーキを買った。ろうそくが先に消えた。","A zombie bought cake. The candles gave up."],["바나나 좀비: 밟지 마! 나도 미끄러워!","バナナゾンビ「踏まないで！僕も滑る！」","Banana zombie: Don't step on me! I slip too!"],["큰 좀비: 단체 사진 찍자. 전부 내 뒤로 숨어!","ビッグゾンビ「集合写真だ。みんな後ろへ！」","Big zombie: Group photo! Everyone hide behind me!"],["좀비가 치과에 갔다. 이빨보다 뚜껑을 고쳤다.","ゾンビが歯医者へ。歯よりフタを修理。","A zombie saw a dentist. Its lid got fixed instead."],["좀비가 안과에 갔다. 눈이 먼저 나왔다.","ゾンビが眼科へ。目が先に飛び出た。","A zombie went to the eye doctor. Its eyes popped out."],["좀비가 의사에게 갔다. 의사가 휴가를 냈다.","ゾンビが病院へ。医者が休暇を取った。","A zombie visited a doctor. The doctor took leave."],["냉장고 좀비: 문 닫아! 뇌가 녹잖아.","冷蔵庫ゾンビ「閉めて！脳が溶ける！」","Fridge zombie: Shut the door! My brain's melting."],["좀비가 물리치료를 받았다. 조립 설명서가 필요했다.","ゾンビがリハビリ。組立説明書が必要。","A zombie got therapy. Needed assembly instructions."],["좀비가 건강검진을 받았다. 결과: 이미 늦음.","ゾンビが健康診断。結果は手遅れ。","A zombie got a checkup. Result: too late."],["좀비가 약국에 갔다. 약사가 방부제를 건넸다.","ゾンビが薬局へ。防腐剤を渡された。","A zombie went to a pharmacy. Got preservatives."],["좀비가 체조했다. 관절이 박수를 쳤다.","ゾンビが体操。関節が拍手した。","A zombie did aerobics. Its joints applauded."],["좀비가 뇌 운동을 했다. 뇌가 따로 뛰었다.","ゾンビが脳トレ。脳だけ走った。","A zombie trained its brain. The brain ran solo."],["좀비가 축구를 했다. 머리를 공으로 찼다.","ゾンビがサッカー。自分の頭を蹴った。","A zombie played soccer. Kicked its own head."],["좀비가 테니스를 쳤다. 라켓이 먼저 기절했다.","ゾンビがテニス。ラケットが先に気絶。","A zombie played tennis. The racket fainted."],["좀비가 농구를 했다. 공 대신 뇌를 던졌다.","ゾンビがバスケ。ボールの代わりに脳を投げた。","A zombie played basketball. Threw its brain instead."],["좀비가 볼링을 했다. 핀보다 먼저 넘어졌다.","ゾンビがボウリング。ピンより先に倒れた。","A zombie went bowling. Fell before the pins."],["좀비가 골프를 쳤다. 자기 뚜껑이 홀인원.","ゾンビがゴルフ。頭のフタがホールインワン。","A zombie played golf. Its lid scored a hole-in-one."],["좀비가 야구를 했다. 포수가 도망갔다.","ゾンビが野球。キャッチャーが逃げた。","A zombie played baseball. The catcher fled."],["좀비가 줄넘기를 했다. 줄이 팔을 데려갔다.","ゾンビが縄跳び。縄が腕を連れていった。","A zombie jumped rope. The rope took its arm."],["좀비가 높이뛰기를 했다. 뇌만 기록을 세웠다.","ゾンビが走り高跳び。脳だけ新記録。","A zombie tried high jump. Only its brain set a record."],["좀비가 응원했다. 손이 관중석에 떨어졌다.","ゾンビが応援。手が客席に落ちた。","A zombie clapped. Its hand landed in the stands."],["좀비가 심판을 봤다. 휘슬이 목에 걸렸다.","ゾンビが審判。笛が喉に引っかかった。","A zombie refereed. The whistle got stuck."],["나무 상자 좀비: 열지 마! 나 아직 생각 중이야.","木箱ゾンビ「開けるな！考え中だ」","Crate zombie: Don't open me! I'm thinking."],["좀비가 문을 두드렸다. 손이 문 앞에 남았다.","ゾンビがノック。手だけ玄関に残った。","A zombie knocked. Its hand stayed at the door."],["좀비가 녹색 신호에 손을 흔들었다. 가족인 줄.","ゾンビが青信号に手を振る。家族だと思った。","A zombie waved at a green light. Thought it was family."],["사진사: 웃으세요. 좀비: 뚜껑만 웃었다.","写真屋「笑って！」フタだけにっこり。","Photographer: Smile! Only the zombie's lid did."],["좀비가 우편함에 머리를 넣었다. 뇌가 배달됐다.","ゾンビがポストに頭を入れた。脳が郵送された。","A zombie leaned into a mailbox. Its brain got posted."],["좀비가 안경을 샀다. 뇌가 어디 있는지 안 보였다.","ゾンビが眼鏡を買った。脳は見つからない。","A zombie bought glasses. Still couldn't find its brain."],["좀비가 모자를 썼다. 모자랑 뚜껑이 같이 날았다.","ゾンビが帽子をかぶった。フタごと飛んだ。","A zombie wore a hat. Hat and lid flew off."],["좀비가 운동장을 돌았다. 마지막에 길을 물었다.","ゾンビが校庭を一周。帰り道を聞いた。","A zombie ran a lap. Asked for directions."],["좀비가 경찰서를 갔다. 스스로 수갑을 찼다.","ゾンビが警察署へ。自分で手錠をかけた。","A zombie visited the station. Cuffed itself."],["좀비가 머리를 찾는다. 옆 좀비가 반찬통으로 쓴다.","ゾンビがフタを探す。仲間が弁当箱にしていた。","A zombie lost its lid. A friend uses it as a lunchbox."],["좀비가 게임을 시작했다. 본인이 적이었다.","ゾンビがゲーム開始。自分が敵だった。","A zombie started a game. It was the enemy."],["좀비가 숨바꼭질했다. 냄새가 먼저 들켰다.","ゾンビがかくれんぼ。臭いでバレた。","A zombie played hide-and-seek. Its smell gave it away."],["좀비가 가위바위보를 했다. 손이 떨어져 졌다.","ゾンビがじゃんけん。手が取れて負けた。","A zombie played rock-paper-scissors. Lost its hand."],["좀비가 퍼즐을 맞췄다. 마지막 조각은 뚜껑.","ゾンビがパズル。最後のピースは頭のフタ。","A zombie solved a puzzle. Final piece: its lid."],["좀비가 춤을 췄다. 관절이 먼저 박자를 탔다.","ゾンビがダンス。関節がリズムを刻んだ。","A zombie danced. Its joints kept the beat."],["좀비가 오락실에 갔다. 기계도 게임 오버.","ゾンビがゲーセンへ。筐体もゲームオーバー。","A zombie entered an arcade. Machines said GAME OVER."],["좀비가 인형뽑기를 했다. 본인이 잡혔다.","ゾンビがクレーンゲーム。自分が取られた。","A zombie played the claw machine. Got picked up."],["좀비가 일등상을 받았다. 상품은 새 뚜껑.","ゾンビが一等賞。賞品は新品のフタ。","A zombie won first prize. A brand-new lid."],["좀비가 큐브를 돌렸다. 머리도 같이 돌아갔다.","ゾンビがキューブを回した。頭も回った。","A zombie twisted a cube. Its head turned too."],["좀비가 로또를 샀다. 번호를 기억 못 했다.","ゾンビが宝くじを購入。番号を忘れた。","A zombie bought a lottery ticket. Forgot the numbers."],["좀비가 여행을 갔다. 가방 대신 머리를 들었다.","ゾンビが旅行。バッグの代わりに頭を持った。","A zombie went traveling. Carried its head as luggage."],["타이어 좀비: 굴러가다 집을 지나쳤어요.","タイヤゾンビ「転がりすぎて家を通り過ぎた」","Tire zombie: I rolled right past my house."],["좀비가 산에 갔다. 곰이 하산했다.","ゾンビが山へ。熊が下山した。","A zombie went hiking. The bear came down."],["좀비가 캠핑했다. 모기가 텐트를 떠났다.","ゾンビがキャンプ。蚊がテントから逃げた。","A zombie went camping. Mosquitoes left the tent."],["좀비가 눈사람을 만들었다. 눈사람이 녹자 도망쳤다.","ゾンビが雪だるまを作った。溶けたら逃げた。","A zombie made a snowman. Fled when it melted."],["선풍기 좀비: 시원하지? 나도 날아갈 것 같아.","扇風機ゾンビ「涼しい？飛んでいきそうだ」","Fan zombie: Nice breeze! I'm about to take off."],["검은 봉투 좀비: 잠깐, 그건 내 허리띠야!","黒い袋ゾンビ「待て、それはベルトだ！」","Black bag zombie: Wait, that's my belt!"],["좀비가 이불을 덮었다. 뇌만 밖에 나왔다.","ゾンビが布団をかぶった。脳だけ出ていた。","A zombie pulled up a blanket. Its brain peeked out."],["좀비가 꿈을 꿨다. 꿈속에서도 멍했다.","ゾンビが夢を見た。夢でもぼんやり。","A zombie dreamed. Zoned out even there."],["좀비가 출석을 불렀다. 뇌 하나가 지각했다.","ゾンビが点呼。脳が一つ遅刻した。","A zombie called roll. One brain was late."]]){rows.set(ko,[ja,en]);korean.delete(ko)}
 function text(original,...args){
  const language=window.ZZLocale?.language;
  const pair=language==='ja'||language==='en'?rows.get(original):null;
  const result=language==='ko'?(korean.get(original)??original):(pair?.[language==='ja'?0:1]??original);
  return args.length?result.replace(/\{(\d+)\}/g,(m,i)=>args[i]??m):result;
 }
 window.ZZGameLocale=Object.freeze({text});
})();
