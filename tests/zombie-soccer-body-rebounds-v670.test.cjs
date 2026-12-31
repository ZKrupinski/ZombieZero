'use strict';
const assert=require('node:assert/strict'),S=require('../dist/zombie-soccer-sim');
const ids=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
function fixture(team,friend,id='ace',at=0){
 const s=S.make(51,90,[{id},{id}]),k=s.keep[team],z=s.z.find(q=>q.team===(friend?team:1-team));
 s.phase='play';s.z=[z];s.volleyAt=1000;
 Object.assign(z,{x:k.x+at,y:k.y+13+(team?S.AWAY_ANCHOR+(45-13-S.AWAY_ANCHOR)*k.artScale:-90*k.artScale),stun:0,kx:0,ky:0});
 Object.assign(s.balls[0],{x:60,y:370,vx:0,vy:240,inv:9});
 return{s,k,z,b:s.balls[0]};
}
for(const id of ids)for(const team of [0,1])for(const friend of [false,true]){
 const {s,k,z,b}=fixture(team,friend,id);
 const f=team?1:-1,cmd=team?[{},{dx:1}]:[{dx:1},{}],cx=k.x;
 S.tick(s,cmd);
 assert.ok(k.x>cx,'keeper steering survives the hit');
 assert.equal(s.stats.bodyBumps[team],1,[id,team,friend]);
 assert.equal(s.events.at(-1).type,'bodyBump');
 assert.ok(z.ky*f>=244&&z.fall>=.48);
 assert.equal(b.owner,null);assert.deepEqual(s.score,[0,0]);
 const [x,y]=[z.x,z.y];
 for(let i=0;i<15;i++)S.tick(s,cmd);
 assert.ok((z.y-y)*f>35&&Math.hypot(z.x-x,z.y-y)<80,'zombie visibly rebounds by a bounded distance');
 assert.equal(s.stats.bodyBumps[team],1);
 assert.equal(s.z.length,1);
}
for(const team of [0,1]){
 const {s,k,z,b}=fixture(team,false,'ace',76);
 S.tick(s,[{},{}]);assert.deepEqual(s.stats.bodyBumps,[0,0]);assert.equal(z.fall,0);
 const carry=fixture(team,false);
 Object.assign(carry.b,{x:carry.z.x,y:carry.z.y,owner:carry.z.id,carry:1,carryDir:team?-1:1});
 S.tick(carry.s,[{},{}]);assert.equal(carry.b.owner,null);assert.equal(carry.b.cleanKick,false);
 assert.ok(carry.b.vy*(team?1:-1)>100&&carry.b.y>S.Y0&&carry.b.y<S.Y1);
 assert.deepEqual(carry.s.score,[0,0]);
 const kick=fixture(team,false);
 kick.s.phase='kickoff';S.tick(kick.s,[{},{}]);assert.deepEqual(kick.s.stats.bodyBumps,[0,0]);
}
console.log('44 body contacts across both goalkeepers and zombie teams, bounded rebound, no steering lock, loose ball and no ghost contacts.');
