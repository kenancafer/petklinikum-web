'use server';

import type { SupabaseClient } from '@supabase/supabase-js';
import { InvalidInput, panelAction, panelCall, type ActionResult } from '@/lib/panel/action';
import { deleteServiceSchema, reorderSchema, serviceSchema, visibilitySchema } from '@/lib/validation/services';

/** Grubun sonundaki sıra numarası (max + 1). */
async function nextSortOrder(db: SupabaseClient, groupId: string): Promise<number> {
  const { data, error } = await db
    .from('services').select('sort_order').eq('group_id', groupId).order('sort_order', { ascending: false }).limit(1);
  if (error) throw error;
  return (data?.[0]?.sort_order ?? 0) + 1;
}

export const createService = panelAction(serviceSchema, async (d, db) => {
  const { error } = await db.from('services').insert({
    group_id: d.groupId,
    title: d.title,
    description: d.description,
    icon: d.icon,
    sort_order: await nextSortOrder(db, d.groupId),
    is_visible: true,
  });
  if (error) throw error;
});

export const updateService = panelAction(serviceSchema, async (d, db) => {
  if (!d.id) throw new Error('Hizmet kimliği eksik.');
  const { data: current, error: readError } = await db.from('services').select('group_id').eq('id', d.id).maybeSingle();
  if (readError) throw readError;
  if (!current) throw new InvalidInput('Hizmet bulunamadı. Sayfayı yenileyin.');
  const row: Record<string, unknown> = {
    title: d.title, description: d.description, icon: d.icon, group_id: d.groupId, updated_at: new Date().toISOString(),
  };
  // Başka bir gruba taşınan hizmet o grubun sonuna gider.
  if (current.group_id !== d.groupId) row.sort_order = await nextSortOrder(db, d.groupId);
  const { data, error } = await db.from('services').update(row).eq('id', d.id).select('id');
  if (error) throw error;
  if (!data?.length) throw new InvalidInput('Hizmet bulunamadı. Sayfayı yenileyin.');
});

export const deleteService = panelAction(deleteServiceSchema, async ({ id }, db) => {
  const { data, error } = await db.from('services').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new InvalidInput('Hizmet bulunamadı. Sayfayı yenileyin.');
});

export async function setServiceVisibility(id: string, visible: boolean): Promise<ActionResult> {
  return panelCall(async (db) => {
    const p = visibilitySchema.safeParse({ id, visible });
    if (!p.success) throw new InvalidInput('Geçersiz istek.');
    const { data, error } = await db
      .from('services').update({ is_visible: p.data.visible, updated_at: new Date().toISOString() }).eq('id', p.data.id).select('id');
    if (error) throw error;
    if (!data?.length) throw new InvalidInput('Hizmet bulunamadı. Sayfayı yenileyin.');
  });
}

export async function reorderServices(groupId: string, orderedIds: string[]): Promise<ActionResult> {
  return panelCall(async (db) => {
    const p = reorderSchema.safeParse({ groupId, orderedIds });
    if (!p.success || new Set(p.data.orderedIds).size !== p.data.orderedIds.length) throw new InvalidInput('Geçersiz istek.');
    const { data, error: readError } = await db.from('services').select('id').eq('group_id', p.data.groupId);
    if (readError) throw readError;
    const inGroup = new Set((data ?? []).map((r) => r.id as string));
    if (!p.data.orderedIds.every((id) => inGroup.has(id))) {
      throw new InvalidInput('Liste güncel değil. Sayfayı yenileyip tekrar deneyin.');
    }
    const results = await Promise.all(
      p.data.orderedIds.map((id, index) =>
        db.from('services').update({ sort_order: index }).eq('id', id).eq('group_id', p.data.groupId),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  });
}
