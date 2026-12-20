import { z } from 'zod';

const ORDER_MSG = 'Kapanış saati açılıştan sonra olmalı.';
const TIME_MSG = 'Geçerli bir saat girin.';
const MISSING_MSG = 'Saati girin.';

/** Boş/eksik → ''. "HH:MM" (ya da "HH:MM:SS") → "HH:MM". */
const timeField = z.preprocess(
  (v) => (typeof v === 'string' ? v.trim().slice(0, 5) : ''),
  z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, TIME_MSG),
);
/** İşaretsiz onay kutusu FormData'da yoktur: 'on' → true, eksik → false. */
const checkbox = z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean());

/** Açık bir kayıt için açılış/kapanış kurallarını denetler; hataları ilgili alana yazar. */
function checkTimes(
  ctx: z.RefinementCtx,
  opensAt: string,
  closesAt: string,
  opensPath: string,
  closesPath: string,
) {
  if (!opensAt) ctx.addIssue({ code: 'custom', path: [opensPath], message: MISSING_MSG });
  if (!closesAt) ctx.addIssue({ code: 'custom', path: [closesPath], message: MISSING_MSG });
  if (opensAt && closesAt && opensAt >= closesAt) ctx.addIssue({ code: 'custom', path: [closesPath], message: ORDER_MSG });
}

export type WeeklyHourRow = { dayOfWeek: number; opensAt: string | null; closesAt: string | null; isClosed: boolean };

type Week = Record<string, string | boolean>;
const weekShape: Record<string, z.ZodTypeAny> = {};
for (let d = 0; d < 7; d++) {
  weekShape[`d${d}_opensAt`] = timeField;
  weekShape[`d${d}_closesAt`] = timeField;
  weekShape[`d${d}_isClosed`] = checkbox;
}

export const weeklyHoursSchema = z
  .object(weekShape)
  .superRefine((raw, ctx) => {
    const v = raw as Week;
    for (let d = 0; d < 7; d++) {
      if (v[`d${d}_isClosed`]) continue;
      checkTimes(ctx, v[`d${d}_opensAt`] as string, v[`d${d}_closesAt`] as string, `d${d}_opensAt`, `d${d}_closesAt`);
    }
  })
  .transform((raw): WeeklyHourRow[] => {
    const v = raw as Week;
    return Array.from({ length: 7 }, (_, d) => {
      const isClosed = Boolean(v[`d${d}_isClosed`]);
      return {
        dayOfWeek: d,
        opensAt: isClosed ? null : (v[`d${d}_opensAt`] as string),
        closesAt: isClosed ? null : (v[`d${d}_closesAt`] as string),
        isClosed,
      };
    });
  });

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Geçerli bir tarih girin.')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Geçerli bir tarih girin.');

export const specialHourSchema = z
  .object({
    id: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.string().uuid().optional()),
    startDate: isoDate,
    endDate: isoDate,
    isClosed: checkbox,
    opensAt: timeField,
    closesAt: timeField,
    note: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null),
      z.string().max(100, 'Not en fazla 100 karakter olabilir.').nullable(),
    ),
  })
  .superRefine((v, ctx) => {
    if (v.endDate < v.startDate) ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'Bitiş tarihi başlangıçtan önce olamaz.' });
    if (!v.isClosed) checkTimes(ctx, v.opensAt, v.closesAt, 'opensAt', 'closesAt');
  })
  .transform((v) => ({
    ...v,
    opensAt: v.isClosed ? null : v.opensAt,
    closesAt: v.isClosed ? null : v.closesAt,
  }));

export const deleteSpecialHourSchema = z.object({ id: z.string().uuid() });
