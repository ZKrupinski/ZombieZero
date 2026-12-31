/* Zombie ZERO – material-aware 2D vector-free atlas bake. Preserve all source alpha. */
'use strict';
const clamp=(x,a=0,b=255)=>Math.max(a,Math.min(b,x));
const smooth=(x,a,b)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const Y=(r,g,b)=>.299*r+.587*g+.114*b;
const ramp=(v,stops)=>{for(let i=1;i<stops.length;i++)if(v<=stops[i][0]){const a=stops[i-1],b=stops[i],u=clamp((v-a[0])/(b[0]-a[0]),0,1);return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u];}return stops.at(-1).slice(1);};
const RAMPS={
 green:[[0,0,0,0],[48,15,39,10],[85,34,69,13],[125,68,129,18],[168,102,180,22],[208,139,218,31],[238,184,238,68],[255,232,255,158]],
 teal:[[0,0,0,0],[48,13,31,44],[90,19,68,81],[130,26,118,126],[170,57,174,160],[210,123,218,190],[240,185,243,217],[255,242,255,237]],
 cyan:[[0,0,0,0],[45,9,26,53],[85,18,48,94],[125,30,81,145],[165,47,119,177],[205,75,162,205],[235,136,204,230],[255,218,244,252]],
 blue:[[0,0,0,0],[45,4,20,63],[85,8,35,112],[125,16,67,167],[170,18,86,207],[210,32,124,235],[240,53,168,251],[255,133,217,255]],
 purple:[[0,0,0,0],[35,18,15,30],[55,37,28,51],[85,67,48,83],[125,109,77,126],[167,159,102,172],[209,202,157,211],[255,254,226,249]],
 darkbag:[[0,0,0,0],[27,14,12,19],[42,25,22,32],[58,37,31,46],[80,55,48,67],[110,86,73,98],[140,128,105,132],[180,182,145,144],[255,247,222,198]],
 whitebag:[[0,0,0,0],[60,38,39,54],[100,66,72,95],[150,119,125,146],[185,163,168,186],[216,200,203,215],[240,228,228,233],[255,244,241,237]],
 metal:[[0,0,0,0],[45,31,24,31],[75,74,55,59],[108,126,93,79],[140,173,135,111],[173,211,170,132],[207,236,205,169],[240,255,238,199],[255,255,248,224]],
 brown:[[0,0,0,0],[48,33,18,20],[80,71,40,33],[125,119,75,53],[169,170,112,77],[209,215,161,106],[240,245,213,161],[255,255,246,214]],
 gold:[[0,0,0,0],[48,26,18,7],[85,63,43,10],[125,110,72,13],[170,172,110,15],[205,217,153,23],[238,245,201,59],[255,255,242,151]],
 red:[[0,0,0,0],[55,39,10,15],[96,88,16,25],[145,145,29,39],[188,197,42,45],[224,231,49,45],[248,253,73,54],[255,255,134,108]],
 ivory:[[0,0,0,0],[110,92,86,93],[155,154,138,135],[195,202,185,162],[230,244,229,200],[255,255,249,229]],
 gray:[[0,0,0,0],[48,32,28,36],[90,70,64,75],[132,119,111,118],[177,164,159,172],[215,212,207,224],[255,255,248,238]]};
