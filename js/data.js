const $=s=>document.querySelector(s);
// Only simulation code consumes these random numbers. Timing, rendering and sound
// must not change a daily challenge or an interrupted command's outcome.
function seedOf(text){
  let h=2166136261;
  for(const ch of String(text))h=Math.imul(h^ch.charCodeAt(0),16777619);
  return h>>>0;
}
function randomUnit(r){
  let t=r.rng=(r.rng+0x6D2B79F5)>>>0;
  t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
}
let rngScope=null;
function withRng(scope,fn){
  const prev=rngScope;
  rngScope=scope;
  try{return fn();}finally{rngScope=prev;}
}
const roll=()=>rngScope?randomUnit(rngScope):S&&S.seed?randomUnit(S):Math.random();
const rand=n=>Math.floor(roll()*n);
const visualRand=n=>Math.floor(Math.random()*n);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function anim(d,fn){return new Promise(res=>{const t0=performance.now();(function f(n){const t=Math.min(1,(n-t0)/d);fn(t);if(t<1)requestAnimationFrame(f);else res();})(t0);});}

/* ---------- Canvas setup ---------- */
const bc=$('#battle'),gc=$('#grid');
const BW=240,BH=170,GS=600;
bc.width=BW;bc.height=BH;gc.width=GS;gc.height=GS;
const bx=bc.getContext('2d'),gx=gc.getContext('2d');
bx.imageSmoothingEnabled=false;
function fit(){
  const wrap=$('#gwrap'),bar=$('#bar'),cs=getComputedStyle(wrap);
  const width=wrap.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  const height=wrap.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)
    -bar.offsetHeight-parseFloat(cs.rowGap);
  const side=Math.max(1,Math.floor(Math.min(width*(wrap.clientWidth<innerWidth*.75&&innerHeight<=510?1:.91),height,376)));
  gc.style.width=gc.style.height=side+'px';
  bar.style.width=Math.max(1,side-8)+'px';
}
// The HUD can resize after the font, perk icons or safe areas change.
if(window.ResizeObserver)new ResizeObserver(fit).observe($('#gwrap'));
addEventListener('resize',fit);addEventListener('load',fit);

