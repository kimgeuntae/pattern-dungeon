/* =========================================================
   ui/modal.js — lays out the dialog VNode tree (UIREG.mbox) and
   paints it as a modern card / bottom sheet on the screen canvas.
   Layout is cached and rebuilt only when the tree changes.
   ========================================================= */
const UIM={lay:null,scroll:0,maxScroll:0,openT:-1,mt:-1,caret:0};
const BLOCK=new Set(['div','p','h1','h2','h3','ul','ol','li','article','section','canvas','input','button','hr','table']);
const hasC=(n,c)=>n.tag!=='#text'&&(' '+(n.attrs.class||'')+' ').includes(' '+c+' ');

/* ---------- inline styles ---------- */
function inlineStyle(n,st){
  const s=Object.assign({},st);
  const t=n.tag;
  if(t==='b'||t==='strong'){s.w=Math.max(s.w,700);if(!st.keepCol)s.col=st.strong||s.col;}
  if(t==='small'){s.s=Math.max(10,s.s-2);s.col=st.subCol||TH.sub;s.w=Math.min(s.w,500);}
  if(t==='em'){s.col='#e9cf98';}
  if(hasC(n,'sm')){s.s=Math.min(s.s,12.5);s.col=TH.sub;}
  if(hasC(n,'gold'))s.col=TH.gold;
  if(hasC(n,'bad')||hasC(n,'b')&&t==='em')s.col=TH.red;
  if(hasC(n,'g')||hasC(n,'owned'))s.col=TH.green;
  if(hasC(n,'rare'))s.col=TH.gold;
  if(hasC(n,'synergy')){s.col=TH.violet;s.s=Math.max(10,s.s-1.5);}
  if(hasC(n,'res'))s.col='#e9cf98';
  if(hasC(n,'num'))s.num=true;
  if(/^r[CREL]$/.test(n.attrs.class||''))s.col=RARC[n.attrs.class[1]];
  if(n.style&&n.style.color)s.col=n.style.color;
  return s;
}
const RARC={C:'#d7c7a2',R:'#62c6ea',E:'#b48cff',L:'#f6c544',X:'#ff6b6b'};
function collectRuns(n,st,out){
  for(const ch of n.children){
    if(ch.tag==='#text'){const t=ch.text.replace(/\s+/g,' ');if(t)out.push({t,s:st.s,w:st.w,col:st.col});continue;}
    if(ch.hidden)continue;
    if(ch.tag==='br'){out.push({br:1,s:st.s});continue;}
    if(ch.tag==='kbd'){out.push({kbd:1,t:ch.textContent,s:st.s-1,col:TH.text});continue;}
    if(ch.tag==='img'){out.push({img:ch._img,s:st.s});continue;}
    if(ch.tag==='em'&&(hasC(ch,'b')||hasC(ch,'g'))&&out.length&&!out[out.length-1].br)out.push({br:1,s:st.s});
    if((ch.tag==='small')&&st.smallBlock&&out.length&&!out[out.length-1].br)out.push({br:1,s:st.s});
    collectRuns(ch,inlineStyle(ch,st),out);
    if(ch.tag==='small'&&st.smallBlock)out.push({br:1,s:st.s});
  }
  return out;
}
function trimRuns(r){
  while(r.length&&r[r.length-1].br)r.pop();
  while(r.length&&r[0].br)r.shift();
  const f=r.find(x=>x.t!==undefined&&!x.kbd),l=[...r].reverse().find(x=>x.t!==undefined&&!x.kbd);
  if(f)f.t=f.t.replace(/^\s+/,'');if(l)l.t=l.t.replace(/\s+$/,'');
  return r.filter(x=>x.br||x.kbd||x.img||x.sw||x.t);
}
const isBlockNode=(n,st)=>n.tag!=='#text'&&!n.hidden&&(BLOCK.has(n.tag)&&!(n.tag==='button'&&hasC(n,'pk'))||hasC(n,'pklist')||(n.tag==='small'&&!st.inP));

/* ---------- block layout ----------
   returns height; pushes ops {k,...} with content-relative coords */
