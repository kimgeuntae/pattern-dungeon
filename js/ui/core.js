/* =========================================================
   ui/core.js — one screen canvas for the whole game UI.
   Theme, fonts, drawing helpers, rich text, hit regions and
   pointer routing. Game pixel art (battle, grid, village) is
   drawn into off-page canvases and composited here.
   ========================================================= */
/* image smoothing stays on for the illustrated art (v6.1); pixel layers turn it off locally */
const UI={W:0,H:0,dpr:1,app:{x:0,y:0,w:0,h:0},regions:[],ptr:null,hover:null,press:null,t:0,mouse:false,
  bar:{r:1,left:0,cls:''},tip:null,toasts:[]};
const scr=document.createElement('canvas');scr.id='screen';
const sx=scr.getContext('2d');
(function mount(){
  const b=document.body.style,h=document.documentElement.style;
  h.height=b.height='100%';b.margin='0';b.overflow='hidden';b.background='#0b0e1c';h.background='#0b0e1c';
  b.touchAction='none';b.userSelect='none';b.webkitUserSelect='none';b.webkitTapHighlightColor='transparent';
  Object.assign(scr.style,{position:'fixed',left:'0',top:'0',width:'100%',height:'100%',display:'block',touchAction:'none',outline:'none'});
  scr.tabIndex=0;scr.setAttribute('role','application');scr.setAttribute('aria-label','패턴 던전');
  document.body.appendChild(scr);
})();

/* ---------- theme ---------- */
const TH={
  bg0:'#08081c',panel:'#0c0c28',card:'#14143a',
  line:'#34346e',text:'#fcfcfc',sub:'#bcbcbc',mute:'#7c7c9c',
  gold:'#f8b800',goldD:'#ac7c00',green:'#58d854',red:'#ff8468',sky:'#3cbcfc',violet:'#9878f8',ember:'#fca044',
  shadow:'rgba(0,0,0,.6)'
};
const FONTF='Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif';
/* 8-bit: every UI size snaps to a native pixel-font size (Galmuri 7/9/11/14, Neo둥근모 16, ×2 for big titles) */
const PXF=[[8.5,7,'Galmuri7'],[10.5,9,'Galmuri9'],[13.5,11,'Galmuri11'],[17.5,14,'Galmuri14'],[20.5,16,'NeoDunggeunmo'],[25,22,'Galmuri11'],[1e9,28,'Galmuri14']];
const fnt=(s,w)=>{for(const [m,px,f] of PXF)if(s<m)return px+'px '+(f==='Galmuri11'&&(w||500)>=700?'Galmuri11B':f)+','+FONTF;};
(function fonts(){
  if(!window.FontFace||!document.fonts)return;
  const base='https://cdn.jsdelivr.net/npm/galmuri@2.39.3/dist/';
  [['Galmuri7','Galmuri7'],['Galmuri9','Galmuri9'],['Galmuri11','Galmuri11'],['Galmuri11B','Galmuri11-Bold'],['Galmuri14','Galmuri14']].forEach(([fam,file])=>{
    const f=new FontFace(fam,'url('+base+file+'.woff2)',{display:'swap'});
    f.load().then(x=>{document.fonts.add(x);MEAS.clear();UIBUS.dirty=true;}).catch(()=>{});
  });
  const p=new FontFace('NeoDunggeunmo','url(https://cdn.jsdelivr.net/gh/neodgm/neodgm-webfont@latest/neodgm/neodgm.woff2)');
  p.load().then(x=>{document.fonts.add(x);MEAS.clear();UIBUS.dirty=true;}).catch(()=>{});
})();

/* ---------- canvas sizing ---------- */
/* app column: phone-width, except a wide two-pane battle in landscape */
UI.wide=false;
function uiApp(){
  const w=UI.W,h=UI.H,wide=typeof curScr!=='undefined'&&curScr==='game'&&w>=h*1.25&&h<720;
  const aw=wide?Math.min(w,1000):Math.min(w,460);
  const x=Math.round((w-aw)/2);
  if(!UI.app||UI.app.w!==aw||UI.app.x!==x||UI.wide!==wide){UI.app={x,y:0,w:aw,h};UI.wide=wide;UIBUS.dirty=true;}
  UI.app.h=h;
}
function uiResize(){
  const d=Math.min(3,window.devicePixelRatio||1),w=innerWidth,h=innerHeight;
  if(scr.width!==Math.round(w*d)||scr.height!==Math.round(h*d)){scr.width=Math.round(w*d);scr.height=Math.round(h*d);}
  UI.W=w;UI.H=h;UI.dpr=d;
  uiApp();
  UIBUS.dirty=true;
}
addEventListener('resize',uiResize);uiResize();

