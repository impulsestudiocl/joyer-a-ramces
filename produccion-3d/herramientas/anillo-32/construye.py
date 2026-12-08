# Reconstrucción de la corona calada del anillo-32 (anillo corona con amatista y circón).
# Ejecutar con: blender -b --factory-startup --python construye.py
import bpy, bmesh, numpy as np, math
OUT = r"C:/ruta/de/trabajo/"  # carpeta de trabajo: ajustar
RIN = (16 + 40)/math.pi/2          # talla N° 16: contorno = N° + 40 mm
RREF = 9.9                          # radio de referencia de la trama (centros de piedra)
ALPHA = math.radians(17.0)          # paso angular medido en la foto 4
SIDE = RREF*ALPHA                   # lado del triángulo (mm)
HROW = SIDE*math.sqrt(3)/2
S = 0.02
H0 = 1.15                           # espesor radial de las placas
DENS = 10.36; TARGET_G = 2.6 - 0.06 # metal = peso de ficha - piedras (~0,06 g)
def shift(a, dy, dx, fill):
    o = np.full_like(a, fill); h, w = a.shape
    ys, yd = (slice(0, h-dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h+dy))
    xs, xd = (slice(0, w-dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w+dx))
    o[yd, xd] = a[ys, xs]; return o
def blur(a, sig):
    r = int(math.ceil(3*sig)); k = np.exp(-0.5*(np.arange(-r, r+1)/sig)**2); k /= k.sum()
    o = np.zeros_like(a)
    pa = np.pad(a, ((0, 0), (r, r)), mode='edge')
    for i, kk in enumerate(k): o += kk*pa[:, i:i+a.shape[1]]
    o2 = np.zeros_like(a); po = np.pad(o, ((r, r), (0, 0)), mode='edge')
    for i, kk in enumerate(k): o2 += kk*po[i:i+a.shape[0], :]
    return o2
def sample(L, X, Y):
    h, w = L.shape
    X = np.clip(X, 0, w-1.001); Y = np.clip(Y, 0, h-1.001)
    x0 = np.floor(X).astype(int); y0 = np.floor(Y).astype(int); fx = X-x0; fy = Y-y0
    return (L[y0, x0]*(1-fx)*(1-fy) + L[y0, x0+1]*fx*(1-fy) + L[y0+1, x0]*(1-fx)*fy + L[y0+1, x0+1]*fx*fy)
# ---------- trama ----------
tris = []
for k in range(-4, 5): tris.append((k*SIDE, 0, 'am' if abs(k) <= 1 else 'zc'))
for j in (-2.5, -1.5, -0.5, 0.5, 1.5, 2.5): tris.append((j*SIDE, 1, 'am' if abs(j) == 0.5 else 'zc'))
tris.append((0.0, 2, 'am'))
def tverts(c, r): return [(c - SIDE/2, r*HROW), (c + SIDE/2, r*HROW), (c, (r+1)*HROW)]
cents = [(c, r*HROW + HROW/3, g) for c, r, g in tris]
us = np.arange(-4.5*SIDE - 0.6, 4.5*SIDE + 0.6 + 1e-9, S); vs = np.arange(-1.7, 3*HROW + 0.5 + 1e-9, S)
U, V = np.meshgrid(us, vs)
plate = np.zeros(U.shape, bool)
for c, r, g in tris:
    (x1, y1), (x2, y2), (x3, y3) = tverts(c, r)
    def side(xa, ya, xb, yb): return (xb-xa)*(V-ya) - (yb-ya)*(U-xa)
    plate |= (side(x1, y1, x2, y2) >= 0) & (side(x2, y2, x3, y3) >= 0) & (side(x3, y3, x1, y1) >= 0)
rc = np.full(U.shape, 99.0)
for cu, cv, g in cents: rc = np.minimum(rc, np.hypot(U-cu, V-cv))
HOLE = 0.62; RSEAT = 0.80; HSEAT = H0 - 0.25
pl = plate & (rc >= HOLE)
G = blur(pl.astype(np.float32), 3.0)
t = np.clip((G - 0.5)/0.45, 0, 1)
Hp = H0*(0.55 + 0.45*np.sqrt(t*(2-t)))
Hp = np.where(rc < RSEAT, np.minimum(Hp, HSEAT), Hp)
tr = (rc >= RSEAT) & (rc < RSEAT + 0.14)
Hp = np.where(tr, np.minimum(Hp, HSEAT + (rc - RSEAT)/0.14*(H0 - HSEAT)), Hp)
H = np.where(pl, Hp, 0.0).astype(np.float32); M = pl.copy()
beads = []
corners = set()
for c, r, g in tris:
    vv = tverts(c, r)
    for a in range(3):
        (xa, ya), (xb, yb) = vv[a], vv[(a+1) % 3]
        L = math.hypot(xb-xa, yb-ya); nx_, ny_ = -(yb-ya)/L, (xb-xa)/L   # normal hacia el interior
        f0 = 0.34/L; n = max(2, int(round((L - 0.68)/0.27)))
        for i in range(n+1):
            f = f0 + (1 - 2*f0)*i/n
            beads.append((xa + (xb-xa)*f + nx_*0.17, ya + (yb-ya)*f + ny_*0.17, 0.14, H0 + 0.11))
        corners.add((round(xa, 4), round(ya, 4)))