function layBlock(c,n,x,y,w,st,ops){
  let h=0,inl=[];
  const flush=()=>{
    const runs=trimRuns(inl);inl=[];
    if(!runs.length)return;
    const lines=wrapRuns(c,runs,w,st.lh||1.5);
    ops.push({k:'lines',lines,x,y:y+h,w,al:st.al});h+=linesH(lines);
  };
  for(const ch of n.children){
    if(ch.tag==='#text'||!isBlockNode(ch,st)){
      if(ch.tag==='#text'){const t=ch.text.replace(/\s+/g,' ');if(t)inl.push({t,s:st.s,w:st.w,col:st.col});}
      else{const tmp=new VNode('span',{});tmp.children=[ch];collectRuns(tmp,st,inl);}
      continue;
    }
    flush();
    h+=layElem(c,ch,x,y+h,w,st,ops,h===0);
  }
  flush();
  return h;
}
function layElem(c,n,x,y,w,st,ops,first){
  const t=n.tag;
  /* headings / paragraphs */
  if(t==='h1'||t==='h2'){
    const col=hasC(n,'gold')?TH.gold:hasC(n,'cur')?TH.violet:'#ffe4a2';
    const s2=Object.assign({},st,{s:st.sheet?18:20,w:800,col,strong:col,lh:1.3});
    const h=layBlock(c,n,x,y,w,s2,ops),ic=TITLE_ICON[n.textContent.trim()];
    if(ic&&h&&h<34){const half=tw(c,n.textContent.trim(),fnt(s2.s,s2.w))/2;if(half+ICON_PX+10<w/2)ops.push({k:'ico',name:ic,x:x+w/2-half-ICON_PX-10,y:y+(h-ICON_PX)/2,w:ICON_PX,h:ICON_PX});}
    if(st.sheet||!h)return h+12;
    ops.push({k:'rule',x,y:y+h+4,w,h:6});return h+22;
  }
  if(t==='h3'){const s2=Object.assign({},st,{s:15,w:700,col:TH.gold,strong:TH.gold,lh:1.4});return (first?0:6)+layBlock(c,n,x,y+(first?0:6),w,s2,ops)+6;}
  if(t==='p'){
    const s2=Object.assign({},st,{inP:true,smallBlock:false});
    if(hasC(n,'sm')){s2.s=13;s2.col=TH.sub;}
    if(hasC(n,'hint')||hasC(n,'footnote')){s2.s=12;s2.col=TH.mute;}
    if(hasC(n,'gold')){s2.col=TH.gold;s2.w=700;}
    if(hasC(n,'growth')){s2.col=TH.green;s2.w=700;}
    if(hasC(n,'countdown')){s2.s=52;s2.w=800;s2.col=TH.gold;s2.lh=1.1;}
    if(n.attrs.id==='pzm'){s2.col='#ffcd82';s2.s=13;}
    if(n.attrs.id==='seedError'){s2.col=TH.red;s2.s=12.5;}
    if(hasC(n,'say')){
      const pad=14,sub=[];s2.al=st.sheet?'left':st.al;s2.s=14.5;s2.lh=1.6;
      const h=layBlock(c,n,x+pad,y+pad-2,w-pad*2,s2,sub);
      if(!h)return 0;
      ops.push({k:'plate',mat:'slot',x,y,w,h:h+pad*2-4});ops.push(...sub);
      return h+pad*2-4+12;
    }
    const h=layBlock(c,n,x,y,w,s2,ops);
    return h?h+10:(n.attrs.id?Math.round(s2.s*1.5)+6:0);
  }
  if(t==='small'){const s2=Object.assign({},st,{s:Math.max(10,st.s-2),col:hasC(n,'res')?'#e9cf98':TH.sub,w:500,inP:true});if(hasC(n,'runeNames'))s2.col=TH.violet;return layBlock(c,n,x,y,w,s2,ops)+2;}
  if(t==='hr'){ops.push({k:'rect',x,y:y+6,w,h:2,r:0,fill:MAT.slab[0]});return 14;}
  if(t==='canvas')return layCanvas(c,n,x,y,w,st,ops,true);
  if(t==='input')return layInput(c,n,x,y,w,st,ops);
  if(t==='button'){
    if(hasC(n,'rcard'))return layRCard(c,n,x,y,w,st,ops);
    if(hasC(n,'chest'))return layChest(c,n,x,y,w,st,ops);
    return layButton(c,n,x,y,w,st,ops)+(st.noGap?0:8);
  }
  if(hasC(n,'pklist'))return layPerks(c,n,x,y,w,st,ops);
  if(hasC(n,'rcards')||hasC(n,'chests'))return layCols(c,n,x,y,w,st,ops,3,8,true)+12;
  if(hasC(n,'row'))return layCols(c,n,x,y,w,st,ops,n.elements.length,8)+8;
  if(hasC(n,'setg'))return layGrid(c,n,x,y,w,st,ops,w<420?1:2,8)+8;
  if(hasC(n,'stats'))return layStats(c,n,x,y,w,st,ops)+12;
  if(hasC(n,'por'))return layPortrait(c,n,x,y,w,st,ops)+12;
  if(t==='ul'){let h=0;for(const li of n.elements)h+=layElem(c,li,x,y+h,w,st,ops)+8;return h;}
  if(t==='li')return layCardBox(c,n,x,y,w,st,ops,true);
  if(t==='article'||hasC(n,'trial'))return layCardBox(c,n,x,y,w,st,ops,false)+8;
  /* generic div */
  return layBlock(c,n,x,y,w,st,ops);
}

