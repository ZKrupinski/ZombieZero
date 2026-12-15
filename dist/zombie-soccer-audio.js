/* Original nonverbal arcade Foley. Generate a small, deterministic sound bank
   once per match session. No downloads, voice samples or per-frame synthesis. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ZZSoccerAudio=api;
})(globalThis,function(){
 'use strict';
 const RATE=24000,TAU=Math.PI*2;
 const fit=x=>Math.max(0,Math.min(1,x)),mix=(a,b,x)=>a+(b-a)*x,smooth=x=>{x=fit(x);return x*x*(3-2*x);};
 const noise=seed=>()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/2147483648-1;};
 const env=(t,d,a,b)=>smooth(t/a)*smooth((d-t)/b);
 const band=(hz,width)=>{let y=0,z=0;const r=Math.exp(-Math.PI*width/RATE),a=2*r*Math.cos(TAU*hz/RATE);
  return x=>{const v=(1-r)*x+a*y-r*r*z;z=y;y=v;return v;};};
 function clip(rateData,level){
  let peak=0;for(const c of rateData)for(const x of c)peak=Math.max(peak,Math.abs(x));
  return rateData.map(c=>Float32Array.from(c,x=>x*level/(peak||1)));
 }
 // Cast-specific, fictional kid voices. The two banks differ in vowel,
 // articulation and timing as well as pitch; both use a light vocal source.
 const EFFORTS=Object.freeze({
  ace:'effortBoy',mechanic:'effortBoy',zero:'effortBoy',riot:'effortBoy',
  ruby:'effortGirl',liam:'effortGirl',scarlet:'effortGirl',luna:'effortGirl',
  bunny:'effortGirl',yuki:'effortGirl',peach:'effortGirl'
 });
 function effortCueForHero(id){
  return Object.hasOwn(EFFORTS,id)?EFFORTS[id]:null;
 }
 function childEffort(girl,variant){
  const rand=noise((girl?817:463)+variant*71);
  const d=(girl?[.174,.203,.156,.192]:[.194,.169,.216,.182])[variant];
  const f0=(girl?[356,378,348,367]:[255,277,268,284])[variant];
  const data=new Float32Array(Math.ceil(d*RATE));
  // Boy: rounded /hʌ/ opens into a clipped /a/. Girl: front /jɛ/
  // opens into /a/ with a lighter, quicker onset and brighter resonance.
  const resonances=(girl?[470,850,1810,2490,3370]:[410,792,1320,1850,2910])
   .map((hz,i)=>band(hz+i*(variant-1)*16,[135,158,205,260,410][i]));
  const breathBand=band(girl?2560:1820,1020);
  let ph=.11+Math.abs(rand())*.5,old=0;
  const onset=girl?.011:.020,end=girl?.037:.044;
  for(let i=0;i<data.length;i++){
   const t=i/RATE,u=t/d,open=smooth((u-(girl?.09:.17))/(girl?.26:.32));
   const bend=girl?(.18*Math.sin(Math.PI*Math.min(1,u*1.5))-.17*u):
    (.155*smooth(u/.22)-.25*smooth((u-.48)/.52));
   const f=f0*(1+bend+.012*Math.sin(TAU*t*(girl?8.4:7.1)));
   ph=(ph+f/RATE)%1;
   const aperture=girl?.49:.42;
   const pulse=ph<aperture?Math.sin(Math.PI*ph/aperture)**(girl?1.38:1.65):0;
   const air=breathBand(rand()),aspiration=Math.exp(-t/(girl?.025:.034));
   const sing=smooth((t-onset)/.016)*(1-smooth((u-.84)/.16));
   const voiced=(pulse-old)*sing;old=pulse;
   const src=voiced+air*(.025+.15*aspiration+.043*smooth((u-.77)/.23));
   const [closed,wide,central,front,shine]=resonances.map(q=>q(src));
   data[i]=env(t,d,.012,end)*(closed*(.58-.49*open)+wide*(.22+.67*open)+
    central*(girl?.22+.40*open:.61+.13*open)+front*(girl?.63-.35*open:.18+.23*open)+
    shine*(girl?.32:.19)+air*aspiration*(girl?.24:.33)+voiced*.26);
  }
  return clip([data],girl?.69:.72);
 }
 function whistle(){
  const random=noise(661),data=new Float32Array(Math.ceil(.38*RATE));
  const wind=band(2750,850);let p=0,q=0;
  for(let i=0;i<data.length;i++){
   const t=i/RATE,second=t>=.203,u=second?t-.203:t,d=second?.134:.158;
   if(u>d)continue;
   const f=(second?2560:2315)+118*smooth(u/.024)-71*u/d+23*Math.sin(TAU*t*48);
   p+=TAU*f/RATE;q+=TAU*(f*1.083+24*Math.sin(TAU*t*21))/RATE;
   const flutter=.85+.15*Math.sin(TAU*43*t);
   data[i]=env(u,d,.015,.048)*flutter*(.79*Math.sin(p)+.28*Math.sin(q)+.12*Math.sin(p*2)+.29*wind(random()));
  }
  return clip([data],.66);
 }
 // Cartoon yelps, not throat rattle: a clean pitched reed bends between
 // “oo” and “eh/ah” and a tiny rubber chirp moves with the syllable.
 function cartoon(d,f0,seed,chant=false){
  const random=noise(seed),result=new Float32Array(Math.ceil(d*RATE));
  const oo=band(495,140),eh=band(890,220),ah=band(1510,375),reed=band(2080,440);
  const bow=seed%3;let p=0,q=0,prev=0;
  for(let i=0;i<result.length;i++){
   const t=i/RATE,u=t/d,open=smooth((u-.20)/.36);
   const scoop=chant?.40:.62+bow*.11;
   const bend=1+scoop*Math.sin(Math.PI*Math.min(1,u*(chant?1:1.37)))-(chant?.12:.24)*u;
   const wobble=1+.019*Math.sin(TAU*t*(chant?6.6:10.5));
   const f=f0*bend*wobble;p=(p+f/RATE)%1;q+=(f*2.02)/RATE;
   const pulse=p<.40?Math.sin(Math.PI*p/.40)**1.65:0;
   const buzz=(pulse-prev)*.84+.018*random();prev=pulse;
   const nasal=oo(buzz)*(1-.50*open)+eh(buzz)*(.40+.60*open)+ah(buzz)*(.20+.75*open)+reed(buzz)*.17;
   const hop=env(t,d,.018,chant?.145:.071);
   const accent=Math.sin(TAU*q)*.15*Math.exp(-u*(chant?5:3.6));
   result[i]=hop*(nasal+.18*Math.sin(TAU*p)+accent);
  }
  return result;
 }
 // One stereo cue: score-line crossing, a dry net strike, then the stands.
 // Bake the vocal banks, room reflections and impact into the same voice
 // so multiball goals cannot pile up separate sub hits and long cheers.
 const GOAL_CONTACT_SECONDS=.095;
 // Rounded "oo", then two playful "woh" scoops. Keeping the vowels
 // in sync lets the chant survive the layered voices and small speakers.
 const CHANT_RATE=8000;
 const harmonicScale=Float64Array.from({length:20},(_,i)=>1/Math.sqrt(i+1));
 function chantVoice(f0,seed){
  const rand=noise(seed),d=1.48,a=new Float32Array(Math.round(d*CHANT_RATE));
  const syllables=[[0,.31],[.37,.29],[.72,.76]];
  const scale=1+rand()*.12,weights=new Float64Array(20);
  const res=(hz,center,width)=>1/(1+((hz-center)/width)**2);
  let phase=rand()*TAU;
  for(const [k,[start,len]] of syllables.entries()){
   const i0=Math.round(start*CHANT_RATE),end=Math.min(a.length,i0+Math.round(len*CHANT_RATE));
   for(let i=i0;i<end;i++){
    const t=(i-i0)/CHANT_RATE,u=t/len;
    const open=k===0?.09:smooth((u-.039)/.18)*(1-.34*smooth((u-.64)/.36));
    const bend=.81+.30*smooth(u/.23)-(k===2?.36:.17)*smooth((u-.28)/.72);
    const f=f0*(bend+.027*Math.sin(TAU*(5.1*t+seed*.17)));
    phase=(phase+TAU*f/CHANT_RATE)%TAU;
    // Formants change slowly; update coefficients every 8 samples.
    // Harmonic recurrence replaces 20 cosine calls per sample.
    if((i-i0)%8===0){
     const f1=(310+250*open)*scale,f2=(765+350*open)*scale;
     for(let h=1;h<=weights.length;h++){
      const hz=h*f;
      weights[h-1]=(.12+1.25*res(hz,f1,105)+.78*res(hz,f2,140)+.16*res(hz,2350*scale,290))*harmonicScale[h-1]*smooth((3600-hz)/850);
     }
    }
    const fundamental=Math.cos(phase+.12),twice=2*fundamental;
    let last=1,current=fundamental,voice=0;
    for(const weight of weights){
     voice+=current*weight;
     const next=twice*current-last;last=current;current=next;
    }
    a[i]=voice*env(t,len,k?.028:.046,k===2?.23:.075)*(k===2?1:k===1?.86:.64);
   }
  }
  return a;
 }
 function crowd(away){
  const d=away?2.12:2.35,n=Math.ceil(d*RATE),left=new Float32Array(n),right=new Float32Array(n),rand=noise(away?533:882);
  const contact=Math.round(GOAL_CONTACT_SECONDS*RATE),onset=contact+Math.round(.045*RATE);
  const attackNoise=band(1840,1700),meshNoise=band(3460,2280);
  for(let i=contact;i<contact+.22*RATE;i++){
   const t=(i-contact)/RATE;
   // A dense kick with enough upper harmonics and mesh snap to read on a phone.
   const pop=smooth(t/.002)*Math.exp(-t*32);
   const body=pop*(1.08*Math.sin(TAU*(59*t+.63*(1-Math.exp(-t*62))))+
    .39*Math.sin(TAU*176*t));
   const snap=smooth(t/.0015)*Math.exp(-t*76)*(.65*attackNoise(rand())+.39*meshNoise(rand()));
   left[i]+=body+snap;right[i]+=body+snap;
  }
  // A front row leads, and off-centre voices answer just behind them.
  // No continuous noise bed or claps: between syllables the choir breathes.
  const pitches=away?[128,148,172,201,112,191,155,224]:[142,166,191,224,121,205,153,246];
  const pans=[-.31,.27,-.83,.86,-.56,.58,-.16,.17];
  const delays=[0,.017,.030,.043,.057,.068,.081,.098];
  for(let i=0;i<pitches.length;i++){
   const v=chantVoice(pitches[i],811+i*91),pan=pans[i];
   const start=onset+Math.round(delays[i]*RATE);
   const l=Math.sqrt(.5-pan*.5),r=Math.sqrt(.5+pan*.5);
   const gain=(i<2?.47:i<4?.37:.22)*(away?.93:1);
   const early=Math.round((.033+i*.003)*RATE),late=Math.round((.102+i*.007)*RATE);
   for(let k=start;k<n;k++){
    const j=(k-start)*CHANT_RATE/RATE,at=j|0;
    if(at>=v.length-1)break;
    const x=mix(v[at],v[at+1],j-at)*gain;
    left[k]+=x*l;right[k]+=x*r;
    if(k+early<n){left[k+early]+=x*r*.17;right[k+early]+=x*l*.17;}
    if(k+late<n){left[k+late]+=x*l*.095;right[k+late]+=x*r*.095;}
   }
  }
  // Soft compression keeps the net transient audible over a dense crowd
  // without digital clipping. Leave headroom for the other match sounds.
  for(let i=0;i<n;i++){
   const fade=smooth((n-1-i)/(.19*RATE));
   left[i]=Math.tanh(left[i]*.90)*fade;right[i]=Math.tanh(right[i]*.90)*fade;
  }
  return clip([left,right],away?.69:.78);
 }
 const variants=(count,fn)=>Array.from({length:count},(_,i)=>fn(i));
 function build(ac){
  const put=ch=>{const b=ac.createBuffer(ch.length,ch[0].length,RATE);ch.forEach((c,i)=>b.copyToChannel(c,i));return b;};
  return {
   whistle:[put(whistle())],
   crowd:[put(crowd(false))],
   away:[put(crowd(true))],
   groan:variants(6,i=>put(clip([cartoon(.16+i*.017,196+i*18,191+i)],.68))),
   effortBoy:variants(4,i=>put(childEffort(false,i))),
   effortGirl:variants(4,i=>put(childEffort(true,i)))
  };
 }
 return {build,effortCueForHero,GOAL_CONTACT_SECONDS};
});
