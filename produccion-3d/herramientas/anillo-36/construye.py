# Reconstrucción del anillo-36 (anillo forma de flor con incrustaciones de circón, bañado en rodio).
# Ejecutar con: blender -b --factory-startup --python construye.py
# Cabeza: flor de 4 pétalos exteriores y 3 interiores en espiral alrededor de un capullo triangular,
# con rebordes pulidos, pavé de circones y granulado; canastillo hueco; caña calibrada al peso de la ficha.
import bpy, bmesh, numpy as np, math, json
OUT = r"C:/ruta/de/trabajo/"  # carpeta de trabajo: ajustar
RIN = (14 + 40)/math.pi/2           # talla N° 14: contorno = N° + 40 mm
T = 1.40                            # espesor radial de la caña (medido en la foto 2)
S = 0.025
DENS = 10.36; TARGET_G = 3.6        # peso de ficha
D1, R1, A0 = 1.9, 4.6, 20.0         # pétalos exteriores: distancia, radio, ángulo inicial
D2, R2 = 0.9, 2.9                   # pétalos interiores
RB, B0 = 2.15, 100.0                # capullo triangular: radio circunscrito, ángulo del vértice
DST = 0.85; RST = DST/2             # circones del pavé
ZB = RIN + T + 1.1                  # base de la placa de la flor
def shift(a, dy, dx, fill):
    o = np.full_like(a, fill); h, w = a.shape
    ys, yd = (slice(0, h-dy), slice(dy, h)) if dy >= 0 else (slice(-dy, h), slice(0, h+dy))
    xs, xd = (slice(0, w-dx), slice(dx, w)) if dx >= 0 else (slice(-dx, w), slice(0, w+dx))
    o[yd, xd] = a[ys, xs]; return o
def blur(a, sig):
    r = int(math.ceil(3*sig)); k = np.exp(-0.5*(np.arange(-r, r+1)/sig)**2); k /= k.sum()
    o = np.zeros_like(a); pa = np.pad(a, ((0, 0), (r, r)), mode='edge')
    for i, kk in enumerate(k): o += kk*pa[:, i:i+a.shape[1]]
    o2 = np.zeros_like(a); po = np.pad(o, ((r, r), (0, 0)), mode='edge')
    for i, kk in enumerate(k): o2 += kk*po[i:i+a.shape[0], :]
    return o2
def sample(L, X, Y):
    h, w = L.shape
    X = np.clip(X, 0, w-1.001); Y = np.clip(Y, 0, h-1.001)
    x0 = np.floor(X).astype(int); y0 = np.floor(Y).astype(int); fx = X-x0; fy = Y-y0
    return (L[y0, x0]*(1-fx)*(1-fy) + L[y0, x0+1]*fx*(1-fy) + L[y0+1, x0]*(1-fx)*fy + L[y0+1, x0+1]*fx*fy)
NB8 = [(-1, -1, math.sqrt(2)), (-1, 0, 1), (-1, 1, math.sqrt(2)), (0, -1, 1), (0, 1, 1), (1, -1, math.sqrt(2)), (1, 0, 1), (1, 1, math.sqrt(2))]
def chamfer(B, iters):
    d = np.where(B, 0.0, 1e9).astype(np.float32)
    for _ in range(iters):
        for dy, dx, c in NB8: d = np.minimum(d, shift(d, dy, dx, 1e9) + c)
    return d*S
def maxf(a, iters):
    for _ in range(iters):
        for dy, dx, c in NB8: a = np.maximum(a, shift(a, dy, dx, -1e9))
    return a