cu_ = [(cu, cv) for cu, cv, g in cents]
for (c, r, g), (cu, cv) in zip(tris, cu_):
    for (x, y) in tverts(c, r):
        dx, dy = x-cu, y-cv; d = math.hypot(dx, dy)
        beads.append((cu + dx/d*0.95, cv + dy/d*0.95, 0.2, H0 + 0.32))
DEP = 1.0
for k in range(-4, 5):
    c = k*SIDE; a, b = SIDE/2, DEP
    L = math.pi*(3*(a+b) - math.sqrt((3*a+b)*(a+3*b)))/2; n = int(round(L/0.28))
    for i in range(n+1):
        th = math.pi*i/n; beads.append((c + a*math.cos(th), -b*math.sin(th), 0.17, 0.78*H0 + 0.17))
for (x, y) in corners: beads.append((x, y, 0.22, H0 + 0.05))
for (bu, bv, rb, zt) in beads:
    j0 = int((bu - rb - us[0])/S) - 1; j1 = int((bu + rb - us[0])/S) + 2
    i0 = int((bv - rb - vs[0])/S) - 1; i1 = int((bv + rb - vs[0])/S) + 2
    uu = U[i0:i1, j0:j1]; vv = V[i0:i1, j0:j1]
    d2 = (uu-bu)**2 + (vv-bv)**2; ins = d2 < rb*rb
    hb = np.where(ins, (zt - rb) + np.sqrt(np.clip(rb*rb - d2, 0, None)), 0)
    H[i0:i1, j0:j1] = np.maximum(H[i0:i1, j0:j1], hb); M[i0:i1, j0:j1] |= ins
print('beads', len(beads), 'metal area mm2', float(M.sum()*S*S))
F = blur(M.astype(np.float32), 1.0)
I = F >= 0.5
Hs = blur(H, 0.7)
Hs = np.where(Hs < 0.3, 0.3, Hs)
# ---------- marching squares ----------
cid = -np.ones(I.shape, np.int64); n_c = int(I.sum()); cid[I] = np.arange(n_c)
verts = [np.stack([U[I], V[I]], 1)]; nv = n_c
hx = I[:, :-1] != I[:, 1:]; hid_ = -np.ones(hx.shape, np.int64); n_h = int(hx.sum()); hid_[hx] = nv + np.arange(n_h); nv += n_h
tt = (0.5 - F[:, :-1][hx])/(F[:, 1:][hx] - F[:, :-1][hx]); verts.append(np.stack([U[:, :-1][hx] + tt*S, V[:, :-1][hx]], 1))
vx = I[:-1, :] != I[1:, :]; vid_ = -np.ones(vx.shape, np.int64); n_v = int(vx.sum()); vid_[vx] = nv + np.arange(n_v); nv += n_v
tt = (0.5 - F[:-1, :][vx])/(F[1:, :][vx] - F[:-1, :][vx]); verts.append(np.stack([U[:-1, :][vx], V[:-1, :][vx] + tt*S], 1))
V2 = np.concatenate(verts, 0)
c0 = I[:-1, :-1]; c1 = I[:-1, 1:]; c2 = I[1:, 1:]; c3 = I[1:, :-1]
full = c0 & c1 & c2 & c3; fi, fj = np.nonzero(full)
faces = np.stack([cid[fi, fj], cid[fi, fj+1], cid[fi+1, fj+1], cid[fi+1, fj]], 1).tolist()
mi, mj = np.nonzero((c0 | c1 | c2 | c3) & ~full)
for i, j in zip(mi.tolist(), mj.tolist()):
    ins = (I[i, j], I[i, j+1], I[i+1, j+1], I[i+1, j]); cs = (cid[i, j], cid[i, j+1], cid[i+1, j+1], cid[i+1, j])
    es = (hid_[i, j], vid_[i, j+1], hid_[i+1, j], vid_[i, j])
    if ins == (True, False, True, False) or ins == (False, True, False, True):
        if (F[i, j]+F[i, j+1]+F[i+1, j+1]+F[i+1, j])/4 < 0.5:
            if ins[0]: faces += [[cs[0], es[0], es[3]], [cs[2], es[2], es[1]]]
            else: faces += [[cs[1], es[1], es[0]], [cs[3], es[3], es[2]]]
            continue
    poly = []
    for k in range(4):
        if ins[k]: poly.append(cs[k])
        if es[k] >= 0: poly.append(es[k])
    if len(poly) >= 3: faces.append(poly)
