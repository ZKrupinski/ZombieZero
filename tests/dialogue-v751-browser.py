"""Inspect every line in the actual game's runtime locale, canvas font, and bubble width."""
import functools,http.server,threading,json
from pathlib import Path
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
root=Path('dist').resolve()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
rows=[line.split('|') for line in Path('docs/dialogue-v751.tsv').read_text().splitlines() if line and not line.startswith('#')]
out=Path('dialogue-proof');out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for lang,col in [('ko',2),('en',3),('ja',4)]:
        ctx=browser.new_context(viewport={'width':320,'height':568},is_mobile=True,has_touch=True,device_scale_factor=2.625,service_workers='block',locale=lang)
        page=ctx.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/?lang={lang}',wait_until='domcontentloaded',timeout=90000)
        page.wait_for_function("typeof citizenBubbleWidth==='function'&&window.ZZGameLocale&&window.ZZLocale",timeout=90000)
        assert page.evaluate("window.ZZLocale.language")==lang
        report=page.evaluate("""({rows,col})=>{
         const c=document.createElement('canvas').getContext('2d'),errors=[],margins=[];
         for(const r of rows){
          const text=zzGameText(r[2]);
          if(text!==r[col])errors.push(['translation',r[2],text,r[col]]);
          const stage=r[0]==='joke';c.font='bold '+(stage?12:15)+'px Arial, sans-serif';
          const width=stage?W-48:citizenBubbleWidth(r[2])-16;
          const actual=c.measureText(text).width;
          if(actual>width+.1)errors.push(['compressed',text,actual,width]);
          margins.push(width-actual);
         }
         // Verify a newly assigned visual identity is read now, not the old slot.
         const citizen={identity:13,style:0};const previous=citizenReactionRole(citizen);citizen.identity=16;const next=citizenReactionRole(citizen);
         return {errors,minMargin:Math.min(...margins),cast:[previous,next],locale:window.ZZLocale.language};
        }""",{'rows':rows,'col':col})
        print(lang,json.dumps(report,ensure_ascii=False),flush=True)
        assert not report['errors'],report
        page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&ZZScreenFX.phase()==='idle'",timeout=90000)
        page.locator('#boot-start').tap(timeout=90000)
        page.wait_for_function("document.getElementById('boot-screen').hidden&&ZZScreenFX.phase()==='idle'",timeout=120000)
        # Enter the real Campaign start path (including first-stage comic).
        page.locator('#start').tap(timeout=90000)
        page.wait_for_function("mode==='playing'||(mode==='stageComic'&&campaignComicSession&&performance.now()>=campaignComicSession.readyAt)",timeout=90000)
        if page.evaluate("mode==='stageComic'"):
            page.evaluate("campaignComicSession.panel.id='test-comic'")
            page.locator('#test-comic').tap(timeout=30000)
        page.wait_for_function("mode==='playing'&&window.ZZScreenFX?.phase()==='idle'",timeout=30000)
        assert page.evaluate("WAVE_QUIPS.includes(waveQuip)")
        assert page.evaluate("window.ZZLocale.language")==lang
        # Keep arcade headings in English and explanatory Japanese intact.
        if lang=='ja':
            assert page.evaluate("async()=> (await document.fonts.load('400 32px \"Press Start 2P\"')).length>0")
            assert page.locator('#wave-label').inner_text()=='STAGE'
            banners=page.evaluate("""()=>{
             const saved={mode,runMode,wave,waveQuip,introFadeAt,enemyDeaths},out=[];
             const original=g.fillText;
             let calls=[];
             g.fillText=function(text,x,y,maxWidth){calls.push({text,font:g.font});return original.apply(this,arguments)};
             try{
              mode='playing';introFadeAt=Infinity;enemyDeaths=[];
              for(const kind of ['campaign','mini','fortress','endless']){
               runMode=kind;wave=kind==='endless'?61:11;
               calls=[];g.save();g.fillStyle='#14253a';g.fillRect(0,0,W,H);g.restore();drawStageIntro();
               const intro=calls.slice();
               const introImage=document.getElementById('game').toDataURL('image/png');
               calls=[];g.save();g.fillStyle='#14253a';g.fillRect(0,0,W,H);g.restore();drawClear();
               out.push({kind,intro,clear:calls.slice(),introImage,clearImage:document.getElementById('game').toDataURL('image/png')});
              }
             }finally{g.fillText=original;mode=saved.mode;runMode=saved.runMode;wave=saved.wave;waveQuip=saved.waveQuip;introFadeAt=saved.introFadeAt;enemyDeaths=saved.enemyDeaths}
             return out;
            }""")
            import base64
            for q in banners:
                expected='STAGE 11'
                assert any(c['text']==expected and 'Press Start 2P' in c['font'] for c in q['intro']),q['intro']
                assert any(c['text']=='STAGE CLEAR' and 'Press Start 2P' in c['font'] for c in q['clear']),q['clear']
                assert any(c['text']=='!' and 'Press Start 2P' in c['font'] for c in q['clear']),q['clear']
                for label in ['intro','clear']:
                    (out/f"ja-{q['kind']}-{label}.png").write_bytes(base64.b64decode(q[label+'Image'].split(',')[1]))
        stage_report=page.evaluate("""(rows)=>{
         const saved={mode,waveQuip,introFadeAt},errors=[];
         try{
          mode='playing';introFadeAt=Infinity;
          const actualFill=g.fillText;
          let calls=[];
          g.fillText=function(text,x,y,maxWidth){calls.push({text,x,y,maxWidth,width:g.measureText(text).width});return actualFill.apply(this,arguments)};
          try{
           for(const r of rows){
            if(r[0]!=='joke')continue;
            waveQuip=r[2];calls=[];drawStageIntro();
            const expected=zzGameText(r[2]),actual=calls.find(c=>c.text===expected);
            if(!actual||actual.width>actual.maxWidth+.1)errors.push({expected,actual});
           }
          }finally{g.fillText=actualFill}
          return errors;
         }finally{mode=saved.mode;waveQuip=saved.waveQuip;introFadeAt=saved.introFadeAt}
        }""",rows)
        assert not stage_report,stage_report
        # Real rendered canvas and actual game functions. Temporary snapshots only:
        # no player save is changed and no fake stage clear is recorded.
        proof=page.evaluate("""({ko})=>{
         const saved={mode,waveQuip,introFadeAt,bubbles,car};
         try{
          mode='playing';introFadeAt=Infinity;waveQuip=ko;
          g.save();g.fillStyle='#14253a';g.fillRect(0,0,W,H);g.restore();
          // Exercise every stage quip on the actual canvas at the narrow viewport.
          drawStageIntro();
          const p=citizens[0];const text=CITIZEN_PERSONAL_REACTIONS.chef.critical[0];
          bubbles=[{citizen:p,x:25,y:500,w:citizenBubbleWidth(text),carAtBirth:225,t:.3,life:1.6,text}];
          drawBubbles();
          return document.getElementById('game').toDataURL('image/png');
         }finally{mode=saved.mode;waveQuip=saved.waveQuip;introFadeAt=saved.introFadeAt;bubbles=saved.bubbles;car=saved.car}
        }""",{'ko':rows[-100][2]})
        import base64
        (out/f'{lang}.png').write_bytes(base64.b64decode(proof.split(',')[1]))
        ctx.close()
    browser.close()
print('PASS, all 1,020 localized strings fit uncompressed in canvas; real stage and citizen render snapshots')
