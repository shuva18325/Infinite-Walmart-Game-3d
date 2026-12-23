"""Pack scanned + synthesised surfaces into AVIF pairs: <id>_c (sRGB colour) and <id>_n (normal.xy, roughness).
usage: python tools/surfaces.py <polyhaven_tex_dir> <out_dir>"""
import sys,os,json,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageFilter
PH,OUT=sys.argv[1],sys.argv[2]; ONLY=sys.argv[3:]   # name ids to rebuild just those
def load(n,k,size,mode='RGB'):
    p=f'{PH}/{n}/{k}.jpg'
    return np.asarray(Image.open(p).convert(mode).resize((size,size),Image.LANCZOS)).astype(np.float32)/255 if os.path.exists(p) else None
def save(id,c,nx,ny,r,qc=58,qn=62):
    im=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
    im(c).save(f'{OUT}/{id}_c.avif',quality=qc,speed=7,subsampling='4:2:0')
    im(np.dstack([nx*.5+.5,ny*.5+.5,r])).save(f'{OUT}/{id}_n.avif',quality=qn,speed=7,subsampling='4:4:4')
    return id,os.path.getsize(f'{OUT}/{id}_c.avif')//1024,os.path.getsize(f'{OUT}/{id}_n.avif')//1024
def lum(c): return (c*[.3,.55,.15]).sum(-1,keepdims=True)
def scan(id,n,size=1024,tint=None,sat=1,gain=1,mean=None,rough=1,radd=0,nmul=1,con=1):
    c=load(n,'Diffuse',size); m=load(n,'nor_gl',size); r=load(n,'Rough',size,'L')
    if r is None: r=np.full((size,size),.8,np.float32)
    c=lum(c)+(c-lum(c))*sat
    if con!=1: c=c.mean((0,1))+(c-c.mean((0,1)))*con
    if mean is not None: c=c*(np.array(mean)/c.mean((0,1)))   # recolour to a target mean, keeps the scan's detail
    if tint is not None: c=c*np.array(tint)
    return save(id,c*gain,(m[...,0]*2-1)*nmul,(m[...,1]*2-1)*nmul,np.clip(r*rough+radd,.04,1))
# ---------- synthesis helpers: everything tiles ----------
def noise(size,beta,seed,lo=0):
    g=np.random.default_rng(seed); f=np.fft.fftfreq(size)*size; k=np.hypot(*np.meshgrid(f,f)); k[0,0]=1
    a=np.where(k<lo,0,k**(-beta/2)); s=np.fft.ifft2(np.fft.fft2(g.standard_normal((size,size)))*a).real
    return ((s-s.mean())/s.std()).astype(np.float32)
def normal(h,s):
    return -(np.roll(h,-1,1)-np.roll(h,1,1))*s, (np.roll(h,-1,0)-np.roll(h,1,0))*s
def grid(size,nx,ny,offset=0):
    y,x=np.mgrid[0:size,0:size].astype(np.float32); v=y/size*ny; row=np.floor(v); u=(x/size*nx+(row%2)*offset)%nx
    fx,fy=u%1,v%1; return u,v,np.minimum(fx,1-fx)*size/nx,np.minimum(fy,1-fy)*size/ny,(np.floor(u)+row*31).astype(int)
def cellrand(ids,seed): t=np.random.default_rng(seed).random(4096).astype(np.float32); return t[ids%4096]
def scuffs(size,n,seed,rad=(20,190)):
    from PIL import ImageDraw
    g=np.random.default_rng(seed); im=Image.new('L',(size,size)); d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=g.random(2)*size; r=g.uniform(*rad); a=g.random()*360; box=(x-r,y-r,x+r,y+r)
        for ox in(-size,0,size):
            for oy in(-size,0,size): d.arc((box[0]+ox,box[1]+oy,box[2]+ox,box[3]+oy),a,a+g.uniform(4,38),fill=int(g.uniform(40,190)),width=int(g.integers(1,4)))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)/255
def vct(id,base,alt,seed,wear=1):
    S=1024;u,v,dx,dy,ids=grid(S,4,4); q=cellrand(ids,seed); e=np.minimum(dx,dy)
    joint=np.clip(1-e/1.3,0,1); n=noise(S,1.2,seed); big=noise(S,2.6,seed+1); sp=noise(S,.25,seed+2); sc=scuffs(S,int(150*wear),seed+3)
    c=np.array(base)[None,None]*(1+(q-.5)[...,None]*.07+big[...,None]*.022)
    c=np.where((sp>1.55)[...,None],np.array(alt),c); c=np.where((sp<-1.75)[...,None],np.array(base)*.72,c)
    dirt=np.clip(np.exp(-e/9)*.24+np.clip(big-.6,0,2)*.09,0,.5)*wear
    c=c*(1-dirt[...,None]*np.array([.8,.95,1.25]))*(1-joint[...,None]*.62)*(1-sc[...,None]*.34)
    h=-joint*1.6+n*.018+(q-.5)*.25*np.clip(e/4,0,1); nx,ny=normal(h,.55); nx+=(cellrand(ids,seed+5)-.5)*.02; ny+=(cellrand(ids,seed+6)-.5)*.02
    r=.2+np.clip(big*.045+.03,0,.2)*wear+dirt*.7+sc*.35+joint*.5+n*.012
    return save(id,c,nx,ny,np.clip(r,.08,1))
