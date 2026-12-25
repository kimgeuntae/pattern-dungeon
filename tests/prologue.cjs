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
  await p.waitForFunction(()=>curScr==='title'&&titleReady());
  // Both painted buttons work, and so does a tap on the picture itself.
  await tap('bSet');assert.deepEqual(await p.evaluate(()=>[modalOn,!!UI.find('[data-a=town]'),!!UI.find('[data-a=startOver]')]),[true,true,false]);
  await p.evaluate(()=>UI.click('[data-a=close]'));await p.waitForFunction(()=>!modalOn&&!UI.rect('[data-a=close]'));
  await p.touchscreen.tap(195,240);await p.waitForFunction(()=>curScr==='prologue');
  await p.evaluate(()=>showTitle());await p.waitForFunction(()=>UI.rect('bStart'));
  await tap('bStart');
  await p.waitForFunction(()=>curScr==='prologue'&&residentArt.every(img=>img.naturalWidth===512)&&opening.hero.naturalWidth&&Object.values(opening.places).every(img=>img.naturalWidth));
  if(process.env.STORY)await p.screenshot({path:process.env.STORY});
  await tap('storyNext');await tap('storyPrev');
  for(let i=0;i<6;i++){
   assert.deepEqual(await p.evaluate(()=>[opening.i,!!S,hasSave()]),[i,false,false]);
   await tap('storyNext');
  }
  // The story ends on the street: nothing starts until the hero walks into the portal.
  await p.waitForFunction(()=>curScr==='village'&&villageStops[village.index].id==='board');
  assert.deepEqual(await p.evaluate(()=>[villageHero(),clsLocked('mage'),clsLocked('bard'),hasSave()]),['sword',true,true,false]);
  await p.evaluate(()=>showSelect());
  assert.equal(await p.evaluate(()=>UI.find('[data-k=bard]')),null);
  await p.evaluate(()=>UI.click('#backTitle'));
  await p.waitForFunction(()=>curScr==='village');
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(()=>UI.find('[data-a=dungeonGo]'),null,{timeout:20000});
  await p.evaluate(()=>UI.click('[data-a=dungeonGo]'));
  await p.waitForFunction(()=>curScr==='tutorial'&&UI.find('[data-i=close]'),null,{timeout:20000});
  await p.keyboard.up('ArrowRight');
  await p.evaluate(()=>UI.click('[data-i=close]'));
  await p.waitForFunction(()=>S?.mode==='play'&&S.cls==='sword');
  const ui=async s=>{await p.waitForFunction(k=>UI.find(k),s);await p.evaluate(k=>UI.click(k),s);};
  await ui('#bMenu');
  assert.equal(await p.evaluate(()=>UI.find('[data-a=spng]')||null),null);
  await ui('[data-a=saveHome]');
  // After the first adventure the house opens; another hero's run is not replaced without asking.
  await p.evaluate(()=>{sto('patternDungeonBestStage',1);enterVillage();village.x=villageStop('home').x;});
  await p.waitForFunction(()=>villageStops[village.index].id==='home');
  await tap('townAction');
  await ui('[data-k=bard]');
  assert.deepEqual(await p.evaluate(()=>[curScr,villageHero(),readSnapshot().cls]),['sel','bard','sword']);
  await tap('backTitle');await p.waitForFunction(()=>curScr==='village');
  await p.evaluate(()=>startDungeon());
  await ui('[data-a=newRun]');
  await p.waitForFunction(()=>S?.cls==='bard'&&S.mode==='play');
  await p.reload();await p.evaluate(()=>{UI.click('#bStart');});
  assert.deepEqual(await p.evaluate(()=>[curScr,S.cls,S.stage]),['game','bard',1]);
  // A new adventure goes back to the village with no save.
  await ui('[data-a=skipCount]');await p.waitForFunction(()=>!modalOn&&S.mode==='play');await ui('#bMenu');await ui('[data-a=saveHome]');
  await p.waitForFunction(()=>curScr==='title'&&UI.rect('bSet'));await tap('bSet');await ui('[data-a=startOver]');await ui('[data-a=newg]');
  assert.deepEqual(await p.evaluate(()=>[curScr,hasSave()]),['village',false]);
  assert.deepEqual(errors,[]);console.log('Village story, first stroke, walk to the dungeon, hero house and resume OK');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
