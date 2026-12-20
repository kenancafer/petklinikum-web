import type { SiteContent } from '@/lib/content/types';

const EN_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Adres "Sokak…, 34800 Beykoz/İstanbul" biçiminde: posta kodundan önceki kısım sokak adresi. */
function splitAddress(address: string): { street: string; postalCode: string } {
  const m = address.match(/^(.*?),?\s*(\d{5})\b/);
  return m ? { street: m[1].trim(), postalCode: m[2] } : { street: address, postalCode: '' };
}

export function buildVeterinaryJsonLd(content: SiteContent, now: Date, siteUrl: string): Record<string, unknown> {
  void now;
  const { settings } = content;
  const { street, postalCode } = splitAddress(settings.address);

  const groups = new Map<string, { days: string[]; opens: string; closes: string }>();
  for (const h of [...content.weeklyHours].sort((a, b) => a.dayOfWeek - b.dayOfWeek)) {
    if (h.isClosed || !h.opensAt || !h.closesAt) continue;
    const key = `${h.opensAt}-${h.closesAt}`;
    const g = groups.get(key) ?? { days: [], opens: h.opensAt, closes: h.closesAt };
    g.days.push(EN_DAYS[h.dayOfWeek]);
    groups.set(key, g);
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'VeterinaryCare',
    name: settings.clinicName,
    url: siteUrl,
    logo: `${siteUrl}/brand/logo.png`,
    image: `${siteUrl}/og.jpg`,
    telephone: settings.phoneE164,
    hasMap: settings.mapsUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: street,
      addressLocality: 'Beykoz',
      addressRegion: 'İstanbul',
      postalCode,
      addressCountry: 'TR',
    },
    openingHoursSpecification: [...groups.values()].map((g) => ({
      '@type': 'OpeningHoursSpecification', dayOfWeek: g.days, opens: g.opens, closes: g.closes,
    })),
    specialOpeningHoursSpecification: content.specialHours.map((s) => ({
      '@type': 'OpeningHoursSpecification',
      validFrom: s.startDate,
      validThrough: s.endDate,
      opens: s.isClosed || !s.opensAt ? '00:00' : s.opensAt,
      closes: s.isClosed || !s.closesAt ? '00:00' : s.closesAt,
    })),
    sameAs: [settings.instagramUrl, settings.youtubeUrl].filter((u): u is string => !!u),
  };
}
