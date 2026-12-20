'use client';

import { useEffect, useState } from 'react';

/**
 * Sunucuda ve ilk istemci render'ında null döner (hydration uyuşmazlığı olmaz).
 * Ardından useEffect içinde `new Date()` ile hesaplar ve 60 sn'de bir yeniler.
 */
export function useClockValue<T>(compute: (now: Date) => T): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    const tick = () => setValue(compute(new Date()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [compute]);
  return value;
}
