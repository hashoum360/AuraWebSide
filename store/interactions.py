"""Exercise native scenes and graceful fallback without sending any messages."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from audit import root
snap=root.parent/'screenshots'
snap.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    for width,height in [(1440,900),(390,844)]:
        p=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda err: errors.append(str(err)))
        p.goto((root/'index.html').as_uri())
        p.wait_for_selector('#firstScene[data-saql-build]')
        p.screenshot(path=snap/f'hero-{width}.png')
        p.focus('#firstScene')
        p.keyboard.press('Space')
        assert p.get_attribute('#liftHero','aria-pressed')=='true'
        p.keyboard.press('ArrowLeft')
        p.keyboard.press('r')
        assert p.get_attribute('#liftHero','aria-pressed')=='false'
        p.click('#heroChoice')
        p.wait_for_function("()=>window.auraScenes.wardrobe && document.querySelector('#firstScene').dataset.saqlBuild===window.auraScenes.wardrobe.build")
        p.click('#liftHero')
        assert p.get_attribute('#liftHero','aria-pressed')=='true'
        p.screenshot(path=snap/f'dressing-{width}.png')
        p.click('#heroChoice')
        p.locator('#studio').scroll_into_view_if_needed()
        p.wait_for_selector('#studio canvas[data-saql-build]')
        p.select_option('#modelRef','rk-03')
        p.select_option('#modelRef','an-02')
        p.select_option('#modelRef','rk-05')
        p.check('#roomPick')
        p.wait_for_function("""()=>window.auraScenes['rk-05'] && window.auraScenes.styling &&
          document.querySelector('#studio canvas').dataset.saqlBuild === window.auraScenes['rk-05'].build""")
        p.select_option('#fabricsPick','FAB-03')
        p.select_option('#woodsPick','WD-02')
        p.focus('#spanPick')
        p.keyboard.press('End')
        p.focus('#studio canvas')
        p.keyboard.press('Space')
        assert p.input_value('#liftPick')=='100'
        from urllib.parse import unquote
        msg=unquote(p.get_attribute('#studioWa','href'))
        assert all(s in msg for s in ['RK-05','FAB-03','WD-02','320']),msg
        p.locator('#studio').screenshot(path=snap/f'studio-{width}.png')
        p.click('#langToggle')
        assert p.locator('html').get_attribute('lang')=='en'
        assert p.input_value('#modelRef')=='rk-05'
        p.click('#saveDesign')
        assert '320' in p.inner_text('#quoteDrawerBody')
        p.reload()
        p.click('#floatingQuoteBtn')
        assert 'FAB-03' in p.inner_text('#quoteDrawerBody')
        p.click('#quoteDrawerBody [data-remove-quote="rk-05"]')
        p.click('#closeQuoteDrawerBtn')
        p.select_option('#modelRef','rk-05')
        p.click('#refDetails')
        p.click('#modalAddQuoteBtn')
        p.click('#modalCloseSecondary')
        p.click('#floatingQuoteBtn')
        p.click('#quoteDrawerBody [data-remove-quote="rk-05"]')
        assert p.inner_text('#quoteCountBadge')=='0'
        assert not errors,errors
        p.close()
        p=browser.new_page(viewport={'width':width,'height':height})
        p.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
        p.goto((root/'index.html').as_uri())
        p.click('#liftHero')
        p.locator('#nativeHero img').evaluate("i=>i.decode()")
        assert p.locator('#nativeHero img').get_attribute('data-saql-view')=='an-01-open'
        p.locator('#studio').scroll_into_view_if_needed()
        p.wait_for_selector('#studio.static')
        p.select_option('#modelRef','rk-02')
        assert p.locator('#studio img').get_attribute('src')=='generated/rk-02.png'
        p.close()
        print('Interaction checks passed',width)

    # Interrupt a running transition on a page with standard motion.
    p=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='no-preference')
    p.goto((root/'index.html').as_uri())
    p.wait_for_selector('#firstScene[data-saql-build]')
    p.click('#liftHero')
    p.wait_for_timeout(125)
    p.screenshot(path=snap/'in-motion.png')
    p.click('#liftHero')
    p.wait_for_timeout(640)
    assert p.get_attribute('#liftHero','aria-pressed')=='false'
    p.click('[data-open-cat="all"]')
    p.wait_for_function("()=>document.querySelectorAll('#collectionGrid img').length===48")
    sizes=p.evaluate("""async()=>Promise.all(Array.from(document.querySelectorAll('#collectionGrid img'),async i=>{
      i.loading='eager'; await i.decode(); return i.naturalWidth;
    }))""")
    assert all(n>0 for n in sizes)
    print('Decoded all catalog renders',len(sizes))
    p.close()
    browser.close()
