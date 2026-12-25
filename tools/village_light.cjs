// Bakes the village's light maps from its finished sprites. Run it again whenever a sprite in
// assets/village or assets/villagers changes. Needs Playwright and Chrome.
//   assets/village/light/<building>.webp    half-size maps, PANELS side by side
//   assets/villagers/light/<name>.webp      full-size maps, PANELS stacked
//   assets/village/light/road_*.webp        where the curb and the cobbles shine
//   assets/village/road_blend.webp          dirt and grass that dither over the cobbles below the curb
//   assets/village/dusk.webp                sunset sky and sun
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../assets');
const read=f=>'data:image/'+path.extname(f).slice(1)+';base64,'+fs.readFileSync(path.join(root,f)).toString('base64');
const write=(f,url)=>{fs.mkdirSync(path.dirname(path.join(root,f)),{recursive:true});fs.writeFileSync(path.join(root,f),Buffer.from(url.split(',')[1],'base64'));};
function setup(){
  // Panel order: sunlit from the right, from the left, shaded right side, shaded left side, sky fill, occlusion, gloss, glow.
  const TINT=['#ff9d4d','#ff9d4d','#3a2a78','#3a2a78','#ff9fb0','#241444','#ffe2b0','#ffb04a'].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const load=async u=>{const i=new Image();i.src=u;await i.decode();return i;};
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return [c,g];};
  const blur=(src,w,h,r)=>{
    let a=src;
    for(const [dx,dy] of [[1,0],[0,1]]){
      const b=new Float32Array(w*h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let s=0,n=0;
        for(let i=-r;i<=r;i++){const X=x+dx*i,Y=y+dy*i;if(X>=0&&Y>=0&&X<w&&Y<h){s+=a[Y*w+X];n++;}}
        b[y*w+x]=s/n;
      }
      a=b;
    }
    return a;
  };
  // Relief is a rounded silhouette plus the painted detail; everything else follows from it.
  function maps(d,w,h,{round,detail}){
    const n=w*h,solid=new Uint8Array(n),lum=new Float32Array(n),dist=new Float32Array(n);
    for(let i=0;i<n;i++){solid[i]=d[i*4+3]>127;lum[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;dist[i]=solid[i]?1e3:0;}
    const at=(x,y)=>x<0||y<0||x>=w||y>=h?0:dist[y*w+x];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(solid[y*w+x])dist[y*w+x]=Math.min(dist[y*w+x],at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+1.4,at(x+1,y-1)+1.4);
    // The bottom edge stands on the ground, so it does not round off.
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--)if(solid[y*w+x])dist[y*w+x]=Math.min(dist[y*w+x],at(x+1,y)+1,y===h-1?1e3:at(x,y+1)+1,y===h-1?1e3:at(x+1,y+1)+1.4,y===h-1?1e3:at(x-1,y+1)+1.4);
    const fill=lum.slice();for(let i=0;i<n;i++)if(!solid[i])fill[i]=.35;
    const fine=blur(fill,w,h,1),wide=blur(fill,w,h,5),H=new Float32Array(n);
    for(let i=0;i<n;i++){const t=1-Math.min(1,dist[i]/round);H[i]=round*Math.sqrt(1-t*t)*.9+(fine[i]-wide[i])*detail;}
    const smooth=blur(H,w,h,1),cover=blur(Float32Array.from(solid),w,h,6);
    // Rows narrower than the eaves above them lie in the roof's shade.
    const left=[],right=[];
    for(let y=0;y<h;y++){let a=w,b=-1;for(let x=0;x<w;x++)if(solid[y*w+x]){a=Math.min(a,x);b=x;}left.push(a);right.push(b);}
    const out=TINT.map(()=>new Float32Array(n));
    const eaves=new Float32Array(h);
    for(let y=0;y<h;y++)for(let j=1;j<=22&&y-j>=0;j++)if(right[y-j]-left[y-j]>(right[y]-left[y])*1.07)eaves[y]=Math.max(eaves[y],1-j/22);
    for(let y=0;y<h;y++){
      // Averaged over rows, so a hanging lamp does not draw a line across the wall.
      let eave=0;for(let j=-7;j<=7;j++)eave+=(eaves[y+j]||0)/15;
      for(let x=0;x<w;x++){
        const i=y*w+x;if(!solid[i])continue;
        const g=(a,b)=>smooth[Math.max(0,Math.min(h-1,b))*w+Math.max(0,Math.min(w-1,a))];
        const nx=-(g(x+1,y)-g(x-1,y))/2,ny=(g(x,y+1)-g(x,y-1))/2,l=Math.hypot(nx,ny,1),X=nx/l,Y=ny/l;
        const r=d[i*4]/255,gg=d[i*4+1]/255,b=d[i*4+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),sat=mx?(mx-mn)/mx:0;
        const lamp=r>.88&&gg>.55&&b<.62&&sat>.4?1:0,grey=sat<.28&&mx>.42;
        out[0][i]=Math.max(0,X);out[1][i]=Math.max(0,-X);out[2][i]=Math.max(0,X);out[3][i]=Math.max(0,-X);
        out[4][i]=Math.max(0,Y)*.8;
        out[5][i]=lamp?0:Math.min(1,Math.max(0,(wide[i]-fine[i])*2.2)+eave*.4+Math.max(0,1-(h-1-y)/(h*.1))*.5+(1-cover[i])*.15);
        // Metal and cut stone are glossy, plaster and wood hardly at all.
        out[6][i]=lamp?0:Math.max(0,fine[i]-wide[i]+.05)*(grey?4:sat>.5?1.6:1);
        out[7][i]=lamp*Math.min(1,.35+mx*.5);
      }
    }
    return out;
  }
  const paint=(g,values,p,w,h,ox,oy)=>{
    const im=g.createImageData(w,h),max=[.95,.95,.9,.9,.8,.85,.8,1][p];
    for(let i=0;i<w*h;i++){
      // Five flat steps keep the light in the sprites' own pixel style.
      const v=Math.round(Math.min(1,values[i])*5)/5*max;
      if(v>0)im.data.set([...TINT[p],Math.round(v*255)],i*4);
    }
    g.putImageData(im,ox,oy);
  };
  window.building=async url=>{
    const im=await load(url),w=Math.ceil(im.naturalWidth/2),h=Math.ceil(im.naturalHeight/2);
    const [,s]=canvas(w,h);s.imageSmoothingEnabled=true;s.imageSmoothingQuality='high';s.drawImage(im,0,0,w,h);
    const [c,g]=canvas(w*8,h);
    maps(s.getImageData(0,0,w,h).data,w,h,{round:11,detail:9}).forEach((v,p)=>paint(g,v,p,w,h,p*w,0));
    return c.toDataURL('image/webp',1);
  };
  window.person=async url=>{
    const im=await load(url),w=im.naturalWidth,h=im.naturalHeight,[,s]=canvas(w,h),[c,g]=canvas(w,h*8);
    s.drawImage(im,0,0);
    for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=64)
      maps(s.getImageData(x,y,64,64).data,64,64,{round:7,detail:5}).forEach((v,p)=>paint(g,v,p,64,64,x,p*h+y));
    return c.toDataURL('image/webp',1);
  };
  const hash=(x,y,s)=>{let v=Math.imul(x*374761393+y*668265263+s*1274126177|0,1103515245);v^=v>>>13;v=Math.imul(v,1274126177);return ((v^v>>>16)>>>0)/4294967296;};
  const noise=(x,y,cx,cy,wrap,s)=>{
    const X=x/cx,Y=y/cy,i=Math.floor(X),j=Math.floor(Y),f=t=>t*t*(3-2*t),u=f(X-i),v=f(Y-j),W=wrap/cx,h=(a,b)=>hash((a%W+W)%W,b,s);
    return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v;
  };
  const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>(v+.5)/16),bayer=(x,y)=>BAYER[(y&3)*4+(x&3)];
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  // Stones shine on their upper, lighter edges, in the same five steps as the houses.
  window.shine=async url=>{
    const im=await load(url),W=im.naturalWidth,H=im.naturalHeight,[c,g]=canvas(W,H);
    g.drawImage(im,0,0);
    const src=g.getImageData(0,0,W,H).data,out=g.createImageData(W,H);
    const lum=(x,y)=>{const p=(Math.max(0,Math.min(H-1,y))*W+(x+W)%W)*4;return src[p+3]?(src[p]*.3+src[p+1]*.59+src[p+2]*.11)/255:0;};
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const p=(y*W+x)*4,mossy=src[p+1]>src[p]*1.02&&src[p+1]>src[p+2]*1.1;
      const v=mossy?0:Math.round(Math.max(0,Math.min(1,(lum(x,y)-lum(x,y-1))*1.6+(lum(x,y)-lum(x,y+1))*.3+lum(x,y)*1.5-.42))*5)/5;
      if(src[p+3]>128&&v)out.data.set([...rgb('#ffc98a'),v*230],p);
    }
    g.putImageData(out,0,0);return c.toDataURL('image/webp',1);
  };
  window.blend=()=>{
    const W=1280,H=32,[c,g]=canvas(W,H),out=g.createImageData(W,H);
    const DIRT=['#33283c','#4b3a44','#64504d','#7c6555'].map(rgb),GRASS=['#1f3036','#2f4a36','#4c5f34','#7c7f3a'].map(rgb);
    const step=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const D=bayer(x,y),grain=hash(x,y,5),near=Math.max(0,1-y/13),fade=Math.max(0,(y-20)/12);
      const dirt=noise(x,y,44,12,W,7)*.8+noise(x,y,9,5,W,8)*.3+near*.42-fade,grass=noise(x,y,30,9,W,11)*.75+noise(x,y,6,4,W,12)*.3+near*.36-fade;
      let col=null;
      if(step(dirt,.72,1)>D)col=DIRT[Math.min(3,Math.floor(noise(x,y,6,4,W,9)*2.4+grain*1.4))];
      if(step(grass,.8,1.02)>D)col=GRASS[Math.min(3,Math.floor(noise(x,y,5,3,W,13)*2.2+grain*1.5))];
      if(col)out.data.set([...col,255],(y*W+x)*4);
    }
    g.putImageData(out,0,0);return c.toDataURL('image/webp',1);
  };
  window.dusk=()=>{
    const W=640,H=420,[c,g]=canvas(W,H+96),o=g.createImageData(W,H+96);
    const stops=['#33305f','#443870','#5d4482','#7d4f8c','#a45b8b','#c96a80','#e6806f','#f59d68','#ffbb72','#ffd08a'].map(rgb);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const v=Math.pow(y/H,.82)*(stops.length-1),i=Math.min(stops.length-2,Math.floor(v)),f=Math.floor((v-i)*8)/8;
      o.data.set([...(f>bayer(x,y)?stops[i+1]:stops[i]),255],(y*W+x)*4);
      if(y<130&&hash(x,y,31)<.0007*(1-y/130)*2)o.data.set([255,226,200,255],(y*W+x)*4);
    }
    // The sun: a flat disc with a dithered corona.
    for(let y=0;y<96;y++)for(let x=0;x<96;x++){
      const r=Math.hypot(x-47.5,y-47.5),a=(48-r)/22;
      const col=r<20?'#fff6cf':r<23?'#ffe79a':r<26?'#ffd06a':a>bayer(x,y)?'#ffbd66':null;
      if(col)o.data.set([...rgb(col),r<26?255:150],((H+y)*W+x)*4);
    }
    g.putImageData(o,0,0);return c.toDataURL('image/webp',1);
  };
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();await page.evaluate(setup);
    for(const f of fs.readdirSync(path.join(root,'village')).filter(f=>f.endsWith('.webp')&&!/^(background|road_blend|dusk)\./.test(f)))
      write('village/light/'+f,await page.evaluate(u=>building(u),read('village/'+f)));
    for(const dir of ['heroes','motion'])for(const f of fs.readdirSync(path.join(root,'villagers',dir)).filter(f=>f.endsWith('.png')))
      write('villagers/light/'+f.replace('.png','.webp'),await page.evaluate(u=>person(u),read('villagers/'+dir+'/'+f)));
    for(const f of ['road_curb','road_cobble'])write('village/light/'+f+'.webp',await page.evaluate(u=>shine(u),read('village/'+f+'.png')));
    write('village/road_blend.webp',await page.evaluate(()=>blend()));
    write('village/dusk.webp',await page.evaluate(()=>dusk()));
  }finally{await browser.close();}
})();
