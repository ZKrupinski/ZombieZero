'use strict';
// Source-based sprite production pass, derived from the approved v755 painted
// plane workflow + v756 art-direction board. Preserve every source alpha,
// pose, frame grid and silhouette. No runtime filters or new draw work.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),sharp=require('sharp');
sharp.cache(false);
const root=path.resolve(__dirname,'../dist');
const ip='assets/ip/';
const specs=[
 ['hero-idle-v55.png',192],['hero-attack-v55.png',192],
 ['hero-car-attack.png',192,'hero-car-attack-illustrative-v756.webp'],
 ['wrench-idle-v264.webp',192],['wrench-swing-v306.webp',192],['wrench-mid-v261.webp',192],
 ['scarlet-idle-v278.webp',192],['scarlet-attack-v280.webp',192],['scarlet-portrait-v277.webp',256],
 ...['luna-idle-v502','luna-attack','luna-hurt','luna-defeat'].map(f=>[f+'.webp',192]),
 ['luna-portrait.webp',256],['luna-idle.webp',192],
 ...['bunny','zero','riot','yuki','peach'].flatMap((id,i)=>{
  const a=['506','509','511','513','516'][i],p=['504','509','512','513','516'][i];
  return ['idle','attack','hurt','defeat'].map(k=>[id+'-'+k+'-v'+a+'.webp',192]).concat([[id+'-portrait-v'+p+'.webp',256]]);
 }),
 ['riot-portrait-v511.webp',256],
 ...['ace','ruby','liam'].map(id=>['soccer-keeper-'+id+'-v689.webp',192])
];
const clamp=(a,l=0,h=255)=>Math.min(h,Math.max(l,a));
const smooth=(x,l,h)=>{const t=clamp((x-l)/(h-l),0,1);return t*t*(3-2*t)};
const luminance=(r,g,b)=>.299*r+.587*g+.114*b;
function renderRGBA(data,w,h,cell){
 const out=Buffer.from(data),luma=new Float32Array(w*h),chroma=new Float32Array(w*h),saturation=new Float32Array(w*h);
 for(let p=0,k=0;p<data.length;p+=4,k++){
  const [r,g,b]=[data[p],data[p+1],data[p+2]];
  luma[k]=luminance(r,g,b);
  chroma[k]=Math.max(r,g,b)-Math.min(r,g,b);
  saturation[k]=chroma[k]/Math.max(1,r,g,b);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x,p=k*4,a=data[p+3];if(!a)continue;
  const r=data[p],g=data[p+1],b=data[p+2],ll=luma[k],s=saturation[k],ch=chroma[k],max=Math.max(r,g,b);
  const cy=Math.floor(y/cell)*cell,cx=Math.floor(x/cell)*cell,limx=Math.min(w,cx+cell),limy=Math.min(h,cy+cell);
  // Coherent surface samples only. Creases, eye whites, grille mesh, letter
  // decals, rim accents, hair tips and vehicle panel seams remain distinct.
  let rr=r*2,gg=g*2,bb=b*2,total=2,edge=0;
  const range=cell>=256?3:2;
  for(let dy=-range;dy<=range;dy++)for(let dx=-range;dx<=range;dx++){
   if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;
   if(xx<cx||xx>=limx||yy<cy||yy>=limy)continue;
   const q=(yy*w+xx)*4;if(data[q+3]<224||a<224)continue;
   const dr=data[q]-r,dg=data[q+1]-g,db=data[q+2]-b;
   const diff=Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db));
   if(Math.abs(dx)+Math.abs(dy)===1)edge=Math.max(edge,diff);
   // Keep hue boundaries; neighbouring intensities belonging to one pigment
   // may soften from raw triangular facets into painted planar gradations.
   const col=Math.max(Math.abs(dr-dg),Math.abs(dg-db),Math.abs(db-dr)),dl=Math.abs(luma[yy*w+xx]-ll);
   const v=(1-smooth(diff,18,57))*(1-smooth(col,9,27))*(1-smooth(dl,16,49))/(1+.42*(dx*dx+dy*dy));
   if(v<.002)continue;rr+=data[q]*v;gg+=data[q+1]*v;bb+=data[q+2]*v;total+=v;
  }
  const protect=smooth(edge,28,76),ink=1-smooth(ll,12,36),white=smooth(ll,202,245)*(1-smooth(s,.13,.36));
  const skin=r>g+8&&g>b+3&&r-b<105&&r>120&&g/r>.56&&b/r>.42;
  const soften=(skin?.91:.76)*(1-protect*.64)*(1-ink*.84)*(1-white*.65);
  let pr=r+(rr/total-r)*soften,pg=g+(gg/total-g)*soften,pb=b+(bb/total-b)*soften;
  const l=luminance(pr,pg,pb),high=smooth(l,152,235),shade=1-smooth(l,34,145);
  // Hand-painted graded tone: deep material contact shadows, pigment-rich
  // middle tones, controlled creamy accents. Never blow highlights to white.
  const colorStrength=smooth(s,.10,.38)*(skin?.38:1);
  const t=l<140?l-(Math.sin(l/140*Math.PI)*10.8):l+Math.sin((l-140)/115*Math.PI)*5.2;
  const satScale=1+(.12+shade*.08)*colorStrength;
  const overlay=(1-ink*.65)*(1-white*.8);
  const shadowTint=shade*(1-smooth(l,65,155))*overlay;
  const litTint=high*overlay;
  let nr=t+(pr-l)*satScale+shadowTint*(skin?2.4:-1.7)+litTint*(skin?1.5:2.0);
  let ng=t+(pg-l)*satScale-shadowTint*(skin?2.2:1.0)+litTint*.1;
  let nb=t+(pb-l)*satScale+shadowTint*(skin?1.5:3.5)-litTint*(skin?2.5:2.7);
  // Color of eyes and tiny light decals remains crisp, not warm-tinted.
  if(white>.65){nr=pr;ng=pg;nb=pb}
  if(ll<15){nr=r;ng=g;nb=b}
  const strength=(.92*(1-.36*ink))*(a<224?.68:1);
  out[p]=Math.round(clamp(r+(nr-r)*strength));out[p+1]=Math.round(clamp(g+(ng-g)*strength));out[p+2]=Math.round(clamp(b+(nb-b)*strength));
 }
 return out;
}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
 const outdir=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||'/tmp/hero-retouch-v756';
 const records=[];
 for(const [name,cell,target] of specs){
  const source=path.normalize(ip+name),dest=path.normalize(ip+(target||name)),src=path.join(root,source),dst=path.join(outdir,dest);
  const original=fs.readFileSync(src),{data,info:{width:w,height:h}}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(w%cell||h%cell)throw Error('Wrong cell geometry '+source+':'+w+'x'+h);
  const result=renderRGBA(data,w,h,cell);
  let encoder=sharp(result,{raw:{width:w,height:h,channels:4}});
  const encoded=dest.endsWith('.png')?await encoder.png({compressionLevel:9,palette:false}).toBuffer():await encoder.webp({lossless:true,quality:100,effort:5}).toBuffer();
  const decoded=await sharp(encoded).ensureAlpha().raw().toBuffer();
  let visible=0,changed=0,error=0,blank=0;
  for(let i=0;i<data.length;i+=4){if(decoded[i+3]!==data[i+3])throw Error('Alpha changed '+source);if(!data[i+3])continue;visible++;if(decoded[i]!==data[i]||decoded[i+1]!==data[i+1]||decoded[i+2]!==data[i+2])changed++;for(let j=0;j<3;j++)error+=(decoded[i+j]-result[i+j])**2;}
  for(let y=0;y<h;y+=cell)for(let x=0;x<w;x+=cell){let found=false;for(let yy=y;yy<y+cell&&!found;yy++)for(let xx=x;xx<x+cell;xx++)if(data[(yy*w+xx)*4+3]){found=true;break}if(!found)blank++;}
  if(error||!changed)throw Error('Codec/color invalid '+source);
  fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,encoded);
  records.push({source,dest,width:w,height:h,cell,cells:w*h/(cell*cell),blank,alphaSha256:sha(data.filter((_,i)=>i%4===3)),sourceSha1:crypto.createHash('sha1').update(original).digest('hex'),sourceSha256:sha(original),sha256:sha(encoded),visible,changed,sourceBytes:original.length,bytes:encoded.length});
  console.log(dest,records.at(-1).cells,changed,encoded.length);
 }
 fs.mkdirSync(path.join(outdir,'assets/ip/hero-illustrative-v756'),{recursive:true});
 fs.writeFileSync(path.join(outdir,'assets/ip/hero-illustrative-v756/manifest.json'),JSON.stringify({version:'v756',artistDirection:'v755 material-specific illustration planes; v756 11-character image-generation art-direction board; exact geometry/alpha; source atlas production pass',records,totalFiles:records.length,totalCells:records.reduce((a,r)=>a+r.cells,0),sourceBytes:records.reduce((a,r)=>a+r.sourceBytes,0),bytes:records.reduce((a,r)=>a+r.bytes,0)},null,2)+'\n');
}
module.exports={renderRGBA,specs};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
