"""Freight lift safety gate: two steel jaws in a portal.  gate.py model|bake [size]  -> gate.blend, *.png, gate.json"""
import bpy,bmesh,sys,os,math,json,base64,io,random,numpy as np
from mathutils import Vector,Matrix
H=os.path.dirname(os.path.abspath(__file__))+'/'; A=H+'../room/a/'; MODE=sys.argv[1]; SZ=int(sys.argv[2]) if len(sys.argv)>2 else 512; T=int(os.environ.get('T','4'))
sys.path.insert(0,H)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; R=random.Random(3)
def seam(x):
    p=.3125; u=((x+1.25)%p)/p
    return 1.235+.135*(1 if .10<=u<=.40 else 0 if u>=.5 else (u/.10 if u<=.10 else (.5-u)/.10))
# ---- shapes: everything goes in one bmesh per piece, with a material slot per finish ----
SLOT={'paint':0,'steel':1,'frame':2,'chrome':3,'rubber':4,'red':5}
class P:
    def __init__(s,n): s.n=n; s.b=bmesh.new()
    def add(s,vs,fs,m):
        v=[s.b.verts.new(p) for p in vs]
        for f in fs:
            try: q=s.b.faces.new([v[i] for i in f]); q.material_index=SLOT[m]
            except ValueError: pass
    def box(s,x,y,z,w,d,h,m,bev=0,rot=None):
        a,b,c=w/2,d/2,h/2; e=min(bev,a*.9,b*.9,c*.9)
        if e<=0: vs=[(i*a,j*b,k*c) for i in(-1,1) for j in(-1,1) for k in(-1,1)]; fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        else:                                                                    # chamfer the edges that run along z and x faces
            t=bmesh.new(); bmesh.ops.create_cube(t,size=1,matrix=Matrix.Diagonal((w,d,h,1))); bmesh.ops.bevel(t,geom=t.edges[:],offset=e,segments=1,affect='EDGES'); t.verts.index_update(); vs=[tuple(v.co) for v in t.verts]; fs=[[v.index for v in f.verts] for f in t.faces]; t.free()
        M=Matrix.Translation((x,y,z))@(rot or Matrix()); s.add([M@Vector(v) for v in vs],fs,m)
    def cyl(s,a,b,r,m,n=16,r2=None,caps=True):
        a,b=Vector(a),Vector(b); r2=r if r2 is None else r2; w=(b-a).normalized(); u=w.orthogonal().normalized(); v=w.cross(u); vs=[]
        for c,q in((a,r),(b,r2)): vs+=[c+q*(math.cos(i*2*math.pi/n)*u+math.sin(i*2*math.pi/n)*v) for i in range(n)]
        s.add(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+([tuple(range(n-1,-1,-1)),tuple(range(n,2*n))] if caps else []),m)
    def bolt(s,x,y,z,sy,r=.019): s.cyl((x,y,z),(x,y+sy*.006,z),r*1.35,'steel',8); s.cyl((x,y+sy*.006,z),(x,y+sy*.02,z),r,'steel',6)
    def tube(s,pts,r,m,n=10):
        for a,b in zip(pts,pts[1:]): s.cyl(a,b,r,m,n)
    def done(s,o=(0,0,0)):
        bmesh.ops.remove_doubles(s.b,verts=s.b.verts[:],dist=2e-5)
        bmesh.ops.recalc_face_normals(s.b,faces=s.b.faces[:]); me=bpy.data.meshes.new(s.n); s.b.to_mesh(me); s.b.free(); ob=bpy.data.objects.new(s.n,me); sc.collection.objects.link(ob)
        for m in SLOT: me.materials.append(MATS[s.n in('upper','lower','wheel') and 'A' or 'B'][m])
        me.transform(Matrix.Translation(-Vector(o))); ob.location=o; return ob
