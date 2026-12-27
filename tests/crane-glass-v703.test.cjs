'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {make,expression,poses:p,atlasPath,bodyPath,handPath}=require('../dist/crane-glass.js');
for(const [state,pose] of [[{},p.IDLE],[{blink:true},p.BLINK],[{aiming:true,blink:true},p.AIM],
 [{grab:true,phase:'close'},p.AIM],[{grab:true,held:true,phase:'lift'},p.HOPE],
 [{grab:true,phase:'release'},p.HOPE],[{grab:true,dropped:true,held:true},p.MISS],
 [{missRecovery:true,grab:true},p.MISS],[{won:true,dropped:true,grab:true},p.WIN],
 [{lost:true},p.MISS]]) assert.equal(expression(state),pose);
const draw=[],cache=[];
const ctx={beginPath(){},rect(...a){draw.push(['clip',...a]);},clip(){},save(){},restore(){},
 drawImage(im,...a){draw.push([im.src??'lights',this.globalAlpha,...a])},scale(){},translate(){},rotate(){},fillRect(){},
 createRadialGradient(){return{addColorStop(){}}}};
class Image{constructor(){this.complete=true}
 get naturalWidth(){return this.src===bodyPath?480:768}
 get naturalHeight(){return this.src===bodyPath?150:512}
}
const glass=make({Image,document:{createElement(){cache.push(1);return {getContext:()=>ctx}}},calm:()=>true});
glass.prepare();glass.reset(0);glass.draw(ctx,500,522,{now:260,clawX:470,won:true});
assert.deepEqual(draw[0],['clip',0,0,500,522]);
assert.equal(draw[1][0],bodyPath);
assert.equal(draw[1][1],.069);
assert.equal(draw[2][1],.19,'shoulders subtler than face');
const span=500*1.055,headY=-522*.204;
assert.deepEqual(draw[3],[atlasPath,.098,0,256,256,256,(500-span)/2,headY,span,span]);
assert.deepEqual(draw[4],[atlasPath,.28,0,256,256,256,(500-span)/2,headY,span,span]);
assert.deepEqual(draw.slice(5,9).map(d=>d.slice(0,2)),[[handPath,.065],[handPath,.33],[handPath,.065],[handPath,.33]],'both hands drawn translucently over the face within the glass clip');
assert.ok(draw[1][3]>headY+span,'the top of the collar cannot show through the face');
assert.equal(draw[5][4],500*.407*.8,'hand reflection is 80% of its v709 width');
assert.equal(draw[9][0],'lights');
for(let n=0;n<30;n++)glass.draw(ctx,500,522,{now:280+n*16,clawX:175,grab:true,held:true});
assert.equal(cache.length,1,'room lights are rasterized once');
const h=fs.readFileSync('dist/index.html','utf8'),ui=fs.readFileSync('dist/crane-ui.js','utf8');
const glassScript=h.search(/crane-glass\.js\?v=\d+/),craneScript=h.search(/crane-ui\.js\?v=\d+/);
assert.ok(glassScript>=0&&craneScript>glassScript,'versioned glass module loads before the cabinet');
assert.match(ui,/doll\(d,d,false\);\s*claw\(c\);[\s\S]*?glass\?\.draw\(g,W,F-12/);
assert.match(ui,/glassWinUntil=prizeGlowAt\+1720/);
assert.ok(fs.statSync('dist/'+atlasPath).size<180*1024);
assert.ok(fs.statSync('dist/'+bodyPath).size<34*1024);
assert.doesNotMatch(ui,/claw-voxel-hand|claw-hand-steer|claw-hand-press/);
assert.match(ui,/steer:move,pressAge:Math.max\(0,clock-glassPressAt\)/);
assert.ok(fs.statSync('dist/'+handPath).size<10*1024);
const css=fs.readFileSync('dist/crane.css','utf8'),career=fs.readFileSync('dist/career.js','utf8');
assert.doesNotMatch(css,/claw-voxel-hand|crane-voxel-press/);
assert.match(career,/meter\.hidden=!target/);
assert.doesNotMatch(career,/캠페인 10 클리어 시 재개|Clear Campaign 10|ステージ10で再開/);
console.log('Crane: expressions, cached lighting, fingerless independent hands, backdrop without old hands and hidden unavailable recruit meter.');

// Aiming and closed-grab frames share a cached, corrected mouth. Both
// reflection passes must use the corrected cel, not an extra opaque layer.
const aimOps=[],paintOps=[];let scratch=0;const surface={src:'aim-cache'};
const scratchCtx={drawImage(im,...args){aimOps.push(['image',im.src,...args])},save(){aimOps.push(['save'])},translate(...args){aimOps.push(['translate',...args])},scale(...args){aimOps.push(['scale',...args])},restore(){aimOps.push(['restore'])}};
surface.getContext=()=>scratchCtx;
const lampSurface={src:'lamp-cache',getContext:()=>ctx};
const aimGlass=make({Image,document:{createElement(){return scratch++===0?surface:lampSurface}},calm:()=>true});
const paint={...ctx,drawImage(im,...args){paintOps.push([im.src,this.globalAlpha,...args])}};
aimGlass.prepare();aimGlass.reset(0);aimGlass.draw(paint,500,522,{now:100,clawX:320,aiming:true,steer:1});
assert.deepEqual(aimOps,[['image',atlasPath,256,0,256,256,0,0,256,256],['save'],['translate',256,0],['scale',-1,1],['image',atlasPath,319,216,23,19,63,216,23,19],['restore']]);
assert.deepEqual(paintOps.filter(d=>d[0]==='aim-cache').map(d=>d.slice(0,6)),[['aim-cache',.098,0,0,256,256],['aim-cache',.245,0,0,256,256]]);
for(let n=0;n<30;n++)aimGlass.draw(paint,500,522,{now:110+n*16,clawX:150,aiming:true,steer:-1});
assert.equal(scratch,2,'only one corrected aiming cel and one light map; no per-frame allocation');
aimGlass.draw(paint,500,522,{now:720,clawX:250,grab:true,phase:'close'});
assert.equal(paintOps.filter(d=>d[0]==='aim-cache').length,64,'moving and gripping both use the fixed two-fang cel');
console.log('PASS v729: aiming cel mirrors original fang once; both reflection passes retain the right tooth');
