# Reloj de vestir dorado (esfera blanca, brazalete de eslabones) — modelado procedural con bpy
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix
MM = 0.001
OUT = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/reloj'

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.unit_settings.system = 'METRIC'

def mat(name, color, metal, rough, role=None, alpha=1.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if coat: b.inputs['Coat Weight'].default_value = coat
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED'
    if role: m['role'] = role
    return m

GOLD   = mat('Oro pulido',  (1.0, 0.77, 0.43), 1.0, 0.14, 'metal')
GOLDB  = mat('Oro satinado',(0.95, 0.72, 0.40), 1.0, 0.32, 'metal')
DIAL   = mat('Esfera nácar',(0.80, 0.79, 0.76), 0.0, 0.38, coat=0.4)
INK    = mat('Tinta',       (0.05, 0.05, 0.06), 0.0, 0.5)
GLASS  = mat('Cristal zafiro',(0.9, 0.95, 1.0), 0.0, 0.02, alpha=0.12)
STEEL  = mat('Acero',       (0.62, 0.62, 0.64), 1.0, 0.25, 'metal')

def link(obj, m, smooth=True):
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(m)
    if smooth:
        for p in obj.data.polygons: p.use_smooth = True
    return obj

def lathe(name, prof, m, segs=128):
    """prof: lista (r, z) en mm, revolucionada alrededor de Z"""
    bm = bmesh.new()
    verts = [bm.verts.new((r*MM, 0, z*MM)) for r, z in prof]
    edges = [bm.edges.new((verts[i], verts[i+1])) for i in range(len(verts)-1)]
    bmesh.ops.spin(bm, geom=verts+edges, cent=(0,0,0), axis=(0,0,1), angle=2*math.pi, steps=segs, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, m)
    o.data.shade_auto_smooth if False else None
    return o

def box(name, size, loc, m, bevel=0.0, rotz=0.0, segs=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x*size[0], v.co.y*size[1], v.co.z*size[2]))*MM
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, m, smooth=False)
    if bevel:
        mod = o.modifiers.new('bev', 'BEVEL'); mod.width = bevel*MM; mod.segments = segs; mod.limit_method = 'ANGLE'
        mod.harden_normals = False
    o.rotation_euler.z = rotz; o.location = Vector(loc)*MM
    return o

def cyl(name, r, h, loc, m, segs=48, rot=(0,0,0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r*MM, radius2=r*MM, depth=h*MM)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, m)
    o.location = Vector(loc)*MM; o.rotation_euler = rot
    return o

# ---------- Caja (perfil revolucionado): Ø40 mm, alto ~9.5 mm ----------
case_prof = [(0,-1.6),(15.5,-1.6),(17.2,-1.4),(18.6,-0.6),(19.6,0.6),(20.0,2.2),(20.0,4.6),(19.7,5.6),
             (19.0,6.4),(18.2,7.2),(17.4,7.5),(16.9,7.45),(16.8,6.9)]
case = lathe('Caja', case_prof, GOLD)
back = lathe('Fondo', [(0,-2.1),(9,-2.05),(14.5,-1.85),(15.6,-1.6)], STEEL)
# ---------- Esfera ----------
dial = lathe('Esfera', [(0,5.6),(16.8,5.6),(16.8,6.9)], DIAL, segs=128)
# anillo de minutos (60 marcas impresas)
for i in range(60):
    a = i/60*2*math.pi
    if i % 5 == 0: continue
    r = 15.8
    box(f'min{i}', (0.18, 0.9, 0.02), (r*math.sin(a), r*math.cos(a), 5.62), INK, rotz=-a)
# índices aplicados en oro (12 doble)
for i in range(12):
    a = i/12*2*math.pi
    if i == 3: continue  # ventana de fecha
    r = 13.2
    if i in (0, 6):
        bpy.ops.object.text_add(location=(r*0.93*math.sin(a)*MM, r*0.93*math.cos(a)*MM, 5.62*MM))
        tx = bpy.context.object; tx.data.body = '12' if i == 0 else '6'; tx.data.size = 4.6*MM
        tx.data.align_x = 'CENTER'; tx.data.align_y = 'CENTER'; tx.data.extrude = 0.22*MM
        tx.data.bevel_depth = 0.04*MM; tx.data.materials.append(GOLD); tx.name = f'num{i}'
        bpy.ops.object.convert(target='MESH')
    else:
        box(f'idx{i}', (1.0, 3.2, 0.55), (r*math.sin(a), r*math.cos(a), 5.85), GOLD, bevel=0.12, rotz=-a)
# ventana de fecha a las 3
box('marcoFecha', (3.4, 2.7, 0.35), (13.2, 0, 5.75), GOLD, bevel=0.1)
box('discoFecha', (2.9, 2.2, 0.38), (13.2, 0, 5.78), mat('Fecha', (0.98,0.98,0.97), 0, 0.4))
bpy.ops.object.text_add(location=(13.2*MM, -0.05*MM, 5.98*MM))
t = bpy.context.object; t.data.body = '21'; t.data.size = 2.0*MM; t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'
t.data.extrude = 0.01*MM; t.data.materials.append(INK); t.name = 'NumFecha'
bpy.ops.object.convert(target='MESH')

