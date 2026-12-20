import { z } from 'zod';
import type { IconKey } from '@/lib/content/types';

export const ICON_KEYS = [
  'stethoscope', 'scissors', 'baby', 'scan-line', 'bone', 'flask-conical', 'sparkles',
  'syringe', 'bed', 'bath', 'house', 'heart-pulse', 'paw-print',
] as const satisfies readonly IconKey[];

export const serviceSchema = z.object({
  id: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.string().uuid().optional()),
  title: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : ''),
    z.string().min(2, 'Başlık en az 2 karakter olmalı.').max(40, 'Başlık en fazla 40 karakter olabilir.'),
  ),
  description: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : ''),
    z.string().min(10, 'Açıklama en az 10 karakter olmalı.').max(200, 'Açıklama en fazla 200 karakter olabilir.'),
  ),
  icon: z.enum(ICON_KEYS, { error: 'Bir ikon seçin.' }),
  groupId: z.string({ error: 'Bir grup seçin.' }).uuid('Bir grup seçin.'),
});

export const deleteServiceSchema = z.object({ id: z.string().uuid() });
export const visibilitySchema = z.object({ id: z.string().uuid(), visible: z.boolean() });
export const reorderSchema = z.object({ groupId: z.string().uuid(), orderedIds: z.array(z.string().uuid()).min(1).max(200) });
