import os, sys, json, numpy as np, soundfile as sf
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','..','scripts')); from prod import *
import tempfile; W=os.environ.get('CP_WORK',os.path.join(tempfile.gettempdir(),'cinematic-promo'))
P=json.load(open(os.path.join(W,'plan.json'))); CH=P['chunks']; DUR=P['dur']
s=Song(DUR,100); B=s.B
def braam(T,v=1.):
  for n in ('D2','A2','D3'): s.note('trombone',n,T,2.2,.85*v,bus='fx')
  s.note('cellos','D2',T,2.2,.8*v,bus='fx'); s.note('timpani','D2',T,1.6,1*v,bus='fx'); s.hit('kick_drum_right',T,1*v); s.hit(['crash_left','crash_right'][int(T*10)%2],T,.5*v)
def tick(T,v=.6): s.note('timpani','A2',T,.6,v*.8,bus='fx'); s.hit('tom_2',T,v*.7); s.note('trombone_stac','D2',T,.3,v*.6,bus='fx')
def riser(t1,d=1.4):
  for i in range(16): s.hit('snare_1',t1-d+d*i/16,.15+.6*i/16)
  s.note('violins_trem','D4',t1-d,d,.5); s.note('violins_trem','A4',t1-d*.6,d*.6,.45); s.sfx(whoosh(d*.8,int(t1*7)),t1-d*.8,.7)
def ost(a,e,lvl=1.,notes=('D3','D3','F3','D3','E3','D3','A2','D3'),dense=2):
  n=int(np.ceil(a/(B/dense)))
  while n*(B/dense)<e:
    t=n*(B/dense); s.note('cellos',notes[n%len(notes)],t,B/dense*.8,.55*lvl,bus='bass')
    if n%(2*dense)==0: s.hit('kick_drum_left',t,.55*lvl)
    n+=1
def pad(a,e,ch,inst='violins',v=.35): s.chord(inst,ch,a,e-a,v,.6)
by=lambda st:[c for c in CH if c['style']==st]
A=lambda k:CH[k if k<=31 else k-1]['a']
CK=lambda k:CH[k if k<=31 else k-1]
# act 1: hook
braam(0.3,.9); tick(A(1),.5)
# act 2: tension, accelerating ostinato
ost(A(2),A(13),.9,dense=2); pad(A(2),A(9),['D4','F4','A4'],'violins_trem',.25)
for c in CH[2:9]: tick(c['a'],.65); s.sfx(whoosh(.3,c['k']),c['a']-.22,.5)
riser(A(9),1.0); braam(A(9),.8)
ost(A(9),A(13),1.0,dense=4)
for c in CH[10:12]: tick(c['a'],.8)
braam(A(12),1.)
# act 3: loss (sparse, piano)
for j,(n,tt) in enumerate([('D4',A(13)+.1),('A3',A(13)+1.0),('F4',A(14)),('E4',A(14)+.9),('D4',A(15))]): s.note('piano',n,tt,2.,.5)
s.note('cellos','D2',A(13),5.5,.45); pad(A(13),A(16),['D3','A3','F4'],'violins',.22)
# twist: riser into 원데이 slam
ost(A(16),A(17),1.,dense=4); riser(A(17),1.6); braam(A(17),1.1)
# act 4: drive
ost(A(18),A(22),1.,notes=('D3','D3','A3','D3','C4','D3','A3','F3'),dense=4); pad(A(18),A(22),['D4','F4','A4','C5'],'violins',.3)
for k in (18,19,20): tick(A(k),.7)
riser(A(21),1.2); braam(A(21),1.)
for c in by('bul'): braam(c['words'][1]['a']-.03,.75); tick(c['a'],.8)
ost(A(26),A(31),1.1,notes=('D3','F3','A3','D4','C4','A3','F3','E3'),dense=4); pad(A(26),A(30),['F4','A4','C5'],'violins',.32)
braam(A(26),.9); tick(A(27),.6); tick(A(28),.6); tick(A(29),.7); riser(A(30),1.8); braam(A(30),1.2)
# proof: triumphant
R=[c for c in CH if c['style']=='roll'][0]
ost(R['a'],CK(32)['a'],1.2,notes=('D3','D3','A3','D3','F3','D3','C4','D3'),dense=4)
for j,nm in enumerate(R['names']): (braam if j in (0,6) else tick)(nm['a']-.02,.75 if j in (0,6) else .85); s.hit('snare_2',nm['a']-.02,.6)
ost(A(33),A(36),1.,notes=('D3','A3','D4','A3','F3','C4','F4','C4'),dense=4); pad(A(33),A(36),['D4','F4','A4','D5'],'violins',.38)
for j in range(8): s.note('trumpet',['D4','F4','A4','D5'][j%4],A(33)+.5+j*.15,.2,.45)
s.note('trumpet','D5',A(34),2.,.5); s.note('trumpet','F5',A(35),2.5,.5); tick(A(34),.6); tick(A(35),.6)
tick(A(36),.7); braam(CK(37)['words'][3]['a'],.8); ost(A(36),A(39),1.,dense=4); riser(A(38),1.0); braam(A(38),.9)
# logo
L0=A(39); braam(L0,1.2); s.chord('piano',['D2','A2','D3','F3','A3','D4'],L0,5,.8); s.chord('violins',['D4','F4','A4'],L0,5.5,.5); s.note('cellos','D2',L0,5.5,.7)
for j,q in enumerate(['A4','D5','F5','A5']): s.note('trumpet',q,L0+.9+j*.2,.9 if j<3 else 3.0,.6)
s.master(os.path.join(W,'music.wav'),duck=.45)
m,sr=sf.read(os.path.join(W,'music.wav')); v,vsr=sf.read(os.path.join(W,'voice.wav'))
if vsr!=sr:
  import subprocess; subprocess.run(f'ffmpeg -y -loglevel error -i {os.path.join(W,"voice.wav")} -ar {sr} {os.path.join(W,"voice_sr.wav")}',shell=True); v,_=sf.read(os.path.join(W,'voice_sr.wav'))
n=int(DUR*sr); m=np.pad(m,((0,max(0,n-len(m))),(0,0)))[:n]; v=np.pad(v,(0,max(0,n-len(v))))[:n]
env=np.abs(v); k=int(.12*sr); env=np.convolve(env,np.ones(k)/k,'same'); env=np.clip(env/(np.percentile(env[env>1e-4],60)+1e-9),0,1)
r=np.exp(-1/(.3*sr)); g=np.zeros_like(env); y=0
for i in range(len(env)):
  y = env[i] if env[i]>y else r*y+(1-r)*env[i]; g[i]=y
g=np.concatenate([g[int(.04*sr):],np.zeros(int(.04*sr))]); g=np.maximum(g,np.concatenate([np.zeros(int(.04*sr)),g[:-int(.04*sr)]]))
duck=10**(-14*np.clip(g*1.5,0,1)/20); vr=v/np.sqrt(np.mean(v[np.abs(v)>1e-4]**2)); mr=m/np.sqrt(np.mean(m**2))
MG=0.75
mix=mr*duck[:,None]*MG+np.stack([vr,vr],1)
sf.write(os.path.join(W,'mix.wav'),(mix/np.abs(mix).max()*.9).astype(np.float32),sr)
mm=(mr*duck[:,None]*MG).mean(1); on=g>.5
print('v/m dB',20*np.log10(np.sqrt(np.mean(vr[on]**2))/np.sqrt(np.mean(mm[on]**2))))
