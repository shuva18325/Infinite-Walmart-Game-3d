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
        for m in SLOT: me.materials.append(MATS[s.n in('left','right') and 'A' or 'B'][m])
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
        base={'paint':(.43,.47,.44),'frame':(.085,.10,.105),'red':(.44,.045,.028)}.get(k)
        hgt=None; blk=scr=drip=val(0.)
        if atlas=='A' and k=='paint':
            def art(f,flip):
                c=n('ShaderNodeCombineXYZ'); L.new(math_('ADD',math_('MULTIPLY',X,-1/3 if flip else 1/3),.5),c.inputs[0]); L.new(math_('DIVIDE',Z,2.72),c.inputs[1]); q=n('ShaderNodeTexImage',extension='CLIP'); q.image=bpy.data.images.load(H+f,check_existing=True); q.image.colorspace_settings.name='Non-Color'; L.new(c.outputs[0],q.inputs[0]); s=n('ShaderNodeSeparateColor'); L.new(q.outputs[0],s.inputs[0]); return s.outputs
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
# ---- two sliding leaves, a jamb, a lintel, a call box ----
TH=.06; HOLE=(.42,1.08,1.42,1.98)
def leaf(name,k):
    p=P(name); x0,x1=(0.004,1.5); xs=[x0,HOLE[0],HOLE[1],x1]; zs=[0,HOLE[2],HOLE[3],2.70]
    for s in(-1,1):
        for i in range(3):
            for j in range(3):
                if i==1 and j==1: continue
                p.add([(k*xs[i],s*TH,zs[j]),(k*xs[i+1],s*TH,zs[j]),(k*xs[i+1],s*TH,zs[j+1]),(k*xs[i],s*TH,zs[j+1])],[(0,1,2,3)],'paint')
    for a,b in(((x0,0),(x1,0)),((x1,0),(x1,2.7)),((x1,2.7),(x0,2.7)),((x0,2.7),(x0,0))): p.add([(k*a[0],-TH,a[1]),(k*b[0],-TH,b[1]),(k*b[0],TH,b[1]),(k*a[0],TH,a[1])],[(0,1,2,3)],'steel')
    a,b,c,d=HOLE
    for u,v in(((a,c),(b,c)),((b,c),(b,d)),((b,d),(a,d)),((a,d),(a,c))): p.add([(k*u[0],-TH,u[1]),(k*v[0],-TH,v[1]),(k*v[0],TH,v[1]),(k*u[0],TH,u[1])],[(0,1,2,3)],'rubber')
    for s in(-1,1):
        y=s*(TH+.020)
        for z,h in((2.64,.12),(2.33,.07),(1.02,.09),(.49,.07),(.055,.11)): p.box(k*.752,y,z,1.49,.040,h,'paint',.012)
        for x in(.10,1.40): p.box(k*x,y,(1.02+2.33)/2,.12,.040,1.25,'paint',.012)
        p.box(k*.035,s*(TH+.012),1.35,.066,.024,2.68,'steel',.008)                                     # meeting edge
        for x in(HOLE[0]-.05,HOLE[1]+.05): p.box(k*x,s*(TH+.024),(HOLE[2]+HOLE[3])/2,.085,.048,HOLE[3]-HOLE[2]+.19,'red',.014)
        for z in(HOLE[2]-.05,HOLE[3]+.05): p.box(k*.75,s*(TH+.024),z,HOLE[1]-HOLE[0]+.02,.048,.085,'red',.014)
        for x in(.37,.75,1.13):
            for z in(HOLE[2]-.05,HOLE[3]+.05): p.bolt(k*x,s*(TH+.048),z,s,.013)
        for i in range(10):
            x=.10+i*.144
            for z in(2.64,1.02,.055): p.bolt(k*x,s*(TH+.040),z,s,.016)
        p.tube([(k*.22,s*(TH+.02),1.16),(k*.22,s*(TH+.10),1.16),(k*.22,s*(TH+.10),1.62),(k*.22,s*(TH+.02),1.62)],.016,'chrome',10)
        for i in range(4): p.box(k*(.62+i*.13),s*(TH+.055),2.18,.05,.03,.012,'rubber',.003)
    return p.done()
