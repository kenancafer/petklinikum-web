# Pet Klinikum Web Sitesi + Yönetim Paneli — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Hedef:** Pet Klinikum için tek sayfalık, statik üretilen bir web sitesi (Three.js'li ilk ekran) ve `/yonetim` altında Türkçe bir içerik ve duyuru paneli.

**Mimari:** Next.js App Router. Ana sayfa derleme anında Supabase'ten veri çekilerek statik üretilir. Panelde her kayıttan sonra `revalidatePath('/')` çağrılır, ayrıca günlük `revalidate = 86400` var. Zamana bağlı içerik (duyuru, "şu an açık", yaklaşan özel gün) sayfaya veri olarak gömülür ve tarayıcıda Europe/Istanbul saatine göre hesaplanır. Çıktı `standalone` olarak derlenip kendi VPS'imizde Node.js ile çalıştırılır.

**Teknoloji:** Next.js 15 (App Router, TypeScript, Server Actions), Supabase (Postgres, Auth, Storage; `@supabase/supabase-js`, `@supabase/ssr`), Three.js, zod, @dnd-kit/sortable, lucide-react, browser-image-compression, yet-another-react-lightbox, Vitest, Playwright, Supabase CLI (yerel geliştirme için Docker), GitHub Actions.

**Tasarım belgesi:** `docs/superpowers/specs/2026-12-20-petklinikum-design.md`. Görsel referans: `.superpowers/brainstorm/1174-1797759676/content/threejs-ornekler-v2.html`, sahne C.

## Genel Kısıtlar

- Tüm arayüz metinleri Türkçe. `<html lang="tr">`. Büyük harf dönüşümünde `İ` ve `I` doğru olmalı.
- Saat dilimi her hesapta **Europe/Istanbul**. Ziyaretçinin cihaz saat dilimi sonucu değiştirmez.
- Renkler: zemin `#22170F`, metin `#FBF4E4`, turuncu `#F28C1B`, koyu turuncu `#E2661A`, açık turuncu `#FFB25A`, kahve `#7A3F22`, krem 2 `#F5E8CC`.
- Yazı tipleri: başlıklar **Fraunces** (opsz + ital eksenleri), metin **Plus Jakarta Sans**. `next/font/google` ile, `latin-ext` alt kümesi dahil.
- Telefon `tel:+905428386283`, görünen hali `0542 838 62 83`. Harita linki `https://maps.app.goo.gl/CwjxFgQWugqDgszC6`.
- Fiyat, randevu formu, WhatsApp, çoklu dil, ekip bölümü **yok**.
- Yalnızca standart Next.js özellikleri. Vercel'e özel servis yok. `next.config.ts` içinde `output: 'standalone'`.
- Ana sayfa `cookies()` ya da `headers()` kullanmaz, aksi halde dinamikleşir. Okumalar çerezsiz bir anon istemciyle yapılır.
- Derleme sırasında Supabase'ten veri alınamazsa derleme **başarısız olmalı**, boş sayfa üretilmemeli.
- Dışarıdan kayıt kapalı (`supabase/config.toml` → `[auth] enable_signup = false`).
- Butonlar en az 44px yüksekliğinde, koyu zeminde WCAG AA kontrast.

## İnceleme Odağı

1. **Cihaz saat dilimi farklı olan ziyaretçi** (ör. yurt dışından bakan biri): "Şu an açık / kapalı", Istanbul saatine göre doğru olmalı. → Görev 3 (birim testi) ve Görev 7 (Playwright `timezoneId: 'America/New_York'`).
2. **Ay ya da hafta sınırını aşan özel gün aralığı** ve haftalık saatin üstüne yazılan özel saat (ör. 30 Haziran – 2 Temmuz kapalı): Her gün doğru sonucu vermeli, bildirim metni doğru biçimlenmeli. → Görev 3.
3. **Hatalı duyuru girişi:** Bitişi başlangıçtan önce olan tarih, `javascript:` ile başlayan buton linki, link olmadan buton yazısı. Türkçe hata mesajıyla reddedilmeli. → Görev 14.
4. **Telefondan yüklenen büyük ya da desteklenmeyen fotoğraf** (12 MB JPEG, HEIC, PDF): JPEG/PNG/WebP küçültülerek yüklenmeli, diğerleri "Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin." mesajıyla reddedilmeli. → Görev 13.
5. **Derleme anında Supabase erişilemez** (duraklatılmış proje): `getSiteContent()` hata fırlatmalı, derleme kırılmalı. → Görev 5.

---

## Dosya Yapısı

```
next.config.ts · middleware.ts · vitest.config.ts · playwright.config.ts · .env.example
supabase/config.toml · supabase/migrations/0001_schema.sql · supabase/migrations/0002_rls_storage.sql · supabase/seed.sql
src/lib/content/types.ts           # tüm alan tipleri (Görev 2)
src/lib/time/istanbul.ts           # saat dilimi yardımcıları (Görev 3)
src/lib/hours/hours.ts             # açık/kapalı, özet, özel gün bildirimi (Görev 3)
src/lib/announcements/announcements.ts  # duyuru seçimi/durumu/çakışma (Görev 4)
src/lib/content/getSiteContent.ts  # derleme anı okuma + eşleme (Görev 5)
src/lib/seo/jsonLd.ts              # VeterinaryCare JSON-LD (Görev 5)
src/lib/text/emphasis.ts           # "*kelime*" → vurgu parçaları (Görev 6)
src/lib/supabase/{public.ts,server.ts,browser.ts}  # istemciler
src/lib/panel/*                    # ortak kaydetme kalıbı, görsel hazırlama (Görev 10, 13)
src/lib/validation/*.ts            # zod şemaları (Görev 11–14)
src/components/icons.ts            # IconKey → lucide bileşeni
src/components/site/**             # ön yüz bileşenleri
src/components/panel/**            # panel form bileşenleri
src/app/layout.tsx · src/app/globals.css · src/app/page.tsx · src/app/robots.ts · src/app/sitemap.ts
src/app/yonetim/**                 # panel (Görev 9–14)
tests/unit/** · tests/integration/** · tests/e2e/** · tests/fixtures/**
.github/workflows/{ci.yml,keepalive.yml,deploy.yml}
deploy/{nginx-petklinikum.conf,petklinikum.service,SUNUCU-KURULUMU.md} · scripts/smoke-standalone.mjs
```

---

### Task 1 (Görev 1): Proje iskeleti ve araçlar

