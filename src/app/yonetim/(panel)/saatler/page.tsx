import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { istanbulParts } from '@/lib/time/istanbul';
import { SpecialHoursList, type SpecialRow } from './SpecialHoursList';
import { WeeklyHoursForm, type DayValues } from './WeeklyHoursForm';

export const dynamic = 'force-dynamic';

const hhmm = (t: string | null) => (t ? t.slice(0, 5) : '');

export default async function Page() {
  await requireUser();
  const db = await createServerSupabase();
  const [hours, special] = await Promise.all([
    db.from('opening_hours').select('*').order('day_of_week'),
    db.from('special_hours').select('*'),
  ]);
  if (hours.error || !hours.data) throw new Error('Çalışma saatleri okunamadı.');
  if (special.error || !special.data) throw new Error('Özel günler okunamadı.');

  const week: DayValues[] = Array.from({ length: 7 }, (_, d) => {
    const r = hours.data.find((h) => h.day_of_week === d);
    return { opensAt: hhmm(r?.opens_at ?? null), closesAt: hhmm(r?.closes_at ?? null), isClosed: r?.is_closed ?? false };
  });

  const today = istanbulParts(new Date()).date;
  const toRow = (s: (typeof special.data)[number]): SpecialRow => ({
    id: s.id, startDate: s.start_date, endDate: s.end_date, isClosed: s.is_closed,
    opensAt: hhmm(s.opens_at), closesAt: hhmm(s.closes_at), note: s.note ?? '', past: s.end_date < today,
  });
  // Güncel/yaklaşanlar en yakın tarihten başlar; geçmişler en son bitenden başlayarak altta.
  const upcoming = special.data.filter((s) => s.end_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const past = special.data.filter((s) => s.end_date < today).sort((a, b) => b.end_date.localeCompare(a.end_date));

  return (
    <>
      <section className="panel-card">
        <h1>Çalışma Saatleri</h1>
        <WeeklyHoursForm initial={week} />
      </section>
      <section className="panel-card" style={{ marginTop: 24 }}>
        <h2>Özel günler</h2>
        <SpecialHoursList rows={[...upcoming, ...past].map(toRow)} />
      </section>
    </>
  );
}
