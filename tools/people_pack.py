"""Combine meshes, clips and tailored textures into src/assets/people.json. usage: people_pack.py <npz_dir>"""
import sys,os,glob,json,base64,numpy as np
D=sys.argv[1]; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/src/assets/'
b64=lambda a:base64.b64encode(a if isinstance(a,bytes) else np.ascontiguousarray(a).tobytes()).decode()
MESH=dict(stocker='MA08',greeter='BM07',manager='BM03',roller='CM07',worker='BM06',operator='DM01',crawler='SM01',child='MC01',office='BF01',specter='FA02',faceless='MA09',mannequinf='SF01')
SAME=dict(mannequin='crawler',ornament='mannequinf')
CLIP=dict(walk='m_walk_neutral_01',shamble='m_walk_slow_01',drunk='m_walk_drunk',limp='m_walk_bruised',drag='f_walk_injured',walkf='f_walk_neutral_01',run='m_run_neutral_01',runhurt='m_run_injured',sprint='m_run_fast_01',
  idle='m_idle_breathe_01',sway='m_idle_drunk_01',nervous='m_idle_nervous_01',roll='m_idle_roll_head_01',push='m_trolley_idle',work='m_work_mid',wave='m_wave_01',crawl='crawl',crouch='m_crouch_idle')
CUT=dict(crouch=40,push=40,sway=110,roll=100,nervous=90,idle=60,wave=60)
def qmul(a,b): x,y,z,w=np.moveaxis(a,-1,0); X,Y,Z,W=np.moveaxis(b,-1,0); return np.stack([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z],-1)
conj=lambda q:q*np.array([-1,-1,-1,1])
def rot(q,v): v4=np.concatenate([v,np.zeros(v.shape[:-1]+(1,))],-1); return qmul(qmul(q,v4),conj(q))[...,:3]
def local(p,q,par):
    lp,lq=p.copy(),q.copy()
    for i,j in enumerate(par):
        if j>=0: lq[...,i,:]=qmul(conj(q[...,j,:]),q[...,i,:]); lp[...,i,:]=rot(conj(q[...,j,:]),p[...,i,:]-p[...,j,:])
    return lp,lq/np.linalg.norm(lq,axis=-1,keepdims=True)
