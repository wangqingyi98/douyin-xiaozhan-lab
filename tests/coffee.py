"""Offline Chrome interaction tests. Optionally pass the bundled HTML path."""
from pathlib import Path
from math import sin, cos, tau
import sys
from playwright.sync_api import sync_playwright


def brew(page):
    mouse, clock, js = page.mouse, page.clock, page.evaluate
    box = page.locator('#prep').bounding_box()

    def move(x, y):
        mouse.move(box['x'] + x * box['width'] / 627,
                   box['y'] + y * box['height'] / 627)

    def advance(index):
        assert js('complete'), js('[station,charge,pressure,volume,foam,temp]')
        page.locator('#pour').tap()
        assert js('station') == index

    move(521, 284)
    mouse.down()
    for i in range(1, 33):
        angle = tau * i / 12
        move(307 + 214*cos(angle), 284 + 214*sin(angle))
    clock.run_for(80)
    mouse.up()
    assert js('charge===18')
    advance(1)
    move(310, 230)
    mouse.down()
    clock.run_for(1780)
    mouse.up()
    assert js('pressure>=12 && pressure<=18')
    advance(2)
    page.locator('#prep').tap()
    clock.run_for(4720)
    assert js('active')
    page.locator('#prep').tap()
    stopped = js('volume')
    clock.run_for(540)
    assert stopped < js('volume') < 40
    advance(3)
    move(275, 195)
    mouse.down()
    clock.run_for(1940)
    assert js('foam>.85')
    move(275, 346)
    clock.run_for(4230)
    mouse.up()
    assert js('temp>56 && temp<68')
    advance(4)


def manual(page):
    mouse, clock, js = page.mouse, page.clock, page.evaluate
    rect = page.locator('#cup').bounding_box()
    x, y = rect['x'] + rect['width']*.48, rect['y'] + rect['height']*.59
    height = page.locator('#height')
    height.focus()
    page.keyboard.press('End')
    assert js('manualHeight>=7')
    mouse.move(x, y)
    mouse.down()
    clock.run_for(540)
    mixed = js('color.filter(v=>v>.83).length')
    height.focus()
    page.keyboard.press('Home')
    assert js('manualHeight<2')
    clock.run_for(450)
    assert js('color.filter(v=>v>.83).length') > mixed
    # Input bursts should not run the simulation before the next frame.
    before = js('amount')
    mouse.move(x+45, y+20, steps=5)
    assert js('amount') == before
    clock.run_for(20)
    fast = js('pourSpeed')
    clock.run_for(210)
    assert fast > js('pourSpeed')
    mouse.up()
    assert js('pointer===null && color.every(Number.isFinite)')
    page.locator('#pour').tap()
    assert js('done')
    page.clock.resume()
    page.wait_for_function("document.querySelector('#save').href.startsWith('blob:')",
                           timeout=12000, polling=50)
    with page.expect_download(timeout=4000) as handle:
        page.locator('#save').click(force=True)
    with handle.value.path().open('rb') as stream:
        assert stream.read(8) == b'\x89PNG\r\n\x1a\n'
    page.locator('#pour').tap()
    assert js('station===0 && !active && charge===0')


def guided(page, pattern):
    page.locator('#steps button').last.tap()
    page.locator('#patterns').tap()
    page.locator('nav button').nth(pattern).tap()
    page.locator('#pour').tap()
    page.clock.run_for(240)
    page.locator('#cup').tap()
    paused = page.evaluate('step')
    page.clock.run_for(200)
    assert paused > 0 and page.evaluate('step') == paused
    page.locator('#cup').tap()
    page.evaluate('while(running)tick();shade();paint()')
    assert page.evaluate('done && !running && color.some(v=>v>.90)')
    page.locator('#reset').tap()
    assert page.evaluate('step===0 && !done && !running')


if __name__ == '__main__':
    path = Path(sys.argv[1] if len(sys.argv)>1 else 'games/cappuccino/index.html')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for index, (w,h) in enumerate([(390,844),(320,568),(1280,720),(430,932)]):
            page = browser.new_page(viewport=dict(width=w,height=h), offline=True, has_touch=True)
            errors = []
            page.on('pageerror', lambda e: (errors.append(str(e)), print(e, flush=True)))
            page.clock.install()
            page.goto(path.resolve().as_uri())
            page.wait_for_function('ready', timeout=5000)
            page.clock.pause_at(page.evaluate('new Date(Date.now()+350).toISOString()'))
            assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+1')
            page.locator('#audio').tap()
            if not index:
                brew(page)
                manual(page)
            else:
                guided(page, index-1)
            assert not errors, errors
            print(w,h,'OK',flush=True)
            page.close()
        browser.close()
