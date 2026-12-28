from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as pw:
    b=pw.chromium.launch()
    p=b.new_page(viewport={'width':1360,'height':768},reduced_motion='reduce')
    p.on('pageerror',lambda e: print('ERROR',str(e)))
    p.on('console',lambda m:print(m.text[:500]) if m.type in ('warning','error') else None)
    p.goto(Path('index.html').resolve().as_uri())
    def capture(name):
        p.wait_for_timeout(250)
        data=p.locator('#nativeHero').screenshot(type='jpeg',quality=82)
        print('AURA-IMAGE',name,base64.b64encode(data).decode('ascii'))
    capture('sofa')
    p.click('#heroChoice')
    p.wait_for_function('()=>window.auraScenes.wardrobe')
    capture('closed')
    p.click('#liftHero')
    capture('open')
    p.goto(Path('generated/wardrobe.png').resolve().as_uri())
    print('AURA-IMAGE native',base64.b64encode(p.screenshot(type='jpeg',quality=78,clip={'x':0,'y':0,'width':1100,'height':768})).decode('ascii'))
    b.close()
