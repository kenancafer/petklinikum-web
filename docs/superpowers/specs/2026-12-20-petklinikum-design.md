# Pet Klinikum — Web Sitesi ve Yönetim Paneli Tasarımı

Tarih: 2026-12-20 · Durum: Taslak (onay bekliyor)

## 1. Amaç ve neden

Pet Klinikum Veteriner Kliniği (Kavacık, Beykoz/İstanbul) için tek sayfalık, mobil öncelikli bir web sitesi ve içeriği kod bilmeden güncellemeyi sağlayan Türkçe bir yönetim paneli.

- **Ziyaretçinin asıl işi:** Kliniği hemen **aramak** ya da **yol tarifi almak**. Diğer her şey (hizmetler, galeri, saatler) güven verip bu iki eyleme yönlendiren destek içerik.
- **Klinik tercihi:** Ücretler değiştiği için müşterinin aramasını istiyorlar. Bu yüzden tüm eylem çağrıları telefona gider. Fiyat, randevu formu ya da WhatsApp yok.
- **Panelin asıl işi:** Bayram saatleri, kampanya, geçici kapanış gibi duyuruları ve temel bilgileri geliştiriciye ihtiyaç duymadan güncellemek.
- `petklinikum.com` alan adı müşteriye ait, Wix'te kayıtlı ve şu an hiçbir siteye bağlı değil.

## 2. Hedefler / Hedef olmayanlar / Başarısızlık sayılacaklar

**Hedefler**
- İlk ekranda iki net eylem: **Hemen Ara** (`tel:+905428386283`) ve **Yol Tarifi Al** (`https://maps.app.goo.gl/CwjxFgQWugqDgszC6`).
- Telefonda hızlı açılış. İlk ekranın metni ve butonları 3D efekti beklemeden görünür.
- Panelden yapılan bir değişikliğin birkaç saniyede sitede görünmesi.
- Google'da yerel işletme olarak düzgün görünmek (yapılandırılmış veri).

**Hedef olmayanlar (bilerek dışarıda)**
- Online randevu veya talep formu, fiyat listesi, WhatsApp butonu
- Çoklu dil (yalnızca Türkçe), blog
- Ekip veya hekim tanıtımı (klinik istemiyor)
- Panelden renk, düzen ya da tema değiştirme
- Rol ve yetki ayrımı

**Başarısızlık sayılacaklar (teknik olarak çalışsa bile)**
- 3D efekt yüzünden telefonda ilk ekranın geç açılması, kasması ya da butonların geç tıklanabilir olması
- Veritabanı uykudayken ya da erişilemezken sitenin açılmaması
- Süresi geçmiş bir duyurunun sitede kalması (ör. bayram bittikten sonra "bayramda kapalıyız")
- Klinik çalışanının paneli telefondan kullanamaması

## 3. Kısıtlar

- Teknoloji (kararlaştırıldı): **Next.js (App Router) + Supabase (Postgres, Auth, Storage)**. Barındırma: Güzel Hosting TR-VPS-2, kendi Node.js sunucumuz (bkz. §8.1).
- Bütçe: Ücretsiz katmanlar hedefleniyor. Supabase ücretsiz planı, 1 hafta hareketsiz kalan projeyi **duraklatır** ve proje kendiliğinden uyanmaz, panelden elle geri açılması gerekir. **Karar (geliştirici):** GitHub Actions ile günde bir kez veritabanına basit bir okuma isteği atan ücretsiz bir "canlı tutma" işi kurulacak. İş başarısız olursa GitHub e-postayla bildirir.
- Dil: Site ve panel tamamen Türkçe. Türkçe karakterler (ğ, ı, İ, ş) her yazı tipinde ve büyük harf dönüşümünde doğru olmalı (`lang="tr"`).
- Logo ve galeri fotoğrafları henüz gelmedi. Yer tutucuyla başlanacak. Galeri panelden doldurulacak, logo tek bir dosya değişimiyle yerine konacak.

## 4. Yaklaşımlar

