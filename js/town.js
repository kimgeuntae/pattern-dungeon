/* ---------- Panels & dialogs ---------- */
function panel(title,html,who){
  openModal((who?'<div class="por"><canvas width="48" height="56"></canvas><div><b>'+who.name+'</b><small>잿불골</small></div></div>':'<h2>'+title+'</h2>')+html);
  S.vclose=true;mbox.classList.add('sheet');
  if(who){const cv=mbox.querySelector('.por canvas');if(cv){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;if(atlas(c,'villagers',NPCS.indexOf(who),0,4,48))return;spr(c,SPR[who.spr||'hero'],6,6,3,false,null,false,who.pal);}}
}
const Bv=(code,label,dis,cls)=>B('v','data-i="'+code+'" '+(dis?'disabled':''),label,cls);
function say(id,text,choices){
  const n=NPCS.find(x=>x.id===id);
  panel('',' <p class="say">'+text+'</p>'+choices.map(c=>Bv(c[0],c[1],c[2])).join('')+Bv('close','떠나기'),n);
}
const rdQ=k=>S.qs[k]||0;
const QD={
 q1:{n:'촌장의 돌문',npc:'ethan',un:()=>true,rw:'40G',steps:()=>[{target:[0,1,4,7,8],text:'게시판 단서: 북서(1)에서 한 칸 동쪽, 두 번 남쪽, 한 칸 동쪽. (시간 제한 없음)'}],pay:()=>{S.gold+=40;return '40G를 받았습니다.';}},
 q2:{n:'모루의 울림',npc:'bran',un:()=>true,rw:'ATK +1',steps:()=>[{target:[6,4,2,5,8],flash:true,text:'모루가 빛나는 순서를 기억해 같은 순서로 이으세요. (재생 1회 무료)'}],pay:()=>{addAtk(1);return 'ATK +1 (런 성장)';}},
 q3:{n:'사라진 룬',npc:'lia',un:()=>true,rw:'50G',steps:()=>[{target:[1,3,7,5,2],reveal:2,limit:8,keep:true,text:'룬이 2초간 나타났다 사라집니다. 8초 안에 복원하세요. (첫 점 2는 남습니다)'}],pay:()=>{S.gold+=50;return '50G를 받았습니다.';}},
 q4:{n:'경비병의 잃어버린 표식',npc:'loen',un:()=>true,rw:'30G',flags:['f','w','g'],steps:()=>[{target:[2,5,8,4,0],text:'분수: 좌상단→중앙 / 창고: 우하단→중앙우측 / 초소: 우상단까지. 로언: "거꾸로 읽어라."'}],pay:()=>{S.gold+=30;return '30G를 받았습니다.';}},
 q5:{n:'검은 거래의 증표',npc:'mu',un:()=>S.maxExit>=10,rw:'희귀 퍽 1장(2택1)',steps:()=>[{target:[2,1,4,7,6],show:[0,1,4,7,8],axis:true,text:'좌우 반전 축 기준으로 목표 1-2-5-8-9를 반전해 입력하세요. (1/2)'},{target:[8,5,4,1,0],show:[6,3,4,1,2],axis:true,text:'목표 7-4-5-2-3을 좌우 반전해 입력하세요. (2/2)'}],pay:'q5'},
 q6:{n:'심연의 봉인',npc:'ethan',un:()=>S.maxExit>=20,rw:'100G + 유물 1개',steps:()=>[{target:[2,5,4,3,6],show:[0,1,4,7,8],rot:true,text:'목표 1-2-5-8-9를 시계 방향 90° 회전한 경로를 입력하세요. (1/2)'},{target:[0,1,2,5,8,7],show:[0,1,2,5,8,7],frozen:[4],text:'5번이 봉쇄되었습니다. 테두리를 따라 1-2-3-6-9-8을 이으세요. (2/2)'}],pay:()=>{S.gold+=100;const o=RELICS.filter(r=>S.rel[r.id]<2),r=o[rand(o.length)];if(r){S.rel[r.id]++;return '100G와 유물 ['+r.t+']을 받았습니다.';}return '100G를 받았습니다.';}}
};
function qOpts(id){
  const o=[];
  Object.keys(QD).forEach(k=>{
    const q=QD[k];if(q.npc!==id||!q.un())return;
    const st=rdQ(k);
    if(st===0)o.push(['q:'+k+':accept','[퀘스트] '+q.n+' 수락']);
    else if(st===1)o.push(['q:'+k+':puzzle','[퍼즐] '+q.n]);
    else if(st===2)o.push(['q:'+k+':report','[완료 보고] '+q.n]);
  });
  return o;
}
const STORY={
 ethan:{story:'잿불골은 폐광 위에 세워진 마을이지. 열 층마다 비상구가 열린다는 소문이 있다네.'},
 bran:{anvil:'모루 소리는 순서대로 울려야 해. 급하게 내리치면 쇠가 운다네.'},
 mira:{legend:'옛날에 마지막 층에서 돌아온 사람이 있었대요. 다만 아무도 그 이름을 기억하지 못해요.'},
 mu:{who:'이름? 이미 팔았지. 대신 너의 기억을 비싸게 사 주겠다.'},
 loen:{exit:'열 층마다 비상구가 열려. 보스를 쓰러뜨리고 보상을 다 받은 뒤에야 안전 방에서 마을로 돌아올 수 있다. 전투 중에는 도망칠 수 없어.'}
};
function talk(id){
  const ex=S.maxExit,ex2=S.maxExit>=20;
  const C1=qOpts(id);
  if(id==='ethan')return say(id,ex>=10?'첫 비상구를 열었군. 돌아온 것은 패배가 아니네.':'여행자여, 저 폐광 아래엔 오래된 문이 있지. 서두르지 말고 손끝을 단련하게.',C1.concat([['say:ethan:story','[마을 이야기]']]));
  if(id==='bran')return say(id,ex2?'그 흠집은 심연의 것이군. 손질해 주지.':'쇳소리를 따라 룬을 이어 봐. 검은 힘보다 타이밍이 먼저지.',[['forge:open','[공격 강화]']].concat(C1,[['say:bran:anvil','[모루 이야기]']]));
  if(id==='mira')return say(id,S.hp>=S.maxHp?'오늘은 차만 마셔도 되겠어.':'여기서는 몬스터도 시간도 널 쫓지 않아. 지친 몸을 쉬어 가.',[['inn:open','[유료 휴식]'],['say:mira:legend','[전설 이야기]']]);
  if(id==='lia')return say(id,ex>=10?'더 깊은 곳의 문양을 가져왔구나.':'이 선들을 기억해. 사라져도 순서가 네 안에 남아 있으면 돼.',C1.concat([['lia:practice','[특수 패턴 연습]']]));
  if(id==='mu')return say(id,ex>=10?'깊이 내려갔군. 새 물건을 보여 주지.':'힘은 공짜가 아니야. 버릴 기억이 있다면 내게 팔아.',[['mu:buy','[퍽 구매]'],['mu:sell','[퍽 판매]'],['xch:open','[별조각 교환]'],['say:mu:who','[정체를 묻기]']].concat(C1));
  if(id==='loen')return say(id,'열 층마다 비상구가 열려. 하지만 닫힌 전투 중에는 도망칠 수 없다.',[['gate:open','[던전 입장/복귀]'],['say:loen:exit','[비상구 안내]']].concat(C1.length?C1:[]));
}
function vinteract(t){
  if(modalOn)return;
  if(t.kind==='npc')return talk(t.id);
  const f=S.flags;
  if(t.id==='gate')return gateModal();
  if(t.id==='board'){if(rdQ('q1')>=1){return panel('게시판','<p class="say">"북서에서 한 칸 동쪽, 두 번 남쪽, 한 칸 동쪽."</p>'+Bv('close','닫기'));}return panel('게시판','<p class="say">촌장 에단의 공지: 폐광 아래 오래된 문에 대해 문의하라.</p>'+Bv('close','닫기'));}
  if(t.id==='anvil')return panel('모루','<p class="say">모루가 식어 있다. 브란에게 말을 걸어 보자.</p>'+Bv('close','닫기'));
  if(t.id==='fountain'){if(rdQ('q4')>=1&&!f.f){f.f=1;saveRun();return panel('분수','<p class="say">분수대 밑 새김: "좌상단 → 중앙". (단서 획득 1/3)</p>'+Bv('close','닫기'));}return panel('분수','<p class="say">맑은 물이 졸졸 흐른다.</p>'+Bv('close','닫기'));}
  if(t.id==='chest'){if(rdQ('q4')>=1&&!f.w){f.w=1;saveRun();return panel('창고 상자','<p class="say">상자 안 쪽지: "우하단 → 중앙우측". (단서 획득 2/3)</p>'+Bv('close','닫기'));}return panel('창고 상자','<p class="say">낡은 물건뿐이다.</p>'+Bv('close','닫기'));}
  if(t.id==='sign')return panel('표지판','<p class="say">북: 던전 입구 · 서: 여관 · 동: 서고 · 남동: 골목</p>'+Bv('close','닫기'));
  if(t.id==='lamp')return panel('가로등','<p class="say">밤을 밝히는 가로등. 오늘도 조용하다.</p>'+Bv('close','닫기'));
  if(t.id==='well')return panel('우물','<p class="say">두레박이 삐걱인다. 물이 차갑고 맑다.</p>'+Bv('close','닫기'));
  if(t.id==='altar')return panel('제단','<p class="say">리아가 돌보는 룬 제단. 희미한 보랏빛이 맴돈다.</p>'+Bv('close','닫기'));
}
function questLog(){
  const qs=Object.keys(QD).filter(k=>QD[k].un()).map(k=>{const st=rdQ(k),n=NPCS.find(x=>x.id===QD[k].npc);return '<li class="q'+st+'"><b>'+QD[k].n+'</b><span>'+['미수락 · '+n.name,'진행 중 · '+(k==='q4'?'단서 '+['f','w','g'].filter(f=>S.flags[f]).length+'/3':'퍼즐 도전'),'완료 보고 대기 · '+n.name,'완료'][st]+'</span><em>보상 '+QD[k].rw+'</em>'+(st===3?'':Bv('walk:'+n.id,n.name+'에게 가기'))+'</li>';}).join('');
  panel('퀘스트','<ul class="qlog">'+qs+'</ul>'+Bv('close','닫기'));
}
function gateModal(){
  const f=S.latestExit;
  panel('폐광 입구','<p class="say">'+(f>0?f+'층 안전 방으로 돌아갑니다. (몬스터·보상은 다시 생성되지 않습니다)':'금색 고리에서 시작해 화살표 순서대로 점을 잇고 손을 떼세요. 파란 방어 패턴을 완성하면 피해를 막습니다. 전투 중에는 마을로 돌아올 수 없습니다.')+'</p>'+Bv('enter',f>0?f+'층으로 돌아가기':'던전 입장','','go')+(!f?B('tutorial','','시간 제한 없이 연습'):'')+Bv('close','취소'));
}
ACT.tutorial=()=>{
  const target=[0,1,4,7,8];
  pzOpen({title:'첫 번째 룬',steps:[{target,show:target,keep:true,text:'금색 고리에서 출발해 1 → 2 → 5 → 8 → 9를 한 번에 이은 뒤 손을 떼세요.'}],onDone:()=>panel('연습 성공','<p>중앙 집중과 일섬을 동시에 완성했습니다.</p>'+Bv('enter','던전 입장',false,'go')+Bv('close','마을로')),onClose:gateModal});
};
function bagModal(){
  const pk=S.perks.length?'<span class="pklist">'+S.perks.map(id=>perkTag(id)).join('')+'</span>':'-';
  const rl=RELICS.filter(r=>S.rel[r.id]>0).map(r=>r.t+'x'+S.rel[r.id]).join(', ')||'-';
  const cu=S.curses.map(id=>CURSES.find(c=>c.id===id).t).join(', ')||'-';
  const qs=Object.keys(QD).filter(k=>QD[k].un()).map(k=>QD[k].n+': '+['미수락','진행 중','보고 대기','완료'][rdQ(k)]).join('<br>');
  panel('가방','<div class="stats"><div><span>HP</span><b class="num">'+S.hp+'/'+S.maxHp+'</b></div><div><span>ATK</span><b class="num">'+atkE()+'</b><small>상한 '+atkCap()+'</small></div><div><span>골드</span><b class="num gold">'+S.gold+'G</b></div><div><span>별조각 · 별</span><b class="num">'+(S.shards||0)+' · '+(S.stars||0)+'★</b></div><div><span>직업 자원</span><b class="num">'+S.cr+'/3</b></div></div><p class="sm">직업: '+CLS[S.cls].name+' · '+CLS[S.cls].res+(effOf()?'<br>이펙트: '+effOf().name+' ('+effOf().desc+')':'')+'<br>퍽('+S.perks.length+'/'+MAXPERK+'): '+pk+'<br>유물: '+rl+'<br>저주: '+cu+(S.tmpAtk||S.tmpGlyph?'<br>다음 전투 임시 효과: '+[S.tmpAtk&&'피해 +8%',S.tmpGlyph&&'문양 +8%'].filter(Boolean).join(', '):'')+'</p>'+B('bagBuild','','전투 기록 · 진화')+B('saveHome','','저장 후 타이틀로')+Bv('close','닫기')+B('rst','','런 포기'));
}
/* ---------- Services ---------- */
function useOf(k){const u=S.uses[S.round]||(S.uses[S.round]={});return u[k]||0;}
function forgeModal(){
  if(P(94)&&!S.rr[S.round])S.rr[S.round]=['atk','max'][rand(2)];
  const it=[['atk','ATK +2',priceOf(90+30*S.buys.atk),atkE()>=atkCap()],['max','최대 HP +8',priceOf(50+15*S.buys.max),false]];
  panel('대장간','<p class="sm">보유 <b class="num gold">'+S.gold+'G</b> · ATK '+atkE()+'/'+atkCap()+' · HP '+S.hp+'/'+S.maxHp+'<br>이번 체크포인트 품목별 1회</p>'+it.map(x=>{const lim=1+(S.rr[S.round]===x[0]?1:0),u=useOf(x[0]);return Bv('forge:'+x[0],x[1]+' · '+x[2]+'G ('+u+'/'+lim+')'+(x[3]?' · 상한':S.gold<x[2]?' · '+(x[2]-S.gold)+'G 부족':''),u>=lim||S.gold<x[2]||x[3]);}).join('')+Bv('talk:bran','돌아가기'));
}
function innModal(){
  const c=priceOf(50),u=useOf('inn'),dis=u>=1||S.gold<c||S.hp>=S.maxHp||S.noHeal;
  panel('여관','<p class="sm">보유 <b class="num gold">'+S.gold+'G</b> · HP '+S.hp+'/'+S.maxHp+'<br>최대 HP의 40% 회복 · 체크포인트당 1회'+(S.noHeal?'<br>지금은 회복할 수 없습니다':'')+'</p>'+Bv('inn:buy','휴식 ('+c+'G) '+u+'/1',dis)+Bv('talk:mira','돌아가기'));
}
/* ---------- Perk market ---------- */
const PRICE={C:300,R:550,E:900,L:1500};
const sellOf=g=>Math.floor(PRICE[g]*.35);
function ensureStock(){
  const key=S.round;if(S.stocks[key])return;
  const slots=['C','C','R',S.latestExit>=20?(roll()<.8?'E':'L'):'E'];
  if(P(96))slots.push(roll()<.5?'C':'R');
  const taken=[],st=[];
  slots.forEach(g=>{
    const order={C:['C','R','E','L'],R:['R','E','C','L'],E:['E','R','L','C'],L:['L','E','R','C']}[g];
    let pick=null;
    for(const t of order){const c=PERKS.filter(p=>p.g===t&&!S.acq.includes(p.id)&&!taken.includes(p.id));if(c.length){pick=c[rand(c.length)];break;}}
    if(pick){taken.push(pick.id);st.push({id:pick.id,sold:false});}else st.push({id:0,sold:true});
  });
  S.stocks[key]=st;
}
function marketBuy(){
  ensureStock();
  const st=S.stocks[S.round];
  panel('PERK SHOP','<p class="sm">GOLD '+S.gold+'G · 새 체크포인트 이후 첫 방문에서만 진열이 바뀝니다</p>'+st.map((s,i)=>{
    if(!s.id)return Bv('close','(빈 슬롯)',true);
    const p=PERKS[s.id-1];
    return Bv('mu:pick:'+i,'['+p.g+'] '+p.name+' - '+PRICE[p.g]+'G'+(s.sold?' SOLD':''),s.sold);
  }).join('')+Bv('talk:mu','돌아가기'));
}
function marketPick(i){
  const s=S.stocks[S.round][i],p=PERKS[s.id-1],c=PRICE[p.g];
  panel('PERK','<p class="say"><b>['+p.g+'] No.'+String(p.id).padStart(3,'0')+' '+p.name+'</b><br>'+p.d+'<br>가격 '+c+'G / 보유 '+S.gold+'G'+(S.gold<c?'<br><span class="bad">'+(c-S.gold)+'G 부족</span>':'')+'</p>'+Bv('mu:buyc:'+i,'구매 확정 ('+c+'G)',S.gold<c||s.sold||S.perks.length>=MAXPERK||S.acq.includes(p.id),'go')+Bv('mu:buy','뒤로'));
}
function marketBuyConfirm(i){
  const s=S.stocks[S.round][i];if(!s||s.sold)return;
  const p=PERKS[s.id-1],c=PRICE[p.g];
  if(S.gold<c||S.acq.includes(p.id)||S.perks.length>=MAXPERK)return;
  S.gold-=c;s.sold=true;takePerk(p);saveRun();
  panel('PERK','<p class="say">['+p.name+']을(를) 구매했습니다.</p>'+Bv('mu:buy','계속 보기')+Bv('close','닫기'));
}
function sellable(id){return !(id===77&&S.k77)&&!(id===99&&S.spent99);}
function marketSell(){
  const l=S.perks.filter(sellable);
  panel('PERK SELL','<p class="sm">GOLD '+S.gold+'G · 판매가는 구매가의 35%입니다. 판매한 퍽은 이번 런에서 다시 나오지 않습니다.</p>'+(l.length?l.map(id=>{const p=PERKS[id-1];return Bv('mu:sellp:'+id,'['+p.g+'] '+p.name+' +'+sellOf(p.g)+'G');}).join(''):'<p class="sm">판매할 퍽이 없습니다.</p>')+Bv('talk:mu','돌아가기'));
}
function marketSellPick(id){
  const p=PERKS[id-1];
  panel('SELL','<p class="say"><b>'+p.name+'</b><br>'+p.d+'<br>판매가 '+sellOf(p.g)+'G<br><span class="bad">이 퍽의 효과가 사라집니다.</span></p>'+Bv('mu:sellc:'+id,'판매 확정','','go')+Bv('mu:sell','뒤로'));
}
function removePerk(id){
  const i=S.perks.indexOf(id);if(i<0)return;
  const cnt=S.perks.length;
  S.perks.splice(i,1);
  if(id===44)S.atk-=S.gain44??2;
  else if(id===79)S.maxHp-=40;
  else if(id===98){if(S.trait==='sword')S.maxHp-=12;if(S.trait==='mage')S.atk-=S.gain98??2;S.trait=null;}
  else if(id===99)S.dbl=0;
  if(id===100)S.maxHp-=cnt;else if(S.perks.includes(100))S.maxHp-=1;
  S.atk=Math.max(CLS[S.cls].atk,S.atk);
  S.maxHp=Math.max(1,S.maxHp);S.hp=Math.max(1,Math.min(S.hp,S.maxHp));
  updateHUD();
}
function marketSellConfirm(id){
  if(!S.perks.includes(id)||!sellable(id))return;
  const p=PERKS[id-1];
  S.gold+=sellOf(p.g);removePerk(id);S.sold.push(id);saveRun();
  panel('SELL','<p class="say">['+p.name+']을(를) 판매했습니다.</p>'+Bv('mu:sell','계속')+Bv('close','닫기'));
}
/* ---------- Quests & puzzles ---------- */
let PZ=null,pzTimer=null;
function pzStop(){if(pzTimer){clearInterval(pzTimer);pzTimer=null;}}
const DPz=i=>({x:50+(i%3)*100,y:50+Math.floor(i/3)*100});
function pzStep(){return PZ.cfg.steps[PZ.step];}
function pzOpen(cfg){PZ={cfg,step:0,fails:0,replays:1};pzBegin();}
function pzBegin(){
  const st=pzStep(),now=performance.now();
  PZ.seq=[];PZ.drag=false;PZ.msg='';PZ.hint=false;PZ.phase='play';PZ.t0=0;PZ.ptr=null;PZ.done=false;
  if(st.reveal){PZ.phase='reveal';PZ.until=now+st.reveal*1000;}
  else if(st.flash){PZ.phase='flash';PZ.f0=now;PZ.fend=now+st.target.length*650+250;PZ.lit=-1;}
  else PZ.t0=now;
  pzRender();
}
function pzRender(){
  const st=pzStep();
  openModal('<h2>'+PZ.cfg.title+'</h2><p class="sm">'+st.text+'</p><canvas id="pzc" width="300" height="300"></canvas><p class="sm" id="pzm"></p>'+B('pz','data-i="reset"','다시')+(B('pz','data-i="hint" '+(PZ.fails<2?'disabled':''),'힌트'))+(st.flash&&PZ.replays>0?B('pz','data-i="replay"','REPLAY (1)'):'')+B('pz','data-i="close"','닫기'));
  if(S)S.vclose=true;PZ.mtok=mt;
  const cv=mbox.querySelector('#pzc');
  cv.addEventListener('pointerdown',e=>{
    if(PZ.phase!=='play'||PZ.done)return;
    e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}
    PZ.drag=true;PZ.seq=[];PZ.ptr=pzPos(cv,e);pzHit();
  });
  cv.addEventListener('pointermove',e=>{if(!PZ.drag)return;PZ.ptr=pzPos(cv,e);pzHit();});
  const up=()=>{if(!PZ.drag)return;PZ.drag=false;PZ.ptr=null;pzFinish();};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  pzStop();pzTimer=setInterval(pzTick,33);
}
function pzPos(cv,e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*300/r.width,y:(e.clientY-r.top)*300/r.height};}
function pzAdd(i){
  const st=pzStep(),last=PZ.seq[PZ.seq.length-1];
  if(PZ.seq.includes(i)||(st.frozen&&st.frozen.includes(i)))return;
  if(last!==undefined){const m=midOf(last,i);if(m>=0&&!PZ.seq.includes(m)&&!(st.frozen&&st.frozen.includes(m))){PZ.seq.push(m);}}
  PZ.seq.push(i);sfx.dot(PZ.seq.length-1);
}
function pzHit(){
  const p=PZ.ptr;if(!p)return;
  const c=[];for(let i=0;i<9;i++){const d=DPz(i),dist=Math.hypot(d.x-p.x,d.y-p.y);if(dist<35&&!PZ.seq.includes(i))c.push([dist,i]);}
  c.sort((a,b)=>a[0]-b[0]);c.forEach(q=>pzAdd(q[1]));
}
function pzFinish(){
  if(PZ.seq.length<2){PZ.seq=[];return;}
  const st=pzStep();
  if(eq(PZ.seq,st.target)){
    sfx.ok();
    if(PZ.step<PZ.cfg.steps.length-1){PZ.step++;PZ.msg='';pzBegin();return;}
    PZ.done=true;pzStop();PZ.cfg.onDone();return;
  }
  PZ.fails++;PZ.msg='다시 시도하세요 ('+PZ.fails+'회 실패)';sfx.miss();PZ.seq=[];
  if(PZ.fails===2)pzRender();
}
function pzAct(i){
  if(!PZ)return;
  if(i==='close'){pzStop();const oc=PZ.cfg.onClose;PZ=null;closeModal();if(oc)oc();return;}
  if(i==='reset'||i==='replay'){if(i==='replay')PZ.replays--;const st=pzStep();pzBegin();return;}
  if(i==='hint'){PZ.hint=true;}
}
function pzTick(){
  if(!PZ||PZ.mtok!==mt||!modalOn){pzStop();return;}
  const cv=mbox.querySelector('#pzc');if(!cv)return;
  const c=cv.getContext('2d'),st=pzStep(),now=performance.now();
  if(PZ.phase==='reveal'&&now>=PZ.until){PZ.phase='play';PZ.t0=now;}
  if(PZ.phase==='flash'){
    const k=Math.floor((now-PZ.f0)/650);
    if(k!==PZ.lit&&k<st.target.length){PZ.lit=k;sfx.dot(k+2);}
    if(now>=PZ.fend){PZ.phase='play';PZ.t0=now;PZ.lit=-1;}
  }
  let left=null;
  if(PZ.phase==='play'&&st.limit){
    left=st.limit-(now-PZ.t0)/1000;
    if(left<=0&&!PZ.done){PZ.fails++;PZ.drag=false;PZ.seq=[];PZ.msg='시간 초과! 다시 버튼을 눌러 다시 시도하세요.';PZ.phase='timeout';sfx.miss();}
  }
  c.clearRect(0,0,300,300);c.fillStyle=PC.oakD;c.fillRect(0,0,300,300);
  c.lineCap='round';c.lineJoin='round';
  if(st.axis){c.save();c.strokeStyle='rgba(140,200,255,.55)';c.lineWidth=2;c.setLineDash([8,6]);c.beginPath();c.moveTo(150,10);c.lineTo(150,290);c.stroke();c.restore();}
  const guide=PZ.phase==='reveal'?st.target:(st.show||null);
  if(guide&&PZ.phase!=='timeout'){
    c.strokeStyle='rgba(236,210,150,.35)';c.lineWidth=7;c.beginPath();guide.forEach((n,k)=>{const d=DPz(n);k?c.lineTo(d.x,d.y):c.moveTo(d.x,d.y);});c.stroke();
    c.fillStyle='rgba(245,225,175,.75)';
    for(let k=1;k<guide.length;k++){const a=DPz(guide[k-1]),b=DPz(guide[k]),an=Math.atan2(b.y-a.y,b.x-a.x);c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);c.rotate(an);c.beginPath();c.moveTo(8,0);c.lineTo(-5,-6);c.lineTo(-5,6);c.closePath();c.fill();c.restore();}
  }
  if(PZ.seq.length){c.strokeStyle=PC.gold;c.lineWidth=7;c.beginPath();PZ.seq.forEach((n,k)=>{const d=DPz(n);k?c.lineTo(d.x,d.y):c.moveTo(d.x,d.y);});if(PZ.drag&&PZ.ptr)c.lineTo(PZ.ptr.x,PZ.ptr.y);c.stroke();}
  if(((st.keep&&PZ.phase!=='reveal')||PZ.hint)&&PZ.phase!=='flash'){const d=DPz(st.target[0]);c.strokeStyle=PC.gold;c.lineWidth=4;c.setLineDash([6,5]);c.beginPath();c.arc(d.x,d.y,30,0,7);c.stroke();c.setLineDash([]);if(PZ.hint){const n=DPz(st.target[1]);c.strokeStyle=PC.cream;c.beginPath();c.moveTo(d.x,d.y);c.lineTo((d.x+n.x)/2,(d.y+n.y)/2);c.stroke();}}
  for(let i=0;i<9;i++){
    const d=DPz(i),cu=st.curse?.includes(i),fz=cu||st.frozen?.includes(i),on=PZ.seq.includes(i),lit=PZ.phase==='flash'&&st.target[PZ.lit]===i;
    c.fillStyle=fz?PC.cream:lit?PC.gold:on?PC.gold:PC.oakL;c.beginPath();c.arc(d.x,d.y,24,0,7);c.fill();
    c.fillStyle=fz?(cu?PC.violet:PC.ice):lit?PC.goldD:PC.oakD;c.beginPath();c.arc(d.x,d.y,18,0,7);c.fill();
    c.fillStyle=PC.cream;c.font="16px NeoDunggeunmo,monospace";c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),d.x+1,d.y+1);
    if(fz){c.strokeStyle=PC.cream;c.lineWidth=3;c.beginPath();c.moveTo(d.x-8,d.y-8);c.lineTo(d.x+8,d.y+8);c.moveTo(d.x+8,d.y-8);c.lineTo(d.x-8,d.y+8);c.stroke();}
  }
  if(st.rot){c.fillStyle=PC.cream;c.font="11px NeoDunggeunmo,monospace";c.textAlign='right';c.fillText('ROT 90 CW',292,290);}
  if(PZ.phase==='reveal'){c.fillStyle=PC.ice;c.font="12px NeoDunggeunmo,monospace";c.textAlign='left';c.fillText('MEMORIZE '+Math.max(0,(PZ.until-now)/1000).toFixed(1),8,292);}
  else if(left!==null&&PZ.phase==='play'){c.fillStyle=left<2?PC.ember:PC.parch;c.font="12px NeoDunggeunmo,monospace";c.textAlign='left';c.fillText(left.toFixed(1)+'s',8,292);}
  const m=mbox.querySelector('#pzm');if(m)m.textContent=PZ.msg||'';
}
function questDone(k){
  S.qs[k]=2;saveRun();
  const n=NPCS.find(x=>x.id===QD[k].npc);
  panel('SOLVED!','<p class="say">정답입니다! <b>'+QD[k].n+'</b>을(를) 해결했습니다.<br>보상을 받으려면 '+n.name+'에게 완료 보고를 하세요.</p>'+Bv('close','닫기','','go'));
}
function openQuest(k){
  const q=QD[k];
  if(q.flags&&!q.flags.every(f=>S.flags[f])){
    const miss=[!S.flags.f&&'분수',!S.flags.w&&'창고 상자',!S.flags.g&&'경비 초소(로언)'].filter(Boolean).join(', ');
    return panel('QUEST','<p class="say">아직 단서가 부족합니다.<br>찾아볼 곳: '+miss+'</p>'+Bv('close','닫기'));
  }
  pzOpen({title:q.n,steps:q.steps(),onDone:()=>questDone(k)});
}
function qReport(k){
  if(rdQ(k)!==2)return;
  const q=QD[k];
  if(q.pay==='q5'){
    const o=PERKS.filter(p=>p.g==='R'&&!S.acq.includes(p.id));
    if(o.length<2||S.perks.length>=MAXPERK){S.qs[k]=3;S.gold+=80;saveRun();return panel('REWARD','<p class="say">후보가 부족해 80G로 대체합니다.</p>'+Bv('close','닫기'));}
    const picks=shuffle(o).slice(0,2);S.q5=picks;
    panel('REWARD','<p class="say">증표의 대가로 희귀 퍽 1장을 고르세요.</p>'+picks.map((p,i)=>Bv('q5:'+i,'['+p.g+'] '+p.name+'<br><span class="sm">'+p.d+'</span>')).join(''));
    S.vclose=false;return;
  }
  S.qs[k]=3;const msg=q.pay();saveRun();
  panel('REWARD','<p class="say">'+msg+'</p>'+Bv('close','닫기','','go'));
}
function practiceMenu(){
  panel('PRACTICE','<p class="sm">연습은 보상이나 콤보에 영향을 주지 않습니다.</p>'+['REVERSE','MEMORY','MIRROR','ROTATION','FROZEN','CURSE'].map(f=>Bv('lia:p:'+f,f+' 연습')).join('')+Bv('talk:lia','돌아가기'));
}
function practiceRun(fx){
  const forb=(fx==='FROZEN'||fx==='CURSE')?[rand(9)]:[];
  const E=genPath(1,forb)||[0,1,4,7,8],sh=inv(E,[fx]);
  const st={target:E,text:{REVERSE:'REVERSE: 보이는 경로를 끝에서 시작으로 이으세요.',MEMORY:'MEMORY: 1.5초 동안 보여준 뒤 사라집니다.',MIRROR:'MIRROR: 좌우 반전된 위치를 입력하세요.',ROTATION:'ROTATION: 시계 방향 90° 회전해 입력하세요.',FROZEN:'FROZEN: 얼음점은 사용할 수 없습니다.',CURSE:'CURSE: 보라 점은 밟으면 안 됩니다.'}[fx]};
  if(fx==='REVERSE'||fx==='MIRROR'||fx==='ROTATION'){st.show=sh;if(fx==='MIRROR')st.axis=true;if(fx==='ROTATION')st.rot=true;}
  if(fx==='MEMORY'){st.reveal=1.5;st.limit=8;st.keep=true;}
  if(fx==='FROZEN'){st.frozen=forb;st.show=E;}
  if(fx==='CURSE'){st.curse=forb;st.show=E;}
  pzOpen({title:'RUNE PRACTICE',steps:[st],onDone:()=>panel('CLEAR','<p class="say">잘했어요! 연습 성공.</p>'+Bv('lia:p:'+fx,'한 번 더')+Bv('lia:practice','다른 연습')+Bv('close','닫기'))});
}
function vact(code){
  const p=code.split(':'),a=p[0];
  if(a==='close'){pzStop();closeModal();return;}
  if(a==='walk')return walkTo(p[1]);
  if(a==='talk')return talk(p[1]);
  if(a==='say'){const t=STORY[p[1]][p[2]];return say(p[1],t,[['talk:'+p[1],'돌아가기']]);}
  if(a==='enter')return enterDungeon();
  if(a==='xch')return p[1]==='open'?exchangeModal():exchangeBuy(+p[1]);
  if(a==='gate')return gateModal();
  if(a==='forge'){
    if(p[1]==='open')return forgeModal();
    const k=p[1],c=priceOf(k==='atk'?90+30*S.buys.atk:50+15*S.buys.max),lim=1+(S.rr[S.round]===k?1:0);
    if(S.gold<c||useOf(k)>=lim||(k==='atk'&&atkE()>=atkCap()))return;
    S.gold-=c;S.uses[S.round][k]=useOf(k)+1;
    if(k==='atk'){addAtk(2);S.buys.atk++;}else{S.maxHp+=8;S.hp+=8;S.buys.max++;}sfx.coin();
    sfx.ok();updateHUD();saveRun();return forgeModal();
  }
  if(a==='inn'){
    if(p[1]==='open')return innModal();
    const c=priceOf(50);
    if(S.gold<c||useOf('inn')>=1||S.hp>=S.maxHp||S.noHeal)return;
    S.gold-=c;S.uses[S.round].inn=1;heal(Math.round(S.maxHp*.4));sfx.heal();saveRun();return innModal();
  }
  if(a==='mu'){
    if(p[1]==='buy')return marketBuy();
    if(p[1]==='sell')return marketSell();
    if(p[1]==='pick')return marketPick(+p[2]);
    if(p[1]==='buyc')return marketBuyConfirm(+p[2]);
    if(p[1]==='sellp')return marketSellPick(+p[2]);
    if(p[1]==='sellc')return marketSellConfirm(+p[2]);
  }
  if(a==='lia'){if(p[1]==='practice')return practiceMenu();if(p[1]==='p')return withRng({rng:visualRand(0xffffffff)},()=>practiceRun(p[2]));}
  if(a==='q'){
    const k=p[1];
    if(p[2]==='accept'){
      S.qs[k]=1;if(k==='q4')S.flags.g=1;saveRun();
      return panel('QUEST','<p class="say"><b>'+QD[k].n+'</b> 수락!<br>'+(k==='q4'?'초소의 단서 1/3: "우상단까지". 분수와 창고도 살펴보세요.':QD[k].steps()[0].text)+'<br>보상: '+QD[k].rw+'</p>'+Bv('q:'+k+':puzzle','퍼즐 열기')+Bv('close','닫기'));
    }
    if(p[2]==='puzzle')return openQuest(k);
    if(p[2]==='report')return qReport(k);
  }
  if(a==='q5'){
    const pk=S.q5&&S.q5[+p[1]];if(!pk||rdQ('q5')!==2)return;
    S.qs.q5=3;takePerk(pk);saveRun();
    return panel('REWARD','<p class="say">['+pk.name+']을(를) 획득했습니다.</p>'+Bv('close','닫기','','go'));
  }
}
