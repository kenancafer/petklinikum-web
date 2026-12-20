import 'server-only';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { requireUser } from '@/lib/auth';
import { createServerSupabase } from '@/lib/supabase/server';

export type ActionResult =
  | { ok: true; message: string; warning?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

/**
 * Ortak kaydetme kalıbı: oturum → doğrulama → yazma → yenileme.
 * Sunucu eylemleri her yerden POST ile erişilebilir olduğu için oturum denetimi burada yapılır.
 */
export function panelAction<S extends z.ZodTypeAny>(
  schema: S,
  write: (data: z.infer<S>, db: SupabaseClient) => Promise<{ warning?: string } | void>,
): (prev: ActionResult | null, fd: FormData) => Promise<ActionResult> {
  return async (_prev, fd) => {
    await requireUser(); // oturum yoksa yönlendirme fırlatır; yutulmaz

    const raw = Object.fromEntries([...fd.entries()].filter(([k]) => !k.startsWith('$ACTION_')));
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.');
        if (key && !(key in fieldErrors)) fieldErrors[key] = issue.message;
      }
      return { ok: false, message: 'Lütfen işaretli alanları düzeltin.', fieldErrors };
    }

    let warning: string | undefined;
    try {
      const db = await createServerSupabase();
      const res = await write(parsed.data, db);
      warning = res?.warning;
      revalidatePath('/');
    } catch (err) {
      unstable_rethrow(err);
      console.error('[panelAction]', err);
      return { ok: false, message: 'Kaydedilemedi. Lütfen tekrar deneyin.' };
    }
    return { ok: true, message: 'Kaydedildi. Değişiklik birkaç saniye içinde sitede.', ...(warning ? { warning } : {}) };
  };
}
