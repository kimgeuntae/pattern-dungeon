// Run with Node, Playwright and Chrome. The test uses a disposable browser profile.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const url=process.argv[2]||pathToFileURL(resolve(__dirname,'../index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(17000);
  const cdp=await page.context().newCDPSession(page);
  // The UI is one canvas: buttons are pressed through the UI test API, the attack with real touches.
  const tap=async s=>{await page.waitForFunction(s=>{try{return !!UI.find(s)}catch(e){return false}},s);await page.evaluate(s=>UI.click(s),s);};
  await page.goto(url,{waitUntil:'domcontentloaded'});console.log(await page.title());
  await page.evaluate(()=>{UI.click('#bStart');finishStory();startDungeon();});
  await page.waitForFunction(()=>curScr==='tutorial'&&mbox.querySelector('#pzc')?._scr);
  await page.waitForTimeout(400);
  if(process.env.INTRO)await page.screenshot({path:process.env.INTRO,scale:'css'});
  const box=await page.evaluate(()=>mbox.querySelector('#pzc')._scr);
  async function stroke(seq){
    for(const [i,n] of seq.entries()){
      const x=box.x+box.w*((n%3)+.5)/3,y=box.y+box.h*(Math.floor(n/3)+.5)/3;
      await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]});
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await stroke([0,3]);assert(await page.evaluate(()=>PZ.fails===1&&!S));
  await stroke([0,1,4,7,8]);
  await page.waitForFunction(()=>curScr==='game'&&S.stage===1&&S.mode==='play');
  // The first battle is explained with the clock stopped; the board does not react meanwhile.
  for(let i=0;i<3;i++){
    await page.waitForFunction(i=>coach?.name==='fight'&&coach.i===i&&UI.rect('coachNext'),i);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const left=await page.evaluate(()=>UI.bar.left);
    if(!i){await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>UI.bar.left),left);assert(await page.evaluate(()=>{const r=UI.rect('grid');return regionAt(r.x+9,r.y+r.height/2).key.startsWith('coach');}));}
    const r=await page.evaluate(()=>UI.rect('coachNext'));
    assert(r.x>=0&&r.x+r.width<=390&&r.y+r.height<=844);
    await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
  }
  await page.waitForFunction(()=>!coach&&suspendedAt===null);
  assert.equal(await page.evaluate(()=>localStorage.getItem(COACH_KEY)),'combo,guard,perk');
  await page.evaluate(()=>startCoach(false));
  // Winning the first perk must not move or resize the battle.
  assert(await page.evaluate(()=>{const a=JSON.stringify(gameLayout(UI.app));S.perks.push(1);const b=JSON.stringify(gameLayout(UI.app));S.perks.pop();return a===b;}));
  const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.patternDungeonActiveRunV32));
  await page.waitForFunction(()=>UI.bar.left>0);
  // The three pips open perks and battle facts, and the clock stops meanwhile.
  await tap('#hRes');
  const info=await page.evaluate(()=>[modalOn,mbox.querySelectorAll('article.perk').length===S.perks.length,mbox.textContent.includes('다음 행동')]);
  assert.deepEqual(info,[true,true,true]);
  await tap('[data-a=recipes]');await tap('[data-a=info]');
  await tap('[data-a=resume]');await page.waitForFunction(()=>!modalOn);
  await tap('#bMenu');
  let before=await snapshot();
  for(const [width,height] of [[320,568],[360,640],[375,667],[412,915],[440,956],[844,390],[768,1024],[1440,900],[1920,1080],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>UI.W===innerWidth&&UI.H===innerHeight);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    const rect=async n=>page.evaluate(n=>UI.rect(n),n);
    const [r,bar,menu]=await Promise.all(['grid','bar','bMenu'].map(rect));
    console.log(width,height,'board',r.width,'touch',Math.round(r.width*138/600),'gap',Math.round(r.width*206/600),Math.round(r.width*184/600));
    assert(r.width===r.height&&r.y+r.height<=height+.5&&r.x>=0&&r.x+r.width<=width+.5);
    assert(r.y>=bar.y+bar.height&&menu.x+menu.width<=width+.5);
    const scene=await rect('battle');
    assert(scene.x>=0&&scene.x+scene.width<=width+.5&&scene.y+scene.height<=height+.5);
    // Large windows show the phone-width column in the middle.
    if(height>=720){const a=await page.evaluate(()=>UI.app);assert(a.w===Math.min(width,460)&&Math.abs(a.x*2+a.w-width)<=1);}
    if(height>width&&width<=460){
      assert(scene.width/scene.height>=221/170&&scene.width/scene.height<=241/170);
      assert(scene.y+scene.height<=bar.y&&scene.width>=width*.84);
      assert(r.width>=width*.73&&r.width<=width*.93);
    }
  }
  await page.reload({waitUntil:'domcontentloaded'});await page.evaluate(()=>{UI.click('#bStart');});
  await page.waitForFunction(()=>curScr==='game'&&S?.mode==='play');
  await page.evaluate(()=>{if(UI.find('[data-a=skipCount]'))UI.click('[data-a=skipCount]')});
  const resumed=await snapshot();assert.deepEqual(resumed.pat,before.pat);assert(resumed.ms<=before.ms+50);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const board=await page.evaluate(()=>UI.rect('grid'));
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,radiusX:8,radiusY:8}]});
  let from;
  for(const v of resumed.pat){
    const x=board.x+board.width*(94+206*(v%3))/600,y=board.y+board.height*(116+184*Math.floor(v/3))/600;
    if(!from)await touch('touchStart',x-0.101*board.width,y);
    else for(let i=1;i<=5;i++)await touch('touchMove',from.x+(x-from.x)*i/5,from.y+(y-from.y)*i/5);
    from={x,y};
  }
  await touch('touchEnd');
  await page.waitForFunction(()=>JSON.parse(localStorage.patternDungeonActiveRunV32).combo===1);
  console.log('Touch attack',resumed.pat,(await snapshot()).enemy.hp);
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,scale:'css'});
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
