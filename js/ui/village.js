// World positions are independent of the viewport and of the active run.
const villageStops=[
  ['gate','마을 성문',270,'모험 지도',()=>worldMap()],
  // Homes sit left of the start, so the walk to the portal stays short. Widths keep their pixels as large as the other buildings'.
  ['home_loen','로엔의 망루',166,'집 구경',()=>residentHome('경비병 로엔의 망루','창문의 불은 밤새 켜 둡니다. 창대는 언제든 집을 수 있게 문 옆에 세워 두었습니다.')],
  ['home_ethan','에단의 서재',242,'집 구경',()=>residentHome('장로 에단의 서재','망원경은 오늘도 별빛 우물 위의 하늘을 향해 있습니다. 책상 위에는 읽다 만 책이 쌓여 있습니다.')],
  ['home_lia','리아의 기록실',185,'집 구경',()=>residentHome('리아의 기록실','처마에 등불 일곱 개가 걸려 있습니다. 마지막 하나는 아직 꺼져 있습니다.')],
  ['inn','달빛 여관',281,'모험 도감',()=>codex()],
  ['shop','잡화점',218,'칭호',()=>bookTitles('close')],
  ['forge','대장간',283,'진화 조합',()=>showBuild('close')],
  ['board','의뢰 게시판',125,'오늘의 임무',()=>missionsModal()],
  ['guild','모험가 길드',268,'데일리 도전',()=>dailyMenu()],
  ['well','별빛 우물',133,'별 보상',()=>worldMap()],
  ['potions','물약 상점',195,'패턴 족보',()=>bookHands('close')],
  ['chapel','빛의 성당',220,'숙련도',()=>bookTrials('close')],
  ['home','영웅의 집',260,'들어가기',()=>showSelect()],
  ['portal','던전 포탈',224,'던전 입장',()=>enterPortal()]
].map(([id,name,w,label,action])=>({id,name,w,label,action}));
// x: hero, cam: view centre, goal: where a tap sent the hero, then: what to do on arrival.
const village={index:villageStops.findIndex(s=>s.id==='board'),x:null,cam:0,width:0,face:1,walking:false,goal:null,then:null,speed:280,entering:0,talk:null,near:null,gestureAt:0,hero:new Image()};
const VILLAGE_EDGE=40,RESIDENT_DX=-82,TALK_RANGE=52;
const villageKeys=new Set();
// Same order as RESIDENT_ART.
const residents=[
  ['forge','대장장이 브란','그 망치 자국 보이지? 무기 두 개를 하나로 벼린 자리야. 어떤 조합이 있는지 볼래?'],
  ['chapel','장로 에단','모험을 거듭할수록 손에 익는 기술이 있지. 자네의 숙련도를 살펴볼까?'],
  ['gate','경비병 로엔','성문 밖은 벌써 어두워졌어. 떠나기 전에 지도를 챙겨.'],
  ['inn','여관 주인 미라','늘 앉던 창가 자리를 비워 뒀어. 지난 모험 이야기를 들려줄래?'],
  ['board','리아','방금 새 의뢰를 붙였어. 잊어버리기 전에 수첩에 적어 둘까?'],
  ['shop','상인 무','이름난 모험가에게는 칭호가 따라붙지. 자네는 무엇으로 불리고 있나?']
];
// Each sheet is 8 frames of 64px across; rows are idle, walk and, for residents, gesture.
const RESIDENT_ART=['bran','ethan','loen','mira','lia','mu'],RESIDENT_FPS=[7,16,8];
const GESTURE_TIME=8/RESIDENT_FPS[2];
const residentArt=RESIDENT_ART.map(()=>new Image());
function loadResidents(){
  residentArt.forEach((img,i)=>{if(!img.src)img.src='assets/villagers/motion/'+RESIDENT_ART[i]+'.webp?v=6.35';});
}
const HERO_KEY='patternDungeonHero',STORY_KEY='patternDungeonStorySeen',STROKE_KEY='patternDungeonFirstStroke';
// The hero picked at the house, who walks the village and starts the next run.
function villageHero(){
  const k=hasLS?localStorage.getItem(HERO_KEY):null;
  return k&&Object.hasOwn(CLS,k)&&!clsLocked(k)?k:'sword';
}
const strokeDone=()=>rdo(STROKE_KEY)||getBestStage()>0;
const villageHeroSrc=cls=>'assets/villagers/heroes/'+cls+'.webp?v=6.35';
// Every art pixel covers the same whole number of screen pixels where that stays close to the wanted size.
function dotSize(want){
  const unit=64/UI.dpr,size=Math.round(want/unit)*unit;
  return Math.abs(size-want)<=want*.3?size:want;
}
// x is the middle of the sprite and y the ground under its feet.
// side: where the sun stands, see litSprite.
const villagerFrame=(row,t)=>set.lowStim?[0,0,64,64]:[Math.floor(t*RESIDENT_FPS[row])%8*64,row*64,64,64];
function drawVillager(c,img,row,t,x,y,size,face=1,side=0){
  if(!img.naturalWidth)return;
  const snap=v=>Math.round(v*UI.dpr)/UI.dpr;
  c.save();
  c.imageSmoothingEnabled=false;
  c.translate(snap(x),snap(y-size*59/64));c.scale(face,1);
  c.drawImage(litSprite(img,side*face),...villagerFrame(row,t),-size/2,0,size,size);
  c.restore();
}
// y is measured from the ground line. The feet sit 5 of 64 rows above the frame's edge.
function standShadow(img,row,t,x,y,size,w,face=1){
  if(!img.naturalWidth)return;
  const [sx,sy]=villagerFrame(row,t);
  castShadow(img,[sx,sy,64,59],x,y,size,size*59/64,w,face);
  contactShade(x,y,size*.22,size*.035);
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
      stop.img.src='assets/village/'+stop.id+'.webp?v=6.38';
    }
  }
  village.hero.src=villageHeroSrc(villageHero());
  for(const img of [...villageStops.map(s=>s.img),...residentArt,village.hero])lightOf(img);
  village.width=edge-24;
  village.entering=0;
  // Come back outside the portal, not inside it.
  village.x=Math.min(village.x??villageStops[village.index].x,portalX()-90);
  showScreen('village');
}
function halt(v){
  v.goal=v.then=null;
  v.walking=false;
  villageKeys.clear();
}
const haltVillage=()=>halt(village);
// The street ends inside the dungeon portal: walking that far enters it.
const portalX=()=>villageStop('portal').x;
function enterPortal(){
  if(modalOn||village.entering)return;
  if(village.x<portalX())return walkTo(portalX());
  haltVillage();
  const run=readSnapshot(),hero=villageHero();
  if(run&&run.cls!==hero)return otherRunModal(run,hero);
  openModal('<h2>던전 포탈</h2><p>던전에 들어갈까요?</p><p class="sm">'+heroName(hero)+' · '+(run?run.stage+'층부터 이어집니다.':'1층부터 시작합니다.')+'</p>'+
    B('dungeonGo','','들어가기','go')+B('dungeonStay','','돌아가기'));
}
ACT.dungeonGo=()=>{closeModal();sfx.ok();village.entering=.01;};
// Step away from the portal, so walking right asks again.
ACT.dungeonStay=()=>{closeModal();village.x=portalX()-90;};
// The saved run belongs to another hero: ask before replacing it.
function otherRunModal(run,hero){
  openModal('<h2>던전 포탈</h2><p>'+heroName(run.cls)+'의 '+run.stage+'층 모험이 남아 있습니다.</p>'+
    B('cont','',CLS[run.cls].nick+'의 모험 이어하기','go')+B('newRun','',CLS[hero].nick+'의 새 모험 (기존 모험 삭제)')+B('dungeonStay','','돌아가기'));
}
function townMenu(){
  if(modalOn||village.entering)return;
  ensureAudio();sfx.click();haltVillage();
  openModal('<h2>마을 메뉴</h2><p class="sm">함께하는 영웅 · '+heroName(villageHero())+'</p>'+
    B('townBook','','모험 도감')+B('townSet','','설정')+B('townTitle','','저장하고 타이틀로 이동')+B('close','','닫기','go'));
}
ACT.townBook=()=>codex();ACT.townSet=()=>settingsModal();ACT.townTitle=()=>showTitle();
function startDungeon(){
  const run=readSnapshot(),hero=villageHero();
  if(!run)return strokeDone()?newRun():firstStroke();
  if(run.cls===hero)return ACT.cont();
  village.entering=0;
  village.x=portalX()-90;
  otherRunModal(run,hero);
}
function newRun(){
  closeModal();
  SKEY=MAIN_KEY;
  // A seed is for one run only.
  const seed=seedRequest;
  seedRequest='';
  newGame(villageHero(),null,{seed});
}
ACT.newRun=newRun;
function walkTo(x,then=null){
  if(modalOn||village.entering)return;
  village.goal=Math.max(VILLAGE_EDGE,Math.min(portalX(),x));
  village.then=then;
}
function openStop(stop){haltVillage();village.talk=null;ensureAudio();stop.action();}
// Tapping a building walks there and goes in.
function visitStop(i){
  const stop=villageStops[i];
  if(!stop||modalOn||village.entering)return;
  if(Math.abs(village.x-stop.x)<=stop.w/2)openStop(stop);
  else walkTo(stop.x,()=>openStop(stop));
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
// Enter presses the main button of a town dialog and Escape the one that leaves it.
// Deleting a saved run always takes a click.
function dialogKey(key){
  const b=key==='Enter'?UI.find('.go'):key==='Escape'?['close','dungeonStay','newgNo','codex'].map(a=>UI.find('[data-a='+a+']')).find(Boolean):null;
  if(!b||['newg','newRun'].includes(b.node?.attrs['data-a']))return false;
  b.click();
  return true;
}
window.addEventListener('keydown',e=>{
  const home=curScr==='sel';
  if(!home&&curScr!=='village'||e.altKey||e.metaKey||e.ctrlKey)return;
  if(modalOn){if(!e.repeat&&dialogKey(e.key))e.preventDefault();return;}
  const dir=villageDir(e);
  if(dir){
    if(!e.repeat)home?walkHouse(house.x+dir*8):nudgeVillage(dir);
    villageKeys.add(e.code);
  }else if(e.key==='Escape')home?enterVillage():townMenu();
  else if(['Enter','ArrowUp','KeyW'].includes(e.code)){if(!e.repeat)home?houseAct():villageAct();}
  else return;
  e.preventDefault();
});
window.addEventListener('keyup',e=>villageKeys.delete(e.code));
window.addEventListener('blur',()=>villageKeys.clear());

// Held direction from keys, the walking switch, or a sideways drag on the street.
function heldDir(){
  const p=UI.ptr;
  if(p?.r?.key==='walkSwitch')return switchDir(p.x);
  if(p?.r?.walk&&Math.abs(p.x-p.x0)>14)return Math.sign(p.x-p.x0);
  let dir=0;
  for(const code of villageKeys)dir+=villageDir({code});
  return Math.sign(dir);
}
// Phones walk with one switch: push the knob left or right and hold it there. Computers use the arrow keys.
const SWITCH={w:184,h:56,knob:64};
let touched=matchMedia('(pointer:coarse)').matches;
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touched=true;},true);
const touchScreen=()=>touched;
const switchDir=x=>{const dx=x-UI.app.x-UI.app.w/2;return Math.abs(dx)<12?0:Math.sign(dx);};
let knobX=0;
function drawWalkSwitch(c,A,dt,step){
  if(!touchScreen())return;
  const {w,h,knob}=SWITCH,x=A.x+(A.w-w)/2,y=UI.H-h-16;
  const r=hit({x,y,w,h:h+8,key:'walkSwitch'});
  // A quick push still takes one step.
  r.down=(e,px)=>{const d=switchDir(px);if(d)step(d);};
  const held=UI.ptr?.r?.key==='walkSwitch',dir=held?switchDir(UI.ptr.x):0,want=dir*((w-knob)/2-6);
  knobX+=(want-knobX)*(set.lowStim?1:Math.min(1,dt*22));
  plate(c,x,y,w,h,'slot','#a8693a');
  for(const d of [-1,1])text(c,d<0?'◀':'▶',x+w/2+d*(w/2-22),y+h/2,fnt(17,800),dir===d?'#ffd95c':'#e9cf98','center');
  btnBg(c,Math.round(x+(w-knob)/2+knobX),y+5,knob,h-14,'go',{press:held,hover:false})();
}
// Moves a walker by the held direction or towards its goal. The street and the hero house share it.
function stepWalker(v,dt,min,max){
  const from=v.x,dir=heldDir(),step=dt*v.speed;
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
  v.x=Math.max(min,Math.min(max,v.x));
  v.walking=v.x!==from;
}
function stepVillage(dt,half){
  const v=village,from=v.x;
  if(modalOn)haltVillage();
  else if(v.entering){
    v.entering+=dt*1.8;
    if(v.entering>=1||set.lowStim){startDungeon();return;}
  }else{
    stepWalker(v,dt,VILLAGE_EDGE,portalX());
    if(v.x===portalX()&&from<v.x)enterPortal();
  }
  v.walking=v.x!==from||v.entering>0;
  // Stop scrolling at either end of the street and let the hero walk to the edge.
  v.cam=v.width<=half*2?v.width/2:Math.max(half,Math.min(v.width-half,v.x));
  const gap=s=>Math.abs(v.x-s.x)-s.w/2;
  v.index=villageStops.reduce((best,s,i)=>gap(s)<gap(villageStops[best])?i:best,0);
}

