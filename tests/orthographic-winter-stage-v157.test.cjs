'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const loader=fs.readFileSync('dist/assets/stages/stage-backgrounds-v57.js','utf8');
const game=fs.readFileSync('dist/game.js','utf8');
const html=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
const deleted=["bg-09-v66-orthographic.webp","bg-09.webp.b64","bg-14-v157-orthographic.webp","bg-14.webp","bg-14.webp.b64","bg-15-v66-orthographic.webp","bg-15.webp.b64","bg-17.webp","bg-17.webp.b64"];
for(const file of deleted){assert(!fs.existsSync('dist/assets/stages/'+file),'rejected standalone bitmap removed: '+file);assert(!loader.includes(file));assert(!sw.includes(file));}
assert(!fs.existsSync('dist/assets/stages/bg-09-18-v57-stored.zip'),'mixed original archive removed');
const fetched=[];
class FakeImage{constructor(){this.naturalWidth=900;this.naturalHeight=1420}set src(v){fetched.push(v)}decode(){return Promise.resolve()}}
const context={Image:FakeImage,window:{}};vm.createContext(context);vm.runInContext(loader,context);
const art=context.window.ZZStageArt;assert.equal(art.count,21);
for(let i=0;i<art.count;i++)art.load(i);
assert.equal(fetched.length,21);assert.equal(new Set(fetched).size,21);
for(const url of fetched){assert(fs.existsSync('dist/'+url));assert(!/bg-(09|14|15|17)(?:[.-])/.test(url));}
art.load(-1);art.load(21);assert.equal(fetched.length,21);
art.retain(20,19);assert(!art.images[0]);assert(art.images[20]&&art.images[19]);
assert(game.includes('const STAGE_ART_COUNT=21;')&&game.includes('return ((Math.max(1,n)-1)%STAGE_ART_COUNT)'));
assert(html.includes('v607-pruned-arenas')&&sw.includes('v607-pruned-arenas'));
console.log('PASS v607: rejected 9/14/15/17 removed; 21 distinct lazy-loaded bitmap arenas, cache invalidation.');
