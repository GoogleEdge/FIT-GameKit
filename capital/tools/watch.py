"""Exercise the actual unsigned package using local hmlwsim and JSZip. No external scripts."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sim,lib=map(Path,sys.argv[1:3])
def test(browser,width,height):
    p=browser.new_page()
    errors=[]
    p.on('console',lambda m: print(m.text[:240]) if m.type=='error' else None)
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
    def snap(tag):
        w.screenshot(path=f'out/{width}-{tag}.png')
        assert not errors,errors
    p.wait_for_timeout(1300)
    print(w.evaluate('(el)=>el.shadowRoot.textContent.slice(-330)'))
    snap('boot')
    expect('新建')
    def tap(label):
        w.get_by_text(label,exact=True).first.click(timeout=4000)
        p.wait_for_timeout(250)
    snap('slots')
    tap('世界 01')
    tap('开始游戏')
    expect('金融市场')
    snap('home')
    top=w.get_by_text('Capital',exact=True).first.bounding_box()
    bottom=w.get_by_text('时间',exact=True).first.bounding_box()
    area=w.bounding_box()
    assert int(area['width'])==width and int(area['height'])==height
    print('edge check',area,top,bottom)
    assert top['y']-area['y']<height*.06
    assert .9*height<bottom['y']+bottom['height']-area['y']<=height+1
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
    tap('主页')
    tap('下一页')
    tap('存档管理')
    tap('保存并退出')
    expect('世界 01')
    tap('世界 01')
    expect('金融市场')
    tap('我的组合')
    tap('持仓明细')
    expect('EQ10-')
    snap('restored')
    tap('主页')
    tap('金融市场')
    w.get_by_text('EQ10-',exact=False).last.click(timeout=4000)
    tap('价格与量')
    for _ in range(12):tap('推进')
    snap('chart')
    tap('折线')
    expect('K 线')
    snap('candles')
    p.close()
    print('PASS hmlwsim',width,height)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--no-sandbox'])
    for shape in [(336,396),(408,480)]:test(browser,*shape)
