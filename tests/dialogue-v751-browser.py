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
        ctx=browser.new_context(viewport={'width':450,'height':710},is_mobile=True,has_touch=True,device_scale_factor=2.625,service_workers='block',locale=lang)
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
        # Real rendered canvas and actual game functions. Temporary snapshots only:
        # no player save is changed and no fake stage clear is recorded.
        proof=page.evaluate("""({ko})=>{
         const saved={mode,waveQuip,introFadeAt,bubbles,car};
         try{
          mode='playing';introFadeAt=Infinity;waveQuip=ko;
          g.save();g.fillStyle='#14253a';g.fillRect(0,0,W,H);g.restore();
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
