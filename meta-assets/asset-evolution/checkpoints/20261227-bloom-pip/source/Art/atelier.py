"""Editable Blender masters for Bloom. Run from BuildTools/grow.sh.
The animated hero and main set use the same dyed meshes as the UE runtime.
"""
from loom import *
from puppet import puppet,frames
import mathutils
import shutil
from mathutils import Vector,Quaternion
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='The wool studio'
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.render.resolution_x=1600
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.fps=24
scene.world=bpy.data.worlds.new('Slate')
scene.world.color=(.28,.336,.44)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def object_of(name,data,parent=None):
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    if parent is not None:obj.parent=parent
    return obj
def light(name,location,look,size,power,color):
    bulb=bpy.data.lights.new(name,'AREA')
    bulb.energy=power
    bulb.color=color
    bulb.shape='DISK'
    bulb.size=size
    o=object_of(name,bulb)
    o.location=location
    o.rotation_euler=(Vector(look)-Vector(location)).to_track_quat('-Z','Y').to_euler()
    return o
def shot(loc,target,focal):
    data=bpy.data.cameras.new('The loupe')
    data.lens=focal
    data.clip_start=.01
    obj=object_of('Through the loupe',data)
    obj.location=loc
    obj.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.camera=obj
    return obj
def paint(name,rough,sheen,freq,weight):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    t=mat.node_tree
    p=t.nodes.get('Principled BSDF')
    def node(ty,x,y):
        n=t.nodes.new(ty);n.location=x,y
        return n
    dye=node('ShaderNodeVertexColor',-460,535)
    dye.layer_name='Dyebath'
    t.links.new(dye.outputs['Color'],p.inputs['Base Color'])
    p.inputs['Roughness'].default_value=rough
    p.inputs['Sheen Weight'].default_value=sheen
    p.inputs['Sheen Roughness'].default_value=.58
    tex=node('ShaderNodeTexCoord',-1120,81)
    tex.label='Real-scale wool density'
    noise=node('ShaderNodeTexNoise',-814,93)
    noise.inputs['Scale'].default_value=freq
    noise.inputs['Detail'].default_value=2.3
    noise.inputs['Roughness'].default_value=.68
    noise.inputs['Distortion'].default_value=.34
    t.links.new(tex.outputs['Object'],noise.inputs['Vector'])
    bum=node('ShaderNodeBump',-472,-21)
    bum.inputs['Strength'].default_value=weight
    bum.inputs['Distance'].default_value=.0014
    t.links.new(noise.outputs['Fac'],bum.inputs['Height'])
    t.links.new(bum.outputs['Normal'],p.inputs['Normal'])
    return mat
felt=paint('Needle felt | short staple',.91,.27,336,.43)
hair=paint('Worsted | loose flyaways',.84,.49,194,.54)
def needle():
    ng=bpy.data.node_groups.new('Needle punch | compact the surface','GeometryNodeTree')
    ng.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    ng.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    amount=ng.interface.new_socket(name='Reach',in_out='INPUT',socket_type='NodeSocketFloat')
    amount.default_value=.00185
    amount.min_value=0
    amount.max_value=.02
    nodes,links=ng.nodes,ng.links
    def node(ty,x,y):
        n=nodes.new(ty);n.location=x,y
        return n
    src=node('NodeGroupInput',-1030,357)
    end=node('NodeGroupOutput',501,311)
    pos=node('GeometryNodeInputPosition',-1030,-21)
    nrm=node('GeometryNodeInputNormal',-172,-277)
    noise=node('ShaderNodeTexNoise',-818,18)
    noise.label='Clusters of punctures'
    noise.inputs['Scale'].default_value=55.
    noise.inputs['Detail'].default_value=2.45
    noise.inputs['Roughness'].default_value=.683
    center=node('ShaderNodeMath',-554,24)
    center.operation='SUBTRACT'
    center.inputs[1].default_value=.50
    mag=node('ShaderNodeMath',-322,98)
    mag.operation='MULTIPLY'
    direction=node('ShaderNodeVectorMath',-33,56)
    direction.operation='SCALE'
    put=node('GeometryNodeSetPosition',224,331)
    links.new(src.outputs['Geometry'],put.inputs['Geometry'])
    links.new(put.outputs['Geometry'],end.inputs['Geometry'])
    links.new(pos.outputs[0],noise.inputs['Vector'])
    links.new(noise.outputs['Fac'],center.inputs[0])
    links.new(center.outputs[0],mag.inputs[0])
    links.new(src.outputs['Reach'],mag.inputs[1])
    links.new(nrm.outputs[0],direction.inputs[0])
    links.new(mag.outputs[0],direction.inputs['Scale'])
    links.new(direction.outputs[0],put.inputs['Offset'])
    return ng