# ---------- rejilla y discos ----------
ext = D1 + R1 + 0.3
xs_ = np.arange(-ext, ext + 1e-9, S); X, Y = np.meshgrid(xs_, xs_)
rho = np.hypot(X, Y); th = np.arctan2(Y, X)
def disc(d, a, r): return np.hypot(X - d*math.cos(math.radians(a)), Y - d*math.sin(math.radians(a))) <= r
outer = [disc(D1, A0 + 90*k, R1) for k in range(4)]
inner_ang = [B0 + 60 + 120*j for j in range(3)]
inner = [disc(D2, a, R2) for a in inner_ang]
bv = [(RB*math.cos(math.radians(B0 + 120*k)), RB*math.sin(math.radians(B0 + 120*k))) for k in range(3)]
bud = np.ones(X.shape, bool)
for k in range(3):
    (xa, ya), (xb, yb) = bv[k], bv[(k+1) % 3]
    bud &= ((xb-xa)*(Y-ya) - (yb-ya)*(X-xa)) >= 0
def pinwheel(discs, angs, base):
    n = len(discs); lab = np.full(X.shape, -1, np.int32)
    allc = np.logical_and.reduce(discs)
    for k in range(n):                                  # inicio de la racha: k contiene y k-1 no
        lab = np.where(discs[k] & ~discs[(k-1) % n] & (lab < 0), base + k, lab)
    if allc.any():                                      # cubierto por todos: el pétalo cuyo centro quedó atrás más cerca
        dif = np.stack([np.mod(th - math.radians(a), 2*math.pi) for a in angs], 0)
        lab = np.where(allc, base + np.argmin(dif, 0), lab)
    return lab
Lo = pinwheel(outer, [A0 + 90*k for k in range(4)], 4)
Li = pinwheel(inner, inner_ang, 1)
L = np.where(bud, 0, np.where(Li >= 0, Li, Lo))
inside = L >= 0
print('cubierto por todos los exteriores fuera del interior:', int((np.logical_and.reduce(outer) & (Li < 0) & ~bud).sum()))
# ---------- niveles, bordes y rebordes ----------
lvl_of = np.array([0.34, 0.17, 0.17, 0.17, 0, 0, 0, 0], np.float32)
dome = 1.32 + 0.45*np.clip(1 - (rho/6.6)**2, 0, None)
lvl = np.where(inside, dome + lvl_of[np.clip(L, 0, 7)], 0).astype(np.float32)
lvl = np.where(L == 0, lvl + 0.08*np.clip(1 - rho/RB, 0, 1), lvl)
Bd = np.zeros(X.shape, bool)
for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
    Bd |= (L != shift(L, dy, dx, -1)) & inside
Bo = np.zeros(X.shape, bool)
for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
    Bo |= inside & (shift(L, dy, dx, -1) < 0)
Bp = Bd & ~Bo                                           # aristas entre pétalos
d_b = chamfer(Bd, 70)                                   # distancia a cualquier borde (pétalo o contorno)
d_p = chamfer(Bp, 8)                                    # distancia a aristas entre pétalos
d_o = chamfer(Bo, 40)                                   # distancia al contorno
lmax = maxf(np.where(inside, lvl, -1e9), 7)
H = lvl.copy()
RIMW = 0.16
rim = inside & (d_p < RIMW)
H = np.where(rim, lmax + 0.10*np.sqrt(np.clip(1 - (d_p/RIMW)**2, 0, 1)), H)
lip = inside & (d_o < 0.24)
H = np.where(lip, lvl + 0.03, H)
roll = inside & (d_o < 0.12)
H = np.where(roll, H - 0.12*(1 - d_o/0.12)**2, H)
# ---------- pavé: circones en filas que siguen los bordes ----------
cand = inside & (d_b >= RST + 0.135) & (d_b <= RST + 3.0)
ci, cj = np.nonzero(cand)
sel = (ci % 2 == 0) & (cj % 2 == 0); ci, cj = ci[sel], cj[sel]
order = np.lexsort((cj, ci, np.round(d_b[ci, cj]/S).astype(int)))
SP = DST + 0.32; cell = {}; stones = []
for o in order:
    x, y = float(X[ci[o], cj[o]]), float(Y[ci[o], cj[o]])
    gx, gy = int(math.floor(x/SP)), int(math.floor(y/SP)); ok = True
    for ax in (gx-1, gx, gx+1):
        for ay in (gy-1, gy, gy+1):
            for (sx, sy) in cell.get((ax, ay), ()):
                if (sx-x)**2 + (sy-y)**2 < SP*SP: ok = False; break
            if not ok: break
        if not ok: break
    if ok:
        cell.setdefault((gx, gy), []).append((x, y)); stones.append((x, y))
