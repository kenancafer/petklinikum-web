import { describe, expect, it } from 'vitest';
import { settingsSchema } from '@/lib/validation/settings';
import { specialHourSchema, weeklyHoursSchema } from '@/lib/validation/hours';

const validSettings = {
  clinicName: 'Pet Klinikum Veteriner Kliniği',
  heroTitle: 'Sevgiyle muayene, *özenle* tedavi.',
  heroSubtitle: 'Patili ailenizin her ihtiyacı için tek adres.',
  phoneDisplay: '0542 838 62 83',
  phoneE164: '+905428386283',
  address: 'Kavacık Mah., Beykoz/İstanbul',
  mapsUrl: 'https://maps.app.goo.gl/CwjxFgQWugqDgszC6',
  instagramUrl: 'https://www.instagram.com/petklinikum/',
  youtubeUrl: '',
};

function issues(schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }, v: unknown) {
  const r = schema.safeParse(v);
  return r.success ? [] : r.error!.issues.map((i) => [i.path.join('.'), i.message] as const);
}

describe('settingsSchema', () => {
  it('geçerli girişi kabul eder, boş isteğe bağlı bağlantıları null yapar', () => {
    const r = settingsSchema.safeParse(validSettings);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.youtubeUrl).toBeNull();
      expect(r.data.instagramUrl).toBe('https://www.instagram.com/petklinikum/');
    }
  });
  it('telefon E.164 biçimi', () => {
    for (const bad of ['0542 838 62 83', '+90542838628', '+9054283862833', '']) {
      expect(issues(settingsSchema, { ...validSettings, phoneE164: bad })).toContainEqual([
        'phoneE164',
        'Telefon +90 ile başlamalı ve 12 haneli olmalı.',
      ]);
    }
  });
  it('URL https ile başlamalı', () => {
    const msg = 'Geçerli bir bağlantı girin (https:// ile başlamalı).';
    expect(issues(settingsSchema, { ...validSettings, mapsUrl: 'http://x.test' })).toContainEqual(['mapsUrl', msg]);
    expect(issues(settingsSchema, { ...validSettings, mapsUrl: '' })).toContainEqual(['mapsUrl', msg]);
    expect(issues(settingsSchema, { ...validSettings, instagramUrl: 'javascript:alert(1)' })).toContainEqual(['instagramUrl', msg]);
    expect(issues(settingsSchema, { ...validSettings, youtubeUrl: 'ftp://x' })).toContainEqual(['youtubeUrl', msg]);
  });
  it('hero başlığı 5–80 karakter', () => {
    expect(issues(settingsSchema, { ...validSettings, heroTitle: 'Kısa' }).map((i) => i[0])).toContain('heroTitle');
    expect(issues(settingsSchema, { ...validSettings, heroTitle: 'a'.repeat(81) }).map((i) => i[0])).toContain('heroTitle');
    expect(issues(settingsSchema, { ...validSettings, heroTitle: 'a'.repeat(80) })).toEqual([]);
    expect(issues(settingsSchema, { ...validSettings, heroTitle: 'abcde' })).toEqual([]);
  });
});

function week(over: Record<string, string> = {}) {
  const o: Record<string, string> = {};
  for (let d = 0; d < 7; d++) {
    o[`d${d}_opensAt`] = '08:30';
    o[`d${d}_closesAt`] = '22:00';
  }
  return { ...o, ...over };
}

describe('weeklyHoursSchema', () => {
  it('geçerli haftayı 7 satıra çevirir', () => {
    const r = weeklyHoursSchema.safeParse(week({ d6_opensAt: '09:00', d6_closesAt: '21:00' }));
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data).toHaveLength(7);
      expect(r.data[6]).toEqual({ dayOfWeek: 6, opensAt: '09:00', closesAt: '21:00', isClosed: false });
    }
  });
  it('kapanış açılıştan sonra olmalı', () => {
    expect(issues(weeklyHoursSchema, week({ d0_opensAt: '22:00', d0_closesAt: '08:30' }))).toEqual([
      ['d0_closesAt', 'Kapanış saati açılıştan sonra olmalı.'],
    ]);
    expect(issues(weeklyHoursSchema, week({ d2_opensAt: '10:00', d2_closesAt: '10:00' })).map((i) => i[0])).toEqual(['d2_closesAt']);
  });
  it('işaretli (on) kapalı gün saatsiz olabilir ve null saklanır', () => {
    const r = weeklyHoursSchema.safeParse(week({ d3_isClosed: 'on', d3_opensAt: '', d3_closesAt: '' }));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data[3]).toEqual({ dayOfWeek: 3, opensAt: null, closesAt: null, isClosed: true });
  });
  it('kapalı günde ters saat sorun değil; açık günde boş saat hatadır', () => {
    expect(issues(weeklyHoursSchema, week({ d1_isClosed: 'on', d1_opensAt: '23:00', d1_closesAt: '01:00' }))).toEqual([]);
    expect(issues(weeklyHoursSchema, week({ d4_opensAt: '' })).map((i) => i[0])).toContain('d4_opensAt');
  });
});

const validSpecial = { startDate: '2027-06-15', endDate: '2027-06-18', isClosed: 'on', opensAt: '', closesAt: '', note: 'Kurban Bayramı' };

describe('specialHourSchema', () => {
  it('kapalı özel günü kabul eder', () => {
    const r = specialHourSchema.safeParse(validSpecial);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ isClosed: true, opensAt: null, closesAt: null, note: 'Kurban Bayramı' });
  });
  it('tek günlük aralık geçerli', () => {
    expect(issues(specialHourSchema, { ...validSpecial, endDate: '2027-06-15' })).toEqual([]);
  });
  it('bitiş başlangıçtan önce olamaz', () => {
    expect(issues(specialHourSchema, { ...validSpecial, endDate: '2027-06-14' })).toEqual([
      ['endDate', 'Bitiş tarihi başlangıçtan önce olamaz.'],
    ]);
  });
  it('kapalı değilse iki saat zorunlu ve sıralı', () => {
    const open = { ...validSpecial, isClosed: undefined };
    expect(issues(specialHourSchema, { ...open, opensAt: '10:00', closesAt: '14:00' })).toEqual([]);
    expect(issues(specialHourSchema, { ...open }).map((i) => i[0])).toEqual(expect.arrayContaining(['opensAt', 'closesAt']));
    expect(issues(specialHourSchema, { ...open, opensAt: '14:00', closesAt: '10:00' })).toEqual([
      ['closesAt', 'Kapanış saati açılıştan sonra olmalı.'],
    ]);
  });
  it('geçersiz tarih reddedilir', () => {
    expect(issues(specialHourSchema, { ...validSpecial, startDate: '' }).map((i) => i[0])).toContain('startDate');
  });
});
