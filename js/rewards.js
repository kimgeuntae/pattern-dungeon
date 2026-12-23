/* =========================================================
   rewards.js — modal shell, unified 3-card reward, boss chest,
   treasure / event / curse rooms (v3.2)
   ========================================================= */
const ACT={};
const modal=$('#modal'),mbox=$('#mbox');
const B=(a,at,l,c)=>'<button class="pbtn'+(c?' '+c:'')+'" data-a="'+a+'" '+(at||'')+'>'+l+'</button>';
function openModal(h,wide){pauseClock();mt++;modalOn=true;if(S)S.vclose=false;lastHtml=h;mbox.className=wide?'frame wide':'frame';mbox.innerHTML=h;mbox.querySelectorAll('button').forEach(b=>{b.dataset.t=mt;});modal.classList.add('on');mbox.scrollTop=0;}
function closeModal(){pzStop();mt++;modalOn=false;resumeClock();lastHtml='';modal.classList.remove('on');mbox.innerHTML='';}

/* ---------- Perks (100, v3.2 values) ---------- */
const GR='CRECRRCRCCRRERCCCEERRCCRECCCRRRERCERRERRCEERRCECRLERRRREEEREEEERCERCRERLRRREERLEERRCERRRRREECRERLERLEL';
const PK=`화염 일섬|연속 직선 3점 포함 시 화염 추가 피해 ATK×0.20
교차 극대화|교차 포함 공격 피해 +20%
전직 협동|나이트·교차 포함 시 협동 연출, ATK×0.35 추가 피해
중앙 집중|5번 포함 시 피해 +10%
모서리 제압|모서리 2점 이상 포함 시 치명타 +10%p
나이트 마스터|나이트 이동 1회당 P +0.04(상한 1.45)
대각선 참격|인접 대각선 2회 이상 시 추가 피해 ATK×0.20
긴 사슬|6점 이상 성공 시 피해 +15%
수평 베기|가로 연속 3점 시 충격파 ATK×0.20
수직 낙하|세로 연속 3점 시 번개 ATK×0.20
삼각 결계|직각 삼각형 경로면 다음 피격 -30%
사각 요새|둘레 순서 경로 성공 시 최대 HP 10% 보호막
완성의 각인|8점 이상 성공 시 피해 +18%
균형의 각인|세 행·세 열 모두 포함 시 피해 +10%
역방향 각성|9번 시작 시 피해 +12%
시작점 축복|1번 시작 성공 시 HP +5
자동 관통 보너스|자동 포함 점당 피해 +5%(최대 +15%)
교차 연쇄|교차 2회 이상 시 ATK×0.30 추가타
완벽한 마무리|마지막 점이 5번이면 치명타 확정
별자리 공명|7점 이상 성공 시 적 TURN +1
지그재그 돌풍|방향 전환 4회 이상 시 ATK×0.25 추가 피해
짧은 일격|4점 이하 성공 시 V +0.07
황금 경로|황금점 통과 성공 시 +15G(층당 1회)
얼음 사선|나이트 포함 시 30% 확률 적 TURN +1
패턴 복사|15% 확률로 ATK×0.30 추가타
화상 부여|적중 후 3행동 동안 ATK×0.10 피해
맹독 칼날|성공당 독 +1(최대 3), 중첩당 ATK×0.05
연쇄 번개|25% 확률로 ATK×0.25 추가 피해
서리 일격|20% 확률 다음 강공격 피해 -25%
거인 사냥꾼|보스 대상 피해 +12%
처형자|적 HP 25% 이하일 때 피해 +20%
선제 타격|전투 첫 공격 피해 +20%
광전사의 분노|잃은 HP 10%당 피해 +2%(최대 +18%)
완벽주의자|HP 100%로 공격 시 피해 +12%
치명타 증폭|치명타 배율 1.5 → 1.75
날카로운 예감|기본 치명타 확률 +8%p
방어 분쇄|적중당 적 받는 피해 +2%(최대 +12%)
피의 대가|공격 성공마다 HP 5 소모, 피해 +15%
검기 증폭|장착 이펙트 W +0.03(최대 1.18)
유성 호출|일반 공격 5회 성공마다 메테오 ATK×0.50
암흑 참격|적 TURN 1이면 피해 +15%
폭발 마무리|초과 피해 15%를 다음 전투 첫 성공에 추가
이중 타격|20% 확률로 ATK×0.35 추가타
강타의 무게|ATK +2(상한), 기본 제한 시간 -0.3초
화염 폭풍|화상 적 대상 피해 +12%
신성한 빛|언데드·보스 대상 피해 +10%
용살자의 증표|드래곤 보스 격파 시 ATK +2(상한)
잔상 폭주|잔상 강화 및 추가 피해 ATK×0.15
음파 진동|적중 시 15% 확률 적 TURN +1
최후의 일격|HP 20% 이하로 공격 시 치명타 확정
콤보 방패|전투당 첫 미스에서 콤보 유지
콤보 가속|성공 시 15% 확률 콤보 +2
신속의 장화|남은 시간 50% 이상 성공 시 V +0.08
찰나의 집중|1초 미만 남기고 성공 시 피해 +18%
시간 왜곡|제한 시간 +0.7초
최소 시간 보장|시간 하한 4.0 → 4.5초
콤보 폭발|5콤보 배수마다 ATK×0.35 추가 피해
전설의 리듬|6콤보 이상 시 피해 +12%
완벽한 감각|PERFECT 시 다음 라운드 +0.5초
콤보 배율 강화|첫 2~5콤보 증가율 +0.05, C 상한 1.35
불씨 유지|보스전 1회 미스 시 콤보 절반 유지
광속 드래그|2초 이내 성공 시 치명타 +15%p
리듬 치유|4콤보 배수마다 HP +4
시간 정지|각 전투 첫 패턴 시간 +1.5초
콤보 금화|클리어 시 최종 콤보만큼 추가 G(최대 10)
고난도 보상|CRITICAL 이상 성공 시 피해 +12%
완만한 감소|콤보당 시간 감소 0.12 → 0.08초
백발백중|무실수 승리 시 최대/현재 HP +1(최대 +15)
아드레날린|8콤보 이상에서 받는 피해 -12%
완벽한 연격|8콤보 이상이면 화염·번개 각각 ATK×0.15
철벽 방패|매 전투 시작 시 20 피해 흡수 보호막
강공격 경감|TURN 0 강공격 피해 -35%
실수 무마|미스 반격 피해 -50%
흡혈의 송곳니|가한 피해 5% 회복(행동당 최대 10)
회피 본능|피격 시 20% 확률 피해 무효
가시 갑옷|받은 피해 50% 반사
불굴의 의지|런당 1회 치명상 시 HP 1로 생존 + 30% 회복
재생의 반지|전투 클리어 시 최대 HP 8% 회복
거인의 심장|최대 HP +40, 현재 HP +40
위기 탈출|HP 30% 이하가 되면 적 TURN +1(전투당 1회)
성수의 축복|모든 회복량 +30%
단단한 갑옷|받는 피해 -4(최소 1)
보스 방어막|보스전 첫 강공격 1회 무효
치유의 기도|성공 시 10% 확률 HP +10
반격의 방패|피격 직후 다음 공격 피해 +18%
황금 손|전투 골드 보상 +35%
단골 손님|상점 가격 -25%(퍽 제외)
황금 갑옷|보유 100G당 ATK +1(최대 +5)
보물 사냥꾼|보스 상자 전설의 검 가중치 2배
행운의 주사위|확률형 퍽·치명타 확률 +5%p
가이드 강조|목표 시작점·다음 점 강조
난이도 완화|콤보 승급 기준 3/6/10 → 6/10/15
턴 지연의 지팡이|일반 적 초기 TURN +1(최대 5)
상점 리롤|상점방 유료 카드 1회 리롤
경험의 서|보스 자동 성장 ATK +1 / 최대 HP +4 추가
상인과의 약속|상점방 유료 카드 리롤 +1회
미다스의 일격|PERFECT당 +5G(층당 최대 15G)
전직의 서|다른 직업 패시브 1개 획득
이중 상자|다음 보스 상자에서 2개 선택
던전의 지배자|활성 퍽 1개당 피해 +2%, 최대 HP +1`;
const PERKS=PK.split('\n').map((l,i)=>{const a=l.split('|');return{id:i+1,name:a[0],d:a[1],g:GR[i]};});
const GNAME={C:'일반',R:'희귀',E:'영웅',L:'전설'};
const MAXPERK=12;
const isGlyph=id=>id<=25||(id>=51&&id<=70);
const RELICS=[{id:'time',t:'모래시계',d:'기본 제한 시간 +0.5초'},{id:'rate',t:'콤보의 인장',d:'첫 2~5콤보 계수 +0.005'},{id:'gold',t:'황금 주머니',d:'골드 보상 +15%'},{id:'turn',t:'턴 지연 부적',d:'일반 적 초기 TURN +1'}];
const CURSES=[
 {id:'sword',t:'악마의 검',g:'공격 피해 +25%',c:'공격 성공마다 HP -3'},
 {id:'crown',t:'피의 왕관',g:'치명타 확률 +15%p',c:'최대 HP -25%'},
 {id:'glass',t:'부서진 모래시계',g:'속도 배율 +0.12',c:'기본 시간 -1초'},
 {id:'ring',t:'탐욕의 반지',g:'골드 +100%',c:'상점 가격 +25%'},
 {id:'eye',t:'심연의 눈',g:'교차 피해 +30%',c:'MEMORY 등장 +25%p'},
 {id:'heart',t:'광전사의 심장',g:'HP 30% 이하 피해 +25%',c:'받는 회복량 -50%'},
 {id:'pact',t:'죽음의 계약',g:'공격 피해 +25%',c:'다음 보스 격파까지 회복 불가'}
];
const priceOf=b=>Math.max(10,Math.round(b*(P(87)?.75:1)*(S.curses.includes('ring')?1.25:1)));

