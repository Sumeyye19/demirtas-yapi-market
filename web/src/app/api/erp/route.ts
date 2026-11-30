import { NextResponse } from 'next/server';
import { prisma } from '../../lib/prisma';
import { getSessionUser } from '../../lib/auth';
import fs from 'fs';
import path from 'path';

// TCMB veya yedek guncel kur cekme
async function getEurRate(): Promise<{ rate: number; source: string }> {
  try {
    const res = await fetch('https://www.tcmb.gov.tr/kurlar/today.xml', {
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const xml = await res.text();
      const match = xml.match(/CurrencyCode="EUR"[\s\S]*?<ForexSelling>([\d.]+)<\/ForexSelling>/);
      if (match && match[1]) {
        return { rate: parseFloat(match[1]), source: 'TCMB Canlı Kur' };
      }
    }
  } catch {
    // Yedek kur
  }
  return { rate: 38.45, source: 'Merkez Bankası Yedek Kur' };
}

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Oturum gerekli' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const resource = searchParams.get('resource') || 'dashboard';

  if (resource === 'ubl') {
    const faturaId = Number(searchParams.get('faturaId'));
    const fatura = await prisma.fatura.findUnique({
      where: { id: faturaId },
      include: { cari: true },
    });
    if (!fatura) return NextResponse.json({ error: 'Fatura bulunamadı' }, { status: 404 });

    const kalemler = JSON.parse(fatura.detayJson || '[]');
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>TR1.2</cbc:CustomizationID>
  <cbc:ProfileID>TICARIFATURA</cbc:ProfileID>
  <cbc:ID>${fatura.faturaNo}</cbc:ID>
  <cbc:IssueDate>${fatura.tarih.toISOString().split('T')[0]}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>SATIS</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>TRY</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyIdentification><cbc:ID schemeID="VKN">2840912345</cbc:ID></cac:PartyIdentification>
      <cac:PartyName><cbc:Name>DEMİRTAŞ YAPI MARKET TİC. LTD. ŞTİ.</cbc:Name></cac:PartyName>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyIdentification><cbc:ID schemeID="VKN">${fatura.cari.vknTckn || '1111111111'}</cbc:ID></cac:PartyIdentification>
      <cac:PartyName><cbc:Name>${fatura.cari.unvan}</cbc:Name></cac:PartyName>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="TRY">${fatura.kdvToplam.toFixed(2)}</cbc:TaxAmount>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="TRY">${fatura.araToplam.toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:AllowanceTotalAmount currencyID="TRY">${fatura.iskontoTutar.toFixed(2)}</cbc:AllowanceTotalAmount>
    <cbc:TaxExclusiveAmount currencyID="TRY">${(fatura.araToplam - fatura.iskontoTutar).toFixed(2)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="TRY">${fatura.genelToplam.toFixed(2)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="TRY">${fatura.genelToplam.toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  ${kalemler
    .map(
      (k: { urunAdi: string; miktar: number; birimFiyat: number; netTutar: number }, idx: number) => `
  <cac:InvoiceLine>
    <cbc:ID>${idx + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="C62">${k.miktar}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="TRY">${Number(k.netTutar).toFixed(2)}</cbc:LineExtensionAmount>
    <cac:Item><cbc:Name>${k.urunAdi}</cbc:Name></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="TRY">${Number(k.birimFiyat).toFixed(2)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>`
    )
    .join('')}
</Invoice>`;

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fatura.faturaNo}.xml"`,
      },
    });
  }

  if (resource === 'dashboard') {
    const [cariler, urunler, siparisler, faturalar, tahsilatlar, logs, eur] = await Promise.all([
      prisma.cari.findMany(),
      prisma.urun.findMany(),
      prisma.siparis.findMany({
        include: { cari: true, kalemler: { include: { urun: true } } },
        orderBy: { id: 'desc' },
        take: 30,
      }),
      prisma.fatura.findMany({ include: { cari: true }, orderBy: { id: 'desc' }, take: 30 }),
      prisma.tahsilat.findMany({ include: { cari: true }, orderBy: { id: 'desc' }, take: 30 }),
      prisma.auditLog.findMany({ include: { user: true }, orderBy: { id: 'desc' }, take: 25 }),
      getEurRate(),
    ]);

    const toplamAlacak = cariler
      .filter((c) => c.tipi === 'MUSTERI' && c.bakiye > 0)
      .reduce((acc, c) => acc + (c.doviz === 'EUR' ? c.bakiye * eur.rate : c.bakiye), 0);

    const toplamBorc = cariler
      .filter((c) => c.tipi === 'TEDARIKCI' || c.bakiye < 0)
      .reduce((acc, c) => acc + Math.abs(c.doviz === 'EUR' ? c.bakiye * eur.rate : c.bakiye), 0);

    const kritikUrunler = urunler.filter((u) => u.merkezStok + u.osbStok <= u.kritikStok);
    const toplamStokDegeri = urunler.reduce(
      (acc, u) => acc + (u.merkezStok + u.osbStok) * u.alisFiyati,
      0
    );

    let aktarimRaporu = null;
    const raporPath = path.resolve(process.cwd(), 'aktarim-raporu.json');
    if (fs.existsSync(raporPath)) {
      aktarimRaporu = JSON.parse(fs.readFileSync(raporPath, 'utf-8'));
    }

    return NextResponse.json({
      user,
      eur,
      kpi: {
        toplamAlacak,
        toplamBorc,
        toplamStokDegeri,
        kritikUrunSayisi: kritikUrunler.length,
        aktifCariSayisi: cariler.filter((c) => c.durum === 'AKTIF').length,
        bekleyenOnaySayisi: siparisler.filter((s) => s.durum === 'PATRON_ONAYI_BEKLIYOR').length,
      },
      cariler,
      urunler,
      siparisler,
      faturalar,
      tahsilatlar,
      logs,
      aktarimRaporu,
    });
  }

  return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Oturum gerekli' }, { status: 401 });

  const body = await req.json();
  const { action } = body;

  // 1. DEPO TRANSFERI
  if (action === 'TRANSFER') {
    if (!['PATRON', 'DEPO'].includes(user.role)) {
      return NextResponse.json({ error: 'Bu işlem için Depo veya Patron yetkisi gerekir.' }, { status: 403 });
    }
    const { urunId, kaynak, hedef, miktar } = body;
    const qty = Number(miktar);
    const urun = await prisma.urun.findUnique({ where: { id: Number(urunId) } });
    if (!urun || qty <= 0) return NextResponse.json({ error: 'Geçersiz ürün veya miktar' }, { status: 400 });

    const kaynakStok = kaynak === 'MERKEZ' ? urun.merkezStok : urun.osbStok;
    if (kaynakStok < qty) {
      return NextResponse.json({ error: `${kaynak} deposunda yetersiz stok! Mevcut: ${kaynakStok}` }, { status: 400 });
    }

    await prisma.urun.update({
      where: { id: urun.id },
      data: {
        merkezStok: kaynak === 'MERKEZ' ? urun.merkezStok - qty : urun.merkezStok + qty,
        osbStok: kaynak === 'OSB' ? urun.osbStok - qty : urun.osbStok + qty,
      },
    });

    await prisma.stokHareket.create({
      data: {
        urunId: urun.id,
        depo: `${kaynak}->${hedef}`,
        islemTipi: 'TRANSFER',
        miktar: qty,
        aciklama: `${kaynak} deposundan ${hedef} deposuna transfer`,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'TRANSFER',
        entity: 'Urun',
        entityId: urun.stokKodu,
        details: `${urun.urunAdi}: ${qty} ${urun.anaBirim} (${kaynak} -> ${hedef})`,
      },
    });

    return NextResponse.json({ ok: true });
  }

  // 2. SIPARIS OLUSTURMA (Karma KDV, Satir/Genel Iskonto, Risk Limiti Kontrolu)
  if (action === 'CREATE_SIPARIS') {
    const { cariId, kalemler, genelIskonto = 0, aciklama = '', clientUuid } = body;

    if (clientUuid) {
      const dup = await prisma.siparis.findUnique({ where: { clientUuid } });
      if (dup) return NextResponse.json({ siparis: dup, duplicate: true });
    }

    const cari = await prisma.cari.findUnique({ where: { id: Number(cariId) } });
    if (!cari) return NextResponse.json({ error: 'Cari bulunamadı' }, { status: 404 });
    if (cari.durum === 'BLOKE') {
      return NextResponse.json({ error: 'Bu cari BLOKE durumundadır, sipariş açılamaz!' }, { status: 400 });
    }

    let araToplam = 0;
    let kdvToplam = 0;
    const hazirKalemler = [];

    for (const k of kalemler) {
      const urun = await prisma.urun.findUnique({ where: { id: Number(k.urunId) } });
      if (!urun) continue;
      const miktar = Number(k.miktar);
      const birimFiyat = Number(k.birimFiyat ?? urun.satisFiyati);
      const satirIskonto = Number(k.satirIskonto || 0);

      const brut = miktar * birimFiyat;
      const satirNet = brut * (1 - satirIskonto / 100);
      const genelSonrasiNet = satirNet * (1 - Number(genelIskonto) / 100);
      const kdvTutar = genelSonrasiNet * (urun.kdvOrani / 100);

      araToplam += brut;
      kdvToplam += kdvTutar;

      hazirKalemler.push({
        urunId: urun.id,
        birim: k.birim || urun.anaBirim,
        miktar,
        birimFiyat,
        satirIskonto,
        kdvOrani: urun.kdvOrani,
        netTutar: Number(genelSonrasiNet.toFixed(2)),
        kdvTutar: Number(kdvTutar.toFixed(2)),
        toplamTutar: Number((genelSonrasiNet + kdvTutar).toFixed(2)),
      });
    }

    const netToplam = hazirKalemler.reduce((a, b) => a + b.netTutar, 0);
    const genelToplam = Number((netToplam + kdvToplam).toFixed(2));

    // Risk limiti asiliyorsa Patron Onayina dusur
    const riskAsildi =
      cari.riskLimiti !== null && cari.bakiye + genelToplam > cari.riskLimiti;
    const durum = riskAsildi ? 'PATRON_ONAYI_BEKLIYOR' : 'ONAYLANDI';

    const siparisNo = `SIP-${Date.now().toString().slice(-6)}`;
    const siparis = await prisma.siparis.create({
      data: {
        siparisNo,
        clientUuid: clientUuid || null,
        cariId: cari.id,
        satisciAdi: user.name,
        durum,
        genelIskonto: Number(genelIskonto),
        araToplam: Number(araToplam.toFixed(2)),
        kdvToplam: Number(kdvToplam.toFixed(2)),
        genelToplam,
        aciklama: riskAsildi
          ? `${aciklama} [UYARI: Risk limiti aşıldığı için Patron onayı bekliyor]`
          : aciklama,
        kalemler: { create: hazirKalemler },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'CREATE',
        entity: 'Siparis',
        entityId: siparisNo,
        details: `${cari.unvan} için ${genelToplam} TL tutarında sipariş açıldı (${durum})`,
      },
    });

    return NextResponse.json({ siparis, riskAsildi });
  }

  // 3. PATRON SIPARIS ONAYI
  if (action === 'APPROVE_SIPARIS') {
    if (user.role !== 'PATRON') {
      return NextResponse.json({ error: 'Sadece Patron onaylayabilir.' }, { status: 403 });
    }
    const siparis = await prisma.siparis.update({
      where: { id: Number(body.siparisId) },
      data: { durum: 'ONAYLANDI' },
    });
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'APPROVE',
        entity: 'Siparis',
        entityId: siparis.siparisNo,
        details: 'Risk limiti aşan sipariş Patron tarafından onaylandı.',
      },
    });
    return NextResponse.json({ ok: true });
  }

  // 4. SEVK (IRSALIYE + FATURALASTIRMA + STOK & BAKIYE GUNCELLEME)
  if (action === 'FATURALASTIR') {
    if (!['PATRON', 'MUHASEBE', 'DEPO'].includes(user.role)) {
      return NextResponse.json({ error: 'Yetkiniz yok.' }, { status: 403 });
    }
    const siparis = await prisma.siparis.findUnique({
      where: { id: Number(body.siparisId) },
      include: { kalemler: { include: { urun: true } }, cari: true },
    });
    if (!siparis) return NextResponse.json({ error: 'Sipariş bulunamadı' }, { status: 404 });
    if (siparis.durum === 'PATRON_ONAYI_BEKLIYOR') {
      return NextResponse.json({ error: 'Önce Patron onayı alınmalıdır!' }, { status: 400 });
    }
    if (siparis.durum === 'TAMAMLANDI') {
      return NextResponse.json({ error: 'Bu sipariş zaten faturalandırıldı.' }, { status: 400 });
    }

    // Stok dusumu (Birim cevirimi dahil)
    for (const k of siparis.kalemler) {
      let dusulecekAnaMiktar = k.miktar;
      if (k.birim !== k.urun.anaBirim && k.urun.cevrimKatsayisi > 1) {
        dusulecekAnaMiktar = k.miktar / k.urun.cevrimKatsayisi;
      }
      await prisma.urun.update({
        where: { id: k.urunId },
        data: { merkezStok: { decrement: Number(dusulecekAnaMiktar.toFixed(3)) } },
      });
    }

    const faturaNo = `DMR2026${Date.now().toString().slice(-6)}`;
    const vadeTarihi = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const detay = siparis.kalemler.map((k) => ({
      urunAdi: k.urun.urunAdi,
      miktar: k.miktar,
      birim: k.birim,
      birimFiyat: k.birimFiyat,
      kdvOrani: k.kdvOrani,
      netTutar: k.netTutar,
      kdvTutar: k.kdvTutar,
    }));

    const fatura = await prisma.fatura.create({
      data: {
        faturaNo,
        cariId: siparis.cariId,
        siparisId: siparis.id,
        araToplam: siparis.araToplam,
        iskontoTutar: Number((siparis.araToplam - (siparis.genelToplam - siparis.kdvToplam)).toFixed(2)),
        kdvToplam: siparis.kdvToplam,
        genelToplam: siparis.genelToplam,
        detayJson: JSON.stringify(detay),
        vadeTarihi,
      },
    });

    await prisma.cari.update({
      where: { id: siparis.cariId },
      data: {
        bakiye: { increment: siparis.genelToplam },
        sonIslemTarihi: new Date(),
      },
    });

    await prisma.siparis.update({
      where: { id: siparis.id },
      data: { durum: 'TAMAMLANDI' },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'INVOICE',
        entity: 'Fatura',
        entityId: faturaNo,
        details: `${siparis.siparisNo} sevk edilip faturalaştırıldı (${siparis.genelToplam} TL)`,
      },
    });

    return NextResponse.json({ fatura });
  }

  // 5. TAHSILAT KAYDI
  if (action === 'CREATE_TAHSILAT') {
    if (!['PATRON', 'MUHASEBE', 'SATISCI'].includes(user.role)) {
      return NextResponse.json({ error: 'Yetkiniz yok.' }, { status: 403 });
    }
    const { cariId, odemeTuru, tutar, aciklama = '' } = body;
    const amount = Number(tutar);
    if (amount <= 0) return NextResponse.json({ error: 'Tutar 0 dan büyük olmalı' }, { status: 400 });

    const makbuzNo = `THS-${Date.now().toString().slice(-6)}`;
    const tahsilat = await prisma.tahsilat.create({
      data: {
        makbuzNo,
        cariId: Number(cariId),
        odemeTuru,
        tutar: amount,
        cekDurumu: odemeTuru === 'CEK' ? 'PORTFOYDE' : null,
        aciklama,
      },
    });

    await prisma.cari.update({
      where: { id: Number(cariId) },
      data: {
        bakiye: { decrement: amount },
        sonIslemTarihi: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'PAYMENT',
        entity: 'Tahsilat',
        entityId: makbuzNo,
        details: `${odemeTuru} ile ${amount} TL tahsilat alındı.`,
      },
    });

    return NextResponse.json({ tahsilat });
  }

  // 6. SALT-OKUNUR (READ-ONLY) AI IS ASISTANI
  if (action === 'AI_ASK') {
    const soru = String(body.soru || '').toLowerCase();
    const [cariler, urunler, faturalar] = await Promise.all([
      prisma.cari.findMany({ orderBy: { bakiye: 'desc' } }),
      prisma.urun.findMany(),
      prisma.fatura.findMany(),
    ]);

    let yanit = '';
    if (soru.includes('borç') || soru.includes('alacak') || soru.includes('risk') || soru.includes('cari')) {
      const top5 = cariler.filter((c) => c.bakiye > 0).slice(0, 5);
      yanit =
        `📊 **En Yüksek Bakiyeli İlk 5 Müşteri (Salt-Okunur Analiz):**\n` +
        top5
          .map(
            (c, i) =>
              `${i + 1}. ${c.unvan} (${c.cariKodu}): ${c.bakiye.toLocaleString('tr-TR')} ${c.doviz} ${
                c.riskLimiti && c.bakiye > c.riskLimiti ? '⚠️ [RİSK LİMİTİ AŞILMIŞ]' : ''
              }`
          )
          .join('\n');
    } else if (soru.includes('stok') || soru.includes('kritik') || soru.includes('depo')) {
      const kritikler = urunler.filter((u) => u.merkezStok + u.osbStok <= u.kritikStok).slice(0, 6);
      yanit =
        `📦 **Kritik Stok Seviyesindeki Ürünler (${kritikler.length} örnek):**\n` +
        kritikler
          .map(
            (u) =>
              `• ${u.urunAdi} (${u.stokKodu}): Merkez ${u.merkezStok} + OSB ${u.osbStok} ${u.anaBirim} (Kritik sınır: ${u.kritikStok})`
          )
          .join('\n');
    } else {
      const toplamCiro = faturalar.reduce((a, b) => a + b.genelToplam, 0);
      const toplamStok = urunler.reduce((a, u) => a + (u.merkezStok + u.osbStok) * u.alisFiyati, 0);
      yanit =
        `🤖 **Demirtaş Yapı Market Yönetici Özeti (Salt-Okunur):**\n` +
        `• Kayıtlı Cari Sayısı: ${cariler.length} | Kayıtlı Ürün Çeşidi: ${urunler.length}\n` +
        `• Toplam Depo Stok Maliyeti: ₺${toplamStok.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}\n` +
        `• Kesilen Yeni Dönem Fatura Cirosu: ₺${toplamCiro.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}\n` +
        `*(Not: Güvenlik gereği bu asistan veritabanında hiçbir değişiklik yapmaz, yalnızca analiz sunar.)*`;
    }

    return NextResponse.json({ yanit });
  }

  return NextResponse.json({ error: 'Bilinmeyen aksiyon' }, { status: 400 });
}