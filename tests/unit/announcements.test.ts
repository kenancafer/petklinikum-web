import { expect, it } from 'vitest';
import type { Announcement } from '@/lib/content/types';
import { announcementStatus, findOverlaps, hasSafeButtonScheme, pruneForEmbed, selectActiveAnnouncement } from '@/lib/announcements/announcements';

const A = (id: string, s: string, e: string): Announcement => ({ id, message: id, buttonLabel: null, buttonUrl: null, startsAt: s, endsAt: e, createdAt: s });
const a1 = A('a1', '2027-06-01T00:00:00+03:00', '2027-06-30T00:00:00+03:00');
const a2 = A('a2', '2027-06-10T00:00:00+03:00', '2027-06-20T00:00:00+03:00');
it('aktif: başlangıcı en yeni olan', () => expect(selectActiveAnnouncement(new Date('2027-06-15T12:00:00+03:00'), [a1, a2])?.id).toBe('a2'));
it('bitiş anında artık aktif değil', () => expect(selectActiveAnnouncement(new Date('2027-06-30T00:00:00+03:00'), [a1])).toBeNull());
it('durumlar', () => {
  expect(announcementStatus(new Date('2027-05-01T00:00:00+03:00'), a1)).toBe('Planlandı');
  expect(announcementStatus(new Date('2027-06-02T00:00:00+03:00'), a1)).toBe('Yayında');
  expect(announcementStatus(new Date('2027-07-01T00:00:00+03:00'), a1)).toBe('Süresi doldu');
});
it('çakışma kendini saymaz', () => {
  expect(findOverlaps([a1, a2], a2).map(x => x.id)).toEqual(['a1']);
  expect(findOverlaps([a1], { id: 'n', startsAt: '2027-06-30T00:00:00+03:00', endsAt: '2027-07-05T00:00:00+03:00' })).toEqual([]);
});
it('gömme için geçmişi ayıklar', () => expect(pruneForEmbed(new Date('2027-06-25T00:00:00+03:00'), [a1, a2]).map(x => x.id)).toEqual(['a1']));
it.each([['https://a.com', true], ['HTTPS://a.com', true], ['tel:+905428386283', true], ['javascript:alert(1)', false], ['http://a.com', false], ['', false], [null, false]])(
  'buton linki şeması %s → %s', (u, ok) => expect(hasSafeButtonScheme(u)).toBe(ok));