/* ---------- drawing helpers ---------- */
function rrPath(c,x,y,w,h,r){
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  const k=r<=0||w<6||h<6?0:r<6?2:4,s=k/2;
  if(!k){c.rect(x,y,w,h);return;}
  c.moveTo(x+k,y);c.lineTo(x+w-k,y);c.lineTo(x+w-k,y+s);c.lineTo(x+w-s,y+s);c.lineTo(x+w-s,y+k);c.lineTo(x+w,y+k);
  c.lineTo(x+w,y+h-k);c.lineTo(x+w-s,y+h-k);c.lineTo(x+w-s,y+h-s);c.lineTo(x+w-k,y+h-s);c.lineTo(x+w-k,y+h);
  c.lineTo(x+k,y+h);c.lineTo(x+k,y+h-s);c.lineTo(x+s,y+h-s);c.lineTo(x+s,y+h-k);c.lineTo(x,y+h-k);
  c.lineTo(x,y+k);c.lineTo(x+s,y+k);c.lineTo(x+s,y+s);c.lineTo(x+k,y+s);c.closePath();
}
/* 8-bit boxes: corners are cut in pixel steps instead of rounded */
function rr(c,x,y,w,h,r){c.beginPath();rrPath(c,x,y,w,h,r);}
function fillRR(c,x,y,w,h,r,fill,stroke,lw){
  if(fill){rr(c,x,y,w,h,r);c.fillStyle=fill;c.fill();}
  if(stroke){const l=Math.max(1,Math.round(lw||1));c.beginPath();rrPath(c,x,y,w,h,r);rrPath(c,x+l,y+l,w-2*l,h-2*l,r-l);c.fillStyle=stroke;c.fill('evenodd');}
}
function pcol(s){
  if(typeof s!=='string')return null;
  if(s[0]==='#'){const h=s.length===4?s.slice(1).split('').map(x=>x+x).join(''):s.slice(1,7),n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255,1];}
  const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const v=m[1].split(',').map(Number);return[v[0],v[1],v[2],v.length>3?v[3]:1];
}
/* gradients become 4 flat bands (8-bit colour banding) */
const BANDS=new Map();
function bands(a,b){
  const key=a+'|'+b;let v=BANDS.get(key);
  if(v)return v;
  const A=pcol(a),B=pcol(b),n=4;
  if(!A||!B)v=[[0,a],[1,b]];
  else{
    v=[];
    for(let i=0;i<n;i++){const t=i/(n-1),col='rgba('+[0,1,2].map(k=>Math.round(A[k]+(B[k]-A[k])*t)).join(',')+','+(A[3]+(B[3]-A[3])*t).toFixed(3)+')';v.push([i/n,col],[Math.max(i/n,(i+1)/n-.001),col]);}
  }
  if(BANDS.size>=256)BANDS.clear();
  BANDS.set(key,v);return v;
}
function grad(c,y0,y1,a,b){
  const g=c.createLinearGradient(0,Math.round(y0),0,Math.round(y1));
  for(const [at,col] of bands(a,b))g.addColorStop(at,col);
  return g;
}
function alphaCol(hex,a){if(hex[0]!=='#')return hex;const n=parseInt(hex.length===4?hex.slice(1).split('').map(x=>x+x).join(''):hex.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
function mixCol(hex,to,t){const p=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255];};const a=p(hex),b=p(to);return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';}
const MEAS=new Map();
function tw(c,s,f){const k=f+'|'+s;let v=MEAS.get(k);if(v===undefined){c.font=f;v=c.measureText(s).width;MEAS.set(k,v);}return v;}
function text(c,s,x,y,f,col,al,bl){c.font=f;c.fillStyle=col;c.textAlign=al||'left';c.textBaseline=bl||'middle';c.fillText(s,Math.round(x),Math.round(y));}
/* ellipsize to width */
function fitText(c,s,f,w){if(tw(c,s,f)<=w)return s;let a=0,b=s.length;while(a<b){const m=(a+b+1)>>1;if(tw(c,s.slice(0,m)+'…',f)<=w)a=m;else b=m-1;}return s.slice(0,a)+'…';}

/* ---------- rich text: runs -> wrapped lines ----------
   run: {t:text, s:size, w:weight, col, br, kbd, sw:swatch color, img, tab} */
function tokens(t){return t.match(/\S+\s*|\s+/g)||[];}
function wrapRuns(c,runs,maxW,lh){
  const lines=[];let line={items:[],w:0,h:0};
  const push=()=>{line.h=line.h||Math.round((runs[0]?runs[0].s:14)*(lh||1.5));lines.push(line);line={items:[],w:0,h:0};};
  const add=(run,str,w)=>{
    const last=line.items[line.items.length-1];
    if(last&&last.run===run&&!run.kbd&&!run.img&&!run.sw){last.t+=str;last.w+=w;}else line.items.push({run,t:str,w,x:line.w});
    line.w+=w;line.h=Math.max(line.h,Math.round(run.s*(lh||1.5)));
  };
  for(const run of runs){
    if(run.br){if(!line.items.length)line.h=Math.round(run.s*(lh||1.5));push();continue;}
    const f=fnt(run.s,run.w);
    if(run.kbd||run.sw||run.img){const w=run.img?run.s*1.6:run.sw?run.s:tw(c,run.t,f)+12;if(line.w+w>maxW&&line.items.length)push();add(run,run.t||'',w+(run.sw?4:2));continue;}
    for(let tok of tokens(run.t)){
      let w=tw(c,tok,f);
      if(line.w+w>maxW&&line.items.length){
        const trimmed=tok.trimEnd();
        if(/^\s+$/.test(tok))continue;
        push();tok=tok.replace(/^\s+/,'');w=tw(c,tok,f);
        if(!trimmed)continue;
      }
      while(w>maxW&&tok.length>1){ /* single long word: hard break */
        let k=tok.length;while(k>1&&tw(c,tok.slice(0,k),f)>maxW-line.w)k--;
        add(run,tok.slice(0,k),tw(c,tok.slice(0,k),f));push();tok=tok.slice(k);w=tw(c,tok,f);
      }
      add(run,tok,w);
    }
  }
  if(line.items.length||!lines.length)push();
  lines.forEach(l=>{const it=l.items[l.items.length-1];if(it&&!it.run.kbd&&!it.run.img&&!it.run.sw){const t=it.t.replace(/\s+$/,'');if(t!==it.t){const f=fnt(it.run.s,it.run.w);l.w-=it.w-tw(c,t,f);it.w=tw(c,t,f);it.t=t;}}
    let x=0;l.items.forEach(i=>{i.x=x;x+=i.w;});});
  return lines;
}
function drawLines(c,lines,x,y,w,al,alpha){
  let yy=y;
  for(const l of lines){
    const ox=al==='center'?x+(w-l.w)/2:al==='right'?x+w-l.w:x,my=yy+l.h/2;
    for(const it of l.items){
      const r=it.run,px=ox+it.x;
      if(r.kbd){plate(c,px+1,my-r.s*.75,it.w-4,r.s*1.5,'stone');text(c,it.t,px+it.w/2-1,my+.5,fnt(r.s-1,700),r.col||TH.text,'center');continue;}
      if(r.sw){fillRR(c,px,my-r.s/2,r.s,r.s,4,INK);fillRR(c,px+2,my-r.s/2+2,r.s-4,r.s-4,0,r.sw);continue;}
      if(r.img){if(r.img.complete&&r.img.naturalWidth){c.imageSmoothingEnabled=false;c.drawImage(r.img,px,my-r.s*.8,r.s*1.6,r.s*1.6);c.imageSmoothingEnabled=true;}continue;}
      c.globalAlpha=(alpha==null?1:alpha)*(r.a==null?1:r.a);
      text(c,it.t,px,my+.5,fnt(r.s,r.w),r.col||TH.text,'left');
      c.globalAlpha=alpha==null?1:alpha;
    }
    yy+=l.h;
  }
  return yy-y;
}
const linesH=ls=>ls.reduce((a,l)=>a+l.h,0);
/* quick: plain string -> lines */
function plainLines(c,s,size,weight,col,maxW,lh){return wrapRuns(c,[{t:s,s:size,w:weight,col}],maxW,lh);}

/* ---------- hit regions & pointer routing ----------
   Widgets call hit({x,y,w,h,...}) while drawing; the newest region on top wins.
   r.click()        tap released inside
   r.down/move/up   raw pointer stream (captured for the whole gesture)
   r.perk           perk id -> tooltip on hover / tap */
function hit(r){r.z=UI.regions.length;UI.regions.push(r);return r;}
function regionAt(x,y){for(let i=UI.regions.length-1;i>=0;i--){const r=UI.regions[i];if(r.off)continue;if(x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h&&(!r.clip||(y>=r.clip.y&&y<r.clip.y+r.clip.h&&x>=r.clip.x&&x<r.clip.x+r.clip.w)))return r;}return null;}
const sameR=(a,b)=>a&&b&&(a===b||(a.key&&a.key===b.key));
function ptEv(e){return{clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,buttons:e.buttons,
  getCoalescedEvents:()=>(e.getCoalescedEvents?e.getCoalescedEvents():[]).map(s=>({clientX:s.clientX,clientY:s.clientY,pointerId:e.pointerId})),preventDefault(){}};}
scr.addEventListener('pointerdown',e=>{
  UI.mouse=e.pointerType==='mouse';
  if(UI.ptr&&UI.ptr.id!==e.pointerId)return;
  try{scr.setPointerCapture(e.pointerId);}catch(_){}
  scr.focus({preventScroll:true});
  const r=regionAt(e.clientX,e.clientY);
  UI.ptr={id:e.pointerId,type:e.pointerType,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,r,moved:false,t0:performance.now()};
  UI.press=r;
  if(r&&r.down)r.down(ptEv(e),e.clientX,e.clientY);
  if(!r||!r.perk){if(UI.tip&&!UI.tip.hover)UI.tip=null;}
  e.preventDefault();
});
scr.addEventListener('pointermove',e=>{
  UI.mouse=e.pointerType==='mouse';
  UI.mx=e.clientX;UI.my=e.clientY;
  const p=UI.ptr;
  if(p&&p.id===e.pointerId){
    p.x=e.clientX;p.y=e.clientY;
    if(Math.hypot(p.x-p.x0,p.y-p.y0)>9)p.moved=true;
    if(p.r&&p.r.move)p.r.move(ptEv(e),e.clientX,e.clientY,p);
    return;
  }
  if(e.pointerType==='mouse'){
    const r=regionAt(e.clientX,e.clientY);UI.hover=r;
    scr.style.cursor=r&&(r.click||r.down)&&!r.disabled?'pointer':'default';
    if(r&&r.perk){if(!UI.tip||UI.tip.id!==r.perk)UI.tip={id:r.perk,x:r.x,y:r.y,w:r.w,h:r.h,hover:true,t:UI.t};}
    else if(UI.tip&&UI.tip.hover)UI.tip=null;
  }
});
function ptrEnd(e,cancel){
  const p=UI.ptr;if(!p||p.id!==e.pointerId)return;
  UI.ptr=null;UI.press=null;
  if(p.r&&p.r.up)p.r.up(ptEv(e),e.clientX,e.clientY,cancel);
  if(cancel||!p.r)return;
  const r=regionAt(e.clientX,e.clientY);
  const tap=!p.moved||p.r.drag===false;
  if(tap&&sameR(r,p.r)){
    if(p.r.perk&&e.pointerType!=='mouse'){UI.tip=UI.tip&&UI.tip.id===p.r.perk&&!UI.tip.hover?null:{id:p.r.perk,x:p.r.x,y:p.r.y,w:p.r.w,h:p.r.h,t:UI.t,until:UI.t+3.5};}
    if(p.r.click&&!p.r.disabled)p.r.click(e);
  }
}
scr.addEventListener('pointerup',e=>ptrEnd(e,false));
// The canvas owns capture, so off-screen controls need cancellation forwarded.
for(const event of ['pointercancel','lostpointercapture']){
  scr.addEventListener(event,e=>ptrEnd(e,true));
}
function cancelActivePointer(){
  const p=UI.ptr;
  if(p)ptrEnd({pointerId:p.id,pointerType:p.type,clientX:p.x,clientY:p.y,buttons:0},true);
}
window.addEventListener('blur',cancelActivePointer);
window.addEventListener('pagehide',cancelActivePointer);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelActivePointer();});
scr.addEventListener('wheel',e=>{const r=regionAt(e.clientX,e.clientY);let n=r;
  for(let i=UI.regions.length-1;i>=0;i--){const q=UI.regions[i];if(q.wheel&&e.clientX>=q.x&&e.clientX<q.x+q.w&&e.clientY>=q.y&&e.clientY<q.y+q.h){n=q;break;}}
  if(n&&n.wheel){n.wheel(e.deltaY);e.preventDefault();}},{passive:false});
