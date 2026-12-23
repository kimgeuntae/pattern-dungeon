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
    const arrived=i=>p.waitForFunction(i=>village.index===i&&village.x===villageStops[i].x,i);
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
    await tap('townRight');
    await arrived(5);
    await p.keyboard.press('ArrowLeft');
    await arrived(4);
    const session=await p.context().newCDPSession(p);
    for(const [type,x] of [["touchStart",240],["touchMove",100],["touchEnd",0]]){
      await session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y:300}]:[]});
    }
    await arrived(5);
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
