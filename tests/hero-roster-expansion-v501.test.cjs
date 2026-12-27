'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const garageSrc=fs.readFileSync('dist/garage.js','utf8'),progressSrc=fs.readFileSync('dist/progression.js','utf8');
const ids=['ace','ruby','liam','mechanic','scarlet','luna'];
const base=ids.map(id=>({id}));
for(const count of [6,7,13,30,50]){
 const math=Object.create(Math);math.random=()=>.999999;
 const legacy={mechanic:true,tickets:2,badges:1,best:{},levels:{heavy:1},loads:[{}, {1:'heavy'}, {}, {}],xp:[3,4,5,6]};
 const storage=new Map([['zz-growth-v1',JSON.stringify({version:1,chips:99,levels:{},garage:legacy,claims:{}})]]);
 const ctx=vm.createContext({Math:math,window:{},document:{getElementById:()=>null},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 vm.runInContext(garageSrc,ctx);vm.runInContext(progressSrc,ctx);
 const garage=ctx.window.ZZGarage,progress=ctx.window.ZZProgression;
 const heroes=base.concat(Array.from({length:count-base.length},(_,i)=>({id:'future-'+i})));
 garage.configureRoster(heroes);
 assert.equal(garage.rosterCount(),count);
 const migrated=progress.garage();
 assert.equal(migrated.loads.length,count);assert.equal(migrated.xp.length,count);
 assert.equal(migrated.loads[1][1],'heavy');assert.equal(migrated.xp[3],6);
 assert.equal(garage.radioPool().length,count-1);assert(!garage.radioPool().includes(4));
 assert.equal(garage.isOwned(3,{mechanic:false}),false);assert.equal(garage.isOwned(count-1,{mechanic:false}),true);
 assert.equal(progress.garageAction('equip','heavy',count-1),true);
 assert.equal(progress.garage().loads[count-1][1],'heavy');
 assert.equal(progress.garageAction('equip','heavy',count),false);
 assert.equal(progress.garageAction('radio',null,0),true);
 assert.equal(progress.garage().calls[0],count-1);
 assert.equal(progress.garage().xp[count-1],1);
 assert.equal(progress.garage().xp[3],6);assert.equal(progress.chips(),99);
 assert.equal(garage.blank().loads.length,count);
 // A temporarily shorter roster must not erase previously saved data.
 garage.configureRoster(base);assert.equal(progress.garage().loads.length,count);
 garage.configureRoster(heroes);assert.equal(progress.garage().loads[count-1][1],'heavy');
}
console.log('PASS: roster-driven equipment, save migration, radio, mastery and bounds for 6/7/13/30/50 heroes');
