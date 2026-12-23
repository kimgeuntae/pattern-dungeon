// World positions are independent of the viewport and of the active run.
const villageStops=[
  ['gate','마을 성문',290,'세계 지도',()=>worldMap()],
  ['inn','달빛 여관',270,'모험 기록',()=>codex()],
  ['shop','잡화점',260,'칭호와 외형',()=>ACT.bookSkins()],
  ['forge','대장간',282,'진화 조합',()=>ACT.bookRecipes()],
  ['board','의뢰 게시판',108,'오늘의 임무',()=>missionsModal()],
  ['guild','모험가 길드',288,'데일리 도전',()=>dailyMenu()],
  ['well','별빛 우물',102,'별 보상',()=>worldMap()],
  ['potions','물약 상점',200,'패턴 족보',()=>ACT.bookHands()],
  ['chapel','빛의 성당',244,'숙련도',()=>ACT.bookTrials()],
  ['portal','던전 포탈',184,'모험 출발',()=>clickReg('bStart')()]
].map(([id,name,w,label,action])=>({id,name,w,label,action}));
const village={index:4,x:0,face:1,hero:new Image()};
// Frames in flat/idle.png, left to right across each row.
const residents=[
  ['forge','대장장이 브란','그 망치 자국 보이지? 무기 두 개를 하나로 벼린 자리야. 어떤 조합이 있는지 볼래?'],
  ['chapel','장로 에단','모험을 거듭할수록 손에 익는 기술이 있지. 자네의 숙련도를 살펴볼까?'],
  ['gate','경비병 로엔','성문 밖은 벌써 어두워졌어. 떠나기 전에 지도를 챙겨.'],
  ['inn','여관 주인 미라','늘 앉던 창가 자리를 비워 뒀어. 지난 모험 이야기를 들려줄래?'],
  ['board','리아','방금 새 의뢰를 붙였어. 잊어버리기 전에 수첩에 적어 둘까?'],
  ['shop','상인 무','등불 아래서 보면 옷감의 빛깔이 더 선명하지. 어울리는 걸 골라 봐.']
];
const residentArt=new Image();
function talkToResident(stop,name,line){
  if(modalOn)return;
  village.index=villageStops.indexOf(stop);
  village.x=stop.x;
  village.face=-1;
  openModal('<h2>'+name+'</h2><p class="say">'+line+'</p>'+
    B('residentAction','',stop.label,'go')+B('close','','돌아가기'));
}
ACT.residentAction=()=>{closeModal();villageStops[village.index].action();};

function enterVillage(){
  if(!residentArt.src)residentArt.src='assets/villagers/flat/idle.png';
  let edge=0;
  for(const stop of villageStops){
    stop.x=edge+stop.w/2;
    edge+=stop.w+24;
    if(!stop.img){
      stop.img=new Image();
      stop.img.src='assets/village/'+stop.id+'.webp';
    }
  }
  village.hero.src='assets/motion/sword.webp?v=6.5';
  village.x=villageStops[village.index].x;
  showScreen('village');
}
function visitStop(i){
  if(i<0||i>=villageStops.length||modalOn)return;
  const stop=villageStops[i];
  if(village.x===stop.x&&village.index===i){ensureAudio();stop.action();return;}
  village.index=i;
}
window.addEventListener('keydown',e=>{
  if(curScr!=='village'||modalOn||e.altKey||e.metaKey||e.ctrlKey)return;
  const dir={ArrowLeft:-1,ArrowRight:1,a:-1,d:1}[e.key];
  if(dir)visitStop(village.index+dir);
  else if(e.key==='Escape')showTitle();
  else if(e.key==='Enter'&&!e.repeat)visitStop(village.index);
  else return;
  e.preventDefault();
});

