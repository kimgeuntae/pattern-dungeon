/* Pattern families are evaluated on the actual input, never the mirrored guide.
   Two-stroke rounds take the union; a pair of short lines isn't a nine-dot rune. */
const HANDS = [
  {id:'line',name:'일섬',test:s=>s.line3,rule:'연속 직선 3점',effect:'추가 피해 5%',demo:'123'},
  {id:'cross',name:'십자베기',test:s=>s.cr,rule:'선분 교차',effect:'문양 배율 +12%p',demo:'1524'},
  {id:'jump',name:'기사의 도약',test:s=>s.kn,rule:'두 칸과 한 칸을 대각으로 이동',effect:'이동당 문양 +10%p',demo:'185'},
  {id:'heart',name:'중앙 집중',test:s=>s.has5,rule:'5번 통과',effect:'추가 피해 3%',demo:'159'},
  {id:'stars',name:'별자리',test:s=>s.len>=7,rule:'7점 이상',effect:'추가 피해 5%',demo:'1236589'},
  {id:'claw',name:'용의 발톱',test:s=>s.cr>=2,rule:'교차 2회 이상',effect:'적 보호막 5 소거',demo:'183427'},
  {id:'nine',name:'완전 개방',test:s=>s.len===9,rule:'9점 모두 연결',effect:'추가 피해 10%',demo:'123654789'},
  {id:'fort',name:'사각 결계',test:s=>s.sq,rule:'테두리 7점 이상 연속',effect:'보호막 +4',demo:'1236987'},
  {id:'bolt',name:'번개',test:s=>s.turns>=4,rule:'방향 4회 전환',effect:'추가 피해 4%',demo:'125698'},
  {id:'void',name:'심연의 룬',test:s=>s.len===9&&s.cr>=3,rule:'9점과 교차 3회',effect:'전투당 한 번 +15G',demo:'183427659'}
];
function families(paths){
  const shapes=paths.map(shape);
  return HANDS.filter(h=>shapes.some(s=>h.test(s))).map(h=>h.id);
}
const handName=id=>HANDS.find(h=>h.id===id)?.name||'기본';
const EVOLUTIONS = [
  {id:'flame',name:'불사조의 검',ids:[1,26,45],color:'#ff9855',text:'직선 3점에 화염 폭발, 화상 적 피해 +12%'},
  {id:'storm',name:'뇌신의 발걸음',ids:[6,28,21],color:'#88e9ff',text:'나이트 이동 5회마다 공격력 65% 낙뢰'},
  {id:'blood',name:'피의 군주',ids:[74,33,38],color:'#ff819a',text:'체력 절반 이하 피해 +15%, 치명타 회복 +6'},
  {id:'ward',name:'불멸의 수호자',ids:[71,12,76],color:'#9af5b1',text:'전투 시작 보호막 +15, 방어 성공 시 보호막 +5'}
];
const evolutionOf=id=>EVOLUTIONS.find(e=>e.ids.includes(id));
const evolved=id=>EVOLUTIONS.find(e=>e.id===id).ids.every(P);
const synergyLine=id=>{
  const e=evolutionOf(id);
  if(!e)return '';
  const count=e.ids.filter(P).length;
  return e.name+' '+(count===3?'완성':count+'/3'+(count===2&&!P(id)?' → 진화':''));
};
function recipeList(){
  return EVOLUTIONS.map(e=>{
    const count=S?e.ids.filter(P).length:0;
    return '<article class="recipe'+(count===3?' active':'')+'"><b style="color:'+e.color+'">'+e.name+
      '</b> <span>'+(count===3?'진화 완료':count+'/3')+'</span><div>'+e.ids.map(n=>
      '<em class="'+(S&&P(n)?'owned':'')+'">'+(S&&P(n)?'✓ ':'')+PERKS[n-1].name+'</em>').join(' + ')+
      '</div><small>'+e.text+'</small></article>';
  }).join('');
}
// A partially assembled recipe gets a chance to offer the next piece.
// Slot, rarity, duplicate, sold and capacity rules are still enforced upstream.
function synergyPick(pool){
  const matches=pool.filter(p=>{
    const e=evolutionOf(p.id);
    return e&&e.ids.some(P)&&e.ids.every(n=>!S.acq.includes(n)||P(n));
  });
  if(!matches.length||roll()>=.42)return null;
  const last=matches.filter(p=>evolutionOf(p.id).ids.filter(P).length===2);
  const list=last.length?last:matches;
  return list[rand(list.length)];
}
function runeEffects(s,hands){
  const has=id=>hands.includes(id);
  const v={extra:0,bonus:0,proc:[],color:null};
  v.extra=(has('line')?.05:0)+(has('heart')?.03:0)+(has('stars')?.05:0)+(has('bolt')?.04:0)+(has('nine')?.10:0);
  if(has('fort'))S.shield+=4;
  if(has('claw'))M.sh=Math.max(0,M.sh-5);
  if(has('void')&&!M.voidGold){M.voidGold=true;S.gold+=15;v.proc.push('심연 +15G');}
  if(evolved('flame')){
    if(M.burn>0)v.bonus+=.12;
    if(s.line3){v.extra+=.35;v.color='#ff9855';v.proc.push('화염 폭발');}
  }
  if(evolved('storm')){
    S.bolts+=s.kn;
    if(S.bolts>=5){v.extra+=.65;S.bolts-=5;v.color=PC.ice;v.proc.push('낙뢰');}
  }
  if(evolved('blood')&&S.hp*2<=S.maxHp)v.bonus+=.15;
  return v;
}
function recentAttack(){
  const a=S?.lastStrike;
  if(!a)return '<p class="sm">아직 성공한 공격이 없습니다.</p>';
  return '<article class="recipe"><b>'+a.grade+' · '+a.damage+' 피해'+(a.crit?' · 치명타':'')+'</b><div>'+
    (a.hands.map(handName).join(' · ')||'기본')+'</div><small>기본 '+a.base+' · 콤보 ×'+a.combo.toFixed(2)+
    ' · 속도 ×'+a.speed.toFixed(2)+' · 문양 ×'+a.pattern.toFixed(2)+'<br>장비 ×'+a.weapon.toFixed(2)+
    ' · 강화 ×'+a.bonus.toFixed(2)+' · 치명 ×'+a.critical.toFixed(2)+' · 저항 ×'+a.resist.toFixed(2)+
    (a.stance==='risk'?'<br>강공 ×1.32':a.stance==='gold'?'<br>비술 +12G':'')+
    '<br>기본 배율 상한 4.5배 · 최종 피해는 보호막과 남은 HP 반영</small></article>';
}
function showBuild(back='resume'){
  openModal((S?'<h2>전투 기록 · 진화</h2>'+recentAttack():'<h2>진화 도감</h2>')+'<h3>퍽 조합</h3>'+
    '<p class="sm">세 퍽을 모두 보유하면 자동 진화합니다.<br>하나를 팔면 진화 효과가 사라집니다.</p>'+
    recipeList()+B(back,'','돌아가기','go'));
}
ACT.build=()=>showBuild();
// The three pips in the HUD: owned perks first, then the state of this battle.
const INTENT_KR={ATTACK:'공격',HEAVY:'강공격',CURSE:'저주',DEFEND:'방어',HEAL:'회복',CHARGING:'힘 모으는 중'};
function perkRows(){
  if(!S.perks.length)return '<p class="sm">아직 얻은 퍽이 없습니다. 전투에서 이기면 보상으로 얻습니다.</p>';
  return S.perks.map(id=>{
    const p=PERKS[id-1],e=evolutionOf(id),n=e?e.ids.filter(P).length:0;
    return '<article class="perk" data-perk="'+id+'"><div><b>'+p.name+'</b> <span style="color:'+RARC[p.g]+'">'+GNAME[p.g]+'</span></div><div>'+p.d+'</div>'+
      (e?'<small style="color:'+e.color+'">'+e.name+' '+(n===3?'진화 완료':n+'/3')+'</small>':'')+'</article>';
  }).join('');
}
ACT.info=()=>showBattleInfo();
ACT.recipes=()=>showBuild('info');
function showBattleInfo(){
  const K=CLS[S.cls],stats=rows=>'<div class="stats">'+rows.map(([a,b])=>'<span>'+a+'</span><b>'+b+'</b>').join('')+'</div>';
  const mine=[['체력',Math.ceil(S.hp)+' / '+S.maxHp],['공격력',atkE()+' (최대 '+atkCap()+')'],['보호막',S.shield],['콤보',S.combo+' (이번 모험 최고 '+Math.max(S.runBest||0,S.fightBest||0)+')'],
    ['제한 시간',S.limit.toFixed(1)+'초'],[K.name+' 자원',S.cr+' / 3']];
  const foe=[['다음 행동',INTENT_KR[M.intent]||'공격'],['행동까지',Math.max(0,M.turn)+'턴']],hurt=intentDmg(M.intent);
  if(hurt)foe.push(['예상 피해',hurt]);
  const state=[M.sh>0&&'보호막 '+M.sh,M.burn>0&&'화상 '+M.burn,M.poison>0&&'독 '+M.poison,M.shield&&'교차 없는 공격 -30%',M.vuln&&'받는 피해 +10%'].filter(Boolean);
  if(state.length)foe.push(['상태',state.join(' · ')]);
  const bt=S.battleTmp||{},extra=RELICS.filter(r=>S.rel[r.id]).map(r=>[r.t+(S.rel[r.id]>1?' ×'+S.rel[r.id]:''),r.d])
    .concat(CURSES.filter(c=>S.curses.includes(c.id)).map(c=>[c.t,c.g+' / '+c.c]));
  if(bt.atk)extra.push(['날카로운 칼날','이번 전투 피해 +8%']);
  if(bt.glyph)extra.push(['문양 공명','이번 전투 교차·나이트 피해 +8%']);
  openModal('<h2>전투 정보</h2>'+B('resume','','계속하기','go')+
    '<h3>얻은 퍽 '+S.perks.length+' / '+MAXPERK+'</h3>'+perkRows()+
    '<h3>'+K.name+'</h3>'+stats(mine)+'<p class="sm">'+K.res+'</p>'+
    '<h3>'+(M.kr||M.name)+'</h3>'+stats(foe)+
    (extra.length?'<h3>유물 · 저주 · 임시 효과</h3>'+extra.map(([a,b])=>'<article><b>'+a+'</b><div>'+b+'</div></article>').join(''):'')+
    '<h3>최근 공격</h3>'+recentAttack()+B('recipes','','퍽 조합 보기'));
}

