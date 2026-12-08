# Reconstrucción del calado del colgante-63 a partir de sus fotos oficiales.
# Ejecutar con: blender -b --factory-startup --python construye.py
# rectifica.py deja en OUT las matrices de rectificación que luego usa construye.py.
import bpy, bmesh, numpy as np, math
OUT = r"C:/ruta/de/trabajo/"  # carpeta de trabajo: ajustar
REF = r"C:/Users/alons/OneDrive/Documentos/GitHub/joyería ramces/produccion-3d/referencias/colgante-63/"
R = 11.1           # radio exterior del disco (mm): largo total 30 mm = 2,70 R
S = 0.025          # paso de la grilla (mm)
THR = 0.33
DENS = 10.36       # g/cm3 plata 925
TARGET_G = 1.5
def load(n):
    im = bpy.data.images.load(REF + n); w, h = im.size
    a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[::-1, :, :3]
    return np.ascontiguousarray(a @ np.array([0.2126, 0.7152, 0.0722], np.float32))
def sample(L, X, Y):
    h, w = L.shape
    X = np.clip(X, 0, w-1.001); Y = np.clip(Y, 0, h-1.001)
    x0 = np.floor(X).astype(int); y0 = np.floor(Y).astype(int); fx = X-x0; fy = Y-y0
    return (L[y0, x0]*(1-fx)*(1-fy) + L[y0, x0+1]*fx*(1-fy) + L[y0+1, x0]*(1-fx)*fy + L[y0+1, x0+1]*fx*fy)
def save_png(arr, name):
    h, w = arr.shape[:2]
    if arr.ndim == 2: arr = np.stack([arr]*3, -1)
    rgba = np.ones((h, w, 4), np.float32); rgba[..., :3] = np.clip(arr, 0, 1)
    im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(rgba.ravel())  # rows already y-up
    im.filepath_raw = OUT + name + ".png"; im.file_format = 'PNG'; im.save()
def shift(a, dy, dx, fill):
    o = np.full_like(a, fill); h, w = a.shape
    ys, yd = (slice(0, h-dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h+dy))
    xs, xd = (slice(0, w-dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w+dx))
    o[yd, xd] = a[ys, xs]; return o
def label(mask):
    h, w = mask.shape; BIG = h*w
    lab = np.where(mask, np.arange(h*w).reshape(h, w), BIG)
    for it in range(5000):
        new = lab.copy()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            new = np.minimum(new, shift(lab, dy, dx, BIG))
        new = np.where(mask, new, BIG)
        flat = new.ravel()
        for k in range(4):
            idx = flat < BIG
            flat[idx] = flat[flat[idx]]
        new = flat.reshape(h, w)
        if (new == lab).all(): break
        lab = new
    return lab
def blur(a, sig):
    r = int(math.ceil(3*sig)); k = np.exp(-0.5*(np.arange(-r, r+1)/sig)**2); k /= k.sum()
    o = np.zeros_like(a)
    for i, kk in enumerate(k): o += kk*shift(a, 0, i-r, 0.0) if False else kk*np.pad(a, ((0, 0), (r, r)), mode='edge')[:, i:i+a.shape[1]]
    o2 = np.zeros_like(a)
    for i, kk in enumerate(k): o2 += kk*np.pad(o, ((r, r), (0, 0)), mode='edge')[i:i+a.shape[0], :]
    return o2
# ---------- canonical sampling of photo 3 ----------
cT = np.load(OUT + "colgante-63-foto-3-T.npy"); c = cT[:2]; T = cT[2:].reshape(2, 2)
L3 = load("colgante-63-foto-3.jpg")
ex, ey = 0.0437, 1.17; alpha = math.atan2(ex, ey)   # eyelet direction in old canonical
ca, sa = math.cos(-alpha), math.sin(-alpha)
xs = np.arange(-R-0.3, R+0.3+1e-9, S); ys = np.arange(-R-0.3, R+3.8+1e-9, S)
X, Y = np.meshgrid(xs, ys)          # rows: y up
u1, v1 = X/R, Y/R
u = ca*u1 - sa*v1; v = sa*u1 + ca*v1
IX = c[0] + T[0, 0]*u + T[0, 1]*v; IY = c[1] + T[1, 0]*u + T[1, 1]*v
Lc = sample(L3, IX, IY)
r = np.hypot(X, Y)
# rim width: per-angle run of silver from the outer edge inward (median), both photos
cT1 = np.load(OUT + "colgante-63-foto-1-T.npy"); c1 = cT1[:2]; T1 = cT1[2:].reshape(2, 2)
L1 = load("colgante-63-foto-1.jpg")
def rim_runs(fn):
    th = np.linspace(-math.pi*0.85, math.pi*0.35, 900)
    rr = np.arange(1.04, 0.84, -0.0015)
    runs = []
    for a_ in th:
        vals = fn(rr*math.cos(a_), rr*math.sin(a_)) > THR
        idx = np.nonzero(vals)[0]
        if len(idx) == 0: continue
        o = idx[0]; k = o
        while k < len(rr) and vals[k]: k += 1
        runs.append((rr[o] - rr[min(k, len(rr)-1)], rr[o]))
    runs = np.array(runs); return np.median(runs[:, 0]), np.median(runs[:, 1]), np.percentile(runs[:, 0], 25)