def tiles(id,nx_,ny_,off,base,grout,seed,bevel=5,wear=1,gloss=.12,band=None):
    S=1024;u,v,dx,dy,ids=grid(S,nx_,ny_,off); q=cellrand(ids,seed); e=np.minimum(dx,dy)
    g=np.clip(1-(e-1.2)/1.4,0,1); n=noise(S,1.6,seed); big=noise(S,2.7,seed+1); drip=noise(S,2.2,seed+4)
    drip=np.asarray(Image.fromarray(drip).resize((S,S//10)).resize((S,S),Image.BICUBIC)) if False else drip
    c=np.array(base)[None,None]*(1+(q-.5)[...,None]*.1+big[...,None]*.03)
    if band:
        for y0,y1,col in band:
            m=((v>=y0)&(v<y1))[...,None]; c=np.where(m,np.array(col)*(1+(q-.5)[...,None]*.12),c)
    dirt=np.clip(np.exp(-e/7)*.34+np.clip(big-.25,0,2)*.12,0,.8)*wear
    c=c*(1-dirt[...,None]*np.array([.72,.95,1.2])); c=np.where((g>.5)[...,None],np.array(grout)*(1+n[...,None]*.12-.2*np.clip(big,0,1)[...,None]*wear),c)
    chip=(cellrand(ids,seed+9)>.985)&(noise(S,2.2,seed+8)>.2)&(wear>.6); c=np.where(chip[...,None],np.array(grout)*.8,c)
    h=np.clip(e/bevel,0,1)**.6*2.6+n*.03-chip*2; a,b=normal(h,.5); a+=(cellrand(ids,seed+5)-.5)*.05; b+=(cellrand(ids,seed+6)-.5)*.05
    return save(id,c,a,b,np.clip(gloss+dirt*.75+g*.6+chip*.6+n*.02,.05,1))
def dropceil(id,base,seed,stain=1):
    S=1024;u,v,dx,dy,ids=grid(S,2,2); e=np.minimum(dx,dy); bar=np.clip((13-e)/1.5,0,1); n=noise(S,.5,seed); big=noise(S,2.7,seed+1); q=cellrand(ids,seed)
    from scipy.ndimage import gaussian_filter
    pits=gaussian_filter((np.random.default_rng(seed).random((S,S))>.985).astype(np.float32),1.2,mode='wrap')*9; worms=np.clip(noise(S,1.1,seed+3,lo=40)-1.1,0,1)
    pit=np.clip(pits+worms*.8,0,1)*(1-bar)
    c=np.array(base)[None,None]*(1+(q-.5)[...,None]*.05+n[...,None]*.012)*(1-pit[...,None]*.5)
    st=np.clip(big-1.15,0,1)*(cellrand(ids,seed+7)>.45)*stain; ring=np.clip(1-abs(big-1.2)*9,0,1)*(cellrand(ids,seed+7)>.45)*stain
    c=c*(1-(st*.5+ring*.3)[...,None]*np.array([.35,.7,1.2])); c=np.where((bar>.5)[...,None],np.array([.86,.86,.84]),c)
    c*=(1-np.exp(-np.clip(e-13,0,99)/5)*.35*(bar<.5))[...,None]
    h=bar*5-pit*1.4+n*.03; a,b=normal(h,.45); return save(id,c,a,b,np.clip(.93-bar*.5,.2,1))
def wallpaper(id,base,line,seed):
    S=1024; y,x=np.mgrid[0:S,0:S].astype(np.float32)/S; n=noise(S,1.3,seed); big=noise(S,2.8,seed+1); fib=noise(S,.4,seed+2)
    chev=abs(((x*8)%1)-.5); ln=np.clip(1-abs(((y*8+chev*1.2)%1)-.5)*22,0,1); st=np.clip(1-abs(((x*8)%1)-.5)*40,0,1); st2=np.clip(1-abs(((x*8+.5)%1)-.5)*40,0,1)
    pat=np.maximum(ln*.7,np.maximum(st,st2)*.55)*(.75+.25*np.clip(fib,-1,1)); c=np.array(base)[None,None]*(1+n[...,None]*.02); c=c*(1-pat[...,None])+np.array(line)*pat[...,None]
    seam=np.clip(1-abs(((x*2)%1)-.5)*S/2/1.6,0,1); stain=np.clip(big-.35,0,2)*.32; c=c*(1-stain[...,None]*np.array([.16,.27,.42])-seam[...,None]*.3)
    h=n*.05+fib*.05+pat*.12-seam*.7+np.clip(noise(S,2.4,seed+5)-1.5,0,1)*3; a,b=normal(h,.5); return save(id,c,a,b,np.clip(.72+n*.03-stain*.12,.3,1))
def carpet(id,base,alt,seed,tile=2):
    S=1024;u,v,dx,dy,ids=grid(S,tile,tile); e=np.minimum(dx,dy); y,x=np.mgrid[0:S,0:S]; a=noise(S,.1,seed); b=noise(S,1.1,seed+1,lo=6); big=noise(S,2.6,seed+2); q=((np.floor(u)+np.floor(v))%2)
    loop=np.where(q>0,np.sin(x/S*2*np.pi*170),np.sin(y/S*2*np.pi*170)); mix=np.clip(.5+b*.4+a*.18,0,1)[...,None]
    c=(np.array(base)*(1-mix)+np.array(alt)*mix)*(.86+loop[...,None]*.11+a[...,None]*.05)*(1-np.clip(1-e/2,0,1)[...,None]*.35)*(1-np.clip(big-.5,0,2)[...,None]*np.array([.05,.06,.08]))
    p,r=normal(loop*.9+a*.4,.4); return save(id,c,p,r,np.full((S,S),.95,np.float32))
J=[(vct,('vct',(.80,.79,.75),(.60,.61,.60),11)),(vct,('vctworn',(.66,.64,.58),(.42,.42,.40),23,1.9)),
 (tiles,('subway',6,16,.5,(.80,.82,.79),(.20,.19,.17),31,6,1.5,.13)),(tiles,('pool',16,16,0,(.80,.90,.90),(.55,.62,.62),41,4,.35,.07)),
 (dropceil,('dropceil',(.83,.82,.78),51,.12)),(wallpaper,('wallpaper',(.78,.66,.32),(.62,.48,.20),61)),
 (carpet,('carpet',(.23,.24,.27),(.36,.36,.37),71)),(carpet,('carpetold',(.46,.37,.17),(.58,.48,.24),73,1)),
 (scan,('polished','concrete_floor_worn_001',1024,None,.4,1,(.50,.50,.48),.42,.02,.5,1.6)),
 (scan,('concrete','concrete_floor_02',1024,None,.7,1,(.36,.35,.32),1,0,1,.8)),
 (scan,('concwall','concrete_wall_008',1024,None,.7,1,(.52,.51,.47))),
 (scan,('plaster','plastered_wall_04',512,None,.6,1,(.74,.74,.72),1,0,1.5,1.5)),
 (scan,('plasterold','white_plaster_02',1024,None,1,1,(.62,.60,.54),1,0,1.3,1.4)),
 (scan,('mould','grey_plaster',1024,None,1,1,(.42,.44,.36),1,0,1,1.1)),
 (scan,('peel','cracked_concrete_wall',1024)),(scan,('peelgreen','painted_concrete',1024)),
 (scan,('paintbrick','painted_brick',1024,None,.12,1,(.66,.67,.66))),(scan,('redbrick','red_brick',1024,None,.85,.72)),
 (scan,('deck','box_profile_metal_sheet',1024,None,.0,1,(.60,.61,.61),1,0,1.4)),(scan,('corrugated','corrugated_iron_02',512,None,.4,1.35)),
 (scan,('container','container_side',512,None,0,1,(.55,.55,.55))),(scan,('factory','factory_wall',1024,None,.55,.85)),
 (scan,('rust','rust_coarse_01',1024)),(scan,('rustpaint','rusty_metal_02',1024,None,.85,.8)),(scan,('plate','metal_plate',1024,None,.5,1.5)),
 (scan,('checker','floor_tiles_06',1024,None,.5,1.05,None,.35)),(scan,('marble','marble_01',1024,None,1,1.05,None,.3)),
 (scan,('parquet','diagonal_parquet',1024,None,.75,.8,None,.6)),(scan,('laminate','laminate_floor_02',1024,None,1,.9,None,.7)),
 (scan,('rubber','rubber_tiles',512,None,1,1.4,None,.5)),(scan,('osb','oriented_strand_board',1024,None,.85,.8)),(scan,('ply','plywood',512,None,.9,.8)),
 (scan,('asphalt','asphalt_02',1024,None,.6,.75)),(scan,('sand','sand_01',1024)),(scan,('stone','large_grey_tiles',1024)),(scan,('burnt','concrete_floor_painted',1024,None,.8,.9)),
 (scan,('cotton','cotton_jersey',512)),(scan,('canvas','caban',512)),(scan,('shutter','painted_metal_shutter',512)),(scan,('plankold','wood_floor_worn',1024,None,.6,.55)),(scan,('steelblue','blue_metal_plate',1024,None,.7,.8))]
def run(j):
    id=j[1][0]
    if ONLY and id not in ONLY or not ONLY and os.path.exists(f'{OUT}/{id}_n.avif'): return id,0,0
    return j[0](*j[1])
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); tot=0
    with ProcessPoolExecutor(4) as x:
        for id,a,b in x.map(run,J): tot+=a+b; print(f'{id}:{a}+{b}',end=' ')
    print('\nKB',tot)
