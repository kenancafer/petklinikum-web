'use server';

import { unstable_rethrow } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { findOverlaps } from '@/lib/announcements/announcements';
import type { Announcement } from '@/lib/content/types';
import { InvalidInput, panelAction } from '@/lib/panel/action';
import { announcementSchema, announcementUpdateSchema, deleteAnnouncementSchema } from '@/lib/validation/announcements';

const OVERLAP_WARNING = 'Bu tarihlerde başka bir duyuru da var; sitede başlangıcı en yeni olan gösterilir.';

type Candidate = { id: string; startsAt: string; endsAt: string };

const NOT_FOUND = 'Duyuru bulunamadı. Sayfayı yenileyin.';

/** Kayıt yazıldıktan sonra çalışır: burada hata olsa da kayıt başarılıdır, tekrar denemeye gerek yoktur. */
async function safeOverlapWarning(db: SupabaseClient, candidate: Candidate): Promise<{ warning?: string }> {
  try {
    return await overlapWarning(db, candidate);
  } catch (err) {
    unstable_rethrow(err);
    console.error('[announcements] çakışma kontrolü', err);
    return { warning: 'Kaydedildi ama çakışma kontrol edilemedi.' };
  }
}

/** Kaydı engellemez; çakışma varsa uyarı metni döner. */
async function overlapWarning(db: SupabaseClient, candidate: Candidate): Promise<{ warning?: string }> {
  const { data, error } = await db.from('announcements').select('id, message, button_label, button_url, starts_at, ends_at, created_at');
  if (error) throw error;
  const others: Announcement[] = (data ?? []).map((r) => ({
    id: r.id, message: r.message, buttonLabel: r.button_label, buttonUrl: r.button_url,
    startsAt: r.starts_at, endsAt: r.ends_at, createdAt: r.created_at,
  }));
  return findOverlaps(others, candidate).length > 0 ? { warning: OVERLAP_WARNING } : {};
}

export const createAnnouncement = panelAction(announcementSchema, async (d, db) => {
  const { data, error } = await db
    .from('announcements')
    .insert({ message: d.message, button_label: d.buttonLabel, button_url: d.buttonUrl, starts_at: d.startsAt, ends_at: d.endsAt })
    .select('id')
    .single();
  if (error) throw error;
  return safeOverlapWarning(db, { id: data.id, startsAt: d.startsAt, endsAt: d.endsAt });
});

export const updateAnnouncement = panelAction(announcementUpdateSchema, async (d, db) => {
  const { data, error } = await db
    .from('announcements')
    .update({ message: d.message, button_label: d.buttonLabel, button_url: d.buttonUrl, starts_at: d.startsAt, ends_at: d.endsAt })
    .eq('id', d.id)
    .select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new InvalidInput(NOT_FOUND);
  return safeOverlapWarning(db, { id: d.id, startsAt: d.startsAt, endsAt: d.endsAt });
});

export const deleteAnnouncement = panelAction(deleteAnnouncementSchema, async ({ id }, db) => {
  const { data, error } = await db.from('announcements').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) throw new InvalidInput(NOT_FOUND);
});