scr.addEventListener('contextmenu',e=>e.preventDefault());

/* forward a pointer stream into an off-page canvas (grid / village) or VNode canvas */
function forwardPtr(target,type,e){
  if(target.dispatch){target.dispatch(type,Object.assign({},e,{bubbles:false}));return;}
  const ev=new PointerEvent(type,{clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId,pointerType:e.pointerType||'mouse',isPrimary:true,buttons:type==='pointerup'?0:1,cancelable:true});
  target.dispatchEvent(ev);
}
/* off-page canvases report their on-screen rect for coordinate math in game code */
function setRect(el,x,y,w,h){el.__r={left:x,top:y,x,y,width:w,height:h,right:x+w,bottom:y+h};if(!el.__rp){el.__rp=1;el.getBoundingClientRect=function(){return this.__r;};}}

/* ---------- pixel icons: one character is one art pixel ---------- */
const ICONS={
  menu:['1111111','2222222','.......','1111111','2222222','.......','1111111','2222222'],
  back:['....11.','...112.','..112..','.112...','112....','.112...','..112..','...112.','....11.'],
  coin:['..3333..','.311113.','31122123','31211223','31211223','31122123','.322223.','..3333..'],
  lock:['..1111..','.12..12.','.12..12.','11111111','11133111','11133111','11113111','22222222'],
  check:['......11','.....112','11..112.','111112..','.1112...','..12....']
};
function icon(c,name,x,y,s,cols){
  const g=ICONS[name],u=Math.max(1,Math.round(s/g[0].length*UI.dpr)/UI.dpr);
  x=Math.round((x-g[0].length*u/2)*UI.dpr)/UI.dpr;y=Math.round((y-g.length*u/2)*UI.dpr)/UI.dpr;
  g.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.'){c.fillStyle=cols[row[i]-1];c.fillRect(x+i*u,y+j*u,u,u);}});
}
const icoMenu=(c,x,y,s)=>icon(c,'menu',x,y,s,['#ffe4a2','#a8693a']);
const icoBack=(c,x,y,s)=>icon(c,'back',x,y,s,['#ffe4a2','#a8693a']);
const icoCoin=(c,x,y,r)=>icon(c,'coin',x,y,r*2,['#ffd95c','#c47a1e','#5b2c12']);
const icoLock=(c,x,y,s)=>icon(c,'lock',x,y,s,['#ffd95c','#b06a1e','#2b1220']);
const icoCheck=(c,x,y,s)=>icon(c,'check',x,y,s,['#2b1220','#7a3d12']);

