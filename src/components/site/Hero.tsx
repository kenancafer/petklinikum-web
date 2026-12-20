import { MapPin, Phone } from 'lucide-react';
import { splitEmphasis } from '@/lib/text/emphasis';
import { summarizeWeeklyHours } from '@/lib/hours/hours';
import type { SiteContent } from '@/lib/content/types';
import { OpenStatus } from './OpenStatus';
import { SpecialNotice } from './SpecialNotice';
import { HeroParticles } from './hero/HeroParticles';
import styles from './Hero.module.css';

export function Hero({ content }: { content: SiteContent }) {
  const { settings, weeklyHours } = content;
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            <span aria-hidden="true">🐾</span> Kedi &amp; köpek dostlarımız için
          </span>
          <h1 id="hero-title">
            {splitEmphasis(settings.heroTitle).map((p, i) => (p.em ? <em key={i}>{p.text}</em> : <span key={i}>{p.text}</span>))}
          </h1>
          <p className={styles.lead}>{settings.heroSubtitle}</p>
          <div className={styles.ctas}>
            <a className={`${styles.btn} ${styles.call}`} href={`tel:${settings.phoneE164}`}>
              <Phone aria-hidden="true" size={20} />
              Hemen Ara
            </a>
            <a className={`${styles.btn} ${styles.map}`} href={settings.mapsUrl} target="_blank" rel="noopener noreferrer">
              <MapPin aria-hidden="true" size={20} />
              Yol Tarifi Al
            </a>
          </div>
          <div className={styles.meta}>
            <OpenStatus weekly={weeklyHours} special={content.specialHours} />
            <span>{settings.phoneDisplay}</span>
            <span>{summarizeWeeklyHours(weeklyHours)}</span>
          </div>
          <SpecialNotice special={content.specialHours} />
        </div>
        <div className={styles.particles} data-slot="particles" aria-hidden="true">
          <HeroParticles />
        </div>
      </div>
    </section>
  );
}
