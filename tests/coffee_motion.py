"""Compare rapid pointer input in offline Chrome. Optional arguments are HTML paths."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel="chrome")
 for file in sys.argv[1:] or ['games/cappuccino/index.html']:
  page=b.new_page(viewport=dict(width=390,height=844),offline=True)
  page.on("pageerror",lambda e:print(e))
  page.goto(Path(file).resolve().as_uri())
  page.wait_for_function("ready")
  page.evaluate("""() => {if(typeof enterArt==='function'){go(4);setHeight(1)}else{reset(3);while(step<mixSteps)tick();shade();paint()}}""")
  rect=page.locator("#cup").bounding_box()
  page.mouse.move(rect['x']+.48*rect['width'],rect['y']+.59*rect['height'])
  page.mouse.down()
  print(file,page.evaluate("""async () => {
   const r=canvas.getBoundingClientRect(), stats=[];
   let start=performance.now();
   for(let i=0;i<120;i++){
    const t=await new Promise(requestAnimationFrame);
    if(i>=5)stats.push(t-start);
    start=t;
    for(let j=0;j<4;j++){
      const a=(i*4+j)*.195;
      canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:r.left+r.width*(.48+.18*Math.sin(a)),clientY:r.top+r.height*(.59+.14*Math.sin(1.7*a))}));
    }
   }
   stats.sort((a,b)=>a-b);
   return {fps:1000*stats.length/stats.reduce((a,b)=>a+b),p95:stats[109],over50ms:stats.filter(n=>n>50).length,amount}
  }"""))
  page.mouse.up()
  page.close()
 b.close()
