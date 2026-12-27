'use strict';
// ZombieZero v639: dry arcade Foley, physical-detail impacts, independently tuned signatures.
// Original procedural material. Render once, then play bounded cached AudioBuffer voices.
(()=>{
 const RATE=24000, PI2=2*Math.PI;
 const midi=n=>440*2**((n-69)/12);
 // [delay, duration, voice, gain, hz, endHz, decay, attack ms, resonance].
 const body=(at,d,v,f,to,drop=4,a=.9)=>[at,d,'body',v,f,to,drop,a,0];
 const plate=(at,d,v,f,to=f,drop=5,a=.8)=>[at,d,'plate',v,f,to,drop,a,0];
 const band=(at,d,v,f,to=f,q=1.1,drop=4,a=.4)=>[at,d,'band',v,f,to,drop,a,q];
 const grit=(at,d,v,f,to=f,drop=4,a=1.2)=>[at,d,'grit',v,f,to,drop,a,0];
 const digital=(at,d,v,f,to=f,drop=4,a=1.2)=>[at,d,'digital',v,f,to,drop,a,0];
 const tap=(t=0,x=.6,f=1750)=>[band(t,.026,x,f,f*.72,1.2,7,.22),plate(t,.025,x*.52,f*.64,f*.59,6,.31)];
 const chord=(at,step,ns,v=.4,d=.12)=>ns.map((f,i)=>digital(at+step*i,d,v*(i%2?.86:1),midi(f),midi(f)*.985,4));
 // [duration sec, peak target, number of variants, ...layers]
 const cue={
  click:[.070,.66,1,...tap(0,.80,2170),body(.001,.048,.70,400,191),plate(.004,.036,.45,1260,880)],
  close:[.110,.63,1,...tap(0,.53,1730),body(0,.087,1.0,362,106),band(.024,.052,.48,1750,1015,1.9),plate(.042,.035,.43,815,531)],
  toggle:[.126,.64,1,...tap(0,.62,2280),grit(0,.066,.42,264,121),...tap(.047,.50,3080),digital(.051,.066,.40,728,1170,6)],
  confirm:[.216,.68,1,body(0,.069,.79,366,132),...tap(0,.59,2200),...chord(.020,.037,[76,83,88],.67,.111),band(.045,.078,.32,4300,2640,1,5)],
  denied:[.192,.65,1,...tap(0,.65,1600),grit(0,.060,.73,243,196,3),grit(.069,.098,.64,211,137,2.5),band(.071,.080,.32,2430,962,1.4)],
  upgrade:[.452,.75,1,body(0,.116,.9,212,64),plate(0,.073,.72,1642,827),band(0,.090,.49,4400,1100,1,4),...chord(.038,.050,[69,76,81,85,88,93],.62,.143),plate(.292,.135,.28,1820,1650)],
  equip:[.251,.76,1,plate(0,.071,.91,1160,714),...tap(.014,.72,3210),body(.026,.113,1.0,252,93),plate(.061,.090,.62,1770,849),...chord(.102,.044,[74,81],.4,.104)],
  unlock:[.575,.75,1,...tap(0,.60,2500),body(0,.159,.91,193,56),plate(.014,.103,.63,1240,780),...chord(.043,.063,[67,74,79,83,86,91,95],.64,.146),band(.289,.25,.29,5210,3150,1.3,3)],
  comicTurn:[.192,.60,1,band(0,.143,1.03,2100,5320,.84,2,10),band(.030,.117,.83,4900,1480,.9,3.6,6),...tap(.048,.54,4050),body(.062,.088,.24,298,144)],
  stageReady:[.590,.78,1,body(0,.173,1.07,190,52),...tap(0,.60,3700),...chord(.023,.080,[67,67,74,79],.72,.17),body(.257,.196,.96,163,49),plate(.255,.195,.55,1450,777),band(.255,.24,.40,3710,1450,1.1,4)],
  trashThrow:[.165,.70,3,band(0,.152,.97,930,6600,.86,1.8,12),grit(.005,.119,.61,201,570,3.7,5),...tap(.020,.48,2610),plate(.058,.077,.35,1910,1220),band(.074,.068,.31,4690,3630,2.4,4,2)],
  trashHit:[.224,.91,3,...tap(0,.96,3200),body(0,.148,1.20,226,58,3.4),plate(.002,.146,.88,792,474,4),band(0,.128,.91,4020,870,1.35,4.1),plate(.046,.103,.48,1580,890),band(.088,.104,.34,1940,909,.9,4)],
  trashBreak:[.294,.90,3,body(0,.143,1.40,207,47,3),...tap(0,1.12,3720),band(0,.186,1.00,3360,954,1.4,3.1),plate(.009,.138,.92,1480,756),plate(.043,.093,.67,2360,1140),...tap(.067,.61,2740),plate(.11,.102,.49,1210,560),band(.15,.112,.52,3650,1820,.9,3.5)],
  wallPlace:[.198,.82,2,body(0,.137,1.35,156,55,3),band(0,.093,1.02,1560,490,1.4,4.3),plate(.007,.103,.50,950,500),...tap(.045,.58,2590)],
  wallRemove:[.161,.73,2,band(0,.107,1.04,1240,3690,1.7,2.8,3),plate(.020,.093,.62,758,432),body(.044,.108,.78,218,65),...tap(.065,.52,2480)],
  wallHit:[.130,.84,3,body(0,.107,1.23,171,48,3.1),band(0,.096,.89,2850,625,1.45,4.5),plate(.003,.086,.63,656,363),...tap(0,.61,1850)],
  wallBreak:[.338,.91,3,body(0,.210,1.45,180,43,3.1),band(0,.265,1.16,2580,533,1.25,2.7),...tap(0,.86,2530),plate(.025,.170,.69,710,420),band(.080,.144,.58,2400,981,1.56,3.2),plate(.134,.172,.54,1160,494),...tap(.176,.55,3130)],
  saw:[.242,.84,3,grit(0,.207,.94,218,425,2.9,7),band(0,.192,.73,3000,1900,.85,3,3.5),plate(.005,.127,.78,1620,1010),plate(.048,.138,.65,2980,1380),...tap(0,.72,4700),...tap(.063,.46,3730),body(0,.070,.57,164,79)],
  ice:[.327,.83,3,band(0,.224,.68,6270,2980,.82,2.8,3),...tap(0,.75,4190),plate(0,.157,.84,2990,1840,3.2),plate(.035,.181,.63,3430,2110,3.2),plate(.094,.159,.51,2460,1780),digital(.139,.152,.47,1495,1800,4),body(0,.098,.66,265,91)],
  lure:[.321,.75,2,...tap(0,.55,3100),grit(0,.082,.68,390,652,3),digital(.005,.083,.88,590,424,3),digital(.076,.095,.80,574,413,3),digital(.168,.131,.56,802,628,3.1),band(0,.087,.54,3400,1320,1.8),body(0,.104,.67,196,72)],
  mole:[.245,.88,3,body(0,.188,1.45,169,46,3.2),band(0,.156,.97,971,2470,.89,3.4),...tap(.007,.78,3080),grit(.019,.156,.80,153,503,3.4,6),plate(.053,.120,.61,1110,494),...tap(.087,.53,2010)],
  deviceHit:[.152,.88,3,body(0,.145,1.22,230,60,3.2),plate(0,.119,.86,943,505),band(0,.101,.94,4320,1100,1.6),...tap(0,.77,4090)],
  skillFire:[.443,.79,1,band(0,.322,1.07,1620,5390,.91,2.5,8),band(.038,.174,.78,4100,1750,1.9,3.4),grit(0,.192,.84,142,249,3.2),...tap(.025,.54,3860),...chord(.098,.058,[58,65,72,82,86],.54,.106),band(.226,.157,.49,5520,2510,1.3,4)],
  skillPierce:[.365,.80,1,grit(0,.207,.78,687,2250,2.9,5),band(0,.203,.79,6100,2260,.86,3.1),plate(.025,.115,1.10,2590,1950,2.9),...tap(0,.74,4410),...chord(.115,.046,[79,86,93],.60,.131)],
  skillPower:[.409,.87,1,body(0,.232,1.32,183,40,3.2),grit(.003,.195,.92,200,87,3),band(0,.117,1.02,3050,731,1.5),...tap(0,.85,2500),...chord(.067,.063,[48,55,62,74],.70,.14)],
  skillSlow:[.421,.73,1,digital(0,.258,.92,950,245,2.8,5),grit(0,.275,.63,431,117,2.7,8),band(.033,.185,.61,3300,1060,1.4,3),plate(.105,.204,.70,1080,320,3),body(.137,.213,.61,230,69,4)],
  skillDouble:[.324,.79,1,body(0,.108,1.00,227,69),body(.082,.132,1.04,247,82),...tap(0,.60,2900),...tap(.081,.70,3510),...chord(.008,.079,[70,77,84],.72,.125),plate(.079,.116,.56,2410,1260)],
  skillTriple:[.433,.80,1,body(0,.101,1.10,217,64),...tap(0,.61,2830),...tap(.067,.51,3470),...tap(.143,.47,4090),...chord(.007,.052,[69,76,81,85,88,90],.73,.129),plate(.266,.153,.51,2080,1180)],
  skillBig:[.453,.85,1,body(0,.168,1.20,146,50,3),grit(.009,.281,.99,133,368,2.6,7),digital(.026,.222,.57,177,517,2.8,7),band(.06,.191,.72,1240,3010,1.4),...tap(.159,.62,1800),body(.233,.208,1.23,166,53,3.2)],
  skillShield:[.409,.84,1,...tap(0,.76,3820),plate(0,.236,.99,1350,801,3),plate(.004,.204,.79,2240,1590,4),body(0,.145,.91,200,63,4),...chord(.089,.049,[64,71,76,83],.56,.154)],
  skillExpire:[.206,.65,1,band(0,.133,.65,4700,1060,1.8,4.1),digital(.005,.109,.65,837,467,4),digital(.068,.124,.73,495,221,3.3),plate(0,.083,.34,1290,784)],
  fire:[.149,.74,3,band(0,.127,1.06,4450,975,1.3,3.4),...tap(0,.52,3730),grit(0,.102,.72,167,304,3),plate(.017,.077,.48,1770,824)],
  pierceHit:[.125,.82,3,grit(0,.105,.62,917,2570,4,1.0),band(0,.083,.85,5850,2530,1.22,4),...tap(0,.72,5180),plate(.007,.100,.92,2190,1560,4),body(.010,.100,.54,244,109,4)],
  hit:[.103,.82,3,body(0,.095,1.20,204,62,3.3),...tap(0,.89,3400),band(0,.077,.94,3300,1000,1.42,4.6),plate(.002,.073,.58,829,438,4.2)],
  kill:[.195,.85,3,body(0,.146,1.15,176,45,3.1),...tap(0,.96,3040),band(0,.145,.98,2740,881,1.4,3.7),plate(.007,.122,.63,837,404),...tap(.042,.49,3530),digital(.040,.144,.51,677,920,3.6)],
  powerhit:[.199,.92,3,body(0,.193,1.35,190,45,3),...tap(0,1.11,3730),band(0,.116,1.02,4180,831,1.25,4),grit(.009,.154,.77,243,104,3.2),plate(.035,.115,.55,1270,625)],
  bosshit:[.216,.91,3,body(0,.205,1.45,173,39,3.2),...tap(0,.91,2730),plate(.002,.181,.92,842,438,3.9),band(0,.155,.93,3220,852,1.46,3.6),grit(.054,.149,.54,321,145,3)]
 };
 function synthLayer(out,L,key,variant){
  const [at,d,type,g,f0,f1,drop,attack,q]=L;
  let seed=(0x5bc72709^Math.imul(key+1,0x165667b1)^Math.imul(variant+1,0x27d4eb2d))|0;
  const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2147483648-1;};
  const shade=variant?(variant===1?.94:1.07)*(1+rand()*.028):1;
  const pitch=type==='digital'?1:shade, n0=Math.round(at*RATE);
  const count=Math.min(Math.round(d*RATE),out.length-n0);
  const delta=Math.log(f1/f0)/Math.max(1,count), decay=Math.exp(-drop/Math.max(1,count));
  const attackSamples=RATE*attack/1000, fade=RATE*.008;
  let phase=0,f=f0*pitch, env=1, nf1=0,nf2=0,damp=0,co=0,res=0;
  for(let i=0;i<count;i++){
   const t=i/count, up=Math.min(1,i/attackSamples), down=Math.min(1,(count-i-1)/fade);
   const w=PI2*phase;
   let sample;
   if(type==='band'){
    // Two-pole noise resonance: grain, rasp, crack! Iterate bounded moving coefficients by quads.
    if(!(i%4)){const omega=PI2*Math.min(f,9700)/RATE;res=Math.exp(-omega/(q*4.8));co=2*res*Math.cos(omega);damp=1-res;}
    const y=damp*(rand()-nf1*.28)+co*nf1-res*res*nf2;
    nf2=nf1;nf1=y;sample=Math.max(-1,Math.min(1,y*(1.14+Math.min(1.5,f/2400))))*.91;
   }else if(type==='body'){
    sample=.73*Math.sin(w)+.22*Math.sin(2*w+.30*Math.sin(w))+.18*Math.sin(3*w)*Math.exp(-2*t)+.10*Math.sin(5.28*w)*Math.exp(-5*t);
   }else if(type==='plate'){
    sample=.32*Math.sin(w)+.30*Math.sin(1.492*w)*Math.exp(-.8*t)+.22*Math.sin(2.006*w)*Math.exp(-2.8*t)+.17*Math.sin(2.63*w+.19*Math.sin(4*w))*Math.exp(-4*t)+.13*Math.sin(3.51*w)*Math.exp(-5*t);
   }else if(type==='grit'){
    sample=(.56*Math.sin(w)+.23*Math.sin(2.03*w)+.17*Math.sin(3.01*w)+.16*Math.sin(5*w+.43*Math.sin(w)))*(.73+.27*Math.sin(w*.123));
   }else{
    sample=.61*Math.sin(w+.85*Math.exp(-3*t)*Math.sin(2*w))+.23*Math.sin(2*w)*Math.exp(-t)+.19*Math.sin(3*w)*Math.exp(-3*t);
   }
   out[n0+i]+=sample*env*up*down*g;
   env*=decay;phase+=f/RATE;f*=Math.exp(delta);
  }
 }
 function renderOne(ctx,[duration,target,count,...layers],index,variant){
  const buffer=ctx.createBuffer(1,Math.ceil(duration*RATE),RATE), a=buffer.getChannelData(0);
  for(let i=0;i<layers.length;i++)synthLayer(a,layers[i],index*41+i,variant);
  // Broad presence pre-emphasis + gentle saturation. No hard clip, no long tails, no deep-only sub kick.
  let lp=0, dc=0, peak=0;
  for(let i=0;i<a.length;i++){
   dc+=.018*(a[i]-dc);
   const ac=a[i]-dc;lp+=.36*(ac-lp);
   const y=ac+.43*(ac-lp), comp=y/(1+.43*Math.abs(y));
   const fade=Math.min(1,(a.length-1-i)/84);
   a[i]=comp*fade;
   peak=Math.max(peak,Math.abs(a[i]));
  }
  const gain=target/(peak||1);
  for(let i=0;i<a.length;i++)a[i]*=gain;
  return buffer;
 }
 const cache=new WeakMap();
 function render(ctx){
  if(cache.has(ctx))return cache.get(ctx);
  const work=(async()=>{
   const out=Object.create(null);let tick=0, index=0;
   for(const [name,row] of Object.entries(cue)){
    const versions=[];
    for(let v=0;v<row[2];v++){
     if(!tick||Date.now()-tick>=5){await new Promise(resolve=>setTimeout(resolve,0));tick=Date.now();}
     versions.push(renderOne(ctx,row,index,v));
    }
    out[name]=versions.length===1?versions[0]:Object.freeze(versions);
    index++;
   }
   return Object.freeze(out);
  })();
  cache.set(ctx,work);
  return work;
 }
 window.ZZAudioFXBank=Object.freeze({render});
})();
