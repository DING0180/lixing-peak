"""Lixing mountain field study. Run from a new Blender background process only."""
import bpy, sys, math, os, random, time, json
from pathlib import Path
from math import sin, cos, pi, sqrt, exp, atan2, tau
from mathutils import Vector, Matrix, noise
from random import Random
import numpy as np
sys.dont_write_bytecode=True
root=Path(__file__).resolve().parent
assets=Path(os.getenv("FIELD_ASSETS",root))
sk=Path(os.getenv("FIELD_SKILLS",root/"skills"))
dest=Path(os.getenv("FIELD_OUT",root))
args=sys.argv[sys.argv.index("--")+1:]
scene_id=int(args[0])
method=args[1]
W=int(args[2])
samples=int(args[3])
out=dest / args[4]
S=scene_id
t0=time.time()
def log(*args):
    print('FIELD %0.2f'%(time.time()-t0), *args,flush=True)
if bpy.data.filepath or not bpy.app.background: raise RuntimeError('Start in a fresh background file.')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.render.engine='CYCLES'
sc.cycles.samples=samples
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_threshold=.051
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=2
sc.cycles.glossy_bounces=2
sc.cycles.transmission_bounces=3
sc.cycles.transparent_max_bounces=10
sc.cycles.sample_clamp_indirect=5
sc.render.resolution_x=W
sc.render.resolution_y=round(W*2/3)
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG'
sc.render.image_settings.quality=96
sc.render.filepath=str(out)
sc.render.threads_mode='FIXED'
sc.render.threads=10
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=.38
sc.render.film_transparent=False
def obj(name,data,collection=None):
    ob=bpy.data.objects.new(name,data)
    (collection or sc.collection).objects.link(ob)
    return ob
def mesh(name,v,f,mats,idx=None,smooth=True):
    m=bpy.data.meshes.new(name)
    m.from_pydata(v, [], f)
    for mat in mats: m.materials.append(mat)
    if idx is not None:m.polygons.foreach_set("material_index",np.asarray(idx,dtype=np.int32))
    if smooth: m.polygons.foreach_set("use_smooth",np.ones(len(f),dtype=bool))
    m.update()
    return m
def matbase(name,col,rough=.72):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    n=m.node_tree.nodes
    link=m.node_tree.links.new
    p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Roughness'].default_value=rough
    return m,n,link,p
def plain(name,col,rough=.78,leaf=0,air=0):
    m,n,link,p=matbase(name,col,rough)
    if leaf:
        add=n.new('ShaderNodeMixShader')
        light=n.new('ShaderNodeBsdfTranslucent')
        light.inputs[0].default_value=(*[val*1.55 for val in col],1)
        add.inputs[0].default_value=leaf
        link(p.outputs[0],add.inputs[1])
        link(light.outputs[0],add.inputs[2])
        link(add.outputs[0],n.get('Material Output').inputs[0])
    if air:
        p.inputs['Emission Color'].default_value=(.61,.76,.95,1)
        p.inputs['Emission Strength'].default_value=air
    return m
