'use strict';
// Offline-only exact-RGBA bake. Targeted mode reuses hash-verified unaffected
// sprites and preserves the other two families in the mixed Soccer roster.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),sharp=require('sharp');
const {renderRGBA,SPECS}=require('./render-legacy-illustrative-v754.cjs');
// Never permit libvips' filename operation cache to supply stale prior-art pixels after overwrite.
sharp.cache(false);
const root=path.resolve(__dirname,'..','dist'),dest=path.join(root,'assets/ip/v2/legacy-illustrative-v754');
const specs=Object.entries(SPECS),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const rel=p=>path.relative(root,p).replace(/\\/g,'/');
const sourceNames=new Map(walk(root).filter(x=>!x.startsWith(dest)).map(x=>[path.basename(x),x]));
const deathGeometry={"black_barrel-critical.webp":[359,358],"black_barrel-normal.webp":[358,358],"black_brain_cube-critical.webp":[358,358],"black_brain_cube-normal.webp":[358,358],"cardboard_box-critical.webp":[356,355],"cardboard_box-normal.webp":[358,358],"red_barrel-critical.webp":[359,358],"red_barrel-normal.webp":[359,358],"red_brain_cube-critical.webp":[358,358],"red_brain_cube-normal.webp":[359,358],"wooden_crate-critical.webp":[359,358],"wooden_crate-normal.webp":[358,357],"yellow_brain_cube-critical.webp":[358,357],"yellow_brain_cube-normal.webp":[357,357],'big_zombie-critical.webp':[275,281],'big_zombie-normal.webp':[254,234],'trash_can-critical.webp':[170,208],'trash_can-normal.webp':[179,190],'trash_bag-death.webp':[163,143],'volume_bag-death.webp':[158,139],'water_bottle-death.webp':[155,131],'water_jug-death.webp':[256,252],'large_trash-death.webp':[256,256]};
function cellSize(name,w,h){if(deathGeometry[name])return deathGeometry[name];if(name.includes('-v108.png')||name.includes('-v106.png'))return[512,512];if(name.includes('-v97.png')||name.includes('-v100.png'))return[256,256];if(name.includes('soccer'))return[192,192];return[w/8,w/8];}
async function main(){
 fs.mkdirSync(dest,{recursive:true});const results=[],reused=[],rendered=[],partialAudit=[];
 const familyArg=process.argv.find(a=>a.startsWith('--families='));
 const targets=familyArg?new Set(familyArg.slice('--families='.length).split(',')):null;
 const previous=targets?JSON.parse(fs.readFileSync(path.join(dest,'manifest.json'),'utf8')):null;
 const baseArg=process.argv.find(a=>a.startsWith('--base-renderer='));
 if(targets&&(!baseArg||previous.rendererSha256!==baseArg.split('=')[1]||[...targets].sort().join(',')!=='volume_bag,wooden_crate'||previous.totalFiles!==61||previous.totalCells!==1040))throw Error('Partial bake baseline renderer/families/manifest mismatch');
 const prevBySource=new Map((previous?.files??[]).map(r=>[r.source,r]));
 for(const [name,id] of [...specs,['soccer-white-bag-v660.webp','volume_bag'],['soccer-roster.webp','roster']]){
  const file=sourceNames.get(name);if(!file)throw Error('Missing '+name);
  const sourceRel=rel(file),base=name.replace(/\.(png|webp)$/,'')+'.webp',out=path.join(dest,base);
  const prior=prevBySource.get(sourceRel),priorSourceHash=sha(fs.readFileSync(file));
  if(targets&&(!prior||prior.sourceSha256!==priorSourceHash||!prior.alphaExact||prior.codecRGBRmse!==0||prior.sha256!==sha(fs.readFileSync(out))))throw Error('Prior exact baseline invalid '+name);
  const selected=!targets||targets.has(id)||(id==='roster'&&targets.has('volume_bag'));
  if(!selected){results.push(prior);reused.push({source:sourceRel,variant:prior.variant,sha256:prior.sha256});console.log('REUSE exact SHA',base,prior.sha256);continue;}
  const priorDecoded=targets?(await sharp(fs.readFileSync(out)).ensureAlpha().raw().toBuffer()):null;
  const {data,info:{width:w,height:h}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const [cw,ch]=cellSize(name,w,h);if(w%cw||h%ch)throw Error('Bad atlas geometry '+name+': '+w+'x'+h+' expected '+cw+'x'+ch);let result;
  if(id==='roster'){result=new Uint8Array(data.length);const groupHeight=4*ch;
   for(const [i,family] of ['trash_bag','volume_bag','water_bottle'].entries()){
    const rowBytes=groupHeight*w*4,src=data.subarray(i*rowBytes,(i+1)*rowBytes);
    if(priorDecoded&&family!=='volume_bag')result.set(priorDecoded.subarray(i*rowBytes,(i+1)*rowBytes),i*rowBytes);
    else result.set(renderRGBA(src,w,groupHeight,family,cw,ch),i*rowBytes);
   }
  }else result=renderRGBA(data,w,h,id,cw,ch);
  const encoded=await sharp(Buffer.from(result),{raw:{width:w,height:h,channels:4}}).webp({lossless:true,quality:100,effort:5}).toBuffer();
  fs.writeFileSync(out,encoded);
  const {data:decoded,info}=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==w||info.height!==h||decoded.length!==data.length)throw Error('Geometry change '+name);
  if(priorDecoded){
   if(priorDecoded.length!==decoded.length)throw Error('Prior geometry '+name);
   let opaqueRGBDiff=0,edgeRGBChange=0,untargetedRowBytes=0,untargetedInvisibleRGBDiff=0,visibleRGBChange=0;
   const rowBytes=4*ch*w*4;
   for(let p=0;p<decoded.length;p+=4){const different=decoded[p]!==priorDecoded[p]||decoded[p+1]!==priorDecoded[p+1]||decoded[p+2]!==priorDecoded[p+2];
    if(decoded[p+3]!==priorDecoded[p+3])throw Error('Targeted alpha changed '+name);
    if(id==='roster'&&(p<rowBytes||p>=2*rowBytes)){if(different&&decoded[p+3]>0)throw Error('VISIBLE Black/PET row changed '+name+' at '+p+' alpha '+decoded[p+3]);if(different)untargetedInvisibleRGBDiff++;untargetedRowBytes+=4;continue;}
    if(different&&decoded[p+3])visibleRGBChange++;
    if(id==='volume_bag'||id==='roster'){if(different&&decoded[p+3]>=216)opaqueRGBDiff++;if(different&&decoded[p+3]>0&&decoded[p+3]<216)edgeRGBChange++;}
   }
   if(opaqueRGBDiff)throw Error('White bag opaque color changed '+name+': '+opaqueRGBDiff);
   partialAudit.push({source:sourceRel,id,opaqueRGBDiff,edgeRGBChange,visibleRGBChange,untargetedRowBytes,untargetedInvisibleRGBDiff,untargetedVisibleRGBDiff:0});
  }
  let changed=0,rmse=0,visible=0,blank=0;
  for(let p=0;p<data.length;p+=4){
   if(decoded[p+3]!==data[p+3])throw Error('Alpha changed '+name+' '+p);
   if(data[p+3]){visible++;if(data[p]!==decoded[p]||data[p+1]!==decoded[p+1]||data[p+2]!==decoded[p+2])changed++;for(let i=0;i<3;i++)rmse+=(decoded[p+i]-result[p+i])**2;}
  }
  for(let cy=0;cy<h;cy+=ch)for(let cx=0;cx<w;cx+=cw){let cellVisible=false;for(let y=cy;y<cy+ch&&!cellVisible;y++)for(let x=cx;x<cx+cw;x++)if(data[(y*w+x)*4+3]>0){cellVisible=true;break;}if(!cellVisible)blank++;}
  const rec={source:sourceRel,variant:rel(out),id,width:w,height:h,cellWidth:cw,cellHeight:ch,cells:w/cw*h/ch,blank,alphaExact:true,sourceBytes:fs.statSync(file).size,bytes:fs.statSync(out).size,decodedBytes:data.length,visible,changed,codecRGBRmse:+Math.sqrt(rmse/(3*visible)).toFixed(3),sourceSha256:priorSourceHash,sha256:sha(fs.readFileSync(out))};
  if(rec.codecRGBRmse!==0)throw Error('Lossless visible RGB mismatch '+name+' '+rec.codecRGBRmse);
  results.push(rec);rendered.push(rec.variant);console.log(base,rec.cells,rec.bytes,rec.codecRGBRmse);
 }
 if(targets&&(reused.length!==52||rendered.length!==9))throw Error('Unexpected partial scope '+reused.length+' reused / '+rendered.length+' rendered');
 const manifest={version:'legacy-illustrative-v755',partialFamilies:targets?[...targets].sort():null,reusedFiles:reused.length,renderedFiles:rendered.length,reused,partialAudit,rendererSha256:sha(fs.readFileSync(path.join(__dirname,'render-legacy-illustrative-v754.cjs'))),packerSha256:sha(fs.readFileSync(__filename)),render:'family-specific painted material planes and directional bevels; exact source-alpha offline bake',totalFiles:results.length,totalCells:results.reduce((a,r)=>a+r.cells,0),totalBytes:results.reduce((a,r)=>a+r.bytes,0),originalBytes:results.reduce((a,r)=>a+r.sourceBytes,0),files:results};
 fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');console.log('COMPLETE',manifest.totalFiles,manifest.totalCells,manifest.totalBytes,manifest.originalBytes,'REUSED',reused.length,'RENDERED',rendered.length);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
