# paint masks for the lift gate: R black paint, G bare scratches, B rust runs.  2.5 m x 2.72 m
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import random,math
W,H=2048,2228; K=W/2.5; X=lambda x:(x+1.25)*K; Y=lambda z:(2.72-z)*K
F=lambda s:ImageFont.truetype('../room/poster.ttf',s)
def text(im,t,z0,z1,w=1.62):
    f=F(600); b=f.getbbox(t); L=Image.new('L',(b[2]-b[0]+20,b[3]-b[1]+20),0); ImageDraw.Draw(L).text((10-b[0],10-b[1]),t,font=f,fill=255)
    tw,th=int(w*K),int((z1-z0)*K); L=L.resize((tw,th),Image.LANCZOS); d=ImageDraw.Draw(L)
    n=0;x=0
    f2=F(600); tot=f2.getlength(t)
    for ch in t:                                   # stencil bridges
        cw=f2.getlength(ch)/tot*tw
        if ch!=' ': d.rectangle((x+cw*.5-th*.022,0,x+cw*.5+th*.022,th) if ch in 'OAURPSNK' else (x,th*.48,x+cw,th*.53),fill=0) if ch in 'OPARUEKS' else None
        x+=cw
    im.paste(255,(int(X(0)-tw/2),int(Y(z1))),L)
def chev(im,z0,z1,x0=-1.25,x1=1.25,p=.30):
    d=ImageDraw.Draw(im)
    a=x0-1
    while a<x1+1:
        d.polygon([(X(a),Y(z0)),(X(a+p/2),Y(z0)),(X(a+p/2+(z1-z0)),Y(z1)),(X(a+(z1-z0)),Y(z1))],fill=255); a+=p
def seam(x):                                       # tooth profile, shared with gate.py
    p=.3125; u=((x+1.25)%p)/p
    return 1.235+.135*(1 if .10<=u<=.40 else 0 if u>=.5 else (u/.10 if u<=.10 else (.5-u)/.10))
def make(name,up,lo,seed,claw,arrow=False):
    r=random.Random(seed); k=Image.new('L',(W,H),0); text(k,up,1.90,2.44); text(k,lo,.56,1.08,1.62 if len(lo)>6 else 1.3); chev(k,.10,.40)
    d=ImageDraw.Draw(k)
    pts=[(X(-1.25+i*.01),Y(seam(-1.25+i*.01))) for i in range(251)]; d.line(pts,fill=255,width=int(.075*K),joint='curve')
    if arrow:
        for s in (-1,1): d.polygon([(X(s*.62-.09),Y(1.60)),(X(s*.62+.09),Y(1.60)),(X(s*.62),Y(1.52))],fill=0)
    g=Image.new('L',(W,H),0); d=ImageDraw.Draw(g)
    for _ in range(260):
        x,y=r.random()*W,r.random()*H; a=r.gauss(0,.5)+(0 if r.random()<.5 else 1.5); l=r.expovariate(1/70); d.line((x,y,x+l*math.cos(a),y+l*math.sin(a)),fill=r.randint(60,220),width=r.choice((1,1,2)))
    if claw:                                       # something tried to get in
        for cx,cz,n,L,a in claw:
            for i in range(n):
                x=X(cx)+i*.052*K+r.gauss(0,5); y=Y(cz)+r.gauss(0,16); l=L*K*r.uniform(.75,1.1); q=[]
                for t in range(24): q.append((x+l*math.sin(a)*t/23+math.sin(t*.4+i)*4,y+l*math.cos(a)*t/23))
                for t in range(23): d.line(q[t]+q[t+1],fill=255,width=int(3+8*math.sin(math.pi*(t+1)/24)))
    g=g.filter(ImageFilter.GaussianBlur(.8))
    b=Image.new('L',(W,H),0); d=ImageDraw.Draw(b)
    for z in (2.60,1.80,1.47,1.16,.50,.045):
        for i in range(17):
            x=X(-1.17+i*.14625)
            if r.random()<.7:
                l=r.uniform(.04,.34)*K
                for t in range(int(l)): 
                    w=5*(1-t/l)+1; d.line((x-w+math.sin(t*.05)*2,Y(z)+t,x+w+math.sin(t*.05)*2,Y(z)+t),fill=int(210*(1-t/l)**.7))
    b=b.filter(ImageFilter.GaussianBlur(3))
    Image.merge('RGB',(k,g,b)).save(name)
make('front.png','OPEN AT YOUR','OWN RISK',4,[(-.95,1.06,4,.62,.22),(.35,2.35,4,.5,-.3),(.62,.98,3,.45,.1),(-.35,.62,4,.4,.35)])
make('back.png','LOOK FIRST','THEN OPEN',9,None)
a=Image.open('front.png').resize((700,761)); c=Image.open('back.png').resize((700,761)); S=Image.new('RGB',(1400,761)); S.paste(a,(0,0)); S.paste(c,(700,0)); S.save('art.jpg')
