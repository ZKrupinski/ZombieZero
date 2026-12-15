'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {make,expression,poses:p,atlasPath}=require('../dist/crane-glass.js');
for(const [state,pose] of [[{},p.IDLE],[{blink:true},p.BLINK],[{aiming:true,blink:true},p.AIM],
 [{grab:true,phase:'close'},p.AIM],[{grab:true,held:true,phase:'lift'},p.HOPE],
 [{grab:true,phase:'release'},p.HOPE],[{grab:true,dropped:true,held:true},p.MISS],
 [{missRecovery:true,grab:true},p.MISS],[{won:true,dropped:true,grab:true},p.WIN],
 [{lost:true},p.MISS]]) assert.equal(expression(state),pose);
const draw=[],cache=[];
const ctx={beginPath(){},rect(...a){draw.push(['clip',...a]);},clip(){},save(){},restore(){},
 drawImage(im,...a){draw.push([im.src??'lights',this.globalAlpha,...a])},scale(){},translate(){},rotate(){},fillRect(){},
 createRadialGradient(){return{addColorStop(){}}}};
class Image{constructor(){this.complete=true;this.naturalWidth=768;this.naturalHeight=512}}
const glass=make({Image,document:{createElement(){cache.push(1);return {getContext:()=>ctx}}},calm:()=>true});
glass.prepare();glass.reset(0);glass.draw(ctx,500,522,{now:260,clawX:470,won:true});
assert.deepEqual(draw[0],['clip',0,0,500,522]);
assert.deepEqual(draw[1],[atlasPath,.098,0,256,256,256,55,-522*.095,390,390]);
assert.deepEqual(draw[2],[atlasPath,.28,0,256,256,256,55,-522*.095,390,390]);
assert.equal(draw[3][0],'lights');
for(let n=0;n<30;n++)glass.draw(ctx,500,522,{now:280+n*16,clawX:175,grab:true,held:true});
assert.equal(cache.length,1,'room lights are rasterized once');
const h=fs.readFileSync('dist/index.html','utf8'),ui=fs.readFileSync('dist/crane-ui.js','utf8');
assert.ok(h.indexOf('crane-glass.js?v=704')>=0&&h.indexOf('crane-glass.js?v=704')<h.indexOf('crane-ui.js?v=703'));
assert.match(ui,/doll\(d,d,false\);\s*claw\(c\);[\s\S]*?glass\?\.draw\(g,W,F-12/);
assert.match(ui,/glassWinUntil=prizeGlowAt\+1720/);
assert.ok(fs.statSync('dist/'+atlasPath).size<180*1024);
console.log('Crane: states, large centered mirror, aperture-only ambient reflection, cached lights and prize cue.');
