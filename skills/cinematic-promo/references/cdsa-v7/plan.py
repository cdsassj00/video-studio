# CDSA v7 reference (cut list). Run from the film folder (needs bl/ and clips/ frame folders). Generic version: scripts/plan_cuts.py
import json,os
TL=json.load(open(os.path.join(os.environ.get('CP_WORK','.'),'tl.json'))); L=TL['lines']; DUR=TL['dur']
# (line, word idx list, style, src, srcOffset, speed, extra)
C=[
(0,[0,1],'big','clip/hook',0.2,1),(0,[2,3],'mid','clip/hook',1.6,1),
(1,[0,1],'pair','bl/monolith',0,1),(1,[2,3],'pair','clip/hook',0.5,1),(1,[4,5],'pair','bl/monolith',2.2,1),
(1,[6],'mid','bl/monolith',3.6,1.2),(1,[7],'mid','bl/shatter',0.2,0.6),(1,[8],'mid','bl/monolith',1.2,1.2),(1,[9],'big','bl/tunnel',1.0,1),
(2,[0,1],'mid','bl/shatter',0.0,1),(2,[2,3],'mid','bl/shatter',1.3,1),(2,[4,5],'mid','bl/shatter',2.2,1),(2,[6,7],'big','bl/shatter',2.9,1),
(3,[0,1,2],'mid','clip/tired',0.5,1),(3,[3,4],'big','clip/tired',3.0,1),
(4,[0,1,2,3],'mid','clip/tired',4.4,1),(4,[4,5,6],'mid','bl/tower',None,1),(4,[7,8],'huge','bl/tower',None,1),
(5,[0,1,2,3],'strike','clip/robots',0.3,1),(5,[4,5,6,7,8,9],'mid','clip/alley',0.0,1),(5,[10,11,12,13],'mid','bl/assemble',0.2,1),(5,[14],'huge','bl/assemble',2.8,1),
(6,[0,1],'bul','black',0,1),(6,[2,3],'bul','black',0,1),(6,[4,5],'bul','black',0,1),(6,[6,7],'bul','black',0,1),
(7,[0,1],'huge','clip/robots',1.5,1),(7,[2,3,4],'mid','clip/robots',3.6,1),(7,[5,6,7,8],'mid','clip/hook',3.0,1),
(8,[0,1,2,3,4,5],'mid','clip/alley',2.4,1),(8,[6,7],'huge','bl/tunnel',1.2,1),
(9,[0],'roll','clip/city',0.0,1),(9,[0,1,2,3],'num','bl/field',0.0,1),(9,[4,5,6,7,8],'mid','bl/field',2.3,1),(9,[9,10,11],'mid','bl/logo',0.2,1),
(10,[0,1],'mid','bl/monolith',2.5,1),(10,[2,3,4,5],'strike2','black',0,1),(10,[6,7,8],'big','bl/assemble',1.8,1),
(11,[0],'logo','bl/logo',None,1),(11,[1,2,3,4,5],'tag','bl/logo',None,1),
]
out=[]
for k,(li,ws,st,src,off,sp) in enumerate(C):
  W=[L[li]['words'][i] for i in ws]; a=W[0]['a']-0.04
  out.append(dict(k=k,line=li,a=round(a,3),words=[dict(w=w['w'].rstrip(',.'),a=w['a']) for w in W],style=st,src=src,off=off,sp=sp))
out[0]['a']=out[0]['a']
for i,c in enumerate(out):
  c['b']=out[i+1]['a'] if i+1<len(out) else DUR
out[0]['a']=0
NM=['행정안전부','삼성전자','보건복지인재개발원','KCC','CJ올리브영','국가공무원인재개발원','해양수산부']
r=[c for c in out if c['style']=='roll'][0]; t0=L[8]['b']+0.3; st=(L[9]['words'][0]['a']-0.05-t0)/len(NM)
r['names']=[dict(w=n,a=round(t0+i*st,3)) for i,n in enumerate(NM)]; r['a']=round(t0-0.04,3); r['words']=[]
for i,c in enumerate(out): c['b']=out[i+1]['a'] if i+1<len(out) else DUR
# tower: slab impact frame 72 (2.4s) at 원데이 word
tw=[c for c in out if c['src']=='bl/tower']; T0=tw[1]['words'][0]['a']-2.4
for c in tw: c['off']=round(c['a']-T0,3)
# logo: start such that slab rise ends near tagline
lg=[c for c in out if c['style'] in ('logo','tag')]; for_=lg[0]['a']-0.3
for c in lg: c['off']=round(c['a']-for_,3)
# tower chunk needs tired before T0? if T0 > chunk a, clamp
fr={}
for d in os.listdir('bl'): fr['bl/'+d]=len(os.listdir('bl/'+d))
for d in os.listdir('clips'):
  if os.path.isdir('clips/'+d): fr['clip/'+d]=len([f for f in os.listdir('clips/'+d) if f.endswith('.jpg')])
json.dump(dict(dur=DUR,chunks=out,frames=fr),open('plan.json','w'),ensure_ascii=False,indent=0)
for c in out: print(c['k'],c['a'],c['b'],c['style'],c['src'],c['off'],' '.join(w['w'] for w in c['words']))