const SPECS={"red_barrel.png":"red_barrel","red_barrel-normal.webp":"red_barrel","red_barrel-normal-v97.png":"red_barrel","red_barrel-critical.webp":"red_barrel","red_barrel-critical-v97.png":"red_barrel","black_barrel.png":"black_barrel","black_barrel-normal.webp":"black_barrel","black_barrel-normal-v100.png":"black_barrel","black_barrel-critical.webp":"black_barrel","black_barrel-critical-v100.png":"black_barrel","red_brain_cube.png":"red_brain_cube","red_brain_cube-normal.webp":"red_brain_cube","red_brain_cube-normal-v97.png":"red_brain_cube","red_brain_cube-critical.webp":"red_brain_cube","red_brain_cube-critical-v97.png":"red_brain_cube","cardboard_box.png":"cardboard_box","cardboard_box-normal.webp":"cardboard_box","cardboard_box-normal-v100.png":"cardboard_box","cardboard_box-critical.webp":"cardboard_box","cardboard_box-critical-v100.png":"cardboard_box","wooden_crate.png":"wooden_crate","wooden_crate-normal.webp":"wooden_crate","wooden_crate-normal-v100.png":"wooden_crate","wooden_crate-critical.webp":"wooden_crate","wooden_crate-critical-v100.png":"wooden_crate","black_brain_cube.png":"black_brain_cube","black_brain_cube-normal.webp":"black_brain_cube","black_brain_cube-normal-v100.png":"black_brain_cube","black_brain_cube-critical.webp":"black_brain_cube","black_brain_cube-critical-v100.png":"black_brain_cube","yellow_brain_cube.png":"yellow_brain_cube","yellow_brain_cube-normal.webp":"yellow_brain_cube","yellow_brain_cube-normal-v97.png":"yellow_brain_cube","yellow_brain_cube-critical.webp":"yellow_brain_cube","yellow_brain_cube-critical-v97.png":"yellow_brain_cube",'trash-bag-v145.png':'trash_bag','volume-bag-v145.png':'volume_bag','water-bottle-v145.png':'water_bottle','big_zombie.png':'big_zombie','big_zombie_hd.png':'big_zombie','trash_can.png':'trash_can','trash_can_hd.png':'trash_can','water_jug-v146.png':'water_jug','water_jug-right-v147.webp':'water_jug','large_trash-v146.png':'large_trash','large_trash-right-v147.webp':'large_trash','trash_bag-death.webp':'trash_bag','volume_bag-death.webp':'volume_bag','water_bottle-death.webp':'water_bottle','water_jug-death.webp':'water_jug','large_trash-death.webp':'large_trash','big_zombie-normal.webp':'big_zombie','big_zombie-critical.webp':'big_zombie','trash_can-normal.webp':'trash_can','trash_can-critical.webp':'trash_can','big_zombie-normal-v108.png':'big_zombie','big_zombie-critical-v108.png':'big_zombie','trash_can-normal-v106.png':'trash_can','trash_can-critical-v106.png':'trash_can'};
function color(r,g,b,id){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=Y(r,g,b),sat=d/(max||1);
 let hue=0;if(d>0){hue=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;hue*=60;}
 let family,v=max,mix=.72;
 if(l>204&&sat<.22){family=id==='volume_bag'?'whitebag':'ivory';v=l;mix=.78;}
 else if(sat<.14){family=id==='trash_bag'||id==='large_trash'?'darkbag':id==='volume_bag'?'whitebag':id==='trash_can'?'metal':id==='big_zombie'?'brown':'gray';v=l;mix=.78;}
 else if(hue>=65&&hue<163){family='green';mix=.76;}
 else if(hue>=163&&hue<196){family=id==='big_zombie'?'teal':id==='water_bottle'?'cyan':'teal';mix=.76;}
 else if(hue>=196&&hue<252){family=id==='water_jug'?'blue':id==='water_bottle'?'cyan':'blue';mix=id==='water_jug'?.57:.72;}
 else if(hue>=252&&hue<320){family='purple';mix=.70;}
 else if((hue<13||hue>=345)&&sat>.44&&r>75){family='red';mix=.65;}
 else if(hue>=13&&hue<65&&sat>.40){family=hue>36?'gold':'brown';mix=.66;}
 else if(id==='trash_can'){family='metal';v=l;mix=.77;}
 else if(id==='volume_bag'){family='whitebag';v=l;mix=.68;}
 else if(id==='trash_bag'||id==='large_trash'){family='darkbag';v=l;mix=.69;}
 else if(id==='big_zombie'){family='brown';mix=.61;}
 else{family='gray';v=l;mix=.42;}
 const target=ramp(v,RAMPS[family]);mix*=.52+.48*smooth(max,12,44);
 return [r+(target[0]-r)*mix,g+(target[1]-g)*mix,b+(target[2]-b)*mix];
}

// Source-aware material recipes for the seven original hand-drawn object
// families. Concrete surface response, not a universal color overlay.
// Original eye whites, dark mouth/eye features, hazard emblem and exposed
// pink brain remain independent material masks based on source chroma.
const CLASSIC=new Set(['red_barrel','black_barrel','red_brain_cube','cardboard_box','wooden_crate','black_brain_cube','yellow_brain_cube']);
const CLASSIC_RAMPS={
 enamel:[[0,0,0,0],[30,36,10,18],[70,92,15,25],[115,150,24,29],[164,204,37,35],[202,234,48,41],[233,247,63,45],[255,253,83,48]],
 graphite:[[0,0,0,0],[16,17,17,20],[28,30,30,35],[43,48,50,55],[65,72,74,80],[96,101,104,111],[130,130,133,139],[180,170,173,179],[255,235,236,238]],
 goldShell:[[0,0,0,0],[46,46,25,8],[95,106,57,9],[144,177,102,12],[193,231,151,15],[226,246,187,24],[255,253,212,40]],
 paper:[[0,0,0,0],[42,49,32,31],[90,111,75,49],[135,164,118,74],[168,197,150,95],[209,224,183,130],[239,241,208,158],[255,248,221,176]],
 timber:[[0,0,0,0],[39,48,25,23],[72,82,43,30],[104,128,70,44],[140,179,112,68],[178,214,148,90],[216,237,178,115],[255,246,203,138]],
 brain:[[0,0,0,0],[55,77,21,43],[90,129,37,65],[135,188,65,102],[175,230,93,132],[220,255,146,163],[255,255,206,207]]
};
function classicColor(r,g,b,id){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),sat=(max-min)/(max||1),l=Y(r,g,b);
 // The eye and outline boundaries preserve original dark/light identity.
 if(l<18)return {c:[r,g,b],surface:'ink',light:0};
 if(l>178&&sat<.20)return {c:ramp(l,RAMPS.ivory),surface:'ivory',light:.18};
 const isBrain=id.includes('brain_cube')&&r>85&&r>g*1.22&&b>52&&b>g*1.06;
 if(isBrain)return {c:ramp(max,CLASSIC_RAMPS.brain),surface:'brain',light:.55};
 const isRed=r>g*1.30&&r>b*1.22&&sat>.28;
 const isGold=r>90&&g>r*.55&&b<g*.70&&sat>.32;
 let name,value;
 if((id==='black_barrel'||id==='black_brain_cube')&&sat<.28&&l<168){name='graphite';value=l}
 else if((id==='red_barrel'||id==='red_brain_cube')&&isRed){name='enamel';value=max}
 else if(id==='yellow_brain_cube'&&isGold){name='goldShell';value=max}
 else if(id==='black_barrel'&&isGold){return {c:ramp(max,RAMPS.gold),surface:'badge',light:.28}}
 else if(id==='cardboard_box'&&r>g*.98&&g>b*.97&&sat>.12){name='paper';value=l}
 else if(id==='wooden_crate'&&r>g*1.02&&g>b*.95&&sat>.16){name='timber';value=l}
 else if(isGold){return {c:ramp(max,RAMPS.gold),surface:'badge',light:.25}}
 else if(isRed){return {c:ramp(max,RAMPS.red),surface:'shoe',light:.30}}
 else if(l<64){return {c:[r,g,b],surface:'ink',light:.03}}
 else return {c:color(r,g,b,id),surface:'metal',light:.35};
 const t=ramp(value,CLASSIC_RAMPS[name]),mix=.93;
 return {c:t.map((x,i)=>[r,g,b][i]+(x-[r,g,b][i])*mix),surface:name,light:1};
}


