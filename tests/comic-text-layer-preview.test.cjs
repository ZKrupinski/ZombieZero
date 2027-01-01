'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{}};vm.createContext(ctx);
for(const n of ['comic-layout','comic-copy'])vm.runInContext(fs.readFileSync('dist/'+n+'.js','utf8'),ctx);
const {ZZComicCopy:copy,ZZComicLayout:layout}=ctx.window;
assert.deepEqual(Object.keys(layout),Array.from({length:50},(_,i)=>String(i+1)));
let rows=0,fx=0;
for(const [stage,p] of Object.entries(layout)){
 const known=new Set();
 for(const line of p.regions){
  assert(line.id.startsWith('comic.'+stage.padStart(2,'0')+'.'));
  assert(!known.has(line.id));known.add(line.id);rows++;if(line.kind==='fx'){fx++;assert(line.fxClean&&Number.isInteger(line.fxClean.tile));assert(line.fxStyle);}
  for(const b of [line.box,line.textBox,...(line.fxClean?[line.fxClean.box]:[])]){
   const [x,y,w,h]=b;assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=p.width&&y+h<=p.height,JSON.stringify(b));
  }
  assert(copy[stage][line.id].ko.trim());
  for(const lang of ['ja','en'])assert(copy[stage][line.id][lang].trim(),line.id+' missing '+lang);
 }
 assert.equal(known.size,Object.keys(copy[stage]).length);
}
assert.equal(rows,204);assert.equal(fx,20);
for(const stage of [49,50]){const page=layout[stage];assert(page.blankArt);assert(page.art===`assets/stages/comics/stage-${stage}.jpg?v=785`);assert.deepEqual(Array.from(page.regions,r=>r.kind),["speech","speech","speech","sub"]);assert(page.regions.every(r=>!r.fxClean));}
console.log('PASS separated comic geometry and three-language copy: 204 layers across stages 1–50');
