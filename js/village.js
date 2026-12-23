/* =========================================================
   village.js — Ashfall village (잿불골), v5.3 side-scrolling street
   2240×560 world. One walking lane (y = LANEY); the old mine (dungeon)
   is at the far LEFT end. Parallax: far sky/mountains .3, silhouettes .6.
   Left/right movement (accel 0.12s / decel 0.10s, 200 u/s), joystick X,
   tap-to-walk, damped camera (0.16s).
   ========================================================= */
const WW=2240,WH=560,LANEY=398,XMIN=118,XMAX=WW-70;
const vcv=$('#vcv'),vx=vcv.getContext('2d');
const V={x:1300,y:LANEY,vx:0,vy:0,cx:1300,cy:LANEY,face:-1,walk:0,path:[],goal:null,keys:{},joy:null,hudT:0,dir:1,frame:0,step:0,zoom:2};
const PR=12;
/* column of each NPC in walk.png row 18 (sheet order: bran, ethan, loen, mira, lia, mu) */
const NPC_COL={bran:0,ethan:1,loen:2,mira:3,lia:4,mu:5};
/* NPCs stand on the sidewalk in front of their shops (x must match tools/pixel_assets/village_side.py) */
const NPCS=[
 {id:'loen',name:'경비병 로언',x:300,y:LANEY-10,spr:'hero',pal:{b:PC.navy,r:PC.navyD}},
 {id:'bran',name:'대장장이 브란',x:452,y:LANEY-10,spr:'hero',pal:{b:PC.oak,h:PC.parch,r:PC.goldD}},
 {id:'mira',name:'여관지기 미라',x:706,y:LANEY-10,spr:'bard',pal:{g:PC.crimson,r:PC.gold}},
 {id:'ethan',name:'촌장 에단',x:1010,y:LANEY-10,spr:'mage',pal:{p:PC.cream,b:PC.oakL}},
 {id:'lia',name:'룬 학자 리아',x:1570,y:LANEY-10,spr:'mage',pal:{p:PC.ice,b:PC.navy}},
 {id:'mu',name:'의문의 상인 무명',x:1900,y:LANEY-10,spr:'rogue',pal:{x:PC.violet}}
];
const OBJS=[
 {id:'gate',name:'폐광 입구',x:173,y:LANEY,r:44},
 {id:'anvil',name:'모루',x:387,y:LANEY,r:14},
 {id:'board',name:'게시판',x:960,y:LANEY,r:16},
 {id:'well',name:'우물',x:1252,y:LANEY,r:18},
 {id:'fountain',name:'분수',x:1360,y:LANEY,r:40},
 {id:'altar',name:'룬 비석',x:1764,y:LANEY,r:14},
 {id:'chest',name:'창고 상자',x:2033,y:LANEY,r:12},
 {id:'lamp',name:'가로등',x:896,y:LANEY,r:8},
 {id:'sign',name:'표지판',x:2108,y:LANEY,r:10}
];
const villageImages={};
for(const src of ['vside_far.png','vside_mid.png','vside_main.png','walk.png']){
  const img=new Image();
  img.src='assets/'+src+'?v=6.1';
  villageImages[src.split('.')[0]]=img;
}
/* the lane is the only walkable band; NPCs never block (you walk in front of them) */
function solidAt(x,y,r){return x<XMIN||x>XMAX;}
function findPath(tx){const x=Math.max(XMIN,Math.min(XMAX,tx));return Math.abs(x-V.x)<1?[]:[[x,LANEY]];}
function vSpawn(){
  V.titleT=performance.now();V.chat={};
  const back=S&&S.latestExit>0;
  V.x=back?262:1300;V.face=back?1:-1;V.y=LANEY;V.vx=V.vy=0;V.cx=V.x;V.cy=V.y;V.path=[];V.goal=null;V.keys={};V.joy=null;
  V.dir=1;V.frame=V.walk=V.step=0;spawnShards();
}
function vtargets(){return NPCS.map(n=>({kind:'npc',id:n.id,name:n.name,x:n.x,y:n.y,r:12})).concat(OBJS.map(o=>({kind:'obj',id:o.id,name:o.name,x:o.x,y:o.y,r:o.r})));}
function nearTarget(){let best=null,bd=1e9;for(const t of vtargets()){const d=Math.abs(t.x-V.x)-t.r;if(d<=26&&d<bd){bd=d;best=t;}}return best;}
/* ---------- input ---------- */
const KMAP={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r'};
document.addEventListener('keydown',e=>{
  if(!S)return;
  if(e.key==='Escape'&&modalOn&&S.vclose){closeModal();return;}
  if(curScr!=='vil'||modalOn)return;
  if(KMAP[e.key]){V.keys[KMAP[e.key]]=1;V.path=[];V.goal=null;e.preventDefault();return;}
  if(e.key==='e'||e.key==='E'||e.key==='Enter'||e.key==='ArrowUp'||e.key==='w'||e.key==='W'){const t=nearTarget();if(t){vinteract(t);e.preventDefault();}}
});
document.addEventListener('keyup',e=>{if(KMAP[e.key])V.keys[KMAP[e.key]]=0;});
addEventListener('blur',()=>{V.keys={};V.joy=null;V.vx=V.vy=0;});
/* joystick: drawn and handled by ui/screens.js (drawVillage) */
/* field life: NPC chatter bubbles + hidden star shards (collect by walking over them) */
const NPC_CHAT={
  bran:['쇠는 뜨거울 때 두드려야지.','무기 손볼 일 있으면 들러.','폐광 쇳물 냄새가 심상치 않아.'],
  ethan:['잿불골은 불씨가 꺼진 적이 없다네.','폐광 깊은 곳에서 종소리가 들린다더군.','무리하지 말게, 젊은이.'],
  loen:['입구는 내가 지킨다.','어젯밤에도 뭔가 기어 나왔어.','층이 깊어질수록 패턴이 꼬인다.'],
  mira:['따뜻한 수프 있어요!','쉬어 가요, 다들 그래요.','여행자 이야기는 늘 환영이죠.'],
  lia:['룬은 선으로 말해요.','교차하는 선에 힘이 모여요.','수첩을 잃어버렸어요…'],
  mu:['…좋은 물건 있소.','값은 골드로만 받지.','별조각을 모은다고? 흥미롭군.']
};

const SHARD_X=[250,540,600,860,1150,1300,1450,1720,1990,2150,780,1080];
function spawnShards(){V.shards=shuffle(SHARD_X.slice()).slice(0,3).map(x=>({x,y:LANEY-6,got:false,t:0}));}
function updShards(dt){
  if(!V.shards)return;
  V.shards.forEach(sd=>{
    if(sd.got){sd.t+=dt;return;}
    if(Math.abs(V.x-sd.x)<14){sd.got=true;S.gold+=10;S.shards=(S.shards||0)+1;metaShard();sfx.ok&&sfx.ok();saveRun();}
  });
}
function drawShards(c,tm){
  if(!V.shards)return;
  V.shards.forEach((sd,i)=>{
    if(sd.got){if(sd.t<1){c.globalAlpha=1-sd.t;c.fillStyle='#f6c544';c.font="7px Galmuri7,sans-serif";c.textAlign='center';c.fillText('+10G',sd.x,sd.y-14-sd.t*16);c.globalAlpha=1;}return;}
    const b=Math.sin(tm/260+i*2)*2,s=4+Math.sin(tm/180+i)*.8;
    c.save();c.globalCompositeOperation='lighter';
    const g=c.createRadialGradient(sd.x,sd.y+b,0,sd.x,sd.y+b,16);g.addColorStop(0,'rgba(190,140,255,.55)');g.addColorStop(1,'rgba(190,140,255,0)');
    c.fillStyle=g;c.fillRect(sd.x-16,sd.y+b-16,32,32);c.restore();
    c.save();c.translate(sd.x,sd.y+b);c.fillStyle='#d9b8ff';c.beginPath();
    for(let k=0;k<8;k++){const r=k%2?s*.42:s,a=k*Math.PI/4-Math.PI/2;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.fill();
    c.fillStyle='#fff';c.fillRect(-.5,-.5,1,1);c.restore();
  });
}
function drawChat(c,tm){
  NPCS.forEach((n,i)=>{
    const d=Math.abs(V.x-n.x),ch=V.chat||(V.chat={});
    if(d>110||modalOn){delete ch[n.id];return;}
    const st=ch[n.id]||(ch[n.id]={t0:tm+i*700,k:Math.floor(Math.random()*3)});
    const age=(tm-st.t0)/1000;if(age<0)return;
    const cyc=age%6,k=(st.k+Math.floor(age/6))%NPC_CHAT[n.id].length;if(cyc>3.6)return;
    const a=Math.min(1,cyc*4,(3.6-cyc)*4),line=NPC_CHAT[n.id][k];
    c.font="7px Galmuri7,sans-serif";
    const w=Math.round(c.measureText(line).width+10),bx=Math.round(n.x-w/2),by=n.y-84;
    c.globalAlpha=a>.5?1:0;c.fillStyle='#000';c.fillRect(bx-1,by-1,w+2,14);c.fillStyle='#fcfcfc';c.fillRect(bx,by,w,12);
    c.beginPath();c.moveTo(n.x-3,by+13);c.lineTo(n.x+3,by+13);c.lineTo(n.x,by+17);c.fill();
    c.fillStyle='#000';c.textAlign='center';c.textBaseline='middle';c.fillText(line,Math.round(n.x),by+6);c.textBaseline='bottom';c.globalAlpha=1;
  });
}
$('#vAct').addEventListener('click',()=>{ensureAudio();if(modalOn)return;const t=nearTarget();if(t)vinteract(t);});
$('#vBag').addEventListener('click',()=>{ensureAudio();if(!modalOn&&S)bagModal();});
$('#vQuest').addEventListener('click',()=>{ensureAudio();if(!modalOn&&S)questLog();});
function viewSize(){const w=vcv.width,h=vcv.height,z=V.zoom;return{w:w/z,h:h/z,z};}
/* ground sits ~70% down the view (lower in short landscape views) */
function camPos(){const v=viewSize(),fr=v.h>v.w?.7:.74;return{x:Math.max(0,Math.min(WW-v.w,V.cx-v.w/2)),y:Math.max(0,Math.min(WH-v.h,LANEY-v.h*fr)),...v};}
function tapTarget(wx,wy){return vtargets().find(q=>Math.abs(q.x-wx)<q.r+14&&wy>q.y-(q.kind==='npc'?70:q.id==='gate'?120:60)&&wy<q.y+24)||null;}
vcv.addEventListener('pointerdown',e=>{
  if(curScr!=='vil'||modalOn||!S)return;
  ensureAudio();
  const r=vcv.getBoundingClientRect(),c=camPos();
  const wx=c.x+(e.clientX-r.left)/r.width*c.w,wy=c.y+(e.clientY-r.top)/r.height*c.h;
  const t=tapTarget(wx,wy);
  V.goal=t;
  if(t&&Math.abs(t.x-V.x)-t.r<=26){V.path=[];vinteract(t);return;}
  V.path=findPath(t?t.x+(t.x>V.x?-1:1)*(t.r+10):wx);
  V.tap={x:Math.max(XMIN,Math.min(XMAX,t?t.x:wx)),y:LANEY+12,t:1};
});
/* ---------- update ---------- */
function vupdate(dt,tm){
  dt=Math.min(dt,.033);
  if(!modalOn)updShards(dt);
  updSmoke(dt);
  let ix=0,mag=1;
  if(modalOn){V.keys={};V.path=[];V.joy=null;V.vx=0;V.goal=null;}
  else if(V.joy){const m=Math.abs(V.joy.x);if(m>.18){ix=Math.sign(V.joy.x);mag=Math.min(1,(m-.18)/.62);}}
  else if(V.keys.l||V.keys.r)ix=(V.keys.r?1:0)-(V.keys.l?1:0);
  else if(V.path.length){
    const d=V.path[0][0]-V.x;
    if(Math.abs(d)<.5){V.path.shift();V.vx=0;}else{ix=Math.sign(d);if(Math.abs(d)<30)mag=Math.max(.35,Math.abs(d)/30);}
  }
  const MAXV=200,acc=ix?MAXV/.12:MAXV/.10;
  const oldX=V.x;
  if(V.path.length&&!modalOn){const d=V.path[0][0]-V.x;V.vx=Math.sign(d)*Math.min(MAXV*mag,Math.abs(d)/Math.max(dt,.001));}
  else{const t=ix*MAXV*mag,dv=t-V.vx,st=acc*dt;V.vx=Math.abs(dv)<=st?t:V.vx+Math.sign(dv)*st;}
  V.x+=V.vx*dt;
  if(V.x<XMIN||V.x>XMAX){V.x=Math.max(XMIN,Math.min(XMAX,V.x));V.vx=0;if(!ix)V.path=[];}
  V.y=LANEY;V.vy=0;
  const dist=Math.abs(V.x-oldX);
  if(dist>.01){
    V.dir=1;V.face=Math.sign(V.x-oldX);
    V.walk=(V.walk+dist)%72;
    const foot=Math.floor(V.walk/36);
    if(foot!==V.step){sfx.step();V.step=foot;}
    V.frame=1+Math.floor(V.walk/9);
  }else if(!V.path.length){V.walk=V.step=V.frame=0;}
  if(!V.path.length&&V.goal&&Math.abs(V.vx)<20){const g=V.goal;V.goal=null;if(Math.abs(g.x-V.x)-g.r<=30)vinteract(g);}
  const k=1-Math.exp(-dt/.16);V.cx+=(V.x+V.face*24-V.cx)*k;V.cy=LANEY;
  if(V.tap){V.tap.t-=dt*2;if(V.tap.t<=0)V.tap=null;}
  V.hudT+=dt;
  if(V.hudT>.1){V.hudT=0;hpUI('v',S.hp,S.maxHp);}
}
function drawActor(c,x,y,row,frame,flip,hero=false){
  const sheet=villageImages.walk;
  if(!sheet.naturalWidth)return;
  c.save();
  c.translate(Math.round(x),Math.round(y+12));
  c.fillStyle='rgba(0,0,0,.55)';c.fillRect(-11,-3,22,3);c.fillRect(-8,-4,16,5);
  if(flip)c.scale(-1,1);
  if(hero&&heroSkin)c.filter=SKIN_FILTERS[heroSkin];
  c.drawImage(sheet,48*frame,64*row,48,64,-24,-61,48,64);
  c.restore();
}
/* warm light pools (world coords); flicker like open flame */
const VLIGHTS=[[98,300,60,'255,130,50'],[246,300,60,'255,130,50'],[396,380,70,'255,120,40'],[322,328,40,'255,170,90'],
  [665,350,70,'255,150,70'],[825,350,70,'255,150,70'],[896,330,44,'255,170,90'],[1060,350,80,'255,160,80'],
  [1220,330,44,'255,170,90'],[1360,380,60,'70,220,200'],[1610,330,80,'90,200,230'],[1764,380,30,'90,230,220'],
  [1740,330,40,'255,170,90'],[1900,340,90,'170,110,240'],[2070,330,40,'255,170,90']];
function drawVLights(c,tm,x0,x1){
  if(set.lowStim)tm=0;
  c.save();c.globalCompositeOperation='lighter';
  VLIGHTS.forEach(([x,y,r,col],i)=>{
    if(x+r*1.2<x0||x-r*1.2>x1)return;
    const f=1+.05*Math.sin(tm/120+i*1.7)+.03*Math.sin(tm/47+i);
    const g=c.createRadialGradient(x,y,0,x,y,r*f);
    g.addColorStop(0,'rgba('+col+',.22)');g.addColorStop(.5,'rgba('+col+',.08)');g.addColorStop(1,'rgba('+col+',0)');
    c.fillStyle=g;c.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*2.4);
  });
  c.restore();
}
function vResize(){
  const r=vcv.getBoundingClientRect();if(!r.width)return;
  const w=Math.round(r.width),h=Math.round(r.height);
  if(vcv.width!==w||vcv.height!==h){vcv.width=w;vcv.height=h;}
  /* show ~300 world units of height, but never less than ~240 of width */
  V.zoom=Math.max(1,Math.round(Math.min(r.height/300,r.width/240)+.3)); /* integer zoom = even 8-bit pixels */
}
addEventListener('resize',vResize);
function parallax(c,img,cam,f){
  if(!img.naturalWidth)return;
  const iw=img.naturalWidth,ox=cam.x*f;
  /* the layer scrolls slower than the street; tile horizontally if the view outruns it */
  let sx=cam.x-ox%iw;
  for(let x=sx-iw;x<cam.x+cam.w;x+=iw)if(x+iw>cam.x)c.drawImage(img,Math.floor(x),0,iw,WH);
}
/* ---------- v6.1 effects: GL lights, lit actors, cast shadows, puddle reflections, smoke, window spill ---------- */
const PUDDLES=[[470,446,34,7],[812,470,46,8],[1130,438,28,6],[1404,488,52,9],[1660,452,38,7],[1985,476,44,8],[262,462,30,6],[2150,440,22,5]]; /* = village_side.py */
const GL_LIGHTS=[
  {x:98,y:300,z:14,c:[1,.55,.22],i:2.2,rad:125,fl:1},{x:246,y:300,z:14,c:[1,.55,.22],i:2.2,rad:125,fl:1},
  {x:396,y:372,z:22,c:[1,.48,.16],i:2.2,rad:165,fl:.8},
  {x:322,y:332,z:12,c:[1,.74,.42],i:1.8,rad:110,fl:.25},{x:896,y:332,z:12,c:[1,.74,.42],i:1.8,rad:110,fl:.25},
  {x:1220,y:332,z:12,c:[1,.74,.42],i:1.8,rad:110,fl:.25},{x:1740,y:332,z:12,c:[1,.74,.42],i:1.8,rad:110,fl:.25},
  {x:2070,y:332,z:12,c:[1,.74,.42],i:1.8,rad:110,fl:.25},{x:873,y:287,z:10,c:[1,.7,.35],i:1.4,rad:80,fl:.4},
  {x:665,y:352,z:16,c:[1,.62,.3],i:1.1,rad:95,fl:.2},{x:825,y:352,z:16,c:[1,.62,.3],i:1.1,rad:95,fl:.2},
  {x:1060,y:300,z:18,c:[1,.66,.34],i:1.1,rad:125,fl:.2},{x:1610,y:300,z:18,c:[.4,.85,1],i:1.4,rad:125,fl:.2},
  {x:1900,y:340,z:16,c:[.72,.45,1],i:1.6,rad:125,fl:.3},{x:1360,y:370,z:10,c:[.3,.9,.85],i:1,rad:90,fl:0},
  {x:283,y:366,z:8,c:[.72,.45,1],i:.9,rad:60,fl:0}
];
const AMB=[.42,.4,.56];
function lightsNow(tm){
  const calm=set.lowStim;
  return GL_LIGHTS.map((L,k)=>{const f=calm?1:1+L.fl*(.13*Math.sin(tm/85+k*7)+.08*Math.sin(tm/31+k*3));const i=L.i*f;return{x:L.x,y:L.y,z:L.z,r:L.c[0]*i,g:L.c[1]*i,b:L.c[2]*i,rad:L.rad};});
}
/* light reaching a point on the lane: ambient + point lights; the strongest one is the key (rim + cast shadow) */
function lightAt(x,y,lights){
  let r=AMB[0],g=AMB[1],b=AMB[2],key=null,kw=0;
  for(const L of lights){const d=Math.hypot(L.x-x,(L.y-y)*.8);if(d>L.rad)continue;const a=(1-d/L.rad)**2;r+=L.r*a*.5;g+=L.g*a*.5;b+=L.b*a*.5;const w=a*(L.r+L.g+L.b);if(w>kw){kw=w;key={L,a};}}
  return{r:Math.min(1,r),g:Math.min(1,g),b:Math.min(1,b),key};
}
const ACV=document.createElement('canvas');ACV.width=48;ACV.height=64;const acx=ACV.getContext('2d');
const SCV=document.createElement('canvas');SCV.width=48;SCV.height=64;const scx=SCV.getContext('2d');
function spriteTo(x2,row,frame,flip,hero){
  x2.save();x2.clearRect(0,0,48,64);if(flip){x2.translate(48,0);x2.scale(-1,1);}
  if(hero&&heroSkin&&'filter' in x2)x2.filter=SKIN_FILTERS[heroSkin];
  x2.imageSmoothingEnabled=false;x2.drawImage(villageImages.walk,48*frame,64*row,48,64,0,0,48,64);x2.restore();
}
/* sprite shaded by the scene light (multiply) with a rim light on the key-light side */
function litSprite(row,frame,flip,hero,Lt){
  spriteTo(acx,row,frame,flip,hero);
  acx.globalCompositeOperation='multiply';acx.fillStyle='rgb('+Math.round(Lt.r*255)+','+Math.round(Lt.g*255)+','+Math.round(Lt.b*255)+')';acx.fillRect(0,0,48,64);
  acx.globalCompositeOperation='destination-in';spriteTo(scx,row,frame,flip,hero);acx.drawImage(SCV,0,0);
  if(Lt.key){const K=Lt.key.L,side=K.x>V.x?1:-1,a=Math.min(.6,Lt.key.a*1.4),cc=[K.r,K.g,K.b].map(v=>Math.min(255,Math.round(v/Math.max(K.r,K.g,K.b)*255)));
    acx.globalCompositeOperation='source-atop';const g=acx.createLinearGradient(side>0?40:8,0,side>0?26:22,0);
    g.addColorStop(0,'rgba('+cc+','+a+')');g.addColorStop(1,'rgba('+cc+',0)');acx.fillStyle=g;acx.fillRect(0,0,48,64);}
  acx.globalCompositeOperation='source-over';
  return ACV;
}
/* planar cast shadows (key light + moon), contact AO, and the mirrored image in nearby puddles */
function actorFx(c,x,y,row,frame,flip,hero,lights){
  const Lt=lightAt(x,y,lights),feet=Math.round(y+15);
  spriteTo(scx,row,frame,flip,hero);scx.globalCompositeOperation='source-in';scx.fillStyle='#000';scx.fillRect(0,0,48,64);scx.globalCompositeOperation='source-over';
  const cast=(shear,sq,alpha)=>{c.save();c.globalAlpha=alpha;c.setTransform(c.getTransform().multiply(new DOMMatrix([1,0,-shear,sq,Math.round(x),feet])));c.drawImage(SCV,-24,-64);c.restore();};
  cast(-.55,.16,.22);                                   /* moonlight from the upper right */
  if(Lt.key){const K=Lt.key.L,dx=x-K.x,sh=Math.max(-1.7,Math.min(1.7,dx/45));cast(sh,.22,Math.min(.5,Lt.key.a*1.3));}
  c.fillStyle='rgba(0,0,0,.45)';c.fillRect(Math.round(x)-11,feet-2,22,3);c.fillRect(Math.round(x)-7,feet-3,14,5);
  const spr=litSprite(row,frame,flip,hero,Lt);
  for(const [px,py,rx,ry] of PUDDLES){
    if(Math.abs(px-x)>rx+24||py<feet)continue;
    c.save();c.beginPath();c.ellipse(px,py,rx,ry,0,0,7);c.clip();
    c.globalAlpha=.5;c.translate(Math.round(x)+(set.lowStim?0:Math.round(Math.sin(performance.now()/300+px)*.8)),feet);c.scale(1,-1);c.drawImage(spr,-24,-64);c.restore();
  }
  c.drawImage(spr,Math.round(x)-24,feet-64);
}
/* chimney smoke */
const SMOKE=[],SMOKE_SRC=[[527,174,.35],[647,148,.2]];let smokeT=0;
function updSmoke(dt){
  smokeT+=dt;const every=set.lowStim?.5:.16;
  while(smokeT>every){smokeT-=every;SMOKE_SRC.forEach(([x,y,dk])=>SMOKE.push({x:x+Math.random()*6,y,vx:3+Math.random()*4,vy:-9-Math.random()*6,r:2+Math.random()*1.5,t:0,life:5+Math.random()*2.5,dk}));}
  for(let i=SMOKE.length-1;i>=0;i--){const p=SMOKE[i];p.t+=dt;p.x+=(p.vx+Math.sin(p.t*1.3+p.y)*3)*dt;p.y+=p.vy*dt;p.vy*=.996;p.r+=dt*2.3;if(p.t>p.life)SMOKE.splice(i,1);}
}
function drawSmoke(c){
  SMOKE.forEach(p=>{const a=(1-p.t/p.life)*Math.min(1,p.t*2)*.42,g=Math.round(70+40*(1-p.dk)-p.t*4);
    c.fillStyle='rgba('+g+','+(g-4)+','+(g+10)+','+a.toFixed(3)+')';const r=Math.round(p.r);
    c.fillRect(Math.round(p.x-r),Math.round(p.y-r*.7),r*2,Math.round(r*1.4));c.fillRect(Math.round(p.x-r*.7),Math.round(p.y-r),Math.round(r*1.4),r*2);});
}
/* warm light spilling from lit windows onto the sidewalk and street */
const WSPILL=[[640,334,26,32,'255,170,90'],[800,334,26,32,'255,170,90'],[486,300,22,26,'255,170,90'],[944,288,20,34,'255,176,96'],[984,288,20,34,'255,176,96'],
  [1120,288,20,34,'255,176,96'],[1160,288,20,34,'255,176,96'],[1520,282,16,40,'110,220,240'],[1560,282,16,40,'110,220,240'],[1648,282,16,40,'110,220,240'],[1688,282,16,40,'110,220,240'],[372,352,48,40,'255,140,60']];
function drawSpill(c,tm){
  c.save();c.globalCompositeOperation='lighter';
  WSPILL.forEach(([x,y,w,h,col],k)=>{const f=set.lowStim?1:.9+.1*Math.sin(tm/170+k*5);const y0=y+h+2,y1=LANEY+46;
    const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba('+col+','+(.16*f).toFixed(3)+')');g.addColorStop(1,'rgba('+col+',0)');
    c.fillStyle=g;c.beginPath();c.moveTo(x-2,y0);c.lineTo(x+w+2,y0);c.lineTo(x+w+18,y1);c.lineTo(x-18,y1);c.closePath();c.fill();});
  c.restore();
}
function vdrawFx(c,cam,glc,tm){
  const z=cam.z,lights=lightsNow(tm);
  c.setTransform(1,0,0,1,0,0);c.drawImage(glc,0,0,vcv.width,vcv.height);
  c.setTransform(z,0,0,z,-Math.round(cam.x)*z,-Math.round(cam.y)*z);
  drawSpill(c,tm);drawSmoke(c);
  if(V.tap){c.strokeStyle=PC.gold;c.globalAlpha=V.tap.t;c.lineWidth=1.5;c.beginPath();c.ellipse(V.tap.x,V.tap.y,12*(1.4-V.tap.t*.4),3.5*(1.4-V.tap.t*.4),0,0,7);c.stroke();c.globalAlpha=1;}
  NPCS.forEach(n=>{if(Math.abs(n.x-cam.x-cam.w/2)<cam.w)actorFx(c,n.x,n.y,18,NPC_COL[n.id],false,false,lights);});
  drawShards(c,tm);
  if(heroImg)c.drawImage(heroImg,Math.round(V.x-15),Math.round(V.y-26),30,38);
  else actorFx(c,V.x,V.y,Object.keys(CLS).indexOf(S.cls)*3+1,V.frame,V.face<0,true,lights);
  return lights;
}
function vdraw(tm){
  vResize();
  const c=vx,cam=camPos(),z=cam.z;
  c.imageSmoothingEnabled=false;
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#0a0818';c.fillRect(0,0,vcv.width,vcv.height);
  c.setTransform(z,0,0,z,-Math.round(cam.x)*z,-Math.round(cam.y)*z);
  if(!villageImages.vside_main.naturalWidth)return;
  if(!VFX.ok&&!VFX.failed)VFX.init();
  const glc=VFX.ok?VFX.render({x:Math.round(cam.x),y:Math.round(cam.y),w:cam.w,h:cam.h},vcv.width,vcv.height,tm,lightsNow(tm),
    {base:LANEY,moon:[.45,-.72,.53],focus:(LANEY-Math.round(cam.y))/cam.h-.08,band:.24,dof:2.8,calm:set.lowStim}):null;
  if(glc)vdrawFx(c,cam,glc,tm);
  else{
  parallax(c,villageImages.vside_far,cam,.7);
  parallax(c,villageImages.vside_mid,cam,.4);
  c.drawImage(villageImages.vside_main,0,0,WW,WH);
  if(V.tap){c.strokeStyle=PC.gold;c.globalAlpha=V.tap.t;c.lineWidth=1.5;c.beginPath();c.ellipse(V.tap.x,V.tap.y,12*(1.4-V.tap.t*.4),3.5*(1.4-V.tap.t*.4),0,0,7);c.stroke();c.globalAlpha=1;}
  drawVLights(c,tm,cam.x,cam.x+cam.w);
  /* NPCs behind the lane, then the hero */
  NPCS.forEach(n=>{if(Math.abs(n.x-cam.x-cam.w/2)<cam.w)drawActor(c,n.x,n.y,18,NPC_COL[n.id],false);});
  drawShards(c,tm);
  if(heroImg)c.drawImage(heroImg,Math.round(V.x-15),Math.round(V.y-26),30,38);
  else drawActor(c,V.x,V.y,Object.keys(CLS).indexOf(S.cls)*3+1,V.frame,V.face<0,true);
  }
  /* floating embers */
  c.save();c.globalCompositeOperation='lighter';motes.forEach(m=>{if(m.w!=='v')return;c.globalAlpha=m.a;c.fillStyle=m.c;c.fillRect(Math.round(m.x),Math.round(m.y),m.s,m.s);});c.restore();
  /* NPC name tags + quest marks */
  c.textAlign='center';c.textBaseline='bottom';
  NPCS.forEach(n=>{
    const hasQ=qOpts(n.id).length>0;
    c.font="7px Galmuri7,sans-serif";
    const w=c.measureText(n.name).width+10,ty=n.y-56;
    c.fillStyle='#000000';c.fillRect(Math.round(n.x-w/2),ty-6,Math.round(w),11);
    c.fillStyle='#f3e6d0';c.textBaseline='middle';c.fillText(n.name,n.x,ty+.5);c.textBaseline='bottom';
    if(hasQ){const by=n.y-72+Math.round(Math.sin(tm/220)*1.6);
      c.save();c.translate(n.x,by);c.rotate(Math.PI/4);
      c.fillStyle='#f8b800';c.fillRect(-4,-4,8,8);c.restore();
      c.fillStyle='#2a1606';c.font="7px Galmuri7,sans-serif";c.textBaseline='middle';c.fillText('!',n.x,by+.5);c.textBaseline='bottom';}
  });
  drawChat(c,tm);
  /* sign texts baked as live labels */
  const label=(t,x,y,col,f)=>{c.font=f||"7px Galmuri7,sans-serif";c.fillStyle=col;c.textBaseline='middle';c.fillText(t,x,y);c.textBaseline='bottom';};
  label(S.latestExit>0?'복귀 '+S.latestExit+'F':'폐 광',173,274,'#f6c544');
  label('대장간',447,249,'#f3e6d0',"7px Galmuri7,sans-serif");
  label('← 폐광',2110,LANEY-52,'#2a1606',"7px Galmuri7,sans-serif");
  c.setTransform(1,0,0,1,0,0);
  if(glc)return;
  const vw=vcv.width,vh=vcv.height,vg=c.createRadialGradient(vw/2,vh*.6,Math.min(vw,vh)*.35,vw/2,vh*.6,Math.max(vw,vh)*.8);
  vg.addColorStop(0,'rgba(8,5,14,0)');vg.addColorStop(1,'rgba(8,5,14,.55)');c.fillStyle=vg;c.fillRect(0,0,vw,vh);
}
// Walk up to the near side of a target, then interact.
function walkTo(id){
  const target=vtargets().find(t=>t.id===id);
  if(!target)return;
  closeModal();V.keys={};V.vx=0;
  V.goal=target;
  V.path=findPath(target.x+(target.x>V.x?-1:1)*(target.r+10));
  V.tap={x:target.x,y:LANEY+12,t:1};
}
$('#vfl').addEventListener('click',()=>walkTo('gate'));
