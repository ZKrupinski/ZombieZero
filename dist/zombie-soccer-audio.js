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
  const bank=Array.from({length:9},(_,i)=>cartoon(.66+(i%4)*.115,(away?147:173)+i*16,95+i*23,true));
  const washL=band(780,1020),washR=band(870,1090),airL=band(2700,2400),airR=band(3140,2620);
  for(let i=onset;i<n;i++){
   const t=(i-onset)/RATE,v=env(t,d-onset/RATE,.18,.37)*(.44+.56*Math.exp(-t*.63));
   left[i]+=v*(.54*washL(rand())+.26*airL(rand()));
   right[i]+=v*(.54*washR(rand())+.26*airR(rand()));
  }
  for(let i=0;i<34;i++){
   const wave=i<17?0:i<29?1:2;
   const start=onset+Math.round(([.007,.24,.69][wave]+Math.abs(rand())*[.18,.29,.39][wave])*RATE);
   const speed=.79+.43*Math.abs(rand()),pan=rand()*.98;
   const v=bank[i%bank.length],l=Math.sqrt(.5-pan*.5),r=Math.sqrt(.5+pan*.5);
   const gain=[.58,.44,.23][wave]*(.73+.27*Math.abs(rand()));
   const early=Math.round((.038+Math.abs(rand())*.054)*RATE),late=Math.round((.111+Math.abs(rand())*.076)*RATE);
   for(let j=0,k=start;j<v.length-1&&k<n;j+=speed,k++){
    const index=j|0,x=mix(v[index],v[index+1],j-index)*gain;
    left[k]+=x*l;right[k]+=x*r;
    if(k+early<n){left[k+early]+=x*r*.26;right[k+early]+=x*l*.26;}
    if(k+late<n){left[k+late]+=x*l*.16;right[k+late]+=x*r*.16;}
   }
  }
  for(let j=0;j<20;j++){
   const start=onset+Math.round((.16+Math.abs(rand())*1.45)*RATE),pan=rand()*.8;
   const clap=band(1320+Math.abs(rand())*960,1370);
   for(let k=0;k<.048*RATE&&start+k<n;k++){
    const t=k/RATE,x=clap(rand())*smooth(t/.0017)*Math.exp(-75*t)*.54;
    left[start+k]+=x*(1-pan);right[start+k]+=x*(1+pan);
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
