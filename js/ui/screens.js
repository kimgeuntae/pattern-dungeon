/* =========================================================
   ui/screens.js — every screen of the game painted on the one
   screen canvas: title, hero select, battle HUD + timer, village
   controls, banners, notices, tooltip, fade. uiFrame() is called
   once per animation frame from main.js.
   ========================================================= */
const titleImg=new Image();titleImg.src='assets/title.webp';titleImg.onload=()=>{UIBUS.dirty=true;};
const HUDI={};
function hudIcons(){
  if(HUDI.ok||typeof pixIcon!=='function')return;
  HUDI.ok=1;HUDI.boss=uiImage(pixIcon('demon',30,{a:PC.crimson,b:PC.ink,w:PC.gold}));
}
const SEL={scroll:0,max:0};
let bannerOnT=-1,bannerWas=false,fadeA=0;

/* ---------- frame ---------- */
function uiFrame(dt){
  UI.t+=dt;UI.regions=[];
  uiApp();
  const c=sx;
  c.setTransform(UI.dpr,0,0,UI.dpr,0,0);
  c.imageSmoothingEnabled=true;
  /* page background outside the app column */
  c.fillStyle=TH.bg0;c.fillRect(0,0,UI.W,UI.H);
  const A=UI.app;
  c.save();rr(c,A.x,0,A.w,UI.H,0);c.clip();
  c.fillStyle=grad(c,0,UI.H,'#141933','#0d1024');c.fillRect(A.x,0,A.w,UI.H);
  hudIcons();
  if(curScr==='title')drawTitle(c,A);
  else if(curScr==='sel')drawSelect(c,A);
  else if(curScr==='vil'&&S)drawVillage(c,A);
  else if(curScr==='game'&&S)drawGame(c,A);
  drawBanner(c,A);
  drawModal();
  drawNotice(c,A);
  drawTip(c,A);
  /* screen fade (run.js fadeTo toggles #fade.on) */
  const want=UIREG.fade.classList.contains('on')?1:0;fadeA+=(want-fadeA)*Math.min(1,dt*18);
  if(fadeA>.01){c.fillStyle='rgba(5,7,16,'+fadeA+')';c.fillRect(A.x,0,A.w,UI.H);}
  c.restore();
  if(A.x>0){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(A.x-1,0,1,UI.H);c.fillRect(A.x+A.w,0,1,UI.H);}
  UIBUS.dirty=false;
}
const clickReg=id=>()=>{ensureAudio();UIREG[id].dispatch('click',{bubbles:false});};

/* ---------- title ---------- */
function drawTitle(c,A){
  const im=titleImg,H=UI.H;
  let ix=A.x,iy=0,iw=A.w,ih=H;
  if(im.naturalWidth){const s=Math.max(A.w/im.naturalWidth,H/im.naturalHeight);iw=im.naturalWidth*s;ih=im.naturalHeight*s;ix=A.x+(A.w-iw)/2;iy=(H-ih)/2;c.drawImage(im,ix,iy,iw,ih);}
  c.fillStyle=grad(c,H*.55,H,'rgba(10,12,28,0)','rgba(10,12,28,.92)');c.fillRect(A.x,H*.55,A.w,H*.45);
  const bw=Math.min(A.w*.74,320),bh=58;
  /* the cover art has a PLAY plate near the bottom: the start button sits on it */
  let by=Math.min(iy+ih*.895-bh/2,H-bh-16);
  const lab=UIREG.bStart.textContent||'모험 시작';
  shadowed(c,30,0,'rgba(246,197,68,'+(.35+.15*Math.sin(UI.t*2.4))+')',()=>{});
  button(c,A.x+(A.w-bw)/2,by,bw,bh,lab,'go',clickReg('bStart'),{size:19,weight:800,r:29,key:'bStart'});
  const sw=(bw-16)/3,sy=by-14-44;
  [['daily','데일리'],['codex','도감'],['bSet','설정']].forEach(([id,l],i)=>button(c,A.x+(A.w-bw)/2+i*(sw+8),sy,sw,44,l,'ghost',clickReg(id),{size:14,weight:700,r:22,key:id}));
  text(c,document.title.replace(/^.*\)\s*/,''),A.x+A.w-12,H-12,fnt(10.5,600),'rgba(255,255,255,.35)','right');
}

