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
    p.locator('#file-input').set_input_files('dist/Capital-unsigned.app')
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
    expect('新建')
    def tap(label):
        w.get_by_text(label,exact=True).first.click(timeout=4000)
        p.wait_for_timeout(250)
    snap('slots')
    tap('世界 01')
    tap('开始游戏')
    expect('金融市场')
    snap('home')
    tap('金融市场')
    expect('市场分类')
    snap('market')
    w.get_by_text('EQ10-',exact=False).last.click(timeout=4000)
    tap('委托交易')
    tap('预览订单')
    snap('preview')
    tap('确认委托')
    expect('成交')
    tap('我的组合')
    tap('持仓明细')
    expect('EQ10-')
    snap('position')
    p.close()
    print('PASS hmlwsim',width,height)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--no-sandbox'])
    for shape in [(336,396),(408,480)]:test(browser,*shape)
