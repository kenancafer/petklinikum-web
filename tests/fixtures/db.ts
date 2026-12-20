import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { loadEnvConfig } from '@next/env';
import sharp from 'sharp';

loadEnvConfig(process.cwd());

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

function admin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı olmalı (.env.local)');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function must<T extends { error: { message: string } | null }>(p: PromiseLike<T>, what: string): Promise<T> {
  const r = await p;
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r;
}

/** Statik ana sayfayı yeniler (yalnızca E2E=1 iken var olan test rotası). */
export async function revalidateHome(): Promise<void> {
  const res = await fetch(`${BASE_URL}/api/test/revalidate`, {
    method: 'POST',
    headers: { 'x-test-secret': process.env.E2E_TEST_SECRET ?? '' },
  });
  if (!res.ok) throw new Error(`revalidate başarısız: ${res.status}`);
}

const G1 = '00000000-0000-4000-8000-000000000001';
const G2 = '00000000-0000-4000-8000-000000000002';
const G3 = '00000000-0000-4000-8000-000000000003';

// supabase/seed.sql ile aynı değerler.
const SEED_SERVICES: Array<[string, string, string, string, number]> = [
  [G1, 'Dahiliye', 'Kedi ve köpeklerde genel muayene ile iç hastalıklarının teşhisi ve tedavisi.', 'stethoscope', 1],
  [G1, 'Cerrahi', 'Planlı ve acil operasyonlar, steril ameliyathanede deneyimli ekiple yapılır.', 'scissors', 2],
  [G1, 'Doğum', 'Gebelik takibi, güvenli doğum ve yenidoğan bakımı.', 'baby', 3],
  [G1, 'Dermatoloji', 'Cilt, tüy ve alerji sorunlarında teşhis ve tedavi.', 'sparkles', 4],
  [G1, 'Aşılama', 'Yaşa uygun aşı programı ve koruyucu hekimlik.', 'syringe', 5],
  [G2, 'Ultrason', 'Karın ve gebelik görüntülemesi, ağrısız ve hızlı.', 'scan-line', 1],
  [G2, 'Röntgen', 'Kemik ve organ incelemesi için dijital röntgen.', 'bone', 2],
  [G2, 'Laboratuvar', 'Kan ve idrar tahlilleri klinik içinde çalışılır, sonuçlar hızlı alınır.', 'flask-conical', 3],
  [G3, 'Pet Otel', 'Kedi ve köpek konaklaması. Rahat, temiz ve gözetim altında odalar.', 'bed', 1],
  [G3, 'Pet Kuaför', 'Banyo, tarama ve tıraşla dostunuz hem temiz hem rahat.', 'bath', 2],
  [G3, 'Evde Sağlık', 'Muayene ve aşı gibi hizmetler evinizde de verilebilir. Detaylar için arayın.', 'house', 3],
];

const NIL = '00000000-0000-0000-0000-000000000000';

