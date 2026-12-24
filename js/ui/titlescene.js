// Title screen: layers cut from tools/title_main.webp by tools/title_art.cjs.
// Positions below are pixels of that 756x1344 picture.
const TITLE_V='?v=6.20',titleArt={};
['scene','logo','tap','start','settings'].forEach(k=>{titleArt[k]=new Image();titleArt[k].src='assets/title/'+k+'.webp'+TITLE_V;});
const TITLE_W=756,TITLE_H=1344,TITLE_DARK='20,29,38';
const titleReady=()=>Object.values(titleArt).every(i=>i.naturalWidth);
let titleBack=null;
// The picture fills the phone-width column; low windows enlarge the backdrop and put the buttons side by side.
function titleLayout(A){
  const w=A.w,H=UI.H,mid=w/2,low=H<560;
  const u=low?Math.min(w/900,H/820):Math.min(H/TITLE_H,w/640),k=Math.max(u,w/TITLE_W);
  const y=low?8-56*u:(H-TITLE_H*u)/2,row=H-Math.max(12,30*u)-113*u,floor=low?row-8:y+1000*u;
  return {low,k,u,mid,x:mid-378*k,y:floor-1000*k,logo:y+56*u,tap:y+382*u,start:low?row:y+1044*u,set:low?row+8*u:y+1178*u};
}
// The still backdrop is painted once per window size.
function titleBackdrop(A,L){
  const d=UI.dpr,W=Math.round(A.w*d),H=Math.round(UI.H*d);
  if(titleBack&&titleBack.width===W&&titleBack.height===H)return titleBack;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const c=cv.getContext('2d'),end=L.tap*d,g=c.createLinearGradient(0,end*.6,0,end*1.35);
  c.imageSmoothingQuality='high';c.fillStyle='rgb('+TITLE_DARK+')';c.fillRect(0,0,W,H);
  c.drawImage(titleArt.scene,L.x*d,L.y*d,TITLE_W*L.k*d,TITLE_H*L.k*d);
  if(L.k>L.u*1.02){g.addColorStop(0,'rgba('+TITLE_DARK+',.9)');g.addColorStop(1,'rgba('+TITLE_DARK+',0)');c.fillStyle=g;c.fillRect(0,0,W,H);}
  return titleBack=cv;
}
function titleGlow(c,x,y,r,rgb,a){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
// A painted button: it dips when pressed and brightens under the mouse. Touch area is at least 44px.
function titleButton(c,A,img,key,mid,y,u,fn){
  const w=img.naturalWidth*u,h=img.naturalHeight*u,x=A.x+mid-w/2,hh=Math.max(44,h);
  const st=regState(hit({x,y:y+h/2-hh/2,w,h:hh,key,click:fn}));
  c.save();if(st.press)c.translate(0,Math.max(2,4*u));
  c.drawImage(img,x,y,w,h);
  if(st.press||st.hover){c.globalCompositeOperation=st.press?'multiply':'lighter';c.globalAlpha=st.press?.35:.14;c.drawImage(img,x,y,w,h);}
  c.restore();
}
function drawTitle(c,A){
  const start=clickReg('bStart');
  hit({x:A.x,y:0,w:A.w,h:UI.H,key:'tapStart',click:start});
  c.fillStyle='rgb('+TITLE_DARK+')';c.fillRect(A.x,0,A.w,UI.H);
  if(!titleReady())return;
  const L=titleLayout(A),{k,u}=L,still=set.lowStim,t=still?0:UI.t,X=v=>A.x+L.x+v*k,Y=v=>L.y+v*k;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(titleBackdrop(A,L),A.x,0,A.w,UI.H);
  // Torches flicker, the pattern on the gate breathes and embers rise.
  c.globalCompositeOperation='lighter';
  for(const [x,p] of [[94,0],[663,2.1]])titleGlow(c,X(x),Y(590),150*k,'255,140,40',.13+(still?0:.05*Math.sin(t*9+p)+.04*Math.sin(t*5.3+p*2)));
  titleGlow(c,X(377),Y(674),190*k,'60,220,240',.1+.07*Math.sin(t*1.8));
  for(let i=0;i<14&&!still;i++){
    const age=(t*.13+i/14)%1,x=(i%2?94:663)+Math.sin(i*2.4+age*4)*(20+70*age),s=Math.max(2,Math.round(4*k));
    c.globalAlpha=Math.min(1,age*6)*(1-age)*.9;c.fillStyle=i%3?'#ff9a3c':'#ffd97a';
    c.fillRect(Math.round(X(x)),Math.round(Y(560-age*190)),s,s);
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  // Title, subtitle and TAP TO START float one after another, like a slow wave.
  const float=(img,sy,sh,y,lag)=>{
    const w=img.naturalWidth;
    c.drawImage(img,0,sy,w,sh,A.x+L.mid-w*u/2,y+Math.sin(t*2-lag)*Math.max(3,7*u),w*u,sh*u);
  };
  const logo=titleArt.logo,tap=titleArt.tap,cut=247;
  float(logo,0,cut,L.logo,0);
  float(logo,cut,logo.naturalHeight-cut,L.logo+cut*u,.5);
  float(tap,0,tap.naturalHeight,L.tap-tap.naturalHeight*u/2,1);
  c.restore();
  titleButton(c,A,titleArt.start,'bStart',L.mid-(L.low?205*u:0),L.start,u,start);
  titleButton(c,A,titleArt.settings,'bSet',L.mid+(L.low?225*u:0),L.set,u,clickReg('bSet'));
  if(!L.low)text(c,document.title.replace(/^.*\)\s*/,''),A.x+A.w-14,UI.H-14,fnt(10.5,600),'rgba(255,255,255,.35)','right');
}
