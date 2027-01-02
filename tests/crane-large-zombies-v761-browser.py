#!/usr/bin/env python3
"""Actual mobile cabinet, production sprite masks, legacy pile and paid grab."""
import functools, http.server, json, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('crane-v761-proof');out.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path('dist').resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
def doll(id,serial,x,y,a=0):return dict(id=id,serial=serial,x=x,y=y,a=a,vx=0,vy=0,w=0)
# A real v7 saved prize is already below the chute. The rest must remain.
garage=dict(best={'campaign':40,'mini':3,'fortress':3,'endless':3},levels={},loads=[],xp=[],mechanic=True,
  tickets=10,craneStarterGrant=10,craneCredits=0,craneReserved=False,craneNuts=12,
  craneOwned=['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach','scarlet'],
  craneCaughtCounts={},crane=dict(version=7,round=2,kicks=3,attempts=0,last=None,bodies=[
    doll('z_green_zombie','saved-chute',45,575),doll('z_red_barrel','target',240,510),
    doll('z_black_barrel','neighbor',300,510),doll('z_cardboard_box','box',156,460),
    doll('z_volume-bag','bag',415,480),doll('ace','ace',330,397)]))
save={'version':1,'chips':5,'legacyUnlockedModes':[],'garage':garage}
try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=browser.new_context(viewport={'width':450,'height':710},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block')
    ctx.add_init_script(f"""if(location.pathname==='/'&&!sessionStorage.getItem('v761-seeded')){{localStorage.setItem('zz-growth-v1',JSON.stringify({json.dumps(save)}));sessionStorage.setItem('v761-seeded','1');}}""")
    def intercept(route):
        response=route.fetch();s=response.text()
        diag="""
        window.__claw761=()=>{
          const rows=[];
          for(const z of C.ZOMBIES)rows.push([z.id,z.id]);
          for(let i=0;i<C.MASCOT_LOOK_COUNT;i++)rows.push(['z_green_zombie',C.mascotLookKey(i)]);
          return rows.map(([id,key])=>{
            const im=zombieArt.get(key),p=C.shapes(key);
            if(!im||!p.length)return {id,key,ready:false};
            const b=spriteBounds(key,im,false,0),s=C.dollScale(id,b.w,b.h);
            const w=Math.max(...p.map(v=>v[0]))-Math.min(...p.map(v=>v[0]))+1,h=Math.max(...p.map(v=>v[1]))-Math.min(...p.map(v=>v[1]))+1;
            return {id,key,ready:true,mask:[w,h],render:[b.w*s,b.h*s],size:C.dollSize(id)};
          });
        };
        // Only test harness sets a known aim; actual button, animation and save are unchanged.
        window.__claw761Aim=at=>{x=aim=at;swing={x:at,v:0,tilt:0,w:0};};
        """
        before,after=s.rsplit('})();',1);route.fulfill(response=response,body=before+diag+'})();'+after)
    ctx.route(re.compile(r'/crane-ui\.js(?:\?.*)?$'),intercept)
    page=ctx.new_page();errors=[];page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(url+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    page.locator('#boot-start').tap(timeout=120000)
    page.wait_for_selector('html.zz-boot-complete',timeout=120000,state='attached')
    page.locator('#radio-open').click(timeout=90000)
    page.locator('#radio-dialog[open]').wait_for(timeout=120000)
    initial=page.evaluate("""()=>{const d=ZZProgression.garage();return {board:d.crane,tickets:d.tickets,nuts:d.craneNuts,owned:d.craneOwned,counts:d.craneCaughtCounts,rows:__claw761()}}""")
    assert initial['board']['version']==9 and not initial['board'].get('sizeReflow'),initial
    assert initial['tickets']==10 and initial['nuts']>=13 and initial['counts'].get('z_green_zombie')==1,initial
    assert any(b['serial']=='target' for b in initial['board']['bodies']),initial
    rows=initial['rows'];assert len(rows)==51 and all(r['ready'] for r in rows),rows
    small=[r for r in rows if r['id'] not in ('z_big_zombie','z_trash_can','z_water_jug','z_large_trash')]
    assert len(small)==47 and all(max(r['mask'])>=42 and r['mask'][0]<=52 for r in small),small
    assert all(max(abs(a-b) for a,b in zip(r['render'],r['mask']))<=4 for r in rows),rows
    page.screenshot(path=str(out/'cabinet.png'))
    # Use real loaded masks to find an attainable aimed single catch in a two-doll
    # fixture (no new masks or rules injected). A duplicate neighbor is retained.
    probes=page.evaluate("""()=>{
      const C=ZZCrane,make=(id,serial,x,y)=>({id,serial,x,y,a:0,vx:0,vy:0,w:0});
      const report=[];
      for(const id of ['z_red_barrel','z_black_barrel','z_cardboard_box','z_yellow_brain_cube','z_wooden_crate','z_green_zombie','z_trash-bag','z_volume-bag','z_water-bottle']){
       const b={version:C.BOARD_VERSION,round:1,kicks:3,attempts:0,bodies:[make(id,'t-left',240,490),make(id,'t-right',330,490)]};C.settle(b.bodies,120);
       const at=b.bodies[0].x;
       const trials=[-8,0,8].map(dx=>C.simulate(b,{kind:'grab',x:at+dx,depth:520},true));
       const win=trials.find(r=>r.caught.length===1&&r.frames.some(f=>f.claw.heldSerial==='t-left')&&r.board.bodies.some(v=>v.serial==='t-right'));
       report.push({id,win:!!win,allSingle:trials.every(r=>r.frames.every(f=>!f.claw.heldSerial||f.claw.heldSerial==='t-left'||f.claw.heldSerial==='t-right')&&r.caught.length+r.board.bodies.length===2)});
      }return report;
    }""")
    assert all(r['allSingle'] for r in probes) and sum(r['win'] for r in probes)>=7,probes
    # Real plunger keeps its saturated yellow plastic even while disabled.
    plunger=page.locator('#claw-drop')
    assert plunger.get_attribute('data-lamp')=='dark' and plunger.is_disabled()
    dark=plunger.evaluate("b=>({filter:getComputedStyle(b.querySelector('.grab-cap')).filter,glow:getComputedStyle(b,'::before').opacity})")
    assert dark['glow']=='0' and 'brightness(1.01)' in dark['filter'] and 'saturate(1.48)' in dark['filter'],dark
    page.screenshot(path=str(out/'v800-plunger-dark.png'))
    page.locator('#claw-coin-slot').tap()
    page.wait_for_function("ZZProgression.garage().craneCredits===1",timeout=20000)
    page.wait_for_function("document.getElementById('claw-drop').dataset.lamp==='ready'")
    plunger.evaluate("b=>{for(const a of b.getAnimations({subtree:true})){a.pause();a.currentTime=440;}}")
    page.wait_for_timeout(60)
    lit=plunger.evaluate("b=>({filter:getComputedStyle(b.querySelector('.grab-cap')).filter,glow:Number(getComputedStyle(b,'::before').opacity)})")
    assert lit['glow']>.6 and 'drop-shadow' in lit['filter'],lit
    page.screenshot(path=str(out/'v800-plunger-lit.png'))
    plunger.evaluate("b=>{for(const a of b.getAnimations({subtree:true}))a.play();}")

    page.evaluate("__claw761Aim(240)")
    page.locator('#claw-drop').tap()
    page.wait_for_function("ZZProgression.garage().crane.attempts===1&&!ZZProgression.garage().craneReserved",timeout=120000)
    final=page.evaluate("""()=>{const d=ZZProgression.garage();return {tickets:d.tickets,credits:d.craneCredits,board:d.crane,nuts:d.craneNuts}}""")
    assert final['tickets']==9 and final['credits']==0 and final['board']['attempts']==1,final
    assert not errors,errors
    page.screenshot(path=str(out/'after-grab.png'))
    # The actual paid refresh must create the new diverse stock, not just
    # an isolated weighted-draw helper. Retain the existing payment and UI.
    before_reset=page.evaluate("""()=>{let d=ZZProgression.garage();return {round:d.crane.round,nuts:d.craneNuts,tickets:d.tickets,owned:[...d.craneOwned]}}
""")
    assert before_reset['nuts']>=5
    page.locator('#claw-reset').tap()
    page.wait_for_function("r=>ZZProgression.garage().crane.round===r+1&&ZZProgression.garage().crane.last?.kind==='reset'",arg=before_reset['round'],timeout=150000)
    reset=page.evaluate("""()=>{let d=ZZProgression.garage(),b=d.crane;return {round:b.round,nuts:d.craneNuts,tickets:d.tickets,bodies:b.bodies,rewards:b.last.rewards,visible:[...new Set(b.bodies.filter(v=>ZZCrane.isZombie(v.id)).map(v=>ZZCrane.visualKey(v.id,v.serial)))]}}
""")
    regular=[v for v in reset['bodies'] if not v.get('preview')]
    heroes=[v for v in regular if not v['id'].startswith('z_')]
    new=[v['id'] for v in heroes if v['id'] not in before_reset['owned']]
    won_new=[v['id'] for v in reset['rewards'] if not v.get('zombie') and v['id'] not in before_reset['owned']]
    assert len(heroes)<=6 and len(set(new+won_new))<=2,reset
    assert len(regular)-len(heroes)>=25 and len(reset['visible'])>=9,reset
    assert reset['tickets']==before_reset['tickets'] and reset['nuts']==before_reset['nuts']-5+sum(r.get('nuts',0) for r in reset['rewards']),reset
    page.screenshot(path=str(out/'zombie-rich-reset.png'))
    page.locator('#radio-close').click()
    page.locator('#radio-open').click(timeout=90000)
    page.locator('#radio-dialog[open]').wait_for(timeout=120000)
    assert page.evaluate("ZZProgression.garage().crane.round")==reset['round']
    # Verify upper-left book and production overlay, all 7 sections, exact visibility/reward.
    book=page.locator('#claw-codex-open').bounding_box();close=page.locator('#radio-close').bounding_box()
    assert book['x']+book['width']<close['x'] and book['x']<page.evaluate('innerWidth')*.28,(book,close)
    page.locator('#claw-codex-open').click(timeout=30000)
    codex=page.locator('#claw-codex-dialog[open]');codex.wait_for()
    assert codex.locator('.codex-card').count()==11
    # Actual visible iconographic tabs (same atlas, distinct symbols, accessible names).
    assert codex.locator('.codex-tab .codex-icon').count()==2
    assert codex.locator('.codex-filter .codex-icon').count()==4
    assert codex.locator('.codex-filter[aria-label]').count()==4
    assert codex.locator('.codex-icon').evaluate_all("xs=>xs.every(x=>{let r=x.getBoundingClientRect(),s=getComputedStyle(x);return r.width>=20&&r.height>=20&&Math.abs(r.width-r.height)<2&&s.backgroundImage.includes('tabs.webp')})")
    assert page.evaluate("async()=>{let i=new Image();i.src='assets/ui/crane-codex-v800/tabs.webp';await i.decode();return i.naturalWidth===768&&i.naturalHeight===576}")
    selected_tab_bg=codex.locator('.codex-tab[data-active=true]').evaluate('e=>getComputedStyle(e).backgroundImage')
    page.screenshot(path=str(out/'v800-icon-hero-tabs.png'))
    assert codex.locator('.codex-card[data-owned=true]').count()==11
    assert codex.locator('.codex-claim').is_enabled()
    before=page.evaluate("()=>{let d=ZZProgression.garage();return {board:JSON.stringify(d.crane),tickets:d.tickets,nuts:d.craneNuts}}")
    page.wait_for_timeout(650)
    page.screenshot(path=str(out/'v798-book-before-claim.png'))
    layout=codex.locator('.codex-claim').evaluate("b=>{const r=b.getBoundingClientRect(),d=b.closest('dialog').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);return {button:r.toJSON(),dialog:d.toJSON(),hit:hit?.outerHTML?.slice(0,150),pointer:getComputedStyle(b).pointerEvents,inside:b.contains(hit)}}")
    print('v798 CLAIM LAYOUT',layout,flush=True)
    assert layout['inside'],layout
    codex.locator('.codex-claim').click()
    assert codex.locator('.codex-claim').is_disabled()
    after=page.evaluate("()=>{let d=ZZProgression.garage();return {board:JSON.stringify(d.crane),tickets:d.tickets,nuts:d.craneNuts,claimed:d.craneCatalogClaims['heroes-original']}}")
    assert after['claimed'] and after['tickets']==before['tickets']+12 and after['nuts']==before['nuts']+6 and after['board']==before['board']
    for i in range(1,4):
        codex.locator('.codex-filter').nth(i).click()
        assert codex.locator('.codex-card').count()==8
        assert codex.locator('.codex-card canvas[data-locked=true]').count()>0
        assert codex.locator('.codex-card canvas[data-locked=true]').first.evaluate("c=>{let p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<p.length;i+=4)if(p[i+3]>=250){if(p[i]!==117||p[i+1]!==131||p[i+2]!==152)return false;n++}return n>50}")
    page.screenshot(path=str(out/'v798-hero-silhouettes.png'))
    codex.locator('.codex-tab').nth(1).click()
    assert codex.locator('.codex-filter .codex-icon').count()==3
    assert codex.locator('.codex-tab[data-active=true]').evaluate('e=>getComputedStyle(e).backgroundImage')==selected_tab_bg,'hero/zombie share one selected-tab palette'
    collected_mascots=page.evaluate("()=>ZZCrane.collectionGroups(ZZProgression.garage(),HEROES).find(g=>g.id==='mascot').count")
    for i,n in enumerate([collected_mascots,28,16]):
        codex.locator('.codex-filter').nth(i).click()
        assert codex.locator('.codex-card').count()==n
        if i==0:
            assert codex.locator('.codex-card[data-owned=true]').count()==n
            assert codex.locator('.codex-card canvas[data-locked=true]').count()==0
        else:
            assert codex.locator('.codex-card canvas[data-locked=true]').count()==codex.locator('.codex-card[data-owned=false]').count()
            assert codex.locator('.codex-card canvas[data-locked=true]').count()>0
            assert codex.locator('.codex-card canvas[data-locked=true]').first.evaluate("c=>{let p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<p.length;i+=4)if(p[i+3]>=250){if(p[i]!==117||p[i+1]!==131||p[i+2]!==152)return false;n++}return n>50}")
        assert codex.locator('.codex-card canvas').evaluate_all("cs=>cs.every(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>100))")
        assert codex.evaluate("d=>d.scrollHeight<=d.clientHeight+2&&d.scrollWidth<=d.clientWidth+2")
        page.screenshot(path=str(out/f'v799-zombies-{i}.png'))
    codex.locator('.codex-card').first.click()
    assert codex.locator('.codex-detail canvas').count()==1
    codex.locator('.codex-back').click()
    codex.locator('.codex-x').click()
    assert not codex.is_visible()
    assert page.evaluate("ZZProgression.garage().crane.round")==reset['round']

    assert not errors,errors
    (out/'report.json').write_text(json.dumps(dict(initial=initial,probes=probes,final=final,reset=reset),indent=2))
    print('PASS v776 actual paid reset:',len(regular)-len(heroes),'zombies,',len(heroes),'regular heroes,',len(reset['visible']),'distinct render looks,',len(set(new+won_new)),'new drivers',flush=True)
    print('PASS v761 real cabinet: 51 production masks, bounded silhouette sizes, old chute prize, 9 paired capture probes, actual coin and grab',json.dumps(probes),flush=True)
    # Fullscreen browser windows cannot be resized by Playwright's set_viewport_size.
    # Open a genuine small mobile context rather than changing the active cabinet's viewport.
    ctx.close()
    small=browser.new_context(viewport={'width':320,'height':568},screen={'width':320,'height':568},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block')
    # Seed all 36 genuine acquired mascot IDs only in the separate test save,
    # to prove the acquired-only list supports a long real collection.
    full_save=json.loads(json.dumps(save))
    full_save['garage']['craneCatalogVersion']=1
    full_save['garage']['craneCatalogCounts']={'z_green_zombie':1,**{f'z_mascot_{i:02d}':1 for i in range(1,36)}}
    small.add_init_script(f"""if(location.pathname==='/'&&!sessionStorage.getItem('v761-seeded')){{localStorage.setItem('zz-growth-v1',JSON.stringify({json.dumps(full_save)}));sessionStorage.setItem('v761-seeded','1');}}""")
    page=small.new_page()
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.goto(url+'/?lang=en',wait_until='domcontentloaded',timeout=120000)
    page.locator('#boot-start').tap(timeout=120000)
    page.wait_for_selector('html.zz-boot-complete',timeout=120000,state='attached')
    page.locator('#radio-open').click(timeout=90000)
    page.locator('#radio-dialog[open]').wait_for(timeout=120000)
    page.locator('#claw-codex-open').click(timeout=30000)
    codex=page.locator('#claw-codex-dialog[open]')
    codex.wait_for()
    codex.locator('.codex-tab').nth(1).click()
    codex.locator('.codex-filter').first.click()
    assert codex.locator('.codex-card').count()==36
    assert page.evaluate("innerWidth<=320&&innerHeight<=568"),page.evaluate("[innerWidth,innerHeight]")
    assert codex.evaluate("d=>d.scrollHeight<=d.clientHeight+2&&d.scrollWidth<=d.clientWidth+2")
    pane=codex.locator('.codex-content')
    assert pane.evaluate('p=>p.scrollHeight>p.clientHeight+100')
    header_before=codex.locator('.codex-head').bounding_box()
    footer_before=codex.locator('.codex-footer').bounding_box()
    r=pane.bounding_box();cdp=small.new_cdp_session(page)
    x=r['x']+r['width']*.5;y=r['y']+r['height']*.80
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for i in range(1,9):
        cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-i*r['height']*.07}]})
        page.wait_for_timeout(20)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function("document.querySelector('.codex-content').scrollTop>20",timeout=5000)
    assert codex.locator('.codex-head').bounding_box()==header_before
    assert codex.locator('.codex-footer').bounding_box()==footer_before
    page.screenshot(path=str(out/'v800-small-mobile-scroll.png'))
    codex.locator('.codex-card').last.scroll_into_view_if_needed()
    scroll_before=pane.evaluate('p=>p.scrollTop')
    codex.locator('.codex-card').last.click()
    assert codex.locator('.codex-detail canvas').count()==1
    codex.locator('.codex-back').click()
    assert abs(codex.locator('.codex-content').evaluate('p=>p.scrollTop')-scroll_before)<2
    codex.locator('.codex-x').click()
    assert not codex.is_visible()
    assert not errors,errors
    print('PASS real 320x568 small-screen codex, 36 mascots, detail and close',flush=True)
    small.close()
    browser.close()
finally:
 server.shutdown()
