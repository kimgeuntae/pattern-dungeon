// Before a run exists, the village is a story scene. No clock, RNG or save writes.
let opening=null;
// The first adventure always belongs to the swordsman.
function beginStory(cls='sword'){
  closeModal();
  const hero=new Image();hero.src=villageHeroSrc(cls);
  loadResidents();
  const places={};
  for(const key of ['inn','board','well','portal']){
    const img=new Image();img.src='assets/village/'+key+'.webp?v=6.38';places[key]=img;
  }
  const scenes=[
    ['inn',3,'여관 주인 미라','일곱 그릇을 차렸는데 왜 한 자리가 비었지? 매일 저 창가에 앉던 사람인데… 이름이 생각나지 않아.'],
    ['board',4,'리아','어젯밤 광장 등불 하나가 꺼졌어. 그 순간 내 수첩에서 광부 한 명의 이름이 사라졌어.'],
    ['well',4,'리아','우물에서 솟은 바람이 수첩을 폐광으로 날려 버렸어. 그 자리에 이 금화가 떨어졌지.'],
    ['well',5,'무명','그건 내 형의 금화야. 나도 형의 이름이 기억나지 않아. 뒷면에 새겨진 점들이 보여?'],
    ['portal',5,heroName(cls),'이 검에 새겨진 표식이야. 내가 앞장설게.'],
    ['portal',5,'무명','금화의 점을 한 획으로 이으면 문이 열릴 거야. 폐광 10층에서 리아의 수첩을 찾아 줘.']
  ];
  opening={cls,hero,places,scenes,i:0};
  showScreen('prologue');
}
function finishStory(){
  if(!opening||curScr!=='prologue')return;
  opening=null;
  sto(STORY_KEY,1);
  // Start at the notice board and walk to the dungeon from there.
  village.x=null;
  village.index=villageStops.indexOf(villageStop('board'));
  enterVillage();
}
function storyStep(dir){
  if(!opening||curScr!=='prologue')return;
  ensureAudio();sfx.click();
  if(opening.i+dir>=opening.scenes.length)return finishStory();
  opening.i=Math.max(0,opening.i+dir);
}
function drawStory(c,A){
  const o=opening,[place,npc,speaker,line]=o.scenes[o.i];
  const w=A.w,h=UI.H,short=h<510,sz=short?14:w<350?15:17;
  const lines=wrapRuns(c,[{t:line,s:sz,w:600,col:'#fff4de'}],w-54,1.5);
  const panel=h-Math.max(short?143:204,linesH(lines)+(short?100:128));
  const ground=panel-(short?18:39),mid=w/2;
  c.save();c.translate(A.x,0);c.imageSmoothingEnabled=false;
  const scroll=100+['inn','board','well','portal'].indexOf(place)*270;
  villageBackdrop(c,w,h,ground,scroll);
  const img=o.places[place];let stage=null;
  if(img.naturalWidth){
    const scale=Math.min(w*.88/img.naturalWidth,Math.max(36,ground-(short?86:112))/img.naturalHeight);
    const bw=Math.round(img.naturalWidth*scale),bh=Math.round(img.naturalHeight*scale);
    stage={img,x:Math.round(mid-bw/2),bw,bh};
  }
  const size=dotSize(Math.max(30,Math.min(w*.32,(ground-70)*.64))),base=ground+(short?8:23),row=speaker===heroName(o.cls)?0:2;
  beginStreet(w,h-ground);
  if(stage){castShadow(img,null,mid,0,stage.bw,stage.bh,w);contactShade(mid,0,stage.bw/2,8);}
  standShadow(residentArt[npc],row,UI.t,Math.round(w*.28),base-ground,size,w);
  standShadow(o.hero,0,UI.t+.4,w*.72,base-ground,size,w,-1);
  if(stage){drawHouse(c,place,img,litSprite(img,sunSide(mid,w)),stage.x,ground-stage.bh,stage.bw,stage.bh,1);drawGlow(c,img,stage.x,ground-stage.bh,stage.bw,stage.bh,1);}
  const toX=x=>mid+x-scroll;
  villageRoad(c,w,h,ground,1,toX);
  endStreet(c,w,ground,h,g=>roadShine(g,w,h-ground,1,toX));
  // Six lit lanterns and one empty hook mirror the missing name.
  const y=short?60:84;
  for(let i=0;i<7;i++){
    const x=Math.round(mid+(i-3)*w/8),b=y+8-Math.abs(i-3)*3;
    c.fillStyle='#261b36';c.fillRect(x-1,b-14,2,14);c.fillRect(x-7,b,14,14);
    c.fillStyle=i===6?'#4e445f':'#e58539';c.fillRect(x-5,b+2,10,10);
    c.fillStyle=i===6?'#262037':'#fff19b';c.fillRect(x-3,b+3,6,7);
  }
  // The resident gestures while speaking and only listens to the hero's line.
  drawResident(c,npc,row,UI.t,Math.round(w*.28),base,size,1,sunSide(w*.28,w));
  drawVillager(c,o.hero,0,UI.t+.4,w*.72,base,size,-1,sunSide(w*.72,w));
  if(o.i>=3&&ground>150){
    const cy=Math.round(ground*.56),x=Math.round(mid);
    c.save();c.translate(x,cy);
    for(const [r,col] of [[32,'#33182a'],[28,'#ffdc83'],[24,'#a15428'],[20,'#613023']]){
      c.fillStyle=col;
      for(let yy=-r;yy<r;yy+=4){
        const half=4*Math.round(Math.sqrt(r*r-(yy+2)**2)/4);
        c.fillRect(-half,yy,half*2,4);
      }
    }
    c.fillStyle='#ffd968';
    c.fillRect(-12,-14,14,4);c.fillRect(-2,-12,4,24);c.fillRect(0,10,12,4);
    for(let i=0;i<9;i++){
      c.fillStyle=[0,1,4,7,8].includes(i)?'#fff8bc':'#af7550';
      c.fillRect((i%3-1)*12-3,(Math.floor(i/3)-1)*12-3,6,6);
    }
    c.restore();
  }
  text(c,'꺼진 일곱 번째 등불',16,26,fnt(short?15:18,800),'#ffda86');
  if(!short)text(c,'별빛 마을  ·  '+({inn:'달빛 여관',board:'의뢰 게시판',well:'별빛 우물',portal:'폐광 입구'})[place],17,53,fnt(13,600),'#f1ddff');
  c.fillStyle='#14152d';c.fillRect(0,panel,w,h-panel);
  goldFrame(c,0,panel,w,h-panel);
  text(c,speaker,24,panel+(short?22:32),fnt(17,800),'#ffd586');
  text(c,(o.i+1)+' / '+o.scenes.length,w-24,panel+(short?22:32),fnt(13,600),'#aaaed0','right');
  drawLines(c,lines,26,panel+(short?34:54),w-54,'left');
  c.restore();
  button(c,A.x+w-101,6,92,40,'건너뛰기','ghost',finishStory,{key:'storySkip',size:13});
  button(c,A.x+18,h-60,76,44,'이전','ghost',()=>storyStep(-1),{key:'storyPrev',disabled:!o.i});
  const last=o.i===o.scenes.length-1;
  button(c,A.x+104,h-60,w-122,44,last?'폐광으로 걸어가기':'다음  ▶','go',()=>storyStep(1),{key:'storyNext'});
}
