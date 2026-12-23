"""Tailor and distress the Rocketbox texture sheets. usage: people_textures.py <avatars_dir> <out_dir> [ids]"""
import sys,os,glob,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFilter,ImageFont
from scipy.ndimage import gaussian_filter as G
AV,OUT=sys.argv[1:3]; ONLY=sys.argv[3:]; S=1024
def tga(a,k,mode='RGB'):
    f=glob.glob(f'{AV}/*/{a}/Textures/*_{k}.tga'); return np.asarray(Image.open(f[0]).convert(mode).resize((S,S),Image.LANCZOS)).astype(np.float32)/255 if f else None
Y,X=np.mgrid[0:S,0:S].astype(np.float32)*1000/S                # work in the 0-1000 layout grid
def noise(beta,seed,lo=0):
    g=np.random.default_rng(seed); f=np.fft.fftfreq(S)*S; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1; s=np.fft.ifft2(np.fft.fft2(g.standard_normal((S,S)))*np.where(k<lo,0,k**(-beta/2))).real; return ((s-s.mean())/s.std()).astype(np.float32)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
L=lambda c:(c*[.3,.57,.13]).sum(-1)
def blob(x,y,rx,ry,p=2): return np.clip(1-(np.abs((X-x)/rx)**p+np.abs((Y-y)/ry)**p),0,1)
def mix(c,col,m): return c*(1-m[...,None])+(np.array(col,np.float32) if not hasattr(col,'shape') or np.ndim(col)<3 else col)*m[...,None]
def draw(fn,blur=0):
    im=Image.new('L',(S*2,S*2)); d=ImageDraw.Draw(im); k=S*2/1000; fn(d,k,im); im=im.resize((S,S),Image.LANCZOS)
    a=np.asarray(im.filter(ImageFilter.GaussianBlur(blur)) if blur else im).astype(np.float32)/255; return a
FACE=~((Y>590)&(X<128+(Y-600)*.44)|(X<360)&(Y>832))                 # skin island, not teeth / eyeball
def drain(c,a,tone=(.80,.84,.80),veins=.35,seed=1,mask=None):
    l=L(c)[...,None]; d=c*(1-a)+(l*.93+.07)*np.array(tone)*a; v=np.abs(noise(2.0,seed,3)); v=np.clip(1-v*9,0,1)*sm(-.2,1,noise(2.6,seed+1)); v=G(v,1)
    d=d*(1-v[...,None]*veins*np.array([.62,.42,.30])); b=noise(2.4,seed+2); d=d*(1-np.clip(b-.4,0,2)[...,None]*a*.2*np.array([.55,1,.8])); m=(mask if mask is not None else FACE).astype(np.float32); return mix(c,d,m)
def hollow(c,s=.8,col=(.05,.03,.035)):                         # sunken eyes, cheeks and temples
    for x in(430,570): c=mix(c,col,G(blob(x,283,72,56),6)**.9*s); c=mix(c,col,sm(0,.5,blob(x,280,38,22))*s*.6)
    for x in(365,635): c=mix(c,(.13,.10,.10),blob(x,385,44,75)*s*.35)
    return mix(c,(.10,.05,.06),blob(500,404,64,16)*s*.5)
def eye(c,kind):
    r=np.hypot(X-262,Y-930); isl=(X>195)&(X<355)&(Y>835)
    if kind=='black': n=c*0+np.array([.012,.01,.012])
    elif kind=='milk': n=mix(c*0+np.array([.80,.80,.74]),(.62,.66,.64),sm(24,16,r)); n=mix(n,(.42,.10,.08),np.clip(1-np.abs(noise(1.6,8,8))*7,0,1)*sm(22,60,r)*.7)
    elif kind=='pin': n=mix(c*0+np.array([.90,.88,.82]),(.55,.62,.62),sm(20,17,r)); n=mix(n,(.2,.25,.26),sm(20,18,r)*sm(14,18,r)); n=mix(n,(.01,.01,.01),sm(4.6,3.4,r)); n=mix(n,(.55,.12,.09),np.clip(1-np.abs(noise(1.6,8,8))*8,0,1)*sm(24,60,r)*.6)
    return mix(c,n,isl.astype(np.float32))
