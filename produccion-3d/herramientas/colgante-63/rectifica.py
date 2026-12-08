# Reconstrucción del calado del colgante-63 a partir de sus fotos oficiales.
# Ejecutar con: blender -b --factory-startup --python rectifica.py
# rectifica.py deja en OUT las matrices de rectificación que luego usa construye.py.
import bpy, numpy as np, math
REF = r"C:/Users/alons/OneDrive/Documentos/GitHub/joyería ramces/produccion-3d/referencias/colgante-63/"
OUT = r"C:/ruta/de/trabajo/"  # carpeta de trabajo: ajustar
def load(n):
    im = bpy.data.images.load(REF + n); w, h = im.size
    a = np.empty(w*h*4, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[::-1, :, :3]
    return np.ascontiguousarray(a @ np.array([0.2126, 0.7152, 0.0722], np.float32))
def save(arr, name):
    h, w = arr.shape[:2]
    if arr.ndim == 2: arr = np.stack([arr]*3, -1)
    rgba = np.ones((h, w, 4), np.float32); rgba[..., :3] = np.clip(arr, 0, 1)
    im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(rgba[::-1].ravel())
    im.filepath_raw = OUT + name + ".png"; im.file_format = 'PNG'; im.save()
def dil(m):
    o = m.copy(); o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]; return o
def fill_holes(m):
    bg = np.zeros_like(m); bg[0, :] = ~m[0, :]; bg[-1, :] = ~m[-1, :]; bg[:, 0] = ~m[:, 0]; bg[:, -1] = ~m[:, -1]
    free = ~m
    for it in range(4000):
        n = dil(dil(dil(bg))) & free
        if (n == bg).all(): break
        bg = n
    return ~bg
def fit_ellipse(x, y):
    D = np.stack([x*x, x*y, y*y, x, y, np.ones_like(x)], 1)
    _, _, vt = np.linalg.svd(D, full_matrices=False); A, B, C, Dd, E, F = vt[-1]
    M = np.array([[A, B/2], [B/2, C]]); c = np.linalg.solve(2*M, [-Dd, -E])
    Fc = F + 0.5*(Dd*c[0] + E*c[1])
    w, V = np.linalg.eigh(M); ax = np.sqrt(-Fc / w)
    return c, ax, V, (A, B, C, Dd, E, F)
def sample(L, X, Y):
    h, w = L.shape
    X = np.clip(X, 0, w-1.001); Y = np.clip(Y, 0, h-1.001)
    x0 = np.floor(X).astype(int); y0 = np.floor(Y).astype(int); fx = X-x0; fy = Y-y0
    return (L[y0, x0]*(1-fx)*(1-fy) + L[y0, x0+1]*fx*(1-fy) + L[y0+1, x0]*(1-fx)*fy + L[y0+1, x0+1]*fx*fy)
res = {}
for n, guess_c, eyelet in [("colgante-63-foto-3.jpg", (850, 1190), (850, 690)), ("colgante-63-foto-1.jpg", (682, 1253), (705, 960))]:
    L = load(n)
    m = L > 0.33
    f = fill_holes(m)
    edge = f & ~(np.roll(f, 1, 0) & np.roll(f, -1, 0) & np.roll(f, 1, 1) & np.roll(f, -1, 1))
    ys, xs = np.nonzero(edge)
    gx, gy = guess_c
    r = np.hypot(xs-gx, ys-gy); ang = np.degrees(np.arctan2(-(ys-gy), xs-gx))
    R0 = np.median(r[(r > 250) & (r < 520)])
    sel = (np.abs(r-R0) < 0.12*R0) & (np.abs(ang-90) > 30)
    x, y = xs[sel].astype(float), ys[sel].astype(float)
    for k in range(4):
        c, ax, V, P = fit_ellipse(x, y)
        A, B, C, Dd, E, F = P
        # algebraic residual normalized -> approximate radial residual
        dx, dy = x-c[0], y-c[1]
        rr = np.hypot(dx, dy)
        e = (A*x*x+B*x*y+C*y*y+Dd*x+E*y+F)
        g = np.hypot(2*A*x+B*y+Dd, B*x+2*C*y+E); dist = np.abs(e/g)
        keep = dist < max(2.0, 2.5*np.median(dist))
        x, y = x[keep], y[keep]
    print(n, 'R0', R0, 'center', c, 'axes', ax, 'dirs', V.T, 'npts', len(x), 'med dist', np.median(dist))
    res[n] = (L, c, ax, V, eyelet)
# canonical rectified images, units: disc radius = 1 -> 900px across 2.4 radii
N = 1100; span = 2.6
uu = (np.arange(N)+0.5)/N*span - span/2
U, Vv = np.meshgrid(uu, -uu + 0.25)  # shift to include eyelet/bail
outs = []
for n in ["colgante-63-foto-3.jpg", "colgante-63-foto-1.jpg"]:
    L, c, ax, V, eyelet = res[n]
    i = int(np.argmax(ax)); a, b = ax[i], ax[1-i]; e1, e2 = V[:, i], V[:, 1-i]
    M = np.stack([a*e1, b*e2], 1)
    w = np.linalg.solve(M, np.array(eyelet, float) - c)
    psi = math.atan2(-w[0], w[1])
    Rm = np.array([[math.cos(psi), -math.sin(psi)], [math.sin(psi), math.cos(psi)]])
    T = M @ Rm
    if (T @ [1, 0])[0] < 0:
        e2 = -e2; M = np.stack([a*e1, b*e2], 1); w = np.linalg.solve(M, np.array(eyelet, float) - c)
        psi = math.atan2(-w[0], w[1]); Rm = np.array([[math.cos(psi), -math.sin(psi)], [math.sin(psi), math.cos(psi)]]); T = M @ Rm
    print(n, 'T', T, 'image of up', T @ [0, 1], 'eyelet canon r', np.linalg.norm(w))
    X = c[0] + T[0, 0]*U + T[0, 1]*Vv; Y = c[1] + T[1, 0]*U + T[1, 1]*Vv
    outs.append(sample(L, X, Y))
    np.save(OUT + n[:-4] + "-canon.npy", outs[-1])
    np.save(OUT + n[:-4] + "-T.npy", np.concatenate([c, T.ravel()]))
a3, a1 = outs
cmp = np.stack([(a3 > 0.33).astype(np.float32), (a1 > 0.33).astype(np.float32), np.zeros_like(a1)], -1)
save(np.concatenate([np.stack([a3]*3, -1), cmp], 1), "canon-cmp")