**Dosyalar:**
- Oluştur: `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.env.example`, `.gitignore`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` (geçici), `tests/unit/smoke.test.ts`

**Arayüzler:**
- Üretir: CSS değişkenleri `--bg --fg --muted --orange --orange-deep --orange-soft --brown --cream-2`; font değişkenleri `--font-display`, `--font-body`; npm betikleri `dev`, `build`, `start`, `test` (vitest run tests/unit), `test:int` (vitest run tests/integration), `test:e2e` (playwright), `lint`, `typecheck`.

- [ ] **Adım 1:** `git init`. `create-next-app` ile TypeScript + App Router + `src/` + ESLint kur, Tailwind kurma. `.gitignore`'a `.superpowers/` ve `.env*.local` ekle.
- [ ] **Adım 2:** `next.config.ts`'e `output: 'standalone'` ve `images.remotePatterns` (`NEXT_PUBLIC_SUPABASE_URL` hostu, yol `/storage/v1/object/public/**`) ekle. `.env.example` içeriği: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (yalnızca testler), `NEXT_PUBLIC_SITE_URL`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD`.
- [ ] **Adım 3:** `layout.tsx`: `lang="tr"`, `next/font/google` ile Fraunces (`axes: ['opsz']`, `style: ['normal','italic']`, `subsets: ['latin','latin-ext']`) ve Plus Jakarta Sans. `globals.css`'e Genel Kısıtlar'daki renkler ve referans mockup v2'deki tipografi ölçeği: h1 `clamp(40px,5.4vw,72px)`, opsz 72, ağırlık 600, `letter-spacing:-.01em`; h2 `clamp(30px,3.6vw,46px)`; gövde 16px / 1.6; başlıklarda `text-wrap: balance`.
- [ ] **Adım 4:** Vitest (jsdom ortamı, `@/` takma adı) ve Playwright (`webServer: npm run build && npm start`, port 3000, `Desktop Chrome` ve `Pixel 7` projeleri, `globalSetup: tests/e2e/global-setup.ts`) yapılandır. `tests/unit/smoke.test.ts`: `expect(1 + 1).toBe(2)`.
- [ ] **Adım 5:** Çalıştır: `npm run typecheck && npm test && npm run build`. Beklenen: hepsi başarılı, `.next/standalone/server.js` var.
- [ ] **Adım 6:** Commit: `chore: next.js iskeleti, fontlar, test araçları`

---

### Task 2 (Görev 2): Veritabanı şeması, RLS, depolama ve başlangıç verisi

**Dosyalar:**
- Oluştur: `supabase/config.toml` (`npx supabase init`), `supabase/migrations/0001_schema.sql`, `supabase/migrations/0002_rls_storage.sql`, `supabase/seed.sql`, `src/lib/content/types.ts`, `tests/integration/rls.test.ts`

**Arayüzler:**
- Üretir (`types.ts`):
```ts
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;            // 0 = Pazartesi … 6 = Pazar
export type HHMM = string;                                      // "08:30"
export type ISODate = string;                                   // "2027-06-15"
export interface OpeningHour { dayOfWeek: DayOfWeek; opensAt: HHMM | null; closesAt: HHMM | null; isClosed: boolean }
export interface SpecialHour { id: string; startDate: ISODate; endDate: ISODate; isClosed: boolean; opensAt: HHMM | null; closesAt: HHMM | null; note: string | null }
export interface Announcement { id: string; message: string; buttonLabel: string | null; buttonUrl: string | null; startsAt: string; endsAt: string; createdAt: string }
export type IconKey = 'stethoscope' | 'scissors' | 'baby' | 'scan-line' | 'bone' | 'flask-conical' | 'sparkles' | 'syringe' | 'bed' | 'bath' | 'house' | 'heart-pulse' | 'paw-print';
export interface ServiceGroup { id: string; name: string; sortOrder: number }
export interface Service { id: string; groupId: string; title: string; description: string; icon: IconKey; sortOrder: number; isVisible: boolean }
export interface GalleryImage { id: string; storagePath: string; url: string; altText: string; width: number; height: number; sortOrder: number }
export interface SiteSettings { clinicName: string; heroTitle: string; heroSubtitle: string; phoneDisplay: string; phoneE164: string; address: string; mapsUrl: string; instagramUrl: string | null; youtubeUrl: string | null }
export interface SiteContent { settings: SiteSettings; weeklyHours: OpeningHour[]; specialHours: SpecialHour[]; groups: Array<ServiceGroup & { services: Service[] }>; gallery: GalleryImage[]; announcements: Announcement[] }
```
- Tablolar: tasarım belgesi §7'deki gibi, ek olarak `site_settings.hero_title`, `hero_subtitle`.
  - `site_settings`: tek satır, `id boolean primary key default true check (id)`.
  - `opening_hours`: `day_of_week` birincil anahtar, `check (is_closed or (opens_at < closes_at))`.
  - `special_hours`: `check (end_date >= start_date)`, `check (is_closed or (opens_at is not null and closes_at is not null and opens_at < closes_at))`.
  - `announcements`: `check (ends_at > starts_at)`.
  - `services.group_id` → `service_groups.id`, `on delete restrict`.

- [ ] **Adım 1: Başarısız RLS testini yaz** (`tests/integration/rls.test.ts`; yerel Supabase anon ve service role anahtarlarıyla):
```ts
it('anon herkese açık tabloları okuyabilir', async () => {
  for (const t of ['site_settings','opening_hours','special_hours','service_groups','services','gallery_images','announcements'])
    expect((await anon.from(t).select('*').limit(1)).error).toBeNull();
});
it('anon yazamaz', async () => {
  const { error } = await anon.from('announcements').insert({ message: 'x', starts_at: '2027-01-01T00:00:00+03:00', ends_at: '2027-01-02T00:00:00+03:00' });
  expect(error).not.toBeNull();
});
it('giriş yapmış kullanıcı yazabilir', async () => { /* service role ile test kullanıcısı oluştur, signInWithPassword, insert → error null, sonra sil */ });
it('anon gallery kovasına yükleyemez', async () => {
  expect((await anon.storage.from('gallery').upload('x.txt', new Blob(['x']))).error).not.toBeNull();
});
it('seed: 7 gün saat, 3 grup, 11 hizmet', async () => {
  expect((await anon.from('opening_hours').select('*')).data).toHaveLength(7);
  expect((await anon.from('service_groups').select('*')).data).toHaveLength(3);
  expect((await anon.from('services').select('*')).data).toHaveLength(11);
});
```
- [ ] **Adım 2:** `npx supabase start`, ardından `npm run test:int`. Beklenen: BAŞARISIZ (tablolar yok).
- [ ] **Adım 3:** Migration'ları yaz:
  - RLS: her tabloda `select` herkese, `insert/update/delete` yalnızca `authenticated` rolüne.
  - Storage: herkese açık `gallery` kovası. `storage.objects` için `bucket_id = 'gallery'` okuma herkese, yazma ve silme `authenticated`.
  - `config.toml`'da `enable_signup = false`.
- [ ] **Adım 4:** `seed.sql`:
  - **Ayarlar:** clinicName `Pet Klinikum Veteriner Kliniği`, heroTitle `Sevgiyle muayene, *özenle* tedavi.`, heroSubtitle `Muayeneden cerrahiye, aşıdan laboratuvara; patili ailenizin her ihtiyacı için tek adres.`, adres `Kavacık Mah., Fatih Sultan Mehmet Cad., Baki Sk. No:10, 34800 Beykoz/İstanbul`, Instagram `https://www.instagram.com/petklinikum/`, YouTube `https://youtu.be/NBZ1P7GOPmc`, telefon ve harita Genel Kısıtlar'daki gibi.
  - **Saatler:** Gün 0–5 `08:30–22:00`, gün 6 `09:00–21:00`.
  - **Gruplar:** `Tedavi`, `Teşhis`, `Bakım ve Konaklama`.
  - **Hizmetler (sırasıyla, ikonlarıyla):** Dahiliye `stethoscope` · Cerrahi `scissors` · Doğum `baby` · Dermatoloji `sparkles` · Aşılama `syringe` | Ultrason `scan-line` · Röntgen `bone` · Laboratuvar `flask-conical` | Pet Otel `bed` · Pet Kuaför `bath` · Evde Sağlık `house`.
  - **Açıklamalar:** Her biri 1–2 cümle, fiyat yok. Pet Otel `Kedi ve köpek konaklaması.` ile başlar. Evde Sağlık `Detaylar için arayın.` ile biter.
- [ ] **Adım 5:** `npx supabase db reset && npm run test:int`. Beklenen: GEÇER.
- [ ] **Adım 6:** Commit: `feat(db): şema, RLS, gallery kovası, seed`

---

### Task 3 (Görev 3): Saat dilimi ve çalışma saati mantığı

**Dosyalar:**
- Oluştur: `src/lib/time/istanbul.ts`, `src/lib/hours/hours.ts`, `tests/unit/hours.test.ts`

**Arayüzler:**
- Tüketir: `OpeningHour`, `SpecialHour`, `DayOfWeek`, `ISODate`, `HHMM` (Görev 2)
- Üretir:
```ts
// istanbul.ts
export function istanbulParts(instant: Date): { date: ISODate; dayOfWeek: DayOfWeek; minutes: number }
export function istanbulLocalToISO(local: string /* "YYYY-MM-DDTHH:MM" */): string   // → "...:00+03:00"
export function isoToIstanbulLocal(iso: string): string                               // tersi, panel formları için
export function addDays(date: ISODate, n: number): ISODate
export const TR_DAY_NAMES: readonly string[]   // ['Pazartesi',…,'Pazar']
export const TR_MONTH_NAMES: readonly string[] // ['Ocak',…,'Aralık']
// hours.ts
export function hoursForDate(date: ISODate, weekly: OpeningHour[], special: SpecialHour[]): { isClosed: boolean; opensAt: HHMM | null; closesAt: HHMM | null; special: SpecialHour | null }
export function getOpenStatus(now: Date, weekly: OpeningHour[], special: SpecialHour[]): { isOpen: boolean; label: string }
export function summarizeWeeklyHours(weekly: OpeningHour[]): string
export function upcomingSpecialNotice(now: Date, special: SpecialHour[], withinDays?: number /* 7 */): string | null
```
- `istanbulParts`: `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', … }).formatToParts` kullanır. Sabit +3 kaydırma kullanılmaz.
- Özel gün, aynı tarihte haftalık saatin önüne geçer. Birden fazla özel gün aynı tarihi kapsıyorsa `startDate` en geç olan kazanır.

