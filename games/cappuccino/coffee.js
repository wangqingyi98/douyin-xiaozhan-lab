'use strict';
const $=id=>document.getElementById(id);
const canvas=$('cup');
let ctx=canvas.getContext('2d');
canvas.width=750;canvas.height=930;ctx.scale(1.5,1.5);ctx.translate(0,120);
const options=[...document.querySelectorAll('nav button')];
const TAU=2*Math.PI,N=300,C=N/2,R=135;
const sat=t=>Math.min(1,Math.max(0,t));
function layer(n){
  const a=document.createElement('canvas');a.width=a.height=n;return a.getContext('2d');
}
const liquid=layer(N), topcoat=layer(720);
const pixels=liquid.createImageData(N,N);
let color=new Float32Array(N*N), next=color.slice();
const grain=new Float32Array(N*N), border=new Float32Array(N*N);
let oil=new Float32Array(N*N),oilNext=oil.slice();
const mist=new Float32Array(N*N);
let prevPos={x:0,y:0},target={x:0,y:0}, manualHeight=7, artRAF=0, pourSpeed=0;
let exportId=0;
let rect, kind='manual', autoHeight=7;
const baseColor=color.slice(),baseOil=oil.slice();
let cached=false;
let pattern=0, step=0, running=false, done=false, pointer=null;
let pos={x:0,y:0}, lastFrame=0, acc=0, amount=0, stage='', ready=false;
const mixSteps=100,drawSteps=135,cutSteps=30,end=mixSteps+drawSteps+cutSteps;
const jug=new Image(),wood=new Image();
jug.src='milk.png';wood.src='bar.png';
const rand=(lo,hi)=>lo+Math.random()*(hi-lo);
function grad(c,x,y,u,v,colors){
  const g=c.createLinearGradient(x,y,u,v);
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
}
function circle(c,x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function crema(){
  if(cached){color.set(baseColor);oil.set(baseOil);return}
  const b=topcoat;
  b.clearRect(0,0,720,720);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i-C,y=j-C,k=j*N+i;
    const r=Math.hypot(x,y),a=Math.atan2(y,x);
    const v=r+5*Math.sin(a*3+r*.044)+3*Math.sin(x*.11+y*.04);
    color[k]=.085+.034*Math.cos(v*.17)+.023*Math.sin(v*.34)+.015*Math.cos(v*1.33)+.105*Math.sin(a*4+v*.07)**2+.052*Math.sin(v*.07)+rand(-.037,.037);
    oil[k]=.48*Math.sin(v*.21+a*2)+.24*Math.sin(v*.52+a*3)+.25*Math.sin(x*.27-y*.172+Math.sin(y*.13)*2.5)+rand(-.12,.12);
    mist[k]=Math.sin(x*.072+Math.sin(y*.089))*Math.sin(y*.095+x*.025);
    border[k]=sat((C-r)*.067);
    grain[k]=rand(-1,1);
  }
  baseColor.set(color);baseOil.set(oil);cached=true;
  for(let i=0;i<22000;i++){
    const a=Math.random()*TAU,r=Math.random()**.46*359;
    circle(b,360+Math.cos(a)*r,360+Math.sin(a)*r,rand(.25,1.5),i%2?'#fff7da28':'#642b0215');
  }
  for(let i=0;i<320;i++){
    const a=Math.random()*TAU,r=357-60*Math.random()**3;
    const x=360+r*Math.cos(a),y=360+r*Math.sin(a),s=rand(.25,2.6)*(i%13===0?2.1:1);
    circle(b,x,y,s,'#5b270573');circle(b,x+.16*s,y+.13*s,.8*s,'#efbe7766');
    circle(b,x-s*.32,y-s*.32,s*.28,'#ffffe3e6');
  }
  const shadow=b.createRadialGradient(360,360,283,360,360,360);
  shadow.addColorStop(0,'#53280d00');shadow.addColorStop(.79,'#48130028');shadow.addColorStop(1,'#270d00a3');
  circle(b,360,360,360,shadow);
}
// Inverse-map a radial source with local entrainment and a stationary cup wall.
// Tall pours fold milk under the crema. Low pours spread a bright film on top.
function advect(x,y,rate,mode,dx,dy){
  const mix=mode==='mix',cut=mode==='cut';
  const rad=cut?3.4:5.2;
  const angle=step*.077, tx=27*Math.cos(angle), ty=27*Math.sin(angle);
  const angular=.155*Math.cos(step*.082)+.048;
  const pulse=mode==='foam'&&pattern===0&&[4,13,23,35].includes(step-mixSteps);
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const k=j*N+i;
    if(border[k]===0)continue;
    const u=i-C-x,v=j-C-y,d=u*u+v*v;
    const spin=mix?angular/(1+d/1350):.001*mist[k];
    const push=rate/(d+rate*1.12+7);
    const drag=cut?Math.exp(-d/880)*(pattern===2 ? .28 : .59):mix ? .48/(1+d/830):.035/(1+d/350);
    let ax=i-border[k]*(push*u-spin*v+drag*dx);
    let ay=j-border[k]*(push*v+spin*u+drag*dy);
    if(mix){
      // A pair of counter-rotating eddies entrains thin streaks of crema.
      const left=.29/(1+((u-tx)**2+(v-ty)**2)/410);
      const right=.24/(1+((u+tx)**2+(v+ty)**2)/360);
      ax+=border[k]*(left*(v-ty)-right*(v+ty));
      ay-=border[k]*(left*(u-tx)-right*(u+tx));
    }
    if(cut&&pattern!==3){
      // The raised thin stream pulls the entire central fold down, not just the tip.
      const z=i-C;
      ay-=dy*(pattern===0 ? .41 : pattern===2 ? .067 : .27)/(1+z*z/580)*border[k]*sat((182-j)/60);
    }
    ax=Math.min(N-1.01,Math.max(0,ax));ay=Math.min(N-1.01,Math.max(0,ay));
    const ix=ax|0,iy=ay|0,a=ax-ix,b=ay-iy,l=ix+iy*N;
    let f=(1-b)*((1-a)*color[l]+a*color[l+1])+b*((1-a)*color[l+N]+a*color[l+N+1]);
    const marble=(1-b)*((1-a)*oil[l]+a*oil[l+1])+b*((1-a)*oil[l+N]+a*oil[l+N+1]);
    oilNext[k]=marble+(mix ? .002 : 0)*mist[k];
    if(mix){
      f+=.019*(.31-f)/(1+d/145)+.0012*(.23-f);
      if(d<53)f+=.25*(.62+.24*Math.sin(step*.29)-f);
    }else if(rate>0){
      if(pulse){
        f+=(.42-f)*sat((275-d)/145);
      }else if(mode==='foam'&&pattern===1&&(step-mixSteps)%34<3){
        f+=(.36-f)*sat((335-d)/150);
      }else if(!cut||pattern===3||pattern===2||y>66){
        const density=(pattern===2&&!cut&&Math.abs(dx)>14) ? .83 : .994;
        f+=(density-f)*sat((rad*rad*1.6-d)/(rad*rad));
      }
    }
    next[k]=f;
  }
  [color,next]=[next,color];[oil,oilNext]=[oilNext,oil];
}
function shade(){
  const p=pixels.data;
  for(let k=0;k<N*N;k++){
    const foam=sat((color[k]-.7)*3.33);
    const f=sat(color[k]+(.09*oil[k]+.013*mist[k]-.055)*(1-foam));
    const l=grain[k]*(13-8*f)+mist[k]*2.5;
    const i=k*4;
    p[i]=78+f*(280-104*f)+l;
    p[i+1]=23+f*(157+66*f)+l;
    p[i+2]=7+f*(22+196*f)+l;
    p[i+3]=255*sat(border[k]*.96)*sat(step/36)*(.91+.09*foam);
  }
  liquid.putImageData(pixels,0,0);
}
function pitcher(x,y,height,speed){
  const tall=height>4;
  ctx.save();ctx.translate(x,y);
  const clock=performance.now()*.001;
  ctx.rotate(-1.02+.05*Math.sin(clock*3.1));
  const h=26+height*7.6+1.3*Math.sin(clock*4);
  const w=2.4+(1-height/10)*(5-speed*3.3)+.16*Math.sin(clock*15);
  ctx.shadowColor='#30150565';ctx.shadowBlur=0;ctx.shadowOffsetX=8;ctx.shadowOffsetY=9;
  ctx.drawImage(jug,-128,-h-318,260,325);
  ctx.shadowColor='transparent';
  // Taper the stream from the metal lip to the point of impact.
  const lip=tall?5:8;
  const offset=Math.sin(clock*7)*.85;
  const stream=new Path2D();
  stream.moveTo(-lip,-h-12);
  stream.bezierCurveTo(-w-1,-h*.76,offset-w,-h*.2,-w,0);
  stream.lineTo(w,0);
  stream.bezierCurveTo(w+offset,-h*.28,w+1,-h*.8,lip,-h-12);
  stream.closePath();
  ctx.fillStyle=grad(ctx,-w-1,0,w+1,0,['#cab79a','#fffbea','#fffef7','#e1d7c0']);
  ctx.fill(stream);
  circle(ctx,0,0,w*1.1,'#fff9eb');
  if(tall){
    ctx.strokeStyle='#fff8ea70';ctx.lineWidth=.8;
    ctx.beginPath();ctx.ellipse(0,0,6+step%7,5+step%7,.23,0,4.1);ctx.stroke();
  }
  ctx.restore();
}
function paint(){
  ctx.clearRect(0,-120,500,620);
  ctx.save();ctx.translate(239,250);
  ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.clip();
  ctx.drawImage(liquid.canvas,-R,-R,2*R,2*R);
  ctx.globalAlpha=sat(step/38);
  ctx.drawImage(topcoat.canvas,-R,-R,2*R,2*R);
  ctx.restore();
  if(kind==='stencil')showStencil();
  else if(running||pointer!==null){
    const f=running?sat(acc):1;
    const x=prevPos.x*(1-f)+pos.x*f,y=prevPos.y*(1-f)+pos.y*f;
    pitcher(239+x*R/C,250+y*R/C,running?autoHeight:manualHeight,pourSpeed);
  }
}
function note(text){
  if(stage!==text){stage=text;$('hint').textContent=text}
}
function progress(f){$('level').firstElementChild.style.transform='scaleX('+sat(f)+')'}
let audio=null,enabled=false;
function sound(on){
  if(!audio)return;
  audio.filter.frequency.value=station<4?[460,180,1240,3600][station]:step<mixSteps?1800:950;
  audio.gain.gain.setTargetAtTime(on&&enabled ? .13 : 0,audio.ctx.currentTime,.065);
}
$('audio').onclick=()=>{
  if(!audio){
    try{
      const ac=new AudioContext(),source=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter();
      const buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
      const data=buf.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=rand(-1,1)*(.62+.22*Math.cos(i*.0013)+.16*Math.sin(i*.0007));
      source.buffer=buf;source.loop=true;filter.type='bandpass';gain.gain.value=0;
      source.connect(filter).connect(gain).connect(ac.destination);source.start();audio={ctx:ac,gain,filter};
    }catch{note('当前设备不支持音效，仍可制作咖啡');return}
  }
  enabled=!enabled;audio.ctx.resume();sound(active||running||pointer!==null);
  $('audio').setAttribute('aria-pressed',enabled);
  $('wave').setAttribute('d',enabled?'M17 8Q21 12 17 16M20 5Q27 12 20 19':'M17 10L22 15M22 10L17 15');
};
function setHeight(h){
  manualHeight=Math.max(.5,Math.min(10,Number(h)));
  $('height').value=manualHeight;
  $('status').textContent=manualHeight.toFixed(1)+' cm';
  if(kind==='manual'&&!done){
    note(manualHeight>4?'高位注奶 · 绕圈混匀，快速穿过奶泡收线':manualHeight<2?'贴面拉花 · 慢移铺开，快划变细':'中位注奶 · 移动手指，控制奶纹宽度');
  }
}
$('height').oninput=e=>setHeight(e.target.value);
canvas.addEventListener('wheel',e=>{
  if(kind!=='manual'||done)return;
  e.preventDefault();setHeight(manualHeight-Math.sign(e.deltaY)*.5);
},{passive:false});
function enterArt(id=3){
  cancelAnimationFrame(artRAF);artRAF=0;
  pattern=id;kind=id===3?'manual':id===4?'stencil':'guided';
  step=0;running=false;done=false;pointer=null;amount=0;acc=0;pourSpeed=0;
  pos={x:0,y:0};prevPos=target=pos;autoHeight=7;
  options.forEach((o,i)=>o.setAttribute('aria-pressed',i===pattern));
  $('results').hidden=true;$('artControls').hidden=kind!=='manual';
  $('message').textContent=kind==='manual'?
    (matchMedia('(pointer:coarse)').matches?'按住杯内倒奶 · 另一指可同时调高度':'按住杯内倒奶 · 滚动鼠标滚轮调高度'):'';
  $('pour').textContent=kind==='guided'?'开始注奶':'出杯';
  setHeight(7);
  if(kind==='guided')note('轻点杯面开始演示 · 再点暂停');
  if(kind==='stencil')startStencil();
  sound(false);progress(0);crema();shade();paint();
}
function serve(){
  done=true;running=false;pointer=null;progress(1);sound(false);
  $('artControls').hidden=true;$('results').hidden=false;
  if($('save').href)URL.revokeObjectURL($('save').href);
  const job=++exportId;
  $('save').removeAttribute('href');
  $('save').textContent='生成中…';
  $('save').setAttribute('aria-disabled','true');
  $('pour').textContent='再来一杯';note('阿姨，您的卡布奇诺好啦！');
  $('review').textContent=batch[3]==null?'拉花练习完成':batch[2].toFixed(1)+' g 浓缩 · '+Math.round(batch.temp)+' °C 奶泡';
  $('message').textContent='';
  shade();paint();
  const card=layer(1000);
  if(location.protocol==='file:'&&!wood.src.startsWith('data:')){
    // file: origins cannot export a canvas containing sibling PNG files.
    // Re-render just the procedural surface on a clean ceramic souvenir.
    const view=ctx;
    try{
      ctx=card;
      ctx.save();ctx.translate(500,500);ctx.scale(3.2,3.2);ctx.translate(-239,-250);
      paint();ctx.restore();
    }finally{ctx=view}
    card.globalCompositeOperation='destination-over';
    circle(card,500,500,435,'#995126');
    circle(card,500,500,474,grad(card,20,35,860,890,['#fffbed','#cdbaa1','#fffff8']));
    card.fillStyle='#352217';card.fillRect(0,0,1000,1000);
  }else{
    card.drawImage(wood,0,221,1024,1024,0,0,1000,1000);
    card.drawImage(canvas,0,180,750,750,0,0,1000,1000);
  }
  card.canvas.toBlob(blob=>{
    if(job!==exportId||!done||station!==4)return;
    if(!blob){$('save').textContent='生成失败';return}
    $('save').textContent='保存杯面';
    $('save').removeAttribute('aria-disabled');
    if($('save').href)URL.revokeObjectURL($('save').href);
    $('save').href=URL.createObjectURL(blob);
  });
}
function tick(){
  let x=0,y=0,rate=0,mode='mix';
  if(step<mixSteps){
    const t=step/mixSteps,a=t*TAU*2.21;
    const r=15+45*Math.sin(t*Math.PI);
    x=Math.sin(a)*r;y=Math.cos(a)*r;rate=61;
    note('高位注奶 · 让牛奶卷进咖啡油脂');
  }else if(step<mixSteps+drawSteps){
    const t=(step-mixSteps)/drawSteps;
    mode='foam';
    if(pattern===0){
      x=19*Math.sin(t*TAU*7)*Math.sin(t*Math.PI);
      y=-2-54*t;rate=33;
    }else if(pattern===1){
      const p=t*4,f=p%1;
      y=39-Math.floor(p)*36-9*Math.min(1,f*1.19);
      rate=f<.82?40-5*Math.floor(p):0;
      if(!rate)y-=7*(f-.82)/.18;
    }else{
      x=Math.sin(t*TAU*8)*(52-24*t);
      y=64-t*142;rate=19;
    }
    note('贴近杯面 · 推开奶泡，左右摆动');
  }else{
    const t=(step-mixSteps-drawSteps)/cutSteps;
    mode='cut';x=0;y=-103+225*t;rate=1.1;
    note('提壶收线 · 一笔穿过奶泡');
  }
  advect(x,y,rate,mode,x-pos.x,y-pos.y);
  pos={x,y};step++;
  if(step===mixSteps)sound(true);
  progress(step/end);
  if(step>=end)serve();
}
function toggle(){
  if(!ready||station!==4)return;
  if(done){go(0);return}
  if(kind!=='guided'){
    if(!amount){note(kind==='manual'?'先在杯面按住并移动，倒入牛奶':'先在杯面滑动撒粉');return}
    serve();return;
  }
  running=!running;lastFrame=performance.now();sound(running);
  $('pour').textContent=running?'暂停注奶':'继续注奶';
  if(!running){note('已停壶 · 点一下继续');paint()}
  else wake();
}
options.forEach((o,i)=>o.onclick=()=>{$('menu').close();enterArt(i)});
$('reset').onclick=()=>{if(station===4)enterArt(pattern);else go(station)};

