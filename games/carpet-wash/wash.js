'use strict';
const $=id=>document.getElementById(id);
const screen=$('scene'), c=screen.getContext('2d');
const steps=[...document.querySelectorAll('section button')];
const pictures={};
const W=400,H=500,X=40,Y=142, width=480, height=838;
const N=128,M=160, amount=N*M;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
let rug=0,phase=0,cleaned=0,loaded=false,dirty=true,now=0;
let hand=null,sweep=null,tip={x:94,y:238},pulse=0,transition=0;
let particles=[],audio=null,enabled=false,anim=0;
const field=new Float32Array(amount),nap=new Float32Array(amount);
let flow=new Float32Array(amount),buffer=new Float32Array(amount),wetUntil=0;
const liquid=surface(N,M), runoff=liquid.createImageData(N,M);
const sheen=surface(N,M), fibers=sheen.createImageData(N,M);
function drain(dt){
  // Move loose sediment towards the lower edge with an uneven velocity per column.
  const speed=Math.min(1,dt*21);
  for(let i=0;i<amount;i++){
    const x=i%N;
    const v=speed*(.68+.21*Math.sin(x*13)+.11*Math.cos(x*.49));
    const from=i<N?0:flow[i-N];
    const side=x===0||x===N-1?0:(flow[i-1]+flow[i+1])*.5;
    const m=buffer[i]=Math.max(0,(flow[i]*(1-v)+from*v+(side-flow[i])*.038)*(1-dt*1.62));
    const slope=(from-m)*420;
    const a=i*4;
    runoff.data[a]=120+slope;runoff.data[a+1]=87+slope;runoff.data[a+2]=51+slope;
    runoff.data[a+3]=Math.min(192,m*190);
  }
  const swap=buffer;buffer=flow;flow=swap;
  liquid.putImageData(runoff,0,0);
  c.drawImage(liquid.canvas,X,Y,W,H);
}
function surface(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
}
const floor=surface(960,1676), sheet=surface(800,1000), coat=surface(800,1000);
const mask=surface(N,M), pixels=mask.createImageData(N,M);
function box(ctx,x,y,w,h,r,fill){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
}
function gradient(ctx,x,y,u,v,colors){
  const g=ctx.createLinearGradient(x,y,u,v);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function line(ctx,x,y,u,v,size,color){
  ctx.strokeStyle=color;ctx.lineWidth=size;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
}
function circle(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function buildFloor(){
  const f=floor;
  f.scale(2,2);f.fillStyle='#537276';f.fillRect(0,0,width,height);
  for(let j=-1;j<9;j++)for(let i=-1;i<5;i++){
    const x=104*i+31,y=104*j+12;
    box(f,x,y,101,101,3,gradient(f,x,y,x+35,y+100,['#e4f3ec','#b0caca','#91b0b2','#79999c']));
    box(f,x+1,y+2,98,96,3,gradient(f,x,y,x+70,y+98,['#bfd6d4','#a9c3c5','#9dbbbd']));
  }
  for(let i=0;i<45000;i++)circle(f,rand(0,width),rand(0,height),rand(.2,1.3),i%2?'#254c5610':'#ffffff25');
  for(let i=0;i<370;i++){
    const x=rand(0,width),y=rand(0,height),r=rand(.5,4);
    circle(f,x,y,r,'#406d774a');circle(f,x-.27*r,y-.4*r,r*.42,'#ffffff99');
  }
  f.save();f.shadowColor='#0f2227ab';f.shadowBlur=32;f.shadowOffsetY=17;
  box(f,X,Y+4,W,H,12,'#443225');f.restore();
  for(const side of [-1,1])for(let i=4;i<W-3;i+=1.1){
    const y=side===1?Y+H:Y;
    line(f,X+i,y,X+i+rand(-3,3),y+side*rand(7,14),1.4,['#cdc4ac','#9a917c','#ede5cf','#b2ac93'][Math.floor(rand(0,4))]);
  }
}
function resize(){
  const scale=Math.min(devicePixelRatio,2.5);
  screen.width=Math.round(screen.clientWidth*scale);
  screen.height=Math.round(screen.clientHeight*scale);
  c.setTransform(screen.width/width,0,0,screen.height/height,0,0);
  dirty=true;
}
// Composite the full-resolution pile with a low-resolution continuous coverage field.
function prepare(){
  for(let i=0;i<amount;i++){
    const a=i*4;
    pixels.data[a+3]=Math.round(255*(phase===1?field[i]:1-field[i]));
    const n=nap[i];
    fibers.data[a]=fibers.data[a+1]=fibers.data[a+2]=n>0?255:0;
    fibers.data[a+3]=Math.abs(n)*35;
  }
  sheen.putImageData(fibers,0,0);
  mask.putImageData(pixels,0,0);
  sheet.drawImage(pictures[rug?'kilim':'tiger'],0,0);
  if(phase===1){
    sheet.fillStyle='#45362848';sheet.fillRect(0,0,800,1000);
  }
  if(phase<3){
    coat.globalCompositeOperation='source-over';
    coat.clearRect(0,0,800,1000);
    if(phase===0){
      coat.fillStyle='#3b291c62';coat.fillRect(0,0,800,1000);
      coat.drawImage(pictures.silt,0,0);
    }else coat.drawImage(pictures.suds,0,0);
    coat.globalCompositeOperation='destination-in';
    coat.drawImage(mask.canvas,0,0,800,1000);
    sheet.drawImage(coat.canvas,0,0);
    if(phase===0){
      sheet.fillStyle='#45362848';sheet.fillRect(0,0,800,1000);
    }
  }
  sheet.drawImage(sheen.canvas,0,0,800,1000);
  const score=phase===3?100:Math.min(99,Math.floor((phase+Math.min(1,cleaned/amount/.945))*100/3));
  $('percent').textContent=score+'%';$('bar').style.width=score+'%';
  dirty=false;
}
function round(n){
  phase=n;field.fill(0);nap.fill(0);flow.fill(0);wetUntil=0;cleaned=0;dirty=true;transition=0;hand=null;sweep=null;
  steps.forEach((button,i)=>{
    button.disabled=i!==phase;button.setAttribute('aria-current',i===phase);
    button.lastChild.textContent=(i<phase?'✓ ':'')+['高压冲洗','泡沫刷洗','刮水吸干'][i];
  });
  $('tip').textContent=['拖动水枪冲掉泥沙 · 轻点扫过一行','打圈刷洗，让泡沫铺满地毯','刮掉泡沫，露出干净的绒毛',rug?'花毯焕新 · 清洁完成':'小老虎重见天日 · 清洁完成'][phase];
  $('finish').hidden=phase!==3;
  document.querySelector('section').hidden=phase===3;
  tip={x:94,y:232};pulse=0;hush();
}
function nextRug(){
  if(!loaded)return;
  rug=1-rug;particles=[];round(0);
}
$('change').onclick=$('finish').onclick=nextRug;
function stamp(x,y,dx,dy){
  const rx=[55,48,64][phase], ry=[38,48,30][phase];
  const u=(x-X)*N/W,v=(y-Y)*M/H;
  const a=rx*N/W,b=ry*M/H;
  for(let j=Math.max(0,Math.floor(v-b));j<=Math.min(M-1,v+b);j++){
    for(let i=Math.max(0,Math.floor(u-a));i<=Math.min(N-1,u+a);i++){
      const r=Math.hypot((i-u)/a,(j-v)/b);
      const k=j*N+i,old=field[k];
      if(r<1 && phase!==1){
        const dir=clamp((dx+dy*.7)/8,-1,1);
        nap[k]+=(dir*(.7+.26*Math.sin(i*53+j*3)) -nap[k])*(1-r);
        if(phase===0&&r>.73&&old<.65){
          flow[k]=Math.max(flow[k],.42+Math.random()*.65);
          wetUntil=now+2300;
        }else if(phase===0&&r<.65)flow[k]*=.28;
      }
      if(r<1 && old<1){
        const value=clamp((1-r)*4.4+Math.random()*.09,0,1);
        field[k]=Math.max(old,value);
        cleaned+=field[k]-old;
      }
    }
  }
  dirty=true;
}
function moveTo(x,y,first=false){
  const dx=x-tip.x,dy=y-tip.y;
  const len=first?1:Math.ceil(Math.hypot(dx,dy)/7)||1;
  for(let i=1;i<=len;i++)stamp(tip.x+dx*i/len,tip.y+dy*i/len,first?0:dx/len,first?0:dy/len);
  tip={x,y};pulse=1;
  if(cleaned/amount>=.945 && !transition){
    field.fill(1);cleaned=amount;transition=performance.now()+320;
    hand=null;sweep=null;hush();
  }
}
function point(event){
  const r=screen.getBoundingClientRect();
  return {x:clamp((event.clientX-r.left)*width/r.width,X,X+W),y:clamp((event.clientY-r.top)*height/r.height,Y,Y+H)};
}
function auto(y){
  if(phase===3||transition||!loaded)return;
  sweep={start:performance.now(),y};moveTo(X,y,true);sound();
}
function missed(){
  let best=-1,row=0;
  for(let j=0;j<M;j++){
    let missing=0;
    for(let i=0;i<N;i++)missing+=1-field[j*N+i];
    if(missing>best){best=missing;row=j}
  }
  return Y+row*H/M;
}
screen.onpointerdown=e=>{
  if(!loaded||phase===3||hand||transition||e.button!==0)return;
  screen.setPointerCapture(e.pointerId);sweep=null;
  const p=point(e);hand={...p,id:e.pointerId,moved:false};
  moveTo(p.x,p.y,true);sound();
};
screen.onpointermove=e=>{
  if(hand?.id!==e.pointerId)return;
  const p=point(e);
  if(Math.hypot(p.x-hand.x,p.y-hand.y)>6)hand.moved=true;
  moveTo(p.x,p.y);
};
screen.onpointerup=e=>{
  if(hand?.id!==e.pointerId)return;
  const tap=!hand.moved;hand=null;
  if(tap)auto(tip.y);else hush();
};
function cancel(){hand=null;sweep=null;hush()}
screen.onpointercancel=cancel;
document.addEventListener('visibilitychange',cancel);
window.addEventListener('blur',cancel);
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
    e.preventDefault();if(!e.repeat&&!sweep&&!hand)auto(missed());
  }
});
steps.forEach(button=>button.onclick=()=>{if(!sweep)auto(missed())});
function hush(){
  if(audio)audio.gain.gain.setTargetAtTime(0,audio.ctx.currentTime,.035);
}
function sound(){
  if(!enabled||phase===3||transition)return;
  const {ctx,filter,gain,motor}=audio;
  ctx.resume();
  filter.type=phase===0?'bandpass':'lowpass';
  filter.frequency.value=[3300,650,1250][phase];
  motor.frequency.value=[48,114,70][phase];
  gain.gain.setTargetAtTime([.23,.42,.28][phase],ctx.currentTime,.055);
}
$('sound').onclick=()=>{
  if(!audio){
    try{
      const ctx=new AudioContext(),buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      const src=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
      const motor=ctx.createOscillator(),hum=ctx.createGain();
      motor.type='triangle';hum.gain.value=.072;motor.connect(hum).connect(gain);motor.start();
      gain.gain.value=0;src.buffer=buffer;src.loop=true;
      src.connect(filter).connect(gain).connect(ctx.destination);src.start();
      audio={ctx,filter,gain,motor};
    }catch{$('tip').textContent='浏览器不支持音效 · 仍可静音游玩';return}
  }
  enabled=!enabled;
  $('sound').setAttribute('aria-pressed',enabled);
  if(enabled){audio.ctx.resume();if(sweep||hand)sound()}else hush();
};
function emit(){
  if(phase===3||particles.length>360)return;
  const {x,y}=tip;
  for(let i=0;i<[13,6,10][phase];i++){
    const angle=rand(0,6.283),speed=rand(14,108);
    const a=phase===1?Math.cos(angle)*42:rand(-1,1)*(phase===0?51:60);
    const r=phase===0?rand(.6,3):rand(1,7);
    particles.push({x:x+a,y:y+(phase===1?Math.sin(angle)*42:phase===2?-19:rand(-16,14)),
      vx:phase===1?Math.sin(angle)*34:rand(-60,60),vy:phase===1?Math.cos(angle)*25:-speed,
      life:1,loss:rand(1.35,3),r,type:phase,sludge:phase===0&&Math.random()<.43});
  }
}
function splash(dt){
  for(const p of particles){
    p.life-=dt*p.loss;p.x+=p.vx*dt;p.y+=p.vy*dt;
    p.vy+=dt*(p.type===1?45:310);
    if(p.life<=0)continue;
    c.globalAlpha=p.life;
    if(p.type===0){
      if(p.sludge)circle(c,p.x,p.y,p.r*1.6,'#775234c9');
      else line(c,p.x,p.y,p.x+p.vx*.027,p.y+p.vy*.027,p.r,'#eafcffdd');
    }else{
      circle(c,p.x,p.y,p.r,'#d5ecf1cf');
      circle(c,p.x-p.r*.32,p.y-p.r*.4,p.r*.4,'#fff');
    }
  }
  c.globalAlpha=1;particles=particles.filter(p=>p.life>0);
}
const metal=['#45525c','#c4d1d7','#fbfffc','#96a4aa','#405057','#829196'];
const rubber=['#142734','#46545c','#293841','#0f1a23'];
const yellow=['#a9620e','#ffb12c','#ffdf75','#eba11e','#a46514'];
function tube(x,y,w,h,colors,r=3){
  box(c,x,y,w,h,r,gradient(c,x,y,x+w,y,colors));
}
function nozzle(){
  if(pulse>.01){
    c.save();c.globalAlpha=pulse;
    const water=gradient(c,0,0,0,88,['#dbf8ff33','#ffffffab','#a8e3ebe6']);
    c.beginPath();c.moveTo(-55,-11);c.quadraticCurveTo(0,22,55,-11);
    c.lineTo(6,83);c.lineTo(-6,83);c.fillStyle=water;c.fill();
    for(let i=0;i<44;i++){
      const x=rand(-52,52);
      line(c,x,rand(-13,15),x*.11,81,rand(.35,1.9),'#ffffffe0');
    }
    c.restore();
  }
  c.shadowColor='#18201890';c.shadowBlur=15;c.shadowOffsetX=5;c.shadowOffsetY=8;
  tube(-7,109,14,630,metal);
  c.shadowColor='transparent';
  tube(-10,76,20,18,yellow);
  tube(-15,88,30,42,rubber,7);
  for(let k=0;k<5;k++)box(c,-15,94+k*6,30,2,1,'#101c25aa');
  tube(-11,126,22,10,metal);
}
function brush(){
  c.shadowColor='#08192488';c.shadowBlur=14;c.shadowOffsetY=7;
  circle(c,0,0,48,'#1a2f32');c.shadowColor='transparent';
  c.save();c.rotate(anim);
  for(let i=0;i<60;i++){
    c.rotate(Math.PI/30);
    line(c,1,-40,4,-49,3,i%2?'#e8e9d6':'#98aab3');
  }
  circle(c,0,0,43,gradient(c,-30,-36,33,46,yellow));
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);
    line(c,0,-31,7,-36,4,'#8c580e');
  }
  c.restore();
  circle(c,0,0,26,gradient(c,-20,-22,17,22,rubber));
  tube(-9,15,18,400,metal);tube(-16,-6,32,50,rubber,9);tube(-14,34,28,12,yellow);
}
function vacuum(){
  if(pulse>.01){
    c.save();c.globalAlpha=pulse;
    for(let i=-61;i<62;i+=2){
      const r=5+Math.sin(i*.14+now*.012)*2+Math.cos(i*7)*2;
      circle(c,i,-13-r*.56,r,'#c4d9dd');
      circle(c,i,-13-r*.75,r*.72,'#fbffff');
    }
    c.restore();
  }
  c.shadowColor='#0b212970';c.shadowBlur=12;c.shadowOffsetY=7;
  tube(-12,14,24,370,metal);
  box(c,-64,-13,128,27,5,'#101b23');c.shadowColor='transparent';
  box(c,-63,-10,126,20,4,gradient(c,0,-10,0,10,metal));
  box(c,-60,-6,120,6,1,'#00b8a3');
  for(let i=-1;i<=1;i+=2)circle(c,i*54,4,3,'#324752');
  tube(-19,-4,38,48,rubber,7);tube(-15,38,30,10,yellow);
}
function drawTool(){
  if(phase===3)return;
  c.save();c.translate(tip.x,tip.y);
  if(phase===0){
    c.rotate(clamp((tip.x-240)*.0026,-.44,.44));
    nozzle();
    if(!hand&&!sweep&&!transition){
      const r=21+Math.sin(now/280)*3;
      circle(c,0,0,r,'#fff4');circle(c,0,0,8,'#fff');
      c.strokeStyle='white';c.lineWidth=1.5;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
    }
  }else if(phase===1)brush();else vacuum();
  c.restore();
}
function frame(t){
  const dt=Math.min(.05,(t-now)/1000);now=t;
  if(!dirty&&!sweep&&!hand&&!transition&&pulse===0&&particles.length===0&&t>wetUntil&&phase>0){
    requestAnimationFrame(frame);return;
  }
  if(transition&&t>=transition)round(phase+1);
  if(sweep){
    const f=clamp((t-sweep.start)/740,0,1);
    moveTo(X+W*f,sweep.y);
    if(f===1){sweep=null;hush()}
  }
  if(hand||sweep){emit();anim+=dt*11}
  else pulse=Math.max(0,pulse-dt*6);
  if(dirty)prepare();
  c.drawImage(floor.canvas,0,0,width,height);
  c.save();c.beginPath();c.roundRect(X,Y,W,H,10);c.clip();
  c.drawImage(sheet.canvas,X,Y,W,H);
  if(phase===0&&t<wetUntil)drain(dt);
  c.restore();
  splash(dt);drawTool();
  requestAnimationFrame(frame);
}
window.addEventListener('resize',resize);
Promise.all(['tiger','kilim','silt','suds'].map(async name=>{
  const image=new Image();image.src=name+'.webp';await image.decode();pictures[name]=image;
})).then(()=>{
  buildFloor();resize();round(0);loaded=true;requestAnimationFrame(frame);
}).catch(()=>{$('tip').textContent='纹理加载失败，请完整解压游戏文件夹'});