- [ ] **Adım 1: Başarısız testleri yaz** (`WEEKLY` = seed saatleri; 2027-06-14 pazartesidir):
```ts
const at = (iso: string) => new Date(iso);
it('Istanbul parçaları cihaz saat diliminden bağımsız', () => {
  expect(istanbulParts(at('2027-06-14T20:30:00Z'))).toEqual({ date: '2027-06-14', dayOfWeek: 0, minutes: 23*60+30 });
  expect(istanbulParts(at('2027-06-13T22:30:00Z')).date).toBe('2027-06-14');            // UTC'de pazar, Istanbul'da pazartesi
});
it('yerel → ISO', () => expect(istanbulLocalToISO('2027-06-15T09:00')).toBe('2027-06-15T09:00:00+03:00'));
it('açık, kapanış saatini söyler', () =>
  expect(getOpenStatus(at('2027-06-14T10:00:00+03:00'), WEEKLY, [])).toEqual({ isOpen: true, label: 'Şu an açık · Kapanış 22:00' }));
it('kapanış dakikasında kapalı, yarın açılış', () =>
  expect(getOpenStatus(at('2027-06-14T22:00:00+03:00'), WEEKLY, [])).toEqual({ isOpen: false, label: 'Şu an kapalı · Açılış yarın 08:30' }));
it('sabah erken, bugün açılış', () =>
  expect(getOpenStatus(at('2027-06-14T07:00:00+03:00'), WEEKLY, []).label).toBe('Şu an kapalı · Açılış 08:30'));
it('cumartesi gece → pazar 09:00', () =>
  expect(getOpenStatus(at('2027-06-19T23:00:00+03:00'), WEEKLY, []).label).toBe('Şu an kapalı · Açılış yarın 09:00'));
const BAYRAM: SpecialHour = { id: 'b', startDate: '2027-06-15', endDate: '2027-06-18', isClosed: true, opensAt: null, closesAt: null, note: 'Kurban Bayramı' };
it('özel gün haftalığı ezer ve bir sonraki açılış atlanır', () =>
  expect(getOpenStatus(at('2027-06-16T12:00:00+03:00'), WEEKLY, [BAYRAM])).toEqual({ isOpen: false, label: 'Şu an kapalı · Açılış Cumartesi 08:30' }));
it('özel saat', () => {
  const s: SpecialHour = { ...BAYRAM, isClosed: false, opensAt: '10:00', closesAt: '16:00', startDate: '2027-06-15', endDate: '2027-06-15' };
  expect(hoursForDate('2027-06-15', WEEKLY, [s])).toMatchObject({ isClosed: false, opensAt: '10:00', closesAt: '16:00' });
  expect(getOpenStatus(at('2027-06-15T17:00:00+03:00'), WEEKLY, [s]).isOpen).toBe(false);
});
it('haftalık özet', () => {
  expect(summarizeWeeklyHours(WEEKLY)).toBe('Her gün açık · 08:30–22:00 (Pazar 09:00–21:00)');
  const closedSun = WEEKLY.map(h => h.dayOfWeek === 6 ? { ...h, isClosed: true, opensAt: null, closesAt: null } : h);
  expect(summarizeWeeklyHours(closedSun)).toBe('08:30–22:00 (Pazar kapalı)');
});
it('özel gün bildirimi biçimleri', () => {
  expect(upcomingSpecialNotice(at('2027-06-10T12:00:00+03:00'), [BAYRAM])).toBe('15–18 Haziran: Kapalı (Kurban Bayramı)');
  expect(upcomingSpecialNotice(at('2027-06-01T12:00:00+03:00'), [BAYRAM])).toBeNull();          // 7 günden uzak
  expect(upcomingSpecialNotice(at('2027-06-19T12:00:00+03:00'), [BAYRAM])).toBeNull();          // geçmiş
  const cross: SpecialHour = { ...BAYRAM, startDate: '2027-06-30', endDate: '2027-07-02', note: null };
  expect(upcomingSpecialNotice(at('2027-06-28T12:00:00+03:00'), [cross])).toBe('30 Haziran – 2 Temmuz: Kapalı');
  const one: SpecialHour = { ...BAYRAM, startDate: '2027-06-15', endDate: '2027-06-15', isClosed: false, opensAt: '10:00', closesAt: '16:00', note: 'Arefe' };
  expect(upcomingSpecialNotice(at('2027-06-14T12:00:00+03:00'), [one])).toBe('15 Haziran: 10:00–16:00 (Arefe)');
});
```
- [ ] **Adım 2:** `npx vitest run tests/unit/hours.test.ts`. Beklenen: BAŞARISIZ (modül yok).
- [ ] **Adım 3:** Fonksiyonları uygula. Kurallar:
  - `getOpenStatus`, bir sonraki açılışı en fazla 14 gün ileriye kadar arar. Bulamazsa etiket `Şu an kapalı`.
  - Açılış etiketi: aynı gün → `Açılış HH:MM`, ertesi gün → `Açılış yarın HH:MM`, daha ileri → `Açılış <GünAdı> HH:MM`.
  - `summarizeWeeklyHours`: En sık görülen aralık R olur. Diğer günler `(<Gün> <aralık|kapalı>, …)` biçiminde yazılır. `Her gün açık · ` öneki yalnızca hiç kapalı gün yoksa eklenir.
  - Tire `–` (U+2013) kullanılır. Aylar arası aralıkta ` – ` boşluklu yazılır.
- [ ] **Adım 4:** Testleri çalıştır. Beklenen: GEÇER.
- [ ] **Adım 5:** Commit: `feat(hours): Istanbul saatine göre açık/kapalı, özet ve özel gün bildirimi`

---

### Task 4 (Görev 4): Duyuru mantığı

**Dosyalar:**
- Oluştur: `src/lib/announcements/announcements.ts`, `tests/unit/announcements.test.ts`

**Arayüzler:**
- Tüketir: `Announcement`
- Üretir:
```ts
export type AnnouncementStatus = 'Yayında' | 'Planlandı' | 'Süresi doldu';
export function announcementStatus(now: Date, a: Announcement): AnnouncementStatus
export function selectActiveAnnouncement(now: Date, list: Announcement[]): Announcement | null
export function findOverlaps(list: Announcement[], candidate: Pick<Announcement,'id'|'startsAt'|'endsAt'>): Announcement[]
export function pruneForEmbed(now: Date, list: Announcement[]): Announcement[]   // endsAt > now olanlar
```

- [ ] **Adım 1: Başarısız testleri yaz:**
```ts
const A = (id: string, s: string, e: string): Announcement => ({ id, message: id, buttonLabel: null, buttonUrl: null, startsAt: s, endsAt: e, createdAt: s });
const a1 = A('a1', '2027-06-01T00:00:00+03:00', '2027-06-30T00:00:00+03:00');
const a2 = A('a2', '2027-06-10T00:00:00+03:00', '2027-06-20T00:00:00+03:00');
it('aktif: başlangıcı en yeni olan', () => expect(selectActiveAnnouncement(new Date('2027-06-15T12:00:00+03:00'), [a1, a2])?.id).toBe('a2'));
it('bitiş anında artık aktif değil', () => expect(selectActiveAnnouncement(new Date('2027-06-30T00:00:00+03:00'), [a1])).toBeNull());
it('durumlar', () => {
  expect(announcementStatus(new Date('2027-05-01T00:00:00+03:00'), a1)).toBe('Planlandı');
  expect(announcementStatus(new Date('2027-06-02T00:00:00+03:00'), a1)).toBe('Yayında');
  expect(announcementStatus(new Date('2027-07-01T00:00:00+03:00'), a1)).toBe('Süresi doldu');
});
it('çakışma kendini saymaz', () => {
  expect(findOverlaps([a1, a2], a2).map(x => x.id)).toEqual(['a1']);
  expect(findOverlaps([a1], { id: 'n', startsAt: '2027-06-30T00:00:00+03:00', endsAt: '2027-07-05T00:00:00+03:00' })).toEqual([]);
});
it('gömme için geçmişi ayıklar', () => expect(pruneForEmbed(new Date('2027-06-25T00:00:00+03:00'), [a1, a2]).map(x => x.id)).toEqual(['a1']));
```
- [ ] **Adım 2:** Çalıştır. Beklenen: BAŞARISIZ.
- [ ] **Adım 3:** Uygula. Aralıklar yarı açık: `[startsAt, endsAt)`.
- [ ] **Adım 4:** Çalıştır. Beklenen: GEÇER.
- [ ] **Adım 5:** Commit: `feat(announcements): aktif duyuru seçimi, durum, çakışma`

