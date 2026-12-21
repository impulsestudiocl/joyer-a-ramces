# Relojería Elegant · generador de relojes 3D con bpy (Blender 5.3).
# Uso: python3 relojes.py <carpeta_salida> [id ...]
# Cada reloj trae sus agujas como nodos aparte (AgujaHora, AgujaMinuto, Segundero) en pose 10:09:35,
# para que la página las mueva con la hora real.
import bpy, bmesh, math, sys, os
from mathutils import Vector
MM = 0.001
TAU = 2 * math.pi

# ---------------------------------------------------------------- materiales
def mat(name, color, metal, rough, role=None, alpha=1.0, coat=0.0, ior=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if coat: b.inputs['Coat Weight'].default_value = coat
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha; m.surface_render_method = 'BLENDED'
    if role: m['role'] = role
    if ior: m['ior'] = ior
    return m

def palette():
    return {
        'oro':      mat('Oro pulido', (1.0, 0.77, 0.43), 1, .14, 'metal'),
        'oro_sat':  mat('Oro satinado', (.95, .72, .40), 1, .32, 'metal'),
        'rosa':     mat('Oro rosa', (.98, .66, .52), 1, .16, 'metal'),
        'rosa_sat': mat('Oro rosa satinado', (.93, .62, .50), 1, .34, 'metal'),
        'acero':    mat('Acero pulido', (.80, .80, .82), 1, .12, 'metal'),
        'acero_sat':mat('Acero satinado', (.74, .74, .76), 1, .34, 'metal'),
        'fondo':    mat('Fondo acero', (.62, .62, .64), 1, .28, 'metal'),
        'tinta':    mat('Tinta', (.04, .04, .05), 0, .5),
        'blanco':   mat('Fecha', (.98, .98, .97), 0, .4),
        'cristal':  mat('Cristal zafiro', (.9, .95, 1.0), 0, .02, alpha=.12),
        'gema':     mat('Cristal tallado', (.97, .98, 1.0), 0, .02, 'gem', ior=2.1),
        'lume':     mat('Luminiscente', (.86, .93, .82), 0, .45),
    }

# ---------------------------------------------------------------- primitivas
def link(o, m, smooth=True):
    bpy.context.collection.objects.link(o); o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o

def lathe(name, prof, m, segs=128):
    bm = bmesh.new()
    vs = [bm.verts.new((r * MM, 0, z * MM)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=TAU, steps=segs, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me), m)

def box(name, size, loc, m, bevel=0.0, rotz=0.0, segs=2, smooth=False):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2])) * MM
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m, smooth=smooth)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel * MM; md.segments = segs; md.limit_method = 'ANGLE'
    o.rotation_euler.z = rotz; o.location = Vector(loc) * MM
    return o

def cyl(name, r, h, loc, m, segs=48, rot=(0, 0, 0), r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r * MM, radius2=(r if r2 is None else r2) * MM, depth=h * MM)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m)
    o.location = Vector(loc) * MM; o.rotation_euler = rot
    return o

def text(name, body, loc, size, m, rotz=0.0, extrude=.2):
    bpy.ops.object.text_add(location=Vector(loc) * MM)
    t = bpy.context.object; t.data.body = body; t.data.size = size * MM
    t.data.align_x = 'CENTER'; t.data.align_y = 'CENTER'; t.data.extrude = extrude * MM
    t.data.materials.append(m); t.name = name; t.rotation_euler.z = rotz
    bpy.ops.object.convert(target='MESH')
    return bpy.context.object

def rounded_rect_prism(name, w, h, r, z0, z1, m, segs=8):
    """Prisma de planta rectangular con esquinas redondeadas (para caja/esfera cuadradas)"""
    pts = []
    for cx, cy, a0 in ((w/2 - r, h/2 - r, 0), (-w/2 + r, h/2 - r, 90), (-w/2 + r, -h/2 + r, 180), (w/2 - r, -h/2 + r, 270)):
        for k in range(segs + 1):
            a = math.radians(a0 + 90 * k / segs); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    bm = bmesh.new()
    bot = [bm.verts.new((x * MM, y * MM, z0 * MM)) for x, y in pts]
    f = bm.faces.new(bot)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.z = z1 * MM
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me), m, smooth=False)