# ---------- Agujas (forma «dauphine») ----------
def hand(name, L, W, tail, z, ang, m, th=0.22):
    bm = bmesh.new()
    pts = [(0, L), (W/2, L*0.18), (W*0.35, 0), (W*0.25, -tail), (-W*0.25, -tail), (-W*0.35, 0), (-W/2, L*0.18)]
    vs = [bm.verts.new((x*MM, y*MM, 0)) for x, y in pts]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.z += th*MM
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o, m, smooth=False)
    mod = o.modifiers.new('bev', 'BEVEL'); mod.width = 0.05*MM; mod.segments = 1
    o.location = (0, 0, z*MM); o.rotation_euler.z = -ang
    return o
H, M_, S = 10, 9, 35   # 10:09:35 — hora clásica de vitrina
hand('AgujaHora',    9.0, 1.7, 1.6, 6.55, (H + M_/60)/12*2*math.pi, GOLD)
hand('AgujaMinuto', 14.2, 1.5, 2.0, 6.85, (M_ + S/60)/60*2*math.pi, GOLD)
hand('Segundero',   15.2, 0.32, 4.0, 7.12, S/60*2*math.pi, GOLD, th=0.12)
cyl('EjeCentral', 0.75, 0.5, (0, 0, 7.25), GOLD, segs=32)
# ---------- Cristal ----------
glass = lathe('Cristal', [(0,7.75),(10,7.68),(16.95,7.42),(16.95,7.0)], GLASS, segs=96)
# ---------- Corona a las 3 ----------
crown = lathe('Corona', [(0,0),(2.4,0),(2.6,0.3),(2.6,2.6),(2.3,3.0),(0,3.0)], GOLD, segs=36)
crown.rotation_euler = (0, math.pi/2, 0); crown.location = (20.2*MM, 0, 2.9*MM)
# estrías de la corona
for i in range(24):
    a = i/24*2*math.pi
    b = box(f'estria{i}', (2.6, 0.25, 0.25), (21.5, 2.62*math.cos(a), 2.9+2.62*math.sin(a)), GOLD)
    b.rotation_euler.x = a
cyl('Tija', 1.0, 1.4, (19.7, 0, 2.9), GOLD, segs=20, rot=(0, math.pi/2, 0))

# ---------- Asas (4) ----------
for sx in (-1, 1):
    for sy in (-1, 1):
        lug = box(f'asa{sx}{sy}', (3.2, 8.5, 4.4), (sx*9.6, sy*20.6, 2.1), GOLD, bevel=0.9, segs=3)
        lug.rotation_euler.x = -sy*math.radians(8)

# ---------- Brazalete cerrado (lazo) ----------
# El reloj descansa abierto «en vitrina»: el brazalete forma un óvalo bajo la caja (plano YZ).
R_Y, R_Z = 25.5, 25.0           # semiejes del lazo
CZ = -7.0                        # centro del lazo
def loop_point(t):
    return Vector((0, R_Y*math.sin(t), CZ + R_Z*math.cos(t)))
# parámetro de arranque: donde el lazo pasa por las asas (y≈±24)
t0 = math.asin(24.2/R_Y)
N = 30
ts = [t0 + (2*math.pi - 2*t0)*(i+0.5)/N for i in range(N)]
for i, tt in enumerate(ts):
    p = loop_point(tt)
    tan = Vector((0, R_Y*math.cos(tt), -R_Z*math.sin(tt))).normalized()
    ang = math.atan2(tan.z, tan.y)
    # ancho: 20 mm en las asas → 17 mm en el broche
    k = abs(math.cos(tt/2))
    w = 17 + 3*k
    dt = (2*math.pi - 2*t0)/N
    L = (loop_point(tt+dt/2) - loop_point(tt-dt/2)).length*0.96
    centre = box(f'eslabonC{i}', (w*0.36, L, 2.6), (0, 0, 0), GOLD, bevel=0.55, segs=3)
    sideL  = box(f'eslabonL{i}', (w*0.30, L*0.97, 2.3), (0, 0, 0), GOLDB, bevel=0.45, segs=2)
    sideR  = box(f'eslabonR{i}', (w*0.30, L*0.97, 2.3), (0, 0, 0), GOLDB, bevel=0.45, segs=2)
    for o, dx in ((centre, 0), (sideL, -w*0.335), (sideR, w*0.335)):
        o.location = Vector((dx*MM, p.y*MM, p.z*MM))
        o.rotation_euler = (ang, 0, 0)
# broche (bajo el lazo)
pb = loop_point(math.pi)


# aplicar modificadores y unir por material para un GLB liviano
bpy.ops.object.select_all(action='DESELECT')
for o in list(sc.objects):
    if o.type == 'MESH':
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        for mname in [m.name for m in o.modifiers]:
            bpy.ops.object.modifier_apply(modifier=mname)
        o.select_set(False)
groups = {}
KEEP = ('AgujaHora', 'AgujaMinuto', 'Segundero')   # agujas separadas: la web las mueve con la hora real
for o in sc.objects:
    if o.type == 'MESH' and o.name not in KEEP: groups.setdefault(o.data.materials[0].name, []).append(o)
for name, objs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name
# auto smooth por ángulo para los objetos de revolución
for o in sc.objects:
    if o.type == 'MESH':
        bpy.context.view_layer.objects.active = o
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        except Exception: pass

bpy.ops.wm.save_as_mainfile(filepath=OUT + '.blend')
bpy.ops.export_scene.gltf(filepath=OUT + '.glb', export_format='GLB', export_extras=True,
                          export_apply=True, export_yup=True)
print('TRIS', sum(len(o.data.loop_triangles) or 0 for o in sc.objects if o.type == 'MESH'))
