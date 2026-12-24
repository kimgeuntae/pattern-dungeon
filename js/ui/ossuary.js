// Skull and bone wall behind the battle screen. Built once per layout, two screen pixels per art pixel, three on large screens.
const BONE={L:'#a89b82',M:'#7d7068',D:'#544858',K:'#100d1c'};
const boneShapes=[
  ['..LLLLLL..','.LLLLLLLM.','LLLLLLLLMM','LKKKLLKKKM','LKKKLLKKKM','LLKKLLKKMD','.LLLKKLMD.','..LLLLMD..','..LKLKMK..','..M.M.D...'],
  ['.LLLLM.','LLLLLMM','LKKLKKM','LKKLKKM','.LLKLM.','.LKMKD.'],
  ['.LLLL.LLLM.','L...LDL...M','.LLLLDLLLM.','L...LDL...M','.LLLLDLLLM.','L...LDL...M','.LLL.D.LLM.','....LDM....']
].map(rows=>rows.flatMap((row,y)=>[...row].flatMap((k,x)=>k==='.'?[]:[[x,y,k]])));
function boneShape(len,angle){
  const dx=Math.cos(angle),dy=Math.sin(angle),px=[];
  for(let y=-len;y<=len;y++)for(let x=-len;x<=len;x++){
    const along=x*dx+y*dy,off=y*dx-x*dy,end=len/2;
    const knob=Math.hypot(Math.abs(along)-end+1,Math.abs(off)-1.4)<1.5;
    if(knob||Math.abs(along)<end&&Math.abs(off)<1.1)px.push([x,y,off>.6?'D':off>-.4?'M':'L']);
  }
  return px;
}
function buildOssuary(w,h,holes){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const c=cv.getContext('2d'),used=new Uint8Array(w*h);
  let seed=7;
  const rnd=n=>(seed=(seed*48271)%2147483647)%n;
  c.fillStyle='#141122';c.fillRect(0,0,w,h);
  c.fillStyle='#211b30';
  for(let i=w*h/14;i>0;i--)c.fillRect(rnd(w),rnd(h),1+rnd(3),1);
  for(const r of holes)for(let y=Math.max(0,r.y);y<Math.min(h,r.y+r.h);y++)used.fill(1,y*w+Math.max(0,r.x),y*w+Math.min(w,r.x+r.w));
  const place=(shape,tries)=>{
    while(tries-->0){
      const flip=rnd(2)?1:-1,s=shape(),x0=rnd(w),y0=rnd(h);
      const at=([x,y])=>[x0+x*flip,y0+y];
      // Shapes may run off the outer edge but never over the arena, the timer or the board.
      if(s.some(p=>{const [x,y]=at(p);return x>=0&&y>=0&&x<w&&y<h&&used[y*w+x];}))continue;
      for(const p of s){
        const [x,y]=at(p);
        if(x<0||y<0||x>=w||y>=h)continue;
        used[y*w+x]=1;
        c.fillStyle=BONE[p[2]];c.fillRect(x,y,1,1);
      }
    }
  };
  const area=w*h,bones=len=>Array.from({length:8},(_,i)=>boneShape(len,i*Math.PI/8));
  place(()=>boneShapes[0],area/50);
  place(()=>boneShapes[2],area/400);
  place(()=>boneShapes[1],area/40);
  for(const len of [17,12,8]){const set=bones(len);place(()=>set[rnd(8)],area/12);}
  return cv;
}
const ossuary={key:'',cv:null};
function drawOssuary(c,A,L){
  const x=A.x,y=L.hudH,px=A.w>900?3:2,w=Math.ceil(A.w/px),h=Math.ceil((UI.H-y)/px);
  const key=[w,h,L.bx-x,L.by,L.bw,L.bh,L.gx-x,L.gy,L.side,L.barY].join();
  if(ossuary.key!==key){
    const hole=(hx,hy,hw,hh)=>{
      const x0=Math.floor((hx-x)/px),y0=Math.floor((hy-y)/px);
      return {x:x0,y:y0,w:Math.ceil((hx+hw-x)/px)-x0,h:Math.ceil((hy+hh-y)/px)-y0};
    };
    ossuary.key=key;
    ossuary.cv=buildOssuary(w,h,[hole(L.bx,L.by,L.bw,L.bh),hole(L.gx,L.gy,L.side,L.side),hole(L.gx,L.barY-2,L.side,L.barH+4)]);
  }
  c.imageSmoothingEnabled=false;
  c.drawImage(ossuary.cv,x,y,w*px,h*px);
  c.imageSmoothingEnabled=true;
}
