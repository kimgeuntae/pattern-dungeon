/* ---------- Rendering: battle ---------- */
/* pixel-font text with a thick dark outline (8-direction) for readability */
const FONT="'NeoDunggeunmo','DungGeunMo',monospace";
const fsz=s=>s<=6?8:s<=9?s+3:s+2;
function txt(c,s,x,y,size,col,al){
  c.font=fsz(size)+'px '+FONT;c.textAlign=al||'center';c.textBaseline='middle';
  c.fillStyle=PC.ink;
  for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]])c.fillText(s,Math.round(x)+a,Math.round(y)+b);
  c.fillStyle=col;c.fillText(s,Math.round(x),Math.round(y));
}
/* HP bar: ink outline, gloss line, white/yellow ghost gauge that trails ~0.3s */
function hpBar(c,x,y,w,v,ghost,max,col){
  c.fillStyle=PC.ink;c.fillRect(x-2,y-2,w+4,11);
  c.fillStyle=PC.navyD;c.fillRect(x,y,w,7);
  const r=Math.max(0,Math.min(1,v/max)),g=Math.max(r,Math.min(1,ghost/max));
  c.fillStyle=PC.gold;c.fillRect(x,y,Math.round(w*g),7);
  c.fillStyle=PC.cream;c.fillRect(Math.round(x+w*r),y,Math.max(0,Math.round(w*g)-Math.round(w*r)>0?1:0),7);
  c.fillStyle=col;c.fillRect(x,y,Math.round(w*r),7);
  c.fillStyle='rgba(14,11,22,.35)';c.fillRect(x,y+5,Math.round(w*r),2);
  c.fillStyle='rgba(255,250,235,.75)';c.fillRect(x+1,y+1,Math.max(0,Math.round(w*r)-2),1);
}
function drawWall(c,tm){
  c.fillStyle=PC.ink;c.fillRect(-12,-12,BW+24,GROUND+12);
  const sh=[PC.oakD,PC.oakD,PC.oakD];
  for(let j=0;j<13;j++)for(let i=-1;i<13;i++){
    const x=i*20-(j%2?10:0);
    c.fillStyle=sh[(i*7+j*13+99)%3];c.fillRect(x+1,j*10+1,18,8);
    c.fillStyle='rgba(255,230,180,.07)';c.fillRect(x+1,j*10+1,18,1);
  }
  c.fillStyle=PC.ink;c.fillRect(52,26,32,46);c.fillRect(54,22,28,4);c.fillRect(58,19,20,3);
  c.fillStyle=PC.navyD;c.fillRect(54,28,28,42);
  c.fillStyle=PC.cream;c.fillRect(60,34,1,1);c.fillRect(72,44,1,1);c.fillRect(66,58,1,1);
  c.fillStyle=PC.navy;[60,67,74].forEach(x=>c.fillRect(x,22,2,50));c.fillRect(52,46,32,2);
  c.fillStyle=PC.oak;c.fillRect(50,26,2,46);c.fillRect(84,26,2,46);c.fillRect(52,72,32,3);
  c.fillStyle=PC.crimson;c.fillRect(156,0,14,28);c.fillRect(158,28,10,3);c.fillRect(160,31,6,2);
  c.fillStyle=PC.gold;c.fillRect(161,8,4,8);c.fillRect(159,11,8,2);
  for(let y=0;y<44;y+=5){c.fillStyle=(y/5)%2?PC.violet:PC.navy;c.fillRect(10+((y/5)%2),y,3,4);}
  for(let y=0;y<30;y+=5){c.fillStyle=(y/5)%2?PC.violet:PC.navy;c.fillRect(232+((y/5)%2),y,3,4);}
  [[24,44],[216,44]].forEach(([x,y])=>{
    /* stepped torch glow: 3 hard-edged rings, flickering */
    const fk=.07+Math.sin(tm/110+x)*.015;
    [46,32,18].forEach((r,i)=>{c.fillStyle='rgba(217,87,43,'+(fk*(i+1)*.7)+')';c.beginPath();c.arc(x,y,r,0,7);c.fill();});
    c.fillStyle=PC.oakD;c.fillRect(x-5,y+6,10,3);c.fillStyle=PC.oak;c.fillRect(x-2,y+8,4,14);
    const h=Math.round(7+Math.sin(tm/80+x)*2);
    c.fillStyle=PC.ember;c.fillRect(x-4,y+6-h,8,h);
    c.fillStyle=PC.goldD;c.fillRect(x-3,y+8-h,6,h-2);
    c.fillStyle=PC.gold;c.fillRect(x-2,y+10-h,4,Math.max(1,h-4));
  });
  for(let j=0;j<5;j++){
    const y=GROUND+j*12;
    for(let i=-1;i<12;i++){const x=i*24+(j%2?12:0);c.fillStyle=(i+j)%2?PC.oakD:PC.oakD;c.fillRect(x+1,y+1,23,11);}
  }
  c.fillStyle=PC.oak;c.fillRect(-12,GROUND,BW+24,2);c.fillStyle=PC.oakL;c.fillRect(-12,GROUND,BW+24,1);
}
function drawSlash(c){
  const s=F.slash;if(!s)return;
  const cx=MX+M.dx+M.kx,cy=GROUND-M.h/2,w=M.w*.8,h=M.h*.9;
  const L=[[-1,-1,1,1],[1,-1,-1,1],[0,-1.2,0,1.2]];
  for(let k=0;k<s.n;k++){
    const p=Math.min(1,Math.max(0,(s.t-k*.22)/.45));if(p<=0)continue;
    const [ax,ay,ex2,ey2]=L[k];
    const x1=cx+ax*w/2,y1=cy+ay*h/2,x2=cx+ex2*w/2,y2=cy+ey2*h/2,t0=Math.max(0,p-.6);
    c.globalAlpha=Math.max(0,1-s.t*.7);c.lineCap='butt';
    c.strokeStyle=PC.cream;c.lineWidth=5;c.beginPath();c.moveTo(x1+(x2-x1)*t0,y1+(y2-y1)*t0);c.lineTo(x1+(x2-x1)*p,y1+(y2-y1)*p);c.stroke();
    c.strokeStyle=PC.gold;c.lineWidth=2;c.stroke();
  }
  c.globalAlpha=1;
}
function drawBattle(tm){
  const c=bx;
  c.save();c.clearRect(0,0,BW,BH);
  const sk=!set.noShake&&F.shake>.3;
  c.translate(sk?(Math.random()-.5)*F.shake:0,sk?(Math.random()-.5)*F.shake:0);
  if(F.zoom>0&&!set.lowStim){const z=1+F.zoom*F.zoom*.07,zx=MX-30,zy=GROUND-30;c.translate(zx,zy);c.scale(z,z);c.translate(-zx,-zy);}
  if(!arenaArt(c))drawWall(c,tm);
  const bob=0,br=Math.floor(tm/520)%2,hw=heroW(),hxx=HX+F.hx+F.hkx;
  c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.ellipse(hxx+hw/2,GROUND+1,hw*.45,3.5,0,0,7);c.fill();
  if(M){c.beginPath();c.ellipse(MX+M.dx+M.kx,GROUND+1,M.w*.45,3.5,0,0,7);c.fill();}
  drawGhosts(c,bob,hw);
  if(!(F.hhurt>0&&Math.floor(tm/60)%2)){
    const drawHero=(x,a)=>{c.globalAlpha=a;if(heroImg){c.imageSmoothingEnabled=false;c.drawImage(heroImg,Math.round(x),GROUND-42-br,hw,42+br);}else if(!heroAtlas(c,Object.keys(CLS).indexOf(S.cls),x-9,GROUND-51-br,55))spr(c,CLS[S.cls].spr,x,GROUND-42,3,false,null,false,null,F.hx?0:br);c.globalAlpha=1;};
    if(F.hx>8){drawHero(hxx-22,.18);drawHero(hxx-11,.32);}
    drawHero(hxx,1);
  }
  if(F.heal>0){c.fillStyle='rgba(120,255,120,'+(F.heal*.3)+')';c.fillRect(hxx,GROUND-42,hw,42);}
  if(S.shield>0){c.strokeStyle='rgba(156,196,224,.8)';c.lineWidth=1;c.strokeRect(hxx-2,GROUND-44,hw+4,46);}
  if(M){
    const pal=Object.assign({},M.pal||{});
    if(M.elite)pal.O=PC.ember;
    if(M.boss&&M.phase>=2)pal.O=M.phase>=3?PC.ember:PC.gold;
    c.globalAlpha=Math.max(0,M.alpha);
    if(!enemyArt(c,tm)&&!pixEnemy(c,tm))spr(c,SPR[M.sid],MX-M.w/2+M.dx+M.kx,GROUND-M.h,M.s,true,M.flash>0?PC.cream:null,false,pal,M.dx?0:Math.floor(tm/600+.5)%2);
    c.globalAlpha=1;
    if(M.alpha>.5&&S.mode!=='over'){
      const blink=M.turn<=1&&Math.floor(tm/200)%2,y0=GROUND-(M.boss?81:M.sid==='slime'?34:M.sid==='goblin'?48:M.h);
      txt(c,S.def?'GUARD!':'TURN '+Math.max(0,M.turn),MX,y0-10,8,blink?PC.ember:PC.gold);
      const dm=intentDmg(M.intent),it=M.intent==='CHARGING'?'CHARGING!':M.intent;
      txt(c,it+(dm?' '+dm:''),MX,y0-20,6,{ATTACK:PC.parch,HEAVY:PC.ember,DEFEND:PC.ice,HEAL:PC.parch,CURSE:PC.violet,CHARGING:PC.ember}[M.intent]||PC.cream);
      if(M.boss||M.elite)txt(c,M.boss?'BOSS  PHASE '+M.phase:'ELITE',MX,y0-30,6,PC.ember);
      if(M.shield)txt(c,'SHIELD',MX,y0+M.h+6,5,PC.ice);
      if(M.turn<=1){c.strokeStyle='rgba(255,60,40,.85)';c.lineWidth=1;c.strokeRect(MX-M.w/2-3,y0-3,M.w+6,M.h+6);}
      if(M.charging&&Math.floor(tm/150)%2)txt(c,'WARNING!',120,30,9,PC.ember);
    }
    drawSlash(c);
    drawImpact(c);
    if(F.meteor!==null){
      const t=F.meteor,x=BW+20+(MX-BW-20)*t,y=-20+(GROUND-M.h/2+20)*t;
      for(let k=6;k>=0;k--){c.fillStyle=k===0?PC.cream:k<3?PC.gold:PC.ember;c.beginPath();c.arc(x+k*7,y-k*7,10-k*1.2,0,7);c.fill();}
    }
  }
  parts.forEach(p=>{c.globalAlpha=Math.min(1,p.l*2);c.fillStyle=p.c;c.fillRect(Math.round(p.x),Math.round(p.y),2,2);});
  rings.forEach(r=>{c.globalAlpha=Math.max(0,Math.min(1,r.life*2.5));c.strokeStyle=r.col;c.lineWidth=2;c.beginPath();c.arc(r.x,r.y,r.r,0,7);c.stroke();});
  c.globalAlpha=1;
  projs.forEach(p=>{if(!(p.delay>0))drawProj(c,p);});
  motes.forEach(m=>{if(m.w!=='b')return;c.globalAlpha=m.a;c.fillStyle=m.c;c.fillRect(Math.round(m.x),Math.round(m.y),m.s,m.s);});
  floats.forEach(f=>{c.globalAlpha=Math.min(1,f.life*2.5);if(f.sc>1.01){c.save();c.translate(f.x,f.y);c.scale(f.sc,f.sc);txt(c,f.t,0,0,f.size,f.col,f.al);c.restore();}else txt(c,f.t,f.x,f.y,f.size,f.col,f.al);});
  c.globalAlpha=1;
  if(F.flash>0){c.fillStyle='rgba(255,240,200,'+Math.min(1,F.flash*(set.lowStim?.25:1))+')';c.fillRect(-12,-12,BW+24,BH+24);}
  c.restore();
  const low=S.hp<=S.maxHp*.3,pulse=low&&!set.lowStim?.12*(1+Math.sin(tm/160)):0;
  stepVig(c,BW,BH,low?'142,47,58':'14,11,22',low?.55+pulse:.5,4);
  c.fillStyle='rgba(14,11,22,.6)';c.fillRect(0,BH-35,BW,35);c.fillStyle=PC.oakD;c.fillRect(0,BH-36,BW,1);
  const crit=S.hp<=S.maxHp*.1;
  hpBar(c,12,BH-27,96,S.hp,S.ghost,S.maxHp,crit&&Math.floor(tm/200)%2?PC.crimson:S.hp/S.maxHp<.3?PC.ember:PC.leaf);
  txt(c,Math.ceil(S.hp)+'/'+S.maxHp+(S.shield>0?' +'+S.shield:''),12,BH-10,7,PC.cream,'left');
  if(M){
    hpBar(c,132,BH-27,96,M.hp,M.ghost,M.maxHp,PC.crimson);
    txt(c,(M.kr||M.name).slice(0,8)+' '+Math.ceil(M.hp),132,BH-10,7,PC.cream,'left');
  }
}
/* anime-style impact: radial speed lines + crossing slash streaks on combo hits */
function drawImpact(c){
  if(set.lowStim)return;
  const cx=MX,cy=GROUND-M.h/2;
  if(F.lines>0){
    const t=1-F.lines;c.save();c.globalAlpha=Math.min(1,F.lines*1.6);
    for(let i=0;i<18;i++){const a=i/18*6.283+(i%2)*.09,r1=M.w*.6+t*26+(i%3)*4,r2=r1+10+(i%2?8:16);
      c.strokeStyle=i%3?PC.cream:TCOL[C.tier];c.lineWidth=i%2?1:2;c.beginPath();c.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);c.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);c.stroke();}
    c.restore();
  }
  slashes.forEach(s=>{
    if(s.t<0)return;const e=Math.min(1,s.t*2.2),f=Math.max(0,1-(s.t-.35)/.65),L=54;
    const dx=Math.cos(s.a),dy=Math.sin(s.a);c.save();c.globalAlpha=f;
    c.strokeStyle=PC.ink;c.lineWidth=6;c.beginPath();c.moveTo(cx-dx*L,cy-dy*L);c.lineTo(cx-dx*L+dx*2*L*e,cy-dy*L+dy*2*L*e);c.stroke();
    c.strokeStyle=s.col;c.lineWidth=4;c.stroke();c.strokeStyle=PC.cream;c.lineWidth=1.5;c.stroke();c.restore();
  });
}
function drawGrid(tm){
  const c=gx;
  c.clearRect(0,0,GS,GS);
  /* wooden board: plank stripes, ink outline, top highlight / bottom shadow */
  c.fillStyle=PC.navyD;c.fillRect(0,0,GS,GS);
  for(let y=0;y<GS;y+=24){c.fillStyle=(y/24)%2?'rgba(44,52,99,.35)':'rgba(14,11,22,.18)';c.fillRect(0,y,GS,24);}
  c.fillStyle='rgba(242,227,192,.05)';for(let i=0;i<40;i++)c.fillRect((i*137)%GS,(i*89)%GS,6,6);
  c.lineCap='round';c.lineJoin='round';
  drawGridCombo(c);
  const gt=(s,x,y,sz,col,al)=>{c.font=Math.round(sz*1.35)+'px '+FONT;c.textAlign=al||'center';c.textBaseline='middle';c.lineWidth=7;c.lineJoin='miter';c.strokeStyle=PC.ink;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);};
  const play=S.mode==='play',rev=S.mode==='reveal',fx=S.fxs||[];
  const left=play?S.limit-(playClock()-S.t0)/1000:S.limit;
  if((play||rev)&&fx.includes('MIRROR')){c.save();c.strokeStyle='rgba(140,200,255,.5)';c.lineWidth=4;c.setLineDash([14,12]);c.beginPath();c.moveTo(300,118);c.lineTo(300,512);c.stroke();c.restore();}
  if(S.show&&(play||rev)){
    const path=S.show,lines=!S.hide&&!(S.dark&&play);
    c.save();
    if(lines){
      c.strokeStyle='rgba(236,210,150,.32)';c.lineWidth=12;
      c.beginPath();path.forEach((n,k)=>{const d=DP(n);k?c.lineTo(d.x,d.y):c.moveTo(d.x,d.y);});c.stroke();
    }
    c.fillStyle='rgba(245,225,175,.75)';
    for(let k=1;k<path.length;k++){
      const a=DP(path[k-1]),b=DP(path[k]),an=Math.atan2(b.y-a.y,b.x-a.x);
      if(lines){c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);c.rotate(an);c.beginPath();c.moveTo(12,0);c.lineTo(-8,-9);c.lineTo(-8,9);c.closePath();c.fill();c.restore();}
      else if(S.dark&&play){c.save();c.translate(a.x+Math.cos(an)*63,a.y+Math.sin(an)*63);c.rotate(an);c.beginPath();c.moveTo(11,0);c.lineTo(-7,-8);c.lineTo(-7,8);c.closePath();c.fill();c.restore();}
    }
    const s0=DP(S.pat[0]);
    c.strokeStyle=PC.gold;c.lineWidth=6;c.setLineDash([12,9]);c.lineDashOffset=-tm/40;
    c.beginPath();c.arc(s0.x,s0.y,58+Math.sin(tm/180)*3,0,7);c.stroke();
    if((P(91)||S.hintCount>=3&&!S.daily)&&S.mode==='play'&&!S.hide){const nx=DP(S.pat[Math.min(S.seq.length,S.pat.length-1)]);c.setLineDash([]);c.strokeStyle=PC.ink;c.lineWidth=10;c.beginPath();c.arc(nx.x,nx.y,61,0,7);c.stroke();c.strokeStyle=PC.cream;c.lineWidth=5;c.stroke();}
    if(fx.includes('RHYTHM')){const ph=(tm%800)/800;c.setLineDash([]);c.globalAlpha=1-ph;c.strokeStyle=PC.ice;c.lineWidth=4;c.beginPath();c.arc(s0.x,s0.y,54+ph*25,0,7);c.stroke();}
    c.restore();
    if(fx.includes('REVERSE')&&lines)gt('시작',s0.x+(s0.x>300?-84:84),s0.y,14,PC.ice);
  }
  if((play||rev)&&S.decoys&&S.decoys.length){
    c.save();c.setLineDash([10,10]);c.strokeStyle='rgba(200,200,200,.4)';c.lineWidth=8;
    S.decoys.forEach(d=>{
      c.beginPath();d.forEach((n,k)=>{const p=DP(n);k?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.stroke();
      const a=DP(d[0]),b=DP(d[1]),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      c.setLineDash([]);c.strokeStyle='rgba(220,120,120,.9)';c.lineWidth=5;c.beginPath();c.moveTo(mx-10,my-10);c.lineTo(mx+10,my+10);c.moveTo(mx+10,my-10);c.lineTo(mx-10,my+10);c.stroke();
      c.setLineDash([10,10]);c.strokeStyle='rgba(200,200,200,.4)';c.lineWidth=8;
    });
    c.restore();
  }
  const col=S.bad?PC.ember:S.res==='ok'?PC.gold:S.res==='bad'?PC.ember:S.res==='skill'?PC.gold:PC.gold;
  if(S.seq&&S.seq.length){
    c.save();
    const path=()=>{c.beginPath();S.seq.forEach((n,k)=>{const d=DP(n);k?c.lineTo(d.x,d.y):c.moveTo(d.x,d.y);});if(S.drag&&S.ptr)c.lineTo(S.ptr.x,S.ptr.y);c.stroke();};
    c.lineCap='square';c.lineJoin='miter';
    c.strokeStyle=PC.ink;c.lineWidth=22;path();
    c.strokeStyle=col;c.lineWidth=12;path();
    /* sparkling highlight travelling along the line */
    c.strokeStyle=PC.cream;c.lineWidth=4;c.setLineDash([6,26]);c.lineDashOffset=-tm/12;path();c.setLineDash([]);
    c.restore();
    if(S.drag&&S.ptr&&Math.random()<.5){gparts.push({x:S.ptr.x+(Math.random()-.5)*10,y:S.ptr.y+(Math.random()-.5)*10,vx:(Math.random()-.5)*3,vy:-Math.random()*3,l:.35,c:Math.random()<.5?col:PC.cream});}
  }
  for(let i=0;i<9;i++){
    const d=DP(i),on=S.seq&&S.seq.includes(i),fz=S.frozen&&S.frozen.includes(i),cu=S.curse&&S.curse.includes(i);
    c.save();
    /* chunky pixel orb: ink rim, body, top highlight, bottom shadow (6px pixel grid) */
    pixDisc(c,d.x,d.y+4,46,PC.ink);
    pixDisc(c,d.x,d.y,46,PC.ink);
    pixDisc(c,d.x,d.y,40,fz?PC.ice:cu?PC.violet:on?col:PC.oakL);
    pixDisc(c,d.x,d.y+3,31,fz?PC.navy:cu?PC.ink:on?PC.oakD:PC.oak);
    pixDisc(c,d.x,d.y,28,fz?PC.navy:cu?PC.navyD:on?PC.oak:PC.oakD);
    c.fillStyle='rgba(242,227,192,.55)';c.fillRect(Math.round(d.x-24),Math.round(d.y-33),12,6);c.fillRect(Math.round(d.x-30),Math.round(d.y-27),6,6);
    if(fz||cu){c.strokeStyle=fz?PC.cream:PC.cream;c.lineWidth=5;c.beginPath();c.moveTo(d.x-12,d.y-12);c.lineTo(d.x+12,d.y+12);c.moveTo(d.x+12,d.y-12);c.lineTo(d.x-12,d.y+12);c.stroke();}
    if(S.gold1===i){c.strokeStyle=PC.gold;c.lineWidth=5;c.beginPath();c.arc(d.x,d.y,52+Math.sin(tm/150)*2,0,7);c.stroke();}
    c.restore();
    if(showNum&&!fz&&!cu){c.font="34px "+FONT;c.textAlign='center';c.textBaseline='middle';c.fillStyle=PC.ink;c.fillText(String(i+1),d.x+2,d.y+4);c.fillStyle=on?PC.gold:PC.cream;c.fillText(String(i+1),d.x,d.y+2);}
  }
  if(S.seq&&S.seq.length){
    const age=performance.now()-S.lastAdd;
    if(age<350){const d=DP(S.seq[S.seq.length-1]);c.save();c.globalAlpha=1-age/350;c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.arc(d.x,d.y,44+age/6,0,7);c.stroke();c.restore();}
  }
  if(S.Es&&S.Es.length>1)gt('DOUBLE '+(S.step+1)+'/2',575,35,12,PC.gold,'right');
  if(S.def&&(play||S.mode==='busy')){c.save();c.strokeStyle=PC.ice;c.lineWidth=8;c.setLineDash([24,16]);c.lineDashOffset=-tm/30;c.strokeRect(6,6,GS-12,GS-12);c.restore();gt('GUARD '+Math.min(S.def.i+1,S.def.n)+'/'+S.def.n,575,35,14,PC.ice,'right');gt('방어 패턴! 맞추면 공격 무효',300,564,16,PC.ice);}
  fx.forEach((f,i)=>gt(FXTXT[f],300,563+i*23-(fx.length>1?11:0),14,PC.cream));
  if(S.blockRound&&(play||rev))gt('필살기 저지',25,35,14,PC.ember,'left');
  if(S.relaxed&&fx.length===0)gt('RELAXED',300,556,12,PC.parch);
  if(rev)gt('기억 '+Math.max(0,(S.revealUntil-playClock())/1000).toFixed(1),570,35,14,PC.ice,'right');
  if(play&&!S.blockRound&&left<=.5&&left>0&&Math.floor(tm/120)%2)gt('시간 임박',25,35,14,PC.ember,'left');
  drawBoardGlow(c,tm);
}
/* combo: board edge glows in tier colour (stronger right after a hit); miss: red flash */
function drawBoardGlow(c,tm){
  const ls=set.lowStim;
  if(S.combo>0&&C.n>0){
    const col=[PC.gold,PC.ice,PC.violet,PC.cream][C.tier],base=Math.min(1,.38+(ls?0:.14*Math.sin(tm/200))+C.glow*.6+C.tier*.08);
    c.save();
    for(let i=0;i<4;i++){c.globalAlpha=base*(1-i*.24);c.fillStyle=col;const o=i*6,w=6;c.fillRect(o,o,GS-2*o,w);c.fillRect(o,GS-o-w,GS-2*o,w);c.fillRect(o,o,w,GS-2*o);c.fillRect(GS-o-w,o,w,GS-2*o);}
    if(!ls){c.globalAlpha=Math.min(1,.7+C.glow*.3);c.strokeStyle=PC.cream;c.lineWidth=6;c.lineCap='butt';c.setLineDash([48,GS-48]);c.lineDashOffset=-tm/(4-Math.min(2,C.tier*.6));c.strokeRect(3,3,GS-6,GS-6);c.lineDashOffset=-tm/(4-Math.min(2,C.tier*.6))+GS*2;c.strokeRect(3,3,GS-6,GS-6);}
    if(C.glow>0){c.setLineDash([]);c.globalAlpha=C.glow*.35;c.fillStyle=col;c.fillRect(0,0,GS,GS);}
    c.restore();
  }
  if(C.red>0){
    c.save();
    for(let i=0;i<5;i++){c.globalAlpha=Math.min(1,C.red*1.2)*(1-i*.2);c.fillStyle=i<2?PC.ember:PC.crimson;const o=i*7,w=7;c.fillRect(o,o,GS-2*o,w);c.fillRect(o,GS-o-w,GS-2*o,w);c.fillRect(o,o,w,GS-2*o);c.fillRect(GS-o-w,o,w,GS-2*o);}
    c.globalAlpha=C.red*.28;c.fillStyle=PC.crimson;c.fillRect(0,0,GS,GS);
    c.restore();
  }
}

/* ---------- Fx helpers ---------- */
function updFx(dt,k){
  for(let i=projs.length-1;i>=0;i--){
    const p=projs[i];
    if(p.delay>0){p.delay-=dt;continue;}
    p.age=(p.age||0)+dt;
    const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),stp=p.sp*k;
    if(d<=stp){projs.splice(i,1);if(p.cb)p.cb();if(p.res)p.res();continue;}
    p.x+=dx/d*stp;p.y+=dy/d*stp;p.rot=Math.atan2(dy,dx);
    if(p.k==='fire'&&Math.random()<.8)parts.push({x:p.x,y:p.y,vx:Math.random()-.8,vy:Math.random()-.5,l:.35,c:Math.random()<.5?PC.gold:PC.ember});
    if(p.k==='wave'){p.trail=p.trail||[];p.trail.push([p.x,p.y]);if(p.trail.length>5)p.trail.shift();}
    if(p.k==='note'&&p.big){const q=Math.floor(p.age*14);if(q!==p.lr){p.lr=q;rings.push({x:p.x,y:p.y,r:3,vr:2,life:.3,col:PC.gold});}}
  }
  for(let i=ghosts.length-1;i>=0;i--){ghosts[i].a-=dt*3;if(ghosts[i].a<=0)ghosts.splice(i,1);}
  for(let i=gparts.length-1;i>=0;i--){const q=gparts[i];q.x+=q.vx*k;q.y+=q.vy*k;q.vy+=.35*k;q.l-=dt;if(q.l<=0)gparts.splice(i,1);}
  for(let i=grings.length-1;i>=0;i--){const r=grings[i];r.r+=r.vr*k;r.life-=dt;if(r.life<=0)grings.splice(i,1);}
}
function wv(c,x,y,rot,r,col,lw){c.save();c.translate(x,y);c.rotate(rot);c.strokeStyle=col;c.lineWidth=lw;c.lineCap='butt';c.beginPath();c.arc(-r*.6,0,r,-1.1,1.1);c.stroke();c.restore();}
function drawProj(c,p){
  const sz=p.size||1;
  if(p.k==='wave'){
    const r=7*sz;
    (p.trail||[]).forEach(([x,y],i)=>{c.globalAlpha=(i+1)/12;wv(c,x,y,p.rot,r,PC.ice,Math.max(2,r*.4));});
    c.globalAlpha=1;wv(c,p.x,p.y,p.rot,r,PC.ink,Math.max(2,r*.4)+3);wv(c,p.x,p.y,p.rot,r,PC.cream,Math.max(2,r*.4));
  }else if(p.k==='fire'){
    const r=Math.round(4*sz);
    [[PC.ember,r],[PC.gold,r*.72],[PC.gold,r*.4]].forEach(([col,rr])=>{c.fillStyle=col;c.beginPath();c.arc(Math.round(p.x),Math.round(p.y),rr,0,7);c.fill();});
  }else if(p.k==='note'){
    const s2=Math.max(1,Math.round(sz)),x=Math.round(p.x),y=Math.round(p.y+Math.sin((p.age||0)*16+p.ph)*4);
    c.fillStyle=PC.ink;c.fillRect(x-1,y+4*s2-1,4*s2+2,3*s2+2);c.fillRect(x+3*s2-1,y-4*s2-1,s2+2,9*s2+2);
    c.fillStyle=p.col;c.fillRect(x,y+4*s2,4*s2,3*s2);c.fillRect(x+3*s2,y-4*s2,s2,9*s2);c.fillRect(x+4*s2,y-4*s2,3*s2,2*s2);
  }
}
function drawGhosts(c,bob,hw){
  ghosts.forEach(g=>{c.globalAlpha=Math.max(0,g.a);
    if(heroImg){c.imageSmoothingEnabled=false;c.drawImage(heroImg,Math.round(g.x),GROUND-42+bob+g.y,hw,42);}
    else spr(c,CLS[S.cls].spr,g.x,GROUND-42+bob+g.y,3,false,g.col,true);});
  c.globalAlpha=1;
}
function gtxt(c,s,x,y,size,col,al){
  c.font=Math.round(size*1.3)+'px '+FONT;c.textAlign=al||'center';c.textBaseline='middle';
  c.lineWidth=10;c.lineJoin='miter';c.strokeStyle=PC.ink;c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);
}
/* filled circle quantised to a 6px pixel grid (crisp, no anti-aliasing) */
function pixDisc(c,cx,cy,r,col){
  const ps=6;c.fillStyle=col;
  for(let y=-r;y<r;y+=ps){const yy=y+ps/2,hw=Math.sqrt(Math.max(0,r*r-yy*yy));const w=Math.round(hw/ps)*ps;if(w>0)c.fillRect(Math.round(cx-w),Math.round(cy+y),w*2,ps);}
}
/* stepped (non-gradient) vignette: hard-edged bands */
function stepVig(c,w,h,rgb,a,n){for(let i=0;i<n;i++){const t=(i+1)/n,m=Math.round(Math.min(w,h)*.06*(n-i));c.fillStyle='rgba('+rgb+','+(a*t/n*1.6)+')';c.fillRect(0,0,w,m);c.fillRect(0,h-m,w,m);c.fillRect(0,m,m,h-2*m);c.fillRect(w-m,m,m,h-2*m);}}
function drawGridCombo(c){
  grings.forEach(r=>{c.globalAlpha=Math.max(0,Math.min(1,r.life*2.5));c.strokeStyle=r.col;c.lineWidth=r.x?4:5;c.beginPath();c.arc(r.x||300,r.y||52,r.r,0,7);c.stroke();});
  gparts.forEach(q=>{c.globalAlpha=Math.min(1,q.l*2);c.fillStyle=q.c;c.fillRect(Math.round(q.x),Math.round(q.y),6,6);});
  c.globalAlpha=1;
  if(C.n>0&&C.vis>0){
    const va=Math.min(1,C.vis);c.globalAlpha=va;
    if(C.rays>0){
      const g2=1-C.rays;c.globalAlpha=C.rays;c.strokeStyle=TCOL[C.tier];c.lineWidth=5;c.lineCap='butt';
      for(let i=0;i<12;i++){const a=i*Math.PI/6+.26,r1=30+g2*50,r2=r1+20+C.tier*8;c.beginPath();c.moveTo(300+Math.cos(a)*r1,52+Math.sin(a)*r1*.6);c.lineTo(300+Math.cos(a)*r2,52+Math.sin(a)*r2*.6);c.stroke();}
      c.globalAlpha=va;
    }
    /* punch-in: starts big & tilted, snaps to size, then fades slowly */
    const p=C.pop,sc=1+p*p*.45,rot=-p*.12,rise=(1-Math.min(1,C.vis/2.2))*-10;
    c.save();c.translate(248,40+rise*.45);c.rotate(rot);c.scale(sc,sc);gtxt(c,String(C.n),0,0,30,TCOL[C.tier]);c.restore();
    gtxt(c,'COMBO',338,40+rise*.45,17,PC.cream);
    if(C.lt>0&&!S.def&&S.Es.length<2&&S.mode!=='reveal'){c.globalAlpha=Math.min(va,C.lt*2);gtxt(c,C.label,489,37,14,TCOL[C.tier]);}
    c.globalAlpha=1;
  }
  if(C.brk>0){c.globalAlpha=Math.min(1,C.brk*1.5);gtxt(c,'COMBO BREAK',300,36,19,PC.ember);c.globalAlpha=1;}
}
const getBestStage=()=>hasLS?(+localStorage.getItem('patternDungeonBestStage')||0):0;
function showScreen(n){['title','sel','vil'].forEach(id=>$('#'+id).classList.toggle('on',id===n));curScr=n||'game';}
function recHtml(){return '<div class="stats"><span>최고 층</span><b class="num">'+getBestStage()+'</b><span>한 전투 최고 콤보</span><b class="num">'+getBest()+'</b><span>누적 성공</span><b class="num">'+rdo('patternDungeonLifetimeSuccess')+'</b>'+(rdo('patternDungeonClear')?'<span class="gold">CLEAR</span><span></span>':'')+(rdo('patternDungeonMedal')?'<span class="gold">★ MEDAL</span><span></span>':'')+'</div>';}
function showTitle(){closeModal();S=null;M=null;SKEY=MAIN_KEY;seedRequest='';projs.length=0;showScreen('title');refreshTitle();}
function buildCards(){
  const box=$('#cards');
  box.innerHTML=Object.keys(CLS).map(k=>{const K=CLS[k];return '<button class="card" data-k="'+k+'"><canvas width="56" height="64"></canvas><div><b>'+K.name+' <em>'+K.en+'</em></b><span class="st">HP <i class="num">'+K.hp+'</i> · ATK <i class="num">'+K.atk+'</i></span><small>'+K.desc+'</small><small class="res">◆ '+K.res+'</small></div></button>';}).join('');
  box.querySelectorAll('.card').forEach(b=>{
    const c=b.querySelector('canvas').getContext('2d');c.imageSmoothingEnabled=false;if(!atlas(c,'heroes',Object.keys(CLS).indexOf(b.dataset.k),0,4,56))spr(c,CLS[b.dataset.k].spr,4,4,4,false);
    b.addEventListener('click',()=>{ensureAudio();sfx.ok();SKEY=MAIN_KEY;newGame(b.dataset.k,null,{seed:seedRequest});});
  });
}
function showSelect(){closeModal();S=null;projs.length=0;buildCards();showScreen('sel');}

