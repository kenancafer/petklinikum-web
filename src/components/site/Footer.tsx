import Image from 'next/image';
import styles from './Footer.module.css';

export function Footer({ clinicName }: { clinicName: string }) {
  return (
    <footer className={styles.footer}>
      <Image className={styles.logo} src="/brand/logo.png" alt={`${clinicName} logosu`} width={96} height={111} />
      <p>© {new Date().getFullYear()} {clinicName}</p>
    </footer>
  );
}
