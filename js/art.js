// Keep the original canvas sprites as a fallback while the atlases load.
const art={};
for(const key of ['heroes','party','villagers','ruins','lords','champions','beasts','depths']){
  const img=new Image();
  img.src='assets/'+key+'.webp';
  art[key]=img;
  img.onload=()=>{
    if(key==='heroes'&&curScr==='sel')buildCards();
  };
}
function atlas(c,key,index,x,y,size){
  const img=art[key];
  if(!img.naturalWidth||index<0)return false;
  const side=img.naturalWidth/3;
  c.drawImage(img,index%3*side,Math.floor(index/3)*side,side,side,Math.round(x),Math.round(y),size,size);
  return true;
}
function arenaArt(c){
  const img=art.ruins;
  if(!img.naturalWidth)return false;
  const zone=Math.floor((S.stage-1)%50/10),tile=[0,1,2,3,3][zone];
  c.fillStyle=PC.ink;c.fillRect(-12,-12,BW+24,BH+24);
  c.drawImage(img,(tile%2)*576+2,Math.floor(tile/2)*324+2,572,320,0,0,BW,150);
  c.fillStyle='rgba(14,11,22,.25)';c.fillRect(0,0,BW,150);
  return true;
}
function enemyArt(c,tm){
  const i=M.boss?(M.k-1)%10:M.sid==='slime'?10:M.sid==='goblin'?11:-1;
  if(i<0)return false;
  const size=M.boss?84:M.sid==='slime'?39:53;
  const bob=set.lowStim?0:Math.round(Math.sin(tm/380));
  const x=MX+M.dx+M.kx-size/2;
  c.save();
  if(M.flash>0&&!set.lowStim)c.filter='brightness(2)';
  const drawn=atlas(c,i<6?'champions':'lords',i%6,x,GROUND-size+4+bob,size);
  c.restore();
  return drawn;
}

/* pixel-v2 sheets for the normal monsters the atlases do not cover.
   Each sheet: 4 frames of 50x50 in a row (idle0, idle1, attack, hit), facing left. */
const PIXMON=['skel','spider','mimic','ghost','dmage','vamp','golem','mino','assn','lich','reaper'];
const pix={};
const PIXF=50;
PIXMON.forEach(id=>{
  const img=new Image();
  img.onload=()=>{
    const p={img,x0:0,y0:0,x1:PIXF,y1:PIXF,elite:null};
    try{
      // tight bounds over all frames -> hit box / label height match the drawn sprite
      const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
      const g=cv.getContext('2d');g.drawImage(img,0,0);
      const d=g.getImageData(0,0,img.width,img.height).data;
      let x0=PIXF,y0=PIXF,x1=0,y1=0;
      for(let y=0;y<PIXF;y++)for(let x=0;x<img.width;x++)if(d[(y*img.width+x)*4+3]>0){const fx=x%PIXF;if(fx<x0)x0=fx;if(fx>x1)x1=fx;if(y<y0)y0=y;if(y>y1)y1=y;}
      Object.assign(p,{x0,y0,x1:x1+1,y1:y1+1});
      // ember silhouette for elite outline
      const e=document.createElement('canvas');e.width=img.width;e.height=img.height;
      const eg=e.getContext('2d');eg.drawImage(img,0,0);eg.globalCompositeOperation='source-in';eg.fillStyle=PC.ember;eg.fillRect(0,0,e.width,e.height);
      p.elite=e;
    }catch(err){/* file:// or tainted canvas: keep full-frame bounds, no elite outline */}
    pix[id]=p;
  };
  img.src='assets/pixel-v2/mon_'+id+'.png?v=3.6';
});
/* size of the pixel sprite for battle layout (null -> use the old SPR size) */
function pixDims(sid){const p=pix[sid];return p?{w:p.x1-p.x0,h:p.y1-p.y0}:null;}
function pixEnemy(c,tm){
  const p=pix[M.sid];
  if(!p||M.boss)return false;
  const fr=M.flash>0?3:M.dx?2:(set.lowStim?0:Math.floor(tm/520)%2);
  const x=Math.round(MX+M.dx+M.kx-(p.x0+p.x1)/2),y=GROUND+1-p.y1;
  c.imageSmoothingEnabled=false;
  if(M.elite&&p.elite)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])c.drawImage(p.elite,fr*PIXF,0,PIXF,PIXF,x+a,y+b,PIXF,PIXF);
  c.drawImage(p.img,fr*PIXF,0,PIXF,PIXF,x,y,PIXF,PIXF);
  return true;
}
let heroSkin=0;
const SKIN_FILTERS=['none','hue-rotate(170deg)','hue-rotate(320deg) saturate(1.6)','hue-rotate(240deg) brightness(1.25)'];
/* v5.1 battle fighters: same modern proportions as the village walkers (48x64 cells: idle, breath, attack) */
const fighters=new Image();fighters.src='assets/fighters.png?v=5.1';
function heroAtlas(c,i,x,y,size){
  c.save();
  if(heroSkin)c.filter=SKIN_FILTERS[heroSkin];
  let ok=false;
  if(fighters.naturalWidth&&i>=0){
    const fr=F.hx>2?2:Math.floor(performance.now()/520)%2;
    c.imageSmoothingEnabled=false;
    c.drawImage(fighters,48*fr,64*i,48,64,Math.round(x+size/2-24),GROUND+2-62,48,64);ok=true;
  }else ok=atlas(c,'party',i,x,y,size);
  c.restore();return ok;
}
