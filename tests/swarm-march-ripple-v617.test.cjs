'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync('dist/game.js','utf8'),section=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b));
const c={Math:Object.assign(Object.create(Math),{random:()=>{throw Error('visual ripple must not use gameplay RNG')}}),
 clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),clock:1,mode:'playing',runMode:'mini',wave:1,
 balls:[{held:false}],wormParade:null,wormNextAt:7,foes:[]};
vm.createContext(c);vm.runInContext(section('// V617:', '// V349: conservative'),c);
for(let row=0;row<8;row++)for(let col=0;col<18;col++)c.foes.push({col,row,hp:2,x:42+col*20,y:80+row*23});
const [left,right]=[c.foes[0],c.foes[17]],start=c.foes.map(z=>[z.x,z.y]);
c.resetSwarmMarchRipple();
c.clock=2.4;c.updateSwarmMarchRipple();
c.clock=2.84;
assert(c.swarmMarchRippleOffset(left)<-7);
assert.equal(c.swarmMarchRippleOffset(right),0);
assert(c.swarmMarchRippleOffset(c.foes[126])>c.swarmMarchRippleOffset(left),'small phase shift across ranks');
c.clock=3.9;
assert.equal(c.swarmMarchRippleOffset(left),0);
assert(c.swarmMarchRippleOffset(right)<-7);
c.mode='paused';assert(c.swarmMarchRippleOffset(right)<-7,'pause holds the visible pose');
c.mode='playing';
for(const invalid of [{boss:true},{eliteKind:0},{wormParade:{}},{knockTime:.1},{burn:2},{arrivalTime:.2},{hitShakeUntil:5}]){
 assert.equal(c.swarmMarchRippleOffset({...right,...invalid}),0);
}
c.balls[0].held=true;assert.equal(c.swarmMarchRippleOffset(right),0);
c.balls[0].held=false;c.wormParade={};assert.equal(c.swarmMarchRippleOffset(right),0);c.wormParade=null;
for(const mode of ['campaign','fortress','endless']){
 c.runMode=mode;assert.equal(c.swarmMarchRippleOffset(right),0);
}
c.runMode='mini';c.clock=12.25;c.wormNextAt=20;c.updateSwarmMarchRipple();assert.equal(c.swarmMarchRippleOffset(left),0);
c.clock=12.7;
assert(c.swarmMarchRippleOffset(right)<-7);
assert.equal(c.swarmMarchRippleOffset(left),0,'second wave mirrors the first');
assert.deepEqual(c.foes.map(z=>[z.x,z.y]),start,'never move gameplay colliders');
c.clock=27;c.wormNextAt=27.8;c.updateSwarmMarchRipple();c.clock=27.45;assert.equal(c.swarmMarchRippleOffset(left),0,'avoid overlapping a dive');
for(const name of ['dist/index.html','dist/sw.js'])
 assert(fs.readFileSync(name,'utf8').includes('v617-swarm-march-ripple'));
console.log('PASS v617: occasional normal-formation ripple, alternating direction, exclusions and unmodified colliders/RNG.');
