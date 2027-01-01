/* v780: no animation clock or tick. Keep each native modal's glass on
   the visible scrollport. Nested Soccer owns no duplicate glass. */
(()=>{'use strict';
 const root=document.documentElement;
 if(root.classList.contains('zz-crt-embedded'))return;
 document.addEventListener('scroll',event=>{
  const dialog=event.target;
  if(dialog?.tagName!=='DIALOG')return;
  dialog.style.setProperty('--zz-crt-scroll-x',dialog.scrollLeft+'px');
  dialog.style.setProperty('--zz-crt-scroll-y',dialog.scrollTop+'px');
 },{capture:true,passive:true});
})();
