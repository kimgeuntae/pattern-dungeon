/* =========================================================
   ui/dom.js — tiny markup interpreter for the canvas UI.
   Game modules still describe dialogs with markup strings
   (openModal('<h2>..</h2>'+B(..))). Nothing is put in the page:
   strings are parsed into VNode trees that ui/modal.js lays out
   and paints on the single screen canvas.
   ========================================================= */
const VOID_TAGS=new Set(['br','img','input','hr','meta','link']);
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0','#39':"'"};
const decodeEnt=s=>s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi,(m,e)=>ENT[e]!==undefined?ENT[e]:e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):m);

class VClassList{
  constructor(n){this.n=n;}
  _get(){return (this.n.attrs.class||'').split(/\s+/).filter(Boolean);}
  _set(a){this.n.attrs.class=a.join(' ');this.n.touch();}
  contains(c){return this._get().includes(c);}
  add(...cs){const a=this._get();cs.forEach(c=>{if(!a.includes(c))a.push(c);});this._set(a);}
  remove(...cs){this._set(this._get().filter(c=>!cs.includes(c)));}
  toggle(c,f){const has=this.contains(c),on=f===undefined?!has:!!f;if(on&&!has)this.add(c);else if(!on&&has)this.remove(c);return on;}
}

class VNode{
  constructor(tag,attrs,parent){
    this.tag=tag;this.attrs=attrs||{};this.children=[];this.parent=parent||null;this.text='';
    this.classList=new VClassList(this);this._ls={};this.style={};this.hidden=false;
    if(tag==='canvas'){this._cv=document.createElement('canvas');this._cv.width=+this.attrs.width||300;this._cv.height=+this.attrs.height||150;}
    if(tag==='img'&&this.attrs.src)this._img=uiImage(this.attrs.src);
    if(tag==='input')this.value=this.attrs.value||'';
  }
  /* any mutation marks the owning tree for relayout */
  touch(){let n=this;while(n.parent)n=n.parent;n._dirty=true;UIBUS.dirty=true;}
  get id(){return this.attrs.id||'';}
  get className(){return this.attrs.class||'';}
  set className(v){this.attrs.class=v;this.touch();}
  get dataset(){
    const n=this;
    return new Proxy({},{get:(_,k)=>n.attrs['data-'+String(k).replace(/[A-Z]/g,m=>'-'+m.toLowerCase())],
      set:(_,k,v)=>{n.attrs['data-'+String(k).replace(/[A-Z]/g,m=>'-'+m.toLowerCase())]=String(v);return true;}});
  }
  get disabled(){return this.attrs.disabled!==undefined;}
  set disabled(v){if(v)this.attrs.disabled='';else delete this.attrs.disabled;this.touch();}
  get width(){return this._cv?this._cv.width:0;}
  get height(){return this._cv?this._cv.height:0;}
  getContext(t){return this._cv?this._cv.getContext(t):null;}
  toDataURL(...a){return this._cv?this._cv.toDataURL(...a):'';}
  getAttribute(k){return this.attrs[k]!==undefined?this.attrs[k]:null;}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='src'&&this.tag==='img')this._img=uiImage(v);this.touch();}
  get textContent(){return this.tag==='#text'?this.text:this.children.map(c=>c.textContent).join('');}
  set textContent(v){this.children=[];if(v!==''&&v!=null){const t=new VNode('#text',{},this);t.text=String(v);this.children.push(t);}this.touch();}
  get innerHTML(){return this._src||'';}
  set innerHTML(h){this._src=h;this.children=[];parseMarkup(String(h||''),this);this.touch();}
  appendChild(n){n.parent=this;this.children.push(n);this.touch();return n;}
  get firstElementChild(){return this.children.find(c=>c.tag!=='#text')||null;}
  /* events: stored here, fired by the canvas UI (pointer / click) */
  addEventListener(t,f){(this._ls[t]||(this._ls[t]=[])).push(f);}
  removeEventListener(t,f){const l=this._ls[t];if(l)this._ls[t]=l.filter(x=>x!==f);}
  dispatch(type,ev){
    const e=Object.assign({type,target:this,currentTarget:this,preventDefault(){},stopPropagation(){this._stop=true;},pointerId:1,clientX:0,clientY:0},ev||{});
    let n=this;
    while(n){
      (n._ls[type]||[]).slice().forEach(f=>f.call(n,e));
      if(type==='click'&&n.onclick&&n===this)n.onclick(e);
      if(e._stop||!(ev&&ev.bubbles!==false))break;
      n=n.parent;
    }
    return e;
  }
  click(){this.dispatch('click',{bubbles:true});}
  setPointerCapture(){}releasePointerCapture(){}focus(){UIBUS.focus=this;}blur(){if(UIBUS.focus===this)UIBUS.focus=null;}
  /* layout rect in client px (set by ui/modal.js) */
  getBoundingClientRect(){const b=this._scr||{x:0,y:0,w:0,h:0};return{left:b.x,top:b.y,x:b.x,y:b.y,width:b.w,height:b.h,right:b.x+b.w,bottom:b.y+b.h};}
  contains(o){while(o){if(o===this)return true;o=o.parent;}return false;}
  closest(sel){const q=parseSel(sel);let n=this;while(n&&n.tag!=='#root'){if(n.tag!=='#text'&&matchChain(n,q))return n;n=n.parent;}return null;}
  matches(sel){return matchChain(this,parseSel(sel));}
  querySelectorAll(sel){const out=[];const alts=sel.split(',').map(s=>parseSel(s.trim()));
    const walk=n=>{n.children.forEach(c=>{if(c.tag==='#text')return;if(alts.some(q=>matchChain(c,q)))out.push(c);walk(c);});};walk(this);return out;}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
  get elements(){return this.children.filter(c=>c.tag!=='#text');}
}

