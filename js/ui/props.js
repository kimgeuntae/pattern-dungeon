// Small things on the houses that move: flags, banners, signs, lamps, fires, smoke, bells, the portal.
// Every rect is [x, y, w, h] in the sprite's own pixels; DOT of them make one painted dot, and all motion
// goes in whole dots. A moving piece is cut out of the lit house once and drawn back on top each frame.
// A trailing 1 means it hangs on a wall: the hole is then filled with the wall on either side of it.
// Rects depend on the art: after changing a sprite in assets/village, check its entry here.
const DOT=4;
// flag: flies to the right of its pole. banner: hangs, the hem drifts. swing: hangs from its top edge.
// sway: rooted at the bottom. smoke: rises from (x, y). fire, spark, twinkle, bubble and swirl draw light.
const PROPS={
  gate:[['flag',[56,8,52,20]],['flag',[364,8,52,20]],['banner',[100,248,28,92],1],['banner',[288,248,28,92],1]],
  home_loen:[['flag',[148,8,60,20]],['banner',[196,360,32,96],1]],
  home_ethan:[['banner',[184,208,24,68],1],['spark',[348,12]]],
  home_lia:[['swing',[4,240,60,36]],['spark',[148,20]],...[[84,226],[112,236],[144,240],[172,236],[200,232],[228,226]].map(([x,y],i)=>['twinkle',[x,y,12,18],i])],
  inn:[['smoke',[96,0]],['swing',[372,268,56,52]],['sway',[72,236,72,28]],['sway',[236,236,68,28]]],
  shop:[['smoke',[252,0]],['fringe',[168,272,120,12]],['fringe',[64,276,80,8]]],
  forge:[['smoke',[180,0]],['smoke',[340,24]],['fire',[326,206,32,34]],['swing',[424,188,12,32]]],
  board:[['swing',[8,132,28,36]],['swing',[228,132,28,36]]],
  guild:[['smoke',[248,0]],['banner',[4,204,20,56]],['banner',[348,204,20,56]]],
  well:[['swing',[332,208,24,48]],['swing',[156,256,72,48]]],
  potions:[['swing',[264,276,48,44]],['bubble',[104,312]],['bubble',[136,312]],['bubble',[164,312]],['sway',[88,348,104,16]]],
  chapel:[['bell',[148,144,24,28],1],['banner',[36,308,32,80],1],['banner',[252,308,32,80],1],['spark',[160,8]]],
  home:[['smoke',[272,0]],['spark',[352,244]],['swing',[88,212,24,56],1],['swing',[244,212,24,56],1]],
  portal:[['flag',[208,8,84,36]],['swirl',[136,256,144,204]]]
};
const propBases=new WeakMap();
// The lit house without its moving pieces. Built once for each lit copy.
function propBase(lit,props){
  let base=propBases.get(lit);
  if(base)return base;
  const [cv,c]=lightCanvas(lit.width,lit.height);
  c.drawImage(lit,0,0);
  for(const [kind,[x,y,w,h],wall] of props){
    if(!['flag','banner','swing','bell'].includes(kind))continue;
    c.clearRect(x,y,w,h);
    // Only the outer dots ever show, so each half repeats the column next to it.
    if(wall)for(let i=0;i<w;i+=DOT)c.drawImage(lit,i<w/2?x-DOT:x+w,y,DOT,h,x+i,y,DOT,h);
  }
  propBases.set(lit,cv);
  return cv;
}
const dots=v=>Math.round(v)*DOT;
// Draws one house with its props at (left, top), at the given size.
function drawHouse(c,id,img,lit,left,top,width,height,i){
  const props=PROPS[id];
  if(set.lowStim||!props||lit===img){c.drawImage(lit,left,top,width,height);return;}
  c.save();
  c.drawImage(propBase(lit,props),left,top,width,height);
  c.translate(left,top);c.scale(width/img.naturalWidth,height/img.naturalHeight);
  const t=UI.t+i*1.7,part=(x,y,w,h,X,Y)=>c.drawImage(lit,x,y,w,h,X,Y,w,h);
  props.forEach(([kind,r,arg],n)=>PROP_DRAW[kind](c,r,t+n*.9,part,arg));
  c.restore();
}
// A gust now and then makes hanging things move more.
const gust=t=>.7+.3*Math.sin(t*.43)*Math.sin(t*.19+1);
// Neighbouring rows that move alike are drawn as one piece: fewer calls and no hairlines between them.
function rows([x,y,w,h],shift,part){
  for(let j=0,k;j<h;j=k){
    const d=shift(j/h);
    for(k=j+DOT;k<h&&shift(k/h)===d;)k+=DOT;
    part(x,y+j,w,Math.min(k,h)-j,x+d,y+j);
  }
}
const PROP_DRAW={
  flag(c,[x,y,w,h],t,part){
    // The wave runs outwards and grows away from the pole.
    const d=i=>dots(Math.sin(t*6-i*.11)*Math.min(1.6,i/w*2.4)*gust(t));
    for(let i=0,k;i<w;i=k){
      for(k=i+DOT;k<w&&d(k)===d(i);)k+=DOT;
      part(x+i,y,Math.min(k,w)-i,h,x+i,y+d(i));
    }
  },
  banner(c,r,t,part){rows(r,f=>dots(Math.sin(t*1.9-f*3)*f*1.5*gust(t)),part);},
  swing(c,r,t,part){rows(r,f=>dots(Math.sin(t*2.1)*f*1.8*gust(t)),part);},
  // Rings for a while, then rests.
  bell(c,r,t,part){const a=Math.sin(t*5)*Math.max(0,Math.sin(t*.5));rows(r,f=>dots(a*f*1.9),part);},
  sway(c,[x,y,w,h],t,part){
    // The top leaves lean over the still ones below, clump by clump.
    const top=Math.min(h,DOT*2);
    for(let i=0;i<w;i+=DOT*3)part(x+i,y,Math.min(DOT*3,w-i),top,x+i+dots(Math.sin(t*2.3-i*.06)*.8*gust(t)),y);
  },
  fringe(c,[x,y,w,h],t,part){
    for(let i=0;i<w;i+=DOT*2)part(x+i,y,Math.min(DOT*2,w-i),h,x+i,y+dots(.5+.5*Math.sin(t*3-i*.08)*gust(t)));
  },
  smoke(c,[x,y],t){
    for(let i=0;i<7;i++){
      const p=(t*.16+i/7)%1,r=Math.round(1.5+p*3.5),X=x+dots(p*p*9+Math.sin(p*7+i)*1.2),Y=y-DOT-dots(p*24);
      c.globalAlpha=.8*Math.min(1,p*6)*(1-p);
      c.fillStyle=i%2?'#f3d3cc':'#cfa9b8';
      // A round puff made of dots.
      c.beginPath();
      for(let j=-r;j<=r;j++){const half=Math.round(Math.sqrt(r*r-j*j));c.rect(X-half*DOT,Y+j*DOT,(half*2+1)*DOT,DOT);}
      c.fill();
    }
    c.globalAlpha=1;
  },
  fire(c,[x,y,w,h],t){
    const n=w/DOT,frame=Math.floor(t*9);
    for(let i=0;i<n;i++){
      const mid=1-Math.abs(i-(n-1)/2)/(n/2),full=h/DOT*mid,tall=Math.round(full*(.55+.45*stopNoise(frame+i*7,3)));
      for(let j=0;j<tall;j++){
        const f=j/Math.max(1,full);
        c.fillStyle=f<.25?'#ffe98a':f<.5?'#ffb13d':f<.75?'#f2701f':'#b93a18';
        c.fillRect(x+i*DOT,y+h-(j+1)*DOT,DOT,DOT);
      }
    }
    // Embers.
    for(let i=0;i<4;i++){
      const p=(t*.6+i*.27)%1;
      c.globalAlpha=1-p;c.fillStyle='#ffb13d';
      c.fillRect(x+dots(n*(.2+.2*i)+Math.sin(p*9+i)),y+h/2-dots(p*9),DOT,DOT);
    }
    c.globalAlpha=1;
  },
  spark(c,[x,y],t){
    // A four-pointed glint every few seconds.
    const p=(t*.38)%1,r=p<.3?Math.round(Math.sin(p/.3*Math.PI)*3):0;
    if(!r)return;
    c.fillStyle='#fff6cf';
    c.fillRect(x-r*DOT,y,(r*2+1)*DOT,DOT);c.fillRect(x,y-r*DOT,DOT,(r*2+1)*DOT);
  },
  twinkle(c,[x,y,w,h],t,part,i){
    // The string of lights takes turns.
    const a=.5+.5*Math.sin(t*2.6+i*2.1);
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.45*a;c.fillStyle='#ff9a3a';
    c.fillRect(x-DOT,y+DOT,w+DOT*2,h-DOT*2);c.fillRect(x,y,w,h);c.restore();
  },
  bubble(c,[x,y],t){
    const p=(t*.45)%1;
    c.globalAlpha=.9*(1-p);c.fillStyle=['#a8ffd8','#ffb0e8','#ffe58a'][Math.floor(x/30)%3];
    c.fillRect(x+dots(Math.sin(p*8)),y-dots(p*11),DOT,DOT);
    c.globalAlpha=1;
  },
  swirl(c,[x,y,w,h],t){
    // Arms of light turn inside the arch over the painted swirl.
    const X=x+w/2,Y=y+h*.53;
    c.save();c.globalCompositeOperation='lighter';
    for(let arm=0;arm<3;arm++)for(let i=0;i<26;i++){
      const f=i/26,r=.16+f*.74,a=t*1.5+arm*Math.PI*2/3-f*4.2;
      c.globalAlpha=.55*(1-f*.75);c.fillStyle=i%3?'#2fd6c0':'#c8fff0';
      c.fillRect(X+dots(Math.cos(a)*r*w/2/DOT),y+dots((Y-y+Math.sin(a)*r*h*.43)/DOT),DOT*(f<.6?2:1),DOT);
    }
    c.restore();
  }
};
