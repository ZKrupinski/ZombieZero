/* Original nonverbal arcade Foley. Generate a small deterministic fallback
   bank once; the two baked player celebrations load once per audio context. */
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
 // One stereo cue: immediate cartoon crowd, with synchronized net strike.
 // Bake the vocal banks, room reflections and impact into the same voice
 // so multiball goals cannot pile up separate sub hits and long cheers.
 const GOAL_CONTACT_SECONDS=.095;
 // High-register fictional creature crowd, no adult baritone layer.
 const CHANT_RATE=12000;
 function stadiumVoice(away,index,seed,extended=false){
 const rand=noise(seed),d=(away?1.62+rand()*.17:1.52+rand()*.19)*(extended?1.68:1);
 const a=new Float32Array(Math.ceil(d*CHANT_RATE)),weights=new Float64Array(16);
 const f0=away?285+index%9*24+rand()*12:365+index%11*28+rand()*16;
 const scale=1+rand()*.11,rate=5+rand()*2,offset=rand()*TAU;
 let phase=rand()*TAU;
 const res=(hz,center,width)=>1/(1+((hz-center)/width)**2);
 for(let i=0;i<a.length;i++){
  const t=i/CHANT_RATE,u=t/d;
  // Boo holds a rounded /u/ with a descending contour. Cheers open
  // into /a/ immediately, with independent rising whoops in the stands.
  const open=away?.05+.035*Math.sin(TAU*u):.45+.48*smooth(u/.09)+.07*Math.sin(TAU*(1.5*u+index*.11));
  const bend=away?1.07-.16*smooth(u)+.045*Math.sin(TAU*2*u):.90+.34*smooth(u/.11)-.14*smooth((u-.4)/.6)+.09*Math.sin(TAU*(2.1*u+index*.13));
  const f=f0*(bend+.040*Math.sin(TAU*rate*t+offset)+.009*rand());
  phase=(phase+TAU*f/CHANT_RATE)%TAU;
  if(i%8===0){
   const f1=(470+530*open)*scale,f2=(1000+1050*open)*scale;
   for(let h=1;h<=weights.length;h++){
    const hz=h*f;
    weights[h-1]=(.05+.96*res(hz,f1,away?130:210)+.92*res(hz,f2,away?155:300)+
     (away?.17:.44)*res(hz,3200*scale,520))/Math.sqrt(h)*smooth((5450-hz)/900);
   }
  }
  const c=Math.cos(phase),twice=2*c;let last=1,cur=c,v=0;
  for(const w of weights){v+=cur*w;const next=twice*cur-last;last=cur;cur=next;}
  const flutter=away?.90+.10*Math.sin(TAU*(2.8+index*.04)*t+offset):.75+.25*Math.sin(TAU*(4.1+index*.08)*t+offset);
  a[i]=(v+(away?.010:.023)*rand())*env(t,d,.006+index%4*.002,away?.30:.25)*flutter;
 }
 return a;
}
 function crowd(away,extended=false){
 const d=away?2.12:extended?3.45:2.35,n=Math.ceil(d*RATE),left=new Float32Array(n),right=new Float32Array(n),rand=noise(away?533:882);
 const contact=Math.round(GOAL_CONTACT_SECONDS*RATE),onset=0;
 const attackNoise=band(1840,1700),meshNoise=band(3460,2280);
 for(let i=contact;i<contact+.22*RATE;i++){
  const t=(i-contact)/RATE,pop=smooth(t/.002)*Math.exp(-t*32);
  const body=pop*(1.65*Math.sin(TAU*(98*t+.63*(1-Math.exp(-t*62))))+.95*Math.sin(TAU*245*t));
  const snap=smooth(t/.0015)*Math.exp(-t*76)*(.95*attackNoise(rand())+.75*meshNoise(rand()));
  left[i]+=body+snap;right[i]+=body+snap;
 }
 // 26 independently pitched, staggered and spatially scattered voices,
 // no singled-out narrator. Four front-row voices begin at the score event.
 for(let i=0;i<26;i++){
  const v=stadiumVoice(away,i,(away?1301:811)+i*91,extended);
  const pan=(i%2?-1:1)*(.28+.69*((i*7%13)/12));
  const start=onset+Math.round((i<4?0:.005+(i-4)*.0028+Math.abs(rand())*.016)*RATE);
  const l=Math.sqrt(.5-pan*.5),r=Math.sqrt(.5+pan*.5);
  const gain=(away?.24:.23)*(1+rand()*.22);
  const early=Math.round((.026+i*.001)*RATE),late=Math.round((.082+i*.002)*RATE);
  for(let k=start;k<n;k++){
   const j=(k-start)*CHANT_RATE/RATE,at=j|0;if(at>=v.length-1)break;
   const t=k/RATE;
   const x=mix(v[at],v[at+1],j-at)*gain*(.65+.35*smooth((t-.07)/.14));
   left[k]+=x*l;right[k]+=x*r;
   if(k+early<n){left[k+early]+=x*r*.19;right[k+early]+=x*l*.19;}
   if(k+late<n){left[k+late]+=x*l*.10;right[k+late]+=x*r*.10;}
  }
 }
 // Bright, irregular applause on scoring only. No noise wash on boos.
 if(!away){
  const clap=band(2700,2100);
  for(let j=0;j<(extended?62:36);j++){
   const start=onset+Math.round((.07+j*.037+Math.abs(rand())*.10)*RATE),pan=rand();
   for(let k=0;k<.045*RATE&&start+k<n;k++){
    const t=k/RATE,x=clap(rand())*.095*smooth(t/.002)*Math.exp(-t*125);
    left[start+k]+=x*(1-pan)*.5;right[start+k]+=x*(1+pan)*.5;
   }
  }
 }
 for(let i=0;i<n;i++){
  const fade=smooth((n-1-i)/(.19*RATE));
  left[i]=Math.tanh(left[i]*1.14)*fade;right[i]=Math.tanh(right[i]*1.14)*fade;
 }
 return clip([left,right],away?.73:.78);
}
 const variants=(count,fn)=>Array.from({length:count},(_,i)=>fn(i));
 function build(ac){
  const put=ch=>{const b=ac.createBuffer(ch.length,ch[0].length,RATE);ch.forEach((c,i)=>b.copyToChannel(c,i));return b;};
  return {
   whistle:[put(whistle())],
   crowd:[put(crowd(false))],
   crowdDirect:[put(crowd(false,true))],
   away:[put(crowd(true))],
   groan:variants(6,i=>put(clip([cartoon(.16+i*.017,196+i*18,191+i)],.68))),
   effortBoy:variants(4,i=>put(childEffort(false,i))),
   effortGirl:variants(4,i=>put(childEffort(true,i)))
  };
 }
 // Preload compressed score clips while art loads. Decode only once the game
 // owns an AudioContext; a failed load keeps the deterministic fallback.
 const celebrations={crowd:'goal-cheer-v717.mp3',crowdDirect:'goal-direct-v717.mp3'};
 let encoded=null;
 function preloadCelebrations(){
  if(typeof document==='undefined'||typeof fetch!=='function')return;
  encoded??=Object.entries(celebrations).map(([key,file])=>[key,fetch(new URL('./assets/soccer-audio-v717/'+file,document.baseURI)).then(r=>{
   if(!r.ok)throw Error('Celebration load failed');return r.arrayBuffer();
  }).catch(()=>null)]);
 }
 function loadCelebrations(ac,bank){
  if(!bank||!ac.decodeAudioData)return Promise.resolve();
  preloadCelebrations();
  return Promise.all((encoded||[]).map(async ([key,pending])=>{
   try{const bytes=await pending;if(bytes)bank[key]=[await ac.decodeAudioData(bytes.slice(0))];}catch{}
  }));
 }
 preloadCelebrations();
 return {build,loadCelebrations,effortCueForHero,GOAL_CONTACT_SECONDS};
});
