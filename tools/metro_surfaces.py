import json,io,urllib.request,numpy as np,os
from PIL import Image
H='/tmp/claude-0/s/477035594342/scratchpad/metro/'; OUT='/home/user/Infinite-Walmart-Game-3d/src/assets/surf/'
g=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=90).read()
def save(id,c,nx,ny,r,qc=56,qn=58):
    im=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); im(c).save(OUT+id+'_c.avif',quality=qc,speed=6,subsampling='4:2:0'); im(np.dstack([nx*.5+.5,ny*.5+.5,r])).save(OUT+id+'_n.avif',quality=qn,speed=6,subsampling='4:4:4'); print(id,os.path.getsize(OUT+id+'_c.avif')//1024,os.path.getsize(OUT+id+'_n.avif')//1024,'KB'); im(c).resize((400,400)).save(H+'s_'+id+'.png')
z=np.load(H+'rock.npz'); c=np.clip(z['c'],0,1)*1.9; s=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-6,None)**(1/2.4)-.055); save('ballast',s,z['n'][...,0]*.9,z['n'][...,1]*.9,np.full(s.shape[:2],.86,np.float32),58,56)
def ph(k,m): d=json.loads(g('https://api.polyhaven.com/files/'+k)); return np.asarray(Image.open(io.BytesIO(g(d[m]['1k']['jpg']['url']))).convert('L' if m=='Rough' else 'RGB').resize((1024,1024),Image.LANCZOS),np.float32)/255
for id,k,sat,mean in(('slab','large_floor_tiles_02',.35,(.43,.425,.40)),('soot','concrete_wall_006',.75,(.27,.245,.22))):
    c,n,r=ph(k,'Diffuse'),ph(k,'nor_gl'),ph(k,'Rough'); l=(c*[.3,.55,.15]).sum(-1,keepdims=True); c=l+(c-l)*sat; c=c*(np.array(mean)/c.mean((0,1))); save(id,c,n[...,0]*2-1,n[...,1]*2-1,r)
