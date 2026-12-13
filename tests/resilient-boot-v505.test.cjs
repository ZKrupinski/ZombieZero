'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync('dist/app.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
for(const match of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)){
 const url=match[1].split('?')[0];if(/^(https?:|data:)/.test(url))continue;
 assert(fs.statSync(path.join('dist',url)).size>0,'Missing image: '+url);
}
const bootCode=html.match(/<script id="zz-fresh-launch-v487">([\s\S]*?)<\/script>/)[1];
const env={location:{protocol:'https:',pathname:'/ZombieZero/'},navigator:{serviceWorker:{register:async()=>{throw Error('temporary worker error')}}},window:{},setTimeout:fn=>{fn();return 1},console:{warn(){}},Promise};
vm.runInNewContext(bootCode,env);
(async()=>{
 await env.window.ZZFreshBoot;
 const section=app.slice(app.indexOf('function collectInitialImages(){'),app.indexOf(' if(boot&&bootStart){'));
 const image=(id,hidden,valid)=>({id,hidden,src:'https://example.org/'+id+'.webp',complete:true,naturalWidth:valid?192:0,addEventListener(){},removeEventListener(){},decode:async()=>{}});
 const required=image('hero-car',false,true),optional=image('bunny-attack',true,false),idle=image('bunny-idle',true,true);
 const title=image('title-start',false,false);title.dataset={bootOptional:'true'};
 const images=[required,optional,idle,title],win={},status={textContent:''},fill={style:{}};
 const ctx=vm.createContext({window:win,document:{images,getElementById:id=>images.find(i=>i.id===id)},bootStatus:status,bootFill:fill,Date,Promise,setTimeout,clearTimeout,console});
 vm.runInContext(section,ctx);
 await ctx.preloadInitialScene();
 assert.equal(fill.style.width,'100%');
 assert(!ctx.collectInitialImages().includes(title),'permanent decorative failure does not affect boot assets');
 assert.equal(win.ZZHeroArtReady('bunny'),false);
 assert.equal(win.ZZHeroArtReady('ace'),true);
 await assert.rejects(win.ZZEnsureHeroArt('bunny'),/bunny-attack/);
 optional.naturalWidth=192;
 await win.ZZEnsureHeroArt('bunny');assert.equal(win.ZZHeroArtReady('bunny'),true);
 required.naturalWidth=0;await assert.rejects(ctx.preloadInitialScene(),/hero-car/);
 console.log('PASS: local image existence, nonfatal worker refresh, optional hero failure isolation, selected hero retry, critical failure diagnostic');
})().catch(e=>{console.error(e);process.exitCode=1});
