'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
const src=fs.readFileSync('dist/game.js','utf8');
const section=src.slice(src.indexOf('const supportBitmaps='),src.indexOf('function drawJunk()'));
const calls=[],rects=[],makeImage=function(){this.complete=true;this.naturalWidth=312;this.naturalHeight=192;};
const c={Image:makeImage,g:{drawImage:(i,...box)=>calls.push([i.src,...box]),save(){},restore(){},translate(){},rotate(){},fillRect(){}},
 rect:(...args)=>rects.push(args),clamp:(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),
 luminous:f=>f(),clock:1,citizens:[{alive:true,shooting:.8,x:220,y:650,skin:'#ffce9c'}],
 rockets:[{sx:220,sy:630,tx:180,ty:200,t:.3,duration:.7}],bazookaBlasts:[]};
vm.createContext(c);vm.runInContext(section,c);c.drawBazooka();
assert.deepEqual(calls,[
 ['assets/ip/support-v618/bazooka.png',-23,-14,58,32],
 ['assets/ip/support-v618/projectile.png',-17,-12,39,24]
]);
assert.equal(rects.length,2,'the citizen’s hands still layer over the launcher');
vm.runInContext('supportBitmaps[0].naturalWidth=0;supportBitmaps[1].complete=false',c);
calls.length=0;rects.length=0;c.drawBazooka();
assert.equal(calls.length,0);
assert(rects.length>10,'legacy art is safe until the PNG arrives');
const sw=fs.readFileSync('dist/sw.js','utf8');
for(const [file,sha] of [
 ['bazooka.png','e347f88cb7b3d8822a8fec279b4fa4214f8caa57a6abe8273ed19181c662b62d'],
 ['projectile.png','a8a1e1208bcf00f9414c805eacf95061380193b3199ec6d79f18fb111bb39504']
]){
 const rel='assets/ip/support-v618/'+file;
 const image=fs.readFileSync('dist/'+rel);
 assert.equal(crypto.createHash('sha256').update(image).digest('hex'),sha,'exact approved transparent asset');
 assert(sw.includes('./'+rel),'include in shell assets');
}
for(const file of ['index.html','sw.js'])
 assert(fs.readFileSync('dist/'+file,'utf8').includes('v618-support-bitmaps'));
console.log('PASS: original draw dimensions, approved PNGs, hands, unloaded-art fallback and cache version.');
