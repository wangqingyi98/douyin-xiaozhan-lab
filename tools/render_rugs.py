"""Render original patterned pile, mud and suds textures offline (numpy, OpenCV, Pillow)."""
import numpy as np, cv2 as cv
from PIL import Image,ImageDraw
from pathlib import Path
import math
BASE=Path(__file__).resolve().parents[1]/'games'/'carpet-wash'
rng=np.random.default_rng(993)
W,H=800,1000
y,x=np.mgrid[:H,:W].astype('float32')
def grain(w,h=None):
    return cv.resize(rng.normal(size=(h or w,w)).astype('float32'),(W,H),interpolation=cv.INTER_CUBIC)
def save(name,a):
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(BASE/(name+'.webp'),quality=91,method=5)
def oval(cx,cy,a,b,c):
    d.ellipse((cx-a,cy-b,cx+a,cy+b),fill=c)
def poly(p,c): d.polygon(p,c)
def frame(p,rad,c): d.rounded_rectangle((p,p,W-p,H-p),rad,c)
cream='#ffebbe'
navy='#112f39'
orange='#ff8824'
teal='#027e78'
pink='#ff715a'
jade='#52c59b'
def tiger():
    for i,c in enumerate([navy,orange,cream,teal,navy]):
        frame([0,10,19,37,81][i],22,c)
    for side in [0,1]:
        for j in range(12):
            a=66+j*61
            oval(a,56+side*888,13,12,cream)
        for j in range(14):
            oval(57+side*686,110+j*60,12,13,cream)
    for i in range(16):
        a=i*math.pi/8
        def polar(r,t):return (400+int(r*math.sin(t)),503+int(r*1.27*math.cos(t)))
        poly([polar(60,a),polar(304,a-.085),polar(304,a+.085)],'#17525a')
    for i in (-1,1):
        for j in (-1,1):
            for k in range(3):
                a=.22+k*.43
                def leaf(t,s):return (400+i*(95+math.sin(a)*t+s*math.cos(a)),500+j*(143+math.cos(a)*t-s*math.sin(a)))
                poly([leaf(0,0),leaf(87,39),leaf(172,29),leaf(242,0),leaf(158,-33),leaf(80,-27)],jade if k!=1 else teal)
                poly([leaf(0,0),leaf(210,0),leaf(61,12)],navy)
        for j in [-1,1]:
            cx=400+i*255;cy=500+j*345
            poly([(cx-34,cy),(cx-9,cy-9),(cx,cy-49),(cx+10,cy-8),(cx+34,cy),(cx+9,cy+9),(cx,cy+49),(cx-10,cy+8)],orange)
        for r,c in [(93,navy),(81,cream),(68,orange),(49,navy),(29,pink)]:
            oval(400+i*189,345,r,r,c)
    for a,b,c in [(290,261,navy),(276,247,cream),(270,230,orange)]: oval(400,502,a,b,c)
    for i in (-1,1):
        def sym(p,c):poly([(400+i*a,b) for a,b in p],c)
        sym([(38,275),(109,284),(80,350)],navy)
        for j in range(3):
            h=421+j*62
            sym([(248,h-22),(145+j*4,h+6),(265,h+22)],navy)
        oval(400+i*120,454,44,20,cream)
        oval(400+i*114,505,24,32,navy)
        oval(393+i*114,494,7,9,cream)
    oval(400,648,85,73,navy)
    oval(400,671,54,36,pink)
    for i in (-1,1):
        oval(400+i*72,602,105,72,navy)
        oval(400+i*72,595,105,70,cream)
        for u,v in [(80,592),(104,618),(126,591)]:oval(400+i*u,v,6,6,navy)
        for j in range(3):
            d.line([(400+i*143,605+j*9),(400+i*263,575+j*41)],fill=navy,width=8)
    poly([(350,547),(450,547),(400,597)],navy)
    oval(400,546,51,15,navy)
    poly([(366,274),(434,274),(400,394)],navy)
    for j in (-1,1):
        for k in range(3):
            cx=400+99*(k-1);cy=500+j*341
            poly([(cx-34,cy),(cx,cy-42),(cx+34,cy),(cx,cy+42)],cream)
            oval(cx,cy,14,17,pink)