def grin(c,w=1.0,teeth=True):                                  # the mouth goes on further than a mouth should
    def curve(d,k,im):
        for s in(-1,1): d.line([((500+s*x*w)*k,y*k) for x,y in[(0,409),(40,407),(70,397),(98,378),(118,352)]],fill=255,width=int(9*k),joint='curve')
    m=draw(curve,3); c=mix(c,(.16,.05,.05),np.clip(draw(curve,16)*1.6,0,1)*.55); c=mix(c,(.045,.012,.012),np.clip(m*1.5,0,1))
    for s in(-1,1): c=mix(c,(.30,.13,.11),blob(500+s*118*w,346,17,26)*.6)
    return c
def cloth(seed,wx=3.1):                                        # woven gauze
    a=(np.sin(X*wx*2+noise(1.8,seed)*.9)*.5+.5)*(np.sin(Y*wx*2+noise(1.8,seed+1)*.9)*.5+.5); f=noise(1.9,seed+2); g=np.sin((Y+noise(2.6,seed+3)*7+X*.035)*.36); return .80+.10*f*.6+.13*g*.5-.16*(a>.62),g
def bandage(c,n,y0=212,y1=332,stain=1):
    e=noise(1.8,31)*4; m=sm(y0-3,y0+3,Y+e)*sm(y1+3,y1-3,Y+e+16*np.abs(np.sin(X*.006)))*(Y<560); t,g=cloth(33); col=t[...,None]*np.array([.80,.76,.65]); col=col*(1-np.clip(noise(2.4,36)-.3,0,2)[...,None]*np.array([.12,.17,.25]))
    c=mix(c,(.05,.04,.04),np.clip(G(m,7)-m,0,1)*1.4)
    for x in(430,570):
        s=np.clip(blob(x,284,66,58)**.6+noise(2.0,38)*.16,0,1)*stain; col=mix(col,(.20,.045,.03),sm(.25,.8,s)); col=mix(col,(.06,.015,.012),sm(.72,1,s))
        run=blob(x+3,345,9,62)*stain; c=mix(c,(.17,.03,.025),run*.9*(1-m))
    c=mix(c,col,m); h=g*.9+noise(1.4,39)*.2; nx=-(np.roll(h,-1,1)-np.roll(h,1,1))*.22; ny=(np.roll(h,-1,0)-np.roll(h,1,0))*.22
    n=n.copy(); n[...,0]=n[...,0]*(1-m)+(nx*.5+.5)*m; n[...,1]=n[...,1]*(1-m)+(ny*.5+.5)*m; n[...,2]=n[...,2]*(1-m)+.95*m; return c,n
def erase(c,n,hair=False):                                     # skin grown over everything a face is for
    tone=c[int(.20*S):int(.215*S),int(.46*S):int(.54*S)].mean((0,1)); m=sm(0,.35,blob(500,320,172,178,2.6)); skin=(1+noise(.9,51)*.022+noise(2.4,52)*.035)[...,None]*tone
    skin=skin*(1-blob(500,300,150,30)[...,None]*.10)*(1-np.clip(blob(430,284,46,22)+blob(570,284,46,22)+blob(500,408,62,12),0,1)[...,None]*.16); c=mix(c,skin,m); isl=((X<355)&(Y>590)&(Y>590)).astype(np.float32)*(~FACE); c=mix(c,tone*.9,isl)
    n=n.copy(); f=noise(.9,53)*.02+.5
    for i in(0,1): n[...,i]=n[...,i]*(1-m)+f*m
    return c,n
TORSO=(X>306)&(X<694)&(Y<560)|(X>318)&(X<682)&(Y>=560)&(Y<925)
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; font=lambda s:ImageFont.truetype(FONT,int(s)) if os.path.exists(FONT) else ImageFont.load_default(int(s))
def spark(d,x,y,r,k,flip=False):
    for i in range(6):
        a=i*np.pi/3+np.pi/6; p=[(x+np.cos(a+o)*q*r,y+np.sin(a+o)*q*r) for q,o in[(.30,-.22),(1,-.10),(1,.10),(.30,.22)]]; d.polygon([(u*k,v*k) for u,v in p],fill=255)
