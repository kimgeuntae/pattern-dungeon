/* Local progress and run reports. Store only at a settled boundary so reloading
   a combat animation cannot duplicate attempts, medals or a daily score. */
const BOOK_KEY='patternDungeonJournalV4';
const FX_NAMES={
  NORMAL:'기본',REVERSE:'역순',FROZEN:'봉쇄',CURSE:'저주',MEMORY:'기억',MIRROR:'좌우 반전',
  DARKNESS:'암흑',ROTATION:'회전',DOUBLE:'이중',DECOY:'가짜 경로',RHYTHM:'리듬',GUARD:'방어'
};
const readBook=()=>{
  let data;
  try{data=JSON.parse(localStorage.getItem(BOOK_KEY));}catch{}
  return Object.assign({daily:{},trials:{},hands:{},titles:[],friends:{},story:[],fallen:0,skin:0,last:null},data||{});
};
function writeBook(book){
  try{localStorage.setItem(BOOK_KEY,JSON.stringify(book));}
  catch{notice('도감 저장 실패 · 브라우저의 저장 공간을 확인하세요.');}
}
function initAdventure(config){
  const seed=config.seed||Math.floor(Math.random()*0xffffffff).toString(36).toUpperCase().padStart(7,'0');
  Object.assign(S,{seed,rng:seedOf(seed),daily:config.daily||'',bolts:0,trace:[],seenBuilds:[],lastStrike:null,
    metrics:{hits:0,misses:0,guards:0,breaks:0,ms:0,max:0,points:0,hands:{},trials:{},lastMiss:null},
    talks:{},errands:{},chapters:[],stance:'base',hintCount:0});
}
function recordAttempt(command){
  const stats=S.metrics,ok=command.kind==='hit';
  const tags=S.def?['GUARD']:S.fxs.length?S.fxs:['NORMAL'];
  const ms=Math.max(0,Math.min(Math.round(command.elapsed),Math.round(S.limit*1000)));
  if(S.def)stats[ok?'guards':'breaks']++;
  else{
    stats[ok?'hits':'misses']++;
    stats.ms+=ms;
    S.hintCount=ok?0:S.hintCount+1;
  }
  if(!ok)stats.lastMiss={target:S.pat.slice(),fx:tags.slice(),show:S.show.slice(),frozen:S.frozen.slice(),curse:S.curse.slice()};
  for(const key of tags){
    const v=stats.trials[key]??={n:0,ok:0,ms:0};
    v.n++;v.ms+=ms;if(ok)v.ok++;
  }
}
function recordStrike(strike){
  const stats=S.metrics;
  stats.max=Math.max(stats.max,strike.damage);
  for(const name of strike.hands)stats.hands[name]=(stats.hands[name]||0)+1;
  stats.points+=100+Math.min(20,S.combo)*10+Math.round(100*S.command.elapsedRatio)+strike.hands.length*5;
  S.lastStrike=strike;
}
function dayKey(){return new Date(Date.now()+9*3600000).toISOString().slice(0,10);}
function dailySetup(day){
  const seed='ASH-'+day;
  const classes=Object.keys(CLS);
  return {daily:day,seed,cls:classes[seedOf(seed)%classes.length],perk:[1,4,6,16,22,26,28,34][seedOf(day+'bonus')%8]};
}
function dailyMenu(){
  if(clsLocked('mage'))return openModal('<h2>오늘의 폐광</h2><p>검사와 함께 첫 모험을 마치면 도전할 수 있습니다.</p>'+B('close','','돌아가기','go'));
  const today=dayKey(),setup=dailySetup(today),book=readBook(),best=book.daily[today];
  const saved=readSnapshot(DAILY_KEY);
  openModal('<h2>오늘의 폐광</h2><p class="sm">'+today+' · 한국 시간 자정 갱신</p>'+
    '<article class="recipe"><b>'+CLS[setup.cls].name+' × '+PERKS[setup.perk-1].name+'</b><div>'+PERKS[setup.perk-1].d+'</div>'+
    '<small>일반 3층 → 정예 → 해골 군주<br>같은 날짜에 같은 직업과 출발 조건으로 5층을 돌파하세요. 일반 모험은 유지됩니다.</small></article>'+
    '<p class="sm">공격 성공 100점 + 속도 · 콤보 · 문양 보너스<br>격파당 500점 · 완주 2,000점 · 남은 HP 보너스</p>'+
    '<p class="gold">'+(best?'이 기기 최고 '+best.score+'점 · '+best.floor+'층 '+(best.win?'완주':'도전'):'오늘 첫 도전')+'</p>'+
    (saved?B('dailyResume','','이전 도전 계속 · '+saved.daily+' / '+saved.stage+'층','go'):'')+
    B('dailyStart','',saved?'새 도전':'도전 시작','go')+B('close','','돌아가기'));
}
ACT.dailyStart=()=>{
  if(readSnapshot(DAILY_KEY))return openModal('<h2>도전을 다시 시작할까요?</h2><p>진행 중인 데일리 던전만 종료됩니다.</p>'+
    B('dailyGo','','오늘의 던전 시작','go')+B('dailyMenu','','돌아가기'));
  ACT.dailyGo();
};
ACT.dailyMenu=dailyMenu;
ACT.dailyGo=()=>{
  SKEY=DAILY_KEY;
  clearSave();
  const cfg=dailySetup(dayKey());newGame(cfg.cls,null,cfg);
};
ACT.dailyResume=()=>{SKEY=DAILY_KEY;ACT.cont();};
function dailyScore(win){
  return S.metrics.points+500*S.kills+(win?2000+Math.ceil(S.hp/S.maxHp*500):0);
}
function finishAdventure(win,reason){
  if(S.summary)return;
  const book=readBook(),m=S.metrics;
  const daily=!!S.daily;
  const summary={floor:S.stage,win,score:dailyScore(win),daily:S.daily,seed:S.seed,cls:S.cls,
    best:Math.max(S.fightBest,S.runBest),kills:S.kills,reason:reason||'',perks:S.perks.slice(),metrics:m};
  S.summary=summary;
  if(book.lastRun===S.runId)return;
  book.lastRun=S.runId;
  if(daily){
    if(!book.daily[S.daily]||book.daily[S.daily].score<summary.score)
      book.daily[S.daily]={score:summary.score,floor:S.stage,win};
    Object.keys(book.daily).sort().slice(0,-31).forEach(k=>delete book.daily[k]);
  }else if(!win)book.fallen++;
  for(const [k,r] of Object.entries(m.trials)){
    const t=book.trials[k]??={n:0,ok:0,ms:0};t.n+=r.n;t.ok+=r.ok;t.ms+=r.ms;
  }
  for(const [k,n] of Object.entries(m.hands))book.hands[k]=(book.hands[k]||0)+n;
  book.last=summary;
  const badges=[
    [m.hits>0,'첫 획'],[summary.best>=5,'흐르는 검'],[summary.best>=10,'열 번의 울림'],
    [m.guards>=3,'불굴의 방패'],[S.maxClear>=10,'잿불의 길잡이'],[S.maxClear>=50,'심연의 빛'],
    [S.seenBuilds.length,'각성한 자'],[daily&&win,'오늘의 개척자'],[m.hands.void,'별을 잇는 자']
  ];
  summary.unlocked=badges.filter(([ok,t])=>ok&&!book.titles.includes(t)).map(([,t])=>t);
  book.titles.push(...summary.unlocked);
  writeBook(book);
}
const accuracy=(a,n)=>n?Math.round(a*100/n)+'%':'—';
const meanTime=(ms,n)=>n?(ms/1000/n).toFixed(2)+'초':'—';
function recordLines(r){
  const m=r.metrics,attacks=m.hits+m.misses;
  const favorite=Object.keys(m.hands).sort((a,b)=>m.hands[b]-m.hands[a])[0];
  const weak=Object.entries(m.trials).filter(([,x])=>x.ok<x.n).sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n)[0];
  return [
    ['도달 층',r.floor+'층'],['처치',r.kills+'마리'],['최고 콤보',r.best],['최대 실피해',m.max],
    ['공격 성공률',accuracy(m.hits,attacks)],['평균 입력',meanTime(m.ms,attacks)],
    ['방어 성공',m.guards+' / '+(m.guards+m.breaks)],['대표 족보',favorite?handName(favorite):'—'],
    ['취약 패턴',weak?FX_NAMES[weak[0]]+' '+accuracy(weak[1].ok,weak[1].n):'없음']
  ];
}
let viewedReport=null;
function reportModal(r,past=false){
  if(!r)return;
  viewedReport={r,past};
  const lines=recordLines(r);
  openModal('<h2>'+(r.daily?'오늘의 폐광 · ':'')+(r.win?'돌파 성공':'모험의 기록')+'</h2>'+
    '<p>'+CLS[r.cls].name+' · '+(r.daily?r.daily+' · '+r.score+'점':'시드 '+r.seed)+'</p>'+
    (r.reason?'<p class="say">'+r.reason+'</p>':'')+
    '<div class="stats">'+lines.map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join('')+'</div>'+
    (r.unlocked?.length?'<p class="gold">새 칭호 · '+r.unlocked.join(' / ')+'</p>':'')+
    '<p class="sm">퍽 · '+(r.perks.map(i=>PERKS[i-1].name).join(', ')||'없음')+'</p>'+
    (r.metrics.lastMiss?B('retryStroke','','실패한 패턴 다시 연습','blue'):'')+
    B('shareResult','','결과 이미지 저장')+
    (past?B('codex','','도감으로'):B(r.daily?'dailyRetry':'retry','','다시 도전','go')+B('home','','타이틀로')));
}
ACT.dailyRetry=()=>{showTitle();dailyMenu();};
ACT.home=()=>showTitle();
ACT.lastReport=()=>reportModal(readBook().last,true);
ACT.retryStroke=()=>{
  const {r,past}=viewedReport,m=r.metrics.lastMiss;
  const back=()=>reportModal(r,past);
  const step={target:m.target,show:m.show,frozen:m.frozen,curse:m.curse,text:m.fx.map(k=>FXTXT[k]||FX_NAMES[k]).join(' · ')+' · 시간 제한 없이 연습하세요.'};
  if(m.fx.includes('MEMORY')){step.reveal=2;step.keep=true;delete step.show;}
  if(m.fx.includes('MIRROR'))step.axis=true;
  pzOpen({title:'복습 · '+r.floor+'층',steps:[step],onDone:()=>openModal('<h2>연습 성공!</h2>'+B('retryStroke','','한 번 더')+B('reportBack','','기록으로','go')),onClose:back});
};
ACT.reportBack=()=>reportModal(viewedReport.r,viewedReport.past);
ACT.shareResult=()=>{
  const {r}=viewedReport;
  withArt('party',()=>shareCard(r));
};
function shareCard(r){
  const cv=document.createElement('canvas');cv.width=720;cv.height=920;
  const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
  c.fillStyle=PC.navyD;c.fillRect(0,0,720,920);
  if(art.arenas.naturalWidth)c.drawImage(art.arenas,12,arenaRow(r.floor)+12,240,135,0,0,720,405);
  c.fillStyle='#0e0b1699';c.fillRect(0,0,720,405);
  c.strokeStyle=PC.gold;c.lineWidth=4;c.strokeRect(16,16,688,888);
  function label(s,x,y,size,color,align='center'){
    c.textAlign=align;c.font=size+'px '+FONT;c.fillStyle=color;c.fillText(s,x,y,600);
  }
  label('패턴 던전',360,96,54,PC.gold);
  atlas(c,'party',Object.keys(CLS).indexOf(r.cls),268,118,184);
  label(CLS[r.cls].name+' · '+(r.win?'돌파 성공':'모험의 기록'),360,346,36,PC.cream);
  label(r.daily?r.daily+'  /  '+r.score+'점':'SEED  '+r.seed,360,386,25,PC.ice);
  recordLines(r).forEach(([k,v],i)=>{label(k,68,462+i*45,27,PC.parch,'left');label(String(v),650,462+i*45,28,PC.cream,'right');});
  label('kimgeuntae.github.io/pattern-dungeon',360,882,22,PC.gold);
  const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='pattern-'+r.seed+'.png';a.click();
}
function codex(){
  const book=readBook();
  openModal('<h2>모험 도감</h2>'+recHtml()+
    '<p class="sm">모험을 마치면 족보와 패턴 기록이 쌓입니다.</p>'+
    '<div class="row">'+B('bookHands','','족보 10종','go')+B('bookTrials','','숙련도')+'</div>'+
    '<div class="row">'+B('bookRecipes','','진화 조합')+B('bookSkins','','칭호 · 외형')+'</div>'+
    (book.last?B('lastReport','','최근 모험 기록'):'')+B('seedEntry','','시드로 시작')+B('close','','닫기'));
}
ACT.codex=codex;
ACT.bookRecipes=()=>showBuild('codex');
ACT.bookHands=()=>{
  const book=readBook();
  openModal('<h2>패턴 족보</h2><p class="sm">한 획이 여러 족보를 동시에 만족할 수 있습니다.</p>'+
    HANDS.map(h=>'<article class="hand"><canvas width="72" height="72"></canvas><div><b>'+h.name+
    ' · '+(book.hands[h.id]||0)+'회</b><small>'+h.rule+'<br>'+h.effect+'</small></div></article>').join('')+
    B('codex','','돌아가기','go'));
  mbox.querySelectorAll('.hand canvas').forEach((c,i)=>drawTrail(c,[...HANDS[i].demo].map(n=>Number(n)-1)));
};
ACT.bookTrials=()=>{
  const book=readBook();
  openModal('<h2>패턴 숙련도</h2>'+Object.entries(FX_NAMES).map(([k,v])=>{
    const t=book.trials[k];
    return '<div class="trial"><b>'+v+'</b><small>'+(t?t.ok+'/'+t.n+' · '+accuracy(t.ok,t.n)+' · '+meanTime(t.ms,t.n):'미발견')+'</small></div>';
  }).join('')+B('codex','','돌아가기','go'));
};
const SKINS=['원본','푸른 서리','노을빛','달의 수호자'];
ACT.bookSkins=()=>{
  const book=readBook();
  openModal('<h2>칭호와 외형</h2><p class="say">'+(book.titles.join(' · ')||'첫 공격에 성공하고 모험을 마쳐 보세요.')+'</p>'+
    '<p class="sm">칭호 1 · 3 · 5개를 모으면 외형이 열립니다. 능력은 같습니다.</p>'+
    SKINS.map((n,i)=>B('setSkin','data-i="'+i+'" '+(book.titles.length<[0,1,3,5][i]?'disabled':''),
    '<i class="swatch skin'+i+'"></i>'+n+(i===book.skin?' · 적용 중':''))).join('')+B('codex','','돌아가기','go'));
};
ACT.setSkin=i=>{const b=readBook();if(b.titles.length<[0,1,3,5][+i])return;b.skin=+i;writeBook(b);ACT.bookSkins();};
let seedRequest='';
ACT.seedEntry=()=>{
  openModal('<h2>시드 모험</h2><p class="sm">같은 시드와 직업으로 같은 출발 조건에서 플레이합니다. 선택에 따라 결과가 달라집니다.</p>'+
    '<input id="seedInput" autocomplete="off" maxlength="16" placeholder="영문·숫자 1~16자" aria-label="모험 시드">'+
    '<p id="seedError" role="status"></p>'+B('seedGo','','마을에서 출발','go')+B('codex','','돌아가기'));
};
ACT.seedGo=()=>{
  const seed=$('#seedInput').value.trim().toUpperCase();
  if(!/^[A-Z0-9]{1,16}$/.test(seed)){$('#seedError').textContent='영문과 숫자로 1~16자까지 입력하세요.';return;}
  seedRequest=seed;
  if(hasSave())confirmNewGame();else enterVillage();
};