/* ---------- hero select ---------- */
function drawSelect(c,A){
  const H=UI.H,top=64;
  const ks=Object.keys(CLS),pad=16,cardH=118,gap=12;
  const listH=ks.length*(cardH+gap)-gap+pad*2;
  SEL.max=Math.max(0,listH-(H-top));SEL.scroll=Math.max(0,Math.min(SEL.max,SEL.scroll));
  const area=hit({x:A.x,y:top,w:A.w,h:H-top,key:'selArea',wheel:d=>{SEL.scroll=Math.max(0,Math.min(SEL.max,SEL.scroll+d));}});
  let lastY=0;const scrollMv=(e,x,y,p)=>{if(p.moved)SEL.scroll=Math.max(0,Math.min(SEL.max,SEL.scroll-(y-lastY)));lastY=y;};
  area.down=(e,x,y)=>{lastY=y;};area.move=scrollMv;
  c.save();c.beginPath();c.rect(A.x,top,A.w,H-top);c.clip();
  ks.forEach((k,i)=>{
    const K=CLS[k],x=A.x+pad,y=top+pad+i*(cardH+gap)-SEL.scroll,w=A.w-pad*2;
    if(y>H||y+cardH<top)return;
    const r=hit({x,y,w,h:cardH,key:'cls:'+k,clip:{x:A.x,y:top,w:A.w,h:H-top},click:()=>pickClass(k)});
    r.down=(e,xx,yy)=>{lastY=yy;};r.move=scrollMv;
    const s=regState(r);
    c.save();if(s.press){c.translate(x+w/2,y+cardH/2);c.scale(.98,.98);c.translate(-(x+w/2),-(y+cardH/2));}
    fillRR(c,x,y,w,cardH,18,grad(c,y,y+cardH,s.hover?'rgba(255,255,255,.10)':'rgba(255,255,255,.07)','rgba(255,255,255,.035)'),'rgba(255,255,255,.09)');
    const ps=cardH-20;fillRR(c,x+10,y+10,ps,ps,14,'rgba(0,0,0,.25)');
    c.save();rr(c,x+10,y+10,ps,ps,14);c.clip();c.imageSmoothingEnabled=true;
    if(!atlas(c,'heroes',ks.indexOf(k),x+10,y+10,ps)){c.imageSmoothingEnabled=false;spr(c,K.spr,x+10+ps/2-24,y+18,4,false);}
    c.restore();
    const tx=x+ps+24,tw2=w-ps-34;
    text(c,K.name,tx,y+24,fnt(18,800),TH.text);
    text(c,K.en,tx+tw(c,K.name,fnt(18,800))+8,y+25,fnt(11,700),TH.mute);
    let cx=tx;[['HP',K.hp,TH.green],['ATK',K.atk,TH.ember]].forEach(([l,v,col])=>{const t2=l+' '+v,f=fnt(11.5,700),w2=tw(c,t2,f)+16;fillRR(c,cx,y+38,w2,20,10,alphaCol(col,.15));text(c,t2,cx+w2/2,y+48.5,f,col,'center');cx+=w2+6;});
    const dl=plainLines(c,K.desc,12.5,500,TH.sub,tw2,1.4).slice(0,2);drawLines(c,dl,tx,y+62,tw2,'left');
    const rl=plainLines(c,'◆ '+K.res,11.5,500,'#e9cf98',tw2,1.35).slice(0,1);if(rl[0]){const it=rl[0].items[rl[0].items.length-1];if(it)it.t=fitText(c,it.t,fnt(11.5,500),tw2-it.x);}
    drawLines(c,rl,tx,y+62+linesH(dl)+1,tw2,'left');
    c.restore();
  });
  c.restore();
  /* header */
  c.fillStyle=grad(c,0,top+16,'rgba(13,16,36,1)','rgba(13,16,36,0)');c.fillRect(A.x,0,A.w,top+16);
  const br=hit({x:A.x+8,y:12,w:44,h:44,key:'backTitle',click:clickReg('backTitle')});
  const bs=regState(br);fillRR(c,A.x+10,14,40,40,20,bs.hover||bs.press?'rgba(255,255,255,.14)':'rgba(255,255,255,.07)');icoBack(c,A.x+30,34,14,TH.text);
  text(c,'영웅 선택',A.x+A.w/2,28,fnt(19,800),TH.text,'center');
  text(c,'함께 던전에 들어갈 영웅을 고르세요',A.x+A.w/2,48,fnt(12,500),TH.sub,'center');
}
function pickClass(k){ensureAudio();sfx.ok();SKEY=MAIN_KEY;newGame(k,null,{seed:seedRequest});}

