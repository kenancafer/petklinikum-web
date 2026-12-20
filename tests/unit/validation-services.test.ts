import { describe, expect, it } from 'vitest';
import { serviceSchema } from '@/lib/validation/services';

const G = '00000000-0000-4000-8000-000000000001';
const valid = { title: 'Diş Bakımı', description: 'Diş taşı temizliği ve ağız sağlığı kontrolü.', icon: 'heart-pulse', groupId: G };

function msgs(v: unknown) {
  const r = serviceSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => [i.path.join('.'), i.message] as const);
}

describe('serviceSchema', () => {
  it('geçerli kaydı kabul eder', () => {
    expect(serviceSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    [1, false],
    [2, true],
    [40, true],
    [41, false],
  ])('başlık %i karakter → %s', (n, ok) => {
    const r = serviceSchema.safeParse({ ...valid, title: 'a'.repeat(n) });
    expect(r.success).toBe(ok);
  });

  it('başlık hata mesajları Türkçe', () => {
    expect(msgs({ ...valid, title: 'a' })).toEqual([['title', 'Başlık en az 2 karakter olmalı.']]);
    expect(msgs({ ...valid, title: 'a'.repeat(41) })).toEqual([['title', 'Başlık en fazla 40 karakter olabilir.']]);
  });

  it('başlıktaki baş/son boşluklar sayılmaz', () => {
    expect(serviceSchema.safeParse({ ...valid, title: ' a ' }).success).toBe(false);
  });

  it.each([
    [9, false],
    [10, true],
    [200, true],
    [201, false],
  ])('açıklama %i karakter → %s', (n, ok) => {
    expect(serviceSchema.safeParse({ ...valid, description: 'a'.repeat(n) }).success).toBe(ok);
  });

  it('geçersiz ikon reddedilir', () => {
    expect(msgs({ ...valid, icon: 'rocket' })).toEqual([['icon', 'Bir ikon seçin.']]);
    expect(msgs({ ...valid, icon: undefined })).toEqual([['icon', 'Bir ikon seçin.']]);
  });

  it('geçersiz grup reddedilir', () => {
    expect(msgs({ ...valid, groupId: 'x' })).toEqual([['groupId', 'Bir grup seçin.']]);
  });

  it('id boşsa yok sayılır, doluysa uuid olmalı', () => {
    expect(serviceSchema.parse({ ...valid, id: '' }).id).toBeUndefined();
    expect(serviceSchema.safeParse({ ...valid, id: 'abc' }).success).toBe(false);
  });
});
