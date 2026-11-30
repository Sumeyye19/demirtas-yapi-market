'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Building2,
  Users,
  Package,
  ShoppingCart,
  FileText,
  Wallet,
  Bot,
  ShieldCheck,
  LogOut,
  ArrowRightLeft,
  CheckCircle2,
  AlertTriangle,
  Download,
  Plus,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'PATRON' | 'MUHASEBE' | 'DEPO' | 'SATISCI';
}

interface Cari {
  id: number;
  cariKodu: string;
  unvan: string;
  tipi: string;
  vknTckn: string | null;
  il: string | null;
  riskLimiti: number | null;
  doviz: string;
  bakiye: number;
  durum: string;
  notlar: string | null;
}

interface Urun {
  id: number;
  stokKodu: string;
  urunAdi: string;
  kategori: string;
  anaBirim: string;
  altBirim: string | null;
  cevrimKatsayisi: number;
  alisFiyati: number;
  satisFiyati: number;
  kdvOrani: number;
  merkezStok: number;
  osbStok: number;
  kritikStok: number;
}

interface Siparis {
  id: number;
  siparisNo: string;
  durum: string;
  araToplam: number;
  kdvToplam: number;
  genelToplam: number;
  aciklama: string | null;
  tarih: string;
  cari: Cari;
  kalemler: {
    id: number;
    miktar: number;
    birim: string;
    birimFiyat: number;
    kdvOrani: number;
    toplamTutar: number;
    urun: Urun;
  }[];
}

interface Fatura {
  id: number;
  faturaNo: string;
  araToplam: number;
  iskontoTutar: number;
  kdvToplam: number;
  genelToplam: number;
  tarih: string;
  vadeTarihi: string;
  cari: Cari;
}

interface Tahsilat {
  id: number;
  makbuzNo: string;
  odemeTuru: string;
  tutar: number;
  cekDurumu: string | null;
  aciklama: string | null;
  tarih: string;
  cari: Cari;
}

interface AuditLog {
  id: number;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  createdAt: string;
  user: { name: string; role: string } | null;
}

interface DashboardData {
  user: User;
  eur: { rate: number; source: string };
  kpi: {
    toplamAlacak: number;
    toplamBorc: number;
    toplamStokDegeri: number;
    kritikUrunSayisi: number;
    aktifCariSayisi: number;
    bekleyenOnaySayisi: number;
  };
  cariler: Cari[];
  urunler: Urun[];
  siparisler: Siparis[];
  faturalar: Fatura[];
  tahsilatlar: Tahsilat[];
  logs: AuditLog[];
  aktarimRaporu: {
    ozet: Record<string, number>;
    duzeltmeler: string[];
    uyarilar: string[];
  } | null;
}