/* ---------- battle screen ---------- */
const GL={};
function gameLayout(A){
  const H=UI.H;
  if(UI.wide){ /* landscape: battle left, board right */
    const hudH=54,gap=12,side=Math.floor(Math.min(H-hudH-28-gap*2,A.w*.46));
    const gxp=A.x+A.w-side-gap,gy=hudH+28+Math.max(0,(H-hudH-28-gap-side)/2);
    let bw=gxp-gap*2-A.x,bh=Math.round(bw*BH/BW);
    if(bh>H-hudH-gap*2){bh=H-hudH-gap*2;bw=Math.round(bh*BW/BH);}
    const bx=A.x+gap+(gxp-gap*2-A.x-bw)/2,by=hudH+Math.max(gap,(H-hudH-bh)/2);
    Object.assign(GL,{hudH,bx,by,bw,bh,side,gx:gxp,gy,barY:gy-20});
    setRect(gc,gxp,gy,side,side);return GL;
  }
  const hudH=94,gap=8,barH=28;
  let bw=A.w,bh=Math.round(A.w*BH/BW);
  const minGrid=A.w*.8;
  if(H-hudH-bh<minGrid+barH+gap*2){bh=Math.max(140,H-hudH-minGrid-barH-gap*2);bw=Math.round(bh*BW/BH);}
  const bx=A.x+(A.w-bw)/2,by=hudH;
  const g0=by+bh+gap,avail=H-g0-gap;
  const side=Math.max(150,Math.floor(Math.min(A.w*.92,avail-barH,400)));
  const gy=g0+barH+Math.max(0,(avail-barH-side)/2),gxp=A.x+(A.w-side)/2;
  Object.assign(GL,{hudH,bx,by,bw,bh,side,gx:gxp,gy,barY:gy-20});
  setRect(gc,gxp,gy,side,side);
  return GL;
}
function drawGame(c,A){
  const L=gameLayout(A);
  /* battle pixel art */
  c.imageSmoothingEnabled=false;c.drawImage(bc,L.bx,L.by,L.bw,L.bh);c.imageSmoothingEnabled=true;
  battleHP(c,L);
  drawHUD(c,A,L);
  /* timer */
  drawTimer(c,L);
  /* pattern grid */
  shadowed(c,30,10,'rgba(0,0,0,.5)',()=>fillRR(c,L.gx,L.gy,L.side,L.side,22,'#151a36'));
  c.save();rr(c,L.gx,L.gy,L.side,L.side,22);c.clip();c.drawImage(gc,L.gx,L.gy,L.side,L.side);c.restore();
  fillRR(c,L.gx+.5,L.gy+.5,L.side-1,L.side-1,22,null,'rgba(255,255,255,.08)');
  hit({x:L.gx,y:L.gy,w:L.side,h:L.side,key:'grid',drag:false,
    down:e=>forwardPtr(gc,'pointerdown',e),move:e=>forwardPtr(gc,'pointermove',e),up:(e,x,y,cancel)=>forwardPtr(gc,cancel?'pointercancel':'pointerup',e)});
}
function hpCapsule(c,x,y,w,h,v,ghost,max,col,label,right,alignR){
  fillRR(c,x,y,w,h,h/2,'rgba(0,0,0,.45)','rgba(255,255,255,.12)');
  const r=Math.max(0,Math.min(1,v/max)),g=Math.max(r,Math.min(1,ghost/max));
  if(g>r)fillRR(c,x+1.5,y+1.5,Math.max(h-3,(w-3)*g),h-3,(h-3)/2,'rgba(255,240,200,.55)');
  if(r>0)fillRR(c,x+1.5,y+1.5,Math.max(h-3,(w-3)*r),h-3,(h-3)/2,grad(c,y,y+h,mixCol(col,'#ffffff',.25),col));
  c.fillStyle='rgba(255,255,255,.25)';if(r>0)fillRR(c,x+4,y+2.5,Math.max(0,(w-8)*r),2,1,'rgba(255,255,255,.3)');
  text(c,label,alignR?x+w:x,y-9,fnt(12,700),TH.text,alignR?'right':'left');
  text(c,right,alignR?x:x+w,y-9,fnt(11.5,700),TH.sub,alignR?'left':'right');
}
function battleHP(c,L){
  const band=L.bh*20/BH,y0=L.by+L.bh-band-6;
  c.fillStyle=grad(c,y0-16,L.by+L.bh,'rgba(10,12,28,0)','rgba(10,12,28,.9)');c.fillRect(L.bx,y0-16,L.bw,L.bh-(y0-16-L.by));
  const w=(L.bw-36)/2,h=10,yy=L.by+L.bh-15;
  const crit=S.hp<=S.maxHp*.1&&Math.floor(UI.t*5)%2,low=S.hp<=S.maxHp*.3;
  hpCapsule(c,L.bx+12,yy,w,h,S.hp,S.ghost,S.maxHp,crit?'#e0414e':low?TH.ember:TH.green,CLS[S.cls].name,Math.ceil(S.hp)+'/'+S.maxHp+(S.shield>0?' +'+S.shield:''));
  if(M)hpCapsule(c,L.bx+L.bw-12-w,yy,w,h,M.hp,M.ghost,M.maxHp,'#e2485a',(M.kr||M.name),Math.ceil(M.hp)+'',true);
}
function chip(c,x,y,h,parts){
  /* parts: [{t,f,col}|{icon:fn,w}] */
  let w=14;parts.forEach(p=>{w+=p.icon?p.w:tw(c,p.t,p.f);w+=p.gap==null?4:p.gap;});w-=4;
  fillRR(c,x,y,w,h,h/2,'rgba(255,255,255,.07)','rgba(255,255,255,.09)');
  let cx=x+7;parts.forEach(p=>{if(p.icon){p.icon(cx,y+h/2);cx+=p.w;}else{text(c,p.t,cx,y+h/2+.5,p.f,p.col||TH.text);cx+=tw(c,p.t,p.f);}cx+=p.gap==null?4:p.gap;});
  return w;
}
function drawHUD(c,A,L){
  c.fillStyle=grad(c,0,L.hudH,'rgba(14,17,38,.98)','rgba(14,17,38,.92)');c.fillRect(A.x,0,A.w,L.hudH);
  c.fillStyle='rgba(255,255,255,.06)';c.fillRect(A.x,L.hudH-1,A.w,1);
  const y=10,h=34;let x=A.x+10;
  x+=chip(c,x,y,h,[{t:String(S.stage),f:fnt(17,800)},{t:'F',f:fnt(12,700),col:TH.sub,gap:2}])+6;
  const bl=bossLeft();
  if(bl===0){const p=.6+.4*Math.sin(UI.t*6);const t2='BOSS',f=fnt(13,800),w2=tw(c,t2,f)+42;
    fillRR(c,x,y,w2,h,h/2,'rgba(226,72,90,'+(.22+.18*p)+')','rgba(255,107,107,.6)');
    if(HUDI.boss&&HUDI.boss.complete){c.imageSmoothingEnabled=false;c.drawImage(HUDI.boss,x+6,y+5,24,24);c.imageSmoothingEnabled=true;}
    text(c,t2,x+34,y+h/2+.5,f,'#ffd0d4');x+=w2+6;}
  else x+=chip(c,x,y,h,[{icon:(ix,iy)=>{if(HUDI.boss&&HUDI.boss.complete){c.imageSmoothingEnabled=false;c.drawImage(HUDI.boss,ix-1,iy-12,24,24);c.imageSmoothingEnabled=true;}},w:22},{t:String(bl),f:fnt(16,800)},{t:'남음',f:fnt(11.5,600),col:TH.sub,gap:2}])+6;
  x+=chip(c,x,y,h,[{icon:(ix,iy)=>icoCoin(c,ix+8,iy,8),w:20},{t:String(S.gold),f:fnt(16,800),col:TH.gold}]);
  /* right cluster: menu, resource pips, difficulty */
  let rx=A.x+A.w-10-h;
  const mr=hit({x:rx,y,w:h,h,key:'bMenu',click:clickReg('bMenu')}),ms=regState(mr);
  fillRR(c,rx,y,h,h,12,ms.hover||ms.press?'rgba(255,255,255,.16)':'rgba(255,255,255,.08)','rgba(255,255,255,.1)');icoMenu(c,rx+h/2,y+h/2,15,TH.text);
  const pw=46;rx-=pw+6;
  const pr=hit({x:rx,y,w:pw,h,key:'hRes',click:clickReg('hRes')}),ps=regState(pr);
  fillRR(c,rx,y,pw,h,h/2,ps.hover||ps.press?'rgba(255,255,255,.14)':'rgba(255,255,255,.07)','rgba(255,255,255,.09)');
  for(let i=0;i<3;i++){c.fillStyle=i<S.cr?TH.gold:'rgba(255,255,255,.18)';c.beginPath();c.arc(rx+12+i*11,y+h/2,4,0,7);c.fill();}
  const dt2=DIFF[S.lv]||'',df=fnt(11,800),dw=tw(c,dt2,df)+18;
  if(rx-dw-6>x+6){rx-=dw+6;const col=DCOL[S.lv]||TH.text;fillRR(c,rx,y+7,dw,h-14,(h-14)/2,alphaCol(col.length===7?col:'#ffffff',.16));text(c,dt2,rx+dw/2,y+h/2+.5,df,col,'center');}
  /* perk strip */
  const wide=UI.wide,py=wide?y:y+h+8,ph=34,n=S.perks.length,px0=wide?x+14:A.x+10;
  if(!n){text(c,'보유 퍽 없음',px0+4,py+ph/2,fnt(12,500),TH.mute);return;}
  const s=Math.min(30,((wide?rx-12-px0:A.w-20)-(MAXPERK-1)*5)/MAXPERK),g=5;
  S.perks.forEach((id,i)=>{const px=px0+i*(s+g),pyy=py+(ph-s)/2;
    const r=hit({x:px,y:pyy,w:s,h:s,key:'hp:'+id,perk:id});const st=regState(r);
    c.imageSmoothingEnabled=false;c.drawImage(perkCanvas(id),px,pyy-(st.hover?2:0),s,s);c.imageSmoothingEnabled=true;});
}
function drawTimer(c,L){
  const b=UI.bar,x=L.gx+4,w=L.side-8,y=L.barY,h=12;
  fillRR(c,x,y,w,h,h/2,'rgba(0,0,0,.4)','rgba(255,255,255,.08)');
  const cls=b.cls||'',def=cls.includes('def'),crit=cls.includes('crit'),warn=cls.includes('warn');
  const col=def?['#9fe6ff','#3aa6d6']:crit?['#ff8a8a','#d93a4a']:warn?['#ffc070','#e8812f']:['#ffe08a','#e6a92f'];
  const r=Math.max(0,Math.min(1,b.r));
  if(r>0){const ww=Math.max(h,w*r);fillRR(c,x,y,ww,h,h/2,grad(c,y,y+h,col[0],col[1]));fillRR(c,x+3,y+2,Math.max(0,ww-6),2.4,1.2,'rgba(255,255,255,.4)');}
  if(crit&&!set.lowStim&&Math.floor(UI.t*8)%2)fillRR(c,x-2,y-2,w+4,h+4,(h+4)/2,null,'rgba(255,107,107,.7)',1.5);
  if(S.mode==='play'&&b.left>0)text(c,b.left.toFixed(1)+'s',x+w,y-9,fnt(12,800),def?'#9fe6ff':crit?TH.red:TH.text,'right');
  if(S.def)text(c,'GUARD '+(S.def.i+1)+'/'+S.def.n,x,y-9,fnt(12,800),'#9fe6ff','left');
}

