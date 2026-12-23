'use strict';
const prep=$('prep'), pc=prep.getContext('2d'), bench=new Image();
bench.src='station.png';
const tabs=[...document.querySelectorAll('#steps button')];
const action=$('pour');
const buttonLabels=['按住代转','按住压粉','开始萃取','按住打奶泡'];
const prompts=['顺时针摇动手柄，磨出 18 克咖啡粉','按住粉锤，压力到 15 kg 左右松开','接近 36 g 时停泵，留意余滴','按住奶面向下拉，先浅打进气，再深打旋转'];
const names=['研磨量','下压力','咖啡液重量','牛奶温度'];
let station=0, unlocked=0, complete=false, active=false, grip=null, autoGrip=false;
let crank=0, lastAngle=0, charge=0, foam=0, volume=0, pressure=0, temp=7, depth=.22;
let brewTime=0, dripping=0, quality=1, motion=0, lastPrep=0, prepRAF=0;
const batch={};
const metal=['#44332a','#948e87','#fffef6','#b6a69c','#504338','#c5b7a6'];
const grind=layer(370);
for(let i=0;i<34000;i++){
  const r=Math.random()**.5*184,a=Math.random()*TAU;
  circle(grind,185+Math.cos(a)*r,185+Math.sin(a)*r,rand(.6,2.6),['#291409','#4b2411','#6b361a','#904e26','#3e1d0c'][i%5]);
}
function ring(x,y,r,w,col,start=0,len=TAU){
  pc.strokeStyle=col;pc.lineWidth=w;pc.beginPath();pc.arc(x,y,r,start,start+len);pc.stroke();
}
function metalRod(x,y,a,len,w){
  pc.save();pc.translate(x,y);pc.rotate(a);
  pc.fillStyle=grad(pc,0,-w/2,0,w/2,metal);
  pc.beginPath();pc.roundRect(-w/2,-w/2,len+w,w,w*.42);pc.fill();pc.restore();
}
function drawPrep(){
  if(station===4||!bench.naturalWidth)return;
  const side=bench.naturalWidth/2;
  pc.setTransform(720/627,0,0,720/627,0,0);
  pc.drawImage(bench,side*(station%2)+1,side*(station>>1)+1,side-2,side-2,0,0,627,627);
  const steel=grad(pc,178,132,416,336,metal);
  let value='',progressValue=0,label=names[station];
  if(station===0){
    const f=charge/18;
    // Move the mass inward and expose the ground coffee beneath it.
    pc.save();pc.translate(307,284);
    pc.beginPath();pc.arc(0,0,217,0,TAU);pc.clip();
    pc.rotate(crank*.14);pc.drawImage(bench,0,0,side,side,-307,-284,627,627);
    pc.globalAlpha=Math.min(1,f*1.55);
    const size=80+365*Math.sqrt(f);pc.drawImage(grind.canvas,-size/2,-size/2,size,size);pc.restore();
    const a=crank-.4;
    metalRod(307,284,a,214,36);
    circle(pc,307,284,39,steel);circle(pc,307,284,20,'#382315');circle(pc,307,284,15,steel);
    const x=307+214*Math.cos(a),y=284+214*Math.sin(a);
    circle(pc,x+5,y+12,46,'#10090577');
    const knob=pc.createRadialGradient(x-16,y-23,1,x,y,47);
    ['#c6905a','#804822','#502810','#1e0e05'].forEach((c,i)=>knob.addColorStop(i/3,c));
    circle(pc,x,y,45,knob);ring(x,y,51,3,'#f9d797');
    if(!active&&!complete){
      ring(307,284,244,5,'#ffe5ad',.16,1);
      pc.fillStyle='#ffe5ad';pc.fill(new Path2D('M395 487L395 526L430 521Z'));
    }
    value=charge.toFixed(1)+' g';progressValue=f;
  }else if(station===1){
    const f=sat(pressure/24);
    if(complete||f>0){
      pc.globalAlpha=complete?1:f;pc.drawImage(grind.canvas,128,53,360,360);pc.globalAlpha=1;
    }
    if(!complete){
      pc.save();pc.translate(309,232);pc.scale(1-f*.09,1-f*.09);
      circle(pc,6,11,181,'#190b04a6');
      circle(pc,0,0,178,grad(pc,-150,-141,130,170,metal));
      for(let i=0;i<27;i++)ring(0,0,95+i*3,1,'#3b2f251b');
      circle(pc,0,0,106,'#25150c');
      const cap=pc.createRadialGradient(-42,-51,8,0,0,104);
      ['#ac7243','#764427','#562b16','#1e0c04'].forEach((c,i)=>cap.addColorStop(i/3,c));
      circle(pc,0,0,101,cap);ring(0,0,76,2,'#eeb88470');
      pc.fillStyle='#f8d8a9';pc.font='bold 25px Georgia';pc.textAlign='center';pc.fillText('CAFFÈ',0,9);
      pc.restore();
      ring(309,232,195,11,'#100b07b0');ring(309,232,195,11,'#a3e0b0',-Math.PI/2+TAU*.5,TAU*.25);
      if(f)ring(309,232,195,6,'#ffda89',-Math.PI/2,TAU*f);
    }
    value=pressure.toFixed(1)+' kg';progressValue=f;
  }else if(station===2){
    const f=sat(volume/56),level=361-69*Math.sqrt(f);
    pc.save();pc.beginPath();pc.ellipse(302,289,197,40.5,0,0,TAU);pc.clip();
    const cremaColor=grad(pc,81,level,483,level+33,['#43200c','#b55e1e','#d48838','#773611','#42200b']);
    pc.fillStyle=cremaColor;pc.beginPath();pc.ellipse(302,level,197,33,0,0,TAU);pc.fill();
    pc.save();pc.clip();pc.globalAlpha=.79;
    pc.drawImage(wood,220,470,535,520,104,level-34,398,70);
    pc.restore();
    if(active||dripping>0){
      for(const x of [228,394]){
        pc.beginPath();pc.ellipse(x,level-5,19+7*Math.sin(motion*20),5,0,0,TAU);
        pc.strokeStyle='#ffe6aaaf';pc.lineWidth=2;pc.stroke();
      }
    }
    pc.restore();
    if(active||dripping>0)for(const x of [228,394]){
      const y=Math.min(319,level-5), w=(active?1:dripping/.45)*(6+1.2*Math.sin(x+motion*10));
      pc.fillStyle=grad(pc,x-w,0,x+w,0,volume<22?['#2c1002','#9c4919','#431903']:['#62310e','#e39848','#733007']);
      pc.beginPath();pc.moveTo(x-8,185);pc.bezierCurveTo(x-w,210,x-w,y-10,x-w*.7,y);
      pc.lineTo(x+w*.7,y);pc.bezierCurveTo(x+w,230,x+w,210,x+8,185);pc.fill();
    }
    progressValue=f;value=volume.toFixed(1)+' g';label='目标 36 g · '+brewTime.toFixed(1)+' s';
  }else{
    const px=277,py=290;
    pc.save();pc.beginPath();pc.arc(px,py,186,0,TAU);pc.clip();
    const f=sat(foam);
    if(foam>0){
      const vortex=pc.createRadialGradient(px+18,py-12,2,px,py,174);
      vortex.addColorStop(0,'#8c77578c');vortex.addColorStop(.32,'#e8dbc699');vortex.addColorStop(.65,'#fff9eeb0');vortex.addColorStop(1,'#d9cebd22');
      circle(pc,px,py,186,vortex);
    }
    for(let i=0;i<150;i++){
      const phi=i*2.4+motion*(1.2+depth*2),r=Math.sqrt(i/150)*179;
      ring(px,py,r,5,'rgba(255,254,236,'+(.07+.37*f)+')',phi,1.25);
      if(i<foam*200){
        const x=px+r*Math.cos(phi),y=py+r*Math.sin(phi),b=(2+i%8)*(1.05-depth*.78);
        circle(pc,x,y,b,'#a6997f55');circle(pc,x-1,y-1,b*.78,'#fffdf4bd');
      }
    }
    pc.restore();
    if(!complete){
      const h=178+depth*168;
      metalRod(360,h,-1.08,420,28);
      circle(pc,360,h,18,'#655e52');circle(pc,358,h,14,steel);
      if(active)for(let i=0;i<4;i++)ring(360,h,23+(i*13+motion*58)%51,3,'#fff9');
    }
    label='进气 '+Math.round(100*sat(foam))+'% · '+(depth<.42?'浅打':'旋涡');
    value=Math.round(temp)+' °C';progressValue=sat((temp-7)/67);
  }
  if($('metric').textContent!==label)$('metric').textContent=label;
  if($('reading').textContent!==value)$('reading').textContent=value;
  progress(progressValue);
}
function silencePrep(){
  cancelAnimationFrame(prepRAF);prepRAF=0;active=false;grip=null;dripping=0;sound(false);
}
function finishPrep(){
  silencePrep();complete=true;unlocked=Math.max(unlocked,station+1);
  batch[station]=[charge,pressure,volume,foam][station];
  if(station===3){batch.temp=temp;quality=.65+.35*sat(foam)*(temp>68?.6:1)}
  note(['18 克咖啡粉就绪，接下来压实粉床',pressure<12?'压得偏轻，萃取会更快':pressure>18?'压得偏紧，萃取会更慢':'粉床压实，准备萃取',
    volume<32?'这一杯偏浓，留给牛奶的空间更多':volume>40?'萃取量偏多，杯底颜色会更浅':'浓缩就绪，来打绵密奶泡',
    foam<.5?'进气较少，拉花时把奶缸放低':temp>68?'奶温偏高，试试缓慢落奶':'奶泡就绪，试试先混合再贴面画花'][station]);
  action.textContent='下一步 · '+tabs[station+1].textContent;
  tabs[station+1].disabled=false;drawPrep();
}
function prepFrame(t){
  prepRAF=0;
  if(!active&&!dripping)return;
  const dt=Math.max(0,Math.min(.06,(t-lastPrep)/1000));lastPrep=t;motion+=dt;
  if(station===0){
    if(autoGrip){crank+=dt*4.8;charge=Math.min(18,charge+dt*5.6)}
    if(charge>=18)return finishPrep();
  }else if(station===1){
    pressure=Math.min(24,pressure+dt*8.5);
    if(pressure>=24)return finishPrep();
  }else if(station===2){
    if(active){
      brewTime+=dt;
      volume+=dt*7.4*(1+(.025*(15-batch[1])));
      if(volume>=55)return finishPrep();
    }else{
      dripping=Math.max(0,dripping-dt);volume+=dt*dripping*9;
      if(!dripping)return finishPrep();
    }
  }else{
    if(autoGrip)depth=foam<.92?.2:.72;
    if(depth<.42)foam=Math.min(1.25,foam+dt*.51);
    temp+=dt*(depth<.42?6.3:10);
    if(temp>=74){temp=74;return finishPrep()}
  }
  drawPrep();prepRAF=requestAnimationFrame(prepFrame);
}
function startPrep(e,button=false){
  if(station===4||!ready||grip!==null||dripping||e.button!==0)return;
  if(complete){
    if(button)go(station+1);
    return;
  }
  if(station===2&&active){
    active=false;dripping=.45;action.textContent='收尾中…';sound(false);return;
  }
  if(e.pointerId>=0)e.currentTarget.setPointerCapture(e.pointerId);
  grip=e.pointerId;autoGrip=button;active=true;
  if(!button){
    const p=local(e);
    lastAngle=Math.atan2(p.y-284,p.x-307);
    if(station===3)depth=sat((p.y-158)/258);
  }
  if(station===2){action.textContent='停泵';note('点一下停泵 · 余滴约 1 g')}
  lastPrep=performance.now();sound(true);prepRAF=requestAnimationFrame(prepFrame);
}
let prepRect;
function local(e){
  if(!prepRect)prepRect=prep.getBoundingClientRect();
  return {x:(e.clientX-prepRect.left)*627/prepRect.width,y:(e.clientY-prepRect.top)*627/prepRect.height};
}
function stopPrep(e){
  if(grip!==e.pointerId)return;
  grip=null;
  if(station===2)return;
  silencePrep();
  if((station===1&&pressure>=5)||(station===3&&temp>=48))finishPrep();
  else if(station===1){pressure=0;drawPrep()}
  else if(station===3)note('继续按住加热 · 到 60–65°C 再松手');
}
prep.onpointermove=e=>{
  if(grip!==e.pointerId)return;
  const p=local(e);
  if(station===0){
    const a=Math.atan2(p.y-284,p.x-307);
    const da=Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle));lastAngle=a;
    if(da>0&&Math.hypot(p.x-307,p.y-284)>40){crank+=da;charge=Math.min(18,charge+da*18/(TAU*2.5))}
  }
  if(station===3)depth=sat((p.y-158)/258);
};
prep.onpointerdown=e=>startPrep(e);
action.onpointerdown=e=>startPrep(e,true);
for(const el of [prep,action]){
  el.onpointerup=stopPrep;
  el.onpointercancel=stopPrep;
}
// Space may be held in the same way as the on-screen control.
action.onkeydown=e=>{
  if(station===4||!['Space','Enter'].includes(e.code))return;
  e.preventDefault();
  if(!e.repeat)startPrep({pointerId:-1,button:0},true);
};
action.onkeyup=e=>{
  if(!['Space','Enter'].includes(e.code)||grip!==-1)return;
  e.preventDefault();stopPrep({pointerId:-1});
};
action.onclick=e=>{
  if(station===4&&(artClick||e.detail===0))toggle();
};
let artClick=false;
action.addEventListener('pointerdown',()=>{artClick=station===4},true);
function go(n){
  silencePrep();cancelAnimationFrame(artRAF);artRAF=0;running=false;pointer=null;station=n;complete=false;prepRect=null;
  tabs.forEach((b,i)=>{b.disabled=i>unlocked&&i!==4;b.setAttribute('aria-current',i===n)});
  $('prep').hidden=$('readout').hidden=n===4;
  $('board').hidden=$('patterns').hidden=n!==4;
  $('results').hidden=$('artControls').hidden=true;
  $('message').textContent='';
  if(n===4){enterArt();return}
  if(n===0){for(const k of Object.keys(batch))delete batch[k];unlocked=0;quality=1;
    tabs.forEach((b,i)=>b.disabled=i>0&&i<4);
  }
  charge=crank=volume=pressure=foam=motion=brewTime=0;depth=.22;temp=7;
  action.textContent=buttonLabels[n];note(prompts[n]);
  $('message').textContent=['转约两圈半 · 也可按住下方按钮','目标区间 12–18 kg · 松手确认','点一下启动，再点一次停泵','进气到 90% 后下拉 · 60–65°C 松手'][n];
  drawPrep();
}
tabs.forEach((el,i)=>el.onclick=()=>go(i));
window.addEventListener('resize',()=>{prepRect=null});
function leave(){
  if(station!==4){
    if(active||dripping){silencePrep();action.textContent=buttonLabels[station];drawPrep()}
  }else{if(running)toggle();if(pointer!==null)lift()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
window.addEventListener('blur',leave);
Promise.all([wood.decode(),jug.decode(),bench.decode()]).then(()=>{
  ready=true;action.disabled=false;go(0);
}).catch(()=>note('请完整解压咖啡游戏资源'));