export default function HomePage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('patron@demirtas.com');
  const [password, setPassword] = useState('123456');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<
    'dashboard' | 'cariler' | 'stok' | 'siparis' | 'faturalar' | 'tahsilat' | 'ai' | 'logs'
  >('dashboard');

  // Filtreler
  const [cariAra, setCariAra] = useState('');
  const [stokAra, setStokAra] = useState('');
  const [sadeceKritik, setSadeceKritik] = useState(false);

  // Depo Transfer Formu
  const [trUrunId, setTrUrunId] = useState('');
  const [trKaynak, setTrKaynak] = useState('MERKEZ');
  const [trHedef, setTrHedef] = useState('OSB');
  const [trMiktar, setTrMiktar] = useState('10');

  // Siparis Formu
  const [sipCariId, setSipCariId] = useState('');
  const [sipGenelIskonto, setSipGenelIskonto] = useState('0');
  const [sipAciklama, setSipAciklama] = useState('');
  const [sipKalemler, setSipKalemler] = useState<
    { urunId: string; miktar: string; birim: string; satirIskonto: string }[]
  >([{ urunId: '', miktar: '10', birim: 'ADET', satirIskonto: '0' }]);

  // Tahsilat Formu
  const [thsCariId, setThsCariId] = useState('');
  const [thsTur, setThsTur] = useState('NAKIT');
  const [thsTutar, setThsTutar] = useState('');
  const [thsAciklama, setThsAciklama] = useState('');

  // AI Asistan
  const [aiSoru, setAiSoru] = useState('En yüksek borçlu 5 müşteri kim?');
  const [aiYanit, setAiYanit] = useState('');

  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const notify = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const res = await fetch('/api/erp?resource=dashboard');
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.cariler?.length && !sipCariId) {
          const musteri = json.cariler.find((c: Cari) => c.tipi === 'MUSTERI');
          if (musteri) {
            setSipCariId(String(musteri.id));
            setThsCariId(String(musteri.id));
          }
        }
        if (json.urunler?.length && !trUrunId) {
          setTrUrunId(String(json.urunler[0].id));
          setSipKalemler([
            {
              urunId: String(json.urunler[0].id),
              miktar: '10',
              birim: json.urunler[0].anaBirim,
              satirIskonto: '0',
            },
          ]);
        }
      } else {
        setData(null);
      }
    } finally {
      setLoading(false);
    }
  }, [sipCariId, trUrunId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) {
      setLoginError(json.error || 'Giriş başarısız');
      return;
    }
    await loadData();
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setData(null);
  };

  const postErp = async (payload: Record<string, unknown>, successMsg: string) => {
    const res = await fetch('/api/erp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'İşlem başarısız', 'err');
      return null;
    }
    notify(successMsg, 'ok');
    await loadData();
    return json;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-center space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-amber-400" />
          <p className="text-sm text-slate-300">Demirtaş Yapı Market ERP Yükleniyor...</p>
        </div>
      </div>
    );
  }

  // GIRIS EKRANI
  if (!data) {
    const demoUsers = [
      { label: 'Patron (Tam Yetki)', mail: 'patron@demirtas.com' },
      { label: 'Muhasebe (Fatura/Finans)', mail: 'muhasebe@demirtas.com' },
      { label: 'Depo Şefi (Stok/Sevk)', mail: 'depo@demirtas.com' },
      { label: 'Saha Satış (Sipariş)', mail: 'satis@demirtas.com' },
    ];
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-amber-600 p-6 text-white">
            <div className="flex items-center gap-3">
              <Building2 className="w-9 h-9" />
              <div>
                <h1 className="text-xl font-bold">DEMİRTAŞ YAPI MARKET</h1>
                <p className="text-xs text-amber-100">Yeni Nesil Kurumsal ERP & Ön Muhasebe</p>
              </div>
            </div>
          </div>
          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Hızlı Rol Seçimi (Demo)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {demoUsers.map((u) => (
                  <button
                    type="button"
                    key={u.mail}
                    onClick={() => {
                      setEmail(u.mail);
                      setPassword('123456');
                    }}
                    className={`text-left text-xs p-2 rounded-lg border transition ${
                      email === u.mail
                        ? 'border-amber-600 bg-amber-50 text-amber-900 font-semibold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">E-Posta</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Şifre</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900"
                required
              />
            </div>
            {loginError && (
              <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{loginError}</p>
            )}
            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg text-sm transition"
            >
              Sisteme Giriş Yap
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredCariler = data.cariler.filter(
    (c) =>
      c.unvan.toLowerCase().includes(cariAra.toLowerCase()) ||
      c.cariKodu.toLowerCase().includes(cariAra.toLowerCase())
  );

  const filteredUrunler = data.urunler.filter((u) => {
    const matchText =
      u.urunAdi.toLowerCase().includes(stokAra.toLowerCase()) ||
      u.stokKodu.toLowerCase().includes(stokAra.toLowerCase()) ||
      u.kategori.toLowerCase().includes(stokAra.toLowerCase());
    if (!matchText) return false;
    if (sadeceKritik) return u.merkezStok + u.osbStok <= u.kritikStok;
    return true;
  });

  const menuItems = [
    { id: 'dashboard', label: 'Yönetici Özeti', icon: Building2 },
    { id: 'cariler', label: `Cari Hesaplar (${data.cariler.length})`, icon: Users },
    { id: 'stok', label: `Stok & Depolar (${data.urunler.length})`, icon: Package },
    { id: 'siparis', label: `Sipariş & Sevk (${data.siparisler.length})`, icon: ShoppingCart },
    { id: 'faturalar', label: `Faturalar & e-Fatura (${data.faturalar.length})`, icon: FileText },
    { id: 'tahsilat', label: `Tahsilat & Kasa (${data.tahsilatlar.length})`, icon: Wallet },
    { id: 'ai', label: 'AI İş Asistanı', icon: Bot },
    { id: 'logs', label: 'Denetim İzi (Log)', icon: ShieldCheck },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${
            toast.type === 'ok' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* UST BAR */}
      <header className="bg-slate-900 text-white px-6 py-3 flex flex-wrap items-center justify-between gap-4 shadow">
        <div className="flex items-center gap-3">
          <div className="bg-amber-500 text-slate-950 p-2 rounded-lg font-bold">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-base tracking-wide">DEMİRTAŞ YAPI MARKET ERP</div>
            <div className="text-xs text-slate-400">
              Merkez & OSB Depo Yönetimi • {data.eur.source}:{' '}
              <span className="text-amber-400 font-semibold">1 EUR = ₺{data.eur.rate}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-sm font-semibold">{data.user.name}</div>
            <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
              ROL: {data.user.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-red-600 px-3 py-2 rounded-lg text-xs font-medium transition"
          >
            <LogOut className="w-4 h-4" /> Çıkış
          </button>
        </div>
      </header>

      {/* SEKME MENUSU */}
      <nav className="bg-white border-b border-slate-200 px-6 flex gap-1 overflow-x-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition ${
                active
                  ? 'border-amber-600 text-amber-700 bg-amber-50/50'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* ANA ICERIK */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* 1. DASHBOARD */}
        {tab === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Toplam Müşteri Alacağı</div>
                <div className="text-2xl font-bold text-emerald-700 mt-1">
                  ₺{data.kpi.toplamAlacak.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                </div>
                <div className="text-xs text-slate-400 mt-1">{data.kpi.aktifCariSayisi} aktif cari hesap</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Tedarikçi Borç Bakiyesi</div>
                <div className="text-2xl font-bold text-rose-700 mt-1">
                  ₺{data.kpi.toplamBorc.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                </div>
                <div className="text-xs text-slate-400 mt-1">EUR bakiyeler canlı kurla çevrildi</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Toplam Depo Stok Değeri</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  ₺{data.kpi.toplamStokDegeri.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
                </div>
                <div className="text-xs text-amber-600 font-medium mt-1">
                  {data.kpi.kritikUrunSayisi} ürün kritik stok altında
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Patron Onayı Bekleyen</div>
                <div className="text-2xl font-bold text-amber-600 mt-1">
                  {data.kpi.bekleyenOnaySayisi} Sipariş
                </div>
                <div className="text-xs text-slate-400 mt-1">Risk limiti aşımı kontrolü aktif</div>
              </div>
            </div>

            {/* EXCEL VERI AKTARIM RAPORU */}
            {data.aktarimRaporu && (
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-sm text-slate-800">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    Eski Excel Kayıtları Veri Aktarım & Temizlik Raporu (Idempotent Migration)
                  </div>
                  <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-semibold">
                    %100 Doğrulandı
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <span className="text-slate-500 block">Cari Satır / Aktarılan</span>
                    <strong className="text-base">
                      {data.aktarimRaporu.ozet.cariToplamSatir} /{' '}
                      {data.aktarimRaporu.ozet.cariAktarilan + data.aktarimRaporu.ozet.cariGuncellenen}
                    </strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <span className="text-slate-500 block">Ürün Satır / Aktarılan</span>
                    <strong className="text-base">
                      {data.aktarimRaporu.ozet.urunToplamSatir} /{' '}
                      {data.aktarimRaporu.ozet.urunAktarilan + data.aktarimRaporu.ozet.urunGuncellenen}
                    </strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <span className="text-slate-500 block">Otomatik Veri Düzeltme</span>
                    <strong className="text-base text-amber-700">
                      {data.aktarimRaporu.duzeltmeler.length} Kayıt
                    </strong>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <span className="text-slate-500 block">Risk / Bloke Tespiti</span>
                    <strong className="text-base text-rose-700">
                      {data.aktarimRaporu.uyarilar.length} Cari
                    </strong>
                  </div>
                </div>
                {(data.aktarimRaporu.uyarilar.length > 0 || data.aktarimRaporu.duzeltmeler.length > 0) && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 space-y-1 max-h-36 overflow-y-auto">
                    {data.aktarimRaporu.uyarilar.map((u, idx) => (
                      <div key={`u-${idx}`}>⚠️ {u}</div>
                    ))}
                    {data.aktarimRaporu.duzeltmeler.slice(0, 8).map((d, idx) => (
                      <div key={`d-${idx}`}>🔧 {d}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* 2. CARI HESAPLAR */}
        {tab === 'cariler' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-base">Cari Hesap Kartları ({filteredCariler.length})</h2>
              <input
                type="text"
                placeholder="Cari kodu veya ünvan ara..."
                value={cariAra}
                onChange={(e) => setCariAra(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-72"
              />
            </div>
            <div className="overflow-x-auto max-h-[540px]">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 text-slate-700 sticky top-0">
                  <tr>
                    <th className="p-2.5">Cari Kodu</th>
                    <th className="p-2.5">Ünvan</th>
                    <th className="p-2.5">Tip</th>
                    <th className="p-2.5">İl</th>
                    <th className="p-2.5 text-right">Risk Limiti</th>
                    <th className="p-2.5 text-right">Güncel Bakiye</th>
                    <th className="p-2.5">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCariler.slice(0, 150).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-mono font-semibold">{c.cariKodu}</td>
                      <td className="p-2.5 font-medium">{c.unvan}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] ${
                            c.tipi === 'MUSTERI'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {c.tipi}
                        </span>
                      </td>
                      <td className="p-2.5 text-slate-500">{c.il || '-'}</td>
                      <td className="p-2.5 text-right">
                        {c.riskLimiti !== null
                          ? `${c.riskLimiti.toLocaleString('tr-TR')} ${c.doviz}`
                          : 'Limitsiz'}
                      </td>
                      <td
                        className={`p-2.5 text-right font-bold ${
                          c.bakiye > 0 ? 'text-emerald-700' : c.bakiye < 0 ? 'text-rose-700' : ''
                        }`}
                      >
                        {c.bakiye.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} {c.doviz}
                      </td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            c.durum === 'AKTIF'
                              ? 'bg-emerald-100 text-emerald-800'
                              : c.durum === 'BLOKE'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {c.durum}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. STOK & DEPO TRANSFERI */}
        {tab === 'stok' && (
          <div className="space-y-6">
            {/* Depolar Arasi Transfer Karti */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-amber-600" />
                Depolar Arası Stok Transferi (Merkez Depo ↔ OSB Şube Deposu)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <select
                  value={trUrunId}
                  onChange={(e) => setTrUrunId(e.target.value)}
                  className="md:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                >
                  {data.urunler.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.stokKodu} - {u.urunAdi} (Merkez: {u.merkezStok} / OSB: {u.osbStok})
                    </option>
                  ))}
                </select>
                <select
                  value={trKaynak}
                  onChange={(e) => {
                    setTrKaynak(e.target.value);
                    setTrHedef(e.target.value === 'MERKEZ' ? 'OSB' : 'MERKEZ');
                  }}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
                >
                  <option value="MERKEZ">Kaynak: Merkez Depo</option>
                  <option value="OSB">Kaynak: OSB Deposu</option>
                </select>
                <input
                  type="number"
                  value={trMiktar}
                  onChange={(e) => setTrMiktar(e.target.value)}
                  placeholder="Miktar"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
                <button
                  onClick={() =>
                    postErp(
                      {
                        action: 'TRANSFER',
                        urunId: trUrunId,
                        kaynak: trKaynak,
                        hedef: trHedef,
                        miktar: trMiktar,
                      },
                      `${trKaynak} -> ${trHedef} depo transferi tamamlandı.`
                    )
                  }
                  className="bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg px-4 py-2 text-xs"
                >
                  Transferi Onayla
                </button>
              </div>
            </div>

            {/* Urun Listesi */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-base">Ürün & Stok Kartları ({filteredUrunler.length})</h2>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-rose-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sadeceKritik}
                      onChange={(e) => setSadeceKritik(e.target.checked)}
                    />
                    Sadece Kritik Stoklar
                  </label>
                  <input
                    type="text"
                    placeholder="Stok kodu, ürün adı veya kategori..."
                    value={stokAra}
                    onChange={(e) => setStokAra(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-64"
                  />
                </div>
              </div>

              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 sticky top-0">
                    <tr>
                      <th className="p-2.5">Stok Kodu</th>
                      <th className="p-2.5">Ürün Adı</th>
                      <th className="p-2.5">Birim / Çevrim</th>
                      <th className="p-2.5 text-right">Satış (KDV Hariç)</th>
                      <th className="p-2.5 text-center">KDV</th>
                      <th className="p-2.5 text-right">Merkez</th>
                      <th className="p-2.5 text-right">OSB</th>
                      <th className="p-2.5 text-right">Kritik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUrunler.slice(0, 150).map((u) => {
                      const kritik = u.merkezStok + u.osbStok <= u.kritikStok;
                      return (
                        <tr key={u.id} className={kritik ? 'bg-rose-50/60' : 'hover:bg-slate-50'}>
                          <td className="p-2.5 font-mono font-semibold">{u.stokKodu}</td>
                          <td className="p-2.5 font-medium">{u.urunAdi}</td>
                          <td className="p-2.5 text-slate-600">
                            {u.anaBirim}
                            {u.altBirim ? ` (1=${u.cevrimKatsayisi} ${u.altBirim})` : ''}
                          </td>
                          <td className="p-2.5 text-right font-semibold">
                            ₺{u.satisFiyati.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-2.5 text-center">%{u.kdvOrani}</td>
                          <td className="p-2.5 text-right font-bold">{u.merkezStok}</td>
                          <td className="p-2.5 text-right font-bold">{u.osbStok}</td>
                          <td className="p-2.5 text-right text-slate-500">{u.kritikStok}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. SIPARIS & SEVK */}
        {tab === 'siparis' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-600" />
                Yeni Müşteri Siparişi Oluştur (Karma KDV + Satır/Genel İskonto + Risk Kontrolü)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Müşteri Seçimi</label>
                  <select
                    value={sipCariId}
                    onChange={(e) => setSipCariId(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  >
                    {data.cariler
                      .filter((c) => c.tipi === 'MUSTERI')
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.cariKodu} - {c.unvan} (Bakiye: {c.bakiye} {c.doviz})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Genel İskonto (%)</label>
                  <input
                    type="number"
                    value={sipGenelIskonto}
                    onChange={(e) => setSipGenelIskonto(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Şantiye / Teslimat Notu</label>
                  <input
                    type="text"
                    value={sipAciklama}
                    onChange={(e) => setSipAciklama(e.target.value)}
                    placeholder="Örn: Ostim şantiye kapı teslimi"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              {sipKalemler.map((k, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-lg">
                  <select
                    value={k.urunId}
                    onChange={(e) => {
                      const next = [...sipKalemler];
                      const u = data.urunler.find((x) => String(x.id) === e.target.value);
                      next[idx].urunId = e.target.value;
                      if (u) next[idx].birim = u.anaBirim;
                      setSipKalemler(next);
                    }}
                    className="md:col-span-2 border border-slate-300 rounded px-2 py-1.5 text-xs bg-white"
                  >
                    {data.urunler.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.stokKodu} - {u.urunAdi} (₺{u.satisFiyati} + %{u.kdvOrani} KDV)
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={k.miktar}
                    onChange={(e) => {
                      const next = [...sipKalemler];
                      next[idx].miktar = e.target.value;
                      setSipKalemler(next);
                    }}
                    placeholder="Miktar"
                    className="border border-slate-300 rounded px-2 py-1.5 text-xs bg-white"
                  />
                  <select
                    value={k.birim}
                    onChange={(e) => {
                      const next = [...sipKalemler];
                      next[idx].birim = e.target.value;
                      setSipKalemler(next);
                    }}
                    className="border border-slate-300 rounded px-2 py-1.5 text-xs bg-white"
                  >
                    <option value="ADET">ADET</option>
                    <option value="TORBA">TORBA</option>
                    <option value="KG">KG (Birim Çevrimli)</option>
                    <option value="M2">M2</option>
                    <option value="MT">MT</option>
                    <option value="KOVA">KOVA</option>
                  </select>
                  <input
                    type="number"
                    value={k.satirIskonto}
                    onChange={(e) => {
                      const next = [...sipKalemler];
                      next[idx].satirIskonto = e.target.value;
                      setSipKalemler(next);
                    }}
                    placeholder="Satır İskonto %"
                    className="border border-slate-300 rounded px-2 py-1.5 text-xs bg-white"
                  />
                </div>
              ))}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setSipKalemler([
                      ...sipKalemler,
                      {
                        urunId: String(data.urunler[0]?.id || ''),
                        miktar: '5',
                        birim: data.urunler[0]?.anaBirim || 'ADET',
                        satirIskonto: '0',
                      },
                    ])
                  }
                  className="text-xs text-amber-700 font-semibold hover:underline"
                >
                  + Yeni Satır Ekle
                </button>
                <button
                  onClick={() =>
                    postErp(
                      {
                        action: 'CREATE_SIPARIS',
                        cariId: sipCariId,
                        kalemler: sipKalemler,
                        genelIskonto: sipGenelIskonto,
                        aciklama: sipAciklama,
                        clientUuid: `WEB-${Date.now()}`,
                      },
                      'Sipariş başarıyla oluşturuldu!'
                    )
                  }
                  className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-5 py-2 rounded-lg text-xs"
                >
                  Siparişi Kaydet
                </button>
              </div>
            </div>

            {/* Siparis Listesi */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-bold text-sm mb-3">Sipariş Listesi & Sevkiyat / Faturalama</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2.5">Sipariş No</th>
                      <th className="p-2.5">Müşteri</th>
                      <th className="p-2.5 text-right">KDV</th>
                      <th className="p-2.5 text-right">Genel Toplam</th>
                      <th className="p-2.5">Durum</th>
                      <th className="p-2.5 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.siparisler.map((s) => (
                      <tr key={s.id}>
                        <td className="p-2.5 font-mono font-bold">{s.siparisNo}</td>
                        <td className="p-2.5">
                          <div className="font-medium">{s.cari.unvan}</div>
                          {s.aciklama && <div className="text-[11px] text-slate-500">{s.aciklama}</div>}
                        </td>
                        <td className="p-2.5 text-right">₺{s.kdvToplam.toLocaleString('tr-TR')}</td>
                        <td className="p-2.5 text-right font-bold">
                          ₺{s.genelToplam.toLocaleString('tr-TR')}
                        </td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                              s.durum === 'TAMAMLANDI'
                                ? 'bg-emerald-100 text-emerald-800'
                                : s.durum === 'PATRON_ONAYI_BEKLIYOR'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {s.durum}
                          </span>
                        </td>
                        <td className="p-2.5 text-right space-x-2">
                          {s.durum === 'PATRON_ONAYI_BEKLIYOR' && data.user.role === 'PATRON' && (
                            <button
                              onClick={() =>
                                postErp(
                                  { action: 'APPROVE_SIPARIS', siparisId: s.id },
                                  'Sipariş Patron tarafından onaylandı.'
                                )
                              }
                              className="bg-amber-600 text-white px-2.5 py-1 rounded text-[11px] font-semibold"
                            >
                              Patron Onayı Ver
                            </button>
                          )}
                          {s.durum === 'ONAYLANDI' && (
                            <button
                              onClick={() =>
                                postErp(
                                  { action: 'FATURALASTIR', siparisId: s.id },
                                  'Sevk edildi, stok düşüldü ve e-Fatura oluşturuldu!'
                                )
                              }
                              className="bg-emerald-600 text-white px-2.5 py-1 rounded text-[11px] font-semibold"
                            >
                              Sevk Et & Faturalaştır
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 5. FATURALAR & GIB UBL-TR XML */}
        {tab === 'faturalar' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="font-bold text-base mb-4">
              Kesilen Faturalar & GİB UBL-TR 1.2 e-Fatura XML Çıktısı
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="p-2.5">Fatura No</th>
                    <th className="p-2.5">Müşteri</th>
                    <th className="p-2.5 text-right">Matrah</th>
                    <th className="p-2.5 text-right">KDV</th>
                    <th className="p-2.5 text-right">Genel Toplam</th>
                    <th className="p-2.5 text-right">GİB e-Fatura</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.faturalar.map((f) => (
                    <tr key={f.id}>
                      <td className="p-2.5 font-mono font-bold">{f.faturaNo}</td>
                      <td className="p-2.5 font-medium">{f.cari.unvan}</td>
                      <td className="p-2.5 text-right">
                        ₺{(f.genelToplam - f.kdvToplam).toLocaleString('tr-TR')}
                      </td>
                      <td className="p-2.5 text-right">₺{f.kdvToplam.toLocaleString('tr-TR')}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-700">
                        ₺{f.genelToplam.toLocaleString('tr-TR')}
                      </td>
                      <td className="p-2.5 text-right">
                        <a
                          href={`/api/erp?resource=ubl&faturaId=${f.id}`}
                          className="inline-flex items-center gap-1 bg-slate-900 text-white px-2.5 py-1 rounded text-[11px] hover:bg-amber-600"
                        >
                          <Download className="w-3.5 h-3.5" /> UBL-TR XML İndir
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. TAHSILAT */}
        {tab === 'tahsilat' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-bold text-sm mb-3">Yeni Tahsilat Makbuzu Kes</h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <select
                  value={thsCariId}
                  onChange={(e) => setThsCariId(e.target.value)}
                  className="md:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                >
                  {data.cariler.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.cariKodu} - {c.unvan} (Bakiye: {c.bakiye} {c.doviz})
                    </option>
                  ))}
                </select>
                <select
                  value={thsTur}
                  onChange={(e) => setThsTur(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
                >
                  <option value="NAKIT">Nakit Kasa</option>
                  <option value="HAVALE">Banka Havale / EFT</option>
                  <option value="KREDI_KARTI">Kredi Kartı POS</option>
                  <option value="CEK">Müşteri Çeki</option>
                </select>
                <input
                  type="number"
                  value={thsTutar}
                  onChange={(e) => setThsTutar(e.target.value)}
                  placeholder="Tutar (TL)"
                  className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
                <button
                  onClick={() =>
                    postErp(
                      {
                        action: 'CREATE_TAHSILAT',
                        cariId: thsCariId,
                        odemeTuru: thsTur,
                        tutar: thsTutar,
                        aciklama: thsAciklama,
                      },
                      'Tahsilat kaydedildi ve cari bakiyeden düşüldü.'
                    )
                  }
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-4 py-2 text-xs"
                >
                  Tahsilatı İşle
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-bold text-sm mb-3">Son Tahsilat Makbuzları</h3>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="p-2.5">Makbuz No</th>
                    <th className="p-2.5">Cari</th>
                    <th className="p-2.5">Ödeme Türü</th>
                    <th className="p-2.5 text-right">Tutar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.tahsilatlar.map((t) => (
                    <tr key={t.id}>
                      <td className="p-2.5 font-mono font-bold">{t.makbuzNo}</td>
                      <td className="p-2.5">{t.cari.unvan}</td>
                      <td className="p-2.5">{t.odemeTuru}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-700">
                        ₺{t.tutar.toLocaleString('tr-TR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 7. SALT-OKUNUR AI ASISTAN */}
        {tab === 'ai' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 max-w-3xl space-y-4">
            <div className="flex items-center gap-2">
              <Bot className="w-6 h-6 text-amber-600" />
              <div>
                <h2 className="font-bold text-base">Salt-Okunur (Read-Only) İş Zekâsı Asistanı</h2>
                <p className="text-xs text-slate-500">
                  Veritabanında değişiklik yetkisi yoktur; yalnızca canlı stok, cari ve ciro analizi yapar.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'En yüksek borçlu 5 müşteri kim?',
                'Kritik stok seviyesindeki ürünler hangileri?',
                'Genel finansal durum ve stok özeti ver',
              ].map((ornek) => (
                <button
                  key={ornek}
                  onClick={() => setAiSoru(ornek)}
                  className="text-xs bg-slate-100 hover:bg-amber-100 px-3 py-1.5 rounded-full text-slate-700"
                >
                  {ornek}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={aiSoru}
                onChange={(e) => setAiSoru(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <button
                onClick={async () => {
                  const res = await postErp({ action: 'AI_ASK', soru: aiSoru }, 'Analiz tamamlandı');
                  if (res?.yanit) setAiYanit(res.yanit);
                }}
                className="bg-slate-900 text-white px-5 py-2 rounded-lg text-xs font-semibold"
              >
                Analiz Et
              </button>
            </div>

            {aiYanit && (
              <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs whitespace-pre-wrap leading-relaxed">
                {aiYanit}
              </pre>
            )}
          </div>
        )}

        {/* 8. DENETIM IZI (AUDIT LOG) */}
        {tab === 'logs' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="font-bold text-base mb-4">Sistem Denetim İzi (Audit Log)</h2>
            <div className="space-y-2 text-xs">
              {data.logs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100"
                >
                  <div>
                    <span className="font-mono font-bold text-amber-700 mr-2">[{l.action}]</span>
                    <span className="font-semibold">{l.entity}</span> ({l.entityId}): {l.details}
                  </div>
                  <div className="text-slate-400 text-right">
                    {l.user ? `${l.user.name}` : 'Sistem'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}