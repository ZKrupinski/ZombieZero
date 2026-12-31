/* ZOMBIE ZERO v195: fixed 9:16, scroll-free help and encyclopedia pages. */
'use strict';
(function(){
 const dialog=document.getElementById('help-dialog');
 const legacy=dialog?.querySelector('.guide');
 if(!dialog||!legacy)return;
 const host=document.createElement('div');
 host.id='zz-help-pages';
 host.innerHTML='<header><small>ARCADE / MANUAL</small><h2 id="zz-help-title">조작 안내</h2></header>'+
  '<div id="zz-help-body"></div>'+
  '<nav id="zz-help-navigation" aria-label="도움말 페이지"><button type="button" id="zz-help-prev">◀ 이전</button><span id="zz-help-page-label" role="status" aria-live="polite">1 / 1</span><button type="button" id="zz-help-next">다음 ▶</button></nav>';
 legacy.before(host);
 const body=host.querySelector('#zz-help-body'),title=host.querySelector('#zz-help-title');
 const label=host.querySelector('#zz-help-page-label');
 const prev=host.querySelector('#zz-help-prev'),next=host.querySelector('#zz-help-next');
 let pages=[],page=0,scope='all',codexStart=0,codexEnd=0;
 const card=(lines)=>{
  const node=document.createElement('div');node.className='zz-help-instructions';
  for(const [head,value] of lines){
   const section=document.createElement('div');section.className='zz-help-instruction';
   const strong=document.createElement('strong');strong.textContent=head;
   const p=document.createElement('p');p.textContent=value;
   section.append(strong,p);node.append(section);
  }
  return node;
 };
 function add(title,section,codex=false){pages.push({title,section,codex})}
 function build(){
  pages=[];
  add('조작 · 플레이',card([
   ['이동','화면 좌우 드래그 또는 ← →. 터치하거나 SPACE를 눌러 공을 발사합니다.'],
   ['목표','공을 반사해 좀비를 물리치고, 도시 방어선과 시민들을 지키세요.'],
   ['웨이브','기본 모드는 50스테이지입니다. 기본 모드 5스테이지 클리어 시 SWARM, SWARM 5스테이지 클리어 시 DEFENSE, DEFENSE 5스테이지 클리어 시 ENDLESS가 열립니다.'],
   ['영구 성장','선택 화면의 UPGRADE에서 Z-CHIP으로 23종 능력을 성장시킵니다.']
  ]));
  add('방벽 호드 · 건설',card([
   ['시작','DEFENSE 해금 후, 캐릭터 선택 화면에서 DEFENSE를 누르면 빈 전장에서 건설이 시작됩니다.'],
   ['설치','빈칸을 드래그하면 재료가 허용하는 칸 수까지만 방벽 미리보기가 나타납니다. 재료가 소진되면 드래그 중에도 추가로 그려지지 않습니다. 손을 떼면 근처에 확인/취소가 표시됩니다.'],
   ['철거','이미 지어진 방벽을 드래그하면 빨간색 X로 표시됩니다. 확인하면 해당 칸을 삭제하고 칸당 자재 1개를 즉시 돌려받습니다.'],
   ['자동 수리','스테이지 종료 후 다음 건설 단계에 진입하면 살아남은 방벽은 모두 최대 체력 30까지 자동 회복됩니다. 수리 비용은 0이며 버튼 조작도 필요 없습니다.'],
   ['출전','캐릭터 근처의 준비 완료를 누르면 방벽을 피해서 미니 호드가 배치되고 전투가 시작됩니다. 공은 방벽에서 튕기지만 방벽 체력을 깎지 않습니다.'],
   ['다음 스테이지','파괴되지 않은 방벽은 제자리에 유지되고 무료로 완전 회복됩니다. 파괴된 칸은 그대로 비어 있으며 칸당 자재 1개 환급과 별도의 보급 자재를 받습니다.']
  ]));
  add('시민 · 방어',card([
   ['시민 복귀','연속 처치로 이탈한 시민이 복귀합니다. 성장 시 복귀 대기시간과 필요 콤보가 감소합니다.'],
   ['바주카 지원','위험 상황에서 시민이 광역 바주카를 지원합니다. 공격력과 사격 간격을 성장시킬 수 있습니다.'],
   ['최후의 저항','20스테이지부터 방어선 위기 시 좀비를 밀어냅니다. 성장하면 거리와 사용 횟수가 늘어납니다.'],
   ['중독','좀비 침과 쓰레기를 막으면 중독 게이지가 쌓입니다. 저항·해독·그로기 방어를 성장시킬 수 있습니다.']
  ]));
  // Profession abilities are documented without adding a new combat HUD.
  const lang=window.ZZLocale?.language||'ko';
  const local=(ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en;
  const roleRows=[[0,"office",18,2,1,"직장인 · 긴급 방어","Office worker · Cover","会社員 · 緊急ガード"],[13,"chef",16,3,10,"셰프 · 해독","Chef · Detox","シェフ · 解毒"],[15,"grandma",26,1,0,"할머니 · 시민 구조","Grandma · Rescue","おばあちゃん · 救助"],[16,"police",14,3,4,"경찰 · 지원 공격","Officer · Heavy throw","警官 · 援護攻撃"],[1,"student",20,2,13,"학생 · 콤보 유지","Student · Combo save","学生 · コンボ維持"],[2,"courier",18,2,6,"빨간 모자 · 보급 확보","Red cap · Item catch","赤い帽子 · アイテム回収"],[3,"builder",24,1,17,"안전모 · 투사체 방어","Hard hat · Projectile guard","ヘルメット · 飛び道具ガード"],[4,"nurse",22,1,12,"간호사 · 빠른 회복","Nurse · Quick recovery","看護師 · 早期回復"],[5,"athlete",20,2,7,"운동선수 · 이동 가속","Athlete · Speed boost","アスリート · 移動速度アップ"],[6,"shades",25,2,11,"선글라스 · 스킬 유지","Shades · Skill extension","サングラス · スキル延長"],[7,"varsity",18,3,3,"운동복 · 타격 강화","Varsity · Extra hit power","ジャージ · 打撃力アップ"],[8,"photographer",24,2,16,"사진사 · 순간 정지","Photographer · Freeze frame","カメラマン · 一瞬停止"],[9,"grandpa",42,1,14,"할아버지 · 마지막 기회","Grandpa · Last chance","おじいちゃん · ラストチャンス"],[10,"headphones",28,1,18,"헤드폰 · 진군 감속","Headphones · Slow march","ヘッドホン · 進軍減速"],[11,"shopkeeper",30,1,2,"앞치마 · 추가 보급","Apron · Extra supply","エプロン · 追加補給"],[12,"scientist",22,2,9,"연구원 · 독성 완화","Scientist · Poison filter","研究員 · 毒軽減"],[14,"explorer",28,1,15,"탐험가 · 좀비 밀어내기","Explorer · Push back","探検家 · ゾンビ押し戻し"],[17,"mechanic",22,2,5,"정비공 · 안정적인 반사","Mechanic · Steadier bounce","整備士 · 安定した反射"]];
  const roleDetails=[["시민 피격 방어","Guard citizen","市民を防御"],["중독 15 감소","Detox 15","毒15減少"],["이탈 시민 복귀","Rescue citizen","市民復帰"],["쓰레기 투척 위력 증가","Stronger trash throw","ゴミ投げの威力アップ"],["콤보 시간 +1.25초","Combo +1.25s","コンボ+1.25秒"],["아이템 획득 범위 확대","Wider item pickup range","アイテム回収範囲アップ"],["투사체 1회 방어","Block projectile","飛び道具防御"],["그로기 0.45초 감소","Stun -0.45s","硬直-0.45秒"],["이동 7% 가속","Drive +7%","移動+7%"],["스킬 +1초","Skill +1s","スキル+1秒"],["일반 타격 피해 증가","Extra normal hit damage","通常打撃の威力アップ"],["좀비 0.55초 정지","Freeze 0.55s","停止0.55秒"],["마지막 하트 보호","Save last heart","最後のハート防御"],["진군 10% 감소","March -10%","進軍-10%"],["일반 아이템 보급","Normal loot","通常補給"],["중독 피해 22% 감소","Toxin -22%","毒-22%"],["좀비 12px 밀기","Push 12px","押し戻し12px"],["공 반사 각도 안정","Stable rebound","反射安定"]];
  for(let start=0;start<18;start+=6){const rows=roleRows.slice(start,start+6);const section=card(rows.map((r,j)=>[local(...r.slice(5)),local(...roleDetails[start+j])+' · '+local(r[2]+'초 충전 · 최대 '+r[3]+'회',r[2]+'s charge · '+r[3]+'/stage',r[2]+'秒充電 · 最大'+r[3]+'回')]));
    section.style.gridTemplateRows='repeat(6,minmax(0,1fr))';for(const [j,entry] of [...section.children].entries()){entry.style.cssText='display:grid;grid-template-columns:30px minmax(0,1fr);grid-template-rows:auto auto;align-content:center;column-gap:8px;row-gap:2px';const r=rows[j];if(!r)continue;const icon=document.createElement('span'),id=r[4],extra=id>=14,i=extra?id-14:id,cols=extra?5:7;icon.className='zz-citizen-role-icon';icon.style.cssText='grid-column:1;grid-row:1 / span 2;align-self:center;width:28px;height:28px;background-image:url('+ (extra?'assets/ui/citizen-role-symbols-v766.png':'assets/ui/passive-icons-v203.webp')+');background-size:'+(cols*28)+'px '+(extra?28:56)+'px;background-position:-'+((i%cols)*28)+'px -'+(Math.floor(i/cols)*28)+'px;';entry.querySelector('strong').style.gridColumn='2';entry.querySelector('p').style.gridColumn='2';entry.prepend(icon);} add(local('시민 지원','Citizen support','市民援護')+' '+(1+start/6)+'/3',section);}
  const bossManual=window.ZZBossCounter?.manual(window.ZZLocale?.language);
  if(bossManual)add(bossManual[0],card(bossManual[1]));
  const skills=Array.from(document.querySelector('#legend')?.children||[]);
  for(let offset=0;offset<skills.length;offset+=4){
   const container=document.createElement('div');container.className='zz-help-skill-grid';
   skills.slice(offset,offset+4).forEach(el=>container.append(el.cloneNode(true)));
   add('액티브 스킬 '+(Math.floor(offset/4)+1)+' / '+Math.ceil(skills.length/4),container);
  }
  // Use the existing encyclopedia pager, not a new menu or play HUD.
  const codex=window.ZZEnemyCodex?.buildPages(document,lang);codexStart=pages.length;
  if(codex)for(const section of codex.pages)add(local('좀비 도감','Zombie codex','ゾンビ図鑑')+' · '+codex.discovered+'/'+codex.total,section,true);
  else add(local('좀비 도감','Zombie codex','ゾンビ図鑑'),card([[local('기록','Records','記録'),local('도감을 불러올 수 없습니다.','Codex is unavailable.','図鑑を読み込めません。')]]),true);
  codexEnd=pages.length-1;
  const demos=document.createElement('div');demos.className='zz-help-demos';
  for(const [id,name,desc] of [
   ['object-cast-demo-open','원작 사물 좀비 10종','정면·좌하·우하 이동 / 피격 / 사망'],
   ['death-demo-open','그린 좀비 사망 연출','일반·크리티컬 사망 애니메이션']
  ]){
   const button=document.createElement('button');button.type='button';button.textContent=name;
   button.addEventListener('click',()=>document.getElementById(id)?.click());
   const small=document.createElement('small');small.textContent=desc;
   demos.append(button,small);
  }
  add('애니메이션 검수',demos);
 }
 function render(){
  if(!pages.length)build();
  const lo=scope==='codex'?codexStart:0,hi=scope==='codex'?codexEnd:pages.length-1;
  page=Math.max(lo,Math.min(hi,page));
  const current=pages[page];
  title.textContent=current.title;
  body.replaceChildren(current.section);
  label.textContent=(page-lo+1)+' / '+(hi-lo+1);
  prev.disabled=page===lo;
  next.disabled=page===hi;
  window.ZZEnemyCodex?.invalidateArt();
  if(current.codex)window.ZZEnemyCodex?.renderPage(current.section);
  const lang=window.ZZLocale?.language||'ko';
  const upper=host.querySelector('header small');if(upper)upper.textContent=current.codex?(lang==='ko'?'누적 처치 · 업데이트 이후':lang==='ja'?'累計撃破 · 更新後の記録':'TOTAL DEFEATS · SINCE UPDATE'):'ARCADE / MANUAL';
  const prevLabel=lang==='ko'?'이전':lang==='ja'?'前へ':'PREV',nextLabel=lang==='ko'?'다음':lang==='ja'?'次へ':'NEXT';
  prev.textContent='◀ '+prevLabel;next.textContent=nextLabel+' ▶';prev.setAttribute('aria-label',prevLabel);next.setAttribute('aria-label',nextLabel);
 }
 prev.addEventListener('click',()=>{page--;render()});
 next.addEventListener('click',()=>{page++;render()});
 document.getElementById('help')?.addEventListener('click',()=>{scope='all';page=0;build();render()});
 dialog.addEventListener('close',()=>{if(!dialog.open){page=0;scope='all';window.ZZEnemyCodex?.invalidateArt()}});
 document.addEventListener('zz-language-change',()=>{if(dialog.open&&scope==='codex'){const offset=page-codexStart;build();page=codexStart+offset;render()}});
 build();render();
 window.ZZHelpPager={showEnemyCodex:()=>{window.ZZEnemyCodex?.flush();scope='codex';build();page=codexStart;(document.fullscreenElement||document.body).append(dialog);if(!dialog.open)dialog.showModal();render()},showCitizenSupport:()=>{scope='all';build();page=pages.findIndex(p=>/시민 지원|Citizen support|市民援護/.test(p.title));render();(document.fullscreenElement||document.body).append(dialog);if(!dialog.open)dialog.showModal()},next:()=>{page++;render()},previous:()=>{page--;render()},getCount:()=>pages.length};
})();