// Denoise only flat source surfaces. Material labels protect actual geometry,
// outlines, teeth, eyes, exposed brain and material boundaries. A median
// source sample is used only inside a coherent plane, never over silhouette
// or connected seam/crease. Original alpha is byte-exact.
function flatLabel(r,g,b,id){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),sat=(max-min)/(max||1),l=Y(r,g,b);
 if(l<18)return 0;
 const brain=id.includes('brain_cube')&&r>85&&r>g*1.22&&b>52&&b>g*1.06;
 if(brain)return 0;
 // White fabric and black bag cloth: preserve brightly lit teeth/eyes and
 // all green limbs, eyebrows, ties and colored accessories.
 if(id==='volume_bag'&&sat<.21&&l>130&&l<230)return 9;
 if((id==='trash_bag'||id==='large_trash')&&sat<.29&&l>23&&l<160)return 10;
 if(l>178&&sat<.20)return 0;
 const isRed=r>g*1.30&&r>b*1.22&&sat>.28,isGold=r>90&&g>r*.55&&b<g*.70&&sat>.32;
 if((id==='black_barrel'||id==='black_brain_cube')&&sat<.28&&l<168)return 1;
 if((id==='red_barrel'||id==='red_brain_cube')&&isRed)return 2;
 if(id==='yellow_brain_cube'&&isGold)return 3;
 if(id==='cardboard_box'&&r>g*.98&&g>b*.97&&sat>.12)return 4;
 if(id==='wooden_crate'&&r>g*1.02&&g>b*.95&&sat>.16)return 5;
 if(id==='big_zombie'&&g>r*1.14&&b>r*1.08&&l>40)return 6;
 if(id==='trash_can'&&sat<.39&&l>45&&l<178)return 7;
 if(id==='water_jug'&&b>r*1.25&&b>g*1.08&&l>40)return 8;
 return 0;
}

// Cardboard source used two nearby tan palette values as random blotches on
// the broad face. Remove only enclosed, compact same-material islands,
// leaving actual edge-connected side planes and elongated tape/crease seams.
function cleanPaperIslands(input,w,h,cw,ch,id){
 if(id!=='cardboard_box')return input;
 const changed=new Uint8Array(input),seen=new Uint8Array(w*h),lab=new Uint8Array(w*h),lum=new Float32Array(w*h);
 for(let i=0,p=0;i<lab.length;i++,p+=4){lum[i]=Y(input[p],input[p+1],input[p+2]);if(input[p+3]>=235)lab[i]=flatLabel(input[p],input[p+1],input[p+2],id);}
 const cap=Math.min(420,Math.round(cw*ch*.021));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const seed=y*w+x; if(seen[seed]||lab[seed]!==4)continue;
  const origin=lum[seed],baseX=x-x%cw,baseY=y-y%ch,queue=[seed],neighbors=new Map();seen[seed]=1;
  let touched=false,x0=x,x1=x,y0=y,y1=y;
  for(let k=0;k<queue.length;k++){
   const i=queue[k],ix=i%w,iy=(i-ix)/w;
   x0=Math.min(x0,ix);x1=Math.max(x1,ix);y0=Math.min(y0,iy);y1=Math.max(y1,iy);
   for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const nx=ix+dx,ny=iy+dy;if(nx<baseX||nx>=baseX+cw||ny<baseY||ny>=baseY+ch){touched=true;continue;}
    const n=ny*w+nx;if(lab[n]!==4){touched=true;continue;}
    if(Math.abs(lum[n]-origin)<2.2){if(!seen[n]){seen[n]=1;queue.push(n)};continue;}
    const tone=Math.round(lum[n]);if(Math.abs(tone-origin)>31){touched=true;continue;}
    const p=n*4,c=neighbors.get(tone)||[0,0,0,0];c[0]++;c[1]+=input[p];c[2]+=input[p+1];c[3]+=input[p+2];neighbors.set(tone,c);
   }
  }
  const ww=x1-x0+1,hh=y1-y0+1;
  if(touched||queue.length>cap||ww>hh*3.4||hh>ww*3.4||!neighbors.size)continue;
  const items=[...neighbors.values()].sort((a,b)=>b[0]-a[0]),top=items[0],total=items.reduce((a,b)=>a+b[0],0);
  if(top[0]<total*.66)continue;
  for(const i of queue)for(let c=0;c<3;c++)changed[i*4+c]=Math.round(top[c+1]/top[0]);
 }
 return changed;
}


