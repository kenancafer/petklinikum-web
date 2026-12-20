import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, MathUtils, PerspectiveCamera,
  Points, PointsMaterial, Scene, Vector2, WebGLRenderer, SRGBColorSpace,
} from 'three';
import { sampleShapes } from './shapes';

export function createParticleScene(canvas: HTMLCanvasElement, opts: { count: number }): { dispose(): void } {
  const N = opts.count;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x22170f, 0);

  const shapesObj = sampleShapes(N);
  const shapes = [shapesObj.paw, shapesObj.cross, shapesObj.heart];
  const scene = new Scene();
  const cam = new PerspectiveCamera(45, 1, 0.1, 100);
  cam.position.set(0, 0, 10);

  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  const pal = [0xf28c1b, 0xe2661a, 0xffb25a, 0xfbf4e4].map((c) => new Color(c));
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 20;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 12;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
    const c = pal[i % 7 === 0 ? 3 : i % 3];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));

  const sc = document.createElement('canvas');
  sc.width = sc.height = 64;
  const sx = sc.getContext('2d')!;
  const gr = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,.9)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  sx.fillStyle = gr;
  sx.fillRect(0, 0, 64, 64);
  const tex = new CanvasTexture(sc);
  const mat = new PointsMaterial({ size: 0.075, vertexColors: true, map: tex, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const pts = new Points(geo, mat);
  scene.add(pts);

  // Fare hareket edene dek itiş yok (mockupta başlangıç merkezde bir boşluk bırakıyordu).
  const mouse = new Vector2(0, 0), mouseT = new Vector2(0, 0);
  let mouseActive = false;
  const onPointer = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mouseActive = true;
    mouseT.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  window.addEventListener('pointermove', onPointer);

  const resize = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  const halfH = Math.tan(MathUtils.degToRad(22.5)) * 10;
  let idx = 0, last = 0, pulse = 0;

  const update = (t: number) => {
    if (t - last > 3.6) { idx = (idx + 1) % shapes.length; last = t; pulse = 1; }
    pulse *= 0.94;
    const target = shapes[idx];
    // Tuval hero içindeki parçacık alanıdır (tam ekran değil): ortalanır, alana sığacak şekilde ölçeklenir.
    const ox = 0, oy = 0;
    const s = Math.min(1, (halfH * 2 * 0.86) / 5.6, (halfH * cam.aspect * 2 * 0.86) / 5.6);
    const mx = mouse.x * halfH * cam.aspect, my = mouse.y * halfH;
    const beat = 1 + Math.sin(t * 6) * 0.015 + pulse * 0.08;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      const tx = target[k] * s * beat + ox, ty = target[k + 1] * s * beat + oy, tz = target[k + 2];
      const dx = pos[k] - mx, dy = pos[k + 1] - my, d2 = dx * dx + dy * dy;
      if (mouseActive && d2 < 1.6) { const f = (1.6 - d2) * 0.06; vel[k] += dx * f; vel[k + 1] += dy * f; }
      vel[k] += (tx - pos[k]) * 0.012; vel[k + 1] += (ty - pos[k + 1]) * 0.012; vel[k + 2] += (tz - pos[k + 2]) * 0.012;
      vel[k] *= 0.88; vel[k + 1] *= 0.88; vel[k + 2] *= 0.88;
      pos[k] += vel[k]; pos[k + 1] += vel[k + 1]; pos[k + 2] += vel[k + 2];
    }
    geo.attributes.position.needsUpdate = true;
    pts.rotation.y = Math.sin(t * 0.3) * 0.25 + mouse.x * 0.15;
  };

  // Kendi RAF döngümüz: sekme gizliyken durur.
  let raf = 0, running = false, elapsed = 0, prev = 0;
  const frame = (now: number) => {
    if (!running) return;
    const dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    elapsed += dt;
    mouse.lerp(mouseT, 0.08);
    update(elapsed);
    renderer.render(scene, cam);
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (running || document.hidden) return;
    running = true;
    prev = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  start();

  return {
    dispose() {
      stop();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      geo.dispose(); mat.dispose(); tex.dispose();
      renderer.dispose();
    },
  };
}