def pbr(family,sz,col,rough=.7,gain=1.0):
    m,n,link,p=matbase(family+str(sz),col,rough)
    coord=n.new('ShaderNodeTexCoord')
    mapn=n.new('ShaderNodeVectorMath')
    mapn.operation="SCALE"
    mapn.inputs[3].default_value=1/sz
    link(coord.outputs['Object'],mapn.inputs[0])
    if family=='rock':
        shift=n.new('ShaderNodeVectorMath');shift.operation='ADD'
        inst=n.new('ShaderNodeObjectInfo')
        link(coord.outputs['Object'],shift.inputs[0]);link(inst.outputs['Location'],shift.inputs[1])
        link(shift.outputs[0],mapn.inputs[0])
    def tex(tag):
        f=assets/'pbr'/(family+'_'+tag+'.jpg')
        if not f.is_file(): return None
        i=n.new('ShaderNodeTexImage')
        i.image=bpy.data.images.load(str(f),check_existing=True)
        if tag!='diff': i.image.colorspace_settings.name='Non-Color'
        i.projection='BOX'
        i.projection_blend=.28
        link(mapn.outputs[0],i.inputs['Vector'])
        return i.outputs[0]
    d=tex('diff')
    if d is None:
        noise=n.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=4.2
        noise.inputs['Detail'].default_value=7.
        link(mapn.outputs[0],noise.inputs[0])
        d=noise.outputs[0]
        col=tuple(a*2 for a in col)
    else: col=(gain*.65,gain*.86,gain*1.14) if family=='rock' else (gain,gain,gain)
    mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1
    mix.inputs[2].default_value=(*col,1)
    link(d,mix.inputs[1]);link(mix.outputs[0],p.inputs[0])
    if family=='rock':
        sat=n.new('ShaderNodeHueSaturation')
        sat.inputs['Saturation'].default_value=.47
        link(mix.outputs[0],sat.inputs['Color'])
        link(sat.outputs[0],p.inputs[0])
        geom=n.new('ShaderNodeNewGeometry')
        split=n.new('ShaderNodeSeparateXYZ')
        link(geom.outputs['Normal'],split.inputs[0])
        noi=n.new('ShaderNodeTexNoise')
        noi.inputs['Scale'].default_value=3.2
        noi.inputs['Detail'].default_value=5.
        link(geom.outputs['Position'],noi.inputs[0])
        fac=n.new('ShaderNodeMath');fac.operation='MULTIPLY_ADD'
        link(split.outputs[2],fac.inputs[0]);fac.inputs[1].default_value=.24
        link(noi.outputs[0],fac.inputs[2])
        ramp=n.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position=.717 if S!=1 else .77
        ramp.color_ramp.elements[1].position=.86
        link(fac.outputs[0],ramp.inputs[0])
        moss=n.new('ShaderNodeMixRGB');moss.blend_type='MULTIPLY'
        link(ramp.outputs[0],moss.inputs[0]);link(sat.outputs[0],moss.inputs[1])
        moss.inputs[2].default_value=(.41,.72,.135,1)
        link(moss.outputs[0],p.inputs[0])
    r=tex('rough')
    if r is not None and rough>.4:link(r,p.inputs["Roughness"])
    bump=n.new("ShaderNodeBump")
    bump.inputs['Strength'].default_value=.52
    bump.inputs['Distance'].default_value=sz*.037
    link(d,bump.inputs['Height']); link(bump.outputs[0],p.inputs['Normal'])
    return m
def grid(name,x,y,z,material):
    ny,nx=x.shape
    i=(np.arange(ny-1)[:,None]*nx+np.arange(nx-1)).ravel()
    f=np.array([i,i+1,i+1+nx,i+nx]).T
    return mesh(name,np.stack([x,y,z],axis=-1).reshape(-1,3).tolist(),f.tolist(),[material])
def put(data,x,y,z,size=1,az=0,tilt=0,tip=0):
    a=obj(data.name,data)
    a.location=(x,y,z)
    a.rotation_euler=(tilt,tip,az)
    a.scale=(size,)*3 if isinstance(size,(float,int)) else size
    return a
def look(ob,pos,target):
    ob.location=pos
    ob.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def lighting():
    global cam
    cam=obj('Matched lens',bpy.data.cameras.new("Matched lens"))
    pos,aim,lens=[
        ((0,-5.6,1.41),(.15,2,.47),37),
        ((0,-6.5,1.31),(.10,.5,.48),41),
        ((0,-6,1.25),(-.1,.45,.55),34)][S]
    look(cam,pos,aim);cam.data.lens=lens;sc.camera=cam
    cam.data.dof.use_dof=True
    cam.data.dof.focus_distance=(Vector(aim)-Vector(pos)).length
    cam.data.dof.aperture_fstop=[1.8,4.5,2.4][S]
    cam.data.dof.focus_distance=[6.1,6.8,5.95][S]
    world=bpy.data.worlds.new('High valley')
    sc.world=world;world.use_nodes=True
    n=world.node_tree.nodes
    link=world.node_tree.links.new
    tc=n.new('ShaderNodeTexCoord')
    sep=n.new('ShaderNodeSeparateXYZ')
    link(tc.outputs['Normal'],sep.inputs[0])
    ramp=n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(1.55,1.68,1.84,1)
    ramp.color_ramp.elements[1].color=(.21,.49,1,1)
    ramp.color_ramp.elements[1].position=.43
    link(sep.outputs['Z'],ramp.inputs[0])
    link(ramp.outputs[0],n['Background'].inputs[0])
    n['Background'].inputs[1].default_value=.52
    light=obj('Afternoon sun',bpy.data.lights.new('Afternoon sun','SUN'))
    look(light,[(-4.8,1.35,6.22),(-6,-2.9,5.5),(-3.9,-1.2,7)][S],(0,0,0))
    light.data.energy=[5.35,4.35,4.78][S];light.data.angle=.022
    light.data.color=(1,.79 if S!=0 else .70,.56 if S!=0 else .40)
