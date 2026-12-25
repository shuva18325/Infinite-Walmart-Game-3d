import json,numpy as np,io,base64,sys,os
from PIL import Image
H='/tmp/claude-0/s/477035594342/scratchpad/blast/'; g=json.load(open(H+'geo.json')); out=dict(parts=g['parts'],hole=[round(v,4) for v in g['hole']])
def av(a,q,ss,size,n): f=io.BytesIO(); im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); im=im.resize((size,size),Image.LANCZOS) if im.width!=size else im; im.save(f,'AVIF',quality=q,speed=5,subsampling=ss); print(n,size,len(f.getvalue())//1024,'KB'); im.save(H+n+'.png'); return base64.b64encode(f.getvalue()).decode()
for a,s in(('A',2048),('B',1536)):
    b=np.load(H+f'bake{a}_{sys.argv[1]}.npz'); c=b[a+'DIFFUSE']; srgb=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-6,None)**(1/2.4)-.055); nr=b[a+'NORMAL']; s=min(s,int(sys.argv[1]))
    out[a.lower()+'c']=av(srgb,56,'4:2:0',s,a+'c'); out[a.lower()+'t']=av(np.dstack([nr[...,:2],np.clip(b[a+'ROUGHNESS'][...,:1],.05,1)]),54,'4:4:4',s,a+'t')
P='/home/user/Infinite-Walmart-Game-3d/src/assets/lobby.json'; json.dump(out,open(P,'w'),separators=(',',':')); print(os.path.getsize(P)//1024,'KB')