function drawTrail(cv,path){
  const c=cv.getContext('2d'),side=cv.width,unit=side/3;
  c.fillStyle=PC.navyD;c.fillRect(0,0,side,side);
  const pos=n=>[(n%3+.5)*unit,(Math.floor(n/3)+.5)*unit];
  c.lineWidth=side*.045;c.strokeStyle=PC.gold;c.lineJoin='round';
  c.beginPath();path.forEach(n=>c.lineTo(...pos(n)));c.stroke();
  for(let n=0;n<9;n++){
    // A square with its corners cut off reads as a round pixel dot.
    const [x,y]=pos(n).map(Math.round),u=Math.max(1,Math.round(side/64)),r=u*(n===path[0]?5:3);
    c.fillStyle=n===path[0]?PC.gold:path.includes(n)?PC.cream:'#57618c';
    c.fillRect(x-r,y-r+u,r*2,r*2-u*2);c.fillRect(x-r+u,y-r,r*2-u*2,r*2);
  }
}
function advanceChoice(){
  const phase=M.boss&&M.phase!==M.seenPhase;
  M.seenPhase=M.phase;
  const checkpoint=Math.floor(S.combo/5);
  const bonus=checkpoint>(M.comboGate||0);
  if(bonus)M.comboGate=checkpoint;
  return !S.blockRound&&S.Es.length===1&&((S.stage>=2&&S.rounds===1)||phase||bonus);
}
function prepareChoice(){
  const forbidden=S.frozen.concat(S.curse),hard=Math.min(6,S.lv+1);
  const candidates=[];
  for(let i=0;i<8;i++){
    const path=genPath(hard,forbidden);
    if(path&&!eq(path,S.pat))candidates.push(path);
  }
  if(!candidates.length)return false;
  const risk=candidates.sort((a,b)=>b.length-a.length)[0];
  S.choice=[
    {id:'base',name:'정석',path:S.pat,lv:S.lv,fx:S.fxs,limit:S.limit,description:'기본 시간 · 안정적인 공격'},
    {id:'risk',name:'강공',path:risk,lv:hard,fx:S.fxs,limit:Math.max(3.5,S.limit*.8),description:'시간 단축 · 피해 +32%'}
  ];
  if(!S.fxs.length&&S.stage>=3){
    const target=candidates[candidates.length-1];
    const special=rand(2)?'MIRROR':'REVERSE';
    S.choice.push({id:'gold',name:'비술',path:target,lv:hard,fx:[special],limit:S.limit,description:(special==='MIRROR'?'좌우 반전':'역순')+' · 성공 +12G'});
  }
  S.mode='choose';saveRun();renderChoice();return true;
}
function renderChoice(){
  const cards=S.choice.map((choice,i)=>{
    const hidden=choice.fx.some(f=>f==='MEMORY'||f==='DARKNESS');
    const hands=hidden?'잠긴 문양':families([choice.path]).map(handName).join(' · ')||'기본';
    return B('stance','data-i="'+i+'"','<canvas width="84" height="84"></canvas><span><b>'+choice.name+
      ' · '+choice.path.length+'점 · '+choice.limit.toFixed(1)+'초</b><small>'+choice.description+
      '</small><small class="runeNames">'+hands+'</small></span>','stance');
  }).join('');
  const portrait=PIXMON.indexOf(M.sid);
  openModal((!M.boss&&portrait>=0?'<canvas id="portrait" width="68" height="68"></canvas>':'')+'<h2>'+S.stage+'층 · 공격 패턴 선택</h2><p class="sm">'+M.kr+' · '+(bossClue()||'선택한 문양이 이번 공격에 적용됩니다.')+
    '</p>'+cards+'<p class="footnote">선택하는 동안 시간은 흐르지 않습니다.</p>');
  const face=$('#portrait');
  if(face){
    const sheet=portrait<6?'beasts':'depths';
    withArt(sheet,()=>atlas(face.getContext('2d'),sheet,portrait%6,0,0,68));
  }
  mbox.querySelectorAll('.stance canvas').forEach((cv,i)=>{
    const a=S.choice[i];
    drawTrail(cv,a.fx.some(f=>f==='MEMORY'||f==='DARKNESS')?[]:inv(a.path,a.fx));
  });
}
ACT.stance=i=>{
  const cho=S.choice?.[+i];
  if(!cho||S.mode!=='choose')return;
  closeModal();S.stance=cho.id;S.lv=cho.lv;S.fxs=cho.fx;S.limit=cho.limit;
  S.pat=S.Es[0]=cho.path;
  S.show=S.shownL[0]=inv(cho.path,cho.fx);
  S.hist[0]=keyOf(cho.path);S.fxHist[0]=cho.fx.slice();
  if(S.gold1>=0)S.gold1=cho.path[rand(cho.path.length)];
  S.choice=null;startClock();
};
function bossClue(){
  if(!M.boss)return '';
  return ['교차로 방패를 깨세요.','얼음점을 피하고 독 공격을 막으세요.','기억과 역순에 대비하세요.','체력이 낮아지면 광폭화합니다.','저주점을 피하세요.','네 턴마다 체력을 회복합니다.','12턴 이후 강공격이 강해집니다.','교차로 방패를 깨세요.','반전과 회전을 구분하세요.','두 가지 특수 규칙을 경계하세요.'][(M.k-1)%10];
}
