"""Real game/Claw browser audit for all 24 approved new drivers."""
import functools,http.server,json,threading,base64,os,hashlib
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE=f'http://127.0.0.1:{server.server_port}'
OUT=Path('hero-v759-qa');OUT.mkdir(exist_ok=True)
root=Path('dist/assets/ip/hero-expansion-v759')
geo=json.loads((root/'geometry.json').read_text())
for id,g in geo.items():
    for k,size in [('poses',(576,192)),('portrait',(256,256)),('ball',(128,128)),('motions',(768,768))]:
        im=Image.open(root/f'{id}-{k}.webp').convert('RGBA')
        assert im.size==size,(id,k,im.size)
        seen_cells=set()
        for i in range(16 if k=='motions' else 3 if k=='poses' else 1):
            tile=im.crop(((i%4)*192,(i//4)*192,(i%4+1)*192,(i//4+1)*192)) if k=='motions' else im.crop((192*i,0,192*(i+1),192)) if k=='poses' else im
            bb=tile.getchannel('A').point(lambda x:255 if x>=100 else 0).getbbox()
            if k=='motions':
                assert bb[3]==184,(id,k,i,bb)
                seen_cells.add(hashlib.sha256(tile.tobytes()).digest())
            assert bb and min(bb[0],bb[1],tile.width-bb[2],tile.height-bb[3])>=2,(id,k,i,bb)
        if k=='motions':assert len(seen_cells)==16,(id,len(seen_cells))
    assert len(set(tuple(b) for b in g['bounds']))>=2,id
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',locale='en-US')
    p=ctx.new_page(); errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(BASE+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=120000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'&&document.querySelector('#overlay')?.dataset.screen==='selection'",timeout=120000)
    assert p.evaluate('HEROES.length')==35
    assert p.evaluate('HEROES.filter((h,i)=>canUseHero(i)).map(h=>h.id)')==['ace']
    # Disposable fresh save: grant one original and all new designs only for QA.
    p.evaluate("""()=>{const d=ZZProgression.garage();d.craneOwned=HEROES.map(h=>h.id);Object.assign(d.best,{campaign:10,mini:3,fortress:3,endless:3});selectedHero=11;renderHeroes();}""")
    p.wait_for_function("document.querySelector('#heroes [data-reel-offset=\"0\"] .hero-vehicle-portrait')?.complete",timeout=30000)
    p.screenshot(path=str(OUT/'new-selection.png'))
    p.locator('#start').click(timeout=30000)
    p.wait_for_function("mode==='stageComic'&&campaignComicSession?.panel.isConnected&&Number.isFinite(campaignComicSession.readyAt)",timeout=120000)
    p.wait_for_function("performance.now()>=campaignComicSession.readyAt&&ZZScreenFX.phase()==='idle'",timeout=30000)
    p.evaluate("()=>campaignComicSession.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))")
    p.wait_for_function("mode==='playing'&&ZZScreenFX.phase()==='idle'",timeout=90000)
    p.screenshot(path=str(OUT/'actual-stage-one.png'))
    report=p.evaluate("""async()=>{
      const gallery=document.createElement('canvas');gallery.width=1200;gallery.height=1080;const gc=gallery.getContext('2d');gc.fillStyle='#3f5b69';gc.fillRect(0,0,1200,1080);
      const realG=g,realCar=car,realSelected=selectedHero,realMode=mode,realRun=runMode,realTime=heroAttackTime,realClock=clock,realResume=resumeMode,realShift=endlessShiftSpawned;
      const cv=document.createElement('canvas');cv.width=450;cv.height=710;const q=cv.getContext('2d',{willReadFrequently:true}),data=[];
      const n=()=>{const rgba=q.getImageData(0,0,450,710).data;let a=0;for(let j=3;j<rgba.length;j+=4)if(rgba[j]>100)a++;return a};
      try{mode='paused';
        for(let i=11;i<HEROES.length;i++){
          mode='paused';g=realG;await ZZEnsureHeroArt(HEROES[i].id);selectedHero=i;car=225;
          if(!ZZHeroArtReady(HEROES[i].id))throw Error('new driver not ready '+HEROES[i].id);
          const h=HEROES[i],ex=ZZHeroExpansion.get(h.id);
          for(const kind of ['campaign','mini','fortress','endless']){
            mode='playing';runMode=kind;heroAttackTime=0;clock=0;g=q;q.clearRect(0,0,450,710);player();let pixels=n();if(pixels<300)throw Error('invisible '+h.id+' '+kind);
            const idleA=cv.toDataURL();clock=.25;q.clearRect(0,0,450,710);player();const idleB=cv.toDataURL();
            if(idleA===idleB)throw Error('frozen idle '+h.id+' '+kind);
            mode=kind==='endless'?'endlessShift':'clearing';endlessShiftSpawned=false;clock=.25;q.clearRect(0,0,450,710);player();
            const victory=cv.toDataURL();if(victory===idleA||victory===idleB)throw Error('clear victory missing '+h.id+' '+kind);
            mode='playing';clock=0;q.clearRect(0,0,450,710);player();
            const x=(i-11)%4*300,y=Math.floor((i-11)/4)*180;
            if(kind==='campaign'){
              gc.drawImage(cv,150,510,155,125,x+5,y+25,150,121);
              q.clearRect(0,0,450,710);heroAttackTime=HERO_ATTACK_DURATION;player();
              gc.drawImage(cv,150,510,155,125,x+141,y+25,140,113);gc.fillStyle='#fff';gc.font='bold 14px sans-serif';gc.fillText(h.name,x+10,y+16);
              q.clearRect(0,0,450,710);const b=newBall(225,300,0,-350,false);drawHeroBallSprite(b,8,ex.palette.main);
              if(n()<300)throw Error('blank ball '+h.id);
              gc.drawImage(cv,207,282,36,36,x+258,y+126,34,34);
            }
            data.push({id:h.id,kind,pixels,face:ZZHeroPlay.faceWidth(h.id)*108*heroCombinedArtScale()/192,idleDistinct:true,victoryDistinct:true,stats:[h.speed,h.paddle,h.damage,h.resist,h.duration]});
          }
        }
      }finally{g=realG;car=realCar;selectedHero=realSelected;mode=realMode;runMode=realRun;heroAttackTime=realTime;clock=realClock;resumeMode=realResume;endlessShiftSpawned=realShift}
      return {data,image:gallery.toDataURL('image/png')};
    }""")
    assert len(report['data'])==96
    for row in report['data']:
        expect=23.625*(.6 if row['kind'] in ['mini','fortress'] else 1);assert abs(row['face']-expect)<1e-6,row
    (OUT/'actual-24-hero-gallery.png').write_bytes(base64.b64decode(report.pop('image').split(',',1)[1]))
    clear=p.evaluate("""async()=>{const id=HEROES[selectedHero].id;await ZZEnsureHeroArt(id);const real=g,source=ZZHeroExpansion.images(id)[3],draw=[];
      const old=g.drawImage;g.drawImage=function(im,...a){if(im===source)draw.push(a[1]);return old.call(this,im,...a)};
      try{foes.length=0;beginClear();player();return {mode,draw};}finally{real.drawImage=old;}
    }""")
    assert clear['mode']=='clearing' and any(y>=384 for y in clear['draw']),clear
    p.screenshot(path=str(OUT/'actual-stage-clear-hero.png'))
    # Actual Soccer entry with opposite new keeper, not an Ace placeholder.
    p.evaluate("""()=>{const a=HEROES.find(h=>h.id==='siren'),b=HEROES.find(h=>h.id==='volt');sessionStorage.setItem('zz-soccer-v654',JSON.stringify({character:a.id,roster:[a,b].map(h=>({id:h.id,name:h.name,speed:h.speed,reach:h.paddle,power:h.damage})),lang:'en',sound:false}));}""")
    import re
    def hook(route):
        res=route.fetch();source=res.text();before,after=source.rsplit('})();',1)
        diag="""window.__expansionSoccerQA=()=>({hasMatch,playing,visible:root.dataset.socVisible==='true',keepers:state.keep.map(k=>k.profile.id),images:match.map(h=>keeperSheets(h.id)[0].naturalWidth),motionSizes:match.map(h=>keeperSheets(h.id)[3].naturalWidth)});
        window.__expansionSoccerMotion=()=>{const originalState=state,originalScore=state.score.slice(),before=keeperVictoryAge.slice(),draw=[];
          const original=g.drawImage;g.drawImage=function(im,...args){if(im===keeperSheets(match[0].id)[3]||im===keeperSheets(match[1].id)[3])draw.push({team:im===keeperSheets(match[0].id)[3]?0:1,sy:args[1]});return original.call(this,im,...args)};
          try{
            const score=(team,own)=>{state=S.make(313,90,match);state.phase='play';state.z=[];state.keep.forEach(k=>k.hit=0);
              const b=state.balls[0],dir=team===0?-1:1,line=team===0?S.Y0:S.Y1;
              Object.assign(b,{x:CX,y:line+dir*(S.BALL_R-1),vx:0,vy:dir*300,owner:null,goalMouth:team,cleanKick:true,playTeam:own?1-team:team});
              S.tick(state,[{},{}]);const e=state.events.find(e=>e.type==='goal'||e.type==='own');
              if(!e||e.team!==team||state.score[team]!==1||e.type!==(own?'own':'goal'))throw Error('actual goal not credited');
              keeperVictoryAge.fill(Infinity);event(e);keeperVictoryAge[team]=.2;draw.length=0;render();return draw.slice();
            };
            const home=score(0,false),away=score(1,true);return {home,away,scoreUntouched:originalState.score.every((s,i)=>s===originalScore[i])};
          }finally{g.drawImage=original;state=originalState;keeperVictoryAge.splice(0,2,...before);}
        };"""
        route.fulfill(response=res,body=before+diag+'})();'+after)
    ctx.route(re.compile(r'/zombie-soccer-view\.js(?:\?.*)?$'),hook)
    p.goto(BASE+'/zombie-soccer.html?from=main&lang=en',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("window.__expansionSoccerQA?.().visible&&window.__expansionSoccerQA().hasMatch",timeout=120000)
    soccer=p.evaluate('window.__expansionSoccerQA()')
    assert soccer['keepers']==['siren','volt'] and soccer['images']==[576,576] and soccer['motionSizes']==[768,768],soccer
    motion=p.evaluate('window.__expansionSoccerMotion()');assert motion['scoreUntouched'] and any(c['team']==0 and c['sy']>=384 for c in motion['home']) and any(c['team']==1 and c['sy']<384 for c in motion['home']) and any(c['team']==1 and c['sy']>=384 for c in motion['away']) and any(c['team']==0 and c['sy']<384 for c in motion['away']),motion
    soccer['victory']=motion
    p.screenshot(path=str(OUT/'soccer.png'))
    # Real Claw preparation and physical masks for new portraits, in a new save.
    ctx.close();ctx=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',locale='en-US')
    p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(BASE+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    p.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=120000)
    p.locator('#boot-start').click(timeout=90000)
    p.wait_for_function("document.getElementById('boot-screen')?.hidden&&ZZScreenFX.phase()==='idle'",timeout=120000)
    p.locator('#radio-open').click(timeout=30000)
    p.wait_for_function("document.getElementById('radio-dialog')?.open&&ZZCrane.masksReady(HEROES)",timeout=120000)
    masks=p.evaluate("""()=>{const d=ZZProgression.garage();const pol=ZZCrane.stockPolicy(d,HEROES);return {all:ZZCrane.masksReady(HEROES),stock:pol.heroes,owned:d.craneOwned}}""")
    assert masks['all'] and any(i in masks['stock'] for i in geo) and masks['owned']==['ace'],masks
    p.screenshot(path=str(OUT/'claw.png'))
    assert not errors,errors
    (OUT/'report.json').write_text(json.dumps({'draws':report['data'],'claw':masks,'soccer':soccer,'errors':errors},indent=2))
    print('PASS 96 actual mode draws, 24 ball art and 35 doll masks, fresh ownership preserved',flush=True)
    ctx.close();browser.close()
