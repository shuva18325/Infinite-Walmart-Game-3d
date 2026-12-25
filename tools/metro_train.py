"""Subway car.  train.py look [view] | bake SIZE | geo      x: along the car, -y: platform side, z=0: car floor = platform level"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from blend_lib import *
MODE=sys.argv[1]; R=random.Random(4); D=.95; RAIL=-D+.17
# ---------------- finishes ----------------
def stainless(k):                                   # brushed steel gone grey: streaks along the car, soot running down
    grain=k.noise(26,4,.7,(.05,2.2,2.2)); mid=k.noise(7,6,.65); big=k.noise(1.3); run=k.runs(.50,.72,4); fine=k.noise(60,4,.7)
    c=k.mix(grain,(.30,.305,.30),(.50,.505,.495)); c=k.mix(k.mul(k.step(big,.45,.7),.45),c,(.22,.215,.20)); c=k.mix(k.mul(run,.55),c,(.085,.065,.045)); low=k.mul(k.step(k.Z,.55,-.1),.5)
    c=k.mix(k.mul(low,k.step(mid,.3,.6)),c,(.075,.058,.042)); ru=k.step(k.add(k.mul(mid,.6),k.mul(fine,.35),k.mul(k.edge,.10),k.mul(low,.10)),.63,.70); c=k.mix(k.mul(ru,.85),c,k.rust()); c=k.mix(k.mul(k.edge,.55),c,(.58,.58,.57))
    return k.dirty(c,.45),k.fmix(ru,k.add(.30,k.mul(grain,.10),k.mul(run,.28),k.mul(low,.3)),.9),k.add(k.mul(grain,.12),k.mul(ru,.35))
def sooty(k):
    m,f,b=k.noise(8,7,.68),k.noise(40,5,.7),k.noise(1.8); c=k.mix(m,(.020,.018,.016),(.075,.062,.050)); r=k.step(k.add(k.mul(m,.6),k.mul(f,.4)),.53,.62); c=k.mix(k.mul(r,.7),c,k.rust()); up=k.mul(k.step(k.nz,.5,.9),k.step(b,.35,.6)); c=k.mix(k.mul(up,.5),c,(.13,.105,.080)); return k.dirty(c,.4),k.add(.62,k.mul(m,.25)),k.mul(m,.6)
def wheel(k): m=k.noise(12,6,.65); c=k.mix(m,(.10,.055,.030),(.055,.042,.034)); t=k.step(k.edge,.1,.5); return k.dirty(k.mix(t,c,(.42,.41,.39))),k.fmix(t,.8,.25),k.mul(m,.5)
def rubber(k): f=k.noise(30,5,.7); m=k.noise(3); return k.mix(k.step(m,.5,.72),k.mix(f,(.012,.012,.012),(.028,.027,.026)),(.085,.078,.066)),.82,None
def gloss(k): f=k.noise(5,6,.6); return k.dirty(k.mix(k.step(f,.5,.7),(.014,.016,.020),(.045,.045,.045)),.4),k.add(.16,k.mul(k.runs(),.4)),None
def chrome(k): f=k.noise(14,5,.65); g=k.step(f,.52,.68); return k.mix(k.mul(g,.6),(.52,.52,.51),(.20,.17,.13)),k.add(.20,k.mul(g,.35)),None
def melamine(k):                                    # wall panels: cream, wiped by forty years of shoulders
    b,m,f=k.noise(1.5),k.noise(8,6,.66),k.noise(50,5,.7); c=k.mix(b,(.52,.49,.40),(.43,.41,.34)); c=k.mix(k.mul(k.step(m,.5,.72),.5),c,(.25,.215,.155)); low=k.step(k.Z,.6,.0); c=k.mix(k.mul(low,k.step(m,.28,.62),.75),c,(.12,.10,.075)); run=k.runs(.52,.72); c=k.mix(k.mul(run,.55),c,(.17,.12,.065))
    scr=k.step(k.noise(18,4,.7,(.12,1,6)),.70,.76); c=k.mix(k.mul(scr,.6),c,(.10,.09,.08)); return k.dirty(c,.4,(.075,.058,.040)),k.add(.36,k.mul(m,.2)),k.mul(f,.05)
def lino(k):                                        # speckled rubber, worn pale down the middle
    v=k.vor(75); w=k.n('ShaderNodeSeparateColor'); k.L.new(v.outputs['Color'],w.inputs[0]); s=k.step(w.outputs[0],.80,.83); s2=k.step(w.outputs[1],.88,.90); c=k.mix(k.noise(3),(.050,.052,.052),(.082,.082,.078)); c=k.mix(k.mul(s,.8),c,(.24,.23,.20)); c=k.mix(k.mul(s2,.8),c,(.20,.075,.045))
    m=k.noise(6,7,.7); mid=k.step(k.ma('ABSOLUTE',k.Y),.75,.15); c=k.mix(k.mul(mid,.35),c,(.17,.16,.14)); c=k.mix(k.mul(k.step(m,.50,.66),.75),c,(.030,.024,.017)); gum=k.vor(4.5); g=k.step(gum.outputs['Distance'],.055,.045); c=k.mix(k.mul(g,.8),c,(.018,.017,.016))
    st=k.step(k.add(k.noise(1.9,6,.62,seed=3),k.mul(k.noise(14,4,.6),.12)),.70,.74); c=k.mix(k.mul(st,.85),c,(.055,.008,.004)); return k.mix(k.mul(k.crev,.9),c,(.012,.010,.008)),k.fmix(st,k.add(.42,k.mul(m,.35)),.28),k.mul(k.add(s,s2),.2)
def seat(base):
    def f(k):
        b,m,g=k.noise(2.2),k.noise(9,6,.66),k.noise(55,5,.7); c=k.mix(b,base,tuple(q*.72 for q in base)); scr=k.step(k.noise(22,4,.7,(1,.16,1)),.66,.72); c=k.mix(k.mul(scr,.5),c,tuple(q*.5+.16 for q in base)); c=k.mix(k.mul(k.step(m,.50,.70),.6),c,(.055,.036,.020))
        bu=k.vor(3.1); q=k.step(bu.outputs['Distance'],.075,.055); c=k.mix(k.mul(q,.85),c,(.020,.014,.010)); w=k.mul(k.edge,.5); c=k.mix(w,c,tuple(q*.6+.25 for q in base)); return k.dirty(c,.35),k.add(.30,k.mul(m,.25),k.mul(scr,.15)),k.add(k.mul(g,.05),k.mul(q,-.4))
    return f
def ceil(k): b,m=k.noise(1.4),k.noise(7,6,.66); c=k.mix(b,(.56,.54,.46),(.44,.41,.32)); st=k.step(k.noise(2.4,6,.6,seed=2),.56,.64); ri=k.step(k.noise(2.4,6,.6,seed=2),.53,.56); c=k.mix(k.mul(ri,k.ma('SUBTRACT',1.,st),.6),c,(.17,.105,.045)); c=k.mix(k.mul(st,.35),c,(.26,.19,.10)); return k.dirty(c,.45),.55,k.mul(m,.1)
def lit(k): return (.8,.8,.72),.5,None,((1.,.93,.74),6.0)
finish('steel',stainless); finish('blue',paint((.012,.050,.155),-.01,.8,.34,.25)); finish('yellow',paint((.55,.33,.03),0,.8)); finish('red',paint((.42,.03,.02),-.02,.7)); finish('dark',sooty); finish('wheel',wheel); finish('rubber',rubber); finish('black',gloss); finish('chrome',chrome)
finish('panel',melamine); finish('floor',lino); finish('seatA',seat((.40,.125,.024))); finish('seatB',seat((.44,.255,.045))); finish('ceil',ceil); finish('diff',lit)
# ---------------- the outside ----------------
Y=-1.42; WX=(1.0,2.04); WZ=(.94,1.74); DW=.66; DH=1.97
def flutes(p,x0,x1,z0,z1,y=Y,pitch=.056,dep=.017,m='steel'):
    n=max(1,round((z1-z0)/pitch)); q=(z1-z0)/n; pr=[]
    for i in range(n): z=z0+i*q; pr+=[(y,z),(y,z+q*.22),(y-dep,z+q*.36),(y-dep,z+q*.86)]
    pr.append((y,z1)); p.sweep(pr,x0,x1,m)
S=P('side')
for s in(-1,1):
    a,b=sorted((s*.72,s*2.2)); w0,w1=sorted((s*WX[0],s*WX[1])); wc=(w0+w1)/2
    flutes(S,a,b,-.05,.84); S.sheet(a,b,.84,1.80,Y-.006,'steel',(w0,w1,*WZ))
    S.box((a+b)/2,Y-.012,.862,b-a,.022,.030,'steel',.004)
    S.ring(wc,(WZ[0]+WZ[1])/2,w1-w0-.03,WZ[1]-WZ[0]-.03,.10,Y-.004,.045,-.020,'rubber'); S.ring(wc,(WZ[0]+WZ[1])/2,w1-w0+.06,WZ[1]-WZ[0]+.06,.13,Y-.004,.024,-.012,'chrome')
    for q in((w0,w0+.09),(w1,w1-.09)):                # corners behind the rounded gasket
        for z,zz in((WZ[0],WZ[0]+.09),(WZ[1],WZ[1]-.09)): S.quad((q[0],Y+.002,z),(q[1],Y+.002,z),(q[0],Y+.002,zz),(q[0],Y+.002,zz),'rubber') if 0 else S.add([(q[0],Y+.002,z),(q[1],Y+.002,z),(q[0],Y+.002,zz)],[(0,1,2)],'rubber')
    S.box(wc,Y+.012,1.50,w1-w0,.020,.028,'chrome',.004)                                                            # hopper bar
    S.box(s*.70,Y-.012,.99,.07,.055,2.02,'steel',.012); S.box(s*.672,Y+.030,.985,.022,.10,1.97,'rubber',.004)      # door post, seal
    for z in(.10,.45,.90,1.35,1.80): S.rivet((s*.70,Y-.040,z),(0,-1,0),.008,'steel')
    S.box(s*.93,Y-.010,1.62,.055,.030,.16,'rubber',.008); S.lathe((s*.93,Y-.022,1.655),(0,-1,0),[(0,.016),(.010,.013),(.014,.006)],'red',10)   # door light
for x0,x1 in((-2.2,2.2),): 
    S.sheet(x0,x1,1.80,2.06,Y-.010,'blue'); S.box(0,Y-.014,1.812,4.4,.014,.016,'yellow',.003); S.box(0,Y-.014,2.044,4.4,.014,.012,'yellow',.003)
    S.sweep([(Y-.010,2.06),(Y-.055,2.075),(Y-.062,2.10),(Y-.045,2.105),(Y-.040,2.09),(Y+.002,2.085)],x0,x1,'steel')   # gutter
    S.sweep([(Y-.018,-.05),(Y-.018,-.17),(Y+.05,-.19)],x0,x1,'steel')
S.box(0,Y+.06,-.018,1.40,.20,.036,'steel',.006)                                                                       # threshold, ribbed
for i in range(5): S.box(0,Y-.022+i*.030,.003,1.32,.010,.008,'chrome',.002)
S.box(0,Y+.030,1.985,1.44,.10,.05,'steel',.008)
for i in range(12): S.rivet((-2.05+i*.373,Y-.018,-.11),(0,-1,0),.010,'steel')
SIDE=S.done()
RF=P('roof'); prof=[(Y+.002,2.085),(-1.405,2.20),(-1.33,2.33),(-1.13,2.45),(-.78,2.545),(-.38,2.60),(0,2.62)]; prof=prof+[(-a,b) for a,b in prof[-2::-1]]
RF.sweep(prof,-2.2,2.2,'steel')
for y,z in((-1.375,2.27),(-1.24,2.40),(-.96,2.505),(-.58,2.578),(-.2,2.615),(.2,2.615),(.58,2.578),(.96,2.505),(1.24,2.40),(1.375,2.27)): RF.box(0,y,z,4.4,.030,.024,'steel',.006)
RF.box(0,0,2.68,1.9,1.25,.12,'dark',.03)
for i in range(9): RF.box(-.80+i*.2,0,2.745,.12,1.05,.012,'steel',.003)
ROOF=RF.done()
F=P('front'); X0=6.6; X1=6.90; hw=1.425
out=[(-hw,-.19),(-hw,2.10),(-1.40,2.20),(-1.325,2.33),(-1.125,2.45),(-.775,2.545),(-.38,2.60),(0,2.62)]; out=out+[(-a,b) for a,b in out[-2::-1]]
inn=[(y*.955,(z-1.2)*.965+1.2) for y,z in out]; n=len(out); vs=[(X0,y,z) for y,z in out]+[(X1-.05,y,z) for y,z in out]+[(X1,y,z) for y,z in inn]
F.add(vs,[(k*n+i,k*n+i+1,(k+1)*n+i+1,(k+1)*n+i) for k in range(2) for i in range(n-1)]+[(0,n,2*n-1,n-1)],'steel')
def face(y0,y1,z0,z1,m,x=X1,hole=None):
    ys=[y0,y1] if not hole else [y0,hole[0],hole[1],y1]; zs=[z0,z1] if not hole else [z0,hole[2],hole[3],z1]
    for i in range(len(ys)-1):
        for j in range(len(zs)-1):
            if hole and i==1 and j==1: continue
            F.quad((x,ys[i],zs[j]),(x,ys[i+1],zs[j]),(x,ys[i+1],zs[j+1]),(x,ys[i],zs[j+1]),m)
F.add([(X1,y,z) for y,z in inn],[tuple(range(n))],'steel')                                                              # the flat behind everything
for s in(-1,1):
    face(*sorted((s*.40,s*1.30)),.98,1.92,'black',X1+.004); F.box(X1+.006,s*.85,.965,.018,.93,.030,'chrome',.004); F.box(X1+.006,s*.85,1.935,.018,.93,.030,'chrome',.004)
    F.ring(s*.84,1.45,.70,.72,.09,X1+.004,.040,.022,'rubber',5,'yz')
    F.tube([(X1+.03,s*1.10,1.12),(X1+.045,s*.90,1.30),(X1+.040,s*.72,1.52)],.008,'dark',6); F.box(X1+.040,s*.745,1.48,.012,.020,.42,'rubber',.003,Matrix.Rotation(s*.42,4,'X')); F.cyl((X1,s*1.10,1.12),(X1+.05,s*1.10,1.12),.022,'dark',10)   # wiper
    F.box(X1+.010,s*.93,.44,.03,.44,.24,'steel',.012); F.ring(s*.93,.44,.36,.16,.05,X1+.024,.022,.014,'chrome',4,'yz')
    for y in(.835,1.025): F.lathe((X1+.026,s*y,.44),(1,0,0),[(0,.074),(.020,.072),(.022,.060),(.006,.052)],'chrome',18)
    F.lathe((X1+.004,s*.60,.44),(1,0,0),[(0,.052),(.022,.050),(.026,.040),(.034,.030),(.036,.0)],'red',14)
    F.lathe((X1+.004,s*1.02,2.20),(1,0,0),[(0,.050),(.030,.046),(.046,.030),(.052,.004)],'red',14)
    F.tube([(X1+.002,s*1.33,.55),(X1+.06,s*1.33,.58),(X1+.06,s*1.33,1.58),(X1+.002,s*1.33,1.61)],.014,'chrome'); F.tube([(X1+.002,s*.44,.75),(X1+.055,s*.44,.78),(X1+.055,s*.44,1.55),(X1+.002,s*.44,1.58)],.013,'chrome')
    for z in(.20,.27,.34): pass
    for i in range(3): F.tube([(X1+.02,s*(.52+i*.10),.10),(X1+.14,s*(.50+i*.10),-.10-.05*i),(X1+.17,s*(.42+i*.09),-.32),(X1+.05,s*(.36+i*.08),-.44)],.016,'rubber')
    F.box(X1+.02,s*1.15,-.10,.09,.34,.05,'dark',.01)
# end door
F.box(X1+.006,0,.96,.030,.80,1.96,'steel',.014); F.box(X1+.018,0,.96,.026,.70,1.88,'blue',.012); F.ring(0,1.40,.42,.66,.08,X1+.030,.038,.018,'rubber',5,'yz'); face(-.20,.20,1.08,1.72,'black',X1+.0325); F.box(X1+.036,0,.34,.012,.56,.50,'steel',.010); F.box(X1+.06,.27,1.0,.05,.030,.12,'chrome',.008)
for z in(.20,.95,1.75): F.cyl((X1+.03,-.37,z-.05),(X1+.03,-.37,z+.05),.016,'chrome',8)
F.box(X1+.012,0,2.17,.05,1.24,.29,'black',.016); F.ring(0,2.17,1.10,.20,.03,X1+.036,.020,.010,'chrome',3,'yz')
for i in range(3): F.box(X1+.045,0,-.06-i*.050,.17,2.10,.026,'dark',.006)                                              # anti-climber
F.box(X1-.02,0,-.12,.10,2.7,.16,'dark',.012); F.box(X1-.04,0,-.36,.30,.42,.24,'dark',.02); F.box(X1+.13,0,-.36,.26,.24,.20,'wheel',.03); F.box(X1+.27,.05,-.36,.09,.15,.26,'wheel',.03); F.box(X1+.22,-.09,-.36,.13,.05,.24,'wheel',.015)
F.tube([(X1+.02,-.42,.28),(X1+.10,-.30,.12),(X1+.12,0,.05),(X1+.10,.30,.12),(X1+.02,.42,.28)],.010,'dark',6)
FRONT=F.done()
U=P('under')
U.box(0,0,-.24,13.2,.9,.14,'dark',.01)
for s in(-1,1): U.box(0,s*1.28,-.235,13.2,.10,.10,'dark',.01)
for i in range(9): U.box(-6.4+i*1.6,0,-.235,.10,2.5,.08,'dark',.01)
def crate(x,y,w,d,h,m='dark',lou=0):
    U.box(x,y,-.29-h/2,w,d,h,m,.015); s=-1 if y<0 else 1
    U.box(x,y+s*d/2,-.29-h/2,w-.08,.02,h-.08,m,.008)
    for z in(-.36,-.29-h+.07):
        for i in(-1,1): U.bolt((x+i*(w/2-.06),y+s*(d/2+.01),z),(0,s,0),.012,'wheel')
    for i in range(lou): U.box(x-w/2+.12+i*(w-.24)/max(1,lou-1),y+s*(d/2+.012),-.29-h/2,.03,.016,h-.18,m,.004,Matrix.Rotation(.3,4,'Z'))
    for i in(-1,1): U.box(x+i*w*.3,y+s*(d/2+.02),-.36,.05,.03,.06,'chrome',.006)
crate(-1.9,-.92,1.7,.62,.46,'dark',14); crate(.05,-.95,1.3,.55,.40); crate(1.75,-.90,1.35,.66,.48,'dark',11); crate(-1.4,.92,2.2,.62,.44,'dark',18); crate(1.3,.94,1.9,.58,.42)
for s in(-1,1): U.lathe((-2.0,s*.36,-.55),(1,0,0),[(0,.05),(.04,.15),(.10,.17),(1.3,.17),(1.36,.15),(1.40,.05)],'dark',16)
for y in(-.62,-.56,.60): U.tube([(-3.0,y,-.36),(3.0,y,-.36)],.02,'dark',6)
UNDER=U.done()
B=P('bogie'); wr=.36; wz=RAIL+wr
for sx in(-1,1):
    B.cyl((sx*1.05,-.9,wz),(sx*1.05,.9,wz),.07,'dark',12)
    for s in(-1,1):
        B.lathe((sx*1.05,s*.645,wz),(0,s,0),[(0,.10),(0,.40),(.026,.395),(.034,.362),(.13,.356),(.135,.30),(.09,.27),(.085,.12),(.15,.11),(.16,.05)],'wheel',28)
        B.box(sx*1.05,s*1.0,wz,.30,.20,.26,'dark',.04); B.lathe((sx*1.05,s*1.10,wz),(0,s,0),[(0,.095),(.03,.09),(.04,.06),(.045,.0)],'wheel',14)
        for q in(-.20,.20): B.lathe((sx*1.05+q,s*.98,wz+.03),(0,0,1),[(0,.075),(.02,.075),(.025,.052),(.045,.068),(.065,.052),(.085,.068),(.105,.052),(.125,.068),(.14,.075),(.16,.075)],'dark',12)
        B.box(sx*.60,s*.645,wz,.07,.10,.30,'wheel',.012)
for s in(-1,1):
    B.box(0,s*1.0,wz+.10,2.5,.13,.17,'dark',.03); B.box(0,s*1.0,wz+.0,1.0,.12,.16,'dark',.03)
    for q in(-.14,.14): B.lathe((q,s*.98,wz+.17),(0,0,1),[(0,.09),(.02,.09),(.03,.065),(.05,.085),(.07,.065),(.09,.085),(.11,.065),(.12,.09),(.14,.09)],'dark',14)
    B.box(0,s*1.17,wz-.13,.95,.07,.05,'yellow',.01); B.box(0,s*1.28,wz-.15,.34,.20,.035,'wheel',.010)               # contact shoe
B.box(0,0,wz+.10,.5,2.0,.2,'dark',.03); B.box(.52,0,wz,.5,.62,.44,'dark',.05); B.box(-.52,0,wz,.5,.62,.44,'dark',.05)
BOG=B.done()
# ---------------- the inside: one half, y from -1.32 to 0 ----------------
I=P('int'); IY=-1.32
def ribbon(prof,x0,x1,m,p=I): p.sweep(prof,x0,x1,m)
I.quad((-2.2,IY,0),(2.2,IY,0),(2.2,0,0),(-2.2,0,0),'floor')
I.quad((-DW,Y+.02,0),(DW,Y+.02,0),(DW,IY,0),(-DW,IY,0),'floor')
for s in(-1,1):
    a,b=sorted((s*.70,s*2.2)); w0,w1=sorted((s*WX[0],s*WX[1])); wc=(w0+w1)/2
    I.sheet(a,b,0,1.90,IY,'panel',(w0,w1,*WZ)); I.box((a+b)/2,IY+.012,.045,b-a,.024,.09,'rubber',.006)
    for q0,q1,z0,z1 in((w0,w1,WZ[0],WZ[0]),(w0,w1,WZ[1],WZ[1])): I.quad((q0,IY,z0),(q1,IY,z0),(q1,Y+.004,z0),(q0,Y+.004,z0),'rubber')
    for q in(w0,w1): I.quad((q,IY,WZ[0]),(q,IY,WZ[1]),(q,Y+.004,WZ[1]),(q,Y+.004,WZ[0]),'rubber')
    I.ring(wc,(WZ[0]+WZ[1])/2,w1-w0-.02,WZ[1]-WZ[0]-.02,.10,IY,.055,.022,'chrome'); I.box(wc,IY+.004,1.50,w1-w0,.03,.03,'chrome',.004)
    for q in((w0,w0+.09),(w1,w1-.09)):
        for z,zz in((WZ[0],WZ[0]+.09),(WZ[1],WZ[1]-.09)): I.add([(q[0],IY+.002,z),(q[1],IY+.002,z),(q[0],IY+.002,zz)],[(0,1,2)],'chrome')
    I.box(s*.685,IY-.012,.985,.05,.13,1.97,'steel',.008); I.box(s*.76,IY+.030,.95,.13,.06,1.90,'panel',.010)              # door pocket cover
    # bench: heater box, three shells, windbreak
    I.box(s*1.51,-1.14,.21,1.36,.30,.30,'steel',.010)
    for i in range(13): I.box(s*(.93+i*.097),-.985,.21,.055,.010,.20,'rubber',.002)
    for t in range(3):
        x0=s*(.835+t*.455); nu,rows=8,[(-.875,.300),(-.850,.345),(-.835,.395),(-.850,.425),(-.92,.428),(-1.02,.412),(-1.12,.405),(-1.19,.430),(-1.232,.50),(-1.255,.62),(-1.27,.76),(-1.285,.86),(-1.300,.875),(-1.315,.85)]; vs=[]
        for j,(y,z) in enumerate(rows):
            for i in range(nu+1): u=i/nu; e=abs(2*u-1)**5; k=.030*e*(1 if 2<j<12 else .3); vs.append((x0+s*.448*u,y+(k if j>7 else 0),z+(k if j<=7 else 0)))
        I.add(vs,[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(len(rows)-1) for i in range(nu)],'seatA' if (t+(s>0))%3 else 'seatB')
    I.box(s*.805,-1.06,.86,.022,.50,.92,'steel',.008); I.tube([(s*.805,-1.30,1.36),(s*.805,-.90,1.36),(s*.805,-.83,1.33),(s*.805,-.80,1.26),(s*.805,-.80,.30),(s*.805,-.83,.16),(s*.805,-.95,.10)],.017,'chrome'); I.tube([(s*.805,-.80,1.20),(s*.805,-.80,1.80),(s*.805,-.74,1.98),(s*.805,-.70,2.17)],.017,'chrome')
    I.tube([(s*2.2,-.80,.43),(s*2.2,-.80,1.80),(s*2.2,-.74,1.98),(s*2.2,-.70,2.17)],.017,'chrome'); I.lathe((s*2.2,-.80,.425),(0,0,1),[(0,.034),(.02,.030),(.03,.018)],'chrome',12)
    for i in range(4): x=s*(.95+i*.37); I.tube([(x,-.62,1.905),(x,-.62,1.86)],.010,'chrome',6); I.tube([(x-.055,-.62,1.74),(x-.040,-.62,1.855),(x+.040,-.62,1.855),(x+.055,-.62,1.74),(x-.055,-.62,1.74)],.010,'black',6)
I.box(0,IY-.01,1.985,1.42,.13,.05,'steel',.008); I.tube([(-2.2,-.62,1.90),(2.2,-.62,1.90)],.017,'chrome')
for x in(-1.55,-.805,.805,1.55): I.tube([(x,-.62,1.90),(x,-.60,2.19)],.012,'chrome',6)
ribbon([(IY,1.90),(IY+.02,1.905),(IY+.05,1.93),(-1.02,2.175),(-.98,2.19)],-2.2,2.2,'panel'); ribbon([(IY+.045,1.915),(IY+.062,1.918),(IY+.062,1.945),(IY+.045,1.945)],-2.2,2.2,'chrome'); ribbon([(-1.03,2.150),(-1.045,2.135),(-1.06,2.155),(-1.045,2.172)],-2.2,2.2,'chrome')
ribbon([(-.98,2.19),(-.80,2.215)],-2.2,2.2,'ceil'); ribbon([(-.80,2.215),(-.80,2.185),(-.78,2.180)],-2.2,2.2,'chrome'); ribbon([(-.50,2.180),(-.48,2.185),(-.48,2.225)],-2.2,2.2,'chrome'); ribbon([(-.48,2.225),(-.22,2.24),(0,2.24)],-2.2,2.2,'ceil')
for x in(-2.19,-1.1,0,1.1,2.19): I.box(x,-.64,2.176,.020,.30,.014,'chrome',.003)
for x in(-1.65,-.55,.55,1.65):
    I.box(x,-.12,2.232,.62,.16,.02,'steel',.006)
    for i in range(4): I.box(x,-.06-i*.04,2.219,.56,.016,.008,'rubber',.001)
for x in(-2.18,): I.box(x,-.24,2.232,.03,.48,.014,'chrome',.003)
I.lathe((.98,-.36,2.228),(0,0,-1),[(0,.075),(.008,.072),(.012,.05)],'steel',16)
I.box(-.93,IY+.030,1.28,.10,.04,.20,'red',.010); I.lathe((-.93,IY+.050,1.27),(0,1,0),[(0,.03),(.012,.028),(.02,.014)],'yellow',12)                       # emergency handle
INT=I.done()
K=P('bulk'); BX=6.6
def pane(y0,y1,z0,z1,m,x=BX,hole=None):
    ys=[y0,y1] if not hole else [y0,hole[0],hole[1],y1]; zs=[z0,z1] if not hole else [z0,hole[2],hole[3],z1]
    for i in range(len(ys)-1):
        for j in range(len(zs)-1):
            if hole and i==1 and j==1: continue
            K.quad((x,ys[i],zs[j]),(x,ys[i+1],zs[j]),(x,ys[i+1],zs[j+1]),(x,ys[i],zs[j+1]),m)
pane(-1.33,-.43,0,2.25,'panel'); pane(.43,1.33,0,2.25,'panel'); pane(-.43,.43,1.96,2.25,'panel'); K.box(BX-.015,0,.045,.03,2.6,.09,'rubber',.006)
for s in(-1,1): K.box(BX-.02,s*.43,.98,.06,.05,1.96,'steel',.010)
K.box(BX-.02,0,1.975,.06,.91,.05,'steel',.010); K.box(BX+.012,0,.97,.03,.82,1.94,'steel',.006); K.ring(0,1.38,.46,.70,.08,BX-.003,.036,-.016,'rubber',5,'yz'); pane(-.22,.22,1.04,1.72,'black',BX-.0045); K.tube([(BX,.30,.92),(BX-.06,.30,.94),(BX-.06,.30,1.14),(BX,.30,1.16)],.012,'chrome')
K.box(BX-.07,.88,.62,.14,.36,.66,'red',.012); K.box(BX-.146,.88,.66,.010,.24,.40,'black',.004); K.box(BX-.05,-.88,1.25,.10,.30,.38,'steel',.010); K.ring(-.88,1.25,.18,.24,.02,BX-.100,.012,-.008,'red',2,'yz')
K.box(BX-.04,0,2.10,.08,.80,.17,'black',.010)
BULK=K.done()
L=P('leaf'); lx=(.004,.652); ly=(Y+.026,Y+.070); H0=(.16,.52,.86,1.72)
for y in ly: L.sheet(lx[0],lx[1],.012,1.965,y,'steel',H0)
for x in lx: L.quad((x,ly[0],.012),(x,ly[1],.012),(x,ly[1],1.965),(x,ly[0],1.965),'rubber')
for z in(.012,1.965): L.quad((lx[0],ly[0],z),(lx[1],ly[0],z),(lx[1],ly[1],z),(lx[0],ly[1],z),'steel')
for a,b,c,d in((H0[0],H0[1],H0[2],H0[2]),(H0[0],H0[1],H0[3],H0[3])): L.quad((a,ly[0],c),(b,ly[0],c),(b,ly[1],c),(a,ly[1],c),'rubber')
for x in H0[:2]: L.quad((x,ly[0],H0[2]),(x,ly[0],H0[3]),(x,ly[1],H0[3]),(x,ly[1],H0[2]),'rubber')
for y,s in((ly[0],-1),(ly[1],1)):
    L.ring((H0[0]+H0[1])/2,(H0[2]+H0[3])/2,H0[1]-H0[0]-.02,H0[3]-H0[2]-.02,.06,y,.034,s*.012,'rubber'); L.box(.33,y+s*.004,.14,.56,.010,.22,'chrome',.004)
    for q in((H0[0],H0[0]+.055),(H0[1],H0[1]-.055)):
        for z,zz in((H0[2],H0[2]+.055),(H0[3],H0[3]-.055)): L.add([(q[0],y-s*.002,z),(q[1],y-s*.002,z),(q[0],y-s*.002,zz)],[(0,1,2)],'rubber')
    for x in(.07,.33,.59):
        for z in(.05,.23): L.rivet((x,y+s*.008,z),(0,s,0),.006,'steel')
L.cyl((.0,(ly[0]+ly[1])/2,.012),(.0,(ly[0]+ly[1])/2,1.965),.020,'rubber',10)
LEAF=L.done()
for o in(SIDE,ROOF,FRONT,UNDER,BOG,INT,BULK,LEAF): smooth(o)
# light diffusers, only for the light bake and the look
G=P('diff'); G.quad((-2.2,-.78,2.186),(2.2,-.78,2.186),(2.2,-.50,2.186),(-2.2,-.50,2.186),'diff'); DIFF=G.done(flip=False)
E1=[SIDE,FRONT]; U1=[ROOF,UNDER,BOG]; EXT=E1+U1; INS=[INT,BULK,LEAF]
def dup(o,x=0,y=0,rz=0,sx=1): q=o.copy(); q.location=(x,y,0); q.rotation_euler=(0,0,rz); q.scale=(sx,1,1); sc.collection.objects.link(q); return q
def assemble(t=0,outside=True,skip=()):
    for i in(-1,0,1):
        for rz in(0,math.pi):
            x=t+i*4.4
            for o in (SIDE,INT,DIFF) if outside else (INT,DIFF): dup(o,x,0,rz) if (o.name,i,rz) not in skip else None
            for sx in(-1,1):
                if (LEAF.name,i,rz,sx) in skip: continue
                k=.62 if i==0 and rz==0 and MODE=='look' else 0; q=dup(LEAF,x,0,rz,sx); q.location.x+=sx*k*(1 if rz==0 else -1)
        if outside: dup(ROOF,t+i*4.4)
    for rz in(0,math.pi):
        if (BULK.name,rz) not in skip: dup(BULK,t,0,rz)
        if outside: dup(FRONT,t,0,rz)
    if outside: dup(UNDER,t); dup(BOG,t-4.6); dup(BOG,t+4.6)
if MODE=='look':
    v=sys.argv[2]; assemble()
    for o in EXT+INS+[DIFF]: o.hide_render=True
    if v!='in':
        me=bpy.data.meshes.new('pl'); me.from_pydata([(-20,-1.5,0),(20,-1.5,0),(20,-9,0),(-20,-9,0),(-20,-1.5,-1),(20,-1.5,-1),(20,4,-1),(-20,4,-1)],[],[(0,1,2,3),(0,4,5,1),(4,7,6,5)]); g=bpy.data.objects.new('pl',me); sc.collection.objects.link(g); me.materials.append(MATS['dark'])
        for x in(-5,1,7): li=bpy.data.lights.new('a','AREA'); li.energy=130; li.size=.4; li.size_y=3; li.shape='RECTANGLE'; li.color=(.88,1,.92); lo=bpy.data.objects.new('a',li); lo.location=(x,-2.6,4.2); lo.rotation_euler=(0,0,math.pi/2); sc.collection.objects.link(lo)
    V=dict(side=((1.9,-4.6,1.6),(-.6,-1.4,1.05),66),front=((10.6,-3.2,1.5),(6.6,-.3,.95),58),inside=((4.6,.15,1.58),(-3,-.1,1.15),74),door=((.2,-3.3,1.6),(0,1,1.0),70),pit=((9.6,.9,-.1),(6,0,.3),75),seat=((1.2,.45,1.5),(-1.6,-1.1,.7),70)); V['in']=V['inside']
    render(H+f'look_{v}.png',*V[v],res=(960,540),spp=20); sys.exit()
if MODE in('bake','geo'):
    SZ=int(sys.argv[2]) if len(sys.argv)>2 else 256
    smart(E1,dict(front=.9),ang=78); smart(U1,dict(bogie=1.2),ang=70); smart(INS,dict(leaf=1.1),ang=70)
    for o in EXT+INS: print(o.name,'px/m at 2048:',round(density(o,1024 if o in U1 else 2048)))
    def reveal(comp):
        q=comp[0]; c=q.calc_center_median()
        if len(comp)==1 and abs(q.normal.x)>.9 and abs(c.y)>1.3: return Vector((math.copysign(1.52,c.x),c.y,c.z))
    orient(SIDE,(0,0,1.),1); orient(FRONT,(5.,0,1.2),1); orient(ROOF,(0,0,1.),1); orient(INT,(0,0,1.2),0,reveal); orient(BULK,(0,0,1.2),0)
    parts={o.name:geom(o) for o in EXT+INS}; json.dump(parts,open(H+'train_geo.json','w'))
    if MODE=='geo': sys.exit()
    which=sys.argv[3] if len(sys.argv)>3 else 'el'; res={}
    KN=(('DIFFUSE',6),('ROUGHNESS',3),('NORMAL',6))
    park=[]
    if which=='n':
        for j,o in enumerate(EXT+INS): o.location=(0,j*30,0)
        res.update(bake(E1,SZ,KN[2:],'E')); res.update(bake(INS,SZ,KN[2:],'I'))
    if set(which)&set('eiu'):
        for j,o in enumerate(EXT+INS): o.location=(0,j*30,0)                                                           # nothing shades anything else
        if 'e' in which: res.update(bake(E1,SZ,KN,'E'))
        if 'u' in which: res.update(bake(U1,SZ//2,KN,'U'))
        if 'i' in which: res.update(bake(INS,SZ,KN,'I'))
        for o in EXT+INS: o.location=(0,0,0)
    if 'l' in which:
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.024,.024,1)
        assemble(outside=False,skip={('int',0,0),('leaf',0,0,1),('bulk',0)}); LEAF.location=(0,0,0)
        for o in EXT+[DIFF]: o.hide_render=True
        res.update(bake(INS,min(SZ,1024),(('LIGHT',int(sys.argv[4]) if len(sys.argv)>4 else 300),),'L'))
    np.savez_compressed(H+f'train_{which}_{SZ}.npz',**res); print('saved')
