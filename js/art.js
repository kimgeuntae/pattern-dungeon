// Keep the original canvas sprites as a fallback while the atlases load.
const art={};
for(const key of ['heroes','party','villagers','ruins','lords','champions']){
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
