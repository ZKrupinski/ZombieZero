/* Bitmap-only stage scenery in the decorative gutters. World geometry is unchanged. */
(function(){
 'use strict';
 if(typeof window==='undefined'||typeof document==='undefined')return;
 let main=null,board=null,panels=[],dirty=true,visible=false,lastOld=null,lastNew=null,lastBlend=-1;
 const layoutDirty=()=>{dirty=true};
 window.addEventListener?.('resize',layoutDirty);
 window.visualViewport?.addEventListener?.('resize',layoutDirty);
 function setup(canvas){
  if(main)return true;
  main=document.querySelector('main');board=canvas;
  if(!main||!board){main=null;return false;}
  for(const side of ['left','right']){
   const el=document.createElement('canvas');el.className='zz-stage-side '+side;el.setAttribute('aria-hidden','true');el.hidden=true;
   main.prepend(el);panels.push({side,el,g:el.getContext('2d'),width:0,height:0});
  }
  if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(layoutDirty);observer.observe(main);observer.observe(board);}
  return true;
 }
 function hide(){if(!visible)return;visible=false;for(const p of panels)p.el.hidden=true;main?.classList.remove('zz-stage-sides-active');}
 function layout(){
  dirty=false;lastBlend=-1;
  const m=main.getBoundingClientRect(),b=board.getBoundingClientRect(),dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  const left=Math.max(0,b.left-m.left),right=Math.max(0,m.right-b.right),height=b.height;
  for(const p of panels){
   const width=p.side==='left'?left:right;
   p.width=width;p.height=height;p.boardWidth=b.width;
   Object.assign(p.el.style,{left:(p.side==='left'?0:b.right-m.left)+'px',top:(b.top-m.top)+'px',width:width+'px',height:height+'px'});
   const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));
   if(p.el.width!==w||p.el.height!==h){p.el.width=w;p.el.height=h;}
  }
 }
 // Reflect only the decorative outer 8% of each approved bitmap. A mirrored
 // tile touches the exact original boundary; subsequent alternating tiles
 // avoid long horizontal smearing on tablets and landscape devices.
 function paint(p,img,alpha){
  if(!img||!p.width||!p.g)return;
  const sw=img.naturalWidth||img.width,sh=img.naturalHeight||img.height;
  if(!sw||!sh)return;
  const g=p.g,w=p.el.width,h=p.el.height,edge=Math.max(1,Math.round(sw*.08));
  const native=edge/sw*p.boardWidth,tiles=Math.max(1,Math.ceil(p.width/Math.max(1,native*2.25))),tw=w/tiles;
  g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(let n=0;n<tiles;n++){
   const from=p.side==='left'?w-(n+1)*tw:n*tw,flip=n%2===0;
   // On both sides, the innermost tile is reflected across the actual edge.
   const crop=p.width<native?Math.max(1,edge*p.width/native):edge;
   const sx=p.side==='left'?0:sw-crop;
   g.save();g.translate(from+(flip?tw:0),0);if(flip)g.scale(-1,1);
   g.drawImage(img,sx,0,crop,sh,0,0,tw,h);g.restore();
  }
  g.restore();
 }
 function sync(canvas,active,oldImage,newImage,blend){
  if(!active||(!oldImage&&!newImage)){hide();return;}
  if(!setup(canvas))return;
  if(dirty)layout();
  if(!panels.some(p=>p.width>=1&&p.height>=1)){hide();return;}
  if(!visible){visible=true;lastBlend=-1;main.classList.add('zz-stage-sides-active');}
  for(const p of panels)p.el.hidden=p.width<1||p.height<1;
  const q=oldImage&&newImage?Math.max(0,Math.min(1,blend)):1;
  if(lastOld===oldImage&&lastNew===newImage&&lastBlend===q)return;
  lastOld=oldImage;lastNew=newImage;lastBlend=q;
  for(const p of panels){
   if(p.el.hidden||!p.g)continue;
   p.g.clearRect(0,0,p.el.width,p.el.height);
   paint(p,oldImage||newImage,1);
   if(oldImage&&newImage&&q>0)paint(p,newImage,q);
  }
 }
 window.ZZStageSides={sync};
})();
