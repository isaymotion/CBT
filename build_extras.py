import json
d=json.load(open('extract/_pass2.json'))
tagalog=[
 # [group, English question (from the book), Tagalog draft, when to use]
 ["Mapping the cognitive model","What exactly set you off?","Ano po mismo ang nangyari bago kayo nakaramdam nang ganoon?","To pin down the trigger or situation."],
 ["Mapping the cognitive model","When this happened, what went through your mind?","Noong nangyari po iyon, ano ang pumasok sa isip ninyo?","To elicit the automatic thought."],
 ["Mapping the cognitive model","How did it make you feel?","Ano po ang naramdaman ninyo?","To name the emotion."],
 ["Mapping the cognitive model","What body sensations did you experience?","Ano po ang naramdaman ninyo sa katawan ninyo?","To map the physiological response."],
 ["Mapping the cognitive model","What actions did you take?","Ano po ang ginawa ninyo pagkatapos?","To map the behavior."],
 ["Downward arrow","What does that mean?","Ano po ang ibig sabihin niyan?","First downward arrow question."],
 ["Downward arrow","What does that mean to you?","Ano po ang kahulugan niyan para sa inyo?","Asks for the personal meaning."],
 ["Downward arrow","What does that say about you?","Ano po ang sinasabi niyan tungkol sa inyo?","Moves from the event to the self."],
 ["Downward arrow","What does that mean about you?","Kung totoo po iyon, ano ang ibig sabihin niyan tungkol sa inyo bilang tao?","Reaches for the doubt label."],
 ["Downward arrow","Why does that bother you?","Bakit po kayo nababagabag doon?","When the client says they do not know what it means."],
 ["Downward arrow","Is it possible that it means something about your capability or desirability?","Posible po kaya na may kinalaman ito sa tingin ninyo sa sarili ninyong kakayahan, o kung katanggap-tanggap kayo sa iba?","Guided probe when the client is stuck."],
 ["Evaluating a thought","What is the evidence that supports and doesn't support this idea?","Ano po ang mga patunay na totoo ito? At ano naman ang mga patunay na hindi?","Testing the evidence."],
 ["Evaluating a thought","What are some other possible explanations?","Ano pa po kaya ang ibang posibleng paliwanag?","Generating alternatives."],
 ["Evaluating a thought","What might you say to someone else in this same situation?","Kung kaibigan po ninyo ang nasa ganitong sitwasyon, ano ang sasabihin ninyo sa kanya?","Distancing."],
 ["Evaluating a thought","What's the worst that could realistically happen? Could you survive it?","Ano po ang pinakamasamang puwedeng mangyari, kung magiging makatotohanan tayo? Kakayanin po ba ninyo iyon?","Decatastrophizing."],
 ["Evaluating a thought","What's the most realistic possibility?","Ano po ang pinakamalamang na mangyari?","Realistic appraisal."],
 ["Evaluating a thought","Are these thoughts helpful?","Nakakatulong po ba sa inyo ang ganitong pag-iisip?","Testing utility."],
 ["Session structure","Has anything significant happened in the past week that warrants further discussion?","May mahalaga po bang nangyari nitong nakaraang linggo na gusto ninyong pag-usapan natin?","Check-in at the start of the session."],
 ["Session structure","What do you think is the takeaway from our conversation?","Sa pinag-usapan po natin, ano ang pinakamahalagang natutunan ninyo?","Asking for a summary."],
 ["Session structure","How likely are you to do the homework?","Gaano po kalaki ang posibilidad na magagawa ninyo ang takdang gawain?","Checking commitment to homework."],
]
# every English question above must be one the extraction took from the book
qs={s['q'] for s in d['socratic']}
def inbook(q): return any(q==x or q in x for x in qs)
missing=[t[1] for t in tagalog if not inbook(t[1])]
print('not in socratic list:',missing)
ws={
 'amy':{'situation':'Her husband came home from a business trip, found that she had not done many of the things she planned, and started offering solutions.','body':'Heavy body, lethargy, crying','thoughts':'He thinks I am not trying hard enough.','emotions':'Sad, hurt','intensity':'7','errors':['Extreme thinking','Depending on your emotions'],'label':'I am not good enough.','facts':'He never said she was not good enough. Solving problems is his job and his own way of handling stress, and he stepped in because he saw her struggling. There is no evidence that he thinks she is not trying.','rethink':'The thought is not true. He noticed and was glad about what she did get done. This is how he is, and her doubt was getting in the way.','relax':'Less upset and hurt','respond':'Give herself credit for what she accomplished and use some of his suggestions to make a realistic plan for tomorrow.'},
 'pie':{'event':'A mother believes she is fully responsible for her child misbehaving at school.','rows':[['Mother',''],['Other adults, relatives and siblings',''],['Peers',''],['Classroom environment',''],['The child\u2019s temperament',''],['Learning issues or boredom',''],['Media',''],]},
 'continuum':{'event':'It was the worst dinner party ever.','rows':[['Food','Food poisoning','Food awesome','40'],['Conversation','Injuries and fighting','Great conversation','80'],['Feedback','Complaints','Rave review','70']],'conclusion':'It was far from the worst dinner party ever. Everyone had a good time despite the disappointing food.'}
}
out={'socratic':d['socratic'],'copingCards':d['copingCards'],'safetyPlan':d['safetyPlan'],'writeup':d['writeup'],'writeupTips':d['writeupTips'],'distortions':d['distortions'],'goals':d['goals'],'goalDrill':json.load(open('extract/ch03.json'))['goalDrill'],'pdBeliefs':d['pdBeliefs'],'ctr':d['ctr'],'tagalog':[{'g':t[0],'en':t[1],'tl':t[2],'use':t[3]} for t in tagalog],'ws':ws}
open('CBT/data/extras.js','w').write("/* Second-release content. Book material is paraphrased from Sokol & Fox (2019); p = book page.\n   TAGALOG BLOCK (key 'tagalog'): the Tagalog wording is ORIGINAL to this app, is NOT from the book, and is a DRAFT pending Dr. Navarro's review. */\nwindow.CBT_EXTRAS = "+json.dumps(out,ensure_ascii=False,separators=(',',':'))+";\n")
print(len(out['socratic']),len(out['copingCards']),len(out['tagalog']))
