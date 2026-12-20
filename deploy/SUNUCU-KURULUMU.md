# Sunucu Kurulumu (Ubuntu 24.04 — Güzel Hosting TR-VPS-2)

Bu belge, Pet Klinikum sitesini kendi VPS'inizde yayınlamak için adım adım yapılacakları anlatır.
Komutları sırayla, olduğu gibi kopyalayıp yapıştırın. `<alan-adı>` yazan yerlere kendi alan adınızı yazın (ör. `petklinikum.com`).

> **Genel bilgi:** Site, GitHub'a `main` dalına her gönderimde otomatik test edilir; testler geçerse
> `deploy.yml` sitenizi derleyip sunucuya yollar. Sunucuda yalnızca Node.js ve Nginx çalışır;
> veritabanı, giriş ve fotoğraflar Supabase'tedir.

Başlamadan önce elinizde olması gerekenler:

- VPS'in IP adresi ve `root` şifresi (hosting firmasından gelen e-posta)
- Alan adı ve DNS yönetim paneli erişimi
- GitHub'daki depo (repository) ve yönetici erişimi
- Bir Supabase hesabı

Bu belgedeki `ALAN_ADI` ve `<alan-adı>` aynı şeydir. `SUNUCU_IP` VPS'in IP adresidir.

---

## 1. `deploy` kullanıcısı, SSH anahtarı, root ve şifreyle girişi kapatma

**Kendi bilgisayarınızda** (Windows'ta PowerShell, Mac/Linux'ta Terminal) bir SSH anahtarı üretin.
Bu, yalnızca GitHub'ın sunucuya girmesi için kullanılacak ayrı bir anahtardır:

```bash
ssh-keygen -t ed25519 -C "github-deploy" -f petklinikum_deploy -N ""
```

Bu komut iki dosya oluşturur: `petklinikum_deploy` (**özel** anahtar — kimseyle paylaşmayın, yalnızca GitHub sırrına yapıştırılacak) ve `petklinikum_deploy.pub` (**açık** anahtar — sunucuya konacak).

Sunucuya root olarak bağlanın:

```bash
ssh root@SUNUCU_IP
```

Sunucuda `deploy` kullanıcısını oluşturun:

```bash
adduser --disabled-password --gecos "" deploy
mkdir -p /home/deploy/.ssh
nano /home/deploy/.ssh/authorized_keys
```

Açılan editöre `petklinikum_deploy.pub` dosyasının **tek satırlık** içeriğini yapıştırın, `Ctrl+O`, `Enter`, `Ctrl+X` ile kaydedip çıkın. Sonra izinleri ayarlayın ve uygulama klasörünü hazırlayın:

```bash
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
mkdir -p /srv/petklinikum/releases
chown -R deploy:deploy /srv/petklinikum
```

**Önemli:** root girişini kapatmadan önce, **yeni bir terminal penceresi** açıp anahtarla girişin çalıştığını doğrulayın (bu pencere açık kalsın):

```bash
ssh -i petklinikum_deploy deploy@SUNUCU_IP
```

Giriş çalışıyorsa, ilk pencerede (root) şifreyle ve root girişini kapatın:

```bash
cat > /etc/ssh/sshd_config.d/99-sertlestirme.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
EOF
sshd -t && systemctl restart ssh
```

Bundan sonra yalnızca anahtarı olan biri `deploy` kullanıcısıyla girebilir. Kurulum komutları için `deploy`'a **geçici** sudo yetkisi verin (hâlâ root penceresindeyken):

```bash
usermod -aG sudo deploy
passwd deploy        # yalnızca sudo için bir şifre belirleyin; SSH ile girişte kullanılmaz
```

Bu geniş yetkiyi 8. adımın sonunda geri alacağız.

Bundan sonraki adımlarda `ssh -i petklinikum_deploy deploy@SUNUCU_IP` ile girin ve komutların başına `sudo` ekleyin.

## 2. Güvenlik duvarı (ufw)

```bash
sudo ufw allow 22,80,443/tcp
sudo ufw --force enable
sudo ufw status
```

`22/tcp`, `80/tcp` ve `443/tcp` için `ALLOW` görmelisiniz.

## 3. Otomatik güvenlik güncellemeleri ve fail2ban

