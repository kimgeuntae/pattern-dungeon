const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  const tap=async key=>{
   await p.waitForFunction(k=>UI.rect(k),key);
   const r=await p.evaluate(k=>UI.rect(k),key);
   await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  };
  await p.waitForFunction(()=>curScr==='title'&&titleArt.logo.naturalWidth&&titleArt.portal.naturalWidth&&titleArt.heroes?.every(i=>i.naturalWidth===512));
  await tap('bStart');
  await p.waitForFunction(()=>curScr==='prologue'&&residentArt.every(img=>img.naturalWidth===512)&&opening.hero.naturalWidth&&Object.values(opening.places).every(img=>img.naturalWidth));
  if(process.env.STORY)await p.screenshot({path:process.env.STORY});
  await tap('storyNext');await tap('storyPrev');
  for(let i=0;i<6;i++){
   assert.deepEqual(await p.evaluate(()=>[opening.i,!!S,hasSave()]),[i,false,false]);
   await tap('storyNext');
  }
  await p.waitForFunction(()=>curScr==='tutorial'&&UI.find('[data-i=close]'));
  await p.evaluate(()=>UI.click('[data-i=close]'));
  await p.waitForFunction(()=>S?.mode==='play');
  const ui=async s=>{await p.waitForFunction(k=>UI.find(k),s);await p.evaluate(k=>UI.click(k),s);};
  for(const s of ['#bMenu','[data-a=saveHome]'])await ui(s);
  await p.waitForFunction(()=>UI.rect('newRun'));await tap('newRun');
  for(const s of ['[data-a=newg]','[data-k=bard]'])await ui(s);
  assert.deepEqual(await p.evaluate(()=>[opening.cls,readSnapshot().cls]),['bard','sword']);
  await p.setViewportSize({width:320,height:568});
  await p.waitForFunction(()=>UI.W===320);
  await tap('storySkip');
  await p.waitForFunction(()=>S?.cls==='bard'&&S.mode==='play');
  await p.reload();await p.evaluate(()=>{UI.click('#bStart');});
  assert.deepEqual(await p.evaluate(()=>[curScr,S.cls,S.stage]),['game','bard',1]);
  assert.deepEqual(errors,[]);console.log('Village story, first stroke, new hero and resume OK');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
