/* =========================================================
   battle.js — v3.2 combat core
   (combo per battle, capped damage formula, enrage/threat,
    random room flow)
   ========================================================= */
let S=null,M=null,showNum=false;
let curScr='title';const custom={},gparts=[],grings=[],projs=[],ghosts=[];
const F={hx:0,shake:0,flash:0,meteor:null,hhurt:0,heal:0,hkx:0,slash:null,stopUntil:0};
const C={n:0,pop:0,rays:0,tier:0,label:'',lt:0,brk:0};
const rings=[];
const TCOL=[PC.gold,PC.ember,PC.crimson,PC.cream];
const floats=[],parts=[],motes=[],slashes=[];
const hasLS=(()=>{try{localStorage.setItem('_t','1');localStorage.removeItem('_t');return true;}catch(e){return false;}})();
const getBest=()=>hasLS?(+localStorage.getItem('patternDungeonBestComboV32')||0):0;

const set={num:true,mute:false,noShake:false,lowStim:false};
let modalOn=false,mt=0,lastHtml='';
const sto=(k,v)=>{if(hasLS)try{localStorage.setItem(k,String(v));}catch(e){}};
const rdo=k=>hasLS?(+localStorage.getItem(k)||0):0;
const P=n=>S.perks.includes(n),hasT=c=>S.cls===c||S.trait===c;
/* probability helper: perk 090 +5%p, general proc cap 75% */
const pr=q=>Math.min(.75,q+(P(90)?.05:0));
/* ATK cap: base + 4 + 4*floor(best cleared floor/5) */
const atkCap=()=>CLS[S.cls].atk+4+4*Math.floor((S.maxClear||0)/5);
const atkE=()=>Math.min(atkCap(),S.atk+(P(88)?Math.min(5,Math.floor(S.gold/100)):0));
function addAtk(n){const before=S.atk;S.atk=Math.min(atkCap(),S.atk+n);return S.atk-before;}
let X={crit:false};

