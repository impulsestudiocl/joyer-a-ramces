/* Visor 3D de Relojería Elegant (basado en el visor de Orión, three.js r187). Añade onFrame(model) para mover las agujas con la hora real.
   Original: Visor 3D de Ramce's (three.js r187). Se empaqueta con esbuild en assets/js/visor3d.js:
     npm i three@0.187.0 esbuild && npx esbuild visor3d.src.js --bundle --format=esm --minify --outfile=../../assets/js/visor3d.js
   Carga bajo demanda, GLB con compresión Meshopt, materiales PBR, sombra de contacto, liberación de memoria.
   V6: iluminación de estudio (cálida, neutra, fría), cambio de modelo sin recrear el visor y modo «controlado»
   en que la cámara la mueve el desplazamiento de la página (sección «La joya protagonista»). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace,
  Box3, Vector3, Group, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, MeshPhysicalMaterial, Color, DirectionalLight, HemisphereLight, Spherical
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
          transmission: .66, thickness: .65, ior: m.userData.ior || 1.9, specularIntensity: 1,
          clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.1, transparent: false
        });
        if ('dispersion' in g) g.dispersion = .12;
        g.name = m.name; m.dispose(); return g;
      }
      if (role === 'metal') { m.envMapIntensity = 1.5; if (!m.metalnessMap) m.metalness = Math.max(m.metalness, .96); }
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

const LIGHTS = {
  calida: { key: 0xffd7a3, rim: 0xffb27a, sky: 0xfff1dc, ground: 0x3a2418, env: 1.05, exp: 1.12 },
  neutra: { key: 0xffffff, rim: 0xf2f2f2, sky: 0xffffff, ground: 0x2a2a2a, env: 1.0, exp: 1.05 },
  fria:   { key: 0xd6e4ff, rim: 0x9fb8ff, sky: 0xe6efff, ground: 0x1c2233, env: .95, exp: 1.0 }
};

export async function mountViewer(holder, { src, hdSrc, lite = false, name = 'joya', reduceMotion = false, onProgress, controlled = false, lighting = 'neutra', onFrame = null, autoRotateSpeed = 1.2, view = null } = {}) {
  if (!webglAvailable()) throw new Error('WebGL no disponible');
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 3));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Modelo 3D ilustrativo de ${name}. Arrastra para girar, pellizca o usa la rueda para acercar.`);
  canvas.tabIndex = 0;
  holder.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, lite ? .035 : .012, .1, 100, { size: lite ? 256 : 512 }).texture; room.dispose?.();
  scene.environment = env;
  // luces de estudio: principal, contraluz y ambiente (los presets solo cambian color e intensidad, nunca la geometría)
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 2.5); scene.add(key);
  const rim = new DirectionalLight(0xffffff, 1.1); rim.position.set(-3, 1.5, -2.5); scene.add(rim);
  const hemi = new HemisphereLight(0xffffff, 0x222222, .35); scene.add(hemi);
  let lightTarget = LIGHTS[lighting] || LIGHTS.neutra;
  const lerpLights = k => {
    key.color.lerp(new Color(lightTarget.key), k); rim.color.lerp(new Color(lightTarget.rim), k);
    hemi.color.lerp(new Color(lightTarget.sky), k); hemi.groundColor.lerp(new Color(lightTarget.ground), k);
    scene.environmentIntensity += (lightTarget.env - scene.environmentIntensity) * k;
    renderer.toneMappingExposure += (lightTarget.exp - renderer.toneMappingExposure) * k;
  };
  lerpLights(1);

  const camera = new PerspectiveCamera(32, 1, .01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08; controls.enablePan = false;
  controls.autoRotate = !reduceMotion && !controlled; controls.autoRotateSpeed = autoRotateSpeed; controls.rotateSpeed = .8;
  if (controlled) { controls.enableRotate = false; controls.enableZoom = false; }

  const stageGroup = new Group(); scene.add(stageGroup);
  const shTex = shadowTexture();
  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shTex.colorSpace = SRGBColorSpace; scene.add(shadow);
  // la sombra solo se ve desde arriba y se desvanece al mirar de lado (antes, desde abajo parecía un disco que cortaba la joya)
  const shadeShadow = () => { const d = camera.position.distanceTo(controls.target) || 1, e = (camera.position.y - shadow.position.y) / d; shadow.visible = e > .04; shadow.material.opacity = Math.min(1, Math.max(0, (e - .04) * 2.6)); };

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let model = null, home = null, disposed = false, raf = 0, hd = !lite || src === hdSrc;

  function frame(obj) {
    const box = new Box3().setFromObject(obj); const size = box.getSize(new Vector3()); const c = box.getCenter(new Vector3());
    obj.position.sub(c);
    const r = Math.max(size.x, size.y, size.z) || 1;
    const dist = r / (2 * Math.tan(camera.fov * Math.PI / 360)) * 1.55;
    camera.near = dist / 100; camera.far = dist * 20; camera.updateProjectionMatrix();
    home = view ? new Vector3(view[0] * dist, view[1] * dist, view[2] * dist) : new Vector3(dist * .55, dist * .32, dist * .78);
    camera.position.copy(home); controls.target.set(0, 0, 0);
    controls.minDistance = dist * .20; controls.maxDistance = dist * 2.2; controls.update();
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
    if (!reduceMotion) lerpLights(.06); else lerpLights(1);
    if (onFrame && model) onFrame(model); controls.update(); shadeShadow(); renderer.render(scene, camera);
  }
  controls.addEventListener('start', () => { controls.autoRotate = false; holder.dispatchEvent(new CustomEvent('v3:interact')); });

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); holder.dispatchEvent(new CustomEvent('v3:lost')); });

  const obj = await load(src, onProgress);
  if (disposed) { disposeTree(obj); return null; }
  setModel(obj); tick();

  const sph = new Spherical();
  return {
    get hd() { return hd; },
    get model() { return model; },
    renderOnce() { if (onFrame && model) onFrame(model); controls.update(); shadeShadow(); renderer.render(scene, camera); },
    canvas,
    /* iluminación de estudio: 'calida' | 'neutra' | 'fria' (transición suave) */
    setLighting(n) { lightTarget = LIGHTS[n] || LIGHTS.neutra; if (reduceMotion) lerpLights(1); },
    /* cambia la joya sin recrear el contexto WebGL */
    async switchModel(url, hdUrl, cb) {
      const o = await load(url, cb); if (disposed) { disposeTree(o); return false; }
      setModel(o); hd = !hdUrl || url === hdUrl; hdSrc = hdUrl; return true;
    },
    /* modo controlado: ángulo horizontal (rad), elevación (0–1) y acercamiento (1 = encuadre normal) */
    setView(theta = 0, lift = .35, zoom = 1) {
      if (!home) return;
      sph.setFromVector3(home); sph.theta += theta; sph.phi = Math.PI / 2 - lift * .9; sph.radius = home.length() / zoom;
      camera.position.setFromSpherical(sph); camera.lookAt(0, 0, 0); controls.update();
    },
    reset() { if (home) { camera.position.copy(home); controls.target.set(0, 0, 0); controls.update(); } },
    autoRotate(on) { controls.autoRotate = !!on; return controls.autoRotate; },
    async loadHD(cb) {
      if (hd || !hdSrc) return false;
      const o = await load(hdSrc, cb); if (disposed) { disposeTree(o); return false; }
      const pos = camera.position.clone(); setModel(o); camera.position.copy(pos); controls.update(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 3)); resize(); hd = true; return true;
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
