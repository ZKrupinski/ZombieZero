#!/usr/bin/env python3
"""Apply legacy variant loader hooks. Safe to rerun after original source restored.
Run in actual repository root after creating atlas variants. Check git diff."""
from pathlib import Path
def apply(path,replacements):
 p=Path(path);s=p.read_text()
 for old,new in replacements:
  if new in s: continue
  if old not in s: raise RuntimeError(f'Missing source in {path}: {old}')
  s=s.replace(old,new,1)
 p.write_text(s)
apply('dist/assets/ip/v2/elite-zombies-v145.js',[
(' img.src=DIR+s.file;', ' if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(img,DIR+s.file);else img.src=DIR+s.file;')])
apply('dist/assets/ip/v2/large-bosses-v146.js',[
(' img.src=DIR+entry.rightFile;', ' if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(img,DIR+entry.rightFile);else img.src=DIR+entry.rightFile;'),
(" img.src=DIR+entry.file+(entry.attempts>1?'?v=470-retry-'+entry.attempts:'');"," const src=DIR+entry.file+(entry.attempts>1?'?v=470-retry-'+entry.attempts:'');\n if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(img,src);else img.src=src;")])
apply('dist/assets/ip/v2/object-zombies.js',[
(" image.src=root+key+'.png'+(attempt>1?'?v=470-retry-'+attempt:'');"," const livingSrc=root+key+'.png'+(attempt>1?'?v=470-retry-'+attempt:'');\n if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(image,livingSrc);else image.src=livingSrc;"),
("  hiImage.src=root+key+'_hd.png'+(attempt>1?'?v=470-retry-'+attempt:'');","  const hdSrc=root+key+'_hd.png'+(attempt>1?'?v=470-retry-'+attempt:'');\n  if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(hiImage,hdSrc);else hiImage.src=hdSrc;"),
("const fallback=()=>{image.src='assets/ip/v2/p3-deaths/'+id+'-'+type+(id==='trash_can'?'-v106.png':'-v108.png');};","const fallback=()=>{const src='assets/ip/v2/p3-deaths/'+id+'-'+type+(id==='trash_can'?'-v106.png':'-v108.png');if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(image,src);else image.src=src;};")])
apply('dist/assets/ip/death-strips-v307.js',[
("  image.src=root+key+'.webp?v=455'+(key==='volume_bag-death'?'-v467-white-fabric':'');","  const src=root+key+'.webp?v=455'+(key==='volume_bag-death'?'-v467-white-fabric':'');\n  if(window.ZZLegacyIllustrative)window.ZZLegacyIllustrative.assign(image,src);else image.src=src;")])
apply('dist/crane-ui.js',[
('const img=new Image();img.src=z.src;await img.decode();','const img=new Image();if(window.ZZLegacyIllustrative)await window.ZZLegacyIllustrative.decode(img,z.src);else{img.src=z.src;await img.decode();}')])
apply('dist/zombie-soccer-view.js',[
('const art=src=>Object.assign(new Image(),{src});','const art=src=>window.ZZLegacyIllustrative?window.ZZLegacyIllustrative.tracked(new Image(),src):Object.assign(new Image(),{src});'),
('const src=assetSources.get(im)||im.src;assetSources.set(im,src);','const original=window.ZZLegacyIllustrative?.original(im);\n const src=assetSources.get(im)||original||im.src;assetSources.set(im,src);'),
("await waitImage(im);if(!sharpImage(im))throw new Error(src);","await waitImage(im);if(!sharpImage(im)||original&&!window.ZZLegacyIllustrative.valid(im,original))throw new Error(src);")])
apply('dist/index.html',[
('"assets/ip/death-strips-v307.js",','"assets/ip/v2/legacy-illustrative-v754.js","assets/ip/death-strips-v307.js",'),
('<script src="assets/ip/death-strips-v307.js?','<script src="assets/ip/v2/legacy-illustrative-v754.js?v=754"></script><script src="assets/ip/death-strips-v307.js?')])
apply('dist/zombie-soccer.html',[
('<script defer src="zombie-soccer-view.js?','<script defer src="assets/ip/v2/legacy-illustrative-v754.js?v=754"></script><script defer src="zombie-soccer-view.js?')])
