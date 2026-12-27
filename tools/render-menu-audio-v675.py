"""Render original ZombieZero menu cues; only NumPy, SciPy and FFmpeg required."""
from pathlib import Path
import subprocess, tempfile, wave
import numpy as np
from scipy.signal import butter, sosfilt

RATE=44100
TAU=2*np.pi
OUT=Path(__file__).resolve().parents[1]/'dist/assets/menu-audio-v675'
# Explicit A, A', B and turnaround arrangements. Offsets are in sixteenth notes.
# Each chord carries a separate bass root, independent of its upper voicing.
TRKS={
'title': (148,.03,'brass',[
 (41,[57,60,64,67]),(37,[53,56,60,65]),(44,[55,60,63,70]),(39,[55,58,62,65]),
 (41,[57,60,64,67]),(37,[53,56,60,65]),(46,[56,60,62,65]),(48,[58,64,67,72]),
 (34,[53,56,60,65]),(39,[55,58,62,65]),(44,[55,60,63,67]),(41,[57,60,64,67]),
 (37,[56,60,63,65]),(39,[55,58,62,65]),(48,[58,64,67,72]),(48,[58,61,64,69])],[
 '0:77:3 4:72:2 7:75:2 10:77:3 14:84:2','2:80:2 6:77:2 9:75:2 12:72:3',
 '0:72:3 4:75:2 7:79:2 10:77:4','1:74:2 4:77:3 8:82:3 12:79:3',
 '0:77:3 4:72:2 7:75:2 10:77:3 14:84:2','2:87:2 6:84:2 9:80:2 12:77:3',
 '0:82:2 3:84:2 6:86:2 9:89:3','0:88:3 5:84:2 8:82:2 12:79:2',
 '0:77:6 8:80:5','0:79:5 7:77:2 10:74:3','0:75:3 5:79:3 10:84:4','0:81:6 8:84:4',
 '0:80:2 3:77:2 6:75:2 9:72:4','0:79:2 3:82:3 7:86:2 10:89:3','0:88:3 5:84:2 8:82:3','0:85:3 7:79:2 10:76:3']),
'garage':(121,.23,'keys',[
 (40,[55,59,62,66]),(45,[55,59,61,66]),(38,[54,57,61,64]),(47,[57,63,66,72]),
 (40,[55,59,62,66]),(43,[55,59,62,69]),(45,[55,61,64,71]),(47,[57,63,67,73]),
 (36,[55,59,62,64]),(38,[54,57,60,64]),(43,[55,59,62,66]),(47,[57,63,66,72]),
 (40,[55,59,62,66]),(45,[55,61,64,71]),(38,[54,57,61,64]),(47,[57,63,66,72])],[
 '2:67:2 5:71:2 8:74:4 14:71:1','3:73:2 6:69:3 12:66:3',
 '1:69:3 6:73:2 10:76:3','2:75:2 5:72:2 9:66:3',
 '2:67:2 5:71:2 8:74:4 14:78:1','3:79:2 6:74:2 12:71:3',
 '1:73:3 6:76:2 10:71:4','2:75:2 5:73:2 10:69:3',
 '0:76:5 8:79:3','1:78:3 6:76:2 10:72:3','2:71:2 6:74:4','1:75:3 6:78:2 10:81:3',
 '2:79:2 5:78:2 8:74:3 13:71:2','3:73:3 8:76:2 12:71:2',
 '1:69:3 6:66:2 10:64:4','2:63:3 6:66:2 9:72:3']),
'upgrade':(138,.05,'wire',[
 (45,[52,55,59,60]),(41,[52,55,57,60]),(36,[52,55,59,62]),(43,[55,57,62,65]),
 (45,[52,55,59,60]),(41,[52,55,57,60]),(38,[53,57,60,64]),(40,[56,59,62,65]),
 (41,[52,57,60,67]),(43,[53,57,59,62]),(45,[52,55,60,64]),(45,[52,59,62,67]),
 (38,[53,57,60,64]),(41,[52,57,60,67]),(40,[56,59,62,65]),(40,[56,59,62,65])],[
 '0:69:3 5:76:2 8:79:2 11:76:3','2:72:2 6:77:3 12:76:2','0:67:1 3:71:2 6:74:3 12:79:2','2:77:2 6:74:2 10:72:3',
 '0:69:3 5:76:2 8:79:2 11:84:3','2:81:2 6:77:3 12:76:2','1:74:2 5:77:2 9:81:3','1:80:2 4:77:2 8:76:4',
 '0:81:5 8:84:3','0:79:4 6:74:2 10:77:4','0:76:4 7:79:2 11:84:3','2:83:2 6:79:2 10:74:4',
 '0:77:2 4:81:2 7:84:4','0:84:2 4:81:2 7:77:2 11:76:2','0:80:3 5:77:2 8:74:3','2:71:2 6:68:2 10:64:3']),
'claw':(154,.15,'bell',[
 (48,[55,59,62,64]),(45,[55,60,64,71]),(41,[53,57,60,64]),(43,[53,57,59,64]),
 (48,[55,59,62,64]),(45,[55,60,64,71]),(50,[53,57,60,64]),(43,[53,58,59,64]),
 (41,[53,57,60,64]),(42,[57,60,63,66]),(43,[52,55,59,60]),(45,[55,60,64,71]),
 (50,[53,57,60,64]),(43,[53,59,62,64]),(48,[55,60,62,64]),(43,[53,57,59,63])],[
 '0:84:2 3:79:2 6:76:2 8:79:2 11:84:2 14:86:1','1:88:2 4:84:2 8:83:2 12:81:3',
 '0:81:2 3:84:2 6:89:2 9:88:2 12:84:2','0:83:2 4:81:2 8:79:3 13:76:2',
 '0:84:2 3:79:2 6:76:2 8:79:2 11:84:2 14:86:1','1:88:2 4:91:2 8:88:2 12:84:3',
 '0:86:2 3:84:2 6:81:2 9:77:2 12:81:2','0:82:2 4:83:2 8:79:3 13:76:2',
 '0:77:2 4:81:2 7:84:3 12:88:2','0:78:2 4:81:2 7:84:3 12:90:2','0:79:3 7:84:2 11:88:3','0:93:3 5:88:2 8:84:3',
 '0:89:2 3:86:2 6:81:2 9:84:3','0:83:2 3:86:2 6:91:2 9:88:3','0:84:2 4:88:2 7:91:3 12:84:2','0:87:2 4:83:2 8:79:2 11:75:2'])
}

