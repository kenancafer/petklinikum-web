/** Three içermez. Şekiller analitik geometri + ret örneklemesi ile üretilir. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Birim: mockuptaki 220px tuvalin 0..1 normalize hali; x,y ∈ [-.5,.5], çıktı 5,6 ile ölçeklenir (±2.8).
const SCALE = 5.6;
type Inside = (x: number, y: number) => boolean; // x,y ∈ [-.5,.5], y yukarı

function ellipse(cx: number, cy: number, rx: number, ry: number, rot = 0): Inside {
  const c = Math.cos(rot), s = Math.sin(rot);
  return (x, y) => {
    const dx = x - cx, dy = y - cy;
    const u = dx * c + dy * s, v = -dx * s + dy * c;
    return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
  };
}
function roundRect(cx: number, cy: number, hw: number, hh: number, r: number): Inside {
  return (x, y) => {
    const qx = Math.abs(x - cx) - (hw - r), qy = Math.abs(y - cy) - (hh - r);
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
    return ox * ox + oy * oy <= r * r && Math.min(Math.max(qx, qy), 0) <= r;
  };
}
const any = (...f: Inside[]): Inside => (x, y) => f.some((g) => g(x, y));

// Mockup koordinatları (y aşağı, 0..1) → (x-.5, .5-y)
const paw = any(
  ellipse(0, -0.16, 0.25, 0.2),
  ellipse(-0.3, 0.1, 0.09, 0.12, 0.35),
  ellipse(-0.12, 0.28, 0.09, 0.12, 0.12),
  ellipse(0.12, 0.28, 0.09, 0.12, -0.12),
  ellipse(0.3, 0.1, 0.09, 0.12, -0.35),
);
const cross = any(roundRect(0, 0, 0.13, 0.4, 0.05), roundRect(0, 0, 0.4, 0.13, 0.05));
// Kalp: (x²+y²−1)³ − x²y³ ≤ 0, x∈[-1.3,1.3], y∈[-1.2,1.3] → [-.5,.5] aralığına ölçeklenir.
const heart: Inside = (px, py) => {
  const x = (px / 0.44) * 1.2;
  const y = (py / 0.44) * 1.2 + 0.1;
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
};

function sample(inside: Inside, n: number, rand: () => number): Float32Array {
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    let x = 0, y = 0;
    for (let tries = 0; tries < 10000; tries++) {
      x = rand() - 0.5;
      y = rand() - 0.5;
      if (inside(x, y)) break;
    }
    out[k * 3] = x * SCALE;
    out[k * 3 + 1] = y * SCALE;
    out[k * 3 + 2] = (rand() - 0.5) * 0.5;
  }
  return out;
}

export function sampleShapes(count: number, rand: () => number = Math.random) {
  return { paw: sample(paw, count, rand), cross: sample(cross, count, rand), heart: sample(heart, count, rand) };
}
