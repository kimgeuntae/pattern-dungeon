// World positions are independent of the viewport and of the active run.
const villageStops=[
  ['gate','마을 성문',290,'세계 지도',()=>worldMap()],
  // Homes sit left of the start, so the walk to the portal stays short. Widths keep their pixels as large as the other buildings'.
  ['home_loen','로엔의 망루',131,'집 구경',()=>residentHome('경비병 로엔의 망루','꼭대기 등불은 밤새 켜 둡니다. 창대는 언제든 집을 수 있게 문 옆에 세워 두었습니다.')],
  ['home_ethan','에단의 서재',192,'집 구경',()=>residentHome('장로 에단의 서재','망원경은 오늘도 별빛 우물 위의 하늘을 향해 있습니다. 문 앞에는 읽다 만 책이 쌓여 있습니다.')],
  ['home_lia','리아의 기록실',182,'집 구경',()=>residentHome('리아의 기록실','처마에 등불 일곱 개가 걸려 있습니다. 마지막 하나는 아직 꺼져 있습니다.')],
  ['home_sword','검사의 집',196,'영웅 교체',()=>heroHome('sword')],
  ['home_mage','마법사의 탑',140,'영웅 교체',()=>heroHome('mage')],
  ['home_bard','바드의 집',189,'영웅 교체',()=>heroHome('bard')],
  ['home_rogue','도적의 은신처',150,'영웅 교체',()=>heroHome('rogue')],
  ['home_monk','수도승의 도장',220,'영웅 교체',()=>heroHome('monk')],
  ['home_alchemist','연금술사의 공방',214,'영웅 교체',()=>heroHome('alchemist')],
  ['inn','달빛 여관',270,'모험 기록',()=>codex()],
  ['shop','잡화점',260,'칭호와 외형',()=>ACT.bookSkins()],
  ['forge','대장간',282,'진화 조합',()=>ACT.bookRecipes()],
  ['board','의뢰 게시판',108,'오늘의 임무',()=>missionsModal()],
  ['guild','모험가 길드',288,'데일리 도전',()=>dailyMenu()],
  ['well','별빛 우물',102,'별 보상',()=>worldMap()],
  ['potions','물약 상점',200,'패턴 족보',()=>ACT.bookHands()],
  ['chapel','빛의 성당',244,'숙련도',()=>ACT.bookTrials()],
  ['home','영웅의 집',270,'영웅 선택',()=>showSelect()],
  ['portal','던전 포탈',184,'던전 입장',()=>enterPortal()]
].map(([id,name,w,label,action])=>({id,name,w,label,action}));
// x: hero, cam: view centre, goal: where a tap sent the hero, then: what to do on arrival.
const village={index:villageStops.findIndex(s=>s.id==='board'),x:null,cam:0,width:0,face:1,walking:false,goal:null,then:null,entering:0,talk:null,near:null,gestureAt:0,hero:new Image()};
const VILLAGE_SPEED=280,VILLAGE_EDGE=40,RESIDENT_DX=-82,TALK_RANGE=52;
const villageKeys=new Set();
// Same order as RESIDENT_ART.
const residents=[
  ['forge','대장장이 브란','그 망치 자국 보이지? 무기 두 개를 하나로 벼린 자리야. 어떤 조합이 있는지 볼래?'],
  ['chapel','장로 에단','모험을 거듭할수록 손에 익는 기술이 있지. 자네의 숙련도를 살펴볼까?'],
  ['gate','경비병 로엔','성문 밖은 벌써 어두워졌어. 떠나기 전에 지도를 챙겨.'],
  ['inn','여관 주인 미라','늘 앉던 창가 자리를 비워 뒀어. 지난 모험 이야기를 들려줄래?'],
  ['board','리아','방금 새 의뢰를 붙였어. 잊어버리기 전에 수첩에 적어 둘까?'],
  ['shop','상인 무','등불 아래서 보면 옷감의 빛깔이 더 선명하지. 어울리는 걸 골라 봐.']
];
// Each sheet is 8 frames of 64px across; rows are idle, walk and, for residents, gesture.
const RESIDENT_ART=['bran','ethan','loen','mira','lia','mu'],RESIDENT_FPS=[7,16,8];
const GESTURE_TIME=8/RESIDENT_FPS[2];
const residentArt=RESIDENT_ART.map(()=>new Image());
function loadResidents(){
  residentArt.forEach((img,i)=>{if(!img.src)img.src='assets/villagers/motion/'+RESIDENT_ART[i]+'.png?v=6.12';});
}
const HERO_KEY='patternDungeonHero',STORY_KEY='patternDungeonStorySeen',STROKE_KEY='patternDungeonFirstStroke';
// The hero picked at the house, who walks the village and starts the next run.
function villageHero(){
  const k=hasLS?localStorage.getItem(HERO_KEY):null;
  return k&&Object.hasOwn(CLS,k)&&!clsLocked(k)?k:'sword';
}
const strokeDone=()=>rdo(STROKE_KEY)||getBestStage()>0;
const villageHeroSrc=cls=>'assets/villagers/heroes/'+cls+'.png?v=6.13';
// Every art pixel covers the same whole number of screen pixels where that stays close to the wanted size.
function dotSize(want){
  const unit=64/UI.dpr,size=Math.round(want/unit)*unit;
  return Math.abs(size-want)<=want*.3?size:want;
}
// x is the middle of the sprite and y the ground under its feet.
function drawVillager(c,img,row,t,x,y,size,face=1){
  if(!img.naturalWidth)return;
  if(set.lowStim)row=t=0;
  const snap=v=>Math.round(v*UI.dpr)/UI.dpr;
  c.save();
  c.imageSmoothingEnabled=false;
  c.translate(snap(x),snap(y-size*59/64));c.scale(face,1);
  c.drawImage(img,Math.floor(t*RESIDENT_FPS[row])%8*64,row*64,64,64,-size/2,0,size,size);
  c.restore();
}
function drawResident(c,i,...at){drawVillager(c,residentArt[i],...at);}
const villageStop=id=>villageStops.find(s=>s.id===id);
const residentX=id=>villageStop(id).x+RESIDENT_DX;
function talkToResident([id,name,line]){
  if(modalOn||village.entering)return;
  const stop=villageStop(id);
  haltVillage();
  village.talk=stop;
  village.gestureAt=UI.t;
  village.face=Math.sign(residentX(id)-village.x)||village.face;
  openModal('<h2>'+name+'</h2><p class="say">'+line+'</p>'+
    B('residentAction','',stop.label,'go')+B('close','','돌아가기'));
}
ACT.residentAction=()=>{const stop=village.talk;closeModal();openStop(stop);};

