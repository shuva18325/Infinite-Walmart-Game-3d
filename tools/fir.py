"""Compose one long fir bough (alpha sprite) from the Poly Haven twig atlas. args: <textures dir> <out.avif>"""
import sys,numpy as np,random
from PIL import Image,ImageFilter
a=Image.open(sys.argv[1]+'/fir_sapling_medium_twigs_diff_1k.jpg').convert('RGB'); random.seed(4)
def cut(x0,y0,x1,y1):
    c=a.crop((x0,y0,x1,y1)); n=np.asarray(c).astype(float); al=np.clip((n.max(2)-26)*7,0,255).astype(np.uint8); return Image.merge('RGBA',(*c.split(),Image.fromarray(al)))
T=[cut(300,390,650,790),cut(630,450,960,840),cut(190,40,430,320),cut(650,40,950,380)]
S=1024; im=Image.new('RGBA',(S,S))
from PIL import ImageDraw
ImageDraw.Draw(im).line((S//2,S-8,S//2,150),fill=(74,58,40,255),width=11)
def paste(t,x,y,s,r):
    t=t.resize((int(t.width*s),int(t.height*s)),Image.LANCZOS); w=Image.new('RGBA',(t.width*2,t.height*2)); w.paste(t,(t.width//2,0)); w=w.rotate(r,resample=Image.BICUBIC,center=(t.width,t.height)); im.alpha_composite(w,(max(0,min(S-1,int(x-t.width))),max(0,min(S-1,int(y-t.height))))) if 0<=x-t.width and 0<=y-t.height and x+t.width<=S and y+t.height<=S else im.alpha_composite(w.crop((max(0,int(t.width-x)),max(0,int(t.height-y)),w.width,w.height)),(max(0,int(x-t.width)),max(0,int(y-t.height))))
for i in range(9):
    y=960-i*88; k=1-i*.055
    for s in(-1,1): paste(random.choice(T),S//2+s*4,y+random.randint(-14,14),.92*k,-s*random.uniform(46,66))
    paste(random.choice(T),S//2,y,.72*k,random.uniform(-14,14))
paste(T[0],S//2,330,.95,0)
im=im.resize((640,640),Image.LANCZOS); im.save(sys.argv[2],quality=60,speed=7); print(im.size)
