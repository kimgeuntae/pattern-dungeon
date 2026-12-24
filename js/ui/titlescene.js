// Title artwork: the seventh lantern's road to the dungeon portal, in the village's pixel art.
// The buttons are drawn by drawTitle (screens.js) below `floor`.
const titleArt={logo:new Image(),portal:new Image(),heroes:null};
titleArt.logo.src='assets/title_logo.png?v=6.15';
titleArt.portal.src='assets/village/portal.webp';
// Class, offset from the middle in hero widths, back or front row. Everyone faces the portal.
const TITLE_CAST=[['monk',-1.08,0],['alchemist',1.08,0],['bard',-1.3,1],['rogue',1.3,1],['sword',-.55,1],['mage',.58,1]];
const TITLE_RUNES=[[0,1,4,7,8],[6,3,0,4,2,5,8],[2,1,0,3,4,5,8,7,6],[1,3,7,5,1]];
function drawTitleScene(c,A,floor){
  const w=A.w,mid=w/2,still=set.lowStim,t=still?0:Math.max(0,UI.t),img=titleArt;
  img.heroes??=TITLE_CAST.map(([cls])=>{const im=new Image();im.src=villageHeroSrc(cls);return im;});
  const snap=v=>Math.round(v*UI.dpr)/UI.dpr;
  const logoW=Math.min(w*.86,floor*.86),lu=Math.max(1,Math.floor(logoW*UI.dpr/140))/UI.dpr;
  const lw=img.logo.naturalWidth*lu,lh=img.logo.naturalHeight*lu;
  const road=Math.round(Math.max(34,Math.min(92,floor*.13))),ground=Math.round(floor-road);
  const logoY=Math.max(8,Math.min(floor*.075,(ground-lh)*.3));
  // The portal fills what the logo leaves free.
  const ph=Math.min(ground-logoY-lh*1.02,w*.98),pw=ph*491/512,px=snap(mid-pw/2),py=snap(ground-ph);
  c.save();c.translate(A.x,0);
  villageSky(c,w,floor,ground,150+t*3,.9,w>lw*1.8?.27:Math.min(.6,(logoY+lh+30)/ground));
  c.fillStyle='#583751';c.fillRect(0,ground,w,UI.H-ground);
  for(let j=0;j*11<road;j++)for(let i=-1;i<w/44;i++){
    c.fillStyle=j%2?'#795064':'#926477';c.fillRect(i*44+j%2*21,ground+11*j,42,9);
    c.fillStyle='#ffcd9126';c.fillRect(i*44+j%2*21+3,ground+11*j,22,2);
  }
  // Portal light spills on the road in flat steps.
  const beat=still?.5:.5+.5*Math.sin(t*1.8);
  for(let k=4;k>0;k--){
    c.fillStyle='rgba(84,226,240,'+(.07+.02*beat)+')';
    for(let y=0;y<road*.72;y+=4){
      const half=Math.round((pw*.2+k*pw*.055)*Math.sqrt(1-(y/(road*.76))**2)/4)*4;
      c.fillRect(Math.round(mid)-half,ground+y,half*2,4);
    }
  }
  if(img.portal.naturalWidth)c.drawImage(img.portal,px,py,pw,ph);
  titleRune(c,mid,py+ph*.665,Math.round(pw*.135),Math.max(2,Math.round(pw/110)),t);
  // Motes rise out of the portal.
  for(let i=0;i<16&&!still;i++){
    const age=(t*.16+i*.61803)%1,x=mid+Math.sin(i*2.4+age*3)*pw*(.18+.24*age);
    c.globalAlpha=Math.min(1,age*5)*(1-age);
    c.fillStyle=i%3?'#7ff4ff':'#ffe9a8';
    const s=i%4?2:3;c.fillRect(Math.round(x),Math.round(ground-age*ph*.95),s,s);
  }
  c.globalAlpha=1;
  const size=dotSize(Math.max(40,Math.min(w*.29,ph*.36))),step=size*.66;
  TITLE_CAST.forEach(([,dx,row],i)=>{
    const x=mid+dx*step*Math.min(1,w/(step*3.55)),y=ground+road*(row?.72:.24);
    c.fillStyle='#180f2888';c.beginPath();c.ellipse(x,y,size*.29,size*.05,0,0,Math.PI*2);c.fill();
    drawVillager(c,img.heroes[i],0,t+i*.43,x,y,size,dx<0?1:-1);
  });
  c.fillStyle='#0e0f23';c.fillRect(0,floor,w,UI.H-floor);
  c.fillStyle='#30193a';c.fillRect(0,floor-4,w,4);
  if(img.logo.naturalWidth){
    c.imageSmoothingEnabled=false;
    c.drawImage(img.logo,snap(mid-lw/2),snap(logoY),lw,lh);
  }
  c.restore();
}
// A 3x3 board floating in the portal; one stroke at a time draws itself.
function titleRune(c,x,y,gap,dot,t){
  const cycle=4.2,rune=TITLE_RUNES[Math.floor(t/cycle)%TITLE_RUNES.length],age=set.lowStim?2.5:t%cycle;
  const at=i=>[Math.round(x+(i%3-1)*gap),Math.round(y+(Math.floor(i/3)-1)*gap)];
  const drawn=Math.min(rune.length-1,Math.max(0,age-.3)/1.7*(rune.length-1));
  c.save();c.globalAlpha=Math.min(1,age*4,(cycle-age)*2.5);
  const block=(px,py,r,col)=>{c.fillStyle=col;c.fillRect(px-r,py-r,r*2,r*2);};
  for(const [r,col] of [[dot*1.5,'#0b4a78'],[dot,'#fff6c4']])for(let i=0;i<drawn;i++){
    const [ax,ay]=at(rune[i]),[bx,by]=at(rune[i+1]),part=Math.min(1,drawn-i);
    const n=Math.ceil(Math.max(Math.abs(bx-ax),Math.abs(by-ay))/dot);
    for(let k=0;k<=n*part;k++)block(Math.round((ax+(bx-ax)*k/n)/dot)*dot,Math.round((ay+(by-ay)*k/n)/dot)*dot,r,col);
  }
  for(let i=0;i<9;i++){
    const [nx,ny]=at(i),lit=rune.indexOf(i)>=0&&rune.indexOf(i)<=drawn;
    block(nx,ny,dot*3,'#0b4a78');block(nx,ny,dot*2,lit?'#ffd45e':'#bff6ff');
    if(lit)block(nx,ny,dot,'#fffbe0');
  }
  c.restore();
}
