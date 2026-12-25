// The original canvas sprites are a fallback for atlases that fail, not for ones still loading.
const art={};
function loadArt(key,src='assets/'+key+'.webp?v='+(key==='frame'?'6.31':'6.2')){
  const img=art[key]=new Image();
  img.src=src;
  return img;
}
// Battle floors and hero select need these at once. The rest load on first use.
loadArt('ruins');loadArt('heroes');loadArt('board');loadArt('frame');loadArt('icons');
// The village floor is ready before the hero walks in. Until then, or if a file is missing, the old street shows.
for(const key of ['road_cobble','road_curb','decal_moss_stone','decal_gravel','decal_drain'])loadArt(key,'assets/village/'+key+'.png?v=6.33');
loadArt('road_blend','assets/village/road_blend.webp?v=6.34');
for(const key of ['curb','cobble'])loadArt('shine_'+key,'assets/village/light/road_'+key+'.webp?v=6.34');
// One-off drawings run now or once the atlas settles.
function withArt(key,fn){
  const img=art[key]||loadArt(key);
  if(img.complete)fn();else img.onload=img.onerror=fn;
}
function atlas(c,key,index,x,y,size){
  if(index<0)return false;
  const img=art[key]||loadArt(key);
  if(!img.complete)return true;
  if(!img.naturalWidth)return false;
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

// Portrait order in beasts.webp and depths.webp.
const PIXMON=['skel','spider','mimic','ghost','dmage','vamp','golem','mino','assn','lich','reaper'];
function pixDims(id){return PIXMON.includes(id)?{w:48,h:49}:null;}
let heroSkin=0;
const SKIN_FILTERS=['none','hue-rotate(170deg)','hue-rotate(320deg) saturate(1.6)','hue-rotate(240deg) brightness(1.25)'];
function heroAtlas(c,i,x,y,size){
  c.save();
  if(heroSkin)c.filter=SKIN_FILTERS[heroSkin];
  const ok=atlas(c,'party',i,x,y,size);
  c.restore();return ok;
}
