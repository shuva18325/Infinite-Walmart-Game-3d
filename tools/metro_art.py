"""mosaic name tablet + border, line map, ads, posters.  one sheet per use"""
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,random,io,base64,json,math,os,textwrap
H='/tmp/claude-0/s/477035594342/scratchpad/metro/'; B='/usr/share/fonts/truetype/'
import subprocess
fl=subprocess.run(['fc-list',':','file'],capture_output=True,text=True).stdout
def pick(*n):
    for q in n:
        for l in fl.splitlines():
            f=l.split(':')[0].strip()
            if q.lower() in f.lower(): return f
    return fl.splitlines()[0].split(':')[0]
SB=pick('LiberationSans-Bold.','DejaVuSans-Bold.'); SR=pick('LiberationSans-Regular','DejaVuSans.ttf'); SE=pick('LiberationSerif-Bold.','DejaVuSerif-Bold.'); MO=pick('LiberationMono-Bold.','DejaVuSansMono-Bold.'); print(SB,SE)
F=lambda f,s:ImageFont.truetype(f,s); r=random.Random(7); g=np.random.default_rng(3)
def mosaic(design,cell,seed):
    """design: small RGB image, one pixel per stone"""
    g=np.random.default_rng(seed); d=np.asarray(design.convert('RGB'),np.float32)/255; h,w=d.shape[:2]; o=np.zeros((h*cell,w*cell,3),np.float32); n=np.zeros((h*cell,w*cell,3),np.float32)
    j=1+g.normal(0,.10,(h,w,1)); t=np.clip(d*j+g.normal(0,.012,(h,w,3)),0,1); y,x=np.mgrid[0:h*cell,0:w*cell]; cy,cx=y//cell,x//cell; jx,jy=g.uniform(-.7,.7,(h,w)),g.uniform(-.7,.7,(h,w)); fx,fy=(x%cell)+.5-cell/2-jx[cy,cx],(y%cell)+.5-cell/2-jy[cy,cx]
    e=cell/2-1.0-np.maximum(abs(fx),abs(fy)); m=np.clip(e+.5,0,1)[...,None]; miss=(g.random((h,w))<.012)[cy,cx][...,None]; m=np.where(miss,0,m); grout=np.array([.40,.37,.32])*(1+.25*g.normal(0,1,(h*cell,w*cell,1))*.3); o=grout*(1-m)+t[cy,cx]*m
    tx,ty=g.normal(0,.05,(h,w)),g.normal(0,.05,(h,w)); n[...,0]=tx[cy,cx]*m[...,0]+np.where(e<1.2,np.sign(fx)*(abs(fx)>abs(fy))*.45,0); n[...,1]=ty[cy,cx]*m[...,0]-np.where(e<1.2,np.sign(fy)*(abs(fy)>=abs(fx))*.45,0); rough=(.80-.58*m[...,0]); return o,np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,rough])
