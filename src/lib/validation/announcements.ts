import { z } from 'zod';
import { istanbulLocalToISO } from '@/lib/time/istanbul';

const LOCAL_MSG = 'Geçerli bir tarih ve saat girin.';
const ORDER_MSG = 'Bitiş, başlangıçtan sonra olmalı.';
const PAIR_MSG = 'Buton için hem yazı hem bağlantı girin.';
const URL_MSG = 'Bağlantı https:// veya tel: ile başlamalı.';

const trimmed = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const emptyToNull = (v: unknown) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

/** datetime-local değeri: "YYYY-MM-DDTHH:MM", gerçek bir tarih olmalı. */
const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, LOCAL_MSG)
  .refine((s) => !Number.isNaN(Date.parse(`${s}:00+03:00`)) && new Date(`${s.slice(0, 10)}T00:00:00Z`).toISOString().startsWith(s.slice(0, 10)), LOCAL_MSG);

/** Yalnızca `https://…` (geçerli URL) ya da `tel:` + (başta +) rakam/boşluk kabul edilir. */
export function isSafeButtonUrl(url: string): boolean {
  if (/^tel:/i.test(url)) return /^tel:\+?(?=[\d ]*\d)[\d ]+$/i.test(url);
  if (!/^https:\/\//i.test(url)) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

const fields = {
  message: z.preprocess(
    trimmed,
    z.string().min(3, 'Duyuru metni en az 3 karakter olmalı.').max(160, 'Duyuru metni en fazla 160 karakter olabilir.'),
  ),
  startsLocal: localDateTime,
  endsLocal: localDateTime,
  buttonLabel: z.preprocess(emptyToNull, z.string().max(40, 'Buton yazısı en fazla 40 karakter olabilir.').nullable()),
  buttonUrl: z.preprocess(emptyToNull, z.string().max(500, 'Bağlantı çok uzun.').nullable()),
};

type Parsed = { startsLocal: string; endsLocal: string; buttonLabel: string | null; buttonUrl: string | null };

function check(v: Parsed, ctx: z.RefinementCtx) {
  if (v.startsLocal && v.endsLocal && v.endsLocal <= v.startsLocal) {
    ctx.addIssue({ code: 'custom', path: ['endsLocal'], message: ORDER_MSG });
  }
  if (v.buttonLabel && !v.buttonUrl) ctx.addIssue({ code: 'custom', path: ['buttonUrl'], message: PAIR_MSG });
  if (!v.buttonLabel && v.buttonUrl) ctx.addIssue({ code: 'custom', path: ['buttonLabel'], message: PAIR_MSG });
  if (v.buttonUrl && !isSafeButtonUrl(v.buttonUrl)) ctx.addIssue({ code: 'custom', path: ['buttonUrl'], message: URL_MSG });
}

function toStored<T extends Parsed>({ startsLocal, endsLocal, ...rest }: T) {
  return { ...rest, startsAt: istanbulLocalToISO(startsLocal), endsAt: istanbulLocalToISO(endsLocal) };
}

export const announcementSchema = z.object(fields).superRefine(check).transform(toStored);
export const announcementUpdateSchema = z.object({ id: z.string().uuid(), ...fields }).superRefine(check).transform(toStored);
export const deleteAnnouncementSchema = z.object({ id: z.string().uuid() });
