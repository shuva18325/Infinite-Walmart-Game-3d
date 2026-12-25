# paint masks for the lift gate: R black paint, G bare scratches, B rust runs.  2.5 m x 2.72 m
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
import random,math
W,H=2400,2176; K=W/3.0; X=lambda x:(x+1.5)*K; Y=lambda z:(2.72-z)*K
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
def make(name,a,b,seed,claw):
    r=random.Random(seed); k=Image.new('L',(W,H),0)
    for (t,z0,z1,w) in a: text(k,t,z0,z1,w)
    chev(k,.12,.42,-1.5,1.5); chev(k,2.40,2.58,-1.5,1.5,.24)
    g=Image.new('L',(W,H),0); d=ImageDraw.Draw(g)
    for _ in range(300):
        x,y=r.random()*W,r.random()*H; an=r.gauss(0,.5)+(0 if r.random()<.5 else 1.5); l=r.expovariate(1/70); d.line((x,y,x+l*math.cos(an),y+l*math.sin(an)),fill=r.randint(60,220),width=r.choice((1,1,2)))
    for cx,cz,n,L,an in claw or ():
        for i in range(n):
            x=X(cx)+i*.052*K+r.gauss(0,5); y=Y(cz)+r.gauss(0,16); l=L*K*r.uniform(.75,1.1); q=[(x+l*math.sin(an)*t/23+math.sin(t*.4+i)*4,y+l*math.cos(an)*t/23) for t in range(24)]
            for t in range(23): d.line(q[t]+q[t+1],fill=255,width=int(3+8*math.sin(math.pi*(t+1)/24)))
    g=g.filter(ImageFilter.GaussianBlur(.8)); m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    for z in (2.66,2.34,1.02,.48,.05):
        for i in range(20):
            x=X(-1.44+i*.1516)
            if r.random()<.7:
                l=r.uniform(.05,.42)*K
                for t in range(int(l)): w=5*(1-t/l)+1; d.line((x-w+math.sin(t*.05)*2,Y(z)+t,x+w+math.sin(t*.05)*2,Y(z)+t),fill=int(210*(1-t/l)**.7))
    Image.merge('RGB',(k,g,m.filter(ImageFilter.GaussianBlur(3)))).save(name)
make('front.png',[('SAFETY LOBBY',.56,.92,2.5)],None,4,[(-1.25,1.9,4,.7,.2),(.5,.98,4,.5,-.25),(1.0,2.2,3,.5,.15)])
make('back.png',[('ONE DOOR AT A TIME',.56,.92,2.6)],None,9,None)
a=Image.open('front.png').resize((750,680)); c=Image.open('back.png').resize((750,680)); S=Image.new('RGB',(1500,680)); S.paste(a,(0,0)); S.paste(c,(750,0)); S.save('art.jpg')