def kilim():
    red='#b52324'
    for m,c in [(0,navy),(14,cream),(25,red),(79,cream),(89,navy),(110,'#d74727')]:frame(m,12,c)
    def diamond(cx,cy,w,h,c):poly([(cx-w,cy),(cx,cy-h),(cx+w,cy),(cx,cy+h)],c)
    for j in (0,1):
        for k in range(14):
            diamond(49+54*k,52+j*896,24,23,cream)
            diamond(49+54*k,52+j*896,11,12,teal)
        for k in range(16):
            diamond(52+j*696,122+50*k,22,23,cream)
            diamond(52+j*696,122+50*k,10,12,navy)
    def star(cx,cy,r):
        for s,c in [(1,navy),(.91,cream),(.82,teal),(.66,navy),(.53,orange),(.4,red),(.28,cream),(.14,navy)]:
            poly([(cx+int(math.cos(i*math.pi/8)*s*r*(.65 if i%2 else 1)),cy+int(math.sin(i*math.pi/8)*s*r*(.65 if i%2 else 1))) for i in range(16)],c)
    for j in range(2):
        for k in range(2):star(200+j*400,203+k*594,84)
    for r,c in [(278,cream),(261,navy),(232,'#0d706e'),(214,navy)]:diamond(400,500,r,int(1.36*r),c)
    star(400,500,198)
    for j in [-1,1]:
        for k in [-1,1]:
            star(400+j*232,500+k*144,49)
        star(400,500+j*251,47)
        star(400,500+j*341,23)
# directional tuft clusters, self-shadow and flyaway fibres
n=grain(800,1000)
pile=cv.GaussianBlur(n,(3,7),.55,sigmaY=1.6)
tuft=grain(255,230)
light=1+.045*grain(15)+.058*tuft+.12*n+.27*(pile-np.roll(pile,2,0))+.035*np.sin(x*1.4+y*.1)
light*=1-.18*np.exp(-np.minimum.reduce([x,y,W-1-x,H-1-y])/7)
for name,draw in [('tiger',tiger),('kilim',kilim)]:
    im=Image.new('RGB',(W,H))
    d=ImageDraw.Draw(im)
    draw()
    a=cv.remap(np.asarray(im),x+2*grain(340)+1.7*n,y+3*tuft+1.6*n,cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT)
    save(name,(a+5.)*light[:,:,None])
mud=.57*grain(6,9)+.37*grain(19)+.24*grain(47)+.14*grain(141)+.12*n
for i in range(64):
    cx,cy=rng.uniform(0,W),rng.uniform(0,H)
    r=rng.uniform(12,103)
    mud+=np.exp(-((x-cx)**2+(y-cy)**2)/r**2)*rng.uniform(.35,1.3)
alpha=np.clip(.72+mud*.34,.27,.995)
dirt=grain(26)*11+grain(115)*5+grain(4)*10+np.clip(-mud,-1,1)*22
rgb=(np.array([110,78,48])+dirt[:,:,None])*(light[:,:,None]*.84+.14)
rgb+=np.clip((mud-np.roll(mud,3,0))*53,-32,34)[:,:,None]
save('silt',np.dstack([rgb,alpha*255]))
foam=grain(31)*.48+grain(77)*.22+grain(210)*.17+n*.08
v=225+foam*28+(foam-np.roll(foam,5,0))*30
foamimg=Image.fromarray(np.clip(np.dstack((v-8,v+3,v+9)),0,255).astype('uint8'))
d=ImageDraw.Draw(foamimg,'RGBA')
for _ in range(27000):
    cx,cy=rng.integers(0,W),rng.integers(0,H)
    r=int(1+rng.exponential(2.3))
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(122,172,181,48),outline=(252,255,255,171))
    if r>2:oval(cx-r//3,cy-r//3,1,1,'white')
save('suds',np.asarray(foamimg))