lighting()
stone=[pbr('rock',s,(.21,.195,.18),r,g) for s,r,g in [(1.45,.77,.85),(.89,.62,1.15),(.82,.27,.54),(2.9,.72,1)]]
earth=pbr(['ground','ground','gravel'][S], [8.9,6.1,2.3][S],(.135,.099,.06),.77,[.62,.88,.8][S])

grassmats=[plain('Chlorophyll',color,.67,.32) for color in [(.06,.1,.015),(.18,.23,.029),(.25,.29,.047),(.38,.30,.095),(.089,.16,.024),(.18,.224,.056)]]
petals=[plain("Petal",c,.66,.22) for c in [(.88,.86,.72),(.98,.42,.012),(.41,.23,.51)]]
def rock(name,number,radius,mat,sharp,sub):
    rng=Random(number)
    # Seven fracture planes and a warped superellipsoid per specimen
    rows=sub*2;cols=4*sub
    points=[];faces=[]
    planes=[]
    for i in range(9):
        p=Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
        planes.append((p,rng.uniform(.71,1.03)))
    oc=Vector((number*.03,-.79,number*.23))
    L=sharp
    for j in range(rows+1):
        a=pi*(j/rows-.5)
        for i in range(cols):
            b=tau*i/cols
            d=Vector((cos(b)*cos(a),sin(b)*cos(a),sin(a)))
            f=1/(sum(abs(u)**L for u in d)**(1/L))
            for v,q in planes:
                if d.dot(v)>0: f=min(f,q/d.dot(v))
            p=d*f
            p*=1+noise.fractal(p*2+oc,.92,2.,5)*(.175 if L>3 else .061)
            if L>3:
                fault=p.z*11.6+p.x*1.9+p.y*.9+noise.noise(p*4+oc)*.47
                p*=.984+.039*math.tanh(4.6*sin(fault))-.069*max(0,cos(fault))**14
            p.x+=.14*p.z
            p.z+=.24
            points.append(tuple(a*b for a,b in zip(p,radius)))
            if j<rows:
                k=j*cols+i;l=j*cols+(i+1)%cols
                faces.append((k,l,l+cols,k+cols))
    return mesh(name,points,faces,[mat])
def rockset(tag,r,sub,n,wet=False,block=False):
    R=Random(n+sub+33)
    return [rock(tag+str(i),i*37+sub,(r*R.uniform(.87,1.31),r*R.uniform(.56,1.10),r*R.uniform(.31,.94)),stone[2 if wet and i%3 else i%2],(5.75 if block else 2.35),sub) for i in range(n)]
talus=rockset('Talus',.27,7,8,S==2,True)
chips=rockset('Chips',.061,4,10,S==2,S!=2)
slabs=rockset('Large basalt',.66,20,6,S==2,True)
def tuft(n,flowers=False):
    R=Random(n+20)
    v=[];f=[];mi=[]
    def strip(x,y,z,h,w,t,d,angle,m):
        side=Vector((sin(angle),-cos(angle),0))
        for j in range(5):
            k=j/4
            a=angle+.55*k
            p=Vector((x+t*cos(angle)*k**1.7,y+t*sin(angle)*k**1.7,z+h*k-d*k*k))
            e=Vector((sin(a),-cos(a),.15*k))*w*(1-.96*k**2)
            i=len(v)
            v.extend([tuple(p+e),tuple(p-e)])
            if j:
                f.append((i-2,i-1,i+1,i))
                mi.append(m)
        return p
    color=R.choice([0,1,2,4,5])
    for j in range(R.randrange(32,65)):
        angle=R.uniform(0,tau);r=R.uniform(0,.096)
        h=R.uniform(.098,.29)*(1-.38*r/.096)
        strip(r*cos(angle),r*sin(angle),-.049,h,R.uniform(.002,.0058),R.uniform(.02,.15),R.uniform(.0,.06),angle,R.choice([color,color,0,4,2,3]))
    if flowers:
        for i in range(R.randint(4,9)):
            x=R.uniform(-.109,.109);y=R.uniform(-.09,.09)
            a=R.random()*tau
            tip=strip(x,y,-.026,R.uniform(.18,.4),.002,R.uniform(.01,.085),.01,a,0)
            for j in range(7):
                a=tau*j/7
                strip(*tip,.015,.006,.018,.015,a,6+n%3)
            strip(*tip,.009,.007,.003,.004,a,7)
    return mesh('Blossom' if flowers else 'Fescue',v,f,grassmats+petals,mi)