/* ---------- pixel surfaces: 2px dots, light from the top left ---------- */
const INK='#140b1e';
const MAT={ /* top, face, lower face, shade */
  gold:['#ffeaa0','#f7b62e','#e88a24','#a34c1c'],
  wood:['#b9764a','#6a4034','#5a342f','#38202a'],
  red:['#ff9a7a','#cf3f35','#b02c32','#6b1628'],
  green:['#c6f08a','#58b04c','#459443','#225a38'],
  stone:['#6f679c','#3d3664','#342d58','#211b3d'],
  slab:['#463e70','#2a2348','#2a2348','#1b1532'],
  lit:['#ffd76a','#4b3548','#4b3548','#2f1f36'],
  slot:['#0f0a1c','#1a1430','#1a1430','#3d3560']
};
function plate(c,x,y,w,h,mat,trim){
  const [hi,face,low,lo]=MAT[mat];
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  fillRR(c,x,y,w,h,4,INK);
  if(trim){fillRR(c,x+2,y+2,w-4,h-4,4,trim);x+=2;y+=2;w-=4;h-=4;}
  c.fillStyle=face;c.fillRect(x+2,y+2,w-4,h-4);
  if(low!==face){const m=Math.round(h/2);c.fillStyle=low;c.fillRect(x+2,y+m,w-4,h-m-2);}
  c.fillStyle=lo;c.fillRect(x+2,y+h-4,w-4,2);c.fillRect(x+w-4,y+4,2,h-6);
  c.fillStyle=hi;c.fillRect(x+2,y+2,w-4,2);c.fillRect(x+2,y+4,2,h-8);
  c.fillStyle=INK;for(const u of [x+2,x+w-4])for(const v of [y+2,y+h-4])if(!trim)c.fillRect(u,v,2,2);
}
/* Dungeon bricks behind dialog text, faint enough to read over. */
let brickPat=null;
function bricks(c,x,y,w,h){
  if(!brickPat){
    const t=document.createElement('canvas');t.width=64;t.height=32;const g=t.getContext('2d');
    g.fillStyle='#1b1531';g.fillRect(0,0,64,32);
    g.fillStyle='#130e25';g.fillRect(0,14,64,2);g.fillRect(0,30,64,2);g.fillRect(30,0,2,14);g.fillRect(62,16,2,14);
    g.fillStyle='#231b3e';g.fillRect(0,0,30,2);g.fillRect(32,0,32,2);g.fillRect(0,16,62,2);
    g.fillStyle='#211a3a';g.fillRect(8,6,6,2);g.fillRect(44,8,8,2);g.fillRect(20,24,8,2);
    brickPat=c.createPattern(t,'repeat');
  }
  c.save();c.translate(Math.round(x),Math.round(y));c.fillStyle=brickPat;c.fillRect(0,0,Math.round(w),Math.round(h));c.restore();
}
/* A bronze frame with set stones in the corners, around dialogs. */
function goldFrame(c,x,y,w,h){
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  const ring=(d,t,col)=>{c.fillStyle=col;c.fillRect(x+d,y+d,w-2*d,t);c.fillRect(x+d,y+h-d-t,w-2*d,t);c.fillRect(x+d,y+d,t,h-2*d);c.fillRect(x+w-d-t,y+d,t,h-2*d);};
  ring(0,2,INK);ring(2,4,'#a8693a');ring(2,2,'#ecc17a');ring(6,2,INK);
  for(const a of [1,-1])for(const b of [1,-1]){
    c.save();c.translate(x+(a<0?w:0),y+(b<0?h:0));c.scale(a,b);
    for(const [d,s,col] of [[-2,18,INK],[0,14,'#a8693a'],[0,12,'#ecc17a'],[2,10,'#7c4630'],[4,6,INK],[4,4,'#52cdc8'],[4,2,'#c8fff4']]){c.fillStyle=col;c.fillRect(d,d,s,s);}
    c.restore();
  }
}

