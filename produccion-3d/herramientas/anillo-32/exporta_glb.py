# blender -b produccion-3d/modelos-maestros/anillo-32.blend --python exporta_glb.py -- <raíz del repositorio>
# Después: python -I produccion-3d/herramientas/glb_roles.py y el parche KHR_materials_volume descrito en REGISTRO-3D.md.
# Exporta anillo-32 a GLB web (completo y lite) desde el maestro, en Blender de fondo.
import bpy, sys
from mathutils import Vector
REPO = sys.argv[sys.argv.index('--')+1]
sc = bpy.data.scenes["Anillo_Corona"]
print("escena activa", bpy.context.scene.name)
root = bpy.data.objects["Anillo_Corona_Root"]
kids = list(root.children)
root.rotation_euler = (0, 0, 0); root.location = (0, 0, 0); root.scale = (1, 1, 1)
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in kids for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
ctr = (lo + hi) / 2
print("bbox mm", tuple(round(v, 2) for v in (hi - lo)), "ctr", tuple(round(v, 3) for v in ctr))
root.scale = (0.001,) * 3; root.location = -ctr * 0.001
bpy.context.view_layer.update()
for o in bpy.context.view_layer.objects: o.select_set(False)
def export(path, ratios):
    mods = []
    for o in kids:
        r = ratios.get(o.name)
        if r:
            m = o.modifiers.new("web_dec", 'DECIMATE'); m.ratio = r; mods.append((o, m))
    for o in [root] + kids: o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, use_active_scene=True,
        export_apply=True, export_yup=True, export_extras=True, export_cameras=False, export_lights=False,
        export_meshopt_compression_enable=True)
    for o, m in mods: o.modifiers.remove(m)
    print("wrote", path)
export(REPO + "/assets/3d/anillo-32.glb", {"Corona": 0.12})
export(REPO + "/assets/3d/anillo-32-lite.glb", {"Corona": 0.05, "Cana": 0.5})