grass=[tuft(j) for j in range(5)]
flowers=[tuft(j,True) for j in (0,1,3,4,5)]

def conifer(tag,H):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(assets/'trees'/(tag+'.glb')))
    parts=[ob for ob in bpy.context.selected_objects if ob.type=='MESH']
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    a=bpy.context.object
    a.data.transform(a.matrix_world)
    dims=[p.co.copy() for p in a.data.vertices]
    z0=min(p.z for p in dims);z1=max(p.z for p in dims)
    base=[p for p in dims if p.z<z0+.025*(z1-z0)]
    foot=sum(base,Vector())/len(base)
    foot.z=z0+.035*(z1-z0)
    a.data.transform(Matrix.Scale(H/(z1-z0),4)@Matrix.Translation(-foot))
    m=a.data
    m.name=tag
    for mat in m.materials:
        if mat:
            mat.use_backface_culling=False
            n=mat.node_tree.nodes
            p=next(i for i in n if i.type=='BSDF_PRINCIPLED')
            p.inputs['Roughness'].default_value=.72
            if 'Trunk' not in mat.name and p.inputs['Base Color'].links:
                c=p.inputs[0].links[0].from_socket
                mix=n.new('ShaderNodeMixRGB')
                mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
                mix.inputs[2].default_value=(1.02,1.1,.87,1.)
                mat.node_tree.links.new(c,mix.inputs[1]);mat.node_tree.links.new(mix.outputs[0],p.inputs[0])
    bpy.data.objects.remove(a,do_unlink=True)
    for j,mat in enumerate(m.materials):
        if mat and mat.name.startswith('Pine_Bark'):
            m.materials[j]=trunk
    return m
trunk=pbr('bark',1.18,(.19,.12,.071),.76,.75)
pines=[None,conifer('scots-pine',6.1)]
def forest_kit(tag):
    file=assets/'trees'/tag/(tag+'_1k.blend')
    with bpy.data.libraries.load(str(file),link=False) as (a,b):
        b.objects=a.objects[:]
    ms=[]
    for item in b.objects:
        if not item or item.type!='MESH': continue
        m=item.data
        m.transform(Matrix.Translation((0,0,-.041))@item.matrix_basis.to_3x3().to_4x4())
        ms.append(m)
    for im in bpy.data.images:
        if im.source=='FILE' and not im.packed_file and tag in im.name:
            im.filepath=str(file.parent/'textures'/Path(im.filepath).name)
    return ms
shrubs=forest_kit('fern_02')
saplings=forest_kit('pine_sapling_small')
log('assets ready')
def creek(y):
    return .46*np.sin(y*.91)-.25+.09*y
def Z(x,y):
    detail=.062*np.sin(x*2.68+y)*np.cos(2.15*y-.6*x)+.025*np.sin(y*6+x*4.51)*np.cos(4*x-y)+.008*np.sin(x*14.3+y*11.1)
    if S==0:
        return .11*x+.055*y+.14*np.sin(x*1.27+.59*y)+.012*np.maximum(0,y-5)**2+detail
    if S==1:
        return -.09*x+.115*y+.24*np.sin(.75*x-y*.4)+.12*np.maximum(0,y-2.2)**1.2+detail
    dis=np.abs(x-creek(y))
    return -.24+np.clip((dis-1.)*.44,0,2.6)+.024*y+detail*.91+.18*np.maximum(y-6,0)