/* ---------- 16-color warm retro palette (single source of truth) ---------- */
const PC={
  ink:'#0e0b16',navyD:'#1b1f3b',navy:'#2c3463',oakD:'#3b2416',oak:'#6b3f22',oakL:'#a0652f',
  parch:'#c9b48a',cream:'#f2e3c0',gold:'#f4c542',goldD:'#b8862b',ember:'#d9572b',crimson:'#8e2f3a',
  leaf:'#5ba04a',moss:'#2f5a3a',ice:'#6fc3d8',violet:'#8a5ab0'
};
/* ---------- Pixel sprites ---------- */
const PAL={k:PC.ink,w:PC.cream,g:PC.leaf,G:PC.moss,r:PC.crimson,b:PC.navy,h:PC.parch,s:PC.parch,y:PC.gold,W:PC.cream,d:PC.crimson,o:PC.ember,p:PC.violet,e:PC.cream,x:PC.navy,n:PC.oak,m:PC.goldD};
const SPR={
hero:[
"....rr......",
"...hhhh.....",
"..hhhhhh....",
"..hssksh....",
"..hsssshh...",
"...bbbb..w..",
"..bbbbbbbw..",
".sbbbbbb.w..",
"..bbbbbb.W..",
"..bbbbbb.y..",
"...bbbb.....",
"...b..b.....",
"...b..b.....",
"..kk..kk...."],
slime:[
"....gggg....",
"..gggggggg..",
".ggwwggwwgg.",
".ggwkggwkgg.",
"gggggggggggg",
"gGgggggggGgg",
".GGGGGGGGGG."],
goblin:[
"..g......g..",
".ggg....ggg.",
"..gggggggg..",
"..gwkggwkg..",
"..gggrrggg..",
"...gggggg...",
"..nnnnnnnn.W",
".gnnnnnnnngW",
"..nnnnnnnn..",
"..nn....nn..",
".nnn....nnn."],
skel:[
"...hhhhhh...",
"..hhhhhhhh..",
"..hkkhhkkh..",
"..hhhkkhhh..",
"...eeeeee...",
"....ekke....",
"..xxxxxxxx.W",
".exxxxxxxxeW",
".exxrrrrxxe.",
"..xxxxxxxx..",
"..xx....xx..",
"..ee....ee.."],
dragon:[
"...........dd.......",
"..dd......dddd..d...",
".dddd....ddddddddd..",
"dddddd.dddwkddddddd.",
".dddddddddddddddrrr.",
"..ddddddddddddddd...",
"..dyyyyyyydddddd....",
"..dyyyyyyydddddd....",
"...ddddddddddd......",
"...dd..dd..dd.dd....",
"..ddd.ddd.ddd.ddd..."],
mage:[
"....pp......",
"...pppp.....",
"..pppppp..y.",
"..ssksss..n.",
"..sssss...n.",
"...bbbb...n.",
"..bbbbbb..n.",
".sbbbbbb.sn.",
"..bbbbbb..n.",
"..bbbbbb....",
"..bbbbbb....",
"..bbbbbb....",
"..bbbbbb....",
"..kk..kk...."],
bard:[
"....r.......",
"..rrrrr.....",
"..rrrrrrr...",
"..ssksss....",
"...ssss.....",
"...gggg.....",
"..gggggg.mm.",
".sgggggg.mmn",
"..gggggg.mm.",
"..gggggg.n..",
"...gggg.....",
"...g..g.....",
"...g..g.....",
"..kk..kk...."],
rogue:[
"...xxxx.....",
"..xxxxxx....",
"..xsssx.....",
"..xskskx....",
"..xxxxxx....",
"...xxxx..W..",
"..xxxxxxW...",
".sxxxxxx....",
"..xxxxxx....",
"..xrxxrx....",
"...xxxx.....",
"...x..x.....",
"...x..x.....",
"..kk..kk...."],
spider:[
"x..x....x..x",
".x.xxxxxx.x.",
"..xxrxxrxx..",
"xxxxxxxxxxxx",
"..xxxxxxxx..",
".x.xxxxxx.x.",
"x..x....x..x"],
mimic:[
"nnnnnnnnnnnn",
"nmmmmmmmmmmn",
"nmwwmmmmwwmn",
"nnnnnnnnnnnn",
"nwkwkwkwkwkn",
"nrrrrrrrrrrn",
"nmmmmmmmmmmn",
"nmmmmyymmmmn",
"nnnnnnnnnnnn"],
ghost:[
"...wwwwww...",
"..wwwwwwww..",
".wwwwwwwwww.",
".wwkkwwkkww.",
".wwkkwwkkww.",
".wwwwkkwwww.",
".wwwwwwwwww.",
".wwwwwwwwww.",
".wwwwwwwwww.",
".ww.www.www.",
"..w..w.w..w."],
dmage:[
"....pppp....",
"...pppppp...",
"..ppkkkkpp..",
"..ppkrrkpp.y",
"...pppppp..n",
"..pppppppp.n",
".ppppppppppn",
".ppppppppp.n",
".ppppppppp.n",
"..pppppppp..",
"..pp....pp.."],
vamp:[
"...kkkkkk...",
"..kkkkkkkk..",
"..kssssssk..",
"..ksrssrsk..",
"..ksswwssk..",
"...ssssss...",
".kkkrrrrkkk.",
"kkkkkrrkkkkk",
"kkkkkkkkkkkk",
"kkkkkkkkkkkk",
".kkkk..kkkk.",
".kkk....kkk."],
golem:[
"...xxxxxx...",
"..xxxxxxxx..",
"..xxrxxrxx..",
"..xxxxxxxx..",
".xxxxxxxxxx.",
"xxxxxxxxxxxx",
"xxxxxxxxxxxx",
"xx.xxxxxx.xx",
"xx.xxxxxx.xx",
"...xxxxxx...",
"...xx..xx...",
"..xxx..xxx.."],
mino:[
"w..........w",
"ww........ww",
".wnnnnnnnnw.",
"..nnnnnnnn..",
"..nrnnnnrn..",
"..nnnnnnnn..",
"...nnwwnn...",
"..nnnnnnnn..",
".nnnnnnnnnnW",
"nnnnnnnnnnnW",
".nnnnnnnnnW.",
"..nnn..nnn..",
"..nn....nn.."],
assn:[
"...kkkkk....",
"..kkkkkkk...",
"..kkssskk...",
"..kkskskk...",
"..rrrrrrr...",
".kkkkkkkkkW.",
"WkkkkkkkkkkW",
"..kkkkkkk...",
"..kkkkkkk...",
"..kk...kk...",
"..kk...kk..."],
lich:[
".y.y.yy.y.y.",
"..yyyyyyyy..",
"..eeeeeeee..",
"..ekkeekke..",
"..eeeeeeee..",
"...eeeeee...",
"..pppppppp..",
".pppppppppp.",
"pppppppppppp",
"pppppppppppp",
".pppppppppp.",
"..pp....pp.."],
reaper:[
"...kkkkkk.xx",
"..kkkkkkkx..",
"..kkeeekkx..",
"..kekkkekx..",
"..kkeeekkx..",
"...kkkkkkx..",
"..kkkkkkkxk.",
".kkkkkkkkkx.",
".kkkkkkkkkx.",
".kkkkkkkkkx.",
"..kkkkkkkx..",
"..kk..kk.x.."],
eye:[
"...wwwwww...",
"..wwwwwwww..",
".wwwwrrwwww.",
".wwwrkkrwww.",
".wwwrkkrwww.",
".wwwwrrwwww.",
"..wwwwwwww..",
"...wwwwww...",
"..p.p..p.p..",
".p..p..p..p.",
"p...p..p...p"],
chest:[
"..nnnnnnnnnn..",
".nmmmmmmmmmmn.",
"nmmmmmmmmmmmmn",
"nnnnnnyynnnnnn",
"nmmmmmyymmmmmn",
"nmmmmmmmmmmmmn",
"nmmmmmmmmmmmmn",
"nnnnnnnnnnnnnn"],
chestOpen:[
".nnnnnnnnnnnn.",
"nyyyyyyyyyyyyn",
"nnnnnnnnnnnnnn",
"..............",
"nnnnnnyynnnnnn",
"nmmmmmyymmmmmn",
"nmmmmmmmmmmmmn",
"nnnnnnnnnnnnnn"]
};
/* Pixel sprite renderer: 1-cell dark outline, top-face highlight, bottom-face shadow.
   breath (0/1): upper rows lift by one pixel-cell for an idle "breathing" squash. */
