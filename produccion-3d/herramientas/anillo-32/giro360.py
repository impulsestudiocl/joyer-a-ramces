# blender -b produccion-3d/modelos-maestros/anillo-32.blend --python giro360.py -- <raíz del repositorio>
# Giro 360 (16 cuadros) + hoja sprite 2400x2400 + pósteres WebP, en Blender de fondo.
import bpy, math, sys, os
import numpy as np
from mathutils import Vector
REPO = sys.argv[sys.argv.index('--')+1]
OUT = REPO + "/produccion-3d/renders/anillo-32"
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
for d in prefs.devices: d.use = (d.type == 'OPTIX')
sc = bpy.data.scenes["Anillo_Corona"]; sc.cycles.device = 'GPU'
vl = sc.view_layers[0]
# --- pósteres web desde el render del estuche
src = bpy.data.images.load(OUT + "/anillo-32-poster-estuche.png", check_existing=False)
for (w, h, name) in ((720, 900, "anillo-32.webp"), (384, 480, "anillo-32-480.webp")):
    im = src.copy(); im.scale(w, h); im.file_format = 'WEBP'
    im.save(filepath=REPO + "/assets/img/render3d/" + name, quality=86); bpy.data.images.remove(im)
bpy.data.images.remove(src)
# --- modo giro: caja de luz, sin estuche
nt = bpy.data.materials["Caja_Luz_Blanca"].node_tree; mr = next(n for n in nt.nodes if n.type == 'MAP_RANGE')
mr.inputs["To Min"].default_value = 0.25; mr.inputs["To Max"].default_value = 1.0
cl = bpy.data.objects["Caja_Luz_360"]; cl.hide_render = False; cl.visible_diffuse = True; cl.visible_glossy = True
bpy.data.objects["Tarjeta_Reflejo_Superior"].hide_render = True
bpy.data.collections["Estuche_Ramces"].hide_render = True
for lc in vl.layer_collection.children:
    if lc.name == "Estuche_Ramces": lc.exclude = True
bpy.data.objects["Sombra_360"].hide_render = True
for n in ("Relleno_Derecho", "Contra_Trasera"): bpy.data.objects[n].hide_render = True
c360 = bpy.data.objects["Camara_360"]; c360.data.lens = 85; c360.data.dof.use_dof = False
tgt = Vector((0, 0.0, 1.0)); R = 70.0; EL = math.radians(34)
c360.location = tgt + Vector((0, -math.cos(EL), math.sin(EL))) * R
c360.rotation_euler = (tgt - c360.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = c360
sc.render.resolution_x = sc.render.resolution_y = 600; sc.render.resolution_percentage = 100
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.samples = 48
root = bpy.data.objects["Anillo_Corona_Root"]; root.location = (0, 0, 0)
os.makedirs(OUT + "/giro360", exist_ok=True)
for k in range(16):
    root.rotation_euler = (math.radians(16), 0, math.radians(22.5 * k))
    sc.render.filepath = OUT + "/giro360/f%02d.png" % k
    bpy.ops.render.render(write_still=True, scene=sc.name)
    print("frame", k, flush=True)
# --- hoja sprite con sombra elíptica suave (mismo estilo que anillo-6/7/8)
S = 600; N = 4 * S; SH = np.array((0.80, 0.77, 0.80), np.float32)
sheet = np.ones((N, N, 4), np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
for k in range(16):
    im = bpy.data.images.load(OUT + "/giro360/f%02d.png" % k, check_existing=False)
    t = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(t); bpy.data.images.remove(im)
    t = t.reshape(S, S, 4)          # fila 0 = abajo (convención bpy)
    occ = t[..., 3] > 0.5
    rows = np.nonzero(occ.any(1))[0]; ymin = rows.min()
    band = occ[: min(ymin + 41, 140)]
    cols = np.nonzero(band.any(0))[0]
    cx = (cols.min() + cols.max()) / 2; rx = max((cols.max() - cols.min()) / 2 * 1.15, 120); ry = 26.0; cy = ymin + 4
    r2 = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2
    s = np.where(r2 < 4.0, 0.55 * np.exp(-r2 * 1.6), 0.0)[..., None]
    bg = 1.0 - s * (1.0 - SH)
    a = t[..., 3:4]
    rgb = t[..., :3] * a + bg * (1.0 - a)
    row, col = divmod(k, 4); y0 = (3 - row) * S; x0 = col * S
    sheet[y0:y0 + S, x0:x0 + S, :3] = rgb
img = bpy.data.images.new("sprite360", N, N, alpha=False)
img.pixels.foreach_set(sheet.ravel()); img.file_format = 'WEBP'
img.save(filepath=REPO + "/assets/img/360/anillo-32.webp", quality=82)
print("sprite ok")