/* ---------- Random room flow (no path choice) ---------- */
const ROOMW=[['normal',82],['elite',7],['event',4],['treasure',3],['curse',2],['shop',2]];
const isBattleRoom=t=>t==='normal'||t==='elite'||t==='curse'||t==='boss'||t==='tracker';
function roomOf(fl){
  if(S.daily)return S.rooms[fl]=fl===5?'boss':fl===4?'elite':'normal';
  if(S.rooms[fl])return S.rooms[fl];
  let t;
  const prev=S.rooms[fl-1]||'normal';
  if(fl%5===0)t='boss';
  else if(fl<=3||(fl-1)%5===0&&fl>1||(prev!=='normal'&&prev!=='boss'&&prev!=='tracker'))t='normal';
  else{
    const w={};ROOMW.forEach(([k,v])=>w[k]=v);
    if(S.threat>=75&&fl>=6){w.elite+=5;w.normal-=5;}
    if(fl<6||fl-(S.lastShop||-99)<12||!isBattleRoom(prev)){w.normal+=w.shop;w.shop=0;}
    let r=roll()*100;t='normal';
    for(const [k] of ROOMW){if((r-=w[k])<0){t=k;break;}}
  }
  if(t==='normal'&&fl>=6&&S.threat>=100)t='tracker';
  if(t==='shop')S.lastShop=fl;
  S.rooms[fl]=t;return t;
}
const ROOMNAME={normal:'일반 전투방',elite:'정예 전투방',event:'이벤트방',treasure:'보물방',curse:'저주방',shop:'상점방',boss:'보스방',tracker:'추적자'};
function nextFloor(){
  closeModal();
  const t=roomOf(S.stage);
  S.scene='dungeon';
  roomTitle(S.stage,t);
  if(t==='event')return eventModal();
  if(t==='treasure')return treasureModal();
  if(t==='shop'){S.stage++;return nextFloor();}
  startBattle(t);
}
function advance(){S.stage++;nextFloor();}
function runQ(){const f=S.q.shift();if(f)f();}
function startBattle(kind){
  S.kind=kind;S.mode='busy';spawn(kind);playMotion('walk');
  S.combo=0;C.n=0;C.vis=0;C.red=0;C.glow=0;
  S.timePen=0;S.rounds=0;S.fxHist=[];S.missB=0;S.first=true;S.firstHit=true;S.blockRound=false;S.blockWon=false;
  S.k80=0;S.k51=0;S.k61=0;S.stageMiss=false;S.stageHurt=false;S.guard=0;S.bossShield=M.boss?1:0;S.g23=false;S.g97=0;S.poisT=0;S.streak=0;
  S.revenge=0;S.nextBonus=0;S.battleTmp={atk:S.tmpAtk,glyph:S.tmpGlyph};S.tmpAtk=0;S.tmpGlyph=0;
  S.fightBest=0;if(P(71))S.shield+=20;
  if(evolved('ward'))S.shield+=15;
  if(S.nextFirst){S.firstBonus=S.nextFirst;S.nextFirst=0;}
  if(S.carryIn){S.carryNow=Math.min(S.carryIn,Math.round(M.maxHp*.05));S.carryIn=0;}
  S.ghost=S.hp;
  saveRun();
  nextPattern();
}
function spawn(kind){
  const st=S.stage,boss=kind==='boss';
  const trk=kind==='tracker';
  const elite=!boss&&(kind==='elite'||kind==='curse'||trk);
  let m;
  if(boss){
    const k=Math.floor(st/5),B=BOSS[(k-1)%10];
    const hp=Math.round(320*(1+.55*(k-1)+.06*(k-1)*(k-1)));
    m={name:B.name,kr:B.kr,boss:true,sid:B.spr,s:4,pal:B.pal,hp,atk:Math.round(18*(1+.055*(k-1))),turn:4,B,k,always:(B.always||[]).slice(),pool:(B.pool||[]).slice(),needCross:!!B.needCross,gim:B.gim||''};
    if(B.combo){const c=shuffle(FXKEYS.filter(f=>FXMIN[f]<=st));m.always=[c[0]];m.pool=c.slice(1).filter(f=>okWith([c[0]],f)).slice(0,1);}
  }else{
    const pool=MONS.filter(x=>x.min<=st);
    let T;
    if(st<=3)T=MONS[st-1];else{const c=pool.filter(x=>!S.lastT.includes(x.id)),a=c.length?c:pool;T=a[rand(a.length)];}
    S.lastT=[T.id].concat(S.lastT).slice(0,2);
    const s1=st-1,f=1+.065*s1+.0007*s1*s1;
    m={name:T.name,kr:T.kr,boss:false,sid:T.spr,s:3,hp:Math.round(T.hp*f),atk:Math.round(T.atk*(1+.016*s1)),turn:T.turn,always:(T.always||[]).slice(),pool:[],gim:T.gim||''};
    if(m.gim==='SLOW'&&st===1)m.gim='';
    if(elite){
      m.hp=Math.round(m.hp*1.3*(trk?1.1:1));m.atk=Math.round(m.atk*1.1);m.name=(trk?'TRACKER ':'ELITE ')+m.name;
      const ex=FXKEYS.filter(k=>FXMIN[k]<=Math.max(6,st)&&!m.always.includes(k)&&okWith(m.always,k));
      if(ex.length)m.pool.push(ex[rand(ex.length)]);
    }
    if(kind==='curse'||S.doorNext){const c=FXKEYS.filter(k=>FXMIN[k]<=Math.max(8,st)&&!m.always.includes(k)&&okWith(m.always,k));if(c.length&&!m.pool.length)m.pool.push(c[rand(c.length)]);}
    if(P(93)||S.rel.turn>0)m.turn=Math.min(5,m.turn+1);
  }
  const rows=SPR[m.sid],pd=!m.boss&&typeof pixDims==='function'?pixDims(m.sid):null;
  M=Object.assign(m,{maxHp:m.hp,dh:m.hp,ghost:m.hp,ghostT:0,maxTurn:m.turn,w:pd?pd.w:rows[0].length*m.s,h:pd?pd.h:rows.length*m.s,alpha:1,dx:0,kx:0,flash:0,burn:0,poison:0,brk:0,frozen:0,weak:0,
    elite,trk,kind,actions:0,phase:1,shield:false,intent:'ATTACK',charging:false,needBlock:false,chgN:0,stops:0,vuln:false,delay:0,pdel:0,lastInt:'',enr3:false,sh:0,fxNext:null,rageOn:false,door:!!S.doorNext});
  prepareFoe();
  S.doorNext=false;
  if(M.gim==='SHIELD'||M.needCross)M.shield=true;
  chooseIntent();
}
function chooseIntent(){
  const r=roll(),prev=M.lastInt;let it;
  if(M.charging)it='CHARGING';
  else if(M.boss)it=r<.55?'ATTACK':r<.88?'HEAVY':'CURSE';
  else it=r<.55?'ATTACK':r<.8?'HEAVY':r<.88?'DEFEND':r<.94?'HEAL':(S.stage>=6?'CURSE':'ATTACK');
  if((it==='DEFEND'||it==='HEAL')&&(prev==='DEFEND'||prev==='HEAL'))it='ATTACK';
  if(it==='HEAL'&&M.hp>=M.maxHp)it='ATTACK';
  M.intent=it;M.lastInt=it;
}
/* ENRAGE (elite/boss): 1~9 base, 10~13 +10%, 14~17 +20%, 18+ +30% & TURN-1 */
const enrLvl=()=>{if(!(M.elite||M.boss))return 0;const n=M.actions;return n>=18?3:n>=14?2:n>=10?1:0;};
function curAtk(){
  let m=1+[0,.1,.2,.3][enrLvl()];
  if(S.stage>=6&&S.threat>=25)m+=.08;
  if(M.phase>=3)m+=.12;
  return Math.max(1,Math.round(M.atk*m));
}
function intentDmg(it){
  const a=curAtk(),ex=(M.gim==='EXEC'&&M.actions>=12)?1.25:1;
  if(it==='ATTACK'||it==='BASIC')return a;
  if(it==='HEAVY')return Math.round(a*(M.boss?1.5:1.25)*ex);
  if(it==='CHARGING'||it==='EXECUTION')return Math.round(a*1.6*ex);
  return 0;
}
function addThreat(n){if(S.stage>=6)S.threat=Math.max(0,Math.min(100,S.threat+n));}
function delayTurn(){
  if(M.boss){if(M.pdel>=1)return false;M.pdel++;}else{if(M.delay>=1)return false;M.delay++;}
  M.turn=Math.min(M.turn+1,5);fl('TURN +1',MX,GROUND-M.h-14,{size:7,col:PC.ice,life:1});return true;
}
/* ---------- Round generation ---------- */
function pickLv(){
  const st=S.stage;let b=0;LMIN.forEach((m,i)=>{if(st>=m)b=i;});
  const th=P(92)?[10,15,22]:[6,10,15],c=S.combo;
  const p=c>=th[2]?.25:c>=th[1]?.15:c>=th[0]?.08:0;
  return Math.min(6,b+(roll()<p?1:0));
}
function chooseFx(){
  const st=S.stage;let l=[];
  M.always.forEach(f=>{if(okWith(l,f))l.push(f);});
  if(M.gim==='REVRND'&&S.rounds%3===0&&okWith(l,'REVERSE'))l.push('REVERSE');
  if(M.pool.length&&(S.blockRound||roll()<(M.boss?.55:.4))){const c=shuffle(M.pool.slice()).find(k=>!l.includes(k)&&okWith(l,k));if(c)l.push(c);}
  if(M.fxNext){if(!l.includes(M.fxNext)&&okWith(l,M.fxNext))l.push(M.fxNext);M.fxNext=null;}
  if(st>=8&&!l.length&&!S.blockRound){
    let p=st<=12?.12:st<=20?.25:st<=30?.45:.8;
    if(S.threat>=50)p+=.10;
    if(S.curses.includes('eye')&&st>=10)p+=.25;
    if(roll()<p){
      const want=st>30&&roll()<.2?2:1,rec=S.fxHist;
      while(l.length<want){
        const c=shuffle(FXKEYS.filter(k=>FXMIN[k]<=st&&!l.includes(k)&&okWith(l,k)&&!(rec.length>=2&&rec[0].includes(k)&&rec[1].includes(k))));
        if(!c.length)break;
        if(S.curses.includes('eye')&&c.includes('MEMORY')&&roll()<.5&&okWith(l,'MEMORY')){l.push('MEMORY');continue;}
        l.push(c[0]);
      }
    }
  }
  l=l.slice(0,2);
  if(st>=21&&l.includes('FROZEN')&&l.includes('CURSE'))l.pop();
  S.fxHist.unshift(l.slice());S.fxHist.length=Math.min(S.fxHist.length,2);
  return l;
}
function newRound(){
  let fxs=chooseFx();
  let lv=pickLv();
  if(M.shield&&(M.needCross||(M.boss&&M.B.short)))lv=Math.max(lv,3);
  S.relaxed=false;
  S.frozen=[];S.curse=[];
  if(fxs.includes('FROZEN'))S.frozen=[rand(9)];
  if(fxs.includes('CURSE')){let d;do d=rand(9);while(S.frozen.includes(d));S.curse=[d];}
  let forbid=S.frozen.concat(S.curse);
  const need=fxs.includes('DOUBLE')?2:1,Es=[];
  for(let n=0;n<need;n++){
    let E=null,l=lv;
    for(let tr=0;tr<14&&!E;tr++){
      E=genPath(l,forbid);
      if(E&&S.hist.length>=2&&keyOf(E)===S.hist[0]&&keyOf(E)===S.hist[1])E=null;
      if(!E){if(forbid.length){forbid=[];S.frozen=[];S.curse=[];fxs=fxs.filter(k=>k!=='FROZEN'&&k!=='CURSE');S.relaxed=true;}else if(l>0)l--;}
    }
    if(!E)E=[0,1,2];
    Es.push(E);if(n===0)lv=Math.min(lv,l);
  }
  S.lv=lv;S.fxs=fxs;S.Es=Es;
  S.shownL=Es.map(e=>inv(e,fxs));
  S.step=0;S.pat=Es[0];S.show=S.shownL[0];
  S.hist.unshift(keyOf(Es[0]));S.hist.length=Math.min(S.hist.length,2);
  S.decoys=[];
  if(fxs.includes('DECOY')){for(let i=0;i<2;i++){const d=genPath(0,[]);if(d&&keyOf(d)!==keyOf(S.show))S.decoys.push(d);}}
  S.gold1=(P(23)&&!S.g23)?S.pat[rand(S.pat.length)]:-1;
}
/* T = clamp(5.0 - 0.12*combo + bonus - penalty, 4.0, 10.0) */
function limitT(){
  let t=5+(P(55)?.7:0)+.5*S.rel.time-(P(44)?.3:0)-(S.curses.includes('glass')?1:0)-Math.min(1,(P(67)?.04:.06)*S.combo)+.3*Math.max(0,(S.pat?S.pat.length:4)-4)+S.nextBonus-S.timePen;
  if(S.first&&P(64))t+=1.5;
  S.nextBonus=0;S.timePen=0;S.first=false;
  return Math.min(10,Math.max(P(56)?4.5:4,t));
}
function nextPattern(){
  S.command=null;
  S.mode='busy';
  S.rounds++;
  S.blockRound=!!M.needBlock;M.needBlock=false;
  if(M.gim==='AMBUSH'&&M.turn===1)S.timePen+=.5;
  newRound();
  S.seq=[];S.res=null;S.drag=false;S.ptr=null;S.auto=0;S.bad=false;S.rhythmBad=false;S.hide=false;S.dark=false;S.lastBeep=false;S.tapT=0;
  S.limit=limitT()*(S.fxs.includes('DOUBLE')?2:1);
  S.stance='base';
  if(advanceChoice()&&prepareChoice())return;
  startClock();
}
function startClock(){
  if(S.rounds===1&&foeMotion?.action==='walk')foeAction('walk');
  const rv=S.fxs.includes('MEMORY')?1.5:S.fxs.includes('DARKNESS')?1:0;
  if(rv){S.mode='reveal';S.revealUntil=performance.now()+rv*1000;}
  else{S.mode='play';S.t0=performance.now();}
  if(M.turn===1||S.blockRound)sfx.warn();saveRun();
  updateHUD();
}
const thName=()=>{const t=S.threat;return t>=100?'ABYSS':t>=75?'NIGHTMARE':t>=50?'CURSED':t>=25?'DANGER':'SAFE';};
/* floors left until the next boss room (boss every 5F); 0 = this floor is the boss */
const bossLeft=()=>(5-S.stage%5)%5;
function updateHUD(){
  /* the HUD itself is painted from S by ui/screens.js (drawHUD) */
  let st=(S.stage>=6?'위협 '+S.threat+' '+thName():'');
  if(M&&(M.elite||M.boss)){const e=enrLvl();st+=(st?' · ':'')+'광폭 '+(e?'+'+[0,10,20,30][e]+'%':'-')+(e<3?' ('+([10,14,18][e]-M.actions)+')':'');}
  if(S.fxs&&S.fxs.length)st+=(st?' · ':'')+S.fxs.join('+');
  if(S.battleTmp&&(S.battleTmp.atk||S.battleTmp.glyph))st+=(st?' · ':'')+'임시버프';
  if(S.def)st='방어 패턴 '+(S.def.i+1)+'/'+S.def.n+' · 성공하면 공격 무효';
  UIREG.stat.textContent=st||ROOMNAME[S.kind]||'';
}

