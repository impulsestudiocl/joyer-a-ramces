# Piedras del anillo-32: brillante redondo (tabla 57 %, corona 34,5°, pabellón 40,8°) por intersección de semiespacios,
# colocado en cada asiento de la corona (CENTS los imprime construye.py). Se ejecutó en la sesión viva de Blender (MCP),
# con el maestro abierto: requiere el objeto Anillo_Corona_Root y la colección Joya.
import bpy, bmesh, math
from mathutils import Vector, Matrix
RIN = 8.91267681314614; RREF = 9.9; HSEAT = 0.9; D = 1.5
CENTS = [[-11.7496, 0.848, "zc"], [-8.8122, 0.848, "zc"], [-5.8748, 0.848, "zc"], [-2.9374, 0.848, "am"], [0.0, 0.848, "am"], [2.9374, 0.848, "am"], [5.8748, 0.848, "zc"], [8.8122, 0.848, "zc"], [11.7496, 0.848, "zc"], [-7.3435, 3.3918, "zc"], [-4.4061, 3.3918, "zc"], [-1.4687, 3.3918, "am"], [1.4687, 3.3918, "am"], [4.4061, 3.3918, "zc"], [7.3435, 3.3918, "zc"], [0.0, 5.9357, "am"]]
def brilliant_bm():
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2.0)
    zgt, zgb = 0.01, -0.01; zt = zgt + (0.5 - 0.285)*math.tan(math.radians(34.5))
    planes = []
    for i in range(64):
        a = 2*math.pi*i/64; planes.append(((0.5*math.cos(a), 0.5*math.sin(a), 0), (math.cos(a), math.sin(a), 0)))
    planes.append(((0, 0, zt), (0, 0, 1)))
    def tilt(az, ang, z0, r0, up=True):
        ca, sa = math.cos(az), math.sin(az); s, c = math.sin(math.radians(ang)), math.cos(math.radians(ang))
        return ((r0*ca, r0*sa, z0), (s*ca, s*sa, c if up else -c))
    for i in range(8):
        th = math.radians(45*i)
        planes.append(tilt(th, 34.5, zgt, 0.5))
        planes.append(tilt(th, 40.8, zgb, 0.5, False))
        for d in (-11.25, 11.25):
            planes.append(tilt(th + math.radians(d), 42.0, zgt, 0.5))
            planes.append(tilt(th + math.radians(d), 42.0, zgb, 0.5, False))
        a = th + math.radians(22.5)
        planes.append(tilt(a, 21.0, zt, 0.285/math.cos(math.radians(22.5))))
    for co, no in planes:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=0)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.5), verts=bm.verts[:], edges=bm.edges[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.scale(bm, vec=(D, D, D), verts=bm.verts[:])
    return bm
proto = brilliant_bm()
print('proto faces', len(proto.faces), 'verts', len(proto.verts), 'vol', round(proto.calc_volume(), 4))
root = bpy.data.objects['Anillo_Corona_Root']; joya = bpy.data.collections['Joya']
out = {}
for kind in ('am', 'zc'):
    bm = bmesh.new()
    for cu, cv, g in CENTS:
        if g != kind: continue
        phi = cu/RREF; zr = HSEAT + 0.02
        z = Vector((math.sin(phi), 0, math.cos(phi))); x = Vector((math.cos(phi), 0, -math.sin(phi))); y = Vector((0, 1, 0))
        Mx = Matrix(((x.x, y.x, z.x, 0), (x.y, y.y, z.y, 0), (x.z, y.z, z.z, 0), (0, 0, 0, 1)))
        Mx.translation = z*(RIN + zr) + Vector((0, cv, 0))
        tmp = proto.copy(); bmesh.ops.transform(tmp, matrix=Mx, verts=tmp.verts[:])
        me_t = bpy.data.meshes.new('tmp'); tmp.to_mesh(me_t); bm.from_mesh(me_t); bpy.data.meshes.remove(me_t); tmp.free()
    name = 'Amatistas' if kind == 'am' else 'Circones'
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); joya.objects.link(o); o.parent = root
    out[kind] = o
    print(name, len(me.polygons))
proto.free()
