'use strict';
// Game production crop/scale of the ImageGen portrait board. No redrawing:
// retain the largest connected silhouette and its own anti-aliased edge.
const fs=require('fs'),path=require('path'),sharp=require('sharp');
const FACE=[67,60,66,77,73,74,58,63,84,73,68];
const TARGET=49,CELL=256,BASE=249;
async function pack(input,output){
 const {data,info:{width:w,height:h}}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(w%4||h%3||w/4!==h/3)throw Error('Expected exact 4x3 board');
 const size=w/4,overlays=[],report=[];
 for(let i=0;i<11;i++){
  const row=Math.floor(i/4),col=i%4,raw=Buffer.alloc(size*size*4);
  for(let y=0;y<size;y++)data.copy(raw,y*size*4,((row*size+y)*w+col*size)*4,((row*size+y)*w+col*size+size)*4);
  // Pick the main opaque component, removing stray transparent-generator
  // specks outside the character. Preserve nearby fractional alpha pixels.
  const mask=new Uint8Array(size*size),seen=new Uint8Array(size*size);let largest=[];
  for(let j=0;j<mask.length;j++){
   if(seen[j]||raw[j*4+3]<32)continue;let q=[j];seen[j]=1;
   for(let k=0;k<q.length;k++){const a=q[k],x=a%size,y=Math.floor(a/size);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||xx>=size||yy<0||yy>=size)continue;const b=yy*size+xx;if(!seen[b]&&raw[b*4+3]>=32){seen[b]=1;q.push(b)}}}
   if(q.length>largest.length)largest=q;
  }
  if(largest.length<20000)throw Error('Missing sprite '+i);
  for(const j of largest)mask[j]=1;
  const keep=new Uint8Array(mask);
  for(const j of largest){const x=j%size,y=Math.floor(j/size);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)keep[yy*size+xx]=1}}
  let minx=size,miny=size,maxx=-1,maxy=-1;
  for(let j=0;j<keep.length;j++){
   if(!keep[j]){raw.fill(0,j*4,j*4+4);continue}
   if(raw[j*4+3]>4){const x=j%size,y=Math.floor(j/size);minx=Math.min(minx,x);miny=Math.min(miny,y);maxx=Math.max(maxx,x);maxy=Math.max(maxy,y);}
  }
  const bw=maxx-minx+1,bh=maxy-miny+1,n=Math.min(TARGET/FACE[i],(CELL-12)/bw,(BASE-7)/bh),ow=Math.round(bw*n),oh=Math.round(bh*n);
  const cropped=await sharp(raw,{raw:{width:size,height:size,channels:4}}).extract({left:minx,top:miny,width:bw,height:bh}).resize(ow,oh,{fit:'fill',kernel:'lanczos3'}).png().toBuffer();
  overlays.push({input:cropped,left:col*CELL+Math.round((CELL-ow)/2),top:row*CELL+BASE-oh});
  report.push({i,sourceFace:FACE[i],scale:n,renderedFace:FACE[i]*n,width:ow,height:oh,baseline:BASE});
 }
 const variation=Math.max(...report.map(x=>x.renderedFace))-Math.min(...report.map(x=>x.renderedFace));
 if(variation>2)throw Error('Face width spread '+variation+' '+JSON.stringify(report));
 await sharp({create:{width:4*CELL,height:3*CELL,channels:4,background:'#00000000'}}).composite(overlays).webp({quality:94,alphaQuality:100,effort:5}).toFile(output);
 fs.writeFileSync(output+'.json',JSON.stringify({target:TARGET,cell:CELL,baseline:BASE,variation,report},null,2)+'\n');console.log(JSON.stringify(report));
}
pack(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1});
