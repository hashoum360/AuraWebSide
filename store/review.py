"""Small preview frames for visual inspection from a remote runner."""
from playwright.sync_api import sync_playwright
import base64
from audit import root
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w,h in [(1440,900),(390,844)]:
        p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=.45 if w>500 else .78,reduced_motion='reduce')
        p.on('pageerror', lambda e: print('PAGE ERROR',str(e)))
        p.on('console',lambda m:print(m.text[:240]) if m.type in ('warning','error') else None)
        p.goto((root/'index.html').as_uri())
        p.wait_for_timeout(500)
        def capture(name):
            data=p.screenshot(type="jpeg",quality=72)
            print('AURA-IMAGE',str(w)+name,base64.b64encode(data).decode('ascii'))
        capture('closed')
        p.evaluate("document.querySelector('#liftHero').click()")
        capture('lifted')
        p.click('#heroChoice')
        p.wait_for_function("()=>window.auraScenes.wardrobe")
        p.click('#liftHero')
        capture('wardrobe')
        p.click('#heroChoice')
        p.evaluate("document.querySelector('#studio').scrollIntoView({block:'center',behavior:'instant'})")
        p.wait_for_timeout(300)
        capture('studio')
        p.close()
    b.close()
