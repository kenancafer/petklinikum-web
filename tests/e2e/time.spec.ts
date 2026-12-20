import { expect, test } from '@playwright/test';
import { addAnnouncement, addSpecialHour, resetContent } from '../fixtures/db';

const BAYRAM = { startDate: '2027-06-15', endDate: '2027-06-18', isClosed: true, note: 'Kurban Bayramı' };

test.use({ timezoneId: 'America/New_York' });

test.beforeEach(async () => {
  await resetContent();
  await addAnnouncement({
    message: 'Yaz kampanyası başladı',
    startsAt: '2027-06-10T09:00:00+03:00',
    endsAt: '2027-06-12T09:00:00+03:00',
  });
  await addSpecialHour(BAYRAM);
});

test('duyuru zamanında görünür ve kaybolur', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-10T08:59:00+03:00'));
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Duyuru' })).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2027-06-10T09:01:00+03:00'));
  await page.reload();
  await expect(page.getByRole('region', { name: 'Duyuru' })).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-06-12T09:00:00+03:00'));
  await page.reload();
  await expect(page.getByRole('region', { name: 'Duyuru' })).toHaveCount(0);
});

test('açık/kapalı Istanbul saatine göre', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-14T21:30:00+03:00'));
  await page.goto('/');
  await expect(page.getByTestId('open-status')).toHaveText('Şu an açık · Kapanış 22:00');
});

test('yaklaşan bayram bildirimi', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-10T12:00:00+03:00'));
  await page.goto('/');
  await expect(page.getByTestId('special-notice').first()).toHaveText('15–18 Haziran: Kapalı (Kurban Bayramı)');
});
