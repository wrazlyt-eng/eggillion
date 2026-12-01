# Browser flow test (Playwright). Serve the repo on :8765 first: python3 -m http.server 8765
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx=b.new_context(viewport={'width':390,'height':760},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/'); pg.wait_for_timeout(800)
    pg.screenshot(path='/tmp/shots/home.png')
    pg.click('#go'); pg.wait_for_timeout(700)
    # drag egg with mouse to 70%
    hit=pg.locator('#hit').bounding_box(); egg=pg.locator('#egg').bounding_box()
    pg.mouse.move(egg['x']+egg['width']/2, egg['y']+egg['height']/2); pg.mouse.down()
    for k in range(10): pg.mouse.move(egg['x']+egg['width']/2+k*8, egg['y']+egg['height']/2+2)
    pg.screenshot(path='/tmp/shots/drag.png')
    pg.mouse.up(); pg.wait_for_timeout(300)
    print('after drag', pg.eval_on_selector('#tagv','e=>e.textContent'), pg.evaluate('EGG_DEBUG.state.rounds[0].pos'))
    # tap on plank at 25%
    pg.touchscreen.tap(hit['x']+hit['width']*0.25, hit['y']+hit['height']-30); pg.wait_for_timeout(300)
    print('after tap', pg.eval_on_selector('#tagv','e=>e.textContent'), pg.evaluate('EGG_DEBUG.state.rounds[0].pos'))
    # refresh mid-round: timer should continue, same pos
    dl=pg.evaluate('EGG_DEBUG.state.rounds[0].deadline')
    pg.reload(); pg.wait_for_timeout(800)
    print('after reload screen play?', pg.is_visible('#play'), 'same deadline', pg.evaluate('EGG_DEBUG.state.rounds[0].deadline')==dl, 'pos', pg.evaluate('EGG_DEBUG.state.rounds[0].pos'))
    pg.click('#lock'); pg.wait_for_timeout(250); pg.click('#lock', force=True, timeout=1000) if pg.is_visible('#lock') else None
    pg.wait_for_timeout(1200)
    pg.screenshot(path='/tmp/shots/reveal.png')
    st=pg.evaluate('EGG_DEBUG.state'); print('round0', st['rounds'][0])
    pg.reload(); pg.wait_for_timeout(800)
    print('reload after lock: result visible', pg.is_visible('#result'), 'lock hidden', not pg.is_visible('#lock'))
    pg.click('#next'); pg.wait_for_timeout(500)
    # round 2: let timer expire by faking deadline
    pg.evaluate('EGG_DEBUG.state.rounds[1].deadline=Date.now()+300'); pg.wait_for_timeout(1200)
    print('auto-submitted', pg.evaluate('EGG_DEBUG.state.rounds[1]'))
    for i in range(2,6):
        pg.click('#next'); pg.wait_for_timeout(400)
        hb=pg.locator('#hit').bounding_box(); pg.mouse.click(hb['x']+hb['width']*(0.2+0.12*i), hb['y']+hb['height']-30); pg.wait_for_timeout(200)
        pg.click('#lock'); pg.wait_for_timeout(500)
        if i==4: pg.screenshot(path='/tmp/shots/reveal2.png')
    print('next label', pg.eval_on_selector('#next','e=>e.textContent'))
    pg.click('#next'); pg.wait_for_timeout(3500)
    pg.screenshot(path='/tmp/shots/results.png', full_page=True)
    st=pg.evaluate('EGG_DEBUG.state'); print('pts',[r['pts'] for r in st['rounds']], 'finished', st['finished'])
    pg.reload(); pg.wait_for_timeout(800)
    print('home btn after finish:', pg.eval_on_selector('#go','e=>e.textContent'))
    pg.screenshot(path='/tmp/shots/home_done.png')
    print('\n'.join(errs) or 'no page errors')
