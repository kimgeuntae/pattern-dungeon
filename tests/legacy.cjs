const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:320,height:568}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  for(const floor of [0,10]){
   await p.evaluate(f=>{
    const save={...mkS('mage'),scene:'village',v:2,latestExit:f,stage:f||1,perks:[1],acq:[1],gold:211};
    localStorage.setItem(MAIN_KEY,JSON.stringify(save));
   },floor);
   await p.reload();await p.evaluate(()=>{UI.click('#bStart');});
   assert.deepEqual(await p.evaluate(()=>[curScr,S.stage,S.cls,S.gold,S.perks,S.scene,!!M]),['game',floor+1,'mage',211,[1],'dungeon',true]);
  }
  await p.evaluate(()=>{S.stage=20;safeRoom();ACT.exchange();ACT.backSafe();ACT.next()});
  assert.equal(await p.evaluate(()=>S.stage),21);
  // Fights go straight from one pattern to the next, also at the start, on combos and in new boss phases.
  assert.equal(await p.evaluate(()=>{
   closeModal();S.stage=20;startBattle('boss');let stops=0;
   for(let i=0;i<12;i++){S.combo=i*5;M.phase=1+i%3;nextPattern();if(modalOn||!['play','reveal'].includes(S.mode))stops++;}
   return stops;
  }),0);
  // A save made on the old pattern choice screen resumes with its basic pattern.
  const pat=await p.evaluate(()=>{S.combo=0;M.phase=1;S.choice=[{id:'base',path:S.pat}];S.mode='choose';saveRun();return S.pat;});
  await p.goto('about:blank');await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  await p.evaluate(()=>{UI.click('#bStart');});await p.waitForFunction(()=>UI.find('[data-a=skipCount]'));await p.evaluate(()=>UI.click('[data-a=skipCount]'));
  assert.deepEqual(await p.evaluate(()=>[S.pat,S.choice,modalOn,['play','reveal'].includes(S.mode)]),[pat,null,false,true]);
  assert.deepEqual(errors,[]);console.log('Legacy migration and checkpoint OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