/* ---------- village ---------- */
const VJ={x:0,y:0,on:false};
function drawVillage(c,A){
  const H=UI.H;
  setRect(vcv,A.x,0,A.w,H);
  c.imageSmoothingEnabled=false;if(vcv.width)c.drawImage(vcv,A.x,0,A.w,H);c.imageSmoothingEnabled=true;
  /* map taps go to the village canvas (tap-to-walk, interact) */
  hit({x:A.x,y:0,w:A.w,h:H,key:'vmap',down:e=>forwardPtr(vcv,'pointerdown',e)});
  c.fillStyle=grad(c,0,70,'rgba(10,12,28,.75)','rgba(10,12,28,0)');c.fillRect(A.x,0,A.w,70);
  c.fillStyle=grad(c,H-190,H,'rgba(10,12,28,0)','rgba(10,12,28,.8)');c.fillRect(A.x,H-190,A.w,190);
  /* HUD */
  const y=10,h=34;let x=A.x+10;
  const g=HPG.v||{v:S.hp},hw=Math.min(150,A.w*.36);
  fillRR(c,x,y,hw+40,h,h/2,'rgba(12,14,30,.6)','rgba(255,255,255,.12)');icoHeart(c,x+17,y+h/2,14,'#ff6b7a');
  const bx=x+32,bw=hw,bh=10,by=y+h/2-bh/2-5;
  fillRR(c,bx,by,bw,bh,5,'rgba(0,0,0,.45)');
  const r=Math.max(0,S.hp/S.maxHp),gr=Math.max(r,(g.v||S.hp)/S.maxHp);
  if(gr>r)fillRR(c,bx,by,Math.max(bh,bw*gr),bh,5,'rgba(255,240,200,.5)');
  fillRR(c,bx,by,Math.max(bh,bw*r),bh,5,r<=.3?TH.ember:TH.green);
  text(c,S.hp+'/'+S.maxHp,bx,by+bh+8,fnt(10.5,700),TH.sub);
  x+=hw+46;
  x+=chip(c,x,y,h,[{icon:(ix,iy)=>icoSword(c,ix+7,iy,14,TH.ember),w:18},{t:String(atkE()),f:fnt(15,800)}])+6;
  if(x+70<A.x+A.w-110)chip(c,x,y,h,[{icon:(ix,iy)=>icoCoin(c,ix+8,iy,8),w:20},{t:String(S.gold),f:fnt(15,800),col:TH.gold}]);
  const fl=S.latestExit>0?'복귀 '+S.latestExit+'F':'폐광 가기 ↗',ff=fnt(13,700),fw=tw(c,fl,ff)+28;
  button(c,A.x+A.w-10-fw,y,fw,h,fl,'ghost',clickReg('vfl'),{size:13,r:17,key:'vfl'});
  /* hint */
  const t=nearTarget();
  const hint=t?[{t:t.name,s:13,w:800,col:TH.gold},{t:' · '+(t.kind==='npc'?'대화':(t.id==='gate'?'던전 입장':'조사'))+'  ',s:13,w:600,col:TH.text}].concat(UI.mouse?[{kbd:1,t:'E',s:12}]:[]):[{t:'이동: 방향키·WASD · 조이스틱 · 지도 탭',s:12,w:500,col:TH.sub}];
  const hl=wrapRuns(c,hint,A.w-40,1.4),hlw=Math.min(A.w-24,hl[0].w+28),hly=H-182;
  fillRR(c,A.x+(A.w-hlw)/2,hly,hlw,30,15,'rgba(12,14,30,.72)','rgba(255,255,255,.1)');drawLines(c,hl.slice(0,1),A.x+(A.w-hlw)/2+14,hly+15-hl[0].h/2,hlw-28,'center');
  /* joystick */
  const R=58,jx=A.x+24+R,jy=H-24-R;
  fillRR(c,jx-R,jy-R,R*2,R*2,R,'rgba(12,14,30,.55)','rgba(255,255,255,.16)');
  c.strokeStyle='rgba(255,255,255,.08)';c.lineWidth=1;c.beginPath();c.arc(jx,jy,R*.5,0,7);c.stroke();
  const kx=jx+(V.joy?V.joy.x*R*.6:0),ky=jy+(V.joy?V.joy.y*R*.6:0);
  shadowed(c,12,3,'rgba(0,0,0,.4)',()=>fillRR(c,kx-24,ky-24,48,48,24,grad(c,ky-24,ky+24,'rgba(255,255,255,.34)','rgba(255,255,255,.18)'),'rgba(255,255,255,.35)'));
  const jm=(e,px,py)=>{let dx=(px-jx)/R,dy=(py-jy)/R;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}V.joy={x:dx,y:dy};};
  hit({x:jx-R-16,y:jy-R-16,w:R*2+32,h:R*2+32,key:'joy',drag:false,
    down:(e,px,py)=>{ensureAudio();if(modalOn)return;V.path=[];V.goal=null;jm(e,px,py);},
    move:(e,px,py)=>{if(V.joy)jm(e,px,py);},up:()=>{V.joy=null;}});
  /* action buttons */
  const bw2=Math.min(170,A.w*.42),rx=A.x+A.w-20-bw2,ab=t?(t.id==='gate'?'입장':t.kind==='npc'?'대화':'조사'):'대화';
  button(c,rx,H-24-44-10-56,bw2,56,ab,t?'go':'ghost',clickReg('vAct'),{size:17,weight:800,r:18,key:'vAct'});
  const sw=(bw2-8)/2;
  button(c,rx,H-24-44,sw,44,'퀘스트','ghost',clickReg('vQuest'),{size:14,r:14,key:'vQuest'});
  button(c,rx+sw+8,H-24-44,sw,44,'가방','ghost',clickReg('vBag'),{size:14,r:14,key:'vBag'});
}

