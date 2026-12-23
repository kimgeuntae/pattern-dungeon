const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(6000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
    await p.evaluate(()=>finishStory());
    for(const s of ['[data-i=close]','#bMenu','[data-a=saveHome]']){
      await p.waitForFunction(s=>!!UI.find(s),s);
      await p.evaluate(s=>UI.click(s),s);
    }
    const saved=()=>p.evaluate(()=>localStorage.patternDungeonActiveRunV32);
    const before=await saved();
    assert.ok(before);
    const tap=async key=>{
      await p.waitForFunction(k=>UI.rect(k),key);
      const r=await p.evaluate(k=>UI.rect(k),key);
      await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    };
    const x=()=>p.evaluate(()=>village.x);
    const still=()=>p.waitForFunction(()=>!village.walking&&village.goal===null&&!UI.ptr);
    const hold=async(key,ms)=>{
      const r=await p.evaluate(k=>UI.rect(k),key);
      await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
      await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();
    };
    await tap('village');
    await p.waitForFunction(()=>villageStops.every(s=>s.img?.naturalWidth)&&village.hero.naturalWidth);
    await p.waitForFunction(()=>residentArt.naturalWidth===192);
    if(process.env.VILLAGE_PREVIEW)await p.screenshot({path:process.env.VILLAGE_PREVIEW});
    for(const id of ['gate','inn','shop','forge','chapel','board']){
      await p.evaluate(id=>visitStop(villageStops.findIndex(s=>s.id===id)),id);
      await p.waitForFunction(()=>village.x===villageStops[village.index].x);
      await tap('npc-'+id);
      await p.waitForFunction(()=>!!UI.find('[data-a=residentAction]'));
      await p.evaluate(()=>UI.click('[data-a=residentAction]'));
      await p.waitForFunction(()=>modalOn&&!UI.find('[data-a=residentAction]'));
      await p.evaluate(()=>closeModal());
    }
    // Holding walks freely, not from stop to stop; a quick tap takes one step.
    let from=await x();
    await hold('townRight',500);await still();
    let to=await x();
    assert.ok(to-from>80&&to-from<260,'held button walked '+(to-from));
    assert.ok(await p.evaluate(()=>villageStops.every(s=>s.x!==village.x)));
    await tap('townLeft');await still();
    assert.ok(Math.abs(to-await x()-36)<6,'tap steps once');
    from=await x();
    await p.keyboard.down('KeyA');await p.waitForTimeout(400);await p.keyboard.up('KeyA');await still();
    assert.ok(from-await x()>60);
    assert.equal(await p.evaluate(()=>village.face),-1);
    // Both ends stop the hero and the camera.
    for(const [key,end] of [['ArrowLeft','VILLAGE_EDGE'],['ArrowRight','village.width-VILLAGE_EDGE']]){
      await p.keyboard.down(key);
      await p.waitForFunction(end=>village.x===eval(end),end,{timeout:15000});
      if(process.env.VILLAGE_PREVIEW)await p.screenshot({path:process.env.VILLAGE_PREVIEW.replace('.png','-'+key+'.png')});
      await p.keyboard.up(key);
      assert.ok(await p.evaluate(()=>village.cam>100&&village.cam<village.width-100));
    }
    // A distant resident: walk over, then talk.
    await p.evaluate(()=>{village.x=villageStop('board').x+120;visitResident(residents.find(r=>r[0]==='board'));});
    await p.waitForFunction(()=>!!UI.find('[data-a=residentAction]'));
    await p.evaluate(()=>closeModal());
    await p.waitForFunction(()=>!modalOn);
    assert.equal(await p.evaluate(()=>curScr),'village');
    await p.waitForFunction(()=>nearResident()?.[0]==='board');
    await p.keyboard.press('Enter');
    await p.waitForFunction(()=>!!UI.find('[data-a=residentAction]'));
    await p.evaluate(()=>closeModal());
    from=await x();
    const session=await p.context().newCDPSession(p);
    for(const [type,x] of [["touchStart",100],["touchMove",200],["touchEnd",0]]){
      await session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:300}]:[]});
      if(type==='touchMove')await p.waitForTimeout(300);
    }
    await still();
    assert.ok(await x()-from>40,'dragging the street walks');
    // The gap between two buildings still opens the nearer one.
    await p.evaluate(()=>{const s=villageStop('board');village.x=s.x+s.w/2+6;});
    await p.waitForFunction(()=>villageStops[village.index].id==='board');
    await tap('townAction');
    await p.waitForFunction(()=>modalOn);
    await p.evaluate(()=>closeModal());
    await p.waitForFunction(()=>regionAt(45,32)?.key==='townExit');
    await tap('townExit');
    await p.waitForFunction(()=>curScr==='title');
    assert.equal(await saved(),before);
    assert.deepEqual(errors,[]);
    console.log('Village navigation and save preservation passed');
  }finally{await browser.close();}
})();
