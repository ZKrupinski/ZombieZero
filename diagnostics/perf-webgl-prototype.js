'use strict';

// Opt-in diagnostic compositor. The existing Canvas 2D renderer still owns the
// frame and layer ordering. Batch adjacent atlas sprites/effects, then composite
// a single reusable WebGL surface at the same 2D layer boundary.
(()=>{
 const STRIDE=6,VERTICES=6,MAX_SLOTS=8,MAX_CACHE=64;
 const VERTEX=`
attribute vec2 aPosition;
attribute vec2 aUV;
attribute float aAlpha;
attribute float aSlot;
uniform vec2 uResolution;
varying vec2 vUV;
varying float vAlpha;
varying float vSlot;
void main(){
 vec2 clip=aPosition/uResolution*2.0-1.0;
 gl_Position=vec4(clip.x,-clip.y,0.0,1.0);
 vUV=aUV;
 vAlpha=aAlpha;
 vSlot=aSlot;
}`;
 function fragment(slots,precision){
  const decl=Array.from({length:slots},(_,i)=>'uniform sampler2D uTex'+i+';').join('\n');
  const sample=Array.from({length:slots},(_,i)=>i+1<slots
   ?'if(vSlot<'+(i+.5)+') color=texture2D(uTex'+i+',vUV); else '
   :'color=texture2D(uTex'+i+',vUV);').join('');
  return `
precision ${precision} float;
varying vec2 vUV;
varying float vAlpha;
varying float vSlot;
${decl}
void main(){vec4 color;${sample} gl_FragColor=color*vAlpha;}
`;
 }
 function shader(gl,kind,source){
  const s=gl.createShader(kind);
  if(!s)throw Error('WebGL shader allocation failed');
  gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
   const message=gl.getShaderInfoLog(s);gl.deleteShader(s);
   throw Error(message||'WebGL shader compilation failed');
  }
  return s;
 }
 function imageDimensions(image){
  // A video frame changes even if its DOM identity stays fixed. Leave video,
  // SVG with unresolved dimensions, and incomplete HTML images on Canvas 2D.
  if(!image||typeof image!=='object'||'videoWidth' in image||image.complete===false)return null;
  const w=image.naturalWidth??image.width,h=image.naturalHeight??image.height;
  return Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0?[w,h]:null;
 }
 class ZZPerfSpriteBatch{
  constructor(){
   this.canvas=null;this.gl=null;this.failure=null;
   this._textures=new Map();this._runs=[];this._used=0;this._frame=0;
   this._vertices=new Float32Array(STRIDE*VERTICES*256);
   this._stats={sprites:0,draws:0,uploads:0,composites:0};
   try{
    this.canvas=typeof document!=='undefined'&&document.createElement
     ?document.createElement('canvas')
     :typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1,1):null;
    if(!this.canvas)throw Error('No canvas available');
    this.canvas.width=this.canvas.height=1;
    const attrs={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false};
    this.gl=this.canvas.getContext('webgl',attrs)||this.canvas.getContext('experimental-webgl',attrs);
    if(!this.gl)throw Error('WebGL unavailable');
    this._setup();
    this.canvas.addEventListener?.('webglcontextlost',e=>{
     e.preventDefault();this.failure='WebGL context lost';this._program=null;this._textures.clear();
    });
    this.canvas.addEventListener?.('webglcontextrestored',()=>{
     if(this._disposed)return;
     // Invalidate in-flight work; never replay commands with old textures.
     this._runs.length=0;this._used=0;
     try{this._setup();this.failure=null}catch(e){this.failure=String(e?.message||e);}
    });
   }catch(e){this.failure=String(e?.message||e);}
  }
  _setup(){
   const gl=this.gl;
   this._slots=Math.min(MAX_SLOTS,gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)||0);
   if(this._slots<1)throw Error('No WebGL texture units');
   this._maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);
   this._maxViewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
   this._buffer=gl.createBuffer();
   if(!this._buffer)throw Error('WebGL buffer allocation failed');
   let vert,frag,p;
   try{
    const precision=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT)?.precision?'highp':'mediump';
    vert=shader(gl,gl.VERTEX_SHADER,VERTEX.replaceAll('varying ','varying '+precision+' '));
    frag=shader(gl,gl.FRAGMENT_SHADER,fragment(this._slots,precision));
    p=gl.createProgram();
    if(!p)throw Error('WebGL program allocation failed');
    gl.attachShader(p,vert);gl.attachShader(p,frag);gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'WebGL program linking failed');
   }catch(e){if(p)gl.deleteProgram(p);throw e;}
   finally{if(vert)gl.deleteShader(vert);if(frag)gl.deleteShader(frag);}
   this._program=p;gl.useProgram(p);
   this._resolution=gl.getUniformLocation(p,'uResolution');
   this._attributes=['aPosition','aUV','aAlpha','aSlot'].map(name=>gl.getAttribLocation(p,name));
   for(let slot=0;slot<this._slots;slot++)gl.uniform1i(gl.getUniformLocation(p,'uTex'+slot),slot);
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  }
  get available(){return !this._disposed&&!!this._program&&!this.gl.isContextLost();}
  get pending(){return this._used/(STRIDE*VERTICES);}
  stats(){return {...this._stats};}
  begin(target,height){
   const w=typeof target==='number'?target:(target?.canvas||target)?.width;
   const h=typeof target==='number'?height:(target?.canvas||target)?.height;
   this._runs.length=0;this._used=0;this._frame++;
   this._stats.sprites=this._stats.draws=this._stats.uploads=this._stats.composites=0;
   this._ready=!!(this.available&&Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&
    w<=this._maxViewport[0]&&h<=this._maxViewport[1]);
   if(!this._ready)return false;
   if(this.canvas.width!==w)this.canvas.width=w;
   if(this.canvas.height!==h)this.canvas.height=h;
   return true;
  }
  _textureFor(image,w,h,dynamic){
   const gl=this.gl;
   let rec=this._textures.get(image);
   if(rec&&rec.w===w&&rec.h===h&&(!dynamic||rec.frame===this._frame)){
    rec.last=this._frame;return rec;
   }
   const fresh=!rec,texture=rec?.texture||gl.createTexture();
   if(!texture)return null;
   try{
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    if(fresh){
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    // Texture upload errors are not always thrown (e.g. allocation failures).
    // Check only on first upload or a requested dynamic update, never per sprite.
    if(gl.getError()!==gl.NO_ERROR){
     if(fresh)gl.deleteTexture(texture);
     return null;
    }
   }catch{
    if(fresh)gl.deleteTexture(texture);
    return null;
   }
   if(fresh){rec={texture,filter:gl.LINEAR};this._textures.set(image,rec);}
   rec.w=w;rec.h=h;rec.frame=this._frame;rec.last=this._frame;this._stats.uploads++;
   return rec;
  }
  queue(image,sx,sy,sw,sh,dx,dy,dw,dh,options={}){
   if(!this._ready||!this.available)return false;
   const size=imageDimensions(image);
   if(!size||![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite))return false;
   const [iw,ih]=size;
   if(iw>this._maxTexture||ih>this._maxTexture||sw<=0||sh<=0||dw<=0||dh<=0||
     sx<0||sy<0||sx+sw>iw||sy+sh>ih)return false;
   const alpha=options.alpha??1,m=options.transform;
   if(!Number.isFinite(alpha)||m&&![m.a,m.b,m.c,m.d,m.e,m.f].every(Number.isFinite))return false;
   if(alpha<=0)return true;
   const rec=this._textureFor(image,iw,ih,options.dynamic===true);
   if(!rec)return false;
   const smoothing=options.smoothing!==false;
   let run=this._runs.at(-1),slot=run?.textures.indexOf(rec)??-1;
   if(!run||run.smoothing!==smoothing||slot<0&&run.textures.length>=this._slots){
    run={first:this._used/STRIDE,count:0,smoothing,textures:[]};this._runs.push(run);slot=-1;
   }
   if(slot<0){slot=run.textures.length;run.textures.push(rec);}
   if(this._used+STRIDE*VERTICES>this._vertices.length){
    const grown=new Float32Array(this._vertices.length*2);grown.set(this._vertices);this._vertices=grown;
   }
   const u0=sx/iw,v0=sy/ih,u1=(sx+sw)/iw,v1=(sy+sh)/ih;
   const bx=m?m.a*dx+m.c*dy+m.e:dx,by=m?m.b*dx+m.d*dy+m.f:dy;
   const ax=m?m.a*dw:dw,ay=m?m.b*dw:0,cx=m?m.c*dh:0,cy=m?m.d*dh:dh;
   const b=Math.min(1,alpha),v=this._vertices;let i=this._used;
   function point(x,y,u,t){v[i++]=x;v[i++]=y;v[i++]=u;v[i++]=t;v[i++]=b;v[i++]=slot;}
   point(bx,by,u0,v0);point(bx+ax,by+ay,u1,v0);point(bx+cx,by+cy,u0,v1);
   point(bx+cx,by+cy,u0,v1);point(bx+ax,by+ay,u1,v0);point(bx+ax+cx,by+ay+cy,u1,v1);
   this._used=i;run.count+=VERTICES;this._stats.sprites++;
   return true;
  }
  flush(ctx,{composite='source-over'}={}){
   if(!this._used)return false;
   const gl=this.gl;let saved=false,ok=false;
   try{
    if(!this.available||!ctx?.drawImage||!['source-over','lighter'].includes(composite))return false;
    if(gl.drawingBufferWidth!==this.canvas.width||gl.drawingBufferHeight!==this.canvas.height)return false;
    gl.useProgram(this._program);
    gl.viewport(0,0,this.canvas.width,this.canvas.height);
    gl.uniform2f(this._resolution,this.canvas.width,this.canvas.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE,composite==='lighter'?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER,this._buffer);
    gl.bufferData(gl.ARRAY_BUFFER,this._vertices.subarray(0,this._used),gl.STREAM_DRAW);
    const layouts=[[2,0],[2,2],[1,4],[1,5]];
    this._attributes.forEach((a,i)=>{
     const [size,offset]=layouts[i];gl.enableVertexAttribArray(a);
     gl.vertexAttribPointer(a,size,gl.FLOAT,false,STRIDE*4,offset*4);
    });
    for(const run of this._runs){
     const filter=run.smoothing?gl.LINEAR:gl.NEAREST;
     run.textures.forEach((rec,slot)=>{
      gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,rec.texture);
      if(rec.filter!==filter){
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
       gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);rec.filter=filter;
      }
     });
     // All active sampler uniforms must point to a complete texture, even
     // though vertices in this run never select the unused sampler units.
     for(let slot=run.textures.length;slot<this._slots;slot++){
      gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,run.textures[0].texture);
     }
     gl.drawArrays(gl.TRIANGLES,run.first,run.count);this._stats.draws++;
    }
    if(gl.isContextLost())return false;
    ctx.save();saved=true;
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation=composite;
    ctx.shadowColor='transparent';if('filter' in ctx)ctx.filter='none';
    ctx.drawImage(this.canvas,0,0);
    this._stats.composites++;ok=true;
   }catch(e){this.failure=String(e?.message||e);}
   finally{
    if(saved)ctx.restore();
    this._runs.length=0;this._used=0;
    // Avoid holding canvases or large atlases forever when a mode is swapped.
    if(this.available&&this._textures.size>MAX_CACHE){
     const stale=[...this._textures.entries()].sort((a,b)=>a[1].last-b[1].last);
     for(let i=0;i<stale.length-MAX_CACHE;i++){
      const [image,rec]=stale[i];gl.deleteTexture(rec.texture);this._textures.delete(image);
     }
    }
   }
   return ok;
  }
  dispose(){
   this._disposed=true;
   if(this.gl){
    for(const {texture} of this._textures.values())this.gl.deleteTexture(texture);
    if(this._buffer)this.gl.deleteBuffer(this._buffer);
    if(this._program)this.gl.deleteProgram(this._program);
   }
   this._textures.clear();this._runs.length=this._used=0;this._program=null;
  }
 }
 window.ZZPerfSpriteBatch=ZZPerfSpriteBatch;
})();

