# Renders de presentación (plano principal y póster en estuche) del maestro anillo-32.blend.
# blender -b produccion-3d/modelos-maestros/anillo-32.blend --python render.py -- <carpeta de salida con / final>
import bpy, sys
argv = sys.argv[sys.argv.index('--')+1:]
OUT = argv[0]
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX','CUDA','HIP','ONEAPI','METAL'):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        if any(d.type == t for d in prefs.devices):
            for d in prefs.devices: d.use = (d.type == t)
            print('device', t); break
    except TypeError: pass
sc = bpy.data.scenes["Anillo_Corona"]
sc.cycles.device = 'GPU'
for cam, rx, ry, name in (('Camara_Heroe', 2000, 1600, 'anillo-32-heroe-macro.png'), ('Camara_Poster', 1440, 1800, 'anillo-32-poster-estuche.png')):
    sc.camera = bpy.data.objects[cam]
    sc.render.resolution_x, sc.render.resolution_y = rx, ry
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = OUT + name
    bpy.ops.render.render(write_still=True, scene=sc.name)
    print('wrote', name)
