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
 darkbag:[[0,0,0,0],[27,17,14,23],[42,32,26,40],[58,48,38,57],[80,73,59,87],[110,112,93,128],[140,171,139,155],[180,217,174,144],[255,255,244,218]],
 whitebag:[[0,0,0,0],[60,42,39,57],[100,76,76,100],[150,136,131,151],[185,181,176,190],[216,222,213,205],[240,248,239,220],[255,255,251,236]],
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
 enamel:[[0,0,0,0],[30,39,13,24],[70,93,17,34],[115,151,30,36],[164,209,47,43],[202,245,71,52],[233,255,131,76],[255,255,197,130]],
 graphite:[[0,0,0,0],[16,18,17,27],[28,35,39,57],[43,63,72,91],[65,98,112,135],[96,140,151,169],[130,183,191,202],[180,226,229,231],[255,255,255,255]],
 goldShell:[[0,0,0,0],[46,46,28,14],[95,106,61,14],[144,179,109,17],[193,234,159,20],[226,255,202,50],[255,255,242,133]],
 paper:[[0,0,0,0],[42,52,34,35],[90,116,79,55],[135,176,129,83],[168,211,163,107],[209,239,202,148],[239,255,233,186],[255,255,246,213]],
 timber:[[0,0,0,0],[39,49,26,28],[72,81,42,34],[104,125,67,42],[140,175,107,62],[178,212,146,87],[216,239,181,117],[255,255,229,172]],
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

function renderRGBA(input,width,height,id,cellW=width,cellH=height){
 if(!Object.values(SPECS).includes(id))throw Error('Unknown legacy material '+id);
 if(width%cellW||height%cellH||input.length!==width*height*4)throw Error('Bad atlas cells');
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
  r+=k*warm-f*.74;g+=k*.65-f*.62;b+=k*.25+f*.7;
  let light=edge*(.32*Math.max(0,hp)+.09*Math.max(0,top+side));
  if(id==='big_zombie'||id==='trash_can'){
   const n=Math.max(1,Math.round(cellW/128));
   const rel=(dx,dy)=>{if(localX+dx<0||localX+dx>=cellW||localY+dy<0||localY+dy>=cellH)return 0;const z=i+dy*width+dx;return input[z*4+3]>=150?tones[z]:0;};
   const tl=Math.max(0,tone-Math.min(rel(-n,0),rel(0,-n))),br=Math.max(0,tone-Math.min(rel(n,0),rel(0,n)));
   const baseFace=smooth(tone,75,145)*smooth(a,180,245),clip=baseFace*(.35+.65*key);
   const bevel=clip*smooth(tl,18,85)*39,shade=baseFace*smooth(br,35,100)*fill*12;
   const lightPlane=(.4+.6*key)*baseFace*(id==='big_zombie'?26:30);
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
   const broad=mask*((metal?29:20)*key+(metal?16:6)*stripe);
   const bevel=mask*warmBevel*(metal?36:28)*(.40+.60*key);
   const cool=mask*(fill*(metal?24:17)+shadowBevel*fill*11);
   // Warm specular crest and broad soft side plane. Wood/paper remain matte,
   // the metal shells read as glossy painted enamel/graphite, not vector fill.
   r+=broad*.96+bevel*1.22-cool*.89;g+=broad*.81+bevel*.82-cool*.67;b+=broad*.48+bevel*.44+cool*.27;
   if(painted.surface==='timber'||painted.surface==='paper'){
    // Amplify real source wood grain/tape folds only, no synthetic speckles.
    r+=hp*.32;g+=hp*.25;b+=hp*.18;
   }
  }else{
   // Earlier painted object elites/bosses get a visibly clearer warm key,
   // cool lower planes and rim accents while retaining all source detail.
   const n=Math.max(1,Math.round(cellW/128));
   const rel=(dx,dy)=>{if(localX+dx<0||localX+dx>=cellW||localY+dy<0||localY+dy>=cellH)return 0;const j=i+dy*width+dx;return input[j*4+3]>=150?tones[j]:0;};
   const body=smooth(max,38,125)*smooth(a,140,240);
   const warmEdge=body*smooth(tone-Math.min(rel(-n,0),rel(0,-n)),8,68)*(.25+.75*key)*18;
   const extraKey=body*key*17,cool=body*fill*11;
   r+=extraKey+warmEdge*1.15-cool;g+=extraKey*.82+warmEdge*.92-cool*.70;b+=extraKey*.39+warmEdge*.42+cool*.18;
  }
  const dark=edge*.36*Math.max(0,-hp);
  r+=light*1.3-dark;g+=light*.96-dark*.87;b+=light*.44-dark*.51;
  dest[q]=Math.round(clamp(r));dest[q+1]=Math.round(clamp(g));dest[q+2]=Math.round(clamp(b));
 }return dest;
}
module.exports={renderRGBA,SPECS};