def render(name, spec, dest):
    bpm,swing,voice,chords,hooks=spec
    step=60/bpm/4
    samples=round(step*16*len(chords)*RATE)
    rng=np.random.default_rng(675+list(TRKS).index(name))
    stems={k:np.zeros((samples,2),dtype=np.float32) for k in ['drums','bass','harmony','lead']}
    def put(dst,x,t,pan=0):
        l=np.cos((pan+1)*np.pi/4);r=np.sin((pan+1)*np.pi/4)
        start=round(t*RATE)%samples;n=min(len(x),samples-start)
        dst[start:start+n]+=x[:n,None]*[l,r]
        if n<len(x): dst[:len(x)-n]+=x[n:,None]*[l,r]
    def grid(bar,i): return (bar*16+i+(swing if i%2 else 0))*step
    def note(stem,kind,midi,t,d,g,pan=0):
        u=np.arange(round((d+.105)*RATE))/RATE;ph=TAU*440*2**((midi-69)/12)*u
        hold=np.maximum(0,u-d);att=np.minimum(1,u/(.014 if kind=='pad' else .005))
        release=np.exp(-hold/(.028 if kind in ('keys','bell','wire','bass') else .034))
        if kind=='brass':
            a=.18+1.35*np.exp(-u*12);v=.64*np.sin(ph+a*np.sin(ph*2))+.20*np.sin(ph*1.004)+.16*np.sin(ph*.997)
        elif kind=='keys':
            v=np.sin(ph+(.18+1.6*np.exp(-u*13))*np.sin(2*ph))*.78+np.sin(ph*3.006)*.16*np.exp(-u*9)
            att*=.34+.66*np.exp(-u*4.5)
        elif kind=='bell':
            v=.66*np.sin(ph+1.5*np.exp(-u*22)*np.sin(ph*2))+.25*np.sin(ph*3.01)*np.exp(-u*24)+.09*np.sin(ph*4.42)*np.exp(-u*17)
            att*=np.exp(-u*4.2)
        elif kind=='wire':
            v=.63*np.sin(ph+1.45*np.exp(-u*11)*np.sin(ph))+.22*np.sin(ph*2+.7*np.sin(ph*3))+.15*np.sin(ph*1.003)
            att*=.38+.62*np.exp(-u*6.2)
        elif kind=='bass':
            v=.64*np.sin(ph)+.24*np.sin(2*ph)+.12*np.sin(ph+1.35*np.exp(-u*11)*np.sin(3*ph))
            att*=.52+.48*np.exp(-u*6.0)
        else:
            v=.68*np.sin(ph)+.24*np.sin(ph*2.001)+.08*np.sin(ph*3)
        x=v*att*release*g
        x[-140:]*=np.linspace(1,0,140)
        put(stems[stem],x,t,pan)
        if stem=='lead' and kind!='keys':put(stems[stem],x*.12,t+step*3,-.53 if pan>0 else .58)
    sn=butter(2,[850,10500],btype='bandpass',fs=RATE,output='sos')
    hh=butter(2,5700,btype='highpass',fs=RATE,output='sos')
    def drum(kind,t,vel=1,pan=0):
        u=np.arange(round(RATE*(.23 if kind in ['kick','snare','open'] else .095)))/RATE
        n=rng.normal(0,1,len(u)); edge=np.minimum(u/.0018,1)
        if kind=='kick':
            phase=TAU*(53*u+93*.029*(1-np.exp(-u/.029)))
            x=.76*np.sin(phase)*np.exp(-u*23)+.10*np.sin(phase*2)*np.exp(-u*34)+.08*n*np.exp(-u*280)
        elif kind=='snare':
            hat=sosfilt(sn,n)
            clap=sum(np.where(u>=delay,np.exp(-np.maximum(0,u-delay)*125),0) for delay in [.0,.010,.022])
            x=hat*(.39*np.exp(-u*27)+.15*clap)+.20*np.sin(TAU*(175*u+1.2*(1-np.exp(-u/.03))))*np.exp(-u*47)
        elif kind=='tom':
            x=np.sin(TAU*(124*u+1.6*(1-np.exp(-u/.022))))*.44*np.exp(-u*39)+sosfilt(sn,n)*.16*np.exp(-u*80)
        else:
            x=sosfilt(hh,n)*.31*np.exp(-u*(24 if kind=='open' else 67))
        put(stems['drums'],x*edge*vel,t,pan)
    groove={
      'title':([0,3,8,10,14],[0,3,6,8,11,14],[2,7,10,15]),
      'garage':([0,6,10],[0,3,6,8,10,13,15],[2,5,9,13]),
      'upgrade':([0,4,8,11,12],[0,2,4,7,8,10,12,15],[2,6,10,14]),
      'claw':([0,4,7,8,12,14],[0,3,6,8,11,14],[2,6,10,13])
    }[name]
    for b,(root,keys) in enumerate(chords):
        kick,basspos,stabs=groove
        for q in kick: drum('kick',grid(b,q),.70 if q in [0,8] else .52)
        for q in [4,12]: drum('snare',grid(b,q),.42 if name=='garage' else .59,.025)
        for q in ([2,5,7,10,13,15] if name=='garage' else [2,3,6,7,10,11,14,15]):
            drum('open' if q in [6,14] else 'hat',grid(b,q),.23 if q%2 else .46,(-.34 if q%2 else .32))
        if b%4==3:
            for j,q in enumerate([13,14,15]): drum('tom',grid(b,q),.35+j*.10,-.28+j*.24)
        for j,q in enumerate(basspos):
            n=[0,0,7,12,0,7,0,12][j]
            if q>=14 and b%2: n=chords[(b+1)%len(chords)][0]-root+(1 if name=='garage' else -1)
            note('bass','bass',root+n,grid(b,q),step*(1.85 if j%3==0 else .87),.39 if j%3==0 else .29)
        for q in stabs:
            if name=='upgrade':
                n=keys[((q//4)+b)%4];note('harmony','wire',n+12,grid(b,q),step*.70,.105,(-.4 if q<8 else .4))
            for j,n in enumerate(keys):
                kind='pad' if name in ('title','upgrade') else 'keys' if name=='garage' else 'bell'
                note('harmony',kind,n,grid(b,q)+j*(.005 if name=='garage' else .003),step*(1.12 if b%4==3 else 1.55),(.069 if q<10 else .054),[-.52,-.24,.22,.50][j])
        # The bridge changes melodic register and orchestration, not just the chord.
        if 8<=b<12:
            for j,n in enumerate(keys):note('harmony','pad',n,grid(b,0),step*10,.064,(-1)**j*.48)
        for j,event in enumerate(hooks[b].split()):
            q,n,d=map(int,event.split(':'))
            t=grid(b,q); amp=.23 if name=='claw' else .29
            note('lead',voice,n,t,d*step*.87,amp*(1 if j==0 else .86),.12)
            if name=='title' and (j==0 or (b<8 and d>=3)):
                note('lead','brass',n-12,t+.005,d*step*.68,.115,-.28)
            if name=='claw' and j==0: note('lead','bell',n-12,t+.009,d*step,.10,-.32)
    mix=.94*stems['drums']+.82*stems['bass']+.83*stems['harmony']+.91*stems['lead']
    # Remove DC/sub rumble and tame peaks without a long reverb tail.
    mix=sosfilt(butter(2,45,btype='highpass',fs=RATE,output='sos'),np.concatenate([mix[-RATE//4:],mix]),axis=0)[RATE//4:]
    mix=np.tanh(mix*1.30)
    mix*=.86/np.max(np.abs(mix))
    # Very short edge conditioning keeps MP3 decoder seams click-free.
    mix[:96]*=np.linspace(0,1,96)[:,None];mix[-96:]*=np.linspace(1,0,96)[:,None]
    with tempfile.TemporaryDirectory() as folder:
        pcm=Path(folder)/'loop.wav'
        with wave.open(str(pcm),'wb') as w:
            w.setparams((2,2,RATE,0,'NONE','not compressed'));w.writeframes(np.int16(np.clip(mix,-1,1)*32767).tobytes())
        subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(pcm),'-c:a','libmp3lame','-b:a','72k',str(dest)],check=True)
        print(name, f'{samples/RATE:.2f}s',dest.stat().st_size,flush=True)

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    for name,spec in TRKS.items():render(name,spec,OUT/(name+'.mp3'))