def vest(c,col=(.045,.115,.30),v=True,tag='JO',back='HOW MAY I\nHELP YOU?',hi=None,neck=(500,655)):
    l=L(c); m=TORSO.astype(np.float32)*(l>.02)
    if v:
        cut=draw(lambda d,k,im:d.polygon([(448*k,455*k),(552*k,455*k),(556*k,540*k),(neck[0]*k,neck[1]*k),(444*k,540*k)],fill=255),1); m=m*(1-cut)
    ref=np.median(l[TORSO&(l>.05)]); f=np.clip(l/ref,.25,1.5)**1.15; weave=1+(np.sin(X*3.4)*np.sin(Y*3.4))*.035
    c=mix(c,(f*weave)[...,None]*np.array(col),m)
    if v: rim=np.clip(G(cut,4)*(1-cut)*3,0,1)*(Y>470); c=mix(c,(.85,.62,.12),(rim>.55)*m*.9)
    zip_=((np.abs(X-500)<2.6)&(Y>neck[1])&(Y<900)); c=mix(c,(.55,.55,.52),zip_*m*(.6+.4*(np.sin(Y*3)>0)))
    for x in(400,600): c=mix(c,(.02,.04,.10),((np.abs(Y-775)<2)&(np.abs(X-x)<42)|(np.abs(np.abs(X-x)-42)<1.4)&(Y>775)&(Y<855))*m*.8)
    if hi:
        for y in(640,790,120,280): c=mix(c,(.82,.82,.74),((np.abs(Y-y)<15)*m)*.95); c=mix(c,hi,((np.abs(np.abs(Y-y)-19)<4)*m))
    if back:
        def b(d,k,im):
            t=Image.new('L',(int(260*k),int(200*k))); q=ImageDraw.Draw(t); q.multiline_text((130*k,40*k),back,font=font(31*k),fill=255,anchor='ma',align='center'); spark(q,130,150,34,k); im.paste(t.rotate(180),(int(370*k),int(110*k)))
        c=mix(c,(.88,.64,.14),draw(b)*m*(.72+.28*sm(-.8,.2,noise(1.2,61))))
    if tag:
        def t(d,k,im): d.rounded_rectangle((536*k,648*k,592*k,684*k),4*k,fill=255)
        def w(d,k,im): d.text((564*k,671*k),tag,font=font(16*k),fill=255,anchor='mm'); d.rectangle((539*k,651*k,589*k,659*k),fill=170)
        c=mix(c,(.86,.85,.80),draw(t)); c=mix(c,(.05,.10,.25),draw(w))
        c=mix(c,(.88,.64,.14),draw(lambda d,k,im:spark(d,437,666,16,k)))
    return c
def filth(c,a,seed,hem=True):
    n=noise(3.0,seed); s=np.clip(n-.35,0,2)*a*(.8+.2*noise(1.6,seed+7)); c=c*(1-s[...,None]*np.array([.24,.32,.42])); d=sm(1.25,1.6,noise(2.7,seed+1)+.12*noise(1.2,seed+9))*a*.7; c=mix(c,(.10,.03,.02),np.clip(d,0,.8))
    if hem: c=c*(1-(sm(780,980,Y)*.35*a)[...,None])
    return c
def skinmask(c): r,g,b=c[...,0],c[...,1],c[...,2]; return G(((r>.35)&(r>g*1.12)&(g>b*1.02)&(r-b>.10)&((Y>640)|(X<340)|(X>660))).astype(np.float32),2)
def grey(c,f): return L(c)[...,None]*np.array(f)
P={}
def person(id,src): 
    def d(fn): P[id]=(src,fn); return fn
    return d
@person('stocker','Male_Adult_08')
def _(b,bn,h,hn):
    b=drain(b,.72,seed=3,mask=skinmask(b)); b=mix(b,L(b)[...,None]*np.array([.80,.82,.84]),np.where(TORSO,0.,.62)); b=vest(b,tag='DALE'); b=filth(b,.8,71); h=drain(h,.74,seed=5); h=hollow(h,.55); h,hn=bandage(h,hn); return b,bn,h,hn
