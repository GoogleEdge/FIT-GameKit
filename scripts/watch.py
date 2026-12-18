"""Exercise the actual unsigned package using local hmlwsim and JSZip. No external scripts."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sim,lib=map(Path,sys.argv[1:3])
def test(browser,width,height):
    p=browser.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('https://**/*',lambda r:r.fulfill(path=str(lib)) if 'jszip' in r.request.url else r.fulfill(body='',content_type='application/javascript'))
    p.goto((sim/'index.html').absolute().as_uri())
    p.locator('[data-preset=fit3]').click()
    for name,n in [('width',width),('height',height)]:
        el=p.locator('#'+name+'-input')
        el.fill(str(n))
        el.dispatch_event('change')
        p.wait_for_timeout(100)
    p.locator('#file-input').set_input_files('dist/PocketCity-unsigned.app')
    w=p.locator('#watch-content')
    def expect(value):
        p.wait_for_function("s=>document.querySelector('#watch-content').shadowRoot.textContent.includes(s)",arg=value,timeout=8000)
    def click(x,y):
        r=w.bounding_box()
        p.mouse.click(r['x']+x+(width-336)/2,r['y']+y+(height-396)/2)
        p.wait_for_timeout(170)
    def row(i):click(110,75+i*60)
    def nextpage():click(280,374)
    def snap(tag):
        w.screenshot(path=f'out/{width}-{tag}.png')
        assert not errors,errors
    expect('新城市')
    assert int(w.bounding_box()['width'])==width
    row(0)
    if width==408:
        row(1);row(1);expect('挑战')
        row(0);expect('84人')
        click(285,22);expect('D1');expect('92人');snap('growth')
        nextpage();row(1);expect('财政');snap('finance')
        click(163,374);nextpage();row(0);expect('城市统计')
    else:
        row(0);expect('9500')
        click(57,374);row(0);row(0);click(18,193);click(310,193)
        expect('花费 96');snap('preview')
        click(57,374);expect('9404')
        nextpage();nextpage();row(2);row(4);expect('晴川')
        row(0);expect('9404');snap('restored')
        nextpage();row(4);expect('街区');snap('mini')
        click(176,179);click(159,378)
        snap('zoom')
        r=w.bounding_box()
        p.mouse.move(r['x']+285,r['y']+170)
        p.mouse.down();p.mouse.move(r['x']+35,r['y']+170,steps=8);p.mouse.up()
        p.wait_for_timeout(300);snap('drag')
        assert Path('out/336-drag.png').read_bytes()!=Path('out/336-zoom.png').read_bytes()
    p.close()
    print('PASS hmlwsim',width,height)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--no-sandbox'])
    for shape in [(336,396),(408,480)]:test(browser,*shape)
