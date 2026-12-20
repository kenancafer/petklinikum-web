import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const requireUser = vi.fn();
const revalidatePath = vi.fn();
vi.mock('@/lib/auth', () => ({ requireUser: () => requireUser() }));
vi.mock('@/lib/supabase/server', () => ({ createServerSupabase: async () => ({ fake: 'db' }) }));
vi.mock('next/cache', () => ({ revalidatePath: (p: string) => revalidatePath(p) }));

import { panelAction } from '@/lib/panel/action';

const schema = z.object({ title: z.string().min(1, 'Başlık gerekli.') });
const fd = (o: Record<string, string>) => {
  const f = new FormData();
  Object.entries(o).forEach(([k, v]) => f.append(k, v));
  return f;
};

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue({ id: 'u1' });
  revalidatePath.mockReset().mockImplementation(() => {});
});

describe('panelAction', () => {
  it('geçerli veri: yazar, "/" yenilenir, ok', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const r = await panelAction(schema, write)(null, fd({ title: 'A' }));
    expect(r).toEqual({ ok: true, message: 'Kaydedildi. Değişiklik birkaç saniye içinde sitede.' });
    expect(write).toHaveBeenCalledWith({ title: 'A' }, { fake: 'db' });
    expect(revalidatePath).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith('/');
  });

  it('write uyarı döndürürse eklenir', async () => {
    const r = await panelAction(schema, async () => ({ warning: 'Dikkat' }))(null, fd({ title: 'A' }));
    expect(r).toMatchObject({ ok: true, warning: 'Dikkat' });
  });

  it('geçersiz veri: write çağrılmaz, fieldErrors dolu, $ACTION_ anahtarları atılır', async () => {
    const write = vi.fn();
    const r = await panelAction(schema.strict(), write)(null, fd({ title: '', $ACTION_ID_x: '1' }));
    expect(write).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(r).toEqual({ ok: false, message: 'Lütfen işaretli alanları düzeltin.', fieldErrors: { title: 'Başlık gerekli.' }, values: { title: '' } });
  });

  it('doğrulama hatasında values döner ($ACTION_ ve File hariç)', async () => {
    const f = fd({ title: '', note: 'x', $ACTION_ID_x: '1' });
    f.append('file', new File(['a'], 'a.txt'));
    const r = await panelAction(schema.passthrough(), vi.fn())(null, f);
    expect(r).toMatchObject({ ok: false, values: { title: '', note: 'x' } });
    expect(Object.keys((r as { values: object }).values)).toEqual(['title', 'note']);
  });

  it('DB hatasında values döner', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await panelAction(schema, async () => { throw new Error('db'); })(null, fd({ title: 'A' }));
    expect(r).toMatchObject({ ok: false, values: { title: 'A' } });
    spy.mockRestore();
  });

  it('revalidatePath hatası: ok + uyarı', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    revalidatePath.mockImplementation(() => { throw new Error('rv'); });
    const r = await panelAction(schema, async () => {})(null, fd({ title: 'A' }));
    expect(r).toMatchObject({ ok: true, warning: 'Kaydedildi ama sitenin yenilenmesi gecikebilir.' });
    spy.mockRestore();
  });

  it('kök zod hatası fieldErrors._form altına girer', async () => {
    const s = z.object({ a: z.string() }).refine(() => false, 'Genel hata.');
    const r = await panelAction(s, vi.fn())(null, fd({ a: 'x' }));
    expect(r).toMatchObject({ ok: false, fieldErrors: { _form: 'Genel hata.' } });
  });

  it('write hata fırlatırsa genel hata mesajı', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await panelAction(schema, async () => { throw new Error('db'); })(null, fd({ title: 'A' }));
    expect(r).toEqual({ ok: false, message: 'Kaydedilemedi. Lütfen tekrar deneyin.', values: { title: 'A' } });
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('requireUser yönlendirmesi yutulmaz; write çağrılmaz', async () => {
    const { redirect } = await import('next/navigation');
    requireUser.mockImplementation(() => redirect('/yonetim/giris'));
    const write = vi.fn();
    await expect(panelAction(schema, write)(null, fd({ title: 'A' }))).rejects.toMatchObject({
      digest: expect.stringContaining('NEXT_REDIRECT'),
    });
    expect(write).not.toHaveBeenCalled();
  });

  it('write içindeki yönlendirme de yayılır', async () => {
    const { redirect } = await import('next/navigation');
    await expect(
      panelAction(schema, async () => { redirect('/x'); })(null, fd({ title: 'A' })),
    ).rejects.toMatchObject({ digest: expect.stringContaining('NEXT_REDIRECT') });
  });
});
