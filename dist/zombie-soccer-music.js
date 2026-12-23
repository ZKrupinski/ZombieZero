/* Original v714 soccer arcade score. One deterministic stereo buffer, no network dependency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZSoccerMusic=api;})(globalThis,function soccerMusicFactory(){
 const RATE=24000,BPM=144,BEAT=60/BPM,BARS=16,LEVEL=.25,TAU=Math.PI*2;
 const hz=n=>440*2**((n-69)/12),clamp=x=>Math.max(0,Math.min(1,x));
 function render(ac){
  const length=Math.round(BARS*4*BEAT*RATE),l=new Float32Array(length),r=new Float32Array(length);
  let seed=714;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/2147483648-1;};
  function add(at,dur,pan,fn){
   const start=Math.round(at*BEAT*RATE),n=Math.min(Math.round(dur*RATE),length-start);
   const gl=Math.sqrt((1-pan)/2),gr=Math.sqrt((1+pan)/2);
   for(let i=0;i<n;i++){const x=fn(i/RATE);l[start+i]+=x*gl;r[start+i]+=x*gr;}
  }
  const notes=(at,d,n,vol,pan,kind)=>{
   const f=hz(n),end=d*BEAT;
   add(at,end,pan,t=>{
    const e=clamp(t/.008)*clamp((end-t)/.035)*Math.exp(-t*(kind==='bass'?2.8:4.4)),p=TAU*f*t;
    const wave=kind==='bass'?.78*Math.sin(p)+.28*Math.sin(2*p)+.10*Math.sin(3*p):
     kind==='lead'?.65*Math.sin(p)+.30*Math.sin(2*p)+.16*Math.sin(3*p)+.08*Math.sin(5*p):
     .80*Math.sin(p)+.22*Math.sin(2*p)+.08*Math.sin(3*p);
    return vol*e*wave;
   });
  };
  const chords=[[45,57,60,64],[41,53,57,60],[48,55,60,64],[43,55,59,62],[45,57,60,64],[41,53,57,60],[43,55,59,62],[40,52,56,59]];
  const melody=[[69,72,76,74,72,69,-1,64],[69,72,77,76,72,69,65,-1],[67,72,76,79,76,72,67,-1],[67,71,74,76,74,71,67,-1],[76,74,72,69,72,76,81,-1],[77,76,72,69,65,69,72,-1],[74,71,67,71,74,79,76,-1],[76,74,71,68,71,74,76,-1]];
  for(let bar=0;bar<BARS;bar++){
   const at=bar*4,ch=chords[bar%8];
   for(let b=0;b<4;b++){
    add(at+b,.19,0,t=>.82*clamp(t/.002)*Math.exp(-t*23)*Math.sin(TAU*(49*t+.95*(1-Math.exp(-t*57)))));
    if(b===1||b===3){let prev=0;add(at+b,.14,0,t=>{const z=rand(),h=z-prev*.82;prev=z;return .30*h*clamp(t/.002)*(Math.exp(-t*55)+.38*Math.exp(-Math.abs(t-.018)*110)+.32*Math.exp(-Math.abs(t-.030)*120));});}
   }
   for(let s=0;s<8;s++){
    let prev=0;const off=s%2===1;
    add(at+s*.5,off?.095:.045,off?.34:-.32,t=>{const z=rand(),h=z-prev;prev=z;return (off?.10:.055)*h*clamp(t/.002)*Math.exp(-t*(off?38:95));});
    notes(at+s*.5+.065,.38,ch[0]+(s===3||s===7?12:s===5?7:0),.25,0,'bass');
    if(off)for(let j=1;j<4;j++)notes(at+s*.5,.27,ch[j]+12,.075,(j-2)*.5,'chord');
    const lead=melody[bar%8][s];
    if(lead>=0&&(bar>=8||s%2===0||s===3))notes(at+s*.5,.39,lead+(bar>=8&&s===6?12:0),bar>=8?.15:.13,-.19,'lead');
   }
   if(bar%4===3)for(let s=0;s<3;s++){let prev=0;add(at+3.25+s*.25,.067,.22,t=>{const z=rand(),h=z-prev*.75;prev=z;return .12*h*clamp(t/.002)*Math.exp(-t*62);});}
  }
  for(let i=0;i<length;i++){l[i]=Math.tanh(l[i]*.84);r[i]=Math.tanh(r[i]*.84);}
  const b=ac.createBuffer(2,length,RATE);b.copyToChannel(l,0);b.copyToChannel(r,1);return b;
 }
 function create(ac){
  let buffer=null,voice=null,offset=0,duckUntil=0;
  function stop(reset=false){
   if(voice){const {source,gain,started}=voice;offset=(offset+Math.max(0,ac.currentTime-started))%buffer.duration;voice=null;
    try{gain.disconnect();source.stop();source.disconnect();}catch{}}
   duckUntil=0;if(reset)offset=0;
  }
  function sync(active){
   if(!active||ac.state!=='running'){if(voice)stop();return;}
   if(voice)return;
   buffer??=render(ac);
   const source=ac.createBufferSource(),gain=ac.createGain(),t=ac.currentTime;
   source.buffer=buffer;source.loop=true;gain.gain.value=0;gain.gain.setTargetAtTime(LEVEL,t,.035);
   source.connect(gain);gain.connect(ac.destination);source.start(t,offset);voice={source,gain,started:t};
  }
  function duck(seconds=1.9){
   if(!voice)return;
   const t=ac.currentTime,g=voice.gain.gain;duckUntil=Math.max(duckUntil,t+seconds);
   g.cancelScheduledValues(t);g.setTargetAtTime(LEVEL*.25,t,.022);g.setTargetAtTime(LEVEL,duckUntil,.18);
  }
  return {sync,stop,duck};
 }
 return {create,render,BPM,BARS};
});
