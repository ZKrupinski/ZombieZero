"""Exercise the live unlock popup on the game page in all supported languages."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE=os.getenv('ZZ_TEST_URL','http://127.0.0.1:4187')
OUT=Path(os.getenv('ZZ_TEST_OUTPUT','/tmp/zz-unlock-popup'))
OUT.mkdir(parents=True,exist_ok=True)
modes={'mini':'SWARM','fortress':'DEFENSE','endless':'ENDLESS','soccer':'SOCCER'}
copy={
 'ko':('새 모드 해금!','메인 메뉴에서 플레이할 수 있어요.'),
 'en':('NEW MODE UNLOCKED','Available from the main menu.'),
 'ja':('新モード解放','メインメニューからプレイできます。'),
}
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-dev-shm-usage','--no-sandbox'])
    for lang,(tag,info) in copy.items():
        context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2.625,is_mobile=True,has_touch=True,service_workers='block',locale=lang)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(BASE+'/?lang='+lang,wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function("!document.documentElement.classList.contains('zz-launching')",timeout=60000)
        page.locator('#boot-start').click(timeout=90000)
        page.wait_for_function("document.getElementById('boot-screen')?.hidden&&window.ZZScreenFX?.phase()==='idle'",timeout=90000)
        # Run the actual popup path, using the same post-clear callback as the game.
        for id,label in modes.items():
            assert page.evaluate('id=>showStageModeUnlock(id)',id)
            page.wait_for_function("""()=>{const d=document.querySelector('#mode-unlock-dialog');return d?.open&&!d.dataset.atomicPending&&d.querySelector('img')?.naturalWidth>0}""",timeout=15000)
            d=page.locator('#mode-unlock-dialog')
            assert d.locator('.mode-unlock-tag').inner_text()==tag
            assert d.locator('h2').inner_text()==label
            assert d.locator('.mode-unlock-info').inner_text()==info
            assert d.locator('button').inner_text()=='OK'
            assert d.locator('img').get_attribute('src').endswith(label.lower()+'.webp')
            geometry=d.evaluate("""d=>{
              const title=d.querySelector('h2'),tag=d.querySelector('.mode-unlock-tag'),button=d.querySelector('button'),art=d.querySelector('img');
              const css=getComputedStyle(title),tagCSS=getComputedStyle(tag),bCSS=getComputedStyle(button),r=document.createRange();
              r.selectNodeContents(title);const text=r.getBoundingClientRect(),titleBox=title.getBoundingClientRect(),box=d.getBoundingClientRect();
              return {family:css.fontFamily,weight:css.fontWeight,spacing:parseFloat(css.letterSpacing),size:parseFloat(css.fontSize),synthesis:css.fontSynthesis,
                tagFamily:tagCSS.fontFamily,buttonSynthesis:bCSS.fontSynthesis,buttonWeight:bCSS.fontWeight,
                fits:text.left>=titleBox.left-.5&&text.right<=titleBox.right+.5,
                centered:Math.abs((text.left+text.right-titleBox.left-titleBox.right)/2)<1.5,
                scroll:d.scrollHeight>d.clientHeight+1,
                art:art.naturalWidth,buttonVisible:button.getBoundingClientRect().bottom<=box.bottom,
                fontLoaded:document.fonts.check('400 24px "Press Start 2P"')};
            }""")
            assert geometry['family'].startswith('"Press Start 2P"'),geometry
            assert geometry['weight']=='400' and geometry['synthesis']=='none' and geometry['fontLoaded'],geometry
            assert geometry['spacing']>=geometry['size']*.075 and geometry['centered'] and geometry['fits'],geometry
            assert 'Press Start 2P' not in geometry['tagFamily'] and geometry['buttonSynthesis']=='none' and geometry['buttonWeight']=='400',geometry
            assert not geometry['scroll'] and geometry['buttonVisible'],geometry
            d.screenshot(path=str(OUT/f'{lang}-{id}.png'))
            d.locator('button').click()
            page.wait_for_function("!document.getElementById('mode-unlock-dialog')")
            print('PASS',lang,id,geometry,flush=True)
        assert not errors,errors
        context.close()
    browser.close()
