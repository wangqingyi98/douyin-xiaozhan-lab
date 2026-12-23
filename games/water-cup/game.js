'use strict';
const el = id => document.getElementById(id);
const svg = (id, d) => el(id).setAttribute('d', d);
const types = [['直筒杯',110,110], ['锥形杯',125,76], ['宽底杯',86,123]];
let turn=0, topR, baseR, duration, elapsed, last, playing, endTime, gap, best;
let audio, enabled=false;
try {
  const value=localStorage.getItem('cup-best-v1');
  if(value!==null && Number.isFinite(+value)) best=+value;
} catch {}
function record() {
  el('record').textContent='最佳 '+(best==null?'—':best.toFixed(1)+' mm');
}
record();
function tone(hz) {
  if(!enabled) return;
  const o=audio.createOscillator(), g=audio.createGain(), now=audio.currentTime;
  o.frequency.value=hz;
  o.connect(g).connect(audio.destination);
  g.gain.setValueAtTime(.08,now);
  g.gain.exponentialRampToValueAtTime(.001,now+.22);
  o.start(); o.stop(now+.23);
}
el('sound').onclick=()=>{
  if(!audio) {
    try {audio=new (window.AudioContext || window.webkitAudioContext)()}
    catch {el('audioLabel').textContent='无音频';return}
  }
  enabled=!enabled;
  if(enabled) audio.resume();
  tone(600);
  el('sound').setAttribute('aria-pressed',enabled);
  el('audioLabel').textContent=enabled?'声音':'静音';
  svg('signal',enabled?'M17 8Q21 12 17 16M20 5Q27 12 20 19':'M17 10L22 15M22 10L17 15');
};
function circles(id,count) {
  return Array.from({length:count},(_,i)=>{
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    el(id).append(c);
    c.setAttribute('r',2+i%4);
    return c;
  });
}
const bubbles=circles('bubbles',13), drops=circles('drops',20);
function place(c,x,y) {
  c.setAttribute('cx',x); c.setAttribute('cy',y);
}
function start() {
  const [name,t,b]=types[turn%types.length];
  topR=t; baseR=b;
  duration=turn===0?5900:3300+Math.random()*2400;
  turn++;
  elapsed=0; playing=true; last=performance.now();
  el('round').textContent='第 '+turn+' 杯  ·  '+name+'  /  '+(duration>5000?'慢速':duration>4000?'中速':'快速');
  svg('cup','M'+(200-t)+' 135H'+(200+t)+' L'+(200+b)+' 381 q0 24 -24 24 H'+(224-b)+' q-24 0 -24 -24Z');
  svg('shine','M'+(218-t)+' 157 l'+(t-b)*.62+' 152 m'+(t-b)*.08+' 20 l'+(t-b)*.08+' 20');
  el('ticks').replaceChildren();
  for(let i=1;i<10;i++) {
    const tick=document.createElementNS('http://www.w3.org/2000/svg','path');
    tick.setAttribute('d','M'+(290-(110-t)+(b-t)*i/10)+' '+(135+25*i)+'h-'+(i%2?9:19));
    el('ticks').append(tick);
  }
  el('title').innerHTML='水杯<em>极限</em>挑战';
  el('hint').textContent='越接近杯口越好，别让水溢出！';
  el('action').textContent='点一下停水';
  el('stream').style.display='';
  el('pool').setAttribute('rx',0);
  svg('mouth','M-10 5Q0 17 10 5');
  render(last);
}
// Constant inflow into a frustum. Radius cubed varies linearly with volume.
function height(f) {
  return topR===baseR?f:(Math.cbrt(baseR**3+(topR**3-baseR**3)*f)-baseR)/(topR-baseR);
}
function finish(now,over) {
  playing=false; endTime=now;
  gap=over?0:Math.max(0,Math.round(1200*(1-height(elapsed/duration)))/10);
  const improved=!over && (best==null || gap<best);
  if(improved) {best=gap;record();try{localStorage.setItem('cup-best-v1',best)}catch{}}
  document.body.classList.remove('close');
  el('stream').style.display='none';
  el('title').innerHTML=over?'<em>溢出啦！</em>':'还差 <em>'+gap.toFixed(1)+'</em> mm';
  el('hint').textContent=over?'下次早一点停水':(gap<=1?'极限手感！':gap<=5?'好险，刚刚好！':'停得稳，还能再满一点')+(improved?' · 新纪录':'');
  el('action').textContent='再来一杯';
  svg('mouth',over?'M-10 12Q0 -2 10 12':'M-13 3H13Q0 29 -13 3Z');
  tone(over?140:gap<=5?980:680);
}
function render(now) {
  const over=elapsed>=duration, age=playing?0:now-endTime;
  const h=height(Math.min(1,elapsed/duration)), y=405-h*270;
  const t=elapsed+age, amp=(playing?1:Math.exp(-age/330))*Math.min(1,(y-135)/8);
  const close=playing && y<180;
  document.body.classList.toggle('close',close);
  if(playing) {
    const jet='M200 66Q'+(200+Math.sin(t/80)*3)+' '+(y+66)/2+' 200 '+y;
    svg('jet',jet); svg('glint',jet);
    el('glint').setAttribute('transform','translate(-4 0)');
    if(close) svg('mouth','M-5 9A5 6 0 1 0 5 9A5 6 0 1 0 -5 9');
  }
  let wave='';
  for(let x=65;x<=335;x+=3) {
    const d=Math.abs(x-200);
    const a=(5*Math.sin(d*.093-t*.013)+3*Math.sin(x*.06+t*.009))*Math.exp(-d/105);
    wave+=(wave?'L':'M')+x+' '+(y+amp*(a+7*Math.exp(-d*d/170))).toFixed(1);
  }
  svg('fill',wave+'V420H65Z');svg('foam',wave);
  bubbles.forEach((c,i)=>{
    const p=(t/(1100+i*62)+i*.31)%1;
    place(c,200+Math.sin(i*73)*81+5*Math.cos(p*7+i),405-p*(405-y));
    c.style.opacity=h>.06?Math.sin(p*Math.PI):0;
  });
  drops.forEach((c,i)=>{
    const p=over?age/710:(t/440+i*.237)%1, sign=i%2?1:-1;
    const x=200+sign*(over?topR+p*(16+i*3):p*(20+i*2));
    const dy=over?390*p*p-(120+i*10)*p:(p*p-p)*(30+i*5);
    place(c,x,y+dy);
    c.style.opacity=over?(p<1 && dy<270?1-p:0):playing && h>.04?1-p:0;
  });
  if(over) el('pool').setAttribute('rx',Math.min(165,age*.23));
}
function advance(now) {
  if(playing) {
    elapsed+=Math.max(0,now-last);
    last=now;
    if(elapsed>=duration) finish(now,true);
  }
}
function frame(now) {
  if(!document.hidden && (playing || now-endTime<1500)) {
    advance(Math.max(now,last)); render(now);
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{last=performance.now()});
document.addEventListener('click',e=>{
  if(el('sound').contains(e.target)) return;
  const now=performance.now();
  if(playing) {
    advance(now);
    if(playing) finish(now,false);
    render(now);
  } else if(now-endTime>330) start();
});
document.addEventListener('keydown',e=>{
  if(e.code==='Space' && e.target!==el('sound')) {
    e.preventDefault();
    if(!e.repeat) el('action').click();
  }
});
start();requestAnimationFrame(frame);