print('piedras', len(stones))
# granulado (red hexagonal) fuera de asientos, rebordes y labio
A = 0.24; RBD = 0.10; ca_, sa_ = math.cos(math.radians(17)), math.sin(math.radians(17))
Xr = ca_*X + sa_*Y; Yr = -sa_*X + ca_*Y
jj = Yr/(A*math.sqrt(3)/2); ii = Xr/A - jj/2
best = np.full(X.shape, 1e9, np.float32); rad = np.full(X.shape, RBD, np.float32)
def hsh(a, b, k): return np.mod(np.sin(a*12.9898 + b*78.233 + k*37.719)*43758.5453, 1.0)
for di in (-1, 0, 1, 2):
    for dj in (-1, 0, 1, 2):
        gi = np.floor(ii) + di; gj = np.floor(jj) + dj
        px = (gi + gj/2)*A + (hsh(gi, gj, 1) - 0.5)*0.07; py = gj*A*math.sqrt(3)/2 + (hsh(gi, gj, 2) - 0.5)*0.07
        rr = RBD*(0.85 + 0.3*hsh(gi, gj, 3))
        d2 = (Xr-px)**2 + (Yr-py)**2
        q = d2/(rr*rr) < best/(rad*rad)
        best = np.where(q, d2, best); rad = np.where(q, rr, rad)
dstone = np.full(X.shape, 1e9, np.float32)
lvl_s = blur(np.where(inside, lvl, 0).astype(np.float32), 6.0)
gy_, gx_ = np.gradient(lvl_s, S)
seats = []
for (x, y) in stones:
    j0 = int((x - 0.8 - xs_[0])/S); j1 = int((x + 0.8 - xs_[0])/S) + 2
    i0 = int((y - 0.8 - xs_[0])/S); i1 = int((y + 0.8 - xs_[0])/S) + 2
    r = np.hypot(X[i0:i1, j0:j1] - x, Y[i0:i1, j0:j1] - y)
    dstone[i0:i1, j0:j1] = np.minimum(dstone[i0:i1, j0:j1], r)
    ii_, jj_ = int(round((y - xs_[0])/S)), int(round((x - xs_[0])/S))
    zg = float(lvl[ii_, jj_]) - 0.06
    cone = zg - 0.01 - np.clip(RST - r, 0, None)*math.tan(math.radians(41))
    m = r < RST + 0.05
    H[i0:i1, j0:j1] = np.where(m, np.minimum(H[i0:i1, j0:j1], np.where(r < RST, cone, zg - 0.01)), H[i0:i1, j0:j1])
    n = np.array([-gx_[ii_, jj_], -gy_[ii_, jj_], 1.0]); n /= np.linalg.norm(n)
    seats.append((round(x, 4), round(y, 4), round(zg, 4), [round(v, 4) for v in n]))
