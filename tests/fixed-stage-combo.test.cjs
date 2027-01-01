'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
const css=fs.readFileSync('dist/style.css','utf8'),app=fs.readFileSync('dist/app.js','utf8');
const noop=()=>{},els={},canvasCalls=[];
const ctx=new Proxy({drawImage:(...args)=>canvasCalls.push(args),fillText:(...args)=>canvasCalls.push(args)},
 {get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
const el=id=>els[id]??={textContent:'',innerHTML:'',style:{},hidden:false,
 addEventListener:noop,setAttribute:noop,getContext:()=>ctx,
 getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop};
const sandbox={navigator:{},document:{getElementById:el,addEventListener:noop},
 window:{addEventListener:noop},localStorage:{getItem:()=>0,setItem:noop},
 Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,
 clearTimeout:noop,Math:Object.create(Math),console,canvasCalls};
vm.createContext(sandbox);
vm.runInContext(source+`
function check(test,reason){if(!test)throw Error(reason)}
check(H===710&&PY===584&&DEFENSE_Y===565,'fixed game coordinates');
killTimer=6;comboDisplayTime=1.45;mode='playing';
const tiers=[[2,'NICE!',0],[5,'COOL!',1],[10,'GREAT!',2],
 [15,'AWESOME!',3],[20,'UNSTOPPABLE!',4],[30,'LEGENDARY!',5],
 [35,'MYTHIC!',6],
 [40,'DIVINE!',7],
 [45,'DEMIGOD!',8],
 [50,'GODLIKE!',9],
 [60,'TITAN!',10],
 [70,'RAMPAGE!',11],
 [80,'FURY!',12],
 [90,'MAYHEM!',13],
 [100,'IMMORTAL!',14],
 [120,'APEX!',15],
 [140,'OMEGA!',16],
 [160,'HYPER!',17],
 [180,'OVERDRIVE!',18],
 [200,'ASCENDED!',19],
 [225,'COMET!',20],
 [250,'METEOR!',21],
 [275,'STELLAR!',22],
 [300,'COSMIC!',23],
 [350,'NOVA!',24],
 [400,'PULSAR!',25],
 [450,'QUASAR!',26],
 [500,'SUPERNOVA!',27],
 [600,'NEBULA!',28],
 [700,'GALACTIC!',29],
 [800,'STARFIRE!',30],
 [900,'ECLIPSE!',31],
 [1000,'UNIVERSE!',32],
 [1250,'ETERNAL!',33],
 [1500,'TIMELESS!',34],
 [1750,'INFINITY!',35],
 [2000,'UNBOUND!',36],
 [2500,'ZENITH!',37],
 [3000,'LIMITLESS!',38],
 [5000,'BEYOND!',39]];
for(const [count,word,tier] of tiers){
 killCombo=count;comboDisplayTime=1.45;canvasCalls.length=0;drawKillCombo();
 check($('combo-overlay').hidden===false,'combo visible as separate banner');
 check($('combo-number').textContent===String(count),'large count preserved');
 check($('combo-praise').textContent===word,'forty unique tier phrases');
 check($('combo-overlay').dataset.tier===String(tier),'forty artwork palettes');
 check(comboTier(count)===tier,'exact threshold');
 if(tier>0)check(comboTier(count-1)===tier-1,'no early tier');
 check(canvasCalls.length===0,'badge never paints over zombie or boss sprites');
}
check(new Set(COMBO_STEPS.map(s=>s.word)).size===40,'all labels unique');
check(COMBO_STEPS.slice(6).every(s=>/^[A-Z]{3,9}!$/.test(s.word)),'new short English labels');
check(comboTier(100000)===39,'huge combo remains valid');
killCombo=12;comboDisplayTime=.24;drawKillCombo();
check(Math.abs(Number($('combo-overlay').style.opacity)-.5)<.001,'combo visibly fades at the end of its short lifetime');
comboDisplayTime=0;drawKillCombo();
check($('combo-overlay').hidden,'visual combo expires after 1.45 seconds without resetting streak');
check(killCombo===12&&killTimer===6,'visible duration never modifies six-second combo game rules');
killCombo=0;drawKillCombo();check($('combo-overlay').hidden,'combo hidden after streak');
killCombo=30;killTimer=0;drawKillCombo();check($('combo-overlay').hidden,'expired combo is removed');

wave=3;rack();
const boss=foes.find(z=>z.boss);
check(boss&&boss.y===74,'boss spawn and difficulty stay at original coordinates');
`,sandbox);
assert(html.includes('id="combo-overlay"')&&html.includes('id="combo-number"')&&
 html.includes('id="combo-praise"'),'standalone combo artwork exists outside stage number');
assert(css.includes('var(--board-offset-y,0px)')&&css.includes('var(--board-offset-x,0px)'),
 'board is centered in browser fullscreen');
assert(css.includes('aspect-ratio:450/710!important'),'game frame cannot be distorted');
assert(app.includes('Math.min(width/450,height/710)'),
 'on-screen frame is contained by a single uniform scale');
assert(source.includes('const targetH=710;'),'playable height never depends on device aspect');
assert(!source.includes('bossHpOffset('),'boss health bar UI no longer renders at any combo stage');
assert(css.includes('width:calc(183px * var(--ui-scale,1))!important'),'voxel banner is reduced to 183px logical width');
assert(css.includes('height:calc(57px * var(--ui-scale,1))!important'),'voxel banner height is reduced to 57px logical units');
assert(css.includes('#17283b44,#10182e28'),'overlay panel is translucent rather than a dark opaque rectangle');
for(let t=0;t<40;t++)assert(css.includes('.zz-combo-overlay[data-tier="'+t+'"]'),'palette exists '+t);
console.log('PASS: compact 183x57 translucent 40-tier combo, 1.45s show / fade, 6s game streak preserved, boss label safe');