function residentHome(title,line){
  openModal('<h2>'+title+'</h2><p class="say">'+line+'</p>'+B('close','','돌아가기','go'));
}
function heroHome(cls){
  const k=CLS[cls],need=CLS_UNLOCK[cls],here=villageHero()===cls;
  openModal('<h2>'+villageStop('home_'+cls).name+'</h2><p>'+k.desc+'</p>'+(
    clsLocked(cls)?'<p class="sm">문이 잠겨 있습니다. '+(need===1?'첫 모험을 마치면':'최고 '+need+'층에 도달하면')+' 열립니다.</p>'
    :here?'<p class="sm">지금 함께하는 영웅입니다.</p>'
    :B('moveIn','data-i="'+cls+'"',k.name+' 선택하기','go'))+B('close','','돌아가기'));
}
ACT.moveIn=cls=>{closeModal();pickClass(cls);};

function enterVillage(){
  closeModal();
  S=null;M=null;SKEY=MAIN_KEY;projs.length=0;
  loadResidents();
  haltVillage();
  let edge=0;
  for(const stop of villageStops){
    stop.x=edge+stop.w/2;
    edge+=stop.w+24;
    if(!stop.img){
      stop.img=new Image();
      stop.img.src='assets/village/'+stop.id+'.webp';
    }
  }
  village.hero.src=villageHeroSrc(villageHero());
  village.width=edge-24;
  village.entering=0;
  // Come back outside the portal, not inside it.
  village.x=Math.min(village.x??villageStops[village.index].x,portalX()-90);
  showScreen('village');
}
function haltVillage(){
  village.goal=village.then=null;
  village.walking=false;
  villageKeys.clear();
}
// The street ends inside the dungeon portal: walking that far enters it.
const portalX=()=>villageStop('portal').x;
function enterPortal(){
  if(modalOn||village.entering)return;
  if(village.x<portalX())return walkTo(portalX());
  haltVillage();
  sfx.ok();
  village.entering=.01;
}
function startDungeon(){
  const run=readSnapshot(),hero=villageHero();
  if(!run)return strokeDone()?newRun():firstStroke();
  if(run.cls===hero)return ACT.cont();
  // The saved run belongs to another hero: ask before replacing it.
  village.entering=0;
  village.x=portalX()-90;
  openModal('<h2>던전 포탈</h2><p>'+CLS[run.cls].name+'의 '+run.stage+'층 모험이 남아 있습니다.</p>'+
    B('cont','',CLS[run.cls].name+' 모험 이어하기','go')+B('newRun','',CLS[hero].name+' 새 모험 (기존 모험 삭제)')+B('close','','돌아가기'));
}
function newRun(){
  closeModal();
  SKEY=MAIN_KEY;
  newGame(villageHero(),null,{seed:seedRequest});
}
ACT.newRun=newRun;
function walkTo(x,then=null){
  if(modalOn||village.entering)return;
  village.goal=Math.max(VILLAGE_EDGE,Math.min(portalX(),x));
  village.then=then;
}
function openStop(stop){haltVillage();village.talk=null;ensureAudio();stop.action();}
// Tapping a building walks to it; tapping the one the hero stands at opens it.
function visitStop(i){
  const stop=villageStops[i];
  if(!stop||modalOn||village.entering)return;
  if(Math.abs(village.x-stop.x)<=stop.w/2)openStop(stop);
  else walkTo(stop.x);
}
function visitResident(r){
  const x=residentX(r[0]),side=Math.sign(village.x-x)||1;
  if(Math.abs(village.x-x)<=TALK_RANGE-RESIDENT_DX)talkToResident(r);
  else walkTo(x+side*TALK_RANGE,()=>talkToResident(r));
}
const nearResident=()=>residents.find(r=>Math.abs(village.x-residentX(r[0]))<=TALK_RANGE);
function villageAct(){
  const r=nearResident();
  if(r)talkToResident(r);
  else if(!modalOn)openStop(villageStops[village.index]);
}
// A quick tap still takes one visible step; holding keeps walking.
function nudgeVillage(dir){walkTo(village.x+dir*36);}
const villageDir=e=>({ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1}[e.code]);
window.addEventListener('keydown',e=>{
  if(curScr!=='village'||modalOn||e.altKey||e.metaKey||e.ctrlKey)return;
  const dir=villageDir(e);
  if(dir){
    if(!e.repeat)nudgeVillage(dir);
    villageKeys.add(e.code);
  }else if(e.key==='Escape')showTitle();
  else if(['Enter','ArrowUp','KeyW'].includes(e.code)){if(!e.repeat)villageAct();}
  else return;
  e.preventDefault();
});
window.addEventListener('keyup',e=>villageKeys.delete(e.code));
window.addEventListener('blur',()=>villageKeys.clear());

