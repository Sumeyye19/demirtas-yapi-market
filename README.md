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