/* =========================================================
   village.js — Ashfall village (잿불골)
   960×720 world, continuous float coordinates, 8-dir movement
   (accel 0.12s / decel 0.10s, 180 u/s), joystick (12% deadzone),
   tap-to-move with smoothed grid path, damped camera (0.16s).
   ========================================================= */
const WW=960,WH=720,GT=40,GWX=WW/GT,GHY=WH/GT; /* 24×18 nav grid */
const vcv=$('#vcv'),vx=vcv.getContext('2d');
const V={x:480,y:380,vx:0,vy:0,cx:480,cy:380,face:1,walk:0,path:[],goal:null,keys:{},joy:null,hudT:0,bg:null,step:0,zoom:2};
const PR=12; /* player radius */
/* NPCs (world coords) — matches design doc map layout */
const NPCS=[
 {id:'bran',name:'대장장이 브란',x:190,y:205,spr:'hero',pal:{b:PC.oak,h:PC.parch,r:PC.goldD}},
 {id:'ethan',name:'촌장 에단',x:470,y:190,spr:'mage',pal:{p:PC.cream,b:PC.oakL}},
 {id:'loen',name:'경비병 로언',x:770,y:215,spr:'hero',pal:{b:PC.navy,r:PC.navyD}},
 {id:'mira',name:'여관지기 미라',x:205,y:430,spr:'bard',pal:{g:PC.crimson,r:PC.gold}},
 {id:'lia',name:'룬 학자 리아',x:745,y:440,spr:'mage',pal:{p:PC.ice,b:PC.navy}},
 {id:'mu',name:'의문의 상인 무명',x:790,y:640,spr:'rogue',pal:{x:PC.violet}}
];
const OBJS=[
 {id:'anvil',name:'모루',x:140,y:215,r:12},
 {id:'board',name:'게시판',x:410,y:200,r:12},
 {id:'well',name:'우물',x:540,y:205,r:16},
 {id:'gate',name:'폐광 입구',x:850,y:120,r:30},
 {id:'fountain',name:'분수',x:480,y:340,r:42},
 {id:'altar',name:'제단',x:840,y:440,r:14},
 {id:'chest',name:'창고 상자',x:150,y:620,r:12},
 {id:'lamp',name:'가로등',x:420,y:610,r:8},
 {id:'sign',name:'표지판',x:540,y:560,r:8}
];
/* solid buildings (rects) + trees/props (circles) */
const BLD=[
 {x:60,y:40,w:200,h:130,roof:PC.crimson,name:'대장간'},
 {x:380,y:40,w:200,h:120,roof:PC.navy,name:'촌장 집'},
 {x:60,y:300,w:210,h:110,roof:PC.goldD,name:'여관'},
 {x:690,y:300,w:210,h:110,roof:PC.violet,name:'서고'},
 {x:60,y:500,w:180,h:90,roof:PC.oak,name:'창고'},
 {x:720,y:500,w:170,h:100,roof:PC.navyD,name:'골목'}
];
const CLIFF={x:770,y:20,w:180,h:80};
const TREES=[[300,90],[330,250],[640,80],[660,250],[300,470],[640,470],[600,690],[330,690],[40,690],[920,690],[920,260],[20,250],[700,150],[290,580],[910,420],[560,650]];
const SOLID_C=[{x:480,y:340,r:40},{x:540,y:205,r:14}].concat(TREES.map(([x,y])=>({x,y:y+6,r:14})));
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
function buildNav(){NAV=[];for(let gy=0;gy<GHY;gy++){NAV.push([]);for(let gx=0;gx<GWX;gx++)NAV[gy].push(!solidAt(gx*GT+GT/2,gy*GT+GT/2,PR));}}
function cellOf(x,y){return[Math.max(0,Math.min(GWX-1,Math.floor(x/GT))),Math.max(0,Math.min(GHY-1,Math.floor(y/GT)))];}
function nearestOpen(c){if(NAV[c[1]][c[0]])return c;let best=null,bd=1e9;for(let y=0;y<GHY;y++)for(let x=0;x<GWX;x++)if(NAV[y][x]){const d=(x-c[0])**2+(y-c[1])**2;if(d<bd){bd=d;best=[x,y];}}return best;}
function losClear(ax,ay,bx,by){const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d/8);for(let i=1;i<=n;i++){const t=i/n;if(solidAt(ax+(bx-ax)*t,ay+(by-ay)*t,PR))return false;}return true;}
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
function vSpawn(){V.x=480;V.y=420;V.vx=V.vy=0;V.cx=V.x;V.cy=V.y;V.path=[];V.goal=null;V.keys={};V.joy=null;if(!NAV)buildNav();if(!V.bg)V.bg=paintWorld();}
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
const joy=$('#joy'),knob=$('#knob');
function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,R=r.width/2;let dx=(e.clientX-cx)/R,dy=(e.clientY-cy)/R;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}V.joy={x:dx,y:dy};knob.style.transform='translate('+(dx*R*.6)+'px,'+(dy*R*.6)+'px)';}
joy.addEventListener('pointerdown',e=>{e.preventDefault();ensureAudio();if(modalOn)return;try{joy.setPointerCapture(e.pointerId);}catch(_){}V.path=[];V.goal=null;joyMove(e);});
joy.addEventListener('pointermove',e=>{if(V.joy)joyMove(e);});
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joy.addEventListener(ev,()=>{V.joy=null;knob.style.transform='';}));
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
  V.path=findPath(t?t.x:wx,t?t.y+(t.r+14):wy);
  V.tap={x:wx,y:wy,t:1};
});
/* ---------- update ---------- */
function vupdate(dt,tm){
  dt=Math.min(dt,.033);
  let ix=0,iy=0,mag=1;
  if(modalOn){V.keys={};V.path=[];V.joy=null;}
  else if(V.joy){const m=Math.hypot(V.joy.x,V.joy.y);if(m>.12){ix=V.joy.x/m;iy=V.joy.y/m;mag=Math.min(1,(m-.12)/.88);}}
  else if(V.keys.u||V.keys.d||V.keys.l||V.keys.r){ix=(V.keys.r?1:0)-(V.keys.l?1:0);iy=(V.keys.d?1:0)-(V.keys.u?1:0);const m=Math.hypot(ix,iy)||1;ix/=m;iy/=m;}
  else if(V.path.length){
    const p=V.path[0],dx=p[0]-V.x,dy=p[1]-V.y,d=Math.hypot(dx,dy);
    if(d<6){V.path.shift();}else{ix=dx/d;iy=dy/d;if(V.path.length===1&&d<30)mag=Math.max(.35,d/30);}
  }
  const MAXV=180,tvx=ix*MAXV*mag,tvy=iy*MAXV*mag,acc=(ix||iy)?MAXV/.12:MAXV/.10;
  const ap=(v,t)=>{const d=t-v,st=acc*dt;return Math.abs(d)<=st?t:v+Math.sign(d)*st;};
  V.vx=ap(V.vx,tvx);V.vy=ap(V.vy,tvy);
  /* sub-stepped movement with axis sliding (no tunnelling) */
  const n=Math.max(1,Math.ceil(Math.hypot(V.vx,V.vy)*dt/4));
  for(let i=0;i<n;i++){
    const sx=V.vx*dt/n,sy=V.vy*dt/n;
    if(!solidAt(V.x+sx,V.y,PR))V.x+=sx;else{V.vx=0;if(V.path.length&&!(ix||iy))V.path=[];}
    if(!solidAt(V.x,V.y+sy,PR))V.y+=sy;else V.vy=0;
  }
  const sp=Math.hypot(V.vx,V.vy);
  if(sp>8){V.walk+=dt*10*(sp/MAXV);if(Math.abs(V.vx)>4)V.face=V.vx>0?1:-1;if(Math.floor(V.walk)!==V.step){V.step=Math.floor(V.walk);if(V.step%2===0)sfx.step();}}
  else V.walk=0;
  if(!V.path.length&&V.goal&&sp<20){const g=V.goal;V.goal=null;if(Math.hypot(g.x-V.x,g.y-V.y)-g.r<=46)vinteract(g);}
  /* damped camera (time constant 0.16s) */
  const k=1-Math.exp(-dt/.16);V.cx+=(V.x-V.cx)*k;V.cy+=(V.y-V.cy)*k;
  if(V.tap){V.tap.t-=dt*2;if(V.tap.t<=0)V.tap=null;}
  V.hudT+=dt;
  if(V.hudT>.1){
    V.hudT=0;
    hpUI('v',S.hp,S.maxHp);
    $('#vg').textContent=S.gold;$('#vatk').textContent=atkE();
    $('#vfl').textContent=S.latestExit>0?'복귀 '+S.latestExit+'F':'폐광 가기 ↗';
    const t=nearTarget();
    $('#vtalk').innerHTML=t?'<b>'+t.name+'</b> · '+(t.kind==='npc'?'대화':(t.id==='gate'?'던전 입장':'조사'))+' <kbd>E</kbd>':'이동: 방향키·WASD · 조이스틱 · 지도 탭';
    $('#vAct').classList.toggle('ready',!!t);
    $('#vAct').textContent=t?(t.id==='gate'?'입장':t.kind==='npc'?'대화':'조사'):'대화';
  }
}
/* ---------- static world painting (offscreen, palette only) ---------- */
function paintWorld(){
  const cv=document.createElement('canvas');cv.width=WW;cv.height=WH;const c=cv.getContext('2d');
  c.fillStyle=PC.moss;c.fillRect(0,0,WW,WH);
  for(let i=0;i<1400;i++){const x=(i*97)%WW,y=(i*61+((i*i)%37))%WH;c.fillStyle=i%3?PC.leaf:PC.moss;c.globalAlpha=i%3?.35:.5;c.fillRect(x,y,2,i%4?1:3);}
  c.globalAlpha=1;
  /* dirt paths */
  const path=(pts,w)=>{c.lineCap='round';c.lineJoin='round';c.strokeStyle=PC.oak;c.lineWidth=w+6;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.strokeStyle=PC.oakL;c.lineWidth=w;c.stroke();};
  path([[480,340],[480,170],[160,190],[160,200]],34);path([[480,170],[800,170],[850,130]],34);
  path([[480,340],[200,440]],30);path([[480,340],[760,450]],30);
  path([[480,340],[480,610],[160,640]],30);path([[480,610],[800,650]],30);
  for(let i=0;i<500;i++){const x=(i*53)%WW,y=(i*89)%WH,d=c.getImageData(x,y,1,1).data;if(d[0]>140){c.fillStyle=PC.parch;c.fillRect(x,y,2,1);}}
  /* plaza tiles */
  c.fillStyle=PC.parch;c.beginPath();c.arc(480,340,92,0,7);c.fill();
  c.strokeStyle=PC.oakL;c.lineWidth=2;for(let r=30;r<92;r+=18){c.beginPath();c.arc(480,340,r,0,7);c.stroke();}
  c.strokeStyle=PC.oak;c.lineWidth=4;c.beginPath();c.arc(480,340,92,0,7);c.stroke();
  /* cliff + mine gate */
  c.fillStyle=PC.navyD;c.fillRect(CLIFF.x,CLIFF.y,CLIFF.w,CLIFF.h+10);
  for(let i=0;i<14;i++){c.fillStyle=i%2?PC.navy:PC.navyD;c.fillRect(CLIFF.x+(i*29)%CLIFF.w,CLIFF.y+(i*17)%CLIFF.h,22,12);}
  c.fillStyle=PC.ink;c.beginPath();c.moveTo(822,112);c.lineTo(822,76);c.quadraticCurveTo(850,48,878,76);c.lineTo(878,112);c.fill();
  c.fillStyle=PC.oak;c.fillRect(816,70,6,44);c.fillRect(878,70,6,44);c.fillRect(812,64,76,8);
  /* buildings */
  BLD.forEach(b=>{
    c.fillStyle='rgba(14,11,22,.35)';c.fillRect(b.x+6,b.y+b.h-4,b.w,10);
    c.fillStyle=PC.oakD;c.fillRect(b.x,b.y+b.h*.42,b.w,b.h*.58);
    c.fillStyle=PC.oak;for(let y=b.y+b.h*.42+4;y<b.y+b.h-2;y+=10)c.fillRect(b.x+3,y,b.w-6,7);
    c.fillStyle=b.roof;c.beginPath();c.moveTo(b.x-10,b.y+b.h*.46);c.lineTo(b.x+18,b.y);c.lineTo(b.x+b.w-18,b.y);c.lineTo(b.x+b.w+10,b.y+b.h*.46);c.closePath();c.fill();
    c.fillStyle='rgba(242,227,192,.18)';c.fillRect(b.x+18,b.y,b.w-36,5);
    c.fillStyle='rgba(14,11,22,.25)';for(let x=b.x;x<b.x+b.w;x+=14)c.fillRect(x,b.y+6,2,b.h*.38);
    c.strokeStyle=PC.ink;c.lineWidth=2;c.beginPath();c.moveTo(b.x-10,b.y+b.h*.46);c.lineTo(b.x+18,b.y);c.lineTo(b.x+b.w-18,b.y);c.lineTo(b.x+b.w+10,b.y+b.h*.46);c.closePath();c.stroke();c.strokeRect(b.x,b.y+b.h*.42,b.w,b.h*.58);
    const dx=b.x+b.w/2-12,dy=b.y+b.h-34;c.fillStyle=PC.ink;c.fillRect(dx,dy,24,34);c.fillStyle=PC.oakL;c.fillRect(dx+3,dy+3,18,31);c.fillStyle=PC.gold;c.fillRect(dx+16,dy+18,3,3);
    [[b.x+22,dy+4],[b.x+b.w-48,dy+4]].forEach(([wx,wy])=>{c.fillStyle=PC.ink;c.fillRect(wx-2,wy-2,30,22);c.fillStyle=PC.gold;c.fillRect(wx,wy,26,18);c.fillStyle=PC.goldD;c.fillRect(wx+12,wy,2,18);c.fillRect(wx,wy+8,26,2);});
  });
  /* forge chimney */
  c.fillStyle=PC.navyD;c.fillRect(220,10,22,50);c.fillStyle=PC.ember;c.fillRect(224,10,14,4);
  return cv;
}
function drawTree(c,x,y,tm){
  c.fillStyle='rgba(14,11,22,.35)';c.beginPath();c.ellipse(x,y+16,20,7,0,0,7);c.fill();
  c.fillStyle=PC.oakD;c.fillRect(x-4,y,8,16);
  const sw=Math.sin(tm/900+x)*1.5;
  c.fillStyle=PC.moss;c.beginPath();c.arc(x+sw,y-12,22,0,7);c.fill();
  c.fillStyle=PC.moss;c.beginPath();c.arc(x+sw-3,y-15,18,0,7);c.fill();
  c.fillStyle=PC.leaf;c.beginPath();c.arc(x+sw-7,y-21,9,0,7);c.fill();
}
function drawProp(c,o,tm){
  const {x,y}=o;
  if(o.id==='fountain'){
    c.fillStyle=PC.ink;c.beginPath();c.arc(x,y,44,0,7);c.fill();c.fillStyle=PC.parch;c.beginPath();c.arc(x,y,41,0,7);c.fill();
    c.fillStyle=PC.navy;c.beginPath();c.arc(x,y,33,0,7);c.fill();c.fillStyle=PC.ice;c.beginPath();c.arc(x,y,30,0,7);c.fill();
    c.fillStyle=PC.parch;c.fillRect(x-6,y-22,12,26);c.fillStyle=PC.cream;c.fillRect(x-6,y-22,12,3);
    for(let i=0;i<6;i++){const a=i*1.047+tm/700,r=12+((tm/40+i*9)%16);c.fillStyle=PC.cream;c.globalAlpha=.8-r/40;c.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r*.6,2,2);}
    c.globalAlpha=1;const h=(tm/60)%14;c.fillStyle=PC.cream;c.fillRect(x-1,y-30-h*.6,2,4);
  }else if(o.id==='well'){c.fillStyle=PC.ink;c.beginPath();c.arc(x,y,16,0,7);c.fill();c.fillStyle=PC.parch;c.beginPath();c.arc(x,y,14,0,7);c.fill();c.fillStyle=PC.navyD;c.beginPath();c.arc(x,y,9,0,7);c.fill();c.fillStyle=PC.oak;c.fillRect(x-15,y-26,4,22);c.fillRect(x+11,y-26,4,22);c.fillRect(x-17,y-30,34,5);}
  else if(o.id==='board'){c.fillStyle=PC.oakD;c.fillRect(x-2,y-6,4,16);c.fillStyle=PC.ink;c.fillRect(x-15,y-24,30,20);c.fillStyle=PC.oak;c.fillRect(x-13,y-22,26,16);c.fillStyle=PC.cream;c.fillRect(x-10,y-20,9,7);c.fillRect(x+2,y-18,8,9);}
  else if(o.id==='anvil'){c.fillStyle=PC.ink;c.fillRect(x-12,y-8,24,7);c.fillRect(x-5,y-1,10,6);c.fillRect(x-10,y+4,20,5);c.fillStyle=PC.navy;c.fillRect(x-11,y-7,22,3);if(Math.floor(tm/600)%3===0){c.fillStyle=PC.gold;c.fillRect(x-2+visualRand(5),y-14-visualRand(4),2,2);}}
  else if(o.id==='chest'){c.fillStyle=PC.ink;c.fillRect(x-12,y-10,24,18);c.fillStyle=PC.oak;c.fillRect(x-10,y-8,20,14);c.fillStyle=PC.goldD;c.fillRect(x-10,y-8,20,4);c.fillStyle=PC.gold;c.fillRect(x-2,y-3,4,5);}
  else if(o.id==='lamp'){c.fillStyle=PC.ink;c.fillRect(x-2,y-30,4,36);const a=.18+.06*Math.sin(tm/130);c.fillStyle='rgba(244,197,66,'+a+')';c.beginPath();c.arc(x,y-32,26,0,7);c.fill();c.fillStyle=PC.gold;c.fillRect(x-5,y-38,10,9);c.fillStyle=PC.cream;c.fillRect(x-2,y-36,4,4);}
  else if(o.id==='sign'){c.fillStyle=PC.oakD;c.fillRect(x-2,y-14,4,20);c.fillStyle=PC.ink;c.fillRect(x-16,y-26,32,14);c.fillStyle=PC.oakL;c.fillRect(x-14,y-24,28,10);}
  else if(o.id==='altar'){c.fillStyle=PC.ink;c.fillRect(x-14,y-14,28,20);c.fillStyle=PC.parch;c.fillRect(x-12,y-12,24,16);const a=.4+.3*Math.sin(tm/300);c.fillStyle='rgba(138,90,176,'+a+')';c.fillRect(x-6,y-24,12,10);}
  else if(o.id==='gate'){const a=.35+.2*Math.sin(tm/300);c.fillStyle='rgba(138,90,176,'+a+')';c.beginPath();c.moveTo(826,110);c.lineTo(826,80);c.quadraticCurveTo(850,58,874,80);c.lineTo(874,110);c.fill();}
}
function vResize(){
  const r=vcv.getBoundingClientRect();if(!r.width)return;
  const d=Math.min(2.5,window.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(vcv.width!==w||vcv.height!==h){vcv.width=w;vcv.height=h;}
  V.zoom=Math.max(1.2,r.width/330);
}
addEventListener('resize',vResize);
function vdraw(tm){
  vResize();
  const c=vx,cam=camPos(),z=cam.z;
  c.imageSmoothingEnabled=false;
  c.setTransform(1,0,0,1,0,0);c.fillStyle=PC.ink;c.fillRect(0,0,vcv.width,vcv.height);
  c.setTransform(z,0,0,z,-cam.x*z,-cam.y*z);
  c.drawImage(V.bg,0,0);
  if(V.tap){c.strokeStyle=PC.gold;c.globalAlpha=V.tap.t;c.lineWidth=2;c.beginPath();c.ellipse(V.tap.x,V.tap.y,14*(1.4-V.tap.t*.4),6*(1.4-V.tap.t*.4),0,0,7);c.stroke();c.globalAlpha=1;}
  const near=nearTarget();
  /* y-sorted actors and props */
  const items=[];
  TREES.forEach(([x,y])=>items.push({y:y+12,f:()=>drawTree(c,x,y,tm)}));
  OBJS.forEach(o=>items.push({y:o.y+(o.id==='fountain'?-30:0),f:()=>drawProp(c,o,tm)}));
  NPCS.forEach((n,i)=>items.push({y:n.y,f:()=>{
    c.fillStyle='rgba(14,11,22,.35)';c.beginPath();c.ellipse(n.x,n.y+12,11,4,0,0,7);c.fill();
    const br=Math.floor((tm/450+i*.7))%2;
    spr(c,SPR[n.spr],Math.round(n.x-12),Math.round(n.y-16),2,n.x>V.x,null,false,n.pal,br);
  }}));
  items.push({y:V.y,f:()=>{
    const bob=V.walk?Math.abs(Math.sin(V.walk*Math.PI))*-2:0,br=V.walk?0:Math.floor(tm/500)%2;
    c.fillStyle='rgba(14,11,22,.4)';c.beginPath();c.ellipse(V.x,V.y+12,11,4,0,0,7);c.fill();
    if(heroImg){c.drawImage(heroImg,Math.round(V.x-12),Math.round(V.y-18+bob),24,30);}
    else if(!heroAtlas(c,Object.keys(CLS).indexOf(S.cls),V.x-19,V.y-23+bob-br,38))spr(c,CLS[S.cls].spr,Math.round(V.x-12),Math.round(V.y-16+bob),2,V.face<0,null,false,null,br);
  }});
  items.sort((a,b)=>a.y-b.y).forEach(it=>it.f());
  /* chimney smoke */
  for(let i=0;i<4;i++){const k=(tm/1400+i/4)%1;c.fillStyle='rgba(201,180,138,'+(.35*(1-k))+')';c.beginPath();c.arc(231+Math.sin(k*6+i)*5,8-k*40,3+k*7,0,7);c.fill();}
  /* floating embers / dust */
  motes.forEach(m=>{if(m.w!=='v')return;c.globalAlpha=m.a;c.fillStyle=m.c;c.fillRect(Math.round(m.x),Math.round(m.y),m.s,m.s);});c.globalAlpha=1;
  /* NPC name tags + quest marks + interact arrow */
  c.textAlign='center';c.textBaseline='bottom';
  NPCS.forEach(n=>{
    const hasQ=qOpts(n.id).length>0;
    c.font="bold 9px 'NeoDunggeunmo',monospace";
    const w=c.measureText(n.name).width+8;
    c.fillStyle='rgba(14,11,22,.75)';c.fillRect(n.x-w/2,n.y-34,w,12);
    c.fillStyle=PC.cream;c.fillText(n.name,n.x,n.y-23);
    if(hasQ){const by=n.y-48+Math.round(Math.sin(tm/200)*2);c.fillStyle=PC.ink;c.fillRect(n.x-6,by-2,12,14);c.fillStyle=PC.gold;c.fillRect(n.x-4,by,8,10);c.fillStyle=PC.ink;c.fillRect(n.x-1,by+1,2,5);c.fillRect(n.x-1,by+7,2,2);}
  });
  if(near){const by=near.y-(near.kind==='npc'?60:near.r+26)+Math.round(Math.sin(tm/150)*2);c.fillStyle=PC.ink;c.beginPath();c.moveTo(near.x-7,by-1);c.lineTo(near.x+7,by-1);c.lineTo(near.x,by+8);c.fill();c.fillStyle=PC.gold;c.beginPath();c.moveTo(near.x-5,by);c.lineTo(near.x+5,by);c.lineTo(near.x,by+6);c.fill();}
  /* gate floor label */
  c.font="bold 9px 'NeoDunggeunmo',monospace";const gl=S.latestExit>0?'복귀 '+S.latestExit+'F':'폐광 가기 ↗';const gw=c.measureText(gl).width+10;
  c.fillStyle=PC.ink;c.fillRect(850-gw/2,132,gw,13);c.fillStyle=PC.gold;c.fillText(gl,850,144);
  c.setTransform(1,0,0,1,0,0);
  /* soft vignette */
  stepVig(c,vcv.width,vcv.height,'14,11,22',.35,3);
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