```bash
sudo apt update
sudo apt install -y unattended-upgrades fail2ban
sudo dpkg-reconfigure -plow unattended-upgrades   # "Yes" seçin
sudo systemctl enable --now fail2ban
```

## 4. Node.js 20 LTS (NodeSource)

```bash
sudo apt install -y ca-certificates curl gnupg
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v      # v20.x.x yazmalı
which node   # /usr/bin/node yazmalı (servis dosyası bu yolu kullanır)
```

## 5. Nginx kurulumu ve yapılandırmayı bağlama

```bash
sudo apt install -y nginx rsync
```

Depodaki `deploy/nginx-petklinikum.conf` dosyasını sunucuya kopyalayın. **Kendi bilgisayarınızdan**, depo klasöründeyken:

```bash
scp -i petklinikum_deploy deploy/nginx-petklinikum.conf deploy/petklinikum.service deploy@SUNUCU_IP:/tmp/
```

Sunucuda, `ALAN_ADI` yerine kendi alan adınızı yazarak yerleştirin:

```bash
sudo cp /tmp/nginx-petklinikum.conf /etc/nginx/sites-available/petklinikum
sudo sed -i 's/ALAN_ADI/<alan-adı>/g' /etc/nginx/sites-available/petklinikum
sudo ln -sf /etc/nginx/sites-available/petklinikum /etc/nginx/sites-enabled/petklinikum
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

`nginx -t` çıktısında `syntax is ok` görmelisiniz.

## 6. HTTPS sertifikası (certbot)

> Bu adımdan **önce** 10. adımdaki DNS kayıtlarının yayılmış olması gerekir (alan adı VPS IP'sine bakmalı). Sıralamayı şöyle izleyin: 10 → 6.

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d <alan-adı> -d www.<alan-adı>
```

E-posta adresinizi girin, şartları kabul edin, istenirse HTTP'yi HTTPS'e yönlendirme (redirect) seçeneğini seçin. Certbot, nginx dosyasına HTTPS ayarlarını ve yönlendirmeyi kendisi ekler; sertifika kendiliğinden yenilenir. Doğrulama:

```bash
sudo certbot renew --dry-run
```

## 7. systemd servisi

```bash
sudo cp /tmp/petklinikum.service /etc/systemd/system/petklinikum.service
sudo systemctl daemon-reload
sudo systemctl enable petklinikum
```

Henüz yayın yapılmadığı için servis şimdi başlatılmaz; ilk yayında (11. adım) GitHub başlatacaktır.

## 8. `deploy` kullanıcısına yalnızca servisi yeniden başlatma yetkisi

GitHub'ın yayın sonrası servisi yeniden başlatabilmesi için şifresiz ama **yalnızca bu tek komut** için yetki verin:

```bash
sudo tee /etc/sudoers.d/petklinikum >/dev/null <<'EOF'
deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart petklinikum
EOF
sudo chmod 440 /etc/sudoers.d/petklinikum
sudo visudo -c
```

`parsed OK` görmelisiniz. Kurulum bittiğinde 1. adımda verdiğiniz geniş sudo yetkisini geri alın (bundan sonra `deploy` yalnızca bu tek komutu çalıştırabilir; ileride yönetici işi gerekirse hosting panelindeki konsol/kurtarma ya da yeniden `usermod -aG sudo deploy` gerekir):

```bash
sudo deluser deploy sudo
```

## 9. Supabase üretim projesi

1. <https://supabase.com> üzerinde yeni bir proje oluşturun (bölge olarak size yakın bir yer, ör. Frankfurt). Veritabanı şifresini kaydedin.
2. **Kendi bilgisayarınızda**, depo klasöründe:

   ```bash
   npx supabase login
   npx supabase link --project-ref <proje-ref>      # proje ref: Dashboard → Project Settings → General
   npx supabase db push                              # tabloları, güvenlik kurallarını ve depolamayı kurar
   ```

