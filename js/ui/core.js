/* =========================================================
   ui/core.js — one screen canvas for the whole game UI.
   Theme, fonts, drawing helpers, rich text, hit regions and
   pointer routing. Game pixel art (battle, grid, village) is
   drawn into off-page canvases and composited here.
   ========================================================= */
(function noSmooth(){
  const P=CanvasRenderingContext2D.prototype,d=Object.getOwnPropertyDescriptor(P,'imageSmoothingEnabled');if(!d||!d.set)return;
  Object.defineProperty(P,'imageSmoothingEnabled',{configurable:true,get(){return false;},set(){d.set.call(this,false);}});
  const gc=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(t,o){const x=gc.call(this,t,o);if(x&&t==='2d')d.set.call(x,false);return x;};
})();
const UI={W:0,H:0,dpr:1,app:{x:0,y:0,w:0,h:0},regions:[],ptr:null,hover:null,press:null,t:0,mouse:false,
  bar:{r:1,left:0,cls:''},tip:null,toasts:[]};
const scr=document.createElement('canvas');scr.id='screen';
const sx=scr.getContext('2d');
(function mount(){
  const b=document.body.style,h=document.documentElement.style;
  h.height=b.height='100%';b.margin='0';b.overflow='hidden';b.background='#0b0e1c';h.background='#0b0e1c';
  b.touchAction='none';b.userSelect='none';b.webkitUserSelect='none';b.webkitTapHighlightColor='transparent';
  Object.assign(scr.style,{position:'fixed',left:'0',top:'0',width:'100%',height:'100%',display:'block',touchAction:'none',outline:'none',imageRendering:'pixelated'});
  scr.tabIndex=0;scr.setAttribute('role','application');scr.setAttribute('aria-label','패턴 던전');
  document.body.appendChild(scr);
})();