def f3(uu, vv):
    u = ca*uu - sa*vv; v = sa*uu + ca*vv
    return sample(L3, c[0]+T[0, 0]*u+T[0, 1]*v, c[1]+T[1, 0]*u+T[1, 1]*v)
def f1(uu, vv):
    return sample(L1, c1[0]+T1[0, 0]*uu+T1[0, 1]*vv, c1[1]+T1[1, 0]*uu+T1[1, 1]*vv)
w3, o3, q3 = rim_runs(f3); w1, o1, q1 = rim_runs(f1)
print('rim run median/outer/p25 photo3', w3, o3, q3, 'photo1', w1, o1, q1)
rin3 = 1 - w3; rin1 = 1 - w1
RIN = R*(1 - 0.076)   # ancho minimo medido por sectores (0,075-0,08 R), donde la pared lateral no se ve
print('rim inner (R units) photo3', rin3, 'photo1', rin1, '-> RIN mm', RIN, 'rim width', R-RIN)
# ---------- mask ----------
tree = (Lc > THR) & (r < RIN + 0.25)
rim = (r >= RIN) & (r <= R)
EYC = 1.15*R; EYI = 1.05; EYO = 1.62
re = np.hypot(X, Y-EYC)
eye = (re >= EYI) & (re <= EYO)
neck = (np.abs(X) < 0.75) & (Y > R-0.5) & (Y < EYC-EYO+0.35)
B = tree | rim | eye | neck
lab = label(B)
ids, cnt = np.unique(lab[B], return_counts=True)
main = ids[np.argmax(cnt)]
keep_ids = ids[(cnt*S*S > 0.12)]
B2 = np.isin(lab, keep_ids)
print('fg comps', len(ids), 'kept', len(keep_ids), 'removed area mm2', float((B & ~B2).sum()*S*S))
inside_disc = r < RIN + 0.05
holes = ~B2 & (r < R)
hl = label(holes)
hid, hcnt = np.unique(hl[holes], return_counts=True)
small = hid[hcnt*S*S < 0.03]
fill = np.isin(hl, small) & inside_disc
B3 = B2 | fill
print('holes', len(hid), 'filled', len(small), 'filled area mm2', float(fill.sum()*S*S))
F = blur(B3.astype(np.float32), 2.0)
I = F >= 0.5
print('metal area mm2', float(I.sum()*S*S))
save_png(np.stack([I.astype(np.float32), np.clip(Lc, 0, 1), np.zeros_like(Lc)], -1), "mascara-final")
# ---------- distance -> height ----------
RD = 0.32
Rp = int(math.ceil(RD/S)) + 1
out = ~I
outp = np.pad(out, Rp, constant_values=True)
d2 = np.full(I.shape, float(Rp*Rp), np.float32)
ny, nx = I.shape
for dy in range(-Rp, Rp+1):
    for dx in range(-Rp, Rp+1):
        q = dy*dy+dx*dx
        if q >= Rp*Rp: continue
        sub = outp[Rp+dy:Rp+dy+ny, Rp+dx:Rp+dx+nx]
        np.minimum(d2, np.where(sub, q, Rp*Rp), out=d2)
d = np.clip(np.sqrt(d2)*S - 0.5*S, 0, None)
d = np.where(I, d, 0)
def prof_h(dd, he, hc):
    t = np.clip(dd/RD, 0, 1)
    return he + (hc-he)*np.sqrt(1 - (1-t)**2)