/* ---------- widgets ---------- */
function canvasSize(n,w){
  const cw=+n.attrs.width||n.width,ch=+n.attrs.height||n.height;
  if(n.attrs.id==='pzc'){const s=Math.min(w,270,Math.max(160,UI.H*.38));return[s,s];}
  if(n.attrs['data-ic'])return[46,46];
  if(n.attrs.id==='portrait')return[72,72];
  if(cw>w){return[w,Math.round(ch*w/cw)];}
  return[cw,ch];
}
function layCanvas(c,n,x,y,w,st,ops,center){
  const [cw,ch]=canvasSize(n,w);
  const cx=center?x+(w-cw)/2:x;
  const smooth=n.attrs.id==='pzc'||!!n.closest('.hand')||cw>=160;
  ops.push({k:'canvas',node:n,x:cx,y,w:cw,h:ch,smooth,interactive:n.attrs.id==='pzc'});
  return ch+(center?10:0);
}
function layButton(c,n,x,y,w,st,ops){
  const v=hasC(n,'go')?'go':hasC(n,'bad')?'bad':hasC(n,'gold')||hasC(n,'buy')?'gold':'def';
  const tc=(BTNV[v]||BTNV.def).text;
  const s2={s:15,w:650,col:tc,strong:tc,subCol:v==='def'?TH.sub:tc,al:'center',lh:1.35,inP:true,smallBlock:true,keepCol:v!=='def'};
  const key=n.attrs['data-i'],set_=n.attrs['data-a']==='stog'?SETL[key]:null;
  const ic=w<200?null:set_?set_[2](set[key]):ACT_ICON[n.attrs['data-a']];
  const sub=[],pad=ic?44:14,right=set_?SWITCH_W+18:pad;
  if(set_)s2.al='left';
  const ih=layBlock(c,n,x+pad,0,w-pad-right,s2,sub);
  const h=Math.max(48,ih+22);
  if(ic)sub.push({k:'ico',name:ic,x:x+12,y:(ih-ICON_PX)/2,w:ICON_PX,h:ICON_PX});
  if(set_)sub.push({k:'switch',on:set_[1](set[key])==='ON',x:x+w-SWITCH_W-12,y:(ih-SWITCH_H)/2,w:SWITCH_W,h:SWITCH_H});
  const off=(h-ih)/2;sub.forEach(o=>shiftOp(o,0,y+off));
  ops.push({k:'btn',node:n,x,y,w,h,v,ops:sub});
  return h;
}
function shiftOp(o,dx,dy){o.x+=dx;o.y+=dy;if(o.ops)o.ops.forEach(q=>shiftOp(q,dx,dy));}
function layCols(c,n,x,y,w,st,ops,cols,gap,equal){
  const els=n.elements;if(!els.length)return 0;
  const cw=(w-gap*(cols-1))/cols;let maxH=0;const groups=[];
  els.forEach((ch,i)=>{const sub=[];const s2=Object.assign({},st,{noGap:true});const h=layElem(c,ch,x+(i%cols)*(cw+gap),y,cw,s2,sub);groups.push({sub,h});maxH=Math.max(maxH,h);});
  if(equal)groups.forEach(g=>g.sub.forEach(o=>{if(o.k==='card'){o.h=maxH;}}));
  groups.forEach(g=>ops.push(...g.sub));
  return maxH;
}
function layGrid(c,n,x,y,w,st,ops,cols,gap){
  const els=n.elements,cw=(w-gap*(cols-1))/cols;let h=0;
  for(let i=0;i<els.length;i+=cols){let rowH=0;
    for(let j=0;j<cols&&i+j<els.length;j++){const s2=Object.assign({},st,{noGap:true});rowH=Math.max(rowH,layElem(c,els[i+j],x+j*(cw+gap),y+h,cw,s2,ops));}
    h+=rowH+gap;}
  return h-gap;
}
function layPerks(c,n,x,y,w,st,ops){
  const items=n.querySelectorAll('[data-perk]'),s=38,g=6,per=Math.max(1,Math.floor((w+g)/(s+g)));
  const rows=Math.ceil(items.length/per);
  items.forEach((it,i)=>{const r=Math.floor(i/per),inRow=Math.min(per,items.length-r*per),ox=x+(w-(inRow*(s+g)-g))/2;ops.push({k:'perk',node:it,id:+it.attrs['data-perk'],x:ox+(i%per)*(s+g),y:y+r*(s+g),w:s,h:s});});
  return rows*(s+g)-g+(st.inP?0:8);
}
function layStats(c,n,x,y,w,st,ops){
  const els=n.elements;
  if(els.length&&els.every(e=>e.tag==='div')){ /* tiles */
    const cols=2,g=8,cw=(w-g)/cols;let h=0;
    for(let i=0;i<els.length;i+=cols){let rowH=0;const row=[];
      for(let j=0;j<cols&&i+j<els.length;j++){
        const e=els[i+j],sub=[],xx=x+j*(cw+g),lab=e.querySelector('span'),val=e.querySelector('b'),nt=e.querySelector('small');
        let hh=10;
        if(lab){const l=plainLines(c,lab.textContent,12,500,TH.sub,cw-24);sub.push({k:'lines',lines:l,x:xx+12,y:y+h+hh,w:cw-24,al:'left'});hh+=linesH(l);}
        if(val){const l=wrapRuns(c,[{t:val.textContent,s:19,w:800,col:hasC(val,'gold')?TH.gold:TH.text}],cw-24,1.25);sub.push({k:'lines',lines:l,x:xx+12,y:y+h+hh,w:cw-24,al:'left'});hh+=linesH(l);}
        if(nt){const l=plainLines(c,nt.textContent,11,500,TH.mute,cw-24);sub.push({k:'lines',lines:l,x:xx+12,y:y+h+hh,w:cw-24,al:'left'});hh+=linesH(l);}
        hh+=10;row.push({xx,sub,hh});rowH=Math.max(rowH,hh);}
      row.forEach(r=>{ops.push({k:'plate',mat:'slab',x:r.xx,y:y+h,w:cw,h:rowH});ops.push(...r.sub);});
      h+=rowH+g;}
    return h-g;
  }
  /* label / value pairs */
  let h=6;const pad=14;
  const pairs=[];for(let i=0;i<els.length;i+=2)pairs.push([els[i],els[i+1]]);
  const sub=[];
  pairs.forEach(([a,b],i)=>{
    const lc=a&&hasC(a,'gold')?TH.gold:TH.sub,lt=a?a.textContent:'',vt=b?b.textContent:'';
    if(!lt&&!vt)return;
    sub.push({k:'lines',lines:plainLines(c,lt,13,a&&hasC(a,'gold')?700:500,lc,w-pad*2-80),x:x+pad,y:y+h,w:w-pad*2,al:'left'});
    if(vt)sub.push({k:'lines',lines:wrapRuns(c,[{t:vt,s:14,w:800,col:TH.text}],w-pad*2,1.5),x:x+pad,y:y+h,w:w-pad*2,al:'right'});
    h+=24;if(i<pairs.length-1)sub.push({k:'rect',x:x+pad,y:y+h-1,w:w-pad*2,h:2,r:0,fill:MAT.slab[3]});
  });
  h+=6;
  ops.push({k:'plate',mat:'slab',x,y,w,h});ops.push(...sub);
  return h;
}
function layPortrait(c,n,x,y,w,st,ops){
  const cv=n.querySelector('canvas'),nm=n.querySelector('b'),sm=n.querySelector('small');
  const s=60;
  ops.push({k:'plate',mat:'slot',trim:'#a8693a',x,y,w:s,h:s});
  if(cv)ops.push({k:'canvas',node:cv,x:x+(s-48)/2,y:y+2,w:48,h:56,smooth:false,clip:{x,y,w:s,h:s,r:16}});
  if(nm)ops.push({k:'lines',lines:plainLines(c,nm.textContent,18,800,TH.text,w-s-14),x:x+s+14,y:y+8,w:w-s-14,al:'left'});
  if(sm)ops.push({k:'lines',lines:plainLines(c,sm.textContent,12.5,500,TH.sub,w-s-14),x:x+s+14,y:y+34,w:w-s-14,al:'left'});
  return s;
}
function layCardBox(c,n,x,y,w,st,ops,li){
  const pad=14,sub=[];
  const s2=Object.assign({},st,{al:'left',s:13.5,smallBlock:true,inP:false});
  let h=pad;
  if(hasC(n,'perk')){
    const bs=40;sub.push({k:'badge',id:+n.attrs['data-perk'],x:x+pad,y:y+h,w:bs,h:bs});
    h+=Math.max(bs,layBlock(c,n,x+pad+bs+12,y+h,w-pad*2-bs-12,Object.assign({},s2,{strong:TH.text}),sub))+pad;
  }else if(hasC(n,'hand')){
    const cv=n.querySelector('canvas'),d=n.querySelector('div');
    const cs=64;if(cv)sub.push({k:'canvas',node:cv,x:x+pad,y:y+h,w:cs,h:cs,smooth:true,bg:true});
    const hh=d?layBlock(c,d,x+pad+cs+12,y+h,w-pad*2-cs-12,s2,sub):0;
    h+=Math.max(cs,hh)+pad;
  }else if(li){
    for(const ch of n.children){
      if(ch.tag==='#text')continue;
      if(ch.tag==='button'){h+=6;h+=layButton(c,ch,x+pad,y+h,w-pad*2,s2,sub);continue;}
      const s3=inlineStyle(ch,Object.assign({},s2,{s:ch.tag==='b'?15:13,w:ch.tag==='b'?700:500,col:ch.tag==='em'?TH.gold:ch.tag==='span'?TH.sub:TH.text}));
      if(ch.tag==='em')s3.col=TH.gold;
      const l=wrapRuns(c,trimRuns(collectRuns(ch,s3,[])),w-pad*2,1.5);sub.push({k:'lines',lines:l,x:x+pad,y:y+h,w:w-pad*2,al:'left'});h+=linesH(l);
    }
    h+=pad;
  }else{
    const s3=Object.assign({},s2,{s:14,strong:TH.text});
    h+=layBlock(c,n,x+pad,y+h,w-pad*2,s3,sub)+pad;
  }
  const act=hasC(n,'active'),st3=li?(n.attrs.class||'').match(/q(\d)/):null,done=st3&&st3[1]==='3';
  ops.push({k:'plate',mat:act?'lit':'slab',x,y,w,h,a:done?.55:1});
  if(li&&st3){ops.push({k:'rect',x:x+4,y:y+12,w:4,h:h-24,r:0,fill:['#717898',TH.sky,TH.gold,TH.green][+st3[1]]||TH.sub});}
  ops.push(...sub);
  return h;
}
/* reward card */
function layRCard(c,n,x,y,w,st,ops){
  const pad=10,sub=[];let h=pad;
  const rar=((n.attrs.class||'').match(/\br([CRELX])\b/)||[])[1]||'C',acc=RARC[rar];
  const slot=n.querySelector('em.slot'),cv=n.querySelector('canvas'),title=n.querySelector('b'),desc=n.querySelector('span'),syn=n.querySelector('strong'),tag=n.querySelector('i.tag'),chk=n.querySelector('i.chk');
  if(slot){const l=plainLines(c,slot.textContent,11,700,acc,w-pad*2);sub.push({k:'lines',lines:l,x:x+pad,y:y+h,w:w-pad*2,al:'center'});h+=linesH(l)+4;}
  if(cv){sub.push({k:'plate',mat:'slot',trim:acc,x:x+(w-58)/2,y:y+h,w:58,h:58});sub.push({k:'canvas',node:cv,x:x+(w-46)/2,y:y+h+6,w:46,h:46,smooth:false});h+=66;}
  if(title){const l=wrapRuns(c,trimRuns(collectRuns(title,{s:14,w:750,col:TH.text},[])),w-pad*2,1.3);sub.push({k:'lines',lines:l,x:x+pad,y:y+h,w:w-pad*2,al:'center'});h+=linesH(l)+4;}
  if(desc){const l=wrapRuns(c,trimRuns(collectRuns(desc,{s:11.5,w:500,col:TH.sub},[])),w-pad*2,1.4);sub.push({k:'lines',lines:l,x:x+pad,y:y+h,w:w-pad*2,al:'center'});h+=linesH(l)+4;}
  if(syn){const l=plainLines(c,syn.textContent,11,700,TH.violet,w-pad*2,1.35);sub.push({k:'lines',lines:l,x:x+pad,y:y+h,w:w-pad*2,al:'center'});h+=linesH(l)+2;}
  h+=34;
  ops.push({k:'card',kind:'rcard',node:n,x,y,w,h:Math.max(h,186),acc,sub,tag:tag&&{t:tag.textContent,price:hasC(tag,'price'),short:hasC(tag,'short')},chk:!!chk});
  return Math.max(h,186);
}
function layChest(c,n,x,y,w,st,ops){
  const sub=[],pad=8;let h=12;
  const cv=n.querySelector('canvas'),sp=n.querySelector('span'),chk=n.querySelector('i.chk');
  if(cv){sub.push({k:'canvas',node:cv,x:x+(w-84)/2,y:y+h,w:84,h:60,smooth:false});h+=68;}
  if(sp){const l=wrapRuns(c,trimRuns(collectRuns(sp,{s:12,w:500,col:TH.sub,strong:TH.text,smallBlock:true},[]).map(r=>r)),w-pad*2,1.4);sub.push({k:'lines',lines:l,x:x+pad,y:y+h,w:w-pad*2,al:'center'});h+=linesH(l);}
  h+=chk?36:14;
  ops.push({k:'card',kind:'chest',node:n,x,y,w,h:Math.max(h,150),acc:hasC(n,'rare')?TH.gold:TH.sky,sub,chk:chk&&chk.textContent});
  return Math.max(h,150);
}
function layInput(c,n,x,y,w,st,ops){
  const focused=UIBUS.focus===n;
  ops.push({k:'input',node:n,x,y,w,h:48});
  let h=58;
  if(focused||!UI.mouse){
    const rows=['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM⌫'],g=5,kh=36;
    rows.forEach((r,ri)=>{const kw=(w-g*9)/10,rw=r.length*(kw+g)-g,ox=x+(w-rw)/2;
      [...r].forEach((k,ki)=>ops.push({k:'key',node:n,key:k,x:ox+ki*(kw+g),y:y+h+ri*(kh+g),w:kw,h:kh}));});
    h+=rows.length*(kh+g)+4;
  }
  return h;
}

