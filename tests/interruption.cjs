const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  await p.evaluate(()=>{UI.click('#bStart');finishStory()});
  await p.waitForFunction(()=>UI.rect('walkSwitch'));
  const r=await p.evaluate(()=>UI.rect('walkSwitch'));
  const x=r.x+r.width-24,y=r.y+20;
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+1,y);
  await p.waitForTimeout(300);
  const before=await p.evaluate(()=>{
   scr.releasePointerCapture(UI.ptr.id);
   return village.x;
  });
  await p.mouse.move(x+2,y);await p.waitForTimeout(450);
  const walk=await p.evaluate(()=>[!!UI.ptr,!!UI.press,village.walking,village.x]);await p.mouse.up();
  console.log('capture lost',before,walk);
  await p.evaluate(()=>{startDungeon();UI.click('[data-i=close]')});
  await p.waitForFunction(()=>S?.mode==='play'&&UI.rect('grid').width>0);
  await p.evaluate(()=>{if(coach)coachSkip()});
  await p.waitForTimeout(250);
  const g=await p.evaluate(()=>UI.rect('grid'));
  await p.mouse.move(g.x+g.width/2,g.y+g.height/2);await p.mouse.down();
  assert(await p.evaluate(()=>S.drag));
  const interrupted=await p.evaluate(()=>{
   window.dispatchEvent(new Event('blur'));
   return [!!UI.ptr,S.drag,S.seq.length];
  });
  console.log('focus lost',interrupted);
  await p.mouse.up();
  assert.deepEqual(walk.slice(0,3),[false,false,false]);
  assert.deepEqual(interrupted,[false,false,0]);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
