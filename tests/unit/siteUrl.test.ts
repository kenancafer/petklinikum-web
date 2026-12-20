import { afterEach, describe, expect, it, vi } from 'vitest';
import { siteUrl } from '@/lib/siteUrl';

afterEach(() => vi.unstubAllEnvs());

describe('siteUrl', () => {
  it('tanımlıysa sondaki eğik çizgiyi atar', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://ornek.com/');
    expect(siteUrl()).toBe('https://ornek.com');
  });
  it('geliştirmede localhost\'a düşer', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NODE_ENV', 'development');
    expect(siteUrl()).toBe('http://localhost:3000');
  });
  it('üretimde eksikse hata fırlatır', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('E2E', '');
    expect(() => siteUrl()).toThrow(/NEXT_PUBLIC_SITE_URL/);
  });
  it('E2E=1 iken üretimde de localhost\'a düşebilir', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('E2E', '1');
    expect(siteUrl()).toBe('http://localhost:3000');
  });
});