/* ---------- Pixel icons for cards / chests ---------- */
const ICON={
 sword:["......cc",".....cwc","....cwc.","k..cwc..",".kcwc...","..kc....",".kyk....","k..k...."],
 potion:["..kk....","..nn....",".kwwk...","krrrrk..","krwrrk..","krrrrk..",".kkkk...","........"],
 rune:["..kkkk..",".kiiiik.","kiwkkwik","kikiikik","kikiikik","kiwkkwik",".kiiiik.","..kkkk.."],
 gold:["..kkkk..",".kyyyyk.","kyywyyyk","kyyyyydk","kyyyyydk","kydyyddk",".kddddk.","..kkkk.."],
 skull:[".kkkkkk.","kwwwwwwk","kwkwwkwk","kwkwwkwk","kwwwwwwk",".kwkkwk.",".kwkwwk.","..kkkk.."],
 relic:["...kk...","..kyyk..",".kyiiyk.","kyiwiiyk","kyiiiiyk",".kyiiyk.","..kyyk..","...kk..."],
 heart:[".kk.kk..","krrkrrk.","krwrrrk.","krrrrrk.",".krrrk..","..krk...","...k....","........"]
};
const IPAL={k:PC.ink,c:PC.ice,w:PC.cream,y:PC.gold,n:PC.oak,r:PC.crimson,i:PC.violet,d:PC.goldD};
function drawIcon(cv,key){if(/^p\d+$/.test(key)){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);return drawPerkBadge(c,+key.slice(1),cv.width);}const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,cv.width,cv.height);const s=Math.floor(cv.width/8);spr(c,ICON[key],0,0,s,false,null,true,IPAL);}

