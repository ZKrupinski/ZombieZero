"""Browser proof with actual production Canvas renderers and asset URLs."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get('NPR_QA_OUT','npr-browser-proof'));OUT.mkdir(parents=True,exist_ok=True)
fixture=Path('dist/npr-illustration-qa-local.html')
fixture.write_text('<!doctype html><html><body style="margin:0;background:#26313e"><script src="assets/ip/renewal-v2/renewal_renderer.js"></script><script src="new-enemy-runtime.js"></script></body></html>')
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=browser.new_page(viewport={'width':450,'height':710},device_scale_factor=1,is_mobile=True,has_touch=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:4173/npr-illustration-qa-local.html')
  result=page.evaluate("""async()=>{const manifest=await fetch('assets/ip/renewal-v2/walk/manifest.json').then(r=>r.json());const ren=await ZZRenewalCatalog.load(manifest,n=>'assets/ip/renewal-v2/walk/'+n,{outfitIds:[1]});
   const bg=new Image();bg.src='assets/stages/bg-01.webp';await bg.decode();
   const c=document.createElement('canvas');c.width=450;c.height=710;document.body.replaceChildren(c);c.id='proof';const g=c.getContext('2d');
   window.__proof={c,g,bg,ren};g.drawImage(bg,0,0,450,710);
   let alias=0,draws=0;for(let h=1;h<=42;h++){const v={outfit:1,face:4,hair:h,skin:1};
    const x=39+(h-1)%6*75,y=78+Math.floor((h-1)/6)*92;if(!ren.drawAtFoot(g,v,'front',0,x,y,manifest.recommended_game_scale))throw Error('missing hair '+h);draws++;
    g.font='10px sans-serif';g.fillStyle='#fff0cc';g.textAlign='center';g.fillText('H'+h,x,y+14);
    if(h>18)for(const d of ['front','left','right']){const key='H'+h+'/'+d,e=ren.m.hair.entries[key],t=ren.tintedHair(ren.m.hair,key),raw=document.createElement('canvas');raw.width=t.width;raw.height=t.height;const x=raw.getContext('2d');x.drawImage(ren.images[ren.m.hair.file],...e.rect,0,0,t.width,t.height);
     const old=x.getImageData(0,0,t.width,t.height).data,n=t.getContext('2d').getImageData(0,0,t.width,t.height).data;let colored=0,opaque=0;for(let i=0;i<n.length;i+=4){if(n[i+3]!==old[i+3])throw Error('alias alpha '+key);if(n[i+3]>235){opaque++;if(h<=30?n[i]>n[i+1]*1.12:n[i]>=n[i+1]&&n[i+1]>n[i+2])colored++;}}if(opaque===0||colored/opaque<.55)throw Error('alias hue '+key);alias++;}
   }return {alias,draws,scale:manifest.recommended_game_scale};}""")
  assert result['alias']==72 and result['draws']==42 and not errors,(result,errors)
  page.locator('#proof').screenshot(path=str(OUT/'basic-all-hair-aliases.png'))
  for kind in ['elite','boss','props']:
   state=page.evaluate("""async kind=>{const {g,bg}=window.__proof;g.drawImage(bg,0,0,450,710);const api=ZZNewEnemySprites;let done=0;const ids=Object.keys(api.catalog).filter(id=>kind==='props'||id.startsWith(kind==='elite'?'E':'B'));
    for(const [i,id] of ids.entries()){if(!await api.request([id],'npr-proof'))throw Error('not ready '+id);const m=api.catalog[id],cols=kind==='boss'?3:kind==='props'?5:6,step=kind==='boss'?158:kind==='props'?102:145,x=450/cols*(i%cols+.5),y=(kind==='boss'?125:kind==='props'?60:105)+Math.floor(i/cols)*step;
      const ok=kind==='props'?api.drawProp(g,id,0,x,y,m.boss?40:31):api.drawAt(g,id,'idle',0,x,y,1);if(!ok)throw Error('draw missing '+id);g.fillStyle='#fff0cc';g.font='11px sans-serif';g.textAlign='center';g.fillText(id,x,y+(kind==='props'?35:18));done++;}
    api.retain([],'npr-proof');return {done,kind};}""",kind)
   assert state['done']=={'elite':18,'boss':12,'props':30}[kind] and not errors,(state,errors)
   page.locator('#proof').screenshot(path=str(OUT/(kind+'-actual-renderer.png')))
  (OUT/'proof.json').write_text(json.dumps(result,indent=2));browser.close()
finally:fixture.unlink(missing_ok=True)
