'use client';

import { useCallback } from 'react';
import { hasSafeButtonScheme, selectActiveAnnouncement } from '@/lib/announcements/announcements';
import type { Announcement } from '@/lib/content/types';
import { useClockValue } from './useClockValue';
import styles from './AnnouncementBar.module.css';

/**
 * `initial`: sayfa üretilirken (sunucuda) aktif olan duyuru. İlk boyamada çubuk yerinde durur,
 * böylece hidrasyondan sonra içerik aşağı itilmez; istemci saati aktif değilse çubuğu gizler/değiştirir.
 */
export function AnnouncementBar({ announcements, initial = null }: { announcements: Announcement[]; initial?: Announcement | null }) {
  const compute = useCallback((now: Date) => selectActiveAnnouncement(now, announcements), [announcements]);
  const active = useClockValue(compute, initial);
  if (!active) return null;
  const external = !!active.buttonUrl && /^https:/i.test(active.buttonUrl);
  return (
    <div className={styles.bar} role="region" aria-label="Duyuru">
      <p className={styles.message}>{active.message}</p>
      {active.buttonLabel && hasSafeButtonScheme(active.buttonUrl) && (
        <a
          className={styles.btn}
          href={active.buttonUrl}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {active.buttonLabel}
        </a>
      )}
    </div>
  );
}
