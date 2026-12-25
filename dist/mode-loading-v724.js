/* v724. Load only the selected mode image; the decorative image can never
   block gameplay beyond a short bounded first-paint grace period. */
(()=>{'use strict';
 const modes={campaign:['CAMPAIGN','campaign'],mini:['SWARM','swarm'],fortress:['DEFENSE','defense'],endless:['ENDLESS','endless']};
 let active=null,root=null,img=null,title=null,percent=null,track=null;
 function build(){
  if(root)return true;
  const host=document.querySelector('.machine');
  if(!host)return false;
  root=document.createElement('section');root.id='zz-mode-loader';root.className='zz-mode-art';root.hidden=true;
  root.setAttribute('aria-busy','true');
  root.innerHTML='<img class="zz-mode-art-image" alt="" aria-hidden="true" decoding="async"><div class="zz-mode-footer"><span class="zz-mode-kicker">ZOMBIE ZERO</span><h2 class="zz-mode-name"></h2><div class="zz-mode-meter-label"><span>NOW LOADING</span><output class="zz-mode-percent">0%</output></div><div class="zz-mode-track" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="zz-mode-fill"></i></div></div>';
  img=root.querySelector('.zz-mode-art-image');title=root.querySelector('.zz-mode-name');
  percent=root.querySelector('.zz-mode-percent');track=root.querySelector('.zz-mode-track');host.appendChild(root);return true;
 }
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,Math.max(0,ms)));
 function phase(value){
  if(!active)return;
  const p=Math.max(active.progress,Math.min(100,Math.max(0,Math.round(value))));
  active.progress=p;root.style.setProperty('--zz-load-fill',p+'%');track.setAttribute('aria-valuenow',String(p));percent.textContent=p+'%';
 }
 function press(button){
  if(!button?.classList)return;
  button.classList.add('zz-mode-activated');
  setTimeout(()=>button.classList.remove('zz-mode-activated'),120);
 }
 function open(mode){
  if(active?.mode===mode)return true;
  if(!modes[mode]||!build())return false;
  const [name,asset]=modes[mode];
  const id={campaign:'start',mini:'mini-horde',fortress:'fortress-horde',endless:'endless'}[mode];
  press(document.getElementById?.(id));
  const session=active={mode,opened:performance.now(),progress:0};
  root.dataset.mode=mode;title.textContent=name;root.setAttribute('aria-label',name+' – NOW LOADING');root.setAttribute('aria-busy','true');
  root.hidden=false;phase(0);img.hidden=true;
  const src='./assets/loading-v724/'+asset+'.webp';
  img.src=src;
  session.art=Promise.resolve().then(()=>img.decode?img.decode():new Promise((resolve,reject)=>{
    if(img.complete){img.naturalWidth?resolve():reject();return;}
    img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});
  })).then(()=>{if(active===session&&img.naturalWidth>0)img.hidden=false;},()=>{});
  return true;
 }
 function close(){
  active=null;if(root){root.hidden=true;root.setAttribute('aria-busy','false');}
 }
 async function finish(){
  const session=active;if(!session)return;
  phase(100);
  await Promise.all([sleep(2000-(performance.now()-session.opened)),Promise.race([session.art,sleep(800-(performance.now()-session.opened))])]);
  if(active===session)close();
 }
 window.ZZModeLoading={open,phase,finish,close,press};
})();
