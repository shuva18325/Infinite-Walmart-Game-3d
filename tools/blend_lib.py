"""Shared modelling and paint recipes for the subway car and the station parts (Blender)."""
import bpy,bmesh,os,math,json,base64,random,numpy as np
from mathutils import Vector,Matrix
H=os.path.dirname(os.path.abspath(__file__))+'/'; A=H+'../room/a/'; T=int(os.environ.get('T','4'))
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
SLOT=[]                                            # names of finishes, filled by finishes()
MATS={}
class P:
    def __init__(s,n): s.n=n; s.b=bmesh.new(); s.uv=s.b.loops.layers.uv.new('art')
    def add(s,vs,fs,m,uv=None):
        v=[s.b.verts.new(p) for p in vs]
        for f in fs:
            try:
                q=s.b.faces.new([v[i] for i in f]); q.material_index=SLOT.index(m)
                if uv:
                    for l,i in zip(q.loops,f): l[s.uv].uv=uv[i]
            except ValueError: pass
    def box(s,x,y,z,w,d,h,m,bev=0,rot=None):
        a,b,c=abs(w)/2,abs(d)/2,abs(h)/2; e=min(bev,a*.9,b*.9,c*.9)
        if e<=0: vs=[(i*a,j*b,k*c) for i in(-1,1) for j in(-1,1) for k in(-1,1)]; fs=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        else:
            t=bmesh.new(); bmesh.ops.create_cube(t,size=1,matrix=Matrix.Diagonal((2*a,2*b,2*c,1))); bmesh.ops.bevel(t,geom=t.edges[:],offset=e,segments=1,affect='EDGES'); t.verts.index_update(); vs=[tuple(v.co) for v in t.verts]; fs=[[v.index for v in f.verts] for f in t.faces]; t.free()
        M=Matrix.Translation((x,y,z))@(rot or Matrix()); s.add([M@Vector(v) for v in vs],fs,m)
    def cyl(s,a,b,r,m,n=14,r2=None,caps=True):
        a,b=Vector(a),Vector(b); r2=r if r2 is None else r2; w=(b-a).normalized(); u=w.orthogonal().normalized(); v=w.cross(u); vs=[]
        for c,q in((a,r),(b,r2)): vs+=[c+q*(math.cos(i*2*math.pi/n)*u+math.sin(i*2*math.pi/n)*v) for i in range(n)]
        s.add(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+([tuple(range(n-1,-1,-1)),tuple(range(n,2*n))] if caps else []),m)
    def lathe(s,c,ax,prof,m,n=24):                 # prof: (along, radius)
        ax=Vector(ax).normalized(); u=ax.orthogonal().normalized(); v=ax.cross(u); c=Vector(c); k=len(prof)
        vs=[c+ax*h+r*(math.cos(i*2*math.pi/n)*u+math.sin(i*2*math.pi/n)*v) for h,r in prof for i in range(n)]
        s.add(vs,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(k-1) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range((k-1)*n,k*n))],m)
    def tube(s,pts,r,m,n=8):
        pts=[Vector(p) for p in pts]; k=len(pts); vs=[]; up=None
        for i,p in enumerate(pts):
            w=((pts[min(i+1,k-1)]-p).normalized()+(p-pts[max(i-1,0)]).normalized()).normalized(); u=(w.orthogonal() if up is None else up-w*up.dot(w)).normalized(); up=u; v=w.cross(u); vs+=[p+r*(math.cos(j*2*math.pi/n)*u+math.sin(j*2*math.pi/n)*v) for j in range(n)]
        s.add(vs,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range((k-1)*n,k*n))],m)
    def bolt(s,p,d,r,m): p=Vector(p); d=Vector(d); s.cyl(p-d*.002,p+d*r*.9,r,m,6,r*.86)
    def rivet(s,p,d,r,m): p=Vector(p); d=Vector(d); s.dome(p,d,r,m)
    def dome(s,p,d,r,m,n=6):                       # cheap rivet, open underneath
        ax=Vector(d).normalized(); u=ax.orthogonal().normalized(); v=ax.cross(u); p=Vector(p); vs=[p+ax*h+q*(math.cos(i*2*math.pi/n)*u+math.sin(i*2*math.pi/n)*v) for h,q in((-.001,r),(r*.55,r*.62)) for i in range(n)]
        s.add(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n,2*n))],m)
    def nut(s,a,b,r,m,n=6):                         # one-ended bolt head
        a,b=Vector(a),Vector(b); w=(b-a).normalized(); u=w.orthogonal().normalized(); v=w.cross(u); vs=[c+r*(math.cos(i*2*math.pi/n)*u+math.sin(i*2*math.pi/n)*v) for c in(a,b) for i in range(n)]
        s.add(vs,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n,2*n))],m)
    def sweep(s,prof,x0,x1,m):                     # profile (y,z) carried along x
        k=len(prof); s.add([(x,y,z) for x in(x0,x1) for y,z in prof],[(i,i+1,k+i+1,k+i) for i in range(k-1)],m)
    def sheet(s,x0,x1,z0,z1,y,m,hole=None):
        xs=[x0,x1] if not hole else [x0,hole[0],hole[1],x1]; zs=[z0,z1] if not hole else [z0,hole[2],hole[3],z1]
        for i in range(len(xs)-1):
            for j in range(len(zs)-1):
                if hole and i==1 and j==1: continue
                s.add([(xs[i],y,zs[j]),(xs[i+1],y,zs[j]),(xs[i+1],y,zs[j+1]),(xs[i],y,zs[j+1])],[(0,1,2,3)],m)
    def quad(s,a,b,c,d,m,uv=None): s.add([a,b,c,d],[(0,1,2,3)],m,uv)
    def ring(s,cx,cz,w,h,r,y,wid,dep,m,seg=4,plane='xz',cr=None):     # rounded rectangle gasket; dep is signed along the outward axis
        def rr(o):
            q=[]; W,Hh,R=w/2+o,h/2+o,max(.002,r+o)
            for sx,sz,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
                for i in range(seg+1): a=math.radians(a0+90*i/seg); q.append((cx+sx*(W-R)+R*math.cos(a),cz+sz*(Hh-R)+R*math.sin(a)))
            return q
        cr=wid*.3 if cr is None else cr; loops=[(0,0),(0,dep*.8),(cr,dep),(wid-cr,dep),(wid,dep*.8),(wid,0)]; n=4*(seg+1); vs=[]
        for o,d in loops: vs+=[((px,y+d,pz) if plane=='xz' else (y+d,px,pz)) for px,pz in rr(o)]
        s.add(vs,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(loops)-1) for i in range(n)],m)
    def done(s,o=(0,0,0),flip=True):
        bmesh.ops.remove_doubles(s.b,verts=s.b.verts[:],dist=2e-5)
        if flip: bmesh.ops.recalc_face_normals(s.b,faces=s.b.faces[:])
        me=bpy.data.meshes.new(s.n); s.b.to_mesh(me); s.b.free(); ob=bpy.data.objects.new(s.n,me); sc.collection.objects.link(ob)
        for m in SLOT: me.materials.append(MATS[m])
        ob.location=o; return ob
