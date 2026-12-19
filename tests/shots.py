import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':390,'height':844})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        for i,r in enumerate(['#/chapters','#/chapter/12','#/quiz/12','#/model/cbt-belief-levels','#/glossary/schema','#/review/11']):
            await pg.goto('http://localhost:8765/'+r); await pg.wait_for_timeout(500)
            if r=='#/chapters': await pg.evaluate("window.scrollTo(0,document.body.scrollHeight*0.40)")
            if r=='x': await pg.evaluate("window.scrollTo(0,document.body.scrollHeight)")
            await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/s%d.png'%i)
        print('errs',errs); await b.close()
asyncio.run(main())
