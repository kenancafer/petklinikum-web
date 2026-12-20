'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { Building2, Clock, ConciergeBell, Images, Megaphone, LogOut } from 'lucide-react';
import { signOut } from './giris/actions';

const ITEMS = [
  { href: '/yonetim/genel', label: 'Genel Bilgiler', Icon: Building2 },
  { href: '/yonetim/saatler', label: 'Çalışma Saatleri', Icon: Clock },
  { href: '/yonetim/hizmetler', label: 'Hizmetler', Icon: ConciergeBell },
  { href: '/yonetim/galeri', label: 'Galeri', Icon: Images },
  { href: '/yonetim/duyurular', label: 'Duyurular', Icon: Megaphone },
];

function Items({ idPrefix }: { idPrefix: string }) {
  const pathname = usePathname();
  return (
    <>
      {ITEMS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className="panel-link" aria-current={pathname.startsWith(href) ? 'page' : undefined}>
          <Icon size={20} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
      <form action={signOut} id={`${idPrefix}-cikis`} style={{ display: 'contents' }}>
        <button type="submit" className="panel-link">
          <LogOut size={20} aria-hidden="true" />
          <span>Çıkış</span>
        </button>
      </form>
    </>
  );
}

export default function PanelNav() {
  return (
    <>
      <nav className="panel-side" aria-label="Panel menüsü">
        <p className="panel-brand"><Image src="/brand/logo-amblem.png" alt="" width={36} height={36} />Pet Klinikum</p>
        <Items idPrefix="yan" />
      </nav>
      <nav className="panel-tabs" aria-label="Panel sekmeleri">
        <Items idPrefix="alt" />
      </nav>
    </>
  );
}
