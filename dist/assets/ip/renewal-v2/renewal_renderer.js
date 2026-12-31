/* Staging-only modular sprite compositor. No access to ZombieZero save state or game logic. */
(function (global) {
  'use strict';
  const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  // Optimized atlases may reference one exact beauty/mask crop from several logical motion cells.
  // Color cache identity follows the crop, not the frame name, so exact aliases are safely reused.
  const keyFor = (meta, key, p) => meta.file + ':' + (meta.entries[key]?.rect?.join(',') || key) + ':' + p;
  function fitBounds(ctx, canvas, originX, originY, scale, off) {
    ctx.drawImage(canvas, originX + off[0] * scale, originY + off[1] * scale, canvas.width * scale, canvas.height * scale);
  }
  // H19..H30 = red, H31..H42 = golden yellow, for all H01..H12
  // silhouette sources. Aliases use identical alpha, bounds and per-motion
  // offsets. Only the isolated hair pixels change at stage warmup.
  const HAIR_LUMA=[[26,64,95],[61,100,132],[125,195,219],[35,80,103],[93,143,167],[33,87,98],[35,67,106],[62,98,126],[144,219,245],[47,87,131],[91,150,185],[52,86,123]];
  const HAIR_RAMP={red:[[113,23,25],[183,44,43],[244,100,83]],gold:[[143,88,22],[233,183,48],[255,237,122]]};
  function expandHair(pack){
    if(!pack)return pack;
    const entries={...pack.entries};
    for(const [key,e] of Object.entries(pack.entries)){
      const match=/^H(\d\d)\/(.+)$/.exec(key);if(!match)continue;
      const source=Number(match[1]);if(source<1||source>12)continue;
      for(const [delta,tone] of [[18,'red'],[30,'gold']])entries['H'+String(source+delta).padStart(2,'0')+'/'+match[2]]={...e,hairSource:source,hairTone:tone};
    }
    return {...pack,entries};
  }
  function expandHairManifest(m){
    if(m.hair)return {...m,...(Array.isArray(m.hair_ids)?{hair_ids:[...m.hair_ids.filter(n=>n<=18),...Array.from({length:24},(_,i)=>i+19)]}:{}),hair:expandHair(m.hair)};
    if(m.packs?.hair)return {...m,packs:{...m.packs,hair:expandHair(m.packs.hair)}};
    return m;
  }
  function recolorHairPixels(data,source,tone){
    const [lo,mid,hi]=HAIR_LUMA[source-1],ramp=HAIR_RAMP[tone];
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]===0)continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      // Preserve H11's existing red hair ties (separate material).
      if(source===11&&r>g*1.6&&b>g*.7)continue;
      const l=.2126*r+.7152*g+.0722*b;
      const dark=l<mid,u=Math.min(1.25,Math.abs(l-mid)/Math.max(dark?mid-lo:hi-mid,12));
      for(let c=0;c<3;c++)data[i+c]=Math.max(0,Math.min(255,Math.round(ramp[1][c]+u*(ramp[dark?0:2][c]-ramp[1][c]))));
    }
    return data;
  }
  class RenewalRenderer {
    constructor(manifest, imageMap, opts = {}) {
      this.m = expandHairManifest(manifest); this.images = imageMap; this.cache = new Map(); this.cacheBytes = 0;
      this.maxBytes = opts.maxBytes || 12 * 1024 * 1024; this.maxEntries = opts.maxEntries || 2048;
      this.baseline = rgb(manifest.palette[0]); this.tints = manifest.palette.map(rgb).map(x => x.map((v, i) => v / this.baseline[i]));
      this.stats = { hits: 0, misses: 0, evictions: 0, paints: 0, compositeHits: 0 };
      this.compositeCache=new Map();this.compositeBytes=0;this.maxCompositeBytes=opts.maxCompositeBytes||8*1024*1024;
      this.packedSprites=new Map();this.packedPages=[];this.packedBytes=0;this.maxPackedBytes=opts.maxPackedBytes||16*1024*1024;this.stats.packedHits=0;
      this.headStacks=new Map();this.headPages=[];this.headPageBytes=0;this.maxHeadPageBytes=opts.maxHeadPageBytes||12*1024*1024;this.stats.headStackHits=0;
    }
    touch(k, value) { this.cache.delete(k); this.cache.set(k, value); }
    add(k, canvas) {
      const bytes = canvas.width * canvas.height * 4;
      if (bytes > this.maxBytes) return canvas;
      while (this.cache.size && (this.cache.size >= this.maxEntries || this.cacheBytes + bytes > this.maxBytes)) {
        const [old, v] = this.cache.entries().next().value; this.cache.delete(old); this.cacheBytes -= v.width * v.height * 4; this.stats.evictions++;
      }
      this.cache.set(k, canvas); this.cacheBytes += bytes; return canvas;
    }
    tinted(meta, key, p, useMask) {
      const e = meta.entries[key]; if (!e) throw new Error('Missing module ' + meta.file + ' ' + key);
      const k = keyFor(meta, key, p), existing = this.cache.get(k); if (existing) { this.touch(k, existing); this.stats.hits++; return existing; }
      this.stats.misses++;
      const [x, y, w, h] = e.rect, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(this.images[meta.file], x, y, w, h, 0, 0, w, h);
      const im = cx.getImageData(0, 0, w, h), data = im.data, ratio = this.tints[p-1];
      let weights = null;
      if (useMask && meta.mask_file) {
        // Only allocate/read a tiny per-module mask once on a cache miss, not per frame.
        const mc = document.createElement('canvas'); mc.width=w; mc.height=h;
        const mx=mc.getContext('2d',{willReadFrequently:true});mx.drawImage(this.images[meta.mask_file],x,y,w,h,0,0,w,h);weights=mx.getImageData(0,0,w,h).data;
      }
      for (let i=0;i<data.length;i+=4) {
        if (!data[i+3]) {data[i]=data[i+1]=data[i+2]=0;continue;}
        const wgt=weights?(weights[i]+weights[i+1]+weights[i+2])/765:1;
        for(let c=0;c<3;c++)data[i+c]=Math.round(data[i+c]*(1-wgt)+Math.min(255,data[i+c]*ratio[c])*wgt);
      }
      cx.putImageData(im,0,0);return this.add(k,cv);
    }
    tintedHair(meta,key){
      const e=meta.entries[key],k='hair:'+meta.file+':'+e.rect.join(',')+':'+e.hairSource+':'+e.hairTone;
      const found=this.cache.get(k);if(found){this.touch(k,found);this.stats.hits++;return found;}
      this.stats.misses++;
      const [x,y,w,h]=e.rect,cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(this.images[meta.file],x,y,w,h,0,0,w,h);
      const im=cx.getImageData(0,0,w,h);recolorHairPixels(im.data,e.hairSource,e.hairTone);cx.putImageData(im,0,0);return this.add(k,cv);
    }
    warmHair(meta,key){const e=meta?.entries[key];if(e?.hairTone&&!e.empty)this.tintedHair(meta,key);}
    layer(ctx, meta, key, p, skinMode, x, y, scale, dx=0, dy=0) {
      const e = meta.entries[key]; if (!e) return false;if(e.empty)return true;const [sx,sy,sw,sh]=e.rect, [ox,oy]=e.offset;
      if(e.hairTone)fitBounds(ctx,this.tintedHair(meta,key),x,y,scale,[ox+dx,oy+dy]);
      else if (skinMode && p!==1) {
        fitBounds(ctx,this.tinted(meta,key,p,skinMode==='mask'),x,y,scale,[ox+dx,oy+dy]);
      } else ctx.drawImage(this.images[meta.file],sx,sy,sw,sh,x+(ox+dx)*scale,y+(oy+dy)*scale,sw*scale,sh*scale);
      return true;
    }
    resetCaches(){this.cache.clear();this.cacheBytes=0;this.compositeCache.clear();this.compositeBytes=0;this.headStacks.clear();this.headPages.length=0;this.headPageBytes=0;this.clearPackedSprites();}
    imageReady(meta,p,skinMode){return !!(meta&&this.images[meta.file]&&(!(p!==1&&skinMode==='mask'&&meta.mask_file)||this.images[meta.mask_file]));}
    walkAvailable(v,d,f=0){const m=this.m,c=m.body['C'+String(v.outfit).padStart(2,'0')],a='A'+String(v.face).padStart(2,'0')+'/'+d,h='H'+String(v.hair).padStart(2,'0')+'/'+d,p=v.skin;return !!(c?.entries[d+'/'+f]&&m.head.entries[d]&&m.face.entries[a]&&m.hair.entries[h]&&this.imageReady(c,p,'mask')&&this.imageReady(m.head,p,'full')&&this.imageReady(m.face,p,[8,28].includes(v.face)?'mask':null)&&this.imageReady(m.hair,p,null));}
    compositeKey(v,d,f) { return [v.outfit,v.face,v.hair,v.skin,d,f].join(':'); }
    headStackKey(v,d){return [v.face,v.hair,v.skin,d].join(':');}
    // Pack rigid head + face + hair (all share bob offset) into a bounded set
    // of immutable texture pages during loading, not during the frame loop.
    // Every body animation still renders separately; arbitrary combinations remain supported.
    warmHeadStacks(variants, dirs=this.m.directions) {
      this.headStacks.clear();this.headPages.length=0;this.headPageBytes=0;
      const m=this.m,unique=new Map();
      for(const v of variants)for(const d of dirs){
        const k=this.headStackKey(v,d);if(!unique.has(k)&&this.walkAvailable(v,d,0))unique.set(k,{v,d});
      }
      const side=1024,cap=Math.floor(this.maxHeadPageBytes/(side*side*4)),groups=[];
      let page=null;
      for(const [key,{v,d}] of unique){
        const a=m.face.entries['A'+String(v.face).padStart(2,'0')+'/'+d],
          h=m.hair.entries['H'+String(v.hair).padStart(2,'0')+'/'+d],
          head=m.head.entries[d],all=[head,a,h];
        const x=Math.min(...all.map(e=>e.offset[0])),y=Math.min(...all.map(e=>e.offset[1])),
          r=Math.max(...all.map(e=>e.offset[0]+e.rect[2])),b=Math.max(...all.map(e=>e.offset[1]+e.rect[3]));
        const w=r-x,hh=b-y;
        if(!page){if(groups.length>=cap)break;page={sx:2,sy:2,row:0,items:[]};groups.push(page);}
        if(page.sx+w+2>side){page.sx=2;page.sy+=page.row+4;page.row=0;}
        if(page.sy+hh+2>side){if(groups.length>=cap)break;page={sx:2,sy:2,row:0,items:[]};groups.push(page);}
        page.items.push({key,v,d,x,y,w,h:hh,sx:page.sx,sy:page.sy});
        page.sx+=w+4;page.row=Math.max(page.row,hh);
      }
      for(const group of groups){
        const canvas=document.createElement('canvas');canvas.width=side;canvas.height=side;
        const cx=canvas.getContext('2d');this.headPages.push(canvas);this.headPageBytes+=side*side*4;
        for(const q of group.items){
          const {v,d,sx,sy,x,y,w,h,key}=q,a='A'+String(v.face).padStart(2,'0')+'/'+d,
            hair='H'+String(v.hair).padStart(2,'0')+'/'+d,p=v.skin;
          this.layer(cx,m.head,d,p,'full',sx-x,sy-y,1);
          this.layer(cx,m.face,a,p,[8,28].includes(v.face)?'mask':null,sx-x,sy-y,1);
          this.layer(cx,m.hair,hair,p,null,sx-x,sy-y,1);
          this.headStacks.set(key,{canvas,sx,sy,w,h,x,y});
        }
      }
      return this.headStacks.size;
    }
    drawLayers(ctx, v, d, f, x, y, scale=1) {
      const m=this.m, c=String(v.outfit).padStart(2,'0'), a=String(v.face).padStart(2,'0'), h=String(v.hair).padStart(2,'0'), p=Number(v.skin);f=((f%8)+8)%8;
      if (!m.directions.includes(d) || p<1 || p>8 || !this.walkAvailable(v,d,f)) return false;
      const off=m.head_frame_offsets[d][f].map(Math.round);this.layer(ctx,m.body['C'+c],d+'/'+f,p,'mask',x,y,scale);
      const stack=this.headStacks.get(this.headStackKey(v,d));
      if(stack){
        ctx.drawImage(stack.canvas,stack.sx,stack.sy,stack.w,stack.h,x+(stack.x+off[0])*scale,y+(stack.y+off[1])*scale,stack.w*scale,stack.h*scale);
        this.stats.headStackHits++;return true;
      }
      this.layer(ctx,m.head,d,p,'full',x,y,scale,...off);
      this.layer(ctx,m.face,'A'+a+'/'+d,p,[8,28].includes(Number(v.face))?'mask':null,x,y,scale,...off);
      this.layer(ctx,m.hair,'H'+h+'/'+d,p,null,x,y,scale,...off);return true;
    }
    // The stage's deterministic appearance cohort is fully composable offline.
    // Bake up to a fixed page budget during loading. Front-direction cels first;
    // side frames not fitting the budget fall back to exact layered rendering.
    clearPackedSprites(){this.packedSprites.clear();for(const bitmap of this.packedPages)bitmap.close?.();this.packedPages.length=0;this.packedBytes=0;}
    async warmPackedSprites(variants,dirs=this.m.directions,preferSingle=true){
      this.clearPackedSprites();
      // Never use mutable page canvases as per-actor sources; some renderers
      // copy the complete source texture on every draw. Immutable images only.
      if(typeof globalThis.createImageBitmap!=='function')return 0;
      // One immutable 2048 atlas for the bounded 21-look cohort: same 16 MiB
      // budget, fewer source-texture switches without changing painter order.
      const side=preferSingle&&this.maxPackedBytes>=2048*2048*4&&variants.length<=21&&dirs.length<=3?2048:1024,cap=Math.floor(this.maxPackedBytes/(side*side*4)),m=this.m,groups=[];
      let page=null;
      outer:for(const d of dirs)for(const v of variants)for(let f=0;f<8;f++){
        const key=this.compositeKey(v,d,f);if(!this.walkAvailable(v,d,f))continue;
        const c=m.body['C'+String(v.outfit).padStart(2,'0')],a=m.face.entries['A'+String(v.face).padStart(2,'0')+'/'+d],
          h=m.hair.entries['H'+String(v.hair).padStart(2,'0')+'/'+d],head=m.head.entries[d],off=m.head_frame_offsets[d][f].map(Math.round),b=c.entries[d+'/'+f],all=[[b,[0,0]],[head,off],[a,off],[h,off]];
        const x=Math.min(...all.map(([e,o])=>e.offset[0]+o[0])),y=Math.min(...all.map(([e,o])=>e.offset[1]+o[1])),
         r=Math.max(...all.map(([e,o])=>e.offset[0]+o[0]+e.rect[2])),bot=Math.max(...all.map(([e,o])=>e.offset[1]+o[1]+e.rect[3])),w=r-x,hh=bot-y;
        if(!page){if(groups.length>=cap)break outer;page={sx:2,sy:2,row:0,items:[]};groups.push(page);}
        if(page.sx+w+2>side){page.sx=2;page.sy+=page.row+4;page.row=0;}
        if(page.sy+hh+2>side){if(groups.length>=cap)break outer;page={sx:2,sy:2,row:0,items:[]};groups.push(page);}
        page.items.push({key,v,d,f,x,y,w,h:hh,sx:page.sx,sy:page.sy});
        page.sx+=w+4;page.row=Math.max(page.row,hh);
      }
      const expected=variants.length*dirs.length*8;
      if(side===2048&&groups.reduce((n,g)=>n+g.items.length,0)!==expected)return this.warmPackedSprites(variants,dirs,false);
      for(const group of groups){
        const canvas=document.createElement('canvas');canvas.width=side;canvas.height=side;
        const cx=canvas.getContext('2d',{willReadFrequently:true});
        for(const q of group.items)this.drawLayers(cx,q.v,q.d,q.f,q.sx-q.x,q.sy-q.y,1);
        let bitmap;try{bitmap=await globalThis.createImageBitmap(canvas);}catch(e){canvas.width=1;canvas.height=1;this.clearPackedSprites();return side===2048?this.warmPackedSprites(variants,dirs,false):0;}
        // Validate the immutable upload, not merely its declared dimensions.
        // One downsampled readback per page on the loading screen. A blank
        // cel never becomes a draw-success entry; its source layers survive.
        let valid=group.items;
        try{
          const probe=document.createElement('canvas');probe.width=probe.height=side/4;
          const pc=probe.getContext('2d',{willReadFrequently:true});
          if(pc?.getImageData){pc.drawImage(bitmap,0,0,side/4,side/4);const pixels=pc.getImageData(0,0,side/4,side/4).data,stride=side/4;
            valid=group.items.filter(q=>{for(let y=Math.ceil(q.sy/4);y<Math.floor((q.sy+q.h)/4);y++)for(let x=Math.ceil(q.sx/4);x<Math.floor((q.sx+q.w)/4);x++)if(pixels[(y*stride+x)*4+3]>12)return true;return false;});
          }probe.width=probe.height=1;
        }catch(e){valid=[];}
        if(valid.length){this.packedPages.push(bitmap);this.packedBytes+=side*side*4;
          for(const q of valid)this.packedSprites.set(q.key,{canvas:bitmap,sx:q.sx,sy:q.sy,w:q.w,h:q.h,x:q.x,y:q.y});
        }else bitmap.close?.();
        canvas.width=1;canvas.height=1;
      }
      // The fully packed immutable cells supersede the temporary tinted walk
      // crops. Keep them only for incomplete packs/layered fallback.
      if(this.packedSprites.size===expected){this.cache.clear();this.cacheBytes=0;}
      return this.packedSprites.size;
    }
    draw(ctx,v,d,f,x,y,scale=1) {
      f=((f%8)+8)%8; const packed=this.packedSprites.get(this.compositeKey(v,d,f));
      if(packed&&packed.canvas.width>0&&packed.canvas.height>0){ctx.drawImage(packed.canvas,packed.sx,packed.sy,packed.w,packed.h,x+packed.x*scale,y+packed.y*scale,packed.w*scale,packed.h*scale);this.stats.packedHits++;this.stats.paints++;return true;}
      const e=this.compositeCache.get(this.compositeKey(v,d,f));
      if(e){fitBounds(ctx,e.canvas,x,y,scale,e.off);this.stats.compositeHits++;this.stats.paints++;return true;}
      const ok=this.drawLayers(ctx,v,d,f,x,y,scale);if(ok)this.stats.paints++;return ok;
    }
    drawAtFoot(ctx,v,d,f,footX,footY,scale=this.m.recommended_game_scale||1) {
      const a=this.m.foot_anchor||[this.m.cell/2,this.m.cell*.85];return this.draw(ctx,v,d,f,footX-a[0]*scale,footY-a[1]*scale,scale);
    }
    // Optional scene-entry acceleration: only precompose frequent live cohorts. No per-frame composite allocation.
    warmComposites(actors) {
      this.compositeCache.clear();this.compositeBytes=0;
      const m=this.m,counts=new Map();for(const {v,d} of actors){const k=this.compositeKey(v,d,0);const e=counts.get(k)||{v,d,n:0};e.n++;counts.set(k,e);}
      const ranked=[...counts.values()].filter(e=>e.n>=2).sort((a,b)=>b.n-a.n);
      for(const {v,d} of ranked){const c=m.body['C'+String(v.outfit).padStart(2,'0')],a=m.face.entries['A'+String(v.face).padStart(2,'0')+'/'+d],h=m.hair.entries['H'+String(v.hair).padStart(2,'0')+'/'+d],head=m.head.entries[d];if(!c||!a||!h||!head)continue;
        const pending=[];let bytes=0;
        for(let f=0;f<8;f++){const off=m.head_frame_offsets[d][f].map(Math.round);const b=c.entries[d+'/'+f];const all=[[b,[0,0]],[head,off],[a,off],[h,off]];const x=Math.min(...all.map(([e,o])=>e.offset[0]+o[0])),y=Math.min(...all.map(([e,o])=>e.offset[1]+o[1]));const r=Math.max(...all.map(([e,o])=>e.offset[0]+o[0]+e.rect[2])),bot=Math.max(...all.map(([e,o])=>e.offset[1]+o[1]+e.rect[3]));bytes+=(r-x)*(bot-y)*4;pending.push({f,x,y,w:r-x,h:bot-y});}
        if(this.compositeBytes+bytes>this.maxCompositeBytes)continue;
        for(const q of pending){const canvas=document.createElement('canvas');canvas.width=q.w;canvas.height=q.h;this.drawLayers(canvas.getContext('2d'),v,d,q.f,-q.x,-q.y,1);this.compositeCache.set(this.compositeKey(v,d,q.f),{canvas,off:[q.x,q.y]});this.compositeBytes+=q.w*q.h*4;}
      }
    }
    // Scene prewarm: only directions used by actual actors, avoiding warmup of every palette×outfit×direction.
    warmActors(actors) {
      const seen=new Set();for(const {v,d} of actors){this.warmHair(this.m.hair,'H'+String(v.hair).padStart(2,'0')+'/'+d);const p=v.skin;if(p===1)continue;const c='C'+String(v.outfit).padStart(2,'0'),a='A'+String(v.face).padStart(2,'0');if(!this.m.body[c])continue;
        const bodyKey=c+':'+d+':'+p;if(!seen.has(bodyKey)){seen.add(bodyKey);for(let f=0;f<8;f++)this.tinted(this.m.body[c],d+'/'+f,p,true);}
        const headKey='head:'+d+':'+p;if(!seen.has(headKey)){seen.add(headKey);this.tinted(this.m.head,d,p,false);}
        const faceKey=a+':'+d+':'+p;if([8,28].includes(v.face)&&!seen.has(faceKey)){seen.add(faceKey);this.tinted(this.m.face,a+'/'+d,p,true);}
      }
    }
    // Warm only the chosen active variants; bounded cache prevents unbounded combinations.
    warm(variants, dirs=this.m.directions) {
      for(const v of variants)for(const d of dirs){const p=v.skin;if(p===1)continue;const c='C'+String(v.outfit).padStart(2,'0');const a='A'+String(v.face).padStart(2,'0');if(!this.m.body[c])continue;
       for(let f=0;f<8;f++)this.tinted(this.m.body[c],d+'/'+f,p,true);this.tinted(this.m.head,d,p,false);
       if([8,28].includes(v.face))this.tinted(this.m.face,a+'/'+d,p,true);
      }
    }
  }
  class RenewalMotionRenderer extends RenewalRenderer {
    constructor(manifest,imageMap,opts){super(manifest,imageMap,opts);this.motionReadyCache=new Map();}
    facePack(id){return [8,28].includes(id)&&this.m.packs.faceTone?this.m.packs.faceTone:this.m.packs.face;}
    available(v,kind){const m=this.m,c='C'+String(v.outfit).padStart(2,'0'),a='A'+String(v.face).padStart(2,'0'),h='H'+String(v.hair).padStart(2,'0');if(!m.kinds.includes(kind))return false;const vk=[c,a,h,v.skin,kind].join(':');if(this.motionReadyCache.has(vk))return this.motionReadyCache.get(vk);const required=[[m.packs[c],c,'mask'],[m.packs.head,'HEAD','full'],[this.facePack(v.face),a,[8,28].includes(v.face)?'mask':null],[m.packs.hair,h,null],...(m.packs.brain?[[m.packs.brain,'BRAIN',null]]:[]),...(m.packs.burst?[[m.packs.burst,'BURST',null]]:[])];let ok=true;for(const [meta,id,mode] of required){if(!this.imageReady(meta,v.skin,mode)){ok=false;break;}for(let f=0;f<m.frames;f++)if(!meta.entries[id+'/'+kind+'/'+f]){ok=false;break;}if(!ok)break;}this.motionReadyCache.set(vk,ok);return ok;}
    drawMotion(ctx,v,kind,f,footX,footY,scale){const m=this.m;if(!this.available(v,kind))return false;f=Math.max(0,Math.min(m.frames-1,Math.floor(f)));
      const packed=m.action==='death'&&this.packedSprites.get(this.deathKey(v,kind,f));
      if(packed){const x=footX-m.foot_anchor[0]*scale,y=footY-m.foot_anchor[1]*scale;ctx.drawImage(packed.canvas,packed.sx,packed.sy,packed.w,packed.h,x+packed.x*scale,y+packed.y*scale,packed.w*scale,packed.h*scale);this.stats.packedHits++;return true;}
      const c='C'+String(v.outfit).padStart(2,'0'),a='A'+String(v.face).padStart(2,'0'),h='H'+String(v.hair).padStart(2,'0'),p=v.skin,x=footX-m.foot_anchor[0]*scale,y=footY-m.foot_anchor[1]*scale;const k=id=>id+'/'+kind+'/'+f;
      if(m.packs.burst)this.layer(ctx,m.packs.burst,k('BURST'),p,null,x,y,scale);this.layer(ctx,m.packs[c],k(c),p,'mask',x,y,scale);this.layer(ctx,m.packs.head,k('HEAD'),p,'full',x,y,scale);this.layer(ctx,this.facePack(v.face),k(a),p,[8,28].includes(v.face)?'mask':null,x,y,scale);if(m.packs.brain)this.layer(ctx,m.packs.brain,k('BRAIN'),p,null,x,y,scale);this.layer(ctx,m.packs.hair,k(h),p,null,x,y,scale);return true;}
    // Stage-entry hit bake: cache exact compositing (including the existing
    // brightness/saturation flash) for the two reaction poses. No filter or
    // layered per-actor draw in the hot path when this immutable page is ready.
    hitKey(v,f,flash){return ['hit',v.outfit,v.face,v.hair,v.skin,f,flash?1:0].join(':');}
    async warmPackedHitSprites(variants){
      this.clearPackedSprites();
      if(this.m.action!=='hit'||typeof globalThis.createImageBitmap!=='function')return 0;
      const m=this.m,side=1024;if(this.maxBytes<side*side*4)return 0;
      let sx=2,sy=2,row=0;const items=[],seen=new Set();
      for(const original of variants)for(let f=0;f<2;f++){
        const v={...original,face:f===0?29:26};if(!this.available(v,'hit'))return 0;
        const c='C'+String(v.outfit).padStart(2,'0'),a='A'+String(v.face).padStart(2,'0'),h='H'+String(v.hair).padStart(2,'0'),key=id=>id+'/hit/'+f;
        const parts=[[m.packs[c],c],[m.packs.head,'HEAD'],[this.facePack(v.face),a],[m.packs.brain,'BRAIN'],[m.packs.hair,h]].filter(([meta])=>meta).map(([meta,id])=>meta.entries[key(id)]).filter(e=>e&&!e.empty);
        const x=Math.min(...parts.map(e=>e.offset[0])),y=Math.min(...parts.map(e=>e.offset[1])),right=Math.max(...parts.map(e=>e.offset[0]+e.rect[2])),bottom=Math.max(...parts.map(e=>e.offset[1]+e.rect[3])),w=right-x,hh=bottom-y;
        for(const flash of [false,true]){
          const id=this.hitKey(v,f,flash);if(seen.has(id))continue;seen.add(id);
          if(sx+w+2>side){sx=2;sy+=row+4;row=0;}
          if(sy+hh+2>side)return 0;
          items.push({id,v,f,flash,x,y,w,h:hh,sx,sy});sx+=w+4;row=Math.max(row,hh);
        }
      }
      const canvas=document.createElement('canvas');canvas.width=side;canvas.height=side;const cx=canvas.getContext('2d');
      try{
        for(const q of items){
          cx.filter=q.flash?'brightness(1.42) saturate(1.08)':'none';
          if(!this.drawMotion(cx,q.v,'hit',q.f,q.sx-q.x+m.foot_anchor[0],q.sy-q.y+m.foot_anchor[1],1))return 0;
        }
        cx.filter='none';const bitmap=await globalThis.createImageBitmap(canvas);
        this.packedPages.push(bitmap);this.packedBytes=side*side*4;
        for(const q of items)this.packedSprites.set(q.id,{canvas:bitmap,sx:q.sx,sy:q.sy,w:q.w,h:q.h,x:q.x,y:q.y});
        // Keep the budget of the old hit tint cache; the complete immutable
        // page substitutes for the temporary per-part colored crops.
        this.cache.clear();this.cacheBytes=0;
        return items.length;
      }catch(e){this.clearPackedSprites();return 0;}
      finally{canvas.width=1;canvas.height=1;}
    }
    drawPackedHit(ctx,v,f,footX,footY,scale,flash){
      const q=this.packedSprites.get(this.hitKey(v,f,flash));if(!q)return false;
      const x=footX-this.m.foot_anchor[0]*scale,y=footY-this.m.foot_anchor[1]*scale;
      ctx.drawImage(q.canvas,q.sx,q.sy,q.w,q.h,x+q.x*scale,y+q.y*scale,q.w*scale,q.h*scale);
      this.stats.packedHits++;return true;
    }
    deathKey(v,kind,f){return ['death',v.outfit,v.face,v.hair,v.skin,kind,f].join(':');}
    // Stage entry: compose exactly the death cels that the live cohort can use.
    // A full-size face sheet alone is ~19 MiB decoded. The old layered renderer
    // touched it for the first time on a kill, and its tint LRU could evict cels
    // before a stage even started. Keep compact immutable per-frame sheets,
    // at original pixel resolution (no downsampling), instead of hot-path
    // recoloring/large texture uploads. All frames and both death kinds remain.
    async warmPackedDeathSprites(variants,primeContext=null){
      this.clearPackedSprites();
      if(this.m.action!=='death'||typeof globalThis.createImageBitmap!=='function')return 0;
      const m=this.m,side=1024,maxBytes=42*1024*1024,groups=[];let total=0;
      for(const kind of m.kinds){
        if(!variants.every(v=>this.available(v,kind)))return 0;
        for(let f=0;f<m.frames;f++){
          const unique=new Map();
          for(const original of variants){
            const v=f<=1?{...original,face:29}:f===2?{...original,face:26}:original;
            if(!this.available(v,kind))return 0;
            const id=this.deathKey(v,kind,f);if(unique.has(id))continue;
            const c='C'+String(v.outfit).padStart(2,'0'),a='A'+String(v.face).padStart(2,'0'),h='H'+String(v.hair).padStart(2,'0'),key=id=>id+'/'+kind+'/'+f;
            const parts=[[m.packs.burst,'BURST'],[m.packs[c],c],[m.packs.head,'HEAD'],[this.facePack(v.face),a],[m.packs.brain,'BRAIN'],[m.packs.hair,h]].filter(([meta])=>meta).map(([meta,part])=>meta.entries[key(part)]).filter(e=>e&&!e.empty);
            if(!parts.length)return 0;
            const x=Math.min(...parts.map(e=>e.offset[0])),y=Math.min(...parts.map(e=>e.offset[1])),right=Math.max(...parts.map(e=>e.offset[0]+e.rect[2])),bottom=Math.max(...parts.map(e=>e.offset[1]+e.rect[3]));
            unique.set(id,{id,v,kind,f,x,y,w:right-x,h:bottom-y});
          }
          let sx=2,sy=2,row=0,width=2;const items=[...unique.values()].sort((a,b)=>b.h-a.h);
          for(const q of items){
            if(q.w+4>side)return 0;
            if(sx+q.w+2>side){sx=2;sy+=row+4;row=0;}
            q.sx=sx;q.sy=sy;sx+=q.w+4;width=Math.max(width,sx);row=Math.max(row,q.h);
          }
          const height=sy+row+2;total+=width*height*4;
          if(height>2048||total>maxBytes)return 0;
          groups.push({width,height,items});
        }
      }
      const packed=new Map(),pages=[];
      try{
        for(const {width,height,items} of groups){
          const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
          try{
            const cx=canvas.getContext('2d');
            for(const q of items)if(!this.drawMotion(cx,q.v,q.kind,q.f,q.sx-q.x+m.foot_anchor[0],q.sy-q.y+m.foot_anchor[1],1))throw Error('Incomplete death frame');
            const bitmap=await globalThis.createImageBitmap(canvas);
            pages.push(bitmap);
            // Touch actual cel pixels on the real canvas while loading,
            // rather than the transparent gutter (which an engine may skip).
            // Destination-over draws behind the opaque board; at most one
            // backing pixel under the loading cover is sampled. No readback.
            if(primeContext){const q=items[0];primeContext.save();try{primeContext.setTransform(1,0,0,1,0,0);primeContext.globalAlpha=1;primeContext.globalCompositeOperation='destination-over';primeContext.filter='none';primeContext.drawImage(bitmap,q.sx,q.sy,q.w,q.h,0,0,1,1)}finally{primeContext.restore();}}
            for(const q of items)packed.set(q.id,{canvas:bitmap,sx:q.sx,sy:q.sy,w:q.w,h:q.h,x:q.x,y:q.y});
          }finally{canvas.width=1;canvas.height=1;}
        }
      }catch(e){for(const bitmap of pages)bitmap.close?.();return 0;}
      // The cohort is exhaustive. Release original decoded death atlases and
      // tint canvases (availability for every original/reacted variant is
      // already memoized) so the pack replaces, rather than adds to, memory.
      this.packedSprites=packed;this.packedPages=pages;this.packedBytes=total;
      this.cache.clear();this.cacheBytes=0;this.images={};
      return packed.size;
    }
    warmMotion(variants){const seen=new Set();for(const v of variants)for(const kind of this.m.kinds){if(!this.available(v,kind))continue;const h='H'+String(v.hair).padStart(2,'0');for(let f=0;f<this.m.frames;f++)this.warmHair(this.m.packs.hair,h+'/'+kind+'/'+f);if(v.skin===1)continue;const c='C'+String(v.outfit).padStart(2,'0'),a='A'+String(v.face).padStart(2,'0');for(let f=0;f<this.m.frames;f++)for(const [meta,id,mask] of [[this.m.packs[c],c,true],[this.m.packs.head,'HEAD',false],...( [8,28].includes(v.face)?[[this.facePack(v.face),a,true]]:[])]){const k=id+'/'+kind+'/'+f,key=keyFor(meta,k,v.skin);if(seen.has(key)||meta.entries[k]?.empty)continue;seen.add(key);this.tinted(meta,k,v.skin,mask);}}}
  }
  async function loadMotion(manifest,src,opts={}){const names=new Set();const filter=opts.outfitIds?new Set(opts.outfitIds.map(i=>'C'+String(i).padStart(2,'0'))):null;for(const [key,p] of Object.entries(manifest.packs)){if(filter&&/^C\d+$/.test(key)&&!filter.has(key))continue;names.add(p.file);if(p.mask_file)names.add(p.mask_file);}const images={};await Promise.all([...names].map(name=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[name]=im;resolve()};im.onerror=()=>reject(new Error('Unable to decode '+name));im.src=src(name)})));return new RenewalMotionRenderer(manifest,images,opts);}
  async function load(manifest, src, opts={}) {
    const names=new Set([manifest.head.file,manifest.face.file,manifest.face.mask_file,manifest.hair.file]);const filter=opts.outfitIds?new Set(opts.outfitIds.map(i=>'C'+String(i).padStart(2,'0'))):null;for(const [key,b] of Object.entries(manifest.body)){if(filter&&!filter.has(key))continue;names.add(b.file);names.add(b.mask_file);}
    const images={};await Promise.all([...names].map(name=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[name]=im;resolve()};im.onerror=()=>reject(new Error('Unable to decode '+name));im.src=src(name)})));
    return new RenewalRenderer(manifest,images,opts);
  }
  global.ZZRenewalCatalog={RenewalRenderer,RenewalMotionRenderer,load,loadMotion,expandHairManifest,recolorHairPixels};
})(typeof window!=='undefined'?window:globalThis);
