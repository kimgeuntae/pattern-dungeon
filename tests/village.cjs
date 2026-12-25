const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(6000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
    await p.evaluate(()=>{UI.click('#bStart');finishStory();startDungeon();});
    for(const s of ['[data-i=close]','#bMenu','[data-a=saveHome]']){
      await p.waitForFunction(s=>!!UI.find(s),s);
      await p.evaluate(s=>UI.click(s),s);
    }
    const saved=()=>p.evaluate(()=>localStorage.patternDungeonActiveRunV32);
    const before=await saved();
    assert.ok(before);
    const tap=async key=>{
      // Two frames, so the rect is where things are now and not where they were.
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await p.waitForFunction(k=>UI.rect(k),key);
      const r=await p.evaluate(k=>UI.rect(k),key);
      await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
    };
    const x=()=>p.evaluate(()=>village.x);
    const still=()=>p.waitForFunction(()=>!village.walking&&village.goal===null&&!UI.ptr);
    // The walking switch: push the knob to one side for a while.
    const hold=async(dir,ms)=>{
      await p.waitForFunction(()=>UI.rect('walkSwitch'));
      const r=await p.evaluate(()=>UI.rect('walkSwitch'));
      await p.mouse.move(r.x+r.width/2+dir*60,r.y+r.height/2);
      await p.mouse.down();await p.waitForTimeout(ms);await p.mouse.up();
    };
    await tap('bSet');await p.waitForFunction(()=>UI.find('[data-a=town]'));await p.evaluate(()=>UI.click('[data-a=town]'));
    await p.waitForFunction(()=>villageStops.every(s=>s.img?.naturalWidth)&&village.hero.naturalWidth===512);
    assert.deepEqual(await p.evaluate(()=>{const d=UI.dpr;UI.dpr=3;const a=[Math.abs(dotSize(96)*3/64-5)<1e-6,dotSize(20)];UI.dpr=1;a.push(dotSize(20));UI.dpr=d;return a;}),[true,64/3,20]);
    await p.waitForFunction(()=>residentArt.every(img=>img.naturalWidth===512&&img.naturalHeight===192));
    if(process.env.VILLAGE_PREVIEW)await p.screenshot({path:process.env.VILLAGE_PREVIEW});
    for(const id of ['gate','inn','shop','forge','chapel','board']){
      await p.evaluate(id=>{const s=villageStop(id);village.x=s.x;},id);
      await p.waitForFunction(()=>village.x===villageStops[village.index].x);
      await tap('npc-'+id);
      await p.waitForFunction(()=>!!UI.find('[data-a=residentAction]'));
      await p.evaluate(()=>UI.click('[data-a=residentAction]'));
      await p.waitForFunction(()=>modalOn&&!UI.find('[data-a=residentAction]'));
      await p.evaluate(()=>closeModal());
    }
    // The residents' homes open for a look; heroes are swapped at the one hero house, once unlocked.
    assert.deepEqual(await p.evaluate(()=>villageStops.map(s=>s.id).filter(id=>id.startsWith('home'))),['home_loen','home_ethan','home_lia','home']);
    const goHome=async id=>{
      await p.evaluate(id=>{village.x=villageStop(id).x;},id);
      await p.waitForFunction(id=>villageStops[village.index].id===id&&!nearResident(),id);
      if(process.env.HOME_PREVIEW)await p.screenshot({path:process.env.HOME_PREVIEW+id+'.png'});
      await tap('stopSign');
    };
    for(const id of ['home_loen','home_ethan','home_lia']){
      await goHome(id);await p.waitForFunction(()=>modalOn);await p.evaluate(()=>closeModal());
    }
    const best=await p.evaluate(()=>localStorage.patternDungeonBestStage);
    // In the living room locked heroes answer but never offer to come; the others trade places.
    const roomies=['mage','bard','rogue','monk','alchemist'];
    for(const [stage,open] of [[0,[]],[1,['mage','bard']],[10,['mage','bard','rogue','monk']],[15,roomies]]){
      await p.evaluate(n=>localStorage.setItem('patternDungeonBestStage',n),stage);
      await goHome('home');await p.waitForFunction(()=>curScr==='sel');
      assert.deepEqual(await p.evaluate(()=>house.who),roomies);
      for(const k of roomies){
        await p.evaluate(k=>{house.x=ROOM.spots[house.who.indexOf(k)]-ROOM.beside;},k);
        await p.waitForFunction(k=>UI.rect('cls:'+k),k);
        assert.equal(await p.evaluate(()=>byDistance()[1]),k);
        await tap('cls:'+k);await p.waitForFunction(()=>modalOn);
        assert.equal(await p.evaluate(()=>!!UI.find('[data-a=moveIn]')),open.includes(k),k+' at stage '+stage);
        await p.evaluate(()=>closeModal());
      }
      await p.evaluate(()=>enterVillage());
    }
    await goHome('home');await p.waitForFunction(()=>curScr==='sel');
    // From across the room, one tap on a hero walks over and starts the talk.
    await p.evaluate(()=>{house.x=ROOM.start-10;});await tap('cls:rogue');
    await p.waitForFunction(()=>modalOn&&house.x>ROOM.start-8);await p.evaluate(()=>closeModal());
    await p.evaluate(()=>visitHero('alchemist'));await p.waitForFunction(()=>UI.find('[data-a=moveIn]'));
    await p.evaluate(()=>UI.click('[data-a=moveIn]'));
    await p.waitForFunction(()=>!modalOn&&villageHero()==='alchemist');
    assert.deepEqual(await p.evaluate(()=>[curScr,house.who]),['sel',['mage','bard','rogue','monk','sword']]);
    await tap('backTitle');
    await p.waitForFunction(()=>curScr==='village'&&village.hero.src.includes('alchemist')&&village.hero.complete);
    assert.equal(await p.evaluate(()=>village.x===villageStop('home').x),true,'stays at the house');
    assert.equal(await saved(),before);
    await p.evaluate(b=>{
      localStorage.removeItem(HERO_KEY);
      if(b===undefined)localStorage.removeItem('patternDungeonBestStage');else localStorage.patternDungeonBestStage=b;
      enterVillage();
    },best);
    // Residents idle, greet the hero once on approach, and gesture while talking.
    const row=(id,until)=>p.evaluate(([id,until])=>new Promise(done=>{
      const i=residents.findIndex(r=>r[0]===id),draw=drawResident,seen=[],end=UI.t+until;
      drawResident=(...a)=>{
        if(a[1]===i)seen.push(a[2]);
        draw(...a);
        if(UI.t>end){drawResident=draw;done(seen);}
      };
    }),[id,until]);
    await p.evaluate(()=>{village.x=residentX('forge')+90;});
    assert.ok((await row('forge',.3)).every(r=>r===0),'idle at a distance');
    await p.evaluate(()=>{village.x=residentX('forge')+20;});
    const greeting=await row('forge',1.6);
    assert.ok(greeting.includes(2)&&greeting.at(-1)===0,'greets once');
    await tap('npc-forge');
    await p.waitForFunction(()=>modalOn);
    assert.ok((await row('forge',1.3)).every(r=>r===2),'gestures while talking');
    if(process.env.TALK_PREVIEW)await p.screenshot({path:process.env.TALK_PREVIEW});
    await p.evaluate(()=>closeModal());
    // Holding walks freely, not from stop to stop; a quick tap takes one step.
    let from=await x();
    await hold(1,500);await still();
    let to=await x();
    assert.ok(to-from>80&&to-from<260,'held button walked '+(to-from));
    assert.ok(await p.evaluate(()=>villageStops.every(s=>s.x!==village.x)));
    await hold(-1,30);await still();
    assert.ok(Math.abs(to-await x()-36)<14,'tap steps once');
    from=await x();
    await p.keyboard.down('KeyA');await p.waitForTimeout(400);await p.keyboard.up('KeyA');await still();
    assert.ok(from-await x()>60);
    assert.equal(await p.evaluate(()=>village.face),-1);
    // The left end stops the hero and the camera; the camera also stops before the portal.
    await p.evaluate(()=>{village.x=VILLAGE_EDGE+500;});
    await p.keyboard.down('ArrowLeft');
    await p.waitForFunction(()=>village.x===VILLAGE_EDGE,null,{timeout:15000});
    await p.keyboard.up('ArrowLeft');
    assert.ok(await p.evaluate(()=>village.cam>100));
    await p.evaluate(()=>{village.x=portalX()-4;});
    await p.waitForFunction(()=>village.cam>2000);
    assert.ok(await p.evaluate(()=>village.cam<village.width-100));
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
    await p.keyboard.press('Enter');
    await p.waitForFunction(()=>modalOn);
    await p.evaluate(()=>closeModal());
    // The menu in the top right corner.
    for(const [a,done] of [['townSet','settings'],['townBook','book']]){
      await p.waitForFunction(()=>!modalOn&&UI.rect('townMenu'));await tap('townMenu');
      await p.waitForFunction(a=>UI.find('[data-a='+a+']'),a);await p.evaluate(a=>UI.click('[data-a='+a+']'),a);
      assert.ok(await p.evaluate(()=>!UI.find('[data-a=townSet]')&&(modalOn||curScr==='sel')),done);
      await p.evaluate(()=>{if(curScr==='sel')enterVillage();else closeModal();});
    }
    assert.equal(await p.evaluate(()=>new Set(Object.keys(CLS).map(k=>CLS[k].nick).filter(Boolean)).size),6);
    assert.deepEqual(await p.evaluate(()=>['townExit','townLeft','townRight','townAction'].filter(k=>UI.rect(k))),[],'old buttons are gone');
    // Every building's dialog leads back to the street, and a long one keeps the way back in view.
    for(const id of await p.evaluate(()=>villageStops.map(s=>s.id).filter(id=>!['home','portal'].includes(id)))){
      await p.evaluate(id=>openStop(villageStop(id)),id);
      await p.waitForFunction(()=>modalOn&&UIM.lay&&!mbox._dirty);
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      if(await p.evaluate(()=>UIM.maxScroll>0))await tap('modalBack');
      else await p.evaluate(()=>UI.click('[data-a=close]'));
      assert.deepEqual(await p.evaluate(()=>[modalOn,curScr]),[false,'village'],id);
    }
    // One tap on a building walks there and opens it.
    await p.evaluate(()=>{village.x=villageStop('potions').x-200;visitStop(villageStops.indexOf(villageStop('potions')));});
    await p.waitForFunction(()=>modalOn&&UI.count('.hand')===10);
    await p.evaluate(()=>closeModal());
    await tap('townMenu');await p.waitForFunction(()=>UI.find('[data-a=townTitle]'));await p.evaluate(()=>UI.click('[data-a=townTitle]'));
    await p.waitForFunction(()=>curScr==='title');
    assert.equal(await saved(),before);
    // Walking into the portal resumes the saved run.
    await tap('bSet');await p.waitForFunction(()=>UI.find('[data-a=town]'));await p.evaluate(()=>UI.click('[data-a=town]'));
    await p.waitForFunction(()=>curScr==='village'&&village.x<portalX());
    await p.evaluate(()=>{village.x=portalX()-90;});
    await p.keyboard.down('ArrowRight');
    await p.waitForFunction(()=>modalOn&&UI.find('[data-a=dungeonStay]'));
    await p.keyboard.up('ArrowRight');
    // Saying no steps back outside; asking again and saying yes goes in.
    assert.equal(await p.evaluate(()=>curScr),'village');
    await p.evaluate(()=>UI.click('[data-a=dungeonStay]'));
    assert.equal(await p.evaluate(()=>!modalOn&&!S&&village.x===portalX()-90),true);
    await p.evaluate(()=>visitStop(villageStops.length-1));
    await p.waitForFunction(()=>UI.find('[data-a=dungeonGo]'));await p.evaluate(()=>UI.click('[data-a=dungeonGo]'));
    await p.waitForFunction(()=>curScr==='game'&&!!S);
    // Without a save the picked hero starts a new run.
    await p.evaluate(()=>{showTitle();clearSave();sto('patternDungeonBestStage',1);localStorage.setItem(HERO_KEY,'mage');enterVillage();village.x=portalX()-90;visitStop(villageStops.length-1);});
    await p.waitForFunction(()=>UI.find('[data-a=dungeonGo]'));await p.evaluate(()=>UI.click('[data-a=dungeonGo]'));
    await p.waitForFunction(()=>curScr==='game'&&S?.cls==='mage');
    // Every sprite has light maps baked from its current size, and the sun side changes how it is lit.
    // A failure here means: run tools/village_light.cjs.
    await p.evaluate(()=>{window.lit=[...villageStops.map(s=>s.img),...residentArt,...Object.keys(CLS).map(k=>{const i=new Image();i.src=villageHeroSrc(k);return i;})];lit.forEach(i=>lightOf(i));});
    await p.waitForFunction(()=>lit.every(i=>i.complete&&lightOf(i).ready));
    assert.deepEqual(await p.evaluate(()=>lit.filter(i=>{
      const l=lightOf(i),m=l.map;
      return l.person?m.naturalWidth!==i.naturalWidth||m.naturalHeight!==i.naturalHeight*LIGHT_PANELS
        :m.naturalWidth!==Math.ceil(i.naturalWidth/2)*LIGHT_PANELS||m.naturalHeight!==Math.ceil(i.naturalHeight/2);
    }).map(i=>i.src)),[]);
    assert.ok(await p.evaluate(()=>litSprite(lit[0],1)!==lit[0]&&litSprite(lit[0],1)!==litSprite(lit[0],-1)&&litSprite(lit[0],1)===litSprite(lit[0],.99)));
    // Enter and Escape work the town dialogs.
    await p.evaluate(()=>{enterVillage();townMenu();});
    await p.keyboard.press('Escape');
    assert.deepEqual(await p.evaluate(()=>[modalOn,curScr]),[false,'village']);
    await p.evaluate(()=>{clearSave();village.x=portalX();enterPortal();});
    await p.keyboard.press('Escape');
    assert.deepEqual(await p.evaluate(()=>[modalOn,village.x===portalX()-90,village.entering]),[false,true,0]);
    await p.evaluate(()=>{sto(STROKE_KEY,1);village.x=portalX();enterPortal();});
    await p.keyboard.press('Enter');
    await p.waitForFunction(()=>curScr==='game'&&!!S);
    // Deleting a run needs a click, and a seed lasts for one run.
    await p.evaluate(()=>{enterVillage();seedRequest='SAME';confirmNewGame();});
    await p.keyboard.press('Enter');
    assert.deepEqual(await p.evaluate(()=>[modalOn,hasSave()]),[true,true]);
    await p.evaluate(()=>{UI.click('[data-a=newg]');newRun();});
    assert.deepEqual(await p.evaluate(()=>[S.seed,seedRequest]),['SAME','']);
    await p.evaluate(()=>{ACT.yes();newRun();});
    assert.notEqual(await p.evaluate(()=>S.seed),'SAME');
    await p.evaluate(()=>enterVillage());
    // Moving props sit inside their building, on whole dots, and stand still in low stimulation mode.
    assert.deepEqual(await p.evaluate(()=>Object.entries(PROPS).flatMap(([id,list])=>{
      const img=villageStop(id)?.img;
      return list.filter(([kind,[x,y,w=0,h=0]])=>!img||!PROP_DRAW[kind]||x<0||y<0||x+w>img.naturalWidth||y+h>img.naturalHeight||[x,y,w].some(n=>n%2)).map(q=>id+' '+q[0]);
    })),[]);
    assert.deepEqual(await p.evaluate(()=>{
      const img=villageStop('gate').img,lit=litSprite(img,.4),old=set.lowStim,n=[];
      const c=new Proxy({},{get:(t,k)=>k==='drawImage'?()=>{n[n.length-1]++;}:()=>{},set:()=>true});
      for(const calm of [false,true]){set.lowStim=calm;n.push(0);drawHouse(c,'gate',img,lit,0,0,10,10,0);}
      set.lowStim=old;return [n[0]>4,n[1]];
    }),[true,1]);
    assert.deepEqual(errors,[]);
    console.log('Village navigation and save preservation passed');
  }finally{await browser.close();}
})();
