// First visit with an empty cache: legacy art must never stand in for a sheet that is still loading.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href;
const sheets=/assets\/(motion|foes)\//;
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 const errors=[];
 // Each context starts with its own empty cache.
 const visit=async(route,save)=>{
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*.webp*',route);
  await p.addInitScript(save=>{
   for(const [k,v] of Object.entries(save||{}))localStorage.setItem(k,v);
   window.drawn={};
   // Classic scripts share these globals; wrap them before the first frame.
   document.addEventListener('DOMContentLoaded',()=>{
    const count=k=>{drawn[k]=(drawn[k]||0)+1;};
    const raw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
     const m=/assets\/(party|heroes|champions|lords|motion|foes)\b/.exec(img.src||'');
     if(m&&(this===bx||m[1]==='heroes'))count(m[1]);
     return raw.call(this,img,...a);
    };
    const old=spr;
    spr=(c,...a)=>{if(c===bx||c===sx)count('spr');return old(c,...a);};
   });
  },save);
  await p.goto(url,{waitUntil:'domcontentloaded'});
  return {ctx,p};
 };
 const start=p=>p.evaluate(()=>{finishStory();newGame('mage');});
 const legacy=d=>['party','champions','lords','spr'].filter(k=>d[k]);
 try{
  // New run: small legacy atlases arrive at once, the large sheets 1.2 s later.
  const slow=async r=>{if(sheets.test(r.request().url()))await new Promise(f=>setTimeout(f,1200));await r.continue().catch(()=>{});};
  let {ctx,p}=await visit(slow);
  await start(p);
  await p.waitForTimeout(700);
  let d=await p.evaluate(()=>({...drawn}));
  console.log('new run, loading',d);
  assert.deepEqual(legacy(d),[]);
  await p.waitForFunction(()=>drawn.motion&&drawn.foes);
  d=await p.evaluate(()=>{saveRun();return {...drawn};});
  console.log('new run, loaded ',d);
  assert.deepEqual(legacy(d),[]);
  const save=await p.evaluate(()=>({...localStorage}));
  await ctx.close();

  // Resumed run: cache cleared, save kept.
  ({ctx,p}=await visit(slow,save));
  await p.evaluate(()=>{if(!S)loadRun();});
  assert.equal(await p.evaluate(()=>S?.cls),'mage');
  await p.waitForFunction(()=>drawn.motion&&drawn.foes);
  d=await p.evaluate(()=>({...drawn}));
  console.log('resumed run     ',d);
  assert.deepEqual(legacy(d),[]);
  assert.ok(d.motion&&d.foes);
  await ctx.close();

  // The hero house while every image is pending.
  ({ctx,p}=await visit(async r=>{await new Promise(f=>setTimeout(f,1200));await r.continue().catch(()=>{});}));
  await p.evaluate(()=>{finishStory();showSelect();});
  await p.waitForTimeout(500);
  d=await p.evaluate(()=>({scr:curScr,...drawn}));
  console.log('hero house      ',d);
  assert.deepEqual(d,{scr:'sel'});
  await p.waitForFunction(()=>house.room.naturalWidth&&Object.keys(CLS).every(k=>house.art[k].naturalWidth));
  await ctx.close();

  // A sheet that really fails still falls back to the legacy portrait.
  ({ctx,p}=await visit(r=>sheets.test(r.request().url())?r.abort():r.continue()));
  await start(p);
  await p.waitForFunction(()=>drawn.party);
  console.log('failed sheet    ',await p.evaluate(()=>({...drawn})));
  await ctx.close();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
