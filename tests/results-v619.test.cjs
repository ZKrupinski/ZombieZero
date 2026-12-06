'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/index.html','utf8');
const game=fs.readFileSync('dist/game.js','utf8');
const css=fs.readFileSync('dist/results-v619.css','utf8');
const sw=fs.readFileSync('dist/sw.js','utf8');
assert.match(html,/results-v619\.css\?v=619/);
assert.match(sw,/'\.\/results-v619\.css'/);
assert.match(sw,/v619-run-report/);
assert.match(html,/id="result-options"[^>]+aria-expanded="false"[^>]+aria-controls="heroes main-dock"/);
for(const id of ['score','best','stage','stage-label','cleared','earned-chip'])assert.equal((html.match(new RegExp('id="result-'+id+'"','g'))||[]).length,1);
assert.match(css,/#overlay\[data-screen="results"\]\[data-outcome\]:not\(\[hidden\]\)/);
assert.match(css,/aria-expanded="false"[^\n]*> :is\(#heroes,#main-dock\)/);
const elems=new Map();
function $(id){
 if(!elems.has(id)){
  const attributes=new Map();
  elems.set(id,{attributes,setAttribute:(k,v)=>attributes.set(k,v),getAttribute:k=>attributes.get(k),addEventListener(k,fn){this[k]=fn}});
 }
 return elems.get(id);
}
const ctx=vm.createContext({$,MODE_UNLOCK_GUIDE:{mini:{name:'SWARM'}},runMode:'mini',mode:'playing',window:{ZZProgression:{chips:()=>14}},menuRunChipsAtStart:9,renderHeroes(){},endlessUI(){}});
const snippet=game.slice(game.indexOf('function overlay(title,'),game.indexOf('function pause(){'));
vm.runInContext(snippet,ctx);
ctx.overlay('GAME OVER','A loss','TRY AGAIN','GAME OVER');
assert.equal($('label').textContent,'SWARM');
assert.equal($('overlay').getAttribute('data-screen'),'results');
assert.equal($('results').hidden,false);
assert.equal($('result-earned-chip').textContent,'+5');
$('result-options').click();
assert.equal($('result-options').getAttribute('aria-expanded'),'true');
ctx.runMode='campaign';
ctx.overlay('VICTORY','All 50 stages cleared.','PLAY AGAIN','VICTORY');
assert.equal($('label').textContent,'CAMPAIGN');
assert.equal($('result-options').getAttribute('aria-expanded'),'false');
ctx.overlay('PAUSED','Paused','RESUME','PAUSED');
assert.equal($('overlay').getAttribute('data-screen'),'pause');
assert.equal($('results').hidden,true);
console.log('PASS v619: summary assets, score/rewards, mode/outcome, optional driver tools, untouched pause routing');
