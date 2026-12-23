"""Run from repository root with Playwright and Chrome installed."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def exercise(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            offline=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(Path("games/water-cup/index.html").resolve().as_uri())
    page.clock.pause_at(page.evaluate("new Date(Date.now()+500).toISOString()"))
    assert page.evaluate("document.documentElement.scrollHeight <= innerHeight")
    page.locator("#sound").tap()
    assert page.evaluate("playing && enabled")
    page.locator("#stage").tap()
    assert page.evaluate("!playing && gap>0")
    page.locator("#action").tap()
    assert page.evaluate("turn===1")
    page.clock.fast_forward(400)
    page.keyboard.press("Space")
    assert page.evaluate("turn===2 && playing")
    for i in range(8):
        assert page.evaluate("""() => {
          const levels=Array.from({length:101},(_,i)=>height(i/100));
          return levels[0]===0 && levels[100]===1 &&
                 levels.slice(1).every((v,i)=>v>levels[i]);
        }""")
        page.evaluate("elapsed=duration-10;last=performance.now()")
        page.locator("#action").click(force=True)
        assert page.evaluate("!playing && gap<=1.6 && elapsed<duration")
        page.clock.fast_forward(500)
        page.keyboard.press("Space")
    page.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true})")
    page.clock.fast_forward(9000)
    page.evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
    page.clock.fast_forward(100)
    assert page.evaluate("playing && elapsed<500")
    page.clock.fast_forward(6000)
    assert "溢出" in page.locator("h1").inner_text()
    page.select_option("#chooser",label="魔法药瓶")
    assert page.evaluate("playing && shape===4 && height(0.9)<0.85")
    score = page.evaluate("best")
    page.reload()
    assert page.evaluate("best") == score
    assert not errors, errors
    page.close()
    print(width, height, "OK")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome")
        for size in [(320, 568), (390, 844), (430, 932), (1280, 720)]:
            exercise(chrome, *size)
        chrome.close()
