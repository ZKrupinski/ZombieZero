'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/fortress-mode.js','utf8');
const nodes={};for(const id of ['fortress-builder','fortress-actions','fortress-ready','fortress-confirm','fortress-cancel','fortress-tip'])nodes[id]={addEventListener(k,v){this[k]=v},setAttribute(){},dataset:{}};
const window={},document={getElementById:id=>nodes[id]||null,createElement:()=>({getContext:()=>null})};
new Function('window','document',source)(window,document);
const f=window.ZZFortress,c={getBoundingClientRect:()=>({left:0,top:0,width:450,height:710}),setPointerCapture(){}};
const p=(col,row)=>({clientX:38+col*22+5,clientY:82+row*22+5,pointerId:1,button:0,pointerType:'mouse'});
for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
 f.reset();f.begin([],1);assert(f.selectBuild('bollard'));
 const a=p(7,8),b=p(7+dx*4.5,8+dy*3);
 assert(f.down(a,c));f.move(b,c);assert(f.finish(b,c));
 assert.equal(f.getWallCount(),4);
 for(let i=0;i<4;i++){
  const w=f.getStructure(7+dx*i*1.5,8+dy*i);
  assert(w);assert.equal(w.col,7+dx*i*1.5);assert.equal(w.row,8+dy*i);assert.equal(f.structureSize(w),33);assert.equal(f.structureHeight(w),22);
  w.raised=true;assert(!f.isOpen({w:1,h:1},w.x+32,w.y+21));
 }
}
f.reset();f.begin([],1);f.selectBuild('bollard');f.down(p(3,3),c);f.finish(p(3,3),c);
f.down(p(5,3),c);f.finish(p(5,3),c);
assert.equal(f.getStructure(4.5,3).col,4.5);
f.down(p(3,4),c);f.finish(p(3,5),c);
assert.equal(f.getStructure(3,4).row,4);
console.log('PASS V493: cardinal touching 33x22px mole lines, half-cell occupancy, far-edge collision and adjacent tap snap.');
