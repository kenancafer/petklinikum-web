import type { HHMM, ISODate, OpeningHour, SpecialHour } from '@/lib/content/types';
import { TR_DAY_NAMES, TR_MONTH_NAMES, addDays, dayOfWeekOf, istanbulParts } from '@/lib/time/istanbul';

type DayHours = { isClosed: boolean; opensAt: HHMM | null; closesAt: HHMM | null; special: SpecialHour | null };

const toMinutes = (t: HHMM) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const range = (o: HHMM, c: HHMM) => `${o}–${c}`;

export function hoursForDate(date: ISODate, weekly: OpeningHour[], special: SpecialHour[]): DayHours {
  // Aynı tarihi kapsayan birden çok özel gün varsa startDate'i en geç olan kazanır.
  let match: SpecialHour | null = null;
  for (const s of special) {
    if (s.startDate <= date && date <= s.endDate && (!match || s.startDate > match.startDate)) match = s;
  }
  const src = match ?? weekly.find((h) => h.dayOfWeek === dayOfWeekOf(date)) ?? null;
  if (!src || src.isClosed || !src.opensAt || !src.closesAt) {
    return { isClosed: true, opensAt: null, closesAt: null, special: match };
  }
  return { isClosed: false, opensAt: src.opensAt, closesAt: src.closesAt, special: match };
}

export function getOpenStatus(now: Date, weekly: OpeningHour[], special: SpecialHour[]): { isOpen: boolean; label: string } {
  const { date, minutes } = istanbulParts(now);
  const today = hoursForDate(date, weekly, special);
  if (!today.isClosed && minutes >= toMinutes(today.opensAt!) && minutes < toMinutes(today.closesAt!)) {
    return { isOpen: true, label: `Şu an açık · Kapanış ${today.closesAt}` };
  }
  if (!today.isClosed && minutes < toMinutes(today.opensAt!)) {
    return { isOpen: false, label: `Şu an kapalı · Açılış ${today.opensAt}` };
  }
  for (let i = 1; i <= 14; i++) {
    const d = addDays(date, i);
    const h = hoursForDate(d, weekly, special);
    if (h.isClosed) continue;
    const when = i === 1 ? 'yarın' : TR_DAY_NAMES[dayOfWeekOf(d)];
    return { isOpen: false, label: `Şu an kapalı · Açılış ${when} ${h.opensAt}` };
  }
  return { isOpen: false, label: 'Şu an kapalı' };
}

export function summarizeWeeklyHours(weekly: OpeningHour[]): string {
  const days = [...weekly].sort((a, b) => a.dayOfWeek - b.dayOfWeek).map((h) => ({
    day: h.dayOfWeek,
    range: h.isClosed || !h.opensAt || !h.closesAt ? null : range(h.opensAt, h.closesAt),
  }));
  const counts = new Map<string, number>();
  for (const d of days) if (d.range) counts.set(d.range, (counts.get(d.range) ?? 0) + 1);
  if (counts.size === 0) return 'Kapalı';
  let common = '';
  let best = 0;
  for (const [r, n] of counts) {
    if (n > best) { common = r; best = n; }
  }
  const others = days.filter((d) => d.range !== common).map((d) => `${TR_DAY_NAMES[d.day]} ${d.range ?? 'kapalı'}`);
  const anyClosed = days.some((d) => d.range === null);
  const prefix = anyClosed ? '' : 'Her gün açık · ';
  return `${prefix}${common}${others.length ? ` (${others.join(', ')})` : ''}`;
}

function formatDateRange(start: ISODate, end: ISODate): string {
  const [, sm, sd] = start.split('-').map(Number);
  const [, em, ed] = end.split('-').map(Number);
  if (start === end) return `${sd} ${TR_MONTH_NAMES[sm - 1]}`;
  if (start.slice(0, 7) === end.slice(0, 7)) return `${sd}–${ed} ${TR_MONTH_NAMES[sm - 1]}`;
  return `${sd} ${TR_MONTH_NAMES[sm - 1]} – ${ed} ${TR_MONTH_NAMES[em - 1]}`;
}

export function upcomingSpecialNotice(now: Date, special: SpecialHour[], withinDays = 7): string | null {
  const { date } = istanbulParts(now);
  const limit = addDays(date, withinDays);
  const next = special
    .filter((s) => s.endDate >= date && s.startDate <= limit)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  if (!next) return null;
  const detail = next.isClosed || !next.opensAt || !next.closesAt ? 'Kapalı' : range(next.opensAt, next.closesAt);
  return `${formatDateRange(next.startDate, next.endDate)}: ${detail}${next.note ? ` (${next.note})` : ''}`;
}
