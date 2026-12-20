import { MapPin, Phone } from 'lucide-react';
import { TR_DAY_NAMES } from '@/lib/time/istanbul';
import type { SiteContent } from '@/lib/content/types';
import { SpecialNotice } from './SpecialNotice';
import styles from './Contact.module.css';

export function Contact({ content }: { content: SiteContent }) {
  const { settings, weeklyHours } = content;
  const days = [...weeklyHours].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  return (
    <section id="iletisim" className={styles.section} aria-labelledby="iletisim-baslik">
      <div className={styles.head}>
        <span className={styles.kicker}>İletişim</span>
        <h2 id="iletisim-baslik">
          Sizi <em>bekliyoruz</em>
        </h2>
      </div>
      <div className={styles.cols}>
        <div className={styles.info}>
          <p className={styles.address}>
            <MapPin aria-hidden="true" size={20} />
            <span>{settings.address}</span>
          </p>
          <div className={styles.actions}>
            <a className={`${styles.btn} ${styles.call}`} href={`tel:${settings.phoneE164}`}>
              <Phone aria-hidden="true" size={20} />
              {settings.phoneDisplay}
            </a>
            <a className={`${styles.btn} ${styles.map}`} href={settings.mapsUrl} target="_blank" rel="noopener noreferrer">
              <MapPin aria-hidden="true" size={20} />
              Haritada Aç
            </a>
          </div>
          {(settings.instagramUrl || settings.youtubeUrl) && (
            <ul className={styles.social}>
              {settings.instagramUrl && (
                <li><a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a></li>
              )}
              {settings.youtubeUrl && (
                <li><a href={settings.youtubeUrl} target="_blank" rel="noopener noreferrer">YouTube</a></li>
              )}
            </ul>
          )}
        </div>
        <div>
        <table className={styles.hours}>
          <caption>Çalışma saatleri</caption>
          <thead className={styles.srOnly}>
            <tr><th scope="col">Gün</th><th scope="col">Saat</th></tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.dayOfWeek}>
                <th scope="row">{TR_DAY_NAMES[d.dayOfWeek]}</th>
                <td>{d.isClosed || !d.opensAt || !d.closesAt ? 'Kapalı' : `${d.opensAt}–${d.closesAt}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <SpecialNotice special={content.specialHours} />
        </div>
      </div>
    </section>
  );
}
