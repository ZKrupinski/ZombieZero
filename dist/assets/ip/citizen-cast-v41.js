/* ZOMBIE ZERO citizen cast v41. 8 unique voxel citizens, 4 frames each.
   1024x512 transparent indexed PNG, 128x128 cells, columns=characters,
   rows=animation frames. Cheer sheet and sacrifice/counterattack sheet share
   exact sprite baselines. Graceful procedural fallback until both are ready. */
(function(){
 'use strict';
 if(typeof window==='undefined'||typeof Image==='undefined')return;
 const cast={ready:false,cheer:null,attack:null,count:8,frames:4,cell:128};
 window.ZZCitizenCast=cast;
 let pending=2,failed=false;
 function load(name,file){
  const img=new Image();img.decoding='async';
   cast[name]=img; // v80: expose in-flight sprite to scene preloader
  img.onload=()=>{
   if(img.naturalWidth!==1024||img.naturalHeight!==512)failed=true;
   cast[name]=img;
   pending--;
   cast.ready=pending===0&&!failed;
  };
  img.onerror=()=>{failed=true;pending--;cast.ready=false;};
  img.src='assets/ip/'+file+'?v=41-voxel-citizens';
 }
 load('cheer','citizen-cheer-v41.png');
 load('attack','citizen-sacrifice-v41.png');
})();

/* v734: Preserve every approved citizen independently. A failed request
   never discards the other 17. Exact lossless idle sheet is an emergency
   visual for the missing identity while bounded retries restore animation. */
(function(){
 'use strict';
 if(typeof window==='undefined'||typeof Image==='undefined')return;
 const cast={ready:false,loading:false,cell:128,sheets:new Array(18).fill(null),count:18,preview:null,previewLoading:false};
 window.ZZCitizenCast18=cast;
 const root='assets/ip/citizens-v480/';
 function load(file,width,height,done,attempt=0){
  const img=new Image();img.decoding='async';let settled=false;
  const timer=setTimeout(()=>finish(false),4000);
  function finish(ok){
   if(settled)return;settled=true;clearTimeout(timer);img.onload=img.onerror=null;
   if(ok){done(img);return;}
   if(attempt<2){load(file,width,height,done,attempt+1);return;}
   done(null);
  }
  img.onload=()=>finish(img.naturalWidth===width&&img.naturalHeight===height);
  img.onerror=()=>finish(false);
  img.src=root+file+'?v=734-citizen-restore'+(attempt?'&retry='+attempt:'');
 }
 function ensurePreview(){
  if(cast.preview||cast.previewLoading)return;
  cast.previewLoading=true;
  load('citizen-preview-v734.webp',768,384,img=>{cast.preview=img;cast.previewLoading=false;});
 }
 function ensure(){
  ensurePreview();
  if(cast.loading||cast.ready)return;
  const missing=Array.from({length:18},(_,i)=>i).filter(i=>!cast.sheets[i]);
  if(!missing.length){cast.ready=true;return;}
  cast.loading=true;let cursor=0,remaining=missing.length;
  function loadNext(){
   if(cursor>=missing.length)return;
   const i=missing[cursor++];
   load('citizen-'+String(i+1).padStart(2,'0')+'.webp',1024,384,img=>{
    if(img)cast.sheets[i]=img;
    if(--remaining===0){cast.ready=cast.sheets.every(Boolean);cast.loading=false;return;}
    loadNext();
   });
  }
  for(let i=0;i<Math.min(3,missing.length);i++)loadNext();
 }
 cast.ensure=ensure;
 ensure();
})();
