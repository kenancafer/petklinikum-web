import type { Announcement } from '@/lib/content/types';

export type AnnouncementStatus = 'Yayında' | 'Planlandı' | 'Süresi doldu';

// ISO metinleri +03:00 ofsetli olduğu için karşılaştırma zaman damgası (ms) üzerinden yapılır.
const ms = (iso: string) => new Date(iso).getTime();

// Aralıklar yarı açık: [startsAt, endsAt). Bitiş anında duyuru artık aktif değildir.
const isActive = (now: Date, a: Announcement) => ms(a.startsAt) <= now.getTime() && now.getTime() < ms(a.endsAt);

export function announcementStatus(now: Date, a: Announcement): AnnouncementStatus {
  if (now.getTime() < ms(a.startsAt)) return 'Planlandı';
  if (now.getTime() >= ms(a.endsAt)) return 'Süresi doldu';
  return 'Yayında';
}

// Birden çok aktif duyuru varsa başlangıcı en yeni olan seçilir.
export function selectActiveAnnouncement(now: Date, list: Announcement[]): Announcement | null {
  let best: Announcement | null = null;
  for (const a of list) {
    if (isActive(now, a) && (!best || ms(a.startsAt) > ms(best.startsAt))) best = a;
  }
  return best;
}

// Adayla zaman aralığı kesişen diğer duyurular. Aday kendisiyle çakışmaz.
export function findOverlaps(list: Announcement[], candidate: Pick<Announcement, 'id' | 'startsAt' | 'endsAt'>): Announcement[] {
  const cStart = ms(candidate.startsAt);
  const cEnd = ms(candidate.endsAt);
  return list.filter(
    (x) => x.id !== candidate.id && ms(x.startsAt) < cEnd && cStart < ms(x.endsAt),
  );
}

// Sayfaya gömülecek liste: henüz bitmemiş (endsAt > now) duyurular.
export function pruneForEmbed(now: Date, list: Announcement[]): Announcement[] {
  return list.filter((a) => ms(a.endsAt) > now.getTime());
}

// Ön yüzde buton linki için savunma katmanı: yalnızca https:// ya da tel: ile başlayan bağlantılar.
export const hasSafeButtonScheme = (url: string | null): url is string => !!url && /^(https:\/\/|tel:)/i.test(url);
