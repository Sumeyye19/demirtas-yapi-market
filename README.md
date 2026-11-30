# Demirtaş Yapı Market — B2B & Kurumsal ERP Platformu

Toptan inşaat malzemeleri ve yapı market operasyonları için geliştirilmiş; çoklu depo yönetimi, birim dönüşümü, e-Fatura ve rol bazlı yetkilendirme sunan kurumsal ERP ve ön muhasebe platformu.

## Canlı Bağlantılar
* **Canlı Uygulama (ERP Demo):** [https://demirtas-yapi-market.vercel.app](https://demirtas-yapi-market.vercel.app)
* **Ürün Tanıtım Sitesi:** [https://demirtas-yapi-market.vercel.app/tanitim](https://demirtas-yapi-market.vercel.app/tanitim)
* **Pazarlama ve Strateji Dokümanları:** [`pazarlama/`](./pazarlama)

## Hızlı Demo Girişleri
Giriş ekranındaki **Hızlı Rol Seçimi (Demo)** butonlarıyla tek tıkla sistemi test edebilirsiniz:
* **Patron (Tam Yetki):** `patron@demirtas.com`
* **Muhasebe (Fatura/Finans):** `muhasebe@demirtas.com`
* **Depo Şefi (Stok/Sevk):** `depo@demirtas.com`
* **Saha Satış (Sipariş):** `satis@demirtas.com`

## Öne Çıkan Modüller
* **Çoklu Depo & Birim Dönüşümü:** Merkez ve OSB depoları arası transfer ve torba/kg otomatik dönüşümü.
* **Sipariş -> İrsaliye -> e-Fatura:** Karma KDV (%1, %10, %20), iskonto ve GİB UBL-TR 1.2 XML çıktısı.
* **4 Rol & Risk Limiti Kalkanı:** Risk limitini aşan siparişlerde otomatik Patron onayı mekanizması.
* **Salt-Okunur AI İş Asistanı:** Veritabanı güvenliğini koruyarak anlık finansal ve stok analizi.

## Teknoloji Yığını
* **Frontend & Backend:** Next.js (App Router), React, TypeScript, Tailwind CSS
* **Veritabanı & ORM:** Prisma ORM, SQLite / LibSQL
* **Dağıtım:** Vercel
## Kurulum ve Yerel Çalıştırma Adımları

1. Depoyu bilgisayarınıza klonlayın:
   ```bash
   git clone [https://github.com/Sumeyye19/demirtas-yapi-market.git](https://github.com/Sumeyye19/demirtas-yapi-market.git)
   cd demirtas-yapi-market/web
   Mimari Kararlar
Web Mimarisi (Next.js App Router): Tek bir kod tabanı üzerinden hem masaüstü ofis kullanımına (Patron, Muhasebe, Depo Şefi) hem de mobil tarayıcı üzerinden saha kullanımına (Saha Satış) uygun responsive arayüz tasarlandı.

Veritabanı ve ORM (SQLite + Prisma): İlişkisel veri bütünlüğü (Cari, Ürün, Sipariş, Sipariş Kalemleri, Fatura, Tahsilat, Stok Hareketleri ve Denetim İzi) Prisma ORM ile yönetildi.

Rol Tabanlı Yetkilendirme (RBAC): Patron, Muhasebe, Depo Şefi ve Saha Satış rolleri için ekran ve API seviyesinde yetki kontrolleri uygulandı.

Sektörel İş Kuralları:

Birim Çevrimi: Torba/adet/kg bazlı ürün takibi ve stok düşümünde otomatik katsayı dönüşümü sağlandı.

Risk Limiti & Onay Akışı: Sipariş tutarı + mevcut bakiye müşteri risk limitini aştığında sipariş otomatik olarak PATRON_ONAYI_BEKLIYOR durumuna yönlendirildi.

Salt-Okunur AI İş Asistanı: Veritabanına yazma yetkisi olmayan, yalnızca mevcut cari/stok/fatura verilerini analiz eden güvenli sorgu katmanı oluşturuldu.

Veri Aktarım & Temizlik (Idempotent Migration): Eski Excel kayıtlarındaki 312 cari ve 498 ürün satırı kontrol edilerek aktarıldı; eksik stok/cari kodları otomatik üretildi ve risk/konkordato notu bulunan cariler BLOKE durumuna alındı.

Tamamlanamayan / Kapsam Dışı Kısımlar
Android APK: Proje responsive web uygulaması olarak geliştirildiği için ayrı bir .apk derlemesi üretilmemiştir.

Canlı Sunucu Veritabanı Kısıtı: Canlı Vercel ortamının dosya sistemi salt-okunur (read-only) çalıştığı için canlı adres arayüz, rapor ve mevcut kayıt incelemesine açıktır; veritabanına kalıcı yazma/kayıt işlemleri (sipariş oluşturma, stok transferi, faturalama, tahsilat) yerel ortamda (npm run dev) tam olarak çalışmaktadır.

Yapay Zekâ Kullanım Beyanı
Proje geliştirme ve teslim sürecinde üretken yapay zekâ araçlarından (Gemini ve editör içi yapay zekâ kod asistanı) aşağıdaki amaçlarla yararlanılmıştır:

Proje mimarisinin planlanması, Next.js/Prisma API uç noktalarının oluşturulması ve hata ayıklama süreçleri (@tailwindcss/postcss, /api/erp hata yönetimi),

Eski veri setleri için veri temizleme ve aktarım kurallarının kurgulanması,

Demo akışı, tanıtım metinleri, pazarlama dokümanları ve README.md dokümantasyonunun yapılandırılması.

Üretilen tüm kodlar, iş kuralları ve dokümanlar geliştirici tarafından incelenmiş, yerel ve canlı ortamlarda test edilerek doğrulanmıştır.