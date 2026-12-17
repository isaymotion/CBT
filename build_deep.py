import json, os, re, sys
ROUTES={'#/drill/sorter','#/arrow','#/concept','#/drill/tool','#/drill/errors','#/session','#/drill/flaws','#/ctrs','#/models','#/worksheet/thought','#/worksheet/pie','#/worksheet/continuum','#/worksheet/activity','#/worksheet/hierarchy','#/writeup','#/socratic','#/coping','#/safety-plan','#/compare','#/tools'}
mids=set(re.findall(r'\{"id":"([a-z0-9-]+)","ch":\d+,"title"',open('CBT/data/models.js').read().split('"tools":')[0]))
subs={};walks=[];checks={};cards={};quiz={}
for n in range(1,11):
    p='extract/deep%02d.json'%n
    if not os.path.exists(p): print('MISSING',p); continue
    d=json.load(open(p))
    ss=[]
    for s in d.get('subs',[]):
        m=s.get('model')
        if m and m not in mids: print('ch',n,'unknown model',m); m=None
        ss.append({'id':s['id'],'title':s['title'],'pages':str(s['pages']),'summary':s['summary'],'model':m,'sections':s['sections'],'interventions':s.get('interventions',[]),'pitfalls':s.get('pitfalls',[])})
    if ss: subs[n]=ss
    for w in d.get('walkthroughs',[]):
        assert len(w['steps'])>=3,(n,w['id'])
        wid=w['id'] if w['id'].startswith('ch') else 'ch%d-%s'%(n,w['id'])
        walks.append({'id':wid,'ch':n,'title':w['title'],'p':w.get('p'),'kase':w['case'],'steps':w['steps'],'lesson':w['lesson']})
    cl=[]
    for c in d.get('checklist',[]):
        l=c.get('link')
        if l and l not in ROUTES and not l.startswith('#/model/'): print('ch',n,'bad link',l); l=None
        cl.append({'skill':c['skill'],'p':c.get('p'),'link':l})
    if cl: checks[n]=cl
    cards[n]=d.get('cards',[]); quiz[n]=d.get('quiz',[])
    for q in quiz[n]: assert len(q['opts'])==4 and 0<=q['a']<4,(n,q['q'])
    print(n,'subs',len(ss),'walks',len(d.get('walkthroughs',[])),'checks',len(cl),'cards',len(cards[n]),'quiz',len(quiz[n]))
assert len({w['id'] for w in walks})==len(walks)
open('CBT/data/deep.js','w').write("/* Deeper study content from Sokol & Fox (2019): sub-chapters, case walkthroughs, skill checklists. Paraphrased; p = book page. */\nwindow.CBT_DEEP = "+json.dumps({'subs':subs,'walks':walks,'checks':checks},ensure_ascii=False,separators=(',',':'))+";\n")
json.dump({'cards':cards,'quiz':quiz},open('extract/_deep_cq.json','w'),ensure_ascii=False)