/* ---------- menu icons ----------
   assets/icons.webp: 48px cells, seven a row, then the off/on switches. */
const MENU_ICONS=['gear','sound','mute','shake','calm','keys','image','close','play','pause','retry','save','book','star','castle','quest','trophy','potion','crown','helmet','portal'];
// What each dialog button (data-a) does.
const ACT_ICON={resume:'play',build:'book',saveHome:'save',rst:'retry',spng:'image',town:'castle',startOver:'retry',close:'close',newg:'play',newgNo:'close',
  yes:'close',no:'play',retryStroke:'retry',shareResult:'image',lastReport:'quest',home:'castle',reload:'castle',finish:'save',exchange:'star',dailyGo:'portal',dailyStart:'portal',dailyResume:'play',dailyMenu:'play',
  codex:'book',recipes:'potion',bookHands:'keys',bookRecipes:'potion',bookTrials:'trophy',bookTitles:'crown',seedEntry:'portal',seedGo:'portal',mclaim:'star',mbonus:'star',reportBack:'quest'};
const TITLE_ICON={PAUSE:'pause',Settings:'gear','새 모험':'portal','모험 도감':'book','패턴 족보':'keys','패턴 숙련도':'trophy',칭호:'crown','일일 임무':'quest','모험 지도':'castle','별조각 교환소':'star','오늘의 폐광':'portal','던전 포탈':'portal','모험의 기록':'quest'};
const ICON_PX=24,SWITCH_W=46,SWITCH_H=26;
function menuIcon(c,name,x,y,s=ICON_PX){
  const i=MENU_ICONS.indexOf(name),img=art.icons;if(i<0||!img.naturalWidth)return;
  // Whole-number zoom stays crisp; anything else is smoothed.
  const smooth=c.imageSmoothingEnabled;c.imageSmoothingEnabled=(s*UI.dpr)%48>0;c.imageSmoothingQuality='high';
  c.drawImage(img,i%7*48,Math.floor(i/7)*48,48,48,Math.round(x*UI.dpr)/UI.dpr,Math.round(y*UI.dpr)/UI.dpr,s,s);
  c.imageSmoothingEnabled=smooth;
}
function menuSwitch(c,on,x,y){
  if(!art.icons.naturalWidth)return text(c,on?'ON':'OFF',x+SWITCH_W,y+SWITCH_H/2,fnt(14,800),on?TH.green:TH.red,'right');
  const smooth=c.imageSmoothingEnabled;c.imageSmoothingEnabled=false;
  c.drawImage(art.icons,on?48:0,144,46,26,Math.round(x),Math.round(y),46,26);
  c.imageSmoothingEnabled=smooth;
}

