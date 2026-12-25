""""Complex Entity - Lifeform Fellow" by bac (CC BY 4.0, sketchfab.com) -> src/assets/fellow.json.  args: <scene.usdc> <out.json>"""
import bpy,sys,json,base64,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.usd_import(filepath=sys.argv[1])
o=next(o for o in bpy.data.objects if o.type=='MESH'); a=next(o for o in bpy.data.objects if o.type=='ARMATURE'); me=o.data; me.calc_loop_triangles(); M=o.matrix_world; N=M.to_3x3().inverted().transposed(); cn=me.corner_normals
used=[g.name for g in o.vertex_groups]; B=a.data.bones; names=[b.name for b in B if b.name in used]; ix={n:i for i,n in enumerate(names)}
S=3.15/20.79; at=lambda p:((p[0])*S,(p[1]+.92)*S,(p[2]-84.45)*S)          # the scan lies on its back: y is up, z is forward
V,I,K,J,W=[],[],{},[],[]
for t in me.loop_triangles:
    for l,vi in zip(t.loops,t.vertices):
        n=(N@cn[l].vector).normalized(); k=(vi,round(n.x,1),round(n.y,1),round(n.z,1))
        if k not in K:
            K[k]=len(V); V.append((*at(M@me.vertices[vi].co),n.x,n.y,n.z)); g=sorted(((g.weight,ix[o.vertex_groups[g.group].name]) for g in me.vertices[vi].groups),reverse=True)[:4]; s=sum(w for w,_ in g) or 1; g+=[(0,0)]*(4-len(g)); w=[round(x/s*255) for x,_ in g]; w[0]+=255-sum(w); J+=[j for _,j in g]; W+=w
        I.append(K[k])
v=np.array(V,np.float32); e=float(np.abs(v[:,:3]).max()); b6=lambda q:base64.b64encode(q.tobytes()).decode()
def up(n):
    p=B[n].parent
    while p and p.name not in ix: p=p.parent
    return ix[p.name] if p else -1
json.dump(dict(e=round(e,4),bones=names,par=[up(n) for n in names],p=[[round(float(x),4) for x in at(a.matrix_world@B[n].head_local)] for n in names],v=b6(np.round(v[:,:3]/e*32767).astype(np.int16)),n=b6(np.round(v[:,3:6]*127).astype(np.int8)),i=b6(np.array(I,np.uint16)),j=b6(np.array(J,np.uint8)),w=b6(np.array(W,np.uint8))),open(sys.argv[2],'w'),separators=(',',':'))
print('verts',len(V),'tris',len(I)//3,names,v[:,:3].min(0),v[:,:3].max(0))
