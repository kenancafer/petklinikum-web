import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import type { IconKey } from '@/lib/content/types';
import { ServiceList, type GroupRows } from './ServiceList';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requireUser();
  const db = await createServerSupabase();
  const [groups, services] = await Promise.all([
    db.from('service_groups').select('id, name, sort_order').order('sort_order'),
    db.from('services').select('id, group_id, title, description, icon, sort_order, is_visible').order('sort_order'),
  ]);
  if (groups.error || services.error || !groups.data || !services.data) throw new Error('Hizmetler okunamadı.');
  const rows: GroupRows[] = groups.data.map((g) => ({
    id: g.id,
    name: g.name,
    services: services.data
      .filter((s) => s.group_id === g.id)
      .map((s) => ({
        id: s.id, groupId: s.group_id, title: s.title, description: s.description, icon: s.icon as IconKey, isVisible: s.is_visible,
      })),
  }));
  return (
    <section className="panel-card">
      <h1>Hizmetler</h1>
      <ServiceList groups={rows} />
    </section>
  );
}
