'use strict';
// User's perceptual adjustments: exactly three existing portrait cells,
// uniformly reframe whole sprites around the original wheel ground line.
const sharp=require('sharp'),fs=require('fs');
const input=process.argv[2],output=process.argv[3];
const factors={4:73/78,7:63/68,8:84/76};
(async()=>{
 const {data,info:{width:w,height:h}}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(w!==1024||h!==768)throw Error('unexpected portrait atlas size');
 const dst=Buffer.from(data),C=256,base=249,results=[];
 for(const [ii,f] of Object.entries(factors)){
  const i=+ii,x=i%4*C,y=Math.floor(i/4)*C;let l=C,t=C,r=-1,b=-1;
  for(let yy=0;yy<C;yy++)for(let xx=0;xx<C;xx++)if(data[((y+yy)*w+x+xx)*4+3]>4){l=Math.min(l,xx);t=Math.min(t,yy);r=Math.max(r,xx);b=Math.max(b,yy);}
  const bw=r-l+1,bh=b-t+1,ow=Math.round(bw*f),oh=Math.round(bh*f),nx=Math.round((C-ow)/2),ny=base-oh;
  if(ow>C-6||ny<3||!bw||!bh)throw Error('would clip '+i);
  const raw=await sharp(data,{raw:{width:w,height:h,channels:4}}).extract({left:x+l,top:y+t,width:bw,height:bh}).resize(ow,oh,{fit:'fill',kernel:'lanczos3'}).raw().toBuffer();
  for(let yy=0;yy<C;yy++)dst.fill(0,((y+yy)*w+x)*4,((y+yy)*w+x+C)*4);
  for(let yy=0;yy<oh;yy++)raw.copy(dst,((y+ny+yy)*w+x+nx)*4,yy*ow*4,(yy+1)*ow*4);
  results.push({i,scale:f,before:[bw,bh],after:[ow,oh],baseline:base});
 }
 const encoded=await sharp(dst,{raw:{width:w,height:h,channels:4}}).webp({lossless:true,effort:5}).toBuffer();
 const dec=await sharp(encoded).ensureAlpha().raw().toBuffer();let unchanged=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=Math.floor(y/C)*4+Math.floor(x/C),p=(y*w+x)*4;
  if(factors[i])continue;
  if(dec[p+3]!==data[p+3]||(data[p+3]>0&&(dec[p]!==data[p]||dec[p+1]!==data[p+1]||dec[p+2]!==data[p+2])))throw Error('untargeted portrait changed '+i);
  if(data[p+3])unchanged++;
 }
 fs.writeFileSync(output,encoded);console.log(JSON.stringify({results,unchangedVisiblePixels:unchanged,bytes:encoded.length}));
 fs.writeFileSync(output+'.audit.json',JSON.stringify({results,unchangedVisiblePixels:unchanged,bytes:encoded.length},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
