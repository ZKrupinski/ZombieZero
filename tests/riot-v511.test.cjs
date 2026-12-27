'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
const fn=new Function(s.slice(s.indexOf('function riotBassStep('),s.indexOf('const gearBonus='))+';return riotBassStep')();
let n=0;for(let i=1;i<=15;i++){const step=fn(n);n=step.next;assert.equal(step.trigger,i%5===0);}
const hits=[],foes=[{x:5,y:5,w:10,h:10},{x:2,y:2,w:10,h:10,boss:true},{x:200,y:200,w:10,h:10}];
const impact=new Function('selectedHero','mode','foes','isMiniHorde','applyKnockback','burst','effect',s.slice(s.indexOf('let riotHitCount='),s.indexOf('const gearBonus='))+';return riotBassImpact')(8,'playing',foes,()=>false,(z,i)=>hits.push([z,i]),()=>{},()=>{});
for(let i=0;i<4;i++)impact(0,0);assert.equal(hits.length,0);impact(0,0);assert.equal(hits.length,1);assert(hits[0][1].y<0);
for(const kind of ['idle','attack','hurt','defeat','portrait','ball']){
 const id='riot-'+(kind==='ball'?'ball-art':kind),tag=html.match(new RegExp('<img[^>]+id="'+id+'"[^>]+src="([^"]+)"'));
 assert(tag,'Missing Riot art '+id);const b=fs.readFileSync('dist/'+tag[1]),atlas=!['portrait','ball'].includes(kind);
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8L');const p=b.readUInt32LE(21);assert.equal((p&0x3fff)+1,atlas?768:256);assert.equal(((p>>>14)&0x3fff)+1,atlas?384:256);assert((p>>>28)&1);
}
console.log('PASS Riot five direct hits, bounded knockback, six alpha assets');