/* ---------- banner (#banner VNode; battle.js showBanner fills it) ---------- */
function drawBanner(c,A){
  const b=UIREG.banner,on=b.classList.contains('on');
  if(on&&!bannerWas)bannerOnT=UI.t;bannerWas=on;
  if(!on||!b.children.length)return;
  const room=b.classList.contains('room'),k=set.lowStim?1:Math.min(1,(UI.t-bannerOnT)/.25),e=1-Math.pow(1-k,3);
  const runs=[];
  const walk=(n,st)=>{for(const ch of n.children){
    if(ch.tag==='#text'){const t=ch.text.replace(/\s+/g,' ');if(t.trim())runs.push({t,s:st.s,w:st.w,col:st.col});continue;}
    if(ch.tag==='br'){runs.push({br:1,s:st.s});continue;}
    const s2=Object.assign({},st);
    if(hasC(ch,'rfl')){s2.s=13;s2.w=800;s2.col=TH.sub;}
    if(hasC(ch,'rnm')){s2.s=30;s2.w=800;s2.col=TH.gold;}
    if(hasC(ch,'big')){s2.s=28;s2.w=800;s2.col='#9fe6ff';}
    if(ch.tag==='b'&&!hasC(ch,'big'))s2.w=800;
    walk(ch,s2);}};
  walk(b,{s:15,w:700,col:TH.text});
  const lines=wrapRuns(c,trimRuns(runs),A.w-60,1.35),lw=Math.max(...lines.map(l=>l.w)),lh=linesH(lines);
  const bw=lw+44,bh=lh+22,x=A.x+(A.w-bw)/2,y=(room?UI.H*.22:(curScr==='game'?GL.hudH||94:70)+12)+(1-e)*-10;
  c.save();c.globalAlpha=e;
  shadowed(c,28,8,'rgba(0,0,0,.5)',()=>fillRR(c,x,y,bw,bh,bh>60?20:bh/2,'rgba(16,19,42,.92)'));
  fillRR(c,x+.5,y+.5,bw-1,bh-1,bh>60?20:bh/2,null,room?'rgba(246,197,68,.45)':'rgba(255,255,255,.14)');
  drawLines(c,lines,x+22,y+11,lw,'center');
  c.restore();
}
/* ---------- notice toast (#notice, run.js) ---------- */
function drawNotice(c,A){
  const n=UIREG.notice;if(n.hidden||!n.textContent)return;
  const ls=plainLines(c,n.textContent,13,600,'#ffe1e1',A.w-64,1.45),h=linesH(ls)+20,w=Math.min(A.w-24,Math.max(...ls.map(l=>l.w))+36);
  const x=A.x+(A.w-w)/2,y=12;
  shadowed(c,20,6,'rgba(0,0,0,.5)',()=>fillRR(c,x,y,w,h,14,'rgba(120,28,40,.95)'));
  drawLines(c,ls,x+18,y+10,w-36,'center');
}
/* ---------- perk tooltip ---------- */
function drawTip(c,A){
  const t=UI.tip;if(!t)return;
  if(t.until&&UI.t>t.until){UI.tip=null;return;}
  if(t.hover){const r=regionAt(UI.mx,UI.my);if(!r||r.perk!==t.id){UI.tip=null;return;}}
  const p=PERKS[t.id-1];if(!p)return;
  const w=Math.min(268,A.w-24),pad=12,is=40;
  const nl=plainLines(c,p.name,14.5,800,RARC[p.g]||TH.text,w-pad*2-is-10,1.3);
  const dl=plainLines(c,p.d,12.5,500,TH.sub,w-pad*2,1.5);
  const h=pad*2+Math.max(is,linesH(nl)+18)+8+linesH(dl);
  let x=Math.max(A.x+12,Math.min(A.x+A.w-12-w,t.x+t.w/2-w/2)),y=t.y-h-8;if(y<8)y=t.y+t.h+8;
  shadowed(c,24,8,'rgba(0,0,0,.55)',()=>fillRR(c,x,y,w,h,14,'rgba(18,21,46,.98)'));
  fillRR(c,x+.5,y+.5,w-1,h-1,14,null,alphaCol(RARC[p.g]||'#ffffff',.5));
  c.imageSmoothingEnabled=false;c.drawImage(perkCanvas(t.id),x+pad,y+pad,is,is);c.imageSmoothingEnabled=true;
  drawLines(c,nl,x+pad+is+10,y+pad,w-pad*2-is-10,'left');
  text(c,GNAME[p.g]+' 퍽 · No.'+String(t.id).padStart(3,'0'),x+pad+is+10,y+pad+linesH(nl)+8,fnt(11,600),TH.mute);
  drawLines(c,dl,x+pad,y+pad+Math.max(is,linesH(nl)+18)+8,w-pad*2,'left');
}

