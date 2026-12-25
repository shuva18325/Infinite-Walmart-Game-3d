"""Outer safety door.  blast.py look [k p view] | bake SIZE | geo     x across, -y the danger side, z up; one leaf is x>=0"""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from blend_lib import *
MODE=sys.argv[1]; CZ=.98; RD=.392; RODS=(.60,1.36); WIN=(.17,.83,1.53,1.86); HT=2.71
def hazard(k):                                       # yellow and black, half worn off
    c,r,h=paint((.52,.30,.022),-.02,.8,.46,.3)(k); s=k.ma('FRACT',k.mul(k.add(k.ma('ABSOLUTE',k.X),k.Z),4.6)); w=k.add(k.mul(k.noise(9,8,.68),.6),k.mul(k.noise(46,6,.7),.35)); b=k.mul(k.step(s,.49,.51),k.step(w,.58,.52)); return k.mix(k.mul(b,.96),c,k.mix(k.noise(30),(.012,.012,.012),(.035,.032,.028))),k.fmix(b,r,.62),h
def burnished(k):                                    # turned steel: rings around the centre
    R=k.ma('SQRT',k.add(k.mul(k.X,k.X),k.mul(k.Z,k.Z))); q=k.n('ShaderNodeTexNoise',noise_dimensions='1D'); k.L.new(k.mul(R,150.),q.inputs['W']); g=q.outputs[0]; m,f=k.noise(8,6,.66),k.noise(50,5,.7); c=k.mix(g,(.23,.235,.235),(.44,.44,.43)); gr=k.step(k.add(k.mul(m,.7),k.mul(f,.25)),.48,.62); c=k.mix(k.mul(gr,.6),c,(.070,.055,.040)); ru=k.step(k.add(k.mul(m,.6),k.mul(f,.35)),.60,.66); c=k.mix(k.mul(ru,.8),c,k.rust()); c=k.mix(k.mul(k.edge,.5),c,(.55,.545,.53)); return k.dirty(c,.35),k.fmix(gr,k.add(.24,k.mul(g,.14)),.58),k.add(k.mul(g,.22),k.mul(ru,.3))
def plate(k): m,f=k.noise(9,7,.68),k.noise(44,6,.7); c=k.mix(m,(.10,.10,.098),(.21,.205,.195)); r=k.step(k.add(k.mul(m,.6),k.mul(f,.35)),.56,.63); c=k.mix(k.mul(r,.85),c,k.rust()); c=k.mix(k.mul(k.edge,.35),c,(.34,.335,.32)); return k.dirty(c,.5),k.add(.42,k.mul(m,.25)),k.mul(r,.4)
def rubber(k): f=k.noise(30,5,.7); return k.mix(f,(.010,.010,.010),(.030,.028,.026)),.8,None
def chrome(k): f=k.noise(12,5,.65); g=k.step(f,.5,.68); return k.mix(k.mul(g,.7),(.42,.42,.41),(.15,.115,.08)),k.add(.17,k.mul(g,.4)),None
finish('paint',paint((.205,.240,.228),-.035,.8,.46,.25)); finish('rib',paint((.262,.292,.275),-.045,.8,.44,.2)); finish('deep',paint((.085,.098,.098),-.04,.6,.5,.2)); finish('haz',hazard); finish('red',paint((.42,.030,.018),-.045,.7,.38)); finish('steel',plate); finish('disc',burnished); finish('rubber',rubber); finish('chrome',chrome); finish('frame',paint((.125,.138,.142),-.035,.8,.47,.2))
OB={}
def edgebolts(p,xs,zs,y,s,r=.014,m='steel'):
    for x in xs:
        for z in zs: p.bolt((x,y,z),(0,s,0),r,m)
def louvre(p,x0,x1,z0,z1,y,s,n):
    p.box((x0+x1)/2,s*y,(z0+z1)/2,x1-x0,.012,z1-z0,'rubber')
    for i in range(n): p.box((x0+x1)/2,s*(y+.016),z0+(i+.5)*(z1-z0)/n,x1-x0,.030,(z1-z0)/n*.42,'steel',.003,Matrix.Rotation(-s*.5,4,'X'))
