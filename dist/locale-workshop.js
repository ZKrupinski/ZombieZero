'use strict';
(()=>{
const strings=Object.freeze({
"균형 수비":["バランス守備","Balanced"],
"민첩 기동":["俊敏移動","Agility"],
"파괴 화력":["高火力","Power"],
"반사각 특화":["反射特化","Bank shots"],
"프리즘 스타":["プリズムスター","Prism star"],
"스킬 중첩 특화":["スキル重複","Stacking"],
"연속 리턴 특화":["連続返球","Rallies"],
"마무리 일격":["とどめの一撃","Final strike"],
"광역 넉백 특화":["範囲ノックバック","Knockback"],
"회피 기동 특화":["回避特化","Evasion"],
"감속·화염 특화":["減速・炎","Slow & burn"],
"칩 {0} 부족":["あと{0}枚","Need {0} more"],
"공격 그립":["攻撃グリップ","Power Grip"],
"와이드 라켓":["ワイドラケット","Wide Racket"],
"스피드볼":["スピードボール","Speed Ball"],
"파워볼":["パワーボール","Power Ball"],
"터보 엔진":["ターボエンジン","Turbo Engine"],
"방어 차체":["防御ボディ","Armor Chassis"],
"공 속도":["球速","Ball"],
"이동 속도":["移動速度","Move Speed"],
"공 속도 +{0}%":["球速 +{0}%","Ball speed +{0}%"],
"내성 · 체력":["耐性・体力","Resistance · HP"],
"정타 범위 확대 · 정타 추가 피해 +{0}%":["ジャスト範囲拡大・追加ダメージ +{0}%","Larger sweet spot · clean-hit damage +{0}%"],
"놓치기 쉬운 옆 공까지 받아치기":["左右の球を広くカバー","Cover more balls to either side"],
"첫 충돌 추가 피해 +{0}%":["初回衝突の追加ダメージ +{0}%","First-hit damage +{0}%"],
"빠른 이동으로 멀리 있는 공 회수":["高速移動で遠い球を回収","Move faster to reach distant balls"],
"균형형 · 안정적인 코너 수비":["バランス型・安定したコーナー守備","Balanced · reliable corner coverage"],
"넓은 수비 범위 · 안정적인 코너 컨트롤":["広い守備範囲・安定した角度制御","Wide coverage · reliable corner control"],
"민첩한 이동 · 정타 넉백 · 스킬 +8%":["軽快な移動・芯で捉えるとノックバック・スキル +8%","Nimble · centered knockback · skills +8%"],
"빠른 이동 · 중심 타격 넉백 · 스킬 +18%":["高速移動・中心打撃ノックバック・スキル +18%","Fast movement · centered knockback · skill +18%"],
"묵직한 타격 · 2회 리턴마다 연쇄 충격":["重い一撃・返球2回ごとに連鎖衝撃","Heavy hits · shockwave every second return"],
"최고 공격력 · 2회 리턴마다 연쇄 충격":["最高攻撃力・2回の返球ごとに連鎖衝撃","Highest attack · chain impact every second return"],
"넓은 반사각 · 벽 반사 후 연쇄 타격":["広い反射角・壁反射後の連鎖打撃","Wide angles · chain hits after wall bounce"],
"최고 공 속도 · 3번째 리턴 프리즘 강타":["最高の球速・3回目の返球でプリズム強打","Fastest ball · prism smash every third return"],
"3번째 리턴 프리즘 강타 · 스킬 +12%":["3回目の返球でプリズム強打・スキル +12%","Prism strike every third return · skill +12%"],
"스킬 +45% · 중첩 공격 최대 +32%":["スキル +45%・重複攻撃最大 +32%","Skill +45% · stacking attack up to +32%"],
"연속 리턴 속도 최대 +20%":["連続返球速度最大 +20%","Rally speed up to +20%"],
"약해진 적 마무리 · 보스 추가 피해":["弱った敵に追撃・ボス追加ダメージ","Finish weakened foes · bonus boss damage"],
"5회 타격마다 광역 넉백":["5ヒットごとに広域ノックバック","Area knockback every five hits"],
"최고 이동 속도 · 투사체 회피 가속":["最高移動速度・飛び道具回避加速","Highest move speed · projectile dodge boost"],
"가장 넓은 수비 · 높은 체력과 내성":["最も広い守備範囲・高い体力と耐性","Widest coverage · high health and resistance"],
"최고 체력·내성 · 적 감속 및 화염 확산":["最高体力・耐性・敵減速と炎拡散","Highest HP and resistance · slow and fire spread"],
 "무기": [
  "武器",
  "Weapon"
 ],
 "공": [
  "ボール",
  "Ball"
 ],
 "차량": [
  "車両",
  "Vehicle"
 ],
 "미보유": [
  "未所持",
  "Not owned"
 ],
 "강화 +{0}": [
  "強化 +{0}",
  "Upgrade +{0}"
 ],
 "✓ 장착": [
  "✓ 装備",
  "✓ EQP"
 ],
 "✓ 장착 중": [
  "✓ 装備中",
  "✓ Equipped"
 ],
 "장착 중, ": [
  "装備中、",
  "Equipped, "
 ],
 "공격 · 수비": [
  "攻撃・守備",
  "ATK · DEF"
 ],
 "수비 · 공격 · 내성": [
  "守備・攻撃・耐性",
  "DEF · ATK · RES"
 ],
 "수비 · 내성": [
  "守備・耐性",
  "DEF · RES"
 ],
 "속도 · 수비 · 공격": [
  "速度・守備・攻撃",
  "SPD · DEF · ATK"
 ],
 "내성 · 속도": [
  "耐性・速度",
  "RES · SPD"
 ],
 "가장 넓은 수비 판정과 정교한 코너 컨트롤. 안정적으로 방어합니다.": [
  "最大の守備範囲と正確なコーナー操作で、安定して守ります。",
  "The widest reach and precise corner control make for reliable defense."
 ],
 "최고 이동 속도와 긴 스킬 시간. 중심에 맞히면 적을 강하게 밀어냅니다.": [
  "最速の移動と長いスキル効果。芯で打つと敵を大きく押し返します。",
  "Top speed and long skill duration. Center hits knock enemies back hard."
 ],
 "기본 화력 2.2. 두 번째 리턴마다 주변 적에게 충격이 전이됩니다.": [
  "基本攻撃力2.2。返球2回ごとに近くの敵へ衝撃が連鎖します。",
  "Base damage 2.2. Every second return sends a shock through nearby enemies."
 ],
 "가벼운 조작에도 크게 꺾이는 트릭샷. 벽 반사 후 첫 적을 강타하고 주변 2명까지 타격.": [
  "軽い操作で大きく曲がるトリックショット。壁で跳ね返ると最初の敵と周囲の最大2体にヒット。",
  "Tight turns with a light touch. Bank shots hit hard and strike up to 2 nearby enemies."
 ],
 "명품백으로 받아치고 3번째 리턴마다 보석빛 강타. 스킬 지속시간 +12%.": [
  "ブランドバッグで返球し、3回ごとにきらめく強打。スキル効果時間+12%。",
  "Return with a designer bag. Every third return lands a gem-powered blow. Skill duration +12%."
 ],
 "공 스킬 중첩당 공격 +8%, 최대 +32%. 아이템 획득 시 다른 활성 공 스킬 +1초.": [
  "ボールスキルの重複ごとに攻撃+8%、最大+32%。アイテム取得で他の発動中ボールスキルが1秒延長。",
  "Attack +8% per stacked ball skill, up to +32%. Pickups extend other active ball skills by 1s."
 ],
 "당근 배트 · 연속 리턴마다 공 속도 +4% · 최대 +20%": [
  "ニンジンバット。連続返球ごとにボール速度+4%、最大+20%。",
  "Carrot bat. Ball speed +4% per consecutive return, up to +20%."
 ],
 "흑염 대검 · 체력 25% 이하 적 공격 +50% · 보스 +25%": [
  "黒炎の大剣。HP25%以下の敵へのダメージ+50%、ボスには+25%。",
  "Blackflame sword. +50% damage to enemies at 25% HP or less, +25% to bosses."
 ],
 "V자 기타 · 적 5회 타격마다 베이스 충격파로 주변 좀비 넉백": [
  "V字ギター。敵に5回当てるごとに低音の衝撃波で周りのゾンビを押し返す。",
  "V-shaped guitar. Every 5 enemy hits, a bass shockwave pushes nearby zombies back."
 ],
 "하키 스틱 · 적 투사체 접근 시 0.8초 속도 +35% · 재발동 4초": [
  "ホッケースティック。敵弾が近づくと0.8秒間速度+35%。再発動まで4秒。",
  "Hockey stick. Near enemy projectiles, speed +35% for 0.8s. 4s cooldown."
 ],
 "프라이팬 · 타격한 적 2초간 감속 30% · 화염 전염 반경 +20%": [
  "フライパン。命中した敵を2秒間30%減速。延焼範囲+20%。",
  "Frying pan. Hits slow enemies by 30% for 2s. Fire spread radius +20%."
 ],
 "보유": [
  "所持",
  "Owned"
 ],
 "생존자": [
  "生存者",
  "Survivor"
 ],
 "철벽 수비": [
  "鉄壁の守備",
  "Iron Defense"
 ],
 "초고속 기동": [
  "超高速機動",
  "High Mobility"
 ],
 "파괴 화력": [
  "破壊火力",
  "Smash Power"
 ],
 "반사각 특화": [
  "反射角特化",
  "Angle Specialist"
 ],
 "프리즘 스타": [
  "プリズムスター",
  "Prism Star"
 ],
 "스킬 중첩 특화": [
  "スキル重ねがけ",
  "Skill Stacking"
 ],
 "연속 리턴 특화": [
  "連続返球特化",
  "Return Streaks"
 ],
 "마무리 일격": [
  "とどめの一撃",
  "Finishing Blow"
 ],
 "광역 넉백 특화": [
  "範囲ノックバック",
  "Area Knockback"
 ],
 "회피 기동 특화": [
  "回避機動特化",
  "Evasive Driving"
 ],
 "감속·화염 특화": [
  "減速・炎特化",
  "Slow & Fire"
 ],
 "GUARDIAN": [
  "ガーディアン",
  "GUARDIAN"
 ],
 "SPEEDSTER": [
  "スピードスター",
  "SPEEDSTER"
 ],
 "BREAKER": [
  "ブレイカー",
  "BREAKER"
 ],
 "TRICKSHOT": [
  "トリックショット",
  "TRICKSHOT"
 ],
 "DIVA": [
  "ディーバ",
  "DIVA"
 ],
 "SPELL MIXER": [
  "スペルミキサー",
  "SPELL MIXER"
 ],
 "SPEED RACER": [
  "スピードレーサー",
  "SPEED RACER"
 ],
 "EXECUTIONER": [
  "エクスキューショナー",
  "EXECUTIONER"
 ],
 "ROCK STRIKER": [
  "ロックストライカー",
  "ROCK STRIKER"
 ],
 "SNOW RACER": [
  "スノーレーサー",
  "SNOW RACER"
 ],
 "BURGER CHEF": [
  "バーガーシェフ",
  "BURGER CHEF"
 ],
 "SURVIVOR": [
  "サバイバー",
  "SURVIVOR"
 ],
 "숙련 Lv.{0} · 수비 +{1}px": [
  "熟練Lv.{0}・守備+{1}px",
  "Mastery Lv.{0} · DEF +{1}px"
 ],
 "최고 단계": [
  "最高段階",
  "Max rank"
 ],
 "다음 단계까지 {0}점": [
  "次の段階まで{0}pt",
  "{0} points to next rank"
 ],
 "현재 캐릭터 기본 능력치와 강화분": [
  "選択キャラクターの基本能力と強化値",
  "Selected character's base and bonus stats"
 ],
 "현재 능력치": [
  "現在の能力値",
  "Current stats"
 ],
 "기본": [
  "基本",
  "Base"
 ],
 "강화 증가": [
  "強化分",
  "Bonus"
 ],
 "숙련 {0}점 · {1} · 숙련 Lv당 수비 +1px": [
  "熟練{0}pt・{1}・熟練Lvごとに守備+1px",
  "Mastery {0} pts · {1} · DEF +1px per mastery level"
 ],
 "♥ 체력은 최대 하트 수입니다. 공 낙하 시 1개 소모 · 장착 강화로 최대치 증가": [
  "♥は最大ライフです。ボールを落とすと1つ減り、装備強化で上限が増えます。",
  "♥ shows max lives. Drop a ball to lose 1; upgraded gear can raise the cap."
 ],
 "보유 캐릭터 회전 선택": [
  "所持キャラクターを切り替え",
  "Browse owned characters"
 ],
 "무전권": [
  "無線チケット",
  "Radio tickets"
 ],
 "Z코인": [
  "Zコイン",
  "Z-Coin"
 ],
 "너트": [
  "ナット",
  "Nuts"
 ],
 "{0} 장착 중": [
  "{0}を装備中",
  "{0} equipped"
 ],
 "미장착": [
  "未装備",
  "Empty"
 ],
 "기본 능력치": [
  "基本能力値",
  "Base stats"
 ],
 "스탯": [
  "能力",
  "Stats"
 ],
 "고유 효과": [
  "固有効果",
  "Unique effect"
 ],
 "고유": [
  "固有",
  "Unique"
 ],
 "다음 강화 단계": [
  "次の強化段階",
  "Next upgrade"
 ],
 "다음": [
  "次",
  "Next"
 ],
 "장착 중": [
  "装備中",
  "Equipped"
 ],
 "장착": [
  "装備",
  "Equip"
 ],
 "강화 {0}": [
  "強化 {0}",
  "Upgrade {0}"
 ],
 "최대 강화": [
  "強化上限",
  "Maxed"
 ],
 "너트 2개로 제작": [
  "ナット2個で製作",
  "Craft · 2 Nuts"
 ],
 "스테이지 {0} 또는 웨이브 {1} 첫 클리어 보상": [
  "ステージ{0}またはウェーブ{1}の初回クリア報酬",
  "First clear of Stage {0} or Wave {1}"
 ],
 "저장 상태와 보유 재화를 확인하세요.": [
  "セーブ状態と所持通貨を確認してください。",
  "Check your save and available currency."
 ],
 "장착했습니다.": [
  "装備しました。",
  "Equipped."
 ],
 "강화 성공!": [
  "強化成功！",
  "Upgrade complete!"
 ],
 "제작 완료!": [
  "製作完了！",
  "Crafted!"
 ],
 "{0} 강화! {1} {2} → {3}": [
  "{0}を強化！ {1} {2} → {3}",
  "{0} upgraded! {1} {2} → {3}"
 ],
 " · 적용 중": [
  "・適用中",
  " · Active"
 ],
 " · 장착 시 적용": [
  "・装備時に適用",
  " · Active when equipped"
 ],
 "이전 캐릭터": [
  "前のキャラクター",
  "Previous character"
 ],
 "다음 캐릭터": [
  "次のキャラクター",
  "Next character"
 ],
 "캐릭터 선택": [
  "キャラクター選択",
  "Select character"
 ],
 "캐릭터 {0}": [
  "キャラクター{0}",
  "Character {0}"
 ],
 "차고 닫기": [
  "ガレージを閉じる",
  "Close garage"
 ],
 "닫기 ×": [
  "閉じる ×",
  "Close ×"
 ],
 "차고": [
  "ガレージ",
  "Garage"
 ],
 "스위트스폿 그립": [
  "芯打ちグリップ",
  "Sweet-Spot Grip"
 ],
 "접이식 확장판": [
  "折り畳みパネル",
  "Folding Guard"
 ],
 "반발 스프링": [
  "反発スプリング",
  "Rebound Spring"
 ],
 "헤비 코어": [
  "ヘビーコア",
  "Heavy Core"
 ],
 "퀵 스티어링": [
  "クイックハンドル",
  "Quick Steering"
 ],
 "방독 필터": [
  "防毒フィルター",
  "Anti-Toxin Filter"
 ],
 "정타 판정 폭": [
  "芯打ち判定幅",
  "Sweet-spot width"
 ],
 "양쪽 수비 범위": [
  "左右の守備範囲",
  "Guard reach on both sides"
 ],
 "벽 반사 넉백": [
  "壁反射時のノックバック",
  "Bank-shot knockback"
 ],
 "첫 충돌 위력": [
  "初撃の威力",
  "First-hit power"
 ],
 "차량 응답 속도": [
  "車両の反応速度",
  "Steering response"
 ],
 "8초마다 침 중독 감소": [
  "8秒ごとに毒の蓄積を軽減",
  "Reduces spit poison every 8s"
 ],
 "공격 +{0}%": [
  "攻撃+{0}%",
  "ATK +{0}%"
 ],
 "수비 +{0}px": [
  "守備+{0}px",
  "DEF +{0}px"
 ],
 "속도 +{0}%": [
  "速度+{0}%",
  "SPD +{0}%"
 ],
 "내성 +{0}%": [
  "耐性+{0}%",
  "RES +{0}%"
 ],
 "체력 +{0}♥": [
  "ライフ+{0}♥",
  "HP +{0}♥"
 ],
 "정타 판정 +{0}% · 정타 추가 타격": [
  "芯打ち判定+{0}%・芯打ちで追加ヒット",
  "Sweet spot +{0}% · Extra hit on clean returns"
 ],
 "양쪽 방어 +{0}px · 코너 정타 보정": [
  "左右の守備+{0}px・角での芯打ちを補助",
  "Guard +{0}px per side · Cleaner corner returns"
 ],
 "벽 반사 넉백 +{0}%": [
  "壁反射時のノックバック+{0}%",
  "Bank-shot knockback +{0}%"
 ],
 "첫 충돌 위력 +{0}%": [
  "初撃の威力+{0}%",
  "First-hit power +{0}%"
 ],
 "차량 반응 속도 +{0}%": [
  "車両の反応速度+{0}%",
  "Steering response +{0}%"
 ],
 "8초마다 독침 중독 -{0}%": [
  "8秒ごとに毒の蓄積−{0}%",
  "Spit poison −{0}% every 8s"
 ],
 " · Lv.{0}부터 최대 하트 +1": [
  "・Lv.{0}から最大ライフ+1",
  " · Max lives +1 at Lv.{0}"
 ],
 "속도": [
  "速度",
  "SPD"
 ],
 "공격": [
  "攻撃",
  "ATK"
 ],
 "체력": [
  "ライフ",
  "HP"
 ],
 "수비": [
  "守備",
  "DEF"
 ],
 "내성": [
  "耐性",
  "RES"
 ],
 "정타": [
  "芯打ち",
  "Sweet spot"
 ],
 "확장": [
  "拡張",
  "Reach"
 ],
 "반사": [
  "反射",
  "Rebound"
 ],
 "첫타": [
  "初撃",
  "First hit"
 ],
 "조향": [
  "操舵",
  "Steering"
 ],
 "방독": [
  "防毒",
  "Filter"
 ],
 " · 추가 기본 스탯 강화 적용": [
  "・基本能力に強化ボーナス",
  " · Adds a stat bonus"
 ],
 "장착한 장비 없음": [
  "装備なし",
  "No equipped gear"
 ],
 "기본 능력치와 장비 강화분": [
  "基本能力と装備ボーナス",
  "Base stats and gear bonuses"
 ],
 "체력(최대 하트)": [
  "ライフ（最大値）",
  "HP (max lives)"
 ],
 " 기본 {0}": [
  " 基本{0}",
  " Base {0}"
 ],
 " 강화 +{0}": [
  " 強化+{0}",
  " Bonus +{0}"
 ],
 "캐릭터 장착 장비의 특수 효과": [
  "装備中のギアの特殊効果",
  "Equipped gear effects"
 ],
 " · 현재 +{0}": [
  "・現在+{0}",
  " · Current +{0}"
 ],
 " · 장비 미장착": [
  "・装備なし",
  " · No gear equipped"
 ],
 "성장 창 닫기": [
  "強化画面を閉じる",
  "Close upgrades"
 ],
 "성장": [
  "強化",
  "Upgrades"
 ],
 "모든 22종 스킬 한 화면에서 보기": [
  "全22種のスキル",
  "View all 22 skills"
 ],
 "선택 스킬 강화": [
  "選択中のスキルを強化",
  "Upgrade selected skill"
 ],
 "강화 후": [
  "強化後",
  "After"
 ],
 "액티브 스킬": [
  "アクティブスキル",
  "Active skills"
 ],
 "시민 지원": [
  "市民サポート",
  "Citizen support"
 ],
 "생존 훈련": [
  "生存トレーニング",
  "Survival training"
 ],
 "WEAPON": [
  "武器",
  "WEAPON"
 ],
 "CITIZEN": [
  "市民",
  "CITIZEN"
 ],
 "SURVIVAL": [
  "生存",
  "SURVIVAL"
 ],
 "성장 완료": [
  "最大まで強化済み",
  "Fully upgraded"
 ],
 "MAX LEVEL": [
  "最大レベル",
  "MAX LEVEL"
 ],
 "강화 · {0} Z": [
  "強化 · {0} Z",
  "Upgrade · {0} Z"
 ],
 " 최고 레벨": [
  " 最大レベル",
  " is maxed out"
 ],
 " 강화 {0} Z-CHIP": [
  " 強化：{0} Zチップ",
  " upgrade: {0} Z-Chips"
 ],
 ", 레벨 {0}/5, ": [
  "、レベル{0}/5、",
  ", level {0}/5, "
 ],
 "다음 강화 {0} Z-CHIP": [
  "次の強化：{0} Zチップ",
  "Next upgrade: {0} Z-Chips"
 ],
 "{0}초 · 반경 {1}px · 최대 {2}마리": [
  "{0}秒・範囲{1}px・最大{2}体",
  "{0}s · Radius {1}px · Up to {2} zombies"
 ],
 "{0}초 지속": [
  "{0}秒持続",
  "Lasts {0}s"
 ],
 "{0}킬 복귀 · 대기 {1}초": [
  "{0}体撃破で復帰・待機{1}秒",
  "Return after {0} KOs · Delay {1}s"
 ],
 "기본 1회 피격 희생": [
  "通常は1回の被弾で離脱",
  "Normally leaves after 1 hit"
 ],
 "{0}% 확률로 첫 피격 방어": [
  "{0}%で初撃を防ぐ",
  "{0}% chance to block first hit"
 ],
 "크리티컬 {0}% · 피해 3배": [
  "クリティカル{0}%・ダメージ3倍",
  "Crit chance {0}% · 3× damage"
 ],
 "시민 투척 피해 {0}": [
  "市民の投擲ダメージ {0}",
  "Citizen throw damage {0}"
 ],
 "바주카 피해 {0} · 반경 +{1}px": [
  "バズーカダメージ{0}・範囲+{1}px",
  "Bazooka DMG {0} · Radius +{1}px"
 ],
 "발사 간격 {0}초": [
  "発射間隔{0}秒",
  "Fires every {0}s"
 ],
 "밀어내기 {0}px · {1}회/웨이브": [
  "押し返し{0}px・1ウェーブ{1}回",
  "Knockback {0}px · {1} uses per wave"
 ],
 "중독 누적량 -{0}%": [
  "毒の蓄積−{0}%",
  "Poison buildup −{0}%"
 ],
 "해독 {0}/초": [
  "解毒 {0}/秒",
  "Detox {0}/s"
 ],
 "회복 대기 {0}초": [
  "回復待ち{0}秒",
  "Recovery delay {0}s"
 ],
 "그로기 {0}초": [
  "よろめき{0}秒",
  "Stagger {0}s"
 ],
 "콤보 유지 {0}초": [
  "コンボ猶予{0}秒",
  "Combo window {0}s"
 ],
 "아이템 판정 +{0}px": [
  "アイテム回収範囲+{0}px",
  "Pickup reach +{0}px"
 ],
 "반사 폭 +{0}px": [
  "返球範囲+{0}px",
  "Return reach +{0}px"
 ],
 "더블볼": [
  "ダブルボール",
  "Double Ball"
 ],
 "트리플볼": [
  "トリプルボール",
  "Triple Ball"
 ],
 "파워볼": [
  "パワーボール",
  "Power Ball"
 ],
 "화염볼": [
  "フレイムボール",
  "Fire Ball"
 ],
 "슬로우": [
  "スロー",
  "Slow"
 ],
 "관통샷": [
  "貫通ショット",
  "Piercing Shot"
 ],
 "보호막": [
  "バリア",
  "Shield"
 ],
 "시민 바주카 지속시간": [
  "市民バズーカ効果時間",
  "Citizen Bazooka Duration"
 ],
 "신속 구조": [
  "迅速救助",
  "Quick Rescue"
 ],
 "시민 방어훈련": [
  "市民防衛訓練",
  "Citizen Defense"
 ],
 "행운의 투척": [
  "幸運の投擲",
  "Lucky Throw"
 ],
 "전투 지원훈련": [
  "戦闘支援訓練",
  "Combat Support"
 ],
 "바주카 개조": [
  "バズーカ改造",
  "Bazooka Mod"
 ],
 "신속 재장전": [
  "高速リロード",
  "Quick Reload"
 ],
 "최후의 저항": [
  "最後の抵抗",
  "Last Stand"
 ],
 "중독 저항": [
  "毒耐性",
  "Poison Resistance"
 ],
 "해독 능력": [
  "解毒能力",
  "Detox"
 ],
 "빠른 안정화": [
  "迅速回復",
  "Fast Recovery"
 ],
 "정신력": [
  "精神力",
  "Grit"
 ],
 "콤보 집중력": [
  "コンボ集中",
  "Combo Focus"
 ],
 "보급품 회수": [
  "物資回収",
  "Supply Pickup"
 ],
 "라켓 스위트스폿": [
  "ラケットの芯",
  "Racket Sweet Spot"
 ],
 "공 하나 더!": [
  "もう1球！",
  "Extra Ball!"
 ],
 "공 셋이야!": [
  "ボールが3つ！",
  "Triple Ball!"
 ],
 "빡센볼!": [
  "剛球！",
  "Heavy Hitter!"
 ],
 "화르륵볼!": [
  "メラメラ球！",
  "Fireball!"
 ],
 "질질볼!": [
  "のろのろ球！",
  "Slow-Mo!"
 ],
 "뚫어뻥샷!": [
  "ぶち抜き弾！",
  "Pierce!"
 ],
 "철벽막!": [
  "鉄壁バリア！",
  "Iron Wall!"
 ],
 "오래쏴!": [
  "もっと撃て！",
  "Keep Firing!"
 ],
 "번개구조!": [
  "電光救助！",
  "Fast Rescue!"
 ],
 "안죽어요!": [
  "まだやれる！",
  "Still Standing!"
 ],
 "대박투척!": [
  "当たり投げ！",
  "Lucky Toss!"
 ],
 "강한시민!": [
  "市民は強い！",
  "Power Crew!"
 ],
 "크게쏴!": [
  "特大弾！",
  "Big Boom!"
 ],
 "빨리쏴!": [
  "早く撃て！",
  "Quick Fire!"
 ],
 "한판더!": [
  "もう一戦！",
  "Extra Life!"
 ],
 "침참기!": [
  "毒に強い！",
  "Spit-Proof!"
 ],
 "독빼기!": [
  "毒よさらば！",
  "Poison Out!"
 ],
 "멘탈회복!": [
  "すぐ復活！",
  "Bounce Back!"
 ],
 "깡다구!": [
  "ド根性！",
  "True Grit!"
 ],
 "끊지마!": [
  "切らすな！",
  "Keep It Going!"
 ],
 "줍줍왕!": [
  "回収王！",
  "Loot Magnet!"
 ],
 "찰떡존!": [
  "芯にぴたり！",
  "Sweet Spot!"
 ],
 "공이 하나 더!": [
  "ボールが1つ増えた！",
  "An extra ball!"
 ],
 "공이 세 개!": [
  "ボールが3つ！",
  "Three balls at once!"
 ],
 "한 방이 묵직!": [
  "一撃が重い！",
  "One hefty hit!"
 ],
 "좀비 구이!": [
  "ゾンビの丸焼き！",
  "Zombie barbecue!"
 ],
 "좀비 느릿!": [
  "ゾンビがのろのろ！",
  "Zombies in slow-mo!"
 ],
 "줄줄이 뻥!": [
  "まとめて貫通！",
  "Punch right through!"
 ],
 "잠깐 무적!": [
  "ちょっと無敵！",
  "Invincible for a bit!"
 ],
 "바주카 오래!": [
  "バズーカ長持ち！",
  "Bazooka overtime!"
 ],
 "시민 후다닥!": [
  "市民がダッシュ！",
  "Citizens back in a flash!"
 ],
 "한 번 더!": [
  "もう一発耐える！",
  "Take one more hit!"
 ],
 "가끔 대박!": [
  "たまに大当たり！",
  "An occasional jackpot!"
 ],
 "투척 더 아프게!": [
  "投げるほど痛い！",
  "Throws hit harder!"
 ],
 "더 세고 넓게!": [
  "もっと強く、もっと広く！",
  "Bigger hits and blasts!"
 ],
 "장전 후딱!": [
  "すばやく装填！",
  "Reload in a flash!"
 ],
 "아직 안 끝났어!": [
  "まだ終わらない！",
  "We're not done yet!"
 ],
 "침 맞아도 버텨!": [
  "毒を食らっても耐える！",
  "Shake off the spit!"
 ],
 "독이 쏙쏙!": [
  "毒がすいすい抜ける！",
  "Flush out the poison!"
 ],
 "회복 재빨리!": [
  "すぐに復帰！",
  "Recover faster!"
 ],
 "그로기 짧게!": [
  "よろめきは短く！",
  "Less time staggered!"
 ],
 "콤보 끊지 마!": [
  "コンボを切らすな！",
  "Don't drop the combo!"
 ],
 "멀리서도 줍줍!": [
  "遠くからも回収！",
  "Grab loot from farther away!"
 ],
 "라켓 더 넓게!": [
  "ラケットをもっと広く！",
  "A bigger sweet spot!"
 ],
 "공이 하나 더! 사장님, 인원 충원 대신 공을 뽑았습니다.": [
  "ボールが1つ増えた！ 店長、人を雇う代わりにボールを採用しました。",
  "An extra ball! Boss, we hired a ball instead of another employee."
 ],
 "공이 세 개! 좀비보다 공들이 더 정신없이 출근합니다.": [
  "ボールが3つ！ ゾンビよりもボールの出勤ラッシュが大変です。",
  "Three balls! Their rush hour is worse than the zombies'."
 ],
 "한 방이 묵직! 이 공은 헬스장 3개월치를 끊었습니다.": [
  "一撃が重い！ このボール、ジムに3か月通いました。",
  "One hefty hit! This ball signed up for three months at the gym."
 ],
 "강화할수록 점화·전염 범위와 동시에 불붙는 좀비 수 증가!": [
  "強化で着火・延焼範囲と、同時に燃やせるゾンビの数が増えます！",
  "Upgrades expand ignition and spread range and let more zombies burn at once."
 ],
 "좀비도 침도 모조리 느릿느릿! 적들만 출근길 교통체증에 갇혔습니다. 공은 혼자 쌩쌩 질주 중!": [
  "ゾンビも毒のツバものろのろ！ 敵だけ出勤ラッシュに巻き込まれ、ボールは快走中！",
  "Zombies and spit crawl! Only the enemies are stuck in rush-hour traffic. Your ball still flies!"
 ],
 "줄줄이 뻥! 앞줄 뒤줄 구분 없이 일괄 배송합니다.": [
  "まとめて貫通！ 最前列から最後列まで一括配送です。",
  "Punch right through! One delivery, from the front row to the back."
 ],
 "잠깐 무적! 놓친 공도 바닥에서 반품 처리됩니다.": [
  "ちょっと無敵！ 落としたボールも床から返品されます。",
  "Invincible for a bit! Even the floor sends dropped balls back."
 ],
 "바주카 오래! 퇴근하려던 시민에게 야근을 부탁합니다.": [
  "バズーカ長持ち！ 帰ろうとしていた市民に残業をお願いします。",
  "Bazooka overtime! Ask the citizen on their way home to stay for one more shift."
 ],
 "시민 후다닥! 도망갔던 발보다 복귀하는 발이 빠릅니다.": [
  "市民がダッシュ！ 逃げるときより戻るときのほうが速い。",
  "Citizens hurry back even faster than they ran away."
 ],
 "한 번 더! 시민들이 안전교육을 드디어 수료했습니다.": [
  "もう一発耐える！ 市民がようやく安全講習を修了しました。",
  "Take one more hit! The citizens finally completed safety training."
 ],
 "가끔 대박! 썩은 과일에도 치명적인 재능이 있습니다.": [
  "たまに大当たり！ 腐った果物にも、致命的な才能があるんです。",
  "An occasional jackpot! Even rotten fruit has a deadly talent."
 ],
 "투척 더 아프게! 시민들의 불만이 근력으로 바뀝니다.": [
  "投擲が強くなる！ 市民の不満が筋力に変わります。",
  "Throws hit harder! All those citizen complaints turned into muscle."
 ],
 "더 세고 넓게! 폭발 반경만큼 시민의 자신감도 팽창!": [
  "もっと強く、もっと広く！ 爆発範囲と一緒に、市民の自信も広がります。",
  "Bigger hits and blasts! The blast radius is growing, and so is their confidence."
 ],
 "장전 후딱! 시민의 두 손이 자동 장전기로 진화합니다.": [
  "すばやく装填！ 市民の両手が自動装填装置に進化します。",
  "Reload in a flash! The citizens' hands have evolved into autoloaders."
 ],
 "아직 안 끝났어! 엔딩인 줄 알았지? 추가 근무다!": [
  "まだ終わらない！ エンディングだと思った？ 残業だ！",
  "We're not done yet! Thought that was the ending? It's overtime!"
 ],
 "침 맞아도 버텨! 우산 대신 굳센 멘탈을 펼칩니다.": [
  "毒を食らっても耐える！ 傘の代わりに鋼のメンタルでしのぎます。",
  "Shake off the spit! Who needs an umbrella when you've got nerves of steel?"
 ],
 "독이 쏙쏙! 몸속 독소에게 조기 퇴근을 명령합니다.": [
  "毒がすいすい抜ける！ 体内の毒には早退を命じます。",
  "Flush out the poison! Tell those toxins to clock out early."
 ],
 "회복 재빨리! 비틀거려도 휴게시간은 초 단위입니다.": [
  "すぐに復帰！ よろめいても休憩はほんの数秒です。",
  "Recover faster! Even when you're reeling, your break only lasts seconds."
 ],
 "그로기 짧게! 기절도 눈치 보며 빨리 끝냅니다.": [
  "よろめきは短く！ 気絶してる場合じゃないと体が察します。",
  "Less time staggered! Even your fainting spells know when to wrap it up."
 ],
 "콤보 끊지 마! 연속 처치에는 퇴근 종이 없습니다.": [
  "コンボを切らすな！ 連続撃破に終業のベルは鳴りません。",
  "Don't drop the combo! There's no clocking out on a streak."
 ],
 "멀리서도 줍줍! 허리는 안 굽혀도 보상은 챙깁니다.": [
  "遠くからも回収！ 腰を曲げなくても報酬はいただきます。",
  "Grab loot from farther away! Get the reward without bending over."
 ],
 "라켓 더 넓게! 빗맞힌 공도 맞은 척해 줍니다.": [
  "ラケットをもっと広く！ かすった球もちゃんと打ったことにしてくれます。",
  "A bigger sweet spot! Even a nick passes for a clean hit."
 ]
});
function t(value,...args){
  const lang=window.ZZLocale?.language||'ko';
  const pair=Object.hasOwn(strings,value)?strings[value]:null;
  const message=(lang==='ja'?pair?.[0]:lang==='en'?pair?.[1]:null)??value;
  return message.replace(/\{(\d+)\}/g,(token,i)=>args[i]??token);
}
window.ZZWorkshopLocale=Object.freeze({t});
const query=selector=>document.querySelector?.(selector);
function staticLabels(){
  const lang=window.ZZLocale?.language||'ko';
  function attr(selector,name,key,fallback=key){
    query(selector)?.setAttribute(name,lang==='ko'?fallback:t(key));
  }
  function txt(selector,key){const el=query(selector);if(el)el.textContent=t(key);}
  attr('#garage-heading','aria-label','차고','GARAGE');
  const garage=query('#garage-heading');if(garage)garage.dataset.workshopTitle=lang==='ko'?'GARAGE':t('차고');
  attr('#garage-close','aria-label','차고 닫기');
  attr('#upgrade-dialog','aria-label','성장','ZOMBIE ZERO 성장 시스템');
  attr('.zz-upgrade-heading','aria-label','성장','UPGRADE');
  const upgrade=query('.zz-upgrade-heading');if(upgrade)upgrade.dataset.workshopTitle=t('성장');
  attr('#upgrade-close','aria-label','성장 창 닫기');
  attr('#upgrade-list','aria-label','모든 22종 스킬 한 화면에서 보기');
  attr('#upgrade-detail','aria-label','선택 스킬 강화');
  txt('#upgrade-detail .rank-preview small','강화 후');
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',staticLabels,{once:true});
  else staticLabels();
  document.addEventListener?.('zz-language-change',staticLabels);
}
})();
