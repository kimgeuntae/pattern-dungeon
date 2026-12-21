/* ---------- Run management: save, village hub, checkpoint ---------- */
const SKEY='patternDungeonActiveRunV32';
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
     latestExit:0,maxExit:0,exitOpen:false,round:0,uses:{},stocks:{},qs:{},flags:{},rr:{},scene:'village',vclose:false,runId:Date.now()+'-'+rand(1e6)};
}
function newGame(cls,saved){
  cls=cls||'sword';
  closeModal();
  floats.length=0;parts.length=0;gparts.length=0;grings.length=0;projs.length=0;ghosts.length=0;rings.length=0;
  Object.assign(F,{hx:0,shake:0,flash:0,meteor:null,hhurt:0,heal:0,hkx:0,slash:null,stopUntil:0});
  Object.assign(C,{n:0,pop:0,rays:0,tier:0,label:'',lt:0,brk:0});
  heroImg=custom[cls]||null;M=null;
  S=mkS(cls);
  if(saved){PERSIST.forEach(k=>{if(saved[k]!==undefined)S[k]=saved[k];});S.dh=S.hp;}
  updateHUD();
  if(!saved){enterVillage();return;}
  if(S.scene==='village')enterVillage();
  else if(S.scene==='safe'){showScreen(null);safeRoom(true);}
  else{
    showScreen(null);S.scene='dungeon';S.ghost=S.hp;
    if(S.post){
      if(S.ch){buildPostQ('chest');renderChest();}
      else if(S.rw){buildPostQ('reward');renderReward();}
      else{buildPostQ(S.post.boss?'chest':'reward');runQ();}
    }else if(S.ev&&S.rooms[S.stage]==='event'){S.q=[advance];renderEvent();}
    else if(S.ch&&S.rooms[S.stage]==='treasure'){S.q=[advance];renderChest();}
    else nextFloor();
  }
}
function saveRun(){
  if(!hasLS||!S)return;
  try{const o={v:1,t:Date.now()};PERSIST.forEach(k=>{o[k]=S[k];});localStorage.setItem(SKEY,JSON.stringify(o));S.saveFail=false;}catch(e){S.saveFail=true;}
}
function hasSave(){if(!hasLS)return false;try{const o=JSON.parse(localStorage.getItem(SKEY));return !!(o&&o.cls&&CLS[o.cls]);}catch(e){return false;}}
function loadRun(){
  let o=null;try{o=JSON.parse(localStorage.getItem(SKEY));}catch(e){}
  if(!o||!CLS[o.cls])return false;
  newGame(o.cls,o);return true;
}
function clearSave(){if(hasLS)try{localStorage.removeItem(SKEY);}catch(e){}}
addEventListener('storage',e=>{
  if(e.key===SKEY&&S&&e.newValue){try{const o=JSON.parse(e.newValue);if(o.runId&&o.runId!==S.runId&&curScr!=='title')openModal('<h2>다른 탭</h2><p>다른 탭에서 런이 진행 중입니다.<br>한 탭에서만 플레이해 주세요.</p>'+B('close','','OK'));}catch(_){}}
});
function enterVillage(){
  closeModal();S.q=[];S.scene='village';M=null;
  if(S.round!==S.latestExit)S.round=S.latestExit;
  S.uses[S.round]=S.uses[S.round]||{};
  ensureStock();
  vSpawn();
  fadeTo(()=>showScreen('vil'));saveRun();
}
function safeRoom(re){
  closeModal();
  if(!re){S.latestExit=S.stage;S.maxExit=Math.max(S.maxExit,S.stage);S.exitOpen=true;}
  S.scene='safe';M=null;saveRun();
  const f=S.latestExit;
  openModal('<h2>안전 방 · '+f+'F</h2><p class="say">비상구가 열려 있습니다.<br>이 층은 클리어되어 안전합니다. 진행 상황은 그대로 유지됩니다.</p>'+B('next','',(f===50?'51층 엔드리스로':(f+1)+'층으로 이동'),'go')+B('town','','마을 돌아가기')+(f>=50?B('finish','','기록 저장 후 종료'):''));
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
ACT.finish=()=>{clearSave();showTitle();};
ACT.v=i=>vact(i);
ACT.pz=i=>pzAct(i);
ACT.rst=()=>{openModal('<h2>런 포기?</h2><p class="say">현재 런이 종료됩니다. 기록(최고 층·콤보)은 유지됩니다.</p>'+B('yes','','포기하기','go')+B('no','','취소'));};
/* 0.2s panel fade between village and dungeon (skipped with low-stim) */
function fadeTo(fn){const f=$('#fade');if(set.lowStim||!f){fn();return;}f.classList.add('on');setTimeout(()=>{fn();f.classList.remove('on');},200);}