/* ---------- Perk drawing ---------- */
const perkPool=(slot,tiers)=>PERKS.filter(p=>!S.acq.includes(p.id)&&!S.sold.includes(p.id)&&(slot==='any'||(slot==='glyph')===isGlyph(p.id))&&(!tiers||tiers.includes(p.g))&&!(p.g==='L'&&S.stage<=4));
function drawPerk(slot,tiers,avoid){
  if(S.perks.length>=MAXPERK)return null;
  const av=perkPool(slot,tiers).filter(p=>!(avoid||[]).includes(p.id));
  if(!av.length)return null;
  const synergistic=synergyPick(av);if(synergistic)return synergistic;
  const W={C:55,R:30,E:12,L:3};let tot=0;const w=av.map(p=>{tot+=W[p.g];return W[p.g];});
  let r=roll()*tot,i=0;while(i<av.length-1&&(r-=w[i])>=0)i++;
  return av[i];
}
const cPerk=(p,slot)=>({k:'perk',slot,icon:'p'+p.id,t:p.name,d:p.d,tag:GNAME[p.g]+' 퍽 · No.'+String(p.id).padStart(3,'0'),rar:p.g,perk:p});
const cAtk1=()=>({k:'atk1',slot:'공격',icon:'sword',t:'숫돌 연마',d:'ATK +1 (영구)',tag:'성장'});
const cTmpA=()=>({k:'tmpA',slot:'공격',icon:'sword',t:'날카로운 칼날',d:'다음 전투 피해 +8%',tag:'임시'});
const cTmpG=()=>({k:'tmpG',slot:'문양',icon:'rune',t:'문양 공명',d:'다음 전투 나이트·교차 포함 시 피해 +8%',tag:'임시'});
function cHeal(pct){const full=S.hp>=S.maxHp||S.noHeal;return full?{k:'supply',slot:'보급',icon:'gold',t:'보급 주머니',d:'+20G',tag:'보급'}:{k:'heal',pct,slot:'회복',icon:'potion',t:'치유의 물약',d:'최대 HP '+Math.round(pct*100)+'% 회복',tag:'회복'};}
function cRelic(){const o=RELICS.filter(r=>S.rel[r.id]<2);if(!o.length)return null;const r=o[rand(o.length)];return{k:'relic',slot:'유물',icon:'relic',t:r.t,d:r.d+' ('+S.rel[r.id]+'/2)',tag:'유물',rel:r,rar:'R'};}
function cCurse(){const o=CURSES.filter(c=>!S.curses.includes(c.id));if(!o.length)return null;const c=o[rand(o.length)];return{k:'curse',slot:'저주',icon:'skull',t:c.t,d:'<em class="g">+ '+c.g+'</em><em class="b">- '+c.c+'</em>',tag:'저주 카드',cu:c,rar:'X'};}
function cPaid(){
  const o=[];
  const ap=priceOf(90+30*S.buys.atk);if(atkE()<atkCap())o.push({k:'buyAtk',slot:'상점',icon:'sword',t:'명장의 담금질',d:'ATK +2 (영구)',price:ap});
  if(S.hp<S.maxHp&&!S.noHeal)o.push({k:'buyHeal',slot:'상점',icon:'potion',t:'고급 물약',d:'최대 HP 35% 회복',price:priceOf(50)});
  const p=S.perks.length<MAXPERK&&drawPerk('any',['C','R']);if(p)o.push(Object.assign(cPerk(p,'상점'),{price:p.g==='R'?550:300}));
  const c=o[rand(o.length)]||{k:'buyHeal',slot:'상점',icon:'potion',t:'고급 물약',d:'최대 HP 35% 회복',price:priceOf(50)};
  c.tag=c.price+'G';c.paid=1;return c;
}
/* left / middle / right per room */
function buildReward(mode){
  const used=[];const pk=(slot,tiers)=>{const p=drawPerk(slot,tiers,used);if(p)used.push(p.id);return p;};
  let L,Mi,R;
  if(mode==='boss'){const p=pk('attack',['R','E'])||pk('attack');L=p?cPerk(p,'공격'):cAtk1();}
  else if(mode==='elite'){const p=pk('attack');L=p?cPerk(p,'공격'):cTmpA();}
  else if(mode==='curse'){const p=pk('attack');L=p?cPerk(p,'공격'):cTmpA();}
  else{const r=roll(),p=r<.55?pk('attack'):null;L=p?cPerk(p,'공격'):(r<.75&&atkE()<atkCap()?cAtk1():cTmpA());}
  /* v5.1: the middle slot is no longer always a potion — perks show up more, healing less */
  {const r=roll(),p=mode!=='shop'&&r<.35&&S.perks.length<MAXPERK?pk('any',['C','R']):null;
   Mi=p?cPerk(p,'행운'):r<.5?{k:'supply',slot:'보급',icon:'gold',t:'보급 주머니',d:'+20G',tag:'보급'}:cHeal(.20);}
  if(mode==='boss'){const p=roll()<.5?pk('glyph',['R','E']):null;R=p?cPerk(p,'문양'):(cRelic()||(pk('glyph')&&cPerk(PERKS[used[used.length-1]-1],'문양'))||cTmpG());}
  else if(mode==='curse')R=cCurse()||cTmpG();
  else if(mode==='shop')R=cPaid();
  else if(mode==='elite'){const p=pk('glyph');R=p?cPerk(p,'문양'):cTmpG();}
  else{const p=roll()<.6?pk('glyph'):null;R=p?cPerk(p,'문양'):cTmpG();}
  if(S.stage===1&&!S.daily&&S.perks.length<MAXPERK){
    const options=perkPool('glyph').filter(p=>evolutionOf(p.id));
    if(options.length)R=cPerk(options[rand(options.length)],'문양');
  }
  return[L,Mi,R];
}
/* v5.2 battle stars (stage-clear rating): win, no damage, no mistakes. Every 9 stars pays a bonus. */
function battleStars(){
  const st=1+(S.stageHurt?0:1)+(S.stageMiss?0:1);
  const before=S.stars||0;S.stars=before+st;
  const bonus=Math.floor(S.stars/9)-Math.floor(before/9);
  if(bonus>0){S.gold+=60*bonus;S.starBonus=60*bonus;}else S.starBonus=0;
  return st;
}
function rewardModal(mode){
  if(S.post)S.post.phase='reward';
  S.lastStars=battleStars();metaBattleWon(S.lastStars,mode);
  S.rw={mode,cards:buildReward(mode),sel:-1,claimed:false,reroll:mode==='shop'?Number(P(94))+Number(P(96)):0};
  saveRun();renderReward();
}
function cardHtml(c,i,sel){
  const cant=c.paid&&S.gold<c.price;
  return '<button class="rcard'+(sel===i?' sel':'')+(sel>=0&&sel!==i?' dim':'')+(c.rar?' r'+c.rar:'')+(c.paid?' paid':'')+'" data-a="rpick" data-i="'+i+'" aria-pressed="'+(sel===i)+'" aria-label="'+c.slot+' '+c.t+'"><em class="slot">'+c.slot+'</em><canvas width="40" height="40" data-ic="'+c.icon+'"></canvas><b>'+c.t+'</b><span>'+c.d+'</span>'+(c.perk&&synergyLine(c.perk.id)?'<strong class="synergy">'+synergyLine(c.perk.id)+'</strong>':'')+'<i class="tag'+(c.paid?' price':'')+(cant?' short':'')+'">'+(c.paid?c.price+'G':(c.tag||'무료'))+'</i>'+(sel===i?'<i class="chk">✔</i>':'')+'</button>';
}
function renderReward(){
  const r=S.rw,sel=r.sel,c=sel>=0?r.cards[sel]:null;
  const title={normal:'전투 승리',elite:'정예 격파',curse:'저주방 돌파',shop:'상점방',boss:'보스 보상'}[r.mode];
  let btn;
  if(!c)btn=B('rok','disabled','카드를 선택하세요','go');
  else if(c.paid)btn=B('rok',S.gold<c.price?'disabled':'',S.gold<c.price?(c.price-S.gold)+'G 부족':'구매 '+c.price+'G','go');
  else btn=B('rok','','획득','go');
  const ls=S.lastStars||1,stars='<p class="gold">'+'★'.repeat(ls)+'<small>'+'☆'.repeat(3-ls)+'</small></p><p class="hint">승리 · 무피격 · 무실수 — 별 '+(S.stars||0)+'개'+(S.starBonus?' · 별 보상 +'+S.starBonus+'G':' (9개마다 +60G)')+'</p>';
  const sub=stars+(S.lastGrowth&&r.mode==='boss'?'<p class="growth">'+S.lastGrowth+'</p>':'')+'<p class="sm">+'+(S.lastGold||0)+'G 획득 · 보유 <b class="num gold">'+S.gold+'G</b> · 퍽 '+S.perks.length+'/'+MAXPERK+'</p>';
  openModal('<h2>'+title+'</h2>'+sub+'<p class="hint">세 장 중 하나만 획득합니다'+(r.mode==='shop'?' · 오른쪽은 유료 카드':'')+'</p><div class="rcards">'+r.cards.map((x,i)=>cardHtml(x,i,sel)).join('')+'</div>'+btn+(r.reroll&&r.cards[2].paid?B('rroll','','유료 카드 리롤 ('+r.reroll+'회)'):''),true);
  mbox.querySelectorAll('canvas[data-ic]').forEach(cv=>drawIcon(cv,cv.dataset.ic));
}
function grantCard(c){
  if(c.k==='perk'){takePerk(c.perk);missionProgress('perks');}
  else if(c.k==='atk1')addAtk(1);
  else if(c.k==='tmpA')S.tmpAtk=1;
  else if(c.k==='tmpG')S.tmpGlyph=1;
  else if(c.k==='heal')heal(Math.round(S.maxHp*c.pct));
  else if(c.k==='supply')S.gold+=20;
  else if(c.k==='relic')S.rel[c.rel.id]++;
  else if(c.k==='curse')takeCurse(c.cu);
  else if(c.k==='buyAtk'){addAtk(2);S.buys.atk++;}
  else if(c.k==='buyHeal')heal(Math.round(S.maxHp*.35));
}
ACT.rpick=i=>{if(!S.rw||S.rw.claimed)return;S.rw.sel=+i;sfx.click();renderReward();};
ACT.rroll=()=>{if(!S.rw||!S.rw.reroll)return;S.rw.reroll--;S.rw.cards[2]=cPaid();S.rw.sel=-1;saveRun();sfx.click();renderReward();};
ACT.rok=()=>{
  const r=S.rw;if(!r||r.claimed||r.sel<0)return;
  const c=r.cards[r.sel];
  if(c.paid){if(S.gold<c.price)return;S.gold-=c.price;}
  r.claimed=true;grantCard(c);sfx.pick();updateHUD();S.rw=null;if(S.post)S.post.phase='done';saveRun();
  mbox.querySelector('.rcard.sel')&&mbox.querySelector('.rcard.sel').classList.add('got');
  const cur=S;setTimeout(()=>{if(S===cur)runQ();},380);
};

