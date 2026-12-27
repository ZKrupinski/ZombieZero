const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'../dist',name),'utf8');
const js=read('zombie-soccer-view.js'),html=read('zombie-soccer.html');
const card=html.match(/<section id="end-card"[\s\S]*?<\/section>/)[0];
for(const id of ['headline','result-score','score-player','score-rival','win-streak','play','back'])assert.match(card,new RegExp('id="'+id+'"'));
assert.doesNotMatch(card,/FULL TIME|id="(?:note|caption|next-match|tag)"/);
assert.doesNotMatch(js,/Exhibition results|친선 경기 결과/);
const streakCode=js.slice(js.indexOf('let winStreak=0;'),js.indexOf('\n}',js.indexOf('function recordMatchResult'))+2);
const menuFrom=js.indexOf('function menu(mode)'),menuTo=js.indexOf('\n// Hold a plan',menuFrom);
assert(menuFrom>=0&&menuTo>menuFrom);
const menuCode=js.slice(menuFrom,menuTo);
const key='zz-soccer-win-streak-v1';
function check(store){
 const els={};
 const ctx=vm.createContext({localStorage:store,state:{score:[0,0]},$:k=>els[k]??=( {toggleAttribute(){} }),tr:(_,ko)=>ko});
 vm.runInContext(streakCode+'\n'+menuCode,ctx);
 const finish=(player,rival)=>{
  ctx.state={score:[player,rival]};ctx.recordMatchResult(ctx.state);ctx.recordMatchResult(ctx.state);
  ctx.menu('end');ctx.menu('end');
  return [els.headline.textContent,els['score-player'].textContent,els['score-rival'].textContent,els['win-streak'].hidden,els['win-streak'].textContent];
 };
 return {finish};
}
const m=new Map([[key,'2'],['unrelated-save','keep']]),store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
let x=check(store);
assert.deepEqual(x.finish(3,1),['승리',3,1,false,'1승']);
assert.deepEqual(x.finish(2,0),['승리',2,0,false,'2연승!']);
assert.deepEqual(x.finish(4,0),['승리',4,0,false,'3연승!']);
assert.strictEqual(m.get(key),'2');
x=check(store);
assert.deepEqual(x.finish(6,2),['승리',6,2,false,'1승']);
assert.deepEqual(x.finish(0,5),['패배',0,5,true,'']);
assert.strictEqual(m.get(key),'2');
assert.deepEqual(x.finish(1,0),['승리',1,0,false,'1승']);
assert.deepEqual(x.finish(2,2),['무승부',2,2,true,'']);
assert.deepEqual(check({getItem(){throw Error()},setItem(){throw Error()}}).finish(1,0),['승리',1,0,false,'1승']);
assert.equal((js.match(/recordMatchResult\(state\)/g)||[]).length,1);
const end=js.slice(js.indexOf("if(state.phase==='end'){",js.indexOf('function frame')),js.indexOf('for(const b of state.balls)',js.indexOf('function frame')));
const hold=js.slice(js.indexOf('if(resultHold>0',js.indexOf('function frame')),js.indexOf('revealMatch();',js.indexOf('function frame')));
const vmClose=(events)=>{
 let records=0,shown=0,plans=0;
 const c=vm.createContext({state:{phase:'end',score:[2,1],overtime:events.length>0},scoredBalls:events,playing:true,resultHold:0,GOAL_VISUAL:.56,GOAL_LABEL_SECONDS:1.8,goldenBallId:null,
  nextMatchAt:0,recordMatchResult:()=>records++,menu:()=>shown++,prepareMatch:()=>plans++,
  RESULT_SECONDS:4,dt:1.8,document:{hidden:false},options:{open:false},wantsMatch:false,start(){}});
 vm.runInContext('do{'+end+'}while(false);',c);
 assert.equal(c.playing,false);assert.equal(records,1);assert.equal(plans,1);
 assert.equal(shown,events.length?0:1);
 if(events.length){
  assert.equal(c.resultHold,1.8);assert.equal(c.nextMatchAt,0);
  vm.runInContext(hold,c);assert.equal(shown,1);assert.ok(c.nextMatchAt>0);
 }
};
assert.equal(m.get('unrelated-save'),'keep');
vmClose([]);vmClose([{age:0,ballId:1}]);

console.log('Soccer results: outcome, ordered scores, per-entry streak, legacy save ignored, idempotent result, safe repeated renders');