X,Y=np.meshgrid(np.linspace(-10,10,231),np.linspace(-5,15,231))
Zs=Z(X,Y)
land=obj('Valley',grid('Valley',X,Y,Zs,earth))
def plant(data,x,y,size=1,a=0,r=0,t=0,base=0):
    return put(data,x,y,float(Z(x,y))+base,size,a,r,t)
def water():
    gx,gy=np.meshgrid(np.linspace(-5,5,258),np.linspace(-5,12,421))
    z=(.008*np.sin(gy*12+gx*5+np.cos(gx*10+gy*3))+
        .005*np.sin(gy*21-gx*8+np.sin(gy*2+gx*5)*2)+.003*np.cos(gy*41+gx*16))
    m,n,lk,p=matbase('Moving shallows',(.37,.72,.71),.085)
    p.inputs['IOR'].default_value=1.333
    p.inputs['Transmission Weight'].default_value=.92
    tc=n.new('ShaderNodeTexCoord')
    no=n.new('ShaderNodeTexNoise')
    no.inputs['Scale'].default_value=11.5;no.inputs['Detail'].default_value=3.
    lk(tc.outputs['Object'],no.inputs['Vector'])
    bm=n.new('ShaderNodeBump')
    bm.inputs['Strength'].default_value=.46;bm.inputs['Distance'].default_value=.012
    lk(no.outputs[0],bm.inputs['Height']);lk(bm.outputs[0],p.inputs['Normal'])
    path=n.new('ShaderNodeLightPath')
    mix=n.new("ShaderNodeMixShader")
    tr=n.new("ShaderNodeBsdfTransparent")
    tr.inputs[0].default_value=(.53,.79,.69,1)
    lk(path.outputs['Is Shadow Ray'],mix.inputs[0]);lk(p.outputs[0],mix.inputs[1])
    lk(tr.outputs[0],mix.inputs[2]);lk(mix.outputs[0],n['Material Output'].inputs[0])
    return obj('Stream',grid('Stream',gx,gy,z,m))
if S==2:water()
def distance():
    # Distant folded ranges, increasingly desaturated in the aerial perspective.
    rng=Random(100)
    for k in range(4):
        xx,yy=np.meshgrid(np.linspace(-54,54,401),np.linspace(13+k*13,35+k*13,60))
        p=xx*(.15-.018*k)
        zz=np.sin(p+4*k+yy*.13)*3.9+np.sin(yy*.95+p*3.3)*1.05+np.cos(yy*.57-p*6.9)*.6+np.sin(xx*3+yy*1.3)*.235
        zz+=-7+(yy-13-k*13)*.56+k*3+.067*np.abs(xx)
        zz+=np.random.default_rng(k).normal(0,.18,zz.shape)
        m=plain("Far range",(.069+.024*k,.102+.026*k,.117+.029*k),.93,0,.08+.122*k)
        obj("Range",grid("Range",xx,yy,zz,m))
    for i in range(75):
        x=rng.uniform(-15,15);y=rng.uniform(8,17)
        scale,az=rng.uniform(.42,1.08),rng.random()*tau
        if abs(x)<9.84 and y<14.84:
            plant(pines[1],x,y,scale,az,base=-.36)
    for i in range(12):
        x=rng.choice([-1,1])*rng.uniform(3.85,9)
        y=rng.uniform(-1,9)
        plant(pines[1],x,y,rng.uniform(.61,1.17),rng.random()*tau)
distance()
# Common silhouette of the crag and headwaters.
if S!=1:
    r=Random(211)
    for i in range(130):
        x=r.uniform(-7,7);y=r.uniform(5.2,12)
        plant(r.choice(shrubs),x,y,r.uniform(.65,2.24),r.random()*tau)
if S==1:
    for k in range(8):
        b=rock('Outcrop',k+60,(1.36,1.02,2.5),stone[3],6.5,42)
        x=-5+k*1.47
        plant(b,x,2.84+.27*x,1.48+.37*cos(k*1.6),.26+.24*sin(k),.15,-.24,base=.7)
if S==2:
    for k in range(8):
        plant(slabs[k%6],-3.3+k*.91,6+.4*sin(k*3),1.5,k*.4)
    for x,y,h,ang in [(-3.28,2.8,1.18,1.7),(3.7,3.6,1.48,.44),(-2.2,6.,.98,.45)]:
        plant(pines[1],x,y,h,ang)
