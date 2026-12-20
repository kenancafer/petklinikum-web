import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { announcementSchema } from '@/lib/validation/announcements';

const base = { message: 'Bayramda 10:00–18:00 açığız', startsLocal: '2027-06-15T00:00', endsLocal: '2027-06-19T00:00', buttonLabel: '', buttonUrl: '' };
const msg = (r: z.ZodSafeParseResult<unknown>) => (r.success ? '' : r.error.issues.map((i) => i.message).join(' | '));
const paths = (r: z.ZodSafeParseResult<unknown>) => (r.success ? [] : r.error.issues.map((i) => i.path.join('.')));

describe('announcementSchema', () => {
  it('geçerli', () => expect(announcementSchema.safeParse(base).success).toBe(true));
  it('bitiş önce', () =>
    expect(msg(announcementSchema.safeParse({ ...base, endsLocal: '2027-06-14T00:00' }))).toContain('Bitiş, başlangıçtan sonra olmalı.'));
  it('bitiş hatası bitiş alanına yazılır', () =>
    expect(paths(announcementSchema.safeParse({ ...base, endsLocal: '2027-06-15T00:00' }))).toEqual(['endsLocal']));
  it('javascript: reddedilir', () =>
    expect(msg(announcementSchema.safeParse({ ...base, buttonLabel: 'Tıkla', buttonUrl: 'javascript:alert(1)' }))).toContain('Bağlantı https:// veya tel: ile başlamalı.'));
  it('yarım buton', () =>
    expect(msg(announcementSchema.safeParse({ ...base, buttonLabel: 'Ara' }))).toContain('Buton için hem yazı hem bağlantı girin.'));
  it('yalnızca link girilirse de yarım buton', () => {
    const r = announcementSchema.safeParse({ ...base, buttonUrl: 'https://ornek.com' });
    expect(msg(r)).toContain('Buton için hem yazı hem bağlantı girin.');
    expect(paths(r)).toEqual(['buttonLabel']);
  });
  it('Istanbul saatine çevrilir', () => expect(announcementSchema.parse(base).startsAt).toBe('2027-06-15T00:00:00+03:00'));
  it('boş buton alanları null olur, metin kırpılır', () => {
    expect(announcementSchema.parse({ ...base, message: '  Merhaba dünya  ', buttonLabel: '  ', buttonUrl: ' ' })).toEqual({
      message: 'Merhaba dünya', startsAt: '2027-06-15T00:00:00+03:00', endsAt: '2027-06-19T00:00:00+03:00', buttonLabel: null, buttonUrl: null,
    });
  });
  it.each(['https://ornek.com/kampanya', 'tel:+905428386283', 'tel:0542 838 62 83'])('geçerli bağlantı %s', (u) => {
    const r = announcementSchema.parse({ ...base, buttonLabel: 'Git', buttonUrl: u });
    expect(r.buttonUrl).toBe(u);
  });
  it.each(['http://ornek.com', 'https://', 'tel:abc', 'tel:', 'ftp://x.com', 'data:text/html,x', 'https://a b.com'])('geçersiz bağlantı %s', (u) =>
    expect(msg(announcementSchema.safeParse({ ...base, buttonLabel: 'Git', buttonUrl: u }))).toContain('Bağlantı https:// veya tel: ile başlamalı.'));
  it.each([[2, false], [3, true], [160, true], [161, false]])('metin %i karakter → %s', (n, ok) =>
    expect(announcementSchema.safeParse({ ...base, message: 'a'.repeat(n) }).success).toBe(ok));
  it('geçersiz tarih reddedilir', () => expect(announcementSchema.safeParse({ ...base, startsLocal: '' }).success).toBe(false));
});
