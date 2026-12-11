'use strict';
// ZombieZero original short-form sound design. All voices are rendered once, never in the frame loop.
(()=>{
 const RATE=24000, tau=2*Math.PI;
 const midi=n=>440*2**((n-69)/12);
 // Length, followed by layers: [offset, length, kind, amplitude, startHz, finalHz, decay, attack].
 const p=(t,d,g,f,to=f,fall=4,a=.002)=>[t,d,'pluck',g,f,to,fall,a];
 const m=(t,d,g,f,to=f,fall=4,a=.001)=>[t,d,'metal',g,f,to,fall,a];
 const k=(t,d,g,f,to,fall=4,a=.001)=>[t,d,'body',g,f,to,fall,a];
 const n=(t,d,g,f,to=f,fall=4,a=.001)=>[t,d,'noise',g,f,to,fall,a];
 const g=(t,d,gain,f,to,fall=3,a=.004)=>[t,d,'grit',gain,f,to,fall,a];
 const notes=(start,step,seq,amp=.25,d=.115)=>seq.map((note,i)=>p(start+i*step,d,amp*(i%2?.86:1),midi(note)));
 const cues={
  click:[.093,m(0,.018,.32,1640,1110),k(0,.060,.36,500,185),n(0,.030,.20,4500,2850)],
  close:[.125,k(0,.095,.34,460,130),n(0,.070,.21,2600,1050),m(.037,.038,.16,1020,630)],
  toggle:[.18,m(0,.024,.24,1620,1070),p(.012,.075,.36,720,1020),p(.073,.090,.19,1100,1480)],
  confirm:[.26,k(0,.075,.23,320,155),n(0,.038,.15,3900,2400),...notes(.016,.049,[76,81,85],.28,.135)],
  denied:[.23,g(0,.112,.28,274,160,3),n(0,.055,.15,2300,940),p(.089,.12,.31,261,186)],
  upgrade:[.57,k(0,.13,.26,155,55),m(0,.085,.15,2450,1320),...notes(.043,.065,[67,74,78,81,86],.28,.155),n(.29,.18,.10,4100,5700,2)],
  equip:[.32,m(0,.046,.31,1670,1150),k(.015,.09,.34,325,120),m(.063,.06,.24,2030,1360),p(.11,.15,.26,740,850)],
  unlock:[.62,k(0,.15,.24,142,59),n(0,.11,.17,4100,1250),...notes(.049,.071,[67,72,76,79,84,88],.28,.165),p(.416,.185,.15,midi(91))],
  comicTurn:[.22,n(0,.18,.38,3300,1550,2,.015),n(.06,.085,.17,6700,2600,3,.014),k(.055,.068,.12,250,145)],
  stageReady:[.66,k(0,.135,.32,180,71),n(0,.075,.17,5300,2670),...notes(.028,.085,[67,67,74,79],.25,.22),k(.28,.22,.30,160,53),m(.288,.29,.13,1250,1060)],
  trashThrow:[.20,n(0,.18,.32,1180,3800,1.7,.018),g(.008,.145,.25,252,590,2,.029),m(.047,.058,.16,1870,1140)],
  trashHit:[.24,k(0,.15,.52,151,43,3),n(0,.095,.34,3160,1080),m(.007,.091,.29,763,471),m(.051,.10,.12,1300,660)],
  trashBreak:[.315,k(0,.13,.45,132,42),n(0,.21,.34,3600,1050,2),m(.013,.08,.22,1660,800),m(.048,.093,.24,2100,1170),m(.105,.089,.16,1270,650),n(.15,.11,.19,3900,1650)],
  wallPlace:[.21,k(0,.135,.52,145,51,3),n(0,.12,.28,2100,850),m(.037,.07,.21,950,660)],
  wallRemove:[.19,n(0,.13,.33,1640,3060,2,.012),k(.039,.116,.26,188,80),m(.046,.04,.24,1910,1550)],
  wallHit:[.15,k(0,.11,.46,120,49),n(0,.08,.24,2450,920),m(0,.050,.25,670,465)],
  wallBreak:[.38,k(0,.22,.51,127,40,3),n(0,.27,.40,2250,640,2),m(.022,.124,.21,870,420),n(.098,.14,.18,3850,1220),m(.204,.105,.13,1050,710)],
  saw:[.25,g(0,.216,.45,205,410,2,.009),n(0,.19,.21,3700,1900,2,.01),m(.061,.094,.19,1740,1350),k(0,.062,.20,150,90)],
  ice:[.365,n(0,.22,.24,5850,2180,1.8,.012),m(.012,.168,.28,2460,1930,3),p(.045,.124,.19,1530,1860),m(.093,.155,.207,3310,2410),p(.183,.15,.14,1800,1500)],
  lure:[.39,g(0,.09,.16,430,600,4),p(0,.111,.27,710,535),p(.093,.11,.276,630,495),p(.205,.135,.24,840,774),n(.002,.08,.14,4000,2300)],
  mole:[.28,k(0,.181,.49,128,51,3),n(0,.15,.33,1200,2500,3),g(.018,.13,.25,180,480,4,.012),m(.078,.112,.18,1340,850)],
  deviceHit:[.19,k(0,.142,.42,163,60),m(.006,.1,.31,1160,780),n(.0,.09,.21,3720,1330)],
  skillFire:[.49,n(.0,.38,.34,1510,3900,1.8,.034),g(.0,.225,.29,132,268,3,.012),n(.039,.10,.23,4200,2300),...notes(.074,.071,[58,65,72,81],.22,.155),n(.22,.18,.13,7250,2560)],
  skillPierce:[.48,g(0,.225,.29,1120,2900,2,.014),n(0,.22,.22,5100,3000,3),m(.058,.107,.31,2560,2020),...notes(.135,.056,[78,85,90],.24,.13)],
  skillPower:[.48,k(0,.24,.50,150,42,3),g(.0,.32,.27,136,94,1.9),n(0,.155,.27,3250,960),...notes(.087,.070,[47,54,61,73],.25,.16)],
  skillSlow:[.49,g(.0,.29,.23,708,235,2,.019),p(0,.30,.30,992,252,2),n(.049,.21,.16,2300,910,2.5),p(.192,.255,.26,471,279,3)],
  skillDouble:[.425,k(0,.09,.36,178,72),k(.11,.115,.31,210,91),...notes(.015,.109,[71,78,83],.35,.155),m(.11,.138,.11,2450,1750)],
  skillTriple:[.55,k(0,.11,.33,207,95),n(.07,.15,.15,4300,2000,4),...notes(.015,.069,[69,73,76,81,85,88],.30,.16),m(.32,.17,.13,2250,1720)],
  skillBig:[.55,k(0,.19,.45,109,52,3),g(0,.32,.31,122,362,2,.017),p(.042,.24,.22,206,561,2),n(.28,.19,.18,2560,1240,3),k(.277,.237,.38,158,47,3)],
  skillShield:[.53,m(0,.28,.31,1140,770,3),m(.05,.31,.19,2140,1680,3),...notes(.094,.055,[64,71,76,83],.25,.195),n(.04,.22,.17,4920,2350,2)],
  skillExpire:[.25,n(0,.14,.20,3200,950),p(.011,.12,.25,870,475),p(.099,.117,.21,570,275)],
  fire:[.145,n(0,.13,.28,3900,1560,2),g(0,.09,.20,173,282),m(.02,.042,.16,2600,1700)],
  hit:[.13,k(0,.093,.42,173,53),n(0,.061,.34,3560,1220),p(0,.085,.22,579,306)],
  kill:[.21,k(0,.138,.45,133,47),n(0,.109,.28,2500,920),p(.038,.117,.27,609,870),m(.065,.08,.13,1460,1100)],
  powerhit:[.235,k(0,.205,.57,128,38,3),n(0,.126,.35,3400,1120),g(.013,.159,.25,231,120),m(.050,.112,.18,1160,705)],
  bosshit:[.225,k(0,.201,.53,112,34,3),n(0,.135,.31,2750,1100),m(.006,.192,.32,810,542),g(.065,.13,.14,320,170)]
 };
 for(const key of Object.keys(cues))Object.freeze(cues[key]);
 function renderLayer(samples,spec,salt){
  const [offset,duration,kind,amp,start,end,fall,attack]=spec;
  const a=Math.round(offset*RATE), count=Math.min(samples.length-a,Math.round(duration*RATE));
  const glide=Math.log(end/start);
  let seed=(0x5bc72709^Math.imul(0x165667b1,salt+1))|0, phase=0, lp=0, lp2=0;
  for(let i=0;i<count;i++){
   const t=i/RATE, u=i/count, f=start*Math.exp(glide*u);
   const rise=Math.min(1,t/attack), tail=Math.min(1,(count-i-1)/(RATE*.009));
   const envelope=rise*rise*tail*tail*Math.exp(-fall*u), omega=tau*phase;
   phase+=f/RATE;
   let value=0;
   switch(kind){
   case 'pluck':
    value=.71*Math.sin(omega+.95*Math.exp(-7*u)*Math.sin(2*omega))+.24*Math.sin(2*omega)*Math.exp(-2*u)+.14*Math.sin(3*omega)*Math.exp(-8*u);break;
   case 'metal':
    value=.37*Math.sin(omega)+.26*Math.sin(1.471*omega)*Math.exp(-1.4*u)+.21*Math.sin(2.083*omega)*Math.exp(-3*u)+.14*Math.sin(3.217*omega)*Math.exp(-7*u);break;
   case 'body':
    value=.82*Math.sin(omega)+.13*Math.sin(2*omega)*Math.exp(-2*u)+.06*Math.sin(3*omega)*Math.exp(-4*u);break;
   case 'grit':
    value=(.58*Math.sin(omega)+.23*Math.sin(2*omega)+.12*Math.sin(3*omega)+.08*Math.sin(5*omega))*(.76+.24*Math.sin(tau*(75+28*u)*t));break;
   case 'noise': {
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    const white=(seed>>>0)/2147483648-1;
    const high=Math.min(.94,tau*f/RATE),low=Math.max(.03,high*.21);
    lp+=high*(white-lp);lp2+=low*(white-lp2);
    value=(lp-lp2)*1.54;
    break;
   }}
   samples[a+i]+=value*envelope*amp;
  }
 }
 function renderOne(ctx,row,index){
  const frames=Math.round(row[0]*RATE),buffer=ctx.createBuffer(1,frames,RATE),samples=buffer.getChannelData(0);
  for(let l=1;l<row.length;l++)renderLayer(samples,row[l],index*17+l);
  // Smooth compression preserves transients without hard clipping. Leave headroom for concurrent cues/BGM.
  for(let i=0;i<frames;i++){const v=samples[i];samples[i]=v*(1/(1+.52*Math.abs(v)))*.89;}
  return buffer;
 }
 const pending=new WeakMap();
 function render(ctx){
  if(pending.has(ctx))return pending.get(ctx);
  const promise=(async ()=>{
   const bank=Object.create(null),entries=Object.entries(cues);
   let mark=0;
   for(let i=0;i<entries.length;i++){
    // Slice on elapsed work, not cue count: slower phones yield earlier.
    if(!mark||Date.now()-mark>=6){
     await new Promise(resolve=>setTimeout(resolve,0));
     mark=Date.now();
    }
    const [name,row]=entries[i];bank[name]=renderOne(ctx,row,i);
   }
   return Object.freeze(bank);
  })();
  pending.set(ctx,promise);
  return promise;
 }
 window.ZZAudioFXBank=Object.freeze({render});
})();
