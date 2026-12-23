/* ---------- Audio ---------- */
let AC=null;
function ensureAudio(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}
  if(AC&&AC.state==='suspended')AC.resume();
}
/* 25% duty pulse (the thin NES lead), built once from its Fourier series */
let _p25=null;function PULSE25(){if(_p25||!AC)return _p25;const n=32,re=new Float32Array(n),im=new Float32Array(n);for(let k=1;k<n;k++)im[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*.25);_p25=AC.createPeriodicWave(re,im);return _p25;}
function tone(f,d,type='square',v=.05,when=0,slide=0){
  if(!AC||set.mute)return;
  const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+when;
  /* 8-bit sound chip: only pulse and triangle voices; pitch snapped to semitones; volume steps */
  const nes=type==='sine'?'triangle':type==='sawtooth'?'pulse':type;
  if(nes==='pulse'&&PULSE25())o.setPeriodicWave(PULSE25());else o.type=nes==='pulse'?'square':nes;
  f=440*Math.pow(2,Math.round(12*Math.log2(Math.max(20,f)/440))/12);
  o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
  g.gain.setValueAtTime(v,t);for(let i=1;i<=4;i++)g.gain.setValueAtTime(v*(1-i/5),t+d*i/5);g.gain.setValueAtTime(.0001,t+d);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);
}
function noise(d,v=.1){
  if(!AC||set.mute)return;
  const n=Math.floor(AC.sampleRate*d),b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
  const s=AC.createBufferSource(),g=AC.createGain();
  s.buffer=b;g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();
}
const NOTE=[262,294,330,392,440,523,587,659,784];
const sfx={
  dot:n=>tone(NOTE[n%9],.11,'square',.05),
  ok:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.1,'square',.05,i*.07)),
  combo:n=>{const b=440*Math.pow(1.0595,Math.min(n,14));[0,4,7].forEach((q,i)=>tone(b*Math.pow(1.0595,q),.09,'square',.05,i*.05));if(n%5===0)tone(b*2,.25,'triangle',.07,.15);},
  hit:n=>{noise(.12,.22);tone(120,.18,'sine',.16,0,-80);tone(900,.05,'square',.05);tone(300+Math.min(n||0,10)*30,.1,'sawtooth',.06,0,-200);},
  miss:()=>tone(220,.35,'sawtooth',.07,0,-150),
  swing:()=>{noise(.06,.08);tone(600,.09,'sawtooth',.05,0,-350);},
  fire:()=>{noise(.18,.1);tone(180,.25,'sawtooth',.06,0,220);},
  note:()=>tone(NOTE[visualRand(9)]*2,.12,'triangle',.07),
  stab:()=>{noise(.04,.1);tone(900,.05,'square',.05,0,-500);},
  warn:()=>{tone(180,.12,'square',.07);tone(180,.12,'square',.07,.16);},
  last:()=>tone(1320,.07,'square',.06),
  meteor:()=>{noise(.7,.2);tone(100,.7,'sawtooth',.1,0,-60);},
  heal:()=>[392,494,587,784,988].forEach((f,i)=>tone(f,.15,'triangle',.07,i*.07)),
  mhit:()=>{tone(130,.3,'square',.1,0,-70);noise(.2,.15);},
  die:()=>{noise(.5,.18);tone(300,.5,'square',.06,0,-250);},
  win:()=>[392,523,659,784,1047].forEach((f,i)=>tone(f,.14,'square',.05,i*.09)),
  over:()=>[330,262,196,131].forEach((f,i)=>tone(f,.3,'sawtooth',.07,i*.25)),
  /* sfxr-style 8-bit UI blips (synthesized, no external files) */
  click:()=>{tone(660,.04,'square',.04);tone(990,.03,'square',.03,.03);},
  coin:()=>{tone(988,.06,'square',.05);tone(1319,.18,'square',.05,.06);},
  pick:()=>[523,784,1047].forEach((f,i)=>tone(f,.07,'square',.045,i*.045)),
  open:()=>{noise(.08,.08);[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,.08,'triangle',.06,.05+i*.05));},
  step:()=>tone(140+visualRand(30),.03,'triangle',.025)
};
