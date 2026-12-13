from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[1] / "src" / "art"
SR = 32000
rng = np.random.default_rng(37210)

def timbre(note, duration, voice):
    t = np.arange(int(SR*duration)) / SR
    phase = t * (2 * np.pi * 440 * 2 ** ((note-69)/12))
    tail = np.clip((duration-t)*6,0,1)
    if voice=="keys":
        a = np.sin(phase+.7*np.exp(-3*t)*np.sin(phase*2.002)) + .21*np.cos(2*phase) + .06*np.sin(phase*3)
        b = np.sin(phase*1.001+.17*np.sin(3*t))
        return (.73*a+.34*b)*np.minimum(1,t*100)*np.exp(-1.48*t)*tail
    if voice=="pad":
        return (.47*np.sin(phase*1.003)+.45*np.sin(phase*.997)+.22*np.sin(phase*2))*np.minimum(1,t/.7)*np.minimum(1,(duration-t)/1.4)
    if voice=="bass":
        return (np.sin(phase)+.24*np.sin(phase*2)+.064*np.sin(phase*3))*np.minimum(1,t*25)*np.exp(-.78*t)*tail
    if voice=="pluck":
        return (.75*np.sin(phase+.42*np.exp(-t*7)*np.sin(phase*2))+.31*np.sin(phase*1.003)+.14*np.sin(phase*3.01))*np.minimum(1,t*80)*np.exp(-3*t)*tail
    if voice=="kick":
        return np.sin(2*np.pi*(47*t+3*(1-np.exp(-50*t))))*np.exp(-10*t)*np.minimum(1,t*300)
    if voice=="snare":
        noise=sosfilt(butter(2,[600,6200],btype='bandpass',fs=SR,output='sos'),rng.standard_normal(len(t)))
        return (noise+.28*np.sin(200*2*np.pi*t))*np.exp(-15*t)*np.minimum(1,t*200)
    return sosfilt(butter(2,6700,btype='highpass',fs=SR,output='sos'),rng.standard_normal(len(t)))*np.exp(-32*t)*np.minimum(1,t*400)

def render(name,bpm,transpose,progression,motif,seed):
    bars=48
    beat=60/bpm
    total=bars*beat*4
    music=np.zeros(int(SR*total))
    drums=np.zeros_like(music)
    def add(at,note,length,amount,voice):
        output=drums if voice in ('kick','hat','snare','bass') else music
        offset=int(at*beat*SR)
        if offset>=len(output):return
        wave=timbre(note+transpose,length*beat,voice)
        count=min(len(output)-offset,len(wave))
        output[offset:offset+count]+=wave[:count]*amount
    for bar in range(bars):
        base=bar*4
        chord=progression[(bar+seed)%len(progression)]
        part=bar//8
        for j,n in enumerate(chord):
            add(base+.028*j,n,3.6,.144 if j!=0 else .11,'keys')
            if bar>=2:add(base+j*.038,n,5.5,.048,'pad')
        if part not in (0,5) and bar%4!=3:
            for j,n in enumerate(chord[1:]):
                add(base+2.54+.024*j,n,1.4,.049,'keys')
        if 4<=bar<=45:
            add(base,chord[0]-12,2.9,.34,'bass')
            add(base+3,chord[0]-12,1.0,.178,'bass')
        if 7<=bar<44 and (part!=3 or bar>=28):
            for kick in ([0,1.54,2.76] if bar%2==1 else [0,2.04]):
                add(base+kick,0,.7,.40,'kick')
            for j in [1,3]:
                add(base+j+.028,0,.6,.118,'snare')
            for j in range(8):
                add(base+j*.5+(.048 if j%2 else .007),0,.4,.042 if j%2 else .023,'hat')
        if part in (0,1,2,3,4,5) and bar%8!=7 and bar<46:
            notes=motif[bar%len(motif)]
            for j,n in enumerate(notes):
                if n is None:continue
                if part in (0,3,5) and j%2:continue
                add(base+j*.5+(.035 if j%2 else 0),n,2.4,.124 if part!=3 else .084,'pluck' if part!=2 else 'keys')
                if part==4 and j%4==0:add(base+j*.5,n+12,1.8,.04,'pluck')
    dry=music.copy()
    for seconds,level in [(beat*.75,.152),(beat*1.5,.082),(.035,.084),(.093,.067)]:
        d=int(seconds*SR)
        music[d:]+=dry[:-d]*level
    for s in [.127,.159,.189,.219,.239,.301]:
        delay=int(s*SR)
        for repeat in range(1,11):
            music[delay*repeat:]+=dry[:-delay*repeat]*(.036*.73**(repeat-1))
    mix=np.tanh((music+drums)*1.23)
    ramp=SR*5
    mix[-ramp:]*=np.linspace(1,0,ramp)
    mix[:int(SR*.16)]*=np.linspace(0,1,int(SR*.16))
    pcm=(mix/max(abs(mix))*.89).astype('<f4')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','64k','-map_metadata','-1',str(ROOT/(name+'.mp3'))],input=pcm.tobytes(),check=True)
    print(name,total)
if __name__=='__main__':
    render("violet",80,0,[[48,55,59,64,67],[45,52,55,60,64],[41,48,55,57,64],[43,50,55,59,62]],
           [[76,None,79,76,74,None,71,None],[72,71,69,None,None,67,72,None],[69,None,72,76,79,None,76,72],[71,None,74,None,None,None,67,None]],0)
    render("shore",96,2,[[41,48,52,57,60],[43,50,55,59,62],[40,47,52,55,59],[45,52,55,60,64]],
           [[69,72,76,None,74,72,69,None],[67,None,71,74,None,72,71,67],[64,67,71,74,76,None,71,None],[72,71,69,None,None,None,67,None]],0)
    render("bloom",72,-3,[[48,55,59,64,67],[47,50,55,59,62],[45,52,55,60,64],[41,48,52,57,60]],
           [[79,None,76,None,72,71,67,None],[74,None,None,71,67,None,71,None],[69,72,76,None,79,None,76,None],[77,None,76,72,69,None,67,None]],2)
