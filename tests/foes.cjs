const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{UI.click('#bStart');finishStory();startDungeon();});
  await p.waitForFunction(()=>UI.find('[data-i=close]'));
  await p.evaluate(()=>{
   UI.click('[data-i=close]');set.mute=true;set.lowStim=false;
   S.mode='busy';S.hp=S.maxHp=9999;
   // Sample the exact six frame midpoints without waiting through reward dialogs.
   window.sample=row=>{
    const n=foeMotion.img.naturalWidth/6;
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.canvas.width=240;ctx.canvas.height=170;
    for(let i=0;i<6;i++){
     const tm=row?foeMotion.start+(i+.5)*[0,510,480,270,500][row]/6:155*(i+60);
     const pose=foePose(tm);
     if(pose.row!==row||pose.frame!==i)throw Error(JSON.stringify({pose,row,i,id:foeMotion.id}));
     ctx.clearRect(0,0,240,170);
     if(!paintFoe(ctx,tm)||![128,224].includes(n))throw Error('missing sheet');
    }
   };
   anim=async(ms,fn)=>{
    if(foeMotion.action==='death'){sample(4);throw Error('stop before rewards');}
    if(foeMotion.action==='attack')sample(2);
    fn(1);
   };
  });
  const ids=[];
  for(let i=0;i<23;i++){
   ids.push(await p.evaluate(async i=>{
    if(i<13){S.stage=1;spawn('normal');M.sid=MONS[i].spr;prepareFoe();}
    else{S.stage=(i-12)*5;spawn('boss');}
    await foeMotion.img.decode();
    sample(1);foeMotion.start=-2000;sample(0);
    applyHit(1,{ex:true});sample(3);
    await enemyAct(S,'BASIC');
    if(foeMotion.action!=='attack')throw Error('attack');
    M.hp=0;
    try{await kill(S);}catch(e){if(e.message!=='stop before rewards')throw e;}
    set.lowStim=true;if(foePose(performance.now()).frame!==0)throw Error('lowStim');
    set.lowStim=false;
    return foeMotion.id;
   },i));
  }
  console.log(ids);assert.equal(new Set(ids).size,23);
  // A successful guard keeps the foe in place: it sways both ways, never reaches the hero and deals no damage.
  const guard=await p.evaluate(async()=>{
   S.stage=1;spawn('normal');const hp=S.hp,dx=[];
   anim=async(ms,fn)=>{for(let i=0;i<=40;i++){fn(i/40);dx.push(M.dx);}};
   await guardAnim(S);
   return {min:Math.min(...dx),max:Math.max(...dx),end:M.dx,lost:hp-S.hp,action:foeMotion.action};
  });
  assert.ok(guard.min<-4&&guard.min>=-10&&guard.max>4&&guard.max<=10,JSON.stringify(guard));
  assert.deepEqual([guard.end,guard.lost,guard.action],[0,0,'attack']);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
