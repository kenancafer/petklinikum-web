import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { SettingsForm } from './SettingsForm';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requireUser();
  const db = await createServerSupabase();
  const { data, error } = await db.from('site_settings').select('*').eq('id', true).single();
  if (error || !data) throw new Error('Genel bilgiler okunamadı.');
  return (
    <section className="panel-card">
      <h1>Genel Bilgiler</h1>
      <SettingsForm
        initial={{
          clinicName: data.clinic_name,
          heroTitle: data.hero_title,
          heroSubtitle: data.hero_subtitle,
          phoneDisplay: data.phone_display,
          phoneE164: data.phone_e164,
          address: data.address,
          mapsUrl: data.maps_url,
          instagramUrl: data.instagram_url ?? '',
          youtubeUrl: data.youtube_url ?? '',
        }}
      />
    </section>
  );
}
