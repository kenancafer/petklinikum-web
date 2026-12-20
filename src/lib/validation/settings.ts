import { z } from 'zod';

const URL_MSG = 'Geçerli bir bağlantı girin (https:// ile başlamalı).';
const httpsUrl = z.string().trim().regex(/^https:\/\/\S+$/i, URL_MSG);
/** Boş → null; dolu ise https:// ile başlamalı. */
const optionalHttpsUrl = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : v ?? null),
  httpsUrl.nullable(),
);

const required = (msg: string, max = 500) => z.string().trim().min(1, msg).max(max, `En fazla ${max} karakter olabilir.`);

export const settingsSchema = z.object({
  clinicName: required('Klinik adını yazın.', 120),
  heroTitle: z.string().trim().min(5, 'Başlık 5 ile 80 karakter arasında olmalı.').max(80, 'Başlık 5 ile 80 karakter arasında olmalı.'),
  heroSubtitle: required('Alt başlığı yazın.', 300),
  phoneDisplay: required('Görünen telefonu yazın.', 40),
  phoneE164: z.string().trim().regex(/^\+90\d{10}$/, 'Telefon +90 ile başlamalı ve 12 haneli olmalı.'),
  address: required('Adresi yazın.'),
  mapsUrl: httpsUrl,
  instagramUrl: optionalHttpsUrl,
  youtubeUrl: optionalHttpsUrl,
});

export type SettingsInput = z.infer<typeof settingsSchema>;
