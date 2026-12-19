"""Exercise the actual unsigned package using local hmlwsim and JSZip. No external scripts."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sim,lib=map(Path,sys.argv[1:3])
def test(browser,width,height):
    p=browser.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:print(m.text[:200],flush=True) if m.type=='error' else None)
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
        p.mouse.click(r['x']+x*width/336,r['y']+y*height/396)
        p.wait_for_timeout(170)
    def row(i):click(110,75+i*60)
    def nextpage():click(280,374)
    def snap(tag):
        w.screenshot(path=f'out/{width}-{tag}.png')
        assert not errors,errors
    p.wait_for_timeout(1000)
    def go(x,y,t):
        click(x,y)
        snap(t)
        print(t,flush=True)
    snap('home')
    click(157,350);expect('当前画质');click(152,281);expect('当前画质 · 高清');snap('quality');click(142,194);expect('当前画质 · 均衡');click(36,34)
    go(245,160,'new')
    expect('开始建设')
    nextpage();expect('随机种子');snap('seed')
    click(85,90);expect('退格');snap('keypad')
    click(51,111);click(160,111);expect('12');click(36,36);expect('随机种子')
    click(37,197);expect('2500')
    for _ in range(4):click(245,197)
    click(40,374);expect('开始建设')
    if width==408:
        click(95,143);click(95,143);expect('挑战')
        go(115,95,'challenge');expect('84人')
        click(270,28);expect('D1 ');expect('92人');snap('growth')
        click(270,28);expect('D1 停');snap('pause');click(270,28);expect('D1 1×');click(55,365);expect('建设中心');click(36,36)
        click(270,364);click(250,140);expect('城市统计');snap('stats')
        p.close()
        print('PASS hmlwsim',width,height)
        return
    go(115,95,'map');expect('9500')
    go(66,364,'build')
    go(51,110,'roads')
    go(77,110,'start')
    go(18,194,'anchor')
    go(310,194,'preview')
    expect('花费 96')
    go(55,363,'confirm');expect('9404')
    click(183,194);expect('道路');snap('selected')
    from PIL import Image
    # The centre of a selected road must still have an asphalt texture.
    with Image.open(f'out/{width}-selected.png') as photo:
        rgb=photo.convert('RGB')
        assert sum(max(rgb.getpixel((x,204)))<160 for x in range(175,203))>16
    go(167,364,'tools')
    go(165,266,'layers');expect('拥堵')
    go(34,36,'back')
    go(270,365,'hall')
    go(77,136,'finance');expect('财政')
    click(34,35);click(170,355);expect('立即保存');snap('manage')
    click(160,359);click(160,275);expect('晴川');snap('cities');click(38,32)
    click(66,160);expect('9404');snap('restored')
    click(165,360);click(265,266);expect('街区');snap('mini')
    click(166,174);click(167,360);click(57,265);snap('zoom')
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
