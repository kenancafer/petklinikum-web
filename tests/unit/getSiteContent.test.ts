import { describe, it, expect } from 'vitest';
import { getSiteContent } from '@/lib/content/getSiteContent';
import { fakeClient } from '../fixtures/supabaseFake';
import { seedRows, seedRowsWith } from '../fixtures/seedContent';

const NOW = new Date('2027-06-10T12:00:00+03:00');

describe('getSiteContent', () => {
  it('sorgu hatası derlemeyi kırar', async () => {
    const failing = fakeClient({ ...seedRows, services: { data: null, error: { message: 'paused' } } });
    await expect(getSiteContent(failing)).rejects.toThrow('İçerik yüklenemedi: services');
    await expect(getSiteContent(failing)).rejects.toMatchObject({ message: expect.stringContaining('paused'), cause: { message: 'paused' } });
  });
  it('site_settings satırı yoksa kırılır', async () => {
    await expect(getSiteContent(fakeClient({ ...seedRows, site_settings: { data: [], error: null } }))).rejects.toThrow('İçerik yüklenemedi: site_settings');
  });
  it('gizli hizmet ve boş grup çıkarılır', async () => {
    const c = await getSiteContent(fakeClient(seedRowsWith({ hideAllIn: 'Teşhis' })), NOW);
    expect(c.groups.map((g) => g.name)).toEqual(['Tedavi', 'Bakım ve Konaklama']);
  });
  it('eşleme: camelCase, HH:MM, sıralama, galeri url', async () => {
    const c = await getSiteContent(fakeClient(seedRowsWith({ reverse: true })), NOW);
    expect(c.settings.phoneE164).toBe('+905428386283');
    expect(c.weeklyHours.find((h) => h.dayOfWeek === 6)).toMatchObject({ opensAt: '09:00', closesAt: '21:00' });
    expect(c.groups.map((g) => g.services.length)).toEqual([5, 3, 3]);
    expect(c.groups[0].services.map((s) => s.sortOrder)).toEqual([1, 2, 3, 4, 5]);
    expect(c.gallery[0]).toMatchObject({ url: 'https://cdn.test/gallery/a/1.webp', altText: 'Klinik' });
  });
  it('geçmiş özel günler ve süresi dolmuş duyurular süzülür', async () => {
    const sp = (id: string, s: string, e: string) => ({ id, start_date: s, end_date: e, is_closed: true, opens_at: null, closes_at: null, note: null });
    const an = (id: string, s: string, e: string) => ({ id, message: 'm', button_label: null, button_url: null, starts_at: s, ends_at: e, created_at: s });
    const c = await getSiteContent(fakeClient({
      ...seedRows,
      special_hours: { data: [sp('old', '2027-05-01', '2027-05-02'), sp('new', '2027-06-15', '2027-06-18')], error: null },
      announcements: { data: [an('exp', '2027-05-01T00:00:00Z', '2027-05-02T00:00:00Z'), an('cur', '2027-06-01T00:00:00Z', '2027-07-01T00:00:00Z')], error: null },
    }), NOW);
    expect(c.specialHours.map((s) => s.id)).toEqual(['new']);
    expect(c.announcements.map((a) => a.id)).toEqual(['cur']);
  });
});
