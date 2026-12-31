"""Mobile Chromium actual game entry, real bitmap depth A/B, fixed-depth crossings."""
import base64, json, re, sys, io
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
OUT=Path('enemy-ground-depth-proof');OUT.mkdir(exist_ok=True)
ROOT='http://127.0.0.1:4173'
def run(browser,old):
    ctx=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',locale='ko-KR')
    if old:
        ctx.route(re.compile(r'/game\.js(?:\?.*)?$'),lambda r:r.fulfill(path=sys.argv[1],content_type='application/javascript'))
        ctx.route(re.compile(r'/fortress-mode\.js(?:\?.*)?$'),lambda r:r.fulfill(path=sys.argv[2],content_type='application/javascript'))
    p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(ROOT+'/?lang=ko',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=90000)
    p.locator('#start').click(timeout=90000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=60000)
    p.evaluate("""async()=>{mode='paused';await ZZNewEnemySprites.request(['B06','E16','E01','B09'],'depth-proof');
      ZZEliteSprites.request(0);ZZLargeBossSprites.requestByForm(3);ZZObjectSprite.request(['yellow_brain_cube','red_brain_cube','red_barrel','cardboard_box','wooden_crate','black_barrel','black_brain_cube','big_zombie','trash_can']);}""")
    p.wait_for_function("ZZNewEnemySprites.ready('B06')&&ZZNewEnemySprites.ready('E16')&&ZZNewEnemySprites.ready('E01')&&ZZNewEnemySprites.ready('B09')&&ZZEliteSprites.available({eliteKind:0})&&ZZLargeBossSprites.available({boss:true,bossForm:3})",timeout=90000)
    cases=p.evaluate("""()=>{
      mode='paused';resumeMode='playing';clock=50;enemyAnimationClock=0.2;Math.random=()=>.42;clearSkills();fxEnabled=false;
      // Isolate depth from the simultaneous boss-cue redesign. The old game
      // renderer expects the now-removed badge API; neither A/B arm should
      // render any boss counter marker or impact debris in this geometry test.
      window.ZZBossCounter=null;
      const base=foes.find(z=>!z.boss&&z.form===0)||foes[0];const make=(id,x,y,w=33,h=44,extra={})=>({...base,depthName:id,x,y,w,h,kind:0,form:0,boss:false,miniScale:1,miniBaseW:w,miniBaseH:h,hp:100,max:100,seed:0,flash:0,burn:0,recoil:0,hitHold:0,knockTime:0,hitShakeFrom:0,hitShakeUntil:0,eliteKind:undefined,newEnemyId:undefined,arrivalTime:undefined,breakoutTime:undefined,eliteMotion:null,...extra});
      const originalLive=drawStruckZombie,originalDeath=drawEnemyDeaths,originalShadows=drawWorldGroundShadows;
      let order=[];
      drawStruckZombie=z=>{order.push(z.depthName);originalLive(z)};
      drawEnemyDeaths=d=>{if(d)order.push('death:'+d.z.depthName);else for(const q of enemyDeaths)order.push('death:'+q.z.depthName);originalDeath(d)};
      drawWorldGroundShadows=()=>{order.push('shadows');originalShadows()};
      const report=[];
      const capture=(label,expected)=>{
        order=[];draw();report.push({label,expected,order:[...order],actors:foes.map(z=>z.depthName),image:c.toDataURL('image/png').split(',')[1]});
      };
      // The big boss is LAST in simulation order in normal formations.
      // Its rear ground contact must not cover the nearer zombie's face.
      const truck=make('truck',192,150,66,88,{boss:true,bossForm:0,newEnemyId:'B06',kind:4,form:3});
      const small=make('soda',210,220,33,44,{newEnemyId:'E16'});
      runMode='endless';wave=80;foes=[small,truck];enemyDeaths=[];capture('truck-behind',['truck','soda']);
      truck.y=225;foes=[truck,small];capture('truck-in-front',['soda','truck']);
      truck.y=150;foes=[small,truck];capture('truck-return',['truck','soda']);
      // Four modes share the same sort, including the existing structure
      // painter in DEFENSE. Mini scale anchors are still world-space.
      for(const m of ['campaign','mini','fortress','endless']){
        runMode=m;wave=m==='endless'?80:30;
        const S=m==='mini'?MINI_HORDE_SCALE:1;
        const a=make('modular',210,215,33*S,44*S,{miniScale:S,miniBaseW:33,miniBaseH:44});
        const b=make('toaster',200,187,33*S,44*S,{newEnemyId:'E01',miniScale:S,miniBaseW:33,miniBaseH:44});
        const d=make('sweeper',192,100,66*S,88*S,{boss:true,bossForm:0,kind:4,form:3,newEnemyId:'B09',miniScale:S,miniBaseW:66,miniBaseH:88});
        foes=[a,b,d];enemyDeaths=[];capture(m+'-new-mixed',['sweeper','toaster','modular']);
        if(m==='mini')continue;
        const bag=make('legacy-bag',173,127,112,124,{boss:true,bossForm:3,kind:4,form:3});
        const elite=make('legacy-elite',209,204,33,44,{eliteKind:0});
        const normal=make('legacy-object',210,235,33,44,{form:1});
        foes=[normal,elite,bag];
        const dying=make('backward-death',209,175,33,44);
        enemyDeaths=[{z:dying,t:.04,freeze:.1,split:.6,spriteMode:true}];
        capture(m+'-legacy-death',['death:backward-death','legacy-bag','legacy-elite','legacy-object']);
      }
      drawStruckZombie=originalLive;drawEnemyDeaths=originalDeath;drawWorldGroundShadows=originalShadows;
      return report;
    }""")
    assert not errors,errors
    for c in cases:
        assert c['order'][0]=='shadows',c
        picture=c.pop('image');(OUT/(('before-' if old else 'after-')+c['label']+'.png')).write_bytes(base64.b64decode(picture))
        if not old:assert c['order'][1:]==c['expected'],c
    ctx.close();return cases
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try: before=run(b,True);after=run(b,False)
    finally:b.close()
assert before[0]['order'][1:]==['soda','truck'] and before[1]['order'][1:]==['truck','soda'],before[:2]
assert after[0]['order'][1:]==['truck','soda'] and after[1]['order'][1:]==['soda','truck'],after[:2]
for key in ['truck-behind','truck-in-front']:
    a=Image.open(OUT/('before-'+key+'.png')).convert('RGB');b=Image.open(OUT/('after-'+key+'.png')).convert('RGB')
    crop=ImageChops.difference(a,b).crop((160,180,290,285))
    assert crop.getbbox(),key
    assert sum(p!=(0,0,0) for p in crop.getdata())>=40,key
(OUT/'report.json').write_text(json.dumps({'before':before,'after':after},indent=2))
print('PASS actual mobile Chromium rendered overlapping truck, foreground crossing and four-mode mixed bitmap/death scenes:',json.dumps({'before':before,'after':after}),flush=True)