/* ---------- theme ---------- */
const TH={
  bg0:'#08081c',bg1:'#101030',bg2:'#18184a',panel:'#0c0c28',card:'#14143a',cardHi:'#1e1e52',
  line:'#34346e',lineHi:'#8c8cd8',text:'#fcfcfc',sub:'#bcbcbc',mute:'#7c7c9c',
  gold:'#f8b800',goldD:'#ac7c00',green:'#58d854',greenD:'#00a800',red:'#f83800',redD:'#a81000',sky:'#3cbcfc',violet:'#9878f8',ember:'#fca044',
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
  if(!UI.app||UI.app.w!==aw||UI.wide!==wide){UI.app={x:Math.round((w-aw)/2),y:0,w:aw,h};UI.wide=wide;UIBUS.dirty=true;}
  UI.app.h=h;
}
function uiResize(){
  const d=1,w=innerWidth,h=innerHeight;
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
/* no soft blur: a hard pixel drop shadow */
function shadowed(c,blur,oy,col,fn){c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=blur>0||oy?3:0;fn();c.restore();}
function pcol(s){
  if(typeof s!=='string')return null;
  if(s[0]==='#'){const h=s.length===4?s.slice(1).split('').map(x=>x+x).join(''):s.slice(1,7),n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255,1];}
  const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const v=m[1].split(',').map(Number);return[v[0],v[1],v[2],v.length>3?v[3]:1];
}
/* gradients become 4 flat bands (8-bit colour banding) */
function grad(c,y0,y1,a,b){
  const A=pcol(a),B=pcol(b),g=c.createLinearGradient(0,Math.round(y0),0,Math.round(y1));
  if(!A||!B){g.addColorStop(0,a);g.addColorStop(1,b);return g;}
  const n=4;for(let i=0;i<n;i++){const t=i/(n-1),col='rgba('+[0,1,2].map(k=>Math.round(A[k]+(B[k]-A[k])*t)).join(',')+','+(A[3]+(B[3]-A[3])*t).toFixed(3)+')';g.addColorStop(i/n,col);g.addColorStop(Math.max(i/n,(i+1)/n-.001),col);}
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
      if(r.kbd){fillRR(c,px+1,my-r.s*.75,it.w-4,r.s*1.5,5,'rgba(255,255,255,.12)',TH.lineHi);text(c,it.t,px+it.w/2-1,my+.5,fnt(r.s-1,700),r.col||TH.text,'center');continue;}
      if(r.sw){fillRR(c,px,my-r.s/2,r.s,r.s,4,r.sw);continue;}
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
  UI.ptr={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,r,moved:false,t0:performance.now()};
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
scr.addEventListener('pointercancel',e=>ptrEnd(e,true));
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

/* ---------- small vector icons ---------- */
function icoMenu(c,x,y,s,col){c.fillStyle=col;for(let i=0;i<3;i++)fillRR(c,x-s/2,y-s/2.6+i*s/2.6-1,s,2.4,1.2,col);}
function icoClose(c,x,y,s,col){c.strokeStyle=col;c.lineWidth=2.2;c.lineCap='round';c.beginPath();c.moveTo(x-s/2,y-s/2);c.lineTo(x+s/2,y+s/2);c.moveTo(x+s/2,y-s/2);c.lineTo(x-s/2,y+s/2);c.stroke();}
function icoBack(c,x,y,s,col){c.strokeStyle=col;c.lineWidth=2.4;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x+s/4,y-s/2);c.lineTo(x-s/4,y);c.lineTo(x+s/4,y+s/2);c.stroke();}
function icoCoin(c,x,y,r){c.fillStyle=TH.goldD;c.beginPath();c.arc(x,y+1,r,0,7);c.fill();c.fillStyle=TH.gold;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(x-r*.3,y-r*.3,r*.32,0,7);c.fill();c.strokeStyle=TH.goldD;c.lineWidth=1.4;c.beginPath();c.arc(x,y,r*.55,0,7);c.stroke();}
function icoSkull(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y-r*.15,r*.8,0,7);c.fill();c.fillRect(x-r*.45,y+r*.3,r*.9,r*.45);c.fillStyle='rgba(0,0,0,.75)';c.beginPath();c.arc(x-r*.32,y-r*.15,r*.22,0,7);c.arc(x+r*.32,y-r*.15,r*.22,0,7);c.fill();}
function icoSword(c,x,y,s,col){c.save();c.translate(x,y);c.rotate(-Math.PI/4);c.fillStyle=col;fillRR(c,-1.6,-s*.55,3.2,s*.8,1.5,col);c.fillRect(-s*.28,s*.22,s*.56,2.4);fillRR(c,-1.4,s*.25,2.8,s*.28,1,col);c.restore();}
function icoTalk(c,x,y,s,col){c.save();c.fillStyle=col;c.beginPath();c.ellipse(x,y,s*.5,s*.38,0,0,7);c.fill();c.beginPath();c.moveTo(x-s*.22,y+s*.28);c.lineTo(x-s*.34,y+s*.5);c.lineTo(x,y+s*.32);c.fill();
  c.fillStyle='rgba(255,220,130,.95)';[-1,0,1].forEach(i=>{c.beginPath();c.arc(x+i*s*.2,y,s*.06,0,7);c.fill();});c.restore();}