@person('greeter','Business_Male_07')
def _(b,bn,h,hn):
    b=drain(b,.6,(.88,.86,.80),seed=7,mask=skinmask(b)); b=vest(b,tag='EARL'); b=filth(b,.35,73); h=drain(h,.55,(.90,.87,.80),.25,9); h=hollow(h,.45); h=grin(h); h=eye(h,'pin'); return b,bn,h,hn
@person('manager','Business_Male_03')
def _(b,bn,h,hn):
    b=drain(b,.95,(.78,.78,.76),.5,11,skinmask(b)); b=filth(b,.25,75); h=drain(h,.95,(.82,.81,.78),.5,13); h=hollow(h,1.0); h=eye(h,'black'); return b,bn,h,hn
@person('roller','Construction_Male_07')
def _(b,bn,h,hn):
    b=drain(b,.6,seed=15,mask=skinmask(b)); b=filth(b,.9,77); h=drain(h,.62,seed=17); h=hollow(h,.8); h=filth(h,.55,79,False); h=eye(h,'milk'); return b,bn,h,hn
@person('worker','Business_Male_06')
def _(b,bn,h,hn):
    b=drain(b,.4,mask=skinmask(b)); b=b*np.array([.86,.83,.74]); b=filth(b,.4,81); h=drain(h,.45,seed=19); h=hollow(h,.4); h=eye(h,'milk'); return b,bn,h,hn
@person('operator','Delivery_Male_01')
def _(b,bn,h,hn): b=filth(b,.8,83); h=drain(h,.35,seed=21); h=hollow(h,.45); return b,bn,h,hn
@person('crawler','Sports_Male_01')
def _(b,bn,h,hn):
    m=(L(b)>.02).astype(np.float32); b=drain(b,.85,(.62,.63,.58),.75,23,m); b=mix(b,(.045,.05,.055),((Y<85)*1.0)*m); b=filth(b,1.0,85,False); b=mix(b,(.05,.04,.035),sm(860,960,Y)*.8*m)
    h=drain(h,.88,(.60,.61,.56),.8,25); h=h*(1-sm(210,60,Y)[...,None]*.5); h=hollow(h,1.0); h=filth(h,.7,87,False); h=grin(h,.72); h=eye(h,'black'); return b,bn,h,hn
@person('child','Male_Child_01')
def _(b,bn,h,hn): b=b*np.array([.60,.62,.66]); h=drain(h,.6,(.88,.88,.86),.12,27); h=hollow(h,.35); h=eye(h,'milk'); return b,bn,h,hn
@person('office','Business_Female_01')
def _(b,bn,h,hn): h=drain(h,.5,seed=29); h=hollow(h,.5); h=eye(h,'milk'); return b,bn,h,hn
@person('specter','Female_Adult_02')
def _(b,bn,h,hn): b=grey(b,(.75,.86,.88)); h=grey(h,(.82,.92,.93)); h=hollow(h,1); h=eye(h,'black'); return b,bn,h,hn
@person('faceless','Male_Adult_09')
def _(b,bn,h,hn): b=b*np.array([.62,.62,.66]); b=drain(b,.6,(.85,.82,.78),.1,mask=skinmask(b)); h=drain(h,.5,(.90,.86,.81),.08,33); h,hn=erase(h,hn); return b,bn,h,hn
@person('mannequin','Sports_Male_01')
def _(b,bn,h,hn):
    seam=lambda c,ys:c
    b=(1+noise(2.2,91)*.02)[...,None]*np.array([.80,.76,.69]); b=mix(b,(.36,.32,.27),((np.abs(Y-735)<2.2)&((X<310)|(X>690))|(np.abs(Y-452)<2.2)|(np.abs(Y-250)<2)&((X<300)|(X>700)))*1.0); b=filth(b,.5,93,False)
    h=(1+noise(2.2,95)*.02)[...,None]*np.array([.80,.76,.69]); h=mix(h,(.36,.32,.27),(np.abs(Y-560)<2.4)*1.0); cr=np.clip(1-np.abs(noise(2.3,97))*26,0,1)*sm(.2,1,noise(2.8,98)); h=mix(h,(.10,.08,.07),cr); h,hn=erase(h,hn); hn[...,0]=hn[...,0]*.3+.35; hn[...,1]=hn[...,1]*.3+.35; bn=bn*.35+.325; return b,bn,h,hn
