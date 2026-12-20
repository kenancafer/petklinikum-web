import Image from 'next/image';
import { Phone } from 'lucide-react';
import styles from './Header.module.css';

export function Header({ phoneE164, hasGallery }: { phoneE164: string; hasGallery: boolean }) {
  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Ana menü">
        <a className={styles.logo} href="#">
          <Image src="/brand/logo-amblem.png" alt="" width={48} height={47} priority />
          <span>
            Pet Klinikum
            <small>Veteriner Kliniği</small>
          </span>
        </a>
        <div className={styles.links}>
          <a href="#hizmetler">Hizmetler</a>
          {hasGallery && <a href="#galeri">Galeri</a>}
          <a href="#iletisim">İletişim</a>
        </div>
        <a className={styles.call} href={`tel:${phoneE164}`} aria-label="Ara">
          <Phone aria-hidden="true" size={20} />
        </a>
      </nav>
    </header>
  );
}