/* ---------- buttons ---------- */
const BTNV={
  go:{mat:'gold',text:'#2b1220'},
  gold:{mat:'gold',text:'#2b1220'},
  bad:{mat:'red',text:'#fff1dc'},
  ok:{mat:'green',text:'#12240f'},
  def:{mat:'wood',text:'#fff1dc'},
  ghost:{mat:'stone',text:'#fff1dc'}
};
function btnBg(c,x,y,w,h,v,st){
  const V=BTNV[v]||BTNV.def,M=MAT[V.mat];
  const pressed=st&&st.press,hov=st&&st.hover,dis=st&&st.disabled;
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  c.save();
  if(dis)c.globalAlpha*=.45;
  if(!pressed&&!dis)fillRR(c,x,y+4,w,h,4,'rgba(8,4,14,.75)');
  if(pressed)c.translate(0,4);
  plate(c,x,y,w,h,V.mat);
  if(V.mat==='wood'&&w>90){ /* grain */
    c.fillStyle=M[3];
    for(const [a,b,l] of [[.08,.3,14],[.7,.24,22],[.16,.72,24],[.82,.68,12]])c.fillRect(x+Math.round(w*a/2)*2,y+Math.round(h*b/2)*2,l,2);
  }
  if(h>=40&&w>=60)for(const u of [x+8,x+w-12])for(const q of [y+8,y+h-14]){ /* rivets */
    c.fillStyle=M[3];c.fillRect(u,q+2,4,4);c.fillStyle=M[0];c.fillRect(u,q,4,4);c.fillStyle=M[2];c.fillRect(u+2,q+2,2,2);
  }
  if(hov&&!pressed){c.fillStyle='rgba(255,244,200,.16)';c.fillRect(x+2,y+2,w-4,h-4);}
  return ()=>c.restore();
}
function regState(r){return{press:UI.press&&sameR(UI.press,r),hover:UI.mouse&&UI.hover&&sameR(UI.hover,r),disabled:r&&r.disabled};}
/* simple labelled button: draws + registers */
function button(c,x,y,w,h,label,v,onClick,opt){
  opt=opt||{};
  const r=hit({x,y,w,h,click:onClick,key:opt.key||('b:'+label+':'+Math.round(x)+':'+Math.round(y)),disabled:opt.disabled});
  const done=btnBg(c,x,y,w,h,v,regState(r));
  if(opt.icon)menuIcon(c,opt.icon,x+14,y+h/2-ICON_PX/2-1);
  // A long label moves aside for the icon.
  const f=fnt(opt.size||15,opt.weight||700),mid=opt.icon?Math.max(x+w/2,x+20+ICON_PX+tw(c,label,f)/2):x+w/2;
  text(c,label,mid,y+h/2+.5,f,(BTNV[v]||BTNV.def).text,'center');
  done();
  return r;
}
