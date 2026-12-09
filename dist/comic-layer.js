'use strict';
(()=>{
 const stages=window.ZZComicLayout;
 const base={ko:'ko',ja:'ja',en:'en'};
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
  const draw=()=>{
   const language=base[window.ZZLocale?.language]||'ko',dict=window.ZZComicCopy[stage];
   const rows=page.regions;
   // When a translation has not been delivered, keep the separately rendered Korean source.
   const fallback='ko';
   const mf=document.createDocumentFragment(),lf=document.createDocumentFragment();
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
    const target=kind==='speech'?Math.max(font*1.35,4.8):font*(kind==='sub'?1.21:1.08);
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
    inner.lang=effective;letter.dataset.line=id;letter.append(inner);
    mf.append(mask);lf.append(letter);
   }
   masks.replaceChildren(mf);letters.replaceChildren(lf);letters.lang=language;
   fit();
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
   scene.style.width=w+'px';scene.style.height=w/aspect+'px';fit();
  }
  const observer=new ResizeObserver(resize);observer.observe(panel);
  document.addEventListener('zz-language-change',draw);
  const fonts=document.fonts;
  fonts?.addEventListener('loadingdone',fit);
  fonts?.addEventListener('loadingerror',fit);
  scene.style.visibility='hidden';
  return {art:page.art||null,ready(){resize();draw();scene.style.visibility='visible';},destroy(){observer.disconnect();document.removeEventListener('zz-language-change',draw);fonts?.removeEventListener('loadingdone',fit);fonts?.removeEventListener('loadingerror',fit);}};
 }
 window.ZZComicLayer=Object.freeze({mount});
})();