# ---------- marching squares ----------
Fv = F
cid = -np.ones(I.shape, np.int64)
n_c = int(I.sum()); cid[I] = np.arange(n_c)
verts = [np.stack([X[I], Y[I]], 1)]
nv = n_c
hx = I[:, :-1] != I[:, 1:]
hid_ = -np.ones(hx.shape, np.int64); n_h = int(hx.sum()); hid_[hx] = nv + np.arange(n_h); nv += n_h
t = (0.5 - Fv[:, :-1][hx])/(Fv[:, 1:][hx] - Fv[:, :-1][hx])
verts.append(np.stack([X[:, :-1][hx] + t*S, Y[:, :-1][hx]], 1))
vx = I[:-1, :] != I[1:, :]
vid_ = -np.ones(vx.shape, np.int64); n_v = int(vx.sum()); vid_[vx] = nv + np.arange(n_v); nv += n_v
t = (0.5 - Fv[:-1, :][vx])/(Fv[1:, :][vx] - Fv[:-1, :][vx])
verts.append(np.stack([X[:-1, :][vx], Y[:-1, :][vx] + t*S], 1))
V2 = np.concatenate(verts, 0)
c0 = I[:-1, :-1]; c1_ = I[:-1, 1:]; c2 = I[1:, 1:]; c3 = I[1:, :-1]
full = c0 & c1_ & c2 & c3
fi, fj = np.nonzero(full)
faces = np.stack([cid[fi, fj], cid[fi, fj+1], cid[fi+1, fj+1], cid[fi+1, fj]], 1).tolist()
mixed = (c0 | c1_ | c2 | c3) & ~full
mi, mj = np.nonzero(mixed)
for i, j in zip(mi.tolist(), mj.tolist()):
    ins = (I[i, j], I[i, j+1], I[i+1, j+1], I[i+1, j])
    cs = (cid[i, j], cid[i, j+1], cid[i+1, j+1], cid[i+1, j])
    es = (hid_[i, j], vid_[i, j+1], hid_[i+1, j], vid_[i, j])
    if ins == (True, False, True, False) or ins == (False, True, False, True):
        center = (Fv[i, j]+Fv[i, j+1]+Fv[i+1, j+1]+Fv[i+1, j])/4
        if center < 0.5:
            if ins[0]:
                faces.append([cs[0], es[0], es[3]]); faces.append([cs[2], es[2], es[1]])
            else:
                faces.append([cs[1], es[1], es[0]]); faces.append([cs[3], es[3], es[2]])
            continue
    poly = []
    for k in range(4):
        if ins[k]: poly.append(cs[k])
        if es[k] >= 0: poly.append(es[k])
    if len(poly) >= 3: faces.append(poly)
print('verts', len(V2), 'faces', len(faces))
me = bpy.data.meshes.new("Arbol_Plano")
co = np.zeros((len(V2), 3)); co[:, :2] = V2; co[:, 2] = 1.0
me.from_pydata(co.tolist(), [], faces); me.update()
ob = bpy.data.objects.new("Arbol_Plano", me); bpy.context.scene.collection.objects.link(ob)
bm = bmesh.new(); bm.from_mesh(me)
loose = [v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm, geom=loose, context='VERTS')
bm.to_mesh(me); bm.free()
mod = ob.modifiers.new("sol", 'SOLIDIFY'); mod.thickness = 1.0; mod.offset = -1.0; mod.use_rim = True; mod.use_even_offset = False
dg = bpy.context.evaluated_depsgraph_get()
me2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
ob.modifiers.clear()
# heights sampled from blurred map (pixel grid aligned with X,Y)
G = blur(I.astype(np.float32), 6.0)   # perfil de abombado suave: sigma 0,15 mm
def remap(me_src, he, hc, name):
    m = me_src.copy(); m.name = name
    n = len(m.vertices); co = np.empty(n*3); m.vertices.foreach_get('co', co); co = co.reshape(n, 3)
    tt = np.clip((G - 0.5)/0.45, 0, 1)
    Hmap = (he + (hc - he)*np.sqrt(tt*(2 - tt))).astype(np.float32)
    gx = (co[:, 0] - xs[0])/S; gy = (co[:, 1] - ys[0])/S
    h = sample(Hmap, gx, gy)
    # boundary verts (from edge crossings) -> exactly he
    co[:, 2] = co[:, 2]*h
    m.vertices.foreach_set('co', co.ravel()); m.update()
    bm = bmesh.new(); bm.from_mesh(m); vol = bm.calc_volume(signed=False); bm.free()
    return m, vol
