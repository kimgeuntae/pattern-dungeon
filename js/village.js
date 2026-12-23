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
  img.src='assets/'+src+'?v=5.3';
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
    if(sd.got){if(sd.t<1){c.globalAlpha=1-sd.t;c.fillStyle='#f6c544';c.font="800 9px 'Pretendard',sans-serif";c.textAlign='center';c.fillText('+10G',sd.x,sd.y-14-sd.t*16);c.globalAlpha=1;}return;}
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
    c.font="600 7px 'Pretendard','Apple SD Gothic Neo',sans-serif";
    const w=c.measureText(line).width+12,bx=n.x-w/2,by=n.y-76-(1-a)*3;
    c.globalAlpha=a;c.fillStyle='rgba(248,240,226,.96)';c.beginPath();c.roundRect(bx,by,w,13,6.5);c.fill();
    c.beginPath();c.moveTo(n.x-3,by+13);c.lineTo(n.x+3,by+13);c.lineTo(n.x,by+17);c.fill();
    c.fillStyle='#2a1c18';c.textAlign='center';c.textBaseline='middle';c.fillText(line,n.x,by+7);c.textBaseline='bottom';c.globalAlpha=1;
  });
}
$('#vAct').addEventListener('click',()=>{ensureAudio();if(modalOn)return;const t=nearTarget();if(t)vinteract(t);});
$('#vBag').addEventListener('click',()=>{ensureAudio();if(!modalOn&&S)bagModal();});
$('#vQuest').addEventListener('click',()=>{ensureAudio();if(!modalOn&&S)questLog();});
function viewSize(){const w=vcv.width,h=vcv.height,z=V.zoom*(window.devicePixelRatio>1?Math.min(2.5,devicePixelRatio):1);return{w:w/z,h:h/z,z};}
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
  c.fillStyle='rgba(6,4,12,.55)';c.beginPath();c.ellipse(0,-1,12,3.5,0,0,7);c.fill();
  if(flip)c.scale(-1,1);
  c.filter=(hero&&heroSkin?SKIN_FILTERS[heroSkin]+' ':'')+'brightness(.9) saturate(.95)';
  c.drawImage(sheet,48*frame,64*row,48,64,-20,-50,40,53);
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
  const d=Math.min(2.5,window.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(vcv.width!==w||vcv.height!==h){vcv.width=w;vcv.height=h;}
  /* show ~300 world units of height, but never less than ~240 of width */
  V.zoom=Math.max(.6,Math.min(r.height/300,r.width/240));
}
addEventListener('resize',vResize);
function parallax(c,img,cam,f){
  if(!img.naturalWidth)return;
  const iw=img.naturalWidth,ox=cam.x*f;
  /* the layer scrolls slower than the street; tile horizontally if the view outruns it */
  let sx=cam.x-ox%iw;
  for(let x=sx-iw;x<cam.x+cam.w;x+=iw)if(x+iw>cam.x)c.drawImage(img,Math.floor(x),0,iw,WH);
}
function vdraw(tm){
  vResize();
  const c=vx,cam=camPos(),z=cam.z;
  c.imageSmoothingEnabled=false;
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#0a0818';c.fillRect(0,0,vcv.width,vcv.height);
  c.setTransform(z,0,0,z,-cam.x*z,-cam.y*z);
  if(!villageImages.vside_main.naturalWidth)return;
  parallax(c,villageImages.vside_far,cam,.7);
  parallax(c,villageImages.vside_mid,cam,.4);
  c.drawImage(villageImages.vside_main,0,0,WW,WH);
  if(V.tap){c.strokeStyle=PC.gold;c.globalAlpha=V.tap.t;c.lineWidth=1.5;c.beginPath();c.ellipse(V.tap.x,V.tap.y,12*(1.4-V.tap.t*.4),3.5*(1.4-V.tap.t*.4),0,0,7);c.stroke();c.globalAlpha=1;}
  drawVLights(c,tm,cam.x,cam.x+cam.w);
  /* NPCs behind the lane, then the hero */
  NPCS.forEach((n,i)=>{if(Math.abs(n.x-cam.x-cam.w/2)<cam.w)drawActor(c,n.x,n.y,18,i,false);});
  drawShards(c,tm);
  if(heroImg)c.drawImage(heroImg,Math.round(V.x-15),Math.round(V.y-26),30,38);
  else drawActor(c,V.x,V.y,Object.keys(CLS).indexOf(S.cls)*3+1,V.frame,V.face<0,true);
  /* floating embers */
  c.save();c.globalCompositeOperation='lighter';motes.forEach(m=>{if(m.w!=='v')return;c.globalAlpha=m.a;c.fillStyle=m.c;c.fillRect(Math.round(m.x),Math.round(m.y),m.s,m.s);});c.restore();
  /* NPC name tags + quest marks */
  c.textAlign='center';c.textBaseline='bottom';
  NPCS.forEach(n=>{
    const hasQ=qOpts(n.id).length>0;
    c.font="600 7.5px 'Pretendard','Apple SD Gothic Neo',sans-serif";
    const w=c.measureText(n.name).width+12,ty=n.y-48;
    c.fillStyle='rgba(10,8,18,.72)';c.beginPath();c.roundRect(n.x-w/2,ty-6,w,12,6);c.fill();
    c.strokeStyle='rgba(255,190,120,.22)';c.lineWidth=.6;c.stroke();
    c.fillStyle='#f3e6d0';c.textBaseline='middle';c.fillText(n.name,n.x,ty+.5);c.textBaseline='bottom';
    if(hasQ){const by=n.y-64+Math.sin(tm/220)*1.6;
      c.save();c.translate(n.x,by);c.rotate(Math.PI/4);
      c.shadowColor='rgba(255,170,60,.8)';c.shadowBlur=8;c.fillStyle='#f6c544';c.fillRect(-4,-4,8,8);c.restore();
      c.fillStyle='#2a1606';c.font="800 7px 'Pretendard',sans-serif";c.textBaseline='middle';c.fillText('!',n.x,by+.5);c.textBaseline='bottom';}
  });
  drawChat(c,tm);
  /* sign texts baked as live labels */
  const label=(t,x,y,col,f)=>{c.font=f||"800 8px 'Pretendard','Apple SD Gothic Neo',sans-serif";c.fillStyle=col;c.textBaseline='middle';c.fillText(t,x,y);c.textBaseline='bottom';};
  label(S.latestExit>0?'복귀 '+S.latestExit+'F':'폐 광',173,274,'#f6c544');
  label('대장간',447,249,'#f3e6d0',"700 7px 'Pretendard',sans-serif");
  label('← 폐광',2110,LANEY-52,'#2a1606',"800 6.5px 'Pretendard',sans-serif");
  c.setTransform(1,0,0,1,0,0);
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