function villageSky(c,w,h,ground,x){
  const sky=c.createLinearGradient(0,0,0,ground);
  sky.addColorStop(0,'#141937');sky.addColorStop(1,'#ffc287');
  sky.addColorStop(.44,'#584a91');sky.addColorStop(.75,'#e98585');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  const mod=(a,b)=>((a%b)+b)%b;
  for(let i=0;i<55;i++){
    c.fillStyle=i%3?'#ffe6c180':'#fff1bc';
    c.fillRect(Math.floor(mod(i*137-x*.032,w)),Math.floor((i*53%101)*ground/170),2,2);
  }
  const mx=Math.round(w*.77-x*.018),my=Math.round(ground*.27);
  c.fillStyle='#ffe5aa';
  for(let i=-22;i<=22;i+=2){
    const r=2*Math.round(Math.sqrt(484-i*i)/2);
    c.fillRect(mx-r,my+i,r*2,2);
  }
  for(let layer=1;layer<=3;layer++){
    c.fillStyle=['','#795180','#4d3968','#282340'][layer];
    for(let i=0;i<w;i+=4){
      const n=i+x*layer*.12;
      const y=ground-Math.round((.55-.1*layer)*ground+25*Math.sin(n*.014+layer)+10*Math.cos(n*.037));
      c.fillRect(i,y,4,ground-y);
      if(layer===3&&i%12===0){
        for(let k=0;k<7;k++)c.fillRect(i-k*2,y-36+k*6,k*4+2,9);
      }
    }
  }
}
function drawVillage(c,A,dt){
  const v=village,stops=villageStops,stop=stops[v.index],w=A.w,h=UI.H;
  const scale=Math.max(.2,Math.min(w/370,(h-144)/390,1.32)),ground=Math.round(h-116-44*scale);
  const dx=stop.x-v.x,step=dt*380;
  if(dx&&!modalOn){
    v.face=Math.sign(dx);
    v.x=Math.abs(dx)<=step||set.lowStim?stop.x:v.x+v.face*step;
  }
  const walking=v.x!==stop.x,mid=w/2;
  c.save();c.translate(A.x,0);
  villageSky(c,w,h,ground,v.x);
  c.fillStyle=grad(c,ground,h,'#805169','#100f25');c.fillRect(0,ground,w,h-ground);
  for(let row=0;row<8;row++){
    const y=ground+row*13;
    for(let i=-1;i<w/46+1;i++){
      const x=Math.round(i*46-(v.x*scale%46)+row%2*23);
      c.fillStyle=row%2?'#ffcb9624':'#30193844';c.fillRect(x,y,43,10);
      c.fillStyle='#ffcd9133';c.fillRect(x+3,y,24,2);
    }
  }
  const swipe=(e,x,y,p)=>{
    if(Math.abs(x-p.x0)>25&&!p.swiped){
      p.swiped=true;visitStop(v.index+(x<p.x0?1:-1));
    }
  };
  hit({x:A.x,y:56,w,h:h-150,key:'street',move:swipe});
  for(const s of stops){
    const width=s.w*scale,left=Math.round(mid+(s.x-v.x)*scale-width/2);
    if(left>w||left+width<0||!s.img.naturalWidth)continue;
    const height=Math.round(width*s.img.naturalHeight/s.img.naturalWidth);
    c.drawImage(s.img,left,ground-height,Math.round(width),height);
    hit({x:A.x+Math.max(0,left),y:ground-height,w:Math.min(w,left+width)-Math.max(0,left),h:height+25,key:'visit-'+s.id,move:swipe,click:()=>visitStop(stops.indexOf(s))});
  }
  if(residentArt.naturalWidth){
    c.save();
    c.imageSmoothingEnabled=false;
    residents.forEach(([id,name,line],i)=>{
      const home=stops.find(s=>s.id===id);
      const x=Math.round(mid+(home.x-v.x-82)*scale),size=Math.round(96*scale);
      if(x+size/2<0||x-size/2>w)return;
      const y=ground+12*scale;
      c.fillStyle='#180f2888';c.beginPath();c.ellipse(x,y,28*scale,5*scale,0,0,Math.PI*2);c.fill();
      c.drawImage(residentArt,i%3*64,Math.floor(i/3)*64,64,64,
        x-Math.round(size/2),Math.round(y-size*59/64),size,size);
      if(!walking&&home===stop){
        const top=Math.round(y-size-22);
        c.fillStyle='#17132be8';c.fillRect(x-42,top,84,22);
        text(c,name,x,top+11,fnt(12,700),'#ffe39b','center');
      }
      const left=Math.max(0,x-size/2),top=y-size-22;
      hit({x:A.x+left,y:top,w:Math.min(w,x+size/2)-left,h:size+26,
        key:'npc-'+id,move:swipe,click:()=>talkToResident(home,name,line)});
    });
    c.restore();
  }
  c.save();c.translate(mid,ground+36*scale);c.scale(scale*v.face,scale);
  c.fillStyle='#180f2877';c.beginPath();c.ellipse(0,0,33,6,0,0,Math.PI*2);c.fill();
  const frame=set.lowStim?0:Math.floor(UI.t*(walking?12:5))%6;
  c.imageSmoothingEnabled=false;
  if(v.hero.naturalWidth)c.drawImage(v.hero,frame*320,walking?320:0,320,320,-62,-94,124,124);
  c.restore();
  c.fillStyle=grad(c,h-110,h,'#10112700','#101127');c.fillRect(0,h-110,w,110);
  text(c,'별빛 마을',mid,33,fnt(19,800),'#ffdf9a','center');
  text(c,(v.index+1)+' / '+stops.length,w-18,33,fnt(13,700),'#eee2ff','right');
  stops.forEach((s,i)=>{
    c.fillStyle=i===v.index?'#ffdd80':'#ffffff55';
    c.fillRect(mid+(i-4.5)*14-4,56,8,4);
  });
  text(c,stop.name,mid,h-87,fnt(17,800),'#fff1cc','center');
  c.restore();
  button(c,A.x+12,10,68,44,'타이틀','ghost',showTitle,{key:'townExit',size:13});
  for(const d of [-1,1]){
    button(c,A.x+(d<0?16:w-72),h-65,56,50,d<0?'◀':'▶','ghost',()=>visitStop(v.index+d),
      {key:d<0?'townLeft':'townRight',disabled:!stops[v.index+d],r:16});
  }
  button(c,A.x+84,h-65,w-168,50,walking?'이동 중':stop.label,'go',()=>visitStop(v.index),
    {key:'townAction',disabled:walking,r:16});
}