def finish(name,fn):
    """fn(k) gets a small node toolkit and returns (colour, roughness, height)."""
    m=bpy.data.materials.new(name); m.use_nodes=True; m.use_backface_culling=False; k=Kit(m,name); r=fn(k); SLOT.append(name); MATS[name]=m; k.out(*r); return m
class Kit:
    def __init__(s,m,name):
        s.m=m; s.N=m.node_tree.nodes; s.L=m.node_tree.links; s.B=s.N['Principled BSDF']; s.geo=s.n('ShaderNodeNewGeometry'); s.pos=s.geo.outputs['Position']
        q=s.n('ShaderNodeObjectInfo'); q=s.n('ShaderNodeTexCoord'); s.obj=q.outputs['Object']; s.uvn=s.n('ShaderNodeUVMap',uv_map='art').outputs[0]
        d=s.n('ShaderNodeSeparateXYZ'); s.L.new(s.obj,d.inputs[0]); s.X,s.Y,s.Z=d.outputs; d=s.n('ShaderNodeSeparateXYZ'); s.L.new(s.geo.outputs['Normal'],d.inputs[0]); s.nx,s.ny,s.nz=d.outputs; s.sm=.006; s.edge_=None; s.crev_=None
    def n(s,t,**kw):
        q=s.N.new(t)
        for a,b in kw.items(): setattr(q,a,b)
        return q
    def val(s,v): q=s.n('ShaderNodeValue'); q.outputs[0].default_value=v; return q.outputs[0]
    def put(s,q,i,x):
        if isinstance(x,(int,float)): q.inputs[i].default_value=x
        elif isinstance(x,tuple): q.inputs[i].default_value=(*x,1)
        else: s.L.new(x,q.inputs[i])
    def ma(s,op,a,b=0.,clamp=False): q=s.n('ShaderNodeMath',operation=op,use_clamp=clamp); s.put(q,0,a); s.put(q,1,b); return q.outputs[0]
    def add(s,*a):
        r=a[0]
        for x in a[1:]: r=s.ma('ADD',r,x)
        return r
    def mul(s,*a):
        r=a[0]
        for x in a[1:]: r=s.ma('MULTIPLY',r,x)
        return r
    def mix(s,f,a,b,blend='MIX'): q=s.n('ShaderNodeMix',data_type='RGBA',blend_type=blend); s.put(q,0,f); s.put(q,6,a); s.put(q,7,b); return q.outputs[2]
    def fmix(s,f,a,b): return s.add(s.mul(a,s.ma('SUBTRACT',1.,f)),s.mul(b,f))
    def step(s,x,a,b): q=s.n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP'); s.put(q,0,x); q.inputs[1].default_value=a; q.inputs[2].default_value=b; return q.outputs[0]
    def noise(s,scale,det=5,rough=.6,stretch=None,seed=0):
        q=s.n('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=scale; q.inputs['Detail'].default_value=det; q.inputs['Roughness'].default_value=rough; mp=s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch or (1,1,1); mp.inputs['Location'].default_value=(seed*3.7,seed*1.3,seed*2.1); s.L.new(s.obj,mp.inputs[0]); s.L.new(mp.outputs[0],q.inputs[0]); return q.outputs[0]
    def vor(s,scale,feat='F1'): q=s.n('ShaderNodeTexVoronoi',feature=feat); q.inputs['Scale'].default_value=scale; s.L.new(s.obj,q.inputs['Vector']); return q
    def tex(s,path,scale,cs='sRGB',rot=None):
        q=s.n('ShaderNodeTexImage',projection='BOX'); q.projection_blend=.2; q.image=bpy.data.images.load(path,check_existing=True); q.image.colorspace_settings.name=cs; mp=s.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3
        if rot: mp.inputs['Rotation'].default_value=rot
        s.L.new(s.obj,mp.inputs[0]); s.L.new(mp.outputs[0],q.inputs[0]); return q.outputs[0]
    def bw(s,c): q=s.n('ShaderNodeRGBToBW'); s.L.new(c,q.inputs[0]); return q.outputs[0]
    def grey(s,v): q=s.n('ShaderNodeCombineColor'); [s.put(q,i,v) for i in range(3)]; return q.outputs[0]
    @property
    def edge(s):
        if s.edge_ is None: b=s.n('ShaderNodeBevel',samples=4); b.inputs[0].default_value=.010; d=s.n('ShaderNodeVectorMath',operation='DOT_PRODUCT'); s.L.new(b.outputs[0],d.inputs[0]); s.L.new(s.geo.outputs['True Normal'],d.inputs[1]); s.edge_=s.step(s.ma('SUBTRACT',1.,d.outputs['Value']),.012,.09)
        return s.edge_
    @property
    def crev(s):
        if s.crev_ is None: a=s.n('ShaderNodeAmbientOcclusion',samples=8); a.inputs['Distance'].default_value=.12; s.crev_=s.step(s.ma('SUBTRACT',1.,a.outputs['AO']),.25,.8)
        return s.crev_
    def runs(s,lo=.53,hi=.74,sc=5): return s.step(s.noise(sc,5,.6,(3.2,3.2,.14)),lo,hi)
    def dirty(s,c,amt=.6,col=(.035,.027,.019)):
        g=s.step(s.add(s.mul(s.noise(1.6),.7),s.mul(s.noise(8,6,.68),.4)),.50,.74); c=s.mix(s.mul(g,amt),c,col); return s.mix(s.mul(s.crev,.88),c,(.016,.013,.010))
    def rust(s): f=s.noise(46,6,.7); m=s.noise(9,8,.68); return s.mix(s.step(m,.35,.68),(.050,.018,.009),s.mix(f,(.17,.055,.016),(.30,.115,.035)))
    def out(s,col,rgh,hgt=None,emit=None):
        s.put(s.B,'Base Color',col); s.put(s.B,'Roughness',rgh); s.B.inputs['Metallic'].default_value=0
        if emit: s.B.inputs['Emission Color'].default_value=(*emit[0],1); s.B.inputs['Emission Strength'].default_value=emit[1]
        if s.sm: b=s.n('ShaderNodeBevel',samples=4); b.inputs[0].default_value=s.sm; nn=b.outputs[0]
        else: nn=s.geo.outputs['Normal']
        if hgt is not None: u=s.n('ShaderNodeBump'); u.inputs['Strength'].default_value=.55; u.inputs['Distance'].default_value=.002; s.L.new(hgt,u.inputs['Height']); s.L.new(nn,u.inputs['Normal']); nn=u.outputs[0]
        s.L.new(nn,s.B.inputs['Normal']); s.ti=s.n('ShaderNodeTexImage'); s.ti.name='BAKE'; s.N.active=s.ti
def paint(base,chips=.0,rusty=1.,gloss=.42,fade=.4):
    """old enamel: faded patches, chips down to rust, bright worn edges, runs"""
    def f(k):
        green=k.tex(A+'green_metal_rust/textures/green_metal_rust_diff_2k.jpg',.85); big,mid,fine=k.noise(1.7),k.noise(9,8,.68),k.noise(46,6,.7)
        tone=k.mul(k.add(k.mul(k.bw(green),5.2),k.mul(big,.55)),.95); col=k.mix(1.,k.grey(tone),base,'MULTIPLY'); col=k.mix(k.mul(k.step(big,.42,.7),fade),col,tuple(c*.5+.05 for c in base))
        ch=k.add(k.mul(mid,.62),k.mul(fine,.30),k.mul(k.edge,.10),k.mul(k.ma('SUBTRACT',big,.5),.55),chips); chip=k.step(ch,.60,.635); halo=k.step(ch,.55,.63); run=k.mul(k.runs(),.55*rusty)
        col=k.mix(k.mul(halo,.4*rusty),col,(.13,.070,.036)); col=k.mix(chip,col,k.rust() if rusty>.3 else (.20,.195,.185)); col=k.mix(run,col,(.10,.040,.015))
        bare=k.mul(k.step(k.add(k.mul(k.edge,.70),k.mul(fine,.55)),.62,1.04),.75); col=k.mix(bare,col,tuple(min(.42,c*1.15+.075) for c in base)); rg=k.fmix(bare,k.fmix(chip,k.add(gloss,k.mul(mid,.22)),.88),.34); return k.dirty(col),rg,k.add(k.mul(chip,-.3),k.mul(fine,.06))
    return f
def smart(objs,scale=None,margin=.0022,ang=50):
    """one atlas for all objs; scale: per-object texel density"""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True); u=o.data.uv_layers.new(name='uv'); o.data.uv_layers.active=u; u.active_render=True
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(ang),island_margin=.0015,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    if scale:
        for o in objs:
            q=scale.get(o.name,1.)
            if q!=1.: a=np.empty(len(o.data.loops)*2,np.float32); d=o.data.uv_layers['uv'].data; d.foreach_get('uv',a); d.foreach_set('uv',a*q)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=margin,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