punch=needle()
def data(key,verts,faces,layer,pivot,parent,modulate=True):
    mesh=bpy.data.meshes.new(key+(' · nap' if layer else ' · felt'))
    geo=object_of(mesh.name,mesh,parent)
    mesh.vertices.add(len(verts))
    mesh.vertices.foreach_set('co',(verts[:,:3]-pivot).astype('f4').ravel())
    mesh.loops.add(3*len(faces));mesh.polygons.add(len(faces))
    mesh.loops.foreach_set('vertex_index',faces.astype('i4',copy=False).ravel())
    mesh.polygons.foreach_set('loop_start',np.arange(0,len(faces)*3,3,dtype='i4'))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=np.bool_))
    mesh.update(calc_edges=True)
    attr=mesh.color_attributes.new(name='Dyebath',type='BYTE_COLOR',domain='POINT')
    dye=np.ones((len(verts),4),np.float32)
    dye[:,:3]=np.clip(verts[:,14:17],.0,1.)**2.18
    attr.data.foreach_set('color',dye.ravel())
    if layer==0:
        uv=mesh.uv_layers.new(name='Warp')
        uv.data.foreach_set('uv',(verts[faces.reshape(-1),6:8]/np.maximum(verts[faces.reshape(-1),9:10],.005)).astype('f4').ravel())
        if modulate:
            mod=geo.modifiers.new(name='Needle punch',type='NODES')
            mod.node_group=punch
    mesh.materials.append(hair if layer==1 else felt)
    if layer==1:
        geo.visible_shadow=False
        geo.visible_diffuse=False
    return geo
def populate(name,target=None):
    pivots,joints={},{}
    raw=Path('Work')/(name+'.raw')
    dest=None
    if target:
        finalPath=Path('Work')/(target+'.raw')
        dest=open(finalPath,'wb')
    with open(raw,'rb') as fd:
        hd=fd.read(8)
        if dest:dest.write(hd)
        count=struct.unpack('<4sI',hd)[1]
        for _ in range(count):
            piece=fd.read(72)
            key,num,nf,layer,*origin=struct.unpack('<48sIIIfff',piece)
            key=key.decode('ascii').strip('\0')
            pivot=np.array(origin)
            verts=np.fromfile(fd,dtype='<f4',count=num*18).reshape(num,18)
            triangles=np.fromfile(fd,dtype='<i4',count=nf*3).reshape(nf,3)
            if key not in joints:
                pivots[key]=pivot
                joint=object_of(key,None)
                joint.empty_display_type='PLAIN_AXES'
                joint.empty_display_size=.038
                joint.rotation_mode='QUATERNION'
                joint.location=pivot
                joints[key]=joint
            geo=data(key,verts,triangles,layer,pivot,joints[key],modulate=bool(dest))
            if layer>=2:geo.hide_set(True);geo.hide_render=True
            if dest:
                if not layer:
                    bpy.context.view_layer.update()
                    sheet=geo.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
                    xyz=np.zeros((len(verts),3),'f4')
                    sheet.vertices.foreach_get('co',xyz.ravel())
                    delta=np.max(abs(xyz+pivot-verts[:,:3]))
                    assert 1e-6<delta<.008,delta
                    verts[:,:3]=xyz+pivot
                dest.write(piece)
                verts.tofile(dest);triangles.tofile(dest)
    if dest:dest.close()
    return pivots,joints
def save(name):
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
            space.overlay.show_overlays=False
            space.region_3d.view_perspective='CAMERA'
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'Art'/(name+'.blend')),compress=True)
def keyframes():
    pivots,joints=populate('PipSculpt','Pip')
    scene.frame_start=1;scene.frame_end=385
    markers=['Looking up','Little steps','Spring','The valley answers','Over the hills']
    with open('Content/Loom/Steps.bin','wb') as fd:
        fd.write(struct.pack('<4sII',b'BT01',len(joints),len(frames)))
        for key in joints:fd.write(struct.pack('<24s',key.encode('ascii')))
        for ci,(start,count) in enumerate(frames):
            fd.write(struct.pack('<I',count+1))
            scene.timeline_markers.new(markers[ci],frame=start)
            for i in range(count+1):
                frame=start+i
                pose=puppet(pivots,ci,i/count)
                for name,obj in joints.items():
                    t,r,s=pose[name]
                    q=Matrix(r).to_quaternion()
                    obj.location=t
                    obj.rotation_quaternion=q
                    obj.scale=s
                    for prop in ['location','rotation_quaternion','scale']:
                        obj.keyframe_insert(prop,frame=frame,group=markers[ci])
                    fd.write(struct.pack('<10f',*t,q.x,q.y,q.z,q.w,*s))
    scene.frame_set(1)
    light('Honey',(-2.1,1.32,2.41),(0,0,.54),1.46,280.,(1.,.677,.365))
    light('Book light',(1.65,-1.87,1.42),(0,0,.56),2.73,86.,(.92,.794,.713))
    shot((.43,-2.918,1.13),(0,0,.66),39.)
    save('Pip')
if __name__=='__main__':keyframes()
