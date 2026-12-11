#!/usr/bin/env python3
"""ZombieZero v639 — original sample-free arcade score. NumPy, SciPy and FFmpeg/libmp3lame."""
from pathlib import Path
import math, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter,sosfilt
R=44100; T=2*np.pi; OUT=Path(__file__).resolve().parents[1]/'dist/assets/audio-v639'
def hz(k): return 440*2**((k-69)/12)
def lp(a,h): return sosfilt(butter(2,h,fs=R,output='sos'),a)
def hp(a,h): return sosfilt(butter(2,h,'high',fs=R,output='sos'),a)
def env(t,length,attack,decay,sustain,release):
 return np.minimum(t/attack,1)*(sustain+(1-sustain)*np.exp(-np.maximum(t-attack,0)/decay))*np.clip((length-t)/release,0,1)
class Score:
 def __init__(self,bpm,bars,seed,loop=True,beats=None):
  self.beat=60/bpm; self.n=round(R*self.beat*(beats or bars*4))
  self.rng=np.random.default_rng(seed); self.a=np.zeros((self.n,2)); self.loop=loop
  self.drums={}
  for k in ('kick','snare','clap','hat','open','rim','tom','ride','shaker','crash'):
   self.drums[k]=[self.perc(k),self.perc(k)]
 def mix(self,b,x,v=1,p=0):
  i=round(b*self.beat*R); y=x[:,None]*v*np.array([math.cos((p+1)*np.pi/4),math.sin((p+1)*np.pi/4)])
  if self.loop:
   i%=self.n; l=min(len(y),self.n-i);self.a[i:i+l]+=y[:l]
   if l<len(y):self.a[:len(y)-l]+=y[l:]
  elif i<self.n:
   l=min(len(y),self.n-i);self.a[i:i+l]+=y[:l]
 def perc(self,k):
  d={'kick':.21,'snare':.27,'clap':.24,'hat':.063,'open':.21,'rim':.080,'tom':.17,'ride':.36,'shaker':.085,'crash':.82}[k]
  t=np.arange(round(d*R))/R;s=np.sin
  w=self.rng.uniform(-1,1,len(t)); high=lp(hp(w,4800),14500)
  if k=='kick':
   p=T*(54*t+91*.019*(1-np.exp(-t/.019)))
   # Mid-bass harmonic, beater click and asymmetrically saturated body.
   x=.92*s(p)*np.exp(-t*21)+.33*s(2*p+.25)*np.exp(-t*32)+.16*s(3*p)*np.exp(-t*51)+.2*hp(w,1950)*np.exp(-t*180)
   x=1.12*np.tanh(x/1.12)
  elif k=='snare':
   z=hp(lp(w,10800),1050); u=T*(167*t+55*.013*(1-np.exp(-t/.013)))
   x=.85*z*np.exp(-t*18)+.31*s(u)*np.exp(-t*28)+.33*s(1.47*u)*np.exp(-t*43)+.18*hp(w,5400)*np.exp(-t*115)
  elif k=='clap':
   z=hp(lp(w,8500),840); p=np.zeros_like(t)
   for ds,g,damp in [(0,.52,150),(.007,.43,125),(.014,.35,100),(.023,.28,70)]:
    p+=np.where(t>=ds,g*np.exp(-np.maximum(0,t-ds)*damp),0)
   x=z*(p+.32*np.exp(-t*24))+.10*s(T*240*t)*np.exp(-t*38)
  elif k=='tom':
   u=T*(120*t+140*.021*(1-np.exp(-t/.021)));x=(.66*s(u)+.18*s(2.07*u))*np.exp(-t*29)+.14*high*np.exp(-t*94)
  elif k=='rim':
   x=(.36*s(T*950*t)+.23*s(T*641*t)+.13*s(T*1550*t))*np.exp(-t*56)+high*.31*np.exp(-t*118)
  elif k in ('ride','crash'):
   h=sum(s(t*T*f)*g for f,g in [(3093,.06),(4371,.03),(5384,.04),(6239,.05),(7013,.03),(8011,.05),(9100,.025)])
   x=(high*.64+h)*np.exp(-t*(6 if k=='crash' else 16))*np.minimum(t/.004,1)
  else:
   x=high*np.exp(-t*{'hat':71,'shaker':37,'open':25}[k])*np.minimum(t/(.006 if k=='shaker' else .0019),1)
  return x*np.minimum(t/.001,1)*np.clip((d-t)/.012,0,1)
 def d(self,b,k,v,p=0):
  self.mix(b,self.drums[k][self.rng.integers(2)],v,p)
 def note(self,b,k,d,v,voice,pan=0,echo=0):
  length=d*self.beat;t=np.arange(max(3,round(length*R)))/R;s=np.sin; p=T*hz(k)*t
  # Instruments designed to produce independently audible phone-speaker harmonics.
  if voice=='pickbass':
   x=(s(p+.2*s(2*p))+.40*s(2*p)+.21*s(3*p)+.13*s(4*p)+.08*s(5*p))*env(t,length,.003,.073,.32,.032)
  elif voice=='distbass':
   x=np.tanh((s(p)+.45*s(2*p+.35)+.24*s(3*p+.25)+.15*s(4*p))*1.15)*env(t,length,.006,.11,.48,.033)
  elif voice=='wub':
   n=s(p)+(.28+.22*s(T*9*t))*s(2*p)+.18*s(3*p+.4)+.14*s(4*p)
   x=np.tanh(n*1.5)*env(t,length,.004,.072,.53,.024)
  elif voice=='brass':
   # 4–7cent stacks, slightly overshot tongue at the attack.
   n=0
   for c in (-5,0,6):
    q=p*2**(c/1200)+.036*s(T*5*t)
    n+=(s(q)+.47*s(q*2)+.31*s(q*3+.3)+.16*s(q*4)+.11*s(q*5))/3
   x=n*env(t,length,.009,.11,.30,.040)+.095*hp(self.rng.uniform(-1,1,len(t)),1550)*np.exp(-t*72)
  elif voice=='organ':
   x=(s(p)+.52*s(2*p+.2)+.37*s(3*p)+.23*s(4*p)+.15*s(6*p)+.11*s(8*p))*env(t,length,.009,.15,.38,.027)
  elif voice=='chip':
   q=p+.042*s(T*6*t)
   x=(s(q)+.40*s(3*q)+.19*s(5*q+.4)+.11*s(7*q))*env(t,length,.003,.057,.47,.024)
  elif voice=='slide':
   q=p+T*hz(k)*.105*.016*np.exp(-t/.016)+.085*s(T*5.7*t)
   x=(s(q+.45*s(2*q))+.28*s(3*q)+.16*s(4*q)+.10*s(5*q))*env(t,length,.008,.081,.52,.042)
  elif voice=='clang':
   x=(s(p+.78*np.exp(-t*17)*s(2*p))+.25*s(2.007*p)+.14*s(3.015*p)*np.exp(-t*15))*env(t,length,.002,.065,.08,.028)
  elif voice=='marimba':
   x=(s(p)+.26*s(4.008*p)*np.exp(-t*18)+.24*s(2*p)*np.exp(-t*8)+.05*s(9.02*p)*np.exp(-t*23))*env(t,length,.002,.069,.10,.028)
  else: # Tightly voiced poly stab
   x=(s(p)+.28*s(2*p)+.16*s(3*p)+.09*s(5*p))*env(t,length,.004,.058,.25,.030)
  x=lp(x,7200 if voice in ('brass','chip','organ','slide','clang') else 5700)
  self.mix(b,x,v,pan)
  if echo:
   self.mix(b+.375,x,v*echo,(-pan-.30)*.7)
   if echo>.15:self.mix(b+.75,x,v*echo*.40,.46)
 def master(self,name):
  # Limiter follows only peaks above -5 dBFS; modest saturation and a broad
  # phone translation band replaces loudness tricks or dense reverb.
  x=self.a
  x=np.column_stack([hp(np.concatenate((x[-R//4:,i],x[:,i])) if self.loop else x[:,i],43)[-self.n:] for i in range(2)])
  band=np.column_stack([lp(hp(x[:,i],920),2740) for i in range(2)])
  x+=.16*band
  master=.91*np.tanh(x/.91)
  rms=np.sqrt(np.mean(master**2))
  master*=min(.79/np.abs(master).max(),.153/max(rms,.01))
  if self.loop:
   # A 40ms lead-in keeps the kick attack away from the coded seam. Only
   # a 12ms low-level taper near the seam; it never suppresses a downbeat.
   master=np.roll(master,round(.04*R),axis=0)
   z=min(round(.012*R),len(master)//5); e=(.5-.5*np.cos(np.linspace(0,np.pi,z)))[:,None]
   master[:z]*=e;master[-z:]*=e[::-1]
  else:
   z=min(round(.15*R),len(master)//5); master[-z:]*=(.5+.5*np.cos(np.linspace(0,np.pi,z)))[:,None]
  with tempfile.TemporaryDirectory() as temp:
   source=Path(temp)/'stereo.wav'
   with wave.open(str(source),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(R);f.writeframes((master*32766).astype('<i2').tobytes())
   tag=name.replace('-',' ').title()
   subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-c:a','libmp3lame','-b:a','80k','-joint_stereo','1','-metadata','title='+tag,'-metadata','artist=ZombieZero Original Score',str(OUT/(name+'.mp3'))],check=True)
  print(name,round(len(master)/R,3),flush=True)
# Rhythm cells: characteristic kick/snare/hat placement and bass movement separate the scenes.
STYLE={
 'club':([0,1,2,3],[1,3],[.21,.51,.76,1.52,2.24,2.52,2.80,3.50,3.76],[(.14,0,.36),(.66,12,.21),(1.22,0,.26),(1.62,7,.24),(2.19,0,.40),(2.75,12,.22),(3.17,7,.22),(3.63,12,.23)],[.02,.73,1.48,2.57,3.32]),
 'break':([0,.73,2.06,2.69],[1.01,3.02],[.24,.52,.76,1.47,1.8,2.25,2.57,2.83,3.52,3.74],[(0,0,.40),(.60,12,.28),(1.27,0,.25),(1.76,7,.28),(2.26,0,.40),(2.81,12,.24),(3.24,7,.25),(3.66,12,.24)],[0,.74,1.68,2.53,3.26]),
 'cab':([0,.62,1.74,2.07,2.78],[1.02,3.025],[.30,.56,1.26,1.55,2.29,2.60,3.28,3.55,3.82],[(0,0,.34),(.54,12,.24),(1.04,7,.29),(1.56,0,.26),(2.05,0,.33),(2.55,12,.26),(3.04,7,.27),(3.59,12,.27)],[0,.54,1.58,2.08,2.76,3.54]),
 'chase':([0,.64,2,2.75],[1.025,3.085],[.28,.56,1.57,1.85,2.28,2.57,3.61,3.85],[(0,0,.31),(.57,12,.25),(1.08,7,.28),(1.65,12,.27),(2.04,0,.37),(2.64,7,.29),(3.11,12,.42)],[0,.61,1.74,2.48,3.36]),
 'siege':([0,.34,1.55,2.04,2.77,3.64],[1.015,3.005],[.25,.49,.77,1.49,1.77,2.28,2.49,2.78,3.47,3.78],[(0,0,.23),(.33,0,.23),(.66,12,.20),(1.18,0,.24),(1.61,7,.25),(2.05,0,.38),(2.73,12,.24),(3.24,0,.25),(3.66,12,.23)],[0,.71,1.52,2.01,2.74,3.47]),
}
# Motif triples: beat offset, interval above fixed anchor, duration in beats.
# Separate hand-composed phrases; rests leave room for UI and combat transients.
M={
'claw':[
 [(0,12,.28),(.39,16,.17),(.65,19,.28),(1.14,24,.46),(1.81,19,.19),(2.10,21,.32),(2.73,26,.23),(3.29,24,.44)],
 [(0,21,.24),(.38,19,.2),(.66,17,.3),(1.16,16,.40),(1.82,19,.26),(2.42,21,.25),(2.83,24,.26),(3.56,22,.33)],
 [(0,19,.30),(.50,22,.22),(.83,24,.26),(1.35,26,.61),(2.32,29,.31),(2.79,26,.26),(3.34,24,.39)],
 [(0,21,.22),(.31,22,.22),(.63,24,.32),(1.2,28,.36),(1.76,26,.25),(2.26,24,.27),(2.83,22,.21),(3.25,19,.4)]],
'battle':[
 [(0,12,.45),(.64,12,.22),(1.22,19,.33),(1.71,17,.21),(2.04,19,.48),(2.73,21,.25),(3.2,24,.49)],
 [(0,21,.28),(.53,19,.29),(.99,17,.33),(1.52,14,.22),(2.06,17,.31),(2.66,21,.29),(3.15,19,.43)],
 [(0,19,.31),(.54,24,.23),(1.04,26,.22),(1.46,28,.32),(2.1,24,.46),(2.79,21,.22),(3.25,19,.4)],
 [(0,17,.23),(.48,19,.21),(1.04,22,.41),(1.79,21,.22),(2.19,19,.31),(2.72,14,.24),(3.25,16,.54)]],
'boss':[
 [(0,12,.42),(.62,13,.21),(1.18,12,.25),(1.68,19,.32),(2.10,18,.41),(2.72,15,.25),(3.31,12,.37)],
 [(0,15,.27),(.48,13,.26),(1.24,10,.39),(1.86,13,.25),(2.25,17,.48),(3.12,12,.41)],
 [(0,12,.26),(.46,19,.28),(.93,24,.27),(1.45,23,.43),(2.2,19,.45),(2.9,18,.27),(3.4,15,.31)],
 [(0,13,.36),(.61,17,.28),(1.17,20,.42),(1.81,18,.25),(2.30,15,.30),(2.84,13,.28),(3.32,11,.41)]],
'title':[
 [(0,12,.28),(.41,19,.24),(.76,24,.31),(1.42,21,.24),(1.87,19,.22),(2.25,24,.45),(2.93,28,.19),(3.25,26,.50)],
 [(0,24,.38),(.62,21,.29),(1.25,19,.33),(1.75,16,.26),(2.25,19,.39),(3.0,14,.22),(3.50,16,.37)],
 [(0,17,.31),(.5,21,.25),(.96,24,.28),(1.45,29,.43),(2.19,28,.36),(2.77,24,.30),(3.28,21,.50)],
 [(0,19,.34),(.56,22,.31),(1.21,21,.28),(1.7,19,.25),(2.15,14,.32),(2.78,17,.25),(3.3,19,.40)]],
'upgrade':[
 [(0,12,.19),(.34,19,.26),(.74,22,.31),(1.25,24,.7),(2.33,27,.20),(2.69,24,.26),(3.19,19,.39)],
 [(0,15,.31),(.61,22,.25),(1.06,26,.36),(1.68,24,.29),(2.39,22,.29),(2.93,19,.26),(3.48,22,.37)],
 [(0,17,.22),(.5,24,.3),(1.06,27,.22),(1.43,29,.48),(2.31,27,.32),(2.87,24,.24),(3.46,22,.35)],
 [(0,23,.28),(.52,19,.25),(1,14,.40),(1.73,19,.28),(2.31,26,.28),(2.86,24,.27),(3.36,23,.40)]],
'garage':[
 [(0,12,.40),(.74,16,.23),(1.2,19,.47),(1.88,21,.24),(2.29,19,.32),(2.92,16,.25),(3.5,12,.32)],
 [(0,17,.23),(.43,21,.32),(1.12,24,.48),(1.81,21,.27),(2.44,17,.27),(2.93,14,.22),(3.44,17,.36)],
 [(0,22,.43),(.74,19,.29),(1.25,16,.32),(1.88,19,.26),(2.37,22,.32),(2.93,24,.29),(3.51,26,.29)],
 [(0,24,.38),(.67,21,.28),(1.28,19,.42),(1.93,17,.23),(2.44,14,.27),(2.90,17,.32),(3.48,19,.34)]],
'comic':[
 [(0,12,.23),(.40,15,.23),(.78,19,.30),(1.26,18,.23),(1.72,15,.26),(2.23,19,.28),(2.83,22,.27),(3.35,24,.35)],
 [(0,20,.44),(.66,19,.22),(1.12,15,.24),(1.55,12,.27),(2.1,15,.43),(2.8,17,.25),(3.4,19,.37)],
 [(0,17,.38),(.65,20,.22),(1.04,24,.30),(1.58,26,.33),(2.3,24,.38),(2.95,20,.27),(3.47,17,.35)],
 [(0,16,.27),(.47,19,.27),(1.02,22,.36),(1.64,19,.25),(2.22,16,.22),(2.68,13,.26),(3.23,11,.46)]],
}
# Scene differences: tempo, bars, style, tonal anchor, specific voiced harmony, lead, comp, bass.
TRACK={
 'claw':(156,8,'cab',53,[(41,57,60,65,67),(48,58,64,67,72),(46,58,62,65,69),(43,59,62,65,67)],'clang','organ','pickbass'),
 'battle':(166,16,'break',50,[(38,57,60,65,69),(46,57,62,65,69),(43,58,62,65,70),(45,55,61,64,67)],'slide','brass','wub'),
 'boss':(172,16,'siege',47,[(35,54,57,62,64),(40,55,59,62,66),(36,55,59,64,67),(42,54,58,61,64)],'brass','stab','distbass'),
 'title':(153,8,'club',48,[(48,59,64,67,72),(45,60,64,67,71),(41,57,60,64,67),(43,59,62,65,69)],'chip','brass','pickbass'),
 'upgrade':(149,8,'break',48,[(48,58,62,63,67),(43,58,62,65,70),(41,56,60,63,67),(43,59,62,65,68)],'slide','stab','pickbass'),
 'garage':(148,8,'break',48,[(48,58,62,64,67),(41,57,60,63,67),(46,56,62,65,68),(43,57,59,62,65)],'brass','organ','pickbass'),
 'comic':(134,8,'chase',50,[(38,57,60,65,69),(46,57,60,65,69),(43,58,62,65,69),(45,55,61,64,67)],'marimba','stab','pickbass'),
}
def loop(name):
 bpm,bars,style,root,voicings,lead,comp,bass=TRACK[name]
 mix=Score(bpm,bars,list(TRACK).index(name)+639)
 kicks,snares,hats,bas,stabs=STYLE[style]
 for j in range(bars):
  b=4*j; phase=j%8; reprise=j>=8; breakpart=phase in (4,5)
  if phase==0:
   mix.d(b,'crash',.21 if name!='comic' else .06,.36)
  for i,k in enumerate(kicks):
   if not (breakpart and k in (.73,1,2.69,2.77,2.78,3.64)):
    mix.d(b+k,'kick',(.81 if name!='comic' else .61)*(1 if i==0 else .83))
  for i,s in enumerate(snares):
   mix.d(b+s,'clap',.59 if not breakpart else .42,-.10)
   mix.d(b+s+.003,'snare' if name!='comic' else 'rim',.46,.11)
   if not breakpart:mix.d(b+s-.21,'rim',.14,-.43)
  for i,t in enumerate(hats):
   mix.d(b+t,'open' if i in (3,7) and not breakpart else 'hat',.23 if i%2 else .14,(-1)**i*.38)
   if i%2 and not breakpart:mix.d(b+t+.12,'shaker',.14,(-1)**j*.47)
  low,*ch=voicings[j%4]
  if reprise and j in (10,11):low+=12
  for i,(t,n,d) in enumerate(bas):
   if breakpart and i in (1,4):continue
   mix.note(b+t,low+n,d,.36 if i%2==0 else .25,bass)
  for i,t in enumerate(stabs):
   if breakpart and i%2:continue
   for c,k in enumerate(ch):
    if name not in ('garage','boss') and i%2 and c==0:continue
    mix.note(b+t+c*.010,k,.28+(.085 if i==0 else .0),(.13 if name in ('title','garage','battle') else .11)*(.93 if i%2 else 1),comp,(-.63,-.26,.22,.62)[c])
  mot=M[name][j%4]
  for i,(t,n,d) in enumerate(mot):
   if breakpart and i in (2,4,6): continue
   pitch=root+n
   if reprise and j in (10,14) and i%3==2:pitch+=5
   inst='organ' if breakpart and name not in ('claw','comic') else lead
   mix.note(b+t,pitch,d,.32 if i%2==0 else .27,inst,.06,.18 if name in ('claw','upgrade') else .12)
   if i in (0,3,6) and not breakpart:
    mix.note(b+t+.007,pitch-12,d*.84,.12,'chip' if lead!='chip' else 'clang',-.32)
  if phase in (1,3,5,7):
   if phase==7:
    for i,t in enumerate((3.02,3.22,3.48,3.68,3.84)): mix.d(b+t,'tom' if i<3 else 'rim',.31+i*.065,(-1)**i*.29)
    if name not in ('comic','claw'):mix.d(b+3.92,'ride',.18,.48)
   else:
    for i,t in enumerate((2.86,3.15,3.68)):
     n=ch[(i+1)%4]+12
     mix.note(b+t,n,.23,.16,'marimba' if name=='comic' else 'clang',(-1)**i*.45,.12)
  elif phase==6:
   for i,t in enumerate((.32,1.51,2.79,3.80)):
    mix.note(b+t,ch[i]+12,.21,.13,'clang',(-1)**i*.39)
 return mix.master(name)
def sting(name):
 if name=='stage-start':
  bpm,beats,root=166,3.22,48
  melody=[(0,12,.27),(.27,19,.25),(.53,22,.23),(.80,24,.21),(1.05,22,.21),(1.30,24,.21),(1.55,27,.24),(1.84,29,.30),(2.21,24,.89)]
  harmony=[(0,[48,60,63,67],.47),(.80,[46,62,65,70],.54),(1.55,[43,62,65,70],.47),(2.21,[48,60,67,72],.88)]
  drums=[(0,'kick',.84),(.52,'rim',.47),(.80,'tom',.64),(1.30,'tom',.68),(1.83,'clap',.63),(1.87,'snare',.51),(2.21,'kick',.80),(2.21,'crash',.28)]
 elif name=='clear':
  bpm,beats,root=157,6.3,48
  melody=[(0,19,.36),(.46,24,.35),(.90,28,.41),(1.37,31,.64),(2.08,29,.34),(2.45,28,.30),(2.86,26,.44),(3.46,31,.42),(3.99,33,.34),(4.49,36,1.67)]
  harmony=[(0,[48,60,64,67],.84),(1.33,[45,60,64,67],.61),(2.12,[41,60,64,69],.52),(3.02,[43,59,62,67],1.06),(4.5,[48,60,64,67,71],1.7)]
  drums=[(0,'kick',.85),(.91,'clap',.57),(.95,'snare',.44),(1.35,'kick',.61),(2.05,'tom',.48),(2.75,'tom',.60),(3.00,'kick',.76),(3.93,'clap',.51),(4.5,'kick',.80),(4.5,'crash',.32),(5.01,'ride',.18)]
 else:
  bpm,beats,root=153,5.7,45
  melody=[(0,24,.37),(.51,22,.27),(.91,19,.36),(1.39,15,.37),(2.03,17,.29),(2.44,15,.28),(2.81,11,.41),(3.52,12,1.62),(4.33,7,.87)]
  harmony=[(0,[45,57,60,64],.64),(1.32,[41,57,60,65],.58),(2.08,[40,56,59,62],.84),(3.52,[45,57,60,64,69],1.5)]
  drums=[(0,'kick',.83),(0,'crash',.11),(.53,'rim',.42),(1.31,'snare',.48),(2.1,'kick',.69),(2.46,'tom',.46),(2.84,'tom',.56),(3.52,'kick',.78),(3.57,'clap',.42)]
 mix=Score(bpm,0,282,loop=False,beats=beats)
 for t,p,d in melody:
  voice='slide' if name!='clear' else 'brass'
  mix.note(t,root+p,d,.33,voice,.05,.17)
  if d>.34:mix.note(t+.01,root+p-12,d*.90,.14,'clang',-.33)
 for t,pitches,d in harmony:
  for i,n in enumerate(pitches):mix.note(t+i*.009,n,d,.26 if not i else .14,'distbass' if not i else ('brass' if name!='game-over' else 'organ'),0 if not i else [-.6,-.27,.3,.6][i-1])
 for t,k,v in drums:mix.d(t,k,v,.17 if k in ('crash','ride') else 0)
 return mix.master(name)
STINGS=('stage-start','clear','game-over')
if __name__=='__main__':
 for name in sys.argv[1:] or list(TRACK)+list(STINGS):
  (sting if name in STINGS else loop)(name)
