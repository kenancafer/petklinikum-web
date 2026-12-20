import type { SiteContent } from '@/lib/content/types';
import type { TableResult } from './supabaseFake';

const ok = (data: unknown): TableResult => ({ data, error: null });

export const ADDRESS = 'Kavacık Mah., Fatih Sultan Mehmet Cad., Baki Sk. No:10, 34800 Beykoz/İstanbul';

const settingsRow = {
  clinic_name: 'Pet Klinikum', hero_title: 'Dostlarınız emin ellerde', hero_subtitle: 'Beykoz veteriner kliniği',
  phone_display: '0542 838 62 83', phone_e164: '+905428386283', address: ADDRESS,
  maps_url: 'https://maps.app.goo.gl/CwjxFgQWugqDgszC6',
  instagram_url: 'https://www.instagram.com/petklinikum/', youtube_url: 'https://youtu.be/NBZ1P7GOPmc',
};

const hourRows = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  day_of_week: d, opens_at: d === 6 ? '09:00:00' : '08:30:00', closes_at: d === 6 ? '21:00:00' : '22:00:00', is_closed: false,
}));

const groupRows = [
  { id: 'g1', name: 'Tedavi', sort_order: 1 },
  { id: 'g2', name: 'Teşhis', sort_order: 2 },
  { id: 'g3', name: 'Bakım ve Konaklama', sort_order: 3 },
];
const counts: Record<string, number> = { g1: 5, g2: 3, g3: 3 };
const serviceRows = groupRows.flatMap((g) =>
  Array.from({ length: counts[g.id] }, (_, i) => ({
    id: `${g.id}-s${i + 1}`, group_id: g.id, title: `${g.name} ${i + 1}`, description: 'Açıklama', icon: 'stethoscope',
    sort_order: i + 1, is_visible: true,
  })),
);

const galleryRows = [{ id: 'i1', storage_path: 'a/1.webp', alt_text: 'Klinik', width: 800, height: 600, sort_order: 1 }];

export const seedRows: Record<string, TableResult> = {
  site_settings: ok([settingsRow]),
  opening_hours: ok(hourRows),
  special_hours: ok([]),
  service_groups: ok(groupRows),
  services: ok(serviceRows),
  gallery_images: ok(galleryRows),
  announcements: ok([]),
};

/** Verilen grubun tüm hizmetlerini gizler; hizmet satırlarını ters sırada verir (sıralama testi için). */
export function seedRowsWith(opts: { hideAllIn?: string; reverse?: boolean }): Record<string, TableResult> {
  const gid = groupRows.find((g) => g.name === opts.hideAllIn)?.id;
  let rows = serviceRows.map((s) => (s.group_id === gid ? { ...s, is_visible: false } : s));
  if (opts.reverse) rows = [...rows].reverse();
  return { ...seedRows, services: ok(rows) };
}

export const seedContent: SiteContent = {
  settings: {
    clinicName: 'Pet Klinikum', heroTitle: 'Dostlarınız emin ellerde', heroSubtitle: 'Beykoz veteriner kliniği',
    phoneDisplay: '0542 838 62 83', phoneE164: '+905428386283', address: ADDRESS,
    mapsUrl: 'https://maps.app.goo.gl/CwjxFgQWugqDgszC6',
    instagramUrl: 'https://www.instagram.com/petklinikum/', youtubeUrl: 'https://youtu.be/NBZ1P7GOPmc',
  },
  weeklyHours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({
    dayOfWeek: d as 0, opensAt: d === 6 ? '09:00' : '08:30', closesAt: d === 6 ? '21:00' : '22:00', isClosed: false,
  })),
  specialHours: [],
  groups: [],
  gallery: [],
  announcements: [],
};
