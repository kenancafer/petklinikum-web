insert into public.site_settings (id, clinic_name, hero_title, hero_subtitle, phone_display, phone_e164, address, maps_url, instagram_url, youtube_url)
values (true, 'Pet Klinikum Veteriner Kliniği', 'Sevgiyle muayene, *özenle* tedavi.',
  'Muayeneden cerrahiye, aşıdan laboratuvara; patili ailenizin her ihtiyacı için tek adres.',
  '0542 838 62 83', '+905428386283',
  'Kavacık Mah., Fatih Sultan Mehmet Cad., Baki Sk. No:10, 34800 Beykoz/İstanbul',
  'https://maps.app.goo.gl/CwjxFgQWugqDgszC6', 'https://www.instagram.com/petklinikum/', 'https://youtu.be/NBZ1P7GOPmc');

insert into public.opening_hours (day_of_week, opens_at, closes_at, is_closed) values
  (0,'08:30','22:00',false),(1,'08:30','22:00',false),(2,'08:30','22:00',false),
  (3,'08:30','22:00',false),(4,'08:30','22:00',false),(5,'08:30','22:00',false),
  (6,'09:00','21:00',false);

insert into public.service_groups (id, name, sort_order) values
  ('00000000-0000-4000-8000-000000000001','Tedavi',1),
  ('00000000-0000-4000-8000-000000000002','Teşhis',2),
  ('00000000-0000-4000-8000-000000000003','Bakım ve Konaklama',3);

insert into public.services (group_id, title, description, icon, sort_order) values
  ('00000000-0000-4000-8000-000000000001','Dahiliye','Kedi ve köpeklerde genel muayene ile iç hastalıklarının teşhisi ve tedavisi.','stethoscope',1),
  ('00000000-0000-4000-8000-000000000001','Cerrahi','Planlı ve acil operasyonlar, steril ameliyathanede deneyimli ekiple yapılır.','scissors',2),
  ('00000000-0000-4000-8000-000000000001','Doğum','Gebelik takibi, güvenli doğum ve yenidoğan bakımı.','baby',3),
  ('00000000-0000-4000-8000-000000000001','Dermatoloji','Cilt, tüy ve alerji sorunlarında teşhis ve tedavi.','sparkles',4),
  ('00000000-0000-4000-8000-000000000001','Aşılama','Yaşa uygun aşı programı ve koruyucu hekimlik.','syringe',5),
  ('00000000-0000-4000-8000-000000000002','Ultrason','Karın ve gebelik görüntülemesi, ağrısız ve hızlı.','scan-line',1),
  ('00000000-0000-4000-8000-000000000002','Röntgen','Kemik ve organ incelemesi için dijital röntgen.','bone',2),
  ('00000000-0000-4000-8000-000000000002','Laboratuvar','Kan ve idrar tahlilleri klinik içinde çalışılır, sonuçlar hızlı alınır.','flask-conical',3),
  ('00000000-0000-4000-8000-000000000003','Pet Otel','Kedi ve köpek konaklaması. Rahat, temiz ve gözetim altında odalar.','bed',1),
  ('00000000-0000-4000-8000-000000000003','Pet Kuaför','Banyo, tarama ve tıraşla dostunuz hem temiz hem rahat.','bath',2),
  ('00000000-0000-4000-8000-000000000003','Evde Sağlık','Muayene ve aşı gibi hizmetler evinizde de verilebilir. Detaylar için arayın.','house',3);