function spr(c,rows,x,y,s,flip,tint,noOut,pal,breath){
  const w=Math.max(...rows.map(r=>r.length)),h=rows.length,cells=[],occ={};
  const lift=breath?Math.round(h*.55):-1;
  rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){const ch=r[i];if(ch==='.')continue;const ii=flip?w-1-i:i;cells.push([ii,j,ch]);occ[ii+','+j]=1;}});
  const yy=j=>y+(j<lift?j*s-s:j*s);
  if(!noOut){c.fillStyle=(pal&&pal.O)||PC.ink;cells.forEach(([i,j])=>{[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>c.fillRect(Math.round(x+(i+a)*s),Math.round(yy(j)+b*s),s,s));});}
  cells.forEach(([i,j,ch])=>{
    const col=tint||(pal&&pal[ch])||PAL[ch]||PC.violet;
    c.fillStyle=col;c.fillRect(Math.round(x+i*s),Math.round(yy(j)),s,s);
    if(!tint&&s>=2){
      if(!occ[i+','+(j-1)]){c.fillStyle='rgba(255,246,220,.35)';c.fillRect(Math.round(x+i*s),Math.round(yy(j)),s,Math.max(1,s>>1));}
      else if(!occ[i+','+(j+1)]){c.fillStyle='rgba(14,11,22,.35)';c.fillRect(Math.round(x+i*s),Math.round(yy(j)+s-Math.max(1,s>>1)),s,Math.max(1,s>>1));}
    }
  });
}
let heroImg=null;
const HX=28,GROUND=128,MX=182;
function heroW(){return heroImg?Math.round(42*heroImg.width/heroImg.height):36;}

