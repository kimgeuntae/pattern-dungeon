/* =========================================================
   meta.js — v5.2 long-term progression (stage-RPG structure):
   · best stars per floor (win / no damage / no mistakes)
   · chapter star chests (every 10 floors = one chapter, 30 stars max)
   · star shards: a persistent wallet earned in the field, spent at
     the shard exchange (merchant) on run boosts
   · daily missions (3 per day, refreshed by local date)
   No paid currency of any kind.
   ========================================================= */
const META_KEY='patternDungeonMetaV1';
function readMeta(){
  let m=null;try{m=JSON.parse(localStorage.getItem(META_KEY)||'null');}catch(e){}
  m=m&&typeof m==='object'?m:{};
  m.floor=m.floor||{};m.chest=m.chest||{};m.shards=m.shards||0;m.startGold=m.startGold||0;m.daily=m.daily||null;
  return m;
}
function writeMeta(m){try{localStorage.setItem(META_KEY,JSON.stringify(m));}catch(e){}}
const CHAPTERS=[
  {n:'1장 · 잿빛 갱도',f:1},{n:'2장 · 버려진 광맥',f:11},{n:'3장 · 얼어붙은 회랑',f:21},{n:'4장 · 용암 심연',f:31},{n:'5장 · 끝없는 심연',f:41}
];
const CHEST_STEPS=[[10,'별조각 3개',m=>{m.shards+=3;}],[20,'별조각 5개',m=>{m.shards+=5;}],[30,'시작 골드 +20 (영구)',m=>{m.startGold+=20;m.shards+=5;}]];
const chapterStars=(m,ci)=>{let t=0;for(let f=CHAPTERS[ci].f;f<CHAPTERS[ci].f+10;f++)t+=m.floor[f]||0;return t;};
/* ---------- daily missions ---------- */
const DAILY_POOL=[
  {id:'floors',t:'전투 5회 승리',goal:5},
  {id:'stars3',t:'★3 전투 2회',goal:2},
  {id:'shards',t:'전투 승리로 별조각 3개 획득',goal:3},
  {id:'combo',t:'콤보 8 이상으로 전투 승리',goal:1},
  {id:'perks',t:'퍽 3개 획득',goal:3},
  {id:'boss',t:'보스 1회 처치',goal:1}
];
function todayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function dailyState(m){
  const k=todayKey();
  if(!m.daily||m.daily.day!==k){
    let h=0;for(const ch of k)h=(h*31+ch.charCodeAt(0))>>>0;
    const pool=DAILY_POOL.slice(),pick=[];
    while(pick.length<3){h=(h*1103515245+12345)>>>0;pick.push(pool.splice(h%pool.length,1)[0]);}
    m.daily={day:k,tasks:pick.map(t=>({id:t.id,p:0,done:false})),bonus:false};
  }
  return m.daily;
}
function missionProgress(id,n=1){
  if(!S||S.daily)return;
  const m=readMeta(),d=dailyState(m);let changed=false;
  d.tasks.forEach(t=>{if(t.id===id&&!t.done){const g=DAILY_POOL.find(q=>q.id===id).goal;t.p=Math.min(g,t.p+n);changed=true;}});
  if(changed)writeMeta(m);
}
/* ---------- hooks called from battle / village ---------- */
function metaBattleWon(stars,mode){
  if(!S||S.daily)return;
  const m=readMeta(),f=S.stage;
  if((m.floor[f]||0)<stars)m.floor[f]=stars;
  writeMeta(m);
  metaShard();missionProgress('floors');
  if(stars===3)missionProgress('stars3');
  if(S.combo>=8)missionProgress('combo');
  if(mode==='boss')missionProgress('boss');
}
function metaShard(){
  const m=readMeta();m.shards++;writeMeta(m);
  missionProgress('shards');
}
/* ---------- screens (modal markup, painted by ui/modal.js) ---------- */
function starText(n){return '★'.repeat(n)+'☆'.repeat(3-n);}
function worldMap(back){
  const m=readMeta(),best=getBestStage();
  const items=CHAPTERS.map((ch,ci)=>{
    const st=chapterStars(m,ci),open=best>=ch.f||ci===0;
    if(!open)return '<li class="q0"><b>'+ch.n+'</b><span>잠김 · 최고 '+ch.f+'층 도달 시 공개</span></li>';
    let floors='';for(let f=ch.f;f<ch.f+10;f++)floors+=(f-ch.f===5?'<br>':'')+f+'F '+starText(m.floor[f]||0)+'  ';
    const chests=CHEST_STEPS.map(([need,label],si)=>{
      const key=ci+':'+si,got=m.chest[key];
      return got?'<em>✓ '+need+'★ '+label+'</em>':(st>=need?B('mchest','data-i="'+key+'"','상자 열기 · '+need+'★ '+label,'gold'):'<em>'+need+'★ '+label+'</em>');
    }).join('');
    return '<li class="q'+(st>=30?3:st>0?1:0)+'"><b>'+ch.n+' — ★ '+st+'/30</b><span>'+floors+'</span>'+chests+'</li>';
  }).join('');
  openModal('<h2>모험 지도</h2><p class="sm">층마다 최고 별 기록이 남습니다. 승리 · 무피격 · 무실수 = ★3<br>챕터 별을 모아 상자를 여세요. 보유 별조각 <b class="gold">'+m.shards+'</b></p><ul class="qlog">'+items+'</ul>'+B(back||'close','','돌아가기','go'),true);
}
ACT.mchest=key=>{
  const m=readMeta();if(m.chest[key])return;
  const [ci,si]=key.split(':').map(Number),step=CHEST_STEPS[si];
  if(chapterStars(m,ci)<step[0])return;
  m.chest[key]=1;step[2](m);writeMeta(m);sfx.coin&&sfx.coin();worldMap('close');
};
function missionsModal(){
  const m=readMeta(),d=dailyState(m);writeMeta(m);
  const rows=d.tasks.map((t,i)=>{
    const q=DAILY_POOL.find(x=>x.id===t.id),full=t.p>=q.goal;
    return '<li class="q'+(t.done?3:full?2:1)+'"><b>'+q.t+'</b><span>진행 '+t.p+' / '+q.goal+' · 보상 별조각 2개</span>'+(t.done?'<em>✓ 수령 완료</em>':full?B('mclaim','data-i="'+i+'"','보상 받기','gold'):'')+'</li>';
  }).join('');
  const all=d.tasks.every(t=>t.done);
  openModal('<h2>일일 임무</h2><p class="sm">'+d.day+' · 매일 자정에 새 임무 3개가 열립니다<br>보유 별조각 <b class="gold">'+m.shards+'</b></p><ul class="qlog">'+rows+'</ul>'+
    (d.bonus?'<p class="hint">모든 임무 완료 보너스를 받았습니다.</p>':all?B('mbonus','','전체 완료 보너스 · 별조각 3개','gold'):'<p class="hint">세 임무를 모두 완료하면 별조각 3개 추가</p>')+B('close','','닫기','go'));
}
ACT.mclaim=i=>{const m=readMeta(),d=dailyState(m),t=d.tasks[+i];if(!t||t.done)return;const q=DAILY_POOL.find(x=>x.id===t.id);if(t.p<q.goal)return;t.done=true;m.shards+=2;writeMeta(m);sfx.coin&&sfx.coin();missionsModal();};
ACT.mbonus=()=>{const m=readMeta(),d=dailyState(m);if(d.bonus||!d.tasks.every(t=>t.done))return;d.bonus=true;m.shards+=3;writeMeta(m);sfx.coin&&sfx.coin();missionsModal();};
/* shard exchange — sold by the merchant in the village */
const EXCH=[
  {k:'potion',c:3,t:'고급 물약',d:'최대 HP 35% 회복',ok:()=>S.hp<S.maxHp&&!S.noHeal,go:()=>heal(Math.round(S.maxHp*.35))},
  {k:'perk',c:5,t:'무작위 퍽',d:'일반·희귀 퍽 1개',ok:()=>S.perks.length<MAXPERK,go:()=>{const p=drawPerk('any',['C','R']);if(p){takePerk(p);missionProgress('perks');}}},
  {k:'atk',c:8,t:'별빛 숫돌',d:'ATK +1 (이번 런)',ok:()=>atkE()<atkCap(),go:()=>addAtk(1)}
];
ACT.exchange=exchangeModal;
ACT.backSafe=()=>safeRoom(true);
ACT.trade=i=>exchangeBuy(+i);
function exchangeModal(){
  const m=readMeta();
  openModal('<h2>별조각 교환소</h2><p>보유 별조각 '+m.shards+'개</p>'+
    EXCH.map((e,i)=>B('trade','data-i="'+i+'" '+(m.shards<e.c||!e.ok()?'disabled':''),e.t+' · '+e.d+'<br>별조각 '+e.c+'개')).join('')+B('backSafe','','안전 방으로'));
}
function exchangeBuy(i){
  const e=EXCH[i],m=readMeta();if(!e||m.shards<e.c||!e.ok())return;
  m.shards-=e.c;writeMeta(m);e.go();sfx.coin&&sfx.coin();updateHUD();saveRun();exchangeModal();
}
