import sys,json,math,os
sys.argv=['x','none'];src=open('scene.py').read().split("if __name__")[0]
# lighter trees and bevels for the browser
src=src.replace("subdivisions=2,radius=r.uniform(.9,1.5)","subdivisions=1,radius=r.uniform(.9,1.5)").replace("b.segments=2","b.segments=1")
src=src.replace("\nmerge();","\n");exec(src)
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
OUT={'path':[[round(float(v),2) for v in p] for p in path],'LEN':float(LEN)}
B=lambda o:o.matrix_world.copy()
trees=[];rocks=[];treeM={m.name:i for i,m in enumerate(TM)};rk={m.name:i for i,m in enumerate(RK)}
moving=set(BO+SPL)|set(RF_ if 'RF_' in globals() else [])
trk=set()
for t in T: trk|=set(t.r.children_recursive)
digs=set(dig.r.children_recursive);gate=set([sigR,sigG])|set(ARM.children_recursive);dr=set(DN.children_recursive);tr=set(TR.children_recursive)
skip={scan1,SC}
static=[]
for o in list(sc.collection.objects):
    if o.type!='MESH':continue
    if o.data.name in treeM:
        l=o.location;trees.append([treeM[o.data.name],round(l.x,1),round(l.y,1),round(l.z,1),round(o.scale.x,2),round(o.scale.z,2),round(o.rotation_euler.z,1)]);continue
    if o in moving or o in trk or o in digs or o in gate or o in dr or o in tr or o in skip or o in(near,far):continue
    if o.data.name in rk:
        l=o.matrix_world.translation;rocks.append([rk[o.data.name]]+[round(v,2) for v in(*l,*o.scale,*o.rotation_euler)]);continue
    static.append(o)
OUT['trees']=trees;OUT['rocks']=rocks
new=[]
def join(name,objs,pivot=None,parent=None):
    """bake modifiers, move into the pivot's space and join, one primitive per material"""
    inv=(pivot.matrix_world.inverted() if pivot else Matrix());V=[];F=[];S=[];MI=[];mats=[];n=0
    for o in objs:
        me=o.evaluated_get(dg).to_mesh();mx=inv@o.matrix_world;m=o.data.materials[0]
        if m not in mats:mats.append(m)
        flip=mx.determinant()<0
        V+=[mx@v.co for v in me.vertices]
        for p in me.polygons:
            q=[i+n for i in p.vertices];F.append(q[::-1] if flip else q);S.append(p.use_smooth);MI.append(mats.index(m))
        n+=len(me.vertices);o.evaluated_get(dg).to_mesh_clear()
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],F)
    for m in mats:me.materials.append(m)
    me.polygons.foreach_set('use_smooth',S);me.polygons.foreach_set('material_index',MI);me.update()
    msh=bpy.data.objects.new(name+'_m',me);o=bpy.data.objects.new(name,None);msh.parent=o;new.append(o);new.append(msh)
    if pivot and parent:
        o.parent=parent[0];o.matrix_local=parent[1].matrix_world.inverted()@pivot.matrix_world
    return o
def kids(e,stop):
    r=[]
    for c in e.children:
        if c in stop:continue
        if c.type=='MESH':r.append(c)
        r+=kids(c,stop)
    return r
st=join('static',static)
t=T[0];stop=set(t.w)|{t.b}
ch=join('truck',kids(t.r,stop),t.r)
for i,w_ in enumerate(t.w):join(f'wheel{i}',kids(w_,[]),w_,(ch,t.r))
bd=join('bed',[o for o in kids(t.b,[]) if o is not t.load and o not in t.chunks],t.b,(ch,t.r))
join('load',[t.load]+t.chunks,t.b,(bd,t.b)).matrix_local=Matrix()
d=dig;ds={d.h,d.b,d.k,d.u}
a=join('digger',kids(d.r,ds),d.r);h_=join('dh',kids(d.h,ds),d.h,(a,d.r));b_=join('db',kids(d.b,ds),d.b,(h_,d.h));k_=join('dk',kids(d.k,ds),d.k,(b_,d.b));u_=join('du',[o for o in kids(d.u,ds) if o is not d.ore],d.u,(k_,d.k));join('dore',[d.ore],d.u,(u_,d.u)).matrix_local=Matrix()
join('arm',list(ARM.children_recursive),ARM);join('sigR',[sigR]);join('sigG',[sigG])
join('drone',[o for o in DN.children_recursive if o.type=='MESH'],DN)
join('train',[o for o in TR.children_recursive if o.type=='MESH'],TR)
for i,m in enumerate(TM):
    o=bpy.data.objects.new(f'tree{i}',m);new.append(o)
for i,m in enumerate(RK):
    o=bpy.data.objects.new(f'rock{i}',m);new.append(o)