@person('mannequinf','Sports_Female_01')
def _(b,bn,h,hn): b,bn,h,hn=MF(b,bn,h,hn); b,bn=dress(b,bn,(.17,.20,.23),(.24,.27,.30),690); return b,bn,h,hn
def MF(b,bn,h,hn):
    b=(1+noise(2.2,101)*.02)[...,None]*np.array([.82,.79,.74]); b=filth(b,.45,103,False); h=(1+noise(2.2,105)*.02)[...,None]*np.array([.82,.79,.74]); cr=np.clip(1-np.abs(noise(2.3,107))*26,0,1)*sm(.2,1,noise(2.8,108)); h=mix(h,(.10,.08,.07),cr); h,hn=erase(h,hn); hn[...,:2]=hn[...,:2]*.3+.35; bn=bn*.35+.325; return b,bn,h,hn
def dress(b,bn,col,trim,leg=700):                              # shop clothes for the female mannequin sheet
    top=((X>334)&(X<668)|(Y>236)&(Y<404))&(Y<765)|(Y>=765)&(X>280)&(X<715); thigh=((X<335)|(X>665))&(Y>515)&(Y<leg); m=(top|thigh).astype(np.float32); f=1+noise(1.2,111)*.05+(np.sin(X*2.9)*np.sin(Y*2.9))*.06-np.clip(noise(2.6,112)-.4,0,2)*.22
    b=mix(b,f[...,None]*np.array(col),m); fur=(.86+.10*noise(.8,113))[...,None]*np.array(trim); e=((np.abs(Y-leg)<17)&((X<335)|(X>665))|((X<40)|(X>960))&(Y>236)&(Y<404)|(np.hypot((X-500)/1.15,Y-425)<62))*1.0
    b=mix(b,fur,e); bn=bn.copy(); wn=noise(.7,114)*.05*np.maximum(m,e*2.2); bn[...,0]+=wn; bn[...,1]+=noise(.7,115)*.05*np.maximum(m,e*2.2); return b,bn
@person('ornament','Sports_Female_01')
def _(b,bn,h,hn): b,bn,h,hn=MF(b,bn,h,hn); b,bn=dress(b,bn,(.34,.035,.035),(.84,.80,.72),760); return filth(b,.7,117,False),bn,h,hn
def run(id):
    src,fn=P[id]
    if ONLY and id not in ONLY: return id,0
    g=lambda k:tga(src,k); rough=lambda spec,lo:np.clip(1-L(spec)*1.15,lo,1)
    b,bn,bs,h,hn,hs=g('body_color'),g('body_normal'),g('body_specular'),g('head_color'),g('head_normal'),g('head_specular')
    b,bn,h,hn=fn(b,bn.copy(),h,hn.copy()); t=0
    pn=lambda n,s,lo:np.dstack([n[...,0],n[...,1],rough(s,lo)])
    for k,a,q in(('b_c',b,55),('b_n',pn(bn,bs,.5),52),('h_c',h,62),('h_n',pn(hn,hs,.38),55)):
        im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); 
        if k=='b_n': im=im.resize((768,768),Image.LANCZOS)
        im.save(f'{OUT}/{id}_{k}.avif',quality=q,speed=7,subsampling='4:4:4' if k[2:]=='n' else '4:2:0'); t+=os.path.getsize(f'{OUT}/{id}_{k}.avif')
    o=tga(src,'opacity_color','RGBA')
    if o is not None and id not in('mannequinf','ornament'): Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).resize((512,512),Image.LANCZOS).save(f'{OUT}/{id}_o_c.avif',quality=55,speed=7); t+=os.path.getsize(f'{OUT}/{id}_o_c.avif')
    return id,t//1024
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    with ProcessPoolExecutor(4) as x: print(*x.map(run,P))
