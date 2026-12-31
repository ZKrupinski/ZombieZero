'use strict';
(()=>{
 const stages=window.ZZComicLayout;
 const base={ko:'ko',ja:'ja',en:'en'};
 const specs={ko:'400 16px "ZZ Comic Korean"',ja:'400 16px "ZZ Comic Japanese"',en:'700 16px "ZZ Comic English"'};
 const LETTERING_WAIT_MS=1200;
 // Opening beats echo the original red lettering without baking copy into the portrait.
 const opening={
  'comic.01.01':{scale:1.18,tilt:-6,breakBefore:{ja:'感染'},ko:'감염',ja:'感染',en:'infected'},
  'comic.01.02':{tilt:-5,ko:'움직였어',ja:'動いた',en:'moved'},
  'comic.01.03':{tilt:-8,breakBefore:{ko:'쓰레기'},ko:'쓰레기',ja:'ゴミ',en:'trash'},
  'comic.01.04':{scale:1.12,tilt:-2,breakBefore:{ja:'掃除'},ko:'청소',ja:'掃除',en:'Cleanup'}
 };
 // A few original balloons have room above their tail that the first pass left unused.
 const roomyBoxes={
  'comic.18.p3.dialogue.01':[239,366,66,46],
  'comic.29.p3.dialogue.01':[16,422,61,32],
  'comic.31.p2.dialogue.02':[146,203,76,53],
  'comic.40.p3.dialogue.01':[102,396,60,36],
  'comic.48.p4.dialogue.01':[33,460,79,33],
  'comic.50.p4.dialogue.02':[259,451,78,38]
 };
 function mount(panel,img,stage){
  const page=stages?.[stage];
  // A flattened legacy page stays readable until its layout and copy are approved.
  if(!page||!window.ZZComicCopy?.[stage]||typeof ResizeObserver!=='function')return null;
  if(!page.regions.every(({id})=>window.ZZComicCopy[stage][id]?.ko?.trim()))return null;
  const scene=document.createElement('div');scene.className='zz-comic-sheet';
  const masks=document.createElement('div');masks.className='zz-comic-masks';masks.setAttribute('aria-hidden','true');
  const letters=document.createElement('div');letters.className='zz-comic-letters';
  scene.append(img,masks,letters);panel.append(scene);
  const fonts=document.fonts;
  let generation=0, destroyed=false, entered=false;
  let typographyReady=Promise.resolve();
  const draw=()=>{
   const language=base[window.ZZLocale?.language]||'ko',dict=window.ZZComicCopy[stage];
   const rows=page.regions;
   // When a translation has not been delivered, keep the separately rendered Korean source.
   const fallback='ko';
   const mf=document.createDocumentFragment(),lf=document.createDocumentFragment(),samples={};
   for(const {id,kind,box,textBox=box,clip,font,maskArt,paint,rotation=0} of rows){
    const mask=document.createElement('div'),letter=document.createElement('div'),inner=document.createElement('span');
    mask.className='zz-comic-mask '+kind;letter.className='zz-comic-letter '+kind;
    const writingArea=roomyBoxes[id]||textBox;
    if(writingArea[2]/page.width<.205)letter.classList.add('tight');
    for(const [el,[x,y,w,h]] of [[mask,box],[letter,writingArea]]){
     el.style.left=(x/page.width*100)+'%';el.style.top=(y/page.height*100)+'%';
     el.style.width=(w/page.width*100)+'%';el.style.height=(h/page.height*100)+'%';
    }
    if(clip)mask.style.clipPath=clip;if(paint)mask.style.backgroundColor=paint;
    // Optional authored transparent balloon art, separate from both plate and type.
    if(maskArt){
     const skin=document.createElement('img');skin.src=maskArt;skin.alt='';
     mask.append(skin);mask.classList.add('has-skin');
    }
    const style=opening[id];
    // Subtitles are display lettering, not dialogue. Fit against their own authored box.
    const target=kind==='sub'?writingArea[3]/page.width*100*.88:kind==='speech'?Math.max(font*1.35,4.8):font*1.08;
    letter.style.fontSize=target*(style?.scale??1)+'cqw';
    inner.style.setProperty('--tilt',(style?.tilt??rotation)+'deg');
    const effective=dict[id][language]?.trim()?language:fallback;
    let copy=dict[id][effective];
    const cue=style?.breakBefore?.[effective], split=cue?copy.indexOf(cue):-1;
    if(split>0)copy=copy.slice(0,split).trimEnd()+'\n'+copy.slice(split);
    const accent=style?.[effective], mark=accent?copy.indexOf(accent):-1;
    if(mark>=0){
     const emphasis=document.createElement('b');emphasis.className='zz-comic-accent';
     emphasis.textContent=accent;
     inner.append(copy.slice(0,mark),emphasis,copy.slice(mark+accent.length));
    }else inner.textContent=copy;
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
   typographyReady=Promise.race([
    Promise.all(loads),
    new Promise(resolve=>{timer=setTimeout(resolve,LETTERING_WAIT_MS);})
   ]).then(()=>{
    clearTimeout(timer);
    if(destroyed||version!==generation)return;
    for(const letter of letters.children){
     const inner=letter.firstElementChild;
     if(loaded.has(inner.lang))inner.classList.remove('zz-comic-font-fallback');
    }
    fit();
   });
  };
  function fit(){
   for(const letter of letters.children){
    const inner=letter.firstElementChild;inner.style.fontSize='';
    const target=parseFloat(getComputedStyle(letter).fontSize);
    if(!target||!letter.clientHeight)continue;
    const fits=()=>{
     const box=letter.getBoundingClientRect(),ink=inner.getBoundingClientRect();
     return ink.top>=box.top+.5&&ink.bottom<=box.bottom-.5
      &&ink.left>=box.left+.5&&ink.right<=box.right-.5
      &&inner.scrollWidth<=inner.clientWidth+1;
    };
    if(letter.classList.contains('sub')){
     // Prefer a strong single line; long localizations may use two balanced lines
     // when that materially improves the size. Both preserve the authored plate.
     const layout=(whiteSpace)=>{
      inner.style.whiteSpace=whiteSpace;
      // Measure the full unwrapped line, not a flex-shrunken text box.
      inner.style.width=whiteSpace==='nowrap'?'max-content':'';
      inner.style.maxWidth=whiteSpace==='nowrap'?'none':'';
     };
     const fill=(whiteSpace)=>{
      layout(whiteSpace);
      let lo=1,hi=target;
      for(let step=0;step<10;step++){
       const px=(lo+hi)/2;inner.style.fontSize=px+'px';
       if(fits()&&inner.getBoundingClientRect().width<=letter.clientWidth*.94)lo=px;else hi=px;
      }
      return lo;
     };
     const single=fill('nowrap'), balanced=fill('normal');
     const wrap=balanced>single*1.22;
     layout(wrap?'normal':'nowrap');
     inner.style.fontSize=(wrap?balanced:single)+'px';
     continue;
    }
    if(fits())continue;
    let low=Math.min(6,target),high=target;
    // Keep the largest legible size that fits the authored safe area.
    for(let step=0;step<8;step++){
     const px=(low+high)/2;inner.style.fontSize=px+'px';
     if(fits())low=px;else high=px;
    }
    inner.style.fontSize=low+'px';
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
