"""Offline Playwright tests for built-in stencils, local image preview and crop."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys


def dust_and_finish(page):
    page.evaluate("""() => {
      for(let y=-120;y<=120;y+=60)dust({x:-140,y},{x:140,y});
    }""")
    page.wait_for_function('amount===1', timeout=1600)
    page.locator('#pour').click()
    assert page.evaluate("done && kind==='stencil'")


def run(page):
    page.wait_for_function('ready')
    page.locator('#steps button').last.click()
    count=page.locator('#gallery button').count()
    assert count>=12
    for i in range(count):
        page.locator('#patterns').click()
        page.locator('#gallery button').nth(i).click()
        assert page.evaluate('marks>10000')
        dust_and_finish(page)
    original=page.evaluate('stencil.canvas.toDataURL()')
    image=Path('games/cappuccino/bar.png').resolve()
    for confirm in (False,True):
        page.locator('#patterns').click()
        page.locator('#file').set_input_files(image)
        page.wait_for_selector('#edit')
        page.locator('#edge').check()
        page.locator('#negative').check()
        page.locator('#zoom').fill('1.8')
        page.locator('#contrast').fill('174')
        box=page.locator('#crop').bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+30,y-10)
        page.mouse.up()
        assert page.evaluate('origin.x>5 && origin.y<0')
        if confirm:
            page.locator('#apply').click()
            assert page.evaluate('stencil.canvas.toDataURL()')!=original
            dust_and_finish(page)
        else:
            page.locator('#close').click()
            assert page.evaluate('stencil.canvas.toDataURL()')==original
    print(f'{count} stencils, image extraction, cancellation, crop and serving OK')


if __name__=='__main__':
    path=Path(sys.argv[1] if len(sys.argv)>1 else 'games/cappuccino/index.html')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        page=browser.new_page(viewport={'width':390,'height':844},offline=True)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(3200)
        page.goto(path.resolve().as_uri())
        run(page)
        assert not errors,errors
        browser.close()
