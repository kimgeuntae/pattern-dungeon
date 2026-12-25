// The living room of the hero house. The hero walks around and talks to the others; whoever is unlocked
// can take over, and the two trade places. x and y count the room's own pixels from its top left corner.
const ROOM={w:177,h:69,left:14,right:163,start:88,spots:[32,61,113,137,161],feet:61,heroFeet:65,person:37,
  talk:15,beside:10,lamps:[[62,37],[89.5,37],[117,37]],zoom:6};
const house={x:ROOM.start,cam:0,face:1,walking:false,goal:null,then:null,speed:56,who:[],room:new Image(),art:{}};
// open: ready to go. shut: not unlocked yet, so they stay home whatever you say.
const HOUSE_TALK={
  sword:{open:['검은 이미 갈아 두었어. 이번에는 내가 앞장설까?','문밖이 조용하네. 이럴 때가 나서기 좋지.','네가 부르면 언제든 간다.']},
  mage:{open:['마침 새 주문을 시험해 보고 싶었어. 같이 갈까?','책은 충분히 읽었어. 이제 불꽃을 보여 줄 차례야.','던전 안은 추울 테지? 내가 따뜻하게 해 줄게.'],
    shut:['이 장만 더 읽고. 아직 주문 하나를 다 못 외웠어.','지금 나가면 파이어볼이 아니라 불똥만 튈걸. 같이 못 가.','책장 정리가 먼저야. 오늘은 갈 수 없어.']},
  bard:{open:['새 노래에 어울리는 모험이 필요했어. 나랑 갈래?','발소리 박자가 좋은걸. 함께 걸을까?','류트 줄도 새로 갈았어. 출발만 하면 돼.'],
    shut:['아직 첫 소절도 못 정했어. 이대로는 같이 못 가.','목이 잠겨서 말이야. 오늘은 난롯가를 지킬게.','네 첫 모험 이야기를 먼저 들려줘. 노래는 그다음이야.']},
  rogue:{open:['자물쇠든 함정이든 맡겨. 이번엔 나로 할래?','발소리 하나 안 내고 다녀올 수 있어.','한몫 챙길 만한 곳이지? 나도 끼워 줘.'],
    shut:['쉿, 빚쟁이가 지나갈 때까지는 못 나가.','거기 함정은 네가 먼저 살펴보고 와. 난 아직 안 가.','단검을 하나 잃어버렸어. 찾기 전에는 못 가.']},
  monk:{open:['마음은 고요하고 주먹은 준비되었습니다. 함께 가시겠습니까?','수련의 끝은 늘 길 위에 있더군요.','호흡을 맞춰 봅시다. 제가 나서지요.'],
    shut:['아직 명상이 끝나지 않았습니다. 지금은 갈 수 없습니다.','더 깊은 곳을 보고 오십시오. 그때 함께하겠습니다.','오늘은 천 번을 더 내질러야 합니다. 먼저 가시지요.']},
  alchemist:{open:['시약은 넉넉해. 터뜨릴 곳만 알려 줘!','새 배합을 시험할 상대가 필요했거든. 같이 갈까?','가방에 든 병은 흔들지 마. 자, 갈 준비 됐어.'],
    shut:['지금 끓이는 중이야! 자리를 비우면 이 집이 날아가.','폭발하지 않는 배합을 아직 못 찾았어. 그래서 못 가.','눈썹이 다 자랄 때까지는 안 나갈 거야.']}
};
const unlockHint=k=>(CLS_UNLOCK[k]===1?'첫 모험을 마치면':'최고 '+CLS_UNLOCK[k]+'층에 도달하면')+' 함께 갈 수 있습니다.';
function showSelect(){
  closeModal();
  S=null;projs.length=0;
  if(!house.room.src)house.room.src='assets/house/room.webp?v=6.39';
  for(const k of Object.keys(CLS)){
    if(!house.art[k]){house.art[k]=new Image();house.art[k].src=villageHeroSrc(k);}
    lightOf(house.art[k]);
  }
  halt(house);
  house.x=ROOM.start;house.face=1;
  house.who=Object.keys(CLS).filter(k=>k!==villageHero());
  showScreen('sel');
}
// The new hero steps in where the old one stood, and the old one takes the free spot.
function pickClass(k){
  const old=villageHero();
  if(clsLocked(k)||k===old)return;
  ensureAudio();sfx.ok();
  if(hasLS)localStorage.setItem(HERO_KEY,k);
  house.who[house.who.indexOf(k)]=old;
}
let lastLine='';
function talkToHero(k){
  if(modalOn)return;
  const K=CLS[k],locked=clsLocked(k),all=HOUSE_TALK[k][locked?'shut':'open'],lines=all.filter(l=>l!==lastLine);
  const line=lastLine=lines[Math.floor(Math.random()*lines.length)];
  halt(house);
  house.face=Math.sign(ROOM.spots[house.who.indexOf(k)]-house.x)||house.face;
  openModal('<h2>'+heroName(k)+'</h2><p class="say">'+line+'</p>'+(locked
    ?'<p class="sm">'+unlockHint(k)+'</p>'+B('close','','알겠어','go')
    :'<p class="sm">HP '+K.hp+' · ATK '+K.atk+'<br>'+K.desc+'</p>'+B('moveIn','data-i="'+k+'"',K.nick+josaWa(K.nick)+' 교대하기','go')+B('close','','다음에')));
}
// 과 after a closing consonant, 와 after a vowel.
const josaWa=s=>(s.charCodeAt(s.length-1)-0xac00)%28?'과':'와';
ACT.moveIn=k=>{closeModal();pickClass(k);};
function walkHouse(x,then=null){
  if(modalOn)return;
  house.goal=Math.max(ROOM.left,Math.min(ROOM.right,x));house.then=then;
}
function visitHero(k){
  const x=ROOM.spots[house.who.indexOf(k)],side=Math.sign(house.x-x)||1;
  if(Math.abs(house.x-x)<=ROOM.talk)talkToHero(k);
  // Closer to this one than to any neighbour, so the button and the panel below mean the same hero.
  else walkHouse(x+side*ROOM.beside,()=>talkToHero(k));
}
const byDistance=()=>house.who.map((k,i)=>[Math.abs(house.x-ROOM.spots[i]),k]).sort((a,b)=>a[0]-b[0])[0];
const houseAct=()=>{if(!modalOn)visitHero(byDistance()[1]);};
function drawSelect(c,A,dt){
  const v=house,w=A.w,H=UI.H,top=64,info=H>=600?92:0,free=H-top-78-info,mid=w/2;
  if(modalOn)halt(v);
  else stepWalker(v,dt,ROOM.left,ROOM.right);
  // Whole device pixels per room pixel keep the art crisp.
  const k=Math.max(1,Math.floor(Math.min(ROOM.zoom,free/ROOM.h)*UI.dpr)/UI.dpr),half=mid/k;
  v.cam=ROOM.w<=half*2?ROOM.w/2:Math.max(half,Math.min(ROOM.w-half,v.x));
  const snap=n=>Math.round(n*UI.dpr)/UI.dpr,left=snap(mid-v.cam*k),y0=snap(top+(free-ROOM.h*k)/2);
  const toX=x=>left+x*k,[gap,close]=byDistance(),near=gap<=ROOM.talk?close:null,hero=villageHero();
  c.save();c.translate(A.x,0);
  bricks(c,0,top,w,H-top);
  c.fillStyle='rgba(8,5,16,.45)';c.fillRect(0,top,w,H-top);
  hit({x:A.x,y:top,w,h:free,key:'houseFloor',walk:true,click:e=>walkHouse((e.clientX-A.x-left)/k)});
  c.imageSmoothingEnabled=false;
  if(v.room.naturalWidth)c.drawImage(v.room,left,y0,ROOM.w*k,ROOM.h*k);
  c.globalCompositeOperation='lighter';
  ROOM.lamps.forEach(([x,y],i)=>{
    const r=(17+(set.lowStim?0:1.2*Math.sin(UI.t*8+i*2)+.6*Math.sin(UI.t*13+i)))*k,g=c.createRadialGradient(toX(x),y0+y*k,0,toX(x),y0+y*k,r);
    g.addColorStop(0,'rgba(255,170,80,.42)');g.addColorStop(1,'rgba(255,120,50,0)');
    c.fillStyle=g;c.fillRect(toX(x)-r,y0+y*k-r,r*2,r*2);
  });
  c.globalCompositeOperation='source-over';
  const size=dotSize(ROOM.person*k);
  // Lit from the middle lamp; the feet get a flat, stepped shadow.
  const person=(cls,x,feet,row,t,face)=>{
    const X=toX(x),Y=y0+feet*k;
    c.fillStyle='rgba(28,12,20,.42)';
    for(const [rx,dy] of [[7,-1],[9,0],[7,1]])c.fillRect(snap(X-rx*k),snap(Y+(dy-.5)*k),rx*2*k,k);
    drawVillager(c,v.art[cls],row,t,X,Y,size,face,(ROOM.start-x)/70);
    return {X,top:Y-size*59/64};
  };
  v.who.forEach((cls,i)=>{
    const x=ROOM.spots[i],p=person(cls,x,ROOM.feet,0,UI.t+i*.37,v.x<x?-1:1),locked=clsLocked(cls),name=k<5?CLS[cls].nick:heroName(cls);
    const f=fnt(12,700),tag=tw(c,name,f)+(locked?34:16),y=Math.round(p.top-20);
    c.fillStyle=cls===near?'#2a1f45f2':'#17132bd0';c.fillRect(Math.round(p.X-tag/2),y,tag,22);
    if(cls===near){c.fillStyle='#ffd95c';c.fillRect(Math.round(p.X-tag/2),y+20,tag,2);}
    text(c,name,p.X+(locked?9:0),y+11,f,locked?'#b9b0cc':'#ffe39b','center');
    if(locked)icoLock(c,p.X-tag/2+14,y+11,14);
    const l=Math.max(0,p.X-9*k),r=Math.min(w,p.X+9*k);
    if(r>l)hit({x:A.x+l,y,w:r-l,h:y0+ROOM.feet*k-y,key:'cls:'+cls,walk:true,click:()=>visitHero(cls)});
  });
  const me=person(hero,v.x,ROOM.heroFeet,v.walking?1:0,UI.t,v.face);
  nameTag(c,CLS[hero].nick,me.X,me.top-8);
  if(info){
    // Who is in front of you, or who you are.
    const cls=near||hero,K=CLS[cls],y=H-78-info+4,locked=clsLocked(cls);
    plate(c,12,y,w-24,info-12,'slab');
    text(c,heroName(cls),28,y+20,fnt(16,800),TH.text);
    text(c,near?'HP '+K.hp+' · ATK '+K.atk:'지금 함께하는 영웅',w-28,y+20,fnt(12,700),near?TH.gold:TH.mute,'right');
    drawLines(c,plainLines(c,locked?unlockHint(cls):K.desc,12.5,500,TH.sub,w-56,1.4).slice(0,2),28,y+38,w-56,'left');
  }
  bricks(c,0,0,w,top);c.fillStyle='#a8693a';c.fillRect(0,top-4,w,4);c.fillStyle='#ecc17a';c.fillRect(0,top-4,w,2);
  text(c,'영웅의 집',mid,24,fnt(19,800),TH.text,'center');
  text(c,'말을 걸어 함께할 영웅을 정하세요',mid,45,fnt(12,500),TH.sub,'center');
  c.restore();
  const br=hit({x:A.x+8,y:12,w:44,h:44,key:'backTitle',click:clickReg('backTitle')}),bs=regState(br);
  btnBg(c,A.x+10,10,40,40,'ghost',bs)();icoBack(c,A.x+30,30+(bs.press?4:0),14);
  for(const d of [-1,1])button(c,A.x+(d<0?16:w-72),H-65,56,50,d<0?'◀':'▶','ghost',null,
    {key:d<0?'townLeft':'townRight',disabled:v.x===(d<0?ROOM.left:ROOM.right)}).down=()=>walkHouse(v.x+d*8);
  button(c,A.x+84,H-65,w-168,50,near?'대화하기':'다가가기','go',houseAct,{key:'houseAction'});
}