---

### Task 5 (Görev 5): İçerik okuma ve JSON-LD

**Dosyalar:**
- Oluştur: `src/lib/supabase/public.ts`, `src/lib/content/getSiteContent.ts`, `src/lib/seo/jsonLd.ts`, `tests/fixtures/supabaseFake.ts`, `tests/fixtures/seedContent.ts`, `tests/unit/getSiteContent.test.ts`, `tests/unit/jsonLd.test.ts`

**Arayüzler:**
- Tüketir: Görev 2 tipleri, `hoursForDate`, `istanbulParts`, `pruneForEmbed`
- Üretir:
```ts
export function createPublicClient(): SupabaseClient                       // çerezsiz anon istemci
export async function getSiteContent(client?: SupabaseClient, now?: Date): Promise<SiteContent>
export function buildVeterinaryJsonLd(content: SiteContent, now: Date, siteUrl: string): Record<string, unknown>
```
- `getSiteContent`:
  - Sorgular paralel çalışır, satırlar camelCase'e eşlenir.
  - Gizli hizmetler (`is_visible = false`) ve boş kalan gruplar çıkarılır. Gruplar ve hizmetler `sort_order`'a göre sıralanır.
  - Galeri `url`'si `storage.from('gallery').getPublicUrl(path)` ile üretilir.
  - Duyurular `pruneForEmbed` ile, özel günler `endDate >= bugün (Istanbul)` ile süzülür.
  - **Herhangi bir sorgu hata dönerse ya da `site_settings` satırı yoksa** `Error('İçerik yüklenemedi: <tablo>')` fırlatır.

