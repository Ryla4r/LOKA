'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Train,
  Bus,
  Compass,
  CreditCard,
  Clock,
  ArrowRight,
  Info,
  CheckCircle2,
  Navigation,
  MapPin,
  ExternalLink,
  Search,
  Zap,
} from 'lucide-react';
import {
  JAKARTA_TRANSIT_STATIONS,
  TRANSIT_SYSTEMS_INFO,
  POPULAR_TRANSIT_ROUTES,
  calculateHaversineDistance,
} from '../data/transitData';

export const TransportPage: React.FC = () => {
  const [selectedSystem, setSelectedSystem] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStationFilter, setSelectedStationFilter] = useState<string>('all');
  const [routeFromId, setRouteFromId] = useState<string>('mrt-bundaran-hi');
  const [routeToId, setRouteToId] = useState<string>('mrt-blok-m');
  const [calculatedRouteResult, setCalculatedRouteResult] = useState<{
    distanceKm: number;
    estimatedMinutes: number;
    estimatedFare: string;
    transfers: string[];
  } | null>(null);

  // Filter stations based on search & filter
  const filteredStations = JAKARTA_TRANSIT_STATIONS.filter((station) => {
    const matchesSearch =
      station.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      station.district.toLowerCase().includes(searchQuery.toLowerCase()) ||
      station.line.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSystem =
      selectedStationFilter === 'all' || station.type.toLowerCase() === selectedStationFilter.toLowerCase();
    return matchesSearch && matchesSystem;
  });

  const handleCalculateRoute = (e: React.FormEvent) => {
    e.preventDefault();
    const fromStation = JAKARTA_TRANSIT_STATIONS.find((s) => s.id === routeFromId);
    const toStation = JAKARTA_TRANSIT_STATIONS.find((s) => s.id === routeToId);

    if (!fromStation || !toStation) return;

    if (fromStation.id === toStation.id) {
      setCalculatedRouteResult({
        distanceKm: 0,
        estimatedMinutes: 0,
        estimatedFare: 'Rp 0',
        transfers: ['Asal dan tujuan stasiun sama.'],
      });
      return;
    }

    const dist = calculateHaversineDistance(fromStation.lat, fromStation.lng, toStation.lat, toStation.lng);
    const sameSystem = fromStation.type === toStation.type;

    let time = 0;
    let fare = '';
    const transfers: string[] = [];

    if (sameSystem && fromStation.type === 'MRT') {
      time = Math.max(4, Math.round(dist * 2.2));
      fare = dist > 8 ? 'Rp 10.000 - Rp 14.000' : 'Rp 4.000 - Rp 8.000';
      transfers.push('Naik MRT Ratangga langsung tanpa perlu transit.');
    } else if (sameSystem && fromStation.type === 'TransJakarta') {
      time = Math.max(15, Math.round(dist * 3.5));
      fare = 'Rp 3.500 (Flat)';
      transfers.push('Naik bus TransJakarta jalur busway steril.');
    } else {
      time = Math.max(20, Math.round(dist * 3.2) + 10);
      fare = 'Rp 7.000 - Rp 14.000';
      transfers.push(`Mulai dari ${fromStation.name} (${fromStation.type}).`);
      if (fromStation.isInterchange) {
        transfers.push(`Bisa gunakan titik integrasi di ${fromStation.name}.`);
      } else {
        transfers.push(`Transit di hub terdekat (seperti Dukuh Atas / CSW).`);
      }
      transfers.push(`Tiba di stasiun tujuan ${toStation.name} (${toStation.type}).`);
    }

    setCalculatedRouteResult({
      distanceKm: dist,
      estimatedMinutes: time,
      estimatedFare: fare,
      transfers,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-3">
          <Train size={14} />
          <span>Panduan Mobilitas Ramah Lingkungan</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
          Panduan Transportasi Publik Jakarta
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          Jelajahi Jakarta tanpa khawatir macet. Temukan informasi lengkap MRT, TransJakarta, KRL, LRT, dan Mikrotrans
          beserta tarif resmi, rute strategis, dan titik integrasi.
        </p>
      </div>

      {/* Transit Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/70 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
            <Train size={22} />
          </div>
          <div>
            <div className="text-xs text-stone-500 font-medium">MRT Jakarta</div>
            <div className="text-lg font-bold text-stone-900">13 Stasiun</div>
            <div className="text-[11px] text-stone-400">Lebak Bulus - HI</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/70 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <Bus size={22} />
          </div>
          <div>
            <div className="text-xs text-stone-500 font-medium">TransJakarta</div>
            <div className="text-lg font-bold text-stone-900">14 Koridor</div>
            <div className="text-[11px] text-stone-400">Rp 3.500 Flat se-JKT</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/70 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-700 flex items-center justify-center font-bold">
            <Train size={22} />
          </div>
          <div>
            <div className="text-xs text-stone-500 font-medium">KRL Commuter</div>
            <div className="text-lg font-bold text-stone-900">1 Juta+ / Hari</div>
            <div className="text-[11px] text-stone-400">Jabodetabek Terpadu</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200/70 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <Zap size={22} />
          </div>
          <div>
            <div className="text-xs text-stone-500 font-medium">JakLingko</div>
            <div className="text-lg font-bold text-stone-900">Tarif Rp 0</div>
            <div className="text-[11px] text-stone-400">Mikrotrans Ber-AC</div>
          </div>
        </div>
      </div>

      {/* Interactive Transit Route & Estimator Tool */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/70 shadow-xs mb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-5 border-b border-stone-100">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D5238] mb-1">
              <Navigation size={14} />
              <span>Simulasi Perjalanan Antar-Stasiun</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Kalkulator Waktu & Tarif Transit Jakarta
            </h2>
          </div>
          <div className="text-xs text-stone-500">
            Dihitung berdasarkan jaringan stasiun riil MRT, TransJakarta & KRL.
          </div>
        </div>

        <form onSubmit={handleCalculateRoute} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Stasiun / Halte Keberangkatan (Asal)
            </label>
            <select
              value={routeFromId}
              onChange={(e) => setRouteFromId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
            >
              {JAKARTA_TRANSIT_STATIONS.map((station) => (
                <option key={station.id} value={station.id}>
                  [{station.type}] {station.name} ({station.district})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Stasiun / Halte Tujuan
            </label>
            <select
              value={routeToId}
              onChange={(e) => setRouteToId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-stone-50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
            >
              {JAKARTA_TRANSIT_STATIONS.map((station) => (
                <option key={station.id} value={station.id}>
                  [{station.type}] {station.name} ({station.district})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#3D5238] hover:bg-[#2F402B] text-white font-medium text-sm rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5"
            >
              <Search size={15} />
              <span>Hitung Rute</span>
            </button>
          </div>
        </form>

        {calculatedRouteResult && (
          <div className="mt-6 pt-6 border-t border-stone-100 bg-[#FEFCF3] rounded-2xl p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div className="bg-white p-3.5 rounded-xl border border-stone-200/60">
                <div className="text-xs text-stone-500 font-medium">Jarak Garis Lurus</div>
                <div className="text-lg font-bold text-stone-900">
                  {calculatedRouteResult.distanceKm} km
                </div>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-stone-200/60">
                <div className="text-xs text-stone-500 font-medium">Estimasi Waktu Tempuh</div>
                <div className="text-lg font-bold text-[#3D5238]">
                  ~{calculatedRouteResult.estimatedMinutes} menit
                </div>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-stone-200/60">
                <div className="text-xs text-stone-500 font-medium">Estimasi Tarif Tiket</div>
                <div className="text-lg font-bold text-stone-900">
                  {calculatedRouteResult.estimatedFare}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-700">Panduan Langkah Transit:</div>
              <ul className="space-y-1.5">
                {calculatedRouteResult.transfers.map((step, idx) => (
                  <li key={idx} className="text-xs sm:text-sm text-stone-600 flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#F9DFDF] text-[#3D5238] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Transit Systems Detailed Tabs */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">Moda Transportasi Utama</h2>
            <p className="text-xs sm:text-sm text-stone-500">Pilih moda untuk membaca rute, jadwal, dan panduan tiket.</p>
          </div>
        </div>

        {/* System Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {TRANSIT_SYSTEMS_INFO.map((sys) => (
            <div
              key={sys.id}
              className="bg-white rounded-3xl p-6 border border-stone-200/70 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#F9DFDF]/50 text-[#3D5238] flex items-center justify-center font-bold">
                      {sys.type === 'TransJakarta' ? <Bus size={20} /> : <Train size={20} />}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-stone-900">{sys.name}</h3>
                      <p className="text-xs text-stone-500">{sys.tagline}</p>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 bg-stone-100 rounded-full font-semibold text-stone-700">
                    {sys.type}
                  </span>
                </div>

                <div className="space-y-3.5 my-4 text-xs sm:text-sm">
                  <div className="flex items-start gap-2 text-stone-600">
                    <Clock size={16} className="text-stone-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-stone-800">Jam Operasional:</strong> {sys.hours}
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-stone-600">
                    <CreditCard size={16} className="text-stone-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-stone-800">Tarif Tiket:</strong> {sys.fare}
                    </div>
                  </div>

                  <div className="bg-stone-50 rounded-xl p-3 border border-stone-100">
                    <div className="font-semibold text-stone-700 text-xs mb-1.5">Metode Pembayaran:</div>
                    <ul className="list-disc list-inside text-stone-600 text-xs space-y-1">
                      {sys.paymentMethods.map((pm, idx) => (
                        <li key={idx}>{pm}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-semibold text-stone-700 text-xs mb-1.5 flex items-center gap-1.5">
                      <Info size={14} className="text-[#3D5238]" />
                      <span>Tips Khusus Pengguna:</span>
                    </div>
                    <ul className="space-y-1.5 text-stone-600 text-xs">
                      {sys.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 size={13} className="text-[#3D5238] shrink-0 mt-0.5" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rute Populer Wisatawan */}
      <div className="mb-12">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900">Rute Populer Favorit Pengunjung</h2>
          <p className="text-xs sm:text-sm text-stone-500">Rute paling sering digunakan wisatawan dan warga Jakarta.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {POPULAR_TRANSIT_ROUTES.map((route, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-5 border border-stone-200/70 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold px-2.5 py-1 bg-[#F9DFDF]/50 text-[#3D5238] rounded-full">
                  {route.bestMode}
                </span>
                <span className="text-xs text-stone-500">~{route.durationMinutes} menit • {route.estimatedFare}</span>
              </div>
              <h3 className="text-base font-bold text-stone-900 mb-2">{route.title}</h3>
              <div className="text-xs text-stone-600 mb-3 flex items-center gap-1.5 font-medium">
                <span>{route.from}</span>
                <ArrowRight size={13} className="text-stone-400" />
                <span>{route.to}</span>
              </div>
              <div className="bg-stone-50 rounded-xl p-3 border border-stone-100">
                <ol className="space-y-1.5 text-xs text-stone-600 list-decimal list-inside">
                  {route.steps.map((st, sidx) => (
                    <li key={sidx} className="leading-relaxed">{st}</li>
                  ))}
                </ol>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Directory of Transit Stations */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/70 shadow-xs mb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">Daftar Stasiun & Halte Transit</h2>
            <p className="text-xs sm:text-sm text-stone-500">Cari stasiun terdekat ke lokasi tujuan wisatamu.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Cari stasiun atau wilayah..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-full border border-stone-300 bg-stone-50 focus:outline-none focus:ring-1 focus:ring-[#3D5238]"
              />
              <Search size={14} className="absolute left-2.5 top-2 text-stone-400" />
            </div>

            <select
              value={selectedStationFilter}
              onChange={(e) => setSelectedStationFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-full border border-stone-300 bg-stone-50 focus:outline-none"
            >
              <option value="all">Semua Moda</option>
              <option value="mrt">MRT</option>
              <option value="transjakarta">TransJakarta</option>
              <option value="krl">KRL</option>
              <option value="lrt">LRT</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredStations.map((station) => (
            <div
              key={station.id}
              className="p-3.5 rounded-xl border border-stone-200/70 hover:border-[#3D5238]/40 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      station.type === 'MRT'
                        ? 'bg-blue-50 text-blue-700'
                        : station.type === 'TransJakarta'
                        ? 'bg-amber-50 text-amber-800'
                        : station.type === 'KRL'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {station.type}
                  </span>
                  <span className="text-[11px] text-stone-400">{station.district}</span>
                </div>
                <h4 className="font-bold text-stone-900 text-sm mb-1">{station.name}</h4>
                <div className="text-[11px] text-stone-500 mb-2">{station.line}</div>

                {station.tips && (
                  <p className="text-[11px] text-stone-600 bg-stone-50 p-2 rounded-lg leading-relaxed">
                    {station.tips}
                  </p>
                )}
              </div>

              {station.transfersTo && station.transfersTo.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-stone-100 text-[10px] text-stone-500">
                  <span className="font-medium text-stone-700">Integrasi: </span>
                  {station.transfersTo.join(', ')}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Call to Explore Map or Itinerary */}
      <div className="bg-[#F9DFDF]/40 rounded-3xl p-6 sm:p-8 text-center max-w-3xl mx-auto border border-[#EFE9DF]">
        <h3 className="text-xl font-bold text-stone-900 mb-2">Ingin Melihat Peta Interaktif Langsung?</h3>
        <p className="text-stone-600 text-xs sm:text-sm mb-5 leading-relaxed">
          Semua destinasi wisata di LOKA dilengkapi dengan informasi stasiun transit terdekat dan rute jalan kaki.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/map"
            className="px-5 py-2.5 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs sm:text-sm font-semibold rounded-full transition-colors shadow-xs"
          >
            Buka Peta Wisata Jakarta
          </Link>
          <Link
            href="/itinerary"
            className="px-5 py-2.5 bg-white hover:bg-stone-50 text-stone-800 text-xs sm:text-sm font-semibold rounded-full border border-stone-200 transition-colors shadow-xs"
          >
            Susun Rencana Perjalanan
          </Link>
        </div>
      </div>
    </div>
  );
};
