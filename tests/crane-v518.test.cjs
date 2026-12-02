'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('dist/crane.js','utf8'),ctx);vm.runInContext(fs.readFileSync('dist/garage.js','utf8'),ctx);
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,roster=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'].map(id=>({id}));
G.configureRoster(roster);G.enableCrane();
let d=G.blank();d.tickets=40;assert(G.isOwned(0,d));assert(!G.isOwned(4,d));assert(!G.isOwned(3,d));
const legacy={mechanic:true,xp:[0,0,0,0,0,7],loads:[],badges:2,tickets:3};G.expandRoster(legacy);
assert(G.isOwned(3,legacy));assert(G.isOwned(5,legacy));assert(!G.isOwned(4,legacy));
assert.equal(G.modify(d,'radio',null,0,0),undefined);assert.equal(G.modify(d,'crane-init',null,0,0),0);
const initial=JSON.stringify(d.crane);assert.equal(G.modify(d,'crane-init',null,0,0),undefined);assert.equal(JSON.stringify(d.crane),initial);
assert(roster.every(h=>d.crane.lanes.flat().some(p=>p.id===h.id)));
for(const lane of d.crane.lanes){assert(lane.every((p,i)=>!i||C.tier(lane[i-1].id)>=C.tier(p.id)));assert.equal(C.tier(lane.at(-1).id),0)}
const rareLane=d.crane.lanes.findIndex(l=>l.some(p=>p.id==='scarlet'));assert.notEqual(d.crane.lanes[rareLane].at(-1).id,'scarlet');
for(let tries=0;tries<30&&!C.empty(d.crane);tries++){const t=C.exposed(d.crane)[0];const before=d.tickets;assert.equal(G.modify(d,'crane-grab',t.x,0,0),0);assert.equal(d.tickets,before-1)}
assert(C.empty(d.crane));assert(G.isOwned(4,d));assert(G.isOwned(3,d));assert(d.badges>0);
assert.equal(G.modify(d,'crane-init',null,0,0),0);assert.equal(d.crane.round,2);
const game=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
assert(game.includes('enableCrane?.()'));assert(html.includes('crane-ui.js?v=518'));assert(html.includes('>CLAW</button>'));
console.log('PASS claw: persistent layered pile, skill targeting, earned tickets, ownership migration, duplicate rewards, no reroll');