- [ ] **Adım 1: Başarısız testleri yaz:**
  (`fakeClient`, `from(t).select().order()` zincirini taklit eden küçük bir test yardımcısıdır. `seedRows` / `seedContent` seed verisinin karşılıklarıdır, `BAYRAM` Görev 3'tekiyle aynıdır.)
```ts
it('sorgu hatası derlemeyi kırar', async () => {
  const failing = fakeClient({ ...seedRows, services: { data: null, error: { message: 'paused' } } });
  await expect(getSiteContent(failing)).rejects.toThrow('İçerik yüklenemedi: services');
});
it('gizli hizmet ve boş grup çıkarılır', async () => {
  const c = await getSiteContent(fakeClient(seedRowsWith({ hideAllIn: 'Teşhis' })));
  expect(c.groups.map(g => g.name)).toEqual(['Tedavi', 'Bakım ve Konaklama']);
});
it('JSON-LD', () => {
  const ld = buildVeterinaryJsonLd({ ...seedContent, specialHours: [BAYRAM] }, new Date('2027-06-10T12:00:00+03:00'), 'https://ornek.test');
  expect(ld['@type']).toBe('VeterinaryCare');
  expect(ld.telephone).toBe('+905428386283');
  expect(ld.openingHoursSpecification).toContainEqual({ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Sunday'], opens: '09:00', closes: '21:00' });
  expect(ld.specialOpeningHoursSpecification).toContainEqual(expect.objectContaining({ validFrom: '2027-06-15', validThrough: '2027-06-18', opens: '00:00', closes: '00:00' }));
  expect(ld.sameAs).toEqual(['https://www.instagram.com/petklinikum/', 'https://youtu.be/NBZ1P7GOPmc']);
});
```
- [ ] **Adım 2:** Çalıştır. Beklenen: BAŞARISIZ.
- [ ] **Adım 3:** Uygula. Kurallar:
  - JSON-LD'de aynı saatlere sahip günler tek `OpeningHoursSpecification` altında gruplanır.
  - Kapalı özel gün `opens: '00:00', closes: '00:00'` olarak yazılır (schema.org'un kapalı gün kuralı).
  - `address` bir `PostalAddress` nesnesidir: `addressLocality: 'Beykoz'`, `addressRegion: 'İstanbul'`, `postalCode: '34800'`, `addressCountry: 'TR'`, `streetAddress` ise adresin ilk kısmı.
- [ ] **Adım 4:** Çalıştır. Beklenen: GEÇER.
- [ ] **Adım 5:** Commit: `feat(content): derleme anı içerik okuma ve VeterinaryCare JSON-LD`

---

### Task 6 (Görev 6): Ana sayfanın statik bölümleri ve galeri görüntüleyici

**Dosyalar:**
- Oluştur: `src/lib/text/emphasis.ts`, `src/components/icons.ts`, `src/components/site/{Header,Hero,Services,Gallery,GalleryLightbox,Contact,Footer}.tsx` (+ eş adlı `.module.css`), `public/logo.svg`, `public/og.jpg`, `src/app/robots.ts`, `src/app/sitemap.ts`, `tests/unit/emphasis.test.ts`, `tests/fixtures/db.ts`, `tests/e2e/home.spec.ts`
- Değiştir: `src/app/page.tsx`, `src/app/layout.tsx` (metadata)

**Arayüzler:**
- Tüketir: `getSiteContent`, `buildVeterinaryJsonLd`, `summarizeWeeklyHours`, `hoursForDate`, `TR_DAY_NAMES`
- Üretir:
  - `splitEmphasis(text: string): Array<{ text: string; em: boolean }>`
  - `ICONS: Record<IconKey, LucideIcon>`
  - `tests/fixtures/db.ts`: `resetContent()` (service role ile tüm içerik tablolarını seed değerlerine döndürür, galeri kovasını boşaltır), `addGalleryFixtures(n)`, `addAnnouncement(a)`, `addSpecialHour(s)`
  - Hero'da `data-slot="particles"` olan boş bir kapsayıcı (Görev 8 doldurur). `data-slot="announcement"`, `data-slot="open-status"` ve `data-slot="special-notice"` yer tutucuları (Görev 7 doldurur).
- `page.tsx`: `export const revalidate = 86400`, async sunucu bileşeni, JSON-LD'yi `<script type="application/ld+json">` ile basar.
- Logo: `public/logo.svg` yer tutucu (turuncu yuvarlatılmış kare içinde beyaz artı). Header'da yanına "Pet Klinikum / VETERİNER KLİNİĞİ" yazılır. Gerçek logo gelince yalnızca bu dosya değişir.

- [ ] **Adım 1: Başarısız testleri yaz** (her e2e testinden önce `resetContent()`):
```ts
// unit
expect(splitEmphasis('Sevgiyle muayene, *özenle* tedavi.')).toEqual([{ text: 'Sevgiyle muayene, ', em: false }, { text: 'özenle', em: true }, { text: ' tedavi.', em: false }]);
expect(splitEmphasis('Yıldızsız')).toEqual([{ text: 'Yıldızsız', em: false }]);
// e2e
test('ana eylemler', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Hemen Ara' }).first()).toHaveAttribute('href', 'tel:+905428386283');
  await expect(page.getByRole('link', { name: 'Yol Tarifi Al' }).first()).toHaveAttribute('href', 'https://maps.app.goo.gl/CwjxFgQWugqDgszC6');
});
test('3 grup, 11 hizmet', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hizmetler [data-group]')).toHaveText(['Tedavi', 'Teşhis', 'Bakım ve Konaklama']);
  await expect(page.locator('#hizmetler [data-service]')).toHaveCount(11);
});
test('iletişim: adres, saat tablosu, sosyal', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#iletisim')).toContainText('Baki Sk. No:10');
  await expect(page.locator('#iletisim tbody tr')).toHaveCount(7);
  await expect(page.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/petklinikum/');
});
test('galeri boşsa bölüm ve menü bağlantısı yok', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('#galeri')).toHaveCount(0); await expect(page.getByRole('link', { name: 'Galeri' })).toHaveCount(0);
});
test('galeri görüntüleyici', async ({ page }) => {
  await addGalleryFixtures(2); await page.goto('/');
  await page.locator('#galeri img').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight'); await expect(page.getByRole('dialog')).toContainText('2 / 2');
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('robots paneli engeller', async ({ request }) => expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /yonetim'));
```
  Not: Statik sayfa derleme anında üretildiği için veriyi değiştiren testler sayfayı önce `revalidatePath`'i tetikleyen test yardımcı rotasıyla yeniler. Rota: `POST /api/test/revalidate`, yalnızca `process.env.E2E === '1'` iken var olur ve `x-test-secret` başlığını ister. Bunu `tests/fixtures/db.ts`'teki yardımcılar sonunda çağırır.
- [ ] **Adım 2:** Çalıştır: `npx vitest run tests/unit/emphasis.test.ts && npx playwright test tests/e2e/home.spec.ts`. Beklenen: BAŞARISIZ.
- [ ] **Adım 3:** Bileşenleri ve `src/app/api/test/revalidate/route.ts`'i uygula. Görsel düzen referans mockup v2 / sahne C'den alınır:
  - Hero: solda metin, sağda parçacık alanı. Mobilde metin alta iner.
  - Header: mobilde hamburger yerine yalnızca logo ve küçük bir "Ara" ikon butonu.
  - Hizmetler: grup başlıklı kart ızgarası.
  - Galeri: 4 sütunlu ızgara, ilk görsel 2×2, mobilde 2 sütun. `next/image` kullanır (`width`/`height` veritabanından), alt metin boşsa `Pet Klinikum'dan bir kare`. Görüntüleyici `yet-another-react-lightbox`, `Counter` eklentisiyle.
  - Metadata: başlık `Pet Klinikum Veteriner Kliniği · Kavacık, Beykoz`, açıklama 150 karakterin altında, Open Graph görseli `public/og.jpg`.
  - `robots.ts`: `/yonetim` ve `/api` için Disallow. `sitemap.ts`: yalnızca `/`.
- [ ] **Adım 4:** Testleri çalıştır. Beklenen: GEÇER.
- [ ] **Adım 5:** Commit: `feat(site): statik ana sayfa bölümleri, galeri görüntüleyici, SEO`

---

### Task 7 (Görev 7): Zamana bağlı istemci bileşenleri

**Dosyalar:**
- Oluştur: `src/components/site/AnnouncementBar.tsx`, `src/components/site/OpenStatus.tsx`, `src/components/site/SpecialNotice.tsx`, `tests/e2e/time.spec.ts`
- Değiştir: `src/app/page.tsx`, `Hero.tsx`, `Contact.tsx` (yer tutucuları bağla)

**Arayüzler:**
- Tüketir: `selectActiveAnnouncement`, `getOpenStatus`, `upcomingSpecialNotice`, `addAnnouncement`, `addSpecialHour`
- Üretir: `<AnnouncementBar announcements={Announcement[]} />`, `<OpenStatus weekly special />` (`data-testid="open-status"`), `<SpecialNotice special />` (`data-testid="special-notice"`).
  - Hepsi `'use client'`. Sunucuda hiçbir şey render etmezler (hydration uyuşmazlığını önlemek için), değerleri `useEffect` içinde hesaplarlar ve 60 saniyede bir yenilerler.
- Duyuru şeridi: turuncu zemin, metin ve varsa buton. `role="region"`, `aria-label="Duyuru"`.

- [ ] **Adım 1: Başarısız testleri yaz** (Playwright `page.clock`; `beforeEach`: `resetContent()`, `addAnnouncement` ile `2027-06-10 09:00 → 2027-06-12 09:00 +03:00` aralıklı duyuru, `addSpecialHour(BAYRAM)`):
```ts
test.use({ timezoneId: 'America/New_York' });
test('duyuru zamanında görünür ve kaybolur', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-10T08:59:00+03:00')); await page.goto('/');
  await expect(page.getByRole('region', { name: 'Duyuru' })).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2027-06-10T09:01:00+03:00')); await page.reload();
  await expect(page.getByRole('region', { name: 'Duyuru' })).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-06-12T09:00:00+03:00')); await page.reload();
  await expect(page.getByRole('region', { name: 'Duyuru' })).toHaveCount(0);
});
test('açık/kapalı Istanbul saatine göre', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-14T21:30:00+03:00')); await page.goto('/');
  await expect(page.getByTestId('open-status')).toHaveText('Şu an açık · Kapanış 22:00');
});
test('yaklaşan bayram bildirimi', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-06-10T12:00:00+03:00')); await page.goto('/');
  await expect(page.getByTestId('special-notice').first()).toHaveText('15–18 Haziran: Kapalı (Kurban Bayramı)');
});
```
  (Not: Sunucu tarafındaki `pruneForEmbed` gerçek saati kullanır. Fixture tarihleri 2027'de olduğu sürece testler bugünün tarihinden bağımsız çalışır.)
- [ ] **Adım 2:** Çalıştır. Beklenen: BAŞARISIZ.
- [ ] **Adım 3:** Bileşenleri uygula ve sayfaya bağla:
  - `OpenStatus` hero'daki saat satırının yanında yer alır. Açıksa yeşil, kapalıysa krem bir nokta gösterir.
  - `SpecialNotice` hem hero'da hem iletişim bölümünde gösterilir.
- [ ] **Adım 4:** Çalıştır. Beklenen: GEÇER.
- [ ] **Adım 5:** Commit: `feat(site): duyuru şeridi, şu an açık göstergesi, özel gün bildirimi`

---

### Task 8 (Görev 8): Three.js parçacık ilk ekranı

**Dosyalar:**
- Oluştur: `src/components/site/hero/shapes.ts`, `src/components/site/hero/particleScene.ts`, `src/components/site/hero/HeroParticles.tsx`, `src/components/site/hero/PawFallback.tsx`, `tests/unit/shapes.test.ts`, `tests/e2e/hero.spec.ts`
- Değiştir: `Hero.tsx`

**Arayüzler:**
- Üretir:
```ts
// shapes.ts (three içermez)
export function mulberry32(seed: number): () => number
export function sampleShapes(count: number, rand?: () => number): { paw: Float32Array; cross: Float32Array; heart: Float32Array }  // her biri count*3
// particleScene.ts
export function createParticleScene(canvas: HTMLCanvasElement, opts: { count: number }): { dispose(): void }
```
- `HeroParticles` (`'use client'`):
  - `prefers-reduced-motion: reduce` ya da WebGL yoksa yalnızca `<PawFallback />` (statik SVG pati, `data-testid="paw-fallback"`) gösterir.
  - Aksi halde `requestIdleCallback`'ten sonra (yoksa 300 ms `setTimeout`) `import('./particleScene')` ile sahneyi dinamik olarak yükler.
  - Parçacık sayısı: `matchMedia('(max-width: 820px)')` ise 2000, değilse 4000.
  - `document.hidden` iken animasyon döngüsü durur. Bileşen kaldırılınca `dispose()` çağrılır.
- Sahne davranışı mockup'taki C sahnesinin aynısı: şekiller 3,6 saniyede bir değişir, değişimde nabız etkisi olur, fare 1,6 birim yarıçapta itiş uygular, renkler paletten alınır, additive blending kullanılır. `canvas` için `aria-hidden="true"`.
- Şekiller mockup'taki gibi 220×220'lik bir 2D canvas'a çizilip piksel örneklenerek üretilir ve 5,6 ile ölçeklenir. Tarayıcıda `OffscreenCanvas` kullanılır. Vitest'te `canvas` (node-canvas) dev bağımlılığı jsdom'a sağlanır.

- [ ] **Adım 1: Başarısız testleri yaz:**
```ts
it('her şekil count*3 uzunlukta ve sınırlar içinde', () => {
  const s = sampleShapes(500, mulberry32(1));
  for (const arr of [s.paw, s.cross, s.heart]) {
    expect(arr).toHaveLength(1500);
    for (let i = 0; i < arr.length; i += 3) { expect(Math.abs(arr[i])).toBeLessThanOrEqual(2.8); expect(Math.abs(arr[i+1])).toBeLessThanOrEqual(2.8); }
  }
});
// e2e
test.describe('azaltılmış hareket', () => {
  test.use({ reducedMotion: 'reduce' });
  test('statik pati, canvas yok', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('paw-fallback')).toBeVisible();
    await expect(page.locator('[data-slot="particles"] canvas')).toHaveCount(0);
  });
});
test('butonlar efekt yüklenmeden tıklanabilir', async ({ page }) => {
  await page.route('**/*particleScene*', r => new Promise(res => setTimeout(() => res(r.continue()), 5000)));
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Hemen Ara' }).first()).toBeVisible({ timeout: 1500 });
});
test('masaüstünde canvas oluşur', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('[data-slot="particles"] canvas')).toBeVisible({ timeout: 5000 });
});
```
- [ ] **Adım 2:** Çalıştır. Beklenen: BAŞARISIZ.
- [ ] **Adım 3:** Uygula.
- [ ] **Adım 4:** Çalıştır. Beklenen: GEÇER. Elle de kontrol et: `npm run dev`, masaüstünde ve Chrome mobil emülasyonunda (Pixel 7) akıcı mı, CPU 4× yavaşlatmada hero metni hemen görünüyor mu?
- [ ] **Adım 5:** Commit: `feat(hero): Three.js pati-artı-kalp parçacıkları, statik yedek`

---

### Task 9 (Görev 9): Panel kimlik doğrulaması ve iskelet

**Dosyalar:**
- Oluştur: `src/lib/supabase/server.ts`, `src/lib/supabase/browser.ts`, `src/lib/auth.ts`, `middleware.ts`, `src/app/yonetim/layout.tsx`, `src/app/yonetim/page.tsx`, `src/app/yonetim/PanelNav.tsx`, `src/app/yonetim/giris/{page.tsx,actions.ts}`, `src/app/yonetim/sifre-sifirla/page.tsx`, `src/app/yonetim/yeni-sifre/page.tsx`, `tests/e2e/global-setup.ts`, `tests/e2e/auth.spec.ts`

**Arayüzler:**
- Üretir:
```ts
export async function createServerSupabase(): Promise<SupabaseClient>   // @supabase/ssr, cookies() ile
export function createBrowserSupabase(): SupabaseClient
export async function requireUser(): Promise<User>                       // yoksa redirect('/yonetim/giris')
export async function signIn(prev: { error?: string } | null, formData: FormData): Promise<{ error?: string }>
export async function signOut(): Promise<void>
```
- `middleware.ts`: matcher `/yonetim/:path*`. Oturumu yeniler. Giriş yapılmamışsa `giris`, `sifre-sifirla`, `yeni-sifre` dışındaki yolları `/yonetim/giris`'e yönlendirir.
- Panel menüsü: **Genel Bilgiler · Çalışma Saatleri · Hizmetler · Galeri · Duyurular · Çıkış**. Mobilde alt sekme çubuğu, masaüstünde sol menü. `/yonetim` → `/yonetim/genel`.
- `yonetim/layout.tsx`: `export const metadata = { robots: { index: false } }`.
- Türkçe hata metinleri: hatalı giriş `E-posta veya şifre hatalı.`, ağ hatası `Bağlantı kurulamadı. Lütfen tekrar deneyin.`
- `global-setup.ts`: Service role ile `TEST_ADMIN_EMAIL` / `TEST_ADMIN_PASSWORD` test kullanıcısını oluşturur (zaten varsa geçer), giriş yapar ve panel testleri için `storageState` dosyasını kaydeder. Bu değerler yalnızca yerel `.env.test.local` ve CI sırlarında tutulur.

- [ ] **Adım 1: Başarısız testleri yaz:**
```ts
test('girişsiz panel → giriş sayfası', async ({ page }) => { await page.goto('/yonetim/hizmetler'); await expect(page).toHaveURL(/\/yonetim\/giris$/); });
test('hatalı şifre Türkçe hata', async ({ page }) => {
  await page.goto('/yonetim/giris');
  await page.getByLabel('E-posta').fill(process.env.TEST_ADMIN_EMAIL!); await page.getByLabel('Şifre').fill('yanlis-sifre');
  await page.getByRole('button', { name: 'Giriş Yap' }).click();
  await expect(page.getByRole('alert')).toHaveText('E-posta veya şifre hatalı.');
});
test('başarılı giriş ve çıkış', async ({ page }) => { /* doğru bilgilerle → URL /yonetim/genel; "Çıkış" → URL /yonetim/giris */ });
test('kayıt kapalı', async () => {
  const { error } = await anonClient().auth.signUp({ email: 'yeni@ornek.test', password: 'Test-12345' });
  expect(error).not.toBeNull();
});
```
- [ ] **Adım 2:** Çalıştır. Beklenen: BAŞARISIZ.
- [ ] **Adım 3:** Uygula. Şifre sıfırlama akışı: `resetPasswordForEmail` (`redirectTo: <site>/yonetim/yeni-sifre`) → `/yonetim/yeni-sifre` → `updateUser({ password })` → `Şifreniz güncellendi.` SMTP yayın aşamasında bağlanacak (Görev 15). Yerelde Supabase'in Inbucket'i ile elle denenir.
- [ ] **Adım 4:** Çalıştır. Beklenen: GEÇER.
- [ ] **Adım 5:** Commit: `feat(panel): Supabase oturumu, giriş/çıkış, şifre sıfırlama, panel iskeleti`

---

### Task 10 (Görev 10): Ortak panel kalıbı (kaydet → doğrula → yaz → yenile)

**Dosyalar:**
- Oluştur: `src/lib/panel/action.ts`, `src/components/panel/{Field,SubmitButton,FormMessage,ConfirmDialog}.tsx`, `tests/unit/panelAction.test.ts`

**Arayüzler:**
- Tüketir: `requireUser`, `createServerSupabase`
- Üretir:
```ts
export type ActionResult = { ok: true; message: string; warning?: string } | { ok: false; message: string; fieldErrors?: Record<string, string> };
export function panelAction<S extends z.ZodTypeAny>(schema: S, write: (data: z.infer<S>, db: SupabaseClient) => Promise<{ warning?: string } | void>): (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>
```
- `panelAction` sırası: `requireUser` → `schema.safeParse(Object.fromEntries(fd))` → `write` → `revalidatePath('/')` → `{ ok: true, message: 'Kaydedildi. Değişiklik birkaç saniye içinde sitede.' }` (`write`'ın döndürdüğü `warning` varsa eklenir).
  - Veritabanı hatasında `{ ok: false, message: 'Kaydedilemedi. Lütfen tekrar deneyin.' }` döner ve hata sunucuda loglanır.
  - Doğrulama hatasında `fieldErrors` dolar ve form alanları korunur (`useActionState`).
- `ConfirmDialog`: silme onayları için, metni prop olarak alır.

- [ ] **Adım 1: Başarısız test** (`vi.mock` ile `requireUser` ve `next/cache` sahte):
  - Geçerli veri → `revalidatePath` `'/'` ile bir kez çağrılır, `ok: true`.
  - Geçersiz veri → `write` çağrılmaz, `fieldErrors` dolu.
  - `write` hata fırlatır → `{ ok: false, message: 'Kaydedilemedi. Lütfen tekrar deneyin.' }`.
- [ ] **Adım 2:** Çalıştır → BAŞARISIZ. **Adım 3:** Uygula. **Adım 4:** Çalıştır → GEÇER.
- [ ] **Adım 5:** Commit: `feat(panel): ortak kaydetme kalıbı`

---

### Task 11 (Görev 11): Genel Bilgiler, Çalışma Saatleri ve Özel Günler ekranları

**Dosyalar:**
- Oluştur: `src/lib/validation/settings.ts`, `src/lib/validation/hours.ts`, `src/app/yonetim/genel/{page.tsx,actions.ts}`, `src/app/yonetim/saatler/{page.tsx,actions.ts,SpecialHoursList.tsx}`, `tests/unit/validation-settings-hours.test.ts`, `tests/e2e/panel-settings.spec.ts`

**Arayüzler:**
- Tüketir: `panelAction`, `istanbulParts`, `TR_DAY_NAMES`
- Üretir: `settingsSchema`, `weeklyHoursSchema` (7 gün tek formda; alan adları `d0_opensAt`, `d0_closesAt`, `d0_isClosed` … `d6_*`), `specialHourSchema`. Eylemler: `saveSettings`, `saveWeeklyHours`, `upsertSpecialHour`, `deleteSpecialHour`.
- Doğrulama kuralları ve Türkçe mesajlar:
  - **Telefon:** Görünen biçim serbest metin. `phoneE164`, `/^\+90\d{10}$/` desenine uymalı → `Telefon +90 ile başlamalı ve 12 haneli olmalı.`
  - **URL'ler:** `https://` ile başlamalı → `Geçerli bir bağlantı girin (https:// ile başlamalı).`
  - **Hero başlığı:** 5–80 karakter. Alan altında ipucu: `Vurgulamak istediğiniz kelimeyi *yıldız* içine alın.`
  - **Saatler:** Açık günde `opensAt < closesAt` olmalı → `Kapanış saati açılıştan sonra olmalı.`
  - **Özel gün:** `endDate >= startDate` olmalı → `Bitiş tarihi başlangıçtan önce olamaz.` Kapalı değilse iki saat de zorunlu ve sıralı olmalı.
- Özel günler listesinde geçmiş kayıtlar `opacity: .5` ile soluk gösterilir, en yakın tarih en üstte.

- [ ] **Adım 1: Başarısız testleri yaz.** Şema birim testleri: yukarıdaki her kural için bir geçerli ve bir geçersiz örnek. e2e (`beforeEach: resetContent()`):
```ts
test('telefon değişince ana sayfada görünür', async ({ page }) => {
  await page.goto('/yonetim/genel');
  await page.getByLabel('Görünen telefon').fill('0542 000 00 00'); await page.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByText('Kaydedildi.', { exact: false })).toBeVisible();
  await page.goto('/'); await expect(page.getByText('0542 000 00 00').first()).toBeVisible();
});
test('özel gün eklenir, sitede bildirimi çıkar', async ({ page }) => {
  /* panelde 2027-06-15 → 2027-06-18, Kapalı, not "Kurban Bayramı" ekle;
     page.clock.setFixedTime(2027-06-10T12:00+03:00); ana sayfada special-notice = "15–18 Haziran: Kapalı (Kurban Bayramı)" */
});
test('hatalı saat aralığı reddedilir', async ({ page }) => {
  /* Pazartesi açılış 22:00, kapanış 08:30 → "Kapanış saati açılıştan sonra olmalı." görünür; ana sayfa değişmez */
});
```
- [ ] **Adım 2:** Çalıştır → BAŞARISIZ. **Adım 3:** Uygula. Formlar mobilde tek sütun olur. Saat girişleri `<input type="time">`, tarih girişleri `<input type="date">`. **Adım 4:** Çalıştır → GEÇER.
- [ ] **Adım 5:** Commit: `feat(panel): genel bilgiler, çalışma saatleri, özel günler`

---

### Task 12 (Görev 12): Hizmetler ekranı

**Dosyalar:**
- Oluştur: `src/lib/validation/services.ts`, `src/app/yonetim/hizmetler/{page.tsx,actions.ts,ServiceList.tsx,ServiceForm.tsx,IconPicker.tsx}`, `tests/unit/validation-services.test.ts`, `tests/e2e/panel-services.spec.ts`

**Arayüzler:**
- Tüketir: `panelAction`, `ConfirmDialog`, `ICONS`, `IconKey`
- Üretir:
  - `serviceSchema`: title 2–40 karakter, description 10–200 karakter, icon `IconKey` içinden, groupId uuid.
  - Eylemler: `createService`, `updateService`, `deleteService` (onay metni: `"<başlık>" silinsin mi? Bu işlem geri alınamaz.`), `setServiceVisibility(id: string, visible: boolean)`, `reorderServices(groupId: string, orderedIds: string[])`.
- Sıralama `@dnd-kit/sortable` ile grup içinde yapılır. Klavye ve dokunmatik sensörler açık. Bırakınca `reorderServices` çağrılır (`sort_order = index`). Yeni hizmet seçilen grubun sonuna eklenir.

- [ ] **Adım 1: Başarısız testleri yaz:**
  - **Birim:** Şemanın sınır değerleri (1, 2, 40, 41 karakter başlık; geçersiz ikon).
  - **e2e 1:** "Pet Kuaför" gizlenir → ana sayfada `[data-service]` sayısı 10 olur, tekrar gösterilince 11.
  - **e2e 2:** Yeni hizmet eklenir ("Diş Bakımı", Tedavi grubu, `heart-pulse` ikonu, açıklama "Diş taşı temizliği ve ağız sağlığı kontrolü.") → ana sayfada Tedavi grubunun son kartı olur.
  - **e2e 3:** Teşhis grubunda "Röntgen" klavyeyle bir yukarı taşınır (tutamaca odaklan, `Space`, `ArrowUp`, `Space`) → ana sayfada Teşhis sırası Röntgen, Ultrason, Laboratuvar olur.
- [ ] **Adım 2:** Çalıştır → BAŞARISIZ. **Adım 3:** Uygula. **Adım 4:** Çalıştır → GEÇER.
- [ ] **Adım 5:** Commit: `feat(panel): hizmet ekleme, düzenleme, gizleme, sıralama`

---

### Task 13 (Görev 13): Galeri ekranı

**Dosyalar:**
- Oluştur: `src/lib/panel/imageUpload.ts`, `src/app/yonetim/galeri/{page.tsx,actions.ts,GalleryManager.tsx}`, `tests/unit/imageUpload.test.ts`, `tests/e2e/panel-gallery.spec.ts`, `tests/fixtures/{buyuk.jpg,belge.pdf}` (`buyuk.jpg` 4000×3000)

**Arayüzler:**
- Tüketir: `panelAction`, `ConfirmDialog`, `createBrowserSupabase`
- Üretir:
```ts
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_BYTES = 25 * 1024 * 1024;
export function validateImageFile(file: File): string | null      // hata mesajı ya da null
export async function prepareImage(file: File): Promise<{ blob: Blob; width: number; height: number }>  // uzun kenar ≤ 2000, WebP, kalite 0.82
```
- Eylemler: `registerImage({ storagePath, altText, width, height })`, `updateAltText(id, altText)`, `deleteImage(id)`, `reorderImages(orderedIds: string[])`.
  - Yükleme tarayıcıdan `createBrowserSupabase().storage` ile yapılır, kayıt Server Action ile.
  - `deleteImage` önce storage nesnesini, sonra satırı siler (onaylı).
- Dosya adı: `<yyyy>/<uuid>.webp` (`gallery` kovası içinde).
- Mesajlar:
  - Desteklenmeyen tür → `Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.`
  - `MAX_BYTES` üstü → `Dosya çok büyük (en fazla 25 MB).`
  - Yükleme sırasında her dosya için ilerleme gösterilir. Biri başarısız olursa diğerleri devam eder.

- [ ] **Adım 1: Başarısız testleri yaz:**
```ts
it('türleri ayırır', () => {
  expect(validateImageFile(new File(['x'], 'a.pdf', { type: 'application/pdf' }))).toBe('Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.');
  expect(validateImageFile(new File(['x'], 'a.heic', { type: 'image/heic' }))).toBe('Bu dosya türü desteklenmiyor. JPG, PNG veya WebP yükleyin.');
  expect(validateImageFile(new File(['x'], 'a.jpg', { type: 'image/jpeg' }))).toBeNull();
});
it('boyut sınırı', () => {
  const big = new File([new Uint8Array(MAX_BYTES + 1)], 'b.jpg', { type: 'image/jpeg' });
  expect(validateImageFile(big)).toBe('Dosya çok büyük (en fazla 25 MB).');
});
// e2e
test('büyük JPEG küçültülerek yüklenir ve sitede görünür', async ({ page }) => {
  await page.goto('/yonetim/galeri');
  await page.getByLabel('Fotoğraf yükle').setInputFiles('tests/fixtures/buyuk.jpg');
  await expect(page.getByTestId('gallery-item')).toHaveCount(1);
  const { data } = await service.from('gallery_images').select('width,height').single();
  expect(Math.max(data!.width, data!.height)).toBe(2000);
  await page.goto('/'); await expect(page.locator('#galeri img')).toHaveCount(1);
});
test('PDF reddedilir', async ({ page }) => { /* belge.pdf → hata metni görünür, gallery_images boş */ });
test('silme storage nesnesini de siler', async ({ page }) => { /* yükle, sil + onay → gallery_images boş ve storage.from('gallery').list(yıl) boş */ });
```
- [ ] **Adım 2:** Çalıştır → BAŞARISIZ. **Adım 3:** Uygula (`browser-image-compression`, `maxWidthOrHeight: 2000`, `fileType: 'image/webp'`, `initialQuality: 0.82`). **Adım 4:** Çalıştır → GEÇER.
- [ ] **Adım 5:** Commit: `feat(panel): galeri yükleme, küçültme, sıralama, silme`

---

### Task 14 (Görev 14): Duyurular ekranı

**Dosyalar:**
- Oluştur: `src/lib/validation/announcements.ts`, `src/app/yonetim/duyurular/{page.tsx,actions.ts,AnnouncementForm.tsx}`, `tests/unit/validation-announcements.test.ts`, `tests/e2e/panel-announcements.spec.ts`

**Arayüzler:**
- Tüketir: `panelAction`, `ConfirmDialog`, `announcementStatus`, `findOverlaps`, `istanbulLocalToISO`, `isoToIstanbulLocal`
- Üretir:
  - `announcementSchema`: Form alanları `message`, `startsLocal`, `endsLocal`, `buttonLabel`, `buttonUrl`. Çıktısı `{ message, startsAt, endsAt, buttonLabel: string | null, buttonUrl: string | null }`. Yerel saatler `istanbulLocalToISO` ile dönüştürülür.
  - Eylemler: `createAnnouncement`, `updateAnnouncement`, `deleteAnnouncement`.
- Kurallar ve mesajlar:
  - **Metin:** 3–160 karakter.
  - **Bitiş:** Başlangıçtan sonra olmalı → `Bitiş, başlangıçtan sonra olmalı.`
  - **Buton:** Yazı ve link birlikte girilir ya da ikisi de boş kalır → `Buton için hem yazı hem bağlantı girin.`
  - **Link:** Yalnızca `https://` ya da `tel:` ile başlayabilir → `Bağlantı https:// veya tel: ile başlamalı.`
  - **Çakışma:** Kaydetmeyi engellemez, `write` bir `warning` döndürür: `Bu tarihlerde başka bir duyuru da var; sitede başlangıcı en yeni olan gösterilir.`
- Liste en yeni başlangıç en üstte olacak şekilde sıralanır. Her satırda durum rozeti (`Yayında` turuncu, `Planlandı` krem, `Süresi doldu` gri) ve Düzenle/Sil düğmeleri bulunur.

- [ ] **Adım 1: Başarısız testleri yaz:**
```ts
const base = { message: 'Bayramda 10:00–18:00 açığız', startsLocal: '2027-06-15T00:00', endsLocal: '2027-06-19T00:00', buttonLabel: '', buttonUrl: '' };
const msg = (r: z.SafeParseReturnType<unknown, unknown>) => r.success ? '' : r.error.issues.map(i => i.message).join(' | ');
it('geçerli', () => expect(announcementSchema.safeParse(base).success).toBe(true));
it('bitiş önce', () => expect(msg(announcementSchema.safeParse({ ...base, endsLocal: '2027-06-14T00:00' }))).toContain('Bitiş, başlangıçtan sonra olmalı.'));
it('javascript: reddedilir', () => expect(msg(announcementSchema.safeParse({ ...base, buttonLabel: 'Tıkla', buttonUrl: 'javascript:alert(1)' }))).toContain('Bağlantı https:// veya tel: ile başlamalı.'));
it('yarım buton', () => expect(msg(announcementSchema.safeParse({ ...base, buttonLabel: 'Ara' }))).toContain('Buton için hem yazı hem bağlantı girin.'));
it('Istanbul saatine çevrilir', () => expect(announcementSchema.parse(base).startsAt).toBe('2027-06-15T00:00:00+03:00'));
// e2e
test('oluşturulan duyuru, zamanı gelince sitede', async ({ page }) => {
  /* panelden base ile oluştur → listede "Planlandı"; page.clock.setFixedTime(2027-06-16T12:00+03:00) ile ana sayfa → region "Duyuru" metni içerir */
});
test('çakışma uyarısı', async ({ page }) => { /* iki çakışan duyuru → ikincisinde uyarı metni görünür, ikisi de listede */ });
```
- [ ] **Adım 2:** Çalıştır → BAŞARISIZ. **Adım 3:** Uygula. **Adım 4:** Çalıştır → GEÇER.
- [ ] **Adım 5:** Commit: `feat(panel): zamanlanmış duyurular`

---

### Task 15 (Görev 15): CI, canlı tutma, VPS yayın altyapısı

**Dosyalar:**
- Oluştur: `.github/workflows/ci.yml`, `.github/workflows/keepalive.yml`, `.github/workflows/deploy.yml`, `deploy/petklinikum.service`, `deploy/nginx-petklinikum.conf`, `deploy/SUNUCU-KURULUMU.md`, `scripts/smoke-standalone.mjs`

**Arayüzler:**
- `ci.yml` (her push/PR):
  1. `npm ci`, `typecheck`, `lint`
  2. `supabase start`
  3. `npm test`, `npm run test:int`
  4. `E2E=1 npm run test:e2e`
  5. `npm run build`
  6. `node scripts/smoke-standalone.mjs`
- `scripts/smoke-standalone.mjs`: `.next/standalone`'a `public/` ve `.next/static` kopyalar. `PORT=3123 node server.js`'i başlatır, `GET /` yanıtının 200 olduğunu ve gövdede `Hemen Ara` geçtiğini kontrol eder, sonra kapatır. Başarıda `OK 200` yazar ve 0 ile çıkar, aksi halde 1 ile.
- `keepalive.yml`: `schedule: cron '17 6 * * *'` (günlük) ve `workflow_dispatch`. Komut: `curl -fsS "$SUPABASE_URL/rest/v1/site_settings?select=clinic_name" -H "apikey: $SUPABASE_ANON_KEY"`. Başarısızlıkta iş kırmızı olur, GitHub e-postayla bildirir.
- `deploy.yml` (`workflow_run`: `ci` `main`'de başarılı olunca):
  1. Üretim ortam değişkenleriyle `npm run build`
  2. `standalone` + `public` + `.next/static` paketlenir
  3. `rsync` ile `deploy@$DEPLOY_HOST:/srv/petklinikum/releases/<sha>`
  4. `current` sembolik bağlantısı yeni sürüme çevrilir
  5. `sudo systemctl restart petklinikum`
  6. `curl -fsS https://$SITE_HOST/` ile sağlık kontrolü. Başarısızsa `current` önceki sürüme döndürülür, servis yeniden başlatılır ve iş başarısız sayılır.
  7. Son 5 sürüm tutulur.

  Sırlar: `DEPLOY_SSH_KEY`, `DEPLOY_HOST`, `SITE_HOST`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.
- `petklinikum.service`: `WorkingDirectory=/srv/petklinikum/current`, `ExecStart=/usr/bin/node server.js`, `Environment=PORT=3000 HOSTNAME=127.0.0.1 NODE_ENV=production`, `Restart=always`, `User=deploy`.
- `nginx-petklinikum.conf`:
  - `proxy_pass http://127.0.0.1:3000`
  - `/_next/static/` için `expires 1y` ve `Cache-Control: public, immutable`
  - gzip açık
  - `client_max_body_size 30m`
  - HTTP → HTTPS yönlendirmesi (certbot ekler)
- `SUNUCU-KURULUMU.md` (Ubuntu 24.04, Güzel Hosting TR-VPS-2), adım adım komutlarla:
  1. `deploy` kullanıcısı oluştur, SSH anahtarıyla giriş, root ve şifreyle girişi kapat
  2. `ufw allow 22,80,443/tcp`
  3. `unattended-upgrades` ve `fail2ban` kur
  4. NodeSource ile Node 20 LTS kur
  5. Nginx kur ve yapılandırmayı bağla
  6. `certbot --nginx -d <alan-adı> -d www.<alan-adı>`
  7. `systemd` servisini kur
  8. `deploy` kullanıcısına sudoers ile yalnızca `systemctl restart petklinikum` yetkisi ver
  9. Supabase üretim projesini kur: `supabase link` + `db push` + `seed.sql` + kayıt kapalı + panel hesaplarını Dashboard'dan aç + SMTP'yi bağla (Brevo/Resend, gönderen `noreply@<alan-adı>`, SPF/DKIM kayıtları alan adı DNS'ine)
  10. Alan adı DNS'inde `A` kaydı → VPS IP
  11. GitHub sırlarını gir, ilk yayını `workflow_dispatch` ile başlat

- [ ] **Adım 1:** `scripts/smoke-standalone.mjs`'i yaz. `.next` yokken çalıştır. Beklenen: çıkış kodu 1, "derleme bulunamadı" mesajı.
- [ ] **Adım 2:** `npm run build && node scripts/smoke-standalone.mjs`. Beklenen: `OK 200`, çıkış kodu 0.
- [ ] **Adım 3:** İş akışlarını, servis ve nginx dosyalarını, kurulum belgesini yaz. Doğrula:
  - `npx actionlint` (ya da `docker run rhysd/actionlint`) → hata yok
  - `docker run --rm -v $PWD/deploy/nginx-petklinikum.conf:/etc/nginx/conf.d/default.conf:ro nginx:stable nginx -t` → `syntax is ok` (sertifika satırları certbot'tan önceki haliyle)
- [ ] **Adım 4:** Commit: `ci: test, canlı tutma, VPS yayın iş akışı ve sunucu kurulum belgesi`

> Gerçek sunucu kurulumu ve ilk yayın bu planın dışında. Alan adı kararı verildiğinde `SUNUCU-KURULUMU.md` adım adım uygulanır.
