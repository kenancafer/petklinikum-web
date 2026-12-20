import { describe, expect, it } from 'vitest';
import { addDays, istanbulLocalToISO, isoToIstanbulLocal, istanbulParts } from '@/lib/time/istanbul';
import { getOpenStatus, hoursForDate, summarizeWeeklyHours, upcomingSpecialNotice } from '@/lib/hours/hours';
import type { DayOfWeek, OpeningHour, SpecialHour } from '@/lib/content/types';

const WEEKLY: OpeningHour[] = ([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((d) => ({
  dayOfWeek: d,
  opensAt: d === 6 ? '09:00' : '08:30',
  closesAt: d === 6 ? '21:00' : '22:00',
  isClosed: false,
}));

const at = (iso: string) => new Date(iso);

describe('hours', () => {
  it('Istanbul parçaları cihaz saat diliminden bağımsız', () => {
    expect(istanbulParts(at('2027-06-14T20:30:00Z'))).toEqual({ date: '2027-06-14', dayOfWeek: 0, minutes: 23 * 60 + 30 });
    expect(istanbulParts(at('2027-06-13T22:30:00Z')).date).toBe('2027-06-14'); // UTC'de pazar, Istanbul'da pazartesi
  });
  it('yerel → ISO', () => expect(istanbulLocalToISO('2027-06-15T09:00')).toBe('2027-06-15T09:00:00+03:00'));
  it('ISO → yerel', () => {
    expect(isoToIstanbulLocal('2027-06-15T09:00:00+03:00')).toBe('2027-06-15T09:00');
    expect(isoToIstanbulLocal('2027-06-14T21:00:00Z')).toBe('2027-06-15T00:00');
  });
  it('addDays ay sınırını aşar', () => {
    expect(addDays('2027-06-30', 3)).toBe('2027-07-03');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
  it('açık, kapanış saatini söyler', () =>
    expect(getOpenStatus(at('2027-06-14T10:00:00+03:00'), WEEKLY, [])).toEqual({ isOpen: true, label: 'Şu an açık · Kapanış 22:00' }));
  it('kapanış dakikasında kapalı, yarın açılış', () =>
    expect(getOpenStatus(at('2027-06-14T22:00:00+03:00'), WEEKLY, [])).toEqual({ isOpen: false, label: 'Şu an kapalı · Açılış yarın 08:30' }));
  it('sabah erken, bugün açılış', () =>
    expect(getOpenStatus(at('2027-06-14T07:00:00+03:00'), WEEKLY, []).label).toBe('Şu an kapalı · Açılış 08:30'));
  it('cumartesi gece → pazar 09:00', () =>
    expect(getOpenStatus(at('2027-06-19T23:00:00+03:00'), WEEKLY, []).label).toBe('Şu an kapalı · Açılış yarın 09:00'));
  const BAYRAM: SpecialHour = { id: 'b', startDate: '2027-06-15', endDate: '2027-06-18', isClosed: true, opensAt: null, closesAt: null, note: 'Kurban Bayramı' };
  it('özel gün haftalığı ezer ve bir sonraki açılış atlanır', () =>
    expect(getOpenStatus(at('2027-06-16T12:00:00+03:00'), WEEKLY, [BAYRAM])).toEqual({ isOpen: false, label: 'Şu an kapalı · Açılış Cumartesi 08:30' }));
  it('özel saat', () => {
    const s: SpecialHour = { ...BAYRAM, isClosed: false, opensAt: '10:00', closesAt: '16:00', startDate: '2027-06-15', endDate: '2027-06-15' };
    expect(hoursForDate('2027-06-15', WEEKLY, [s])).toMatchObject({ isClosed: false, opensAt: '10:00', closesAt: '16:00' });
    expect(getOpenStatus(at('2027-06-15T17:00:00+03:00'), WEEKLY, [s]).isOpen).toBe(false);
  });
  it('çakışan özel günlerde startDate en geç olan kazanır', () => {
    const wide: SpecialHour = { ...BAYRAM, id: 'w', startDate: '2027-06-10', endDate: '2027-06-20', isClosed: true, note: null };
    const narrow: SpecialHour = { ...BAYRAM, id: 'n', startDate: '2027-06-15', endDate: '2027-06-15', isClosed: false, opensAt: '10:00', closesAt: '12:00', note: null };
    expect(hoursForDate('2027-06-15', WEEKLY, [wide, narrow]).special?.id).toBe('n');
    expect(hoursForDate('2027-06-16', WEEKLY, [wide, narrow]).special?.id).toBe('w');
  });
  it('özel gün dışında haftalık saat', () =>
    expect(hoursForDate('2027-06-14', WEEKLY, [BAYRAM])).toEqual({ isClosed: false, opensAt: '08:30', closesAt: '22:00', special: null }));
  it('haftalık özet', () => {
    expect(summarizeWeeklyHours(WEEKLY)).toBe('Her gün açık · 08:30–22:00 (Pazar 09:00–21:00)');
    const closedSun = WEEKLY.map((h) => (h.dayOfWeek === 6 ? { ...h, isClosed: true, opensAt: null, closesAt: null } : h));
    expect(summarizeWeeklyHours(closedSun)).toBe('08:30–22:00 (Pazar kapalı)');
  });
  it('özel gün bildirimi biçimleri', () => {
    expect(upcomingSpecialNotice(at('2027-06-10T12:00:00+03:00'), [BAYRAM])).toBe('15–18 Haziran: Kapalı (Kurban Bayramı)');
    expect(upcomingSpecialNotice(at('2027-06-01T12:00:00+03:00'), [BAYRAM])).toBeNull(); // 7 günden uzak
    expect(upcomingSpecialNotice(at('2027-06-19T12:00:00+03:00'), [BAYRAM])).toBeNull(); // geçmiş
    const cross: SpecialHour = { ...BAYRAM, startDate: '2027-06-30', endDate: '2027-07-02', note: null };
    expect(upcomingSpecialNotice(at('2027-06-28T12:00:00+03:00'), [cross])).toBe('30 Haziran – 2 Temmuz: Kapalı');
    const one: SpecialHour = { ...BAYRAM, startDate: '2027-06-15', endDate: '2027-06-15', isClosed: false, opensAt: '10:00', closesAt: '16:00', note: 'Arefe' };
    expect(upcomingSpecialNotice(at('2027-06-14T12:00:00+03:00'), [one])).toBe('15 Haziran: 10:00–16:00 (Arefe)');
  });
});
