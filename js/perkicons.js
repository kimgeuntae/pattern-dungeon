/* =========================================================
   Perk icons (v3.4): 8x8 pixel glyphs, ink outline, rarity frame
   a = main color, b = second color, w = cream highlight
   ========================================================= */
const PG={
fire:["...a....","..aa..a.",".aaba.a.",".abbaaa.","aabwbaa.","aabwwba.",".abwwb..","..aaaa.."],
cross:["a......a","aa....aa",".aa..aa.","..awwa..","..awwa..",".aa..aa.","aa....aa","a......a"],
double:["w......w",".w....w.","..w..w..","...ww...","...ww...","..b..b..",".aa..aa.","a......a"],
target:["..aaaa..",".a....a.","a..bb..a","a.bwwb.a","a.bwwb.a","a..bb..a",".a....a.","..aaaa.."],
corner:["aaaa....","awwa....","aw......","aa......","......aa","......wa","....awwa","....aaaa"],
knight:["bb......","bba.....","..a.....","..a.....","..a.....","..aaaabb","......bb","........"],
diag:["......ww",".....wa.","....aa..","...aa...","..aa....",".aa.....","bb......","b......."],
chain:[".aa.....","a..a....","a..ab...",".ab.b...","...b.ba.","....ba.a","....a..a",".....aa."],
hline:["........","a.......","aa..a..a","awaawaaw","aaaaaaaa","........","bbbbbbbb","........"],
bolt:["....aaa.","...aaa..","..aaa...",".aaaaaa.","...aaa..","..aaw...",".aa.....",".a......"],
tri:["a.......","aa......","awa.....","a.wa....","a..wa...","a...wa..","a....wa.","aaaaaaaa"],
fort:["a.a..a.a","aaaaaaaa","abbbbbba","abwbbwba","abbbbbba","abbaabba","abbaabba","aaaaaaaa"],
crown:["........","a..aa..a","aa.aa.aa","aaaaaaaa","awabbawa","aaaaaaaa","bbbbbbbb","........"],
grid:["aa.aa.aa","aw.aw.aw","........","aa.bb.aa","aw.bw.aw","........","aa.aa.aa","aw.aw.aw"],
back:["..a.....",".aa.....","aaaaaaa.","waaaaaaa",".aa....a","..a....a","......a.","..aaaa.."],
sun:["a..a..a.",".a.a.a..","..aaa...","aaawaaa.","..aaa...",".a.a.a..","a..a..a.","........"],
pierce:["........",".....a..","b....aa.","bbaaaawa","bbaaaawa","b....aa.",".....a..","........"],
star:["...a....","...a....","..awa...","aawwwaa.",".awwwa..",".aa.aa..","aa...aa.","........"],
stars:["w......a",".b....a.","..b..b..","...ab...","..w..b..",".b....w.","a.......","........"],
zig:["........","a...a...",".a.a.a..","..a...a.","......wa",".....aaa","........","........"],
dagger:["......w.",".....wa.","....wa..","...wa...","..ba....",".bb.....","b.b.....","........"],
coin:["..aaaa..",".abbbba.","abwaabba","abwabbba","abwaabba","abbbabba",".abbbba.","..aaaa.."],
snow:["...a....",".a.a.a..","..awa...","aawwwaa.","..awa...",".a.a.a..","...a....","........"],
copy:["aaaaa...","awwwa...","aw.bbbbb","aw.bwwwb","aaabw..b","...bw..b","...b...b","...bbbbb"],
drop:["...a....","...a....","..aaa...","..aaa...",".aawaa..",".awaaa..",".aaaaa..","..aaa..."],
axe:[".aa.....","aawb....","aaab....",".aab....","...b....","...b....","...b....","...b...."],
skull:[".aaaaaa.","awwwwwwa","awbwwbwa","awbwwbwa","awwwwwwa",".awbbwa.",".awawwa.","..aaaa.."],
up:["...a....","..aaa...",".aawaa..","aaawaaa.","...a....","...a....","...a....","...a...."],
heart:[".aa.aa..","awwaaaa.","awaaaaa.","aaaaaaa.",".aaaaa..","..aaa...","...a....","........"],
burst:["...a....","a..a..a.",".aawaa..","aawwwaa.",".aawaa..","a..a..a.","...a....","........"],
eye:["........","..aaaa..",".a.bb.a.","a.bwwb.a","a.bwwb.a",".a.bb.a.","..aaaa..","........"],
shield:["aaaaaaaa","awwbbbba","awbbbbba","abbbbbba","abbbbbba",".abbbba.","..abba..","...aa..."],
crack:["aaaa.aaa","awwb.bba","awbbb.ba","abbb.bba","abbbb.ba",".abb.ba.","..abba..","...aa..."],
sword:[".......w","......wa",".....wa.","....wa..","b..wa...",".bwa....","..b.....",".b.b...."],
meteor:["......a.",".....a..","b...a...",".bba....","bbwba...","bwwbb...",".bbb....","........"],
moon:["..aaa...",".aa.....","aa......","aa......","aa......","aa....a.",".aa..aa.","..aaaa.."],
bomb:[".....w..","....a.w.","..aaaa..",".aaaaaa.","awaaaaaa","awaaaaaa",".aaaaaa.","..aaaa.."],
hammer:["aaaaaa..","awwwwa..","aaaaaa..","..b.....","..b.....","..b.....","..b.....","..b....."],
holy:["...aa...","...wa...","aaawaaaa","aawwwwaa","...wa...","...aa...","...aa...","...aa..."],
claw:["a..a..a.","a..a..a.","a..a..a.","aw.aw.aw",".a..a..a",".a..a..a","..a..a..","........"],
wave:["a...a...",".a...a..","..a...a.","..a...a.","..a...a.","..a...a.",".a...a..","a...a..."],
clock:["..aaaa..",".awwwwa.","awwbwwwa","awwbwwwa","awwbbbwa","awwwwwwa",".awwwwa.","..aaaa.."],
hglass:["aaaaaaaa",".awwwwa.","..abba..","...bb...","...ab...","..awwa..",".abbbba.","aaaaaaaa"],
boot:["..aaa...","..aaa...","..aaa...","..aaa...","..aaaaa.",".aawaaaa","aaaaaaaa","bbbbbbbb"],
note:["...aaaa.","...a..a.","...a..a.","...a..a.",".aaa.aa.","awaaawa.","aaa.aaa.","........"],
book:["aaaaaaa.","abbbbbba","abwwwwba","abbbbbba","abwwwbba","abbbbbba","aaaaaaaa",".wwwwwww"],
dice:["aaaaaaa.","awwwwwa.","awbwwwa.","awwbwwa.","awwwbwa.","awwwwwa.","aaaaaaa.","........"],
chest:["........",".aaaaaa.","abbbbbba","aaaaaaaa","abbwwbba","abbaabba","abbbbbba","aaaaaaaa"],
fang:["aaaaaaaa","abbbbbba","aw.aa.wa","aw....wa",".w....w.",".w....w.","........","........"],
thorn:["a.a..a.a","aaaaaaaa","abbbbbba","abwbbbba","abbbbbba","aabbbbaa","a.abba.a","...aa..."],
armor:[".aa..aa.","aaaaaaaa","abbaabba","abwbbbba","abbbbbba",".abbbba.",".abbbba.",".aaaaaa."],
ring:["...ww...","..wbbw..","..aaaa..",".a....a.","a......a","a......a",".a....a.","..aaaa.."],
potion:["..aa....","..bb....",".awwa...","aaaaaa..","awaaaa..","aaaaaa..",".aaaa...","........"],
bag:["..a..a..","...aa...","..bbbb..",".bbbbbb.","bbwbbbbb","bbbbbbbb","bbbbbbbb",".bbbbbb."],
staff:[".....aa.","....awwa","....aaa.","...b....","..b.....",".b......","b.......","........"],
fast:["a...a...","aa..aa..","aaa.aaa.","aaaaaaaa","aaa.aaa.","aa..aa..","a...a...","........"],
demon:["a......a","aa....aa",".aaaaaa.","aawaawaa","aabaabaa","aaaaaaaa",".awwwwa.","..aaaa.."]
};
/* id -> [glyph, main, second] (index = perk id - 1) */
const PI=[
['fire','ember','gold'],['cross','gold','ember'],['double','ice','cream'],['target','gold','ember'],['corner','gold','oakL'],
['knight','leaf','gold'],['diag','cream','ember'],['chain','parch','oakL'],['hline','ice','navy'],['bolt','gold','gold'],
['tri','violet','cream'],['fort','parch','oak'],['crown','gold','ember'],['grid','leaf','gold'],['back','violet','gold'],
['sun','gold','gold'],['pierce','cream','oakL'],['cross','violet','ice'],['star','gold','gold'],['stars','ice','violet'],
['zig','leaf','gold'],['dagger','cream','oakL'],['coin','goldD','gold'],['snow','ice','ice'],['copy','violet','ice'],
['fire','crimson','ember'],['drop','leaf','moss'],['bolt','ice','ice'],['snow','cream','ice'],['axe','parch','oakL'],
['skull','crimson','ink'],['up','ember','ember'],['fire','crimson','gold'],['heart','leaf','leaf'],['burst','ember','gold'],
['eye','gold','violet'],['crack','oakL','parch'],['drop','crimson','crimson'],['sword','ice','violet'],['meteor','gold','ember'],
['moon','violet','violet'],['bomb','navy','ember'],['double','gold','ember'],['hammer','parch','oakL'],['fire','ember','crimson'],
['holy','gold','gold'],['claw','crimson','ember'],['double','violet','ice'],['wave','ice','ice'],['skull','gold','ink'],
['shield','ice','navy'],['fast','gold','gold'],['boot','oakL','oakD'],['hglass','ember','gold'],['clock','ice','navy'],
['hglass','ice','parch'],['bomb','crimson','gold'],['note','gold','gold'],['star','ice','ice'],['up','gold','gold'],
['fire','gold','ember'],['fast','ice','ice'],['note','leaf','leaf'],['clock','violet','ice'],['coin','gold','goldD'],
['burst','violet','gold'],['hglass','leaf','parch'],['target','leaf','cream'],['heart','ember','ember'],['double','ember','gold'],
['shield','parch','oak'],['armor','navy','ice'],['shield','leaf','moss'],['fang','crimson','cream'],['boot','ice','navy'],
['thorn','moss','leaf'],['heart','gold','gold'],['ring','gold','leaf'],['heart','crimson','crimson'],['back','ice','ice'],
['potion','ice','parch'],['armor','oak','parch'],['shield','gold','goldD'],['holy','leaf','leaf'],['shield','crimson','ember'],
['coin','gold','gold'],['bag','oakL','oakL'],['armor','goldD','gold'],['chest','goldD','oakL'],['dice','cream','crimson'],
['eye','ice','ice'],['up','leaf','leaf'],['staff','violet','oakL'],['dice','cream','violet'],['book','oak','parch'],
['bag','gold','goldD'],['coin','ember','gold'],['book','violet','gold'],['chest','violet','gold'],['crown','violet','gold']
];
const RCOL={C:[PC.parch,PC.oakD],R:[PC.ice,PC.navy],E:[PC.violet,'#3a2454'],L:[PC.gold,'#4a3410']};
/* draws a perk badge filling a square canvas context area */
function drawPerkBadge(c,id,S0){
  const p=PERKS[id-1],m=PI[id-1]||['star','gold','gold'],rc=RCOL[p.g]||RCOL.C;
  const u=Math.max(1,Math.floor(S0/14));         // one "pixel" unit
  c.imageSmoothingEnabled=false;
  c.fillStyle=PC.ink;c.fillRect(u,0,S0-2*u,S0);c.fillRect(0,u,S0,S0-2*u);
  c.fillStyle=rc[0];c.fillRect(2*u,u,S0-4*u,S0-2*u);c.fillRect(u,2*u,S0-2*u,S0-4*u);
  c.fillStyle=rc[1];c.fillRect(2*u,2*u,S0-4*u,S0-4*u);
  c.fillStyle='rgba(242,227,192,.18)';c.fillRect(2*u,2*u,S0-4*u,u);
  const g=PG[m[0]],s=Math.max(1,Math.floor((S0-6*u)/10)),off=Math.floor((S0-8*s)/2);
  spr(c,g,off,off,s,false,null,false,{a:PC[m[1]]||m[1],b:PC[m[2]]||m[2],w:PC.cream});
}
const PIMG={};
function perkImg(id){
  if(PIMG[id])return PIMG[id];
  const cv=document.createElement('canvas');cv.width=cv.height=56;
  drawPerkBadge(cv.getContext('2d'),id,56);
  return PIMG[id]=cv.toDataURL();
}
const perkTag=(id,cls)=>'<button type="button" class="pk'+(cls?' '+cls:'')+'" data-perk="'+id+'" aria-label="'+PERKS[id-1].name+'"><img src="'+perkImg(id)+'" alt=""></button>';
function pixIcon(key,size,pal){const cv=document.createElement('canvas');cv.width=cv.height=size;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;const s=Math.floor(size/10);spr(c,PG[key],s,s,s,false,null,false,pal);return cv.toDataURL();}

