import { announcementStatus } from '@/lib/announcements/announcements';
import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { isoToIstanbulLocal } from '@/lib/time/istanbul';
import { AnnouncementManager, type AnnouncementRow } from './AnnouncementForm';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requireUser();
  const db = await createServerSupabase();
  const { data, error } = await db.from('announcements').select('*').order('starts_at', { ascending: false });
  if (error || !data) throw new Error('Duyurular okunamadı.');

  const now = new Date();
  const rows: AnnouncementRow[] = data.map((r) => ({
    id: r.id,
    message: r.message,
    buttonLabel: r.button_label ?? '',
    buttonUrl: r.button_url ?? '',
    startsLocal: isoToIstanbulLocal(r.starts_at),
    endsLocal: isoToIstanbulLocal(r.ends_at),
    status: announcementStatus(now, {
      id: r.id, message: r.message, buttonLabel: r.button_label, buttonUrl: r.button_url,
      startsAt: r.starts_at, endsAt: r.ends_at, createdAt: r.created_at,
    }),
  }));

  return (
    <section className="panel-card">
      <h1>Duyurular</h1>
      <AnnouncementManager rows={rows} />
    </section>
  );
}