/** Tüm içerik tablolarını seed değerlerine döndürür, galeri kovasını boşaltır, sayfayı yeniler. */
export async function resetContent(): Promise<void> {
  const db = admin();

  await must(db.from('announcements').delete().neq('id', NIL), 'announcements sil');
  await must(db.from('special_hours').delete().neq('id', NIL), 'special_hours sil');
  await must(db.from('gallery_images').delete().neq('id', NIL), 'gallery_images sil');
  await must(db.from('services').delete().neq('id', NIL), 'services sil');
  await must(db.from('service_groups').delete().neq('id', NIL), 'service_groups sil');

  await must(
    db.from('site_settings').upsert({
      id: true,
      clinic_name: 'Pet Klinikum Veteriner Kliniği',
      hero_title: 'Sevgiyle muayene, *özenle* tedavi.',
      hero_subtitle: 'Muayeneden cerrahiye, aşıdan laboratuvara; patili ailenizin her ihtiyacı için tek adres.',
      phone_display: '0542 838 62 83',
      phone_e164: '+905428386283',
      address: 'Kavacık Mah., Fatih Sultan Mehmet Cad., Baki Sk. No:10, 34800 Beykoz/İstanbul',
      maps_url: 'https://maps.app.goo.gl/CwjxFgQWugqDgszC6',
      instagram_url: 'https://www.instagram.com/petklinikum/',
      youtube_url: 'https://youtu.be/NBZ1P7GOPmc',
    }),
    'site_settings',
  );
  await must(
    db.from('opening_hours').upsert(
      [0, 1, 2, 3, 4, 5, 6].map((d) => ({
        day_of_week: d, opens_at: d === 6 ? '09:00' : '08:30', closes_at: d === 6 ? '21:00' : '22:00', is_closed: false,
      })),
    ),
    'opening_hours',
  );
  await must(
    db.from('service_groups').insert([
      { id: G1, name: 'Tedavi', sort_order: 1 },
      { id: G2, name: 'Teşhis', sort_order: 2 },
      { id: G3, name: 'Bakım ve Konaklama', sort_order: 3 },
    ]),
    'service_groups',
  );
  await must(
    db.from('services').insert(
      SEED_SERVICES.map(([group_id, title, description, icon, sort_order]) => ({ group_id, title, description, icon, sort_order })),
    ),
    'services',
  );

  const bucket = db.storage.from('gallery');
  // Kök dosyalar ve yıl klasörleri (<yyyy>/<uuid>.webp) altındaki nesneler.
  const listed = await bucket.list('', { limit: 1000 });
  const names: string[] = [];
  for (const entry of listed.data ?? []) {
    if (entry.id) {
      names.push(entry.name);
      continue;
    }
    const inner = await bucket.list(entry.name, { limit: 1000 });
    for (const f of inner.data ?? []) if (f.id) names.push(`${entry.name}/${f.name}`);
  }
  if (names.length) await must(bucket.remove(names), 'galeri kovası boşalt');

  await revalidateHome();
}

/** n adet küçük örnek görsel yükler ve galeri satırı ekler. */
export async function addGalleryFixtures(n: number): Promise<void> {
  const db = admin();
  const colors = ['#F28C1B', '#E2661A', '#7A3F22', '#FFB25A'];
  for (let i = 0; i < n; i++) {
    const width = 800;
    const height = 600;
    const body = await sharp({ create: { width, height, channels: 3, background: colors[i % colors.length] } }).webp().toBuffer();
    const storage_path = `fixture-${Date.now()}-${i}.webp`;
    await must(db.storage.from('gallery').upload(storage_path, body, { contentType: 'image/webp' }), 'görsel yükle');
    await must(
      db.from('gallery_images').insert({ storage_path, alt_text: `Örnek kare ${i + 1}`, width, height, sort_order: i + 1 }),
      'gallery_images ekle',
    );
  }
  await revalidateHome();
}

export async function addAnnouncement(a: {
  message: string; startsAt: string; endsAt: string; buttonLabel?: string | null; buttonUrl?: string | null;
}): Promise<void> {
  await must(
    admin().from('announcements').insert({
      message: a.message, starts_at: a.startsAt, ends_at: a.endsAt,
      button_label: a.buttonLabel ?? null, button_url: a.buttonUrl ?? null,
    }),
    'announcements ekle',
  );
  await revalidateHome();
}

export async function addSpecialHour(s: {
  startDate: string; endDate: string; isClosed?: boolean; opensAt?: string | null; closesAt?: string | null; note?: string | null;
}): Promise<void> {
  await must(
    admin().from('special_hours').insert({
      start_date: s.startDate, end_date: s.endDate, is_closed: s.isClosed ?? true,
      opens_at: s.opensAt ?? null, closes_at: s.closesAt ?? null, note: s.note ?? null,
    }),
    'special_hours ekle',
  );
  await revalidateHome();
}

/** Çerezsiz anon istemci (kayıt kapalı testi gibi yetkisiz denemeler için). */
export function anonClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlı olmalı (.env.local)');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
