"""Station and tunnel kit.  stn.py look view | bake SIZE | geo      z=0 is platform level, track bed at -D"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from blend_lib import *
MODE=sys.argv[1]; D=.95
def iron(k):                                         # cast lining: soot, rust, white mineral leaks
    b,m,f=k.noise(1.3),k.noise(8,7,.68),k.noise(42,6,.7); c=k.mix(b,(.060,.060,.054),(.125,.120,.102)); r=k.step(k.add(k.mul(m,.6),k.mul(f,.35),k.mul(k.edge,.12)),.54,.64); c=k.mix(k.mul(r,.85),c,k.rust())
    leak=k.mul(k.step(k.noise(2.6,5,.6,(2.6,1,.22),seed=5),.60,.70),k.step(f,.25,.6)); c=k.mix(k.mul(leak,.7),c,(.36,.345,.29)); run=k.runs(.52,.7,4); c=k.mix(k.mul(run,.6),c,(.055,.026,.012)); return k.dirty(c,.45),k.fmix(leak,k.add(.55,k.mul(m,.25)),.75),k.add(k.mul(r,.5),k.mul(leak,.5),k.mul(f,.12))
def conc(k): b,m,f=k.noise(1.8),k.noise(9,7,.68),k.noise(60,5,.7); c=k.mix(b,(.20,.19,.17),(.30,.285,.25)); c=k.mix(k.mul(k.step(m,.45,.7),.6),c,(.10,.088,.070)); w=k.mul(k.edge,.4); c=k.mix(w,c,(.40,.38,.34)); return k.dirty(c,.6),k.add(.62,k.mul(m,.25)),k.add(k.mul(f,.25),k.mul(k.step(m,.66,.72),-.8))
def lineof(k): c,r,h=conc(k); m=k.add(k.mul(k.noise(9,8,.68),.6),k.mul(k.noise(46,6,.7),.35)); p=k.step(m,.545,.50); return k.dirty(k.mix(k.mul(p,.92),c,(.62,.60,.54)),.4),k.fmix(p,r,.5),h
def tact(k):                                          # blister tiles, yellow worn off the tops
    P=.0500; X=k.ma('SUBTRACT',k.ma('FRACT',k.ma('DIVIDE',k.X,P)),.5); Yy=k.ma('SUBTRACT',k.ma('FRACT',k.ma('DIVIDE',k.Y,P)),.5); d=k.ma('SQRT',k.add(k.mul(X,X),k.mul(Yy,Yy))); dome=k.step(d,.33,.19)
    jx=k.ma('ABSOLUTE',k.ma('SUBTRACT',k.ma('FRACT',k.ma('DIVIDE',k.X,.30)),.5)); jy=k.ma('ABSOLUTE',k.ma('SUBTRACT',k.ma('FRACT',k.ma('DIVIDE',k.Y,.30)),.5)); j=k.step(k.ma('MAXIMUM',jx,jy),.486,.494)
    b,m,f=k.noise(1.7),k.noise(9,8,.68),k.noise(46,6,.7); c=k.mix(b,(.56,.33,.030),(.44,.27,.045)); worn=k.step(k.add(k.mul(m,.6),k.mul(f,.3),k.mul(dome,.10)),.53,.62); c=k.mix(k.mul(worn,.8),c,(.21,.18,.12)); around=k.mul(k.step(d,.40,.33),k.step(d,.22,.33)); c=k.mix(k.mul(around,.6),c,(.085,.058,.024)); c=k.mix(k.mul(j,.9),c,(.035,.028,.02))
    return k.dirty(c,.55),k.add(.46,k.mul(m,.25)),k.add(k.mul(dome,2.4),k.mul(j,-1.4),k.mul(f,.05))
def wood(k):
    g=k.noise(9,7,.7,(5,.35,5)); f=k.noise(40,5,.7,(1,.06,1)); b=k.noise(2); c=k.mix(g,(.050,.034,.022),(.125,.092,.064)); c=k.mix(k.step(f,.55,.66),c,(.018,.013,.009)); oil=k.step(k.ma('ABSOLUTE',k.ma('SUBTRACT',k.ma('ABSOLUTE',k.Y),.72)),.30,.05); c=k.mix(k.mul(oil,.55),c,(.016,.013,.010)); return k.dirty(c,.5),k.add(.60,k.mul(g,.3)),k.add(k.mul(g,.9),k.mul(k.step(f,.55,.66),-.9))
def railm(k): m,f=k.noise(12,7,.68),k.noise(50,5,.7); c=k.mix(m,(.055,.026,.013),(.145,.066,.028)); top=k.mul(k.step(k.nz,.75,.97),k.step(k.Z,-D+.150,-D+.160)); c=k.mix(k.mul(top,.92),c,k.mix(k.noise(20,4,.6,(.05,8,1)),(.33,.32,.30),(.52,.51,.49))); return k.dirty(c,.35),k.fmix(top,.85,.20),k.mul(m,.5)
def galv(k): v=k.noise(16,6,.68); b=k.noise(2); r=k.step(k.add(k.mul(v,.6),k.mul(k.noise(48,5,.7),.35)),.55,.62); c=k.mix(v,(.17,.175,.17),(.30,.305,.295)); c=k.mix(k.mul(r,.8),c,k.rust()); return k.dirty(c,.5),k.add(.45,k.mul(v,.2)),k.mul(r,.4)
def black(k): m=k.noise(8,6,.65); return k.dirty(k.mix(m,(.014,.014,.015),(.034,.033,.031)),.3,(.075,.062,.045)),k.add(.45,k.mul(m,.2)),k.mul(m,.1)
def white(k): c,r,h=paint((.44,.44,.40),-.05,.8,.4)(k); return c,r,h
for n,f in dict(iron=iron,conc=conc,line=lineof,tact=tact,wood=wood,rail=railm,galv=galv,black=black,white=white,green=paint((.060,.150,.112),-.015,1.,.42,.3),red=paint((.40,.035,.02),-.03,.8),yel=paint((.50,.30,.03),-.01,.9)).items(): finish(n,f)
OB={}
# ---- cast iron tunnel ring, one metre, half an arch.  y: distance from the wall
r=P('ring'); FOOT,SPR=-D-.05,1.55; CX,AA,BB=3.50,3.38,3.27
def arc():
    pts=[]
    for i in range(5): z=FOOT+(SPR-FOOT)*i/5; pts.append((.12,z,1.,0.))
    for i in range(23): a=math.pi/2*i/22; y,z=CX-AA*math.cos(a),SPR+BB*math.sin(a); n=Vector((math.cos(a)/AA,-math.sin(a)/BB)).normalized(); pts.append((y,z,n.x,n.y))
    return pts
A_=arc(); off=lambda q,o:(q[0]+q[2]*o,q[1]+q[3]*o); LL=[0]
for a,b in zip(A_,A_[1:]): LL.append(LL[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
def at(l):
    for i in range(len(LL)-1):
        if l<=LL[i+1] or i==len(LL)-2: t=(l-LL[i])/(LL[i+1]-LL[i]); a,b=A_[i],A_[i+1]; return tuple(p+(q-p)*t for p,q in zip(a,b))
r.sweep([off(q,-.035) for q in A_],0,1,'iron')
def rib(x0,x1,o0,o1):
    p0=[off(q,o0) for q in A_]; p1=[off(q,o1) for q in A_]; n=len(A_); vs=[(x,*p) for x in(x0,x1) for pp in(p0,p1) for p in pp]
    r.add(vs,[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[(2*n+i,2*n+i+1,3*n+i+1,3*n+i) for i in range(n-1)]+[(n+i,n+i+1,3*n+i+1,3*n+i) for i in range(n-1)],'iron')
rib(0,.028,-.035,.075); rib(.972,1,-.035,.075); rib(.485,.515,-.035,.020)
TOT=LL[-1]; NP=8
for i in range(NP+1):
    l=TOT*i/NP
    for dl in(-.017,.017) if 0<i<NP else (0,):
        q=at(min(TOT-.001,max(.001,l+dl))); a,b=off(q,-.035),off(q,.070); t=(-q[3],q[2]); h=.013; vs=[(x,p[0]+t[0]*s*h,p[1]+t[1]*s*h) for x in(.028,.972) for p in(a,b) for s in(-1,1)]; r.add(vs,[(0,1,5,4),(2,3,7,6),(0,2,6,4),(1,3,7,5)],'iron')
        if dl>0:
            for x in(.20,.50,.80): p=off(q,.026); r.nut((x,p[0]+t[0]*.012,p[1]+t[1]*.012),(x,p[0]+t[0]*.036,p[1]+t[1]*.036),.017,'iron')
    if i<NP:
        for f in(.27,.73):
            q=at(l+TOT/NP*f); p=off(q,.035)
            for x,d in((.028,1),(.972,-1)): r.nut((x,*p),(x+d*.022,*p),.017,'iron')
OB['ring']=r.done(flip=False)
# ---- cables on brackets, two metres
c=P('cable'); RR=random.Random(5)
for s,(z,rad,sag) in enumerate(((1.42,.030,.05),(1.28,.022,.03),(1.16,.034,.06),(1.00,.020,.04),(.88,.026,.05))): c.tube([(x*2/10,.235+.01*math.sin(s),z-sag*(1-((x-5)/5)**2)) for x in range(11)],rad,'black' if s%3 else 'galv',8)
for x in(0.02,1.98): c.box(x,.20,1.14,.035,.03,.74,'galv',.004); [c.box(x,.225,z-.045,.03,.09,.02,'galv',.003) for z in(1.42,1.28,1.16,1.00,.88)]
OB['cable']=c.done()
# ---- riveted column, 4.5 m
k_=P('column')
for s in(-1,1):
    k_.box(0,s*.165,2.30,.36,.022,4.40,'green',.003); k_.box(s*.012,0,2.3,.020,.31,4.4,'green')
    for q in(-1,1): k_.box(q*.055,s*.115,2.3,.09,.080,4.4,'green',.004)
    for i in range(20):
        z=.32+i*.215
        for q in(-.135,.135): k_.rivet((q,s*.176,z),(0,s,0),.0135,'green')
        for q in(-1,1): k_.rivet((q*.100,s*.115,z+.1),(q,0,0),.012,'green') if i%2 else None
k_.box(0,0,.10,.56,.56,.20,'conc',.03); k_.box(0,0,.215,.46,.46,.03,'green',.004)
for a in(-1,1):
    for b in(-1,1): k_.cyl((a*.19,b*.19,.22),(a*.19,b*.19,.285),.018,'galv',6)
    k_.add([(a*.02,-.010,.23),(a*.20,-.010,.23),(a*.02,-.010,.60),(a*.02,.010,.23),(a*.20,.010,.23),(a*.02,.010,.60)],[(0,1,2),(3,4,5),(1,2,5,4)],'green')
    k_.add([(-.012,a*.17,4.42),(-.012,a*.42,4.42),(-.012,a*.17,3.98),(.012,a*.17,4.42),(.012,a*.42,4.42),(.012,a*.17,3.98)],[(0,1,2),(3,4,5),(1,2,5,4)],'green')
k_.box(0,0,4.46,.46,.62,.04,'green',.004); k_.box(0,0,1.10,.372,.362,.34,'yel',.004)
OB['column']=k_.done()
b=P('beam')                                           # 2 m along y, hangs from the ceiling: top 4.98
b.box(0,0,4.965,.30,2.0,.026,'green'); b.box(0,0,4.515,.30,2.0,.026,'green'); b.box(0,0,4.74,.020,2.0,.43,'green')
for s in(-1,1):
    for z,d in((4.94,-1),(4.54,1)): b.box(s*.05,0,z+d*.035,.08,2.0,.012,'green'); b.box(s*.016,0,z+d*.045,.012,2.0,.08,'green')
    for i in range(6):
        y=-.83+i*.333
        for z in(4.885,4.595): b.rivet((s*.022,y,z),(s,0,0),.012,'green')
        b.rivet((s*.09,y,4.500),(0,0,-1),.012,'green')
    b.box(s*.03,0,4.74,.045,.07,.42,'green',.004)
OB['beam']=b.done()
# ---- track, 2.1 m, three sleepers.  y=0 is the track centre, +y the third rail side
t=P('track'); z0=-D
def railp(y,sc_=1.):
    pr=[(-.065,0),(-.065,.010),(-.018,.028),(-.009,.050),(-.009,.108),(-.034,.122),(-.036,.142),(-.027,.150),(.027,.150),(.036,.142),(.034,.122),(.009,.108),(.009,.050),(.018,.028),(.065,.010),(.065,0)]; t.sweep([(y+a*sc_,z0+.02+b*sc_) for a,b in pr],-1.05,1.05,'rail')
for s in(-1,1): railp(s*.7175)
for i,x in enumerate((-.7,0,.7)):
    ox=(0,.012,-.02)[i]; t.box(x+ox,.10,z0-.055,.245,2.62,.15,'wood',.012,Matrix.Rotation((.01,-.014,.004)[i],4,'Z'))
    for s in(-1,1):
        t.box(x+ox,s*.7175,z0+.026,.20,.36,.018,'rail',.005)
        for q in(-1,1): t.box(x+ox+.03*q,s*.7175+q*.088,z0+.046,.055,.060,.028,'rail',.010); t.cyl((x+ox-.06,s*.7175+q*.13,z0+.03),(x+ox-.06,s*.7175+q*.13,z0+.062),.014,'rail',6)
t.lathe((0,1.28,z0+.02),(0,0,1),[(0,.055),(.05,.055),(.055,.035),(.075,.05),(.095,.035),(.115,.05),(.135,.035),(.15,.05),(.17,.05)],'white',12)
t.sweep([(1.28+a*1.0,z0+.19+b*.95) for a,b in((-.055,0),(-.055,.010),(-.018,.028),(-.012,.05),(-.012,.095),(-.036,.108),(-.036,.142),(.036,.142),(.036,.108),(.012,.095),(.012,.05),(.018,.028),(.055,.010),(.055,0),(-.055,0))],-1.05,1.05,'rail')
t.box(0,1.33,z0+.44,2.1,.26,.030,'wood',.004)
for x in(-.7,.35): t.tube([(x,1.40,z0+.02),(x,1.42,z0+.30),(x,1.42,z0+.43)],.014,'rail',6)
OB['track']=t.done()
# ---- platform edge, 1.8 m.  y=0 is the drop, +y the platform
e=P('edge'); e.box(0,.135,-.045,1.796,.39,.10,'conc',.014); e.box(0,.10,.0062,1.79,.10,.0012,'line'); e.quad((-.9,.335,.006),(.9,.335,.006),(.9,.935,.006),(-.9,.935,.006),'tact'); e.quad((-.9,.335,-.02),(.9,.335,-.02),(.9,.335,.006),(-.9,.335,.006),'tact'); e.quad((-.9,.935,-.02),(.9,.935,-.02),(.9,.935,.006),(-.9,.935,.006),'tact'); OB['edge']=e.done()
# ---- small things
g=P('signal'); g.box(0,.05,0,.30,.10,.70,'black',.02); g.box(0,-.012,0,.34,.02,.76,'black',.01); g.box(0,.12,0,.10,.10,.30,'galv',.01); g.tube([(0,.14,-.15),(0,.14,-1.2)],.022,'galv')
for z in(-.17,.17):
    g.ring(0,z,.10,.10,.05,-.022,.022,-.014,'galv',4); n=12; pts=[(math.cos(math.pi*(i/n)),math.sin(math.pi*(i/n))) for i in range(n+1)]; vs=[(.082*a,-.02,z+.082*bb) for a,bb in pts]+[(.088*a,-.20,z+.088*bb-.02) for a,bb in pts]; g.add(vs,[(i,i+1,n+2+i,n+1+i) for i in range(n)],'black')
g.box(0,-.03,-.46,.24,.01,.14,'white',.004); OB['signal']=g.done()
h=P('bulkhead'); h.lathe((0,0,0),(0,-1,0),[(0,.13),(.03,.13),(.045,.115),(.05,.10)],'galv',20); h.tube([(0,.0,.12),(0,0,.45)],.012,'galv',6)
for a in range(4): q=a*math.pi/4; h.tube([(math.cos(q)*.112*math.cos(w),-.045-.10*math.sin(w),math.sin(q)*.112*math.cos(w)) for w in [math.pi*i/8 for i in range(9)]],.0045,'galv',5)
h.tube([(.092*math.cos(i*math.pi/8),-.085,.092*math.sin(i*math.pi/8)) for i in range(17)],.0045,'galv',5); OB['bulkhead']=h.done()
f=P('batten'); f.box(0,0,0,1.56,.13,.09,'white',.012); f.sweep([(-.21,-.035),(-.20,-.030),(-.065,.022),(-.065,.028),(-.205,-.024)],-.77,.77,'white'); f.sweep([(.21,-.035),(.20,-.030),(.065,.022),(.065,.028),(.205,-.024)],-.77,.77,'white')
for x in(-.755,.755): f.box(x,0,-.062,.035,.24,.075,'white',.006)
for x in(-.55,.55): f.tube([(x,0,.045),(x,0,.62)],.008,'galv',6)
OB['batten']=f.done()
i_=P('indic'); i_.box(0,0,0,2.50,.20,.50,'black',.025)
for s in(-1,1): i_.box(0,s*.100,.225,2.42,.03,.03,'galv',.004); i_.box(0,s*.100,-.225,2.42,.03,.03,'galv',.004); i_.tube([(s*.95,0,.24),(s*.95,0,1.30)],.020,'galv'); i_.box(s*.95,0,.262,.14,.12,.02,'galv',.004)
for s in(-1,1): [i_.box(s*1.21,q*.100,0,.03,.03,.48,'galv',.004) for q in(-1,1)]
OB['indic']=i_.done()
q=P('frame')
for s in(-1,1): q.box(s*.62,-.022,0,.06,.044,1.92,'galv',.008); q.box(0,-.022,s*.93,1.30,.044,.06,'galv',.008)
q.box(0,.0,0,1.22,.012,1.84,'black'); [q.bolt((a*.62,-.044,b_*.93),(0,-1,0),.010,'galv') for a in(-1,1) for b_ in(-1,0,1)]; OB['frame']=q.done()
for o in OB.values(): smooth(o)
obs=list(OB.values())
if MODE=='look':
    v=sys.argv[2]; [setattr(o,'hide_render',True) for o in obs]
    def dup(n,x=0,y=0,z=0,rz=0,sy=1): o=OB[n].copy(); o.hide_render=False; o.location=(x,y,z); o.rotation_euler=(0,0,rz); o.scale=(1,sy,1); sc.collection.objects.link(o); return o
    for i in range(-3,12): dup('ring',i,0)
    for i in range(-3,12): dup('ring',i,7,0,0,-1)
    for i in range(-1,6): dup('cable',i*2,0)
    for i in range(-1,6): dup('track',i*2.1,2.45,0,math.pi)
    for i in range(-1,6): dup('edge',i*1.8,4.0)
    me=bpy.data.meshes.new('pl'); me.from_pydata([(-20,4.3,-.005),(20,4.3,-.005),(20,12,-.005),(-20,12,-.005),(-20,0,-D),(20,0,-D),(20,4.05,-D),(-20,4.05,-D),(20,4.05,0),(-20,4.05,0)],[],[(0,1,2,3),(4,5,6,7),(6,7,9,8)]); go=bpy.data.objects.new('pl',me); sc.collection.objects.link(go); me.materials.append(MATS['conc'])
    dup('column',1.5,5.6); dup('column',7.5,5.6); [dup('beam',x,y) for x in(1.5,7.5) for y in(5.6,3.6)]; dup('signal',2.6,.42,1.75); dup('bulkhead',4,.22,2.2,math.pi); dup('batten',2.2,4.6,3.9); dup('batten',3.8,4.6,3.9); dup('indic',4.2,5.6,3.2); dup('frame',.2,.35,1.6,math.pi)
    for x,y,p in((3,4.6,120),(9,4.6,60),(-1,4.6,60)): li=bpy.data.lights.new('a','AREA'); li.energy=p; li.size=3; li.size_y=.25; li.shape='RECTANGLE'; li.color=(.88,1,.9); lo=bpy.data.objects.new('a',li); lo.location=(x,y,3.82); sc.collection.objects.link(lo)
    V=dict(hall=((-1.6,5.4,1.6),(5.5,1.2,.9),75),track=((.6,3.2,.75),(5,1.2,-.6),75),near=((2.6,4.9,.75),(3.0,3.2,-.5),70)); render(H+f'stn_{v}.png',*V[v],res=(960,540),spp=20); sys.exit()
SZ=int(sys.argv[2]) if len(sys.argv)>2 else 256
smart(obs,dict(column=.75,beam=.7,track=.9,cable=.6,ring=1.,edge=1.25,signal=.8,frame=.7,indic=.7),ang=66)
for o in obs: print(o.name,'px/m at 2048:',round(density(o,2048)))
json.dump({o.name:geom(o) for o in obs},open(H+'stn_geo.json','w'))
if MODE=='bake':
    for j,o in enumerate(obs): o.location=(0,j*30,0)
    res=bake(obs,SZ,(('DIFFUSE',6),('ROUGHNESS',3),('NORMAL',6)),'S'); np.savez_compressed(H+f'stn_{SZ}.npz',**res); print('saved')