def grime(o,seed,amt=.5):
    g=np.random.default_rng(seed); h,w=o.shape[:2]; q=lambda a,b:np.asarray(Image.fromarray((g.random((a,b))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC),np.float32)/255
    k=np.clip((q(5,9)*.6+q(24,40)*.4-.44)*3,0,1)*amt+np.clip((q(3,90)-.62)*2.4,0,1)*np.linspace(1,.3,h)[:,None]*amt*.8; return o*(1-k[...,None])+np.array([.10,.075,.045])*k[...,None]*.8
W,HH=230,62; im=Image.new('RGB',(W,HH),(26,78,160)); d=ImageDraw.Draw(im)
for i,c in enumerate(((52,30,20),(230,178,70),(230,178,70),(44,138,104),(44,138,104),(214,204,170))): d.rectangle((i,i,W-1-i,HH-1-i),outline=c)
f=F(SE,38); t='MARKET ST'; b=f.getbbox(t); L=Image.new('L',(W,HH),0); ImageDraw.Draw(L).text(((W-b[2]+b[0])/2-b[0],(HH-b[3]+b[1])/2-b[1]),t,font=f,fill=255); L=L.point(lambda v:255 if v>105 else 0); im.paste((252,247,228),(0,0),L)
for s in(12,W-13):
    for q in range(5): d.line((s-4+q,HH//2-abs(q-2)*0-4+abs(q-2)*2,s-4+q,HH//2+4-abs(q-2)*2),fill=(230,178,70))
tab=mosaic(im,7,1); W2=64; bd=Image.new('RGB',(W2,18),(26,78,160)); d=ImageDraw.Draw(bd)
for y,c in((0,(52,30,20)),(1,(230,178,70)),(2,(214,204,170)),(15,(214,204,170)),(16,(230,178,70)),(17,(52,30,20))): d.line((0,y,W2,y),fill=c)
for k in range(4): x=k*16; d.polygon([(x+8,4),(x+13,9),(x+8,14),(x+3,9)],fill=(44,138,104)); d.polygon([(x+8,6),(x+11,9),(x+8,12),(x+5,9)],fill=(230,178,70)); d.point((x,9),fill=(252,247,228)); d.point((x+15,9),fill=(252,247,228))
bor=mosaic(bd,8,2)
def paper(w,h,c): o=Image.new('RGB',(w,h),c); return o,ImageDraw.Draw(o)
def fit(d,t,f,s,box,fill,anchor='mm'):
    while F(f,s).getlength(t)>box[2]-box[0]: s-=2
    d.text(((box[0]+box[2])/2,(box[1]+box[3])/2),t,font=F(f,s),fill=fill,anchor=anchor)
P=[]
def poster(fn): o,d=paper(400,600,(230,224,204)); fn(o,d); P.append(o)
def p1(o,d): d.rectangle((0,0,400,600),fill=(20,46,84)); d.ellipse((60,80,340,360),fill=(232,184,60)); d.ellipse((110,130,290,310),fill=(20,46,84)); [d.line((200,220,200+118*math.cos(i*math.pi/6),220+118*math.sin(i*math.pi/6)),fill=(232,184,60),width=3) for i in range(12)]; d.line((200,220,200,120),fill=(240,235,215),width=9); d.line((200,220,262,252),fill=(240,235,215),width=9); fit(d,'YOUR TRAIN IS LATE',SB,60,(20,390,380,450),(240,235,215)); fit(d,'So is everyone on it.',SR,30,(20,455,380,500),(232,184,60)); fit(d,'MARKET STREET TRANSIT',MO,20,(20,550,380,580),(160,175,195))
def p2(o,d): d.rectangle((0,0,400,600),fill=(196,52,36)); d.polygon([(200,70),(350,330),(50,330)],fill=(240,232,206)); d.rectangle((188,160,212,255),fill=(28,24,22)); d.ellipse((186,272,214,300),fill=(28,24,22)); fit(d,'DO NOT BOARD',SB,64,(20,360,380,420),(240,232,206)); fit(d,'IF THE DRIVER WAVES',SB,46,(20,425,380,470),(240,232,206)); fit(d,'This has been a public notice.',SR,24,(20,520,380,560),(250,190,170))
def p3(o,d):
    d.rectangle((0,0,400,600),fill=(222,214,190)); d.rectangle((0,0,400,120),fill=(36,96,74)); fit(d,'LOST',SE,100,(20,10,380,110),(236,228,204)); d.rectangle((90,150,310,390),fill=(70,66,58)); d.ellipse((150,185,250,310),fill=(150,140,120)); d.ellipse((168,235,186,258),fill=(20,18,16)); d.ellipse((214,235,232,258),fill=(20,18,16)); d.polygon([(105,390),(140,322),(260,322),(295,390)],fill=(116,108,92)); q=o.crop((90,150,310,390)).filter(ImageFilter.GaussianBlur(9)).resize((44,48)).resize((220,240),Image.BICUBIC); o.paste(q,(90,150)); fit(d,'WENT TO BUY MILK',SB,40,(20,410,380,455),(30,28,24)); fit(d,'1997 - 1998 - 1999 - 2000',MO,26,(20,462,380,495),(120,40,30)); fit(d,'If seen, do not answer him.',SR,28,(20,510,380,560),(30,28,24))
def p4(o,d): d.rectangle((0,0,400,600),fill=(238,196,64)); [d.rounded_rectangle((60+i*100,150,140+i*100,300),14,fill=(28,42,66)) for i in range(3)]; [d.ellipse((78+i*100,90,122+i*100,140),fill=(28,42,66)) for i in range(3)]; d.rounded_rectangle((260,150,340,300),14,outline=(28,42,66),fill=(238,196,64),width=5); d.ellipse((278,90,322,140),outline=(28,42,66),fill=(238,196,64),width=5); fit(d,'LEAVE ONE SEAT EMPTY',SB,60,(20,340,380,400),(28,42,66)); fit(d,'It is taken.',SE,46,(20,410,380,470),(150,50,24)); fit(d,'COURTESY IS A RULE',MO,22,(20,545,380,580),(28,42,66))
for q in(p1,p2,p3,p4): poster(q)
sheet=Image.new('RGB',(1600,600)); [sheet.paste(p,(i*400,0)) for i,p in enumerate(P)]; a=np.asarray(sheet,np.float32)/255; a=a*(1+np.asarray(Image.fromarray((g.random((600,1600))*255).astype(np.uint8)),np.float32)[...,None]/255*.10-.05); a=grime(a,5,.55)
for i in range(4):                                                                         # folds, torn corners
    for _ in range(3): y=g.integers(40,560); a[y:y+2,i*400:(i+1)*400]*=.82
def sv(a,q,ss,n): f=io.BytesIO(); m=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); m.save(f,'AVIF',quality=q,speed=5,subsampling=ss); m.save(H+n+'.png'); print(n,m.size,len(f.getvalue())//1024,'KB'); return base64.b64encode(f.getvalue()).decode()
# strip for the cars: line map, cards
cards=Image.new('RGB',(2048,256),(228,222,204)); d=ImageDraw.Draw(cards)
d.rectangle((0,0,2048,124),fill=(236,232,218)); d.line((60,64,1980,64),fill=(18,60,130),width=14); ST=['HARBOR','CANAL','9TH','MARKET ST','AISLE 14','GARDEN CENTER','COLD CHAIN','RETURNS','LAST STOP']
for i,s in enumerate(ST): x=90+i*232; d.ellipse((x-17,47,x+17,81),fill=(255,255,255),outline=(20,20,20),width=5); d.text((x,30),s,font=F(SB,22),fill=(20,20,20),anchor='mm'); d.text((x,102),('02','','04','20','14','','B4','','__')[i],font=F(MO,20),fill=(140,40,30),anchor='mm')
AD=[((24,52,96),(240,220,150),'SAVE MONEY.','LIVE HERE.'),((178,40,30),(250,238,214),'LOST YOUR RECEIPT?','You may still leave.'),((236,190,60),(30,30,36),'HIRING NIGHTS','No one has ever quit.'),((40,92,70),(236,230,206),'FRESH TODAY','Still today.')]
for i,(b_,c_,t,u) in enumerate(AD): x=i*512; d.rectangle((x,128,x+508,256),fill=b_); fit(d,t,SB,58,(x+16,140,x+492,196),c_); fit(d,u,SR,34,(x+16,200,x+492,244),c_)
ca=grime(np.asarray(cards,np.float32)/255,9,.32)
json.dump(dict(tabc=sv(grime(tab[0],4,.30),58,'4:2:0','tab'),tabn=sv(tab[1],52,'4:4:4','tabn'),borc=sv(grime(bor[0],6,.2),58,'4:2:0','bor'),born=sv(bor[1],52,'4:4:4','born'),post=sv(a,54,'4:2:0','post'),card=sv(ca,56,'4:2:0','card')),open(H+'art.json','w'))
