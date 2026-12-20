'use client';

import { useCallback } from 'react';
import { upcomingSpecialNotice } from '@/lib/hours/hours';
import type { SpecialHour } from '@/lib/content/types';
import { useClockValue } from './useClockValue';
import styles from './SpecialNotice.module.css';

export function SpecialNotice({ special }: { special: SpecialHour[] }) {
  const compute = useCallback((now: Date) => upcomingSpecialNotice(now, special), [special]);
  const notice = useClockValue(compute);
  if (!notice) return null;
  return (
    <p className={styles.notice} data-testid="special-notice">
      {notice}
    </p>
  );
}