| | Yaklaşım | Artı | Eksi |
|---|---|---|---|
| **1 ✅ seçilen** | **Statik üretim + kaydedince yenileme.** Sayfa önceden üretilir, panelde kaydetme sonrası `revalidatePath` ile yeniden üretilir. | Çok hızlı; veritabanı uyusa bile site açık kalır. | Zamana bağlı içerik (duyuru tarihleri, "şu an açık") ayrıca ele alınmalı (bkz. §6.5). |
| 2 | Her istekte veritabanından okuma (dinamik render) | Kurulumu basit, tarihler kendiliğinden doğru | Site doğrudan veritabanına bağımlı; ücretsiz planda uyku ya da yavaşlık siteyi düşürür |
| 3 (elendi) | Supabase Studio'yu ya da hazır bir headless CMS'i panel olarak kullanmak | Panel yazmaya gerek yok | İngilizce ve teknik, klinik çalışanı için uygun değil |

Seçim: **1**. Gerekçe: Bir klinik sitesinde en önemli şey her zaman ve hızlı açılması.

## 5. Ön yüz (kararlaştırılanlar)

### 5.1 Görsel dil
- **Tema:** Koyu. Zemin `#22170F` (koyu kahve), metin `#FBF4E4` (krem).
- **Palet (logo ve tabeladan):** turuncu `#F28C1B`, koyu turuncu `#E2661A`, açık turuncu `#FFB25A`, kahve `#7A3F22`, krem `#FBF4E4` / `#F5E8CC`.
- **Tipografi:** Başlıklarda **Fraunces** (değişken, opsz ve ital eksenli; vurgu kelimeleri italik ve turuncu), metinlerde **Plus Jakarta Sans**. `next/font` ile kendi sunucumuzdan servis edilecek.
- Referans: `.superpowers/brainstorm/1174-1797759676/content/threejs-ornekler-v2.html`, **C · "Patiden Kalbe"** sahnesi ve v2 tipografisi.

### 5.2 Sayfa yapısı (tek sayfa, yukarıdan aşağıya)
1. **Duyuru şeridi** (varsa): Sitenin en üstünde ince turuncu bir şerit, metin ve isteğe bağlı bir buton.
2. **Üst menü:** Logo, ardından Hizmetler · Galeri · İletişim bağlantıları (sayfa içinde kaydırır). Mobilde sade bir menü.
3. **İlk ekran (hero):**
   - Solda başlık ("Sevgiyle muayene, *özenle* tedavi." örnek), kısa açıklama, **Hemen Ara** ve **Yol Tarifi Al** butonları.
   - Butonların altında telefon numarası ve kısa saat bilgisi ("Her gün açık · 08:30–22:00, Pazar 09:00–21:00") ile **"Şu an açık / kapalı"** göstergesi.
   - Sağda Three.js parçacık efekti: Işık noktaları **pati → artı → kalp** şekilleri arasında yaklaşık 3,6 saniyede bir dönüşür, şekil değişiminde hafif bir "kalp atışı" nabzı olur, fare yaklaşınca noktalar dağılır. Mobilde efekt metnin üstünde/arkasında küçülür.
4. **Hizmetlerimiz:** 3 grup, 11 kart. Kartta ikon, başlık ve 1–2 cümle açıklama var. Detay sayfası yok.
   - **Tedavi:** Dahiliye, Cerrahi, Doğum, Dermatoloji, Aşılama
   - **Teşhis:** Ultrason, Röntgen, Laboratuvar
   - **Bakım ve Konaklama:** Pet Otel ("Kedi ve köpek konaklaması"), Pet Kuaför, Evde Sağlık ("Detaylar için arayın")
   - Açıklama metinlerini geliştirici yazar, klinik panelden düzeltir.
5. **Klinikten Fotoğraflar:** Düzenli bir ızgara (ilk fotoğraf büyük). Tıklayınca tam ekran görüntüleyici açılır, kaydırarak ya da oklarla gezilir.
6. **İletişim / alt bilgi:** Açık adres, günlere göre çalışma saatleri tablosu, Hemen Ara ve Yol Tarifi butonları, Instagram (`@petklinikum`) ve YouTube bağlantıları.

