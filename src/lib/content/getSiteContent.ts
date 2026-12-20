import type { SupabaseClient } from '@supabase/supabase-js';
import { createPublicClient } from '@/lib/supabase/public';
import { pruneForEmbed } from '@/lib/announcements/announcements';
import { istanbulParts } from '@/lib/time/istanbul';
import type {
  Announcement, DayOfWeek, GalleryImage, IconKey, OpeningHour, Service, ServiceGroup, SiteContent, SiteSettings, SpecialHour,
} from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const hhmm = (t: string | null): string | null => (t ? t.slice(0, 5) : null);

async function load(client: SupabaseClient, table: string, order?: string[]): Promise<Row[]> {
  let q: any = client.from(table).select('*');
  for (const col of order ?? []) q = q.order(col, { ascending: true });
  const { data, error } = await q;
  if (error || !Array.isArray(data)) {
    throw new Error(`İçerik yüklenemedi: ${table}${error ? ` (${error.message})` : ''}`, error ? { cause: error } : undefined);
  }
  return data as Row[];
}

export async function getSiteContent(client: SupabaseClient = createPublicClient(), now: Date = new Date()): Promise<SiteContent> {
  const [settingsRows, hours, special, groups, services, gallery, announcements] = await Promise.all([
    load(client, 'site_settings'),
    load(client, 'opening_hours', ['day_of_week']),
    load(client, 'special_hours', ['start_date']),
    load(client, 'service_groups', ['sort_order']),
    load(client, 'services', ['sort_order']),
    load(client, 'gallery_images', ['sort_order']),
    load(client, 'announcements', ['starts_at']),
  ]);

  const s = settingsRows[0];
  if (!s) throw new Error('İçerik yüklenemedi: site_settings');
  const settings: SiteSettings = {
    clinicName: s.clinic_name, heroTitle: s.hero_title, heroSubtitle: s.hero_subtitle,
    phoneDisplay: s.phone_display, phoneE164: s.phone_e164, address: s.address, mapsUrl: s.maps_url,
    instagramUrl: s.instagram_url ?? null, youtubeUrl: s.youtube_url ?? null,
  };

  const weeklyHours: OpeningHour[] = hours.map((h) => ({
    dayOfWeek: h.day_of_week as DayOfWeek, opensAt: hhmm(h.opens_at), closesAt: hhmm(h.closes_at), isClosed: !!h.is_closed,
  }));

  const today = istanbulParts(now).date;
  const specialHours: SpecialHour[] = special
    .map((r) => ({
      id: r.id, startDate: r.start_date, endDate: r.end_date, isClosed: !!r.is_closed,
      opensAt: hhmm(r.opens_at), closesAt: hhmm(r.closes_at), note: r.note ?? null,
    }))
    .filter((r) => r.endDate >= today);

  const svc: Service[] = services
    .map((r) => ({
      id: r.id, groupId: r.group_id, title: r.title, description: r.description, icon: r.icon as IconKey,
      sortOrder: r.sort_order, isVisible: !!r.is_visible,
    }))
    .filter((r) => r.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const grp: SiteContent['groups'] = groups
    .map((r): ServiceGroup => ({ id: r.id, name: r.name, sortOrder: r.sort_order }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((g) => ({ ...g, services: svc.filter((x) => x.groupId === g.id) }))
    .filter((g) => g.services.length > 0);

  const images: GalleryImage[] = gallery
    .map((r) => ({
      id: r.id, storagePath: r.storage_path,
      url: client.storage.from('gallery').getPublicUrl(r.storage_path).data.publicUrl,
      altText: r.alt_text, width: r.width, height: r.height, sortOrder: r.sort_order,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const anns: Announcement[] = announcements.map((r) => ({
    id: r.id, message: r.message, buttonLabel: r.button_label ?? null, buttonUrl: r.button_url ?? null,
    startsAt: r.starts_at, endsAt: r.ends_at, createdAt: r.created_at,
  }));

  return { settings, weeklyHours, specialHours, groups: grp, gallery: images, announcements: pruneForEmbed(now, anns) };
}
