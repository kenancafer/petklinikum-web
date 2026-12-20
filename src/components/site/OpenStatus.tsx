'use client';

import { useCallback } from 'react';
import { getOpenStatus } from '@/lib/hours/hours';
import type { OpeningHour, SpecialHour } from '@/lib/content/types';
import { useClockValue } from './useClockValue';
import styles from './OpenStatus.module.css';

export function OpenStatus({ weekly, special }: { weekly: OpeningHour[]; special: SpecialHour[] }) {
  const compute = useCallback((now: Date) => getOpenStatus(now, weekly, special), [weekly, special]);
  const status = useClockValue(compute);
  if (!status) return null;
  return (
    <span className={styles.status}>
      <span className={`${styles.dot} ${status.isOpen ? styles.open : styles.closed}`} aria-hidden="true" />
      <span data-testid="open-status">{status.label}</span>
    </span>
  );
}