// Held direction from keys, the arrow buttons, or a sideways drag on the street.
function heldDir(){
  const p=UI.ptr;
  if(p?.r?.key==='townLeft')return -1;
  if(p?.r?.key==='townRight')return 1;
  if(p?.r?.walk&&Math.abs(p.x-p.x0)>14)return Math.sign(p.x-p.x0);
  let dir=0;
  for(const code of villageKeys)dir+=villageDir({code});
  return Math.sign(dir);
}
function stepVillage(dt,half){
  const v=village,from=v.x;
  if(modalOn)haltVillage();
  else if(v.entering){
    v.entering+=dt*1.8;
    if(v.entering>=1||set.lowStim){startDungeon();return;}
  }else{
    const dir=heldDir(),step=dt*VILLAGE_SPEED;
    if(dir){
      v.x+=dir*step;v.face=dir;
      if(v.then||v.goal!==null&&(v.goal-v.x)*dir<=0)v.goal=v.then=null;
    }else if(v.goal!==null){
      const dx=v.goal-v.x;
      if(dx)v.face=Math.sign(dx);
      if(Math.abs(dx)<=step||set.lowStim){
        const then=v.then;
        v.x=v.goal;v.goal=v.then=null;
        if(then)then();
      }else v.x+=v.face*step;
    }
    v.x=Math.max(VILLAGE_EDGE,Math.min(portalX(),v.x));
    if(v.x===portalX()&&from<v.x)enterPortal();
  }
  v.walking=v.x!==from||v.entering>0;
  // Stop scrolling at either end of the street and let the hero walk to the edge.
  v.cam=v.width<=half*2?v.width/2:Math.max(half,Math.min(v.width-half,v.x));
  const gap=s=>Math.abs(v.x-s.x)-s.w/2;
  v.index=villageStops.reduce((best,s,i)=>gap(s)<gap(villageStops[best])?i:best,0);
}