def rack(p,x0,x1,s):
    p.box((x0+x1)/2,s*.178,2.560,x1-x0,.040,.050,'steel',.004); n=round((x1-x0)/.0583)
    for i in range(n): x=x0+(i+.5)*(x1-x0)/n; p.add([(x-.020,s*.160,2.584),(x+.020,s*.160,2.584),(x+.010,s*.160,2.618),(x-.010,s*.160,2.618),(x-.020,s*.196,2.584),(x+.020,s*.196,2.584),(x+.010,s*.196,2.618),(x-.010,s*.196,2.618)],[(0,1,2,3),(4,5,6,7),(1,2,6,5),(2,3,7,6),(3,0,4,7)],'steel')
L=P('leaf')
for s in(-1,1):
    L.sheet(.03,1.,.01,HT,s*.10,'paint',WIN)
    for z,h in((.050,.080),(.475,.075),(1.475,.060),(1.915,.070),(2.665,.080)):
        x0=.10; L.box((x0+.91)/2,s*.132,z,.91-x0,.066,h,'rib',.012)
    L.box(.955,s*.138,HT/2,.09,.078,HT-.02,'rib',.014)
    for z0,z1 in((.02,CZ-.485),(CZ+.485,HT-.01)): L.box(.070,s*.138,(z0+z1)/2,.075,.078,z1-z0,'rib',.012)
    # housing for the lock: half a heavy ring with a dark well behind it
    n=26; an=[-math.pi/2+math.pi*i/n for i in range(n+1)]; prof=[(.402,.100),(.402,.205),(.414,.218),(.462,.218),(.482,.196),(.482,.100)]
    L.add([(r*math.cos(a),s*y,CZ+r*math.sin(a)) for r,y in prof for a in an],[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(len(prof)-1) for i in range(n)],'rib')
    for q in(-1,1): L.add([(.0005,s*y,CZ+q*r) for r,y in prof],[tuple(range(len(prof)))],'steel')
    L.add([(0,s*.104,CZ)]+[(.403*math.cos(a),s*.104,CZ+.403*math.sin(a)) for a in an],[(0,i+1,i+2) for i in range(n)],'deep')
    for a in(-1.25,-.75,-.25,.25,.75,1.25): L.bolt((.438*math.cos(a),s*.218,CZ+.438*math.sin(a)),(0,s,0),.016,'steel')
    for a in(-.62,.62):                              # braces from the ring out to the corners
        c_,s_=math.cos(a),math.sin(a); l=.40; L.box(.47*c_+l/2*c_,s*.124,CZ+.47*s_+l/2*s_,l,.050,.075,'rib',.010,Matrix.Rotation(-a,4,'Y'))
    L.box(.70,s*.114,CZ,.42,.030,.22,'deep',.008); L.box(.70,s*.128,CZ,.34,.012,.15,'steel',.004); edgebolts(L,(.545,.855),(CZ-.055,CZ+.055),s*.134,s,.009)
    L.box(.51,s*.106,.263,.80,.020,.335,'haz',.004); edgebolts(L,(.15,.33,.51,.69,.87),(.125,.40),s*.116,s,.011)
    for z in RODS:                                   # guides for the locking bars
        for x in(.60,.86): L.box(x,s*.150,z,.075,.100,.105,'steel',.012); L.bolt((x,s*.200,z+.036),(0,s,0),.008,'chrome'); L.bolt((x,s*.200,z-.036),(0,s,0),.008,'chrome')
    w0,w1,z0,z1=WIN; L.ring((w0+w1)/2,(z0+z1)/2,w1-w0-.03,z1-z0-.03,.045,s*.098,.085,s*.088,'red',4); L.ring((w0+w1)/2,(z0+z1)/2,w1-w0-.05,z1-z0-.05,.040,s*.080,.020,s*.034,'rubber',4)
    for x in(.20,.41,.59,.80): L.bolt((x,s*.186,z1+.028),(0,s,0),.012,'steel'); L.bolt((x,s*.186,z0-.028),(0,s,0),.012,'steel')
    edgebolts(L,(.955,),[.15+i*.241 for i in range(11)],s*.177,s,.013); edgebolts(L,(.070,),(.15,.36,1.56,1.78,2.02,2.24,2.46),s*.177,s,.013); edgebolts(L,(.28,.50,.72),(1.915,),s*.165,s,.012)
    L.box(.51,s*.104,2.285,.78,.014,.66,'paint',.006); edgebolts(L,(.15,.51,.87),(1.985,),s*.111,s,.008); rack(L,.0,1.,s)
    L.tube([(.20,s*.115,1.90),(.20,s*.125,2.02),(.13,s*.128,2.10),(.13,s*.128,2.50)],.014,'rubber',7)