me = bpy.data.meshes.new("Corona"); co = np.zeros((len(V2), 3)); co[:, :2] = V2; co[:, 2] = 1.0
me.from_pydata(co.tolist(), [], faces); me.update()
ob = bpy.data.objects.new("Corona", me); bpy.context.scene.collection.objects.link(ob)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
mod = ob.modifiers.new("sol", 'SOLIDIFY'); mod.thickness = 1.0; mod.offset = -1.0; mod.use_rim = True; mod.use_even_offset = False
dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = m2
n = len(m2.vertices); co = np.empty(n*3); m2.vertices.foreach_get('co', co); co = co.reshape(n, 3)
hz = sample(Hs, (co[:, 0]-us[0])/S, (co[:, 1]-vs[0])/S)
zr = co[:, 2]*hz
phi = co[:, 0]/RREF; r = RIN + zr
co2 = np.stack([r*np.sin(phi), co[:, 1], r*np.cos(phi)], 1)
m2.vertices.foreach_set('co', co2.ravel()); m2.update()
bm = bmesh.new(); bm.from_mesh(m2); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); vcr = bm.calc_volume(signed=False); bm.to_mesh(m2); bm.free()
print('crown faces', len(m2.polygons), 'vol', vcr)
# ---------- caña (perfil D: interior casi plano, exterior redondeado) ----------
def shank(W, T, ytop=-1.05, steps=192, npf=28):
    yc = ytop - W/2; prof = []
    for k in range(npf):
        a = 2*math.pi*k/npf; ca, sa = math.cos(a), math.sin(a)
        ex = 2.4 if ca > 0 else 6.0
        rr = RIN + T/2 + (T/2)*math.copysign(abs(ca)**(2/ex), ca)
        yy = yc + (W/2)*math.copysign(abs(sa)**(2/2.6), sa)
        prof.append((rr, yy))
    vs_ = []; fs = []
    for s in range(steps):
        p = 2*math.pi*s/steps
        for rr, yy in prof: vs_.append((rr*math.sin(p), yy, rr*math.cos(p)))
    for s in range(steps):
        for k in range(npf):
            a0 = s*npf + k; a1 = s*npf + (k+1) % npf; b0 = ((s+1) % steps)*npf + k; b1 = ((s+1) % steps)*npf + (k+1) % npf
            fs.append((a0, b0, b1, a1))
    m = bpy.data.meshes.new("Cana"); m.from_pydata(vs_, [], fs); m.update()
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); v = bm.calc_volume(signed=False); bm.to_mesh(m); bm.free()
    return m, v
target = TARGET_G/DENS*1000
need = target - vcr
T = 1.2
for it in range(40):
    m_s, v_s = shank(1.5*T, T)
    if abs(v_s - need) < 0.2: break
    T *= (need/v_s)**0.5
    bpy.data.meshes.remove(m_s)
print('shank T', T, 'W', 1.5*T, 'vol', v_s, 'need', need, 'total g', (vcr + v_s)*DENS/1000 + 0.06)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for nm, m in (("Corona", m2), ("Cana", m_s)):
    o = bpy.data.objects.new(nm, m); bpy.context.scene.collection.objects.link(o)
bpy.ops.wm.save_as_mainfile(filepath=OUT + "anillo32_malla.blend")
for nm in ("Corona", "Cana"):
    bpy.ops.object.select_all(action='DESELECT'); o = bpy.data.objects[nm]; o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.wm.ply_export(filepath=OUT + nm + ".ply", export_selected_objects=True, apply_modifiers=False, export_normals=False, export_uv=False, export_colors='NONE', ascii_format=False)
import json
print('CENTS', json.dumps([(round(cu, 4), round(cv, 4), g) for cu, cv, g in cents]))
print('PARAMS', RIN, RREF, H0, HSEAT)