### 5.3 Performans ve erişilebilirlik kuralları
- Hero metni ve butonları sunucuda üretilir. Three.js **dinamik import** ile ilk boyamadan sonra yüklenir, LCP ögesi metindir.
- Mobilde parçacık sayısı azaltılır (masaüstü ~4000, mobil ~2000 civarı; kesin değerler geliştiricinin kararı). Sekme görünmezken animasyon durur.
- `prefers-reduced-motion` açıksa ya da WebGL yoksa **sabit bir pati SVG'si** gösterilir.
- Kontrast koyu zeminde WCAG AA. Butonlar en az 44px yüksekliğinde. Klavye ile odak görünür.

### 5.4 SEO
- `lang="tr"`, başlık ve açıklama metaları, Open Graph görseli
- JSON-LD `VeterinaryCare` (LocalBusiness): ad, adres, telefon, harita, çalışma saatleri (veritabanından), yaklaşan özel günler (`specialOpeningHoursSpecification`), sosyal bağlantılar
- `sitemap.xml`, `robots.txt`. Panel (`/yonetim`) `noindex` ve robots'ta engelli.

## 6. Yönetim paneli (kararlaştırılanlar)

### 6.1 Erişim
- Adres `/yonetim`. Supabase Auth ile e-posta + şifre girişi. **Dışarıdan kayıt kapalı**, hesapları geliştirici açar (başlangıçta 2 hesap). Tüm hesapların yetkisi aynı.
- Şifre sıfırlama e-postayla. **Karar (geliştirici):** Supabase'in yerleşik e-posta gönderimi yalnızca test amaçlı ve sınırlı olduğu için ücretsiz bir SMTP sağlayıcısı (ör. Brevo ya da Resend) bağlanacak, gönderen adresi `noreply@petklinikum.com` olacak. SPF/DKIM kayıtları yayın günü site DNS kayıtlarıyla birlikte Wix'e girilecek. O güne kadar şifre sıfırlamayı geliştirici elle yapar.
- Panel Türkçe ve mobil uyumlu. Klinik çalışanı büyük ihtimalle telefondan kullanacak.

### 6.2 Ekranlar
1. **Genel bilgiler:** Klinik adı, **ilk ekran başlığı ve açıklaması**, telefon (görünen biçim + `tel:` biçimi), açık adres, Google Haritalar linki, Instagram ve YouTube linkleri. **Karar (geliştirici):** İlk ekrandaki kısa saat satırı ayrıca girilmez, `opening_hours` tablosundan otomatik üretilir. Logo panelden değil, dosya değişimiyle güncellenir.
2. **Çalışma saatleri:** 7 gün için açılış ve kapanış saati ya da "Kapalı". Aynı ekranda **Özel günler** listesi bulunur: tarih (tek gün ya da başlangıç–bitiş aralığı), "Kapalı" ya da o güne özel açılış–kapanış saati, isteğe bağlı kısa not (ör. "Kurban Bayramı"). Geçmiş tarihler listede soluk gösterilir.
3. **Hizmetler:** Liste. Ekleme, düzenleme (başlık, açıklama, ikon, grup), silme, gizleme/gösterme, sürükle-bırak ile sıralama (grup içinde). İkon sabit bir ikon setinden seçilir.
4. **Galeri:** Çoklu fotoğraf yükleme, silme, sürükle-bırak sıralama ve her fotoğraf için kısa açıklama (alt metin). Yükleme öncesi tarayıcıda küçültme (uzun kenar ≤ 2000px).
5. **Duyurular:** Liste ve form. Alanlar: metin, isteğe bağlı buton yazısı ve linki, **başlangıç** ve **bitiş** tarih-saati. Listede "Yayında / Planlandı / Süresi doldu" durumu görünür.

### 6.3 Kaydetme davranışı
- Her kaydetme bir Server Action ile veritabanına yazar, ardından `revalidatePath('/')` çağırır. Ayrı bir "Yayınla" adımı yok.
- Hata durumunda Türkçe ve anlaşılır bir mesaj gösterilir, form içeriği kaybolmaz.

### 6.4 Duyuru kuralları
- Aynı anda **tek duyuru** gösterilir. Tarihleri çakışan birden fazla duyuru varsa **başlangıcı en yeni olan** gösterilir. Panel çakışmayı uyarı olarak belirtir ama kaydetmeyi engellemez.
- Tüm saatler **Europe/Istanbul** saat dilimindedir.

