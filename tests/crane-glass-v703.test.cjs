'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {make,expression,poses:p,atlasPath,bodyPath}=require('../dist/crane-glass.js');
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
const span=500*1.055,headY=-522*.317;
assert.deepEqual(draw[3],[atlasPath,.098,0,256,256,256,(500-span)/2,headY,span,span]);
assert.deepEqual(draw[4],[atlasPath,.28,0,256,256,256,(500-span)/2,headY,span,span]);
assert.equal(draw[5][0],'lights');
for(let n=0;n<30;n++)glass.draw(ctx,500,522,{now:280+n*16,clawX:175,grab:true,held:true});
assert.equal(cache.length,1,'room lights are rasterized once');
const h=fs.readFileSync('dist/index.html','utf8'),ui=fs.readFileSync('dist/crane-ui.js','utf8');
assert.ok(h.indexOf('crane-glass.js?v=706')>=0&&h.indexOf('crane-glass.js?v=706')<h.indexOf('crane-ui.js?v=706'));
assert.match(ui,/doll\(d,d,false\);\s*claw\(c\);[\s\S]*?glass\?\.draw\(g,W,F-12/);
assert.match(ui,/glassWinUntil=prizeGlowAt\+1720/);
assert.ok(fs.statSync('dist/'+atlasPath).size<180*1024);
assert.ok(fs.statSync('dist/'+bodyPath).size<34*1024);
assert.equal((ui.match(/class="claw-voxel-hand /g)||[]).length,2);
assert.ok(fs.statSync('dist/assets/ui/crane-v706/voxel-hand.webp').size<10*1024);
const css=fs.readFileSync('dist/crane.css','utf8'),career=fs.readFileSync('dist/career.js','utf8');
assert.match(css,/data-lamp="held"\]~\.claw-hand-press/);
assert.match(css,/claw-voxel-hand\{[^}]+pointer-events:none/);
assert.match(career,/meter\.hidden=!target/);
assert.doesNotMatch(career,/캠페인 10 클리어 시 재개|Clear Campaign 10|ステージ10で再開/);
console.log('Crane: expressions, cached lighting, fingerless independent hands, backdrop without old hands and hidden unavailable recruit meter.');