LE,RI=leaf('left',-1),leaf('right',1)
Jm=P('jamb')                                                                                              # right-hand side; the game mirrors it
for s in(-1,1):
    Jm.box(.15,s*.54,1.42,.30,.10,2.84,'frame',.018); Jm.box(.035,s*.595,1.42,.07,.03,2.80,'paint',.008); Jm.box(.18,s*.602,.22,.22,.02,.38,'steel',.008)
    for z in(.08,.36,1.0,1.8,2.6): Jm.bolt(.18,s*.612 if z<.5 else s*.59,z,s,.014)
Jm.box(.06,0,1.42,.12,1.0,2.84,'frame',.01)
for s in(-1,1): Jm.box(-.004,s*.13,1.38,.024,.05,2.72,'rubber',.006)
JM=Jm.done()
Ln=P('lintel')
for s in(-1,1):
    Ln.box(0,s*.55,2.93,3.62,.12,.34,'frame',.018); Ln.box(0,s*.617,2.80,3.60,.025,.07,'paint',.008)
    for x in np.linspace(-1.72,1.72,13): Ln.bolt(x,s*.61,3.05,s,.014)
Ln.box(0,0,2.77,3.02,1.0,.10,'frame',.01)
for s in(-1,1): Ln.tube([(-1.3,s*.64,3.13),(1.3,s*.64,3.13)],.020,'steel',10)
LN=Ln.done()
Bx=P('box'); Bx.box(0,.05,0,.24,.10,.36,'red',.014); Bx.box(0,-.004,.02,.19,.014,.28,'steel',.006)
Bx.cyl((0,-.008,-.04),(0,-.034,-.04),.052,'rubber',20); Bx.cyl((0,-.034,-.04),(0,-.052,-.04),.040,'red',20,.034)
for x in(-.075,.075):
    for z in(-.10,.14): Bx.bolt(x,-.010,z,-1,.008)
Bx.cyl((0,.05,.18),(0,.05,.27),.022,'steel',12); BX=Bx.done()
obs=[LE,RI,JM,LN,BX]
JM.location=(4,0,0); LN.location=(0,0,2); BX.location=(6,0,1)                                    # spread out for the bake so nothing shades anything
for o in obs:
    m=o.modifiers.new('t','TRIANGULATE'); print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons),'tris')
# ---- atlases ----
for grp in((LE,RI),(JM,LN,BX)):
    bpy.ops.object.select_all(action='DESELECT')
    for o in grp: o.select_set(True); o.data.uv_layers.new(name='uv')
    bpy.context.view_layer.objects.active=grp[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(55),island_margin=.0015,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0022,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.use_denoising=False; sc.render.threads_mode='FIXED'; sc.render.threads=T
if MODE=='model':
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.11,.13,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
    LN.location=(0,0,0); JM.location=(1.5,0,0); j2=JM.copy(); j2.scale.x=-1; j2.location=(-1.5,0,0); sc.collection.objects.link(j2); BX.location=(2.1,-.62,1.35)
    li=bpy.data.lights.new('a','AREA'); li.energy=150; li.size=1.2; lo=bpy.data.objects.new('a',li); lo.location=(-2,-3,4.4); lo.rotation_euler=(math.radians(42),0,math.radians(-32)); sc.collection.objects.link(lo)
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); co.location=(.75,-4.3,1.65); co.rotation_euler=(math.radians(93),0,math.radians(9)); cam.angle=math.radians(66); sc.collection.objects.link(co); sc.camera=co
    if len(sys.argv)>3: d=float(sys.argv[3]); LE.location.x=-1.45*d; RI.location.x=1.45*d
    sc.render.resolution_x,sc.render.resolution_y=1000,900; cy.samples=20; cy.use_denoising=True; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.filepath=H+'model.png'; bpy.ops.render.render(write_still=True); sys.exit()
def grab(im): a=np.array(im.pixels[:],np.float32).reshape(SZ,SZ,4)[::-1,:,:3]; return a
res={}
for a,grp in(('A',(LE,RI)),('B',(JM,LN,BX))):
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
