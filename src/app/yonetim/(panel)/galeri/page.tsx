import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { GalleryManager, type GalleryItem } from './GalleryManager';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await requireUser();
  const db = await createServerSupabase();
  const { data, error } = await db
    .from('gallery_images').select('id, storage_path, alt_text, width, height').order('sort_order').order('created_at');
  if (error || !data) throw new Error('Galeri okunamadı.');
  const items: GalleryItem[] = data.map((r) => ({
    id: r.id,
    altText: r.alt_text,
    url: db.storage.from('gallery').getPublicUrl(r.storage_path).data.publicUrl,
  }));
  return (
    <section className="panel-card">
      <h1>Galeri</h1>
      <GalleryManager items={items} />
    </section>
  );
}
