'use strict';
// Offline-only Node + sharp authoring tool. Produces exact source alpha, same cell geometry, lossless WebP.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),sharp=require('sharp');
const {renderRGBA,SPECS}=require('./render-legacy-illustrative-v754.cjs');
const root=path.resolve(__dirname,'..','dist'),dest=path.join(root,'assets/ip/v2/legacy-illustrative-v754');
const specs=Object.entries(SPECS),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const sourceNames=new Map(walk(root).filter(x=>!x.startsWith(dest)).map(x=>[path.basename(x),x]));
const deathGeometry={"black_barrel-critical.webp":[359,358],"black_barrel-normal.webp":[358,358],"black_brain_cube-critical.webp":[358,358],"black_brain_cube-normal.webp":[358,358],"cardboard_box-critical.webp":[356,355],"cardboard_box-normal.webp":[358,358],"red_barrel-critical.webp":[359,358],"red_barrel-normal.webp":[359,358],"red_brain_cube-critical.webp":[358,358],"red_brain_cube-normal.webp":[359,358],"wooden_crate-critical.webp":[359,358],"wooden_crate-normal.webp":[358,357],"yellow_brain_cube-critical.webp":[358,357],"yellow_brain_cube-normal.webp":[357,357],'big_zombie-critical.webp':[275,281],'big_zombie-normal.webp':[254,234],'trash_can-critical.webp':[170,208],'trash_can-normal.webp':[179,190],'trash_bag-death.webp':[163,143],'volume_bag-death.webp':[158,139],'water_bottle-death.webp':[155,131],'water_jug-death.webp':[256,252],'large_trash-death.webp':[256,256]};
function cellSize(name,w,h){if(deathGeometry[name])return deathGeometry[name];if(name.includes('-v108.png')||name.includes('-v106.png'))return[512,512];if(name.includes('-v97.png')||name.includes('-v100.png'))return[256,256];if(name.includes('soccer'))return[192,192];return[w/8,w/8];}
async function main(){
 fs.mkdirSync(dest,{recursive:true});const results=[];
 for(const [name,id] of [...specs,['soccer-white-bag-v660.webp','volume_bag'],['soccer-roster.webp','roster']]){
  const file=sourceNames.get(name);if(!file)throw Error('Missing '+name);
  const {data,info:{width:w,height:h}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const [cw,ch]=cellSize(name,w,h);if(w%cw||h%ch)throw Error(`Bad atlas geometry ${name}: ${w}x${h}, expected cel ${cw}x${ch}`);let result;
  if(id==='roster'){result=new Uint8Array(data.length);const groupHeight=4*ch;
   for(const [i,family] of ['trash_bag','volume_bag','water_bottle'].entries()){
    const rowBytes=groupHeight*w*4,src=data.subarray(i*rowBytes,(i+1)*rowBytes);
    result.set(renderRGBA(src,w,groupHeight,family,cw,ch),i*rowBytes);
   }
  }else result=renderRGBA(data,w,h,id,cw,ch);
  const base=name.replace(/\.(png|webp)$/,'')+'.webp',out=path.join(dest,base);
  await sharp(Buffer.from(result),{raw:{width:w,height:h,channels:4}}).webp({lossless:true,quality:100,effort:5}).toFile(out);
  const {data:decoded,info}=await sharp(out).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==w||info.height!==h||decoded.length!==data.length)throw Error('Geometry change '+name);
  let changed=0,rmse=0,visible=0,blank=0;
  for(let p=0;p<data.length;p+=4){
   if(decoded[p+3]!==data[p+3])throw Error('Alpha changed '+name+' '+p);
   if(data[p+3]){visible++;if(data[p]!==decoded[p]||data[p+1]!==decoded[p+1]||data[p+2]!==decoded[p+2])changed++;for(let i=0;i<3;i++)rmse+=(decoded[p+i]-result[p+i])**2;}
  }
  for(let cy=0;cy<h;cy+=ch)for(let cx=0;cx<w;cx+=cw){let cellVisible=false;for(let y=cy;y<cy+ch&&!cellVisible;y++)for(let x=cx;x<cx+cw;x++)if(data[(y*w+x)*4+3]>0){cellVisible=true;break;}if(!cellVisible)blank++;}
  const rec={source:path.relative(root,file).replace(/\\/g,'/'),variant:path.relative(root,out).replace(/\\/g,'/'),id,width:w,height:h,cellWidth:cw,cellHeight:ch,cells:w/cw*h/ch,blank,alphaExact:true,sourceBytes:fs.statSync(file).size,bytes:fs.statSync(out).size,decodedBytes:data.length,visible,changed,codecRGBRmse:+Math.sqrt(rmse/(3*visible)).toFixed(3),sourceSha256:sha(fs.readFileSync(file)),sha256:sha(fs.readFileSync(out))};
  results.push(rec);console.log(base,rec.cells,rec.bytes,rec.codecRGBRmse);
 }
 const manifest={version:'legacy-illustrative-v755',rendererSha256:sha(fs.readFileSync(path.join(__dirname,'render-legacy-illustrative-v754.cjs'))),packerSha256:sha(fs.readFileSync(__filename)),render:'family-specific painted material planes and directional bevels; exact source-alpha offline bake',totalFiles:results.length,totalCells:results.reduce((a,r)=>a+r.cells,0),totalBytes:results.reduce((a,r)=>a+r.bytes,0),originalBytes:results.reduce((a,r)=>a+r.sourceBytes,0),files:results};
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('COMPLETE',manifest.totalFiles,manifest.totalCells,manifest.totalBytes,manifest.originalBytes);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