const skyArt={key:'',cv:document.createElement('canvas')};
// The sky is hundreds of whole-pixel blocks. Repaint it only when it scrolls or the layout changes.
function villageSky(c,w,h,ground,x,moonX=.77,moonY=.27){
  const sw=Math.ceil(w),sh=Math.ceil(h),at=Math.round(x*2)/2,key=[sw,sh,ground,at,moonX,moonY].join();
  if(skyArt.key!==key){
    skyArt.key=key;
    if(skyArt.cv.width!==sw||skyArt.cv.height!==sh){skyArt.cv.width=sw;skyArt.cv.height=sh;}
    paintSky(skyArt.cv.getContext('2d'),sw,sh,ground,at,moonX,moonY);
  }
  const smooth=c.imageSmoothingEnabled;
  c.imageSmoothingEnabled=false;c.drawImage(skyArt.cv,0,0);c.imageSmoothingEnabled=smooth;
}
function paintSky(c,w,h,ground,x,moonX,moonY){
  const sky=c.createLinearGradient(0,0,0,ground);
  sky.addColorStop(0,'#141937');sky.addColorStop(1,'#ffc287');
  sky.addColorStop(.44,'#584a91');sky.addColorStop(.75,'#e98585');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const mod=(a,b)=>((a%b)+b)%b;
  for(let i=0;i<55;i++){
    c.fillStyle=i%3?'#ffe6c180':'#fff1bc';
    c.fillRect(Math.floor(mod(i*137-x*.032,w)),Math.floor((i*53%101)*ground/170),2,2);
  }
  const mx=Math.round(w*moonX-x*.018),my=Math.round(ground*moonY);
  c.fillStyle='#ffe5aa';
  for(let i=-22;i<=22;i+=2){
    const r=2*Math.round(Math.sqrt(484-i*i)/2);
    c.fillRect(mx-r,my+i,r*2,2);
  }
  for(let layer=1;layer<=3;layer++){
    c.fillStyle=['','#795180','#4d3968','#282340'][layer];
    for(let i=0;i<w;i+=4){
      const n=i+x*layer*.12;
      const y=ground-Math.round((.55-.1*layer)*ground+25*Math.sin(n*.014+layer)+10*Math.cos(n*.037));
      c.fillRect(i,y,4,ground-y);
      if(layer===3&&i%12===0){
        for(let k=0;k<7;k++)c.fillRect(i-k*2,y-36+k*6,k*4+2,9);
      }
    }
  }
}
function drawVillage(c,A,dt){
  const v=village,stops=villageStops,w=A.w,h=UI.H;
  const scale=Math.max(.2,Math.min(w/370,(h-144)/390,1.32)),ground=Math.round(h-116-44*scale);
  const mid=w/2;
  stepVillage(dt,mid/scale);
  const stop=stops[v.index],walking=v.walking,near=nearResident();
  // Residents greet the hero once on approach and keep gesturing while they talk.
  if(!modalOn){
    v.talk=null;
    if(near!==v.near){v.near=near;v.gestureAt=UI.t;}
  }
  const toX=x=>mid+(x-v.cam)*scale;
  c.save();c.translate(A.x,0);
  villageSky(c,w,h,ground,v.cam);
  c.fillStyle=grad(c,ground,h,'#805169','#100f25');c.fillRect(0,ground,w,h-ground);
  for(let row=0;row<8;row++){
    const y=ground+row*13;
    for(let i=-1;i<w/46+1;i++){
      const x=Math.round(i*46-(v.cam*scale%46)+row%2*23);
      c.fillStyle=row%2?'#ffcb9624':'#30193844';c.fillRect(x,y,43,10);
      c.fillStyle='#ffcd9133';c.fillRect(x+3,y,24,2);
    }
  }
  hit({x:A.x,y:56,w,h:h-150,key:'street',walk:true,
    click:e=>walkTo(v.cam+(e.clientX-A.x-mid)/scale)});
  for(const s of stops){
    const width=s.w*scale,left=Math.round(toX(s.x)-width/2);
    if(left>w||left+width<0||!s.img.naturalWidth)continue;
    const height=Math.round(width*s.img.naturalHeight/s.img.naturalWidth);
    c.drawImage(s.img,left,ground-height,Math.round(width),height);
    hit({x:A.x+Math.max(0,left),y:ground-height,w:Math.min(w,left+width)-Math.max(0,left),h:height+25,key:'visit-'+s.id,walk:true,click:()=>visitStop(stops.indexOf(s))});
  }
  residents.forEach((r,i)=>{
    const [id,name]=r;
    const x=Math.round(toX(residentX(id))),size=dotSize(96*scale);
    if(x+size/2<0||x-size/2>w)return;
    const y=ground+12*scale;
    c.fillStyle='#180f2888';c.beginPath();c.ellipse(x,y,28*scale,5*scale,0,0,Math.PI*2);c.fill();
    const since=UI.t-v.gestureAt,gesture=v.talk?v.talk.id===id:r===near&&since<GESTURE_TIME;
    drawResident(c,i,gesture?2:0,gesture?since:UI.t+i*.37,x,y,size);
    if(r===near||!near&&!walking&&id===stop.id){
      const top=Math.round(y-size-22);
      c.fillStyle='#17132be8';c.fillRect(x-42,top,84,22);
      text(c,name,x,top+11,fnt(12,700),'#ffe39b','center');
    }
    const left=Math.max(0,x-size/2),top=y-size-22;
    hit({x:A.x+left,y:top,w:Math.min(w,x+size/2)-left,h:size+26,
      key:'npc-'+id,walk:true,click:()=>visitResident(r)});
  });
  // Entering: step back into the archway, shrinking and fading out.
  const e=v.entering,size=scale*(1-.35*e),heroX=toX(v.x),heroY=ground+36*scale*(1-e);
  c.save();c.globalAlpha=1-e;
  c.fillStyle='#180f2877';c.beginPath();c.ellipse(heroX,heroY,28*size,5*size,0,0,Math.PI*2);c.fill();
  drawVillager(c,v.hero,walking?1:0,UI.t,heroX,heroY,dotSize(96*scale)*(1-.35*e),v.face);
  c.restore();
  c.fillStyle=grad(c,h-110,h,'#10112700','#101127');c.fillRect(0,h-110,w,110);
  text(c,'별빛 마을',mid,33,fnt(19,800),'#ffdf9a','center');
  text(c,(v.index+1)+' / '+stops.length,w-18,33,fnt(13,700),'#eee2ff','right');
  stops.forEach((s,i)=>{
    c.fillStyle=i===v.index?'#ffdd80':'#ffffff55';
    c.fillRect(mid+(i-(stops.length-1)/2)*10-3,56,6,4);
  });
  if(!strokeDone()&&!hasSave()){
    const nudge=set.lowStim?0:Math.round(3*Math.sin(UI.t*5));
    text(c,'오른쪽 끝 던전까지 걸어가세요  ▶',mid+nudge,82,fnt(14,700),'#fff1bc','center');
  }
  text(c,near?near[1]:stop.name,mid,h-87,fnt(17,800),'#fff1cc','center');
  c.restore();
  button(c,A.x+12,10,68,44,'타이틀','ghost',showTitle,{key:'townExit',size:13});
  for(const d of [-1,1]){
    button(c,A.x+(d<0?16:w-72),h-65,56,50,d<0?'◀':'▶','ghost',null,
      {key:d<0?'townLeft':'townRight',disabled:v.entering>0||d<0&&v.x===VILLAGE_EDGE,r:16}).down=()=>nudgeVillage(d);
  }
  button(c,A.x+84,h-65,w-168,50,near?'대화하기':stop.label,'go',villageAct,{key:'townAction',r:16});
}
