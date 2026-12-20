import { describe, expect, it } from 'vitest';
import { MAX_BYTES, validateImageFile } from '@/lib/panel/imageUpload';

const UNSUPPORTED = 'Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.';

describe('validateImageFile', () => {
  it('türleri ayırır', () => {
    expect(validateImageFile(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).toBe(UNSUPPORTED);
    expect(validateImageFile(new File(['x'], 'a.heic', { type: 'image/heic' }))).toBe(UNSUPPORTED);
    expect(validateImageFile(new File(['x'], 'a.jpg', { type: 'image/jpeg' }))).toBeNull();
    expect(validateImageFile(new File(['x'], 'a.png', { type: 'image/png' }))).toBeNull();
    expect(validateImageFile(new File(['x'], 'a.webp', { type: 'image/webp' }))).toBeNull();
  });
  it('boyut sınırı', () => {
    const big = new File([new Uint8Array(MAX_BYTES + 1)], 'b.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(big)).toBe('Dosya çok büyük (en fazla 25 MB).');
    const ok = new File([new Uint8Array(MAX_BYTES)], 'c.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(ok)).toBeNull();
  });
});
