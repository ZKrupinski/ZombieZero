"""Playwright smoke test against a locally served, asset-built Zombie Zero."""
import argparse
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright


def check(browser, args):
    page = browser.new_page(viewport={"width": args.width, "height": args.height},
                            locale=args.lang, has_touch=args.touch)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(45000)

    def click(selector):
        element = page.locator(selector)
        element.tap() if args.touch else element.click()

    def capture(name):
        if args.capture:
            page.screenshot(path=args.capture / (name + ".png"))

    def comic():
        page.wait_for_function("mode==='stageComic' && performance.now()>campaignComicSession.readyAt")
        click('[role=dialog][aria-modal=true]:visible')
        page.wait_for_function("mode==='playing'")

    page.goto(f"http://127.0.0.1:{args.port}/?lang={args.lang}", wait_until="domcontentloaded")
    if not args.touch:
        with page.expect_popup() as popup:
            click("#boot-start")
        page = popup.value
        page.on("pageerror", lambda error: errors.append(str(error)))
    else:
        click("#boot-start")
    page.wait_for_selector("html.zz-boot-complete")
    capture("lobby")
    click("#garage-open")
    page.wait_for_selector("#garage-dialog[open]")
    click('[data-part="heavy"]')
    assert page.locator('[data-action="craft"]').is_disabled()
    capture("garage-locked")
    click("#garage-close")
    click("#career-open")
    click('nav [data-i="1"]')
    capture("collection")
    collection = page.locator("#career-dialog section").inner_text()
    assert "Campaign 10" not in collection and "캠페인 10 클리어" not in collection and "ステージ10クリア" not in collection
    click('[data-act=close]')
    click("#start")
    comic()
    # Simulate the combat outcome, retaining the real clear, transition and loss handlers.
    page.evaluate("score=12345; foes=[]; beginClear()")
    comic()
    page.evaluate("end(zzGameText('Zombies breached the defense line.'))")
    capture("result")
    click("#result-options")
    click("#garage-open")
    page.wait_for_selector("#garage-dialog[open]")
    click('[data-part="grip"]')
    click('[data-action="equip"]')
    click('[data-part="cushion"]')
    assert page.locator('[data-part="grip"][data-equipped="true"]').count() == 1
    capture("garage")
    click("#garage-close")
    click("#result-options")
    click("#career-report")
    assert page.locator(".career-xp").is_visible()
    capture("goals")
    click('[data-id=campaign1]')
    assert page.evaluate("ZZProgression.chips() === 15")
    click('nav [data-i="2"]')
    assert page.evaluate("ZZProgression.records('campaign')[0].clears === 1")
    capture("records")
    click('[data-scope="month"]')
    assert page.locator(".career-rank").count() == 1
    target = page.evaluate("ZZProgression.records('campaign')[0].score") + 1
    assert f"{target:,}" in page.locator(".career-target").inner_text()
    capture("season")
    click(".stamp-card")
    assert page.locator(".arc-stamp").count() == 1
    capture("stamps")
    click('nav [data-i="2"]')
    click('[data-act=copy]')
    page.wait_for_selector('#career-dialog [role=status]:not(:empty)')
    click('[data-act=upgrade-open]')
    page.wait_for_selector("#upgrade-dialog[open]")
    assert page.locator(".zz-upgrade-card").count() == 22
    assert page.evaluate("""()=>{const box=document.querySelector('#upgrade-list').getBoundingClientRect();
        return [...document.querySelectorAll('.zz-upgrade-card')].every(el=>{
            const r=el.getBoundingClientRect(),copy=el.querySelector('b');
            return r.y>=box.y && r.bottom<=box.bottom && copy.scrollWidth<=copy.clientWidth+1;
        })}""")
    capture("upgrade")
    click("#upgrade-detail-buy")
    assert page.locator("#upgrade-detail-buy").is_disabled()
    click("#upgrade-close")
    click("#career-report")
    click('[data-id=upgrade1]')
    assert page.evaluate("ZZProgression.garage().tickets === 13 && ZZProgression.chips() === 0")
    click('[data-act=radio-open]')
    page.wait_for_selector(".arc-recruit")
    capture("claw")
    click("#claw-coin-slot")
    page.wait_for_function("ZZProgression.garage().craneCredits === 1")
    click("#claw-drop")
    page.wait_for_function("ZZProgression.garage().crane.attempts === 1 && !ZZProgression.garage().craneReserved")
    click("#radio-close")
    click("#career-report")
    click('nav [data-i="3"]')
    assert page.evaluate("ZZProgression.missions()[1].ready")
    capture("missions")
    chips = page.evaluate("ZZProgression.chips()")
    click('button[data-id$="-grab"]')
    assert page.evaluate("ZZProgression.chips()") == chips + 5
    click('[data-act=close]')
    # Use a disposable game profile, restore progression before reload.
    page.evaluate("""() => {const d=ZZProgression.garage();window.__qaBest={...d.best};Object.assign(d.best,{campaign:3,mini:3,fortress:3,endless:2});}""")
    click("#career-report")
    click('nav [data-i="0"]')
    assert "ENDLESS 2 / 3" in page.locator("#career-dialog section h3").first.inner_text()
    assert "SOCCER" in page.locator("#career-dialog section h3").first.inner_text()
    click('[data-act=close]')
    page.evaluate("ZZProgression.garage().best.endless=3")
    click("#career-report")
    click('nav [data-i="0"]')
    assert "SOCCER" not in page.locator("#career-dialog section h3").first.inner_text()
    click('[data-act=close]')
    page.evaluate("ZZProgression.garage().best=window.__qaBest")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("!!window.ZZCareer")
    assert page.evaluate("""ZZProgression.garage().tickets===12 &&
        ZZProgression.garage().loads[0][0]==='grip' &&
        ZZProgression.missions()[1].done &&
        ZZProgression.garage().season.rows.campaign.length===1 &&
        ZZProgression.records('campaign').length===1 &&
        !ZZProgression.claimGoal('campaign1') && !ZZProgression.claimGoal('upgrade1')""")
    assert not errors, errors
    print("PASS", args.lang, args.width, args.height, "touch" if args.touch else "mouse")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--width", type=int, default=390)
    parser.add_argument("--height", type=int, default=844)
    parser.add_argument("--lang", choices=["ko", "ja", "en"], default="ko")
    parser.add_argument("--touch", action="store_true")
    parser.add_argument("--capture", type=Path)
    options = parser.parse_args()
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(executable_path=which("chromium"))
        check(chromium, options)
        chromium.close()