HE, HC = 0.42, 0.85
mtest, vol = remap(me2, HE, HC, "tmp")
print('disc volume at he,hc', HE, HC, '=', vol)
# ---------- bail ----------
def bail_mesh(scale_t=0.35):
    t = scale_t
    zt_out = 18.9; r1 = 1.55 - t/2; z1 = zt_out - 1.55
    z2 = EYC + 0.5*(EYI+EYO); r2 = 0.50 + t/2
    yb = -0.42
    Dz = z1 - z2; beta = math.asin((r1 - r2)/Dz)
    pts = []; nrm = []
    def arc(cz, rr, a0, a1, n):
        for k in range(n):
            a = a0 + (a1-a0)*k/n
            pts.append((yb + rr*math.cos(a), cz + rr*math.sin(a))); nrm.append((math.cos(a), math.sin(a)))
    def line(p0, p1, nv, n):
        for k in range(n):
            f = k/n; pts.append((p0[0]+(p1[0]-p0[0])*f, p0[1]+(p1[1]-p0[1])*f)); nrm.append(nv)
    arc(z1, r1, -beta, math.pi+beta, 72)
    a = math.pi+beta
    p0 = (yb + r1*math.cos(a), z1 + r1*math.sin(a)); p1 = (yb + r2*math.cos(a), z2 + r2*math.sin(a))
    line(p0, p1, (math.cos(a), math.sin(a)), 30)
    arc(z2, r2, math.pi+beta, 2*math.pi-beta, 40)
    a = -beta
    p0 = (yb + r2*math.cos(a), z2 + r2*math.sin(a)); p1 = (yb + r1*math.cos(a), z1 + r1*math.sin(a))
    line(p0, p1, (math.cos(a), math.sin(a)), 30)
    zmin = z2 - r2 - t/2; zmax = zt_out
    # rounded-rect cross-section (superellipse) in (x, n)
    K = 20; sec = []
    for k in range(K):
        a = 2*math.pi*k/K; ca_, sa_ = math.cos(a), math.sin(a)
        e = 0.28
        sec.append((math.copysign(abs(ca_)**e, ca_), math.copysign(abs(sa_)**e, sa_)))
    vs = []; fs = []
    P = len(pts)
    for i, ((y, z), (ny_, nz_)) in enumerate(zip(pts, nrm)):
        w = 1.9 + (3.45-1.9)*min(max((z - zmin)/(zmax - zmin), 0), 1)
        for sx, sn in sec:
            vs.append((sx*w/2, y + ny_*sn*t/2, z + nz_*sn*t/2))
    for i in range(P):
        for k in range(K):
            a0 = i*K + k; a1 = i*K + (k+1) % K; b0 = ((i+1) % P)*K + k; b1 = ((i+1) % P)*K + (k+1) % K
            fs.append((a0, a1, b1, b0))
    m = bpy.data.meshes.new("Asa_Colgante"); m.from_pydata(vs, [], fs); m.update()
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); vol = bm.calc_volume(signed=False); bm.to_mesh(m); bm.free()
    return m, vol
mb, vb = bail_mesh()
print('bail volume', vb)
target_v = TARGET_G/DENS*1000
k = (target_v - vb)/vol
HE2, HC2 = HE*k, HC*k
mfin, volf = remap(me2, HE2, HC2, "Colgante_Arbol")
print('scale k', k, 'final he hc', HE2, HC2, 'disc vol', volf, 'total g', (volf+vb)*DENS/1000)
# rotate disc into final frame: build (x, y_up, z_front) -> (x, -z, y)
n = len(mfin.vertices); co = np.empty(n*3); mfin.vertices.foreach_get('co', co); co = co.reshape(n, 3)
co2 = np.stack([co[:, 0], -co[:, 2], co[:, 1]], 1)
mfin.vertices.foreach_set('co', co2.ravel()); mfin.update()
bm = bmesh.new(); bm.from_mesh(mfin); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(mfin); bm.free()
print('disc faces', len(mfin.polygons), 'verts', len(mfin.vertices))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for nm, m in (("Colgante_Arbol", mfin), ("Asa_Colgante", mb)):
    o = bpy.data.objects.new(nm, m); bpy.context.scene.collection.objects.link(o)
od = bpy.data.objects["Colgante_Arbol"]
md = od.modifiers.new("dec", 'DECIMATE'); md.ratio = 0.32
dg = bpy.context.evaluated_depsgraph_get()
nm = bpy.data.meshes.new_from_object(od.evaluated_get(dg)); od.modifiers.clear(); od.data = nm
print('decimated faces', len(nm.polygons))
bpy.ops.wm.save_as_mainfile(filepath=OUT + "colgante63_malla.blend")
for n in ('Colgante_Arbol', 'Asa_Colgante'):
    bpy.ops.object.select_all(action='DESELECT')
    o = bpy.data.objects[n]; o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.wm.ply_export(filepath=OUT + n + ".ply", export_selected_objects=True, apply_modifiers=False, export_normals=False, export_uv=False, export_colors='NONE', ascii_format=False)
print('saved')
