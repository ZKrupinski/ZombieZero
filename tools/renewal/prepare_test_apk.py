"""Make a disposable renewal QA APK from generated Capacitor files only.
Does not modify dist, normal Android package, or the existing public release.
"""
from pathlib import Path
import argparse,re,xml.etree.ElementTree as ET
APPID="com.rebeltree.zombieballs.renewalqa"
def replace_exact(s,old,new):
    if s.count(old)!=1:raise RuntimeError("Renewal QA expected one "+old)
    return s.replace(old,new,1)
def web(root):
    p=root/"www/assets/ip/renewal-v2/renewal_stage_bridge.js"
    s=p.read_text()
    s=replace_exact(s,"const enabled=params.get('renewal')==='1'||parentEnabled;","const enabled=global.parent!==global?parentEnabled:params.get('renewalLegacy')!=='1'; // disposable renewal QA APK only")
    s=replace_exact(s,"const packedCohort=params.get('renewalPacked')==='1';","const packedCohort=true; // immutable packed research variant in QA only")
    p.write_text(s)
    # Seed only the separate test app's first-run save; no primary app access.
    html=root/"www/index.html"
    markup=html.read_text()
    fixture='<script>try{if(!localStorage.getItem("zz-growth-v1"))localStorage.setItem("zz-growth-v1",JSON.stringify({version:1,legacyUnlockedModes:[],garage:{best:{campaign:3,mini:3,fortress:3,endless:3}}}));}catch(e){}</script>'
    markup=replace_exact(markup,'<script src="progression.js?',fixture+'<script src="progression.js?')
    html.write_text(markup)
    game=root/"www/game.js"
    game.write_text(game.read_text()+"\n"+Path(__file__).with_name("qa_apk_controls.js").read_text()+"\n")
def android(root):
    p=root/"android/app/build.gradle"
    s=p.read_text()
    s,n=re.subn(r'(applicationId\s+["\'])com\.rebeltree\.zombieballs(["\'])',r'\g<1>'+APPID+r'\2',s,count=1)
    if n!=1:raise RuntimeError('Generated applicationId did not match production; refusing ambiguous changes')
    p.write_text(s)
    strings=root/"android/app/src/main/res/values/strings.xml"
    tree=ET.parse(strings);r=tree.getroot()
    for el in r.findall('string'):
        name=el.get('name')
        if name in ('app_name','title_activity_main'):el.text="ZOMBIE BALLS Renewal QA"
        if name in ('package_name','custom_url_scheme'):el.text=APPID
    tree.write(strings,encoding="utf-8",xml_declaration=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('phase',choices=['web','android']);p.add_argument('--root',default=str(Path(__file__).resolve().parents[2]/'native/android-shell'));a=p.parse_args();root=Path(a.root)
    (web if a.phase=='web' else android)(root)
    print('Isolated renewal QA',a.phase,'prepared.')