// Preserve source wood board seams, X braces and long coherent grain. A line
// must have consistent material/tone samples along its tangent and a
// distinguishable opposite-side contrast. Random single-pixel noise cannot
// pass this mask, while actual board geometry survives the plane cleanup.
function coherentWoodLines(input,w,h,cw,ch,id){
 if(id!=='wooden_crate')return null;
 const result=new Int8Array(w*h),lum=new Float32Array(w*h),mat=new Uint8Array(w*h);
 for(let i=0,q=0;i<mat.length;i++,q+=4){lum[i]=Y(input[q],input[q+1],input[q+2]);if(input[q+3]>=225)mat[i]=flatLabel(input[q],input[q+1],input[q+2],id);}
 const directions=[[1,0,0,1],[0,1,1,0],[1,1,1,-1],[1,-1,1,1],[2,1,0,1],[2,-1,0,1],[3,1,0,1],[3,-1,0,1]];
 for(let y=4;y<h-4;y++)for(let x=6;x<w-6;x++){
  const lx=x%cw,ly=y%ch;if(lx<6||lx>=cw-6||ly<4||ly>=ch-4)continue;
  const i=y*w+x;if(mat[i]!==5)continue;const tone=lum[i];let best=0;
  for(const [dx,dy,px,py] of directions){
   const d=dy*w+dx,normal=py*w+px;
   const along=[i-d*2,i-d,i+d,i+d*2];let n=0;
   for(const q of along)if(mat[q]===5&&Math.abs(lum[q]-tone)<=7.5)n++;
   if(n<3)continue;
   const a=i-normal*2,b=i+normal*2;
   if(mat[a]!==5||mat[b]!==5)continue;
   const left=tone-lum[a],right=tone-lum[b];
   let contrast=0;
   if(left*right>0&&Math.abs(left)>=2.8&&Math.abs(right)>=2.8)contrast=(left+right)*.5;
   else if(Math.abs(left)>=6&&Math.abs(right)<4)contrast=left*.74;
   else if(Math.abs(right)>=6&&Math.abs(left)<4)contrast=right*.74;
   if(!contrast)continue;contrast=clamp(contrast,-24,24);
   if(Math.abs(contrast)>Math.abs(best))best=contrast;
  }
  result[i]=Math.round(best);
 }
 return result;
}

function cleanPlaneSpeckles(input,w,h,cw,ch,id,woodLines=null){
 input=cleanPaperIslands(input,w,h,cw,ch,id);
 const out=new Uint8Array(input),labels=new Uint8Array(w*h),lum=new Float32Array(w*h);
 for(let i=0,q=0;i<labels.length;i++,q+=4){lum[i]=Y(input[q],input[q+1],input[q+2]);if(input[q+3]>=235)labels[i]=flatLabel(input[q],input[q+1],input[q+2],id);}
 const med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1]};
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const lx=x%cw,ly=y%ch;if(lx<2||ly<2||lx>=cw-2||ly>=ch-2)continue;
  const i=y*w+x,q=i*4;if(woodLines?.[i])continue;let lab=labels[i],isolated=false;
  if(!lab&&CLASSIC.has(id)&&input[q+3]>=235&&lum[i]>22&&lum[i]<178){const c=labels[i-1];if(c&&labels[i+1]===c&&labels[i-w]===c&&labels[i+w]===c&&labels[i-w-1]===c&&labels[i+w+1]===c){lab=c;isolated=true;}}
  if(!lab)continue;
  if(labels[i-1]!==lab||labels[i+1]!==lab||labels[i-w]!==lab||labels[i+w]!==lab)continue;
  const local=[lum[i],lum[i-1],lum[i+1],lum[i-w],lum[i+w],lum[i-w-1],lum[i+w+1]];
  if(!isolated&&Math.max(...local)-Math.min(...local)<3.2)continue;
  const list=[[],[],[]],ys=[],left=[],right=[],top=[],bottom=[];
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const k=i+dy*w+dx;if(labels[k]!==lab)continue;const u=k*4;
   ys.push(lum[k]);if(dx<0)left.push(lum[k]);if(dx>0)right.push(lum[k]);if(dy<0)top.push(lum[k]);if(dy>0)bottom.push(lum[k]);for(let c=0;c<3;c++)list[c].push(input[u+c]);
  }
  if(ys.length<19||left.length<5||right.length<5||top.length<5||bottom.length<5)continue;
  const opposite=Math.abs(med(left)-med(right))+Math.abs(med(top)-med(bottom));
  if(opposite>(lab===1||lab===10?18:lab===9?20:26))continue;
  const tone=med(ys),low=ys[4],high=ys[ys.length-5],spread=high-low;
  if(spread>(lab===1||lab===10?24:lab===9?25:45))continue;
  const residual=Math.abs(lum[i]-tone);
  const strength=isolated?1:CLASSIC.has(id)?(residual>6?.98:.90):(residual>8?.84:.58);
  for(let c=0;c<3;c++)out[q+c]=Math.round(input[q+c]+(med(list[c])-input[q+c])*strength);
 }
 return out;
}


