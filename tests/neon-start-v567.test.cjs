'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('dist/start-button-v567.css','utf8'),boot=fs.readFileSync('dist/title-start-v568.css','utf8'),html=fs.readFileSync('dist/index.html','utf8'),game=fs.readFileSync('dist/game.js','utf8'),app=fs.readFileSync('dist/app.js','utf8');
for(const id of ['idle','lit','pressed']){const path='assets/ui/start-v567/'+id+'.png',b=fs.readFileSync('dist/'+path);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),2172);assert.equal(b.readUInt32BE(20),724);assert.equal(b[25],6);}
assert(css.includes('center/contain no-repeat')&&css.includes('zz-start-neon-idle')&&css.includes('.zz-start-activated'));
assert(css.includes('content:none!important')&&!css.includes('pressed.png')&&!css.includes('lit.png'),'same raster for every state');
assert(game.includes("button.classList.add('zz-start-activated')")&&game.includes("if(mode==='menu')start('campaign');setTimeout(()=>{neonStartPending=false;button.classList.remove('zz-start-activated');},120)"));
assert(/start-button-v567\.css\?v=\d+/.test(html));
const markup=html.match(/<button id="boot-start"[\s\S]*?<\/button>/)[0];
assert.equal((markup.match(/<img\b/g)||[]).length,1);
assert(markup.includes('boot-start-fallback')&&!markup.includes('style="visibility:hidden"'));
assert(boot.includes('[data-art-ready="true"] .boot-start-fallback{display:none}'));
assert(css.includes('visibility:visible;pointer-events:auto')&&css.includes('color:#fff0be!important'));
assert(boot.includes('object-fit:contain!important')&&boot.includes('aspect-ratio:2048 / 682')&&boot.includes('overflow:hidden!important'));
const loadingCover=html.indexOf('id="zz-launch-cover"'),titleCss=html.indexOf('title-start-v568.css?'),titleScene=html.indexOf('id="boot-screen"');
assert(loadingCover>=0&&titleCss>loadingCover&&titleCss<titleScene,
 'inline startup scene paints first; title stylesheet precedes the dedicated title');
assert(app.includes("Promise.race([img.decode()")&&app.includes("bootStart.dataset.artReady='true'")&&app.includes('void prepareStartArt(selectionStartArt'));
assert(!app.includes("bootStart.textContent="),'preserve raster across loading and retry');
console.log('PASS stable decoded title and selection start buttons with shared geometry and preserved loading state');
