import type { GalleryImage } from '@/lib/content/types';
import { GalleryLightbox } from './GalleryLightbox';
import styles from './Gallery.module.css';

export function Gallery({ images }: { images: GalleryImage[] }) {
  if (images.length === 0) return null;
  return (
    <section id="galeri" className={styles.section} aria-labelledby="galeri-baslik">
      <div className={styles.head}>
        <span className={styles.kicker}>Klinikten Fotoğraflar</span>
        <h2 id="galeri-baslik">
          Bizi <em>yakından</em> tanıyın
        </h2>
      </div>
      <GalleryLightbox images={images} />
    </section>
  );
}
