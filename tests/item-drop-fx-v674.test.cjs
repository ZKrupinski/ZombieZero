'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
let tiles=0;
const doc={createElement:()=>{
 tiles++;
 return {getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})};
}};
const context=vm.createContext({document:doc});
vm.runInContext(read('item-drop-fx.js'),context);
const fx=context.ZZItemDropFX,log=[];
const canvas={globalAlpha:1,save(){this._a=this.globalAlpha},restore(){this.globalAlpha=this._a},
 drawImage(im,...bounds){log.push(['image',this.globalAlpha,im,...bounds]);},
 translate(x,y){log.push(['translate',x,y]);},beginPath(){},arc(...args){log.push(['arc',...args]);},stroke(){},
 moveTo(){},lineTo(){},closePath(){},fill(){log.push(['glints']);}};
fx.halo(canvas,125,200,46,'#ff9763',0,0);
fx.halo(canvas,125,240,46,'#ff9763',.5/1.7,0);
assert.equal(tiles,1,'glow bitmap created once for the color');
assert.ok(log[0][1]>log[1][1]);
for(const [i,y] of [200,240].entries()){
 const [,alpha,image,x,top,w,h]=log[i];
 assert.equal(x+w/2,125);assert.equal(top+h/2,y);
 assert(w===h&&w<73&&alpha>0);
}
log.length=0;
const births=fx.createBirths();births.add(125,200,46,'#ff9763',1);
births.paint(canvas,1.1);
assert.deepEqual(log[0],['translate',125,200]);assert.ok(log.some(p=>p[0]==='glints'));
log.length=0;births.paint(canvas,1.2,false);
assert.deepEqual(log[0],['translate',125,200]);assert(!log.some(p=>p[0]==='glints'));
log.length=0;births.paint(canvas,1.38);assert.equal(log.length,0);
for(let i=0;i<12;i++)births.add(i,99,46,'#ff9763',2);
births.paint(canvas,2.1);
assert.deepEqual(log.filter(p=>p[0]==='translate').map(p=>p[1]),[4,5,6,7,8,9,10,11]);
log.length=0;births.clear();births.paint(canvas,2.2);assert.equal(log.length,0);
const game=read('game.js'),view=read('zombie-soccer-view.js');
assert.equal((game.match(/spawnFallingItem\(pos,/g)||[]).length,3,'normal and emergency use the same spawn path');
assert.equal((game.match(/items\.push\(/g)||[]).length,1,'all campaign-family falling items go through the shared birth');
assert.match(game,/itemBirths\?\.paint\(g,clock,fxEnabled\)/);
assert.match(view,/e\.type==='superSupply'\)itemBirths\?\.add\(e\.x,e\.y/);
const drop=view.split('function drawSuperSupport(){')[1].split('const keys=S.SUPERS')[0];
assert.match(drop,/ZZItemDropFX\?\.halo\(g,x,y,40/);
assert.doesNotMatch(drop,/lineTo|setLineDash|receivePoint|SUPPLY_SPEED/,'no falling trail or guide line');
const trail=view.split('function paintBall(')[1].split('function ballStamp(')[0];
assert.match(trail,/paths.get\(b.id\)\?\.path/,'ball still uses its own path');
const render=view.split('function render(){')[1].split('function drawImpactFX(')[0];
assert.match(render,/for\(const b of visibleBalls\)paintBall\(b,trailGlow,null,surface\);\s*compositeTrailLight\(trailGlow\)/,'live trails retain the separate main-glow pass and ground surface');
assert.match(trail,/if\(ground&&b\.goalMouth==null\)groundTrail\(ground,edge,pal,opacity\)/,'ground reflections use the existing live ball ribbon, not the falling-item FX');
for(const [page,entry] of [['index.html','game.js'],['zombie-soccer.html','zombie-soccer-view.js']]){
 const html=read(page);assert.ok(html.indexOf('item-drop-fx.js?v=674')>=0&&html.indexOf('item-drop-fx.js?v=674')<html.indexOf(entry+'?'));
}
console.log('Shared FX: stationary 370 ms birth, bounded queue, one cached pulsing local halo, no fall path, untouched ball trails');
