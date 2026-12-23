"""Blender (pip bpy) worker. mesh <avatar.fbx> <out.npz> | clip <anim.fbx> <out.npz>
Everything leaves here in metres, Y up, facing +Z, bones as world matrices so rests and clips share one convention."""
import bpy,sys,math,numpy as np
from mathutils import Matrix,Vector,Quaternion,Euler
mode,src,out=sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=src)
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE'); sc=bpy.context.scene
for b in arm.data.bones: b.name=b.name.replace('Bip02','Bip01')   # the child rig
Y=Matrix.Rotation(-math.pi/2,4,'X')
def facing():
    a=Y@arm.matrix_world; B=arm.data.bones; toe=next((b for b in B if b.name.startswith('Bip01 L Toe')),None)
    if toe: f=a@toe.matrix_local.translation-a@B['Bip01 L Foot'].matrix_local.translation
    else: f=(a@B['Bip01 L UpperArm'].matrix_local.translation-a@B['Bip01 R UpperArm'].matrix_local.translation).cross(Vector((0,1,0)))
    return Matrix.Rotation(-math.atan2(f.x,f.z),4,'Y')
KEEP=[b.name for b in arm.data.bones if 'Nub' not in b.name and 'Footsteps' not in b.name]
def pack(ms): # -> pos, quat (xyzw)
    p=[];q=[]
    for m in ms: l,r,_=m.decompose(); p.append(l[:]); q.append([r.x,r.y,r.z,r.w])
    return np.array(p,np.float32),np.array(q,np.float32)
def rest(F): return [F@Y@arm.matrix_world@arm.data.bones[n].matrix_local for n in KEEP]
def parents(): return [KEEP.index(arm.data.bones[n].parent.name) if arm.data.bones[n].parent and arm.data.bones[n].parent.name in KEEP else -1 for n in KEEP]
def sample(frames,F):
    P=[];Q=[]
    for f in frames:
        sc.frame_set(int(f)); dg=bpy.context.evaluated_depsgraph_get(); a=arm.evaluated_get(dg); w=F@Y@a.matrix_world
        p,q=pack([w@a.pose.bones[n].matrix for n in KEEP]); P.append(p);Q.append(q)
    return np.array(P),np.array(Q)
if mode=='bones': print([b.name for b in arm.data.bones])
if mode=='mesh':
    F=facing(); V=[];I=[];groups=[];key={}
    for o in bpy.data.objects:
        if o.type!='MESH': continue
        me=o.data; me.calc_loop_triangles(); M=F@Y@o.matrix_world; N=M.to_3x3().inverted().transposed(); uv=me.uv_layers[0].data
        vg={g.index:g.name for g in o.vertex_groups}; W=[]
        for v in me.vertices:
            w=sorted(((g.weight,KEEP.index(vg[g.group])) for g in v.groups if vg[g.group] in KEEP and g.weight>.004),reverse=True)[:4] or [(1,0)]
            s=sum(x for x,_ in w); w=[(x/s,b) for x,b in w]+[(0,0)]*(4-len(w)); W.append(w)
        norms=me.corner_normals if hasattr(me,'corner_normals') else None
        for mi,mat in enumerate(me.materials):
            start=len(I)
            for t in me.loop_triangles:
                if t.material_index!=mi: continue
                for l,vi in zip(t.loops,t.vertices):
                    n=(N@Vector(norms[l].vector)).normalized(); u=uv[l].uv; k=(o.name,vi,round(u.x,4),round(u.y,4),round(n.x,1),round(n.y,1),round(n.z,1))
                    if k not in key:
                        key[k]=len(V); p=M@me.vertices[vi].co; V.append([*p,*n,u.x,u.y,*[b for _,b in W[vi]],*[x for x,_ in W[vi]]])
                    I.append(key[k])
            groups.append((mat.name,start,len(I)-start))
    p,q=pack(rest(F)); np.savez(out,v=np.array(V,np.float32),i=np.array(I,np.int32),names=np.array(KEEP),parent=np.array(parents()),p=p,q=q,groups=np.array(groups,dtype=object))
    print('MESH',len(V),len(I)//3,groups, 'height',max(x[1] for x in V))
elif mode=='clip':
    F=facing(); a,b=arm.animation_data.action.frame_range; fr=np.arange(a,b-.5,2); h=bpy.data.objects.get('MotionExtractionHelper'); sp=0
    if h:
        sc.frame_set(int(a)); x=h.matrix_world.translation.copy(); sc.frame_set(int(b)); sp=(h.matrix_world.translation-x).length/((b-a)/30)
    P,Q=sample(fr,F); np.savez(out,P=P,Q=Q,names=np.array(KEEP),parent=np.array(parents()),speed=sp,fps=15); print('CLIP',P.shape,'speed',round(sp,3),'pelvis y',P[:,0,1].mean())
