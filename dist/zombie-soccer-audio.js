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
 function voice(d,f0,seed,traits){
  const rand=noise(seed),samples=new Float32Array(Math.ceil(d*RATE));
  const [low,open,high,fall,grit]=traits;
  const resonators=[band(low,114),band(open,175),band(high,300),band(2930,490),band(580,380)];
  let ph=(1+rand())*.5,old=0,air=0;
  for(let i=0;i<samples.length;i++){
   const t=i/RATE,u=t/d,n=rand();
   const rattle=1+.027*Math.sin(TAU*t*(19+seed%9))+.043*Math.sin(TAU*t*(38+seed%11));
   const f=f0*(1+fall*Math.sin(Math.PI*Math.min(1,u*1.54))-.23*u+.025*Math.sin(TAU*t*6.6))*rattle;
   ph=(ph+f/RATE)%1;
   const glottal=ph<.36?Math.sin(Math.PI*ph/.36)**1.6+(.18*grit)*Math.sin(TAU*2*ph):0;
   const dx=glottal-old;old=glottal;air+=.075*(n-air);
   const breath=(n-air*.8)*(.015+grit*.09+.076*u);
   const throat=(dx+breath)*(1+.15*grit*Math.sin(TAU*32*t));
   const closed=resonators[0](throat),wide=resonators[1](throat),mouth=resonators[2](throat);
   const a=smooth((u-.10)/.42)*smooth((1-u)/.18);
   samples[i]=env(t,d,.022+d*.09,.067+d*.20)*
    (closed*(.80-.42*a)+wide*(.22+.64*a)+mouth*(.28+.37*a)+resonators[3](throat)*.17+resonators[4](breath)*.23);
  }
  return samples;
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
 function crowd(away){
  const d=away?1.48:1.82,n=Math.ceil(d*RATE),left=new Float32Array(n),right=new Float32Array(n),rand=noise(away?533:882);
  for(let i=0;i<16;i++){
   // Loose, overlapping “oo-WAA!” in two waves, not a single long groan.
   const lead=i<10,start=Math.floor(((lead?.018:.31)+Math.abs(rand())*(lead?.27:.22))*RATE);
   const duration=(lead?.62:.43)+Math.abs(rand())*(lead?.45:.37),pan=rand()*.89;
   const f0=(away?161:192)+Math.abs(rand())*(i%4===0?144:79);
   const v=cartoon(duration,f0,55+i+(away?70:0),true),l=Math.sqrt(.5-pan*.5),r=Math.sqrt(.5+pan*.5);
   const echo=Math.floor((.043+i%3*.017)*RATE);
   for(let j=0;j<v.length&&j+start<n;j++){
    const k=j+start,x=v[j]*(lead?.66:.47);
    left[k]+=x*l;right[k]+=x*r;
    if(k+echo<n){left[k+echo]+=x*r*.13;right[k+echo]+=x*l*.13;}
   }
  }
  return clip([left,right],away?.63:.77);
 }
 const variants=(count,fn)=>Array.from({length:count},(_,i)=>fn(i));
 function build(ac){
  const put=ch=>{const b=ac.createBuffer(ch.length,ch[0].length,RATE);ch.forEach((c,i)=>b.copyToChannel(c,i));return b;};
  return {
   whistle:[put(whistle())],
   crowd:[put(crowd(false))],
   away:[put(crowd(true))],
   groan:variants(6,i=>put(clip([cartoon(.16+i*.017,196+i*18,191+i)],.68))),
   effortLow:variants(4,i=>put(clip([voice(.16+i*.022,150+i*15,370+i,[510,795+i*34,1360+i*62,.37,.23])],.70))),
   effortHigh:variants(4,i=>put(clip([voice(.145+i*.019,231+i*15,570+i,[610,980+i*45,1740+i*85,.33,.18])],.67)))
  };
 }
 return {build};
});
