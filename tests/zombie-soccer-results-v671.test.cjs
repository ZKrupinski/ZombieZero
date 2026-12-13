const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'../dist',name),'utf8');
const js=read('zombie-soccer-view.js'),html=read('zombie-soccer.html');
const card=html.match(/<section id="end-card"[\s\S]*?<\/section>/)[0];
for(const id of ['headline','result-score','score-player','score-rival','win-streak','play','back'])assert.match(card,new RegExp('id="'+id+'"'));
assert.doesNotMatch(card,/FULL TIME|id="(?:note|caption|next-match|tag)"/);
assert.doesNotMatch(js,/Exhibition results|친선 경기 결과/);
const streakCode=js.slice(js.indexOf('const winStreakKey='),js.indexOf('\n}',js.indexOf('function recordMatchResult'))+2);
const menuCode=js.slice(js.indexOf('function menu(mode)'),js.indexOf('\nfunction start()'));
const key='zz-soccer-win-streak-v1';
function check(store){
 const els={};
 const ctx=vm.createContext({localStorage:store,state:{score:[0,0]},$:k=>els[k]??=( {toggleAttribute(){} }),tr:(_,ko)=>ko});
 vm.runInContext(streakCode+'\n'+menuCode,ctx);
 const finish=(player,rival)=>{
  ctx.state.score=[player,rival];ctx.recordMatchResult(ctx.state.score);
  ctx.menu('end');ctx.menu('end');
  return [els.headline.textContent,els['score-player'].textContent,els['score-rival'].textContent,els['win-streak'].hidden,els['win-streak'].textContent];
 };
 return {finish};
}
const m=new Map(),store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
let x=check(store);
assert.deepEqual(x.finish(3,1),['승리',3,1,false,'1연승!']);
assert.deepEqual(x.finish(2,0),['승리',2,0,false,'2연승!']);
assert.strictEqual(m.get(key),'2');
x=check(store);
assert.deepEqual(x.finish(6,2),['승리',6,2,false,'3연승!']);
assert.deepEqual(x.finish(0,5),['패배',0,5,true,'']);
assert.strictEqual(m.get(key),'0');
assert.deepEqual(x.finish(1,0),['승리',1,0,false,'1연승!']);
assert.deepEqual(x.finish(2,2),['무승부',2,2,true,'']);
assert.deepEqual(check({getItem(){throw Error()},setItem(){throw Error()}}).finish(1,0),['승리',1,0,false,'1연승!']);
assert.equal((js.match(/recordMatchResult\(state\.score\)/g)||[]).length,1);
assert.match(js,/if\(state\.phase==='end'\)\{playing=false;recordMatchResult\(state\.score\)/);
console.log('Soccer results: outcome, ordered scores, persisted/reset streak, safe repeated renders');