def hand(name, L, W, tail, z, ang, m, th=0.22, shape='dauphine'):
    bm = bmesh.new()
    if shape == 'baton':
        pts = [(W*.5, L), (W*.5, -tail), (-W*.5, -tail), (-W*.5, L)]
    else:
        pts = [(0, L), (W/2, L*.18), (W*.35, 0), (W*.25, -tail), (-W*.25, -tail), (-W*.35, 0), (-W/2, L*.18)]
    vs = [bm.verts.new((x * MM, y * MM, 0)) for x, y in pts]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.z += th * MM
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), m, smooth=False)
    md = o.modifiers.new('bev', 'BEVEL'); md.width = .05 * MM; md.segments = 1
    o.location = (0, 0, z * MM); o.rotation_euler.z = -ang
    return o

# ---------------------------------------------------------------- piezas
POSE = (10, 9, 35)
def hands(P, z, Lh, Lm, Ls, m, m_sec=None, lume=None, shape='dauphine', w=1.0):
    H, M_, S = POSE
    hand('AgujaHora', Lh, 1.7 * w, 1.6, z, (H + M_/60 + S/3600)/12*TAU, m, shape=shape)
    hand('AgujaMinuto', Lm, 1.5 * w, 2.0, z + .3, (M_ + S/60)/60*TAU, m, shape=shape)
    hand('Segundero', Ls, .32, 4.0, z + .57, S/60*TAU, m_sec or m, th=.12, shape='baton')
    cyl('EjeCentral', .75, .5, (0, 0, z + .7), m_sec or m, segs=32)
    if lume:  # relleno luminiscente en agujas de buceo
        hand('lumeH', Lh*.62, .7*w, -Lh*.2, z + .02, (H + M_/60 + S/3600)/12*TAU, lume, th=.24, shape='baton').name = 'AgujaHora_lume'

def minute_track(P, r, z, m, n=60, skip5=True, ln=.9, wd=.18):
    for i in range(n):
        if skip5 and i % 5 == 0: continue
        a = i / n * TAU
        box(f'min{i}', (wd, ln, .02), (r * math.sin(a), r * math.cos(a), z), m, rotz=-a)

def crown(m, x=20.2, z=2.9, r=2.6, L=3.0):
    c = lathe('Corona', [(0, 0), (r - .2, 0), (r, .3), (r, L - .4), (r - .3, L), (0, L)], m, segs=36)
    c.rotation_euler = (0, math.pi / 2, 0); c.location = (x * MM, 0, z * MM)
    for i in range(24):
        a = i / 24 * TAU
        b = box(f'estria{i}', (L - .4, .25, .25), (x + L/2, r * math.cos(a), z + r * math.sin(a)), m); b.rotation_euler.x = a
    cyl('Tija', 1.0, 1.4, (x - .5, 0, z), m, segs=20, rot=(0, math.pi / 2, 0))

def date_window(P, x, z, mframe, wide=False, num='21'):
    w = 5.2 if wide else 3.4
    box('marcoFecha', (w, 2.7, .35), (x, 0, z), mframe, bevel=.1)
    box('discoFecha', (w - .5, 2.2, .38), (x, 0, z + .03), P['blanco'])
    text('NumFecha', ('SAB ' + num) if wide else num, (x, -.05, z + .2), 1.7 if wide else 2.0, P['tinta'], extrude=.01)

# lazo del brazalete/correa: óvalo en el plano YZ que nace en las asas
def loop(R_Y, R_Z, CZ, y_lug):
    t0 = math.asin(y_lug / R_Y)
    P = lambda t: Vector((0, R_Y * math.sin(t), CZ + R_Z * math.cos(t)))
    return t0, P

def bracelet(P, mats, lug_y=24.2, w0=20, w1=17, N=30, R=(25.5, 25.0, -7.0), center_ratio=.36):
    t0, LP = loop(R[0], R[1], R[2], lug_y)
    mc, ms = mats
    dt = (TAU - 2 * t0) / N
    for i in range(N):
        tt = t0 + dt * (i + .5); p = LP(tt)
        tan = Vector((0, R[0] * math.cos(tt), -R[1] * math.sin(tt))).normalized()
        ang = math.atan2(tan.z, tan.y)
        w = w1 + (w0 - w1) * abs(math.cos(tt / 2))
        L = (LP(tt + dt/2) - LP(tt - dt/2)).length * .96
        side = (1 - center_ratio) / 2
        parts = [(box(f'eC{i}', (w * center_ratio, L, 2.6), (0, 0, 0), mc, bevel=.55, segs=3), 0)]
        for sg in (-1, 1):
            parts.append((box(f'eS{i}{sg}', (w * side * .98, L * .97, 2.3), (0, 0, 0), ms, bevel=.45, segs=2), sg * (w * center_ratio / 2 + w * side / 2)))
        for o, dx in parts:
            o.location = Vector((dx * MM, p.y * MM, p.z * MM)); o.rotation_euler = (ang, 0, 0)

