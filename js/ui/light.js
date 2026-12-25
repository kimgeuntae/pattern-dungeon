// Sunset light for the village. tools/village_light.cjs bakes, for every sprite, eight masks that follow
// from its relief and material; here they are mixed by where the sun stands on screen. No pixels are read
// back, so this also works from file:// where canvases are tainted.
const LIGHT_V='?v=6.34',LP={right:0,left:1,darkRight:2,darkLeft:3,sky:4,ao:5,gloss:6,glow:7},LIGHT_PANELS=8;
const SUN={x:0,y:0},SHADOW_LEN=.24,lights=new WeakMap();
function lightOf(img){
  let l=lights.get(img);
  const m=/assets\/(village|villagers)\/(?:heroes\/|motion\/)?(\w+)\.(?:webp|png)/.exec(img.src);
  if(!m)return null;
  if(!l||l.src!==img.src){
    l={src:img.src,person:m[1]==='villagers',map:new Image(),lit:new Map(),shape:null,ready:false};
    l.map.src='assets/'+m[1]+'/light/'+m[2]+'.webp'+LIGHT_V;
    // Decoded ahead of time, so the first lit frame does not stutter.
    const now=l;now.map.decode().then(()=>{now.ready=true;}).catch(()=>{});
    lights.set(img,l);
  }
  return l;
}
function lightCanvas(w,h){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d');c.imageSmoothingEnabled=false;return [cv,c];
}
// Building maps lie side by side at half size; people's maps are stacked at full size.
function lightPanel(c,img,l,p,sx,sy,sw,sh,dx,dy,dw,dh){
  const m=l.map,k=l.person?1:.5,ox=l.person?0:p*m.naturalWidth/LIGHT_PANELS,oy=l.person?p*m.naturalHeight/LIGHT_PANELS:0;
  c.drawImage(m,ox+sx*k,oy+sy*k,sw*k,sh*k,dx,dy,dw,dh);
}
// side: -1 sun far to the left, 0 straight behind the viewer, 1 far to the right.
function litSprite(img,side){
  const l=lightOf(img);
  if(!l||!l.ready)return img;
  const s=Math.round(Math.max(-1,Math.min(1,side))*5)/5+0,old=l.lit.get(s);
  if(old)return old;
  const w=img.naturalWidth,h=img.naturalHeight,[cv,c]=lightCanvas(w,h),a=Math.abs(s);
  const add=(p,mode,alpha)=>{c.globalCompositeOperation=mode;c.globalAlpha=alpha;lightPanel(c,img,l,p,0,0,w,h,0,0,w,h);};
  c.drawImage(img,0,0);
  c.globalCompositeOperation='source-atop';c.globalAlpha=.1;c.fillStyle='#ff8a52';c.fillRect(0,0,w,h);
  // The whole house turns away from the sun, darkest at the far wall.
  if(!l.person&&a){
    const g=c.createLinearGradient(s>0?w:0,0,s>0?0:w,h*.35);
    g.addColorStop(.15,'rgba(52,30,98,0)');g.addColorStop(1,'rgba(52,30,98,'+.5*a+')');
    c.globalAlpha=1;c.fillStyle=g;c.fillRect(0,0,w,h);
  }
  add(LP.ao,'multiply',l.person?.45:.75);
  add(s>=0?LP.darkLeft:LP.darkRight,'multiply',.25+.55*a);
  add(LP.sky,'screen',.24);
  add(s>=0?LP.right:LP.left,'lighter',.15+.5*a);
  add(s>=0?LP.left:LP.right,'lighter',.2*(1-a));
  add(LP.gloss,'lighter',(l.person?.25:.32)*(1-.5*a));
  if(l.lit.size>2)l.lit.delete(l.lit.keys().next().value);
  l.lit.set(s,cv);
  return cv;
}
// One flat colour in the shape of the sprite, for its shadow.
function shadowShape(img){
  const l=lightOf(img);
  if(!l)return null;
  if(!l.shape){
    const [cv,c]=lightCanvas(img.naturalWidth,img.naturalHeight);
    c.drawImage(img,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height);
    l.shape=cv;
  }
  return l.shape;
}
const sunSide=(x,w)=>Math.max(-1,Math.min(1,(SUN.x-x)/(w*.6)));
// Shadows and glints share one low-resolution layer, so overlapping shadows never add up.
const street={px:2,shade:null,glint:null,w:0,h:0};
function beginStreet(w,h){
  const W=Math.ceil(w/street.px),H=Math.ceil(h/street.px);
  if(!street.shade||street.w!==W||street.h!==H){street.shade=lightCanvas(W,H);street.glint=lightCanvas(W,H);street.w=W;street.h=H;}
  for(const [,c] of [street.shade,street.glint]){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);}
}
// The silhouette falls towards the viewer and leans away from the sun. (x, y) is the middle of its foot.
function castShadow(img,frame,x,y,dw,dh,w,face=1){
  const shape=img.naturalWidth&&shadowShape(img);
  if(!shape)return;
  const [sx,sy,sw,sh]=frame||[0,0,img.naturalWidth,img.naturalHeight],k=1/street.px,c=street.shade[1];
  c.setTransform(k*face,0,sunSide(x,w)*.55*k,-SHADOW_LEN*k,x*k,y*k);
  c.drawImage(shape,sx,sy,sw,sh,-dw/2,-dh,dw,dh);
  c.setTransform(1,0,0,1,0,0);
}
// Occlusion where something touches the ground: a dark core that thins out in steps.
function contactShade(x,y,rx,ry){
  const c=street.shade[1],k=1/street.px;
  c.fillStyle='#000';
  for(let j=-ry;j<=ry;j+=street.px){const half=rx*Math.sqrt(Math.max(0,1-(j/ry)**2));c.fillRect(Math.round((x-half)*k),Math.round((y+j)*k),Math.round(half*2*k),1);}
}
// Lay the finished shadows on the street and let the wet-looking stones shine below the sun.
function endStreet(c,w,ground,h,drawGloss){
  const [sh]=street.shade,[gl,g]=street.glint,px=street.px;
  g.save();g.scale(1/px,1/px);drawGloss(g);g.restore();
  g.globalCompositeOperation='destination-in';
  const r=w*.62/px,cx=SUN.x/px,f=g.createRadialGradient(cx,0,0,cx,0,r);
  f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(.4,'rgba(0,0,0,.6)');f.addColorStop(1,'rgba(0,0,0,.08)');
  g.fillStyle=f;g.fillRect(0,0,gl.width,gl.height);
  g.globalCompositeOperation='destination-out';g.globalAlpha=.85;g.drawImage(sh,0,0);g.globalAlpha=1;
  c.save();c.imageSmoothingEnabled=false;
  // The whole street takes on the evening light before the shade falls on it.
  c.globalCompositeOperation='multiply';c.fillStyle='#ffc9b4';c.fillRect(0,ground,w,h-ground);
  // Tint: the shade is lit by the violet sky only.
  const t=street.shade[1];t.globalCompositeOperation='source-in';t.fillStyle='#3a2468';t.fillRect(0,0,sh.width,sh.height);
  c.globalAlpha=.62;c.drawImage(sh,0,ground,sh.width*px,sh.height*px);
  c.globalCompositeOperation='lighter';c.globalAlpha=.42;c.drawImage(gl,0,ground,gl.width*px,gl.height*px);
  c.restore();
}
// Lamps and windows glow on their own and flicker a little.
function drawGlow(c,img,x,y,w,h,seed){
  const l=lightOf(img);
  if(!l||l.person||!l.ready)return;
  c.save();c.imageSmoothingEnabled=false;c.globalCompositeOperation='lighter';
  c.globalAlpha=.34+(set.lowStim?0:.07*Math.sin(UI.t*7+seed*3)+.05*Math.sin(UI.t*11.3+seed));
  lightPanel(c,img,l,LP.glow,0,0,img.naturalWidth,img.naturalHeight,x,y,w,h);
  c.restore();
}
function sunBloom(c,w,ground,k){
  c.save();c.globalCompositeOperation='lighter';
  const r=170*k*.9,g=c.createRadialGradient(SUN.x,SUN.y,24*k,SUN.x,SUN.y,r);
  g.addColorStop(0,'rgba(255,150,70,.2)');g.addColorStop(.35,'rgba(255,120,70,.12)');g.addColorStop(1,'rgba(255,110,90,0)');
  c.fillStyle=g;c.fillRect(0,Math.max(0,SUN.y-r),w,ground-Math.max(0,SUN.y-r));c.restore();
}