# ---- materials ----
def mats(atlas,img):
    out={}
    for k in SLOT:
        m=bpy.data.materials.new(atlas+k); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; B=N['Principled BSDF']
        def n(t,**kw):
            q=N.new(t)
            for a,b in kw.items(): setattr(q,a,b)
            return q
        def val(v): q=n('ShaderNodeValue'); q.outputs[0].default_value=v; return q.outputs[0]
        def math_(op,a,b=0.,c=None,clamp=False):
            q=n('ShaderNodeMath',operation=op,use_clamp=clamp)
            for i,x in enumerate((a,b) if c is None else (a,b,c)):
                if isinstance(x,(int,float)): q.inputs[i].default_value=x
                else: L.new(x,q.inputs[i])
            return q.outputs[0]
        def mix(f,a,b):
            q=n('ShaderNodeMix',data_type='RGBA'); 
            for i,x in ((0,f),(6,a),(7,b)):
                if isinstance(x,(int,float)): q.inputs[i].default_value=x
                elif isinstance(x,tuple): q.inputs[i].default_value=(*x,1)
                else: L.new(x,q.inputs[i])
            return q.outputs[2]
        def fmix(f,a,b): return math_('ADD',math_('MULTIPLY',a,math_('SUBTRACT',1.,f)),math_('MULTIPLY',b,f))
        def step(x,a,b): q=n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); L.new(x,q.inputs[0]); q.inputs[1].default_value=a; q.inputs[2].default_value=b; return q.outputs[0]
        geo=n('ShaderNodeNewGeometry'); pos=geo.outputs['Position']; sep=n('ShaderNodeSeparateXYZ'); L.new(pos,sep.inputs[0]); X,Y,Z=sep.outputs
        nrm=n('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'],nrm.inputs[0]); ny=nrm.outputs[1]
        def noise(sc_,det=6,rough=.6,stretch=None):
            q=n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=sc_; q.inputs['Detail'].default_value=det; q.inputs['Roughness'].default_value=rough
            if stretch: mp=n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; L.new(pos,mp.inputs[0]); L.new(mp.outputs[0],q.inputs[0])
            else: L.new(pos,q.inputs[0])
            return q.outputs[0]
        def tex(path,scale,cs='sRGB'):
            q=n('ShaderNodeTexImage',projection='BOX'); q.projection_blend=.2; q.image=bpy.data.images.load(path,check_existing=True); q.image.colorspace_settings.name=cs; mp=n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; L.new(pos,mp.inputs[0]); L.new(mp.outputs[0],q.inputs[0]); return q.outputs[0]
        def bw(c): q=n('ShaderNodeRGBToBW'); L.new(c,q.inputs[0]); return q.outputs[0]
        # worn edges: rounded normal differs from the flat one near a corner
        bv=n('ShaderNodeBevel',samples=8); bv.inputs[0].default_value=.012; dot=n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); L.new(bv.outputs[0],dot.inputs[0]); L.new(geo.outputs['True Normal'],dot.inputs[1]); edge=step(math_('SUBTRACT',1.,dot.outputs['Value']),.01,.13)
        ao=n('ShaderNodeAmbientOcclusion',samples=12); ao.inputs['Distance'].default_value=.16; crev=step(math_('SUBTRACT',1.,ao.outputs['AO']),.22,.75)
        big,mid,fine=noise(1.7,5),noise(9,8,.68),noise(46,6,.7); runs=noise(5,5,.6,(3.2,3.2,.16))
        plate_=tex(A+'metal_plate_02/textures/metal_plate_02_diff_1k.jpg',1.9); green=tex(A+'green_metal_rust/textures/green_metal_rust_diff_2k.jpg',.85)
        rust=mix(step(mid,.35,.68),(.055,.020,.010),mix(fine,(.20,.065,.018),(.33,.13,.04)))
        steel=mix(.55,mix(step(mid,.3,.7),(.16,.155,.15),(.34,.33,.315)),plate_)
        base={'paint':(.62,.355,.045),'frame':(.075,.085,.088),'red':(.42,.035,.022)}.get(k)
        hgt=None; blk=scr=drip=val(0.)
        if atlas=='A' and k=='paint':
            def art(f,flip):
                c=n('ShaderNodeCombineXYZ'); L.new(math_('ADD',math_('MULTIPLY',X,-.4 if flip else .4),.5),c.inputs[0]); L.new(math_('DIVIDE',Z,2.72),c.inputs[1]); q=n('ShaderNodeTexImage',extension='CLIP'); q.image=bpy.data.images.load(H+f,check_existing=True); q.image.colorspace_settings.name='Non-Color'; L.new(c.outputs[0],q.inputs[0]); s=n('ShaderNodeSeparateColor'); L.new(q.outputs[0],s.inputs[0]); return s.outputs
            f,b=art('front.png',0),art('back.png',1); fr,bk=step(ny,-.45,-.75),step(ny,.45,.75); pick=lambda i:math_('ADD',math_('MULTIPLY',f[i],fr),math_('MULTIPLY',b[i],bk)); blk,scr,drip=pick(0),pick(1),pick(2)
        if atlas=='B' and k=='paint': blk=step(math_('FRACT',math_('MULTIPLY',math_('ADD',math_('MULTIPLY',math_('ABSOLUTE',X),1.),Z),3.6)),.47,.50)
        if base:
            tone=math_('MULTIPLY',math_('ADD',math_('MULTIPLY',bw(green),5.2),math_('MULTIPLY',big,.55)),.95)
            col=mix(1.,(0,0,0),base); mul=n('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mul.inputs[0].default_value=1; mul.inputs[6].default_value=(*base,1); cc=n('ShaderNodeCombineColor'); [L.new(tone,cc.inputs[i]) for i in range(3)]; L.new(cc.outputs[0],mul.inputs[7]); col=mul.outputs[2]
            col=mix(math_('MULTIPLY',step(big,.42,.70),.38),col,tuple(c*.45+.05 for c in base))                                # sun-faded, greasy patches
            col=mix(math_('MULTIPLY',blk,step(math_('ADD',mid,math_('MULTIPLY',fine,.35)),.38,.56)),col,(.016,.016,.017))            # stencil, half rubbed off
            amt={'paint':.045,'frame':.015,'red':.02}[k]
            chipn=math_('ADD',math_('ADD',math_('MULTIPLY',mid,.62),math_('MULTIPLY',fine,.30)),math_('ADD',math_('MULTIPLY',edge,.30),math_('MULTIPLY',math_('SUBTRACT',big,.5),.55)))
            low=math_('MULTIPLY',step(Z,.75,.0),.12); chip=step(math_('ADD',math_('ADD',chipn,low),amt),.60,.635); halo=step(math_('ADD',math_('ADD',chipn,low),amt),.55,.63)
            bare=math_('MAXIMUM',step(math_('ADD',math_('MULTIPLY',edge,.75),math_('MULTIPLY',fine,.45)),.62,.80),math_('MULTIPLY',scr,step(fine,.28,.45)))
            run=math_('MAXIMUM',math_('MULTIPLY',drip,.85),math_('MULTIPLY',step(runs,.53,.74),.62))
            col=mix(math_('MULTIPLY',halo,.55),col,(.17,.07,.025)); col=mix(chip,col,rust); col=mix(run,col,(.115,.043,.016)); col=mix(bare,col,mix(fine,(.30,.29,.275),(.52,.51,.49)))
            rgh=fmix(bare,fmix(chip,fmix(blk,math_('ADD',.42,math_('MULTIPLY',mid,.24)),.62),.90),.34); hgt=math_('SUBTRACT',math_('ADD',math_('MULTIPLY',chip,-.5),math_('MULTIPLY',fine,.10)),math_('MULTIPLY',scr,1.3))
        elif k=='steel': r=step(math_('ADD',math_('MULTIPLY',mid,.7),math_('MULTIPLY',fine,.3)),.50,.62); col=mix(math_('MULTIPLY',r,.85),steel,rust); col=mix(edge,col,(.46,.45,.43)); rgh=fmix(r,.42,.88); hgt=math_('MULTIPLY',mid,.4)
        elif k=='chrome': col=mix(step(runs,.55,.75),(.60,.61,.62),(.20,.13,.07)); rgh=fmix(step(runs,.5,.75),.16,.55)
        else: col=mix(fine,(.012,.012,.013),(.035,.034,.033)); rgh=val(.82)
        col=mix(math_('MULTIPLY',step(math_('ADD',math_('MULTIPLY',big,.7),math_('MULTIPLY',mid,.4)),.52,.72),.55),col,(.045,.034,.022)); col=mix(math_('MULTIPLY',crev,.9),col,(.018,.014,.011)); dust=math_('MULTIPLY',math_('MULTIPLY',step(nrm.outputs[2],.5,.9),step(mid,.3,.6)),.6); col=mix(dust,col,(.13,.11,.09)); rgh=fmix(math_('MULTIPLY',crev,.8),rgh,.92)
        L.new(col,B.inputs['Base Color']); L.new(rgh,B.inputs['Roughness']); B.inputs['Metallic'].default_value=0
        bev2=n('ShaderNodeBevel',samples=8); bev2.inputs[0].default_value=.007; nn=bev2.outputs[0]
        if hgt is not None: bu=n('ShaderNodeBump'); bu.inputs['Strength'].default_value=.55; bu.inputs['Distance'].default_value=.0022; L.new(hgt,bu.inputs['Height']); L.new(nn,bu.inputs['Normal']); nn=bu.outputs[0]
        L.new(nn,B.inputs['Normal'])
        ti=n('ShaderNodeTexImage'); ti.image=img; N.active=ti; ti.select=True; out[k]=m
    return out
IMG={a:bpy.data.images.new('atlas'+a,SZ,SZ,float_buffer=True) for a in 'AB'}; MATS={a:mats(a,IMG[a]) for a in 'AB'}
# ---- the jaws: y=0 is the middle of the leaf, front faces -y ----
xs=sorted({round(-1.25+.3125*i+.3125*u,5) for i in range(8) for u in (0,.10,.40,.5)}|{1.25}); TH=.055
def slab(p,lowc,upc,m='paint',hole=None):
    prof=[(x,lowc(x),upc(x)) for x in xs]
    cuts=[-1.25]+[x for x in xs if -1.25<x]
    for s in(-1,1):
        y=s*TH
        for (a,l0,u0),(b,l1,u1) in zip(prof,prof[1:]):
            segs=[((l0,l1),(u0,u1))]
            if hole and a>=hole[0]-1e-4 and b<=hole[1]+1e-4: segs=[((l0,l1),(hole[2],)*2),((hole[3],)*2,(u0,u1))]
            for lo,hi in segs: p.add([(a,y,lo[0]),(b,y,lo[1]),(b,y,hi[1]),(a,y,hi[0])],[(0,1,2,3) if s<0 else (3,2,1,0)],m)
    for (a,l0,u0),(b,l1,u1) in zip(prof,prof[1:]):
        p.add([(a,-TH,l0),(b,-TH,l1),(b,TH,l1),(a,TH,l0)],[(3,2,1,0)],m); p.add([(a,-TH,u0),(b,-TH,u1),(b,TH,u1),(a,TH,u0)],[(0,1,2,3)],m)
    for (x,l,u) in(prof[0],prof[-1]): p.add([(x,-TH,l),(x,TH,l),(x,TH,u),(x,-TH,u)],[(0,1,2,3)],m)
    if hole:
        a,b,c,d=hole
        for q in ([(a,c),(b,c)],[(b,c),(b,d)],[(b,d),(a,d)],[(a,d),(a,c)]): p.add([(q[0][0],-TH,q[0][1]),(q[1][0],-TH,q[1][1]),(q[1][0],TH,q[1][1]),(q[0][0],TH,q[0][1])],[(0,1,2,3)],'rubber')
HX=.3125*1.5+.0; HOLE=(-.46875+.0,.46875,1.565,1.725); HOLE=(xs[min(range(len(xs)),key=lambda i:abs(xs[i]+.4875))],xs[min(range(len(xs)),key=lambda i:abs(xs[i]-.45))],1.565,1.725)
U,Lw=P('upper'),P('lower')
slab(U,lambda x:seam(x)+.006,lambda x:2.70,hole=HOLE); slab(Lw,lambda x:0.0,lambda x:seam(x)-.006)
for s in(-1,1):
    y=s*(TH+.019)
    for p,z0,z1 in((U,1.80,2.70),(Lw,0,1.14)):
        for x in(-1.03,1.03): p.box(x,y,(z0+z1)/2,.10,.038,z1-z0-.02,'paint',.010)                       # posts
        for x in(-1.19,1.19): p.box(x,y,(z0+z1)/2,.10,.038,z1-z0-.02,'paint',.010)
    for z,h in((2.60,.13),(1.80,.075)): U.box(0,s*(TH+.030),z,2.46,.060,h,'paint',.013)                   # beams
    U.box(0,s*(TH+.022),1.475,2.46,.044,.085,'paint',.012)
    for z,h in((1.115,.085),(.475,.075),(.045,.09)): Lw.box(0,s*(TH+.030),z,2.46,.060,h,'paint',.013)
    for x in(HOLE[0]-.035,HOLE[1]+.035): U.box(x,s*(TH+.018),1.645,.055,.036,.27,'steel',.008)
    for z in(1.545,1.745): U.box((HOLE[0]+HOLE[1])/2,s*(TH+.018),z,HOLE[1]-HOLE[0]+.12,.036,.045,'steel',.008)
    for x in np.linspace(HOLE[0]+.06,HOLE[1]-.06,6):
        for z in(1.545,1.745): U.bolt(x,s*(TH+.036),z,s,.010)
    for i in range(17):
        x=-1.17+i*.14625
        for z,p in((2.60,U),(1.80,U),(1.115,Lw),(.475,Lw),(.045,Lw)): p.bolt(x,s*(TH+.060),z,s)
        if abs(x)<.52 or abs(x)>1.05: U.bolt(x,s*(TH+.044),1.475,s,.014)
UP=U.done(); LO=Lw.done()
# lock wheel, one mesh used twice
Wh=P('wheel'); wc=(0,0,0)
Wh.cyl((0,-.135,0),(0,.135,0),.052,'chrome',18)
for s in(-1,1):
    y=s*.098
    n=28
    for i in range(n):
        a,b=i*2*math.pi/n,(i+1)*2*math.pi/n; Wh.cyl((.165*math.cos(a),s*.135,.165*math.sin(a)),(.165*math.cos(b),s*.135,.165*math.sin(b)),.017,'red',8,caps=False)
    for i in range(4): a=i*math.pi/2+.3; Wh.cyl((0,s*.128,0),(.165*math.cos(a),s*.135,.165*math.sin(a)),.013,'red',8)
    Wh.cyl((0,s*.118,0),(0,s*.158,0),.040,'steel',14); Wh.cyl((0,s*.062,0),(0,s*.100,0),.120,'steel',26,.108)
    for i in range(6): a=i*math.pi/3; Wh.bolt(.088*math.cos(a),s*.100,.088*math.sin(a),s,.010)
WH=Wh.done()
# ---- the portal ----
Fm=P('frame')
for s in(-1,1):
    Fm.box(s*1.665,-.02,1.33,.86,.44,2.66,'frame',.018)                                                   # pier
    Fm.box(s*1.262,-.02,1.33,.075,.47,2.64,'paint',.012)                                                  # yellow jamb
    Fm.box(s*1.70,-.252,.24,.70,.030,.40,'steel',.010); Fm.box(s*1.70,-.252,2.30,.70,.030,.13,'steel',.010)
    for x in(-.29,0,.29):
        for z in(.10,.38,2.30): Fm.bolt(s*1.70+x,-.267,z,-1,.017)
    x=s*1.985                                                                                             # hydraulic ram that lifts the jaw
    Fm.cyl((x,-.33,.60),(x,-.33,1.72),.058,'red',20); Fm.cyl((x,-.33,1.72),(x,-.33,1.78),.068,'steel',20); Fm.cyl((x,-.33,.52),(x,-.33,.60),.068,'steel',20); Fm.cyl((x,-.33,1.78),(x,-.33,2.66),.030,'chrome',16)
    for z in(.56,1.14,1.75): Fm.box(x,-.285,z,.17,.09,.05,'steel',.008)
    Fm.tube([(x-s*.075,-.33,.66),(x-s*.13,-.33,.66),(x-s*.13,-.27,.50),(x-s*.13,-.27,.04)],.014,'rubber',8)
Fm.box(0,-.03,3.385,4.20,.50,1.47,'frame',.022)                                                           # header, the upper jaw hides inside
Fm.box(0,-.295,2.735,4.22,.045,.17,'paint',.012); Fm.box(0,-.295,4.075,4.22,.045,.09,'steel',.010)
for x in np.linspace(-2.0,2.0,21): Fm.bolt(x,-.3175,4.075,-1,.014)
Fm.box(0,-.300,3.36,2.56,.050,.78,'steel',.014); Fm.box(0,-.322,3.36,2.36,.016,.59,'rubber',.004)         # sign tray
for x in(-1.21,1.21):
    for z in(3.05,3.36,3.67): Fm.bolt(x,-.325,z,-1,.016)
for s in(-1,1):
    for i in range(7): Fm.box(s*1.70,-.287,3.12+i*.052,.56,.022,.024,'rubber',.004,Matrix.Rotation(.5,4,'X'))  # louvres
    Fm.cyl((s*1.70,-.28,3.80),(s*1.70,-.35,3.80),.115,'steel',24); Fm.cyl((s*1.70,-.35,3.80),(s*1.70,-.37,3.80),.098,'rubber',24)
    for a in range(4): t=a*math.pi/2+math.pi/4; Fm.tube([(s*1.70+.105*math.cos(t),-.35,3.80+.105*math.sin(t)),(s*1.70+.105*math.cos(t),-.49,3.80+.105*math.sin(t)),(s*1.70,-.535,3.80)],.007,'steel',6)
    n=20
    for i in range(n): a,b=i*2*math.pi/n,(i+1)*2*math.pi/n; Fm.cyl((s*1.70+.106*math.cos(a),-.46,3.80+.106*math.sin(a)),(s*1.70+.106*math.cos(b),-.46,3.80+.106*math.sin(b)),.006,'steel',5,caps=False)
Fm.tube([(-1.44,-.30,3.80),(-1.0,-.30,3.92),(1.0,-.30,3.92),(1.44,-.30,3.80)],.019,'steel',10)
for x in(-.7,0,.7): Fm.box(x,-.295,3.92,.05,.045,.062,'steel',.005)
for y,d in((-.215,.23),(.165,.13)): Fm.box(0,y,.012,2.46,d,.036,'steel',.008)                              # sill, open in the middle for the lower jaw
Fm.box(0,0,.004,2.46,.30,.010,'rubber')
FR=Fm.done()
Bx=P('box')                                                                                               # control box, hinge at the origin
Bx.box(0,.06,0,.27,.12,.42,'red',.016); Bx.box(0,-.006,0,.21,.016,.35,'steel',.006); Bx.box(0,-.016,.0,.045,.012,.25,'rubber',.003)
for x in(-.085,.085):
    for z in(-.155,.155): Bx.bolt(x,-.014,z,-1,.009)
Bx.cyl((0,.06,.21),(0,.06,.30),.024,'steel',12); Bx.box(0,.075,.33,.10,.09,.08,'steel',.010)
BX=Bx.done()
Ar=P('arm'); Ar.cyl((-.03,-.03,0),(.03,-.03,0),.030,'steel',16); Ar.cyl((0,-.03,0),(0,-.22,0),.013,'chrome',12); Ar.cyl((0,-.20,0),(0,-.31,0),.026,'rubber',14,.030); Ar.cyl((0,-.31,0),(0,-.33,0),.030,'red',14,.018); AR=Ar.done()
obs=[UP,LO,WH,FR,BX,AR]
WH.location=(3.2,0,1); BX.location=(3.2,0,2.2); AR.location=(3.2,0,3.0)                                    # spread out for the bake so nothing shades anything
for o in obs:
    m=o.modifiers.new('t','TRIANGULATE'); print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons),'tris')
