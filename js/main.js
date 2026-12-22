/* ---------- Buttons / settings (v3.3: in-game controls live in the ☰ menu) ---------- */
let hiddenAt=0;
$('#file').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{const im=new Image();im.onload=()=>{heroImg=im;if(S)custom[S.cls]=im;};im.src=r.result;};
  r.readAsDataURL(f);e.target.value='';
});
const SETL={num:['패턴 번호 ',v=>v?'ON':'OFF'],mute:['소리 ',v=>v?'OFF':'ON'],noShake:['흔들림 ',v=>v?'OFF':'ON'],lowStim:['저자극 ',v=>v?'ON':'OFF']};
function applySet(){showNum=!!set.num;document.querySelectorAll('[data-s]').forEach(b=>{const k=b.dataset.s;b.textContent=SETL[k][0]+SETL[k][1](set[k]);});document.body.classList.toggle('lowstim',set.lowStim);try{localStorage.setItem('patternDungeonSettings',JSON.stringify(set));}catch(_){}}
try{Object.assign(set,JSON.parse(localStorage.getItem('patternDungeonSettings'))||{});}catch(_){}
if(matchMedia('(prefers-reduced-motion: reduce)').matches&&(!hasLS||!localStorage.getItem('patternDungeonSettings'))){set.lowStim=true;set.noShake=true;}
/* settings / pause menu (title: records, in-game: PAUSE + restart) */
function settingsModal(){
  const inGame=curScr==='game'&&!!S;
  const tg=k=>B('stog','data-i="'+k+'"',SETL[k][0]+'<b class="'+(SETL[k][1](set[k])==='ON'?'g':'bad')+'">'+SETL[k][1](set[k])+'</b>');
  openModal('<h2>'+(inGame?'PAUSE':'Settings')+'</h2>'+(inGame?'<p class="sm">일시정지 중 · 제한 시간이 멈춰 있습니다</p>'+B('resume','','계속하기','go'):'')+
    '<div class="setg">'+tg('num')+tg('mute')+tg('noShake')+tg('lowStim')+'</div>'+
    B('spng','','PNG 스프라이트 불러오기')+
    (inGame?B('build','','전투 기록 · 진화')+B('saveHome','','저장 후 타이틀로')+B('rst','','처음부터 다시 시작','bad'):'<h3>기록</h3>'+recHtml())+
    (inGame?'':B('close','','닫기')));
}
ACT.stog=k=>{set[k]=!set[k];applySet();settingsModal();};
ACT.resume=()=>closeModal();
ACT.spng=()=>$('#file').click();
function refreshTitle(){$('#bStart').textContent=hasSave()?'이어하기':'모험 시작';}
ACT.cont=()=>{closeModal();if(!loadRun())showTitle();};
ACT.newg=()=>showSelect();
function confirmNewGame(){
  openModal('<h2>새 모험</h2><p>영웅 선택 시 기존 일반 모험이 교체됩니다.</p>'+B('newg','','영웅 선택','go')+B('home','','취소'));
}
ACT.saveHome=()=>{saveRun();if(S&&!S.saveFail&&hasLS)showTitle();};
$('#daily').onclick=dailyMenu;$('#codex').onclick=codex;$('#backTitle').onclick=showTitle;
$('#bMenu').addEventListener('click',()=>{ensureAudio();sfx.click();if(!modalOn&&S&&['play','reveal'].includes(S.mode))settingsModal();});
$('#bSet').addEventListener('click',()=>{ensureAudio();sfx.click();settingsModal();});
applySet();
/* DOM HP bar with trailing ghost gauge (0.3s delay) */
const HPG={};
function hpUI(id,hp,max){
  const now=performance.now(),g=HPG[id]||(HPG[id]={v:hp,t:0,last:hp});
  if(hp<g.last)g.t=now+300;
  if(hp>g.v)g.v=hp;
  if(now>g.t&&g.v>hp)g.v=Math.max(hp,g.v-max*.012);
  g.last=hp;
  const f=$('#'+id+'hpf'),gh=$('#'+id+'hpg'),tx=$('#'+id+'hpt');
  if(f){f.style.width=(100*hp/max)+'%';f.classList.toggle('low',hp<=max*.3);}
  if(gh)gh.style.width=(100*g.v/max)+'%';
  if(tx)tx.textContent=hp+'/'+max;
}
/* ambient pixel dust / embers */
function updMotes(dt,w){
  const W=w==='v'?WW:BW,H=w==='v'?WH:BH;
  const want=set.lowStim?10:w==='v'?60:28;
  while(motes.filter(m=>m.w===w).length<want){const e=Math.random()<.45;motes.push({w,x:Math.random()*W,y:H*(.3+Math.random()*.7),vx:(Math.random()-.5)*6,vy:-(e?8+Math.random()*10:2+Math.random()*4),a:0,life:4+Math.random()*5,t:0,s:w==='v'?(e?2:1):1,c:e?(Math.random()<.5?PC.ember:PC.gold):PC.parch,ph:Math.random()*6});}
  for(let i=motes.length-1;i>=0;i--){const m=motes[i];if(m.w!==w)continue;m.t+=dt;m.x+=(m.vx+Math.sin(m.t*1.7+m.ph)*4)*dt;m.y+=m.vy*dt;m.a=Math.min(.8,m.t*.6,(m.life-m.t)*.6);if(m.t>=m.life||m.y<-4)motes.splice(i,1);}
}
/* ---------- Main loop ---------- */
let last=performance.now();
function update(dt,tm){
  const k=dt*60,now=performance.now();
  if(now>=F.stopUntil){
    updFx(dt,k);
    for(let i=floats.length-1;i>=0;i--){const f=floats[i];f.x+=f.vx*k;f.y+=f.vy*k;f.vy+=f.g*k;f.life-=dt;f.sc=1+(f.sc-1)*Math.pow(.82,k);
      if(f.bounce&&f.vy>0&&f.y>f.y0+6){f.y=f.y0+6;f.vy=-f.vy*.42;if(++f.bounce>3){f.vy=0;f.g=0;f.bounce=0;}}
      if(f.life<=0)floats.splice(i,1);}
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=.12*k;p.l-=dt;if(p.l<=0)parts.splice(i,1);}
    for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.r+=r.vr*k;r.life-=dt;if(r.life<=0)rings.splice(i,1);}
    if(F.slash){F.slash.t+=dt*5;if(F.slash.t>=1)F.slash=null;}
    if(M){M.kx*=Math.pow(.8,k);M.flash=Math.max(0,M.flash-dt);}
    F.hkx*=Math.pow(.8,k);
  }
  F.shake*=Math.pow(.88,k);if(F.shake<.3)F.shake=0;
  F.flash=Math.max(0,F.flash-dt*2.5);
  F.hhurt=Math.max(0,F.hhurt-dt);
  F.heal=Math.max(0,F.heal-dt*1.4);
  C.pop=Math.max(0,C.pop-dt*3);C.vis=Math.max(0,(C.vis||0)-dt);C.glow=Math.max(0,(C.glow||0)-dt*1.6);C.red=Math.max(0,(C.red||0)-dt*.9);F.zoom=Math.max(0,(F.zoom||0)-dt*6);F.lines=Math.max(0,(F.lines||0)-dt*3.2);for(let i=slashes.length-1;i>=0;i--){slashes[i].t+=dt*4;if(slashes[i].t>=1)slashes.splice(i,1);}C.brk=Math.max(0,C.brk-dt*1.2);C.rays=Math.max(0,C.rays-dt*2.5);C.lt=Math.max(0,C.lt-dt*.8);
  /* ghost gauges: hold 0.3s after damage, then drain */
  if(S.ghost<S.hp)S.ghost=S.hp;else if(now>(S.ghostT||0))S.ghost=Math.max(S.hp,S.ghost-S.maxHp*.9*dt);
  if(M){if(M.ghost<M.hp)M.ghost=M.hp;else if(now>(M.ghostT||0))M.ghost=Math.max(M.hp,M.ghost-M.maxHp*.9*dt);}
  updMotes(dt,'b');
  S.hudT=(S.hudT||0)+dt;if(S.hudT>.25){S.hudT=0;updateHUD();}
  if(modalOn||document.hidden||suspendedAt!==null)return;
  const bar=$('#barf');
  if(S.mode==='reveal'&&now>=S.revealUntil){S.mode='play';S.t0=now;S.hide=S.fxs.includes('MEMORY');S.dark=S.fxs.includes('DARKNESS');}
  if(S.mode==='play'){
    const left=S.limit-(now-S.t0)/1000;
    if(left<=0){
      S.drag=false;S.ptr=null;S.res='bad';
      bar.style.width='0%';
      resolve('timeout');
    }else{
      const r=left/S.limit;
      bar.style.width=Math.min(100,r*100)+'%';
      bar.className=(left>2?'':left>.5?'warn':'crit')+(S.def?' def':'');$('#tsec').textContent=left.toFixed(1);
      if(left<=.5&&!S.lastBeep){S.lastBeep=true;sfx.last();}
    }
  }
}
function loop(tm){
  autosave();
  const dt=Math.min(.05,(tm-last)/1000);last=tm;
  if(curScr==='game'&&S){update(dt,tm);drawBattle(tm);drawGrid(tm);}
  else if(curScr==='vil'&&S){updMotes(dt,'v');vupdate(dt,tm);vdraw(tm);}
  requestAnimationFrame(loop);
}
if(globalThis.__hook)globalThis.__hook({newGame,resolve,finish,update,drawBattle,drawGrid,ACT,S:()=>S,M:()=>M,getModal:()=>({on:modalOn,html:lastHtml}),genPath,okLv,pstat,shape,norm,CLS,EFF,PERKS,inv,fwd,pickLv,eq,runQ,enterVillage,enterDungeon,safeRoom,vact,V,NPCS,OBJS,vtargets,nearTarget,vinteract,QD,pzOpen,pzAdd,pzFinish,pzAct,getPZ:()=>PZ,removePerk,takePerk,ensureStock,marketBuyConfirm,marketSellConfirm,getScreen:()=>curScr,saveRun,loadRun,hasSave,renderEvent,curseModal,victoryModal,chestModal,rewardModal,roomOf,comboMult,limitT,findPath,solidAt});
fit();
$('#bStart').addEventListener('click',()=>{ensureAudio();sfx.ok();
  seedRequest='';if(hasSave())openModal('<h2>START</h2><p class="say">진행 중인 런이 있습니다.</p>'+B('cont','','이어하기','go')+B('newg','','새 게임 (기존 런 삭제)')+B('close','','취소'));
  else showSelect();});
/* global button click blip for non-modal UI buttons */
document.addEventListener('pointerdown',e=>{const b=e.target.closest('.pbtn,#bMenu,#vbtns button');if(b&&!b.disabled&&!b.closest('#mbox')){ensureAudio();}},true);
showTitle();
requestAnimationFrame(loop);
$('#hRes').addEventListener('click',()=>{
  if(!S||modalOn||!M||S.mode!=='play')return;
  openModal('<h2>'+CLS[S.cls].name+' · '+S.cr+'/3</h2><p>'+CLS[S.cls].res+'</p><p>공격력 '+atkE()+' · 보호막 '+S.shield+'</p>'+B('resume','','계속하기','go'));
});