def density(o,SZ):
    me=o.data; uv=me.uv_layers['uv'].data; me.calc_loop_triangles(); a=u=0
    for t in me.loop_triangles: a+=t.area; p,q,r=(uv[i].uv for i in t.loops); u+=abs((q-p).cross(r-p))/2
    return math.sqrt(u/a)*SZ
def cycles():
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.use_denoising=False; sc.render.threads_mode='FIXED'; sc.render.threads=T; return c
def bake(objs,SZ,kinds,tag):
    cy=cycles(); res={}; img=bpy.data.images.new(tag,SZ,SZ,float_buffer=True); img.colorspace_settings.name='Non-Color'
    for m in MATS.values(): m.node_tree.nodes['BAKE'].image=img; m.node_tree.nodes.active=m.node_tree.nodes['BAKE']
    for typ,smp in kinds:
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active=objs[0]; cy.samples=smp; kw={}
        if typ=='DIFFUSE': kw=dict(pass_filter={'COLOR'})
        t=typ
        if typ=='LIGHT': t='DIFFUSE'; kw=dict(pass_filter={'DIRECT','INDIRECT'})
        if typ=='AO': w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.5
        bpy.ops.object.bake(type=t,margin=6,use_clear=True,uv_layer='uv',**kw); a=np.empty(SZ*SZ*4,np.float32); img.pixels.foreach_get(a); res[tag+typ]=a.reshape(SZ,SZ,4)[::-1,:,:3].copy(); print('baked',tag,typ,flush=True)
    return res