if S==0:
    for x,y,h,ang in [(-2.74,1.22,1.04,.8),(3.15,1,1.,2.3),(-4,6,.82,.65),(2.6,5,1.35,3.8)]:
        plant(pines[1],x,y,h,ang)
if S==0:
    for i,(x,y,h) in enumerate([(-2.28,1.84,1.97),(-1.52,3.5,1.83),(2.83,1.49,2.23),(1.75,2.67,1.36),(.88,5.42,2.04)]):
        plant(saplings[i%3],x,y,h,1.29*i)
if S==2:
    for i,(x,y,h) in enumerate([(-2.77,1.32,1.37),(-2.42,3.75,2.74),(2.68,2.61,2.54),(2.86,3.71,1.52),(3,-.21,1.3)]):
        plant(saplings[i%3],x,y,h,1.17*i)
def allow(tag,x,y,z):
    if abs(x)>min(7.8,(y+6)*.59+.68) or y>8 or y< -3.68:return False
    if tag in ['slab','stone'] and S==0 and ((x+2.74)**2+(y-1.22)**2<1.03 or (x-3.15)**2+(y-1)**2<.85):return False
    if S==1 and y>2.8 and tag!='tree':return False
    if tag=='tree':
        return (y>2.56 or (y>-.36 and abs(x)>1.82)) and (S!=1 or y>4.58) and (S!=2 or z>.44)
    if tag=='shrub' and (y<-.7 and abs(x)<2):return False
    if S==2:
        if tag in ['shrub','flower','grass']:return z>.082
        if tag=='slab':return abs(x-creek(y))>.77
        return z>-.289
    return True
# Reference-free artistic layout: clustered around selected anchor points.
def free_layout():
    r=Random(2680+S)
    centers=[
        [(-1.43,.37),(-2.15,4.9),(.98,3.18),(1.7,-.68),(3,3.95),(-3,2.9)],
        [(-1.6,.16),(-2.67,1.18),(.69,.9),(2.75,.39),(.7,2.28),(1.78,-1.19)],
        [(-1.85,-.6),(1.75,.46),(-1.4,2.53),(.66,3.46),(-.5,4.1),(2.2,3.9)]][S]
    for i,(x,y) in enumerate(centers):
        if allow('slab',x,y,Z(x,y)):plant(slabs[i],x,y,r.uniform(.45,.98) if S==0 else r.uniform(.72,1.53),r.random()*tau,.03,r.uniform(-.38,.28))
        for k in range([6,16,10][S]):
            u=x+r.gauss(0,.79);v=y+r.gauss(0,.63)
            if allow('stone',u,v,Z(u,v)):plant(r.choice(talus),u,v,r.uniform(.49,1.42),r.random()*tau,r.uniform(-.33,.35),r.uniform(-.31,.34))
    for tag,stock,count,rad,lo,hi in [
          ('tree',pines[1:],[4,5,5][S],1.6,.7,1.23),('shrub',shrubs,32,.99,.7,1.61),
          ('chip',chips,[320,750,540][S],1.1,.33,1.43),('grass',grass,[1980,500,740][S],1.3,.57,1.48),
          ('flower',flowers,[94,28,44][S],.66,.48,1.11)]:
        for i in range(count):
            x,y=r.choice(centers)
            if r.random()<.29:x,y=r.uniform(-4,4),r.uniform(-3.4,6)
            x+=r.gauss(0,rad);y+=r.gauss(0,rad)
            if tag=='tree':y+=3.84
            if allow(tag,x,y,Z(x,y)):
                plant(r.choice(stock),x,y,r.uniform(lo,hi),r.random()*tau)
if method=='a':free_layout()

