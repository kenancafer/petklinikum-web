import { describe, it, expect } from 'vitest';
import { buildVeterinaryJsonLd } from '@/lib/seo/jsonLd';
import { seedContent } from '../fixtures/seedContent';
import type { SpecialHour } from '@/lib/content/types';

const BAYRAM: SpecialHour = { id: 'b', startDate: '2027-06-15', endDate: '2027-06-18', isClosed: true, opensAt: null, closesAt: null, note: 'Kurban Bayramı' };

describe('buildVeterinaryJsonLd', () => {
  const ld = buildVeterinaryJsonLd({ ...seedContent, specialHours: [BAYRAM] }, new Date('2027-06-10T12:00:00+03:00'), 'https://ornek.test');
  it('JSON-LD', () => {
    expect(ld['@type']).toBe('VeterinaryCare');
    expect(ld.telephone).toBe('+905428386283');
    expect(ld.openingHoursSpecification).toContainEqual({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday'], opens: '09:00', closes: '21:00' });
    expect(ld.specialOpeningHoursSpecification).toContainEqual(expect.objectContaining({ validFrom: '2027-06-15', validThrough: '2027-06-18', opens: '00:00', closes: '00:00' }));
    expect(ld.sameAs).toEqual(['https://www.instagram.com/petklinikum/', 'https://youtu.be/NBZ1P7GOPmc']);
  });
  it('aynı saatli günler gruplanır', () => {
    expect(ld.openingHoursSpecification).toContainEqual({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '08:30', closes: '22:00',
    });
  });
  it('adres PostalAddress', () => {
    expect(ld.address).toEqual({
      '@type': 'PostalAddress', streetAddress: 'Kavacık Mah., Fatih Sultan Mehmet Cad., Baki Sk. No:10',
      addressLocality: 'Beykoz', addressRegion: 'İstanbul', postalCode: '34800', addressCountry: 'TR',
    });
    expect(ld.url).toBe('https://ornek.test');
  });
});
