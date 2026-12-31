/* Arcade cabinet shared by the lobby and the end-of-run report. */
'use strict';
(()=>{
 const P=window.ZZProgression,G=window.ZZGarage,C=window.ZZCrane,S=window.ZZSeason;
 if(!P?.goals||!G||!C||!S)return;
 const t=(ko,en,ja)=>({ko,ja}[window.ZZLocale?.language]||en);
 const modes={campaign:'CAMPAIGN',mini:'SWARM',fortress:'DEFENSE',endless:'ENDLESS'};
 const button=(action,label,attr='')=>'<button type="button" data-act="'+action+'" '+attr+'>'+label+'</button>';
 const num=n=>Number(n).toLocaleString('en-US');
 const art=name=>'<i class="arc-art arc-'+name+'" aria-hidden="true"></i>';
 const cells=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
 function portraitOf(id){
  const cell=cells.indexOf(id);
  const expanded=window.ZZHeroExpansion?.get(id);if(expanded)return '<i class="arc-driver" aria-hidden="true" style="background-image:url('+window.ZZHeroExpansion.path(id)+'-portrait.webp);background-size:contain;background-position:center;background-repeat:no-repeat"></i>';
  return cell<0?art('drivers'):'<i class="arc-driver" aria-hidden="true" style="background-position:'+cell%4*100/3+'% '+Math.floor(cell/4)*50+'%"></i>';
 }
 const launch=document.createElement('button'),summary=document.createElement('button');
 launch.id='career-open';summary.id='career-report';
 for(const el of [launch,summary]){el.type='button';el.setAttribute('aria-haspopup','dialog');el.setAttribute('aria-controls','career-dialog')}
 $('overlay').append(launch);
 $('result-options').before(summary);
 const dialog=document.createElement('dialog');
 dialog.id='career-dialog';dialog.setAttribute('aria-labelledby','career-title');
 dialog.innerHTML='<header><strong id="career-title"></strong>'+button('close','×')+'</header><nav></nav><section></section><div role="status"></div><div class="career-actions"></div>';
 document.body.append(dialog);
 const find=selector=>dialog.querySelector(selector);
 let tab=0,recordMode='campaign',monthly=false,last=null,noticeTimer,clockTimer;
 const title=()=>t('도전 기록','Career','チャレンジ');
 const ready=goals=>goals.filter(g=>g.ready).length;
 const badge=n=>n?'<b class="arc-badge">'+n+'</b>':'';
 const allGoals=()=>P.goals().concat(P.missions());
 function refresh(){
  const n=ready(allGoals());
  launch.innerHTML=art('cup')+'<span>'+title()+'</span>'+badge(n);
  $('garage-heading').dataset.caption=t('차고 · 장비 관리','Driver equipment','ガレージ · 装備');
  document.querySelector('.zz-upgrade-heading').dataset.caption=t('스킬 강화','Skill training','スキル強化');
  if(!last)return;
  const h=HEROES.find(h=>h.id===last.hero);
  const rank=last.seasonRank?' · '+t('월간','Month','月間')+' #'+last.seasonRank:last.rank?' · '+t('기기','Local','端末')+' #'+last.rank:'';
  const label=n?t('보상 받기','Claim','受け取る')+' '+n:title();
  summary.innerHTML=art(n?'chest':'cup')+'<span><strong>'+h.name+'　XP +'+last.clears+'　'+art('tickets')+' +'+last.coins+'</strong><small>'+
   (last.saved?'Lv.'+last.level+(last.up?' ↑':'')+' · '+last.progress+rank:t('기기에 저장하지 못했습니다','Save failed','保存失敗'))+'</small></span><b>'+label+' ›</b>';
 }
 function report(run){
  if(!run)return;
  const xp=P.garage().xp[HEROES.findIndex(h=>h.id===run.hero)],level=G.mastery(xp);
  last={...run,level,up:level>G.mastery(xp-run.clears),progress:level===G.masteryCap?'MAX':xp%G.masteryStep+'/'+G.masteryStep+' XP'};
  recordMode=run.mode;monthly=false;
  refresh();
 }
 const labels=()=>({
  campaign:t('캠페인 최고 클리어','Campaign best','最高クリア'),
  collection:t('보유 캐릭터','Drivers owned','所持キャラ'),
  mastery:t('최고 숙련 레벨','Best mastery','最高熟練レベル'),
  upgrade:t('스킬 강화 합계','Skill levels','スキル強化合計'),
  wave:t('스테이지 클리어','Stages cleared','ステージクリア'),
  grab:t('크레인 뽑기','Claw plays','クレーン挑戦'),
  boss:t('보스 처치','Bosses beaten','ボス撃破')
 });
 const currency=key=>key==='chips'?'Z-CHIP':t('코인','COIN','コイン');
 function goalRow(g){
  const icon={campaign:'flag',collection:'drivers',upgrade:'upgrade',mastery:'star',wave:'flag',grab:'claw',boss:'medal'}[g.type];
  const reward='+'+g.amount+' '+currency(g.currency);
  const verb=t('받기','Claim','獲得'),done=t('완료','Done','完了');
  const progress=Math.min(g.value,g.target);
  return '<article class="career-goal '+(g.ready?'ready':g.done?'complete':'')+'">'+art(icon)+
   '<div><strong>'+labels()[g.type]+'</strong><div class="career-progress"><meter min="0" max="'+g.target+'" value="'+progress+'"></meter><em>'+progress+' / '+g.target+'</em></div></div>'+
   button('claim',g.done?'✓ '+done:art(g.currency)+' <b>+'+g.amount+'</b><small>'+(g.ready?verb:currency(g.currency))+'</small>',
    'data-id="'+g.id+'" aria-label="'+labels()[g.type]+' '+(g.done?done:reward+(g.ready?' '+verb:''))+'" '+(g.ready?'':'disabled'))+'</article>';
 }
 function goals(d){
  const unlockModes={...modes,soccer:'SOCCER'};
  const next=Object.keys(unlockModes).find(m=>!P.modeUnlocked(m));
  const prev=P.MODE_UNLOCK_FROM[next];
  const hint=next?unlockModes[prev]+' '+(d.best[prev]||0)+' / '+P.MODE_UNLOCK_STAGE[next]+' <em>›</em> '+unlockModes[next]+' '+t('해금','unlock','解放'):t('모든 모드 해금','All modes open','全モード解放');
  const lv=G.mastery(d.xp[selectedHero]),h=HEROES[selectedHero];
  const xp=lv>=G.masteryCap?'MAX':d.xp[selectedHero]%G.masteryStep+'/'+G.masteryStep+' XP';
  return '<h3>'+art('medal')+hint+'</h3>'+P.goals().map(goalRow).join('')+
   '<div class="career-xp">'+portraitOf(h.id)+'<div><strong>'+h.name+' · Lv.'+lv+'　'+xp+'</strong><p>'+
    t('클리어·중복 획득마다 XP +1. 5 XP마다 수비 폭 +1px.','+1 XP per clear or duplicate. Every 5 XP adds 1px of guard.','クリアか重複で熟練度 +1。5ごとに守備幅 +1px。')+'</p></div></div>';
 }
 function missions(){
  const tasks=P.missions();
  return ['day','week'].map(period=>'<h3>'+art(period==='day'?'date':'ticket')+
    (period==='day'?t('일일 미션','Daily','デイリー'):t('주간 미션','Weekly','ウィークリー'))+
    '<small>'+(period==='day'?t('매일 자정 갱신','Resets at midnight','毎日 0時更新'):t('월요일 자정 갱신','Resets Monday 00:00','月曜 0時更新'))+'</small></h3>'+
    tasks.filter(g=>g.period===period).map(goalRow).join('')).join('');
 }
 function recruitHint(d){
  const {target,streak,limit}=G.recruitOffer(d);
  if(!target)return HEROES.every((_,i)=>G.isOwned(i,d))?t('전원 수집 완료','Full roster','全員獲得'):t('현재 신규 영입 대상 없음','No new recruit right now','現在、新規獲得の対象なし');
  return t('신규 캐릭터 보장까지 최대 '+(limit-streak)+'회','New driver in ≤ '+(limit-streak)+' plays','あと'+(limit-streak)+'回以内に新規確定');
 }
 // Mount on the physical cabinet so the meter stays inside the prize
 // chute when the viewport has side gutters or a bottom safe area.
 function clawStatus(d,rewards=[]){
  const shell=$('radio-body').querySelector('.arcade-shell');
  if(!shell)return;
  let meter=shell.querySelector('.arc-recruit');
  if(!meter){
   meter=document.createElement('output');
   meter.className='arc-recruit';shell.append(meter);
  }
  const {target,limit,streak}=G.recruitOffer(d);
  meter.hidden=!target;
  const name=id=>HEROES.find(h=>h.id===id)?.name||'';
  meter.setAttribute('aria-label',recruitHint(d));
  meter.innerHTML=target?'<strong>'+t('신규 보장','NEW DRIVER','新規確定')+' · '+(limit-streak)+t('회 이내',' left','回以内')+'</strong><span>'+Array.from({length:limit},(_,i)=>'<i'+(i<streak?' class="lit"':'')+'></i>').join('')+'</span>':'';
  const newHeroes=rewards.filter(r=>r.newHero),dups=rewards.filter(r=>r.chips);
  if(!newHeroes.length&&!dups.length)return;
  shell.querySelector('.arc-bonus')?.remove();
  const notice=document.createElement('output');
  notice.className='arc-bonus';
  if(newHeroes.length)notice.innerHTML=art('drivers')+newHeroes.map(r=>name(r.id)+' '+(r.guaranteed?t('보장 합류!','Guaranteed!','確定加入！'):t('신규 합류!','Joined!','新加入！'))).join(' · ');
  if(dups.length){
   const n=dups.length,bonus=dups.reduce((v,r)=>v+r.chips,0);
   notice.innerHTML+='<span>'+t('중복','Duplicate','重複')+'　XP +'+n+' · '+t('너트','Nut','ナット')+' +'+n+' · '+art('chips')+' +'+bonus+'</span>';
  }
  shell.append(notice);setTimeout(()=>notice.remove(),3800);
 }
 function collection(d){
  const stamps=S.board(d).stamps||[];
  const owned=HEROES.filter((_,i)=>G.isOwned(i,d)).length;
  return '<h3>'+art('chest')+owned+' / '+HEROES.length+'<small>'+recruitHint(d)+'</small></h3><div class="career-grid">'+HEROES.map((h,i)=>{
   const has=G.isOwned(i,d);
   const stamp=stamps.includes(h.id)?'<span class="arc-stamp" role="img" aria-label="'+t('이번 달 클리어','Cleared this month','今月クリア')+'">'+art('medal')+'</span>':'';
   return button('pick',stamp+portraitOf(h.id)+'<b>'+h.name+'</b><small>'+(has?'Lv.'+G.mastery(d.xp[i]):t('미보유','Locked','未所持'))+'</small>',
    'data-i="'+i+'" data-tier="'+C.tier(h.id)+'" aria-pressed="'+(i===selectedHero)+'" '+(has?'':'disabled'));
  }).join('')+'</div>'+(stamps.length?'<div class="arc-legend">'+art('medal')+t('이번 달 클리어','Cleared this month','今月クリア')+'　'+stamps.length+' / '+HEROES.length+'</div>':'')+'<p>'+t('중복 시 XP +1, 제작 너트 +1, 칩 +5 (최고 숙련 시 +10).','Duplicates give 1 XP, 1 crafting nut and 5 chips (10 at max mastery).','重複でXP +1、製作ナット +1、チップ +5（熟練MAXで +10）。')+
  (owned===HEROES.length?'':' '+t('캠페인을 진행하면 새로운 캐릭터를 만날 수 있어요.','Play Campaign to discover new drivers.','キャンペーンを進めて新しいキャラに出会おう。'))+'</p>';
 }
 const driver=r=>HEROES.find(h=>h.id===r.hero)?.name||'—';
 const rowsFor=d=>monthly?(S.board(d).rows[recordMode]||[]):P.records(recordMode);
 const detail=r=>(recordMode==='endless'?survivalClock(r.seconds)+' · ':'')+num(r.score)+' PT';
 function nextRecord(rows){
  if(!monthly||!rows.length)return '';
  const hero=HEROES[selectedHero],index=rows.findIndex(r=>r.hero===hero.id);
  const target=rows[Math.max(index-1,0)];
  const goal=recordMode==='endless'?survivalClock(target.seconds+1):num(target.score+1)+' PT';
  return '<div class="career-target">'+art('flag')+'<span>'+hero.name+' · '+
   (index===0?t('내 기록 경신','Beat your best','自己記録更新'):index>0?t('한 순위 상승','Move up a place','順位アップ'):t('1위 도전','Take the lead','1位に挑戦'))+
   '</span><b>'+goal+'</b></div>';
 }
 function stampCard(board){
  const stamps=board.stamps||[],total=HEROES.length;
  const title=stamps.length===total?t('전원 클리어!','Full roster clear!','全員クリア！'):t('이달의 클리어 도장','Monthly stamps','今月のスタンプ');
  const row=HEROES.map(h=>'<span class="'+(stamps.includes(h.id)?'earned':'')+'">'+portraitOf(h.id)+'</span>').join('');
  return button('tab','<strong>'+art('medal')+title+'<b>'+stamps.length+' / '+total+'　›</b></strong>'+
   '<span class="stamp-row">'+row+'</span><small>'+t('캐릭터마다 스테이지를 하나씩 깨 보세요.','Clear a stage with each driver.','各キャラで1ステージクリアしよう。')+'</small>','class="stamp-card" data-i="1"');
 }
 function records(d){
  const rows=rowsFor(d),board=S.board(d),winner=board.winners[recordMode];
  const local=t('이 기기','Device','端末');
  const rankTabs=button('scope',local+' TOP 5','data-scope="all" aria-pressed="'+!monthly+'"')+
   button('scope',t('월간 시즌','Monthly','月間シーズン'),'data-scope="month" aria-pressed="'+monthly+'"');
  return '<div class="career-scope">'+rankTabs+'</div><div class="career-modes">'+Object.keys(modes).map(m=>button('mode',modes[m],'data-mode="'+m+'" aria-pressed="'+(m===recordMode)+'"')).join('')+'</div>'+
   '<h3>'+art(monthly?'star':'cup')+(monthly?board.id+' · '+local+' '+t('캐릭터별 최고','driver bests','キャラ別最高'):t('최고 클리어','Best clears','最高クリア')+' '+num(d.best[recordMode]||0))+'</h3>'+
   (monthly&&winner?'<p>'+t('지난달 1위','Last winner','先月1位')+' · '+driver(winner)+' · '+detail(winner)+'</p>':'')+
   (rows.length?nextRecord(rows)+rows.map((r,i)=>'<article class="career-rank"><em>'+(i===0?art('medal'):String(i+1).padStart(2,'0'))+'</em>'+portraitOf(r.hero)+'<b>'+driver(r)+'</b><span>'+detail(r)+'<small>'+num(r.clears)+' '+t('클리어','CLEARED','クリア')+'</small></span></article>').join('')+
    button('copy',art('cup')+t('1위 기록 복사 · 친구에게 도전','Copy best to challenge a friend','最高記録をコピーして挑戦')):'<div class="career-empty">'+art('flag')+t('이 모드의 첫 기록에 도전하세요.','Set your first record in this mode.','このモードで初記録に挑戦。')+'</div>')+(monthly?stampCard(board):'');
 }
 function render(){
  const d=P.garage(),counts=[ready(P.goals()),0,0,ready(P.missions())];
  const tabs=[['list',t('목표','Goals','目標')],['drivers',t('수집','Roster','収集')],['cup',t('기록','Records','記録')],['date',t('미션','Missions','ミッション')]];
  find('header strong').textContent=title();
  find('header strong').dataset.caption=t('도전 기록','Driver career','チャレンジ');
  find('[data-act=close]').setAttribute('aria-label',t('닫기','Close','閉じる'));
  find('nav').innerHTML=[0,3,1,2].map(i=>button('tab',art(tabs[i][0])+tabs[i][1]+badge(counts[i]),'data-i="'+i+'" aria-pressed="'+(i===tab)+'"')).join('');
  const content=find('section');
  content.dataset.tab=tab;content.innerHTML=(tab===0?'<div class="zz-codex-career-links">'+button('citizen-support',t('시민 지원 · 18','Citizen support · 18','市民援護 · 18'))+button('enemy-codex',art('list')+t('좀비 도감','Zombie codex','ゾンビ図鑑')+' · '+Object.keys(window.ZZEnemyCodex?.snapshot?.()||{}).length+'/'+(window.ZZEnemyCodex?.catalog?.length||45))+'</div>':'')+[goals,collection,records,missions][tab](d);
  content.scrollTop=0;
  find('[role=status]').textContent='';
  find('.career-actions').innerHTML=button('upgrade-open',art('upgrade')+'<span>'+t('강화','Upgrade','強化')+'<small>'+art('chips')+num(P.chips())+'</small></span>')+
   button('radio-open',art('claw')+'<span>'+t('뽑기','Claw','クレーン')+'<small>'+art('tickets')+num(d.tickets)+(d.craneCredits?' + '+d.craneCredits+' CR':'')+'</small></span>');
 }
 function announce(text,keep=false){
  const status=find('[role=status]');
  clearTimeout(noticeTimer);status.textContent=text;
  if(!keep)noticeTimer=setTimeout(()=>status.textContent='',2100);
 }
 function open(){
  tab=!ready(P.goals())&&ready(P.missions())?3:0;render();
  (document.fullscreenElement||document.body).append(dialog);
  dialog.showModal();
 }
 launch.onclick=summary.onclick=open;
 dialog.onclick=async e=>{
  const btn=e.target.closest('button');
  if(!btn||btn.disabled)return;
  const {act,i,id,mode,scope}=btn.dataset;
  switch(act){
   case 'close':dialog.close();return;
   case 'enemy-codex':dialog.close();window.ZZHelpPager?.showEnemyCodex?.();return;
   case 'citizen-support':dialog.close();window.ZZHelpPager?.showCitizenSupport?.();return;
   case 'tab':tab=Number(i);break;
   case 'mode':recordMode=mode;break;
   case 'scope':monthly=scope==='month';break;
   case 'pick':dialog.close();$('hero-'+i).click();return;
   case 'radio-open':case 'upgrade-open':dialog.close();$(act).click();return;
   case 'claim':{
    const g=allGoals().find(g=>g.id===id);
    if(!g||!P.claimGoal(id)){render();announce(t('저장 상태와 갱신 시간을 확인하세요','Check storage and reset time','保存と更新時刻を確認してください'));return}
    refresh();render();
    announce('✓ +'+g.amount+' '+currency(g.currency));
    find('[data-act=claim]:enabled, .career-actions button')?.focus({preventScroll:true});
    window.ZZProgressionSound?.();return;
   }
   case 'copy':{
    const d=P.garage(),top=rowsFor(d)[0];
    if(!top){render();return}
    const text='ZOMBIE ZERO · '+(monthly?S.board(d).id+' · ':'')+modes[recordMode]+' · '+driver(top)+' · '+detail(top)+' · '+num(top.clears)+' '+t('클리어. 내 기록을 깨봐!','cleared. Can you beat me?','クリア。記録に挑戦！');
    try{await navigator.clipboard.writeText(text);announce(t('기록을 복사했습니다','Copied','コピーしました'))}
    catch{announce(text,true)}
    return;
   }
  }
  render();
  find('[data-act="'+act+'"][aria-pressed=true]')?.focus({preventScroll:true});
 };
 for(const id of ['radio-dialog','upgrade-dialog','garage-dialog'])$(id)?.addEventListener('close',refresh);
 document.addEventListener('zz-language-change',()=>{
  refresh();
  if(dialog.open)render();
  if($('radio-dialog')?.open)clawStatus(P.garage());
 });
 new MutationObserver(()=>{if($('overlay').dataset.screen==='selection')refresh()}).observe($('overlay'),{attributes:true,attributeFilter:['data-screen']});
 function resetClock(){
  clearTimeout(clockTimer);
  const now=new Date(),tomorrow=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  clockTimer=setTimeout(()=>{refresh();if(dialog.open)render();resetClock()},tomorrow-now+100);
 }
 resetClock();
 window.ZZCareer={report,recruitHint,clawStatus};
 refresh();
})();
