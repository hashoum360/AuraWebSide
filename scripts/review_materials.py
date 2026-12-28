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
    p.evaluate("""()=>{document.querySelector('#firstScene').hidden=true;const img=document.querySelector('#nativeHero img');img.src='generated/wardrobe.png';img.hidden=false;return img.decode()}""")
    capture('static')
    p.evaluate("""()=>{let panel=document.createElement('div');panel.style='display:grid;grid-template-columns:repeat(3,1fr);width:850px;background:#f6f1e9';document.body.replaceChildren(panel);for(const key of ['sh-01','an-03','rk-01','sb-01','dn-01','mb-01','yb-01','tb-01','kt-01']){let i=new Image();i.src='generated/'+key+'.png';i.style.width='100%';panel.appendChild(i)}}""")
    p.wait_for_timeout(500)
    print('AURA-IMAGE native',base64.b64encode(p.screenshot(type='jpeg',quality=78,clip={'x':0,'y':0,'width':850,'height':640})).decode('ascii'))
    b.close()
