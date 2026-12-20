import {
  Baby, Bath, BedDouble, Bone, FlaskConical, HeartPulse, House, PawPrint, ScanLine, Scissors, Sparkles, Stethoscope, Syringe,
  type LucideIcon,
} from 'lucide-react';
import type { IconKey } from '@/lib/content/types';

export const ICONS: Record<IconKey, LucideIcon> = {
  stethoscope: Stethoscope,
  scissors: Scissors,
  baby: Baby,
  'scan-line': ScanLine,
  bone: Bone,
  'flask-conical': FlaskConical,
  sparkles: Sparkles,
  syringe: Syringe,
  bed: BedDouble,
  bath: Bath,
  house: House,
  'heart-pulse': HeartPulse,
  'paw-print': PawPrint,
};
