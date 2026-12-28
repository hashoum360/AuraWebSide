"""Test actual GitHub Pages paths, including the native non-WebGL fallback."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, json, hashlib
class Static(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def verify(url):
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for width,live in [(1360,True),(390,True),(1360,False)]:
            page=browser.new_page(viewport={'width':width,'height':768 if width==1360 else 844},reduced_motion='reduce')
            page.set_default_timeout(15000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('response',lambda r: errors.append((r.url,r.status)) if r.url.startswith(url) and r.status>=400 else None)
            if not live: page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
            page.goto(url,wait_until='domcontentloaded')
            if live:
                page.wait_for_selector('#firstScene[data-saql-build]')
                page.click('#heroChoice')
                page.wait_for_function("()=>window.auraScenes.wardrobe && document.querySelector('#firstScene').dataset.saqlBuild===auraScenes.wardrobe.build")
                page.click('#liftHero')
                page.locator('#studio').scroll_into_view_if_needed()
                page.select_option('#modelRef','rk-01')
                page.wait_for_function("()=>window.auraScenes['rk-01'] && document.querySelector('#studio canvas').dataset.saqlBuild===auraScenes['rk-01'].build")
            else:
                page.wait_for_selector('#nativeHero img')
                page.locator('#nativeHero img').evaluate("i=>i.decode()")
                page.click('#liftHero')
                page.locator('#nativeHero img').evaluate("i=>i.decode()")
            page.click('[data-open-cat="all"]')
            page.wait_for_function("()=>document.querySelectorAll('#collectionGrid img').length===48")
            page.evaluate("""async()=>Promise.all(Array.from(document.querySelectorAll('#collectionGrid img'),i=>{i.loading='eager';return i.decode()}))""")
            assert not errors,errors
            print('PASS',url,width,'WebGL',live,'catalog images',48,flush=True)
            page.close()
        browser.close()

if __name__=='__main__':
    if os.environ.get('PUBLIC_CHECK'):
        verify('https://www.aurafurnitureshop.com/')
    else:
        manifest=json.loads(Path('generated/build.json').read_text())
        for name,entry in manifest['assets'].items():
            assert hashlib.sha256(Path('generated',name).read_bytes()).hexdigest()==entry['sha256'],name
        for name,digest in manifest['sources'].items():
            if name.startswith(('assets/','generated/')) or name in ('index.html','engine/viewer.js'):
                assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,name
        with ThreadingHTTPServer(('127.0.0.1',0),Static) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            verify('http://127.0.0.1:%d/'%server.server_port)
            server.shutdown()
