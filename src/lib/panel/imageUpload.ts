export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_BYTES = 25 * 1024 * 1024;
export const MAX_SIDE = 2000;

/** Hata mesajı ya da null (geçerli). */
export function validateImageFile(file: File): string | null {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    return 'Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.';
  }
  if (file.size > MAX_BYTES) return 'Dosya çok büyük (en fazla 25 MB).';
  return null;
}

/**
 * Tarayıcıda uzun kenarı 2000 px'e indirir ve WebP (kalite 0.82) üretir.
 * Genişlik/yükseklik varsayılmaz; çıkan dosyadan okunur.
 */
export async function prepareImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const { default: imageCompression } = await import('browser-image-compression');
  const out = await imageCompression(file, {
    maxWidthOrHeight: MAX_SIDE,
    fileType: 'image/webp',
    initialQuality: 0.82,
    maxSizeMB: 25,
    useWebWorker: true,
  });
  const bitmap = await createImageBitmap(out);
  const { width, height } = bitmap;
  bitmap.close();
  if (!width || !height) throw new Error('Görsel okunamadı.');
  const blob = out.type === 'image/webp' ? out : out.slice(0, out.size, 'image/webp');
  return { blob, width, height };
}
