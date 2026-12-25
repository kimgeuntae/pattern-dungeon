// The first battle explains itself: the clock stops, one part of the screen stays lit, and a card says what it is.
// Each moment is told once, when it first happens. Only a player who came through the practice stroke gets them.
const COACH_KEY='patternDungeonCoach';
const COACH={
  fight:[
    ['battle','적과 마주쳤어요','적 옆의 숫자는 공격력과 남은 턴입니다. 남은 턴이 0이 되면 적이 공격합니다.'],
    ['grid','한 획으로 공격','점선 고리에서 시작해 화살표를 따라 끝까지 이으세요. 중간에 손을 떼거나 길이 틀리면 적이 바로 반격합니다.'],
    ['bar','시간 막대','막대가 다 줄기 전에 이으세요. 빨리 이을수록 피해가 커집니다. 설명을 읽는 동안에는 멈춰 있어요.']
  ],
  combo:[['battle','공격 성공!','연달아 성공하면 콤보가 쌓여 피해가 커집니다. 그만큼 제한 시간은 조금씩 짧아집니다.']],
  guard:[['grid','이번에는 방어','적이 공격해 옵니다. 나온 문양을 모두 이으면 공격을 막아 냅니다.']],
  perk:[['perks','퍽이 생겼어요','고른 퍽은 이 자리에 모입니다. 퍽을 누르면 설명이 나오고, 오른쪽 위 점 세 개를 누르면 전투 정보가 열립니다.']]
};
const loadCoach=()=>new Set(((hasLS&&localStorage.getItem(COACH_KEY))||'').split(',').filter(k=>COACH[k]));
let coachLeft=loadCoach(),coach=null;
function saveCoach(){if(hasLS)try{localStorage.setItem(COACH_KEY,[...coachLeft].join(','));}catch{}}
function startCoach(on){coachLeft=new Set(on?Object.keys(COACH):[]);coach=null;saveCoach();}
// Which moment this is, if it still has something to say.
function coachMoment(){
  if(!coachLeft.size||modalOn||!S||S.mode!=='play'||S.drag||suspendedAt!==null||document.hidden)return null;
  const now=S.def?'guard':coachLeft.has('fight')?'fight':S.perks.length&&coachLeft.has('perk')?'perk':S.succ?'combo':null;
  return coachLeft.has(now)?now:null;
}
function coachNext(){
  if(!coach)return;
  sfx.click();
  if(++coach.i<COACH[coach.name].length)return;
  coachLeft.delete(coach.name);
  coachEnd();
}
function coachSkip(){coachLeft.clear();sfx.click();coachEnd();}
function coachEnd(){coach=null;saveCoach();resumeClock();}
function coachArea(name,A,L){
  return name==='battle'?[L.bx,L.by,L.bw,L.bh]:name==='grid'?[L.gx,L.gy,L.side,L.side]
    :name==='bar'?[L.gx-2,L.barY-6,L.side+4,L.barH+12]:UI.wide?[A.x+4,4,A.w-8,L.hudH-8]:[A.x+4,48,A.w-8,L.hudH-50];
}
function drawCoach(c,A){
  if(coach&&coach.run!==S)coach=null;
  if(!coach){
    const name=coachMoment();
    if(!name)return;
    pauseClock();
    coach={name,i:0,run:S};
  }
  if(modalOn)return;
  const steps=COACH[coach.name],[area,title,line]=steps[coach.i],[x,y,w,h]=coachArea(area,A,GL).map(Math.round),H=UI.H;
  c.fillStyle='rgba(5,7,16,.74)';
  c.fillRect(A.x,0,A.w,y);c.fillRect(A.x,y+h,A.w,H-y-h);c.fillRect(A.x,y,x-A.x,h);c.fillRect(x+w,y,A.x+A.w-x-w,h);
  c.strokeStyle='#ffd95c';c.lineWidth=3;c.globalAlpha=set.lowStim?1:.7+.3*Math.sin(UI.t*5);
  c.strokeRect(x-1.5,y-1.5,w+3,h+3);c.globalAlpha=1;
  // Nothing underneath can be pressed while this is up.
  hit({x:A.x,y:0,w:A.w,h:H,key:'coach'});
  const cw=Math.min(A.w-24,400),lines=plainLines(c,line,14,500,TH.text,cw-36,1.5),ch=linesH(lines)+112;
  // Beside the lit part if there is room, otherwise over its far edge.
  const below=H-y-h-12,above=y-12,cx=A.x+(A.w-cw)/2;
  const cy=below>=ch?y+h+12:above>=ch?y-12-ch:below>=above?H-ch-8:8;
  fillRR(c,cx,cy+4,cw,ch,4,'rgba(8,4,14,.75)');plate(c,cx,cy,cw,ch,'slab','#ffd95c');
  text(c,title,cx+18,cy+25,fnt(17,800),TH.gold);
  if(steps.length>1)text(c,(coach.i+1)+' / '+steps.length,cx+cw-18,cy+25,fnt(12,700),TH.mute,'right');
  drawLines(c,lines,cx+18,cy+44,cw-36,'left');
  const by=cy+ch-56,last=coach.i===steps.length-1;
  button(c,cx+14,by,104,42,'그만 보기','ghost',coachSkip,{key:'coachSkip',size:13});
  button(c,cx+126,by,cw-140,42,last?'알겠어요':'다음','go',coachNext,{key:'coachNext'});
}
addEventListener('keydown',e=>{
  if(!coach||modalOn||e.repeat)return;
  if(e.key==='Enter')coachNext();
  else if(e.key==='Escape')coachSkip();
  else return;
  e.preventDefault();
});
