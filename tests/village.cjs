const {chromium}=require('playwright'),assert=require('node:assert/strict');
// The UI is painted on one canvas: press buttons through the UI test API.
const ui=async(p,s)=>{await p.waitForFunction(s=>{try{return !!UI.find(s)}catch(e){return false}},s);await p.evaluate(s=>UI.click(s),s);};
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href,{waitUntil:'domcontentloaded'});
 await ui(p,'#bStart');await ui(p,'.card');
 await p.waitForFunction(()=>curScr==='vil'&&Object.values(villageImages).every(i=>i.naturalWidth));
 await p.waitForTimeout(600);
 if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
 const failed=await p.evaluate(()=>{
   set.mute=true;const failed=[];
   for(const start of [[480,460],[840,190],[205,464],[790,670]])for(const t of vtargets()){
     vSpawn();[V.x,V.y]=start;if(solidAt(V.x,V.y,PR))throw Error('invalid start');walkTo(t.id);
     for(let k=0;k<650&&!modalOn;k++)vupdate(1/60,k*16);
     if(!modalOn)failed.push([start,t.id,V.x,V.y,V.path[0]]);
     closeModal();
   }
   for(const [key,dir,face] of [['u',2],['d',0],['l',1,-1],['r',1,1]]){
     vSpawn();V.x=360;V.y=480;V.keys[key]=1;
     const frames=new Set();
     for(let n=0;n<28;n++){vupdate(1/60,n*16);frames.add(V.frame);}
     if(V.dir!==dir||face&&V.face!==face||frames.size!==8)failed.push([key,V.dir,V.face,frames.size]);
     V.keys={};for(let n=0;n<10;n++)vupdate(1/60,n*16);
     if(V.frame!==0)failed.push('idle');
   }
   return failed;
 });
 console.log('failed routes',failed);
 assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
