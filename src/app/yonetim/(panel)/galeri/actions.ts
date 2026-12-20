'use server';

import { z } from 'zod';
import { InvalidInput, panelCall, type ActionResult } from '@/lib/panel/action';

const PATH_RE = /^\d{4}\/[0-9a-f-]{36}\.webp$/;
const dim = z.number().int().positive().max(2000);
const registerSchema = z.object({
  storagePath: z.string().regex(PATH_RE),
  altText: z.string().trim().max(150),
  width: dim,
  height: dim,
});
const idSchema = z.string().uuid();
const altSchema = z.string().trim().max(150, 'Açıklama en fazla 150 karakter olabilir.');

export async function registerImage(input: {
  storagePath: string; altText: string; width: number; height: number;
}): Promise<ActionResult> {
  return panelCall(async (db) => {
    const p = registerSchema.safeParse(input);
    if (!p.success) throw new InvalidInput('Geçersiz fotoğraf bilgisi.');
    const { storagePath, altText, width, height } = p.data;
    const [folder, name] = storagePath.split('/');
    const listed = await db.storage.from('gallery').list(folder, { search: name, limit: 5 });
    if (listed.error) throw listed.error;
    if (!listed.data?.some((f) => f.name === name)) throw new InvalidInput('Yüklenen dosya bulunamadı.');
    const { data: last, error: readError } = await db
      .from('gallery_images').select('sort_order').order('sort_order', { ascending: false }).limit(1);
    if (readError) throw readError;
    const sortOrder = last && last.length ? (last[0].sort_order as number) + 1 : 0;
    const { error } = await db.from('gallery_images').insert({
      storage_path: storagePath, alt_text: altText, width, height, sort_order: sortOrder,
    });
    if (error) throw error;
  });
}

export async function updateAltText(id: string, altText: string): Promise<ActionResult> {
  return panelCall(async (db) => {
    const i = idSchema.safeParse(id);
    const a = altSchema.safeParse(altText);
    if (!i.success) throw new InvalidInput('Geçersiz istek.');
    if (!a.success) throw new InvalidInput(a.error.issues[0].message);
    const { data, error } = await db.from('gallery_images').update({ alt_text: a.data }).eq('id', i.data).select('id');
    if (error) throw error;
    if (!data?.length) throw new InvalidInput('Fotoğraf bulunamadı. Sayfayı yenileyin.');
  });
}

export async function deleteImage(id: string): Promise<ActionResult> {
  return panelCall(async (db) => {
    const i = idSchema.safeParse(id);
    if (!i.success) throw new InvalidInput('Geçersiz istek.');
    const { data: row, error: readError } = await db
      .from('gallery_images').select('storage_path').eq('id', i.data).maybeSingle();
    if (readError) throw readError;
    if (!row) throw new InvalidInput('Fotoğraf bulunamadı. Sayfayı yenileyin.');
    // Önce satır silinir (site artık göstermez); depolama nesnesi sonra. Nesne silinemezse yalnızca yetim dosya kalır.
    const { data: deleted, error } = await db.from('gallery_images').delete().eq('id', i.data).select('id');
    if (error) throw error;
    if (!deleted?.length) throw new InvalidInput('Fotoğraf bulunamadı. Sayfayı yenileyin.');
    const removed = await db.storage.from('gallery').remove([row.storage_path as string]);
    if (removed.error) console.error('[deleteImage] depolama nesnesi silinemedi', removed.error);
  });
}

export async function reorderImages(orderedIds: string[]): Promise<ActionResult> {
  return panelCall(async (db) => {
    const STALE = 'Liste güncel değil. Sayfayı yenileyin.';
    const p = z.array(z.string().uuid()).max(500).safeParse(orderedIds);
    if (!p.success) throw new InvalidInput('Geçersiz istek.');
    const { data, error: readError } = await db.from('gallery_images').select('id');
    if (readError) throw readError;
    const current = new Set((data ?? []).map((r) => r.id as string));
    const given = new Set(p.data);
    if (given.size !== p.data.length || given.size !== current.size || !p.data.every((id) => current.has(id))) {
      throw new InvalidInput(STALE);
    }
    const results = await Promise.all(
      p.data.map((id, index) => db.from('gallery_images').update({ sort_order: index }).eq('id', id)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  });
}
