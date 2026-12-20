'use server';

import { InvalidInput, panelAction } from '@/lib/panel/action';
import { deleteSpecialHourSchema, specialHourSchema, weeklyHoursSchema } from '@/lib/validation/hours';

export const saveWeeklyHours = panelAction(weeklyHoursSchema, async (rows, db) => {
  const { error } = await db.from('opening_hours').upsert(
    rows.map((r) => ({ day_of_week: r.dayOfWeek, opens_at: r.opensAt, closes_at: r.closesAt, is_closed: r.isClosed })),
  );
  if (error) throw error;
});

export const upsertSpecialHour = panelAction(specialHourSchema, async (d, db) => {
  const row = {
    start_date: d.startDate, end_date: d.endDate, is_closed: d.isClosed,
    opens_at: d.opensAt, closes_at: d.closesAt, note: d.note,
  };
  if (d.id) {
    const { data, error } = await db.from('special_hours').update(row).eq('id', d.id).select('id');
    if (error) throw error;
    if (!data?.length) throw new InvalidInput('Özel gün bulunamadı. Sayfayı yenileyin.');
    return;
  }
  const { error } = await db.from('special_hours').insert(row);
  if (error) throw error;
});

export const deleteSpecialHour = panelAction(deleteSpecialHourSchema, async ({ id }, db) => {
  const { data, error } = await db.from('special_hours').delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new InvalidInput('Özel gün bulunamadı. Sayfayı yenileyin.');
});
