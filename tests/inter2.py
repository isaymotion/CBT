import asyncio
from playwright.async_api import async_playwright
B='http://localhost:8765/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844},service_workers='block'); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
        async def go(h): await pg.goto(B+h); await pg.wait_for_timeout(150)
        await go('#/worksheet/thought'); await pg.click('#ws-ex'); await pg.wait_for_timeout(100)
        print('thought', await pg.input_value('#ws-label'), '|', await pg.evaluate('document.querySelectorAll("[data-check][aria-pressed=true]").length'))
        await pg.fill('#ws-relax','3'); print(' sum', await pg.inner_text('#ws-sum'))
        await go('#/worksheet/pie'); await pg.click('#ws-ex'); await pg.wait_for_timeout(100)
        ins=await pg.query_selector_all('[data-row="rows"][data-j="1"]')
        for el,v in zip(ins,[30,15,15,10,15,10,5]): await el.fill(str(v))
        print('pie', (await pg.inner_text('#ws-sum')).replace('\n',' ')[:200]); await pg.screenshot(path='/tmp/shot_pie.png',full_page=True)
        await pg.click('[data-addrow]'); print(' rows', len(await pg.query_selector_all('.wsr__r')))
        await go('#/worksheet/pie'); print(' persisted', await pg.input_value('[data-row="rows"][data-i="0"][data-j="1"]'))
        await go('#/worksheet/continuum'); await pg.click('#ws-ex'); await pg.wait_for_timeout(100); await pg.screenshot(path='/tmp/shot_cont.png',full_page=True)
        await go('#/worksheet/activity')
        for i,(a,m) in enumerate([('Coffee',3),('Walk with friend',7),('Lay in bed',1)]):
            await pg.fill('[data-row="rows"][data-i="%d"][data-j="1"]'%i,a); await pg.fill('[data-row="rows"][data-i="%d"][data-j="2"]'%i,str(m))
        print('activity', (await pg.inner_text('#ws-sum')).replace('\n',' '))
        await go('#/worksheet/hierarchy')
        for i,(a,m) in enumerate([('Elevator one floor',40),('Look at photo',10),('Elevator ten floors',90)]):
            await pg.fill('[data-row="rows"][data-i="%d"][data-j="0"]'%i,a); await pg.fill('[data-row="rows"][data-i="%d"][data-j="1"]'%i,str(m))
        print('hier', (await pg.inner_text('#ws-sum')).replace('\n',' ')[:160])
        await go('#/socratic'); await pg.fill('#sq','evidence'); print('soc', await pg.evaluate('document.querySelectorAll(".soc:not([hidden])").length'))
        await go('#/safety-plan/test')
        for i in range(60):
            if not await pg.query_selector('#mt-root .opt'): break
            bs=await pg.query_selector_all('#mt-root .opt:not([disabled])'); await bs[0].click()
        print('safety', await pg.inner_text('.callout--good .callout__title'), await pg.evaluate('Object.keys(JSON.parse(localStorage.getItem("ct:v1:done:model")||"{}")).length'))
        await go('#/writeup'); await pg.fill('#wu-0','one two three four'); print('wu', await pg.inner_text('#wu-n-0'))
        await go('#/writeup'); print(' persisted', await pg.input_value('#wu-0'))
        await go('#/compare'); await pg.select_option('#cmp-a','gad'); await pg.select_option('#cmp-b','ocd'); await pg.wait_for_timeout(200); print('cmp', await pg.evaluate('location.hash'), len(await pg.query_selector_all('.cmp__c')))
        await go('#/practice'); print('practice rows', len(await pg.query_selector_all('.row')))
        print('errors',errs); await b.close()
asyncio.run(main())
