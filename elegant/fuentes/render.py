import bpy, math, sys
from mathutils import Vector
a = sys.argv[sys.argv.index('--')+1:]
BLEND, OUT, RES, SAMPLES = a[0], a[1], int(a[2]), int(a[3])
view = a[4] if len(a) > 4 else 'tres-cuartos'
bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene
for m in bpy.data.materials:
    if m.name.startswith('Cristal zafiro'): m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .035
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.render.resolution_x = sc.render.resolution_y = RES
sc.render.film_transparent = True
sc.view_settings.exposure = float(a[5]) if len(a)>5 else -1.0
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.55, 0.52, 0.48, 1); bg.inputs[1].default_value = 0.25
def area(name, loc, size, energy, color=(1,1,1)):
    l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = energy; l.color = color
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    d = Vector((0,0,0.0)) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z','Y').to_euler()
area('key',  (0.12, -0.10, 0.18), 0.12, 9, (1, .93, .85))
area('fill', (-0.16, -0.05, 0.08), 0.2, 4, (.9, .95, 1))
area('rim',  (0.0, 0.18, 0.10), 0.1, 6)
area('top',  (0.06, 0.12, 0.25), 0.15, 1.2)
cam = bpy.data.cameras.new('cam'); cam.lens = 85
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
if view == 'frente':
    co.location = (0, -0.03, 0.22); tgt = Vector((0, 0.0, 0.0))
else:
    co.location = (0.10, -0.17, 0.085); tgt = Vector((0, 0, -0.012))
co.rotation_euler = (tgt - co.location).to_track_quat('-Z','Y').to_euler()
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
