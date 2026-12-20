import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadEnv } from 'vite';

// Yerel anahtarlar .env.test.local içinde (git dışı): `npx supabase status -o env`
const env = loadEnv('test', process.cwd(), '');
const url = env.SUPABASE_URL ?? env.API_URL;
const anonKey = env.SUPABASE_ANON_KEY ?? env.ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SERVICE_ROLE_KEY;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

const anon = createClient(url, anonKey, opts);
const admin = createClient(url, serviceKey, opts);

const PUBLIC_TABLES = ['site_settings', 'opening_hours', 'special_hours', 'service_groups', 'services', 'gallery_images', 'announcements'];
const ann = { message: 'x', starts_at: '2027-01-01T00:00:00+03:00', ends_at: '2027-01-02T00:00:00+03:00' };

describe('Supabase RLS ve seed', () => {
  it('anon herkese açık tabloları okuyabilir', async () => {
    for (const t of PUBLIC_TABLES) expect((await anon.from(t).select('*').limit(1)).error, t).toBeNull();
  });

  it('anon yazamaz', async () => {
    const { error } = await anon.from('announcements').insert(ann);
    expect(error).not.toBeNull();
  });

  it('anon güncelleyemez ve silemez (etkilenen satır yok)', async () => {
    const upd = await anon.from('opening_hours').update({ is_closed: true }).eq('day_of_week', 0).select();
    expect(upd.data ?? []).toHaveLength(0);
    const del = await anon.from('services').delete().neq('title', '').select();
    expect(del.data ?? []).toHaveLength(0);
    expect((await anon.from('services').select('*')).data).toHaveLength(11);
  });

  describe('giriş yapmış kullanıcı', () => {
    const email = `rls-test-${Date.now()}@example.test`;
    const password = `Pw-${Math.random().toString(36).slice(2)}-Aa1!`;
    let userId = '';
    const authed = createClient(url, anonKey, opts);

    beforeAll(async () => {
      const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      expect(error).toBeNull();
      userId = data.user!.id;
      const { error: signErr } = await authed.auth.signInWithPassword({ email, password });
      expect(signErr).toBeNull();
    });
    afterAll(async () => {
      if (userId) await admin.auth.admin.deleteUser(userId);
    });

    it('yazabilir', async () => {
      const ins = await authed.from('announcements').insert(ann).select().single();
      expect(ins.error).toBeNull();
      const del = await authed.from('announcements').delete().eq('id', ins.data!.id).select();
      expect(del.error).toBeNull();
      expect(del.data).toHaveLength(1);
    });

    it('gallery kovasına yükleyip silebilir', async () => {
      const up = await authed.storage.from('gallery').upload('rls-test.txt', new Blob(['x']), { upsert: true });
      expect(up.error).toBeNull();
      const rm = await authed.storage.from('gallery').remove(['rls-test.txt']);
      expect(rm.error).toBeNull();
      expect(rm.data).toHaveLength(1);
    });

    it('bitişi başlangıçtan önce olan duyuru veritabanında reddedilir', async () => {
      const { error } = await authed.from('announcements').insert({ ...ann, ends_at: ann.starts_at });
      expect(error).not.toBeNull();
    });
  });

  it('anon gallery kovasına yükleyemez', async () => {
    expect((await anon.storage.from('gallery').upload('x.txt', new Blob(['x']))).error).not.toBeNull();
  });

  it('gallery kovası herkese açık', async () => {
    const { data } = await admin.storage.getBucket('gallery');
    expect(data?.public).toBe(true);
  });

  it('seed: 7 gün saat, 3 grup, 11 hizmet', async () => {
    expect((await anon.from('opening_hours').select('*')).data).toHaveLength(7);
    expect((await anon.from('service_groups').select('*')).data).toHaveLength(3);
    expect((await anon.from('services').select('*')).data).toHaveLength(11);
  });
});
