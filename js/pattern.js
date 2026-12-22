/* ---------- Pattern engine ---------- */
const RC=i=>[Math.floor(i/3),i%3];
const KN=new Set(['1-8','2-7','2-9','1-6','3-4','3-8','4-9','6-7']);
function isKnight(a,b){const x=Math.min(a,b)+1,y=Math.max(a,b)+1;return KN.has(x+'-'+y);}
function isAdj(a,b){const u=RC(a),v=RC(b);return Math.max(Math.abs(u[0]-v[0]),Math.abs(u[1]-v[1]))===1;}
function segX(a,b,c,d){
  const o=(p,q,r)=>Math.sign((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]));
  return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;
}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rand(i+1),t=a[i];a[i]=a[j];a[j]=t;}return a;};
const pt=i=>[i%3,Math.floor(i/3)];
const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const keyOf=p=>p.join('');
function midOf(a,b){const u=RC(a),v=RC(b);if((u[0]+v[0])%2||(u[1]+v[1])%2)return -1;const m=(u[0]+v[0])/2*3+(u[1]+v[1])/2;return m===a||m===b?-1:m;}
function norm(raw){const out=[];for(const i of raw){if(out.includes(i))continue;if(out.length){const m=midOf(out[out.length-1],i);if(m>=0&&!out.includes(m))out.push(m);}out.push(i);}return out;}
const DIFF=['EASY','NORMAL','HARD','CRITICAL','EXPERT','NIGHTMARE','ABYSS'];
const DCOL=[PC.leaf,PC.ice,PC.gold,PC.ember,PC.crimson,PC.violet,PC.cream];
/* v5.1 gentler curve: each tier arrives later and patterns grow slowly */
const LMIN=[1,4,8,13,20,30,40],LEN=[[3,4],[4,4],[4,5],[5,6],[5,7],[6,8],[7,9]];
const SPZ=[0,1,2,4,6,7,8],SPH=[1,4,7,3,5];
function pstat(p){
  let kn=0,cr=0,dg=0;
  for(let i=1;i<p.length;i++){if(isKnight(p[i-1],p[i]))kn++;const u=pt(p[i-1]),v=pt(p[i]);if(Math.abs(u[0]-v[0])===1&&Math.abs(u[1]-v[1])===1)dg++;}
  for(let i=0;i<p.length-1;i++)for(let j=i+2;j<p.length-1;j++)if(segX(pt(p[i]),pt(p[i+1]),pt(p[j]),pt(p[j+1])))cr++;
  return{kn,cr,dg};
}
function okLv(p,lv){const s=pstat(p);if(lv===1&&s.dg<1)return false;if(lv===2&&s.kn<1)return false;if(lv===3&&s.cr<1)return false;if(lv>=4&&s.cr<2)return false;return true;}
function clash(p){return false;}
function genPath(lv,forbid){
  for(let t=0;t<100;t++){
    const L=LEN[lv],len=L[0]+rand(L[1]-L[0]+1);
    if(len>9-forbid.length)continue;
    let nodes=0;
    const dfs=p=>{
      if(p.length===len)return okLv(p,lv)&&!clash(p)?p:null;
      if(++nodes>1200)return null;
      const last=p[p.length-1],opts=[];
      for(let j=0;j<9;j++)if(!p.includes(j)&&!forbid.includes(j)&&(isAdj(last,j)||(lv>=2&&isKnight(last,j))))opts.push(j);
      shuffle(opts);
      for(const j of opts){const r=dfs(p.concat(j));if(r)return r;}
      return null;
    };
    const st=shuffle([0,1,2,3,4,5,6,7,8].filter(i=>!forbid.includes(i)));
    for(const s0 of st){const r=dfs([s0]);if(r)return r;if(nodes>1200)break;}
  }
  return null;
}
const rot=i=>{const r=Math.floor(i/3),c=i%3;return c*3+(2-r);};
const rotInv=i=>{const r=Math.floor(i/3),c=i%3;return(2-c)*3+r;};
const mir=i=>{const r=Math.floor(i/3),c=i%3;return r*3+(2-c);};
function inv(E,fx){let s=E.slice();if(fx.includes('REVERSE'))s.reverse();if(fx.includes('MIRROR'))s=s.map(mir);if(fx.includes('ROTATION'))s=s.map(rotInv);return s;}
function fwd(sh,fx){let s=sh.slice();if(fx.includes('ROTATION'))s=s.map(rot);if(fx.includes('MIRROR'))s=s.map(mir);if(fx.includes('REVERSE'))s.reverse();return s;}
const FXMIN={REVERSE:8,FROZEN:10,CURSE:12,MEMORY:14,MIRROR:16,DARKNESS:24,ROTATION:26,DOUBLE:30,DECOY:36,RHYTHM:38};
const FXKEYS=Object.keys(FXMIN);
const FXTXT={REVERSE:'REVERSE: 끝에서 시작으로',FROZEN:'FROZEN: 얼음점 사용 불가',CURSE:'CURSE: 보라 점 금지',MEMORY:'MEMORY: 기억하라',MIRROR:'MIRROR: 좌우 반전 입력',DARKNESS:'DARKNESS: 선 숨김',ROTATION:'ROTATION: 90도 시계 회전',DOUBLE:'DOUBLE: 경로 2개',DECOY:'DECOY: 점선은 가짜(X)',RHYTHM:'RHYTHM: 박자에 맞춰'};
const BADFX=[['MEMORY','DARKNESS'],['REVERSE','ROTATION'],['MEMORY','DOUBLE'],['DARKNESS','DOUBLE'],['MIRROR','ROTATION'],['DECOY','DARKNESS'],['DECOY','MEMORY']];
const okWith=(l,k)=>!BADFX.some(b=>(b[0]===k&&l.includes(b[1]))||(b[1]===k&&l.includes(b[0])));
/* ---------- Monsters & bosses (v3.2 table) ---------- */
const MONS=[
 {id:'slime',name:'SLIME',kr:'슬라임',hp:100,atk:7,turn:4,min:1,spr:'slime',gim:'SLOW'},
 {id:'goblin',name:'GOBLIN',kr:'고블린',hp:120,atk:9,turn:4,min:2,spr:'goblin',gim:'AMBUSH'},
 {id:'skel',name:'SKELETON KNIGHT',kr:'해골 기사',hp:140,atk:12,turn:4,min:3,spr:'skel',gim:'SHIELD'},
 {id:'spider',name:'POISON SPIDER',kr:'독거미',hp:155,atk:11,turn:4,min:7,spr:'spider',gim:'POISON',always:['FROZEN']},
 {id:'mimic',name:'MIMIC',kr:'미믹',hp:165,atk:12,turn:4,min:8,spr:'mimic',gim:'STEAL'},
 {id:'ghost',name:'GHOST',kr:'유령',hp:160,atk:12,turn:4,min:10,spr:'ghost',always:['MEMORY']},
 {id:'dmage',name:'DARK MAGE',kr:'흑마법사',hp:175,atk:14,turn:4,min:11,spr:'dmage',always:['CURSE']},
 {id:'vamp',name:'VAMPIRE',kr:'흡혈귀',hp:185,atk:14,turn:4,min:12,spr:'vamp',gim:'LEECH'},
 {id:'golem',name:'GOLEM',kr:'골렘',hp:225,atk:16,turn:5,min:13,spr:'golem',gim:'ARMOR'},
 {id:'mino',name:'MINOTAUR',kr:'미노타우로스',hp:205,atk:17,turn:4,min:16,spr:'mino',gim:'RAGE'},
 {id:'assn',name:'ASSASSIN',kr:'암살자',hp:170,atk:17,turn:3,min:17,spr:'assn',gim:'REVRND'},
 {id:'lich',name:'LICH',kr:'리치',hp:235,atk:18,turn:4,min:21,spr:'lich',gim:'SEAL'},
 {id:'reaper',name:'REAPER',kr:'사신',hp:250,atk:20,turn:4,min:26,spr:'reaper',gim:'EXEC'}
];
const BOSS=[
 {name:'SKELETON LORD',kr:'해골 군주',spr:'skel',pal:{h:PC.gold,x:PC.crimson},needCross:true},
 {name:'GIANT SPIDER',kr:'거대 독거미',spr:'spider',always:['FROZEN'],gim:'POISON'},
 {name:'ABYSS MAGE',kr:'심연의 마법사',spr:'dmage',pool:['MEMORY','REVERSE'],pal:{p:PC.navy}},
 {name:'MINOTAUR',kr:'미노타우로스',spr:'mino',gim:'RAGE'},
 {name:'ANCIENT DRAGON',kr:'고대 드래곤',spr:'dragon',always:['CURSE'],pool:['DOUBLE']},
 {name:'LICH KING',kr:'리치 킹',spr:'lich',always:['MEMORY'],gim:'KINGHEAL'},
 {name:'DEATH REAPER',kr:'죽음의 사신',spr:'reaper',gim:'EXEC'},
 {name:'ABYSS KNIGHT',kr:'심연의 기사',spr:'skel',pal:{h:PC.violet,x:PC.navyD,e:PC.ice},short:true,needCross:true},
 {name:'CHAOS EYE',kr:'혼돈의 눈',spr:'eye',pool:['MIRROR','ROTATION','DECOY']},
 {name:'DUNGEON LORD',kr:'던전의 지배자',spr:'golem',pal:{x:PC.crimson,r:PC.gold},combo:true}
];