bmask = inside & ~rim & ~lip & (dstone > RST + 0.07) & (best < rad*rad)
hb = lvl + 0.09 - rad + np.sqrt(np.clip(rad*rad - best, 0, None))
H = np.where(bmask, np.maximum(H, hb), H)
print('granitos aprox', int(bmask.sum()/(math.pi*(RBD/S)**2)))
# ---------- malla de la placa (marching squares + solidificar + remapeo de altura) ----------
F = blur(inside.astype(np.float32), 1.2)
I = F >= 0.5
Hs = blur(np.where(inside, H, 0).astype(np.float32), 0.5)
Hs = np.where(Hs < 0.5, 0.5, Hs)
cid = -np.ones(I.shape, np.int64); n_c = int(I.sum()); cid[I] = np.arange(n_c)
verts = [np.stack([X[I], Y[I]], 1)]; nv = n_c
hx = I[:, :-1] != I[:, 1:]; hid_ = -np.ones(hx.shape, np.int64); n_h = int(hx.sum()); hid_[hx] = nv + np.arange(n_h); nv += n_h
tt = (0.5 - F[:, :-1][hx])/(F[:, 1:][hx] - F[:, :-1][hx]); verts.append(np.stack([X[:, :-1][hx] + tt*S, Y[:, :-1][hx]], 1))
vx = I[:-1, :] != I[1:, :]; vid_ = -np.ones(vx.shape, np.int64); n_v = int(vx.sum()); vid_[vx] = nv + np.arange(n_v); nv += n_v
tt = (0.5 - F[:-1, :][vx])/(F[1:, :][vx] - F[:-1, :][vx]); verts.append(np.stack([X[:-1, :][vx], Y[:-1, :][vx] + tt*S], 1))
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
me = bpy.data.meshes.new("Flor"); co = np.zeros((len(V2), 3)); co[:, :2] = V2; co[:, 2] = 1.0
me.from_pydata(co.tolist(), [], faces); me.update()
ob = bpy.data.objects.new("Flor", me); bpy.context.scene.collection.objects.link(ob)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free()
mod = ob.modifiers.new("sol", 'SOLIDIFY'); mod.thickness = 1.0; mod.offset = -1.0; mod.use_rim = True; mod.use_even_offset = False
dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = m2
n = len(m2.vertices); co = np.empty(n*3); m2.vertices.foreach_get('co', co); co = co.reshape(n, 3)
hz = sample(Hs, (co[:, 0]-xs_[0])/S, (co[:, 1]-xs_[0])/S)
# dorso ahuecado (oculto por el canastillo): 0,75 mm de metal bajo la superficie, pared exterior completa
hol = np.clip(blur(np.where(inside, lvl, 0).astype(np.float32), 4.0) - 0.75, 0, None)*np.clip((d_o - 0.5)/0.4, 0, 1)
hb_ = sample(hol, (co[:, 0]-xs_[0])/S, (co[:, 1]-xs_[0])/S)
co[:, 2] = np.where(co[:, 2] > 0.5, ZB + hz, ZB + hb_)
m2.vertices.foreach_set('co', co.ravel()); m2.update()
bm = bmesh.new(); bm.from_mesh(m2); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); v_flor = bm.calc_volume(signed=False); bm.to_mesh(m2); bm.free()
print('flor caras', len(m2.polygons), 'vol', round(v_flor, 2))
m_flor = m2
# ---------- canastillo hueco (de la placa a la caña) ----------
def R_out(t):
    return max(D1*math.cos(t - math.radians(A0 + 90*k)) + math.sqrt(max(R1*R1 - (D1*math.sin(t - math.radians(A0 + 90*k)))**2, 0)) for k in range(4))