/* ---------- layout entry ---------- */
function modalGeom(){
  const root=UIREG.mbox,A=UI.app,sheet=hasC(root,'sheet'),wide=hasC(root,'wide');
  const w=sheet?A.w:Math.min(A.w-(wide?16:32),wide?460:400),pad=sheet?18:wide?14:20;
  return{sheet,wide,w,pad,x:A.x+(A.w-w)/2};
}
function layoutModal(){
  const c=sx,root=UIREG.mbox,g=modalGeom();
  const ops=[];const st={s:14,w:500,col:TH.text,strong:TH.text,al:'center',lh:1.55,sheet:g.sheet};
  const h=layBlock(c,root,0,0,g.w-g.pad*2,st,ops);
  UIM.lay={ops,h:Math.max(0,h-8),g,W:UI.W,H:UI.H};root._dirty=false;
}

/* ---------- painting ---------- */
function regMove(p,dy){if(p&&p.moved&&UIM.maxScroll>0)UIM.scroll=Math.max(0,Math.min(UIM.maxScroll,UIM.scroll-dy));}
function mkScroll(r){
  let lastY=0;
  r.drag=undefined;
  const d=r.down,m=r.move;
  r.down=(e,x,y)=>{lastY=y;if(d)d(e,x,y);};
  r.move=(e,x,y,p)=>{if(m)m(e,x,y,p);if(!r.noScroll){regMove(p,y-lastY);lastY=y;}};
  return r;
}
function drawModal(){
  const root=UIREG.mbox;
  if(!modalOn){UIM.openT=-1;UIBUS.focus=UIBUS.focus&&UIBUS.focus.tag==='input'?null:UIBUS.focus;return;}
  if(UIM.mt!==mt){UIM.mt=mt;UIM.scroll=root.scrollTop||0;UIM.openT=UIM.openT<0?UI.t:UIM.openT;root._dirty=true;}
  if(root._dirty||!UIM.lay||UIM.lay.W!==UI.W||UIM.lay.H!==UI.H||UIBUS.dirty)layoutModal();
  const c=sx,L=UIM.lay,g=L.g,A=UI.app;
  const k=set.lowStim?1:Math.min(1,(UI.t-UIM.openT)/.18),e=1-Math.pow(1-k,3);
  /* backdrop */
  c.fillStyle='rgba(5,7,16,'+((curScr==='tutorial'?.26:.62)*e)+')';c.fillRect(A.x,0,A.w,UI.H);
  hit({x:A.x,y:0,w:A.w,h:UI.H,key:'backdrop',click:()=>{if(S&&S.vclose&&!PZ_ACTIVE())closeModal();}});
  const maxH=g.sheet?UI.H*.74:UI.H*.9;
  const boxH=Math.min(L.h+g.pad*2+(g.sheet?14:0),maxH);
  UIM.maxScroll=Math.max(0,L.h+g.pad*2+(g.sheet?14:0)-boxH);UIM.scroll=Math.min(UIM.scroll,UIM.maxScroll);
  root.scrollTop=UIM.scroll;
  const bx0=g.x,by0=g.sheet?UI.H-boxH+(1-e)*60:(UI.H-boxH)/2+(1-e)*14;
  c.save();c.globalAlpha=e;
  const R=g.sheet?24:22;
  // A hard shadow, three screen pixels down.
  for(const [d,col] of [[3/UI.dpr,'rgba(0,0,0,.6)'],[0,INK]]){c.fillStyle=col;c.fillRect(Math.round(bx0),Math.round(by0)+d,g.w,Math.round(boxH+(g.sheet?R:0)));}
  {const bh=boxH+(g.sheet?R:0);bricks(c,bx0+2,by0+2,g.w-4,bh-4);goldFrame(c,bx0,by0,g.w,bh);}
  hit({x:bx0,y:by0,w:g.w,h:boxH,key:'mbox',wheel:d=>{UIM.scroll=Math.max(0,Math.min(UIM.maxScroll,UIM.scroll+d));}});
  UI.regions[UI.regions.length-1]=mkScroll(UI.regions[UI.regions.length-1]);
  let top=by0+g.pad;
  if(g.sheet){c.fillStyle='#a8693a';c.fillRect(Math.round(bx0+g.w/2-20),Math.round(by0+12),40,4);top+=10;}
  const ox=bx0+g.pad,oy=top-UIM.scroll,clip={x:bx0,y:by0+(g.sheet?18:8),w:g.w,h:boxH-(g.sheet?18:16)};
  c.save();c.beginPath();c.rect(clip.x+8,clip.y,clip.w-16,clip.h);c.clip();
  drawOps(c,L.ops,ox,oy,clip);
  c.restore();
  if(UIM.maxScroll>0){const th=Math.max(30,boxH*boxH/(boxH+UIM.maxScroll)),ty=by0+18+(boxH-36-th)*UIM.scroll/UIM.maxScroll;c.fillStyle='#ffe4a2';c.fillRect(Math.round(bx0+g.w-6),Math.round(ty),4,Math.round(th));
    if(UIM.scroll<UIM.maxScroll-2){c.fillStyle=grad(c,by0+boxH-32,by0+boxH-8,'rgba(19,14,37,0)','rgba(19,14,37,.95)');c.fillRect(bx0+8,by0+boxH-32,g.w-16,24);}}
  // A long dialog keeps its way back in the corner, wherever it is scrolled.
  const back=UIM.maxScroll>0&&BACK_ACTS.map(a=>root.querySelector('[data-a='+a+']')).find(n=>n&&!n.disabled);
  if(back){
    const r=hit({x:bx0+8,y:by0+8,w:44,h:44,key:'modalBack',click:()=>clickNode(back)}),s=regState(r);
    btnBg(c,bx0+10,by0+10,38,38,'ghost',s)();icoBack(c,bx0+29,by0+29+(s.press?4:0),13);
  }
  c.restore();
}
const BACK_ACTS=['close','codex','resume','backSafe','dailyMenu','reportBack'];
const PZ_ACTIVE=()=>typeof PZ!=='undefined'&&PZ&&PZ.drag;
function drawOps(c,ops,ox,oy,clip){
  for(const o of ops){
    const X=ox+o.x,Y=oy+o.y;
    if(Y>clip.y+clip.h+40||Y+(o.h||200)<clip.y-40){if(o.k!=='lines')continue;}
    if(o.k==='lines'){drawLines(c,o.lines,X,Y,o.w,o.al);continue;}
    if(o.k==='plate'){c.save();c.globalAlpha*=o.a==null?1:o.a;plate(c,X,Y,o.w,o.h,o.mat,o.trim);c.restore();continue;}
    if(o.k==='ico'){menuIcon(c,o.name,X,Y,o.w);continue;}
    if(o.k==='switch'){menuSwitch(c,o.on,X,Y);continue;}
    if(o.k==='rule'){ /* a line with a set stone in the middle, under dialog titles */
      const m=Math.round(X+o.w/2),y=Math.round(Y),l=Math.round(Math.min(o.w/2-8,90));
      c.fillStyle='#a8693a';c.fillRect(m-l,y+2,l*2,2);c.fillStyle='#ecc17a';c.fillRect(m-l+24,y+2,l*2-48,2);
      c.fillStyle=INK;c.fillRect(m-6,y,12,6);c.fillStyle='#ecc17a';c.fillRect(m-4,y,8,6);c.fillRect(m-2,y-2,4,10);c.fillStyle='#52cdc8';c.fillRect(m-2,y+1,4,4);
      continue;
    }
    if(o.k==='rect'){c.globalAlpha*=o.a==null?1:o.a;fillRR(c,X,Y,o.w,o.h,o.r,o.fill,o.stroke);c.globalAlpha/=o.a==null?1:o.a;continue;}
    if(o.k==='canvas'){
      if(o.bg)plate(c,X-2,Y-2,o.w+4,o.h+4,'slot');
      if(o.clip){c.save();rr(c,ox+o.clip.x,oy+o.clip.y,o.clip.w,o.clip.h,o.clip.r);c.clip();}
      c.imageSmoothingEnabled=!!o.smooth;c.drawImage(o.node._cv,X,Y,o.w,o.h);c.imageSmoothingEnabled=true;
      if(o.clip)c.restore();
      o.node._scr={x:X,y:Y,w:o.w,h:o.h};
      if(o.interactive){const n=o.node;hit({x:X,y:Y,w:o.w,h:o.h,clip,key:n,drag:false,noScroll:true,
        down:e=>n.dispatch('pointerdown',e),move:e=>n.dispatch('pointermove',e),up:(e,_x,_y,cancel)=>n.dispatch(cancel?'pointercancel':'pointerup',e)});}
      continue;
    }
    if(o.k==='btn'){
      const n=o.node,r=mkScroll(hit({x:X,y:Y,w:o.w,h:o.h,clip,key:n,disabled:n.disabled,click:()=>clickNode(n)}));
      n._scr={x:X,y:Y,w:o.w,h:o.h};
      const done=btnBg(c,X,Y,o.w,o.h,o.v,regState(r));
      drawOps(c,o.ops,ox,oy,clip);done();continue;
    }
    if(o.k==='card'){drawCard(c,o,X,Y,ox,oy,clip);continue;}
    if(o.k==='badge'){c.imageSmoothingEnabled=false;c.drawImage(perkCanvas(o.id),X,Y,o.w,o.h);c.imageSmoothingEnabled=true;continue;}
    if(o.k==='perk'){
      const n=o.node,r=mkScroll(hit({x:X,y:Y,w:o.w,h:o.h,clip,key:n,perk:o.id,click:()=>clickNode(n)}));
      const s=regState(r);n._scr={x:X,y:Y,w:o.w,h:o.h};
      const cv=perkCanvas(o.id);c.imageSmoothingEnabled=false;c.drawImage(cv,X,Y-(s.hover?2:0),o.w,o.h);c.imageSmoothingEnabled=true;continue;
    }
    if(o.k==='input'){drawInput(c,o,X,Y,clip);continue;}
    if(o.k==='key'){
      const n=o.node,r=mkScroll(hit({x:X,y:Y,w:o.w,h:o.h,clip,key:'key'+o.key,click:()=>typeKey(n,o.key==='⌫'?'Backspace':o.key)}));
      const done=btnBg(c,X,Y,o.w,o.h,'ghost',regState(r));text(c,o.key,X+o.w/2,Y+o.h/2+.5,fnt(14,700),TH.text,'center');done();continue;
    }
  }
}
function clickNode(n){
  if(n.disabled)return;
  n.dispatch('click',{bubbles:true});
}
function drawCard(c,o,X,Y,ox,oy,clip){
  const n=o.node,r=mkScroll(hit({x:X,y:Y,w:o.w,h:o.h,clip,key:n,disabled:n.disabled&&o.kind!=='chest',click:()=>clickNode(n)}));
  n._scr={x:X,y:Y,w:o.w,h:o.h};
  const s=regState(r),sel=hasC(n,'sel'),dim=hasC(n,'dim'),got=hasC(n,'got')||hasC(n,'opening');
  c.save();
  if(dim&&!sel)c.globalAlpha*=.45;
  const lift=sel?-4:s.hover?-2:0,sc=s.press?.97:1;
  c.translate(X+o.w/2,Y+o.h/2+lift);c.scale(sc,sc);c.translate(-(X+o.w/2),-(Y+o.h/2));
  fillRR(c,X,Y+4,o.w,o.h,4,'rgba(8,4,14,.75)');
  plate(c,X,Y,o.w,o.h,sel?'lit':'slab',sel?'#ffd95c':o.acc);
  if(o.kind==='rcard'){c.fillStyle=alphaCol(o.acc,.3);c.fillRect(Math.round(X)+6,Math.round(Y)+6,Math.round(o.w)-12,20);}
  drawOps(c,o.sub,ox,oy+lift*0,clip);
  if(o.tag){const f=fnt(11.5,700),tw2=Math.min(o.w-16,tw(c,o.tag.t,f)+20),tx=X+(o.w-tw2)/2,ty=Y+o.h-30;
    plate(c,tx,ty,tw2,22,'slot');
    text(c,fitText(c,o.tag.t,f,tw2-10),tx+tw2/2,ty+11.5,f,o.tag.short?TH.red:o.tag.price?TH.gold:TH.sub,'center');}
  if(o.chk){if(o.kind==='rcard'){plate(c,X+o.w-26,Y+4,22,22,'gold');icoCheck(c,X+o.w-15,Y+15,12);}
    else{const f=fnt(11.5,700),t2=typeof o.chk==='string'?o.chk:'✓',w2=tw(c,t2,f)+18;plate(c,X+(o.w-w2)/2,Y+o.h-30,w2,22,'gold');text(c,t2,X+o.w/2,Y+o.h-18.5,f,'#1d1606','center');}}
  if(got&&!set.lowStim){const k=(UI.t*2)%1;fillRR(c,X-k*8,Y-k*8,o.w+k*16,o.h+k*16,8,null,alphaCol('#f6c544',1-k),2);}
  c.restore();
}
function drawInput(c,o,X,Y,clip){
  const n=o.node,f=UIBUS.focus===n;
  const r=mkScroll(hit({x:X,y:Y,w:o.w,h:o.h,clip,key:n,click:()=>{UIBUS.focus=n;UIBUS.dirty=true;}}));
  n._scr={x:X,y:Y,w:o.w,h:o.h};
  plate(c,X,Y,o.w,o.h,'slot',f?'#ffd95c':'#a8693a');
  const v=n.value||'',ph=n.attrs.placeholder||'';
  text(c,v||ph,X+14,Y+o.h/2+.5,fnt(16,v?700:500),v?TH.text:TH.mute,'left');
  if(f&&Math.floor(UI.t*2)%2===0){const cx=X+14+(v?tw(c,v,fnt(16,700)):0)+1;c.fillStyle=TH.gold;c.fillRect(cx,Y+13,2,o.h-26);}
}
function typeKey(n,k){
  const max=+n.attrs.maxlength||64;
  if(k==='Backspace')n.value=(n.value||'').slice(0,-1);
  else if(k.length===1&&(n.value||'').length<max)n.value=(n.value||'')+k;
  UIBUS.focus=n;UIBUS.dirty=true;
}
addEventListener('keydown',e=>{
  const n=UIBUS.focus;if(!n||n.tag!=='input'||!modalOn)return;
  if(e.key==='Backspace'||(e.key.length===1&&!e.ctrlKey&&!e.metaKey)){typeKey(n,e.key==='Backspace'?'Backspace':e.key.toUpperCase());e.preventDefault();e.stopImmediatePropagation();}
  else if(e.key==='Escape'){UIBUS.focus=null;}
},true);
