import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import * as XLSX from 'xlsx';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(process.cwd(), 'dev.db');
const adapter = new PrismaLibSql({ url: `file:${dbPath}` });
const prisma = new PrismaClient({ adapter });

function cleanNumber(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  let str = String(val).replace(/TL|₺|EUR|€|KDV|DAHİL|HARİÇ|\s/gi, '');
  if (str.includes(',') && str.includes('.')) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (str.includes(',')) {
    str = str.replace(',', '.');
  }
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function cleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim().replace(/\s+/g, ' ');
}

function normalizeUnit(unit: string): string {
  const u = unit.toUpperCase().trim();
  if (u.includes('TORBA')) return 'TORBA';
  if (u.includes('KOVA')) return 'KOVA';
  if (u.includes('KUTU')) return 'KUTU';
  if (u.includes('PAKET')) return 'PAKET';
  if (u.includes('RULO')) return 'RULO';
  if (u.includes('M2') || u.includes('M²')) return 'M2';
  if (u.includes('MT') || u.includes('METRE')) return 'MT';
  if (u.includes('TON')) return 'TON';
  if (u.includes('KG')) return 'KG';
  return 'ADET';
}

function parseSheetSmart(sheet: XLSX.WorkSheet): Record<string, unknown>[] {
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(10, rawMatrix.length); i++) {
    const rowText = rawMatrix[i].map((c) => cleanString(c).toLowerCase()).join(' ');
    if (
      rowText.includes('unvan') ||
      rowText.includes('ünvan') ||
      rowText.includes('kod') ||
      rowText.includes('ürün') ||
      rowText.includes('urun') ||
      rowText.includes('bakiye')
    ) {
      headerRowIdx = i;
      break;
    }
  }
  const headers = rawMatrix[headerRowIdx].map((h, idx) => cleanString(h) || `COL_${idx}`);
  const result: Record<string, unknown>[] = [];
  for (let i = headerRowIdx + 1; i < rawMatrix.length; i++) {
    const rowArr = rawMatrix[i];
    if (!rowArr || rowArr.every((c) => cleanString(c) === '')) continue;
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      obj[h] = rowArr[idx] ?? '';
    });
    result.push(obj);
  }
  return result;
}

function normalizeKey(k: string): string {
  return k
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]/g, '');
}

