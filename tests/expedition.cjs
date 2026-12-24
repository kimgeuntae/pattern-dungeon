const {chromium}=require('playwright'),assert=require('node:assert/strict');
// The UI is painted on one canvas: press buttons through the UI test API.
const ui=async(p,s)=>{await p.waitForFunction(s=>{try{return !!UI.find(s)}catch(e){return false}},s);await p.evaluate(s=>UI.click(s),s);};
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.argv[2]||require('node:url').pathToFileURL(process.cwd()+'/index.html').href,{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>{UI.click('#bStart');finishStory();startDungeon();});
 await ui(p,'[data-i=close]');await ui(p,'#bMenu');await ui(p,'[data-a=saveHome]');
 await ui(p,'#codex');await ui(p,'[data-a=bookHands]');
 assert.equal(await p.evaluate(()=>UI.count('.hand')),10);
 assert.deepEqual(await p.evaluate(()=>HANDS.filter(h=>{const a=[...h.demo].map(n=>+n-1);return !eq(norm(a),a)||!h.test(shape(a))}).map(h=>h.id)),[]);
 await ui(p,'[data-a=codex]');await ui(p,'[data-a=bookRecipes]');assert.equal(await p.evaluate(()=>UI.count('.recipe')),4);
 await ui(p,'[data-a=codex]');await ui(p,'[data-a=close]');
 await p.evaluate(()=>{sto('patternDungeonBestStage',1);confirmNewGame();});await ui(p,'[data-a=newg]');await p.evaluate(()=>showSelect());await ui(p,'[data-k=bard]');await p.evaluate(()=>startDungeon());await ui(p,'#bMenu');await ui(p,'[data-a=saveHome]');
 const normal=await p.evaluate(()=>localStorage.patternDungeonActiveRunV32);
 await ui(p,'#daily');await ui(p,'[data-a=dailyStart]');
 await p.waitForFunction(()=>S?.mode==='play');
 const first=await p.evaluate(()=>[S.cls,S.pat,S.perks,S.seed]);
 await p.reload({waitUntil:'domcontentloaded'});await p.evaluate(()=>{UI.click('#bStart');});await ui(p,'[data-a=skipCount]');await ui(p,'#bMenu');await ui(p,'[data-a=saveHome]');await ui(p,'#daily');await ui(p,'[data-a=dailyResume]');await ui(p,'[data-a=skipCount]');
 assert.deepEqual(await p.evaluate(()=>[S.cls,S.pat,S.perks,S.seed]),first);
 if(!process.argv[2]){
 await p.evaluate(()=>{set.lowStim=true;set.mute=true;anim=async(d,f)=>f(1);runAttack=async(cur,k,d)=>applyHit(d);const later=window.setTimeout;window.setTimeout=(f,t,...a)=>later(f,Math.min(t,5),...a)});
 for(let i=0;i<130;i++){
 const state=await p.evaluate(async()=>{
 if(S.mode==='over')return S.summary.win?'won':'lost';
 if(S.choice){ACT.stance(0);return 'choice'}
 if(S.rw){ACT.rpick(0);ACT.rok();return 'reward'}
 if(S.mode==='play'){S.seq=S.pat.slice();await resolve('hit');}
 return S.mode;
 });
 if(state==='won'||state==='lost'){assert.equal(state,'won');break}
 await p.waitForTimeout(15);
 }
 console.log(await p.evaluate(()=>[S.summary?.score,S.metrics.hits,S.metrics.guards]));
 assert(await p.evaluate(()=>S.summary?.win&&readBook().daily[S.daily].win));
 await p.evaluate(()=>{ACT.home();ACT.cont();for(const e of EVOLUTIONS){for(const n of e.ids)takePerk(PERKS[n-1]);if(!evolved(e.id))throw Error(e.id);removePerk(e.ids[0]);if(evolved(e.id))throw Error('sale')}});
 }else await ui(p,'#bMenu');
 if(process.argv[2]) assert.deepEqual(await p.evaluate(()=>readSnapshot(MAIN_KEY).pat),JSON.parse(normal).pat);
 assert.deepEqual(errors,[]);console.log('OK',first);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
