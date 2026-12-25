'use strict';
((root,factory)=>{
 const glass=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=glass;else root.ZZCraneGlass=glass;
})(typeof window==='object'?window:globalThis,()=>{
 const IDLE=0,AIM=1,HOPE=2,WIN=3,MISS=4,BLINK=5,CELL=256;
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const smooth=v=>v*v*(3-2*v);
 const bodyPath='assets/ui/crane-v706/zombie-shoulders.webp';
 const atlasPath='assets/ui/crane-v704/zombie-glass.webp';
 const handPath='assets/ui/crane-v707/voxel-hand.webp';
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
  let image=null,body=null,hand=null,lamps=null,aimFace=null,shape='',changed=0,last=IDLE,pose=IDLE,opened=0,mirrorX=0,steering=0,lastFrame=0;
  function prepare(){
   if(image)return;
   image=new Image();image.decoding='async';image.src=atlasPath;
   body=new Image();body.decoding='async';body.src=bodyPath;
   hand=new Image();hand.decoding='async';hand.src=handPath;
  }
  // The aiming cel was missing its right lower fang. Reuse the opposite
  // fang from that same cel, mirrored with the mouth edge: exact original
  // colors and pixel edges, composited once, before reflection blending.
  function aimedFace(){
   if(aimFace)return aimFace;
   const c=document.createElement('canvas');c.width=CELL;c.height=CELL;
   const g=c.getContext('2d');if(!g)return null;
   g.imageSmoothingEnabled=false;
   g.drawImage(image,CELL,0,CELL,CELL,0,0,CELL,CELL);
   g.save();g.translate(CELL,0);g.scale(-1,1);
   g.drawImage(image,CELL+63,216,23,19,63,216,23,19);
   g.restore();aimFace=c;return c;
  }
  function reset(now=0){changed=opened=now;last=pose=IDLE;mirrorX=steering=0;lastFrame=now;}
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
    const size=Math.min(w*1.055,h*1.02),x=(w-size)/2+mirrorX,y=-h*.204+(still?0:Math.sin((now-opened)/1270)*1.6);
    // Start the collar below the entire head cell so it cannot show through the jaw.
    if(body?.complete&&body.naturalWidth===480&&body.naturalHeight===150){
     const bw=w*.81,bh=w*.97*150/480,by=y+size+h*.015,bx=(w-bw)/2+mirrorX*.68;
     g.globalCompositeOperation='source-over';g.globalAlpha=.069;
     g.drawImage(body,bx,by,bw,bh);
     g.globalCompositeOperation='screen';g.globalAlpha=.19;
     g.drawImage(body,bx,by,bw,bh);
    }
    // Low additive contrast preserves the original prize colors through the glass.
    const show=(n,a)=>{
     if(a<=0)return;
     const source=n===AIM?aimedFace()||image:image;
     const col=source===image?n%3*CELL:0,row=source===image?Math.floor(n/3)*CELL:0;
     g.globalCompositeOperation='source-over';g.globalAlpha=.098*a;
     g.drawImage(source,col,row,CELL,CELL,x,y,size,size);
     g.globalCompositeOperation='screen';g.globalAlpha=((n===WIN||n===HOPE) ? .28 : .245)*a;
     g.drawImage(source,col,row,CELL,CELL,x,y,size,size);
    };
    if(f<1)show(last,1-f);
    show(pose,f);
   }
   // The hands only exist as translucent glass reflections, in front of the face.
   const input=clamp(s.steer??0,-1,1);
   const dt=clamp(now-lastFrame,0,42);lastFrame=now;
   steering=still?input:steering+(input-steering)*(1-Math.exp(-dt/43));
   if(hand?.complete&&hand.naturalWidth&&hand.naturalHeight){
    const t=s.pressAge??Infinity;
    const press=t<100?smooth(clamp(t/100,0,1)):1-smooth(clamp((t-100)/335,0,1));
    const width=w*.407*.8,height=width*hand.naturalHeight/hand.naturalWidth;
    const paint=(x,y,angle,flip)=>{
     g.save();g.translate(x,y);g.rotate(angle);if(flip)g.scale(-1,1);
     g.globalCompositeOperation='source-over';g.globalAlpha=.065;
     g.drawImage(hand,-width/2,-height/2,width,height);
     g.globalCompositeOperation='screen';g.globalAlpha=.33;
     g.drawImage(hand,-width/2,-height/2,width,height);g.restore();
    };
    const lift=still?0:Math.abs(steering);
    const push=press*(still?.32:1);
    paint(w*(.252+.099*steering+.023*lift),h*(.819-.057*lift),still?0:steering*.23,false);
    paint(w*(.752-.086*push),h*(.859-.104*push),still?0:push*.22,true);
   }
   const room=lampMap(w,h);
   if(room){g.globalAlpha=1;g.drawImage(room,0,0,w,h);}
   g.restore();
  }
  return {prepare,reset,draw};
 }
 return Object.freeze({make,expression,atlasPath,bodyPath,handPath,poses:{IDLE,AIM,HOPE,WIN,MISS,BLINK}});
});
