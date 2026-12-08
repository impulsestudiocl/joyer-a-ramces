# Circones del anillo-36: brillante redondo de Ø 0,85 mm (tabla 57 %, corona 34,5°, pabellón 40,8°) por intersección
# de semiespacios, colocado en los 55 asientos que construye.py escribe en asientos.json (posición, altura del filetín
# y normal local según el abombado de la flor). Se ejecuta en Blender con el maestro abierto (objeto Anillo_Flor_Root
# y colección Joya). En la sesión MCP (modo seguro, sin open()) se pegó el contenido de asientos.json en SEATS.
import bpy, bmesh, math, json, os
from mathutils import Vector
info = json.load(open(os.path.join(os.path.dirname(__file__), "asientos.json")))
ZB, DST, SEATS = info["ZB"], info["DST"], info["seats"]
def brilliant_bm(Dm):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2.0)
    zgt, zgb = 0.01, -0.01; zt = zgt + (0.5 - 0.285)*math.tan(math.radians(34.5))
    planes = []
    for i in range(48):
        a = 2*math.pi*i/48; planes.append(((0.5*math.cos(a), 0.5*math.sin(a), 0), (math.cos(a), math.sin(a), 0)))
    planes.append(((0, 0, zt), (0, 0, 1)))
    def tilt(az, ang, z0, r0, up=True):
        ca, sa = math.cos(az), math.sin(az); s, c = math.sin(math.radians(ang)), math.cos(math.radians(ang))
        return ((r0*ca, r0*sa, z0), (s*ca, s*sa, c if up else -c))
    for i in range(8):
        th = math.radians(45*i)
        planes.append(tilt(th, 34.5, zgt, 0.5)); planes.append(tilt(th, 40.8, zgb, 0.5, False))
        for d in (-11.25, 11.25):
            planes.append(tilt(th + math.radians(d), 42.0, zgt, 0.5)); planes.append(tilt(th + math.radians(d), 42.0, zgb, 0.5, False))
        planes.append(tilt(th + math.radians(22.5), 21.0, zt, 0.285/math.cos(math.radians(22.5))))
    for co, no in planes:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=0)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.5), verts=bm.verts[:], edges=bm.edges[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.scale(bm, vec=(Dm, Dm, Dm), verts=bm.verts[:])
    return bm
proto = brilliant_bm(DST)
bm = bmesh.new()
for x, y, zg, n in SEATS:
    M = Vector(n).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4(); M.translation = Vector((x, y, ZB + zg))
    tmp = proto.copy(); bmesh.ops.transform(tmp, matrix=M, verts=tmp.verts[:])
    me_t = bpy.data.meshes.new('tmp'); tmp.to_mesh(me_t); bm.from_mesh(me_t); bpy.data.meshes.remove(me_t); tmp.free()
proto.free()
me = bpy.data.meshes.new("Circones"); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new("Circones", me); bpy.data.collections['Joya'].objects.link(o); o.parent = bpy.data.objects["Anillo_Flor_Root"]
me.materials.append(bpy.data.materials["Circon_Blanco"])