for a,b in(((.03,.01),(1.,.01)),((1.,HT),(.03,HT)),): L.quad((a[0],-.10,a[1]),(b[0],-.10,b[1]),(b[0],.10,b[1]),(a[0],.10,a[1]),'steel')
L.box(.030,0,HT/2,.030,.21,HT-.02,'steel',.006); L.box(.016,0,HT/2,.020,.060,HT-.04,'rubber',.004)
w0,w1,z0,z1=WIN
for a,b in(((w0,z0),(w1,z0)),((w1,z0),(w1,z1)),((w1,z1),(w0,z1)),((w0,z1),(w0,z0))): L.quad((a[0],-.10,a[1]),(b[0],-.10,b[1]),(b[0],.10,b[1]),(a[0],.10,a[1]),'rubber')
OB['leaf']=L.done()
E_=P('ext')
for s in(-1,1):
    E_.sheet(1.,1.5,.01,HT,s*.10,'paint')
    for z,h in((.050,.080),(.475,.075),(1.475,.060),(1.915,.070),(2.665,.080)): E_.box(1.205,s*.132,z,.41,.066,h,'rib',.012)
    E_.box(1.455,s*.138,HT/2,.09,.078,HT-.02,'rib',.014); E_.box(1.205,s*.106,.263,.40,.020,.335,'haz',.004); edgebolts(E_,(1.04,1.205,1.37),(.125,.40),s*.116,s,.011)
    louvre(E_,1.06,1.36,.70,1.26,.108,s,9); louvre(E_,1.06,1.36,1.56,1.83,.108,s,5); E_.box(1.21,s*.112,.98,.38,.026,.040,'rib',.006); E_.box(1.205,s*.104,2.285,.38,.014,.66,'paint',.006)
    edgebolts(E_,(1.455,),[.15+i*.241 for i in range(11)],s*.177,s,.013); edgebolts(E_,(1.10,1.30),(1.915,.475),s*.165,s,.012); rack(E_,1.,1.5,s)
    for z in RODS: E_.box(1.36,s*.150,z,.075,.100,.105,'steel',.012)
E_.quad((1.5,-.10,.01),(1.5,.10,.01),(1.5,.10,HT),(1.5,-.10,HT),'steel'); OB['ext']=E_.done()
t=P('teeth')
for i in range(8): t.box(-.004,0,.095+i*.34,.070,.155,.158,'steel',.012); [t.box(-.004,s*.079,.095+i*.34,.060,.006,.14,'haz',.002) for s in(-1,1)]
OB['teeth']=t.done()
c=P('cam'); n=24; an=[-math.pi/2+math.pi*i/n for i in range(n+1)]                       # half a disc, flat side on x=0, face towards -y
def shell(prof,m):
    k=len(prof); c.add([(max(.004,r*math.cos(a)),-y,r*math.sin(a)) for r,y in prof for a in an],[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(k-1) for i in range(n)],m)
