import json,numpy as np,io,base64,os
from PIL import Image
H='/tmp/claude-0/s/477035594342/scratchpad/metro/'; T=json.load(open(H+'train_geo.json')); S=json.load(open(H+'stn_geo.json')); A=json.load(open(H+'art.json')); out=dict(parts={**T,**S})
sr=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-6,None)**(1/2.4)-.055)
def av(a,q,ss,size,n): f=io.BytesIO(); im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); im=im.resize((size,size),Image.LANCZOS) if im.width!=size else im; im.save(f,'AVIF',quality=q,speed=5,subsampling=ss); print(n,size,len(f.getvalue())//1024,'KB'); im.save(H+'o_'+n+'.png'); return base64.b64encode(f.getvalue()).decode()
Z=dict(E=np.load(H+'train_e_2048.npz'),U=np.load(H+'train_ui_2048.npz'),I=np.load(H+'train_i_2048.npz'),S=np.load(H+'stn_2048.npz'))
for a,s in (('E',2048),('U',1024),('I',2048),('S',2048)):
    b=Z[a]; out[a.lower()+'c']=av(sr(b[a+'DIFFUSE']),56,'4:2:0',s,a+'c'); out[a.lower()+'t']=av(np.dstack([b[a+'NORMAL'][...,:2],np.clip(b[a+'ROUGHNESS'][...,:1],.05,1)]),52,'4:4:4',s,a+'t')
L=np.load(H+'train_l_2048.npz')['LLIGHT']; k=float(np.percentile(L.max(2)[L.max(2)>.001],98)); print('light',L.mean(),L.max(),k); out['l']=av(sr(np.clip(L/k,0,1)),66,'4:2:0',1024,'l'); out['lk']=round(k,3); out.update(A)
P='/home/user/Infinite-Walmart-Game-3d/src/assets/metro.json'; json.dump(out,open(P,'w'),separators=(',',':')); print(os.path.getsize(P)//1024,'KB')
