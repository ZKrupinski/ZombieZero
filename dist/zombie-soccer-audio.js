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
 function crowd(away){
  const d=away?1.48:1.82,n=Math.ceil(d*RATE),left=new Float32Array(n),right=new Float32Array(n),rand=noise(away?533:882);
  for(let i=0;i<15;i++){
   const start=Math.floor((.018+(i/15)*.39+Math.abs(rand())*.14)*RATE);
   const duration=.54+Math.abs(rand())*.69,pan=rand()*.91,f0=(away?96:115)+Math.abs(rand())*(i%4===0?150:78);
   const v=voice(duration,f0,50+i+(away?80:0),[365+i%5*37,665+i%7*44,1100+i%4*120,away?.15:.40,.54]);
   const l=Math.sqrt(.5-pan*.5),r=Math.sqrt(.5+pan*.5),echo=Math.floor((.058+i%3*.018)*RATE);
   for(let j=0;j<v.length&&j+start<n;j++){
    const k=j+start,x=v[j]*(.52+(.17*(i%3)));
    left[k]+=x*l;right[k]+=x*r;
    if(k+echo<n){left[k+echo]+=x*r*.16;right[k+echo]+=x*l*.16;}
   }
  }
  const wash=band(820,800);
  for(let i=0;i<n;i++){
   const t=i/RATE,air=wash(rand())*.027*env(t,d,.31,.43),e=env(t,d,.018,.18);
   left[i]=e*(left[i]+air);right[i]=e*(right[i]+air);
  }
  return clip([left,right],away?.65:.78);
 }
 const variants=(count,fn)=>Array.from({length:count},(_,i)=>fn(i));
 function build(ac){
  const put=ch=>{const b=ac.createBuffer(ch.length,ch[0].length,RATE);ch.forEach((c,i)=>b.copyToChannel(c,i));return b;};
  return {
   whistle:[put(whistle())],
   crowd:[put(crowd(false))],
   away:[put(crowd(true))],
   groan:variants(6,i=>put(clip([voice(.23+i*.021,91+i*13,191+i,[315+i*12,626+i*20,1200+i*27,.19,.87])],.68))),
   effortLow:variants(4,i=>put(clip([voice(.16+i*.022,150+i*15,370+i,[510,795+i*34,1360+i*62,.37,.23])],.70))),
   effortHigh:variants(4,i=>put(clip([voice(.145+i*.019,231+i*15,570+i,[610,980+i*45,1740+i*85,.33,.18])],.67)))
  };
 }
 return {build};
});