/* ---------- Effects helpers ---------- */
function fl(text,x,y,o={}){floats.push({t:String(text),x,y,y0:y,vx:o.vx||0,vy:o.vy||0,g:o.g||0,life:o.life||1.1,size:o.size||8,col:o.col||PC.cream,al:o.al,bounce:o.bounce?1:0,sc:o.pop?1.8:1});}
function burst(x,y,n,col){for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*4,vy:-Math.random()*3-.5,l:.7+Math.random()*.4,c:col});}
function dmgNum(d,crit,big){
  fl(d+(crit?'!':''),MX-39+(Math.random()-.5)*10,GROUND-M.h/2,{size:crit?16:(big?13:9),col:crit?PC.ember:(big?PC.gold:PC.cream),vy:-3.4,g:.24,life:1.1,bounce:1,pop:crit||big});
}

/* ---------- Input ---------- */
function gpos(e){const r=gc.getBoundingClientRect();return{x:(e.clientX-r.left)*GS/r.width,y:(e.clientY-r.top)*GS/r.height};}
// Room for the combo above and two status lines below. A knight move
// passes at least 84 units from any third dot, outside the touch radius.
const DOT_HIT=69;
const DP=i=>({x:94+(i%3)*206,y:116+Math.floor(i/3)*184});
function sparkAt(i,col){const d=DP(i);for(let k=0;k<10;k++){const a=Math.random()*6.283,sp=2+Math.random()*4;gparts.push({x:d.x,y:d.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1,l:.35+Math.random()*.3,c:k%3?(col||PC.gold):PC.cream});}grings.push({x:d.x,y:d.y,r:20,vr:4,life:.25,col:col||PC.gold});}
function pushDot(i){S.seq.push(i);S.lastAdd=performance.now();sfx.dot(S.seq.length-1);sparkAt(i);}
function addDot(i){
  const now=performance.now(),last=S.seq[S.seq.length-1];
  if(S.fxs.includes('RHYTHM')&&S.tapT&&Math.abs((now-S.tapT)/1000-.8)>.35)S.rhythmBad=true;
  S.tapT=now;
  if(last!==undefined){
    const m=midOf(last,i);
    if(m>=0&&!S.seq.includes(m)){
      if(S.frozen.includes(m)||S.curse.includes(m))S.bad=true;
      pushDot(m);S.auto++;
    }
  }
  pushDot(i);
  if(S.curse.includes(i))S.bad=true;
}
function hitTest(){
  const p=S.ptr;if(!p)return;
  const c=[];
  for(let i=0;i<9;i++){
    if(S.seq.includes(i)||S.frozen.includes(i))continue;
    const d=DP(i),dist=Math.hypot(d.x-p.x,d.y-p.y);
    if(dist<DOT_HIT)c.push([dist,i]);
  }
  c.sort((a,b)=>a[0]-b[0]);
  for(const q of c){
    addDot(q[1]);
    if(S.curse.includes(q[1])){S.drag=false;S.ptr=null;resolve('miss');return;}
  }
}
gc.addEventListener('pointerdown',e=>{
  ensureAudio();
  if(!S||modalOn||S.mode!=='play'||S.drag)return;
  e.preventDefault();
  try{gc.setPointerCapture(e.pointerId);}catch(_){}
  S.pid=e.pointerId;S.drag=true;S.seq=[];S.auto=0;S.bad=false;S.res=null;S.tapT=0;S.rhythmBad=false;S.ptr=gpos(e);hitTest();
});
gc.addEventListener('pointermove',e=>{
  if(!S?.drag||e.pointerId!==S.pid)return;
  e.preventDefault();
  const samples=e.getCoalescedEvents?.();
  for(const sample of samples?.length?samples:[e]){
    S.ptr=gpos(sample);hitTest();
    if(!S.drag)break;
  }
});
function endDrag(e){
  if(!S?.drag||e.pointerId!==S.pid)return;
  // A fast flick can end on the last dot without a final move event.
  S.ptr=gpos(e);hitTest();
  if(!S.drag)return;
  S.drag=false;S.ptr=null;finish();
}
gc.addEventListener('pointerup',endDrag);
for(const type of ['pointercancel','lostpointercapture']){
  gc.addEventListener(type,e=>{if(S?.pid===e.pointerId)cancelStroke();});
}
function finish(){
  if(S.mode!=='play')return;
  const q=S.seq;
  if(q.length<2){S.seq=[];return;}
  if(S.bad||!eq(q,S.pat))return resolve('miss');
  if(S.Es.length>1&&S.step<S.Es.length-1){
    S.step++;S.pat=S.Es[S.step];S.show=S.shownL[S.step];S.stepSh=(S.stepSh||[]).concat([shape(q)]);S.seq=[];S.res=null;S.auto=0;S.rhythmBad=false;
    saveRun();sfx.ok();fl('1/2 OK',120,60,{size:9,col:PC.leaf,life:1});
    return;
  }
  resolve('hit');
}
function cancelStroke(){
  if(!S||!S.drag)return;
  S.drag=false;S.ptr=null;S.seq=[];S.auto=0;S.bad=false;
}
function resolve(kind){
  if(!S||S.mode!=='play'||modalOn)return;
  S.command={kind,elapsed:performance.now()-S.t0,life:rdo('patternDungeonLifetimeSuccess')};
  saveRun(true);
  if(S)return performCommand(S.command);
}
function performCommand(command){
  const {kind}=command;
  recordAttempt(command);
  if(kind==='timeout'){S.mode='busy';S.res='bad';return miss(S,'TIME UP!');}
  const cur=S;S.mode='busy';
  if(S.def){S.res=kind==='miss'?'bad':'ok';return defStep(cur,kind!=='miss',S.bad?'FORBIDDEN!':'MISS!');}
  if(kind==='miss'){S.res='bad';return miss(cur,S.bad?'FORBIDDEN!':'MISS!');}
  S.res='ok';
  return success(cur,'hit');
}

function comboFx(n){
  C.n=n;C.pop=1;C.rays=1;C.brk=0;C.vis=2.2;C.glow=1;C.red=0;
  F.zoom=1;F.lines=1;F.flash=Math.max(F.flash,.12+.04*Math.min(3,Math.floor(n/3)));
  const lp=S.seq&&S.seq.length?DP(S.seq[S.seq.length-1]):{x:300,y:330},tc=TCOL[n>=10?3:n>=6?2:n>=3?1:0];
  grings.push({x:lp.x,y:lp.y,r:22,vr:10+Math.min(8,n),life:.32,col:tc});grings.push({x:lp.x,y:lp.y,r:10,vr:16,life:.22,col:PC.cream});
  for(let i=0;i<14;i++){const a=i/14*6.283,sp=7+Math.random()*5;gparts.push({x:lp.x,y:lp.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:.45,c:i%2?tc:PC.cream});}
  slashes.push({t:0,a:-.6+Math.random()*.3,col:tc});if(n>=3)slashes.push({t:-.08,a:.7+Math.random()*.3,col:PC.cream});C.tier=n>=10?3:n>=6?2:n>=3?1:0;
  const col=TCOL[C.tier],names={3:'NICE!',5:'GREAT!',8:'FIERCE!',10:'AMAZING!'};
  C.label=names[n]||'';C.lt=C.label?1:0;
  grings.push({r:14,vr:4+C.tier,life:.5,col});
  if(C.tier>0||n%5===0)grings.push({r:6,vr:7,life:.4,col:PC.cream});
  const cnt=Math.min(40,8+n*3);
  for(let i=0;i<cnt;i++){const a=Math.random()*6.283,sp=3+Math.random()*(5+C.tier*2);gparts.push({x:300,y:52,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-1.5,l:.6+Math.random()*.5,c:i%3?col:PC.cream});}
  if(n%5===0){F.flash=.35;F.shake=Math.max(F.shake,8);}
}
function comboBreak(){
  C.red=1;C.glow=0;C.vis=0;C.rays=0;C.lt=0;
  for(let i=0;i<20;i++)gparts.push({x:300+(Math.random()-.5)*120,y:52,vx:(Math.random()-.5)*8,vy:Math.random()*4-1,l:.8,c:PC.oakL});
  C.n=0;C.pop=0;C.brk=1;
}
async function miss(cur,msg){
  if(S.def)return defStep(cur,false,msg);
  S.stageMiss=true;S.stepSh=null;
  if(S.stage>=6&&S.missB<3){S.missB++;addThreat(2);}
  if(M.gim==='STEAL'){const g=Math.min(10,S.gold);if(g){S.gold-=g;fl('-'+g+'G',MX,GROUND-M.h-8,{size:8,col:PC.gold,life:1});}}
  S.cr=Math.max(0,S.cr-1);S.streak=0;
  let keep=0;
  if(P(51)&&!S.k51){S.k51=1;keep=1;fl('COMBO SHIELD!',120,52,{size:8,col:PC.ice,life:1});}
  else if(P(61)&&M.boss&&!S.k61){S.k61=1;S.combo=Math.floor(S.combo/2);C.n=S.combo;keep=1;fl('EMBER!',120,52,{size:8,col:PC.ember,life:1});}
  if(!keep){if(S.combo>0)comboBreak();S.combo=0;}
  updateHUD();
  sfx.miss();F.shake=6;
  fl(msg,120,60,{size:12,col:PC.crimson,life:1,pop:1});
  await sleep(500);if(S!==cur)return;
  return after(cur,true);
}

