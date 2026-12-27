'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=process.env.ZZ_BOSS_RESOURCE_ROOT||path.resolve(__dirname,'../dist/assets/ip/renewal-v2/bosses-new');
const index=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
const ids=Array.from({length:12},(_,i)=>'B'+String(i+1).padStart(2,'0'));
assert.deepEqual(index.boss_ids,ids);
assert.equal(index.boss_frame_count,864);assert.equal(index.prop_frame_count,160);
const expected={main:['idle','front','left','hit','death'],right:['right'],actions:['attack','special_b','critical']};
function webpInfo(buf){
 assert.equal(buf.subarray(0,4).toString(),'RIFF');assert.equal(buf.subarray(8,12).toString(),'WEBP');
 assert.equal(buf.readUInt32LE(4)+8,buf.length);
 let width,height,alpha=false;
 for(let off=12;off+8<=buf.length;){
  const tag=buf.subarray(off,off+4).toString(),len=buf.readUInt32LE(off+4),start=off+8;
  assert(start+len<=buf.length);
  if(tag==='VP8X'){assert(len>=10);width=1+buf.readUIntLE(start+4,3);height=1+buf.readUIntLE(start+7,3);alpha=Boolean(buf[start]&16);}
  if(tag==='ALPH')alpha=true;
  off=start+len+(len&1);
 }
 return {width,height,alpha};
}
let totalBytes=0,totalDecoded=0;
for(const id of ids){
 const m=JSON.parse(fs.readFileSync(path.join(root,id,'manifest.json'),'utf8'));
 assert.equal(m.id,id);assert.equal(m.cell,256);assert.equal(m.rendered_boss_frames,72);
 const props=['B01','B02','B03','B07'].includes(id)?3:1;
 assert.equal(m.rendered_prop_frames,props*8);assert.equal(m.pivot.length,2);assert(m.pivot.every(v=>v>=0&&v<=256));
 assert.equal(m.event_socket_px.attack.length,8);assert.equal(m.event_socket_px.special_b.length,8);
 for(const p of Object.values(m.event_socket_px).flat())assert(p.every(v=>v>=0&&v<256));
 const q=m.motion_qa;assert(q.signature_a_vs_b_foreground_changed_fraction>.30);assert(q.hit_vs_idle_foreground_changed_fraction>.20);assert(q.normal_death_midframe_connected_fragments>=6);assert(q.critical_death_midframe_connected_fragments>=6);for(const g of Object.values(q.gait)){assert(g.max_adjacent_bbox_center_delta_px<=10);assert(g.max_ground_bbox_delta_px<=18);assert(g.bbox_area_ratio<=1.2);}
 const ev=m.proposed_event_contract;assert.equal(ev.status,'visual_assets_only_gameplay_not_implemented');
 assert(Object.values(ev.phase_ms).every(n=>n>0));assert.equal(ev.prop_variants,props);
 for(const [kind,atlas] of Object.entries(m.atlases)){
  const rows=kind==='props'?Array.from({length:props},(_,i)=>'prop'+i):expected[kind];
  assert.deepEqual(atlas.rows,rows);const cell=kind==='props'?128:256;
  assert.equal(atlas.cell,cell);assert.equal(atlas.width,cell*8);assert.equal(atlas.height,cell*rows.length);
  assert(atlas.alpha_min_margin>=3);assert(atlas.foreground_rgb_mae<=7);assert(atlas.foreground_rgb_psnr_db>=28);
  const bytes=fs.readFileSync(path.join(root,atlas.file));assert.equal(bytes.length,atlas.bytes);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),atlas.sha256);
  const info=webpInfo(bytes);assert.equal(info.width,atlas.width);assert.equal(info.height,atlas.height);assert.equal(info.alpha,true);
  for(const clip of rows){
   assert(atlas.unique_pixel_frames[clip]>=3);
   for(let f=0;f<8;f++){const key=clip+':'+f,b=atlas.frame_bbox[key];
    assert(b?.length===4&&b[0]>=3&&b[1]>=3&&b[2]<=cell-3&&b[3]<=cell-3);assert(b[2]>b[0]&&b[3]>b[1]);
    assert(/^[0-9a-f]{64}$/.test(atlas.frame_pixel_hashes[key]));
   }
  }
  totalBytes+=bytes.length;totalDecoded+=atlas.width*atlas.height*4;
 }
}
assert.equal(totalBytes,index.runtime_total_bytes);assert.equal(totalDecoded,index.decoded_rgba_bytes_all_atlases);
console.log('NEW BOSSES: 12 IDs / 864 body poses / 160 prop poses / 48 WebP atlases, hashes, bounds, event sockets, phase/cooldown schemas, color QA metadata and decoded-memory totals OK.');
