# Demirtaş Yapı Market — Kurumsal ERP & Ön Muhasebe Sistemi

Merkez ve OSB depolarını, 309 cari hesabı, 496 stok kartını, çok birimli sipariş-irsaliye-fatura-tahsilat akışını, GİB UBL-TR 1.2 e-Fatura XML üretimini ve salt-okunur AI iş zekâsı asistanını tek çatı altında birleştiren tam kapsamlı ERP çözümü.

## 1. Mimari & Teknoloji Yığını
- **Frontend & Backend:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Veritabanı & ORM:** SQLite + Prisma ORM (`@prisma/adapter-libsql`)
- **Kimlik Doğrulama & Yetkilendirme:** JWT (`jose` HttpOnly Cookie) + `bcryptjs` — 4 Rol (`PATRON`, `MUHASEBE`, `DEPO`, `SATISCI`)
- **Veri Göçü (ETL):** `xlsx` tabanlı idempotent aktarım motoru (`web/prisma/seed.ts`)
- **Dış Entegrasyonlar:** TCMB Canlı Döviz Kuru (`today.xml`) & GİB UBL-TR 1.2 e-Fatura XML Üreticisi

## 2. Eski Excel Verilerinin Temizliği & Aktarım Raporu
- **312 / 312 Cari** ve **498 / 498 Ürün** satırı sıfır veri kaybıyla aktarılmıştır.
- Mükerrer kayıtlar `upsert` anahtarları (`cariKodu`, `stokKodu`) ile birleştirilerek tekilleştirilmiştir (309 benzersiz cari, 496 benzersiz ürün).
- Eksik cari kodlarına otomatik kod (`CR-OTO-XXXX`) atanmış, KDV dahil fiyatlar KDV hariç matraha normalize edilmiş, torba/kg birim çevrim katsayıları otomatik çıkarılmış ve konkordato/icra notu bulunan cariler `BLOKE` statüsüne alınmıştır.
- Aktarım scripti **idempotent**tir; defalarca çalıştırılsa dahi çift kayıt üretmez.

## 3. Kurulum & Çalıştırma
```bash
cd web
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev