"""Offline Chrome regression test. Run from repository root with Python Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def test_rug(browser, size, path):
    width, height = size
    page = browser.new_page(viewport=dict(width=width, height=height),
                            offline=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.clock.install()
    page.goto(path.resolve().as_uri())
    page.wait_for_function('loaded')
    page.clock.pause_at(page.evaluate('new Date(Date.now()+400).toISOString()'))
    page.clock.fast_forward(60)
    assert page.evaluate('document.documentElement.scrollHeight<=innerHeight')
    area = page.locator('canvas').bounding_box()
    def pos(x, y):
        return (area['x'] + x * area['width']/480, area['y'] + y * area['height']/838)
    page.locator('#sound').tap()
    assert page.evaluate('enabled')
    page.touchscreen.tap(*pos(160,225))
    page.clock.fast_forward(820)
    assert page.evaluate('cleaned>amount*.08 && cleaned<amount*.2')
    page.locator('#sound').tap()
    page.locator('#change').tap()
    assert page.evaluate('rug===1 && cleaned===0 && !enabled')
    if width==390:
        for i in range(5):
            page.locator('nav button').nth(i).tap()
            page.touchscreen.tap(*pos(85+i*75,265))
            assert page.evaluate('selection===-1 && recipe.size')==i+1
        assert page.evaluate('dose.some(v=>v!==0) && cleaned===0')
        page.mouse.move(*pos(45,265))
        page.mouse.down()
        page.mouse.move(*pos(433,265),steps=12)
        page.mouse.up()
        assert page.evaluate("dose.filter(v=>v!==0).length<85")
    for n in range(3):
        assert page.evaluate('phase') == n
        page.mouse.move(*pos(40,155))
        page.mouse.down()
        for j in range(12):
            y = min(640,155+45*j)
            page.mouse.move(*pos(40 if j%2 else 440,y))
            page.mouse.move(*pos(40 if j%2 else 440,min(640,y+45)))
            page.clock.fast_forward(32)
        page.mouse.up()
        page.clock.fast_forward(500)
        assert page.evaluate('phase') == n+1
    assert page.locator('#percent').inner_text()=='100%'
    page.locator('#finish').tap()
    assert page.evaluate('phase===0 && !rug && cleaned===0')
    page.locator('section button').first.tap()
    page.clock.fast_forward(840)
    assert page.evaluate('cleaned>0')
    page.locator('canvas').focus()
    page.keyboard.press('Space')
    assert page.evaluate('!!sweep')
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    assert page.evaluate('!hand && !sweep')
    if width==390:
        for _ in range(50):
            if page.evaluate('phase===3'):
                break
            page.keyboard.press('Space')
            page.clock.fast_forward(800)
            page.clock.fast_forward(420)
        assert page.evaluate('phase===3'), 'Automatic row selection stalled'
    assert not errors, errors
    page.close()
    print(size, 'OK')


if __name__ == '__main__':
    import sys
    target = Path(sys.argv[1] if len(sys.argv)>1 else 'games/carpet-wash/index.html')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for viewport in [(320,568),(390,844),(430,932),(1280,720)]:
            test_rug(browser, viewport, target)
        browser.close()
