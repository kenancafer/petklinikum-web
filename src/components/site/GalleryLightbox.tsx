'use client';

import Image from 'next/image';
import { useState } from 'react';
import Lightbox from 'yet-another-react-lightbox';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import type { GalleryImage } from '@/lib/content/types';
import styles from './GalleryLightbox.module.css';

const fallbackAlt = "Pet Klinikum'dan bir kare";

export function GalleryLightbox({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState(-1);
  return (
    <>
      <ul className={styles.grid}>
        {images.map((img, i) => (
          <li key={img.id} className={i === 0 ? styles.first : undefined}>
            <button type="button" className={styles.tile} onClick={() => setIndex(i)} aria-label={`Fotoğrafı büyüt: ${img.altText || fallbackAlt}`}>
              <Image
                src={img.url}
                alt={img.altText || fallbackAlt}
                width={img.width}
                height={img.height}
                sizes={i === 0 ? '(max-width: 820px) 100vw, 50vw' : '(max-width: 820px) 50vw, 25vw'}
                className={styles.img}
              />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox
        open={index >= 0}
        index={index}
        close={() => setIndex(-1)}
        plugins={[Counter]}
        slides={images.map((img) => ({ src: img.url, alt: img.altText || fallbackAlt, width: img.width, height: img.height }))}
        labels={{ Previous: 'Önceki', Next: 'Sonraki', Close: 'Kapat' }}
        styles={{ container: { backgroundColor: 'rgba(34, 23, 15, 0.95)' } }}
      />
    </>
  );
}
