/* Visor 3D de Ramce's (three.js). Se empaqueta con esbuild en assets/js/visor3d.js.
   Carga bajo demanda, GLB con compresión Meshopt, materiales PBR, sombra de contacto, liberación de memoria. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace,
  Box3, Vector3, Group, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, MeshPhysicalMaterial, Color
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(40,25,30,.42)'); grd.addColorStop(.55, 'rgba(40,25,30,.14)'); grd.addColorStop(1, 'rgba(40,25,30,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128); return new CanvasTexture(c);
}

/* Ajusta materiales según el rol guardado en extras (metal o gema). No cambia colores: conserva los del modelo. */
function tune(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map(m => {
      const role = m.userData?.role;
      if (role === 'gem') {
        const g = new MeshPhysicalMaterial({
          color: m.color.clone(), metalness: 0, roughness: Math.min(m.roughness, .06),
          transmission: .55, thickness: .8, ior: m.userData.ior || 1.9, specularIntensity: 1,
          clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.1, transparent: false
        });
        if ('dispersion' in g) g.dispersion = .35;
        g.name = m.name; m.dispose(); return g;
      }
      if (role === 'metal') { m.envMapIntensity = 1.35; if (!m.metalnessMap) m.metalness = Math.max(m.metalness, .96); }
      return m;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}

function disposeTree(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    mats.forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
  });
}

export async function mountViewer(holder, { src, hdSrc, lite = false, name = 'joya', reduceMotion = false, onProgress } = {}) {
  if (!webglAvailable()) throw new Error('WebGL no disponible');
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Modelo 3D aproximado de ${name}. Arrastra para girar, pellizca o usa la rueda para acercar.`);
  canvas.tabIndex = 0;
  holder.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, .035).texture; room.dispose?.();
  scene.environment = env;

  const camera = new PerspectiveCamera(32, 1, .01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08; controls.enablePan = false;
  controls.autoRotate = !reduceMotion; controls.autoRotateSpeed = 1.6; controls.rotateSpeed = .8;

  const stageGroup = new Group(); scene.add(stageGroup);
  const shTex = shadowTexture();
  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let model = null, home = null, disposed = false, raf = 0, hd = !lite || src === hdSrc;

  function frame(obj) {
    const box = new Box3().setFromObject(obj); const size = box.getSize(new Vector3()); const c = box.getCenter(new Vector3());
    obj.position.sub(c);
    const r = Math.max(size.x, size.y, size.z) || 1;
    const dist = r / (2 * Math.tan(camera.fov * Math.PI / 360)) * 1.55;
    camera.near = dist / 100; camera.far = dist * 20; camera.updateProjectionMatrix();
    home = new Vector3(dist * .55, dist * .32, dist * .78);
    camera.position.copy(home); controls.target.set(0, 0, 0);
    controls.minDistance = dist * .35; controls.maxDistance = dist * 2.2; controls.update();
    shadow.position.y = -size.y / 2 - r * .02; shadow.scale.setScalar(Math.max(size.x, size.z) * 1.6 || r);
  }

  function load(url, cb) {
    return new Promise((res, rej) => loader.load(url, g => res(g.scene), e => { if (cb && e.total) cb(e.loaded / e.total); }, rej));
  }
  function setModel(obj) {
    if (model) { stageGroup.remove(model); disposeTree(model); }
    tune(obj); model = obj; stageGroup.add(obj); frame(obj);
  }

  function resize() {
    const w = holder.clientWidth || 1, h = holder.clientHeight || 1;
    renderer.setSize(w, h, false); canvas.style.width = '100%'; canvas.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(holder); resize();

  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(holder);
  const onVis = () => { if (!document.hidden) tick(); };
  document.addEventListener('visibilitychange', onVis);
  function tick() {
    cancelAnimationFrame(raf);
    if (disposed) return;
    raf = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    controls.update(); renderer.render(scene, camera);
  }
  controls.addEventListener('start', () => { controls.autoRotate = false; holder.dispatchEvent(new CustomEvent('v3:interact')); });

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); holder.dispatchEvent(new CustomEvent('v3:lost')); });

  const obj = await load(src, onProgress);
  if (disposed) { disposeTree(obj); return null; }
  setModel(obj); tick();

  return {
    get hd() { return hd; },
    reset() { if (home) { camera.position.copy(home); controls.target.set(0, 0, 0); controls.update(); } },
    autoRotate(on) { controls.autoRotate = !!on; return controls.autoRotate; },
    async loadHD(cb) {
      if (hd || !hdSrc) return false;
      const o = await load(hdSrc, cb); if (disposed) { disposeTree(o); return false; }
      const pos = camera.position.clone(); setModel(o); camera.position.copy(pos); controls.update(); hd = true; return true;
    },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      controls.dispose(); if (model) disposeTree(model);
      shadow.geometry.dispose(); shadow.material.dispose(); shTex.dispose(); env.dispose(); pmrem.dispose();
      renderer.dispose(); renderer.forceContextLoss?.(); canvas.remove();
    }
  };
}
