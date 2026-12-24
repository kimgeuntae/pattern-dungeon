// Splits tools/title_main.webp (756x1344) into the layers of the title screen in assets/title.
// Needs Playwright and Chrome. js/ui/titlescene.js places the layers by their source coordinates.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const out=path.join(__dirname,'../assets/title');fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage();
    const src='data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'title_main.webp')).toString('base64');
    const files=await page.evaluate(async src=>{
      const W=756,H=1344,DARK=[20,29,38],im=new Image();im.src=src;await im.decode();
      const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d',{willReadFrequently:true})];};
      const [full,fg]=make(W,H);fg.drawImage(im,0,0);
      const o=fg.getImageData(0,0,W,H).data,at=(x,y)=>(y*W+x)*4;
      const files={},save=(name,c,q)=>{files[name]=c.toDataURL('image/webp',q);};

      // Lettering: everything that differs from the flat backdrop, plus a thin dark rim.
      const letters=(name,x,y,w,h)=>{
        const [m,mg]=make(w,h);mg.fillStyle='#000';
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
          const p=at(x+i,y+j);
          if(Math.max(...DARK.map((v,k)=>Math.abs(o[p+k]-v)))>30)mg.fillRect(i-3,j-3,7,7);
        }
        const [c,g]=make(w,h);g.filter='blur(1px)';g.drawImage(m,0,0);g.filter='none';
        g.globalCompositeOperation='source-in';g.drawImage(full,-x,-y);save(name,c,.95);
      };
      letters('logo',66,82,624,294);letters('tap',212,1274,330,48);

      // Buttons: cut along their outer frame.
      const cut=(name,x,y,w,h,points)=>{
        const [c,g]=make(w,h);g.beginPath();points.forEach(([a,b])=>g.lineTo(a-x,b-y));g.closePath();g.clip();
        g.drawImage(full,-x,-y);save(name,c,.95);
      };
      cut('start',165,1028,427,113,[[190,1028],[569,1028],[575.5,1035],[575.5,1066],[591,1083.5],[575.5,1102],[575.5,1133],[569,1140.5],[190,1140.5],[182.5,1133],[182.5,1102],[166,1083.5],[182.5,1066],[182.5,1035]]);
      cut('settings',181,1157,394,98,[[190,1157.5],[566,1157.5],[574,1165.5],[574,1246],[566,1254.5],[190,1254.5],[182,1246],[182,1165.5]]);

      // Backdrop: the same picture without lettering, buttons and the corner mark.
      const img=fg.getImageData(0,0,W,H),d=img.data;
      const mix=(x,y,c,a)=>{const p=at(x,y);for(let k=0;k<3;k++)d[p+k]=d[p+k]*(1-a)+c[k]*a;};
      const edge=(v,a,b,f)=>Math.max(0,Math.min(1,(v-a)/f,(b-v)/f));
      const mean=(x,y)=>{const s=[0,0,0];for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){const p=at(x+i,Math.min(H-1,y+j));for(let k=0;k<3;k++)s[k]+=o[p+k]/35;}return s;};
      const bridge=(x0,x1,y0,y1,f)=>{
        for(let y=y0;y<y1;y++){
          const l=mean(x0,y),r=mean(x1,y);
          for(let x=x0;x<x1;x++){const t=(x-x0)/(x1-x0);mix(x,y,l.map((v,k)=>v+(r[k]-v)*t),Math.min(edge(x,x0,x1,f),edge(y,y0-f,y1+f,f)));}
        }
      };
      for(let y=0;y<384;y++)for(let x=0;x<W;x++)mix(x,y,DARK,y<372?1:(384-y)/12);
      for(let y=372;y<404;y++)for(let x=342;x<414;x++){const p=at(x+78,y),a=Math.min(1,(384-y)/12);mix(x,y,[0,1,2].map(k=>o[p+k]*(1-Math.max(0,a))+DARK[k]*Math.max(0,a)),edge(x,341,415,6));}
      bridge(152,606,1022,1152,10);bridge(170,588,1150,1264,8);bridge(204,550,1264,1330,6);bridge(600,674,1190,1260,8);
      // Carry the floor slabs a little under the start button.
      for(let y=1022;y<1110;y++)for(let x=154;x<604;x++){
        const n=(y-1022)%76,p=at(x,1022-(n<38?n:76-n));
        mix(x,y,[o[p],o[p+1],o[p+2]].map((v,k)=>v+(DARK[k]-v)*(y-1022)/110),edge(x,152,606,14)*(1-(y-1022)/88));
      }
      const [scene,sg]=make(W,H);sg.putImageData(img,0,0);save('scene',scene,.92);

      // Side walls repeat outwards on wide windows; the heroes' weapons are covered with rubble.
      const S=160,[wall,wg]=make(S*2,H);
      wg.drawImage(scene,0,0,S,H,0,0,S,H);wg.drawImage(scene,W-S,0,S,H,S,0,S,H);
      const w0=wg.getImageData(0,0,S*2,H),w1=wg.getImageData(0,0,S*2,H);
      const fold=(v,n)=>{v%=n*2;return v<n?v:n*2-1-v;};
      for(let y=780;y<1000;y++)for(let x=0;x<S;x++)for(const [to,from] of [[x,fold(x,58)],[S*2-1-x,S*2-1-fold(x,64)]]){
        const a=edge(y,780,1000,24),p=(y*S*2+to)*4,q=(y*S*2+from)*4;
        for(let k=0;k<3;k++)w1.data[p+k]=w0.data[p+k]*(1-a)+w0.data[q+k]*a;
      }
      wg.putImageData(w1,0,0);save('wall',wall,.9);
      return files;
    },src);
    for(const [name,url] of Object.entries(files))fs.writeFileSync(path.join(out,name+'.webp'),Buffer.from(url.split(',')[1],'base64'));
  }finally{await browser.close();}
})();