/* ---------- Boss chest: 3 horizontal, gold outline, confirm, open ---------- */
const SWORD={k:'sword',t:'전설의 검',d:'ATK +3(상한) · 첫 공격 피해 +10%',rare:1,icon:'sword'};
const COMMON=[{k:'g80',t:'금화 주머니',d:'+80G',icon:'gold'},{k:'h25',t:'회복 물약',d:'HP 25% 회복',icon:'potion'},{k:'a2',t:'숫돌',d:'ATK +2(상한)',icon:'sword'}];
function effItem(){const o=EFF[S.cls].filter(e=>e.id!==S.eff),e=o[rand(o.length)];return{k:'eff',t:'이펙트: '+e.name,d:e.desc,rare:1,icon:'rune',eff:e.id};}
function rareItem(){const w=P(89)?2:1;return roll()<w/(w+1)?Object.assign({},SWORD):effItem();}
function applyChest(it){
  if(it.k==='sword'){addAtk(3);S.sword=true;}
  else if(it.k==='eff')S.eff=it.eff;
  else if(it.k==='g80')S.gold+=80;
  else if(it.k==='h25')heal(Math.round(S.maxHp*.25));
  else if(it.k==='a2')addAtk(2);
}
function chestModal(treasure){
  const r=rand(3);
  const cs=treasure?shuffle(COMMON.slice()).map(x=>Object.assign({},x)):[0,1,2].map(k=>k===r?rareItem():Object.assign({},COMMON[rand(3)]));
  const max=!treasure&&S.dbl?2:1;
  if(!treasure&&S.dbl){S.spent99=true;S.dbl=0;}
  if(S.post)S.post.phase='chest';
  S.ch={items:cs,max,sel:[],open:false,treasure:!!treasure};
  saveRun();renderChest();
}
function treasureModal(){S.q=[advance];chestModal(true);}
function renderChest(){
  const c=S.ch,o=c.open;
  const head=c.treasure?'<h2>보물방</h2><p class="sm">상자 1개를 고르세요</p>':'<h2>보스 격파!</h2><p class="growth">'+(S.lastGrowth||'')+'</p><p class="sm">+'+(S.lastGold||0)+'G · 보물상자 '+c.max+'개 선택</p>';
  const btn=o?B('chok2','','통합 보상으로 →','go'):B('chok',c.sel.length===c.max?'':'disabled',c.sel.length===c.max?'열기':'상자를 선택하세요 ('+c.sel.length+'/'+c.max+')','go');
  openModal(head+'<div class="chests">'+c.items.map((it,i)=>{const s=c.sel.includes(i);return '<button class="chest'+(s?' sel':'')+(c.sel.length&&!s?' dim':'')+(o?' open':'')+(o&&s&&it.rare?' rare':'')+'" data-a="chest" data-i="'+i+'" '+(o?'disabled':'')+' aria-pressed="'+s+'"><canvas width="56" height="40"></canvas>'+(s?'<i class="chk">✔ 선택됨</i>':'')+'<span>'+(o&&s?'<b>'+it.t+'</b>'+it.d+(it.rare?'<em class="rare">희귀</em>':'<em>일반</em>'):'?')+'</span></button>';}).join('')+'</div>'+btn,true);
  mbox.querySelectorAll('.chest canvas').forEach((cv,i)=>{const x=cv.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,56,40);spr(x,o&&c.sel.includes(i)?SPR.chestOpen:SPR.chest,0,6,4,false,null,true);});
}
ACT.chest=i=>{const c=S.ch;if(!c||c.open)return;i=+i;const k=c.sel.indexOf(i);if(k>=0)c.sel.splice(k,1);else{if(c.sel.length>=c.max)c.sel.shift();c.sel.push(i);}sfx.click();renderChest();};
ACT.chok=async()=>{
  const c=S.ch;if(!c||c.open||c.sel.length!==c.max)return;
  c.open=true;c.sel.forEach(i=>applyChest(c.items[i]));saveRun();
  mbox.querySelectorAll('.chest.sel').forEach(b=>b.classList.add('opening'));sfx.open();
  await sleep(350);if(!S||!S.ch)return;
  renderChest();updateHUD();
};
ACT.chok2=()=>{S.ch=null;runQ();};