# ---- atlases ----
for grp in((UP,LO,WH),(FR,BX,AR)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in grp: o.select_set(True); o.data.uv_layers.new(name='uv')
    bpy.context.view_layer.objects.active=grp[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(55),island_margin=.0015,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0022,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.use_denoising=False; sc.render.threads_mode='FIXED'; sc.render.threads=T
if MODE=='model':
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.11,.13,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
    WH.location=(-.78,0,1.31); w2=WH.copy(); w2.location=(.78,0,1.31); sc.collection.objects.link(w2); BX.location=(1.60,-.27,1.34); AR.location=(1.60,-.27,1.34); AR.rotation_euler=(.7,0,0)
    li=bpy.data.lights.new('a','AREA'); li.energy=150; li.size=1.2; lo=bpy.data.objects.new('a',li); lo.location=(-2,-3,4.4); lo.rotation_euler=(math.radians(42),0,math.radians(-32)); sc.collection.objects.link(lo)
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); co.location=(.75,-4.3,1.65); co.rotation_euler=(math.radians(93),0,math.radians(9)); cam.angle=math.radians(66); sc.collection.objects.link(co); sc.camera=co
    if len(sys.argv)>3: d=float(sys.argv[3]); UP.location.z=1.32*d; WH.location.z+=1.32*d; w2.location.z+=1.32*d; LO.location.z=-1.36*d
    sc.render.resolution_x,sc.render.resolution_y=1000,900; cy.samples=20; cy.use_denoising=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.filepath=H+'model.png'; bpy.ops.render.render(write_still=True); sys.exit()
def grab(im): a=np.array(im.pixels[:],np.float32).reshape(SZ,SZ,4)[::-1,:,:3]; return a
res={}
for a,grp in(('A',(UP,LO,WH)),('B',(FR,BX,AR))):
    for typ,smp in(('DIFFUSE',10),('ROUGHNESS',4),('NORMAL',8),('AO',40)):
        if os.environ.get('ONLYAO') and typ!='AO': continue
        if typ=='AO' and os.environ.get('NOAO'): continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in grp: o.select_set(True)
        bpy.context.view_layer.objects.active=grp[0]; cy.samples=smp; IMG[a].colorspace_settings.name='Non-Color'
        kw=dict(pass_filter={'COLOR'}) if typ=='DIFFUSE' else {}
        if typ=='AO': w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.55
        bpy.ops.object.bake(type=typ,margin=6,use_clear=True,**kw); res[a+typ]=grab(IMG[a]); print('baked',a,typ,flush=True)
np.savez_compressed(H+(f'ao{SZ}.npz' if os.environ.get('ONLYAO') else f'bake{SZ}.npz'),**res)
# ---- geometry out, in the game's axes ----
b6=lambda q:base64.b64encode(q.tobytes()).decode(); out={}
for o in obs:
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.calc_loop_triangles(); uv=me.uv_layers[0].data; V,I,K=[],[],{}
    for t in me.loop_triangles:
        n=t.normal
        for l,vi in zip(t.loops,t.vertices):
            u=uv[l].uv; k=(vi,round(u.x,4),round(u.y,4),round(n.x,1),round(n.y,1),round(n.z,1))
            if k not in K: p=me.vertices[vi].co; K[k]=len(V); V.append((p.x,p.z,-p.y,n.x,n.z,-n.y,u.x,1-u.y))
            I.append(K[k])
    v=np.array(V,np.float32); ext=float(np.abs(v[:,:3]).max()); out[o.name]=dict(e=round(ext,4),v=b6(np.round(v[:,:3]/ext*32767).astype(np.int16)),n=b6(np.round(v[:,3:6]*127).astype(np.int8)),u=b6(np.round(v[:,6:8]*32767).astype(np.int16)),i=b6(np.array(I,np.uint16))); print(o.name,'verts',len(V),'tris',len(I)//3)
json.dump(dict(parts=out,hole=HOLE),open(H+'geo.json','w'))