### 6.5 Zamana bağlı içerik (statik sayfada)
- Statik sayfaya **yayında olan ve gelecekte başlayacak** duyurular tarihleriyle birlikte gömülür. Hangisinin görüneceğine tarayıcıda, o anki saate göre küçük bir istemci bileşeni karar verir. Böylece duyuru tam vaktinde açılır ve kapanır, zamanlayıcı gerekmez.
- "Şu an açık / kapalı" da aynı şekilde tarayıcıda, Europe/Istanbul saatine göre hesaplanır. **Özel günler haftalık saatlerden önce gelir:** O tarih için özel gün kaydı varsa o geçerlidir. Sayfaya bugünden itibaren gelecek özel günler gömülür. İlk ekrandaki kısa saat satırı ve iletişimdeki saat tablosu da, yaklaşan bir özel gün varsa (ör. 7 gün içinde) bunu ayrıca belirtir: "15–18 Haziran: Kapalı (Kurban Bayramı)".
- Ek güvence olarak sayfa günde bir kez kendiliğinden yeniden üretilir (`revalidate = 86400`), süresi dolmuş duyurular HTML'den temizlenir.
- *Not:* Duyuruların zamanında açılıp kapanması için zamanlayıcı gerekmiyor. Tek zamanlanmış iş, §3'teki veritabanı canlı tutma işi.

## 7. Veri modeli (Supabase / Postgres)

| Tablo | Alanlar |
|---|---|
| `site_settings` (tek satır) | `clinic_name`, `hero_title`, `hero_subtitle`, `phone_display`, `phone_e164`, `address`, `maps_url`, `instagram_url`, `youtube_url`, `updated_at` |
| `opening_hours` | `day_of_week` (0=Pazartesi … 6=Pazar), `opens_at` (time), `closes_at` (time), `is_closed` (bool) |
| `special_hours` | `id`, `start_date` (date), `end_date` (date, tek gün için `start_date` ile aynı), `is_closed` (bool), `opens_at` (time, null olabilir), `closes_at` (time, null olabilir), `note` (null olabilir), `created_at` |
| `service_groups` | `id`, `name`, `sort_order` (3 sabit satır; panelde düzenlenmez) |
| `services` | `id`, `group_id`, `title`, `description`, `icon` (ikon setinden anahtar), `sort_order`, `is_visible`, `updated_at` |
| `gallery_images` | `id`, `storage_path`, `alt_text`, `width`, `height`, `sort_order`, `created_at` |
| `announcements` | `id`, `message`, `button_label` (null olabilir), `button_url` (null olabilir), `starts_at` (timestamptz), `ends_at` (timestamptz), `created_at` |

- **RLS:** Herkes okuyabilir (anon `select`), yalnızca giriş yapmış kullanıcı yazabilir.
- **Storage:** Galeri için herkese açık okunan `gallery` kovası. Yazma yalnızca giriş yapmış kullanıcıya açık.
- **Başlangıç verisi (seed):** Klinik bilgileri, saatler (Pzt–Cmt 08:30–22:00, Pazar 09:00–21:00), 3 grup ve 11 hizmet (taslak açıklamalarla).

**Bilinen içerik:**
- Telefon: 0542 838 62 83
- Adres: Kavacık Mah., Fatih Sultan Mehmet Cad., Baki Sk. No:10, 34800 Beykoz/İstanbul
- Harita: https://maps.app.goo.gl/CwjxFgQWugqDgszC6
- Instagram: https://www.instagram.com/petklinikum/
- YouTube: https://youtu.be/NBZ1P7GOPmc