shell([(RD,.0),(RD,.082),(RD-.012,.094),(RD-.070,.094),(RD-.082,.078),(RD-.082,.052),(.150,.052)],'disc'); shell([(.150,.052),(.150,.100),(.138,.112),(.070,.112),(.060,.098),(.004,.098)],'disc')
for a0,a1 in((-1.50,1.50),): 
    prof=[(RD,.0),(RD,.082),(RD-.012,.094),(RD-.070,.094),(RD-.082,.078),(RD-.082,.052),(.150,.052),(.150,.100),(.138,.112),(.070,.112),(.060,.098),(.004,.098),(.004,0)]
    for z in(-1,1): c.add([(.004,-y,z*r) for r,y in prof],[tuple(range(len(prof)))],'steel')
for a in(-1.18,-.59,0,.59,1.18):                                                         # spokes and lug nuts
    c_,s_=math.cos(a),math.sin(a); c.box(.232*c_,-.064,.232*s_,.150,.030,.055,'disc',.008,Matrix.Rotation(-a,4,'Y'))
for a in(-1.4,-.88,-.30,.30,.88,1.4): c.bolt(((RD-.042)*math.cos(a),-.094,(RD-.042)*math.sin(a)),(0,-1,0),.017,'chrome')
c.box(.012,-.128,.0,.016,.036,.27,'red',.005); c.box(.040,-.122,.115,.075,.026,.034,'red',.006); c.box(.040,-.122,-.115,.075,.026,.034,'red',.006)      # grip, split down the middle
for z in(-.24,.24): c.add([(.018,-.0955,z*1.46-.02),(.018,-.0955,z*1.46+.02),(.050,-.0955,z*1.46)],[(0,1,2)],'red')
OB['cam']=c.done()
r=P('rod'); r.lathe((0,0,0),(1,0,0),[(0,.020),(.01,.028),(.955,.028),(.985,.022),(1.0,.012)],'chrome',14); OB['rod']=r.done()
g=P('cog'); nt=14; pts=[]
for i in range(nt):
    for f,rr in((-.30,.108),(-.17,.137),(.17,.137),(.30,.108)): a=(i+f)/nt*2*math.pi; pts.append((rr*math.cos(a),rr*math.sin(a)))