# Controlled comparison. B uses the published Blender scattering graph end-to-end.
# C keeps that graph for the substrate, with hand-placed anchors and ecological clusters.
def skill_layout():
    import importlib
    sys.path.insert(0,str(sk/'blender-environment-kits'/'scripts'))
    scatter=importlib.import_module('scatter')
    def layer(tag,forms,d,dmin,lo,hi,angle,align,seed):
        ch=bpy.data.collections.new('Source_'+tag)
        sc.collection.children.link(ch)
        for i,m in enumerate(forms):obj(tag+str(i),m,ch)
        wt=np.array([allow(tag,x,y,z) for x,y,z in zip(X.ravel(),Y.ravel(),Zs.ravel())],dtype='f')
        attr=land.data.attributes.new('zone_'+tag,'FLOAT','POINT')
        attr.data.foreach_set('value',wt)
        land.data.update()
        bpy.context.view_layer.update()
        q=scatter.run(target=land.name,collection=ch.name,density=d,min_distance=dmin,
                align=align,mask='zone_'+tag,scale=(lo,hi),max_slope=angle,seed=seed+S*83,
                realize=False,name='Population_'+tag)
        log(tag,q.get('instances'))
    if method=='b':
        layer('tree',pines[1:],.24,2.45,.64,1.17,28,0,38)
        layer('shrub',shrubs,.63,1.08,.36,1.06,35,0,48)
        layer('slab',slabs,[.12,.25,.18][S],1.7,.47,1.11 if S==0 else 1.45,39,.75,19)
        layer('stone',talus,[.87,2.58,1.86][S],.406,.45,1.4,52,.78,27)
        layer('chip',chips,[7.5,25,14][S],.081,.31,1.45,58,.81,35)
        layer('grass',grass,[28,8,21][S],.113,.5,1.51,34,.21,124)
        layer('flower',flowers,[1.67,.67,.93][S],.38,.63,1.15,32,.15,420)
    else:
        layer('chip',chips,[4.7,18,12][S],.091,.31,1.29,58,.81,35)
        layer('grass',grass,[14,4,14][S],.141,.38,1.27,34,.19,124)
        # Windswept groupings, broken seams in the cliff and alluvium near the waterline.
        r=Random(603+S)
        coords=[
          [(-1.83,.03,.81),(-1.2,2.4,.9),(.92,-.4,.63),(2.14,.9,1.3),(3,3.8,1.1),(-2.65,-1.6,.61)],
          [(-2.58,-.45,1.45),(-1.29,.15,.62),(-.31,1.9,1.1),(.73,.69,.83),(1.89,.85,1.38),(2.69,-1,.8),(.44,-1.77,.51)],
          [(-2.08,.08,1.36),(-1.44,2.25,.8),(1.58,.05,1.01),(.71,3.8,.84),(-.38,3.,.37),(1.5,-1.9,.66),(-.93,-1.41,.34)]][S]
        if S==0:
            for x,y,h in [(-1.29,1.46,1.27),(-2.17,1.83,.89),(.91,3,1.17),(1.83,3.76,.62)]:
                plant(pines[1],x,y,h,r.uniform(0,tau),.013,-.046)
        for i,(x,y,radius) in enumerate(coords):
            if S==0:radius*=.74
            plant(slabs[i%6],x,y,(radius,radius*.91,radius*1.21),r.uniform(-1,1),.21,-.17)
            for _ in range([5,13,10][S]):
                theta=r.uniform(0,tau)
                rr=radius*r.uniform(.56,1.49)
                u=x+rr*cos(theta);v=y+rr*sin(theta)*.85
                plant(r.choice(talus),u,v,r.uniform(.32,1.41),r.uniform(-.84,.82),.15,-.17)
                for _ in range(8):
                    a=u+r.gauss(0,.23);b=v+r.gauss(0,.22)
                    plant(r.choice(chips),a,b,r.uniform(.33,1.36),r.random()*tau,.25)
            plant(shrubs[0],x+.36,y+.47,r.uniform(.36,.85),r.random()*tau)
        for i in range([62,34,45][S]):
            x=r.uniform(-3.2,3.2);y=r.uniform(-2.93,3)
            if S==2:x=creek(y)+r.choice([-1,1])*r.uniform(1.78,2.64)
            for j in range(r.randrange(6,26)):
                u=x+r.gauss(0,.23);v=y+r.gauss(0,.25)
                if allow('grass',u,v,Z(u,v)):
                    plant(r.choice(flowers if i%4==1 and j%3==0 else grass),u,v,r.uniform(.41,1.51),r.random()*tau)
if method!='a':skill_layout()

log('geometry',len(sc.objects),S,method, 'images', [im.name for im in bpy.data.images])
if len(args)>5 and args[5]=='save':
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix('.blend')),compress=True)
bpy.ops.render.render(write_still=True)
log('done',str(out))
