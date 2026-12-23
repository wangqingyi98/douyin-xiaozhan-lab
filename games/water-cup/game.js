'use strict';
const el = id => document.getElementById(id);
const svg = (id, d) => el(id).setAttribute('d', d);
// Each profile gives the inner radius from rim to base at equal vertical intervals.
const types = [
  ['直筒杯',[110,110]],
  ['蜂蜜葫芦',[70,68,106,110,78,65,98,125,122,88]],
  ['沙漏杯',[124,117,93,66,55,66,93,117,124]],
  ['泡泡塔',[85,117,77,122,80,126,88]],
  ['魔法药瓶',[59,59,61,97,123,130,126,110,83]],
  ['飞碟杯',[101,93,76,83,131,116,82,92]],
  ['锥形杯',[125,76]],
  ['宽底杯',[86,123]]
];
const chooser=el('chooser');
for(const [name] of types) chooser.add(new Option(name));
let turn=0, shape=0, topR, duration, elapsed, last, playing, endTime, gap, best;
let radii, volume;
function buildProfile(points) {
  radii=Array.from({length:271},(_,i)=>{
    const x=i*(points.length-1)/270;
    const j=Math.min(Math.floor(x),points.length-2);
    const f=points.length===2?x:(1-Math.cos((x-j)*Math.PI))/2;
    const r=points[j]+(points[j+1]-points[j])*f;
    return r-(i>253 ? 17-Math.sqrt(289-(i-253)**2) : 0);
  });
  topR=radii[0];
  // Integrate slices upwards. Pi cancels when converting to volume fraction.
  volume=[0];
  for(let i=270;i>0;i--) {
    const a=radii[i], b=radii[i-1];
    volume.push(volume.at(-1)+(a*a+a*b+b*b)/3);
  }
  const edge=(side,idx,inset=0)=>[200+side*(radii[idx]-inset),135+idx].join(' ');
  const ids=Array.from({length:271},(_,i)=>i);
  svg('cup','M'+ids.map(i=>edge(1,i)).join('L')+'L'+ids.reverse().map(i=>edge(-1,i)).join('L')+'Z');
  const stroke=(from,to)=>'M'+ids.filter(i=>i>=from&&i<=to).map(i=>edge(-1,i,16)).join('L');
  svg('shine',stroke(21,137)+stroke(164,189));
  el('mark').setAttribute('d','M'+(200-topR-10)+' 135h'+(2*topR+20));
  el('arrows').setAttribute('d','M'+(175-topR)+' 127l13 8 -13 8Z M'+(225+topR)+' 127l-13 8 13 8Z');
}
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
function start(index=turn===0?0:(shape+1)%types.length) {
  shape=index;
  chooser.selectedIndex=index;
  const [,points]=types[index];
  buildProfile(points);
  duration=turn===0?5900:3300+Math.random()*2400;
  turn++;
  elapsed=0; playing=true; last=performance.now();
  el('round').textContent='第 '+turn+' 杯  ·  '+(duration>5000?'慢速':duration>4000?'中速':'快速');
  el('ticks').replaceChildren();
  for(let i=1;i<10;i++) {
    const tick=document.createElementNS('http://www.w3.org/2000/svg','path');
    tick.setAttribute('d','M'+(190+radii[25*i])+' '+(135+25*i)+'h-'+(i%2?9:19));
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
// Invert cumulative volume to get height under constant inflow.
function height(f) {
  if(f<=0 || f>=1) return f<=0?0:1;
  const target=f*volume[270];
  let lo=0, hi=270;
  while(hi-lo>1) {
    const mid=(lo+hi)>>1;
    if(volume[mid]<target) lo=mid;
    else hi=mid;
  }
  return (lo+(target-volume[lo])/(volume[hi]-volume[lo]))/270;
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
    const dy=over?390*p*p-(120+i*10)*p:(p*p-p)*(30+i*5);
    const x=200+sign*(over?Math.max(topR+p*(16+i*3),radii[Math.min(270,Math.max(0,Math.round(dy)))]+5):p*(20+i*2));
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
  if(chooser.contains(e.target)||el('sound').contains(e.target)) return;
  const now=performance.now();
  if(playing) {
    advance(now);
    if(playing) finish(now,false);
    render(now);
  } else if(now-endTime>330) start();
});
document.addEventListener('keydown',e=>{
  if(e.code==='Space' && e.target!==el('sound') && e.target!==chooser) {
    e.preventDefault();
    if(!e.repeat) el('action').click();
  }
});
chooser.onchange=()=>{start(chooser.selectedIndex);chooser.blur()};
start();requestAnimationFrame(frame);
