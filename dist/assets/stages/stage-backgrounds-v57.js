/* Stage scenes are requested individually and decoded before the crossfade. */
(function(){
 'use strict';
 if(typeof window==='undefined'||typeof Image==='undefined')return;
 // v607: remove distorted road/side architecture from the active rotation.
 // Explicit filenames preserve the remaining approved bitmap assets unchanged.
 const scenes=[
  ['네온 사이버 시티','bg-01.webp'],['새벽 항구','bg-02.webp'],
  ['네온 놀이공원','bg-03.webp'],['바이오랩','bg-04.webp'],
  ['햇살의 폐허 정원','bg-05.webp'],['황금 농장','bg-06.webp'],
  ['달빛 숲','bg-07.webp'],['사막 전초기지','bg-08.webp'],
  ['비 오는 네온 상점가','bg-10.webp'],['봄날 교외 공원','bg-11.webp'],
  ['가을 캠퍼스 광장','bg-12.webp'],['사막 폐차장','bg-13.webp'],
  ['달빛 숲 캠핑장','bg-16.webp'],['식생에 잠긴 폐허 쇼핑몰','bg-18.webp'],
  ['화성 온실','zz-bg-new-01-mars_greenhouse.webp'],
  ['심해 연구기지','zz-bg-new-02-abyssal_lab.webp'],
  ['이집트 황금 신전','zz-bg-new-03-egyptian_temple.webp'],
  ['폐오락실','zz-bg-new-04-abandoned_arcade.webp'],
  ['사이버 지하철','zz-bg-new-05-cyber_subway.webp'],
  ['우주 화물 격납고','zz-bg-new-06-orbital_cargo.webp'],
  ['발광 버섯 수정동굴','zz-bg-new-07-fungal_crystal.webp']
 ];
 const themes=scenes.map(scene=>scene[0]);
 const count=themes.length;
 const images=new Array(count),ready=new Array(count).fill(false);
 const loading=new Array(count).fill(false);
 function load(i){
  if(!Number.isInteger(i)||i<0||i>=count||images[i])return;
  const img=images[i]=new Image();
  loading[i]=true;
  img.decoding='async';
  img.onload=async()=>{
   try{
    if(img.decode)await img.decode();
    if(images[i]===img)ready[i]=img.naturalWidth===900&&img.naturalHeight===1420;
   }catch{/* Use the existing background fallback. */}
   finally{if(images[i]===img)loading[i]=false;}
  };
  img.onerror=()=>{if(images[i]===img){ready[i]=false;loading[i]=false;}};
  const file=scenes[i][1];
  img.src='assets/stages/'+file;
 }
 function retain(current,previous){
  for(let i=0;i<images.length;i++){
   if(i===current||i===previous)continue;
   images[i]=undefined;ready[i]=false;loading[i]=false;
  }
 }
 window.ZZStageArt={images,ready,loading,load,retain,themes,count,sourceWidth:900,sourceHeight:1420,version:607};
 load(0); // The character picker displays the first campaign scene.
})();
