'use strict';
const $=id=>document.getElementById(id);
const canvas=$('cup'), ctx=canvas.getContext('2d');
ctx.scale(2,2);ctx.translate(0,120);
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
let heldAt=0;
let pattern=0, step=0, running=false, done=false, thin=false, pointer=null;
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
  for(let i=0;i<43000;i++){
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
function pitcher(x,y,tall){
  ctx.save();ctx.translate(x,y);
  const clock=performance.now()*.001;
  ctx.rotate(-1.02+.05*Math.sin(clock*3.1));
  const h=(tall?87:37)+2*Math.sin(clock*4);
  const w=(tall?2.8:6.25)+.32*Math.sin(clock*15);
  ctx.shadowColor='#30150565';ctx.shadowBlur=15;ctx.shadowOffsetX=8;ctx.shadowOffsetY=9;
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
  if(running||pointer!==null)pitcher(239+pos.x*R/C,250+pos.y*R/C,step<mixSteps||step>mixSteps+drawSteps||thin);
}
function note(text){
  if(stage!==text){stage=text;$('hint').textContent=text}
}
function progress(f){document.querySelector('#level div').style.width=100*sat(f)+'%'}
let audio=null,enabled=false;
function sound(on){
  if(!audio)return;
  audio.filter.frequency.value=step<mixSteps?1800:950;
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
  enabled=!enabled;audio.ctx.resume();sound(running||pointer!==null);
  $('audio').setAttribute('aria-pressed',enabled);
  $('wave').setAttribute('d',enabled?'M17 8Q21 12 17 16M20 5Q27 12 20 19':'M17 10L22 15M22 10L17 15');
};
function reset(id=pattern){
  pattern=id;step=0;running=false;done=false;thin=false;pointer=null;amount=0;acc=0;
  options.forEach((o,i)=>o.setAttribute('aria-pressed',i===pattern));
  $('thin').hidden=true;$('thin').textContent='切换细线';$('pour').textContent='开始注奶';
  note(id===3?'先混合咖啡与牛奶，再亲手拉花':'挑个花样，轻点杯面开始注奶');
  pos={x:0,y:0};sound(false);progress(0);crema();shade();if(ready)paint();
}
function serve(){
  done=true;running=false;pointer=null;progress(1);sound(false);$('thin').hidden=true;
  $('pour').textContent='再来一杯';note('阿姨，您的'+options[pattern].textContent+'卡布奇诺好啦！');
  paint();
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
  if(step===mixSteps&&pattern===3){
    running=false;note('在杯里拖动画花，切换细线可收尾');
    $('thin').hidden=false;$('pour').textContent='出杯';sound(false);
  }else if(step>=end)serve();
}
function toggle(){
  if(!ready)return;
  if(done){reset();return}
  if(pattern===3&&step===mixSteps){
    if(!amount){note('在杯面拖一笔，留下你的奶泡图案');return}
    serve();return;
  }
  running=!running;lastFrame=performance.now();sound(running);
  $('pour').textContent=running?'暂停注奶':'继续注奶';
  if(!running){note('已停壶 · 点一下继续');paint()}
}
options.forEach((o,i)=>o.onclick=()=>{if(pattern!==i)reset(i)});
$('pour').onclick=toggle;
$('reset').onclick=()=>reset();
$('thin').onclick=()=>{thin=!thin;$('thin').textContent=thin?'切换粗线':'切换细线'};
function draw(e,first){
  heldAt=performance.now();
  const rect=canvas.getBoundingClientRect();
  let x=((e.clientX-rect.left)*500/rect.width-239)*C/R;
  let y=((e.clientY-rect.top)*620/rect.height-370)*C/R;
  const scale=Math.max(1,Math.hypot(x,y)/135);
  x/=scale;y/=scale;
  const start=first?{x,y}:pos;
  const dx=x-start.x,dy=y-start.y;
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(thin?4:6)));
  for(let i=1;i<=count;i++){
    pos={x:start.x+dx*i/count,y:start.y+dy*i/count};
    advect(pos.x,pos.y,thin?1.5:14,thin?'cut':'foam',dx/count,dy/count);
  }
  amount+=count;progress((step+Math.min(150,amount))/end);shade();paint();
}
canvas.onpointerdown=e=>{
  if(e.button!==0||pointer!==null||!ready)return;
  if(pattern===3&&step===mixSteps&&!done){
    pointer=e.pointerId;canvas.setPointerCapture(pointer);draw(e,true);sound(true);
  }else toggle();
};
canvas.onpointermove=e=>{if(e.pointerId===pointer)draw(e,false)};
function lift(){pointer=null;sound(false);if(ready)paint()}
canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===pointer)lift()};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(running)toggle();if(pointer!==null)lift()}
});
function frame(t){
  if(pointer!==null&&!thin&&t-heldAt>46){
    heldAt=t;advect(pos.x,pos.y,22,'foam',0,0);
    progress((step+Math.min(150,++amount))/end);shade();paint();
  }
  if(running){
    acc+=Math.max(0,Math.min(t-lastFrame,105));
    if(acc>=1000/30){
      while(running&&acc>=1000/30){tick();acc-=1000/30}
      shade();paint();
    }
  }
  lastFrame=t;requestAnimationFrame(frame);
}
reset();
Promise.all([wood.decode(),jug.decode()]).then(()=>{ready=true;paint();requestAnimationFrame(frame)}).catch(()=>note('请完整解压咖啡游戏资源'));
