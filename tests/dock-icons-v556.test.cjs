'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('dist/index.html','utf8'),css=fs.readFileSync('dist/crane.css','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
const nav=html.match(/<nav id="main-dock"[\s\S]*?<\/nav>/)[0];
assert.deepEqual([...nav.matchAll(/<button id="([^"]+)"/g)].map(m=>m[1]),['garage-open','upgrade-open','radio-open']);
assert(nav.includes('upgrade-chip-count')&&nav.includes('aria-controls="radio-dialog"'));
for(const [id,name] of [['garage-open','garage'],['upgrade-open','upgrade'],['radio-open','claw']]){
 const path='assets/ui/dock-v556/'+name+'.webp',b=fs.readFileSync('dist/'+path);
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b[20]&16,'WebP contains alpha');
 assert(css.includes('#overlay #main-dock #'+id+'::before{background-image:url(\''+path+'\')!important}'));assert(sw.includes(path));
}
assert(css.includes('background-size:contain!important'));console.log('PASS v556: approved bitmap dock, garage/upgrade/claw order, transparent resources and cache');
