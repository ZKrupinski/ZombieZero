'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('dist/index.html','utf8'),game=fs.readFileSync('dist/game.js','utf8'),style=fs.readFileSync('dist/style.css','utf8'),css=fs.readFileSync('dist/crane.css','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
assert(!html.includes('stage-sides-v555.js')&&!game.includes('ZZStageSides')&&!style.includes('.zz-stage-side'),'gameplay untouched');
assert(css.includes('--crane-w:var(--board-width')&&css.includes('--crane-h:var(--board-height'),'same gameplay frame');
assert(css.includes('width:min(100%,calc(var(--crane-h) * 9 / 16))'),'cabinet retains 9:16');
assert(css.includes('content:none!important;display:none!important')&&css.includes('clip-path:polygon('),'no duplicated side layers; cabinet exterior masked');
assert(css.includes('background:none!important;')&&css.includes("background:url('assets/ui/crane-v539/cabinet.png')"),'separate masked bitmap');
const p='assets/ui/crane-v557/arcade-room.webp',b=fs.readFileSync('dist/'+p);
assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(css.includes(p)&&sw.includes(p));
assert(/crane\.css\?v=\d+/.test(html)&&/FRESH_VERSION='v\d+'/.test(sw));assert(css.includes('background:transparent!important;')&&css.includes('center/100% 100% no-repeat!important;'),'bitmap limited to board');console.log('PASS v560: original arcade machine sides, gameplay board only');

// v728: the decorative magenta replacement behind the official logo must not
// cut off the original 941×1672 cabinet illustration's left zombie cheek.
const clip=css.match(/\.arcade-marquee::before\{[^}]*clip-path:polygon\(([^)]+)\)/)[1];
const polygon=clip.split(',').map(pair=>pair.trim().split(/\s+/).map(parseFloat));
const cab=fs.readFileSync('dist/assets/ui/crane-v539/cabinet.png');
const width=cab.readUInt32BE(16),height=cab.readUInt32BE(20);
assert.deepEqual([width,height],[941,1672]);
const left=width*(.275-.45*.015),top=height*(.03-.111*.01),spanX=width*.45*1.03,spanY=height*.111*1.01;
function masks(px,py){
 const x=(px-left)/spanX*100,y=(py-top)/spanY*100;
 let inside=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [a,b]=polygon[i],[d,e]=polygon[j];
  if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)inside=!inside;
 }
 return inside;
}
for(const p of [[266,197],[268,196],[262,187],[259,176]])assert(!masks(...p),'original cheek and black outline remain visible: '+p);
for(const p of [[275,165],[282,204],[450,120],[289,230]])assert(masks(...p),'obsolete lettering stays masked: '+p);
console.log('PASS v728: intact zombie cheek and original outline, obsolete logo hidden');
