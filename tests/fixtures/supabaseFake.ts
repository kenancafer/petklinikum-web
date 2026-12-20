import type { SupabaseClient } from '@supabase/supabase-js';

export type TableResult = { data: unknown; error: { message: string } | null };

/** from(t).select().order()/limit() zincirini taklit eder; zincir await edilebilir. */
export function fakeClient(tables: Record<string, TableResult>): SupabaseClient {
  const from = (table: string) => {
    const result = tables[table] ?? { data: null, error: { message: `unknown table ${table}` } };
    const chain: Record<string, unknown> = {
      select: () => chain,
      order: () => chain,
      limit: () => chain,
      then: (resolve: (v: TableResult) => unknown, reject?: (e: unknown) => unknown) => Promise.resolve(result).then(resolve, reject),
    };
    return chain;
  };
  const storage = {
    from: (bucket: string) => ({ getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${bucket}/${path}` } }) }),
  };
  return { from, storage } as unknown as SupabaseClient;
}