/* ---------- test / automation API (replaces DOM selectors) ---------- */
UI.find=sel=>{
  if(sel==='.card'&&curScr==='sel')sel='[data-k='+Object.keys(CLS)[0]+']';
  const m=/^\[data-k=([\w-]+)\]$/.exec(sel);if(m&&curScr==='sel'&&CLS[m[1]])return{click:()=>pickClass(m[1])};
  const id=/^#([\w-]+)$/.exec(sel);if(id&&UIREG[id[1]]&&UIREG[id[1]].dispatch&&!UIREG.mbox.querySelector(sel))return{click:()=>clickReg(id[1])()};
  const n=modalOn?UIREG.mbox.querySelector(sel):null;return n?{node:n,click:()=>clickNode(n)}:null;
};
UI.rect=name=>{ /* on-screen rects of painted parts, for layout tests */
  const R=(x,y,w,h)=>({x,y,width:w,height:h});
  if(name==='grid'){const r=gc.getBoundingClientRect();return R(r.x,r.y,r.width,r.height);}
  if(name==='bar')return R(GL.gx+4,GL.barY,GL.side-8,12);
  if(name==='battle')return R(GL.bx,GL.by,GL.bw,GL.bh);
  const r=UI.regions.find(q=>q.key===name);return r?R(r.x,r.y,r.w,r.h):null;
};
UI.click=sel=>{const f=UI.find(sel);if(!f)throw Error('UI.click: no '+sel);f.click();return true;};
UI.count=sel=>modalOn?UIREG.mbox.querySelectorAll(sel).length:0;
UI.text=()=>modalOn?UIREG.mbox.textContent:'';
