import asyncio, json
from playwright.async_api import async_playwright
B='http://localhost:8765/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844},accept_downloads=True); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
        await pg.goto(B+'#/review/1'); await pg.wait_for_timeout(300); await pg.click('#fc-flip'); await pg.click('[data-rate="3"]')
        await pg.goto(B+'#/writeup'); await pg.fill('#wu-0','backup test'); 
        before=await pg.evaluate('JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith("ct:v1:")).sort())')
        async with pg.expect_download() as di: await pg.evaluate('document.getElementById("bk-export").click()')
        d=await di.value; path='/tmp/bk.json'; await d.save_as(path); print('export', d.suggested_filename, len(open(path).read()))
        await pg.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("ct:v1:")).forEach(k=>localStorage.removeItem(k))')
        await pg.reload(); await pg.wait_for_timeout(300)
        await pg.set_input_files('#bk-file',path); await pg.wait_for_timeout(800)
        after=await pg.evaluate('JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith("ct:v1:")).sort())')
        b1=set(json.loads(before)); a1=set(json.loads(after)); print('roundtrip missing', sorted(b1-a1)[:5], 'writeup', await pg.evaluate('localStorage.getItem("ct:v1:writeup")'))
        # offline: wait for SW, then go offline and reload
        await pg.goto(B); await pg.wait_for_timeout(2500); await pg.reload(); await pg.wait_for_timeout(1500)
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(800); await pg.goto(B+'#/worksheet/pie'); await pg.wait_for_timeout(500)
        print('offline title', await pg.title(), '| h1', await pg.inner_text('h1'))
        print('errors',errs); await b.close()
asyncio.run(main())
