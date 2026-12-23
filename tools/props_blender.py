"""Decimate one Poly Haven model for the game. args: <gltf> <out.json> <target_tris> [texsize] [object-name regex]"""
import bpy,sys,os,json,re,base64,numpy as np
from PIL import Image
import io
src,out,target,ts=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]) if len(sys.argv)>4 else 512
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
obs=[o for o in bpy.data.objects if o.type=='MESH' and (len(sys.argv)<6 or re.search(sys.argv[5],o.name))]; total=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in obs); parts={}; b64=lambda a:base64.b64encode(a if isinstance(a,bytes) else a.tobytes()).decode()
for o in obs:
    bpy.context.view_layer.objects.active=o
    if total>target:
        m=o.modifiers.new('d','DECIMATE'); m.ratio=max(.004,target/total); m.use_collapse_triangulate=True
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.calc_loop_triangles(); M=o.matrix_world; N=M.to_3x3().inverted().transposed(); uv=me.uv_layers[0].data; cn=me.corner_normals
    for t in me.loop_triangles:
        mat=o.data.materials[t.material_index]; V,I,K=parts.setdefault(mat.name,([],[],{}))
        for l,vi in zip(t.loops,t.vertices):
            n=(N@cn[l].vector).normalized(); u=uv[l].uv; k=(o.name,vi,round(u.x,4),round(u.y,4),round(n.x,1),round(n.y,1),round(n.z,1))
            if k not in K: p=M@me.vertices[vi].co; K[k]=len(V); V.append((p.x,p.z,-p.y,n.x,n.z,-n.y,u.x,1-u.y))
            I.append(K[k])
allv=np.concatenate([np.array(p[0],np.float32) for p in parts.values()]); lo,hi=allv[:,:3].min(0),allv[:,:3].max(0); c=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]); ext=float(np.abs(allv[:,:3]-c).max())
def img(mat,sock):
    b=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None); s=b and b.inputs.get(sock)
    while s and s.links:
        n=s.links[0].from_node
        if n.type=='TEX_IMAGE': return n.image
        s=next((i for i in n.inputs if i.links),None)
def arr(im,mode='RGB'): return np.asarray(Image.open(bpy.path.abspath(im.filepath)).convert(mode).resize((ts,ts),Image.LANCZOS)) if im else None
def avif(a,q,ss): f=io.BytesIO(); Image.fromarray(a).save(f,'AVIF',quality=q,speed=7,subsampling=ss); return b64(f.getvalue())
res=[]
for name,(V,I,_) in parts.items():
    v=np.array(V,np.float32); mat=bpy.data.materials[name]; col,nor,arm=arr(img(mat,'Base Color'),'RGBA'),arr(img(mat,'Normal')),arr(img(mat,'Roughness')); alpha=col is not None and bool((col[...,3]<128).mean()>.01)
    if nor is None: nor=np.full((ts,ts,3),(128,128,255),np.uint8)
    if arm is None: arm=np.full((ts,ts,3),(255,170,0),np.uint8)
    pk=np.dstack([nor[...,0],nor[...,1],arm[...,1]]).astype(np.uint8); met=float(arm[...,2].mean()/255)
    d=dict(v=b64(np.round((v[:,:3]-c)/ext*32767).astype(np.int16)),n=b64(np.round(v[:,3:6]*127).astype(np.int8)),u=b64(np.clip(np.round(v[:,6:8]*4096),-32768,32767).astype(np.int16)),i=b64(np.array(I,np.uint16 if len(V)<65536 else np.uint32)),w=len(V)>=65536,m=round(met,2),a=alpha)
    d['c']=avif(col if alpha else col[...,:3],52,'4:2:0'); d['t']=avif(pk,50,'4:4:4'); res.append(d)
json.dump(dict(e=round(ext,4),d=[round(float(x),3) for x in hi-lo],p=res),open(out,'w')); print('PROP',os.path.basename(out),total,'->',sum(len(p[1])//3 for p in parts.values()),'verts',len(allv),'dim',[round(float(x),2) for x in hi-lo],'KB',os.path.getsize(out)//1024,'alpha',[r['a'] for r in res])
