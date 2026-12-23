#!/usr/bin/env python3
"""Pose the MIT-licensed WebXR generic hand and turn it into gloved first-person hands.
usage: hands.py <right.glb> <out.npz-dir>   -> <pose>.npz with v,n,uv,rest,f (blender step follows)"""
import json,struct,sys,numpy as np
from scipy.spatial.transform import Rotation as R
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t={5126:'f4',5123:'u2',5121:'u1',5125:'u4'}[a['componentType']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    return np.frombuffer(B,t,a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
p=J['meshes'][0]['primitives'][0];A=p['attributes'];V=acc(A['POSITION']).astype(float);UV=acc(A['TEXCOORD_0']);JN=acc(A['JOINTS_0']);W=acc(A['WEIGHTS_0']).astype(float);W/=W.sum(1,keepdims=True);F=acc(p['indices']).reshape(-1,3)
sk=J['skins'][0];IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float);N=J['nodes'];par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def loc(x):
    m=np.eye(4);m[:3,:3]=R.from_quat(x.get('rotation',[0,0,0,1])).as_matrix()*np.array(x.get('scale',[1,1,1]));m[:3,3]=x.get('translation',[0,0,0]);return m
if __name__=='__main__':
    jn=[N[i]['name'] for i in sk['joints']];print(jn);BM=np.linalg.inv(IB)
    for q,m in zip(jn,BM):print(q,np.round(m[:3,3],3),'fwd',np.round(-m[:3,2],2),'up',np.round(m[:3,1],2))
    print('uv',UV.min(0),UV.max(0),'parents',{N[i]['name']:N[par[i]]['name'] for i in sk['joints'] if i in par})
    out=sys.argv[2];tex=sys.argv[3];import bpy,base64,io,os
    from PIL import Image
    from scipy.optimize import minimize
    from scipy.ndimage import gaussian_filter,distance_transform_edt
    I={q:i for i,q in enumerate(jn)};FG=['index-finger','middle-finger','ring-finger','pinky-finger'];SEG=['phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']
    P0=BM[:,:3,3];RX=lambda a,ax=(1,0,0):R.from_rotvec(np.array(ax)*a).as_matrix()
    def chain(names,rots):           # world matrices after bending each joint in its own frame
        M={};T=np.eye(4)
        for q,r in zip(names,rots):
            m=np.eye(4);m[:3,:3]=r;T=T@(BM[I[q]]@m@np.linalg.inv(BM[I[q]]));M[I[q]]=T.copy()
        return M
    def pose(rb,a,b,trigger=False,flat=0,thumb=1):
        a,b=np.array(a),np.array(b);ax=(b-a)/np.linalg.norm(b-a);rad=lambda p:np.linalg.norm((p-a)-np.outer((p-a)@ax,ax),axis=1)
        XF=[np.eye(4) for _ in jn]
        for k,f in enumerate(FG):
            q=[f+'-'+s for s in SEG];pts=np.array([P0[I[x]] for x in q]);ft=[.0105,.0112,.0104,.0092][k]
            if trigger and k==0:
                an=np.radians([24,34,16]);an0=an
            else:
                def cost(v):
                    M=chain(q[:3],[RX(-v[0])@RX(v[3],(0,1,0)),RX(-v[1]),RX(-v[2])]);S=[]
                    for i in range(3):
                        t=np.linspace(0,1,7)[1:,None];p=pts[i]*(1-t)+pts[i+1]*t;S.append((M[I[q[i]]]@np.c_[p,np.ones(6)].T).T[:,:3])
                    d=rad(np.concatenate(S))-(rb+ft);pen=np.minimum(d,0);w=np.r_[np.ones(6)*.4,np.ones(6),np.ones(6)*1.3]
                    return (w*np.maximum(d,0)**2).sum()*1e4+(pen**2).sum()*9e4+.02*((v[2]-.55*v[1])**2)+.6*v[3]**2
                r=minimize(cost,[.9,1.1,.6,0],bounds=[(0,1.65),(0,1.9),(0,1.25),(-.12,.12)]);an=r.x
            M=chain(q[:3],[RX(-an[0])@(RX(an[3],(0,1,0)) if len(an)>3 else np.eye(3)),RX(-an[1]),RX(-an[2])])
            for i in range(3):XF[I[q[i]]]=M[I[q[i]]]
            XF[I[q[3]]]=XF[I[q[2]]]
        T=['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal'];tp=np.array([P0[I[x]] for x in T+['thumb-tip']]);mid=(XF[I['index-finger-phalanx-intermediate']]@np.r_[P0[I['index-finger-phalanx-intermediate']],1])[:3];mm=(XF[I['middle-finger-phalanx-intermediate']]@np.r_[P0[I['middle-finger-phalanx-intermediate']],1])[:3]
        goal=(mid*.35+mm*.65)
        def tc(v):
            M=chain(T,[RX(v[0])@RX(v[1],(0,1,0))@RX(v[2],(0,0,1)),RX(v[3]),RX(v[4])]);S=[]
            for i in range(3):
                t=np.linspace(0,1,6)[1:,None];p=tp[i]*(1-t)+tp[i+1]*t;S.append((M[I[T[i]]]@np.c_[p,np.ones(5)].T).T[:,:3])
            S=np.concatenate(S);d=rad(S)-(rb+.0125);tip=S[-1];g=0 if thumb==0 else ((np.linalg.norm(tip-goal)-.021)**2)*(2e4 if thumb==1 else 0)
            if thumb==2:g=((tip-a)@ax/np.linalg.norm(b-a)+.55)**2*2
            return (np.maximum(d[3:],0)**2).sum()*9e3+(np.minimum(d,0)**2).sum()*9e4+g+.05*(v**2).sum()
        best=min((minimize(tc,x0,bounds=[(-.9,.6),(-.9,.9),(-.9,.9),(-1.1,.1),(-1.3,.1)]) for x0 in ([0]*5,[-.4,.4,.3,-.4,-.4],[-.4,-.4,-.3,-.4,-.4])),key=lambda r:r.fun)
        v=best.x;M=chain(T,[RX(v[0])@RX(v[1],(0,1,0))@RX(v[2],(0,0,1)),RX(v[3]),RX(v[4])])
        for q in T:XF[I[q]]=M[I[q]]
        XF[I['thumb-tip']]=XF[I['thumb-phalanx-distal']]
        X=np.array(XF);H=np.c_[V,np.ones(len(V))];Q=np.zeros((len(V),3))
        for k in range(4):Q+=W[:,k:k+1]*np.einsum('nij,nj->ni',X[JN[:,k]],H)[:,:3]
        # bar frame: origin on the bar under the middle finger, y along the bar toward the thumb, z+ toward the elbow side
        up=(a-b)/np.linalg.norm(a-b);o=a+ax*((P0[I['middle-finger-phalanx-proximal']]-a)@ax);e=np.array([0,1.,0]);e-=up*(e@up);e/=np.linalg.norm(e);x=np.cross(up,e)
        B=np.stack([x,up,e]);return Q,B,o
    # ---- forearm: knit cuff and denim sleeve, built once in the hand's rest frame -------
    w0=V[V[:,1]>.066].mean(0);d=np.array([.10,1,.02]);d/=np.linalg.norm(d);s1=np.cross(d,[1,0,0]);s1/=np.linalg.norm(s1);s2=np.cross(s1,d)
    rng=np.random.default_rng(4)
    def tube(L0,L1,nl,na,rf,rep):
        t=np.linspace(0,1,nl);th=np.linspace(0,2*np.pi,na+1);P=[];U=[]
        for i,l in enumerate(t):
            y=L0+(L1-L0)*l
            for a_ in th:
                r1,r2=rf(l,a_,y);P.append(w0+d*y+s2*np.cos(a_)*r1+s1*np.sin(a_)*r2);U.append([a_/(2*np.pi)*rep[0],l*rep[1]])
        F_=[];m=na+1
        for i in range(nl-1):
            for j in range(na):p0=i*m+j;F_+=[[p0,p0+1,p0+m+1],[p0,p0+m+1,p0+m]]
        return np.array(P),np.array(U),np.array(F_)
    ph=rng.random((14,3))*6.28
    def cuff(l,a_,y):
        rib=.0009*np.cos(a_*46);r=.0325+.002*np.sin(l*np.pi)-.006*(l<.02)+rib+(.0026 if l>.93 else 0)-.004*(l>.985);return r*.94,r*1.13
    def fold(l,a_,y):
        f=0
        for k in range(14):
            c=ph[k,0]/6.28;wd=.035+.05*ph[k,1]/6.28;sl=(ph[k,2]-3.14)*.02;f+=(.0044-.0001*k)*np.exp(-((l-c-sl*np.sin(a_+ph[k,1]))/wd*1.7)**2)*max(0,np.cos(a_*(1+k%2)+ph[k,0]*3))**1.4
        r=.0395+.022*l+f*1.25+.0012*np.sin(a_*3+l*9);hem=-.0045*np.exp(-(l/.006)**2)+.0012*(l<.075)-.0014*np.exp(-((l-.078)/.004)**2);return (r+hem)*.97,(r+hem)*1.1
    CP,CU,CF=tube(-.022,.040,20,184,cuff,(3,1));SP,SU,SF=tube(.026,.50,120,72,fold,(1,1.72))
    # ---- subdivide, puff out for leather thickness --------------------------------------
    def smooth(Pv):
        me=bpy.data.meshes.new('h');me.from_pydata(Pv.tolist(),[],F.tolist());uvl=me.uv_layers.new();uvl.data.foreach_set('uv',UV[F.ravel()].astype('f4').ravel())
        ob=bpy.data.objects.new('h',me);bpy.context.collection.objects.link(ob);wl=ob.modifiers.new('w','WELD');wl.merge_threshold=2e-5;m=ob.modifiers.new('s','SUBSURF');m.levels=1;m.uv_smooth='NONE';ob.modifiers.new('t','TRIANGULATE')
        e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();n=len(e.vertices);co=np.empty(n*3,'f4');no=np.empty(n*3,'f4');e.vertices.foreach_get('co',co);e.vertices.foreach_get('normal',no);li=np.empty(len(e.loops),'i4');e.loops.foreach_get('vertex_index',li);u=np.empty(len(e.loops)*2,'f4');e.uv_layers[0].data.foreach_get('uv',u)
        return co.reshape(-1,3)+no.reshape(-1,3)*.0013,no.reshape(-1,3),li,u.reshape(-1,2)
    def norms(P,F_):
        n=np.zeros_like(P);fn=np.cross(P[F_[:,1]]-P[F_[:,0]],P[F_[:,2]]-P[F_[:,0]])
        for k in range(3):np.add.at(n,F_[:,k],fn)
        return n/np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True))
    b64=lambda x:base64.b64encode(x.tobytes()).decode();E=.62
    AX={'grip':(.0145,(.0025,-.049,-.016),(-.001,-.014,.052),{}),'torch':(.0215,(-.0045,-.047,-.016),(-.007,-.020,.052),{}),
        'pistol':(.0185,(-.001,-.045,-.014),(-.005,-.016,.050),{'trigger':True}),'cup':(.027,(-.011,-.047,-.020),(-.011,-.036,.055),{'thumb':2}),'can':(.036,(-.0195,-.047,-.022),(-.0195,-.028,.055),{'thumb':1})}
    D={'poses':{}};uniq=None;prev={}
    for k,(rb,a,b_,o) in AX.items():
        Q,Bf,org=pose(rb,a,b_,**o);P,Nn,li,u=smooth(Q)
        if uniq is None:
            key=np.c_[li,np.round(u*8192)].astype(np.int64);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();uniq=(li[first],u[first],inv);D['g']={'u':b64((u[first]*8192).astype('<i2')),'i':b64(inv.astype('<u2'))}
        f=uniq[0];G=lambda X:((X-org)@Bf.T);T_=lambda X:X@Bf.T
        cn,sn=norms(CP,CF),norms(SP,SF)
        for (p_,n_) in ((CP,cn),(SP,sn)):
            c0=p_.mean(0)
            if ((p_-c0)*n_).sum()<0:n_*=-1
        rec={'v':G(P[f]),'n':T_(Nn[f]),'cv':G(CP),'cn':T_(cn),'sv':G(SP),'sn':T_(sn)};prev[k]=(rec,uniq,rb)
        D['poses'][k]={q:b64((np.clip(z,-E,E)/E*32767).astype('<i2')) if q.endswith('v') else b64(np.round(z*127).astype('i1')) for q,z in rec.items()}
    D['e']=E
    def orient(P,n,F_):
        fn=np.cross(P[F_[:,1]]-P[F_[:,0]],P[F_[:,2]]-P[F_[:,0]]);return F_ if (fn*n[F_[:,0]]).sum()>0 else F_[:,[0,2,1]]
    CF=orient(CP,cn,CF);SF=orient(SP,sn,SF)
    D['c']={'u':b64((CU*4096).astype('<i2')),'i':b64(CF.astype('<u2'))};D['s']={'u':b64((SU*4096).astype('<i2')),'i':b64(SF.astype('<u2'))}
    # ---- texture: worn work leather painted over the hand's own unwrap --------------------
    S=1024;Pm=np.zeros((S,S,3));Nm=np.zeros((S,S,3));Bm=np.full((S,S),-1);vn=norms(V,F)
    dom=JN[np.arange(len(V)),W.argmax(1)]
    for t in F:
        uv=UV[t]*S;lo=np.maximum(0,np.floor(uv.min(0)).astype(int)-1);hi=np.minimum(S-1,np.ceil(uv.max(0)).astype(int)+1);gx,gy=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));q=np.stack([gx+.5,gy+.5],-1)
        d0,d1=uv[1]-uv[0],uv[2]-uv[0];den=d0[0]*d1[1]-d0[1]*d1[0]
        if abs(den)<1e-9:continue
        r=q-uv[0];w1=(r[...,0]*d1[1]-r[...,1]*d1[0])/den;w2=(d0[0]*r[...,1]-d0[1]*r[...,0])/den;ok=(w1>-.02)&(w2>-.02)&(w1+w2<1.02);wt=np.stack([1-w1-w2,w1,w2],-1)[ok]
        Pm[gy[ok],gx[ok]]=wt@V[t];Nm[gy[ok],gx[ok]]=wt@vn[t];Bm[gy[ok],gx[ok]]=dom[t][wt.argmax(1)]
    hole=Bm<0;ix=distance_transform_edt(hole,return_distances=False,return_indices=True);Pm=Pm[ix[0],ix[1]];Nm=Nm[ix[0],ix[1]];Bm=Bm[ix[0],ix[1]];Nm/=np.linalg.norm(Nm,axis=-1,keepdims=True)+1e-9
    print('uv cover',1-hole.mean())
    img=lambda n,f:np.asarray(Image.open(f'{tex}/{n}/{f}.jpg').convert('RGB').resize((1024,1024)),float)/255
    LT='fabric_leather_02';lc,ln,lr=img(LT,'Diffuse')**2.2,img(LT,'nor_gl')*2-1,img(LT,'Rough')[...,0]
    def samp(im,u,v):
        u=(u%1)*1024;v=(v%1)*1024;return im[v.astype(int)%1024,u.astype(int)%1024]
    w=np.abs(Nm)**5;w/=w.sum(-1,keepdims=True);m=.16;col=0;rgh=0;nor=Nm.copy()
    for k,(a1,a2) in enumerate(((2,1),(0,2),(0,1))):       # keep clear of the scan's own seam (x 0.38..0.41)
        u_=.45+(Pm[...,a1]/m+.31*k)%.9;v_=Pm[...,a2]/m+.17*k;col=col+samp(lc,u_,v_)*w[...,k:k+1];rgh=rgh+samp(lr,u_,v_)*w[...,k];q=samp(ln,u_,v_);t1=np.zeros(3);t1[a1]=1;t2=np.zeros(3);t2[a2]=-1;nor=nor+(t1*q[...,:1]+t2*q[...,1:2])*w[...,k:k+1]*1.5
    h=np.zeros((S,S));st=np.zeros((S,S));cre=np.zeros((S,S));knk=np.zeros((S,S))
    for f in FG+['thumb']:
        ids=[I[f+'-'+s] for s in (SEG if f!='thumb' else ['metacarpal','phalanx-proximal','phalanx-distal','tip'])];ms=np.isin(Bm,ids[(1 if f=='thumb' else 0):])
        for i in range(3):
            A_,B_=P0[ids[i]],P0[ids[i+1]];fw=B_-A_;Ls=np.linalg.norm(fw);fw=fw/Ls;up=BM[ids[i]][:3,1];rt=np.cross(fw,up);r=Pm-A_;al=r@fw;x=r@rt;y=r@up;sel=ms&(al>-.004)&(al<Ls+(.02 if i==2 else .004));an=np.arctan2(y,x)
            for side in (0,np.pi):
                da=np.abs((an-side+np.pi)%(2*np.pi)-np.pi)*np.hypot(x,y);l=np.exp(-(da/.0011)**2)*sel;h-=l*.0007;h+=np.exp(-((da-.0022)/.0012)**2)*sel*.00035;st=np.maximum(st,np.exp(-((da-.0019)/.00045)**2)*sel*(np.sin(al*2*np.pi/.0031)>-.15))
            if i<3:
                for j,off in enumerate((-.0022,.0003,.0027)):
                    c_=np.exp(-((al-off+.0006*np.sin(x*700+j))/.0006)**2)*ms*(.35+.65*(y<0));cre=np.maximum(cre,c_*(i>0 or f=='thumb'))
                knk=np.maximum(knk,np.exp(-((al)/.0085)**2-(x/.0085)**2)*ms*(y>0)*(i<2))
    back=Nm[...,0];nz=lambda s,q:(lambda g:(g-g.mean())/g.std())(gaussian_filter(np.random.default_rng(q).standard_normal((S,S)),s,mode='wrap'));n1,n2,n3=nz(3,1),nz(14,2),nz(40,3)
    h-=cre*.0005
    # height to object-space bend, then to tangent space
    dPu=np.gradient(Pm,axis=1);dPv=np.gradient(Pm,axis=0);T=dPu-Nm*(dPu*Nm).sum(-1,keepdims=True);Bt=dPv-Nm*(dPv*Nm).sum(-1,keepdims=True);lu=np.linalg.norm(T,axis=-1)+1e-9;lv=np.linalg.norm(Bt,axis=-1)+1e-9;T/=lu[...,None];Bt/=lv[...,None]
    h=gaussian_filter(h,.8);nx=(nor*T).sum(-1)-np.gradient(h,axis=1)/lu;ny=(nor*Bt).sum(-1)-np.gradient(h,axis=0)/lv;bad=(lu>.002)|(lv>.002);nx=np.where(bad,0,np.clip(nx,-1.4,1.4));ny=np.where(bad,0,np.clip(ny,-1.4,1.4));z=1/np.sqrt(1+nx*nx+ny*ny)
    g=col.mean(-1,keepdims=True);col=(g*.45+col*.55)*np.array([.86,.80,.72])*1.12
    col=col*(1-.62*cre[...,None])*(1-.45*np.clip(-h/.0007,0,1)[...,None])
    dirt=np.clip(.32+.34*n2+.22*n3+.42*(back<-.2)+.12*n1,0,1)[...,None]*.74;col=col*(1-dirt)+np.array([.020,.017,.014])*dirt
    scuff=np.clip(knk*1.15+.22*n1*(knk>.15),0,1)[...,None]*.5;col=col*(1-scuff)+np.array([.36,.29,.21])*scuff
    st=gaussian_filter(st,.6)[...,None]*.85;col=col*(1-st)+np.array([.42,.36,.25])*st
    bl=np.clip((n3*.7+n2*.45-1.15)*2.2,0,1)[...,None]*.8;col=col*(1-bl)+np.array([.055,.007,.005])*bl
    rgh=np.clip(.44+.45*rgh+.12*scuff[...,0]-.2*bl[...,0]-.1*(dirt[...,0]>.5),.3,.95)
    enc=lambda a,q:(lambda f:(Image.fromarray((np.clip(a[::1],0,1)*255+.5).astype('u1')).save(f,'AVIF',quality=q,speed=5),base64.b64encode(f.getvalue()).decode())[1])(io.BytesIO())
    D['gc'],D['gt']=enc(col**(1/2.2),62),enc(np.stack([nx*z*.5+.5,ny*z*.5+.5,rgh],-1),60)
    dn=img('denim_fabric','Diffuse')**2.2;dn=(dn.mean(-1,keepdims=True)*.35+dn*.65)*np.array([.62,.66,.78]);k=np.clip(.35+.3*n2+.3*n3,0,1)[...,None]*.5;dn=dn*(1-k)+np.array([.03,.026,.022])*k;q=img('denim_fabric','nor_gl');r=img('denim_fabric','Rough')[...,0]
    D['sc'],D['st']=enc(dn**(1/2.2),58),enc(np.stack([q[...,0],q[...,1],np.clip(r*.4+.55,0,1)],-1),58)
    json.dump(D,open(out,'w'),separators=(',',':'));print(out,os.path.getsize(out)/1e6)
    if len(sys.argv)>4:             # quick Cycles look at every pose
        for nme,a in (('gc',col**(1/2.2)),('gt',np.stack([nx*z*.5+.5,ny*z*.5+.5,z*.5+.5],-1)),('sc',dn**(1/2.2))):Image.fromarray((np.clip(a,0,1)*255).astype('u1')[::-1]).save(f'{sys.argv[4]}_{nme}.png')
        sc=bpy.context.scene
        for o in list(sc.objects):bpy.data.objects.remove(o)
        def mat(c,t=None,ro=.7):
            m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;bs=nt.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=ro
            if isinstance(c,str):
                i=nt.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(c);nt.links.new(i.outputs[0],bs.inputs['Base Color'])
                if t:
                    i=nt.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(t);i.image.colorspace_settings.name='Non-Color';nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(i.outputs[0],nm.inputs['Color']);nt.links.new(nm.outputs[0],bs.inputs['Normal'])
            else:bs.inputs['Base Color'].default_value=c
            return m
        pre=sys.argv[4];Mg,Ms,Mc,Mb=mat(pre+'_gc.png',pre+'_gt.png'),mat(pre+'_sc.png'),mat((.02,.02,.022,1),ro=.9),mat((.4,.05,.03,1),ro=.35)
        def add(P,F_,u,m,off):
            me=bpy.data.meshes.new('x');me.from_pydata((P+off).tolist(),[],F_.tolist());ul=me.uv_layers.new();ul.data.foreach_set('uv',u[F_.ravel()].astype('f4').ravel());me.materials.append(m);me.shade_smooth();o=bpy.data.objects.new('x',me);sc.collection.objects.link(o)
        for i,(k,(r,uq,rb)) in enumerate(prev.items()):
            off=np.array([i*.24,0,0]);add(r['v'],uq[2].reshape(-1,3),uq[1],Mg,off);add(r['cv'],CF,CU,Mc,off);add(r['sv'],SF,SU,Ms,off)
            bpy.ops.mesh.primitive_cylinder_add(radius=rb,depth=.6,location=off+np.array([0,.1,0]),rotation=(np.pi/2,0,0));bpy.context.object.data.materials.append(Mb)
        cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.type='ORTHO';cam.ortho_scale=1.22
        L=bpy.data.lights.new('l','AREA');L.energy=14;L.size=.6;lo=bpy.data.objects.new('l',L);lo.location=(.1,.8,-.9);lo.rotation_euler=R.from_matrix(np.stack([[1,0,0],np.cross([.3,.8,-.9],[1,0,0])/np.linalg.norm(np.cross([.3,.8,-.9],[1,0,0])),np.array([.3,.8,-.9])/np.linalg.norm([.3,.8,-.9])],1)).as_euler('xyz');sc.collection.objects.link(lo)
        sc.world=bpy.data.worlds.new('w');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.6,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.55
        sc.render.engine='CYCLES';sc.cycles.samples=20;sc.render.resolution_x=1500;sc.render.resolution_y=520;sc.view_settings.view_transform='Standard'
        for j,dv in enumerate(([-.55,.15,-1],[.9,.25,-.6],[0,.2,1])):
            z_=np.array(dv,float);z_/=np.linalg.norm(z_);x_=np.cross([0,1,0],z_);x_/=np.linalg.norm(x_);y_=np.cross(z_,x_);c0=np.array([.45,0,0]);
            if j==1:c0=np.array([.45,0,0])
            co.location=c0+z_*2;co.rotation_euler=R.from_matrix(np.stack([x_,y_,z_],1)).as_euler('xyz');sc.render.filepath=f'{pre}_{j}.png';bpy.ops.render.render(write_still=True)
