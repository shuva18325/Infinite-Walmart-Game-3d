"""track ballast: a tile of real stones dropped on each other, seen from above -> colour, normal+roughness"""
import sys; sys.path.insert(0,'/tmp/claude-0/s/477035594342/scratchpad/metro/')
from blend_lib import *
S=1.5; N=1024; R=random.Random(11); np.random.seed(4)
from mathutils import noise as nz
pro=[]
for q in range(9):
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1.); 
    pl=[Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*R.uniform(.62,.86) for _ in range(9)]
    for v in b.verts:
        for p in pl:
            d=v.co.dot(p.normalized())-p.length
            if d>0: v.co-=p.normalized()*d
        v.co+=v.co.normalized()*nz.noise(v.co*2.3+Vector((q*9,0,0)))*.10
    b.normal_update(); me=bpy.data.meshes.new('r%d'%q); b.to_mesh(me); b.free(); pro.append(me)
mats=[]
for i in range(6):
    m=bpy.data.materials.new('s%d'%i); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; e=n.new('ShaderNodeEmission'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=5; t.inputs['Detail'].default_value=6; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; g=(.075,.095,.115,.14,.10,.17)[i]; w=(1.0,.98,1.10,1.16,1.3,1.05)[i]
    tc=n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'],t.inputs['Vector']); mx.inputs[6].default_value=(g*w,g,g/w*.93,1); mx.inputs[7].default_value=(g*w*.42,g*.36,g*.29,1); l.new(t.outputs[0],mx.inputs[0])
    ao=n.new('ShaderNodeAmbientOcclusion'); ao.samples=8; ao.inputs['Distance'].default_value=.05; ma=n.new('ShaderNodeMath'); ma.operation='POWER'; ma.inputs[1].default_value=1.7; l.new(ao.outputs['AO'],ma.inputs[0]); mu=n.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; l.new(mx.outputs[2],mu.inputs[6]); l.new(ma.outputs[0],mu.inputs[7]); l.new(mu.outputs[2],e.inputs[0]); l.new(e.outputs[0],n['Material Output'].inputs[0]); mats.append(m)
root=[]
for me in pro:
    for m in mats: c=me.copy(); c.materials.clear(); c.materials.append(m); root.append(c)
k=0
for lay in range(3):
    c=math.ceil(S/.047); 
    for i in range(c):
        for j in range(c):
            x=(i+R.uniform(-.1,1.1))*S/c; y=(j+R.uniform(-.1,1.1))*S/c; s=R.uniform(.017,.038); z=lay*.020+R.uniform(-.008,.012); rot=(R.random()*6.3,R.random()*6.3,R.random()*6.3); me=R.choice(root)
            for dx in(-S,0,S):
                for dy in(-S,0,S):
                    if -.06<x+dx<S+.06 and -.06<y+dy<S+.06: o=bpy.data.objects.new('o',me); o.location=(x+dx,y+dy,z); o.rotation_euler=rot; o.scale=(s*1.15,s,s*.85); sc.collection.objects.link(o); k+=1
print(k,'stones')
cy=cycles(); cy.samples=12; sc.view_settings.view_transform='Raw'; cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=S; co=bpy.data.objects.new('c',cam); co.location=(S/2,S/2,2); sc.collection.objects.link(co); sc.camera=co; sc.render.resolution_x=sc.render.resolution_y=N; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.render.filepath=H+'rock_c'; bpy.ops.render.render(write_still=True)
nm=bpy.data.materials.new('n'); nm.use_nodes=True; n=nm.node_tree.nodes; l=nm.node_tree.links; e=n.new('ShaderNodeEmission'); g=n.new('ShaderNodeNewGeometry'); l.new(g.outputs['Normal'],e.inputs[0]); l.new(e.outputs[0],n['Material Output'].inputs[0]); bpy.context.view_layer.material_override=nm; cy.samples=6; sc.render.filepath=H+'rock_n'; bpy.ops.render.render(write_still=True)
def rd(p): im=bpy.data.images.load(p); a=np.empty(N*N*4,np.float32); im.pixels.foreach_get(a); return a.reshape(N,N,4)[::-1,:,:3]
c=rd(H+'rock_c.exr'); q=rd(H+'rock_n.exr'); print(c.mean((0,1)),q.mean((0,1)),q.min()); np.savez_compressed(H+'rock.npz',c=c,n=q)
