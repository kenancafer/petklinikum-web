import { ICONS } from '@/components/icons';
import type { SiteContent } from '@/lib/content/types';
import styles from './Services.module.css';

export function Services({ groups }: { groups: SiteContent['groups'] }) {
  return (
    <section id="hizmetler" className={styles.section} aria-labelledby="hizmetler-baslik">
      <div className={styles.head}>
        <span className={styles.kicker}>Hizmetlerimiz</span>
        <h2 id="hizmetler-baslik">
          Her ihtiyaç için <em>uzman</em> bakım
        </h2>
      </div>
      {groups.map((g) => (
        <div key={g.id} className={styles.group}>
          <h3 data-group className={styles.groupName}>{g.name}</h3>
          <div className={styles.grid}>
            {g.services.map((s) => {
              const Icon = ICONS[s.icon];
              return (
                <article key={s.id} data-service className={styles.card}>
                  <div className={styles.icon}><Icon aria-hidden="true" size={26} /></div>
                  <h4>{s.title}</h4>
                  <p>{s.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