/* ---------- Events (no combat) ---------- */
const EVENTS=['altar','scholar','well','cchest','knight','seal','forge','door'];
function eventModal(){
  let id;do id=EVENTS[rand(EVENTS.length)];while(id===S.lastEv);
  S.lastEv=id;S.ev={id,win:roll()<.5};
  S.q=[advance];saveRun();
  renderEvent();
}
function renderEvent(){
  const e=S.ev,g=S.gold;let t='',h='',o=[];
  const opt=(i,l,ok)=>B('evt','data-i="'+i+'" '+(ok===false?'disabled':''),l);
  if(e.id==='altar'){t='악마의 제단';h='최대 HP 15를 바치면 희귀 퍽 1개.';o=[opt('pay','최대 HP -15 → 희귀 퍽',S.maxHp>25&&S.perks.length<MAXPERK),opt('leave','떠나기')];}
  else if(e.id==='scholar'){t='떠도는 연구자';h='룬 수수께끼를 풀면 50G.';o=[opt('pz','수수께끼 풀기'),opt('leave','떠나기')];}
  else if(e.id==='well'){t='오래된 우물';h='HP 20% 회복, 또는 40G를 던져 유물 1개.';o=[opt('heal','HP 20% 회복',!S.noHeal),opt('relic','40G → 유물',g>=40&&RELICS.some(r=>S.rel[r.id]<2)),opt('leave','떠나기')];}
  else if(e.id==='cchest'){t='저주 보물상자';h='저주 카드 1장을 받아들인다. 이득과 대가가 함께 온다.';o=[opt('curse','열어보기',CURSES.some(c=>!S.curses.includes(c.id))),opt('leave','떠나기')];}
  else if(e.id==='knight'){t='부상당한 기사';h='30G를 주면 다음 전투 첫 공격에 ATK×0.5 추가 피해.';o=[opt('pay','30G 건네기',g>=30),opt('leave','떠나기')];}
  else if(e.id==='seal'){t='위험한 봉인';h='25G를 걸면 50% 확률로 50G. (게임 내 골드만)';o=[opt('pay','25G 걸기 · 50%',g>=25),opt('leave','안전하게 지나가기')];}
  else if(e.id==='forge'){t='버려진 대장간';h='ATK +1(상한) 또는 HP 20% 회복.';o=[opt('atk','ATK +1',atkE()<atkCap()),opt('heal','HP 20% 회복',!S.noHeal)];}
  else{t='심연의 문';h='다음 전투에 저주 기믹 1개 추가, 대신 골드 ×1.5.';o=[opt('pay','문을 연다'),opt('leave','거절')];}
  openModal('<h2>'+t+'</h2><p class="say">'+h+'</p>'+o.join(''));
}
function evtDone(msg){S.outcome=msg;updateHUD();saveRun();openModal('<h2>결과</h2><p class="say">'+msg+'</p>'+B('leave','','계속','go'));}
function takeCurse(c){
  S.curses.push(c.id);
  if(c.id==='crown'){S.maxHp=Math.max(1,Math.round(S.maxHp*.75));S.hp=Math.min(S.hp,S.maxHp);}
  if(c.id==='pact')S.noHeal=true;
}
function curseModal(){
  const o=S.cursePick||shuffle(CURSES.filter(c=>!S.curses.includes(c.id))).slice(0,1);
  if(!o.length)return runQ();
  S.cursePick=o;saveRun();
  openModal('<h2 class="cur">저주 카드</h2><p class="sm">이득과 대가를 함께 받습니다</p>'+o.map((c,i)=>B('curse','data-i="'+i+'"','<b>'+c.t+'</b><em class="g">+ '+c.g+'</em><em class="b">- '+c.c+'</em>')).join('')+B('leave','','떠나기'));
}
function victoryModal(){
  sto('patternDungeonClear',1);
  openModal('<h2 class="gold">VICTORY!</h2><p class="say">던전의 지배자를 쓰러뜨렸습니다.<br>처치 '+S.kills+' · 런 최고 콤보 '+(S.runBest||0)+'</p>'+B('leave','','안전 방으로','go'));
}
Object.assign(ACT,{
  leave:()=>{S.outcome=null;S.cursePick=null;S.ev=null;runQ();},
  evt:i=>{
    const e=S.ev;if(!e)return;
    if(i==='leave'){S.ev=null;return runQ();}
    if(e.id==='altar'&&i==='pay'){const p=drawPerk('any',['R']);if(!p)return evtDone('받을 수 있는 퍽이 없습니다.');S.maxHp-=15;S.hp=Math.min(S.hp,S.maxHp);takePerk(p);S.ev=null;return evtDone('획득: '+p.name);}
    if(e.id==='scholar'&&i==='pz'){const E=genPath(2,[])||[0,4,8,5];return pzOpen({title:'룬 수수께끼',steps:[{target:E,show:E,text:'연구자가 그린 룬을 그대로 이으세요. (시간 제한 없음)'}],onDone:()=>{S.gold+=50;S.ev=null;evtDone('정답! +50G');},onClose:()=>{S.ev=null;runQ();}});}
    if(e.id==='well'){if(i==='heal'){heal(Math.round(S.maxHp*.2));S.ev=null;return evtDone('HP를 회복했습니다.');}if(i==='relic'){const o=RELICS.filter(r=>S.rel[r.id]<2),r=o[rand(o.length)];if(!r)return;S.gold-=40;S.rel[r.id]++;S.ev=null;return evtDone('유물: '+r.t);}}
    if(e.id==='cchest'&&i==='curse'){S.ev=null;return curseModal();}
    if(e.id==='knight'&&i==='pay'){S.gold-=30;S.nextFirst=.5;S.ev=null;return evtDone('다음 전투 첫 공격이 강해집니다.');}
    if(e.id==='seal'&&i==='pay'){S.gold-=25;const w=e.win;S.ev=null;if(w){S.gold+=50;return evtDone('성공! +50G');}return evtDone('봉인이 깨지지 않았습니다.');}
    if(e.id==='forge'){S.ev=null;if(i==='atk'){addAtk(1);return evtDone('ATK +1');}heal(Math.round(S.maxHp*.2));return evtDone('HP를 회복했습니다.');}
    if(e.id==='door'&&i==='pay'){S.doorNext=true;S.ev=null;return evtDone('다음 전투에 저주 기믹이 더해지고 골드가 늘어납니다.');}
  },
  curse:i=>{const c=S.cursePick[i];if(!c)return;takeCurse(c);S.cursePick=null;sfx.warn();updateHUD();runQ();},
  endless:()=>{advance();},
  retry:()=>{closeModal();showSelect();},
  yes:()=>{closeModal();clearSave();if(S.daily){showTitle();dailyMenu();}else showSelect();},
  no:()=>{closeModal();}
});
function takePerk(p){
  if(!p||S.acq.includes(p.id)||S.perks.length>=MAXPERK)return;
  const id=p.id;S.perks.push(id);S.acq.push(id);
  const recipe=evolutionOf(id);
  if(recipe&&evolved(recipe.id)&&!S.seenBuilds.includes(recipe.id)){
    S.seenBuilds.push(recipe.id);showBanner('진화 · '+recipe.name);
  }
  if(id===44)S.gain44=addAtk(2);
  else if(id===79){S.maxHp+=40;S.hp=Math.min(S.maxHp,S.hp+40);}
  else if(id===98){const o=['sword','mage','bard','rogue'].filter(k=>k!==S.cls);S.trait=o[rand(o.length)];if(S.trait==='sword'){S.maxHp+=12;S.hp+=12;}if(S.trait==='mage')S.gain98=addAtk(2);}
  else if(id===99)S.dbl=1;
  if(id===100){S.maxHp+=S.perks.length;S.hp+=S.perks.length;}
  else if(P(100)){S.maxHp+=1;S.hp+=1;}
  updateHUD();
}
mbox.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled||b.dataset.t!==String(mt))return;
  ensureAudio();
  const a=b.dataset.a;
  if(a!=='rpick'&&a!=='chest')sfx.click();
  if(ACT[a])ACT[a](b.dataset.i);
});
/* keyboard: arrows move selection, Enter confirms (reward / chest) */
document.addEventListener('keydown',e=>{
  if(!modalOn||!S)return;
  if(S.rw&&!S.rw.claimed&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){S.rw.sel=Math.max(0,Math.min(2,(S.rw.sel<0?1:S.rw.sel)+(e.key==='ArrowLeft'?-1:1)));renderReward();e.preventDefault();}
  else if(S.ch&&!S.ch.open&&S.ch.max===1&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){const c=S.ch,cur=c.sel[0]===undefined?1:c.sel[0];c.sel=[Math.max(0,Math.min(2,cur+(e.key==='ArrowLeft'?-1:1)))];renderChest();e.preventDefault();}
  else if(e.key==='Enter'){if(S.rw)ACT.rok();else if(S.ch)(S.ch.open?ACT.chok2:ACT.chok)();}
});
