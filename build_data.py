import json, re, sys
D={n:json.load(open('extract/ch%02d.json'%n)) for n in range(1,11)}
# Bonus chapters: content from a source OTHER than the book (she asked for these). Numbered from 11 so ids stay positional. No page numbers.
BONUS=[json.load(open(p)) for p in sorted(__import__('glob').glob('extract/bonus*.json'))]
import os
BOOK_TXT=os.environ.get('BOOK_TXT','book/full.txt')   # pdftotext -layout output of the book; optional (only for the verbatim-overlap check)
book=re.sub(r'\s+',' ',open(BOOK_TXT,errors='ignore').read().lower()) if os.path.exists(BOOK_TXT) else ''
book=re.sub(r'[^a-z0-9 ]','',book.replace('’',"'").replace("'",''))
book=re.sub(r' +',' ',book)
def norm(s):
    s=re.sub(r'[^a-z0-9 ]','',s.lower().replace('’','').replace("'",'')); return re.sub(r' +',' ',s).split()
over=[]
def walk(o,path):
    if isinstance(o,str):
        w=norm(o)
        for i in range(0,max(0,len(w)-13)):
            if ' '.join(w[i:i+14]) in book: over.append((path,o)); break
    elif isinstance(o,list):
        for i,x in enumerate(o): walk(x,path+'[%d]'%i)
    elif isinstance(o,dict):
        for k,x in o.items():
            if k in('q',) and 'socratic' in path: continue
            walk(x,path+'.'+k)
for n,d in D.items(): walk(d,'ch%d'%n)
# bonus chapters are checked against their own source text (book/bonusNN.txt), with a stricter 12-word window
def clean(t):
    t=re.sub(r'\s+',' ',t.lower()); t=re.sub(r'[^a-z0-9 ]','',t.replace('’',"'").replace("'",'')); return re.sub(r' +',' ',t)
for i,b in enumerate(BONUS):
    assert b['n']==11+i and b.get('bonus') and b['source']['cite'],b.get('n')
    tp='book/bonus%02d.txt'%(i+1); src=clean(open(tp,errors='ignore').read()) if os.path.exists(tp) else ''
    def bw(o,path):
        if isinstance(o,str):
            w=norm(o)
            for j in range(0,max(0,len(w)-11)):
                if src and ' '.join(w[j:j+12]) in src: over.append((path,o)); break
        elif isinstance(o,list):
            for j,x in enumerate(o): bw(x,path+'[%d]'%j)
        elif isinstance(o,dict):
            for k,x in o.items():
                if k!='source': bw(x,path+'.'+k)
    bw(b,'bonus%d'%(i+1)); print('bonus',b['n'],b['title'],'source text','found' if src else 'NOT found (overlap check skipped)')
    D[b['n']]=b
json.dump(over,open('extract/_overlap.json','w'),indent=1)
print('verbatim >=14-word runs:',len(over))

def js(name,var,obj):
    open('CBT/data/%s.js'%name,'w').write('/* Study content drawn from The Comprehensive Clinician\'s Guide to Cognitive Behavioral Therapy (Sokol & Fox, 2019). Paraphrased study notes; p = book page. Items with ch >= 11 are BONUS chapters from another source, credited in CBT_CHAPTERS[].source. */\nwindow.%s = %s;\n'%(var,json.dumps(obj,ensure_ascii=False,separators=(',',':'))))

chapters=[dict({'n':n,'title':d['title'],'pages':d['pages'],'notes':d['notes'],'hy':d['highYield']},**({'bonus':True,'source':d['source']} if d.get('bonus') else {})) for n,d in D.items()]
js('chapters','CBT_CHAPTERS',chapters)
import os
DQ=json.load(open('extract/_deep_cq.json')) if os.path.exists('extract/_deep_cq.json') else {'cards':{},'quiz':{}}
cards=[{'id':'c%d-%d'%(n,i+1),'ch':n,'q':c['q'],'a':c['a'],'p':c.get('p')} for n,d in D.items() for i,c in enumerate(d['cards']+DQ['cards'].get(str(n),[]))]
js('cards','CBT_CARDS',cards)
quiz=[]
for n,d in D.items():
    for i,q in enumerate(d['quiz']+DQ['quiz'].get(str(n),[])):
        assert len(q['opts'])==4 and 0<=q['a']<4,(n,i)
        quiz.append({'id':'q%d-%d'%(n,i+1),'ch':n,'q':q['q'],'opts':q['opts'],'a':q['a'],'why':q['why'],'p':q.get('p')})