/* ---------- tooltip: hover (mouse) or tap (touch) on [data-perk] ---------- */
const ptip=document.createElement('div');ptip.id='ptip';ptip.setAttribute('role','tooltip');document.getElementById('app').appendChild(ptip);
let ptipT=0,ptipFor=null;
function showPTip(el){
  const id=+el.dataset.perk,p=PERKS[id-1];if(!p)return;
  ptipFor=el;
  ptip.innerHTML='<img src="'+perkImg(id)+'" alt=""><div><b class="r'+p.g+'">'+p.name+'</b><small>'+GNAME[p.g]+' 퍽 · No.'+String(id).padStart(3,'0')+'</small><p>'+p.d+'</p></div>';
  ptip.classList.add('on');
  const a=document.getElementById('app').getBoundingClientRect(),r=el.getBoundingClientRect();
  const w=ptip.offsetWidth,h=ptip.offsetHeight;
  let x=r.left-a.left+r.width/2-w/2;x=Math.max(6,Math.min(a.width-w-6,x));
  let y=r.bottom-a.top+8;if(y+h>a.height-6)y=r.top-a.top-h-8;
  ptip.style.left=x+'px';ptip.style.top=y+'px';
}
function hidePTip(){ptip.classList.remove('on');ptipFor=null;clearTimeout(ptipT);}
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const el=e.target.closest('[data-perk]');if(el)showPTip(el);});
document.addEventListener('pointerout',e=>{if(e.pointerType!=='mouse')return;const el=e.target.closest('[data-perk]');if(el&&!el.contains(e.relatedTarget))hidePTip();});
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-perk]');
  if(el&&e.pointerType!=='mouse'){if(ptipFor===el){hidePTip();return;}showPTip(el);clearTimeout(ptipT);ptipT=setTimeout(hidePTip,3500);return;}
  if(!el&&ptipFor)hidePTip();
},true);
document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[data-perk]');if(el)showPTip(el);});
document.addEventListener('focusout',e=>{if(e.target.closest&&e.target.closest('[data-perk]'))hidePTip();});

/* HUD pixel icons */
document.querySelector('#hBoss img').src=pixIcon('demon',30,{a:PC.crimson,b:PC.ink,w:PC.gold});
document.querySelector('#hGold img').src=pixIcon('coin',30,{a:PC.goldD,b:PC.gold,w:PC.cream});