/* ---------- Classes & attack effects (v3.2) ---------- */
const CLS={
 sword:{name:'검사',en:'SWORDSMAN',hp:120,atk:20,spr:SPR.hero,desc:'돌진 뒤 초승달 검기. 체력이 높다.',res:'직선/교차 성공 +1 · 3에서 다음 공격 +12%'},
 mage:{name:'마법사',en:'MAGE',hp:80,atk:24,spr:SPR.mage,desc:'콤보에 따라 커지는 파이어볼.',res:'6점 이상 성공 +1 · 3에서 다음 공격 +18%'},
 bard:{name:'바드',en:'BARD',hp:90,atk:16,spr:SPR.bard,desc:'성공마다 HP +2, 음표 최대 5개.',res:'연속 3회 성공 +1 · 3에서 공격 후 HP +5'},
 rogue:{name:'도적',en:'ROGUE',hp:85,atk:14,spr:SPR.rogue,desc:'치명타 25%(×1.5), 3~5회 연속 베기.',res:'나이트/시간 50%↑ 성공 +1 · 3에서 치명타 확정'},
 monk:{name:'수도승',en:'MONK',hp:110,atk:18,spr:SPR.hero,desc:'두 번의 장풍으로 적을 밀어낸다.',res:'중앙 통과 +1 · 3에서 보호막 10과 피해 +8%'},
 alchemist:{name:'연금술사',en:'ALCHEMIST',hp:88,atk:19,spr:SPR.mage,desc:'폭발하는 시약을 던진다.',res:'방향 전환 2회 +1 · 3에서 화상과 독 2중첩'}
};
/* effect W multipliers (cap 1.18). Multi-hit totals always equal computed damage */
const EFF={
 monk:[{id:'palm',name:'나선장',desc:'장풍 3회 · ×1.10',s:{cross:false,n:3,mult:1.10}},{id:'bell',name:'금강종',desc:'거대 장풍 · ×1.15',s:{size:2,mult:1.15}}],
 alchemist:[{id:'rain',name:'황금비',desc:'시약 4개 낙하 · ×1.12',s:{rain:true,n:4,mult:1.12}},{id:'blast',name:'용광로',desc:'거대 폭발 · ×1.15',s:{size:2.3,n:1,mult:1.15}}],
 sword:[{id:'tri',en:'TRIPLE',name:'삼중 검기',desc:'검기 3갈래 · ×1.12',s:{n:3,mult:1.12}},
  {id:'moon',en:'CRESCENT',name:'초승달 검기',desc:'크고 넓은 검기 · ×1.06',s:{size:2.2,mult:1.06}},
  {id:'cross',en:'CROSS',name:'십자 검기',desc:'X자 2연속 검기 · ×1.10',s:{n:2,mult:1.10,cross:true}}],
 mage:[{id:'tri',en:'3-FIRE',name:'삼중 화염',desc:'3발 발사 · ×1.10',s:{n:3,mult:1.10}},
  {id:'giant',en:'GIANT',name:'거대 화염',desc:'큰 불덩이 + 폭발 · ×1.15',s:{size:2.4,mult:1.15,boom:true}},
  {id:'rain',en:'STORM',name:'유성우',desc:'여러 발 낙하 · ×1.12',s:{n:5,mult:1.12,rain:true}}],
 bard:[{id:'chord',en:'CHORD',name:'화음',desc:'음표 2배 · ×1.08',s:{nmul:2,mult:1.08}},
  {id:'sonic',en:'SONIC',name:'음파',desc:'거대 음표 · ×1.08 + 턴 지연',s:{n:1,size:3,mult:1.08,delay:true}},
  {id:'finale',en:'FINALE',name:'추가 음표',desc:'콤보만큼 음표(최대 10) · ×1.10',s:{combo:true,mult:1.10}}],
 rogue:[{id:'dual',en:'DUAL',name:'쌍검',desc:'타수 +3 · ×1.06',s:{extra:3,mult:1.06}},
  {id:'shadow',en:'CLONE',name:'그림자',desc:'분신 동반 공격 · ×1.10',s:{clone:true,mult:1.10}},
  {id:'lethal',en:'VITAL',name:'막타 강화',desc:'마지막 타 강화 · ×1.15',s:{lethal:true,mult:1.15}}]
};
const effOf=()=>S&&S.eff?EFF[S.cls].find(x=>x.id===S.eff):null;
