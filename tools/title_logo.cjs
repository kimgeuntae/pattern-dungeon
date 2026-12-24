// Bakes assets/title_logo.png from the Galmuri pixel font. Needs Playwright, Chrome and network access.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    const url=await page.evaluate(async()=>{
      const font=new FontFace('G','url(https://cdn.jsdelivr.net/npm/galmuri@2.39.3/dist/Galmuri11-Bold.woff2)');
      document.fonts.add(await font.load());
      // One font pixel is 2x2 art pixels, which leaves room for a bevel.
      const mask=(word,k,gap)=>{
        const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
        c.width=240;c.height=20;g.font='12px G';g.textBaseline='top';
        let x=2;
        for(const ch of word){g.fillText(ch,x,2);x+=Math.round(g.measureText(ch).width)+gap;}
        const d=g.getImageData(0,0,240,20).data,on=new Set();
        for(let i=0;i<4800;i++)if(d[i*4+3]>127)for(let a=0;a<k;a++)for(let b=0;b<k;b++)on.add((i%240*k+a)+','+((i/240|0)*k+b));
        return on;
      };
      const box=on=>{const p=[...on].map(s=>s.split(',').map(Number));const f=(m,i)=>m(...p.map(q=>q[i]));return [f(Math.min,0),f(Math.min,1),f(Math.max,0),f(Math.max,1)];};
      const big=mask('패턴 던전',2,1),small=mask('PATTERN DUNGEON',1,0);
      const [x0,y0,x1,y1]=box(big),[sx0,sy0,sx1,sy1]=box(small);
      const W=Math.max(x1-x0+13,sx1-sx0+5),H=y1-y0+sy1-sy0+22,out=document.createElement('canvas');
      out.width=W;out.height=H;
      const g=out.getContext('2d'),dot=(x,y,col)=>{g.fillStyle=col;g.fillRect(x,y,1,1);};
      const each=(on,ox,oy,fn)=>{for(const s of on){const [x,y]=s.split(',').map(Number);fn(x+ox,y+oy,x,y);}};
      const ox=Math.round((W-(x1-x0+1))/2)-x0,oy=4-y0;
      // Ink halo, bronze side, then the gilded face with a lit top-left edge.
      each(big,ox,oy,(x,y)=>{for(let b=-3;b<=6;b++)for(let a=-3;a<=3;a++)if(Math.abs(a)+Math.max(0,-b,b-3)<5)dot(x+a,y+b,'#1b0d26');});
      each(big,ox,oy,(x,y)=>{for(let b=-1;b<=4;b++)for(let a=-1;a<=1;a++)dot(x+a,y+b,b>2?'#5f2623':'#94462a');});
      const ramp=['#fffbe0','#fff0b0','#ffe08a','#ffcf62','#f8b545','#e8923a','#ffc65c','#ffdc80'];
      each(big,ox,oy,(x,y,mx,my)=>{
        const has=(a,b)=>big.has((mx+a)+','+(my+b));
        const t=ramp[Math.min(7,Math.floor((my-y0)/(y1-y0+1)*8))];
        dot(x,y,!has(0,-1)||!has(-1,0)?'#fffdf0':!has(0,1)||!has(1,0)?'#c96f2f':t);
      });
      const tx=Math.round((W-(sx1-sx0+1))/2)-sx0,ty=y1-y0+16-sy0;
      each(small,tx,ty,(x,y)=>{for(let b=-1;b<=2;b++)for(let a=-1;a<=1;a++)dot(x+a,y+b,'#1b0d26');});
      each(small,tx,ty,(x,y)=>dot(x,y,'#ffe3a0'));
      return out.toDataURL();
    });
    fs.writeFileSync(path.join(__dirname,'../assets/title_logo.png'),Buffer.from(url.split(',')[1],'base64'));
  }finally{await browser.close();}
})();
