'use strict';
// v744 intentionally supersedes the old Wrench-v335 character-specific scale.
// Preserve the approved steel PNG, free spin, held/flight parity and shared
// collision radius; validate its actual visible footprint against Peach.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
const src=game.slice(game.indexOf('const HERO_BALL_BITMAP_GEOMETRY='),game.indexOf('function drawHeroBallSprite('));
const specs=vm.runInNewContext(src+';HERO_BALL_BITMAP_GEOMETRY');
const wrench=specs[3],peach=specs[10];
assert.equal(wrench.key,'wrench-ball-art');assert.equal(peach.key,'peach-ball-art');
assert(Math.abs(wrench.scale*88/96-peach.scale*239/256)<1e-10);
assert(html.includes('id="wrench-ball-art" src="assets/ip/wrench-steel-ball-v265.webp"'));
assert(game.includes("const radius=((has('power')?12:8)*(typeof miniBallScale==='function'?miniBallScale():1))"));
assert(game.includes('if(!gem)g.rotate(pose.spin-pose.rotation)')&&game.includes('if(b.held)return {index,sx,sy,rotation,spin};'));
assert(html.includes('v744-ball-silhouette')&&sw.includes('v744-ball-silhouette'));
console.log('PASS Wrench approved steel frame and common Peach footprint, unchanged shared physics and spin');