/* Attack visual spec. W (effect) only changes total multiplier; rogue multi-hit total is x1.00 */
function buildSpec(kind,cls){
  const c=cls||S.cls,len=S.seq.length;
  let sp={monk:{k:'wave',n:2,size:.9,mult:1,cross:true},alchemist:{k:'fire',n:2,size:.8,mult:1,boom:true},sword:{k:'wave',n:1,size:1,mult:1},mage:{k:'fire',n:1,size:1+Math.min(.8,S.combo*.06),mult:1},bard:{k:'note',n:Math.min(5,len),size:1,mult:1},rogue:{k:'dash',n:3+(S.combo>=5?1:0)+(S.combo>=10?1:0),size:1,mult:1}}[c];
  const e=cls?null:effOf();
  if(e){const q=e.s;sp=Object.assign({},sp,q);if(q.nmul)sp.n*=q.nmul;if(q.extra)sp.n+=q.extra;if(q.combo)sp.n=Math.min(10,sp.n+S.combo);}
  sp.mult=1;
  sp.n=Math.max(1,Math.min(sp.n,12));
  return sp;
}
const Wmult=()=>{const e=effOf();if(!e)return 1;return Math.min(1.18,e.s.mult+(P(39)?.03:0));};
function fire(defs){return Promise.all(defs.map(d=>new Promise(res=>{d.res=res;projs.push(d);})));}
function applyHit(part,o){
  o=o||{};
  if(part<=0)return;
  let d=Math.round(part);
  const crit=!o.ex&&X.crit;
  if(M.sh>0){const a=Math.min(M.sh,d);M.sh-=a;d-=a;if(d<=0){fl('BLOCKED',MX,GROUND-M.h-4,{size:7,col:PC.ice,life:.8});return;}}
  if(d>M.hp)S.over+=d-M.hp;
  if(P(74)&&!o.ex&&S.vamp<10){const h=Math.min(10-S.vamp,Math.round(d*.05));if(h>0){S.vamp+=h;heal(h);}}
  M.hp=Math.max(0,M.hp-d);foeAction('hurt');M.flash=.12;M.kx=o.big?14:6;M.ghostT=performance.now()+300;
  F.shake=Math.max(F.shake,(o.big?9:4)+Math.min(5,S.combo*.5));
  const cx=MX,cy=GROUND-M.h/2+(Math.random()-.5)*M.h*.5;
  burst(cx,cy,o.big?Math.min(30,10+S.combo*2):6,o.col||PC.gold);
  if(o.big)burst(cx,cy,8,PC.cream);
  rings.push({x:cx,y:cy,r:3,vr:o.big?2.8:1.8,life:o.big?.35:.22,col:o.rc||PC.cream});
  dmgNum(d,crit,o.big);
  sfx[o.snd||'hit'](S.combo);
  if(o.stop)F.stopUntil=performance.now()+o.stop;
}

