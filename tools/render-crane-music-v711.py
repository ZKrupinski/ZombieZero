"""Render the original ZombieZero claw-machine theme (NumPy, SciPy, FFmpeg)."""
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np
from scipy.signal import butter, sosfilt

RATE, BPM = 44100, 162
TAU = 2 * np.pi
STEP = 60 / BPM / 4
# Bright A section / rising answer / turnaround. Notes: step, MIDI, length.
BARS = [
    (48, (60, 64, 67, 74), ((0,76,3),(3,79,2),(6,81,1),(8,84,2),(11,79,2),(14,76,1))),
    (45, (60, 64, 67, 71), ((0,72,2),(3,76,2),(6,79,1),(8,81,3),(12,79,2),(15,76,1))),
    (41, (57, 60, 64, 67), ((0,77,3),(3,81,2),(6,84,1),(9,88,2),(12,84,2),(15,81,1))),
    (43, (59, 62, 65, 69), ((0,79,2),(2,74,2),(5,77,2),(8,81,2),(11,79,1),(13,74,1),(15,71,1))),
    (48, (60, 64, 67, 74), ((0,76,3),(3,79,2),(6,81,1),(8,84,2),(11,88,2),(14,84,1))),
    (45, (60, 64, 67, 71), ((0,81,2),(3,84,2),(6,88,1),(8,91,3),(12,88,2),(15,84,1))),
    (50, (57, 60, 65, 69), ((0,86,3),(4,81,2),(7,77,1),(8,81,3),(12,84,2))),
    (43, (59, 62, 65, 69), ((0,83,3),(4,86,2),(7,89,1),(8,88,2),(10,86,2),(13,79,2))),
    (41, (57, 60, 64, 67), ((1,81,2),(4,84,3),(8,88,3),(12,89,2),(15,88,1))),
    (42, (57, 60, 63, 66), ((0,87,3),(4,84,2),(7,81,1),(9,78,3),(13,81,2))),
    (43, (55, 60, 64, 69), ((0,79,2),(2,84,2),(5,88,3),(9,91,3),(13,88,2))),
    (43, (55, 59, 62, 65), ((0,86,2),(3,89,2),(6,86,2),(8,83,2),(10,79,2),(12,77,2),(14,74,2))),
]
N = round(RATE * STEP * 16 * len(BARS))
rng = np.random.default_rng(711)
mix = np.zeros((N, 2), np.float64)
bp = butter(2, (960, 8300), btype='bandpass', fs=RATE, output='sos')
hp = butter(2, 5800, btype='highpass', fs=RATE, output='sos')


def place(x, at, pan=0):
    pos = round(at*RATE) % N
    n = min(len(x), N-pos)
    lr = np.sqrt([.5-.5*pan, .5+.5*pan])
    mix[pos:pos+n] += x[:n, None] * lr
    if n < len(x):
        mix[:len(x)-n] += x[n:, None] * lr


def note(kind, n, at, duration, gain, pan=0, echo=False):
    t = np.arange(round(RATE*(duration+.075)))/RATE
    f = 440 * 2**((n-69)/12)
    p = TAU*f*t
    atk = np.minimum(1,t/.004)
    rel = np.exp(-np.maximum(0,t-duration)/.016)
    if kind == 'lead':
        # Arcade reed with short bright modulation and rounded sustain.
        x = .69*np.sin(p+.65*np.exp(-t*8)*np.sin(2*p))+.23*np.sin(p*2+.37)+.08*np.sin(p*3+.4)
        envelope = .59+.41*np.exp(-t*11)
    elif kind == 'bass':
        x = .57*np.sin(p)+.31*np.sin(2*p)+.09*np.sin(3*p)+.03*np.sin(5*p)
        envelope = .67+.33*np.exp(-t*16)
    else:
        x = .76*np.sin(p+(1.32*np.exp(-t*15))*np.sin(p*2))+.20*np.sin(2*p+.21)+.04*np.sin(p*4.03)
        envelope = np.exp(-t*7)
    x *= gain*atk*rel*envelope
    x[-96:] *= np.linspace(1,0,96)
    place(x, at, pan)
    if echo:
        place(x*.10, at+STEP*3, -pan-.3)