b6=lambda q:base64.b64encode(q.tobytes()).decode()
def geom(o,layer='uv'):
    """game axes: x stays, up is y, blender y becomes -z"""
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.calc_loop_triangles(); uv=me.uv_layers[layer].data; V,I,K=[],[],{}; sm=me.corner_normals
    for t in me.loop_triangles:
        for l,vi in zip(t.loops,t.vertices):
            n=sm[l].vector; u=uv[l].uv; k=(vi,round(u.x,4),round(u.y,4),round(n.x,1),round(n.y,1),round(n.z,1))
            if k not in K: p=me.vertices[vi].co; K[k]=len(V); V.append((p.x,p.z,-p.y,n.x,n.z,-n.y,u.x,1-u.y))
            I.append(K[k])
    v=np.array(V,np.float32); ext=float(np.abs(v[:,:3]).max()); assert len(V)<65536,(o.name,len(V)); print(o.name,len(I)//3,'tris',len(V),'verts')
    return dict(e=round(ext,4),v=b6(np.round(v[:,:3]/ext*32767).astype(np.int16)),n=b6(np.round(v[:,3:6]*127).astype(np.int8)),u=b6(np.round(np.clip(v[:,6:8],-1,1)*32767).astype(np.int16)),i=b6(np.array(I,np.uint16)))
def smooth(o,ang=32):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
def render(path,cam,look,fov=60,res=(1100,620),spp=24,sun=None):
    cy=cycles(); cy.samples=spp; cy.use_denoising=True; w=bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.11,.12,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=cam; o.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); c.angle=math.radians(fov); c.clip_start=.02; sc.camera=o
    sc.render.resolution_x,sc.render.resolution_y=res; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.filepath=path; bpy.ops.render.render(write_still=True)

def orient(o,C,away,special=None):
    """open sheets have no inside: turn each connected piece to face the point C (or away from it).  UVs stay put"""
    b=bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); seen=set(); n=0; C=Vector(C)
    for f in b.faces:
        if f.index in seen: continue
        st=[f]; comp=[]; seen.add(f.index)
        while st:
            q=st.pop(); comp.append(q)
            for e in q.edges:
                for g in e.link_faces:
                    if g.index not in seen: seen.add(g.index); st.append(g)
        if not any(len(e.link_faces)==1 for q in comp for e in q.edges): continue
        # make the piece agree with itself first
        bmesh.ops.recalc_face_normals(b,faces=comp)
        c=(special and special(comp)) or C; t=sum(q.calc_area()*q.normal.dot(c-q.calc_center_median()) for q in comp)
        if (t<0)!=bool(away):
            for q in comp: q.normal_flip()
            n+=1
    b.to_mesh(o.data); b.free(); print(o.name,'turned',n,flush=True)