js('quiz','CBT_QUIZ',quiz)
seen={};gl=[]
for n,d in D.items():
    for g in d['glossary']:
        k=g['term'].strip().lower()
        if k in seen: continue
        seen[k]=1; gl.append({'term':g['term'].strip(),'def':g['def'],'p':g.get('p'),'ch':n})
gl.sort(key=lambda g:g['term'].lower())
js('glossary','CBT_GLOSSARY',gl)

DROP_MODELS={'suicidality'}
models=[];tools=[];wt=[]
ids=set()
for n,d in D.items():
    for m in d['models']:
        if m['id'] in DROP_MODELS: continue
        mid=m['id'] if m['id'] not in ids else '%s-%d'%(m['id'],n); ids.add(mid)
        models.append({'id':mid,'ch':n,'title':m['title'],'p':m.get('p'),'intro':m.get('intro',''),'steps':m['steps'],'notes':m.get('notes',[])})
    tid={t['id'] for t in d['tools']}
    for t in d['tools']:
        tools.append({'id':'%d:%s'%(n,t['id']),'ch':n,'name':t['name'],'p':t.get('p'),'what':t['what'],'when':t.get('when',''),'how':t.get('how',[])})
    for i,w in enumerate(d['whichTool']):
        assert w['answer'] in tid,(n,w['answer'])
        ds=[x for x in w['distractors'] if x in tid and x!=w['answer']]
        assert len(ds)>=2,(n,i)
        wt.append({'id':'w%d-%d'%(n,i+1),'ch':n,'stem':w['stem'],'a':'%d:%s'%(n,w['answer']),'d':['%d:%s'%(n,x) for x in ds[:3]],'why':w['why'],'p':w.get('p'),'src':w.get('src','book')})
js('models','CBT_MODELS',{'models':models,'tools':tools})

d1,d2,d3,d4,d6=D[1],D[2],D[3],D[4],D[6]
sorter=[{'id':'s%d'%(i+1),'t':s['text'],'a':s['type'],'src':s['src']} for i,s in enumerate(d1['sorter']) if not s['text'].lower().startswith('i feel')]
errors=[{'id':'e%d'%(i+1),'t':e['thought'],'a':e['error'],'ask':e['ask'],'src':e['src']} for i,e in enumerate(d6['errors'])]
concepts=[]
for c in d2['concepts']+d4['concepts']:
    c=dict(c)
    if c['values'] not in('sociotropy','autonomy','both'): c['values']=None
    if c['theme'] not in('undesirable','incompetent','both'): c['theme']='incompetent'   # George: "vulnerable" sits in the capability group of the book's doubt-label worksheet (p. 19)
    concepts.append(c)
arrows=[dict(a,id='a%d'%(i+1)) for i,a in enumerate(d2['arrows'])]
flaws=[dict(f,id='f%d'%(i+1)) for i,f in enumerate(d3['sessionFlaws'])]
sid={s['id'] for s in d3['session']}
assert all(f['missing'] in sid for f in flaws)
drills={'sorter':sorter,'whichTool':wt,'errors':errors,'errorDefs':d6['errorDefs'],'concepts':concepts,
 'doubtLabels':d2['doubtLabels'],'compActions':d2['compActions'],'effective':d2['effective'],
 'arrows':arrows,'arrowQuestions':d2['arrowQuestions'][:4],'arrowPitfalls':d2['arrowPitfalls'],
 'session':d3['session'],'sessionFlaws':flaws,'goalDrill':d3['goalDrill'],'ctrs':d3['ctrs']}
js('drills','CBT_DRILLS',drills)
# pass-2 material, kept out of the shipped app for now
extras={'socratic':[dict(s,ch=n) for n,d in D.items() for s in d['socratic']],'copingCards':[dict(s,ch=n) for n,d in D.items() for s in d['copingCards']],
 'writeup':d4['writeup'],'writeupTips':d4['writeupTips'],'goals':d3['goals'],'distortions':D[5]['distortions'],'baConcepts':D[5]['baConcepts'],'exposure':d6['exposure'],
 'relapseChain':D[8]['relapseChain'],'pdBeliefs':D[9]['pdBeliefs'],'safetyPlan':D[9]['safetyPlan'],'ctr':D[10]['ctr']}
json.dump(extras,open('extract/_pass2.json','w'),ensure_ascii=False,indent=1)
print(len(chapters),'chapters',len(cards),'cards',len(quiz),'quiz',len(gl),'glossary',len(models),'models',len(tools),'tools',len(wt),'whichTool',len(sorter),'sorter',len(errors),'errors',len(concepts),'concepts',len(arrows),'arrows')
import collections
print(collections.Counter(s['a'] for s in sorter), collections.Counter(q['a'] for q in quiz))