## 8. Yayına alma
- **Şimdilik yayın yok.** Önce site ve panel yerelde yapılacak. Hedef sunucu belli (§8.1), sunucu kurulumu ve yayın planın son aşaması olacak.
- **Barındırmadan bağımsız kalma kuralı:** Yalnızca standart Next.js özellikleri (Server Actions, `revalidatePath`, ISR, `next/image`) kullanılacak. Tek bir sağlayıcıya özel servis (Vercel KV, Vercel Cron vb.) kullanılmayacak. Canlı tutma işi bu yüzden GitHub Actions'ta. Böylece Vercel Pro ya da Netlify'a kod değişmeden taşınabilir. Ayrıca `output: 'standalone'` ile **kendi Node.js sunucusunda** (VPS ya da Node.js destekli bir hosting paketi, ör. Türkiye'deki bir hosting firması) `node server.js` ile çalışabilecek şekilde derlenir. Bu durumda görsel optimizasyonu için `sharp` kurulu olmalı. Supabase her senaryoda ayrı bir dış servis olarak kalır.
- **Wix notu:** Wix, Next.js uygulaması ve özel panel barındıramaz, yalnızca kendi site oluşturucusuyla yapılan siteleri yayınlar. Alan adı Wix'te kalabilir, ama uygulama Next.js çalıştırabilen bir sağlayıcıda (Vercel, Netlify vb.) olmalı.
- Alan adı Wix'te kalır. Yayın günü Wix DNS ayarlarına barındırma sağlayıcısının verdiği kayıtlar girilir (müşteriden Wix erişimi ya da onların yapması gerekir).
- Supabase uykudayken yeni bir **deploy** derlemesi veritabanına ulaşamayabilir. Derleme sırasında veri çekilemezse derleme başarısız olmalı, boş sayfa yayınlanmamalı.

### 8.1 Hedef sunucu (kararlaştırıldı)
- **Güzel Hosting TR-VPS-2:** 1 CPU, 1 GB RAM, 30 GB SSD, 447,90 ₺/ay. İşletim sistemi **Ubuntu 24.04**. Alan adı Güzel.net'ten alınacak (ya da `petklinikum.com` Wix'ten transfer edilecek; karar yayında).
- **Sunucuda çalışanlar:** Node.js 20 LTS (ya da üstü), Next.js `standalone` çıktısı. Süreç yöneticisi olarak systemd ya da PM2 (çökerse ve sunucu yeniden başlarsa otomatik başlatma). Önünde ters vekil olarak **Nginx**, SSL için **Let's Encrypt** (certbot, otomatik yenileme). `sharp` kurulu olacak.
- **Derleme sunucuda yapılmaz** (1 GB RAM yetmez). **GitHub Actions** derler, `standalone` çıktısını SSH/rsync ile sunucuya gönderir ve servisi yeniden başlatır. Derleme veri çekemezse yayın yapılmaz (bkz. §8).
- **ISR önbelleği** sunucu diskinde tutulur. Tek sunucu olduğu için `revalidatePath` ek yapılandırma gerektirmez. Yeni yayında önbellek sıfırlanır, sayfa ilk istekte yeniden üretilir.
- **Güvenlik:** Yalnızca 22/80/443 portları açık (ufw). SSH yalnızca anahtarla, root girişi kapalı. `unattended-upgrades` ile otomatik güvenlik güncellemeleri, fail2ban.
- **Yedek:** Sunucuda kalıcı veri yok (içerik Supabase'te). Kurulum adımları depoda bir betik ya da belge olarak tutulur, sunucu dakikalar içinde yeniden kurulabilir.
- Supabase **ücretsiz plan** + §3'teki GitHub Actions canlı tutma işi.

## 9. Geliştiriciye bırakılanlar
- Klasör yapısı, bileşen ayrımı, form ve doğrulama kütüphaneleri, sürükle-bırak kütüphanesi, ikon seti seçimi
- Parçacık efektinin tam parametreleri (sayı, hız, renk dağılımı). Referans sahnedeki his korunmalı.
- Galeri görüntüleyicinin uygulanışı
- Hizmet açıklama metinlerinin ilk taslağı
- Test stratejisi. En azından: duyuru seçimi ve "şu an açık" hesabı (özel günler, gece yarısı sınırı ve saat dilimi dahil) için birim testleri, panelde giriş ve kaydetme akışı için uçtan uca test.

## 10. Açık sorular
- ~~Barındırma~~ → **Karar verildi** (bkz. §8.1): Güzel Hosting TR-VPS-2.
- Logo (yüksek çözünürlük) ve galeri fotoğrafları müşteriden gelecek.
