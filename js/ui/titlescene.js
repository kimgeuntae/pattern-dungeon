// Title screen: layers cut from tools/title_main.webp by tools/title_art.cjs.
// Positions below are pixels of that 756x1344 picture.
const TITLE_V='?v=6.19',titleArt={};
['scene','wall','logo','tap','start','settings'].forEach(k=>{titleArt[k]=new Image();titleArt[k].src='assets/title/'+k+'.webp'+TITLE_V;});
const TITLE_W=756,TITLE_H=1344,TITLE_WALL=160,TITLE_DARK='20,29,38';
const titleReady=()=>Object.values(titleArt).every(i=>i.naturalWidth);
let titleBack=null;
// Portrait and tall windows show the whole picture. Low, wide ones put the gate left and the controls right.
function titleLayout(A){
  const w=A.w,H=UI.H;
  if(H<560&&w>H*1.2){
    const k=H/640,u=Math.min(w*.42/624,H/650),mid=w*.74,y=(H-622*u)/2;
    return {side:true,k,u,x:w*.27-378*k,y:-378*k,mid,logo:y,tap:y+318*u,start:y+372*u,set:y+508*u};
  }
  const k=Math.min(H/TITLE_H,w/640),y=(H-TITLE_H*k)/2;
  return {side:false,k,u:k,x:w/2-378*k,y,mid:w/2,logo:y+56*k,tap:y+382*k,start:y+1044*k,set:y+1178*k};
}
// The still backdrop is painted once per window size.
function titleBackdrop(A,L){
  const d=UI.dpr,W=Math.round(A.w*d),H=Math.round(UI.H*d);
  if(titleBack&&titleBack.width===W&&titleBack.height===H)return titleBack;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const c=cv.getContext('2d'),dark='rgb('+TITLE_DARK+')',k=L.k*d,y=Math.round(L.y*d),h=Math.round(TITLE_H*k);
  c.imageSmoothingQuality='high';c.fillStyle=dark;c.fillRect(0,0,W,H);
  const x0=Math.round(L.x*d),x1=x0+Math.round(TITLE_W*k),s=Math.max(1,Math.round(TITLE_WALL*k));
  const tile=(right,x,flip)=>{
    c.save();c.translate(flip?x+s:x,y);c.scale(flip?-1:1,1);
    c.drawImage(titleArt.wall,right?TITLE_WALL:0,0,TITLE_WALL,TITLE_H,0,0,s,h);c.restore();
  };
  for(let i=0,x=x0-s;x>-s;i++,x-=s)tile(false,x,i%2===0);
  for(let i=0,x=x1;x<W;i++,x+=s)tile(true,x,i%2===0);
  const shade=(a,b,from,to)=>{const g=c.createLinearGradient(a,0,b,0);g.addColorStop(0,'rgba('+TITLE_DARK+','+from+')');g.addColorStop(1,'rgba('+TITLE_DARK+','+to+')');c.fillStyle=g;c.fillRect(Math.min(a,b),0,Math.abs(b-a),H);};
  c.drawImage(titleArt.scene,x0,y,x1-x0,h);
  if(x0>0)shade(x0,Math.min(0,x0-s*3),0,.85);
  if(x1<W&&!L.side)shade(x1,Math.max(W,x1+s*3),0,.85);
  if(L.side){const a=(L.mid-A.w*.23)*d;shade(a-70*d,a,0,.93);c.fillStyle='rgba('+TITLE_DARK+',.93)';c.fillRect(a,0,W-a,H);}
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
  const put=(img,y)=>c.drawImage(img,A.x+L.mid-img.naturalWidth*u/2,y,img.naturalWidth*u,img.naturalHeight*u);
  put(titleArt.logo,L.logo);
  put(titleArt.tap,L.tap-titleArt.tap.naturalHeight*u/2+Math.sin(t*2.4)*Math.max(4,7*u));
  c.restore();
  titleButton(c,A,titleArt.start,'bStart',L.mid,L.start,u,start);
  titleButton(c,A,titleArt.settings,'bSet',L.mid,L.set,u,clickReg('bSet'));
  if(!L.side)text(c,document.title.replace(/^.*\)\s*/,''),A.x+A.w-14,UI.H-14,fnt(10.5,600),'rgba(255,255,255,.35)','right');
}
