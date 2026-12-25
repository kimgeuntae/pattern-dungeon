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
  openModal('<h2>'+PZ.cfg.title+'</h2><p class="sm">'+st.text+'</p><canvas id="pzc" width="300" height="300"></canvas><p class="sm" id="pzm"></p>'+(PZ.cfg.intro?'<p class="sm">완성하면 바로 1층 전투가 시작됩니다.</p>'+B('pz','data-i="close"','건너뛰고 전투 시작','ghost'):B('pz','data-i="reset"','다시')+(B('pz','data-i="hint" '+(PZ.fails<2?'disabled':''),'힌트'))+(st.flash&&PZ.replays>0?B('pz','data-i="replay"','REPLAY (1)'):'')+B('pz','data-i="close"','닫기')));
  if(S)S.vclose=true;PZ.mtok=mt;
  const cv=mbox.querySelector('#pzc');
  cv.addEventListener('pointerdown',e=>{
    if(PZ.phase!=='play'||PZ.done)return;
    e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}
    ensureAudio();PZ.drag=true;PZ.seq=[];PZ.ptr=pzPos(cv,e);pzHit();
  });
  cv.addEventListener('pointermove',e=>{if(!PZ.drag)return;PZ.ptr=pzPos(cv,e);pzHit();});
  const up=e=>{if(!PZ.drag)return;PZ.ptr=pzPos(cv,e);pzHit();PZ.drag=false;PZ.ptr=null;pzFinish();};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{PZ.drag=false;PZ.seq=[];PZ.ptr=null;});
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
  if(PZ.cfg.intro){PZ.hint=true;PZ.msg='1번부터 다시 이어 보세요. 시간 제한은 없어요.';}else if(PZ.fails===2)pzRender();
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
  c.drawImage(boardArt(),0,0,300,300);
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
    // The same stones as the battle board, at half size.
    const stone=cu&&chainedStone(c,d.x,d.y,1);
    if(!stone)c.drawImage(cu?orbArt(PC.violet,PC.ink,PC.navyD):fz?orbArt(PC.ice,PC.navy,PC.navy):lit||on?orbArt(PC.gold,'#127672','#168886'):orbArt('#c18a52','#704238','#182536'),d.x-27,d.y-27,54,54);
    if(stone)continue;
    c.fillStyle=PC.cream;c.font="16px NeoDunggeunmo,monospace";c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),d.x+1,d.y+1);
    if(fz){c.strokeStyle=PC.cream;c.lineWidth=3;c.beginPath();c.moveTo(d.x-8,d.y-8);c.lineTo(d.x+8,d.y+8);c.moveTo(d.x+8,d.y-8);c.lineTo(d.x-8,d.y+8);c.stroke();}
  }
  if(st.rot){c.fillStyle=PC.cream;c.font="11px NeoDunggeunmo,monospace";c.textAlign='right';c.fillText('ROT 90 CW',266,290);}
  if(PZ.phase==='reveal'){c.fillStyle=PC.ice;c.font="12px NeoDunggeunmo,monospace";c.textAlign='left';c.fillText('MEMORIZE '+Math.max(0,(PZ.until-now)/1000).toFixed(1),34,290);}
  else if(left!==null&&PZ.phase==='play'){c.fillStyle=left<2?PC.ember:PC.parch;c.font="12px NeoDunggeunmo,monospace";c.textAlign='left';c.fillText(left.toFixed(1)+'s',34,290);}
  const m=mbox.querySelector('#pzm');if(m)m.textContent=PZ.msg||(PZ.cfg.intro?'시간 제한 없음 · 실수해도 괜찮아요':'');
}

// The first input is untimed and never spends HP or awards combat credit.
function firstStroke(){
  showScreen('tutorial');
  const target=[0,1,4,7,8];
  // Skipping the practice skips the rest of the lesson too.
  function start(taught){
    pzStop();PZ=null;startCoach(taught);
    if(hasSave())return ACT.cont();
    sto(STROKE_KEY,1);
    newRun();
  }
  pzOpen({intro:true,title:'금화의 문양 · 첫 번째 공격',steps:[{target,show:target,keep:true,
    text:'금색 고리에서 시작해 손을 떼지 말고<br>1 → 2 → 5 → 8 → 9 순서로 이으세요.'}],
    onDone:()=>start(true),onClose:()=>start(false)});
}
