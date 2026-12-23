// Rows in tools/hero_motion.py. Keep only the current class decoded.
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
  img.src='assets/motion/'+m.cls+'.webp?v=6.5';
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
  c.drawImage(heroMotion.img,pose.frame*320,pose.row*320,320,320,Math.round(x)-27,GROUND-70+Math.round(y),91,91);
  c.restore();
}
