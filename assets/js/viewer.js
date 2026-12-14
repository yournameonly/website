// 3D-Betrachter: das Werk als Objekt mit Tiefe, das man drehen kann.
// Das Licht folgt dem Zeiger, damit die Farbschichten Schatten werfen.
import * as T from '../vendor/three.min.js';
import { normalMap, edges, back, stageFit, FOV } from './paint.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

export function createViewer(cv) {
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch { return null; }
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputColorSpace = T.SRGBColorSpace;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.1;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene();
  scene.background = new T.Color('#17191c');
  const cam = new T.PerspectiveCamera(FOV, 1, 0.05, 30);

  const wall = new T.Mesh(new T.PlaneGeometry(20, 20), new T.MeshStandardMaterial({ color: '#2a2d31', roughness: 1 }));
  wall.position.z = -0.12; wall.receiveShadow = true; scene.add(wall);

  const hemi = new T.HemisphereLight('#d9dce2', '#141414', 0.8);
  scene.add(hemi);
  const key = new T.SpotLight('#fff3e2', 14, 0, 0.6, 0.9, 2);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.radius = 6; key.shadow.intensity = 0.65;
  scene.add(key, key.target);
  const rake = new T.DirectionalLight('#ffe9cf', 0);
  scene.add(rake, rake.target);

  const pivot = new T.Group(); scene.add(pivot);
  let mesh = null, work = null, fit = null;
  let rx = 0, ry = 0, tx = 0, ty = 0, zoom = 1, tz = 1;
  let lx = 0.35, ly = 0.35, tlx = 0.35, tly = 0.35;
  let raking = false, running = false, last = performance.now(), idle = 0, drag = null;

  function tex(c, srgb) {
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = R.capabilities.getMaxAnisotropy();
    return t;
  }

  function dispose() {
    if (!mesh) return;
    pivot.remove(mesh); mesh.geometry.dispose();
    mesh.material.forEach(m => { m.map && m.map.dispose(); m.normalMap && m.normalMap.dispose(); m.dispose(); });
    mesh = null;
  }

  function show(w, src) {
    dispose(); work = w;
    const e = edges(src.color);
    const side = c => new T.MeshStandardMaterial({ map: tex(c, true), roughness: 0.7 });
    const front = new T.MeshStandardMaterial({
      map: tex(src.color, true), normalMap: tex(normalMap(src.height, w.kind === 'schild' ? 4 : 6)),
      normalScale: new T.Vector2(1, 1), roughness: w.kind === 'schild' ? 0.5 : 0.6, metalness: 0,
    });
    const mats = [side(e.right), side(e.left), side(e.top), side(e.bottom), front,
      new T.MeshStandardMaterial({ map: tex(back(w), true), roughness: 0.95 })];
    mesh = new T.Mesh(new T.BoxGeometry(w.w / 100, w.h / 100, (w.d || 2) / 100), mats);
    mesh.castShadow = true;
    pivot.add(mesh);
    rx = ry = tx = ty = 0; zoom = tz = 1;
    resize();
    render();
  }

  function resize() {
    const vw = cv.clientWidth || innerWidth, vh = cv.clientHeight || innerHeight;
    R.setSize(vw, vh, false);
    cam.aspect = vw / vh; cam.updateProjectionMatrix();
    if (work) fit = stageFit(work, vw, vh);
  }

  function place(dt) {
    const k = 1 - Math.exp(-dt * 6);
    let sway = 0;
    if (!drag && !still.matches && idle > 2.5) sway = Math.sin(performance.now() / 2600) * 0.14;
    rx += (tx - rx) * k; ry += (ty + sway - ry) * k; zoom += (tz - zoom) * k;
    pivot.rotation.set(rx, ry, 0);
    pivot.position.y = fit ? fit.lift : 0;
    cam.position.set(0, 0, (fit ? fit.dist : 2) * zoom);
    cam.lookAt(0, 0, 0);
    lx += (tlx - lx) * k; ly += (tly - ly) * k;
    const s = work ? Math.max(work.w, work.h) / 100 : 0.7;
    if (raking) {
      const t = still.matches ? 0.7 : Math.sin(performance.now() / 1800);
      rake.intensity = 6; key.intensity = 0; hemi.intensity = 0.25;
      rake.position.set(t * 3, 0.3, 0.45); rake.target.position.set(0, pivot.position.y, 0);
    } else {
      rake.intensity = 0; key.intensity = 14; hemi.intensity = 0.8;
    }
    key.position.set(lx * s * 2.2, pivot.position.y + ly * s * 2 + 0.25, 1.5);
    key.target.position.set(0, pivot.position.y, 0);
  }

  function render() { place(0.016); R.render(scene, cam); }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; idle += dt;
    place(dt); R.render(scene, cam);
    requestAnimationFrame(loop);
  }

  // Bedienung: ziehen dreht, Zeiger lenkt das Licht, Mausrad zoomt
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ty, tx }; cv.setPointerCapture(e.pointerId); idle = 0; cv.dispatchEvent(new Event('turn')); });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect();
    tlx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    tly = -((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!drag) return;
    idle = 0;
    ty = Math.max(-1.35, Math.min(1.35, drag.ty + (e.clientX - drag.x) * 0.0065));
    tx = Math.max(-0.7, Math.min(0.7, drag.tx + (e.clientY - drag.y) * 0.005));
  });
  const end = () => { drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { e.preventDefault(); tz = Math.max(0.55, Math.min(1.5, tz * (1 + e.deltaY * 0.001))); idle = 0; }, { passive: false });
  cv.addEventListener('dblclick', () => { tx = ty = 0; tz = 1; });
  addEventListener('resize', () => { resize(); if (!running) render(); });

  return {
    show,
    start() { if (running) return; running = true; last = performance.now(); idle = 0; requestAnimationFrame(loop); },
    stop() { running = false; },
    rake(on) { raking = on; },
    turn(dir) { ty = Math.max(-1.35, Math.min(1.35, ty + dir * 0.35)); idle = 0; },
    // dreht zurück zur Vorderansicht, damit der Übergang zur Wand passt
    settle() { tx = ty = 0; tz = 1; idle = 0; return new Promise(ok => setTimeout(ok, Math.abs(ry) + Math.abs(rx) > 0.05 || Math.abs(zoom - 1) > 0.02 ? 450 : 0)); },
  };
}
