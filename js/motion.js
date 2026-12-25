// Rows in tools/hero_motion.py. Keep only the current class decoded.
// Cells are stored at the size they are drawn, so battles never scale them.
const HERO_CELL=91;
const heroMotion={cls:null,img:null,action:'idle',start:0};
const motionRows={idle:0,walk:1,attack:2,hurt:3,death:4};
function playMotion(action){
  const m=heroMotion;
  m.action=action;
  m.start=performance.now();
  if(m.cls===S.cls)return;
  m.cls=S.cls;
  const img=m.img=new Image();
  img.onload=()=>{
    if(m.img===img&&m.action==='walk')m.start=performance.now();
  };
  img.src='assets/motion/'+m.cls+'.webp?v=6.35';
}
// True while the sheet is on its way. Draw nothing then, so older art never flashes first.
function motionPending(){
  return !heroImg&&heroMotion.cls===S.cls&&!heroMotion.img.complete;
}
function motionPose(tm){
  const {img,cls,action,start}=heroMotion;
  if(heroImg||cls!==S.cls||!img?.naturalWidth)return null;
  const age=Math.max(0,tm-start);
  if(set.lowStim)return {row:action==='death'?4:0,frame:action==='death'?5:0,dx:0};
  let frame,dx=0;
  switch(action){
    case 'walk':
      frame=Math.floor(age/86);
      dx=Math.round(-20*Math.max(0,1-age/516));
      break;
    case 'attack': {
      const release={mage:220,alchemist:220,rogue:70,sword:90,monk:90,bard:60}[cls];
      frame=age<release?Math.floor(age*2/release):2+Math.floor((age-release)/65);
      break;
    }
    case 'hurt': frame=Math.floor(age/55);break;
    case 'death': frame=Math.min(5,Math.floor(age/78));break;
  }
  if(frame===undefined||frame>=6)return {row:0,frame:Math.floor(tm/165)%6,dx:0};
  return {row:motionRows[action],frame,dx};
}
function paintMotion(c,pose,x,y=0){
  c.save();
  c.imageSmoothingEnabled=false;
  if(heroSkin)c.filter=SKIN_FILTERS[heroSkin];
  c.drawImage(heroMotion.img,pose.frame*HERO_CELL,pose.row*HERO_CELL,HERO_CELL,HERO_CELL,Math.round(x)-27,GROUND-70+Math.round(y),HERO_CELL,HERO_CELL);
  c.restore();
}

// Keep image handles and animation clocks out of the saved monster.
let foeMotion=null;
function prepareFoe(){
  const id=M.boss?'b'+String(((M.k-1)%10+1)*5).padStart(2,'0'):M.sid;
  const img=new Image();
  const state=foeMotion={owner:M,img,id,action:'walk',start:performance.now()};
  img.onload=()=>{if(state.action==='walk')state.start=performance.now();};
  img.src='assets/foes/'+id+'.webp?v=6.6';
}
function foeAction(action){
  if(foeMotion?.owner!==M)return;
  foeMotion.action=action;
  foeMotion.start=performance.now();
}
function foePose(tm){
  const {action,start}=foeMotion;
  const elapsed=Math.max(0,tm-start);
  if(set.lowStim)return {row:0,frame:0,dx:0};
  const span={walk:510,attack:480,hurt:270,death:500}[action];
  if(elapsed>=span&&action!=='death')return {row:0,frame:Math.floor(tm/155)%6,dx:0};
  return {row:motionRows[action],frame:Math.min(5,Math.floor(elapsed*6/span)),
    dx:action==='walk'?Math.round((M.boss?5:20)*(1-elapsed/span)):0};
}
function paintFoe(c,tm){
  if(foeMotion?.owner!==M)return false;
  if(!foeMotion.img.complete)return true;
  if(!foeMotion.img.naturalWidth)return false;
  const {img}=foeMotion,n=img.naturalWidth/6;
  const {row,frame,dx}=foePose(tm);
  const size=M.boss?86:M.sid==='slime'?44:56;
  const w=size*2;
  const x=Math.round(MX+M.dx+(M.boss?Math.min(4,M.kx):M.kx)+dx-w/2);
  const y=GROUND+4-size*1.5;
  c.save();c.imageSmoothingEnabled=false;
  if(M.elite){
    c.filter='brightness(0) invert(75%) sepia(1) saturate(5)';
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])c.drawImage(img,frame*n,row*n,n,n,x+a,y+b,w,w);
    c.filter='none';
  }
  if(M.flash>0&&!set.lowStim)c.filter='brightness(1.6)';
  c.drawImage(img,frame*n,row*n,n,n,x,y,w,w);
  c.restore();return true;
}
