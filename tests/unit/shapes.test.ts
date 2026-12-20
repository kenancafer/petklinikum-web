import { describe, expect, it } from 'vitest';
import { mulberry32, sampleShapes } from '@/components/site/hero/shapes';

describe('sampleShapes', () => {
  it('her şekil count*3 uzunlukta ve sınırlar içinde', () => {
    const s = sampleShapes(500, mulberry32(1));
    for (const arr of [s.paw, s.cross, s.heart]) {
      expect(arr).toHaveLength(1500);
      for (let i = 0; i < arr.length; i += 3) {
        expect(Math.abs(arr[i])).toBeLessThanOrEqual(2.8);
        expect(Math.abs(arr[i + 1])).toBeLessThanOrEqual(2.8);
      }
    }
  });
  it('aynı tohum aynı sonucu verir', () => {
    expect(sampleShapes(50, mulberry32(7)).heart).toEqual(sampleShapes(50, mulberry32(7)).heart);
  });
});
