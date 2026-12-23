"""Smoke-test guided pouring, pausing, manual drawing and the offline build."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys


def run(browser, size, path, pattern):
    w,h = size
    page=browser.new_page(viewport=dict(width=w,height=h),offline=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install()
    page.goto(path.resolve().as_uri())
    page.wait_for_function('ready',timeout=5000)
    page.clock.pause_at(page.evaluate('new Date(Date.now()+350).toISOString()'))
    assert page.evaluate('document.documentElement.scrollHeight<=innerHeight+1')
    page.locator('#audio').tap()
    page.locator('nav button').nth(pattern).tap()
    page.locator('#pour').tap()
    page.clock.fast_forward(100)
    assert page.evaluate('running && step>0 && enabled')
    page.locator('#pour').tap()
    paused=page.evaluate('step')
    page.clock.fast_forward(220)
    assert page.evaluate('step')==paused
    page.locator('#cup').tap()
    page.evaluate('while(running)tick();shade();paint()')
    if pattern==3:
        assert page.evaluate('step===mixSteps && !done')
        rect=page.locator('#cup').bounding_box()
        x,y=rect['x']+rect['width']*.48,rect['y']+rect['height']*.59
        page.mouse.move(x,y)
        page.mouse.down()
        page.clock.fast_forward(180)
        page.mouse.move(x+36,y+24,steps=4)
        page.mouse.up()
        assert page.evaluate('amount>2 && pointer===null')
        page.locator('#thin').tap()
        assert page.evaluate('thin')
        page.touchscreen.tap(x,y)
        page.locator('#pour').tap()
    assert page.evaluate('done && !running && color.every(Number.isFinite)')
    assert page.evaluate('color.some(f=>f>.91) && color.some(f=>f<.3)')
    assert page.locator('#pour').inner_text()=='再来一杯'
    page.locator('#pour').tap()
    assert page.evaluate('!done && step===0 && pointer===null')
    assert not errors, errors
    print(size,pattern,'OK')
    page.close()


if __name__=='__main__':
    target=Path(sys.argv[1] if len(sys.argv)>1 else 'games/cappuccino/index.html')
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome')
        for num,size in enumerate([(320,568),(390,844),(1280,720),(430,932)]):
            run(b,size,target,num)
        b.close()
