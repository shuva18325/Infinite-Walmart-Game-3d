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
three=fill('@@BLOB:three.min.js.txt@@'); data.append(('cannon',fill('@@BLOB:cannon.min.js.txt@@')))
src=src.replace('@@BLOB:three.min.js.txt@@','@@THREE@@')
lines=fill(src).split('\n'); keep=[]
for l in lines:                                          # embedded resource tables become their own scripts
    m=re.match(r'const (\w+)=',l) if len(l)>90000 else None
    if m: data.append((m.group(1),l))
    else: keep.append(l)
def split(n,t,cap=2600000):                              # big tables arrive as several small files, so the bar keeps moving
    if n=='cannon': return [(n,t)]
    var,body=re.match(r'const (\w+)=(.*?);?\s*$',t,re.S).groups()
    try: v=json.loads(body)
    except ValueError: return [(n,t)]
    js=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
    if n=='library': head,items,add=[[],{},v[2]],[(0,q) for q in v[0]]+[(1,kv) for kv in v[1].items()],lambda g:''.join([f'{var}[0].push('+','.join(js(q) for k,q in g if k==0)+');' if any(k==0 for k,_ in g) else '',f'Object.assign({var}[1],'+js({q[0]:q[1] for k,q in g if k==1})+');' if any(k==1 for k,_ in g) else ''])
    elif n=='people': head,items,add={**v,'cast':{}},list(v['cast'].items()),lambda g:f'Object.assign({var}.cast,{js(dict(g))});'
    elif n in('scans','props'): head,items,add={},list(v.items()),lambda g:f'Object.assign({var},{js(dict(g))});'
    else: return [(n,t)]
    out,g,z=[(n,f'const {var}={js(head)};')],[],0
    for it in items:
        k=len(js(it))
        if g and z+k>cap: out.append((f'{n}_{len(out)}',add(g))); g,z=[],0
        g.append(it); z+=k
    out.append((f'{n}_{len(out)}',add(g))); return out
NAME=dict(surfaces='scans',SURFACES='metal_maps',CUES='sounds',gatlingMaps='gatling_maps',gatlingData='gatling_mesh',libraryData='library')
data=[p for n,t in data for p in split(NAME.get(n,n),t)]; assert len({n.lower() for n,_ in data})==len(data),'file names must differ by more than case'
desk=next(d for d in data if d[0]=='desk'); data.remove(desk); data=[(desk[0],desk[1]+'Room.paint();'),('three',three)]+data      # the menu wall comes first and is up while the rest arrives
page='\n'.join(keep); i=page.index('<script>'); total=sum(len(t) for _,t in data)
def out(path,single):
    if single: head='<script>document.body.classList.add("loading")</script>\n'+''.join(f'<script>{t}</script>\n' for _,t in data)
    else:
        os.makedirs(os.path.dirname(path)+'/data',exist_ok=True); head='<script>document.body.classList.add("loading");function stock(k){const b=document.getElementById("stock");if(k<0){b.textContent="A delivery did not arrive. Reload the page.";return}stock.n=(stock.n||0)+k;b.style.setProperty("--n",stock.n);b.firstChild.data="Stocking shelves "+Math.round(stock.n*100)+"%"}</script>\n'
        for f in glob.glob(os.path.dirname(path)+'/data/*.js'): os.remove(f)
        for n,t in data:
            open(f'{os.path.dirname(path)}/data/{n}.js','w',encoding='utf-8').write(t); head+=f'<script src="data/{n}.js" onload="stock({len(t)/total:.4f})" onerror="stock(-1)"></script>\n'
    open(path,'w',encoding='utf-8').write((page[:i]+head+page[i:]).replace('@@THREE@@',''))
    print(path,round(os.path.getsize(path)/1e6,2),'MB')
if '--single' in sys.argv: out(sys.argv[sys.argv.index('--single')+1],True)
else:
    out(R+'/web/index.html',False); print({n:round(len(t)/1e6,2) for n,t in data})
