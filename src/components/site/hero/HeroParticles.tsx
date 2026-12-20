'use client';
import { useEffect, useRef, useState } from 'react';
import { PawFallback } from './PawFallback';

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function HeroParticles() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL()) {
      setFallback(true);
      return;
    }
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const load = () => {
      const canvas = ref.current;
      if (cancelled || !canvas) return;
      const count = window.matchMedia('(max-width: 820px)').matches ? 2000 : 4000;
      import('./particleScene')
        .then((m) => {
          if (cancelled) return;
          dispose = m.createParticleScene(canvas, { count }).dispose;
        })
        .catch(() => { if (!cancelled) setFallback(true); });
    };
    let idleId: number | undefined, timer: ReturnType<typeof setTimeout> | undefined;
    if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(load, { timeout: 1500 });
    else timer = setTimeout(load, 300);
    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timer) clearTimeout(timer);
      dispose?.();
    };
  }, []);

  if (fallback) return <PawFallback />;
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />;
}
