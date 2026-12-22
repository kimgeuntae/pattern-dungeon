/* =========================================================
   village.js — Ashfall village (잿불골)
   960×720 world, continuous float coordinates, 8-dir movement
   (accel 0.12s / decel 0.10s, 180 u/s), joystick (12% deadzone),
   tap-to-move with smoothed grid path, damped camera (0.16s).
   ========================================================= */
const WW=960,WH=720,GT=20,GWX=WW/GT,GHY=WH/GT; /* 48×36 nav grid */
const vcv=$('#vcv'),vx=vcv.getContext('2d');
const V={x:480,y:380,vx:0,vy:0,cx:480,cy:380,face:1,walk:0,path:[],goal:null,keys:{},joy:null,hudT:0,dir:0,frame:0,step:0,zoom:2};
const PR=12; /* player radius */
/* NPCs (world coords) — matches design doc map layout */
const NPCS=[
 {id:'bran',name:'대장장이 브란',x:190,y:205,spr:'hero',pal:{b:PC.oak,h:PC.parch,r:PC.goldD}},
 {id:'ethan',name:'촌장 에단',x:470,y:204,spr:'mage',pal:{p:PC.cream,b:PC.oakL}},
 {id:'loen',name:'경비병 로언',x:770,y:215,spr:'hero',pal:{b:PC.navy,r:PC.navyD}},
 {id:'mira',name:'여관지기 미라',x:205,y:430,spr:'bard',pal:{g:PC.crimson,r:PC.gold}},
 {id:'lia',name:'룬 학자 리아',x:762,y:433,spr:'mage',pal:{p:PC.ice,b:PC.navy}},
 {id:'mu',name:'의문의 상인 무명',x:790,y:638,spr:'rogue',pal:{x:PC.violet}}
];
const OBJS=[
 {id:'anvil',name:'모루',x:145,y:182,r:12},
 {id:'board',name:'게시판',x:410,y:200,r:12},
 {id:'well',name:'우물',x:540,y:205,r:16},
 {id:'gate',name:'폐광 입구',x:840,y:140,r:30},
 {id:'fountain',name:'분수',x:480,y:340,r:62},
 {id:'altar',name:'제단',x:840,y:440,r:14},
 {id:'chest',name:'창고 상자',x:150,y:636,r:12},
 {id:'lamp',name:'가로등',x:420,y:610,r:8},
 {id:'sign',name:'표지판',x:540,y:560,r:8}
];
/* solid buildings (rects) + trees/props (circles) */
const BLD=[
  [48,46,227,132],[370,48,220,130],[36,265,229,133],
  [675,259,242,141],[38,500,224,108],[683,507,233,93]
].map(([x,y,w,h])=>({x,y,w,h}));
const CLIFF={x:704,y:0,w:256,h:121};
const SOLID_C=[{x:480,y:340,r:61},{x:540,y:205,r:14}];
const villageImages={};
for(const src of ['ashfall.webp','walk.png','props.png']){
  const img=new Image();
  img.src='assets/'+src+'?v=5.2';
  villageImages[src.split('.')[0]]=img;
}
function solidAt(x,y,r){
  if(x<r||y<r||x>WW-r||y>WH-r)return true;
  for(const b of BLD.concat([CLIFF]))if(x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r){
    const nx=Math.max(b.x,Math.min(x,b.x+b.w)),ny=Math.max(b.y,Math.min(y,b.y+b.h));if((x-nx)**2+(y-ny)**2<r*r)return true;}
  for(const c of SOLID_C)if((x-c.x)**2+(y-c.y)**2<(c.r+r)**2)return true;
  for(const n of NPCS)if((x-n.x)**2+(y-n.y)**2<(10+r)**2)return true;
  return false;
}
/* nav grid: cell walkable if its center is free for the player radius */
let NAV=null;
function buildNav(){NAV=[];for(let gy=0;gy<GHY;gy++){NAV.push([]);for(let gx=0;gx<GWX;gx++)NAV[gy].push(!solidAt(gx*GT+GT/2,gy*GT+GT/2,PR+4));}}
function cellOf(x,y){return[Math.max(0,Math.min(GWX-1,Math.floor(x/GT))),Math.max(0,Math.min(GHY-1,Math.floor(y/GT)))];}
function nearestOpen(c){if(NAV[c[1]][c[0]])return c;let best=null,bd=1e9;for(let y=0;y<GHY;y++)for(let x=0;x<GWX;x++)if(NAV[y][x]){const d=(x-c[0])**2+(y-c[1])**2;if(d<bd){bd=d;best=[x,y];}}return best;}
function losClear(ax,ay,bx,by){const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d/3);for(let i=1;i<=n;i++){const t=i/n;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t,PR))return false;}return true;}
function findPath(tx,ty){
  if(!NAV)buildNav();
  const s=nearestOpen(cellOf(V.x,V.y)),g=nearestOpen(cellOf(tx,ty));if(!s||!g)return[];
  const k=(x,y)=>x+','+y,prev={},q=[s];prev[k(...s)]=null;
  const D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while(q.length){const c=q.shift();if(c[0]===g[0]&&c[1]===g[1])break;
    for(const [dx,dy] of D){const nx=c[0]+dx,ny=c[1]+dy;if(nx<0||ny<0||nx>=GWX||ny>=GHY||!NAV[ny][nx]||k(nx,ny) in prev)continue;
      if(dx&&dy&&(!NAV[c[1]][nx]||!NAV[ny][c[0]]))continue;prev[k(nx,ny)]=c;q.push([nx,ny]);}}
  if(!(k(...g) in prev))return[];
  const cells=[];let c=g;while(c){cells.unshift(c);c=prev[k(...c)];}
  const pts=cells.map(([x,y])=>[x*GT+GT/2,y*GT+GT/2]);
  if(!solidAt(tx,ty,PR))pts[pts.length-1]=[tx,ty];
  /* corner smoothing: string-pull with line of sight */
  const out=[];let ax=V.x,ay=V.y,i=0;
  while(i<pts.length){let j=pts.length-1;while(j>i&&!losClear(ax,ay,pts[j][0],pts[j][1]))j--;out.push(pts[j]);[ax,ay]=pts[j];i=j+1;}
  return out;
}
function vSpawn(){V.titleT=performance.now();spawnShards();V.chat={};V.x=480;V.y=458;V.vx=V.vy=0;V.cx=V.x;V.cy=V.y;V.path=[];V.goal=null;V.keys={};V.joy=null;if(!NAV)buildNav();V.dir=V.frame=V.walk=V.step=0;V.face=1;}
function vtargets(){return NPCS.map(n=>({kind:'npc',id:n.id,name:n.name,x:n.x,y:n.y,r:10})).concat(OBJS.map(o=>({kind:'obj',id:o.id,name:o.name,x:o.x,y:o.y,r:o.r})));}
function nearTarget(){let best=null,bd=1e9;for(const t of vtargets()){const d=Math.hypot(t.x-V.x,t.y-V.y)-t.r;if(d<=42&&d<bd){bd=d;best=t;}}return best;}
/* ---------- input ---------- */
const KMAP={ArrowUp:'u',w:'u',W:'u',ArrowDown:'d',s:'d',S:'d',ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r'};
document.addEventListener('keydown',e=>{
  if(!S)return;
  if(e.key==='Escape'&&modalOn&&S.vclose){closeModal();return;}
  if(curScr!=='vil'||modalOn)return;
  if(KMAP[e.key]){V.keys[KMAP[e.key]]=1;V.path=[];V.goal=null;e.preventDefault();return;}
  if(e.key==='e'||e.key==='E'||e.key==='Enter'){const t=nearTarget();if(t)vinteract(t);}
});
document.addEventListener('keyup',e=>{if(KMAP[e.key])V.keys[KMAP[e.key]]=0;});
addEventListener('blur',()=>{V.keys={};V.joy=null;V.vx=V.vy=0;});
/* joystick: drawn and handled by ui/screens.js (drawVillage) */
/* v5.2 field life: NPC chatter bubbles + hidden star shards (collect by walking over them) */
const NPC_CHAT={
  bran:['쇠는 뜨거울 때 두드려야지.','무기 손볼 일 있으면 들러.','폐광 쇳물 냄새가 심상치 않아.'],
  ethan:['잿불골은 불씨가 꺼진 적이 없다네.','폐광 깊은 곳에서 종소리가 들린다더군.','무리하지 말게, 젊은이.'],
  loen:['입구는 내가 지킨다.','어젯밤에도 뭔가 기어 나왔어.','층이 깊어질수록 패턴이 꼬인다.'],
  mira:['따뜻한 수프 있어요!','쉬어 가요, 다들 그래요.','여행자 이야기는 늘 환영이죠.'],
  lia:['룬은 선으로 말해요.','교차하는 선에 힘이 모여요.','수첩을 잃어버렸어요…'],
  mu:['…좋은 물건 있소.','값은 골드로만 받지.','별조각을 모은다고? 흥미롭군.']
};
const SHARD_SPOTS=[[60,250],[300,470],[640,465],[905,250],[330,690],[610,695],[910,690],[60,455],[600,110],[330,110],[290,230],[655,230],[150,700],[930,470]];
function spawnShards(){
  const ok=SHARD_SPOTS.filter(([x,y])=>!solidAt(x,y,6));
  V.shards=shuffle(ok.slice()).slice(0,3).map(([x,y])=>({x,y,got:false,t:0}));
}
function updShards(dt){
  if(!V.shards)return;
  V.shards.forEach(sd=>{
    if(sd.got){sd.t+=dt;return;}
    if(Math.hypot(V.x-sd.x,V.y-sd.y)<16){sd.got=true;S.gold+=10;S.shards=(S.shards||0)+1;metaShard();sfx.ok&&sfx.ok();saveRun();}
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
    const d=Math.hypot(V.x-n.x,V.y-n.y),ch=V.chat||(V.chat={});
    if(d>120||modalOn){delete ch[n.id];return;}
    const st=ch[n.id]||(ch[n.id]={t0:tm+i*700,k:Math.floor(Math.random()*3)});
    const age=(tm-st.t0)/1000;if(age<0)return;
    const cyc=age%6,k=(st.k+Math.floor(age/6))%NPC_CHAT[n.id].length;if(cyc>3.6)return;
    const a=Math.min(1,cyc*4,(3.6-cyc)*4),line=NPC_CHAT[n.id][k];
    c.font="600 7px 'Pretendard','Apple SD Gothic Neo',sans-serif";
    const w=c.measureText(line).width+12,bx=n.x-w/2,by=n.y-80-(1-a)*3;
    c.globalAlpha=a;c.fillStyle='rgba(248,240,226,.96)';c.beginPath();c.roundRect(bx,by,w,13,6.5);c.fill();
    c.beginPath();c.moveTo(n.x-3,by+13);c.lineTo(n.x+3,by+13);c.lineTo(n.x,by+17);c.fill();
    c.fillStyle='#2a1c18';c.textAlign='center';c.textBaseline='middle';c.fillText(line,n.x,by+7);c.textBaseline='bottom';c.globalAlpha=1;
  });
}
$('#vAct').addEventListener('click',()=>{ensureAudio();if(modalOn)return;const t=nearTarget();if(t)vinteract(t);});
$('#vBag').addEventListener('click',()=>{ensureAudio();if(!modalOn&&S)bagModal();});
$('#vQuest').addEventListener('click',()=>{ensureAudio();if(!modalOn&&S)questLog();});
function viewSize(){const w=vcv.width,h=vcv.height,z=V.zoom*(window.devicePixelRatio>1?Math.min(2.5,devicePixelRatio):1);return{w:w/z,h:h/z,z};}
function camPos(){const v=viewSize();return{x:Math.max(0,Math.min(WW-v.w,V.cx-v.w/2)),y:Math.max(0,Math.min(WH-v.h,V.cy-v.h/2)),...v};}
vcv.addEventListener('pointerdown',e=>{
  if(curScr!=='vil'||modalOn||!S)return;
  ensureAudio();
  const r=vcv.getBoundingClientRect(),c=camPos();
  const wx=c.x+(e.clientX-r.left)/r.width*c.w,wy=c.y+(e.clientY-r.top)/r.height*c.h;
  const t=vtargets().find(q=>Math.hypot(q.x-wx,q.y-wy)<q.r+16);
  V.goal=t||null;
  if(t&&Math.hypot(t.x-V.x,t.y-V.y)-t.r<=42){V.path=[];vinteract(t);return;}
  V.path=findPath(t?t.x:wx,t?t.y+(t.r+18):wy);
  V.tap={x:wx,y:wy,t:1};
});
/* ---------- update ---------- */
function vupdate(dt,tm){
  dt=Math.min(dt,.033);
  if(!modalOn)updShards(dt);
  let ix=0,iy=0,mag=1;
  if(modalOn){V.keys={};V.path=[];V.joy=null;V.vx=V.vy=0;V.goal=null;}
  else if(V.joy){const m=Math.hypot(V.joy.x,V.joy.y);if(m>.12){ix=V.joy.x/m;iy=V.joy.y/m;mag=Math.min(1,(m-.12)/.88);}}
  else if(V.keys.u||V.keys.d||V.keys.l||V.keys.r){ix=(V.keys.r?1:0)-(V.keys.l?1:0);iy=(V.keys.d?1:0)-(V.keys.u?1:0);const m=Math.hypot(ix,iy)||1;ix/=m;iy/=m;}
  else if(V.path.length){
    const p=V.path[0],dx=p[0]-V.x,dy=p[1]-V.y,d=Math.hypot(dx,dy);
    if(d<.1){V.path.shift();if(!V.path.length)V.vx=V.vy=0;}else{ix=dx/d;iy=dy/d;if(V.path.length===1&&d<30)mag=Math.max(.35,d/30);}
  }
  const MAXV=180,tvx=ix*MAXV*mag,tvy=iy*MAXV*mag,acc=(ix||iy)?MAXV/.12:MAXV/.10;
  const ap=(v,t)=>{const d=t-v,st=acc*dt;return Math.abs(d)<=st?t:v+Math.sign(d)*st;};
  if(V.path.length&&!modalOn){
    // Follow the validated segment exactly. Inertia can cut a corner into a wall.
    const [tx,ty]=V.path[0],dx=tx-V.x,dy=ty-V.y,d=Math.hypot(dx,dy);
    const speed=Math.min(MAXV*mag,d/Math.max(dt,.001));
    V.vx=d?dx/d*speed:0;V.vy=d?dy/d*speed:0;
  }else{V.vx=ap(V.vx,tvx);V.vy=ap(V.vy,tvy);}
  /* sub-stepped movement with axis sliding (no tunnelling) */
  const oldX=V.x,oldY=V.y;
  const n=Math.max(1,Math.ceil(Math.hypot(V.vx,V.vy)*dt/4));
  for(let i=0;i<n;i++){
    const sx=V.vx*dt/n,sy=V.vy*dt/n;
    if(!solidAt(V.x+sx,V.y,PR))V.x+=sx;else{V.vx=0;if(V.path.length&&!(ix||iy))V.path=[];}
    if(!solidAt(V.x,V.y+sy,PR))V.y+=sy;else V.vy=0;
  }
  const sp=Math.hypot(V.vx,V.vy);
  // A full cycle spans 72 world units. Never walk in place against a wall.
  const dx=V.x-oldX,dy=V.y-oldY,dist=Math.hypot(dx,dy);
  if(dist>.01){
    if(Math.abs(dx)>Math.abs(dy)*.9){V.dir=1;V.face=Math.sign(dx);}
    else V.dir=dy<0?2:0;
    V.walk=(V.walk+dist)%72;
    const foot=Math.floor(V.walk/36);
    if(foot!==V.step){sfx.step();V.step=foot;}
    V.frame=1+Math.floor(V.walk/9);
  }else if(!V.path.length){V.walk=V.step=V.frame=0;}
  if(!V.path.length&&V.goal&&sp<20){const g=V.goal;V.goal=null;if(Math.hypot(g.x-V.x,g.y-V.y)-g.r<=46)vinteract(g);}
  /* damped camera (time constant 0.16s) */
  const k=1-Math.exp(-dt/.16);V.cx+=(V.x-V.cx)*k;V.cy+=(V.y-V.cy)*k;
  if(V.tap){V.tap.t-=dt*2;if(V.tap.t<=0)V.tap=null;}
  V.hudT+=dt;
  if(V.hudT>.1){
    V.hudT=0;
    hpUI('v',S.hp,S.maxHp);
  }
}
// All world art is loaded from game assets. Labels remain live for quests.
function drawActor(c,x,y,row,frame,flip,hero=false){
  const sheet=villageImages.walk;
  if(!sheet.naturalWidth)return;
  /* v5.1 sheet: 48x64 cells, adult proportions; contact shadow + night tone so actors sit in the scene */
  c.save();
  c.translate(Math.round(x),Math.round(y+12));
  c.fillStyle='rgba(6,4,12,.5)';c.beginPath();c.ellipse(0,-1,11,4,0,0,7);c.fill();
  if(flip)c.scale(-1,1);
  c.filter=(hero&&heroSkin?SKIN_FILTERS[heroSkin]+' ':'')+'brightness(.86) saturate(.92)';
  c.drawImage(sheet,48*frame,64*row,48,64,-20,-50,40,53);
  c.restore();
}
const propIds=['board','well','altar','chest','lamp','sign'];
/* warm light pools (world coords) + teal fountain glow; flicker like open flame */
const VLIGHTS=[[100,160,80,'255,120,50'],[842,112,64,'255,150,70'],[420,598,58,'255,170,90'],[470,160,70,'255,160,80'],
  [195,370,66,'255,150,80'],[780,372,66,'255,160,90'],[800,575,62,'255,130,90'],[150,565,54,'255,150,80'],[480,338,86,'70,220,200']];
function drawVLights(c,tm){
  if(set.lowStim)tm=0;
  c.save();c.globalCompositeOperation='lighter';
  VLIGHTS.forEach(([x,y,r,col],i)=>{
    const f=1+.05*Math.sin(tm/120+i*1.7)+.03*Math.sin(tm/47+i);
    const g=c.createRadialGradient(x,y,0,x,y,r*f);
    g.addColorStop(0,'rgba('+col+',.20)');g.addColorStop(.5,'rgba('+col+',.07)');g.addColorStop(1,'rgba('+col+',0)');
    c.fillStyle=g;c.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*2.4);
  });
  c.restore();
}
function drawProp(c,o){
  const i=propIds.indexOf(o.id),sheet=villageImages.props;
  if(i>=0&&sheet.naturalWidth){c.fillStyle='rgba(6,4,12,.4)';c.beginPath();c.ellipse(o.x,o.y+8,14,4,0,0,7);c.fill();c.drawImage(sheet,48*i,0,48,48,o.x-22,o.y-35,44,44);}
}
function vResize(){
  const r=vcv.getBoundingClientRect();if(!r.width)return;
  const d=Math.min(2.5,window.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(vcv.width!==w||vcv.height!==h){vcv.width=w;vcv.height=h;}
  V.zoom=Math.max(.88,r.width/450,r.height/WH);
}
addEventListener('resize',vResize);
function vdraw(tm){
  vResize();
  const c=vx,cam=camPos(),z=cam.z;
  c.imageSmoothingEnabled=false;
  c.setTransform(1,0,0,1,0,0);c.fillStyle=PC.ink;c.fillRect(0,0,vcv.width,vcv.height);
  c.setTransform(z,0,0,z,-cam.x*z,-cam.y*z);
  if(!villageImages.ashfall.naturalWidth)return;
  c.drawImage(villageImages.ashfall,0,0,WW,WH);
  if(V.tap){c.strokeStyle=PC.gold;c.globalAlpha=V.tap.t;c.lineWidth=2;c.beginPath();c.ellipse(V.tap.x,V.tap.y,14*(1.4-V.tap.t*.4),6*(1.4-V.tap.t*.4),0,0,7);c.stroke();c.globalAlpha=1;}
  const near=nearTarget();
  /* y-sorted actors and props */
  const items=[];
  OBJS.forEach(o=>items.push({y:o.y,f:()=>drawProp(c,o)}));
  NPCS.forEach((n,i)=>items.push({y:n.y,f:()=>drawActor(c,n.x,n.y,18,i,false)}));
  items.push({y:V.y,f:()=>{
    if(heroImg)c.drawImage(heroImg,Math.round(V.x-15),Math.round(V.y-26),30,38);
    else drawActor(c,V.x,V.y,Object.keys(CLS).indexOf(S.cls)*3+V.dir,V.frame,V.dir===1&&V.face<0,true);
  }});
  items.sort((a,b)=>a.y-b.y).forEach(it=>it.f());
  drawShards(c,tm);
  drawVLights(c,tm);
  /* floating embers / dust */
  c.save();c.globalCompositeOperation='lighter';motes.forEach(m=>{if(m.w!=='v')return;c.globalAlpha=m.a;c.fillStyle=m.c;c.fillRect(Math.round(m.x),Math.round(m.y),m.s,m.s);});c.restore();
  /* NPC name tags + quest marks + interact arrow */
  c.textAlign='center';c.textBaseline='bottom';
  NPCS.forEach(n=>{
    const hasQ=qOpts(n.id).length>0;
    c.font="600 7.5px 'Pretendard','Apple SD Gothic Neo',sans-serif";
    const w=c.measureText(n.name).width+12,ty=n.y-50;
    c.fillStyle='rgba(10,8,18,.72)';c.beginPath();c.roundRect(n.x-w/2,ty-6,w,12,6);c.fill();
    c.strokeStyle='rgba(255,190,120,.22)';c.lineWidth=.6;c.stroke();
    c.fillStyle='#f3e6d0';c.textBaseline='middle';c.fillText(n.name,n.x,ty+.5);c.textBaseline='bottom';
    if(hasQ){const by=n.y-66+Math.sin(tm/220)*1.6;
      c.save();c.translate(n.x,by);c.rotate(Math.PI/4);
      c.shadowColor='rgba(255,170,60,.8)';c.shadowBlur=8;c.fillStyle='#f6c544';c.fillRect(-4,-4,8,8);c.restore();
      c.fillStyle='#2a1606';c.font="800 7px 'Pretendard',sans-serif";c.textBaseline='middle';c.fillText('!',n.x,by+.5);c.textBaseline='bottom';}
  });
  drawChat(c,tm);
  /* interaction is shown by the context button + hint pill (ui/screens.js) */
  /* gate floor label */
  c.font="700 8px 'Pretendard','Apple SD Gothic Neo',sans-serif";const gl=S.latestExit>0?'복귀 '+S.latestExit+'F':'폐광 입구';const gw=c.measureText(gl).width+14;
  c.fillStyle='rgba(10,8,18,.78)';c.beginPath();c.roundRect(840-gw/2,131,gw,14,7);c.fill();c.strokeStyle='rgba(246,197,68,.5)';c.lineWidth=.7;c.stroke();
  c.fillStyle='#f6c544';c.textBaseline='middle';c.fillText(gl,840,138.5);c.textBaseline='bottom';
  c.setTransform(1,0,0,1,0,0);
  /* soft radial vignette */
  const vw=vcv.width,vh=vcv.height,vg=c.createRadialGradient(vw/2,vh*.48,Math.min(vw,vh)*.35,vw/2,vh/2,Math.max(vw,vh)*.75);
  vg.addColorStop(0,'rgba(8,5,14,0)');vg.addColorStop(1,'rgba(8,5,14,.62)');c.fillStyle=vg;c.fillRect(0,0,vw,vh);
}

// Route to the walkable side of an object, then use the normal interaction range.
function walkTo(id){
  const target=vtargets().find(t=>t.id===id);
  if(!target)return;
  closeModal();V.keys={};V.vx=V.vy=0;
  V.goal=target;
  V.path=findPath(target.x,target.y+target.r+18);
  V.tap={x:target.x,y:target.y,t:1};
}
$('#vfl').addEventListener('click',()=>walkTo('gate'));
