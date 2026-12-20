'use server';

import { panelAction } from '@/lib/panel/action';
import { settingsSchema } from '@/lib/validation/settings';

export const saveSettings = panelAction(settingsSchema, async (d, db) => {
  const { error } = await db.from('site_settings').upsert({
    id: true,
    clinic_name: d.clinicName,
    hero_title: d.heroTitle,
    hero_subtitle: d.heroSubtitle,
    phone_display: d.phoneDisplay,
    phone_e164: d.phoneE164,
    address: d.address,
    maps_url: d.mapsUrl,
    instagram_url: d.instagramUrl,
    youtube_url: d.youtubeUrl,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
});
