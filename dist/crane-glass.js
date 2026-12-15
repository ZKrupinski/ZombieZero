'use strict';
((root,factory)=>{
 const glass=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=glass;else root.ZZCraneGlass=glass;
})(typeof window==='object'?window:globalThis,()=>{
 const IDLE=0,AIM=1,HOPE=2,WIN=3,MISS=4,BLINK=5,CELL=256;
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const smooth=v=>v*v*(3-2*v);
 const bodyPath='assets/ui/crane-v705/zombie-body.webp';
 const atlasPath='assets/ui/crane-v704/zombie-glass.webp';
 function expression(s){
  if(s.won)return WIN;
  if(s.lost||s.escaped)return MISS;
  if(s.grab){
   if(s.dropped||s.phase==='emptyReturn'||s.missRecovery)return MISS;
   if(s.held||s.phase==='release'||s.phase==='fall')return HOPE;
   return AIM;
  }
  if(s.aiming)return AIM;
  return s.blink?BLINK:IDLE;
 }
 function make({document,Image,calm}){
  let image=null,body=null,lamps=null,shape='',changed=0,last=IDLE,pose=IDLE,opened=0,mirrorX=0,handLean=0,handPress=0;
  function prepare(){
   if(image)return;
   image=new Image();image.decoding='async';image.src=atlasPath;
   body=new Image();body.decoding='async';body.src=bodyPath;
  }
  function reset(now=0){changed=opened=now;last=pose=IDLE;mirrorX=handLean=handPress=0;}
  function lampMap(w,h){
   if(lamps&&shape===w+'x'+h)return lamps;
   const c=document.createElement('canvas');c.width=Math.ceil(w/2);c.height=Math.ceil(h/2);
   const g=c.getContext('2d');if(!g)return null;
   g.scale(c.width/w,c.height/h);
   const lamp=(x,y,sx,sy,angle,rgb,amount)=>{
    g.save();g.translate(x,y);g.rotate(angle);g.scale(sx,sy);
    const col=(alpha)=>'rgba('+rgb+','+alpha+')', halo=g.createRadialGradient(0,0,0,0,0,1);
    halo.addColorStop(0,col(amount));halo.addColorStop(.38,col(amount*.42));halo.addColorStop(1,col(0));
    g.fillStyle=halo;g.fillRect(-1,-1,2,2);g.restore();
   };
   lamp(w*.31,h*.18,190,26,-.11,'219,237,255',.15);
   lamp(w*.30,h*.18,130,4,-.11,'237,245,255',.24);
   lamp(w*.81,h*.33,57,96,-.34,'255,170,191',.083);
   lamp(w*.86,h*.34,12,70,-.34,'255,199,204',.075);
   lamp(w*.14,h*.63,38,70,.13,'136,223,252',.072);
   lamp(w*.73,h*.71,136,23,-.18,'255,219,161',.057);
   shape=w+'x'+h;lamps=c;return c;
  }
  function draw(g,w,h,s){
   if(!g||!w||!h)return;
   const still=calm?.()===true,now=s.now;
   const blink=!still&&!s.grab&&!s.aiming&&(now-opened+900)%4150>3960;
   const target=expression({...s,blink});
   if(target!==pose){last=pose;pose=target;changed=now;}
   const f=still?1:smooth(clamp((now-changed)/(pose===BLINK||last===BLINK?84:155),0,1));
   const drift=still?0:clamp(((s.clawX??w*.5)-w*.5)*.033,-7,7);
   mirrorX=still?0:mirrorX+(drift-mirrorX)*.09;
   g.save();g.beginPath();g.rect(0,0,w,h);g.clip();
   g.globalCompositeOperation='screen';
   if(image?.complete&&image.naturalWidth===CELL*3&&image.naturalHeight===CELL*2){
    const size=Math.min(w*1.055,h*1.02),x=(w-size)/2+mirrorX,y=-h*.317+(still?0:Math.sin((now-opened)/1270)*1.6);
    // Draw the shoulder/hand plate behind the unchanged expression sheet.
    // Small motions follow the actual machine controls, not the traveling claw.
    if(body?.complete&&body.naturalWidth===480&&body.naturalHeight===304){
     const lean=still?0:clamp(s.steering??0,-1,1),
      press=still?0:s.grab&&(s.phase==='down'||s.phase==='close')?1:0;
     handLean+=.16*(lean-handLean);handPress+=.19*(press-handPress);
     if(still)handLean=handPress=0;
     const bw=w*.81,bh=w*.97*304/480,by=y+size*.82;
     g.save();
     g.translate(w*.5+mirrorX*.68+handLean*4,by+handPress*5);
     g.rotate(handLean*.024+handPress*.010);
     g.globalCompositeOperation='source-over';g.globalAlpha=.076;
     g.drawImage(body,-bw*.5,0,bw,bh);
     g.globalCompositeOperation='screen';g.globalAlpha=.245;
     g.drawImage(body,-bw*.5,0,bw,bh);
     g.restore();
    }
    // Low additive contrast preserves the original prize colors through the glass.
    const show=(n,a)=>{
     if(a<=0)return;
     const col=n%3*CELL,row=Math.floor(n/3)*CELL;
     g.globalCompositeOperation='source-over';g.globalAlpha=.098*a;
     g.drawImage(image,col,row,CELL,CELL,x,y,size,size);
     g.globalCompositeOperation='screen';g.globalAlpha=((n===WIN||n===HOPE) ? .28 : .245)*a;
     g.drawImage(image,col,row,CELL,CELL,x,y,size,size);
    };
    if(f<1)show(last,1-f);
    show(pose,f);
   }
   const room=lampMap(w,h);
   if(room){g.globalAlpha=1;g.drawImage(room,0,0,w,h);}
   g.restore();
  }
  return {prepare,reset,draw};
 }
 return Object.freeze({make,expression,atlasPath,bodyPath,poses:{IDLE,AIM,HOPE,WIN,MISS,BLINK}});
});
