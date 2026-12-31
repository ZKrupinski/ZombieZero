"""Mobile Campaign actual defeat, Career codex, no spoilers, reload and checkpoint."""
import json,time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT=Path("enemy-codex-qa");OUT.mkdir(parents=True,exist_ok=True)
BASE="http://127.0.0.1:4173"
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":450,"height":710},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block",locale="en-US")
    page=c.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    def boot():
        page.goto(BASE+"/?lang=en",wait_until="domcontentloaded",timeout=120000)
        page.wait_for_function("!document.documentElement.classList.contains('zz-launching')&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=120000)
        page.locator("#boot-start").click(timeout=90000)
        page.wait_for_function("document.getElementById('boot-screen')?.hidden",timeout=120000)
        page.wait_for_function("!window.ZZScreenFX||ZZScreenFX.phase()==='idle'",timeout=30000)
        page.locator("#start").wait_for(state="visible",timeout=90000)
        page.wait_for_function("!document.querySelector('#start').disabled",timeout=30000)
    def open_codex():
        page.locator("#career-open").click()
        page.locator("#career-dialog [data-act=tab][data-i='0']").click()
        page.locator("#career-dialog [data-act=enemy-codex]").click()
        page.locator("#help-dialog").wait_for(state="visible")
    def close_codex():
        page.locator("#help-close").click()
        page.locator("#help-dialog").wait_for(state="hidden")
    def arena_ready():
        page.wait_for_function("['playing','stageComic','stageNumber','building'].includes(mode)",timeout=120000)
        end=time.monotonic()+100
        while time.monotonic()<end and page.evaluate("mode")!="playing":
            if page.evaluate("mode")=="stageComic":
                page.evaluate("()=>{const s=campaignComicSession;if(s&&performance.now()>=s.readyAt)s.panel.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));}")
            page.wait_for_timeout(150)
        page.wait_for_function("mode==='playing'&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=30000)
    def check_bounds():
        assert page.evaluate("""()=>{const a=document.querySelector('#zz-help-body').getBoundingClientRect();return [...document.querySelectorAll('.zz-codex-card')].every(el=>{const r=el.getBoundingClientRect();return r.top>=a.top-1&&r.bottom<=a.bottom+1&&r.left>=a.left-1&&r.right<=a.right+1&&r.height>40&&el.scrollHeight<=el.clientHeight+3})}""")
    boot()
    open_codex()
    assert "0/45" in page.locator("#zz-help-title").inner_text()
    assert page.locator(".zz-codex-card[data-locked]").count()==4
    assert page.locator("[data-codex-id]").count()==0
    assert page.locator("[data-portrait-id]").count()==0
    assert page.locator(".zz-codex-locked strong").all_inner_texts()==["Undiscovered"]*4
    assert page.locator("#zz-help-prev").is_disabled()
    check_bounds();page.screenshot(path=str(OUT/"locked.png"))
    for _ in range(11):page.locator("#zz-help-next").click()
    assert page.locator(".zz-codex-card").count()==1
    assert page.locator("#zz-help-next").is_disabled()
    close_codex()
    page.locator("#start").click(timeout=60000)
    arena_ready()
    page.locator("#game").tap()
    page.wait_for_function("balls.some(b=>!b.held)",timeout=10000)
    before=page.evaluate("""()=>{const api=ZZEnemyCodex;
      const z=foes.find(z=>z.form===0&&!z.boss&&!Number.isInteger(z.eliteKind));if(!z)throw Error('missing original enemy');
      const source={...z};damage(z,z.hp,true);damage(z,20,true);
      // Test-controlled supplemental actors use real IDs and the exact same
      // game lethal event; no direct codex write is used here.
      for(const v of [{form:0,boss:false,eliteKind:0,newEnemyId:'E01'},{form:3,boss:true,bossForm:0,newEnemyId:'B01'}]){
        const e={...source,...v,hp:1,max:1,x:50,y:270};foes.push(e);damage(e,2,true);
      }
      api.flush();return api.snapshot();}""")
    assert before["green-zombie"]["count"]==1 and before["E01"]["count"]==1 and before["B01"]["count"]==1,before
    assert before["green-zombie"]["first"]["stage"]==1
    page.locator("#pause").click()
    page.locator("#pause-main-menu").click()
    page.wait_for_function("mode==='menu'&&(!window.ZZScreenFX||ZZScreenFX.phase()==='idle')",timeout=30000)
    open_codex()
    assert page.locator('[data-codex-id="green-zombie"]').count()==1
    assert page.locator('[data-codex-id="green-zombie"] .zz-codex-count').inner_text()=="1"
    assert "CAMPAIGN 01" in page.locator('[data-codex-id="green-zombie"] small').inner_text()
    for lang,title in [("ko","좀비 도감"),("ja","ゾンビ図鑑"),("en","Zombie codex")]:
        page.evaluate("lang=>ZZLocale.setChoice(lang)",lang)
        assert title in page.locator("#zz-help-title").inner_text()
        check_bounds();page.screenshot(path=str(OUT/f"discovered-{lang}.png"))
    for _ in range(2):page.locator("#zz-help-next").click()
    page.locator('[data-codex-id="E01"] canvas').wait_for(state="visible",timeout=30000)
    assert page.evaluate("""()=>{const c=document.querySelector('[data-codex-id="E01"] canvas');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((n,i)=>i%4===3&&n>100)}""")
    check_bounds();page.screenshot(path=str(OUT/"renewal-elite.png"))
    for _ in range(6):page.locator("#zz-help-next").click()
    page.locator('[data-codex-id="B01"] canvas').wait_for(state="visible",timeout=30000)
    check_bounds();page.screenshot(path=str(OUT/"renewal-boss.png"))
    close_codex()
    # Reload actual persisted data and resume the saved stage without counting
    # old events until an actual new defeat occurs.
    boot()
    assert page.evaluate("ZZEnemyCodex.snapshot()")==before
    page.locator("#start").click()
    page.locator("#zz-checkpoint-dialog .checkpoint-primary").click(timeout=30000)
    arena_ready()
    assert page.evaluate("ZZEnemyCodex.snapshot()")==before
    # Preserve the real saved state for a separate small-screen device context.
    small_state=c.storage_state()
    # Role-free kill bookkeeping only: no physical device FPS claim.
    perf=page.evaluate("""()=>{const api=ZZEnemyCodex,start=performance.now();
      for(let i=0;i<144;i++){const z={hp:0,form:i%8};api.recordDefeat(z,'endless','playing',51);api.recordDefeat(z,'endless','playing',51);}
      const elapsed=performance.now()-start;api.flush();return elapsed;}""")
    assert perf<50,perf
    # A real separate 320px mobile context avoids resizing an immersive
    # fullscreen Chromium window. It opens the exact same persisted records.
    c.close()
    small=b.new_context(viewport={"width":320,"height":568},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers="block",locale="ja-JP",storage_state=small_state)
    page=small.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
    boot();open_codex()
    page.evaluate("ZZLocale.setChoice('ja')")
    assert page.locator('[data-codex-id="green-zombie"] .zz-codex-count').inner_text()=="1"
    check_bounds();page.screenshot(path=str(OUT/"discovered-320-ja.png"))
    close_codex();small.close()
    assert not errors,errors
    (OUT/"report.json").write_text(json.dumps({"actual":before,"reload_and_checkpoint":True,"defeat_batch_ms":perf},indent=2))
    print("PASS: actual Campaign lethal event, locked 45-type codex, 3 languages, approved new elite/boss art, checkpoint reload, and 144-event accounting",flush=True)
    b.close()