def gallery(WH, NT=256, NR=26):
    zt = ZB + 0.03; zb = RIN + 0.5*T; ax, ay = 3.6, WH/2 + 0.25
    vs_ = []; fs = []
    for r in range(NR):
        tr = r/(NR-1); s = (1 - tr**1.8)**0.5
        z = zt - tr*(zt - zb)
        for k in range(NT):
            a = 2*math.pi*k/NT; Rt = R_out(a) - 0.3
            xt, yt = Rt*math.cos(a), Rt*math.sin(a)
            xb_, yb_ = ax*math.cos(a), ay*math.sin(a)
            vs_.append((xb_ + (xt - xb_)*s, yb_ + (yt - yb_)*s, z))
    for r in range(NR-1):
        for k in range(NT):
            fs.append((r*NT + k, (r+1)*NT + k, (r+1)*NT + (k+1) % NT, r*NT + (k+1) % NT))
    m = bpy.data.meshes.new("Canastillo"); m.from_pydata(vs_, [], fs); m.update()
    o = bpy.data.objects.new("tmpg", m); bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free()
    md = o.modifiers.new("sol", 'SOLIDIFY'); md.thickness = 0.5; md.offset = -1.0; md.use_rim = True; md.use_even_offset = True
    dg = bpy.context.evaluated_depsgraph_get(); mg = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    bm = bmesh.new(); bm.from_mesh(mg); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); v = bm.calc_volume(signed=False); bm.to_mesh(mg); bm.free()
    mg.name = "Canastillo"
    return mg, v
# ---------- caña: sección rectangular redondeada, más ancha en los hombros ----------
def shank(W0, WH, steps=256, npf=32):
    vs_ = []; fs = []
    for s in range(steps):
        p = 2*math.pi*s/steps; pw = (p + math.pi) % (2*math.pi) - math.pi
        W = W0 + (WH - W0)*math.exp(-(pw/0.55)**2)
        for k in range(npf):
            a = 2*math.pi*k/npf; ca, sa = math.cos(a), math.sin(a)
            rr = RIN + T/2 + (T/2)*math.copysign(abs(ca)**0.5, ca)
            yy = (W/2)*math.copysign(abs(sa)**0.5, sa)
            vs_.append((rr*math.sin(p), yy, rr*math.cos(p)))
    for s in range(steps):
        for k in range(npf):
            a0 = s*npf + k; a1 = s*npf + (k+1) % npf; b0 = ((s+1) % steps)*npf + k; b1 = ((s+1) % steps)*npf + (k+1) % npf
            fs.append((a0, b0, b1, a1))
    m = bpy.data.meshes.new("Cana"); m.from_pydata(vs_, [], fs); m.update()
    bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); v = bm.calc_volume(signed=False); bm.to_mesh(m); bm.free()
    return m, v
v_st = len(stones)*0.6*math.pi*RST*RST*DST*0.6       # volumen aproximado de cada brillante
g_st = v_st*5.9/1000                                  # circonia ~5,9 g/cm3 (solo para el balance de peso)
W0 = 1.9
for it in range(30):
    m_g, v_g = gallery(W0 + 0.6)
    m_s, v_s = shank(W0, W0 + 0.6)
    tot = (v_flor + v_g + v_s)*DENS/1000 + g_st
    if abs(tot - TARGET_G) < 0.005: break
    need = (TARGET_G - g_st)*1000/DENS - v_flor - v_g
    W0 *= need/v_s
    bpy.data.meshes.remove(m_g); bpy.data.meshes.remove(m_s)
print('cana W0', round(W0, 3), 'WH', round(W0 + 0.6, 3), 'T', T, 'vol flor/canast/cana', round(v_flor, 1), round(v_g, 1), round(v_s, 1), 'piedras g', round(g_st, 3), 'total g', round(tot, 3))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for nm, m in (("Flor", m_flor), ("Canastillo", m_g), ("Cana", m_s)):
    o = bpy.data.objects.new(nm, m); bpy.context.scene.collection.objects.link(o)
bpy.ops.wm.save_as_mainfile(filepath=OUT + "anillo36_malla.blend")
for nm in ("Flor", "Canastillo", "Cana"):
    bpy.ops.object.select_all(action='DESELECT'); o = bpy.data.objects[nm]; o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.wm.ply_export(filepath=OUT + nm + ".ply", export_selected_objects=True, apply_modifiers=False, export_normals=False, export_uv=False, export_colors='NONE', ascii_format=False)
json.dump({'ZB': ZB, 'DST': DST, 'seats': seats}, open(OUT + "asientos.json", "w"))
print('ok')