function icoLook(c,x,y,s,col){c.save();c.strokeStyle=col;c.lineWidth=s*.12;c.lineCap='round';c.beginPath();c.arc(x-s*.08,y-s*.08,s*.28,0,7);c.stroke();c.beginPath();c.moveTo(x+s*.13,y+s*.13);c.lineTo(x+s*.4,y+s*.4);c.stroke();c.restore();}
function icoHand(c,x,y,s,col){c.save();c.fillStyle=col;fillRR(c,x-s*.3,y-s*.05,s*.6,s*.48,s*.18,col);for(let i=0;i<4;i++)fillRR(c,x-s*.3+i*s*.155,y-s*.42+(i===0||i===3?s*.1:0),s*.12,s*.45,s*.06,col);fillRR(c,x-s*.46,y-s*.02,s*.2,s*.12,s*.06,col);c.restore();}
function icoScroll(c,x,y,s,col){c.save();c.strokeStyle=col;c.lineWidth=s*.1;fillRR(c,x-s*.32,y-s*.4,s*.64,s*.8,s*.08,null,col,s*.1);[-.15,.05,.25].forEach(o=>{c.beginPath();c.moveTo(x-s*.16,y+o*s);c.lineTo(x+s*.16,y+o*s);c.stroke();});c.restore();}
function icoBag(c,x,y,s,col){c.save();c.strokeStyle=col;c.lineWidth=s*.1;fillRR(c,x-s*.38,y-s*.18,s*.76,s*.6,s*.14,null,col,s*.1);c.beginPath();c.arc(x,y-s*.18,s*.18,Math.PI,0);c.stroke();c.restore();}
function icoLock(c,x,y,s,col){c.save();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=s*.12;
  c.beginPath();c.arc(x,y-s*.12,s*.24,Math.PI,0);c.stroke();fillRR(c,x-s*.34,y-s*.12,s*.68,s*.52,s*.1,col);
  c.fillStyle='rgba(10,8,18,.9)';c.beginPath();c.arc(x,y+s*.1,s*.07,0,7);c.fill();c.fillRect(x-s*.03,y+s*.1,s*.06,s*.16);c.restore();}
function icoHeart(c,x,y,s,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y+s*.42);c.bezierCurveTo(x-s*.7,y-s*.05,x-s*.35,y-s*.6,x,y-s*.2);c.bezierCurveTo(x+s*.35,y-s*.6,x+s*.7,y-s*.05,x,y+s*.42);c.fill();}

/* ---------- buttons ---------- */
const BTNV={
  go:{fill:['#f8b800','#e45c10'],text:'#000000',line:'#000000'},
  gold:{fill:['#f8b800','#e45c10'],text:'#000000',line:'#000000'},
  bad:{fill:['#f83800','#a81000'],text:'#fcfcfc',line:'#000000'},
  ok:{fill:['#58d854','#00a800'],text:'#000000',line:'#000000'},
  def:{fill:['#24245c','#18184a'],text:TH.text,line:'#8c8cd8'},
  ghost:{fill:['#0c0c28','#0c0c28'],text:TH.text,line:'#bcbcbc'}
};
function btnBg(c,x,y,w,h,v,st,r){
  const V=BTNV[v]||BTNV.def;r=r==null?12:r;
  const pressed=st&&st.press,hov=st&&st.hover,dis=st&&st.disabled;
  x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
  c.save();
  if(dis)c.globalAlpha*=.45;
  if(!pressed&&!dis)fillRR(c,x,y+3,w,h,r,'rgba(0,0,0,.6)');
  if(pressed)c.translate(0,2);
  fillRR(c,x,y,w,h,r,V.line);
  fillRR(c,x+2,y+2,w-4,h-4,Math.max(0,r-2),grad(c,y+2,y+h-2,V.fill[0],V.fill[1]));
  if(h>14){c.fillStyle='rgba(255,255,255,'+(hov?.4:.25)+')';c.fillRect(x+4,y+3,w-8,2);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(x+4,y+h-5,w-8,2);}
  return ()=>c.restore();
}
function regState(r){return{press:UI.press&&sameR(UI.press,r),hover:UI.mouse&&UI.hover&&sameR(UI.hover,r),disabled:r&&r.disabled};}
/* simple labelled button: draws + registers */
function button(c,x,y,w,h,label,v,onClick,opt){
  opt=opt||{};
  const r=hit({x,y,w,h,click:onClick,key:opt.key||('b:'+label+':'+Math.round(x)+':'+Math.round(y)),disabled:opt.disabled});
  const done=btnBg(c,x,y,w,h,v,regState(r),opt.r);
  text(c,label,x+w/2,y+h/2+.5,fnt(opt.size||15,opt.weight||700),(BTNV[v]||BTNV.def).text,'center');
  done();
  return r;
}
