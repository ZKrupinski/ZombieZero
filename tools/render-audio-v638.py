#!/usr/bin/env python3
"""Original ZombieZero cabinet score. Requires numpy, scipy, FFmpeg with libmp3lame."""
import math, subprocess, tempfile, wave
from pathlib import Path
import numpy as np
from scipy import signal

RATE=44100
DEST=Path(__file__).resolve().parent
TAU=2*np.pi
def hz(n): return 440*2**((n-69)/12)
def lp(x,f): return signal.sosfilt(signal.butter(2,f/RATE*2,output='sos'),x)
def hp(x,f): return signal.sosfilt(signal.butter(2,f/RATE*2,'highpass',output='sos'),x)
def env(t,a,dec,hold,rel,length):
    return np.minimum(t/a,1)*((1-hold)*np.exp(-np.maximum(0,t-a)/dec)+hold)*np.clip((length-t)/rel,0,1)
class Mix:
    def __init__(self,bpm,beats,seed=100,loop=True):
        self.beat=60/bpm; self.frames=round(RATE*beats*self.beat)
        self.x=np.zeros((self.frames,2),dtype=np.float64); self.rng=np.random.default_rng(seed)
        self.loop=loop
    def put(self,b,x,gain=1,pan=0):
        pos=round(b*self.beat*RATE); y=np.column_stack((x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)))*gain
        if self.loop:
            pos%=len(self.x)
            n=len(self.x)-pos
            self.x[pos:pos+len(y)]+=y[:n]
            if len(y)>n: self.x[:len(y)-n]+=y[n:]
        elif pos<len(self.x):
            n=min(len(y),len(self.x)-pos); self.x[pos:pos+n]+=y[:n]
    def voice(self,b,n,dur,v=.2,c='lead',pan=0,echo=0):
        length=dur*self.beat
        t=np.arange(round(RATE*length))/RATE
        p=TAU*hz(n)*t; s=np.sin
        if c=='sub':
            x=(s(p)+.23*s(2*p)+.12*s(3*p)+.06*s(4*p))*env(t,.006,.09,.55,.025,length)
        elif c=='funk':
            x=(s(p+.56*np.exp(-t*20)*s(2*p))+.17*s(2*p)+.08*s(4*p))*env(t,.003,.068,.22,.024,length)
        elif c=='brass':
            x=(s(p)+.42*s(2*p+.04)+.20*s(3*p)+.13*s(4*p)+.07*s(5*p))*env(t,.022,.09,.60,.037,length)
        elif c=='chord':
            x=(s(p)+.29*s(2*p)+.11*s(3*p)+.085*s(5*p))*env(t,.004,.063,.20,.023,length)
        elif c=='glass':
            x=(s(p+.23*s(2*p))+.34*s(2.006*p)*np.exp(-t*10)+.14*s(3.021*p)*np.exp(-t*15))*env(t,.005,.12,.14,.045,length)
        elif c=='plink':
            x=(s(p+.65*np.exp(-t*14)*s(2*p))+.13*s(3*p)*np.exp(-t*8))*env(t,.002,.073,.09,.026,length)
        elif c=='tape':
            x=(s(p+.16*s(TAU*5.7*t))+.18*s(2*p)+.10*s(3*p))*env(t,.016,.22,.38,.065,length)
        else: # Band-limited chip lead, blended with a solid fundamental.
            x=(s(p+.21*s(TAU*5.8*t))+.29*s(3*p)+.13*s(5*p)+.06*s(7*p))*env(t,.006,.12,.60,.026,length)
        self.put(b,x,v,pan)
        if echo:
            self.put(b+.375,x,v*echo,-pan*.7+.28)
            self.put(b+.75,x,v*echo*.38,-.39)
    def drum(self,b,k,v=1,pan=0):
        l={'kick':.235,'clap':.22,'hat':.058,'open':.125,'rim':.09,'shaker':.063,'tom':.16,'ride':.30}[k]
        t=np.arange(round(RATE*l))/RATE
        w=self.rng.uniform(-1,1,len(t))
        if k=='kick':
            ph=TAU*(52*t+91*.021*(1-np.exp(-t/.021)))
            x=(np.sin(ph)*np.exp(-t*18)+.24*np.sin(ph*2)*np.exp(-t*33))*.9+.18*hp(w,1700)*np.exp(-t*170)
            x*=np.minimum(t/.002,1)
        elif k=='clap':
            n=lp(hp(w,950),9200)
            slap=sum(np.where(t>=u,np.exp(-np.maximum(t-u,0)*r),0) for u,r in [(0,125),(.009,160),(.018,165)])
            x=n*(.45*slap+.28*np.exp(-t*21))+.11*np.sin(TAU*186*t)*np.exp(-t*37)
        elif k=='rim':
            x=.42*np.sin(TAU*870*t)*np.exp(-t*68)+.25*np.sin(TAU*322*t)*np.exp(-t*43)+.28*hp(w,1600)*np.exp(-t*56)
        elif k=='tom':
            x=.54*np.sin(TAU*(114*t+91*.028*(1-np.exp(-t/.028))))*np.exp(-t*24)+.21*hp(w,900)*np.exp(-t*80)
        else:
            dec={'hat':65,'open':34,'shaker':51,'ride':15}[k]; n=lp(hp(w,4200 if k=='shaker' else 5600),12800)
            x=n*np.exp(-t*dec)*np.minimum(t/(.009 if k=='shaker' else .002),1)
            if k=='ride': x+=.05*np.sin(TAU*2457*t)*np.exp(-t*18)
        self.put(b,x*np.minimum(t/.001,1)*np.clip((l-t)/.009,0,1),v,pan)
    def export(self,name):
        x=self.x
        # Keep frequencies below 36 Hz out of phone speakers. Periodic filter start:
        # prime from the end, not from silence, so the loop splice stays clean.
        x=np.column_stack([hp(np.concatenate((x[-RATE//5:,i],x[:,i])) if self.loop else x[:,i],36)[-self.frames:] for i in range(2)])
        if self.loop:
            # Put the seam just before the first downbeat, and taper the splice.
            # This keeps the kick/clap onset intact and works even in MP3 decoders
            # that expand priming when seeking.
            x=np.roll(x,round(.040*RATE),axis=0)
            splice=round(.010*RATE)
            blend=(.5-.5*np.cos(np.linspace(0,np.pi,splice)))[:,None]
            x[:splice]*=blend
            x[-splice:]*=blend[::-1]
        if not self.loop:
            fade=min(RATE//4,len(x)//3); x[-fade:]*=np.linspace(1,0,fade)[:,None]
        # Gentle soft knee preserves transients while taming music collisions.
        x=.9*np.tanh(x/.9)
        rms=np.sqrt(np.mean(x*x)); x*=min(.75/max(np.max(np.abs(x)),1e-9),.133/max(rms,1e-9))
        with tempfile.TemporaryDirectory() as td:
            raw=Path(td)/'track.wav'
            with wave.open(str(raw),'wb') as f:
                f.setnchannels(2);f.setsampwidth(2);f.setframerate(RATE);f.writeframes((x*32766).astype('<i2').tobytes())
            subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(raw),'-codec:a','libmp3lame','-b:a','72k','-joint_stereo','1',
                '-metadata','title='+name.replace('-',' ').title(),'-metadata','artist=ZombieZero Original Score',str(DEST/(name+'.mp3'))],check=True)
        return len(x)/RATE,20*np.log10(np.max(np.abs(x))),20*np.log10(np.sqrt(np.mean(x*x)))

# Each phrase is a distinct arrangement, not the same theme transposed.
# Voicings are written for each chord to avoid block-root doubling.
tracks={
 'title':dict(bpm=132,ch=[(45,60,64,67,71),(41,57,60,64,67),(48,59,62,64,67),(43,59,62,65,69)],
   melody=[[(.26,76,.34),(.76,79,.45),(1.51,81,.62),(2.51,84,.44),(3.26,83,.43)],[(0,81,.52),(.75,79,.39),(1.5,76,.55),(2.5,72,.39),(3,74,.58)],[(0,79,.4),(.75,84,.57),(1.5,83,.49),(2.5,79,.43),(3.25,76,.54)],[(0,77,.4),(.76,81,.35),(1.51,79,.73),(2.76,74,.42),(3.26,76,.46)]],inst='lead',bass='funk',feel='floor'),
 'upgrade':dict(bpm=114,ch=[(40,59,62,66,67),(43,59,62,66,69),(45,60,64,67,71),(47,57,63,66,71)],
   melody=[[(.58,71,.34),(1.1,74,.27),(1.72,76,.60),(2.82,78,.32),(3.42,76,.43)],[(.1,74,.58),(1.35,71,.33),(2.12,69,.29),(2.62,71,.43),(3.34,74,.43)],[(.56,76,.53),(1.62,79,.51),(2.6,83,.33),(3.25,81,.51)],[(.12,78,.66),(1.22,75,.34),(1.83,71,.63),(3.1,78,.46)]],inst='glass',bass='funk',feel='garage'),
 'garage':dict(bpm=104,ch=[(48,58,62,64,67),(45,55,60,64,67),(41,57,60,64,69),(43,57,62,65,71)],
   melody=[[(.12,67,.36),(.65,70,.28),(1.2,72,.68),(2.5,74,.33),(3.1,72,.62)],[(.25,72,.42),(1,69,.3),(1.52,67,.68),(2.8,64,.37),(3.36,67,.43)],[(.1,69,.61),(.95,72,.36),(1.52,76,.62),(2.74,77,.43),(3.38,76,.35)],[(.16,74,.49),(.91,71,.35),(1.62,67,.58),(2.58,69,.37),(3.18,71,.52)]],inst='brass',bass='funk',feel='break'),
 'claw':dict(bpm=123,ch=[(53,60,65,69,72),(50,57,62,65,69),(46,58,62,65,74),(48,58,64,67,72)],
   melody=[[(0,77,.28),(.5,81,.30),(1,84,.47),(1.75,81,.29),(2.25,86,.32),(2.75,84,.30),(3.5,81,.39)],[(.1,77,.31),(.58,74,.31),(1.1,81,.57),(2,79,.28),(2.5,77,.32),(3.25,74,.48)],[(0,77,.30),(.5,82,.30),(1,86,.5),(1.83,89,.30),(2.35,86,.30),(2.85,84,.38),(3.5,82,.38)],[(0,79,.29),(.58,76,.29),(1.19,82,.46),(2.12,81,.34),(2.64,79,.34),(3.25,76,.59)]],inst='plink',bass='funk',feel='cab'),
 'comic':dict(bpm=102,ch=[(50,60,65,69,72),(46,57,60,65,69),(43,58,62,65,69),(45,55,61,64,71)],
   melody=[[(.32,74,.33),(.86,77,.30),(1.66,81,.62),(2.78,77,.34),(3.41,72,.43)],[(.14,69,.59),(1.29,72,.50),(2.3,77,.39),(3.08,76,.48)],[(.24,74,.54),(1.22,70,.3),(2.12,67,.48),(3.14,70,.59)],[(.08,73,.43),(.88,76,.39),(1.68,79,.64),(2.72,76,.29),(3.39,73,.44)]],inst='tape',bass='sub',feel='comic'),
}

beats={
'floor':([0,1,2,3],[1,3],[.5,1.5,2.5,3.5],[(0,0,.52),(.75,0,.27),(1.5,12,.32),(2.25,0,.32),(2.75,7,.30),(3.5,12,.31)]),
'garage':([0,1.73,2.57,3.48],[1.02,3.04],[.27,.75,1.51,2.25,2.75,3.53],[(0,0,.62),(.83,12,.32),(1.63,0,.34),(2.44,7,.30),(3.1,0,.32),(3.68,12,.29)]),
'break':([0,.74,1.72,2.56,3.56],[1.035,3.035],[.25,.74,1.52,2.26,2.76,3.5],[(0,0,.52),(.66,0,.32),(1.35,7,.31),(1.91,12,.29),(2.55,0,.44),(3.4,7,.40)]),
'cab':([0,.76,2,2.73],[1.015,3.015],[.48,1.48,2.48,3.48],[(0,0,.38),(.53,12,.31),(1.05,7,.39),(1.62,12,.30),(2.1,0,.39),(2.64,12,.32),(3.15,7,.33),(3.64,12,.27)]),
'comic':([0,2.48],[1.51,3.19],[.72,1.76,2.68,3.66],[(0,0,.65),(1.29,7,.32),(2.08,0,.57),(3.22,12,.35)]),
}
def loop(name, spec, seed):
    m=Mix(spec['bpm'],32,seed)
    feel=spec['feel']; kicks,claps,hats,bass=beats[feel]
    for j in range(8):
        bar=j*4; root,*notes=spec['ch'][j%4]
        soften=j in (4,5)
        for t in kicks:
            if not(soften and t in (1,3)):
                m.drum(bar+t,'kick',(.44 if feel=='comic' else .69)*(.80 if soften and t else 1))
        for t in claps:
            m.drum(bar+t,'rim' if feel=='comic' else 'clap',.28 if feel=='comic' else (.50 if not soften else .39),.09)
            if feel in ('floor','break'):m.drum(bar+t+.019,'clap',.13,-.34)
        for i,t in enumerate(hats):
            m.drum(bar+t,'open' if i==len(hats)-1 and not soften and j%2==1 else 'hat',.18 if i%2 else .25,(-1)**i*.34)
            if feel!='comic':m.drum(bar+t+.237,'shaker',.16 if i%2 else .14,(-1)**(i+1)*.53)
        for i,(t,n,d) in enumerate(bass):
            m.voice(bar+t,root+n,d,.32 if i%2==0 else .23,spec['bass'])
        rhythm=([.5,1.5,2.5,3.5] if feel in ('floor','cab') else [.48,1.27,2.60,3.25])
        if soften: rhythm=rhythm[::2]
        for i,t in enumerate(rhythm):
            for k,n in enumerate(notes):
                m.voice(bar+t+k*.012,n,.44 if feel!='comic' else .78,(.1 if feel=='comic' else .13)/1.65,'tape' if feel=='comic' else 'chord',(-.63,-.32,.36,.67)[k])
        for i,(t,n,d) in enumerate(spec['melody'][j%4]):
            if soften and i%2==1: continue
            if j>=6 and i==len(spec['melody'][j%4])-1 and name in ('title','claw'):n+=5
            m.voice(bar+t,n,d,.22 if name=='comic' else .28,spec['inst'],.05,.27 if name in ('title','comic','upgrade') else .19)
            if j>=6 and i%2==0 and name!='comic':m.voice(bar+t+.013,n-12,d*.73,.10,'glass' if name=='claw' else 'chord',-.30)
        if j in (3,7):
            for i,t in enumerate((3.11,3.36,3.62,3.81)):
                m.drum(bar+t,'tom' if i<3 else 'rim',.18+i*.04,(-1)**i*.34)
            m.drum(bar+3.95,'ride',.15,.49)
        elif j in (1,5):
            m.voice(bar+3.48,notes[2]+12,.38,.082,'glass',-.46,.17)
    return m.export(name)

def stinger(name):
    bpm,beats,chords,phrase,drums={
     'stage-start':(144,4,[(0,[48,60,67,72]),(1,[45,60,64,69]),(2,[43,59,62,67]),(2.78,[48,60,64,67,72])],[(0,72),(.47,76),(.94,79),(1.43,81),(1.91,83),(2.42,86),(2.77,84)],[(0,'kick'),(1,'clap'),(1.5,'tom'),(2,'tom'),(2.5,'clap'),(2.78,'kick')]),
     'clear':(142,8,[(0,[48,60,64,67]),(1.5,[45,60,64,69]),(2.75,[41,57,60,65]),(4,[43,59,62,67]),(5.5,[48,60,64,67,71])],[(0,76),(.43,79),(.92,84),(1.5,88),(2.05,84),(2.77,89),(3.34,88),(4,86),(4.45,83),(5,86),(5.5,84),(6,91)],[(0,'kick'),(1,'clap'),(1.5,'kick'),(2.75,'tom'),(4,'kick'),(4.75,'clap'),(5.5,'kick'),(5.5,'ride')]),
     'game-over':(112,6,[(0,[45,57,60,64]),(1.4,[41,57,60,65]),(2.6,[40,56,59,62]),(3.6,[45,57,60,64,71])],[(0,81),(.52,79),(1.07,76),(1.61,72),(2.24,71),(2.8,68),(3.6,69),(4.38,64)],[(0,'kick'),(.72,'rim'),(1.4,'tom'),(2.6,'tom'),(3.6,'kick')])
    }[name]
    m=Mix(bpm,beats,802,loop=False)
    for b,ns in chords:
        m.voice(b,ns[0],min(.92,beats-b),.30,'sub')
        for i,n in enumerate(ns[1:]):m.voice(b+i*.015,n,min(.85 if b<3 else 1.7,beats-b-.08),.112,'chord' if name=='game-over' else 'brass',(-.54,-.18,.22,.52)[i],.12)
    for i,(b,n) in enumerate(phrase):
        m.voice(b,n,min((1.18 if i==len(phrase)-1 else .48),beats-b-.04),.29,'glass' if name=='game-over' else 'lead',.03,.21)
    for b,k in drums:m.drum(b,k,.69 if k=='kick' else .46,.17 if k=='ride' else 0)
    return m.export(name)
if __name__=='__main__':
    for i,(n,s) in enumerate(tracks.items()):print(n,loop(n,s,150+i),flush=True)
    for n in ('stage-start','clear','game-over'):print(n,stinger(n),flush=True)
