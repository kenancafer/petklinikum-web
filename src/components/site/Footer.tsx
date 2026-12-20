import styles from './Footer.module.css';

export function Footer({ clinicName }: { clinicName: string }) {
  return (
    <footer className={styles.footer}>
      <p>© {new Date().getFullYear()} {clinicName}</p>
    </footer>
  );
}
