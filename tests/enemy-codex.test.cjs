'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const codexSource=fs.readFileSync('dist/enemy-codex.js','utf8');
const gameSource=fs.readFileSync('dist/game.js','utf8');
const data=new Map([['zz-growth-v1',JSON.stringify({chips:100,claims:{'boss:1':true}})]]);
const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,String(v));if(k==='zz-enemy-codex-v1')writes++},removeItem:k=>data.delete(k)};
let writes=0;
const noop=()=>{},els={},events={},timers=new Map();let seq=0;
const cctx=new Proxy({},{get:(obj,key)=>obj[key]??noop,set:(obj,key,val)=>(obj[key]=val,true)});
function el(id){return els[id]??={hidden:false,innerHTML:'',textContent:'',style:{setProperty:noop},onclick:noop,
 setAttribute:noop,addEventListener:noop,getContext:()=>cctx,
 getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop};}
const doc={getElementById:el,addEventListener:(n,f)=>events[n]=f};
const wnd={localStorage:storage,document:doc,addEventListener:(n,f)=>events[n]=f,setTimeout:f=>{const id=++seq;timers.set(id,f);return id},clearTimeout:id=>timers.delete(id)};
const sandbox={document:doc,navigator:{},window:wnd,localStorage:storage,
 requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,Math,console,Path2D:class{},assert};
vm.createContext(sandbox);vm.runInContext(codexSource,sandbox);
assert.equal(wnd.ZZEnemyCodex.catalog.length,45);assert.deepEqual(Object.keys(wnd.ZZEnemyCodex.snapshot()),[]);
const backup=data.get('zz-growth-v1');
vm.runInContext(gameSource+`
{
 start('campaign');serve();mode='playing';runMode='campaign';wave=4;
 const api=window.ZZEnemyCodex;
 const sentinel={...foes[0],x:400,y:55,hp:10000,max:10000,form:0,boss:false,eliteKind:undefined,newEnemyId:null};
 const make=(fields)=>({...foes[0],x:30,y:220,hp:1,max:1,kind:0,form:0,boss:false,eliteKind:undefined,newEnemyId:null,...fields});
 const kill=z=>{foes=[sentinel,z];damage(z,2,true);assert(!foes.includes(z));damage(z,2,true);};
 for(let i=0;i<8;i++)kill(make({form:i}));
 for(let i=0;i<3;i++)kill(make({eliteKind:i}));
 for(let i=0;i<4;i++)kill(make({boss:true,bossForm:i}));
 for(let i=1;i<=18;i++)kill(make({eliteKind:(i-1)%3,newEnemyId:'E'+String(i).padStart(2,'0')}));
 for(let i=1;i<=12;i++)kill(make({boss:true,bossForm:(i-1)%4,newEnemyId:'B'+String(i).padStart(2,'0')}));
 const snap=api.snapshot();
 assert.equal(Object.keys(snap).length,45);
 for(const [id,row] of Object.entries(snap)){assert.equal(row.count,1,id);assert.equal(row.first.mode,'campaign');assert.equal(row.first.stage,4)}
 // Real nonlethal hit & invalid removal do not increment.
 const z=make({hp:5,max:5});foes=[sentinel,z];damage(z,1,true);assert.equal(api.snapshot()['green-zombie'].count,1);
 for(const m of ['mini','fortress','endless']){
  runMode=m;wave=m==='endless'?53:2;kill(make({form:0}));
 }
 runMode='soccer';kill(make({form:0}));assert.equal(api.snapshot()['green-zombie'].count,4);
 runMode='campaign';mode='paused';assert(!api.recordDefeat({hp:0,form:0},runMode,mode,wave));
 mode='playing';
 // First discovery is stable even when a genuine replay kills a new actor.
 assert.equal(api.snapshot()['green-zombie'].first.stage,4);
 assert.equal(api.snapshot()['green-zombie'].count,4);
}
`,sandbox);
assert.equal(writes,0,'no synchronous defeat writes');
assert.equal(timers.size,1,'single pending batch');
assert(wnd.ZZEnemyCodex.flush());assert.equal(writes,1);assert(wnd.ZZEnemyCodex.flush());assert.equal(writes,1);
assert.equal(data.get('zz-growth-v1'),backup,'existing progression untouched');
const saved=data.get('zz-enemy-codex-v1');let offline=new Map(data);
// Reload and checkpoint re-entry do not replay earlier kill events.
const wnd2={...wnd,localStorage:{getItem:k=>offline.get(k)??null,setItem:(k,v)=>offline.set(k,String(v)),removeItem:k=>offline.delete(k)}};
vm.runInNewContext(codexSource,{window:wnd2,Date,Math,Number,WeakSet,Map,Object,JSON});
assert.equal(wnd2.ZZEnemyCodex.snapshot()['green-zombie'].count,4);
assert.equal(offline.get('zz-enemy-codex-v1'),saved);
assert(wnd2.ZZEnemyCodex.recordDefeat({hp:0,form:0},'campaign','playing',2));assert(wnd2.ZZEnemyCodex.flush());
assert.equal(wnd2.ZZEnemyCodex.snapshot()['green-zombie'].count,5);assert.equal(wnd2.ZZEnemyCodex.snapshot()['green-zombie'].first.stage,4);
assert(wnd2.ZZEnemyCodex.reset());assert.equal(offline.has('zz-enemy-codex-v1'),false);
// One batch for a worst-case 144-foe horde, exact one-count per actual actor.
const api=wnd.ZZEnemyCodex;api.reset();writes=0;
const start=performance.now();
for(let i=0;i<144;i++){const z={hp:0,form:i%8};assert(api.recordDefeat(z,'endless','playing',51));assert(!api.recordDefeat(z,'endless','playing',51))}
const elapsed=performance.now()-start;
assert.equal(writes,0);assert.equal(Object.values(api.snapshot()).reduce((n,v)=>n+v.count,0),144);assert(api.flush());assert.equal(writes,1);
assert(elapsed<50,'144 lethal accounting took '+elapsed+'ms');
console.log('PASS: 45 actual enemy identities, four modes, Soccer excluded, one event per actor, reload/legitimate replay, reset, 144-kill bounded batch '+elapsed.toFixed(3)+'ms');
