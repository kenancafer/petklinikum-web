import type { Metadata } from 'next';
import './panel.css';

export const metadata: Metadata = { title: 'Yönetim · Pet Klinikum', robots: { index: false } };

export default function YonetimLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
