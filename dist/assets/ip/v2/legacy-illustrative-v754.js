/* Legacy enemy illustration only. Baked RGBA bitmap routing, no per-frame work. */
(function(){
'use strict';
const root='assets/ip/v2/legacy-illustrative-v754/';
const rows=[
 ["assets/ip/v2/red_barrel.png",1024,512],
 ["assets/ip/deaths-v307/red_barrel-normal.webp",2872,358],
 ["assets/ip/v2/p1-deaths/red_barrel-normal-v97.png",2048,256],
 ["assets/ip/deaths-v307/red_barrel-critical.webp",2872,358],
 ["assets/ip/v2/p1-deaths/red_barrel-critical-v97.png",2048,256],
 ["assets/ip/v2/black_barrel.png",1024,512],
 ["assets/ip/deaths-v307/black_barrel-normal.webp",2864,358],
 ["assets/ip/v2/p2-deaths/black_barrel-normal-v100.png",2048,256],
 ["assets/ip/deaths-v307/black_barrel-critical.webp",2872,358],
 ["assets/ip/v2/p2-deaths/black_barrel-critical-v100.png",2048,256],
 ["assets/ip/v2/red_brain_cube.png",1024,512],
 ["assets/ip/deaths-v307/red_brain_cube-normal.webp",2872,358],
 ["assets/ip/v2/p1-deaths/red_brain_cube-normal-v97.png",2048,256],
 ["assets/ip/deaths-v307/red_brain_cube-critical.webp",2864,358],
 ["assets/ip/v2/p1-deaths/red_brain_cube-critical-v97.png",2048,256],
 ["assets/ip/v2/cardboard_box.png",1024,512],
 ["assets/ip/deaths-v307/cardboard_box-normal.webp",2864,358],
 ["assets/ip/v2/p2-deaths/cardboard_box-normal-v100.png",2048,256],
 ["assets/ip/deaths-v307/cardboard_box-critical.webp",2848,355],
 ["assets/ip/v2/p2-deaths/cardboard_box-critical-v100.png",2048,256],
 ["assets/ip/v2/wooden_crate.png",1024,512],
 ["assets/ip/deaths-v307/wooden_crate-normal.webp",2864,357],
 ["assets/ip/v2/p2-deaths/wooden_crate-normal-v100.png",2048,256],
 ["assets/ip/deaths-v307/wooden_crate-critical.webp",2872,358],
 ["assets/ip/v2/p2-deaths/wooden_crate-critical-v100.png",2048,256],
 ["assets/ip/v2/black_brain_cube.png",1024,512],
 ["assets/ip/deaths-v307/black_brain_cube-normal.webp",2864,358],
 ["assets/ip/v2/p2-deaths/black_brain_cube-normal-v100.png",2048,256],
 ["assets/ip/deaths-v307/black_brain_cube-critical.webp",2864,358],
 ["assets/ip/v2/p2-deaths/black_brain_cube-critical-v100.png",2048,256],
 ["assets/ip/v2/yellow_brain_cube.png",1024,512],
 ["assets/ip/deaths-v307/yellow_brain_cube-normal.webp",2856,357],
 ["assets/ip/v2/p1-deaths/yellow_brain_cube-normal-v97.png",2048,256],
 ["assets/ip/deaths-v307/yellow_brain_cube-critical.webp",2864,357],
 ["assets/ip/v2/p1-deaths/yellow_brain_cube-critical-v97.png",2048,256],
 ['assets/ip/v2/elites/trash-bag-v145.png',1344,1176],['assets/ip/v2/elites/volume-bag-v145.png',1344,1176],['assets/ip/v2/elites/water-bottle-v145.png',1344,1176],
 ['assets/ip/v2/big_zombie.png',1024,512],['assets/ip/v2/big_zombie_hd.png',2048,1024],
 ['assets/ip/v2/trash_can.png',1024,512],['assets/ip/v2/trash_can_hd.png',2048,1024],
 ['assets/ip/v2/bosses/water_jug-v146.png',2048,1280],['assets/ip/v2/bosses/large_trash-v146.png',2048,1280],
 ['assets/ip/v2/bosses/water_jug-right-v147.webp',2048,256],['assets/ip/v2/bosses/large_trash-right-v147.webp',2048,256],
 ['assets/ip/deaths-v307/big_zombie-critical.webp',3300,281],['assets/ip/deaths-v307/big_zombie-normal.webp',3048,234],
 ['assets/ip/deaths-v307/large_trash-death.webp',2048,256],['assets/ip/deaths-v307/trash_bag-death.webp',1304,143],
 ['assets/ip/deaths-v307/trash_can-critical.webp',2040,208],['assets/ip/deaths-v307/trash_can-normal.webp',2148,190],
 ['assets/ip/deaths-v307/volume_bag-death.webp',1264,139],['assets/ip/deaths-v307/water_bottle-death.webp',1240,131],
 ['assets/ip/deaths-v307/water_jug-death.webp',2048,252],
 ['assets/ip/v2/p3-deaths/big_zombie-critical-v108.png',6144,512],['assets/ip/v2/p3-deaths/big_zombie-normal-v108.png',6144,512],
 ['assets/ip/v2/p3-deaths/trash_can-critical-v106.png',6144,512],['assets/ip/v2/p3-deaths/trash_can-normal-v106.png',6144,512],
 ['soccer-white-bag-v660.webp',768,768],['soccer-roster.webp',768,2304]
];
const table=new Map(rows.map(([p,w,h])=>[p,{w,h,path:root+p.split('/').at(-1).replace(/\.(png|webp)$/i,'.webp')}]));
const original=new WeakMap();
function entry(src){const [path]=String(src).split(/[?#]/);return table.get(path.replace(/^\.\//,''));}
function route(src){const e=entry(src);return e?e.path+'?v=755-legacy-illustrative':src}
function valid(img,src){const e=entry(src);return !e||img.naturalWidth===e.w&&img.naturalHeight===e.h}
function assign(img,src){
 const e=entry(src);
 if(!e){img.src=src;return img;}
 original.set(img,src);const load=img.onload,error=img.onerror;let fallback=false;
 const retry=()=>{if(fallback)return false;fallback=true;img.onload=load;img.onerror=error;img.src=src;return true;};
 img.onload=function(ev){if(!valid(img,src)&&retry())return;img.onload=load;img.onerror=error;load?.call(img,ev);};
 img.onerror=function(ev){if(retry())return;error?.call(img,ev);};
 img.src=route(src);return img;
}
function tracked(img,src){if(entry(src))original.set(img,src);img.src=route(src);return img}
async function decode(img,src){
 const e=entry(src);img.src=route(src);
 try{await img.decode();if(!valid(img,src))throw Error('Legacy sprite dimensions');}
 catch(error){if(!e)throw error;img.src=src;await img.decode();if(!valid(img,src))throw Error('Legacy fallback dimensions');}
 return img;
}
window.ZZLegacyIllustrative=Object.freeze({route,assign,tracked,decode,valid,original:im=>original.get(im)});
})();