// Rows of assets/village/background.webp, back to front: [y, height, rows above the ground line, scroll speed].
const BG_WIDTH=640,BG_LAYERS=[[0,420,420,0],[420,125,240,.03],[545,194,194,.07],[739,146,146,.15],[885,77,77,.3]];
const BG_STREET=[962,98,0,1];
const villageArt=new Image(),duskArt=new Image();
addEventListener('load',()=>{
  villageArt.src='assets/village/background.webp?v=6.28';
  duskArt.src='assets/village/dusk.webp?v=6.34';
});
function villageLayer(c,w,ground,x,k,[y,rows,above,speed],art=villageArt){
  if(!art.naturalWidth)return;
  const tile=BG_WIDTH*k;
  for(let left=-((Math.round(x*speed)%tile+tile)%tile);left<w;left+=tile)
    c.drawImage(art,0,y,BG_WIDTH,rows,left,ground-above*k,tile,rows*k);
}
// x: how far the view has scrolled, in screen pixels.
function villageBackdrop(c,w,h,ground,x){
  c.fillStyle='#5d4482';c.fillRect(0,0,w,ground);
  c.fillStyle='#734a6c';c.fillRect(0,ground,w,h-ground);
  const smooth=c.imageSmoothingEnabled,k=Math.max(1,Math.ceil(ground/BG_LAYERS[0][1]));
  c.imageSmoothingEnabled=false;
  // The sun sets behind the mountains, on the right at the start of the street and overhead at its end.
  SUN.x=Math.round(w*.77-x*.018);SUN.y=Math.round(ground-176*k);
  villageLayer(c,w,ground,x,k,BG_LAYERS[0],duskArt);
  villageLayer(c,w,ground,x,k,BG_LAYERS[1]);
  if(duskArt.naturalWidth)c.drawImage(duskArt,0,420,96,96,SUN.x-48*k,SUN.y-48*k,96*k,96*k);
  for(const layer of BG_LAYERS.slice(2))villageLayer(c,w,ground,x,k,layer);
  sunBloom(c,w,ground,k);
  villageLayer(c,w,ground,x,Math.max(2,k),BG_STREET);
  c.imageSmoothingEnabled=smooth;
}
// Village floor. Sizes are art pixels; one art pixel covers `k` screen pixels.
const ROAD={
  pixel:2,         // screen pixels per art pixel of the curb and cobbles, at scale 1
  curbRise:6,      // curb rows above the ground line: the grass that overlaps the houses
  curbHeight:17,   // curb rows drawn, from the top of road_curb.png
  cobbleHeight:36, // cobble rows drawn, from the top of road_cobble.png
  cobbleLip:3,     // dark rows at the top of the cobbles, shown only in the first course
  blendRise:2      // rows by which earth and grass climb up the curb
};
const DECAL={
  kinds:['decal_moss_stone','decal_gravel','decal_drain'],
  pixel:1,         // screen pixels per art pixel, at scale 1
  every:1,         // one decal per this many stops: 1 is the densest
  spread:12,       // how far a decal may stray sideways, in world units
  near:32,far:54   // the band its lower edge sits in, in world units below the ground line
};
const artPixel=(size,scale)=>Math.max(1,Math.round(size*scale));
const artReady=key=>!!(art[key]&&art[key].complete&&art[key].naturalWidth);
const roadReady=()=>artReady('road_curb')&&artReady('road_cobble');
// The same stop always gives the same number, so nothing shakes between frames.
function stopNoise(i,salt){
  let n=Math.imul(i+1,374761393)^Math.imul(salt+1,668265263);
  n=Math.imul(n^n>>>13,1274126177);
  return ((n^n>>>16)>>>0)/4294967296;
}
// One decal between a stop and the next. Kinds take turns, so neighbours never match.
const roadDecals=villageStops.slice(0,-1).map((s,i)=>i%DECAL.every?null:{
  stop:i,key:DECAL.kinds[(Math.floor(i/DECAL.every)+Math.floor(i/DECAL.every/3))%3],
  dx:(stopNoise(i,1)*2-1)*DECAL.spread,dy:DECAL.near+stopNoise(i,2)*(DECAL.far-DECAL.near),flip:stopNoise(i,3)<.5
}).filter(Boolean);
// origin: where world x=0 falls on screen. Only the tiles in view are drawn.
function roadTiles(c,img,w,origin,y,k,sy,rows){
  const tile=img.naturalWidth*k;
  for(let left=(origin%tile+tile)%tile-tile;left<w;left+=tile)
    c.drawImage(img,0,sy,img.naturalWidth,rows,left,y,tile,rows*k);
}
// Lays the curb and courses of cobbles below it.
function roadStones(c,curb,cobble,w,h,ground,origin,k){
  const top=ground-ROAD.curbRise*k,road=top+ROAD.curbHeight*k;
  roadTiles(c,curb,w,origin,top,k,0,ROAD.curbHeight);
  for(let y=road,sy=0;y<h;){
    const rows=ROAD.cobbleHeight-sy;
    roadTiles(c,cobble,w,origin,y,k,sy,rows);
    y+=rows*k;sy=ROAD.cobbleLip;
  }
  return road;
}
// The same stones once more, but only where they shine. Drawn on the light layer, so ground is 0.
function roadShine(c,w,h,scale,toX){
  if(roadReady()&&artReady('shine_curb')&&artReady('shine_cobble'))
    roadStones(c,art.shine_curb,art.shine_cobble,w,h,0,Math.floor(toX(0)),artPixel(ROAD.pixel,scale));
}
// Paints the curb, the cobbles and the decals over the old street. False: not ready, so the old street stays.
function villageRoad(c,w,h,ground,scale,toX){
  if(!roadReady())return false;
  const smooth=c.imageSmoothingEnabled,k=artPixel(ROAD.pixel,scale),origin=Math.floor(toX(0));
  c.imageSmoothingEnabled=false;
  c.fillStyle='#181526';c.fillRect(0,ground,w,h-ground);
  const road=roadStones(c,art.road_curb,art.road_cobble,w,h,ground,origin,k);
  // Earth and grass spill from the curb over the cobbles.
  if(artReady('road_blend'))roadTiles(c,art.road_blend,w,origin,road-ROAD.blendRise*k,k,0,art.road_blend.naturalHeight);
  const dk=artPixel(DECAL.pixel,scale);
  for(const d of roadDecals){
    if(!artReady(d.key))continue;
    const img=art[d.key],s=villageStops[d.stop],dw=img.naturalWidth*dk,dh=img.naturalHeight*dk;
    const left=origin+Math.floor((s.x+s.w/2+12+d.dx)*scale-dw/2),y=Math.floor(ground+d.dy*scale)-dh;
    // The story shows this street before the houses have their places; then there is no spot for a decal.
    if(!(left<w&&left+dw>0))continue;
    c.save();c.translate(d.flip?left+dw:left,y);if(d.flip)c.scale(-1,1);
    c.drawImage(img,0,0,dw,dh);c.restore();
  }
  c.imageSmoothingEnabled=smooth;
  return true;
}
function nameTag(c,name,x,y){
  const f=fnt(12,700),half=Math.ceil(tw(c,name,f)/2)+7;
  x=Math.round(x);y=Math.round(y);
  c.fillStyle='#4a1d2ce8';c.fillRect(x-half,y,half*2,20);c.fillStyle='#ffb13d';c.fillRect(x-half,y+18,half*2,2);
  text(c,name,x,y+9,f,'#fff1cc','center');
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
  villageBackdrop(c,w,h,ground,v.cam*scale);
  hit({x:A.x,y:56,w,h:h-56,key:'street',walk:true,
    click:e=>walkTo(v.cam+(e.clientX-A.x-mid)/scale)});
  const seen=stops.map((s,i)=>{
    const width=s.w*scale,left=Math.round(toX(s.x)-width/2);
    if(left>w+80||left+width<-80||!s.img.naturalWidth)return null;
    return {s,i,width,left,height:Math.round(width*s.img.naturalHeight/s.img.naturalWidth)};
  }).filter(Boolean);
  const people=residents.map((r,i)=>{
    const since=UI.t-v.gestureAt,gesture=v.talk?v.talk.id===r[0]:r===near&&since<GESTURE_TIME;
    return {r,i,x:Math.round(toX(residentX(r[0]))),y:ground+12*scale,size:dotSize(96*scale),row:gesture?2:0,t:gesture?since:UI.t+i*.37};
  }).filter(p=>p.x+p.size/2>=0&&p.x-p.size/2<=w);
  // Entering: step back into the archway, shrinking and fading out.
  const e=v.entering,heroX=toX(v.x),heroY=ground+36*scale*(1-e),heroSize=dotSize(96*scale)*(1-.35*e);
  // Every shadow goes on one layer, relative to the ground line.
  beginStreet(w,h-ground);
  for(const b of seen){castShadow(b.s.img,null,b.left+b.width/2,0,b.width,b.height,w);contactShade(b.left+b.width/2,0,b.width*.5,7*scale);}
  for(const p of people)standShadow(residentArt[p.i],p.row,p.t,p.x,p.y-ground,p.size,w);
  if(e<.5)standShadow(v.hero,walking?1:0,UI.t,heroX,heroY-ground,heroSize,w,v.face);
  for(const {s,i,width,left,height} of seen){
    c.imageSmoothingEnabled=true;
    drawHouse(c,s.id,s.img,litSprite(s.img,sunSide(left+width/2,w)),left,ground-height,Math.round(width),height,i);
    drawGlow(c,s.img,left,ground-height,Math.round(width),height,i);
    if(left>w||left+width<0)continue;
    hit({x:A.x+Math.max(0,left),y:ground-height,w:Math.min(w,left+width)-Math.max(0,left),h:height+25,key:'visit-'+s.id,walk:true,click:()=>visitStop(i)});
  }
  villageRoad(c,w,h,ground,scale,toX);
  endStreet(c,w,ground,h,g=>roadShine(g,w,h-ground,scale,toX));
  people.forEach(({r,i,x,y,size,row,t})=>{
    const [id,name]=r;
    drawResident(c,i,row,t,x,y,size,1,sunSide(x,w));
    if(r===near||!near&&!walking&&id===stop.id){
      const top=Math.round(y-size-22);
      c.fillStyle='#17132be8';c.fillRect(x-42,top,84,22);
      text(c,name,x,top+11,fnt(12,700),'#ffe39b','center');
    }
    const left=Math.max(0,x-size/2),top=y-size-22;
    hit({x:A.x+left,y:top,w:Math.min(w,x+size/2)-left,h:size+26,
      key:'npc-'+id,walk:true,click:()=>visitResident(r)});
  });
  c.save();c.globalAlpha=1-e;
  drawVillager(c,v.hero,walking?1:0,UI.t,heroX,heroY,heroSize,v.face,sunSide(heroX,w));
  if(!e)nameTag(c,CLS[villageHero()].nick,heroX,heroY-heroSize-8);
  c.restore();
  text(c,'별빛 마을',mid,33,fnt(19,800),'#ffdf9a','center');
  stops.forEach((s,i)=>{
    c.fillStyle=i===v.index?'#ffdd80':'#ffffff55';
    c.fillRect(mid+(i-(stops.length-1)/2)*10-3,56,6,4);
  });
  if(!strokeDone()&&!hasSave()){
    const nudge=set.lowStim?0:Math.round(3*Math.sin(UI.t*5));
    text(c,'오른쪽 끝 던전까지 걸어가세요  ▶',mid+nudge,82,fnt(14,700),'#fff1bc','center');
  }
  // The house in front of the hero carries its name and what waits inside.
  const here=seen.find(b=>b.s===stop);
  if(here&&!near&&!e&&!modalOn&&Math.abs(v.x-stop.x)<=stop.w/2){
    const name=stop.name,what=stop.label+(touchScreen()?'':' · Enter'),bw=Math.ceil(Math.max(tw(c,name,fnt(14,800)),tw(c,what,fnt(12,700))))+28;
    const bx=Math.round(Math.max(8,Math.min(w-8-bw,here.left+here.width/2-bw/2))),by=Math.max(strokeDone()||hasSave()?72:100,ground-here.height-52);
    plate(c,bx,by,bw,44,'slab','#ffd95c');
    text(c,name,bx+bw/2,by+15,fnt(14,800),'#fff1cc','center');text(c,what,bx+bw/2,by+32,fnt(12,700),TH.gold,'center');
    hit({x:A.x+bx,y:by,w:bw,h:44,key:'stopSign',click:()=>visitStop(v.index)});
  }
  c.restore();
  const mr=hit({x:A.x+w-56,y:10,w:44,h:44,key:'townMenu',click:townMenu}),ms=regState(mr);
  btnBg(c,A.x+w-56,10,44,44,'ghost',ms)();icoMenu(c,A.x+w-34,32+(ms.press?4:0),16);
  drawWalkSwitch(c,A,dt,nudgeVillage);
}
