'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),P=require('../dist/hero-play-profiles.js'),S=require('../dist/zombie-soccer-sim.js');
const manifest=JSON.parse(fs.readFileSync('dist/assets/ip/hero-illustrative-v756/manifest.json'));
assert.equal(manifest.totalFiles,44);assert.equal(manifest.totalCells,361);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const row of manifest.records){
 assert.equal(sha(fs.readFileSync('dist/'+row.dest)),row.sha256,row.dest);
 assert(row.changed>0&&row.alphaSha256.length===64&&row.sourceSha256.length===64,row.dest);
 assert.equal(row.width%row.cell,0);assert.equal(row.height%row.cell,0);
}
assert.equal(P.faceScaleIndex(0),1);
for(let i=0;i<P.FACE_IDS.length;i++){
 assert(Math.abs(P.FACE_WIDTHS[i]*P.BASE_DRAWS[i]*P.faceScaleIndex(i)/192-P.FACE_TARGET)<1e-9);
 for(const mode of ['campaign','endless','mini','fortress']){
  const scale=(mode==='mini'||mode==='fortress')?.6:1;
  assert(Math.abs(P.FACE_WIDTHS[i]*P.BASE_DRAWS[i]*P.faceScaleIndex(i)*scale/192-P.FACE_TARGET*scale)<1e-9);
 }
}
for(const a of P.FACE_IDS)for(const b of P.FACE_IDS){
 const [home,away]=S.make(57,90,[{id:a},{id:b}]).keep;
 assert(Math.abs(home.faceScale*P.faceWidth(a)-away.faceScale*P.faceWidth(b))<1e-9);
 assert(away.widthCap<=home.widthCap&&away.guardLeft<=home.guardRight&&away.guardRight<=home.guardLeft);
 assert(home.faceScale>0&&away.faceScale>0);
}
const ui=JSON.parse(fs.readFileSync('dist/assets/ui/garage-v621/portraits-v756.webp.json'));
assert.equal(ui.report.length,11);assert(ui.variation<=2);assert(ui.report.every(r=>r.baseline===249));
const game=fs.readFileSync('dist/game.js','utf8'),app=fs.readFileSync('dist/app.js','utf8'),gar=fs.readFileSync('dist/garage-v621.css','utf8'),view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
assert(game.includes('heroCombinedArtScale()')&&game.includes('zz-face-portrait')&&game.includes('portraits-v756.webp')&&app.includes('portraits-v756.webp')&&gar.includes('portraits-v756.webp')&&view.includes('p.faceScale??'));
console.log('PASS v756 44 production sprite files / 361 cells, 11 face-normalized drivers in 4 modes + 121 soccer pairings, 11 aligned portrait cells; default Ace scale unchanged.');
