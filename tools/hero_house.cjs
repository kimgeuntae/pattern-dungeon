// Builds assets/village/home.webp from the inn (green roof, no beer sign) and the guild's shield. Needs Playwright and Chrome.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../assets/village/');
const uri=n=>'data:image/webp;base64,'+fs.readFileSync(dir+n+'.webp').toString('base64');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    const out=await page.evaluate(async([inn,guild])=>{
      const load=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
      const a=await load(inn),b=await load(guild),cv=document.createElement('canvas');
      cv.width=a.naturalWidth;cv.height=a.naturalHeight;
      const g=cv.getContext('2d');g.drawImage(a,0,0);
      g.clearRect(404,206,cv.width,160);
      const d=g.getImageData(0,0,cv.width,212),p=d.data;
      for(let i=0;i<p.length;i+=4){
        const [r,gr,bl]=[p[i],p[i+1],p[i+2]];
        // Roof reds only: timber and stone keep their colours.
        if(r>gr*2.4&&r>70&&Math.abs(gr-bl)<r*.24){p[i]=r*.36+gr*.3;p[i+1]=r*.66+gr*.3;p[i+2]=r*.25+bl*.3;}
      }
      g.putImageData(d,0,0);
      const s=1/.7617,pts=[[152,491],[170,489],[195,477],[220,489],[239,491],[239,535],[230,558],[195,586],[160,558],[152,535]].map(([x,y])=>[x*s,(y-370)*s]);
      g.save();g.translate(249-195*s,142-(531-370)*s);
      g.beginPath();pts.forEach(q=>g.lineTo(...q));g.clip();g.drawImage(b,0,0);g.restore();
      return cv.toDataURL('image/webp',.95);
    },[uri('inn'),uri('guild')]);
    fs.writeFileSync(dir+'home.webp',Buffer.from(out.split(',')[1],'base64'));
  }finally{await browser.close();}
})();