const BAG_TONES={
 white:[[0,117,130,159],[.22,146,159,182],[.47,176,183,199],[.72,211,214,222],[1,238,235,230]],
 black:[[0,14,13,19],[.22,29,26,38],[.47,55,48,67],[.72,101,89,111],[1,160,135,140]]
};
// Identify fabric facets from the original raster, with a small protected
// region surrounding source-red pupils and mouth. This protects teeth and
// eye whites even on the white bag; actual cloth folds retain source shape.
function bagPlanes(input,w,h,cw,ch,id){
 if(id!=='volume_bag'&&id!=='trash_bag'&&id!=='large_trash')return null;
 const cols=w/cw,rows=h/ch,white=id==='volume_bag',mask=new Uint8Array(w*h),protectedFace=new Uint8Array(w*h);
 const hist=Array.from({length:cols*rows},()=>new Uint32Array(256));const totals=new Uint32Array(hist.length);
 const radius=Math.max(3,Math.round(cw*.075)),redMask=new Uint8Array(w*h),horizontal=new Uint8Array(w*h);
 // Red source pupils/mouth protection via separable local dilation per cel.
 // Same bounded neighborhood as a paint mask; linear-time on large strips.
 for(let i=0,q=0;i<redMask.length;i++,q+=4){const r=input[q],g=input[q+1],b=input[q+2];if(input[q+3]>=150&&r>=90&&r>=g*1.65&&r>=b*1.35)redMask[i]=1;}
 for(let y=0;y<h;y++)for(let base=0;base<w;base+=cw){
  let n=0;for(let x=base;x<=Math.min(base+cw-1,base+radius);x++)n+=redMask[y*w+x];
  for(let x=base;x<base+cw;x++){
   horizontal[y*w+x]=n>0?1:0;
   if(x-radius>=base)n-=redMask[y*w+x-radius];
   if(x+radius+1<base+cw)n+=redMask[y*w+x+radius+1];
  }
 }
 for(let x=0;x<w;x++)for(let base=0;base<h;base+=ch){
  let n=0;for(let y=base;y<=Math.min(base+ch-1,base+radius);y++)n+=horizontal[y*w+x];
  for(let y=base;y<base+ch;y++){
   protectedFace[y*w+x]=n>0?1:0;
   if(y-radius>=base)n-=horizontal[(y-radius)*w+x];
   if(y+radius+1<base+ch)n+=horizontal[(y+radius+1)*w+x];
  }
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,q=i*4,r=input[q],g=input[q+1],b=input[q+2],max=Math.max(r,g,b),min=Math.min(r,g,b),sat=(max-min)/(max||1),l=Y(r,g,b);
  if(input[q+3]<135)continue;
  const eye=protectedFace[i]&&l>192&&sat<.25;
  if(eye){mask[i]=2;continue;}
  if(protectedFace[i])continue;
  const cloth=white?(l>133&&sat<.28):(l>25&&l<186&&sat<.37&&!(g>r*1.12&&g>b*1.12));
  if(!cloth)continue;
  mask[i]=1;const k=Math.floor(y/ch)*cols+Math.floor(x/cw);
  hist[k][Math.round(l)]++;totals[k]++;
 }
 const q=(a,n,p)=>{let count=0;for(let i=0;i<a.length;i++){count+=a[i];if(count>=n*p)return i}return 255;};
 const ranges=hist.map((a,i)=>{const n=totals[i];if(n<30)return white?[110,235]:[24,150];let lo=q(a,n,.045),hi=q(a,n,.94);if(hi-lo<31){lo=Math.max(0,lo-12);hi=Math.min(255,hi+19)}return[lo,hi]});
 return {mask,ranges,white,cols};
}