def strap(P, m, buckle_m, lug_y=24.2, w0=20, w1=18, th=2.2, R=(25.5, 25.0, -7.0), N=96, keeper=True, ridges=None):
    """Correa continua (cuero o silicona) a lo largo del lazo + hebilla abajo"""
    t0, LP = loop(R[0], R[1], R[2], lug_y)
    bm = bmesh.new(); rings = []
    for i in range(N + 1):
        tt = t0 + (TAU - 2 * t0) * i / N; p = LP(tt)
        tan = Vector((0, R[0] * math.cos(tt), -R[1] * math.sin(tt))).normalized()
        nrm = Vector((0, -tan.z, tan.y))   # normal hacia afuera del lazo
        if nrm.dot(p - Vector((0, 0, R[2]))) < 0: nrm = -nrm
        w = w1 + (w0 - w1) * abs(math.cos(tt / 2))
        prof = [(-w/2, -th/2), (w/2, -th/2), (w/2 + .0, th/2), (-w/2, th/2)]
        ring = []
        for k, (x, n) in enumerate([(-w/2 + .6, -th/2), (w/2 - .6, -th/2), (w/2, -th/2 + .6), (w/2, th/2 - .6), (w/2 - .6, th/2), (-w/2 + .6, th/2), (-w/2, th/2 - .6), (-w/2, -th/2 + .6)]):
            co = Vector((x, 0, 0)) + Vector((0, p.y, p.z)) + nrm * n
            ring.append(bm.verts.new(co * MM))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(8):
            bm.faces.new((a[k], a[(k + 1) % 8], b[(k + 1) % 8], b[k]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Correa'); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new('Correa', me), m)
    # hebilla en la parte baja del lazo
    pb = LP(math.pi)
    fr = box('Hebilla', (w1 + 2.4, 7, 1.1), (0, pb.y - 6, pb.z - th/2 - .5), buckle_m, bevel=.5, segs=3)
    cyl('Pua', .4, 6, (0, pb.y - 6, pb.z - th/2 - 1.1), buckle_m, segs=12, rot=(math.pi/2, 0, 0))
    if keeper:
        box('Pasador', (w1 + 1.6, 3.2, 1.0), (0, pb.y + 5, pb.z - th/2 - .5), m, bevel=.4)
    if ridges:  # relieves de la correa de silicona
        for i in range(ridges):
            tt = t0 + (TAU - 2 * t0) * (i + .5) / ridges
            if abs(tt - math.pi) < .5: continue
            p = LP(tt); tan = Vector((0, R[0] * math.cos(tt), -R[1] * math.sin(tt))).normalized()
            nrm = Vector((0, -tan.z, tan.y))
            if nrm.dot(p - Vector((0, 0, R[2]))) < 0: nrm = -nrm
            q = p + nrm * (th/2 + .05)
            r = box(f'relieve{i}', (w1 * .7, .8, .35), (0, q.y, q.z), m, bevel=.15)
            r.rotation_euler.x = math.atan2(tan.z, tan.y)

def lugs(m, xs=9.6, y=20.6, size=(3.2, 8.5, 4.4), z=2.1):
    for sx in (-1, 1):
        for sy in (-1, 1):
            l = box(f'asa{sx}{sy}', size, (sx * xs, sy * y, z), m, bevel=.9, segs=3)
            l.rotation_euler.x = -sy * math.radians(8)

# ---------------------------------------------------------------- relojes
def festina_clasico(P):
    lathe('Caja', [(0,-1.6),(15.5,-1.6),(17.2,-1.4),(18.6,-.6),(19.6,.6),(20,2.2),(20,4.6),(19.7,5.6),(19,6.4),(18.2,7.2),(17.4,7.5),(16.9,7.45),(16.8,6.9)], P['oro'])
    lathe('Fondo', [(0,-2.1),(9,-2.05),(14.5,-1.85),(15.6,-1.6)], P['fondo'])
    lathe('Esfera', [(0,5.6),(16.8,5.6),(16.8,6.9)], mat('Esfera blanca', (.80,.79,.76), 0, .38, coat=.4))
    minute_track(P, 15.8, 5.62, P['tinta'])
    for i in range(12):
        a = i/12*TAU; r = 13.2
        if i == 3: continue
        if i in (0, 6): text(f'num{i}', '12' if i == 0 else '6', (r*.93*math.sin(a), r*.93*math.cos(a), 5.62), 4.6, P['oro'], extrude=.22)
        else: box(f'idx{i}', (1.0, 3.2, .55), (r*math.sin(a), r*math.cos(a), 5.85), P['oro'], bevel=.12, rotz=-a)
    date_window(P, 13.2, 5.75, P['oro'])
    hands(P, 6.55, 9.0, 14.2, 15.2, P['oro'])
    lathe('Cristal', [(0,7.75),(10,7.68),(16.95,7.42),(16.95,7.0)], P['cristal'], segs=96)
    crown(P['oro']); lugs(P['oro'])
    bracelet(P, (P['oro'], P['oro_sat']))

def festina_burdeo(P):
    # caja de acero con bisel giratorio de oro rosa (estilo buceo), esfera burdeo con cristales
    lathe('Caja', [(0,-1.8),(16.5,-1.8),(18.4,-1.5),(19.8,-.6),(20.8,.8),(21.2,2.6),(21.2,4.2),(20.6,4.9)], P['acero'])
    lathe('Fondo', [(0,-2.4),(10,-2.35),(15.5,-2.1),(16.5,-1.8)], P['fondo'])
    bez = lathe('Bisel', [(20.9,4.9),(21.3,5.3),(21.3,6.4),(20.8,7.4),(19.6,7.9),(17.8,8.0),(17.0,7.6),(16.9,7.0)], P['rosa'], segs=120)
    for i in range(120):  # dentado del bisel
        a = i/120*TAU
        box(f'dent{i}', (.5, .9, 1.0), (21.35*math.sin(a), 21.35*math.cos(a), 5.85), P['rosa_sat'], rotz=-a)
    for i in range(12):   # graduación grabada
        a = i/12*TAU
        if i == 0: continue
        box(f'grad{i}', (.45, 1.6, .05), (18.9*math.sin(a), 18.9*math.cos(a), 7.96), P['tinta'], rotz=-a)
    cyl('PerlaLume', .9, .5, (0, 18.9, 8.0), P['lume'], segs=24)
    dial_m = mat('Esfera burdeo', (.16, .008, .022), .35, .3, coat=.6)
    lathe('Esfera', [(0,5.6),(16.9,5.6),(16.9,7.0)], dial_m)
    lathe('Rehaut', [(16.9,6.0),(15.6,6.9),(16.9,7.0)], P['acero_sat'])
    for i in range(12):
        a = i/12*TAU; r = 13.0
        if i == 3: continue
        cyl(f'engaste{i}', 1.0, .5, (r*math.sin(a), r*math.cos(a), 5.85), P['rosa'], segs=20)
        cyl(f'cristal{i}', .78, .7, (r*math.sin(a), r*math.cos(a), 6.2), P['gema'], segs=12, r2=.2)
    date_window(P, 12.6, 5.75, P['rosa'])
    text('Quartz', 'QUARTZ', (0, -6.5, 5.62), 1.3, mat('Impreso rosa', (.95,.75,.65), 0, .5), extrude=.01)
    text('Bar', '10 BAR', (0, -8.4, 5.62), 1.1, mat('Impreso rosa', (.95,.75,.65), 0, .5), extrude=.01)
    hands(P, 6.55, 8.6, 13.6, 15.0, P['rosa'], lume=P['lume'], shape='baton', w=1.15)
    lathe('Cristal', [(0,7.85),(10,7.8),(17,7.6),(17,7.0)], P['cristal'], segs=96)
    crown(P['rosa'], x=21.0, r=2.9)
    box('Protector', (2.6, 9, 4.2), (21.2, 0, 2.4), P['acero'], bevel=1.0, segs=3)
    lugs(P['acero'], xs=10.2, y=21.4, size=(3.6, 8.8, 4.6))
    bracelet(P, (P['rosa'], P['acero_sat']), lug_y=25.0, w0=21.5, w1=18, center_ratio=.34)

def seiko_azul(P):
    lathe('Caja', [(0,-1.6),(15.5,-1.6),(17.6,-1.2),(19.0,-.3),(19.8,1.2),(20.0,3.6),(19.7,5.0),(18.9,5.9),(18.2,6.6),(17.1,6.8),(16.9,6.4)], P['acero'])
    lathe('Fondo', [(0,-2.2),(9,-2.15),(14.5,-1.9),(15.6,-1.6)], P['fondo'])
    lathe('Bisel', [(18.0,6.5),(18.4,6.9),(17.8,7.5),(17.0,7.55),(16.85,7.0)], P['acero'], segs=120)
    for i in range(60):
        a = i/60*TAU
        box(f'estriaB{i}', (.35, .9, .35), (18.15*math.sin(a), 18.15*math.cos(a), 7.25), P['acero_sat'], rotz=-a)
    dial_m = mat('Esfera azul', (.03, .08, .26), .45, .3, coat=.6)
    lathe('Esfera', [(0,5.4),(16.8,5.4),(16.8,6.8)], dial_m)
    minute_track(P, 15.8, 5.42, mat('Impreso blanco', (.92,.92,.94), 0, .5))
    for i in range(12):
        a = i/12*TAU; r = 13.0
        if i == 3: continue
        if i == 0:
            for dx in (-.8, .8): box(f'idx0{dx}', (1.0, 3.6, .6), (dx, r, 5.7), P['acero'], bevel=.15)
        else:
            box(f'idx{i}', (1.3, 3.2, .6), (r*math.sin(a), r*math.cos(a), 5.7), P['acero'], bevel=.15, rotz=-a)
        box(f'lumeIdx{i}', (.6, 2.2, .08), (r*math.sin(a), r*math.cos(a), 6.03), P['lume'], rotz=-a)
    date_window(P, 11.6, 5.6, P['acero'], wide=True)
    hands(P, 6.4, 8.8, 13.8, 15.0, P['acero'], m_sec=mat('Rojo', (.75,.08,.06), .3, .35), lume=P['lume'], w=1.1)
    lathe('Cristal', [(0,7.55),(10,7.5),(17,7.3),(17,6.9)], P['cristal'], segs=96)
    crown(P['acero'], x=20.1, r=2.4)
    lugs(P['acero'])
    bracelet(P, (P['acero_sat'], P['acero']), center_ratio=.3)

def casio_mujer(P):
    # pequeño y delgado (32 mm), caja tono oro rosa, esfera champán, correa de cuero café
    lathe('Caja', [(0,-1.2),(12.5,-1.2),(14.4,-.8),(15.6,.2),(16.0,1.6),(15.9,3.2),(15.4,4.2),(14.4,4.8),(13.6,4.9),(13.4,4.5)], P['rosa'])
    lathe('Fondo', [(0,-1.6),(8,-1.55),(12,-1.4),(12.5,-1.2)], P['fondo'])
    dial_m = mat('Esfera champán', (.86, .80, .70), .35, .3, coat=.5)
    lathe('Esfera', [(0,3.6),(13.4,3.6),(13.4,4.5)], dial_m)
    for i in range(12):
        a = i/12*TAU; r = 11.4
        box(f'idx{i}', (.45, 2.0 if i % 3 == 0 else 1.2, .3), (r*math.sin(a), r*math.cos(a), 3.75), P['rosa'], bevel=.08, rotz=-a)
    hands(P, 4.1, 6.4, 10.0, 11.2, P['rosa'], shape='baton', w=.6)
    lathe('Cristal', [(0,5.2),(8,5.15),(13.55,4.95),(13.55,4.5)], P['cristal'], segs=96)
    crown(P['rosa'], x=16.1, z=1.9, r=1.6, L=2.2)
    lugs(P['rosa'], xs=7.6, y=16.4, size=(2.4, 7.0, 3.2), z=1.2)
    cuero = mat('Cuero café', (.055, .024, .011), 0, .5)
    strap(P, cuero, P['rosa'], lug_y=19.0, w0=16, w1=14, th=2.0, R=(20.0, 20.0, -5.6))

def curren_cuadrado(P):
    # caja cuadrada dorada con bisel facetado, esfera crema con cristales, correa de silicona blanca
    W = 34.0
    c = rounded_rect_prism('Caja', W, W, 7.0, -1.6, 5.4, P['oro'])
    md = c.modifiers.new('bev', 'BEVEL'); md.width = 1.6 * MM; md.segments = 4; md.limit_method = 'ANGLE'
    b = rounded_rect_prism('Bisel', W - 2.4, W - 2.4, 6.0, 5.4, 7.2, P['oro_sat'])
    md = b.modifiers.new('bev', 'BEVEL'); md.width = 1.2 * MM; md.segments = 1; md.limit_method = 'ANGLE'
    rounded_rect_prism('Fondo', W - 6, W - 6, 5.0, -2.1, -1.6, P['fondo'])
    dial_m = mat('Esfera crema', (.88, .85, .78), .2, .34, coat=.5)
    rounded_rect_prism('Esfera', W - 8.6, W - 8.6, 4.6, 6.6, 7.3, dial_m)
    for i in range(12):
        a = i/12*TAU; r = 10.4
        if i in (1, 4, 8, 11):
            cyl(f'engaste{i}', .8, .35, (r*math.sin(a), r*math.cos(a), 7.45), P['oro'], segs=16)
            cyl(f'cristal{i}', .62, .5, (r*math.sin(a), r*math.cos(a), 7.7), P['gema'], segs=10, r2=.15)
        else:
            box(f'idx{i}', (.9, 3.0, .5), (r*math.sin(a), r*math.cos(a), 7.55), P['oro'], bevel=.12, rotz=-a)
    hands(P, 8.0, 7.6, 10.6, 11.6, P['oro'], shape='dauphine', w=.9)
    gl = rounded_rect_prism('Cristal', W - 8.4, W - 8.4, 4.7, 7.3, 7.7, P['cristal'])
    crown(P['oro'], x=17.4, z=3.0, r=2.2, L=2.6)
    sil = mat('Silicona blanca', (.93, .93, .92), 0, .55)
    strap(P, sil, P['oro'], lug_y=19.2, w0=22, w1=18, th=3.0, R=(21.5, 23.0, -8.0), ridges=26)

def festina_azul(P):
    # Festina de hombre: acero 40 mm, caja delgada, esfera azul rayos de sol, índices de bastón y fecha a las 4:30
    lathe('Caja', [(0,-1.4),(15.8,-1.4),(18.0,-1.0),(19.4,-.1),(20.0,1.4),(20.0,3.6),(19.6,4.6),(18.6,5.4),(17.4,5.75),(17.0,5.5)], P['acero'])
    lathe('Fondo', [(0,-1.9),(9,-1.85),(14.8,-1.65),(15.8,-1.4)], P['fondo'])
    dial_m = mat('Esfera azul rayos de sol', (.02, .06, .24), .55, .24, coat=.7)
    lathe('Esfera', [(0,4.3),(17.0,4.3),(17.0,5.5)], dial_m)
    blanco = mat('Impreso blanco', (.92,.92,.94), 0, .5)
    minute_track(P, 16.1, 4.32, blanco, ln=.7, wd=.14)
    for i in range(12):
        a = i/12*TAU; r = 13.6
        if i == 0:
            for dx in (-.75, .75): box(f'idx0{dx}', (.8, 4.0, .5), (dx, r, 4.55), P['acero'], bevel=.12)
        else:
            box(f'idx{i}', (.9, 3.4, .5), (r*math.sin(a), r*math.cos(a), 4.55), P['acero'], bevel=.12, rotz=-a)
    a = TAU * 4.5 / 12
    dw = box('marcoFecha', (3.0, 2.6, .3), (11.0*math.sin(a), 11.0*math.cos(a), 4.45), P['acero'], bevel=.1, rotz=-a + math.pi/2)
    box('discoFecha', (2.5, 2.1, .32), (11.0*math.sin(a), 11.0*math.cos(a), 4.48), P['blanco'], rotz=-a + math.pi/2)
    text('NumFecha', '21', (11.0*math.sin(a), 11.0*math.cos(a), 4.66), 1.6, P['tinta'], rotz=-a + math.pi/2, extrude=.01)
    text('Marca', 'FESTINA', (0, 7.4, 4.32), 1.6, blanco, extrude=.01)
    hands(P, 5.1, 9.4, 14.6, 15.6, P['acero'], shape='baton', w=.75)
    lathe('Cristal', [(0,6.3),(10,6.25),(17.2,6.0),(17.2,5.5)], P['cristal'], segs=96)
    crown(P['acero'], x=20.1, z=2.2, r=2.2, L=2.6)
    lugs(P['acero'], xs=9.4, y=20.4, size=(3.0, 8.2, 3.8), z=1.6)
    bracelet(P, (P['acero'], P['acero_sat']), w0=21, w1=18, N=34, center_ratio=.3)

def gshock_rojo(P):
    # G-Shock analógico-digital de resina roja, 53 mm, esfera negra con dos pantallas y cuatro pulsadores
    resina = mat('Resina roja', (.36, .012, .016), 0, .38)
    negro = mat('Esfera negra', (.025, .025, .028), .2, .4)
    gris = mat('Detalle acero', (.72, .72, .74), 1, .25, 'metal')
    lcd = mat('Pantalla LCD', (.30, .31, .29), 0, .3, coat=.5)
    c = rounded_rect_prism('Caja', 52, 50, 16, -3.0, 6.2, resina, segs=10)
    md = c.modifiers.new('bev', 'BEVEL'); md.width = 3.0 * MM; md.segments = 5; md.limit_method = 'ANGLE'
    lathe('Bisel', [(19.5,6.2),(23.2,6.2),(24.0,8.6),(23.4,10.4),(21.0,11.4),(18.8,11.3),(18.2,10.4)], resina, segs=96)
    lathe('Fondo', [(0,-3.6),(12,-3.55),(17,-3.2),(18,-3.0)], P['fondo'])
    lathe('Esfera', [(0,6.6),(18.2,6.6),(18.2,10.4)], negro)
    lathe('Anillo', [(18.2,8.8),(15.8,7.0),(15.8,6.8),(18.2,6.8)], mat('Anillo gris', (.18,.18,.19), .6, .35), segs=96)
    for i in range(12):
        a = i/12*TAU; r = 14.6
        if i in (3, 6, 9): continue
        box(f'idx{i}', (1.6, 3.2, 1.2), (r*math.sin(a), r*math.cos(a), 7.3), gris, bevel=.3, rotz=-a)
        box(f'lumeIdx{i}', (.8, 2.2, .1), (r*math.sin(a), r*math.cos(a), 7.95), P['lume'], rotz=-a)
    box('Pantalla1', (11, 4.6, .4), (0, -8.6, 6.75), lcd, bevel=.3)
    text('LCD1', 'SUN 6-30', (0, -8.6, 6.98), 2.6, P['tinta'], extrude=.01)
    box('Pantalla2', (7.2, 4.0, .4), (6.6, 6.6, 6.75), lcd, bevel=.3)
    text('LCD2', '10:09', (6.6, 6.6, 6.98), 2.2, P['tinta'], extrude=.01)
    blanco = mat('Impreso blanco', (.9,.9,.9), 0, .5)
    text('Marca', 'CASIO', (0, 4.4, 6.62), 1.5, blanco, extrude=.01)
    text('GS', 'G-SHOCK', (0, 21.0, 11.25), 2.6, mat('Grabado', (.85,.85,.85), 0, .5), extrude=.15).rotation_euler.x = -math.radians(24)
    hands(P, 9.0, 9.6, 14.8, 16.0, gris, m_sec=mat('Segundero rojo', (.8,.06,.05), .3, .35), lume=P['lume'], shape='baton', w=1.3)
    cyl('Cubo', 2.0, 1.2, (0, 0, 9.6), gris, segs=32)
    lathe('Cristal', [(0,11.2),(12,11.15),(18.6,10.9),(18.6,10.3)], P['cristal'], segs=96)
    for k, ang in enumerate((60, 120, 240, 300)):   # pulsadores con guardas de resina
        a = math.radians(ang); x, y = 26.2*math.sin(a), 26.2*math.cos(a)
        cyl(f'puls{k}', 1.6, 4.0, (x, y, 2.0), gris, segs=20, rot=(0, math.pi/2, 0)).rotation_euler.z = -a + math.pi/2
        g = box(f'guarda{k}', (4.0, 9.0, 5.6), (24.6*math.sin(a), 24.6*math.cos(a), 1.6), resina, bevel=1.6, segs=3, rotz=-a)
        cyl(f'cabeza{k}', 2.3, 1.6, (27.4*math.sin(a), 27.4*math.cos(a), 2.0), gris, segs=24, rot=(0, math.pi/2, 0)).rotation_euler.z = -a + math.pi/2
    for k, (lbl, ang) in enumerate((('ADJUST', 300), ('RESET', 60), ('MODE', 240), ('START', 120))):
        a = math.radians(ang)
        t = text(f'rot{k}', lbl, (21.6*math.sin(a), 21.6*math.cos(a), 10.6), 1.4, mat('Grabado', (.85,.85,.85), 0, .5), rotz=-a + (math.pi if 90 < ang < 270 else 0), extrude=.12)
    for k, ang in enumerate((90, 270)):   # nervios del bisel
        a = math.radians(ang)
        box(f'nervio{k}', (2.4, 10.0, 2.2), (22.4*math.sin(a), 22.4*math.cos(a), 9.8), resina, bevel=.9, segs=3, rotz=-a + math.pi/2)
    text('Shock', 'SHOCK RESIST', (0, -21.2, 10.8), 1.3, mat('Grabado', (.85,.85,.85), 0, .5), extrude=.12).rotation_euler.x = math.radians(20)
    strap(P, resina, P['acero'], lug_y=21.5, w0=27, w1=23, th=4.0, R=(25.5, 26.0, -9.0), ridges=30)

def casio_a158(P):
    # Casio digital clásico de acero: caja rectangular delgada, pantalla con borde negro y brazalete de eslabones
    W, H = 33.0, 36.0
    c = rounded_rect_prism('Caja', W, H, 4.0, -1.0, 6.0, P['acero'], segs=8)
    md = c.modifiers.new('bev', 'BEVEL'); md.width = 1.6 * MM; md.segments = 4; md.limit_method = 'ANGLE'
    rounded_rect_prism('Fondo', W - 5, H - 6, 3.0, -1.5, -1.0, P['fondo'])
    rounded_rect_prism('Marco', W - 6.4, H - 9.6, 2.6, 5.6, 6.2, mat('Marco negro', (.02,.02,.025), 0, .35))
    lcd = mat('Pantalla LCD', (.50, .53, .46), 0, .28, coat=.5)
    rounded_rect_prism('LCD', 19.0, 10.6, 1.0, 5.8, 6.28, lcd)
    tinta = mat('Segmentos', (.05, .06, .05), 0, .5)
    text('Hora', '10:58', (1.2, -1.2, 6.30), 6.4, tinta, extrude=.01)
    text('Seg', '50', (8.0, -2.2, 6.30), 3.0, tinta, extrude=.01)
    text('Dia', 'SU  30', (2.0, 3.6, 6.30), 2.2, tinta, extrude=.01)
    blanco = mat('Impreso blanco', (.9,.9,.9), 0, .5)
    azul = mat('Impreso azul', (.25,.4,.85), 0, .5)
    text('Marca', 'CASIO', (-7.4, 9.0, 6.22), 2.0, blanco, extrude=.01)
    text('Alarm', 'ALARM CHRONO', (4.2, 9.0, 6.22), 1.2, azul, extrude=.01)
    text('WR', 'WR', (9.6, 7.4, 6.22), 1.4, mat('Impreso rojo', (.85,.1,.08), 0, .5), extrude=.01)
    text('Resist', 'WATER RESIST', (0, -9.0, 6.22), 1.3, blanco, extrude=.01)
    text('Light', 'LIGHT', (-9.4, 6.2, 6.22), .9, blanco, extrude=.01)
    rounded_rect_prism('Cristal', W - 6.6, H - 9.8, 2.5, 6.2, 6.45, P['cristal'])
    for k, (x, y) in enumerate(((-17.0, 6.5), (-17.0, -6.5), (17.0, 6.5), (17.0, -6.5))):
        cyl(f'boton{k}', 1.0, 2.2, (x, y, 2.6), P['acero'], segs=16, rot=(0, math.pi/2, 0))
    bracelet(P, (P['acero_sat'], P['acero']), lug_y=17.6, w0=18, w1=18, N=46, R=(22.5, 23.0, -6.0), center_ratio=.5)

RELOJES = {
    'festina-clasico': festina_clasico,
    'festina-burdeo': festina_burdeo,
    'seiko-azul': seiko_azul,
    'casio-mujer': casio_mujer,
    'curren-cuadrado': curren_cuadrado,
    'festina-azul': festina_azul,
    'gshock-rojo': gshock_rojo,
    'casio-a158': casio_a158,
}

def build(rid, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    P = palette(); RELOJES[rid](P)
    for o in list(sc.objects):
        if o.type == 'MESH' and o.modifiers:
            bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
            for n in [m.name for m in o.modifiers]: bpy.ops.object.modifier_apply(modifier=n)
    # la luminiscencia de la aguja de horas va unida a la aguja (para que gire con ella)
    KEEP = {'AgujaHora', 'AgujaMinuto', 'Segundero'}
    if 'AgujaHora_lume' in sc.objects:
        bpy.ops.object.select_all(action='DESELECT')
        sc.objects['AgujaHora_lume'].select_set(True); sc.objects['AgujaHora'].select_set(True)
        bpy.context.view_layer.objects.active = sc.objects['AgujaHora']; bpy.ops.object.join()
    groups = {}
    for o in sc.objects:
        if o.type == 'MESH' and o.name not in KEEP: groups.setdefault(o.data.materials[0].name, []).append(o)
    for name, objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        objs[0].name = 'p_' + name
    for o in sc.objects:
        if o.type == 'MESH':
            bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True)
            try: bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
            except Exception: pass
    os.makedirs(out, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=f'{out}/{rid}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{out}/{rid}.glb', export_format='GLB', export_extras=True, export_apply=True, export_yup=True)
    print('OK', rid, sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'), 'caras')

if __name__ == '__main__':
    out = sys.argv[1]; ids = sys.argv[2:] or list(RELOJES)
    for rid in ids: build(rid, out)
