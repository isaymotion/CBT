import asyncio, sys, json
from playwright.async_api import async_playwright
BASE='http://localhost:8765/'
ROUTES=['#/','#/chapters','#/chapter/1','#/chapter/6','#/chapter/9','#/high-yield','#/glossary','#/review','#/review/all','#/review/5','#/quiz','#/quiz/mix','#/quiz/3','#/practice','#/drill/sorter','#/drill/errors','#/drill/tool','#/drill/flaws','#/arrow','#/arrow/a1','#/concept','#/concept/sample-unlovable','#/session','#/ctrs','#/models','#/model/panic','#/model/panic/test','#/tools','#/whats-new','#/about','#/search/agenda','#/worksheets','#/worksheet/thought','#/worksheet/pie','#/worksheet/continuum','#/worksheet/activity','#/worksheet/hierarchy','#/socratic','#/socratic/5','#/coping','#/compare','#/compare/panic/illness-anxiety','#/safety-plan','#/safety-plan/test','#/writeup','#/tagalog','#/chapter/5','#/chapter/6/panic','#/chapter/6/anxiety-basics','#/chapter/5/behavioral-activation','#/chapter/9/suicidality','#/chapter/9/pd-self-view','#/walk/ch6-skyler','#/chapter/3','#/goals','#/pd-beliefs','#/drill/pd','#/ctr','#/chapter/9','#/chapter/10','#/practice','#/chapter/11','#/review/11','#/quiz/11','#/model/person-centered','#/model/rogers-six-conditions/test','#/compare/person-centered/depression-cognitive-triad','#/tool/11%3Areflection','#/search/incongruence','#/glossary/incongruence','#/chapter/12','#/review/12','#/quiz/12','#/model/cbt-hallway','#/model/cbt-belief-levels/test','#/compare/cbt-session-order/cognitive-model','#/search/dichotomous','#/glossary/schema']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for name,vp in [('phone',{'width':390,'height':844}),('desk',{'width':1280,'height':800})]:
            ctx=await b.new_context(viewport=vp, service_workers='block'); pg=await ctx.new_page(); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
            for r in ROUTES:
                await pg.goto(BASE+r); await pg.wait_for_timeout(120)
                ov=await pg.evaluate('document.documentElement.scrollWidth-window.innerWidth')
                txt=await pg.evaluate('document.getElementById("main").innerText.length')
                miss=await pg.evaluate('!!document.querySelector("#main .empty h2") && /not found|can.t find/i.test(document.getElementById("main").innerText)')
                if ov>1 or txt<80 or miss: print(name,r,'overflow',ov,'len',txt,'missing',miss)
                if name=='phone' and r in sys.argv[1:]: await pg.screenshot(path='/tmp/shot_'+r.replace('#/','').replace('/','_')+'.png' if r!='#/' else '/tmp/shot_home.png')
            print(name,'errors',errs[:5])
            await ctx.close()
        await b.close()
asyncio.run(main())
