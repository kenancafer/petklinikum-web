import 'server-only';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';

export type ActionResult =
  | { ok: true; message: string; warning?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string>; values?: Record<string, string> };

/**
 * Ortak kaydetme kalıbı: oturum → doğrulama → yazma → yenileme.
 * Sunucu eylemleri her yerden POST ile erişilebilir olduğu için oturum denetimi burada yapılır.
 *
 * Kural: React 19 form tamamlanınca kontrolsüz alanları sıfırlar. Hata durumunda dönen `values`
 * girilen metinleri taşır; formlar `defaultValue={state?.values?.x ?? initial.x}` vermelidir.
 */
export function panelAction<S extends z.ZodTypeAny>(
  schema: S,
  /** supabase-js hata fırlatmaz; write içinde `if (error) throw error` yapın. */
  write: (data: z.infer<S>, db: SupabaseClient) => Promise<{ warning?: string } | void>,
): (prev: ActionResult | null, fd: FormData) => Promise<ActionResult> {
  return async (_prev, fd) => {
    await requireUser(); // oturum yoksa yönlendirme fırlatır; yutulmaz

    const raw = Object.fromEntries([...fd.entries()].filter(([k]) => !k.startsWith('$ACTION_')));
    const values: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (typeof v === 'string') values[k] = v;
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = issue.path.join('.') || '_form';
        if (!(k in fieldErrors)) fieldErrors[k] = issue.message;
      }
      return { ok: false, message: 'Lütfen işaretli alanları düzeltin.', fieldErrors, values };
    }

    let warning: string | undefined;
    try {
      const db = await createServerSupabase();
      const res = await write(parsed.data, db);
      warning = res?.warning;
    } catch (err) {
      unstable_rethrow(err);
      if (err instanceof InvalidInput) return { ok: false, message: err.message, values };
      console.error('[panelAction]', err);
      return { ok: false, message: 'Kaydedilemedi. Lütfen tekrar deneyin.', values };
    }
    return finishWrite(warning);
  };
}

/** Yazmadan sonra ana sayfayı yeniler ve başarı sonucunu üretir (panelAction ve panelCall ortak kullanır). */
function finishWrite(warning: string | undefined): ActionResult {
  try {
    revalidatePath('/');
  } catch (err) {
    unstable_rethrow(err);
    console.error('[panelAction] revalidate', err);
    warning = [warning, 'Kaydedildi ama sitenin yenilenmesi gecikebilir.'].filter(Boolean).join(' ');
  }
  return { ok: true, message: 'Kaydedildi. Değişiklik birkaç saniye içinde sitede.', ...(warning ? { warning } : {}) };
}

/**
 * FormData almayan eylemler (düz argümanlı) için aynı kalıp: oturum → yazma → yenileme.
 * Argüman doğrulaması `write` içinde zod ile yapılır; geçersiz argüman için `InvalidInput` fırlatın.
 */
export class InvalidInput extends Error {}

export async function panelCall(
  write: (db: SupabaseClient) => Promise<{ warning?: string } | void>,
): Promise<ActionResult> {
  await requireUser();
  let warning: string | undefined;
  try {
    const db = await createServerSupabase();
    const res = await write(db);
    warning = res?.warning;
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof InvalidInput) return { ok: false, message: err.message };
    console.error('[panelCall]', err);
    return { ok: false, message: 'Kaydedilemedi. Lütfen tekrar deneyin.' };
  }
  return finishWrite(warning);
}