k=len(pts); g.add([(x,y,z) for y in(-.022,.022) for x,z in pts]+[(0,-.022,0),(0,.022,0)],[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[(2*k,i,(i+1)%k) for i in range(k)]+[(2*k+1,k+i,k+(i+1)%k) for i in range(k)],'steel')
for s in(-1,1): g.lathe((0,s*.020,0),(0,s,0),[(0,.052),(.016,.050),(.020,.030),(.030,.026)],'chrome',12); [g.lathe((.078*math.cos(q*math.pi/2.5),s*.021,.078*math.sin(q*math.pi/2.5)),(0,s,0),[(0,.013),(.002,.012)],'rubber',8) for q in range(5)]
OB['cog']=g.done()
j=P('jamb')                                                                                # x=0 is the opening edge
for s in(-1,1):
    j.add([(x,y,z) for z in(.0,2.80) for x,y in((0,s*.27),(0,s*.52),(.10,s*.655),(.34,s*.655),(.34,s*.27))],[(0,1,6,5),(1,2,7,6),(3,4,9,8),(4,0,5,9),(2,3,8,7),(0,1,2,3,4),(5,6,7,8,9)],'frame')
    c_,s_=.05,.5875; a=math.atan2(.135,.10)
    j.box(.054,s*.592,1.42,.135,.010,2.64,'haz',.003,Matrix.Rotation(s*a,4,'Z')); j.box(.235,s*.665,1.40,.16,.030,2.62,'rib',.010); j.box(.235,s*.684,.30,.19,.030,.52,'steel',.010)
    edgebolts(j,(.185,.285),(.10,.30,.50),s*.699,s,.013); edgebolts(j,(.235,),[.68+i*.27 for i in range(8)],s*.680,s,.013)
    for z in RODS: j.box(.045,s*.245,z,.09,.050,.17,'steel',.010); j.box(-.004,s*.42,z,.03,.20,.20,'rib',.010); [j.bolt((-.018,s*(.42+q*.07),z+w*.07),(-1,0,0),.010,'steel') for q in(-1,1) for w in(-1,1)]
    for i in range(6): j.box(-.004,s*.40,1.98+i*.075,.018,.17,.026,'rubber',.003)                    # vents
    j.box(-.002,s*.40,2.17,.012,.21,.50,'steel',.004); j.tube([(.30,s*.70,2.62),(.30,s*.70,.66)],.016,'steel',8)
j.box(.17,0,1.40,.02,.54,2.80,'rubber'); j.box(.09,0,-.0,.18,1.0,.024,'steel',.004); OB['jamb']=j.done()
u=P('lin')                                                                                # 2 m wide, z from the top of the opening
def beam(p,x0,x1):
    for s in(-1,1):
        w=x1-x0; m=(x0+x1)/2; p.add([(x,y,z) for x in(x0,x1) for y,z in((s*.27,2.72),(s*.52,2.72),(s*.655,2.83),(s*.655,3.12),(s*.27,3.12))],[(0,1,6,5),(1,2,7,6),(2,3,8,7),(3,4,9,8),(4,0,5,9),(0,1,2,3,4),(5,6,7,8,9)],'frame')
        a=math.atan2(.11,.135); p.box(m,s*.592,2.772,w-.01,.150,.010,'haz',.003,Matrix.Rotation(s*a,4,'X')); p.box(m,s*.665,3.065,w,.030,.09,'rib',.010); n=max(2,round(w/.25)); edgebolts(p,[x0+(i+.5)*w/n for i in range(n)],(3.065,),s*.680,s,.013)
    p.box((x0+x1)/2,0,3.0,x1-x0,.54,.02,'rubber')
beam(u,-1.,1.)
for s in(-1,1):
    u.box(0,s*.735,2.985,.96,.17,.27,'rib',.018); u.box(0,s*.822,2.985,.80,.012,.19,'rubber',.004); u.ring(0,2.985,.80,.19,.03,s*.818,.022,s*.018,'steel',3)
    for q in(-1,1):
        for i in range(5): u.box(q*(.515+i*.030),s*.715,2.985,.012,.12,.22,'steel',.003)
        u.lathe((q*.62,s*.262,2.735),(0,-s,0),[(0,.045),(.06,.045)],'chrome',12)
        u.tube([(q*.66,s*.70,3.02),(q*.98,s*.70,3.02)],.016,'steel',8)
OB['lin']=u.done(); v=P('lext'); beam(v,0,.5); OB['lext']=v.done(); w_=P('lend'); beam(w_,0,.34); OB['lend']=w_.done()
b=P('box'); b.box(0,.05,0,.30,.10,.44,'frame',.014); b.box(0,-.004,.0,.25,.014,.38,'rib',.006); b.box(0,-.014,.115,.19,.012,.095,'rubber',.004); b.lathe((0,-.008,-.06),(0,-1,0),[(0,.070),(.010,.068),(.014,.056),(.022,.056)],'haz',20); b.lathe((0,-.028,-.06),(0,-1,0),[(0,.050),(.022,.050),(.032,.040),(.034,.0)],'red',20)
for x in(-.105,.105):
    for z in(-.17,.17): b.bolt((x,-.011,z),(0,-1,0),.008,'steel')
b.tube([(0,.05,.22),(0,.05,.62)],.016,'steel',8); b.tube([(-.07,-.012,-.165),(.07,-.012,-.165)],.006,'steel',6); OB['box']=b.done()
for o in OB.values(): smooth(o)
GA=[OB[n] for n in('leaf','ext','teeth','cam','rod','cog')]; GB=[OB[n] for n in('jamb','lin','lext','lend','box')]
if MODE=='look':
    kk,pp,view=float(sys.argv[2]),float(sys.argv[3]),sys.argv[4]; W=1.5 if len(sys.argv)<6 else float(sys.argv[5])
    for o in OB.values(): o.hide_render=True
    def dup(n,x=0,y=0,z=0,sx=1,rz=0,ry=0): o=OB[n].copy(); o.hide_render=False; o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Diagonal((sx,1,1,1)); sc.collection.objects.link(o); return o
    for s in(-1,1):
        X=s*pp*(W-.02); dup('leaf',X,0,0,s); dup('teeth',X,0,0 if s<0 else .17,s)
        if W>1.2: dup('ext',X,0,0,s)
        for f in(0,1):                                                                      # both faces
            cc=OB['cam'].copy(); cc.hide_render=False; sc.collection.objects.link(cc); a=(1-kk)*math.pi/2*(1 if f==0 else -1)
            cc.matrix_world=Matrix.Translation((X,(-.105 if f==0 else .105),CZ))@Matrix.Rotation(math.pi*f,4,'Z')@Matrix.Rotation(a*(1 if f==0 else -1)+(0 if (s>0)!=(f==1) else math.pi),4,'Y')
            for z in RODS: ro=dup('rod',X+s*(.46+.14*(1-kk)),(-1 if f==0 else 1)*.152,z,s*(W-.46))
        dup('jamb',s*W,0,0,s); dup('lend',s*W,0,0,s)
        if W>1.2: dup('lext',s*1.,0,0,s)
        for q in(-1,1): dup('cog',s*.62,q*.20,2.728,1,0,pp*8)
    dup('lin'); dup('box',W+.68,-.60,1.38)
    me=bpy.data.meshes.new('pl'); q=[(-6,-6,0),(6,-6,0),(6,4,0),(-6,4,0)]; ww=W+.05; q+=[(-6,-.5,0),(-ww,-.5,0),(-ww,-.5,5),(-6,-.5,5),(ww,-.5,0),(6,-.5,0),(6,-.5,5),(ww,-.5,5),(-ww,-.5,2.9),(ww,-.5,2.9)]
    me.from_pydata(q,[],[(0,1,2,3),(4,5,6,7),(8,9,10,11),(12,13,11,6)]); po=bpy.data.objects.new('pl',me); sc.collection.objects.link(po); me.materials.append(MATS['steel'])
    for x,y,z,e,c_ in((-1.8,-3.2,4.6,150,(1,.96,.9)),(2.6,-2.0,3.6,50,(.7,.85,1)),(0,2.5,3.5,60,(.9,1,.95))): li=bpy.data.lights.new('a','AREA'); li.energy=e; li.size=.9; li.color=c_; lo=bpy.data.objects.new('a',li); lo.location=(x,y,z); lo.rotation_euler=(Vector((0,0,1.2))-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(lo)
    V=dict(front=((.35,-3.9,1.62),(0,0,1.42),66),near=((.75,-1.75,1.62),(-.12,0,1.12),66)); render(H+f'look_{view}_{kk}_{pp}_{W}.png',*V[view],res=(900,620),spp=18); sys.exit()
SZ=int(sys.argv[2]) if len(sys.argv)>2 else 256
smart(GA,dict(rod=.6,cog=.8,teeth=.7,cam=1.25),ang=66); smart(GB,dict(box=1.3,lend=.8,lext=.8),ang=66)
for o in GA+GB: print(o.name,'px/m at 2048:',round(density(o,2048)))
json.dump(dict(parts={o.name:geom(o) for o in GA+GB},hole=WIN),open(H+'geo.json','w'))
if MODE=='bake':
    for i,o in enumerate(GA+GB): o.location=(0,i*20,0)
    which=sys.argv[3]; K=(('DIFFUSE',6),('ROUGHNESS',3),('NORMAL',6)); res=bake(GA if which=='A' else GB,SZ,K,which); np.savez_compressed(H+f'bake{which}_{SZ}.npz',**res); print('saved')
