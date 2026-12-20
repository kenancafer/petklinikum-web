import type { DayOfWeek, ISODate } from '@/lib/content/types';

const TZ = 'Europe/Istanbul';

export const TR_DAY_NAMES: readonly string[] = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const TR_MONTH_NAMES: readonly string[] = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const WEEKDAY_INDEX: Record<string, DayOfWeek> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function parts(instant: Date): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of partsFormat.formatToParts(instant)) out[p.type] = p.value;
  return out;
}

/** Verilen anın Europe/Istanbul'daki tarihi, haftanın günü (0 = Pazartesi) ve gün içi dakikası. */
export function istanbulParts(instant: Date): { date: ISODate; dayOfWeek: DayOfWeek; minutes: number } {
  const p = parts(instant);
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    dayOfWeek: WEEKDAY_INDEX[p.weekday],
    minutes: Number(p.hour) * 60 + Number(p.minute),
  };
}

/** "YYYY-MM-DDTHH:MM" (Istanbul yerel saati) → "YYYY-MM-DDTHH:MM:00+03:00". Türkiye'de yaz saati yok. */
export function istanbulLocalToISO(local: string): string {
  return `${local}:00+03:00`;
}

/** ISO zaman damgası → Istanbul yerel "YYYY-MM-DDTHH:MM" (panel formları için). */
export function isoToIstanbulLocal(iso: string): string {
  const p = parts(new Date(iso));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

function toUTC(date: ISODate): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(date: ISODate, n: number): ISODate {
  return new Date(toUTC(date) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Takvim tarihinin haftanın günü (0 = Pazartesi). */
export function dayOfWeekOf(date: ISODate): DayOfWeek {
  return ((new Date(toUTC(date)).getUTCDay() + 6) % 7) as DayOfWeek;
}
