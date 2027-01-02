"""Real gameplay proof: original scheduler phase, seven visual stages, four modes,
FX LIGHT/pause/mute/reduced-motion, dense six-ball bounded work."""
import json,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path('combo-rhythm-proof');OUT.mkdir(exist_ok=True)
BASE='http://127.0.0.1:4191'
buttons={'campaign':'#start','mini':'#mini-horde','fortress':'#fortress-horde','endless':'#endless'}
fixture={'version':1,'legacyUnlockedModes':['mini','fortress','endless'],'levels':{},'checkpoints':{}}
def enter(p,m):
 p.goto(BASE+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
 p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=90000)
 p.locator('#boot-start').click(timeout=90000)
 p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=90000)
 p.locator(buttons[m]).click(timeout=30000)
 first=51 if m=='endless' else 1
 p.wait_for_function("""w=>wave===w&&((mode==='playing'||mode==='building')&&ZZScreenFX.phase()==='idle'||mode==='stageComic'&&campaignComicSession&&performance.now()>=campaignComicSession.readyAt)""",arg=first,timeout=100000)
 if p.evaluate("mode==='stageComic'"):
  p.evaluate("campaignComicSession.panel.id='rhythm-proof-comic'")
  p.locator('#rhythm-proof-comic').click()
 if p.evaluate("mode==='building'"):p.locator('#fortress-ready').click(timeout=30000)
 p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'&&ZZComboRhythm.snapshot().atlasReady",timeout=90000)
 # Keep the authentic render/audio frame loop; freeze only the physics for
 # reproducible screenshot comparisons of the same enemy formation.
 p.evaluate("""()=>{serve();window.__rhythmOriginalUpdate=update;update=dt=>{clock+=dt};
  killCombo=0;killTimer=0;comboDisplayTime=0;introFadeAt=-Infinity;draw();}""")
 p.wait_for_function("audioRunning()&&sound&&musicEnabled&&musicTrack!==null",timeout=12000)
def stage(p,n):
 p.evaluate("""n=>{killCombo=n;killTimer=n?6:0;comboDisplayTime=n?1.45:0;draw()}""",n)
 p.wait_for_timeout(850 if n else 1550)
 if n:p.wait_for_function("ZZComboRhythm.snapshot().beatPulse>.7",timeout=3000)
 return p.evaluate("""()=>{music();draw();let f=ZZComboRhythm.snapshot(),step=60/musicTempo/4;
     let expected=(beat-1)+(audio.currentTime-(nextBeat-step))/step;
     return {...f,expected,actualCombo:killCombo,balls:balls.length,foes:foes.length,mode:runMode,score,lives}}""")
rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for m in buttons:
  ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,locale='ko-KR',service_workers='block')
  ctx.add_init_script("localStorage.setItem('zz-growth-v1',"+json.dumps(json.dumps(fixture))+");")
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  enter(p,m)
  # First prove that a high combo does NOT paint fake empty-field rings.
  # Then call actual non-lethal damage on a live enemy; the render layer
  # must receive its true visual position from the normal damage path.
  p.wait_for_timeout(1200)
  quiet=stage(p,1000)
  assert quiet['ringCount']==0 and quiet['sweepCount']==0 and quiet['fireCount']==0 and quiet['eqStamps']>0,quiet
  impact=p.evaluate("""()=>{const z=foes.find(z=>z.hp>.1&&z.y<300);if(!z)throw Error('no live upper enemy');
   damage(z,.01,false,{x:0,y:-1});const p=knockVisualPosition(z),f=ZZComboRhythm.snapshot();
   return {expected:[p.x+z.w/2,p.y+z.h/2],impact:f.impact,wave};}""")
  assert abs(impact['impact']['x']-impact['expected'][0])<.01 and abs(impact['impact']['y']-impact['expected'][1])<.01,impact
  assert impact['impact']['wave']==impact['wave'],impact
  p.wait_for_function("ZZComboRhythm.snapshot().ringCount>0&&ZZComboRhythm.snapshot().anchor.valid&&ZZComboRhythm.snapshot().fireCount>0",timeout=3000)
  actual=p.evaluate("ZZComboRhythm.snapshot()")
  assert actual['fireCubes']>0 and actual['fireDots']>0 and actual['fireBottom']<=710*.70,actual
  p.screenshot(path=str(OUT/f'{m}-impact-fireworks.png'),scale='css')
  assert actual['ringOffset']<45 and actual['ringBottom']<=710*.76,actual
  if m=='campaign':
   # Suppress the previous burst, then trigger a fresh actual damage
   # event near the middle of the enemy formation for a wide-shell proof.
   p.wait_for_timeout(1150)
   wideOrigin=p.evaluate("""()=>{const z=foes.filter(z=>z.hp>.1&&z.y<300).sort((a,b)=>(Math.abs(a.x+a.w*.5-225)+.5*Math.abs(a.y+a.h*.5-170))-(Math.abs(b.x+b.w*.5-225)+.5*Math.abs(b.y+b.h*.5-170)))[0];
    if(!z)throw Error('no central live enemy');damage(z,.01,false,{x:0,y:-1});return ZZComboRhythm.snapshot().impact;}""")
   p.wait_for_function("ZZComboRhythm.snapshot().fireReach>=115&&ZZComboRhythm.snapshot().fireWide>=3",timeout=3000)
   wide=p.evaluate("ZZComboRhythm.snapshot()")
   assert abs(wide['fireOrigin'][0]-wideOrigin['x'])<.01 and wide['fireBottom']<=710*.70,wide
   p.screenshot(path=str(OUT/'wide-shell-real-impact.png'),scale='css')
   (OUT/'wide-shell.json').write_text(json.dumps(wide,indent=2))
  if m=='campaign':
   # Same actual central living enemy and real damage hook, each fever
   # stage; capture immediately after emission and as the shell expands.
   fever=[]
   for n in [5,15,30,50,100]:
    stage(p,n)
    p.wait_for_timeout(1150)
    frame=p.evaluate("""n=>{const z=foes.filter(z=>z.hp>.1&&z.y<240).sort((a,b)=>(Math.abs(a.x+a.w*.5-225)+Math.abs(a.y+a.h*.5-165))-(Math.abs(b.x+b.w*.5-225)+Math.abs(b.y+b.h*.5-165)))[0];
     if(!z)throw Error('no central living enemy');screenShake.until=0;screenShake.hero=false;screenShake.critical=false;
     killCombo=n;killTimer=6;const hp=z.hp;damage(z,.01,false,{x:0,y:-1});
     const shake=screenShake.power,life=screenShake.until-screenShake.started;draw();clock+=.23;draw();
     return {n,shake,life,hpBefore:hp,hpAfter:z.hp,frame:ZZComboRhythm.snapshot()};}""",n)
    f=frame['frame']
    assert f['bloomCount']==1 and f['bloomBottom']<=710*.69+1e-6 and f['bloomOrigin']==f['fireOrigin'],frame
    assert abs(frame['hpBefore']-frame['hpAfter']-.01)<1e-7 and abs(frame['life']-48)<1e-6,frame
    fever.append(frame);p.screenshot(path=str(OUT/f'fever-{n:03}.png'),scale='css')
   assert all(a['shake']<b['shake'] and a['frame']['bloomDiameter']<b['frame']['bloomDiameter'] for a,b in zip(fever,fever[1:])),fever
   assert fever[-1]['shake']>fever[0]['shake']*1.9 and fever[-1]['frame']['bloomDiameter']>280,fever
   (OUT/'fever-progression.json').write_text(json.dumps(fever,indent=2))
   print('PASS controlled real-hit fever and real camera amplitude from 5 to 100',[(f['n'],round(f['shake'],2),round(f['frame']['bloomDiameter'])) for f in fever],flush=True)
  # A deterministic contact-only fixture feeds genuine upper zombie
  # centers during the frozen screenshot comparison, never fabricated
  # bottom-board events. Actual damage integration was proved above.
  p.evaluate("""()=>{window.__proofImpactTimer=setInterval(()=>{const a=foes.filter(z=>z.hp>0&&z.y<300);
   if(!a.length)return;const z=a[Math.floor(clock*3)%a.length],p=knockVisualPosition(z);
   ZZComboRhythm.noteImpact(p.x+z.w/2,p.y+z.h/2,clock,wave);},220)}""")
  counts=[0,5,15,30,50,100,300,1000,5000] if m=='campaign' else [0,1000]
  proof=[]
  for n in counts:
   f=stage(p,n)
   assert f['actualCombo']==n and f['mode']==m,f
   if n:
    assert f['active'] and f['source']=='audio' and f['eqSource']=='spectrum',f
    assert f['eqStamps']>0 and f['eqReads']>0 and max(f['eqBands'])>.025 and f['eqSpan']==710,f
    assert 0<=f['kickPulse']<=1 and 0<=f['bassPulse']<=1 and 0<=f['snarePulse']<=1 and 0<=f['flashPulse']<=1,f
    assert f['ringOffset']<=45 and f['ringBottom']<=710*.76 and f['sweepBottom']<=710*.68+1e-5,f
    # Sample was taken synchronously just after music(), so phase must
    # match the actual scheduled note, not an independent RAF timer.
    assert abs(f['phase']-f['expected'])<.30,f
    assert f['stamps']>0 and f['stamps']<=f['budget'],f
    assert f['fireCount']<=f['fireLimit'] and f['fireBottom']<=710*.70 and f['fireCubes']+f['fireDots']==f['fireCount'],f
    assert f['actors']<=f['maxActorStamps'] and f['sparks']<=f['maxSparks'],f
    if n>=30:assert f['actors']>0 and f['sparks']>0,f
   else:assert not f['active'] and f['stamps']==0 and f['eqStamps']==0,f
   proof.append(f)
   if m=='campaign' or n==1000:p.screenshot(path=str(OUT/f'{m}-{n:04}.jpg'),type='jpeg',quality=93,scale='css')
  if m=='campaign':
   assert [r['level'] for r in proof]==[0,1,2,3,4,5,6,7,7],proof
   assert all(x['energy']<y['energy'] for x,y in zip(proof[1:7],proof[2:8])),proof
   # Capture every pattern from actual playback, not a forced debug ID.
   # Physics remains frozen only to compare the same actual game frame.
   stage(p,1000)
   seen=[];spec=[]
   while len(seen)<12:
    p.wait_for_function("seen=>{const f=ZZComboRhythm.snapshot();return f.active&&f.source==='audio'&&f.patternBlend>.85&&f.kickAge>.10&&f.kickAge<.19&&f.ringCount>0&&f.anchor.valid&&f.fireCubes>0&&f.fireDots>0&&!seen.includes(f.pattern)}",arg=seen,timeout=55000)
    f=p.evaluate("ZZComboRhythm.snapshot()")
    if f['pattern'] in seen:continue
    seen.append(f['pattern']);spec.append(f)
    print('captured live phrase',f['patternName'],len(seen),flush=True)
    name=f['patternName'].replace(' ','-')
    p.screenshot(path=str(OUT/f'pattern-{f["pattern"]:02}-{name}.jpg'),type='jpeg',quality=93,scale='css')
    if f['pattern'] in [2,6,11]:
     for j in range(6):
      p.screenshot(path=str(OUT/f'frame-{f["pattern"]:02}-{j:02}.jpg'),type='jpeg',quality=84,scale='css')
      p.wait_for_timeout(55)
   assert len(set(seen))==12 and all(f['eqSource']=='spectrum' and f['eqStamps']>0 for f in spec),seen
   assert all(f['eqSpan']==710 and f['anchor']['valid'] and f['ringCount']>0 and f['ringOffset']<=45 and f['ringBottom']<=710*.76 for f in spec),spec
   assert sum(f['sweepCount']>0 for f in spec)>=5,spec
   assert len({tuple(round(v,2) for v in f['eqBands']) for f in spec})>=5,'live band readback evolves with the original music'
   (OUT/'patterns.json').write_text(json.dumps(spec,indent=2))
   print('PASS actual complete 12-pattern no-repeat phrase cycle, live BGM spectrum and changing band readback',seen,flush=True)
   old=p.evaluate("ZZComboRhythm.snapshot().energy")
   p.evaluate("clearInterval(window.__proofImpactTimer);killCombo=0;killTimer=0;draw()")
   p.wait_for_timeout(100)
   fade=p.evaluate("ZZComboRhythm.snapshot()")
   assert 0<fade['energy']<old and fade['breakShards']>0 and fade['breakAge']<.5,fade
   p.screenshot(path=str(OUT/'combo-fracture.jpg'),type='jpeg',quality=94,scale='css')
   p.wait_for_timeout(450)
   tail=p.evaluate("ZZComboRhythm.snapshot()")
   assert tail['active'] and tail['energy']<fade['energy'] and tail['breakShards']>0,tail
   p.screenshot(path=str(OUT/'combo-fracture-tail.jpg'),type='jpeg',quality=94,scale='css')
   (OUT/'combo-fracture.json').write_text(json.dumps({'early':fade,'tail':tail},indent=2))
   p.wait_for_timeout(1500)
   assert not p.evaluate("ZZComboRhythm.snapshot().active")
   stage(p,1000)
   off=p.evaluate("()=>{fxEnabled=false;draw();return ZZComboRhythm.snapshot()}")
   assert not off['active'] and off['stamps']==0 and off['flashPulse']==0,off
   p.evaluate("fxEnabled=true")
   stage(p,1000)
   paused=p.evaluate("()=>{mode='paused';draw();return ZZComboRhythm.snapshot()}")
   assert not paused['active'] and paused['stamps']==0,paused
   p.evaluate("mode='playing';musicEnabled=false")
   p.wait_for_timeout(700)
   muted=p.evaluate("()=>{draw();return ZZComboRhythm.snapshot()}")
   assert muted['active'] and muted['source']=='silent-clock' and muted['eqSource']=='beat-clock' and muted['eqStamps']>0,muted
   p.evaluate("musicEnabled=true")
   p.emulate_media(reduced_motion='reduce')
   p.wait_for_timeout(300)
   reduced=p.evaluate("()=>{draw();return ZZComboRhythm.snapshot()}")
   assert not reduced['active'] and reduced['stamps']==0,reduced
   p.emulate_media(reduced_motion='no-preference')
  if m=='mini':
   # Six real moving balls with overlapping elemental skills; rendered from
   # actual stage roster, but a non-mutating repeated draw is not device FPS.
   stress=p.evaluate("""()=>{balls=Array.from({length:6},(_,i)=>{let b=newBall(70+i*60,410+i*11,0,-400,false);
    b.trail=Array.from({length:8},(_,j)=>({x:b.x-j*4,y:b.y+j*8}));return b;});
    active.fire=30;active.pierce=30;active.power=30;
    const result=[];for(let k of [0,1,2]){perfTier=k;killCombo=5000;killTimer=6;comboDisplayTime=1.45;
      let times=[];for(let i=0;i<12;i++){clock+=1/60;const z=foes[i%foes.length];if(z)ZZComboRhythm.noteImpact(z.x+z.w/2,z.y+z.h/2,clock,wave);const t=performance.now();draw();times.push(performance.now()-t)}
      const f=ZZComboRhythm.snapshot();result.push({perfTier:k,foes:foes.length,balls:balls.length,times,frame:f})}return result}""")
   assert all(r['balls']==6 and r['frame']['stamps']<=r['frame']['budget'] and r['frame']['eqStamps']>0 and r['frame']['fireCount']<=r['frame']['fireLimit'] and r['frame']['fireCount']>0 for r in stress),stress
   assert stress[0]['frame']['budget']>=stress[1]['frame']['budget']>stress[2]['frame']['budget'],stress
   rows.append({'stress':stress})
   p.screenshot(path=str(OUT/'mini-six-ball.jpg'),type='jpeg',quality=93,scale='css')
  assert not errors,errors
  rows.append({'mode':m,'frames':proof})
  print('PASS live rhythm',m,'levels',counts,flush=True)
  p.evaluate("clearInterval(window.__proofImpactTimer)")
  ctx.close()
 b.close()
(OUT/'report.json').write_text(json.dumps(rows,indent=2))
print('PASS actual scheduler timestamps, seven visual levels, twelve moving patterns, BGM-only spectrum, four modes, mute/pause/FX LIGHT/reduced motion and bounded six-ball horde',flush=True)
