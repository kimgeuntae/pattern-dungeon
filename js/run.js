/* ---------- Run management: save, village hub, checkpoint ---------- */
const MAIN_KEY='patternDungeonActiveRunV32',DAILY_KEY='patternDungeonDailyV4';let SKEY=MAIN_KEY;
const PERSIST=['cls','eff','perks','acq','sold','rel','curses','stage','gold','atk','maxHp','hp','runBest','fightBest','kills','maxClear','rooms','lastShop','tmpAtk','tmpGlyph','post','rw','ch','ev','lastGold','lastGrowth','life','cr','streak','trait','medal','carry','carryIn','buys','threat','eliteBlock','doorNext','nextFirst','noHeal','sword','hpGain','k77','spent99','dbl','latestExit','maxExit','uses','stocks','round','qs','flags','rr','lastEv','scene','runId'];
function mkS(cls){
  const K=CLS[cls];
  return{cls,eff:null,perks:[],acq:[],sold:[],rel:{time:0,rate:0,gold:0,turn:0},curses:[],stage:1,rooms:{},lastShop:-99,maxClear:0,tmpAtk:0,tmpGlyph:0,post:null,rw:null,ch:null,runBest:0,fightBest:0,ghost:0,ghostT:0,gold:80,atk:K.atk,maxHp:K.hp,hp:K.hp,dh:K.hp,shield:0,
     combo:0,maxCombo:0,kills:0,cr:0,streak:0,trait:null,succ:0,medal:false,dbl:0,spent99:false,carry:0,carryIn:0,over:0,buys:{atk:0,max:0,pot:0},
     threat:0,eliteBlock:-9,doorNext:false,firstBonus:0,nextFirst:0,noHeal:false,k77:0,revenge:0,hpGain:0,fxHist:[],hist:[],lastT:[],q:[],sword:false,
     mode:'busy',seq:[],pat:null,show:null,fxs:[],res:null,drag:false,ptr:null,lv:0,limit:7,t0:0,lastAdd:0,tapT:0,timePen:0,nextBonus:0,
     rounds:0,frozen:[],curse:[],Es:[],shownL:[],step:0,decoys:[],gold1:-1,auto:0,bad:false,healUsed:false,sealRound:false,sealNow:false,
     blockRound:false,blockWon:false,kind:'normal',first:true,firstHit:true,missB:0,stageMiss:false,guard:0,g23:false,g97:0,ev:null,relaxed:false,pid:-1,
     reveal:false,hide:false,dark:false,rhythmBad:false,lastBeep:false,stolen:0,poisT:0,poisD:0,
     latestExit:0,maxExit:0,exitOpen:false,round:0,uses:{},stocks:{},qs:{},flags:{},rr:{},scene:'village',vclose:false,runId:Date.now()+'-'+visualRand(1e6)};
}
// v1 only stored floor-level state. v2 stores a stable input boundary or a
// write-ahead command; animation callbacks and DOM nodes are never serialized.
const VOLATILE=new Set(['q','ptr','pid','drag','t0','lastAdd','tapT','revealUntil',
  'hudT','ghostT','vclose','saveFail','res','startedAt']);