3. Başlangıç içeriğini yükleyin (`supabase/seed.sql`): Dashboard → **SQL Editor** → yeni sorgu → `supabase/seed.sql` dosyasının içeriğini yapıştırıp **Run**. (Bunu yalnızca bir kez yapın; tekrar çalıştırmak içeriği başa döndürebilir.)
4. **Kayıt olmayı kapatın:** Dashboard → **Authentication → Sign In / Providers** (ya da *Settings*) → **"Allow new users to sign up"** seçeneğini **kapalı** yapın. Yeni hesapları yalnızca siz açacaksınız.
5. **Panel hesaplarını açın:** Dashboard → **Authentication → Users → Add user → Create new user**. E-posta ve şifre girin, **Auto Confirm User** işaretli olsun. Klinik çalışanlarına bu bilgileri güvenli bir yoldan iletin.
6. **Adres ayarları:** Dashboard → **Authentication → URL Configuration**:
   - **Site URL:** `https://<alan-adı>`
   - **Redirect URLs** listesine ekleyin: `https://<alan-adı>/yonetim/yeni-sifre`

   Bu ayar yapılmazsa "şifremi unuttum" e-postasındaki bağlantı çalışmaz.
7. **E-posta (SMTP) ayarı:** Supabase'in yerleşik e-posta servisi çok sınırlıdır; Brevo ya da Resend gibi bir servis bağlayın.
   - Servis hesabınızda `<alan-adı>` alan adını ekleyip doğrulayın. Servisin verdiği **SPF** ve **DKIM** (bazen DMARC) kayıtlarını alan adınızın DNS yönetimine **TXT/CNAME** olarak ekleyin.
   - Dashboard → **Authentication → Emails → SMTP Settings** (ya da *Project Settings → Authentication*): *Enable custom SMTP* açın; sunucu, port, kullanıcı adı ve şifreyi servisten alıp girin.
   - **Gönderen adresi:** `noreply@<alan-adı>`, gönderen adı: `Pet Klinikum`.
   - **Şifre sıfırlama e-posta şablonu (zorunlu):** Dashboard → **Authentication → Emails → Templates → Reset Password**. Şablondaki bağlantıyı aşağıdaki satırla değiştirin:
     ```html
     <a href="{{ .SiteURL }}/yonetim/yeni-sifre?token_hash={{ .TokenHash }}&type=recovery">Yeni şifre belirle</a>
     ```
     Neden: varsayılan bağlantı (PKCE) yalnızca "şifremi unuttum" isteğinin yapıldığı tarayıcıda çalışır; e-posta telefonda, istek bilgisayarda açılırsa "Bağlantı geçersiz" görünür. `token_hash` bağlantısı her tarayıcıda çalışır. Panel her iki biçimi de destekler.
   - Test: panelde "Şifremi unuttum" ile kendinize e-posta gönderin.
8. Aşağıdaki değerleri not edin (GitHub sırları için, 11. adım): Dashboard → **Project Settings → API**:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** anahtarı → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

   `service_role` anahtarını **hiçbir yere yazmayın**; üretimde gerekmez.

> Ücretsiz Supabase projeleri bir hafta istek almazsa duraklatılır. Depodaki `keepalive.yml` günde bir kez basit bir istek atarak bunu önler (11. adımdaki sırlar tanımlıysa).

## 10. Alan adı DNS ayarları

Alan adınızı aldığınız firmanın DNS yönetim panelinde:

| Tür | Ad | Değer |
| --- | --- | --- |
| `A` | `@` | `SUNUCU_IP` |
| `A` | `www` | `SUNUCU_IP` |

Kayıtların yayılması birkaç dakikadan birkaç saate kadar sürebilir. Kontrol: `ping <alan-adı>` komutu `SUNUCU_IP`'yi göstermeli. **Bu yayılma tamamlanmadan 6. adımı (certbot) çalıştırmayın.** E-posta için 9. adımdaki SPF/DKIM kayıtlarını da buraya ekleyin.

## 11. GitHub sırları ve ilk yayın

GitHub'da depo → **Settings → Secrets and variables → Actions → New repository secret** ile aşağıdaki sırları ekleyin:

| Sır adı | Değer |
| --- | --- |
| `DEPLOY_SSH_KEY` | `petklinikum_deploy` dosyasının **tüm** içeriği (`-----BEGIN ...` satırından `-----END ...` satırına kadar) |
| `DEPLOY_HOST` | Sunucu IP'si ya da alan adı |
| `DEPLOY_KNOWN_HOSTS` | *(Önerilir)* Sunucu parmak izi. Kendi bilgisayarınızda: `ssh-keyscan -t ed25519 <DEPLOY_HOST değeri>` çıktısının tamamı — `DEPLOY_HOST` sırrına yazdığınızın **birebir aynısını** kullanın (IP ya da alan adı). Çıktıdaki parmak izini, VPS konsolunda (hosting paneli) `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` ile karşılaştırarak doğrulayın. Eklenmezse yayın yine çalışır ama sunucu kimliği doğrulanmaz (uyarı görürsünüz). |
| `SITE_HOST` | `<alan-adı>` (https:// **olmadan**) — sağlık kontrolü için |
| `NEXT_PUBLIC_SITE_URL` | `https://<alan-adı>` |
| `NEXT_PUBLIC_SUPABASE_URL` | 9. adımdaki Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 9. adımdaki anon public anahtarı |

Sonra ilk yayını elle başlatın: GitHub → **Actions → deploy → Run workflow** (`main` dalı).
İş yeşil bittiğinde `https://<alan-adı>` adresini açın. Bundan sonra `main`'e her başarılı gönderimde yayın kendiliğinden yapılır.

Panel adresi: `https://<alan-adı>/yonetim`.

---

## Sorun giderme

**Servis çalışıyor mu? Hata günlükleri:**

```bash
sudo systemctl status petklinikum
sudo journalctl -u petklinikum -n 100 --no-pager      # son 100 satır
sudo journalctl -u petklinikum -f                      # canlı izle (Ctrl+C ile çık)
```

**Nginx günlükleri:**

```bash
sudo tail -n 100 /var/log/nginx/error.log
sudo tail -n 100 /var/log/nginx/access.log
sudo nginx -t
```

**Site açılmıyor (502 Bad Gateway):** Node servisi çalışmıyordur. `systemctl status petklinikum` ve `journalctl` çıktısına bakın; `ls -l /srv/petklinikum/current` ile bağlantının geçerli bir sürüme gittiğini kontrol edin; `ls /srv/petklinikum/current/server.js` dosyası olmalı.

**Yayın başarısız oldu:** GitHub → Actions → ilgili çalıştırma → hata veren adıma bakın. Sağlık kontrolü başarısız olursa iş önceki sürüme **kendiliğinden döner**.

**Elle geri alma (önceki sürüme dön):**

```bash
ls -1t /srv/petklinikum/releases                       # sürümler, en yenisi üstte
cd /srv/petklinikum
ln -sfn /srv/petklinikum/releases/<önceki-sürüm-klasörü> current.new
mv -T current.new current
sudo systemctl restart petklinikum
```

**Derleme "NEXT_PUBLIC_SITE_URL tanımlı olmalı" hatası veriyor:** GitHub sırlarında `NEXT_PUBLIC_SITE_URL` eksiktir (11. adım).

**Derleme Supabase hatasıyla durdu:** Supabase projesi duraklatılmış olabilir (Dashboard'dan "Restore"), ya da `NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY` yanlıştır. Bu durumda site bilerek **yayınlanmaz**; mevcut yayındaki sürüm değişmeden çalışmaya devam eder.

**`deploy` ile girilemiyor:** `authorized_keys` izinlerini (700/600) ve dosyanın tek satır olduğunu kontrol edin; sunucu günlüğü: `sudo journalctl -u ssh -n 50`.

**Sertifika yenilenmiyor:** `sudo certbot renew --dry-run` ile hatayı görün; 80. port açık ve DNS doğru olmalıdır.

**Panelden fotoğraf yüklenmiyor (413):** Nginx'te `client_max_body_size 30m;` satırının durduğundan emin olun (`sudo nginx -T | grep client_max`).

**Zamanlanmış keepalive çalışmıyor:** GitHub, depoda 60 gün hiç etkinlik olmazsa zamanlanmış iş akışlarını kendiliğinden devre dışı bırakır. GitHub → Actions → keepalive → "Enable workflow" ile yeniden açın (ya da "Run workflow" ile elle çalıştırın). Ücretsiz Supabase projeleri 7 gün istek almazsa duraklatılır; bu olursa Supabase Dashboard'dan "Restore project" deyin.