# a cab with a driver, for the crewed stages
e=empty();cab=[box((3.75,0,3.95),(2.0,3.0,2.3),'white',e,.15),box((4.72,0,4.15),(.12,2.5,1.1),'win',e,.03),box((3.75,0,5.15),(2.2,3.2,.18),'yel',e,.04)]
for s in(-1,1):cab.append(box((3.8,s*1.49,4.15),(1.4,.1,1.1),'win',e,.03))
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();join('cab',cab,e)
ST_=next(o for o in new if o.name=='static_m').data
# terrain: every second vertex
ny=len(gy);nx=len(gx);V=np.empty(nx*ny*3,'f');near.data.vertices.foreach_get('co',V);V=V.reshape(nx,ny,3)[::2,::2]
C=np.empty(nx*ny*4,'f');near.data.color_attributes['Col'].data.foreach_get('color',C);C=C.reshape(nx,ny,4)[::2,::2,:3]
n_,m_=V.shape[:2];I=np.arange(n_*m_).reshape(n_,m_);F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4);V=V.reshape(-1,3);C=C.reshape(-1,3)
# ambient occlusion per vertex by casting rays against terrain plus static objects
vs=[Vector(v) for v in V.tolist()];fs=F.tolist();sv=[v.co.copy() for v in ST_.vertices];k0=len(vs)
bvh=BVHTree.FromPolygons(vs+sv,fs+[[i+k0 for i in p.vertices] for p in ST_.polygons])
dirs=[]
for i in range(28):
    z=(i+.5)/28;a=i*2.39996;r=math.sqrt(1-z*z);dirs.append(Vector((r*math.cos(a),r*math.sin(a),z)))
def ao(p,nrm,dist=26):
    q=nrm.to_track_quat('Z','Y');hit=0
    for d in dirs:
        w=q@d;h=bvh.ray_cast(p+nrm*.12+w*.05,w,dist)
        if h[0]:hit+=(1-h[3]/dist)
    return max(0,1-hit/28*1.25)
tm=bpy.data.meshes.new('ground');tm.from_pydata(vs,[],fs);tm.update()
A_=np.array([ao(v.co,v.normal) for v in tm.vertices]);print('ao',A_.min(),A_.mean())
S_=np.array([ao(v.co,v.normal) if v.normal.length>.1 else 1 for v in ST_.vertices])
def colours(me,c):
    a=me.color_attributes.new('Col','BYTE_COLOR','POINT');a.data.foreach_set('color',np.c_[np.clip(c,0,1),np.ones(len(c))].astype('f').ravel());me.color_attributes.active_color=a;me.color_attributes.render_color_index=0
C=C.reshape(-1,3);lum=(C@np.array([.45,.45,.1]))[:,None];C2=np.clip((C*.10+lum*np.array([1,.98,.96])*.9)*.62,0,1)*(0.25+.75*A_[:,None])
colours(tm,C2*2);colours(ST_,np.repeat(S_[:,None],3,1))
tm.polygons.foreach_set('use_smooth',[True]*len(tm.polygons));tm.materials.append(M['ground']);g=bpy.data.objects.new('ground',tm);new.append(g)
fc=np.empty(230*230*4,'f');far.data.color_attributes['Col'].data.foreach_get('color',fc);fc=fc.reshape(230,230,4)[::2,::2,:3].reshape(-1,3)
fv=np.empty(230*230*3,'f');far.data.vertices.foreach_get('co',fv);fv=fv.reshape(230,230,3)[::2,::2].reshape(-1,3);I=np.arange(115*115).reshape(115,115)
fm=bpy.data.meshes.new('far');fm.from_pydata(fv.tolist(),[],np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4).tolist());fm.update();fm.materials.append(M['far'])
colours(fm,np.repeat((fc@np.array([.45,.45,.1]))[:,None]*1.6,3,1));fm.polygons.foreach_set('use_smooth',[True]*len(fm.polygons));fo=bpy.data.objects.new('far',fm);new.append(fo)
for j,m in enumerate(M.values()): # plain materials, the page sets the look by name
    nt=m.node_tree
    for q in list(nt.nodes):nt.nodes.remove(q)
    o=nt.nodes.new('ShaderNodeOutputMaterial');b=nt.nodes.new('ShaderNodeBsdfPrincipled');nt.links.new(b.outputs[0],o.inputs[0]);b.inputs['Roughness'].default_value=.1+j*.02
s2=bpy.data.scenes.new('web');bpy.context.window.scene=s2 if bpy.context.window else None
for o in new:s2.collection.objects.link(o)
OUT['belt']=[list(map(float,A)),list(map(float,B_ if 'B_' in globals() else A+(DR*BL)))]
OUT.update(gate=[GX,GY],cx=CX,an=list(map(float,AN)),digger=[*map(float,dig.r.location),float(dig.r.rotation_euler.z)],arm=list(map(float,ARM.location)),rail=RX,piles=PL)
tri=0
for o in new:
    if o.type!='MESH':continue
    k=sum(len(p.vertices)-2 for p in o.data.polygons);tri+=k;print(o.name,k,[m.name for m in o.data.materials])
print('tris',tri,'trees',len(trees),'rocks',len(rocks))
with bpy.context.temp_override(scene=s2,view_layer=s2.view_layers[0]):
    bpy.ops.export_scene.gltf(filepath='mine.glb',export_format='GLB',use_active_scene=True,export_animations=False,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_apply=False,export_texcoords=False)
OUT['path']=OUT['path'][::3]
json.dump(OUT,open('mine.json','w'),separators=(',',':'))