async function runAttack(cur,kind,D,spec){
  playMotion('attack');
  const s=spec||buildSpec(kind),n=s.n,tot=D,ok=()=>S===cur;
  const mw=MX-M.w/2,cy=GROUND-M.h/2,hx0=HX+heroW(),lunge=mw-(hx0+4);
  const wt=i=>s.lethal&&i===n-1?3:1,wS=Array.from({length:n},(_,i)=>wt(i)).reduce((a,b)=>a+b,0),part=i=>Math.round(tot*(i+wt(i))/wS)-Math.round(tot*i/wS);
  const big=i=>i===n-1||s.size>1.5;
  /* combo hit-stop: 70 + 6*combo ms (max 130) */
  const hs=Math.min(130,70+6*S.combo);
  if(s.k==='wave'){
    await anim(90,t=>{F.hx=16*t;});if(!ok())return;
    sfx.swing();
    const defs=[];
    for(let i=0;i<n;i++){
      const sp=n>1?(i-(n-1)/2):0,y0=GROUND-26+(s.cross?(i?22:-22):0);
      defs.push({k:'wave',x:hx0+16,y:y0,tx:mw+10,ty:s.cross?cy:cy+sp*16,sp:4.6,size:s.size,delay:i*.09,
        cb:()=>{F.slash={t:0,n:s.cross?2:1};applyHit(part(i),{big:big(i),stop:big(i)?hs:0,col:PC.ice});}});
    }
    await fire(defs);if(!ok())return;
    await anim(150,t=>{F.hx=16*(1-t);});F.hx=0;return;
  }
  if(s.k==='fire'){
    sfx.fire();rings.push({x:HX+30,y:GROUND-28,r:3,vr:1.5,life:.4,col:PC.ember});burst(HX+30,GROUND-28,8,PC.ember);
    await sleep(220);if(!ok())return;
    const defs=[];
    for(let i=0;i<n;i++){
      const sp=n>1?(i-(n-1)/2):0,rain=!!s.rain,g=s.size>2;
      defs.push({k:'fire',x:rain?mw+Math.random()*50-10:hx0+4,y:rain?-12:GROUND-30+sp*8,tx:mw+16+(rain?Math.random()*20-10:0),ty:cy+(rain?0:sp*14),sp:rain?5.5:(g?2.6:4),size:s.size,delay:i*(rain?.12:.1),
        cb:()=>{applyHit(part(i),{big:g||i===n-1,stop:(g||i===n-1)?hs:0,col:PC.ember,rc:PC.ember});if(g||s.boom){rings.push({x:MX,y:cy,r:6,vr:4,life:.4,col:PC.ember});F.flash=.3;}}});
    }
    await fire(defs);return;
  }
  if(s.k==='note'){
    const cols=[PC.gold,PC.leaf,PC.ice,PC.violet],defs=[],bg=s.size>2;
    for(let i=0;i<n;i++)defs.push({k:'note',x:hx0+4,y:GROUND-30,tx:mw+14,ty:cy+(Math.random()-.5)*M.h*.7,sp:bg?3:3.6+Math.random(),size:s.size,big:bg,col:cols[i%4],ph:Math.random()*6,delay:i*.07,
      cb:()=>{applyHit(part(i),{big:bg||i===n-1,stop:(bg||i===n-1)?hs:0,col:cols[i%4],snd:'note'});if(s.delay&&i===n-1)delayTurn();}});
    sfx.note();await fire(defs);return;
  }
  if(s.k==='dash'){
    const gh=()=>{ghosts.push({x:HX+F.hx,y:0,a:.5,col:PC.violet});};
    await anim(70,t=>{F.hx=lunge*t;gh();});if(!ok())return;
    for(let i=0;i<n;i++){
      F.slash={t:0,n:1+(i%2)};
      if(s.clone)[[-14,-6],[-26,6]].forEach(([dx,dy])=>ghosts.push({x:HX+F.hx+dx+10,y:dy,a:.7,col:PC.ice}));
      applyHit(part(i),{big:i===n-1,stop:i===n-1?hs:0,snd:'stab',col:PC.cream});
      const f0=F.hx,a=i%2?lunge:lunge-12;
      await anim(55,t=>{F.hx=f0+(a-f0)*t;gh();});if(!ok())return;
    }
    const f1=F.hx;
    await anim(150,t=>{F.hx=f1*(1-t);gh();});F.hx=0;return;
  }
}
function heal(n,force){
  if(S.noHeal&&!force)return 0;
  const v=Math.max(0,Math.round(n*(P(81)?1.3:1)*(S.curses.includes('heart')?.5:1)));
  const real=Math.min(v,S.maxHp-S.hp);
  if(real<=0)return 0;
  S.hp+=real;F.heal=1;
  if(curScr==='game')fl('+'+real,HX+18,GROUND-48,{size:8,col:PC.leaf,vy:-.6,life:.9});
  return real;
}
function showBanner(t,ms,cls){const b=$('#banner');b.innerHTML=t;b.className='on'+(cls?' '+cls:'');clearTimeout(showBanner.t);showBanner.t=setTimeout(()=>b.classList.remove('on'),ms||2600);}
function roomTitle(fl,t){showBanner('<span class="rfl">FLOOR '+fl+'</span><br><span class="rnm">'+(ROOMNAME[t]||'')+'</span>',1800,'room');}
const PER=[0,1,2,5,8,7,6,3];
function shape(q){
  const r={len:q.length,kn:0,cr:0,diag:0,turns:0,line3:0,row:0,col:0,corner:0,has5:q.includes(4),start:q[0],end:q[q.length-1],tri:0,sq:0};
  const dg=(a,b)=>{const u=pt(a),v=pt(b);return Math.abs(u[0]-v[0])===1&&Math.abs(u[1]-v[1])===1;};
  for(let i=1;i<q.length;i++){if(isKnight(q[i-1],q[i]))r.kn++;if(dg(q[i-1],q[i]))r.diag++;}
  for(let i=0;i<q.length-1;i++)for(let j=i+2;j<q.length-1;j++)if(segX(pt(q[i]),pt(q[i+1]),pt(q[j]),pt(q[j+1])))r.cr++;
  const dot=(u,v)=>u[0]*v[0]+u[1]*v[1],sub=(u,v)=>[u[0]-v[0],u[1]-v[1]];
  for(let i=0;i<q.length-2;i++){
    const a=pt(q[i]),b=pt(q[i+1]),c=pt(q[i+2]),d1=[b[0]-a[0],b[1]-a[1]],d2=[c[0]-b[0],c[1]-b[1]];
    const straight=d1[0]===d2[0]&&d1[1]===d2[1]&&Math.abs(d1[0])<=1&&Math.abs(d1[1])<=1;
    if(straight){r.line3++;if(d1[1]===0)r.row++;if(d1[0]===0)r.col++;}else r.turns++;
    if(d1[0]*d2[1]-d1[1]*d2[0]!==0&&(dot(sub(a,b),sub(c,b))===0||dot(sub(b,a),sub(c,a))===0||dot(sub(a,c),sub(b,c))===0))r.tri++;
  }
  for(let i=0;i+7<=q.length;i++){const w=q.slice(i,i+7);for(let s=0;s<8;s++){const f=[],g=[];for(let k=0;k<7;k++){f.push(PER[(s+k)%8]);g.push(PER[(s-k+16)%8]);}if(eq(w,f)||eq(w,g)){r.sq++;break;}}}
  q.forEach(i=>{if([0,2,6,8].includes(i))r.corner++;});
  r.rows=new Set(q.map(i=>Math.floor(i/3))).size;r.cols=new Set(q.map(i=>i%3)).size;
  return r;
}
function mergeSh(a,b){const r=Object.assign({},b);['len','kn','cr','diag','turns','line3','row','col','corner','tri','sq'].forEach(k=>{r[k]=a[k]+b[k];});r.has5=a.has5||b.has5;r.start=a.start;r.rows=Math.max(a.rows,b.rows);r.cols=Math.max(a.cols,b.cols);return r;}
function doExtra(e){
  F.flash=Math.max(F.flash,.12);
  fl(e[2],MX,GROUND-M.h-16,{size:6,col:e[1],life:.8});
  rings.push({x:MX,y:GROUND-M.h/2,r:4,vr:3,life:.3,col:e[1]});
  applyHit(e[0],{ex:1,big:e[3],col:e[1],snd:'stab',stop:e[3]?80:0});
}
async function coop(cur,amt){
  const o=Object.keys(CLS).filter(k=>k!==S.cls),k=o[rand(o.length)];
  fl('CO-OP: '+CLS[k].en+'!',120,80,{size:7,col:PC.gold,life:1.2});
  const sp=buildSpec('hit',k);X.crit=false;
  await runAttack(cur,'hit',amt,sp);
}
function dotTick(){
  let d=0;const A=atkE();
  if(M.burn>0){M.burn--;d+=Math.max(1,Math.round(A*.10));}
  if(M.poison>0)d+=Math.max(1,Math.round(A*.05))*M.poison;
  if(d>0){M.hp=Math.max(0,M.hp-d);foeAction('hurt');M.flash=.1;M.ghostT=performance.now()+300;fl(d,MX,GROUND-M.h-4,{size:8,col:PC.leaf,vy:-1.5,g:.1,life:.8});}
  return d>0;
}
function takeHit(base,kind){
  let d=base;
  if(kind==='strong'){
    if(P(83)&&S.bossShield&&M.boss){S.bossShield=0;fl('BLOCKED!',HX+18,GROUND-48,{size:8,col:PC.ice,life:1});return 0;}
    if(P(72)&&M.turn<=0)d*=.65;
    if(M.weak){d*=.75;M.weak=0;}
  }
  if(kind==='miss'&&P(73))d*=.5;
  if(P(75)&&roll()<pr(.2)){fl('DODGE!',HX+18,GROUND-48,{size:8,col:PC.ice,life:1});return 0;}
  if(S.guard){d*=.7;S.guard=0;}
  if(P(69)&&S.combo>=8)d*=.88;
  d=Math.max(1,Math.round(d));
  if(P(82))d=Math.max(1,d-4);
  if(S.shield>0){const a=Math.min(S.shield,d);S.shield-=a;d-=a;}
  if(P(76)&&d>0){foeAction('hurt');M.hp=Math.max(0,M.hp-Math.round(d*.5));M.ghostT=performance.now()+300;}
  S.hp-=d;S.ghostT=performance.now()+300;if(d>0)S.stageHurt=true;
  if(S.hp<=0&&P(77)&&!S.k77){S.k77=1;S.hp=1;heal(Math.ceil(S.maxHp*.3),true);fl('UNYIELDING!',120,52,{size:8,col:PC.gold,life:1.2});}
  if(S.hp>0&&S.hp<=S.maxHp*.3&&P(80)&&!S.k80){S.k80=1;delayTurn();}
  if(P(85)&&d>0)S.revenge=1;
  S.hp=Math.max(0,S.hp);
  return d;
}
/* C = min(1.30, 1 + 0.04*min(max(c-1,0),4) + 0.02*max(c-5,0)); perk 060 / combo relic raise the 2~5 step */
function comboMult(n){
  const step=.04+(P(60)?.01:0)+.005*Math.min(2,S.rel.rate);
  const cap=(P(60)||S.rel.rate>0)?1.35:1.30;
  return Math.min(cap,1+step*Math.min(Math.max(n-1,0),4)+.02*Math.max(n-5,0));
}
async function phaseCheck(cur){
  if(!M.boss||M.hp<=0)return;
  const pct=M.hp/M.maxHp,np=pct<=.3?3:pct<=.7?2:1;
  if(np<=M.phase)return;
  M.phase=np;M.pdel=0;
  sfx.warn();F.flash=.5;
  fl('PHASE '+(np===2?'II':'III'),120,50,{size:12,col:PC.ember,life:1.6,pop:1});
  showBanner(M.kr+'<br>PHASE '+(np===2?'II':'III')+(np===3?' · 광폭':''));
  if(np>=2){
    if(!M.shield&&!M.boss2){M.boss2=1;M.shield=true;}
    else{const c=FXKEYS.filter(k=>FXMIN[k]<=S.stage&&!M.always.includes(k)&&!M.pool.includes(k)&&okWith(M.always,k));if(c.length)M.pool.push(c[rand(c.length)]);}
  }
  if(np===3){M.maxTurn=Math.max(3,M.maxTurn-1);M.turn=Math.min(M.turn,M.maxTurn);}
  await sleep(1300);
}
async function success(cur,kind){
  const now=performance.now(),el=S.command.elapsed/1000,left=Math.max(0,S.limit-el),ratio=left/S.limit;
  let sh=shape(S.seq);
  if(S.stepSh&&S.stepSh.length)sh=S.stepSh.concat([sh]).reduce((x,y)=>mergeSh(x,y));
  S.stepSh=null;
  const hpBefore=M.hp,hands=families(S.Es),rune=runeEffects(sh,hands);
  S.command.elapsedRatio=ratio;
  if(S.stance==='gold'){S.gold+=12;rune.proc.push('+12G');}
  const full=S.cr>=3,prevC=S.combo;
  S.combo+=(P(52)&&roll()<pr(.15))?2:1;
  S.fightBest=Math.max(S.fightBest||0,S.combo);S.succ++;S.life=(S.life||0)+1;
  const lifeT=Math.max(rdo('patternDungeonLifetimeSuccess'),S.command.life+1);sto('patternDungeonLifetimeSuccess',lifeT);
  if(lifeT>=100&&!rdo('patternDungeonMedal')){sto('patternDungeonMedal',1);showBanner('ACHIEVEMENT!<br>누적 패턴 성공 100회 메달');}
  const C0=comboMult(S.combo);
  /* V = 1 + 0.35*left/T (base max 1.35, with perks 1.45) */
  let V=1+.35*ratio,vcap=1.35;
  if(P(53)&&ratio>=.5){V+=.08;vcap=1.45;}
  if(P(22)&&sh.len<=4){V+=.07;vcap=1.45;}
  if(S.curses.includes('glass')){V+=.12;vcap=1.45;}
  if(S.rhythmBad)V=Math.max(1,V-.1);
  V=Math.min(V,vcap);
  /* P = 1 + 0.10/knight + 0.12 cross + 0.08 (5+ dots); base cap 1.40, with perks 1.45 */
  const P0=Math.min(P(6)?1.45:1.40,1+(.10+(P(6)?.04:0))*sh.kn+(sh.cr?.12:0)+(sh.len>=5?.08:0));
  const tot=C0*V*P0,gr=tot<1.2?'GOOD':tot<1.55?'GREAT':tot<1.9?'EXCELLENT':'PERFECT!!';
  updateHUD();sfx.combo(S.combo);comboFx(S.combo);
  // ----- Q (additive, 0.25~1.55) -----
  const bt=S.battleTmp||{};
  let q=rune.bonus;
  if(full&&S.cls==='monk'){S.shield+=10;q+=.08;}
  if(full&&S.cls==='alchemist'){M.burn=3;M.poison=Math.min(3,M.poison+2);}
  if(P(2)&&sh.cr)q+=.20;
  if(P(13)&&sh.len>=8)q+=.18;
  if(P(14)&&sh.rows>=3&&sh.cols>=3)q+=.10;
  if(P(4)&&sh.has5)q+=.10;
  if(P(8)&&sh.len>=6)q+=.15;
  if(P(15)&&sh.start===8)q+=.12;
  if(P(17)&&S.auto)q+=Math.min(.15,.05*S.auto);
  if(P(30)&&M.boss)q+=.12;
  if(P(31)&&M.hp<=M.maxHp*.25)q+=.20;
  if(P(32)&&S.firstHit)q+=.20;
  if(P(33))q+=Math.min(.18,.02*Math.floor((1-S.hp/S.maxHp)*10));
  if(P(34)&&S.hp>=S.maxHp)q+=.12;
  if(P(37))q+=M.brk;
  if(P(38))q+=.15;
  if(P(41)&&M.turn===1)q+=.15;
  if(P(45)&&M.burn>0)q+=.12;
  if(P(46)&&(M.boss||/SKELETON|GHOST|LICH|REAPER/.test(M.name)))q+=.10;
  if(P(54)&&left<1)q+=.18;
  if(P(58)&&S.combo>=6)q+=.12;
  if(P(66)&&S.lv>=3)q+=.12;
  if(P(85)&&S.revenge){q+=.18;S.revenge=0;}
  if(P(100))q+=.02*S.perks.length;
  if(S.sword&&S.firstHit)q+=.10;
  if(full&&S.cls==='sword')q+=.12;
  if(full&&S.cls==='mage')q+=.18;
  if(S.curses.includes('sword'))q+=.25;
  if(S.curses.includes('pact'))q+=.25;
  if(S.curses.includes('eye')&&sh.cr)q+=.30;
  if(S.curses.includes('heart')&&S.hp<=S.maxHp*.3)q+=.25;
  if(bt.atk)q+=.08;
  if(bt.glyph&&(sh.kn||sh.cr))q+=.08;
  const Q=Math.min(1.55,Math.max(.25,1+q));
  // ----- enemy defense -----
  let R=1;
  if(M.shield&&!sh.cr)R*=.7;
  if(M.gim==='ARMOR'&&sh.len<=5)R*=.7;
  if(M.boss&&M.B.short&&sh.len<=4)R*=.7;
  if(M.vuln)R*=1.10;
  // ----- crit (K): chance cap 50% -----
  const ch=Math.min(.5,(hasT('rogue')?(S.cls==='rogue'?.25:.10):0)+(P(36)?.08:0)+(P(90)?.05:0)+(P(5)&&sh.corner>=2?.10:0)+(P(62)&&el<2?.15:0)+(S.curses.includes('crown')?.15:0));
  const forced=(P(19)&&sh.end===4)||(P(50)&&S.hp<=S.maxHp*.2)||(full&&S.cls==='rogue');
  X={crit:forced||roll()<ch};
  const K=X.crit?(P(35)?1.75:1.5):1;
  const A=atkE(),W=Wmult();
  let D=Math.max(1,Math.round(A*Math.min(C0*V*P0*W*Q*K,4.5)*R*(S.stance==='risk'?1.32:1)));
  S.firstHit=false;
  // ----- display -----
  fl(gr,120,58,{size:10,col:PC.gold,life:1.2,pop:gr==='PERFECT!!'});
  fl(DIFF[S.lv],120,70,{size:7,col:DCOL[S.lv],life:1.2});
  const marks=rune.proc.concat(hands.map(handName));
  marks.slice(0,3).forEach((name,i)=>fl(name,7,18+i*12,{size:7,col:i?PC.cream:PC.gold,life:1.6,al:'left'}));
  if(X.crit)fl('CRITICAL',120,46,{size:11,col:PC.ember,life:1.1,pop:1});
  // ----- fixed extras F (total <= floor(0.75*ATK)) -----
  let budget=Math.floor(.75*A);
  const ex=[],add=(v,col,t,big)=>{v=Math.min(budget,Math.round(v));if(v>0){budget-=v;ex.push([v,col,t,big]);}};
  if(rune.extra)add(A*rune.extra,rune.color||PC.gold,'룬 공명');
  if(S.firstBonus){add(A*S.firstBonus,PC.gold,'KNIGHT AID');S.firstBonus=0;}
  if(S.carryNow){add(S.carryNow,PC.ember,'OVERFLOW');S.carryNow=0;}
  if(P(1)&&sh.line3)add(A*.20,PC.ember,'FLAME SLASH');
  if(P(7)&&sh.diag>=2)add(A*.20,PC.cream,'DIAGONAL');
  if(P(9)&&sh.row)add(A*.20,PC.ice,'SHOCKWAVE');
  if(P(10)&&sh.col)add(A*.20,PC.gold,'THUNDER');
  if(P(21)&&sh.turns>=4)add(A*.25,PC.ice,'WHIRLWIND');
  if(P(28)&&roll()<pr(.25))add(A*.25,PC.gold,'LIGHTNING');
  if(P(48))add(A*.15,PC.violet,'AFTERIMAGE');
  if(P(40)&&S.succ%5===0)add(A*.5,PC.ember,'METEOR',1);
  if(P(57)&&Math.floor(S.combo/5)>Math.floor(prevC/5))add(A*.35,PC.crimson,'COMBO BURST',1);
  if(P(70)&&S.combo>=8){add(A*.15,PC.ember,'FIRE');add(A*.15,PC.gold,'THUNDER');}
  if(P(18)&&sh.cr>=2)add(A*.30,PC.cream,'CHAIN HIT');
  let echo=0,dbl=0,co=0;
  if(P(25)&&roll()<pr(.15)){echo=Math.min(budget,Math.round(A*.3));budget-=echo;}
  if(P(43)&&roll()<pr(.2)){dbl=Math.min(budget,Math.round(A*.35));budget-=dbl;}
  if(P(3)&&(sh.kn>0||sh.cr>0)){co=Math.min(budget,Math.round(A*.35));budget-=co;}
  // ----- run attack -----
  S.over=0;S.vamp=0;
  const alive=()=>S===cur;
  await runAttack(cur,'hit',D);if(!alive())return;
  if(X.crit&&evolved('blood'))heal(6);
  X.crit=false;
  if(M.hp>0&&echo>0){fl('ECHO!',120,80,{size:7,col:PC.cream,life:1});await runAttack(cur,'hit',echo);if(!alive())return;}
  if(M.hp>0&&dbl>0){fl('DOUBLE!',120,80,{size:7,col:PC.cream,life:1});await runAttack(cur,'hit',dbl);if(!alive())return;}
  if(M.hp>0&&co>0){await coop(cur,co);if(!alive())return;}
  for(const e of ex){if(M.hp<=0)break;await sleep(110);if(!alive())return;doExtra(e);}
  recordStrike({grade:gr,damage:hpBefore-M.hp,crit:K>1,hands,base:A,combo:C0,speed:V,pattern:P0,weapon:W,bonus:Q,critical:K,resist:R,stance:S.stance});
  // ----- status & class effects -----
  if(M.shield&&sh.cr){M.shield=false;fl('SHIELD BREAK!',MX,GROUND-M.h-26,{size:7,col:PC.ice,life:1.2});}
  if(M.hp>0){
    if(P(26))M.burn=3;
    if(P(27))M.poison=Math.min(3,(M.poison||0)+1);
    if(P(29)&&roll()<pr(.2)){M.weak=1;fl('WEAK!',MX,GROUND-M.h-14,{size:6,col:PC.ice,life:1});}
    if(P(37))M.brk=Math.min(.12,(M.brk||0)+.02);
    if(P(49)&&roll()<pr(.15))delayTurn();
    if(P(20)&&sh.len>=7)delayTurn();
    if(P(24)&&sh.kn>0&&roll()<pr(.3))delayTurn();
    if(S.blockRound&&M.charging){
      M.charging=false;M.turn=M.maxTurn;M.vuln=true;M.stops++;S.blockWon=true;M.delay=0;
      fl('ULTIMATE BLOCKED!',120,50,{size:9,col:PC.gold,life:1.4,pop:1});sfx.win();chooseIntent();
    }
  }
  /* class resource (max 3, +1 per action max). full at start -> consume */
  if(full){S.cr=0;if(S.cls==='bard')heal(5);fl('CLASS BURST',HX+18,GROUND-60,{size:6,col:PC.gold,life:1});}
  else{
    let gain=0;
    if(S.cls==='monk'&&sh.has5||S.cls==='alchemist'&&sh.turns>=2)gain=1;
    if(S.cls==='sword'&&(sh.line3>0||sh.cr>0))gain=1;
    if(S.cls==='mage'&&sh.len>=6)gain=1;
    if(S.cls==='bard'){S.streak++;if(S.streak>=3){gain=1;S.streak=0;}}
    if(S.cls==='rogue'&&(sh.kn>0||ratio>=.5))gain=1;
    S.cr=Math.min(3,S.cr+gain);
  }
  if(S.cls==='bard')heal(2);else if(S.trait==='bard')heal(1);
  if(P(16)&&sh.start===0)heal(5);
  if(P(63)&&Math.floor(S.combo/4)>Math.floor(prevC/4))heal(4);
  if(P(84)&&roll()<pr(.1))heal(10);
  if(P(12)&&sh.sq)S.shield+=Math.ceil(S.maxHp*.1);
  if(P(11)&&sh.tri)S.guard=1;
  if(S.gold1>=0&&!S.g23&&S.seq.includes(S.gold1)){S.g23=true;S.gold+=15;fl('+15G',120,80,{size:7,col:PC.gold,life:1});}
  if(gr==='PERFECT!!'){
    if(P(59)&&!S.nextBonus)S.nextBonus=.5;
    if(P(97)&&S.g97<15){const g=Math.min(5,15-S.g97);S.g97+=g;S.gold+=g;fl('+'+g+'G',120,88,{size:7,col:PC.gold,life:1});}
  }
  if(S.curses.includes('sword')){S.hp-=3;S.ghostT=performance.now()+300;}
  if(P(38)){S.hp-=5;S.ghostT=performance.now()+300;}
  updateHUD();
  if(S.hp<=0)return gameOver(cur);
  await phaseCheck(cur);if(!alive())return;
  await sleep(150);if(!alive())return;
  if(M.hp<=0)return kill(cur);
  return after(cur,false);
}
function pickCurseFx(){const c=FXKEYS.filter(k=>FXMIN[k]<=Math.max(6,S.stage));return c[rand(c.length)];}
async function enemyAct(cur,act){
  if(act==='DEFEND'){fl('DEFEND',MX,GROUND-M.h-14,{size:8,col:PC.ice,life:1});M.sh=Math.round(M.maxHp*.08);sfx.ok();await sleep(500);return false;}
  if(act==='HEAL'){const h=Math.round(M.maxHp*.05);M.hp=Math.min(M.maxHp,M.hp+h);fl('+'+h,MX,GROUND-M.h-14,{size:8,col:PC.leaf,life:1});sfx.heal();await sleep(500);return false;}
  if(act==='CURSE'){
    fl('CURSE!',MX,GROUND-M.h-14,{size:8,col:PC.violet,life:1});sfx.warn();
    if(M.gim==='SEAL'||M.gim==='KINGHEAL'){S.timePen+=.6;fl('TIME -0.6s',120,50,{size:8,col:PC.violet,life:1.2});}
    else M.fxNext=pickCurseFx();
    await sleep(500);return false;
  }
  const dx=(HX+heroW()+2)-(MX-M.w/2);
  await sleep(150);if(S!==cur)return true;
  foeAction('attack');
  await anim(260,t=>{M.dx=dx*t*t;});if(S!==cur)return true;
  const base=act==='BASIC'?curAtk():intentDmg(act);
  const kind=act==='BASIC'?'miss':(act==='ATTACK'?'basic':'strong');
  if(act==='EXECUTION')fl('EXECUTION!',120,40,{size:9,col:PC.crimson,life:1.2,pop:1});
  else if(act==='HEAVY')fl('HEAVY ATTACK!',120,40,{size:8,col:PC.ember,life:1});
  const got=takeHit(base,kind);
  if(got>0)playMotion('hurt');
  F.shake=kind==='strong'?13:9;F.hhurt=.6;F.flash=kind==='strong'?.4:.25;F.hkx=-9;sfx.mhit();
  burst(HX+18,GROUND-20,12,PC.crimson);
  if(got>0)fl('-'+got,HX+18,GROUND-45,{size:12,col:PC.crimson,vy:-3.2,g:.22,life:1.1,bounce:1,pop:1});
  if(M.gim==='LEECH'&&got>0){const h=Math.round(got*.2);M.hp=Math.min(M.maxHp,M.hp+h);fl('+'+h,MX,GROUND-M.h-8,{size:7,col:PC.leaf,life:1});}
  if(M.gim==='POISON'){S.poisT=2;S.poisD=2;fl('POISON',HX+18,GROUND-56,{size:6,col:PC.leaf,life:1});}
  if(M.gim==='SLOW'&&S.stage>1)S.timePen+=.3;
  await anim(260,t=>{M.dx=dx*(1-t);});M.dx=0;if(S!==cur)return true;
  if(S.hp<=0){gameOver(cur);return true;}
  if(M.hp<=0){kill(cur);return true;}
  await sleep(150);
  return S!==cur;
}
async function after(cur,wasMiss){
  M.actions++;
  if(S.stage>=6&&M.actions===8)addThreat(2);
  if(dotTick()){await sleep(250);if(S!==cur)return;if(M.hp<=0)return kill(cur);}
  if(M.gim==='KINGHEAL'&&M.actions%4===0&&M.hp<M.maxHp){const h=Math.round(M.maxHp*.05);M.hp=Math.min(M.maxHp,M.hp+h);fl('+'+h,MX,GROUND-M.h-8,{size:7,col:PC.leaf,life:1});}
  if(S.poisT>0){S.poisT--;S.hp-=S.poisD;S.stageHurt=true;S.ghostT=performance.now()+300;fl('-'+S.poisD,HX+18,GROUND-45,{size:8,col:PC.leaf,vy:-1.5,life:.9});F.hhurt=.3;playMotion('hurt');if(S.hp<=0)return gameOver(cur);}
  if(M.gim==='RAGE'&&!M.rageOn&&M.hp<=M.maxHp*.3){M.rageOn=true;M.maxTurn=Math.max(3,M.maxTurn-1);M.turn=Math.min(M.turn,M.maxTurn);fl('RAGE!',MX,GROUND-M.h-24,{size:8,col:PC.ember,life:1.2});}
  const el=enrLvl();
  if(el>(M.enrShown||0)){M.enrShown=el;fl('ENRAGE +'+[0,10,20,30][el]+'%',MX,GROUND-M.h-24,{size:7,col:PC.ember,life:1.2});sfx.warn();}
  if(el===3&&!M.enr3){M.enr3=true;M.maxTurn=Math.max(3,M.maxTurn-1);M.turn=Math.min(M.turn,M.maxTurn);}
  if(S.blockWon)S.blockWon=false;else M.turn--;
  let act=null,both=false;
  if(M.turn<=0){act=M.charging?'EXECUTION':M.intent;both=false;}
  else if(wasMiss)act='BASIC';
  if(act&&M.frozen){
    M.frozen=0;fl('FROZEN!',MX,GROUND-M.h-12,{size:8,col:PC.ice,life:1});
    if(M.turn<=0){M.turn=M.maxTurn;M.delay=0;M.charging=false;chooseIntent();}
    act=null;await sleep(300);if(S!==cur)return;
  }
  /* miss + TURN 0 merged into a single strong action */
  if(act&&M.turn<=0&&isDmgAct(act))return startDef(cur,act);
  if(act){
    if(wasMiss&&M.turn<=0&&(act==='DEFEND'||act==='HEAL'||act==='CURSE')){if(await enemyAct(cur,'BASIC'))return;}
    if(await enemyAct(cur,act))return;
  }
  endTurn();
}
function endTurn(){
  if(M.turn<=0){M.turn=M.maxTurn;M.delay=0;M.vuln=false;M.charging=false;chooseIntent();}
  if(M.boss&&M.phase>=2&&!M.charging&&M.chgN<2&&M.turn===2){
    M.charging=true;M.needBlock=true;M.chgN++;M.intent='CHARGING';
    fl('WARNING!',120,40,{size:10,col:PC.crimson,life:1.4,pop:1});sfx.warn();
  }
  nextPattern();
}
/* ---------- Defense patterns (v3.3): normal 1 / elite 2 / boss 3 patterns cancel the attack ---------- */
const isDmgAct=a=>a==='ATTACK'||a==='HEAVY'||a==='CHARGING'||a==='EXECUTION';
const defCount=()=>M.boss?3:M.kind==='elite'?2:1;
const defTime=()=>Math.max(3.5,Math.min(5,5.5-.04*S.stage));
async function startDef(cur,act){
  S.def={n:defCount(),i:0,act};
  showBanner('<b class="big">GUARD!</b><br>방어 패턴 '+S.def.n+'개를 맞춰 공격을 막아라');
  sfx.warn();
  await sleep(450);if(S!==cur||!S.def)return;
  defRound();
}
function defRound(){
  const d=S.def;
  let b=0;LMIN.forEach((m,i)=>{if(S.stage>=m)b=i;});
  let lv=Math.max(0,Math.min(6,b-(d.n>1?1:0))),E=null;
  for(let tr=0;tr<14&&!E;tr++){E=genPath(lv,[]);if(E&&S.hist.length&&keyOf(E)===S.hist[0])E=null;if(!E&&tr>6&&lv>0)lv--;}
  if(!E)E=[0,1,2];
  S.lv=lv;S.fxs=[];S.frozen=[];S.curse=[];S.decoys=[];S.relaxed=false;S.blockRound=false;
  S.Es=[E];S.shownL=[E];S.step=0;S.pat=E;S.show=E;S.gold1=-1;
  S.hist.unshift(keyOf(E));S.hist.length=Math.min(S.hist.length,2);
  S.seq=[];S.res=null;S.drag=false;S.ptr=null;S.auto=0;S.bad=false;S.rhythmBad=false;S.hide=false;S.dark=false;S.lastBeep=false;S.tapT=0;
  S.limit=defTime();S.mode='play';S.t0=performance.now();S.command=null;saveRun();
  updateHUD();
}
async function defStep(cur,ok,msg){
  const d=S.def;S.mode='busy';S.drag=false;S.ptr=null;
  if(ok){
    d.i++;if(evolved('ward'))S.shield+=5;sfx.ok();
    for(let k=0;k<20;k++){const a=Math.random()*6.283,sp=3+Math.random()*5;gparts.push({x:300,y:330,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:.6,c:k%2?PC.ice:PC.cream});}
    fl('GUARD '+d.i+'/'+d.n+' OK',120,56,{size:9,col:PC.ice,life:.9,pop:1});
    if(d.i<d.n){await sleep(380);if(S!==cur)return;S.res=null;return defRound();}
    S.def=null;
    await guardAnim(cur);if(S!==cur)return;
    return endTurn();
  }
  S.def=null;sfx.miss();
  fl('GUARD FAIL',120,56,{size:11,col:PC.crimson,life:1,pop:1});
  await sleep(350);if(S!==cur)return;
  if(await enemyAct(cur,d.act))return;
  endTurn();
}
// A guarded foe never reaches the hero: it lunges back and forth on the spot, then misses.
async function guardAnim(cur){
  const reach=set.lowStim?0:10;
  foeAction('attack');
  fl('GUARD!',HX+18,GROUND-50,{size:13,col:PC.ice,vy:-2,g:.12,life:1.1,bounce:1,pop:1});
  await anim(780,t=>{M.dx=-Math.round(reach*(1-t*.6)*Math.sin(t*Math.PI*5));});M.dx=0;if(S!==cur)return;
  fl('MISS!',MX-M.w/2-20,GROUND-24,{size:9,col:PC.cream,life:.9});
  await sleep(300);
}
async function kill(cur){
  S.mode='busy';sfx.die();S.kills++;
  burst(MX,GROUND-M.h/2,30,M.boss?PC.crimson:PC.leaf);
  foeAction('death');
  await anim(500,t=>{M.alpha=set.lowStim?1-t:Math.min(1,(1-t)*4);});if(S!==cur)return;
  const st=S.stage,boss=M.boss;
  /* finishCombo snapshot -> combo 0 */
  S.finishCombo=S.combo;
  if(S.fightBest>getBest())sto('patternDungeonBestComboV32',S.fightBest);
  S.runBest=Math.max(S.runBest||0,S.fightBest);
  S.combo=0;C.n=0;S.streak=0;S.battleTmp=null;
  let g=boss?Math.min(580,80+10*st):Math.min(130,30+5*st);
  if(M.elite)g=Math.round(g*1.5);
  if(M.door)g=Math.round(g*1.5);
  g=Math.round(g*(1+(P(86)?.35:0)+.15*S.rel.gold+(S.curses.includes('ring')?1:0)))+(P(65)?Math.min(10,S.finishCombo):0);
  S.gold+=g;
  if(P(42))S.carryIn=Math.round(S.over*.15);
  if(P(47)&&M.sid==='dragon'&&boss)addAtk(2);
  if(P(78))heal(Math.round(S.maxHp*.08));
  if(P(68)&&!S.stageMiss&&S.hpGain<15){S.maxHp+=1;S.hp+=1;S.hpGain+=1;}
  S.maxClear=Math.max(S.maxClear||0,st);
  if(!boss)addThreat(M.elite?5:3);
  if(M.trk)S.threat=60;
  let growth='';
  if(boss){
    addThreat(-15);S.noHeal=false;
    const ga=addAtk(2+(P(95)?1:0)),gh=8+(P(95)?4:0);
    S.maxHp+=gh;S.hp+=gh;heal(Math.round(S.maxHp*.1),true);
    growth='ATK +'+ga+' · 최대 HP +'+gh+' · HP 10% 회복';
  }
  if(st>rdo('patternDungeonBestStage')){if(!S.daily)announceUnlocks(rdo('patternDungeonBestStage'),st);sto('patternDungeonBestStage',st);}
  updateHUD();sfx.win();
  fl('FLOOR CLEAR!',120,60,{size:11,col:PC.cream,life:1.3,pop:1});
  fl('+'+g+'G',MX,GROUND-30,{size:10,col:PC.gold,vy:-1,life:1.3});
  S.lastGold=g;S.lastGrowth=growth;
  await sleep(900);if(S!==cur)return;
  if(S.daily&&st===5){finishAdventure(true);clearSave();S.mode='over';M=null;reportModal(S.summary);return;}
  const nextT=boss?null:roomOf(st+1);
  S.command=null;S.post={phase:'start',boss,st,mode:boss?'boss':nextT==='shop'?'shop':(M.kind==='curse'?'curse':M.elite?'elite':'normal')};
  M=null;
  buildPostQ('start');
  saveRun();
  runQ();
}
/* post-battle queue; rebuildable after reload (stage = chest / reward / done) */
function buildPostQ(stage){
  const p=S.post;S.q=[];if(!p)return;
  if(p.boss){
    if(stage==='start')S.q.push(()=>chestModal());
    if(stage==='start'||stage==='chest')S.q.push(()=>rewardModal('boss'));
    if(p.st===50)S.q.push(victoryModal);
    S.q.push(()=>{S.post=null;if(p.st%10===0)safeRoom();else advance();});
  }else{
    if(stage==='start')S.q.push(()=>rewardModal(p.mode));
    S.q.push(()=>{S.post=null;if(p.mode==='shop')S.stage++;advance();});
  }
}
async function gameOver(cur){
  if(S.mode==='over')return;
  S.mode='over';playMotion('death');sfx.over();finishAdventure(false,M?.kr+'에게 쓰러졌습니다.');clearSave();
  await sleep(500);if(S!==cur)return;
  const best=rdo('patternDungeonBestComboV32'),fb=Math.max(S.fightBest||0,S.runBest||0),isNew=fb>best;
  if(isNew)sto('patternDungeonBestComboV32',fb);
  if(S.stage>rdo('patternDungeonBestStage')){if(!S.daily)announceUnlocks(rdo('patternDungeonBestStage'),S.stage);sto('patternDungeonBestStage',S.stage);}
  reportModal(S.summary);
}