def hit(kind, at, gain=1, pan=0):
    t = np.arange(round(RATE*.20))/RATE
    noise = rng.normal(0,1,len(t))
    if kind == 'kick':
        p = TAU*(57*t+95*.022*(1-np.exp(-t/.022)))
        x = .81*np.sin(p)*np.exp(-t*27)+.15*np.sin(2*p)*np.exp(-t*35)+.06*noise*np.exp(-t*210)
    elif kind == 'clap':
        bursts = sum(np.where(t>=d,np.exp(-np.maximum(0,t-d)*150),0) for d in (0,.011,.021))
        x = sosfilt(bp,noise)*(.23*np.exp(-t*34)+.18*bursts)+.21*np.sin(TAU*183*t)*np.exp(-t*45)
    elif kind == 'pop':
        x = .52*np.sin(TAU*(130*t+.7*(1-np.exp(-t/.023))))*np.exp(-t*55)
    else:
        x = sosfilt(hp,noise)*.42*np.exp(-t*(37 if kind=='open' else 87))
    place(x*gain*np.minimum(1,t/.0015),at,pan)


for b, (root, chord, hook) in enumerate(BARS):
    def at(q):
        return (16*b+q+(.12 if q%2 else 0))*STEP
    kick = (0, 6, 8, 11) if b%4==1 else (0, 4, 8, 12, 14) if b%4==3 else (0, 7, 8, 12)
    for q in kick:
        hit('kick',at(q),.73 if q in (0,8) else .52)
    for q in (4,12):
        hit('clap',at(q),.70,.03)
    for q in (2,3,6,7,10,11,14,15):
        hit('open' if q in (6,14) else 'hat',at(q),.29 if q%2 else .44,.33 if q%2 else -.26)
    if b%4==3:
        for q in (13,14,15):
            hit('pop',at(q),.34+(q-13)*.1,(q-14)*.3)
    for j,q in enumerate((0,3,6,8,10,13,15)):
        nn = root + (0,12,7,0,12,7,12)[j]
        if q==15 and b%2:
            nn = BARS[(b+1)%len(BARS)][0]+12-2
        note('bass',nn,at(q),STEP*(1.95 if q in (0,8) else .79),.40 if q in (0,8) else .27)
    for q in ((2,5,10,14) if b%2 else (2,6,10,13)):
        for j,n in enumerate(chord):
            note('keys',n,at(q)+j*.0018,STEP*1.08,.084 if j<3 else .067,(-.45,-.15,.17,.48)[j])
    for j,(q,n,d) in enumerate(hook):
        duration = STEP*d*.89
        note('lead',n,at(q),duration,.35 if j==0 else .28,.09,True)
        if d>=3 or (b%4==3 and j==0):
            note('keys',n-12,at(q)+.003,duration*.8,.14,-.21)

# Tame peaks without burying the hook or snare. Apply the filter across the seam.
mix = sosfilt(butter(2,44,btype='highpass',fs=RATE,output='sos'),np.concatenate((mix[-6000:],mix)),axis=0)[6000:]
mix = np.tanh(mix*1.43)
mix *= .88 / np.max(np.abs(mix))
mix[:96] *= np.linspace(0,1,96)[:,None]
mix[-96:] *= np.linspace(1,0,96)[:,None]
out = Path(__file__).resolve().parents[1]/'dist/assets/crane-audio-v711/claw.mp3'
out.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    pcm = Path(tmp)/'theme.wav'
    with wave.open(str(pcm),'wb') as w:
        w.setparams((2,2,RATE,0,'NONE','not compressed'))
        w.writeframes((mix*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(pcm),'-c:a','libmp3lame','-b:a','64k',str(out)],check=True)
print(f'{N/RATE:.2f}s, {out.stat().st_size} bytes')
