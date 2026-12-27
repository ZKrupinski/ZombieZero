'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const v=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
let draw;
const ctx=vm.createContext({campaignRatio:1,bossImages:()=>['atlas'],g:{drawImage(...args){draw=args;}}});
vm.runInContext(v.slice(v.indexOf('const bossFeet='),v.indexOf('function drawClubZombie(')),ctx);
// Measured alpha bounds of the intended artwork and a pixel in the adjacent island.
for(const [boss,frame,l,r,b,badX,badY] of [
 [1,25,71,215,200,16,125],[1,24,77,242,200],[1,19,96,239,197,20,115],
 [1,22,39,176,195,117,238],[0,10,13,183,225,238,120],[0,19,74,242,217,16,130]
]){
 const row=frame>>3,col=frame%8;
 ctx.drawBossStriker({boss,id:0,vy:0},row,(col+.1)/7.2);
 const [,sx,sy,w,h,dx,dy,dw,dh]=draw,x=sx-col*256;
 assert.equal(sy,row*256);
 assert(x>=0&&x<=l&&x+w>=r&&x+w<=256&&h>=b&&h<=256);
 if(badX!=null)assert(badX<x||badX>=x+w||badY>=h);
 const n=boss ? .27 : .275;
 assert(Math.abs(dx+(128-x)*n)<1e-8&&dw===w*n&&dh===h*n);
 if(row===3)assert.equal(dy,5-200*n);
}
console.log('PASS soccer HD boss frame isolation and original pivots');
