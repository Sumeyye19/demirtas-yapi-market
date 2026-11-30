'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Package,
  FileText,
  ShieldCheck,
  Bot,
  CheckCircle2,
  ArrowRight,
  PhoneCall,
} from 'lucide-react';

export default function TanitimPage() {
  const [gonderildi, setGonderildi] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* ÜST MENÜ */}
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="bg-amber-500 text-slate-950 p-2 rounded-lg">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="font-bold tracking-wide">DEMİRTAŞ YAPI MARKET</span>
        </div>
        <Link
          href="/"
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold px-4 py-2 rounded-lg text-xs transition"
        >
          ERP Paneline Giriş Yap →
        </Link>
      </header>

      {/* HERO ALANI */}
      <section className="max-w-6xl mx-auto px-6 py-16 text-center space-y-6">
        <span className="inline-block bg-amber-500/15 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-semibold">
          Toptan İnşaat Malzemeleri • B2B & Kurumsal ERP Platformu
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold leading-tight max-w-3xl mx-auto">
          Şantiye, Depo ve Ön Muhasebe Süreçlerinizi Tek Ekrandan Yönetin
        </h1>
        <p className="text-slate-400 max-w-2xl mx-auto text-sm md:text-base">
          Merkez ve OSB depolarınızda anlık stok takibi, torba/kg birim dönüşümlü sipariş,
          risk limiti kontrolü ve GİB UBL-TR 1.2 uyumlu tek tıkla e-Fatura altyapısı.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 py-3 rounded-xl text-sm transition"
          >
            Canlı Sistemi Deneyin <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#teklif"
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold px-6 py-3 rounded-xl text-sm transition"
          >
            Kurumsal Bayilik Başvurusu
          </a>
        </div>
      </section>

      {/* 4 TEMEL ÖZELLİK */}
      <section className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            icon: Package,
            title: 'Çoklu Depo & Birim Dönüşümü',
            desc: 'Merkez ve OSB depoları arası anlık transfer, torba-kg otomatik çevrimi ve kritik stok uyarıları.',
          },
          {
            icon: FileText,
            title: 'Sipariş → İrsaliye → e-Fatura',
            desc: 'Karma KDV (%1, %10, %20), satır/genel iskonto ve GİB UBL-TR 1.2 XML e-Fatura çıktısı.',
          },
          {
            icon: ShieldCheck,
            title: '4 Rol & Risk Limiti Kalkanı',
            desc: 'Patron, Muhasebe, Depo ve Saha Satış rolleri; risk limiti aşan siparişlerde otomatik Patron onayı.',
          },
          {
            icon: Bot,
            title: 'Salt-Okunur AI İş Asistanı',
            desc: 'Veritabanına müdahale etmeden anlık alacak, stok maliyeti ve ciro analizi sunan akıllı danışman.',
          },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
              <div className="bg-amber-500/15 text-amber-400 w-10 h-10 rounded-lg flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* BAYİLİK / DEMO TALEP FORMU */}
      <section id="teklif" className="max-w-2xl mx-auto px-6 py-14">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
            <PhoneCall className="w-4 h-4" /> B2B Kurumsal Hesap & Demo Talebi
          </div>
          <h2 className="text-xl font-bold">Müteahhit & Nalbur Bayi Başvurusu</h2>
          <p className="text-xs text-slate-400">
            Şantiye tedarikleriniz için özel iskonto ve açık hesap tanımlaması için bilgilerinizi bırakın.
          </p>

          {gonderildi ? (
            <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-4 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              Başvurunuz alındı! Kurumsal satış ekibimiz en kısa sürede dönüş yapacaktır.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setGonderildi(true);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Adınız Soyadınız"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Firma / Şantiye Ünvanı"
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <input
                required
                placeholder="Telefon Numaranız (05XX...)"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-lg text-xs transition"
              >
                Kurumsal Hesap Başvurusu Gönder
              </button>
            </form>
          )}
        </div>
      </section>

      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        © 2026 Demirtaş Yapı Market Tic. Ltd. Şti. — Tüm Hakları Saklıdır.
      </footer>
    </div>
  );
}