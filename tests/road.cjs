// The village floor: tiles stay glued to the houses, decals never shake, and the old street covers missing files.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
(async()=>{
  const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'});
  try{
    const open=async block=>{
      const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];
      p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
      if(block)await p.route(block,r=>r.abort());
      await p.goto(url);
      await p.waitForFunction(()=>['road_cobble','road_curb','decal_moss_stone','decal_gravel','decal_drain'].every(k=>art[k].complete));
      await p.evaluate(()=>{sto(STROKE_KEY,1);enterVillage();});
      await p.waitForFunction(()=>curScr==='village'&&villageStops.every(s=>s.img.naturalWidth));
      return {p,errors};
    };
    // Records every image drawn by the floor for one camera position.
    const floor=(p,cam,scale=1)=>p.evaluate(([cam,scale])=>{
      const calls=[],m=[1,0,0,1,0,0],stack=[],c={imageSmoothingEnabled:true,fillRect(){},save(){stack.push(m.slice());},restore(){m.splice(0,6,...stack.pop());},
        translate(x,y){m[4]+=x;m[5]+=y;},scale(x){m[0]*=x;},
        drawImage(img,...a){const key=Object.keys(art).find(k=>art[k]===img),r=a.length===8?a.slice(4):a;
          calls.push({key,smooth:c.imageSmoothingEnabled,x:m[4]+(m[0]<0?-r[2]:0)+r[0],y:m[5]+r[1],w:r[2],h:r[3]});}};
      return {drawn:villageRoad(c,390,844,684,scale,x=>195+(x-cam)*scale),calls};
    },[cam,scale]);
    {
      const {p,errors}=await open();
      for(const [cam,scale] of [[195,1],[1234.56,1.054],[3999.9,1.32],[2500.3,.63]]){
        const {drawn,calls}=await floor(p,cam,scale);assert(drawn);
        for(const r of calls){assert.equal(r.smooth,false);assert([r.x,r.y,r.w,r.h].every(Number.isInteger),JSON.stringify(r));}
        for(const key of ['road_curb','road_cobble']){
          const rows=Map.groupBy(calls.filter(r=>r.key===key),r=>r.y);assert(rows.size);
          for(const row of rows.values()){
            assert(row[0].x<=0&&row.at(-1).x+row.at(-1).w>=390);
            row.slice(1).forEach((r,i)=>assert.equal(r.x,row[i].x+row[i].w));
          }
        }
        assert.deepEqual((await floor(p,cam,scale)).calls,calls);
      }
      // Curb, cobbles, decals, in that order; one step of the camera moves all of them together.
      const a=(await floor(p,1500)).calls,z=(await floor(p,1507)).calls,rank=k=>k==='road_curb'?0:k==='road_cobble'?1:2;
      assert.deepEqual(a.map(r=>rank(r.key)),a.map(r=>rank(r.key)).sort());
      const at=(l,k)=>l.find(r=>r.key===k),decal=a.find(r=>rank(r.key)===2&&at(z,r.key));
      assert(decal);assert.equal(decal.x-at(z,decal.key).x,7);
      assert.equal(new Set(await p.evaluate(()=>roadDecals.map(d=>d.key))).size,3);
      assert.deepEqual(errors,[]);await p.close();
    }
    {
      const {p,errors}=await open('**/road_*');
      assert.equal((await floor(p,1500)).drawn,false);assert.deepEqual(errors,[]);await p.close();
    }
    {
      const {p,errors}=await open('**/decal_*');const {drawn,calls}=await floor(p,1500);
      assert(drawn&&calls.every(r=>r.key.startsWith('road_')));assert.deepEqual(errors,[]);await p.close();
    }
    console.log('village floor OK');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
