"""src/game.html + src/*.js + src/blobs + src/assets  ->  web/index.html + web/data/*.js   (and --single out.html)"""
import re,sys,os,glob,base64,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S=R+'/src/'
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
read=lambda p:open(p,encoding='utf-8').read()
src=read(S+'game.html')
src=re.sub(r'^@@INCLUDE:([^@]+)@@$',lambda m:read(S+m.group(1)),src,flags=re.M)
surf={}
for p in sorted(glob.glob(S+'assets/surf/*.avif')):
    id,k=os.path.basename(p)[:-5].rsplit('_',1); surf.setdefault(id,{})[k]=b64(p)
data=[('surfaces','const SURF='+json.dumps(surf,separators=(',',':'))+';')]
for p in sorted(glob.glob(S+'assets/*.json')):           # packed models, people, clips
    n=os.path.basename(p)[:-5]; data.append((n,f'const {n.upper()}='+read(p)+';'))
data.append(('props','const PROPS={'+','.join(json.dumps(os.path.basename(p)[:-5])+':'+read(p) for p in sorted(glob.glob(S+'assets/props/*.json')))+'};'))
fill=lambda t:re.sub(r'@@BLOB:([^@]+)@@',lambda m:read(S+'blobs/'+m.group(1)),t)
three=fill('@@BLOB:three.min.js.txt@@')
src=src.replace('@@BLOB:three.min.js.txt@@','@@THREE@@')
lines=fill(src).split('\n'); keep=[]
for l in lines:                                          # embedded resource tables become their own scripts
    m=re.match(r'const (\w+)=',l) if len(l)>90000 else None
    if m: data.append((m.group(1),l))
    else: keep.append(l)
page='\n'.join(keep); i=page.index('<script>')
def out(path,single):
    if single: head=''.join(f'<script>{t}</script>\n' for _,t in [('three',three)]+data)
    else:
        os.makedirs(os.path.dirname(path)+'/data',exist_ok=True); head=''
        for f in glob.glob(os.path.dirname(path)+'/data/*.js'): os.remove(f)
        for n,t in [('three',three)]+data:
            open(f'{os.path.dirname(path)}/data/{n}.js','w',encoding='utf-8').write(t); head+=f'<script src="data/{n}.js"></script>\n'
    open(path,'w',encoding='utf-8').write((page[:i]+head+page[i:]).replace('@@THREE@@',''))
    print(path,round(os.path.getsize(path)/1e6,2),'MB')
if '--single' in sys.argv: out(sys.argv[sys.argv.index('--single')+1],True)
else:
    out(R+'/web/index.html',False); print({n:round(len(t)/1e6,2) for n,t in data})