async function main() {
  const defaultPassword = await bcrypt.hash('123456', 10);
  const users = [
    { name: 'Ahmet Demirtaş (Patron)', email: 'patron@demirtas.com', role: 'PATRON' },
    { name: 'Selin Kaya (Muhasebe)', email: 'muhasebe@demirtas.com', role: 'MUHASEBE' },
    { name: 'Mehmet Yılmaz (Depo Şefi)', email: 'depo@demirtas.com', role: 'DEPO' },
    { name: 'Caner Öztürk (Saha Satış)', email: 'satis@demirtas.com', role: 'SATISCI' },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: { ...u, password: defaultPassword },
    });
  }

  const excelPath = path.resolve(process.cwd(), '../demirtas_eski_kayitlar.xlsx');
  const workbook = XLSX.readFile(excelPath);

  const cariRows = parseSheetSmart(workbook.Sheets['Cariler']);
  const stokRows = parseSheetSmart(workbook.Sheets['Ürünler']);

  const rapor = {
    tarih: new Date().toISOString(),
    ozet: {
      cariToplamSatir: cariRows.length,
      cariAktarilan: 0,
      cariGuncellenen: 0,
      cariAtlanan: 0,
      urunToplamSatir: stokRows.length,
      urunAktarilan: 0,
      urunGuncellenen: 0,
      urunAtlanan: 0,
    },
    duzeltmeler: [] as string[],
    uyarilar: [] as string[],
  };

  for (let i = 0; i < cariRows.length; i++) {
    const r = cariRows[i];
    const keys = Object.keys(r);
    const getVal = (patterns: string[]) => {
      const k = keys.find((key) => patterns.some((p) => normalizeKey(key).includes(p)));
      return k ? r[k] : '';
    };

    const unvan = cleanString(getVal(['unvan', 'firma', 'musteri', 'ad']));
    if (!unvan || unvan.toLowerCase().includes('toplam')) {
      rapor.ozet.cariAtlanan++;
      continue;
    }

    let cariKodu = cleanString(getVal(['carikod', 'kod']));
    if (!cariKodu) {
      cariKodu = `CR-OTO-${String(i + 1).padStart(4, '0')}`;
      rapor.duzeltmeler.push(`Cari Satir ${i + 2}: Kod eksikti, otomatik '${cariKodu}' atandi (${unvan}).`);
    }

    const rawTip = normalizeKey(cleanString(getVal(['tip', 'tur'])));
    const tipi =
      rawTip.includes('ted') || rawTip.includes('satici') || cariKodu.startsWith('320')
        ? 'TEDARIKCI'
        : 'MUSTERI';

    const rawDoviz = cleanString(getVal(['doviz', 'para'])).toUpperCase();
    const doviz = rawDoviz.includes('EUR') || rawDoviz.includes('€') ? 'EUR' : 'TRY';

    const borc = cleanNumber(getVal(['borc']));
    const alacak = cleanNumber(getVal(['alacak']));
    let bakiye = cleanNumber(getVal(['bakiye']));
    if (bakiye === 0 && (borc !== 0 || alacak !== 0)) {
      bakiye = borc - alacak;
    }

    const notlar = cleanString(getVal(['not', 'aciklama']));
    const durumRaw = normalizeKey(cleanString(getVal(['durum'])));
    let durum = 'AKTIF';
    if (durumRaw.includes('pasif') || durumRaw.includes('kapali') || notlar.toLowerCase().includes('kapalı')) {
      durum = 'PASIF';
    }
    if (notlar.toLowerCase().includes('konkordato') || notlar.toLowerCase().includes('icra')) {
      durum = 'BLOKE';
      rapor.uyarilar.push(`Cari '${unvan}' (${cariKodu}): Risk/Konkordato notu nedeniyle BLOKE durumuna alindi.`);
    }

    const riskRaw = getVal(['risk', 'limit']);
    const riskLimiti =
      cleanString(riskRaw) === '' || cleanString(riskRaw) === '-' ? null : cleanNumber(riskRaw);

    const existing = await prisma.cari.findUnique({ where: { cariKodu } });

    await prisma.cari.upsert({
      where: { cariKodu },
      update: {
        unvan,
        tipi,
        vknTckn: cleanString(getVal(['vkn', 'tckn', 'vergi'])) || null,
        telefon: cleanString(getVal(['tel', 'gsm'])) || null,
        il: cleanString(getVal(['il', 'sehir'])) || null,
        ilce: cleanString(getVal(['ilce'])) || null,
        riskLimiti,
        doviz,
        bakiye,
        satisci: cleanString(getVal(['satis', 'temsilci', 'plasiyer'])) || null,
        durum,
        notlar: notlar || null,
      },
      create: {
        cariKodu,
        unvan,
        tipi,
        vknTckn: cleanString(getVal(['vkn', 'tckn', 'vergi'])) || null,
        telefon: cleanString(getVal(['tel', 'gsm'])) || null,
        il: cleanString(getVal(['il', 'sehir'])) || null,
        ilce: cleanString(getVal(['ilce'])) || null,
        riskLimiti,
        doviz,
        bakiye,
        satisci: cleanString(getVal(['satis', 'temsilci', 'plasiyer'])) || null,
        durum,
        notlar: notlar || null,
      },
    });

    if (existing) rapor.ozet.cariGuncellenen++;
    else rapor.ozet.cariAktarilan++;
  }

  for (let i = 0; i < stokRows.length; i++) {
    const r = stokRows[i];
    const keys = Object.keys(r);
    const getVal = (patterns: string[]) => {
      const k = keys.find((key) => patterns.some((p) => normalizeKey(key).includes(p)));
      return k ? r[k] : '';
    };

    const urunAdi = cleanString(getVal(['urunad', 'stokad', 'malzeme', 'ad']));
    if (!urunAdi || urunAdi.toLowerCase().includes('toplam')) {
      rapor.ozet.urunAtlanan++;
      continue;
    }

    let stokKodu = cleanString(getVal(['stokkodu', 'kod']));
    if (!stokKodu) {
      stokKodu = `STK-OTO-${String(i + 1).padStart(4, '0')}`;
    }

    const kategori = cleanString(getVal(['kategori', 'grup'])) || 'Genel Yapı Malzemesi';
    const anaBirim = normalizeUnit(cleanString(getVal(['birim', 'anabirim'])));
    const alisFiyati = cleanNumber(getVal(['alis', 'maliyet']));
    const rawSatisStr = cleanString(getVal(['satis', 'fiyat']));
    let satisFiyati = cleanNumber(rawSatisStr);
    const kdvRaw = cleanNumber(getVal(['kdv']));
    const kdvOrani = [1, 10, 20].includes(kdvRaw) ? kdvRaw : 20;

    if (rawSatisStr.toLowerCase().includes('dahil')) {
      satisFiyati = Number((satisFiyati / (1 + kdvOrani / 100)).toFixed(2));
      rapor.duzeltmeler.push(`Urun '${urunAdi}': KDV dahil fiyat (${rawSatisStr}) KDV haric ${satisFiyati} olarak normalize edildi.`);
    }

    const merkezStok = cleanNumber(getVal(['merkez', 'depo1', 'stok']));
    const osbStok = cleanNumber(getVal(['osb', 'depo2', 'sube']));
    const kritikStok = cleanNumber(getVal(['kritik', 'min']));

    let altBirim: string | null = null;
    let cevrimKatsayisi = 1;
    const kgMatch = urunAdi.match(/(\d+)\s*kg/i);
    if (anaBirim === 'TORBA' && kgMatch) {
      altBirim = 'KG';
      cevrimKatsayisi = parseFloat(kgMatch[1]);
    }

    const existing = await prisma.urun.findUnique({ where: { stokKodu } });

    await prisma.urun.upsert({
      where: { stokKodu },
      update: {
        urunAdi,
        kategori,
        anaBirim,
        altBirim,
        cevrimKatsayisi,
        alisFiyati,
        satisFiyati,
        kdvOrani,
        merkezStok,
        osbStok,
        kritikStok,
        barkod: cleanString(getVal(['barkod'])) || null,
        tedarikciAdi: cleanString(getVal(['tedarikci'])) || null,
      },
      create: {
        stokKodu,
        urunAdi,
        kategori,
        anaBirim,
        altBirim,
        cevrimKatsayisi,
        alisFiyati,
        satisFiyati,
        kdvOrani,
        merkezStok,
        osbStok,
        kritikStok,
        barkod: cleanString(getVal(['barkod'])) || null,
        tedarikciAdi: cleanString(getVal(['tedarikci'])) || null,
      },
    });

    if (existing) rapor.ozet.urunGuncellenen++;
    else rapor.ozet.urunAktarilan++;
  }

  fs.writeFileSync(
    path.resolve(process.cwd(), 'aktarim-raporu.json'),
    JSON.stringify(rapor, null, 2),
    'utf-8'
  );

  await prisma.auditLog.create({
    data: {
      action: 'IMPORT',
      entity: 'ExcelMigration',
      entityId: 'SEED_REPORT',
      details: JSON.stringify(rapor.ozet),
    },
  });

  console.log('AKTARIM OZETI:', rapor.ozet);
}

main()
  .catch((e) => {
    console.error('Aktarim hatasi:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });