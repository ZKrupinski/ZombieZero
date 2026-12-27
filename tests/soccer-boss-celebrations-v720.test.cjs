'use strict';
const S=require('../dist/zombie-soccer-sim.js'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const pairs=new Set();
for(let seed=1;seed<=250;seed++){
 const s=S.make(seed),boss=s.z.filter(z=>z.boss!=null);
 assert.deepEqual(boss.map(z=>z.boss),S.pickBosses(seed));
 assert.deepEqual(boss.map(z=>z.role),[2,2]);assert.notEqual(boss[0].boss,boss[1].boss);
 pairs.add(s.bosses.join());assert.equal(s.z.length,10);
 for(const z of boss)assert(S.zombieBallOverlap(S.bodyKind(z),0,-43,3));
}
assert.equal(pairs.size,12);
for(const team of [0,1])for(const own of [true,false])for(const role of [0,1,2]){
 const s=S.make(44);s.phase='play';s.tick=300;
 const z=s.z.find(p=>p.role===role&&p.team===team),b=s.balls[0],end=own?1-team:team;
 Object.assign(b,{x:240,y:end?709:51,vx:0,vy:end?450:-450,goalMouth:end,last:z.id,playTeam:team,cleanKick:true});
 S.tick(s,[{},{}]);
 assert.equal(s.events.at(-1).scorer,z.id);assert.equal(z.cheer.own,own);
 assert.equal(s.phase,'play');assert.equal(s.score[end],1);
 assert.equal(s.z.filter(q=>q.scold).length,own?2:0);
 const time=s.time,restart=s.balls[0],seen=new Set();
 for(let i=0;i<164;i++){
  if(i>4)Object.assign(restart,{x:50,y:380,vx:0,vy:0,inv:1,owner:null,goalMouth:null});
  S.tick(s,[{},{}]);
  if(i===3)assert.notEqual(restart.x,240);
  for(const q of s.z)if(q.swat){assert.equal(q.team,team);assert(q.swat.tick>=361);seen.add(q.id);}
 }
 assert(s.time<time-2.6);assert(!z.cheer);
 if(own)assert(seen.size>=1,'at least one teammate reaches scorer');
 else assert.equal(seen.size,0);
}
const v=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const ctx=vm.createContext({campaignRatio:480/450,art:path=>{assert(fs.existsSync('dist/'+path));return path;},
 g:{drawImage(img,x,y,w,h,...args){assert(x>=0&&x+w<=2048);assert(y>=0&&y+h<=(img.includes('right-')?256:img.includes('_hd')?1024:1280));assert(args.every(Number.isFinite));}}});
vm.runInContext(v.slice(v.indexOf('const bossSheets='),v.indexOf('const impactHD='))+v.slice(v.indexOf('const bossFeet='),v.indexOf('function drawClubZombie(')),ctx);
for(let boss=0;boss<4;boss++)for(let clip=0;clip<4;clip++)for(let frame=0;frame<8;frame++)ctx.drawBossStriker({boss,id:6,vy:0},clip,frame/7.2);
console.log('PASS all 12 pairs, boss art and scoring by both teams in all roles, own-goal swats and continuous play');
{
 const s=S.make(130);s.phase='play';s.overtime=true;
 const z=s.z.find(p=>p.team===1&&p.role===0);
 Object.assign(s.balls[0],{x:240,y:51,vy:-450,goalMouth:0,last:z.id,playTeam:1,cleanKick:true});
 S.tick(s,[{},{}]);assert.equal(s.phase,'end');
 const frozen=JSON.stringify([s.time,s.score,s.balls]);
 for(let i=0;i<160;i++)S.finishCelebration(s);
 assert.equal(JSON.stringify([s.time,s.score,s.balls]),frozen);
 assert(s.events.some(e=>e.type==='bonk'));assert(!z.cheer);
}
