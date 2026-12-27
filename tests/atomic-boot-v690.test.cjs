'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const app=fs.readFileSync('dist/app.js','utf8'),html=fs.readFileSync('dist/index.html','utf8'),game=fs.readFileSync('dist/game.js','utf8'),css=fs.readFileSync('dist/start-button-v567.css','utf8');
for(const phase of ['title-v568','start-v567']){
 const prefix='assets/ui/'+phase+'/',file=prefix+'idle-v690.webp';
 const b=fs.readFileSync('dist/'+file);
 assert.equal(b.subarray(8,12).toString(),'WEBP');
 assert(b.length<fs.statSync('dist/'+prefix+'idle.png').size*.12,'fast variant of same authored start artwork');
 assert((phase==='title-v568'?html:css).includes(file),'variant is actually served');
}
assert(html.indexOf('rel="preload" as="image" href="assets/ui/title-v568/idle-v690.webp"')<html.indexOf('src="locale-preview.js?'));
assert(app.indexOf('await preloadInitialScene(visuals)')<app.indexOf('await Promise.all(selectionVisibleImages()'));
assert(app.indexOf('await Promise.all(selectionVisibleImages()')<app.indexOf('boot.hidden=true'));
assert(app.includes("['garage','upgrade','claw'].map"));
assert(!app.slice(app.indexOf('function collectInitialImages'),app.indexOf('function awaitDecodedImage')).includes('ZZHeroBallsV58'));
assert(game.indexOf('!window.ZZGameplayArtReady()')<game.indexOf(' const first=selectedMode'));
console.log('PASS compact start art, title discovery priority, selection commit after real artwork, battle-only ball art gated in battle');
