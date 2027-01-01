'use strict';
(()=>{
 const stages=window.ZZComicLayout;
 const base={ko:'ko',ja:'ja',en:'en'};
 const specs={ko:'400 16px "ZZ Comic Korean"',ja:'400 16px "ZZ Comic Japanese"',en:'400 16px "ZZ Comic English"'};
 const LETTERING_WAIT_MS=1200;
 const SFX_CLEAN_ATLAS='assets/stages/comics/sfx-clean-v784.webp?v=784';
 let cleanAtlasReady=null;
 function decodeCleanAtlas(){
  if(cleanAtlasReady)return cleanAtlasReady;
  if(typeof Image!=='function')return Promise.resolve(false);
  const img=new Image();img.decoding='async';img.src=SFX_CLEAN_ATLAS;
  cleanAtlasReady=Promise.resolve(img.decode?.()).then(()=>img.naturalWidth>0,()=>false);
  return cleanAtlasReady;
 }
 // Opening beats echo the original red lettering without baking copy into the portrait.
 const opening={
  'comic.01.01':{scale:1.18,tilt:-6,breakBefore:{ja:'感染'},ko:'감염',ja:'感染',en:'infected'},
  'comic.01.02':{tilt:-5,ko:'움직였어',ja:'動いた',en:'moved'},
  'comic.01.03':{tilt:-8,breakBefore:{ko:'쓰레기'},ko:'쓰레기',ja:'ゴミ',en:'trash'},
  'comic.01.04':{scale:1.12,tilt:-2,breakBefore:{ja:'掃除'},ko:'청소',ja:'掃除',en:'Cleanup'},
  'comic.49.p2.dialogue.01':{ko:'내 머리',ja:'カツラ',en:'my hair'},
  'comic.49.p3.dialogue.01':{ko:'뽑아야',ja:'取る',en:'WIN'},
  'comic.50.p1.dialogue.01':{ko:'한 마리',ja:'1体',en:'ONE'},
  'comic.50.p3.dialogue.01':{ko:'한 마리',ja:'1体',en:'ONE'}
 };
 // A few original balloons have room above their tail that the first pass left unused.
 const englishBreaks={
  'comic.03.01':'moved',
  'comic.05.01':'Huh?',
  'comic.07.p2.dialogue.01':'dodged'
 };
 const japaneseBreaks={
  'comic.06.p3.dialogue.01':'飛ばす',
  'comic.07.p1.dialogue.01':'え？',
  'comic.08.p1.dialogue.01':'2体',
  'comic.08.p2.dialogue.01':'一列',
  'comic.08.p3.dialogue.01':'二体',
  'comic.11.p1.dialogue.01':'2体'
 };
 const roomyBoxes={
  'comic.18.p3.dialogue.01':[239,366,66,46],
  'comic.29.p3.dialogue.01':[16,422,61,32],
  'comic.31.p2.dialogue.02':[146,203,76,53],
  'comic.40.p3.dialogue.01':[102,396,60,36],
  'comic.48.p4.dialogue.01':[33,460,79,33]
 };
 // Read the original speech balloon outline in page coordinates. Long
 // upper edges carry the perspective angle; short curved edges and tails
 // must not tilt a round or level balloon.
 function balloonGeometry(box,clip){
  const [x,y,w,h]=box;
  const pairs=clip?.startsWith('polygon(')?[...clip.matchAll(/([-\d.]+)%\s+([-\d.]+)%/g)].map(m=>[x+Number(m[1])*w/100,y+Number(m[2])*h/100]):[];
  const points=pairs.length>=3?pairs:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  let longest=0,angle=0;
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
   if(Math.abs(dx)<w*.40||Math.abs(dy/dx)>.36||(a[1]+b[1])*.5>y+h*.36||length<=longest)continue;
   longest=length;angle=Math.atan(dy/dx)*180/Math.PI;
  }
  return {points,angle:Math.abs(angle)<1?0:Math.max(-18,Math.min(18,angle))};
 }
 function insideDistance(x,y,points){
  let inside=false,distance=Infinity;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[j],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1];
   if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
   distance=Math.min(distance,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));
  }
  return inside?distance:-distance;
 }
 function mount(panel,img,stage){
  const page=stages?.[stage];
  // A flattened legacy page stays readable until its layout and copy are approved.
  if(!page||!window.ZZComicCopy?.[stage]||typeof ResizeObserver!=='function')return null;
  if(!page.regions.every(({id})=>window.ZZComicCopy[stage][id]?.ko?.trim()))return null;
  const scene=document.createElement('div');scene.className='zz-comic-sheet';
  const masks=document.createElement('div');masks.className='zz-comic-masks';masks.setAttribute('aria-hidden','true');
  const letters=document.createElement('div');letters.className='zz-comic-letters';
  scene.append(img,masks,letters);panel.append(scene);
  const fonts=document.fonts,balloons=new WeakMap();
  let generation=0, destroyed=false, entered=false;
  let typographyReady=Promise.resolve();
  const draw=()=>{
   const language=base[window.ZZLocale?.language]||'ko',dict=window.ZZComicCopy[stage];
   const rows=page.regions;
   // When a translation has not been delivered, keep the separately rendered Korean source.
   const fallback='ko';
   const mf=document.createDocumentFragment(),lf=document.createDocumentFragment(),samples={},clean=[];
   for(const {id,kind,box,textBox=box,clip,font,maskArt,paint,rotation=0,fxStyle,fxClean} of rows){
    const mask=document.createElement('div'),letter=document.createElement('div'),inner=document.createElement('span');
    mask.className='zz-comic-mask '+kind;letter.className='zz-comic-letter '+kind;
    if(kind==='fx'&&fxStyle){mask.dataset.fx=fxStyle;letter.dataset.fx=fxStyle;}
    const writingArea=roomyBoxes[id]||textBox;
    if(writingArea[2]/page.width<.205)letter.classList.add('tight');
    for(const [el,[x,y,w,h]] of [[mask,box],[letter,writingArea]]){
     el.style.left=(x/page.width*100)+'%';el.style.top=(y/page.height*100)+'%';
     el.style.width=(w/page.width*100)+'%';el.style.height=(h/page.height*100)+'%';
    }
    if(clip)mask.style.clipPath=clip;if(paint)mask.style.backgroundColor=paint;
    // New pages have authored blank balloons and subtitle space. Preserve all artwork pixels.
    if(page.blankArt)mask.hidden=true;
    // Retouched artwork sits over the old SFX only. Preserve original pixels
    // beyond its feathered patch; keep localized sound lettering separate.
    if(kind==='fx'&&fxClean&&Number.isInteger(fxClean.tile)){
     const patch=document.createElement('div');patch.className='zz-comic-clean-patch';
     const [px,py,pw,ph]=fxClean.box;
     patch.style.left=(px/page.width*100)+'%';patch.style.top=(py/page.height*100)+'%';
     patch.style.width=(pw/page.width*100)+'%';patch.style.height=(ph/page.height*100)+'%';
     patch.style.setProperty('--zz-atlas-x',String((fxClean.tile%5)*25)+'%');
     patch.style.setProperty('--zz-atlas-y',String(Math.floor(fxClean.tile/5)*25)+'%');
     patch.style.setProperty('--zz-feather-x',(Math.min(.13,6/pw)*100)+'%');
     patch.style.setProperty('--zz-feather-y',(Math.min(.13,6/ph)*100)+'%');
     patch.hidden=true;clean.push([mask,patch]);mf.append(patch);
    }
    // Optional authored transparent balloon art, separate from both plate and type.
    if(maskArt){
     const skin=document.createElement('img');skin.src=maskArt;skin.alt='';
     mask.append(skin);mask.classList.add('has-skin');
    }
    const style=opening[id];
    // Subtitles are display lettering, not dialogue. Fit against their own authored box.
    const height=writingArea[3]/page.width*100;
    const target=kind==='sub'?height*.94:kind==='speech'?Math.max(font*1.5,Math.min(8.4,height*.68)):Math.max(font*1.75,Math.min(13.5,height*.83));
    letter.style.fontSize=target*(style?.scale??1)+'cqw';
    const balloon=kind==='speech'?balloonGeometry(box,clip):null;
    if(balloon){balloons.set(letter,balloon);letter.dataset.bubbleAngle=String(balloon.angle);}
    inner.style.setProperty('--tilt',(balloon?balloon.angle:style?.tilt??rotation)+'deg');
    const effective=dict[id][language]?.trim()?language:fallback;
    if((effective==='en'&&kind==='speech')||(effective==='ja'&&kind==='fx'))letter.style.fontSize=target*(style?.scale??1)*1.22+'cqw';
    let copy=dict[id][effective];
    const cue=style?.breakBefore?.[effective]||(effective==='ja'?japaneseBreaks[id]:effective==='en'?englishBreaks[id]:null), split=cue?copy.indexOf(cue):-1;
    if(split>0)copy=copy.slice(0,split).trimEnd()+'\n'+copy.slice(split);
    const accent=style?.[effective], mark=accent?copy.indexOf(accent):-1;
    if(mark>=0){
     const emphasis=document.createElement('b');emphasis.className='zz-comic-accent';
     emphasis.textContent=accent;
     inner.append(copy.slice(0,mark),emphasis,copy.slice(mark+accent.length));
    }else inner.textContent=copy;
    inner.dataset.originalCopy=copy;
    samples[effective]=(samples[effective]||'')+copy;
    // Start in a stable fallback; opt into the local face only if it is ready.
    inner.lang=effective;inner.className='zz-comic-font-fallback';letter.dataset.line=id;letter.append(inner);
    mf.append(mask);lf.append(letter);
   }
   masks.replaceChildren(mf);letters.replaceChildren(lf);letters.lang=language;
   const version=++generation, loaded=new Set();
   let timer;
   const loads=Object.entries(samples).map(async ([locale,copy])=>{
    try{if((await fonts?.load(specs[locale],copy))?.length)loaded.add(locale);}catch{}
   });
   const cleanReady=clean.length?Promise.race([decodeCleanAtlas(),new Promise(resolve=>setTimeout(()=>resolve(false),1800))]):Promise.resolve(false);
   typographyReady=Promise.all([Promise.race([
    Promise.all(loads),
    new Promise(resolve=>{timer=setTimeout(resolve,LETTERING_WAIT_MS);})
   ]),cleanReady]).then(([,cleanLoaded])=>{
    clearTimeout(timer);
    if(destroyed||version!==generation)return;
    if(cleanLoaded)for(const [mask,patch] of clean){mask.hidden=true;patch.hidden=false;}
    for(const letter of letters.children){
     const inner=letter.firstElementChild;
     if(loaded.has(inner.lang))inner.classList.remove('zz-comic-font-fallback');
    }
    fit();
   });
  };
  // Fit the optically centered ink, rather than a tiny fixed font. Test
  // both one-line and balanced multi-line composition for all three languages.
  // Fonts are already decoded before sizing. Measure rotated/skewed ink too.
  function fit(){
   for(const letter of letters.children){
    const inner=letter.firstElementChild;inner.style.fontSize='';
    const target=parseFloat(getComputedStyle(letter).fontSize);
    if(!target||!letter.clientHeight)continue;
    const kind=letter.classList.contains('fx')?'fx':letter.classList.contains('sub')?'sub':'speech';
    const balloon=balloons.get(letter);
    const frame=scene.getBoundingClientRect();
    const points=balloon?.points.map(([x,y])=>[frame.left+x/page.width*frame.width,frame.top+y/page.height*frame.height]);
    // Test ink corners AND edge midpoints against the original (sometimes
    // curved or concave) outline, including a small allowance for the stroke.
    const safeInset=()=>{
     if(!points)return Infinity;
     const rr=inner.getBoundingClientRect(),css=getComputedStyle(inner),matrix=new DOMMatrixReadOnly(css.transform==='none'?undefined:css.transform);
     const size=parseFloat(css.fontSize)||1,px=Math.max(.9,size*.045),w=inner.offsetWidth/2+px,h=inner.offsetHeight/2+px;
     const cx=(rr.left+rr.right)/2,cy=(rr.top+rr.bottom)/2;
     return Math.min(...[[-w,-h],[0,-h],[w,-h],[w,0],[w,h],[0,h],[-w,h],[-w,0],[0,0]].map(([x,y])=>insideDistance(cx+matrix.a*x+matrix.c*y,cy+matrix.b*x+matrix.d*y,points)));
    };
    const fits=()=>{
     const box=letter.getBoundingClientRect(),ink=inner.getBoundingClientRect();
     const px=parseFloat(getComputedStyle(inner).fontSize)||1,pad=Math.max(.6,px*(kind==='fx'?.065:.035));
     const inRect=ink.top>=box.top+pad&&ink.bottom<=box.bottom-pad&&ink.left>=box.left+pad&&ink.right<=box.right-pad;
     return (balloon||inRect)&&inner.scrollWidth<=inner.clientWidth+Math.ceil(px*.16)+1&&safeInset()>=.8;
    };
    const layout=nowrap=>{
     // Authored phrase breaks remain exactly as authored (no extra mid-word wrap).
     inner.style.whiteSpace=explicit?'pre':nowrap?'nowrap':'pre-line';
     inner.style.width=explicit||nowrap?'max-content':'';
     inner.style.maxWidth=explicit||nowrap?'none':'94%';
    };
    const fill=nowrap=>{
     layout(nowrap);
     let low=1,high=target;
     for(let step=0;step<10;step++){
      const px=(low+high)/2;inner.style.fontSize=px+'px';
      if(fits())low=px;else high=px;
     }
     return low;
    };
    const original=inner.dataset.originalCopy||inner.textContent;
    const plainEnglish=kind==='speech'&&inner.lang==='en'&&!inner.children.length&&!original.includes('\n');
    if(plainEnglish){
     const words=original.trim().split(/\s+/);
     // For short dialogue, choose 1–4 balanced word lines based on measured ink.
     // The widest word controls the fit; keep meaningful whole words.
     const candidates=[original];
     for(let n=2;n<=Math.min(4,words.length);n++){
      let best='',cost=Infinity;
      const visit=(from,lines)=>{
       if(lines.length===n-1){
        const list=[...lines,words.slice(from).join(' ')],lengths=list.map(x=>x.length);
        const avg=lengths.reduce((a,b)=>a+b,0)/n;
        const score=Math.max(...lengths)*2+lengths.reduce((a,b)=>a+(b-avg)**2,0)*.08;
        if(score<cost){cost=score;best=list.join('\n');}return;
       }
       for(let i=from+1;i<=words.length-(n-1-lines.length);i++)visit(i,[...lines,words.slice(from,i).join(' ')]);
      };
      // Comic lines are intentionally short. Avoid combinatorial work for unusual copy.
      if(words.length<=17){visit(0,[]);if(best)candidates.push(best);}
     }
     let chosen=original,chosenSize=0;
     inner.style.whiteSpace='pre';inner.style.width='max-content';inner.style.maxWidth='none';
     for(const candidate of candidates){
      inner.textContent=candidate;
      let low=1,high=target;
      for(let step=0;step<10;step++){
       const px=(low+high)/2;inner.style.fontSize=px+'px';if(fits())low=px;else high=px;
      }
      if(low>chosenSize+.15){chosenSize=low;chosen=candidate;}
     }
     inner.textContent=chosen;inner.style.fontSize=chosenSize+'px';
     if(balloon)letter.dataset.safeInset=String(safeInset());
     continue;
    }
    const explicit=original.includes('\n');
    const single=explicit?0:fill(true),balanced=fill(false);
    const wrap=explicit||balanced>single*(kind==='fx'?1.25:kind==='sub'?1.22:inner.lang==='ja'?1.22:1.10);
    layout(!wrap);
    inner.style.fontSize=(wrap?balanced:single)+'px';
    if(balloon)letter.dataset.safeInset=String(safeInset());
   }
  }
  function resize(){
   const aspect=img.naturalWidth/img.naturalHeight||page.width/page.height;
   const w=Math.min(panel.clientWidth,panel.clientHeight*aspect);
   scene.style.width=w+'px';scene.style.height=w/aspect+'px';if(entered)fit();
  }
  const observer=new ResizeObserver(resize);observer.observe(panel);
  // Use opacity on the composed sheet so a visible child can't appear by itself.
  scene.style.opacity='0';
  draw();
  document.addEventListener('zz-language-change',draw);
  return {
   art:page.art||null,
   async ready(){
    let pending;
    do{pending=typographyReady;await pending;}while(!destroyed&&pending!==typographyReady);
    if(destroyed)return;
    resize();fit();entered=true;
    img.style.visibility='visible';scene.style.opacity='1';
   },
   destroy(){destroyed=true;observer.disconnect();document.removeEventListener('zz-language-change',draw);}
  };
 }
 window.ZZComicLayer=Object.freeze({mount});
})();
