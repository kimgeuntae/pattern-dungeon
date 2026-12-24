const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>{UI.click('#bStart');finishStory();startDungeon();});
  await page.waitForFunction(()=>UI.find('[data-i=close]'));
  await page.evaluate(()=>{
   UI.click('[data-i=close]');
   set.mute=true;set.lowStim=false;
   const paint=paintMotion;
   paintMotion=(c,p,...args)=>{window.seen?.add(p.row);paint(c,p,...args);};
  });
  for(const cls of await page.evaluate(()=>Object.keys(CLS))){
   const result=await page.evaluate(async cls=>{
    window.seen=new Set();
    newGame(cls);S.mode='busy';
    await heroMotion.img.decode();
    await sleep(760);
    await runAttack(S,'hit',5);
    await enemyAct(S,'BASIC');
    S.hp=1;S.shield=0;
    await enemyAct(S,'BASIC');
    await sleep(560);
    const last=motionPose(performance.now());
    set.lowStim=true;
    const reduced=motionPose(performance.now());
    set.lowStim=false;
    return [heroMotion.cls,[...seen].sort(),last.frame,reduced.row,S.mode];
   },cls);
   console.log(result);
   assert.deepEqual(result,[cls,[0,1,2,3,4],5,4,'over']);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