// One advection pass per animation frame, independent of the number of pointer events.
// The swept segment deposits milk continuously, even on a fast swipe.
function pourFrame(dt){
  const dx=target.x-pos.x,dy=target.y-pos.y,d2=dx*dx+dy*dy;
  const speed=Math.sqrt(d2)/dt;
  pourSpeed+=(sat(speed/390)-pourSpeed)*(1-Math.exp(-dt*30));
  const high=sat((manualHeight-.5)/6);
  const spread=(1-high)*(1-.82*pourSpeed)*quality;
  const radius=1.8+spread*7.4;
  const rate=dt*30*(1.4+36*spread+high*17*(1-pourSpeed));
  const spin=high*.12*Math.sin(amount*.08+.7)*dt*30;
  const dark=.12+sat(((batch[2]??36)-24)/25)*.14;
  const white=sat(1-high+.76*high*pourSpeed);
  const src=dark+.15+(.84-dark)*white;
  const strength=sat(dt*45+pourSpeed*.85);
  const inv=1/Math.max(.001,d2);
  const tx=target.x+C,ty=target.y+C;
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    const k=j*N+i,wall=border[k];
    if(!wall)continue;
    const u=i-tx,v=j-ty;
    const t=sat(-(u*dx+v*dy)*inv);
    const qx=u+dx*t,qy=v+dy*t,d=qx*qx+qy*qy;
    const f=rate/(d+rate+16);
    const curl=spin/(1+d*.00083);
    const drag=(.012+high*.37)/(1+d/410);
    const xx=Math.max(0,Math.min(N-1.01,i-wall*(qx*f-qy*curl+drag*dx)));
    const yy=Math.max(0,Math.min(N-1.01,j-wall*(qy*f+qx*curl+drag*dy)));
    const x=xx|0,y=yy|0,a=xx-x,b=yy-y,l=x+y*N;
    let val=(1-b)*(color[l]+a*(color[l+1]-color[l]))+b*(color[l+N]+a*(color[l+N+1]-color[l+N]));
    oilNext[k]=(1-b)*(oil[l]+a*(oil[l+1]-oil[l]))+b*(oil[l+N]+a*(oil[l+N+1]-oil[l+N]));
    if(high>0){
      val+=high*dt*(dark+.22-val)*1.3/(1+d/2000);
    }
    const ink=sat(1.55-d/(radius*radius));
    val+=(src-val)*ink*strength;
    next[k]=val;
  }
  [color,next]=[next,color];[oil,oilNext]=[oilNext,oil];
  pos=target;amount+=dt*30;step=amount*1.9;
  progress(amount/270);shade();paint();
}
function point(e){
  const x=((e.clientX-rect.left)*500/rect.width-239)*C/R;
  const y=((e.clientY-rect.top)*620/rect.height-370)*C/R;
  const scale=Math.max(1,Math.hypot(x,y)/144);
  return {x:x/scale,y:y/scale};
}
canvas.onpointerdown=e=>{
  if(e.button!==0||pointer!==null||!ready||done)return;
  if(kind==='guided'){toggle();return}
  rect=canvas.getBoundingClientRect();
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  pos=target=point(e);pourSpeed=0;lastFrame=performance.now();
  if(kind==='stencil')dust(pos,pos);
  else {sound(true);wake()}
};
canvas.onpointermove=e=>{
  if(e.pointerId!==pointer)return;
  target=point(e);
  if(kind==='stencil'){dust(pos,target);pos=target}
};
function lift(){
  if(pointer===null)return;
  if(kind==='manual'&&(target!==pos||!amount))pourFrame(1/60);
  pointer=null;sound(false);if(ready)paint();
}
canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===pointer)lift()};
function wake(){if(!artRAF)artRAF=requestAnimationFrame(frame)}
function frame(t){
  artRAF=0;
  if(station!==4||document.hidden)return;
  const dt=Math.max(.001,Math.min(.05,(t-lastFrame)/1000));lastFrame=t;
  if(pointer!==null&&kind==='manual')pourFrame(dt);
  if(running){
    acc+=dt*30;
    if(acc>=1){prevPos=pos;tick();acc=Math.min(.99,acc-1);shade()}
    autoHeight+=((step<mixSteps||step>mixSteps+drawSteps?8:1)-autoHeight)*.21;
    paint();
  }
  if(running||pointer!==null)wake();
}
