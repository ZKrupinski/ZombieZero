const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=path=>fs.readFileSync(path,'utf8');
const html=read('dist/index.html'),css=read('dist/garage-v621.css'),sw=read('dist/sw.js'),logic=read('dist/garage-ui.js');
assert.match(html,/href="garage-v621\.css\?v=621"/);
assert.match(html,/id="garage-heading" aria-label="GARAGE"/);
assert.match(css,/grid-template:"driver".*"wallet".*"stats".*"parts".*"detail"/);
assert.match(css,/grid-template:"driver wallet".*"driver parts".*"stats parts".*"stats detail"/);
assert.match(css,/#garage-body\{[^}]*overflow:hidden!important/);
assert.match(css,/garage-slot>div\{[^}]*repeat\(2,minmax\(0,1fr\)\)/);
assert.match(css,/close-v203\.webp/);
assert.match(css,/upgrade-barrier-v198\.webp/);
assert.match(logic,/roster\.length>1\?reelArrow\(-1\)\+reelArrow\(1\)/);
assert.match(logic,/focus\(\{preventScroll:true\}\)/);
for(const name of ['marquee','steel']){
 const path='assets/ui/garage-v621/'+name+'.webp',data=fs.readFileSync('dist/'+path);
 assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.ok(css.includes(path)&&sw.includes('./'+path),'cabinet bitmap referenced and listed in game shell');
}
assert.match(sw,/v621-garage-board/);
console.log('PASS v621: single cabinet, compact landscape, bitmap assets, accessible part navigation');
