'use strict';
(()=>{
 const stages=window.ZZComicLayout;
 const base={ko:'ko',ja:'ja',en:'en'};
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
    for(const [el,[x,y,w,h]] of [[mask,box],[letter,textBox]]){
     el.style.left=(x/page.width*100)+'%';el.style.top=(y/page.height*100)+'%';
     el.style.width=(w/page.width*100)+'%';el.style.height=(h/page.height*100)+'%';
    }
    if(clip)mask.style.clipPath=clip;if(paint)mask.style.backgroundColor=paint;
    // Optional authored transparent balloon art, separate from both plate and type.
    if(maskArt){
     const skin=document.createElement('img');skin.src=maskArt;skin.alt='';
     mask.append(skin);mask.classList.add('has-skin');
    }
    letter.style.fontSize=font+'cqw';inner.style.transform='rotate('+rotation+'deg)';
    const effective=dict[id][language]?.trim()?language:fallback;
    inner.textContent=dict[id][effective];inner.lang=effective;letter.dataset.line=id;letter.append(inner);
    mf.append(mask);lf.append(letter);
   }
   masks.replaceChildren(mf);letters.replaceChildren(lf);letters.lang=language;
   fit();
  };
  function fit(){
   for(const letter of letters.children){
    const inner=letter.firstElementChild;inner.style.fontSize='';
    let px=parseFloat(getComputedStyle(letter).fontSize);
    if(!px||!letter.clientHeight)continue;
    while((inner.scrollHeight>letter.clientHeight-3||inner.scrollWidth>letter.clientWidth+0.5)&&px>7){
     px-=.35;inner.style.fontSize=px+'px';
    }
   }
  }
  function resize(){
   const aspect=img.naturalWidth/img.naturalHeight||page.width/page.height;
   const w=Math.min(panel.clientWidth,panel.clientHeight*aspect);
   scene.style.width=w+'px';scene.style.height=w/aspect+'px';fit();
  }
  const observer=new ResizeObserver(resize);observer.observe(panel);
  document.addEventListener('zz-language-change',draw);
  scene.style.visibility='hidden';
  return {art:page.art||null,ready(){resize();draw();scene.style.visibility='visible';},destroy(){observer.disconnect();document.removeEventListener('zz-language-change',draw);}};
 }
 window.ZZComicLayer=Object.freeze({mount});
})();
