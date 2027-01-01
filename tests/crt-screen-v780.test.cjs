'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const css=fs.readFileSync('dist/crt-screen-v780.css','utf8'),js=fs.readFileSync('dist/crt-screen-v780.js','utf8');
for(const path of ['dist/index.html','dist/zombie-soccer.html']){
 const source=fs.readFileSync(path,'utf8');
 assert.equal((source.match(/id="zz-crt-screen"/g)||[]).length,1,path);
 assert(source.includes('crt-screen-v780.js?v=781'));
 if(path.includes('index.html')){
  assert(source.includes('<style id="zz-crt-inline-v780">'+css+'</style>'),'critical inline glass equals shared CSS exactly');
  assert(source.indexOf('id="zz-launch-cover"')<source.indexOf('rel="stylesheet"'),'launch remains render-blocker free');
 }else assert(source.indexOf('crt-screen-v780.css?v=781')<source.indexOf('</head>'));
 assert(source.indexOf('id="zz-crt-screen"')>=source.indexOf('<body>'));
}
assert(css.includes('pointer-events:none!important'));
assert(css.includes('zz-crt-embedded')&&css.includes('dialog::after'));
assert(css.includes('var(--board-offset-x')&&css.includes('var(--board-height'));
assert(css.includes('forced-colors:active'));
assert(css.includes('view-transition-name:none')&&!css.includes('::view-transition-new(zz-crt-screen)'));
assert(!/backdrop-filter\s*:|filter\s*:|animation:\s*zz-|@keyframes/.test(css),'no animated or full-screen filter pass');
assert(!/requestAnimationFrame|setInterval|setTimeout|drawImage|getImageData/.test(js),'no draw-loop or polling');
assert.equal((js.match(/addEventListener/g)||[]).length,1);
const app=fs.readFileSync('dist/app.js','utf8');
assert(app.includes("const crt=button('zz-crt-screen');if(crt?.parentElement&&crt.parentElement!==host)host.appendChild(crt)"));
assert(app.includes("if(crt?.parentElement===active.host)document.body.prepend(crt)"));
assert(app.includes("moveCRTIntoSoccer(active.host);active.host.style.visibility='visible'"));
assert(js.includes("dialog?.tagName!=='DIALOG'"));
const png=Buffer.from(css.match(/data:image\/png;base64,([^"]+)/)[1],'base64');
assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),64);assert.equal(png.readUInt32BE(20),64);
assert(png.length<3000);
assert(Number(JSON.parse(fs.readFileSync('VERSION.json')).release_version.slice(1))>=780);
assert(fs.readFileSync('dist/sw.js','utf8').includes('./crt-screen-v780.css?v=781'));
console.log('PASS one static CRT glass, low-cost noise, modal/board/iframe coverage, version and no frame work');