/* ---------- parser (tolerant HTML subset) ---------- */
function parseMarkup(src,root){
  const re=/<!--[\s\S]*?-->|<\/\s*([a-zA-Z0-9]+)\s*>|<([a-zA-Z0-9]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/g;
  let cur=root,m;
  while((m=re.exec(src))){
    if(m[1]){const t=m[1].toLowerCase();let n=cur;while(n!==root&&n.tag!==t)n=n.parent;if(n!==root)cur=n.parent;}
    else if(m[2]){
      const tag=m[2].toLowerCase(),attrs={};
      (m[3]||'').replace(/([^\s=>\/]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g,(_,k,v,a,b,c)=>{attrs[k.toLowerCase()]=v===undefined?'':decodeEnt(a!==undefined?a:b!==undefined?b:c);});
      const n=new VNode(tag,attrs,cur);cur.children.push(n);
      if(attrs.style){const mm=/color\s*:\s*([^;]+)/.exec(attrs.style);if(mm)n.style.color=mm[1].trim();}
      if(!VOID_TAGS.has(tag)&&!m[4])cur=n;
    }else if(m[5]!==undefined){const t=new VNode('#text',{},cur);t.text=decodeEnt(m[5]);cur.children.push(t);}
  }
  return root;
}
function vroot(){const r=new VNode('#root',{});return r;}

/* ---------- selectors: tag#id.class[attr=v] with descendant combinator ---------- */
const SELC={};
function parseSel(sel){
  if(SELC[sel])return SELC[sel];
  const parts=sel.trim().split(/\s+/).map(p=>{
    const q={tag:null,id:null,cls:[],attrs:[]};
    p.replace(/\[([^\]=]+)(?:=["']?([^"'\]]*)["']?)?\]/g,(_,k,v)=>{q.attrs.push([k.trim(),v]);return '';})
     .replace(/([#.]?)([a-zA-Z0-9_\-]+)/g,(_,s,v)=>{if(s==='#')q.id=v;else if(s==='.')q.cls.push(v);else q.tag=v.toLowerCase();return '';});
    return q;
  });
  return SELC[sel]=parts;
}
function matchOne(n,q){
  if(!n||n.tag==='#text'||n.tag==='#root')return false;
  if(q.tag&&n.tag!==q.tag)return false;
  if(q.id&&n.attrs.id!==q.id)return false;
  if(q.cls.length){const c=(n.attrs.class||'').split(/\s+/);if(!q.cls.every(x=>c.includes(x)))return false;}
  for(const [k,v] of q.attrs){if(n.attrs[k]===undefined)return false;if(v!==undefined&&n.attrs[k]!==v)return false;}
  return true;
}
function matchChain(n,parts){
  if(!matchOne(n,parts[parts.length-1]))return false;
  let i=parts.length-2,p=n.parent;
  while(i>=0&&p){if(matchOne(p,parts[i]))i--;p=p.parent;}
  return i<0;
}

/* ---------- image cache (data URLs from perk badges etc.) ---------- */
const UIIMG={};
function uiImage(src){if(UIIMG[src])return UIIMG[src];const im=new Image();im.onload=()=>{UIBUS.dirty=true;};im.src=src;return UIIMG[src]=im;}

/* ---------- shared bus + element registry ----------
   Legacy code addresses fixed elements by id ($('#banner'), $('#bStart')).
   Those resolve to VNodes (or real off-page canvases for the drawing
   surfaces) that the canvas UI reads every frame. */
const UIBUS={dirty:true,focus:null};
const UIREG={};
function uiReg(id,node){node.attrs.id=id;UIREG[id]=node;return node;}
['battle','grid','vcv'].forEach(id=>{const c=document.createElement('canvas');c.id=id;UIREG[id]=c;});
['hud','title','sel','vil','modal','banner','fade','notice','bStart','daily','codex','bSet','bMenu','hRes','backTitle',
 'vAct','vQuest','vBag','vfl','stat'].forEach(id=>uiReg(id,new VNode('div',{})));
UIREG.mbox=uiReg('mbox',vroot());UIREG.mbox.tag='#root';
UIREG.notice.hidden=true;
const $=sel=>{
  const m=/^#([\w-]+)$/.exec(sel.trim());
  if(m&&UIREG[m[1]])return UIREG[m[1]];
  return UIREG.mbox.querySelector(sel);
};
