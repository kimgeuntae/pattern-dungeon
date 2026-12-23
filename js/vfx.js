/* =========================================================
   vfx.js — v6.1 real-time lighting for the village street (WebGL1)
   Pass 1 (scene):  parallax sky/mountains/silhouettes + the street layer lit
                    per pixel: normal map, GGX specular (roughness/metal maps),
                    baked AO, moonlight with height-march self-shadowing,
                    16 point lights (torches, lamps, furnace, windows),
                    flickering emissive windows, mirrored puddle/fountain reflections.
   Pass 2 (post):   tilt-shift depth of field around the walking lane,
                    anamorphic (horizontal, blue) streaks on bright lights,
                    soft highlight roll-off and vignette.
   Falls back to the 2D renderer in village.js when WebGL is unavailable.
   ========================================================= */
const VFX=(()=>{
  const X={ok:false,ready:false,scale:1,failed:false};
  let gl=null,cv=null,pS=null,pP=null,buf=null,fbo=null,fbt=null,fw=0,fh=0,tex={},slow=0;
  const SRC={far:'vside_far.png',mid:'vside_mid.png',alb:'vside_main.png',nrm:'vside_nrm.png',mat:'vside_mat.png',aoh:'vside_aoh.png'};
  const img={};
  const VS='attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const HEAD='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 vUv;\n';
  const FS_SCENE=HEAD+`
uniform sampler2D tFar,tMid,tAlb,tNrm,tMat,tAoh;
uniform vec4 uCam;uniform vec2 uWorld,uFarW,uMidW;uniform float uTime,uBase,uFlick,uRip;
uniform vec3 uLp[16];uniform vec4 uLc[16];uniform int uN;
uniform vec3 uMoonDir,uMoonCol,uAmbSky,uAmbGnd;uniform float uHaze;
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 bg(vec2 p){
  vec2 mu=vec2(mod(p.x-uCam.x*.6,uMidW.x)/uMidW.x,clamp(p.y/uWorld.y,0.,1.));
  vec2 fu=vec2(mod(p.x-uCam.x*.3,uFarW.x)/uFarW.x,clamp(p.y/uWorld.y,0.,1.));
  vec4 m=texture2D(tMid,mu);vec3 f=texture2D(tFar,fu).rgb;
  return mix(f,m.rgb*uHaze,m.a);
}
float hgt(vec2 p){return texture2D(tAoh,p/uWorld).g*10.;}
vec3 shade(vec2 p,vec3 base,bool full){
  vec2 uv=p/uWorld;
  vec3 N=normalize(texture2D(tNrm,uv).rgb*2.-1.);
  vec3 mt=texture2D(tMat,uv).rgb;vec3 ah=texture2D(tAoh,uv).rgb;
  float rough=max(mt.r,.14),ao=ah.r,metal=ah.b,h0=ah.g*10.;
  vec3 V=vec3(0.,0.,1.);
  vec3 F0=mix(vec3(.04),base,metal);
  vec3 col=base*mix(uAmbGnd,uAmbSky,clamp(-N.y*.5+.5,0.,1.))*ao;
  /* moonlight + height-march shadow (the "sun" of this night scene) */
  float ml=max(dot(N,uMoonDir),0.),sh=1.;
  if(full){for(int k=1;k<=7;k++){float t=float(k)*1.6;vec2 q=p+uMoonDir.xy*t*2.;if(hgt(q)>h0+uMoonDir.z*t*2.+.6){sh=.35;break;}}}
  col+=base*uMoonCol*ml*sh*(1.-metal*.6);
  float a=rough*rough,a2=a*a;
  for(int i=0;i<16;i++){
    if(i>=uN)break;
    vec3 Lv=uLp[i]-vec3(p,h0);float d=length(Lv.xy),r=uLc[i].w;
    if(d>r)continue;
    vec3 L=normalize(Lv);float att=(1.-d/r);att*=att;
    float NL=max(dot(N,L),0.);if(NL<=0.)continue;
    vec3 H=normalize(L+V);float NH=max(dot(N,H),0.);
    float dd=NH*NH*(a2-1.)+1.;float D=a2/(3.14159*dd*dd);
    vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
    vec3 spec=min(vec3(D*.25)*F,vec3(3.));
    vec3 diff=(1.-F)*(1.-metal)*base;
    col+=(diff+spec)*uLc[i].rgb*NL*att;
  }
  float id=hsh(floor(p/vec2(20.,24.)));
  float fl=1.+uFlick*(.12*sin(uTime*(4.+id*6.)+id*40.)+.06*sin(uTime*13.+id*9.));
  col+=base*mt.g*.95*fl;
  return col;
}
void main(){
  vec2 p=uCam.xy+vec2(vUv.x,1.-vUv.y)*uCam.zw;
  vec4 alb=texture2D(tAlb,clamp(p/uWorld,0.,1.));
  vec3 col;
  if(alb.a>.5&&p.y>=0.&&p.y<uWorld.y){
    col=shade(p,alb.rgb,true);
    vec3 mt=texture2D(tMat,p/uWorld).rgb;
    if(mt.b>0.){
      float line=mt.b>.99?uBase:mt.b*510.;
      vec2 rp=vec2(p.x+uRip*(sin(p.y*1.3+uTime*2.6)*.9+sin(p.y*.7-uTime*1.7)*.5),2.*line-p.y);
      vec4 ra=texture2D(tAlb,clamp(rp/uWorld,0.,1.));
      vec3 rc=ra.a>.5?shade(rp,ra.rgb,false):bg(rp);
      float fres=mt.b>.99?.62:.5;
      col=mix(col,rc*.9,fres);
    }
  }else col=bg(p);
  gl_FragColor=vec4(col,1.);
}`;
  const FS_POST=HEAD+`
uniform sampler2D tScene;uniform vec2 uRes;uniform float uFocus,uBand,uDof,uFlare,uVig;
vec3 tap(vec2 o){return texture2D(tScene,vUv+o/uRes).rgb;}
void main(){
  float y=1.-vUv.y;
  float dist=max(0.,abs(y-uFocus)-uBand);
  float r=clamp(dist*uDof,0.,1.)*3.2;
  vec3 c=tap(vec2(0.));
  if(r>.3){
    vec3 s=c;
    s+=tap(vec2(1.,0.)*r)+tap(vec2(-1.,0.)*r)+tap(vec2(0.,1.)*r)+tap(vec2(0.,-1.)*r);
    s+=tap(vec2(.7,.7)*r)+tap(vec2(-.7,.7)*r)+tap(vec2(.7,-.7)*r)+tap(vec2(-.7,-.7)*r);
    s+=tap(vec2(.5,0.)*r)+tap(vec2(-.5,0.)*r)+tap(vec2(0.,.5)*r)+tap(vec2(0.,-.5)*r);
    c=s/13.;
  }
  /* anamorphic streak: horizontal bright-pass, tinted blue */
  vec3 fl=vec3(0.);
  for(int i=-14;i<=14;i++){
    vec3 s=tap(vec2(float(i)*3.,0.));
    float b=max(0.,max(s.r,max(s.g,s.b))-.92);
    fl+=s*b*exp(-abs(float(i))/5.);
  }
  c+=fl*vec3(.45,.65,1.35)*uFlare;
  c=c/(1.+max(c-1.,0.)*.6);
  vec2 q=vUv-.5;c*=1.-dot(q,q)*uVig;
  gl_FragColor=vec4(c,1.);
}`;
  function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o;}
  function prog(fs){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));p.u={};return p;}
  function U(p,n){return p.u[n]!==undefined?p.u[n]:(p.u[n]=gl.getUniformLocation(p,n));}
  function mkTex(src,linear){
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    const f=linear?gl.LINEAR:gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return t;
  }
  /* depth of field for the distant layers: pre-blurred once */
  function blurred(im,px){
    const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');
    if('filter' in x){x.filter='blur('+px+'px)';}x.drawImage(im,0,0);return c;
  }
  X.init=()=>{
    if(X.failed||gl)return;
    try{
      cv=document.createElement('canvas');
      gl=cv.getContext('webgl',{alpha:false,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
      if(!gl)throw Error('no webgl');
      pS=prog(FS_SCENE);pP=prog(FS_POST);
      buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      for(const k in SRC){const i=new Image();i.src='assets/'+SRC[k]+'?v=6.2';img[k]=i;}
      cv.addEventListener('webglcontextlost',e=>{e.preventDefault();X.ok=false;X.failed=true;});
      X.ok=true;
    }catch(e){console.warn('VFX off:',e.message);X.failed=true;X.ok=false;gl=null;}
  };
  function upload(){
    for(const k in img)if(!img[k].complete||!img[k].naturalWidth)return false;
    tex.far=mkTex(blurred(img.far,1.4),true);tex.mid=mkTex(blurred(img.mid,.8),true);
    tex.alb=mkTex(img.alb);tex.nrm=mkTex(img.nrm);tex.mat=mkTex(img.mat);tex.aoh=mkTex(img.aoh);
    X.ready=true;return true;
  }
  function ensureFbo(w,h){
    if(fbo&&fw===w&&fh===h)return;
    if(fbt)gl.deleteTexture(fbt);if(fbo)gl.deleteFramebuffer(fbo);
    fbt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,fbt);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,fbt,0);
    fw=w;fh=h;
  }
  /* render the lit street for camera `cam` (world units) into an internal canvas; returns it */
  X.render=(cam,outW,outH,tm,lights,opt)=>{
    if(!X.ok)return null;
    if(!X.ready&&!upload())return null;
    const w=Math.max(16,Math.round(outW*X.scale)),h=Math.max(16,Math.round(outH*X.scale));
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
    ensureFbo(w,h);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    /* pass 1 */
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,w,h);gl.useProgram(pS);
    const units=['tFar','tMid','tAlb','tNrm','tMat','tAoh'],keys=['far','mid','alb','nrm','mat','aoh'];
    units.forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[keys[i]]);gl.uniform1i(U(pS,n),i);});
    gl.uniform4f(U(pS,'uCam'),cam.x,cam.y,cam.w,cam.h);
    gl.uniform2f(U(pS,'uWorld'),WW,WH);gl.uniform2f(U(pS,'uFarW'),img.far.naturalWidth,WH);gl.uniform2f(U(pS,'uMidW'),img.mid.naturalWidth,WH);
    gl.uniform1f(U(pS,'uTime'),tm/1000);gl.uniform1f(U(pS,'uBase'),opt.base);
    gl.uniform1f(U(pS,'uFlick'),opt.calm?0:1);gl.uniform1f(U(pS,'uRip'),opt.calm?0:1);
    const n=Math.min(16,lights.length),lp=new Float32Array(48),lc=new Float32Array(64);
    for(let i=0;i<n;i++){const L=lights[i];lp.set([L.x,L.y,L.z],i*3);lc.set([L.r,L.g,L.b,L.rad],i*4);}
    gl.uniform3fv(U(pS,'uLp'),lp);gl.uniform4fv(U(pS,'uLc'),lc);gl.uniform1i(U(pS,'uN'),n);
    const md=opt.moon;gl.uniform3f(U(pS,'uMoonDir'),md[0],md[1],md[2]);
    const mc=opt.moonCol||[.26,.28,.42],as=opt.ambSky||[.42,.42,.6],ag=opt.ambGnd||[.3,.24,.28];
    gl.uniform3f(U(pS,'uMoonCol'),mc[0],mc[1],mc[2]);gl.uniform3f(U(pS,'uAmbSky'),as[0],as[1],as[2]);gl.uniform3f(U(pS,'uAmbGnd'),ag[0],ag[1],ag[2]);
    gl.uniform1f(U(pS,'uHaze'),opt.haze==null?.85:opt.haze);
    gl.drawArrays(gl.TRIANGLES,0,3);
    /* pass 2 */
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(pP);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fbt);gl.uniform1i(U(pP,'tScene'),0);
    gl.uniform2f(U(pP,'uRes'),w,h);gl.uniform1f(U(pP,'uFocus'),opt.focus);gl.uniform1f(U(pP,'uBand'),opt.band);
    gl.uniform1f(U(pP,'uDof'),opt.dof);gl.uniform1f(U(pP,'uFlare'),(opt.flare==null?1:opt.flare)*(opt.calm?.4:1));gl.uniform1f(U(pP,'uVig'),opt.vig==null?.55:opt.vig);
    gl.drawArrays(gl.TRIANGLES,0,3);
    /* adaptive resolution: drop to half-res on slow GPUs, recover when fast */
    const now=performance.now(),dt=now-(X.last||now);X.last=now;
    if(!document.hidden&&dt>0&&dt<200){if(dt>30){if(++slow>90&&X.scale>.5){X.scale=.5;slow=0;}}else slow=Math.max(0,slow-1);}
    return cv;
  };
  return X;
})();
