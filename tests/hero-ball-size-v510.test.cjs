'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const s=fs.readFileSync('dist/game.js','utf8');
const renderer=s.slice(s.indexOf('const HERO_BALL_BITMAP_GEOMETRY='),s.indexOf('// Hit reaction stays attached'));
const bounds=[[443.5,443.5,81,76,365,367],[443.5,443.5,68,71,376,381],[443.5,443.5,66,62,378,377],[96,96,7,2,88,90],[96,96,7,7,89,89],[128,128,4,5,122,124],[256,256,38,8,217,248],[256,256,54,47,212,200],[256,256,27,26,228,230],[256,256,11,23,245,232],[256,256,10,9,245,248]];
const calls=[],g={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(...a){calls.push(a)},beginPath(){},arc(...a){calls.push(a)},fill(){}};
const imgs=bounds.map(([w,h],i)=>({naturalWidth:i<3?w*4:i===4?384:w,naturalHeight:i<3?h*2:i===4?192:h}));
const keys=['wrench-ball-art','scarlet-ball-art','luna-ball-art','bunny-ball-art','zero-ball-art','riot-ball-art','yuki-ball-art','peach-ball-art'];
const ctx=vm.createContext({g,selectedHero:0,clock:0,window:{ZZHeroBallsV58:{images:imgs.slice(0,3),ready:[true,true,true]}},$:key=>imgs[keys.indexOf(key)+3],ballSpritePose:()=>({rotation:0,sx:1,sy:1,spin:0}),drawSkillTintedFrame:()=>false});
vm.runInContext(renderer,ctx);
const ref=8*3.1*1.18*239/256;
for(let id=0;id<11;id++){
 const [w,h,l,t,r,b]=bounds[id];ctx.selectedHero=id;
 for(const radius of [4.8,7.2,8,12]){
  for(const held of [true,false]){
   const ball={x:50,y:100,held},before=JSON.stringify(ball);
   calls.length=0;ctx.ball=ball;ctx.radius=radius;vm.runInContext('drawHeroBallSprite(ball,radius,"red")',ctx);
   assert.equal(calls.length,1);const [img,sx,sy,sw,sh,dx,dy,dw,dh]=calls[0];
   assert.equal(img,imgs[id]);assert.equal(dw,dh);assert.equal(sw,w);assert.equal(sh,h);
   const span=Math.max((r-l)*dw/w,(b-t)*dh/h);
   assert(Math.abs(span-ref*radius/8)<1e-8,'normalized longest alpha axis '+id);
   assert(Math.abs(dx+(l+r)*dw/(2*w))<1e-8);assert(Math.abs(dy+(t+b)*dh/(2*h))<1e-8);
   assert.equal(JSON.stringify(ball),before);
  }
 }
}
console.log('PASS v744 11 actual bitmap render entries, Peach-normalized alpha diameter, 88 held/airborne and ordinary/power/mini cases');
