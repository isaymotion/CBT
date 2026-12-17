import asyncio
from playwright.async_api import async_playwright
B='http://localhost:8765/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844},service_workers='block'); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def go(h): await pg.goto(B+h); await pg.wait_for_timeout(150)
        # flashcards
        await go('#/review/1'); await pg.click('#fc-flip'); await pg.click('[data-rate="3"]'); await pg.keyboard.press('Space'); await pg.keyboard.press('1')
        print('fc', await pg.inner_text('.tally span'))
        # quiz full chapter
        await go('#/quiz/1')
        for i in range(19):
            await pg.click('#mcq-root .opt >> nth=0'); await pg.click('#mcq-next')
        print('quiz', await pg.inner_text('.result-card .verdict'))
        # sorter via keys
        await go('#/drill/sorter')
        for i in range(12):
            await pg.keyboard.press('2'); await pg.click('#mcq-next')
        print('sorter', await pg.inner_text('.result-card .verdict'))
        for d in ['errors','tool','flaws']:
            await go('#/drill/'+d); await pg.click('#mcq-root .opt >> nth=1'); print(d, (await pg.inner_text('.why'))[:90].replace('\n',' | '))
        # arrow
        await go('#/arrow/a1')
        for i in range(40):
            if await pg.query_selector('#ar-redo'): break
            bs=await pg.query_selector_all('#ar-root .opt:not([disabled])'); await bs[0].click()
        print('arrow', (await pg.inner_text('.callout--good'))[:120].replace('\n',' '))
        # concept
        await go('#/concept/sample-unlovable')
        for i in range(12):
            c=await pg.query_selector('#cb-root [data-choice]:not([disabled])')
            if c: await c.click(); continue
            r=await pg.query_selector('[data-reveal]')
            if r:
                await pg.fill('#cb-root textarea:not([readonly])','my answer'); await r.click(); await pg.click('[data-rate-v="got"][aria-pressed="false"] >> nth=-1'); continue
            break
        print('concept', await pg.inner_text('#cb-root .muted >> nth=-1'))
        await pg.screenshot(path='/tmp/shot_concept.png',full_page=True)
        # sequencer: sort correctly by brute force
        await go('#/session')
        right=await pg.evaluate('window.CBT_DRILLS.session.map(s=>s.id)')
        for target in range(len(right)):
            for _ in range(10):
                order=await pg.evaluate('[...document.querySelectorAll(".seq [data-mv=\\"-1\\"]")].map(b=>b.dataset.id)')
                i=order.index(right[target])
                if i==target: break
                await pg.click('.seq [data-mv="-1"][data-id="%s"]'%right[target])
        await pg.click('#seq-check'); print('seq', await pg.inner_text('.callout--good .callout__title'))
        await pg.screenshot(path='/tmp/shot_seq.png')
        # ctrs
        await go('#/ctrs')
        for n in range(1,12): await pg.evaluate('n=>document.querySelector(\'input[name="ctrs\'+n+\'"][value="4"]\').click()',n)
        await pg.fill('#ctrs-label','Test session'); await pg.click('#ctrs-form button[type=submit]'); await pg.wait_for_timeout(150)
        print('ctrs', (await pg.inner_text('tbody tr'))[:80].replace('\n',' ').replace('\t',' | '))
        # model test
        await go('#/model/panic/test')
        for i in range(60):
            if not await pg.query_selector('#mt-root .opt'): break
            bs=await pg.query_selector_all('#mt-root .opt:not([disabled])'); await bs[0].click()
        print('model', await pg.inner_text('.callout--good .callout__title'))
        # term popover
        await go('#/chapter/1'); await pg.click('.term >> nth=0'); print('def', (await pg.inner_text('#defpop'))[:80].replace('\n',' | '))
        await pg.screenshot(path='/tmp/shot_def.png')
        # search
        await go('#/search/downward%20arrow'); print('search', await pg.inner_text('.page__head p'))
        # home resume + backup roundtrip
        await go('#/'); print('resume', (await pg.inner_text('.resume'))[:60].replace('\n',' | '))
        keys=await pg.evaluate('Object.keys(localStorage).filter(k=>k.startsWith("ct:v1:")).length'); print('keys',keys)
        print('errors',errs)
        await b.close()
asyncio.run(main())
