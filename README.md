# Pet Klinikum

Pet Klinikum için tek sayfalık web sitesi ve `/yonetim` altında Türkçe içerik/duyuru paneli.
Next.js 15 (standalone çıktı) + Supabase (Postgres, Auth, Storage).

## Yerel geliştirme

Gerekenler: Node.js 20+, [Docker Desktop](https://www.docker.com/products/docker-desktop/) (yerel Supabase için).

```bash
npm ci
npx supabase start                 # yerel Supabase (Docker); ilk seferde birkaç dakika sürer
npx supabase status -o env         # API_URL, ANON_KEY, SERVICE_ROLE_KEY değerlerini gösterir
cp .env.example .env.local         # sonra .env.local içini yukarıdaki değerlerle doldurun
npm run dev                        # http://localhost:3000
```

`.env.local` içinde: `NEXT_PUBLIC_SUPABASE_URL` (= `API_URL`), `NEXT_PUBLIC_SUPABASE_ANON_KEY` (= `ANON_KEY`),
`SUPABASE_SERVICE_ROLE_KEY` (yalnızca testler için), `NEXT_PUBLIC_SITE_URL=http://localhost:3000`,
`TEST_ADMIN_EMAIL` / `TEST_ADMIN_PASSWORD` (test yöneticisi, istediğiniz bir değer).
Entegrasyon testleri için `.env.test.local` dosyasına `API_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY` değerlerini de yazın.
E2E testleri ek olarak `E2E=1` ve `E2E_TEST_SECRET=<rastgele metin>` ister (bkz. `.env.example`).

Ana sayfa derleme anında Supabase'ten veri çeker; Supabase erişilemezse derleme bilerek başarısız olur.
Üretim derlemesinde `NEXT_PUBLIC_SITE_URL` zorunludur.

## Testler

```bash
npm run typecheck
npm run lint
npm test                           # birim testleri (Vitest)
npm run test:int                   # entegrasyon testleri (yerel Supabase gerekir)
E2E=1 npm run test:e2e             # Playwright (derler ve sunucuyu kendisi başlatır)
npm run build && node scripts/smoke-standalone.mjs   # standalone çıktı duman testi
```

## Yayın

GitHub Actions: `ci.yml` (her gönderimde test), `keepalive.yml` (Supabase'i canlı tutar),
`deploy.yml` (`main`'de CI geçince VPS'e yayınlar).
Sunucu kurulumu için: [`deploy/SUNUCU-KURULUMU.md`](deploy/SUNUCU-KURULUMU.md).
