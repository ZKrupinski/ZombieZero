const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cp = require('node:child_process');
const workflow = fs.readFileSync(path.join(__dirname,'../.github/workflows/android-public.yml'),'utf8');
const start = workflow.indexOf('            if jq -e');
const end = workflow.indexOf('            previous=/tmp/zz-stable-previous/Zombie-ZERO.apk',start);
assert(start>=0 && end>start);
const block = workflow.slice(start,end);
const commit='a'.repeat(40);
function exercise({assets=[],run={},badChecksum=false,badCommit=false,expected}) {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zz-public-qa-'));
 try {
  const prev=path.join(dir,'previous'); fs.mkdirSync(prev);
  const body='Source commit: '+commit+'\nBuild: https://github.com/example/game/actions/runs/123\n';
  fs.writeFileSync(path.join(dir,'release.json'),JSON.stringify({assets,body}));
  fs.writeFileSync(path.join(dir,'run.json'),JSON.stringify({head_sha:commit,head_branch:'main',conclusion:'success',name:'Build Zombie ZERO Android APK',...run}));
  const gh=path.join(dir,'gh');
  fs.writeFileSync(gh,`#!/bin/bash
set -eu
case "$1 $2" in
 "api repos/example/game/actions/runs/123") cat "$QA_DIR/run.json";;
 "run download"|"release download")
   printf 'signed-fixture' > "$QA_DIR/previous/Zombie-ZERO.apk"
   printf 'commit=%s\\nrun=123\\n' "$QA_COMMIT" > "$QA_DIR/previous/build-info.txt"
   (cd "$QA_DIR/previous"; sha256sum Zombie-ZERO.apk > SHA256SUMS.txt)
   if [ "$QA_BAD_SHA" = 1 ]; then printf 'wrong' >> "$QA_DIR/previous/Zombie-ZERO.apk"; fi
   printf '%s\\n' "$1 $2" >> "$QA_DIR/calls";;
 *) exit 88;;
esac
`,{mode:0o755});
  const script='set -euo pipefail\ntag=android-stable-latest\nGH_REPO=example/game\n'+block.replaceAll('/tmp/zz-stable-release.json',path.join(dir,'release.json')).replaceAll('/tmp/zz-prior-run.json',path.join(dir,'prior.json')).replaceAll('/tmp/zz-stable-previous',prev);
  const r=cp.spawnSync('bash',['-c',script],{env:{...process.env,PATH:dir+':'+process.env.PATH,QA_DIR:dir,QA_COMMIT:badCommit?'b'.repeat(40):commit,QA_BAD_SHA:badChecksum?'1':'0'},encoding:'utf8'});
  if(expected==='fail') assert.notEqual(r.status,0,r.stdout+r.stderr); else {
   assert.equal(r.status,0,r.stdout+r.stderr);assert.equal(fs.readFileSync(path.join(dir,'calls'),'utf8').trim(),expected);
  }
 } finally {fs.rmSync(dir,{recursive:true,force:true});}
}
exercise({assets:[{name:'Zombie-ZERO.apk',state:'uploaded',size:100}],expected:'release download'});
exercise({expected:'run download'});
exercise({assets:[{name:'Zombie-ZERO.apk',state:'starter',size:0}],expected:'run download'});
exercise({run:{head_branch:'other'},expected:'fail'});
exercise({run:{conclusion:'failure'},expected:'fail'});
exercise({run:{head_sha:'b'.repeat(40)},expected:'fail'});
exercise({badChecksum:true,expected:'fail'});
exercise({badCommit:true,expected:'fail'});
assert(workflow.includes('for delay in 0 10 30'));
assert(workflow.includes('cmp public-apk/SHA256SUMS.txt'));
assert(workflow.includes('"$code" -ge "$prior_code"'));
console.log('Stable publication: 8 recovery fixtures, retained identity guard and post-publish checksum');