def basis(d,e): d=d/np.linalg.norm(d); e=e-d*np.dot(d,e); e=e/np.linalg.norm(e); return np.stack([d,e,np.cross(d,e)],1)
def mq(m):
    t=np.trace(m); 
    if t>0: s=np.sqrt(t+1)*2; return np.array([(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4])
    i=int(np.argmax(np.diag(m))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(1+m[i,i]-m[j,j]-m[k,k])*2; q=np.zeros(4); q[i]=s/4; q[j]=(m[j,i]+m[i,j])/s; q[k]=(m[k,i]+m[i,k])/s; q[3]=(m[k,j]-m[j,k])/s; return q
def crawl(n=26):
    """a human on hands and feet, posed limb by limb: elbows and knees thrown wide, head cranked up"""
    z=np.load(f'{D}/m_SM01.npz',allow_pickle=True); nm=[x.replace('Bip01 ','') for x in z['names']]; ix=nm.index; rp,rq,par=z['p'].astype(float),z['q'].astype(float),z['parent']; P=[];Q=[]
    ax=lambda a,d:np.append(np.array(a)*np.sin(np.radians(d)/2),np.cos(np.radians(d)/2)); V=np.array
    for f in range(n):
        t=f/n*2*np.pi; wp=np.zeros_like(rp); wq=np.zeros_like(rq); fix={}
        def turn(*rs):
            q=V([0,0,0,1.])
            for a,d in rs: q=qmul(q,ax(a,d))
            return q
        spine={'Pelvis':turn(((0,1,0),7*np.sin(t)),((0,0,1),6*np.sin(t+.6)),((1,0,0),78)),'Spine1':turn(((0,1,0),-5*np.sin(t)),((1,0,0),88)),'Spine2':turn(((0,1,0),-9*np.sin(t)),((0,0,1),-6*np.sin(t)),((1,0,0),80)),'Neck':turn(((1,0,0),38)),'Head':turn(((0,0,1),9*np.sin(t+.9)+7),((1,0,0),-4+5*np.sin(2*t)))}
        def step(ph,amp,lift):
            u=((t+ph)/(2*np.pi))%1; st=.62
            return (amp*(1-2*u/st),0) if u<st else (amp*(-1+2*(u-st)/(1-st)),lift*np.sin(np.pi*(u-st)/(1-st)))
        for i,name in enumerate(nm):
            j=par[i]
            if j<0: wp[i]=V([.03*np.sin(t),.53+.02*np.cos(2*t),-.34]); d=None
            else: wp[i]=wp[j]+rot(wq[j],rot(conj(rq[j]),rp[i]-rp[j])); d=qmul(wq[j],conj(rq[j]))
            if name in spine: d=spine[name]
            if i in fix: d=fix[i]
            side=1 if name.startswith('L ') else -1
            if name[2:] in('UpperArm','Thigh'):
                arm=name[2:]=='UpperArm'; s=name[:2]; k,e=(ix(s+'Forearm'),ix(s+'Hand')) if arm else (ix(s+'Calf'),ix(s+'Foot'))
                z_,y_=step((0 if side>0 else np.pi)+(0 if arm else np.pi),.16,.13 if arm else .10)
                T=V([side*.31,.075+y_,.47+z_]) if arm else V([side*.29,.10+y_,-.62+z_]); pole=V([side*1.,.55,-.35]) if arm else V([side*.75,.75,.55])
                a=np.linalg.norm(rp[k]-rp[i]); b=np.linalg.norm(rp[e]-rp[k]); v=T-wp[i]; L=min(np.linalg.norm(v),(a+b)*.985); u=v/np.linalg.norm(v); T=wp[i]+u*L
                c=(a*a+L*L-b*b)/(2*a*L); h=np.sqrt(max(0,1-c*c))*a; w=pole-u*np.dot(pole,u); w/=np.linalg.norm(w); K=wp[i]+u*c*a+w*h
                tip=V([0,0,-1.]) if arm else V([0,0,1.])
                d=mq(basis(K-wp[i],w)@basis(rp[k]-rp[i],tip).T); fix[k]=mq(basis(T-K,w)@basis(rp[e]-rp[k],tip).T)
                if arm: g=V([side*.28,-.12-y_*2.5,1.]); fix[e]=mq(basis(g,V([0,-1.,.0]))@basis(rp[e]-rp[k],V([0,-1.,0])).T)
                else: g=V([side*.45,-.62-y_*2,.75]); fix[e]=mq(basis(g,V([0,-1.,-.6]))@basis(V([0,0,1.]),V([0,-1.,0])).T)
            if 'Finger' in name and name[-1] in'12' and len(name.split('Finger')[1])==2: d=qmul(d,V([0,0,0,1.]))
            wq[i]=qmul(d,rq[i])
        P.append(wp);Q.append(wq)
    return dict(P=V(P),Q=V(Q),names=z['names'],parent=par,speed=1.02)
out=dict(cast={},clips={}); names=None
for id,f in MESH.items():
    z=np.load(f'{D}/m_{f}.npz',allow_pickle=True); v=z['v']; nm=[n.replace('Bip02','Bip01').replace('Bip01 ','') for n in z['names']]; lp,lq=local(z['p'],z['q'],z['parent']); gr=[[g[0].split('_')[-1],int(g[1]),int(g[2])] for g in z['groups'] if 'helmet' not in g[0]]
    if names is None: names=nm
    ext=float(np.abs(v[:,:3]).max()); w=np.round(v[:,12:16]*255); w[:,0]+=255-w.sum(1)
    out['cast'][id]=dict(bones=nm,par=z['parent'].tolist(),p=np.round(lp,5).ravel().tolist(),q=np.round(lq,5).ravel().tolist(),h=round(float(v[:,1].max()),3),ext=ext,groups=gr,
      v=b64((v[:,:3]/ext*32767).astype(np.int16)),n=b64((v[:,3:6]*127).astype(np.int8)),uv=b64(np.clip(v[:,6:8]*32768+0,-32768*2,65535).clip(0,65535).astype(np.uint16)),j=b64(v[:,8:12].astype(np.uint8)),w=b64(w.astype(np.uint8)),i=b64(z['i'].astype(np.uint16)))
    assert len(v)<65536
out['bones']=names
for k,f in CLIP.items():
    z=crawl() if f=='crawl' else np.load(f'{D}/c_{f}.npz',allow_pickle=True); nm=[n.replace('Bip01 ','') for n in z['names']]; ix=[nm.index(n) for n in names]; assert ix==list(range(len(names))) or True
    lp,lq=local(z['P'],z['Q'],z['parent']); n=min(len(lq),CUT.get(k,999)); core=[i for i,b in enumerate(names) if not any(t in b for t in('Eye','Lip','Mouth','Masseter','Caninus','Cheek','Eyebrow','Nose','Tongue','Jaw'))]
    q=lq[:n][:,[nm.index(names[i]) for i in core]]; step=2 if k in('sway','roll','nervous','idle','work') else 1; q=q[::step]
    out['clips'][k]=dict(b=core,n=len(q),fps=15/step,speed=round(float(z['speed']),3),q=b64(np.round(q*32767).astype(np.int16)),y=np.round(lp[:n:step,0],4).ravel().tolist())
for i in list(MESH)+list(SAME): out['cast'].setdefault(i,dict(like=SAME.get(i)))['tex']={k:base64.b64encode(open(f'{R}people/{i}_{k}.avif','rb').read()).decode() for k in('b_c','b_n','h_c','h_n','o_c') if os.path.exists(f'{R}people/{i}_{k}.avif')}
json.dump(out,open(R+'people.json','w'),separators=(',',':')); print('MB',round(os.path.getsize(R+'people.json')/1e6,2),{k:(c['n'],c['speed']) for k,c in out['clips'].items()})