let observed=null, conflict=false, lastWrite=0, delayTimer=0, suspendedAt=null;
function notice(message){
  const el=$('#notice');el.textContent=message;el.hidden=!message;
}
function readSnapshot(key=SKEY){
  if(!hasLS)return null;
  try{
    const o=JSON.parse(localStorage.getItem(key));
    if(!o||!Object.hasOwn(CLS,o.cls)||!Number.isSafeInteger(o.stage)||o.stage<1||!(o.hp>0))return null;
    if(![1,2].includes(o.v)||!Array.isArray(o.perks)||!o.perks.every(n=>PERKS[n-1]?.id===n))return null;
    return o;
  }catch{return null;}
}
function hasSave(){return !!readSnapshot();}
function loadRun(){
  const o=readSnapshot();
  if(!o)return false;
  newGame(o.cls,o);
  return true;
}
function tabConflict(){
  if(conflict)return;
  conflict=true;
  clearTimeout(delayTimer);
  S=null;M=null;observed=null;
  pzStop();
  openModal('<h2>다른 창에서 진행 중</h2><p>이 창의 저장을 멈췄습니다. 다른 창을 닫고 최신 저장을 불러오세요.</p>'+B('reload','','타이틀로','go'));
}
ACT.reload=()=>location.reload();
addEventListener('storage',e=>{
  if(e.key!==SKEY&&e.key!==null)return;
  if(S&&S.mode!=='over'&&observed!==localStorage.getItem(SKEY))tabConflict();
  else if(!S&&curScr==='title')refreshTitle();
});
function saveRun(force=false){
  if(!S||conflict||S.mode==='over')return;
  if(!hasLS){notice('저장 공간을 사용할 수 없어 이 창에서만 진행됩니다.');return;}
  // A pending command is already saved. Never overwrite it with half an animation.
  if(!force&&S.scene==='dungeon'&&M&&S.mode==='busy')return;
  try{
    if(localStorage.getItem(SKEY)!==observed){tabConflict();return;}
    const now=performance.now(),o={v:2,t:Date.now()};
    for(const k of Object.keys(S))if(!VOLATILE.has(k)&&!['__proto__','constructor','prototype'].includes(k))o[k]=S[k];
    if(S.scene==='village')o.pos=[V.x,V.y,V.face];
    if(S.scene==='dungeon'&&M){
      o.enemy=M;
      o.ms=S.mode==='reveal'?Math.max(0,S.revealUntil-playClock()):Math.max(0,S.limit*1000-(playClock()-S.t0));
      if(!S.command)o.seq=[];
    }
    const encoded=JSON.stringify(o);
    localStorage.setItem(SKEY,encoded);
    observed=encoded;lastWrite=now;
    if(S.saveFail)notice('');
    S.saveFail=false;
  }catch{
    S.saveFail=true;notice('자동 저장 실패 · 브라우저의 저장 공간을 확인하세요.');
  }
}
function clearSave(){
  if(!hasLS||conflict)return;
  try{
    if(S&&observed!==localStorage.getItem(SKEY)){tabConflict();return;}
    localStorage.removeItem(SKEY);observed=null;
  }catch{notice('저장을 삭제할 수 없습니다.');}
}
function playClock(){return suspendedAt??performance.now();}
function pauseClock(){
  if(suspendedAt===null&&S&&M&&['play','reveal'].includes(S.mode)){
    suspendedAt=performance.now();
    cancelStroke();saveRun();
  }
}
function resumeClock(){
  if(suspendedAt===null||document.hidden||modalOn)return;
  const dt=performance.now()-suspendedAt;suspendedAt=null;
  if(!S)return;
  if(S.mode==='play')S.t0+=dt;
  if(S.mode==='reveal')S.revealUntil+=dt;
}
function saveOnExit(){
  if(!S||conflict||S.mode==='over')return;
  pauseClock();saveRun();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)saveOnExit();
  else resumeClock();
});
addEventListener('pagehide',saveOnExit);
addEventListener('pageshow',()=>{if(!document.hidden)resumeClock();});
function autosave(){
  if(!S||modalOn||document.hidden||conflict)return;
  const now=performance.now();
  if(S.scene==='village'&&now-lastWrite>600&&(V.x!==V.savedX||V.y!==V.savedY)){
    saveRun();V.savedX=V.x;V.savedY=V.y;
  }else if(M&&(S.mode==='play'||S.mode==='reveal')&&now-lastWrite>=500)saveRun();
}
function recoveryCountdown(){
  const cur=S,mode=S.mode;
  pauseClock();
  let count=3;
  const tick=()=>{
    if(cur!==S||conflict)return;
    if(document.hidden){delayTimer=setTimeout(tick,250);return;}
    if(count===0){closeModal();return;}
    openModal('<h2>'+S.stage+'층 · 이어하기</h2><p class="countdown">'+count+'</p><p class="sm">'+
      (S.def?'방어 '+(S.def.i+1)+'/'+S.def.n:mode==='reveal'?'기억 시간':'공격')+
      ' · 남은 시간 '+((mode==='reveal'?S.revealUntil-playClock():S.limit*1000-(playClock()-S.t0))/1000).toFixed(1)+'초</p>'+
      B('skipCount','','바로 계속','go'));
    count--;delayTimer=setTimeout(tick,1000);
  };
  tick();
}
ACT.skipCount=()=>{clearTimeout(delayTimer);closeModal();};
function restoreBattle(saved){
  M=saved.enemy;
  M.alpha=1;M.ghost=M.hp;M.ghostT=0;M.dx=M.kx=M.flash=0;
  S.ghost=S.hp;C.n=S.combo;S.drag=false;S.ptr=null;
  const now=performance.now();
  if(S.command){
    S.t0=now-S.command.elapsed;
    return performCommand(S.command);
  }


  if(S.choice)return renderChoice();
  if(S.mode==='reveal')S.revealUntil=now+saved.ms;
  else{S.mode='play';S.t0=now+saved.ms-S.limit*1000;}
  updateHUD();recoveryCountdown();
}
function newGame(cls='sword',saved,config={}){
  closeModal();clearTimeout(delayTimer);suspendedAt=null;
  if(conflict)return;
  observed=hasLS?localStorage.getItem(SKEY):null;
  [floats,parts,gparts,grings,projs,ghosts,rings,slashes,motes].forEach(a=>a.length=0);
  Object.assign(F,{hx:0,shake:0,flash:0,meteor:null,hhurt:0,heal:0,hkx:0,slash:null,stopUntil:0,zoom:0,lines:0});
  Object.assign(C,{n:0,pop:0,rays:0,tier:0,label:'',lt:0,brk:0,glow:0,red:0,vis:0});
  heroImg=custom[cls]||null;M=null;
  heroSkin=readBook().skin;S=mkS(cls);initAdventure(config);
  if(saved){
    const keys=saved.v===1?PERSIST:Object.keys(saved);
    for(const k of keys)if(saved[k]!==undefined&&!['__proto__','prototype','constructor','v','t','ms','enemy'].includes(k)&&!VOLATILE.has(k))S[k]=saved[k];
    S.dh=S.hp;
  }
  if(!saved&&!config.daily){const sg=readMeta().startGold;if(sg)S.gold+=sg;}
  updateHUD();
  if(config.daily){showScreen(null);fit();takePerk(PERKS[config.perk-1]);return nextFloor();}
  if(!saved||S.scene==='village')return enterVillage(saved?.pos);
  showScreen(null);fit();
  if(S.scene==='safe')return safeRoom(true);

  S.scene='dungeon';S.ghost=S.hp;
  if(S.post){
    const phase=S.post.phase||(S.ch?'chest':S.rw?'reward':'done');
    buildPostQ(phase);
    if(S.ch)return renderChest();
    if(S.rw)return renderReward();
    return runQ();
  }
  if(saved.enemy&&saved.enemy.hp>0)return restoreBattle(saved);
  if(S.outcome){S.q=[advance];return evtDone(S.outcome);}
  if(S.cursePick){S.q=[advance];return curseModal();}
  if(S.ev){S.q=[advance];return renderEvent();}
  if(S.ch){S.q=[advance];return renderChest();}
  if(S.rw){S.q=[advance];return renderReward();}
  nextFloor();
}
function enterVillage(pos){
  closeModal();S.q=[];S.scene='village';M=null;
  if(S.round!==S.latestExit)S.round=S.latestExit;
  S.uses[S.round]=S.uses[S.round]||{};
  ensureStock();
  vSpawn();
  if(Array.isArray(pos)&&Number.isFinite(pos[0])&&Number.isFinite(pos[1])&&!solidAt(pos[0],pos[1],PR)){
    V.x=V.cx=pos[0];V.y=V.cy=pos[1];V.face=pos[2]===-1?-1:1;
  }
  fadeTo(()=>{showScreen('vil');vResize();vupdate(0,0);});saveRun();
}
const LETTERS=[
 '폐광에서 리아의 수첩을 찾았다. 마지막 장에는 마을 사람 여섯 명과 이름이 지워진 한 사람이 그려져 있다.',
 '돌문 안쪽에는 일곱 개의 손자국이 있었다. 가장 작은 손자국에 무명의 금화가 꼭 들어맞았다.',
 '리치 킹의 왕관에서 목소리가 흘러나왔다. “동생아, 내 이름을 팔아 마을의 문을 잠가 줘.”',
 '무명이 건넨 금화 뒷면에 두 글자가 떠올랐다. 이안. 마지막 문을 지키던 첫 번째 광부의 이름이었다.',
 '마지막 획을 잇자 문이 열렸다. 잿불골 광장의 일곱 번째 등불이 켜졌다. 무명이 형의 이름을 불렀다. “이안, 이제 집에 가자.”'
];
function safeRoom(re){
  closeModal();
  if(!re){S.latestExit=S.stage;S.maxExit=Math.max(S.maxExit,S.stage);S.exitOpen=true;}
  S.scene='safe';S.mode='busy';S.command=null;M=null;saveRun();
  const f=S.latestExit;
  openModal('<h2>안전 방 · '+f+'F</h2><p class="say">비상구가 열려 있습니다.<br>이 층은 클리어되어 안전합니다. 진행 상황은 그대로 유지됩니다.</p>'+(LETTERS[f/10-1]?'<p class="say">'+LETTERS[f/10-1]+'</p>':'')+B('next','',(f===50?'51층 엔드리스로':(f+1)+'층으로 이동'),'go')+B('town','','마을 돌아가기')+(f>=50?B('finish','','기록 저장 후 종료'):''));
}
function enterDungeon(){
  closeModal();S.scene='dungeon';M=null;
  fadeTo(()=>{showScreen(null);fit();
    if(S.latestExit>0){S.stage=S.latestExit;safeRoom(true);}
    else{S.stage=1;nextFloor();}
  });
}
ACT.next=()=>{advance();};
ACT.town=()=>{enterVillage();};
ACT.close=()=>{closeModal();};
ACT.finish=()=>{finishAdventure(true);clearSave();S.mode='over';reportModal(S.summary);};
ACT.v=i=>vact(i);
ACT.pz=i=>pzAct(i);
ACT.rst=()=>{openModal('<h2>런 포기?</h2><p class="say">현재 런이 종료됩니다. 기록(최고 층·콤보)은 유지됩니다.</p>'+B('yes','','포기하기','go')+B('no','','취소'));};
/* 0.2s panel fade between village and dungeon (skipped with low-stim) */
function fadeTo(fn){const f=$('#fade');if(set.lowStim||!f){fn();return;}f.classList.add('on');setTimeout(()=>{fn();f.classList.remove('on');},200);}