// Remove the whitish RGB matte only at external partially transparent
// contours of the white 50L bag. Actual geometry and alpha remain identical;
// the existing game-native 1px clean-up therefore keeps exactly its old
// collision/foot pivot and antialias profile. No interior cloth translucency
// or closed eye/teeth boundaries are filtered.
function decontaminateVolumeExterior(dest,src,w,h,cw,ch,id){
 if(id!=='volume_bag')return dest;
 const outside=new Uint8Array(w*h),queue=new Int32Array(cw*ch),rad=Math.max(3,Math.round(Math.min(cw,ch)*.026));
 const material=(r,g,b)=>{const m=Math.max(r,g,b),n=Math.min(r,g,b);if(m<66)return 3;if(g>r*1.13&&g>b*1.12)return 1;if(r>g*1.28&&r>b*1.18&&m-n>32)return 2;return 0;};
 for(let cy=0;cy<h;cy+=ch)for(let cx=0;cx<w;cx+=cw){
  let head=0,tail=0;const visit=(x,y)=>{const p=y*w+x;if(outside[p]||src[p*4+3]>=90)return;outside[p]=1;queue[tail++]=p;};
  for(let x=cx;x<cx+cw;x++){visit(x,cy);visit(x,cy+ch-1)}
  for(let y=cy;y<cy+ch;y++){visit(cx,y);visit(cx+cw-1,y)}
  while(head<tail){const p=queue[head++],x=p%w,y=(p-x)/w;if(x>cx)visit(x-1,y);if(x+1<cx+cw)visit(x+1,y);if(y>cy)visit(x,y-1);if(y+1<cy+ch)visit(x,y+1);}
  for(let y=cy;y<cy+ch;y++)for(let x=cx;x<cx+cw;x++){
   const i=y*w+x,p=i*4,a=src[p+3];if(a===0||a>=216)continue;
   let external=outside[i]===1;
   if(!external)for(let dy=-1;dy<=1&&!external;dy++)for(let dx=-1;dx<=1;dx++)if(x+dx>=cx&&x+dx<cx+cw&&y+dy>=cy&&y+dy<cy+ch&&outside[i+dy*w+dx]){external=true;break;}
   if(!external)continue;
   const own=material(src[p],src[p+1],src[p+2]);let best=-1,bestScore=Infinity;
   for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){
    if(!dx&&!dy||dx*dx+dy*dy>rad*rad||x+dx<cx||x+dx>=cx+cw||y+dy<cy||y+dy>=cy+ch)continue;
    const q=(i+dy*w+dx)*4;if(src[q+3]<216)continue;
    const other=material(src[q],src[q+1],src[q+2]),score=dx*dx+dy*dy+(own!==0&&other!==own?3:0);
    if(score<bestScore){best=q;bestScore=score;}
   }
   if(best<0)continue;
   const mix=a<90?1:a<160?.96:.86;
   for(let c=0;c<3;c++)dest[p+c]=Math.round(dest[p+c]+(dest[best+c]-dest[p+c])*mix);
  }
 }
 return dest;
}

function renderRGBA(input,width,height,id,cellW=width,cellH=height){
 if(!Object.values(SPECS).includes(id))throw Error('Unknown legacy material '+id);
 if(width%cellW||height%cellH||input.length!==width*height*4)throw Error('Bad atlas cells');
 const sourceInput=input,woodLines=coherentWoodLines(input,width,height,cellW,cellH,id);
 input=cleanPlaneSpeckles(input,width,height,cellW,cellH,id,woodLines);
 const fabric=bagPlanes(input,width,height,cellW,cellH,id);
 const dest=new Uint8Array(input.length),tones=new Float32Array(width*height);
 const cols=width/cellW,rows=height/cellH,boxes=Array.from({length:cols*rows},()=>[cellW,cellH,0,0]);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(input[(y*width+x)*4+3]>160){
  const box=boxes[Math.floor(y/cellH)*cols+Math.floor(x/cellW)];
  const lx=x%cellW,ly=y%cellH;
  box[0]=Math.min(box[0],lx);box[1]=Math.min(box[1],ly);box[2]=Math.max(box[2],lx);box[3]=Math.max(box[3],ly);
 }
 for(let i=0,p=0;i<tones.length;i++,p+=4)tones[i]=Y(input[p],input[p+1],input[p+2]);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x,q=i*4,a=input[q+3];dest[q+3]=a;
  if(!a){dest[q]=input[q];dest[q+1]=input[q+1];dest[q+2]=input[q+2];continue}
  const painted=CLASSIC.has(id)?classicColor(input[q],input[q+1],input[q+2],id):null;
  let [r,g,b]=painted?painted.c:color(input[q],input[q+1],input[q+2],id);
  const localX=x%cellW,localY=y%cellH,tone=tones[i];let count=0,sum=0,top=0,side=0;
  const use=k=>{if(input[k*4+3]>a*.7){sum+=tones[k];count++;return true}return false};
  if(localX>0){if(use(i-1))side=clamp(tone-tones[i-1],-36,36)}
  if(localY>0){if(use(i-width))top=clamp(tone-tones[i-width],-36,36)}
  if(localX<cellW-1)use(i+1);if(localY<cellH-1)use(i+width);
  const hp=count?clamp(tone-sum/count,-19,19):0;
  const edge=smooth(tone,25,90)*smooth(a,75,220);
  const box=boxes[Math.floor(y/cellH)*cols+Math.floor(x/cellW)];
  const nx=clamp((localX-box[0])/Math.max(1,box[2]-box[0]),0,1),ny=clamp((localY-box[1])/Math.max(1,box[3]-box[1]),0,1);
  const key=smooth(1-(nx*.82+ny*.55),.35,.94),fill=smooth(nx*.62+ny*.60,.36,.94);
  const max=Math.max(input[q],input[q+1],input[q+2]),min=Math.min(input[q],input[q+1],input[q+2]);
  const sheen=smooth(max,35,170)*smooth(a,90,230),k=key*sheen*(id==='big_zombie'?24:id==='trash_can'?25:id==='volume_bag'?20:22),f=fill*sheen*9;
  let warm=(max-min<42||id==='trash_can'||id==='trash_bag'||id==='large_trash')?1:.72;
  if(!painted){const strength=id==='volume_bag'?.31:.64;r+=(k*warm-f*.74)*strength;g+=(k*.65-f*.62)*strength;b+=(k*.25+f*.7)*strength;}
  let light=edge*(.19*Math.max(0,hp)+.05*Math.max(0,top+side))*(painted?.light??1);
  if(id==='big_zombie'||id==='trash_can'){
   const n=Math.max(1,Math.round(cellW/128));
   const rel=(dx,dy)=>{if(localX+dx<0||localX+dx>=cellW||localY+dy<0||localY+dy>=cellH)return 0;const z=i+dy*width+dx;return input[z*4+3]>=150?tones[z]:0;};
   const tl=Math.max(0,tone-Math.min(rel(-n,0),rel(0,-n))),br=Math.max(0,tone-Math.min(rel(n,0),rel(0,n)));
   const baseFace=smooth(tone,75,145)*smooth(a,180,245),clip=baseFace*(.35+.65*key);
   const bevel=clip*smooth(tl,18,85)*27,shade=baseFace*smooth(br,35,100)*fill*12;
   const lightPlane=(.4+.6*key)*baseFace*(id==='big_zombie'?17:21);
   r+=(bevel+lightPlane)*1.12-shade*.80;g+=(bevel+lightPlane)*.90-shade*.65;b+=(bevel+lightPlane)*.45+shade*.28;
   light+=clip*Math.max(0,hp)*.16;
  }
  // Original source edge/crease samples, clipped to same frame. Painted
  // surface bevels are directional and material-specific; no new silhouette,
  // invented mouth shapes or noisy per-frame textures.
  if(painted){
   const n=Math.max(1,Math.round(cellW/128)),reach=n*2;
   const rel=(dx,dy)=>{if(localX+dx<0||localX+dx>=cellW||localY+dy<0||localY+dy>=cellH)return {tone:0,opaque:false};const z=i+dy*width+dx;return {tone:tones[z],opaque:input[z*4+3]>=150}};
   const left=rel(-n,0),above=rel(0,-n),right=rel(n,0),below=rel(0,n);
   const nearL=rel(-reach,0),nearT=rel(0,-reach);
   const edgePower=(u)=>u.opaque?smooth(tone-u.tone,4,34):.82;
   const warmBevel=Math.max(edgePower(left),edgePower(above),.50*edgePower(nearL),.50*edgePower(nearT));
   const shadowBevel=Math.max(right.opaque?smooth(tone-right.tone,4,43):.45,below.opaque?smooth(tone-below.tone,4,43):.45);
   const mask=painted.light*smooth(a,100,245);
   const metal=painted.surface==='enamel'||painted.surface==='graphite'||painted.surface==='goldShell';
   const cylinder=id==='red_barrel'||id==='black_barrel';
   const stripe=cylinder?Math.exp(-Math.pow((nx-.23)/.15,2))*.8:0;
   const graphite=painted.surface==='graphite';
   const broad=mask*((graphite?20:metal?17:10)*key+(metal?8:3)*stripe);
   const bevel=mask*warmBevel*(graphite?32:metal?23:15)*(.40+.60*key);
   const cool=mask*(fill*(graphite?13:metal?16:11)+shadowBevel*fill*7);
   // Warm specular crest and broad soft side plane. Wood/paper remain matte,
   // the metal shells read as glossy painted enamel/graphite, not vector fill.
   r+=broad*.90+bevel*1.04-cool*.73;g+=broad*.63+bevel*.58-cool*.60;b+=broad*.20+bevel*.24+cool*.07;
   if(painted.surface==='timber'||painted.surface==='paper'){
    // Amplify real source wood grain/tape folds only, no synthetic speckles.
    r+=hp*.06;g+=hp*.045;b+=hp*.025;
   }
  }else{
   // Earlier painted object elites/bosses get a visibly clearer warm key,
   // cool lower planes and rim accents while retaining all source detail.
   const n=Math.max(1,Math.round(cellW/128));
   const rel=(dx,dy)=>{if(localX+dx<0||localX+dx>=cellW||localY+dy<0||localY+dy>=cellH)return 0;const j=i+dy*width+dx;return input[j*4+3]>=150?tones[j]:0;};
   const body=smooth(max,38,125)*smooth(a,140,240);
   const strength=id==='volume_bag'?.22:id==='trash_bag'? .44:.64;
   const warmEdge=body*smooth(tone-Math.min(rel(-n,0),rel(0,-n)),8,68)*(.25+.75*key)*18*strength;
   const extraKey=body*key*17*strength,cool=body*fill*11*strength;
   r+=extraKey+warmEdge*1.15-cool;g+=extraKey*.82+warmEdge*.92-cool*.70;b+=extraKey*.39+warmEdge*.42+cool*.18;
  }
  const dark=edge*.27*Math.max(0,-hp)*(painted?.light??1);
  r+=light*1.13-dark;g+=light*.78-dark*.87;b+=light*.27-dark*.51;
  
// Material-specific saturation guards: colored planes must remain colored,
// not drift toward chalk-white at the lit edge. Matte paper and timber
// remain warmer on top, deep colored on the opposing plane.
  if(painted){
   if(painted.surface==='goldShell'){g=Math.min(g,220);b=Math.min(b,g*.36);}
   if(painted.surface==='enamel'){g=Math.min(g,r*.53);b=Math.min(b,r*.32);}
   if(painted.surface==='graphite'){const l=Y(r,g,b);r=r*.58+l*.42;g=g*.58+l*.42;b=b*.58+l*.42;const topPlane=painted.light*smooth(a,100,245)*key*smooth(tone,42,65)*11;r+=topPlane;g+=topPlane*.92;b+=topPlane*.74;}
   if(painted.surface==='paper')b=Math.min(b,r*.79);
   if(painted.surface==='timber'){b=Math.min(b,r*.72);const line=woodLines?.[i]||0;if(line<0){r+=line*.91;g+=line*.74;b+=line*.52;}else if(line>0){r+=line*.66;g+=line*.44;b+=line*.21;}}
  }else if(id==='volume_bag'||id==='trash_bag'||id==='large_trash'){
   // Actual bag facets are separated by source-tone contrast, not arbitrary
   // gradients. White bag retains cool cloth shadows and pale cream top;
   // black bag retains dark neutral-violet folds and a restrained warm peak.
   const lab=flatLabel(input[q],input[q+1],input[q+2],id);
   const cloth=lab===9||lab===10;
   if(cloth){
    const face=smooth(a,140,235);
    // Opposing fold plane receives colored, not white, shading.
    const shadow=face*fill*(lab===9?14:8);
    const over=face*key*(lab===9?10:8);
    const accent=face*smooth(Math.max(top,side),6,32)*(lab===9?9:12)*(.45+.55*key);
    r+=over*.70+accent*.72-shadow*.92;
    g+=over*.39+accent*.47-shadow*.65;
    b+=over*.10+accent*.22+shadow*.20;
    if(lab===9){r=Math.min(r,241);g=Math.min(g,239);b=Math.min(b,242);}
    else{const l=Y(r,g,b);if(l<100){r=r*.72+l*.28;g=g*.72+l*.28;b=b*.78+l*.22;}}
   }
  }

  // Sculpt cloth from the actual per-frame tonal planes. Four soft-edged
  // cel bands enhance existing folds, rather than whitening entire faces.
  if(fabric?.mask[i]===1){
   const bounds=fabric.ranges[Math.floor(y/cellH)*fabric.cols+Math.floor(x/cellW)],v=clamp((tone-bounds[0])/Math.max(1,bounds[1]-bounds[0]),0,1);
   const steps=5;
   const vBand=.52*(Math.round(v*steps)/steps)+.48*v;
   const c=ramp(vBand,fabric.white?BAG_TONES.white:BAG_TONES.black);
   const weight=fabric.white?.72:.80;
   r=r*(1-weight)+c[0]*weight;g=g*(1-weight)+c[1]*weight;b=b*(1-weight)+c[2]*weight;
   // Warm painted crease highlight on existing upper-left facets only.
   const warmEdge=smooth(Math.max(top,side),6,42)*smooth(a,135,235)*(fabric.white?8:13)*(.40+.6*key);
   const foldShadow=Math.max(0,-hp)*(fabric.white?.65:.45)*smooth(a,135,235);
   r+=warmEdge-foldShadow*.95;g+=warmEdge*.66-foldShadow*.72;b+=warmEdge*.20-foldShadow*.30;
   // Local colored illumination stays saturated; opposing fabric planes are cool.
   if(fabric.white){r+=key*6-fill*7;g+=key*2-fill*4;b-=key*6;}
   else{r+=key*6-fill*5;g+=key*3-fill*4;b-=key*2;}
   if(fabric.white){r=Math.min(r,244);g=Math.min(g,242);b=Math.min(b,244);}
   else{r=Math.min(r,175);g=Math.min(g,166);b=Math.min(b,177);}
  }else if(fabric?.mask[i]===2){
   // The small face highlights stay crisp and separate from cloth material.
   const c=ramp(tone,RAMPS.ivory);r=r*.40+c[0]*.60;g=g*.40+c[1]*.60;b=b*.40+c[2]*.60;
  }

  dest[q]=Math.round(clamp(r));dest[q+1]=Math.round(clamp(g));dest[q+2]=Math.round(clamp(b));
 }return decontaminateVolumeExterior(dest,sourceInput,width,height,cellW,cellH,id);
}
module.exports={renderRGBA,SPECS};
