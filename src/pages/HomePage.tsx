import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  Compass,
  MapPin,
  TrendingUp,
  ArrowRight,
  Navigation,
  Star,
  Coffee,
  Camera,
  Utensils,
  Trees,
  Landmark,
  ShoppingBag,
  Gamepad2,
  Users,
  Moon,
  Train,
  Wallet,
  GitCompare,
  MessageSquare,
  LocateFixed,
} from 'lucide-react';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase/config';
import { seedInitialPlacesIfEmpty } from '../firebase/seed';
import { Place, CategoryType } from '../types';
import { PlaceCard } from '../components/common/PlaceCard';
import { SkeletonCard } from '../components/common/SkeletonCard';

const QUICK_CATEGORIES: { name: CategoryType; icon: React.ElementType; desc: string }[] = [
  { name: 'Kuliner', icon: Utensils, desc: 'Street food & legendaris' },
  { name: 'Cafe', icon: Coffee, desc: 'Ngopi estetik & WFC' },
  { name: 'Hidden Gem', icon: Compass, desc: 'Unik & tenang' },
  { name: 'Tempat Foto', icon: Camera, desc: 'Spot foto & arsitektur' },
  { name: 'Taman', icon: Trees, desc: 'RTH, sejuk & asri' },
  { name: 'Museum', icon: Landmark, desc: 'Seni, sejarah & pameran' },
  { name: 'Belanja', icon: ShoppingBag, desc: 'Mall & pasar kreatif' },
  { name: 'Hiburan', icon: Gamepad2, desc: 'Wahana & game seru' },
  { name: 'Keluarga', icon: Users, desc: 'Aktivitas ramah anak' },
  { name: 'Night Spot', icon: Moon, desc: 'Nongkrong malam hari' },
];

const MOODS: { id: string; label: string; icon: React.ElementType; category: CategoryType | null; query: string }[] = [
  { id: 'nongkrong', label: 'Mau Nongkrong', icon: Coffee, category: 'Cafe', query: 'nongkrong' },
  { id: 'makan', label: 'Mau Makan Enak', icon: Utensils, category: 'Kuliner', query: 'makan' },
  { id: 'foto', label: 'Mau Foto-Foto', icon: Camera, category: 'Tempat Foto', query: 'foto' },
  { id: 'santai', label: 'Mau Jalan Santai', icon: Trees, category: 'Taman', query: 'santai' },
  { id: 'hidden', label: 'Mau Cari Hidden Gem', icon: Compass, category: 'Hidden Gem', query: 'hidden gem' },
  { id: 'keluarga', label: 'Mau Ajak Keluarga', icon: Users, category: 'Keluarga', query: 'keluarga' },
  { id: 'viral', label: 'Mau Tempat Viral', icon: TrendingUp, category: null, query: 'viral' },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [trendingPlaces, setTrendingPlaces] = useState<Place[]>([]);
  const [hiddenGems, setHiddenGems] = useState<Place[]>([]);
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMood, setActiveMood] = useState('nongkrong');
  const [filteredMoodPlaces, setFilteredMoodPlaces] = useState<Place[]>([]);

  useEffect(() => {
    const initAndFetch = async () => {
      setLoading(true);
      try {
        await seedInitialPlacesIfEmpty();

        const placesCol = collection(db, 'places');
        const q = query(placesCol, orderBy('popularityScore', 'desc'), limit(15));
        const snap = await getDocs(q);

        const list: Place[] = [];
        snap.forEach((docItem) => {
          list.push({ id: docItem.id, ...(docItem.data() as Omit<Place, 'id'>) });
        });

        setAllPlaces(list);
        setTrendingPlaces(list.slice(0, 6));
        setHiddenGems(list.filter((p) => p.isHiddenGem).slice(0, 4));

        filterPlacesByMood('nongkrong', list);
      } catch (err) {
        console.error('Failed to fetch places:', err);
      } finally {
        setLoading(false);
      }
    };

    initAndFetch();
  }, []);

  const filterPlacesByMood = (moodId: string, placesPool?: Place[]) => {
    setActiveMood(moodId);
    const pool = placesPool && placesPool.length > 0 ? placesPool : allPlaces;
    const moodObj = MOODS.find((m) => m.id === moodId);
    if (!moodObj) return;

    let res: Place[] = [];
    if (moodObj.id === 'viral') {
      res = pool.filter((p) => p.isViral || p.popularityScore >= 95);
    } else if (moodObj.category) {
      res = pool.filter((p) => p.category === moodObj.category);
    } else {
      res = pool.filter((p) =>
        p.tags.some((t) => t.toLowerCase().includes(moodObj.query))
      );
    }

    if (res.length === 0) {
      res = pool.slice(0, 3);
    }
    setFilteredMoodPlaces(res.slice(0, 3));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/explore?q=${encodeURIComponent(searchInput.trim())}`);
    }
  };

  return (
    <div className="space-y-16 lg:space-y-24 pb-16">
      {/* HERO SECTION — CLEAN, MINIMAL, ELEGANT */}
      <section className="relative px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pt-6 sm:pt-10">
        <div className="relative rounded-3xl sm:rounded-[36px] bg-white border border-[#EFE9DF] p-6 sm:p-10 lg:p-14 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Content Area */}
            <div className="lg:col-span-7 space-y-6">
              {/* Refined Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F9DFDF] text-[#3D5238] border border-[#F3C5C5]/50">
                Bingung mau ke mana? Yuk, cari tahu Jakarta.
              </div>

              {/* Main Headline */}
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.12] text-stone-900">
                  Ada Apa di <span className="text-[#3D5238]">Jakarta</span>?
                </h1>
                <p className="text-stone-600 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl font-normal">
                  Temukan tempat viral, hidden gem, kuliner terfavorit, sampai spot santai favoritmu di seluruh penjuru ibu kota.
                </p>
              </div>

              {/* Clean Floating Search Bar */}
              <div className="pt-2 max-w-xl">
                <form
                  onSubmit={handleSearchSubmit}
                  className="bg-[#FEFCF3] rounded-2xl sm:rounded-full p-2 border border-[#EFE9DF] shadow-[0_2px_12px_-2px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row items-center gap-2"
                >
                  <div className="flex items-center gap-3 px-3.5 py-2 w-full flex-1">
                    <Search size={18} className="text-[#3D5238] shrink-0" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Mau cari tempat apa? (contoh: cafe di Jakarta Selatan)"
                      className="w-full bg-transparent text-xs sm:text-sm font-medium text-stone-900 placeholder-stone-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl sm:rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white font-semibold text-xs sm:text-sm transition-colors shadow-2xs shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <span>Cari Tempat</span>
                    <ArrowRight size={14} />
                  </button>
                </form>

                {/* Popular Keywords below Search Bar */}
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-stone-500 px-1">
                  <span className="font-semibold text-stone-400 text-[11px]">Sering dicari:</span>
                  {[
                    'Cafe di Jaksel',
                    'Tempat makan murah',
                    'Tebet Eco Park',
                    'Spot foto estetik',
                    'Pantjoran PIK',
                  ].map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => navigate(`/explore?q=${encodeURIComponent(kw)}`)}
                      className="bg-white hover:bg-[#F9DFDF] text-stone-700 text-[11px] font-medium px-2.5 py-1 rounded-full border border-stone-200/70 transition-colors shadow-2xs"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to="/explore"
                  className="px-6 py-3 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white text-xs sm:text-sm font-semibold shadow-xs hover:shadow-sm transition-all duration-200 flex items-center gap-2 group"
                >
                  <Compass size={16} />
                  Jelajahi Jakarta
                </Link>
                <Link
                  to="/ai"
                  className="px-6 py-3 rounded-full bg-white hover:bg-[#F9DFDF]/40 text-stone-800 text-xs sm:text-sm font-semibold shadow-2xs border border-stone-200 transition-all duration-200 flex items-center gap-2"
                >
                  <Sparkles size={16} className="text-[#3D5238]" />
                  Tanya LOKA AI
                </Link>
              </div>
            </div>

            {/* Right Visual Composition: Curated Jakarta Photo Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                {/* Main Hero Card */}
                <div className="rounded-[28px] overflow-hidden bg-white border border-[#EFE9DF] shadow-[0_8px_24px_-4px_rgba(0,0,0,0.05)] p-2.5">
                  <div className="relative h-72 sm:h-80 rounded-[20px] overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=900&q=80"
                      alt="Tebet Eco Park Jakarta"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-transparent to-transparent" />
                    
                    <div className="absolute bottom-4 left-4 right-4 text-white">
                      <span className="bg-white/95 backdrop-blur-md text-[#3D5238] text-[10px] font-semibold px-2.5 py-0.5 rounded-full shadow-2xs">
                        Destinasi Pilihan
                      </span>
                      <h3 className="text-base sm:text-lg font-bold mt-1.5 text-white">
                        Tebet Eco Park, Jakarta Selatan
                      </h3>
                      <p className="text-xs text-stone-200 flex items-center gap-1 mt-0.5">
                        <MapPin size={12} className="text-[#F9DFDF]" />
                        Ruang Terbuka Hijau & Infinity Link Bridge
                      </p>
                    </div>
                  </div>
                </div>

                {/* Floating Top Badge */}
                <div className="absolute -top-3 -right-2 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2 shadow-sm border border-[#EFE9DF] flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#EBF1EA] flex items-center justify-center text-[#3D5238]">
                    <Star size={13} className="fill-[#3D5238]" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-stone-900 block leading-tight">4.9 / 5.0</span>
                    <span className="text-[9px] text-stone-400">Rating Pengunjung</span>
                  </div>
                </div>

                {/* Floating Bottom Badge */}
                <div className="absolute -bottom-3 -left-2 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2 shadow-sm border border-[#EFE9DF] flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-[#F9DFDF] flex items-center justify-center text-[#3D5238]">
                    <MapPin size={13} />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-stone-900 block leading-tight">20+ Spot Terverifikasi</span>
                    <span className="text-[9px] text-stone-400">Seluruh Wilayah Jakarta</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK CATEGORIES HORIZONTAL PILLS */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
              Kategori Pilihan
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
              Pilih suasana yang kamu inginkan untuk melihat rekomendasi langsung
            </p>
          </div>
          <Link
            to="/explore"
            className="text-xs font-semibold text-[#3D5238] hover:text-[#32432E] flex items-center gap-1"
          >
            Lihat Semua
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-3 pt-1 no-scrollbar scroll-smooth">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              onClick={() => navigate(`/explore?category=${encodeURIComponent(cat.name)}`)}
              className="flex-shrink-0 group bg-white hover:bg-[#F9DFDF]/30 border border-[#EFE9DF] rounded-2xl px-4 py-3 shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center gap-3 text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FEFCF3] border border-stone-100 flex items-center justify-center text-[#3D5238] group-hover:scale-105 transition-transform">
                <cat.icon size={17} />
              </div>
              <div>
                <span className="block text-sm font-semibold text-stone-900">
                  {cat.name}
                </span>
                <span className="text-[11px] text-stone-400 block">
                  {cat.desc}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* YANG LAGI RAMAI DI JAKARTA (TRENDING SECTION) */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F9DFDF] text-[#3D5238] text-xs font-bold mb-2 border border-[#F3C5C5]/50">
              <TrendingUp size={14} className="text-[#3D5238]" />
              Paling Sering Dikunjungi
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              Yang Lagi Ramai di Jakarta
            </h2>
            <p className="text-sm text-stone-500 mt-1 max-w-xl">
              Destinasi hits dengan rating tertinggi, paling banyak dibicarakan, dan ramai dikunjungi warga serta wisatawan.
            </p>
          </div>
          <Link
            to="/explore?sort=popularity"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs font-bold text-stone-800 hover:bg-[#F9DFDF]/30 transition-colors w-fit shadow-2xs"
          >
            Lihat Lebih Banyak
            <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {trendingPlaces.map((place, idx) => (
              <PlaceCard key={place.id} place={place} featured={idx === 0} />
            ))}
          </div>
        )}
      </section>

      {/* MOOD SECTION: "MAU NGAPAIN HARI INI?" */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="bg-white rounded-3xl sm:rounded-[36px] p-6 sm:p-10 lg:p-12 border border-[#EFE9DF] shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04)]">
          <div className="max-w-2xl mb-8">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#3D5238] block mb-1">
              Sesuai Suasana Hatimu
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">
              Mau Ngapain Hari Ini?
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              Pilih preferensi suasana untuk menyaring rekomendasi destinasi yang paling cocok.
            </p>
          </div>

          {/* Mood Buttons Selector without emojis */}
          <div className="flex flex-wrap gap-2 sm:gap-2.5 mb-8">
            {MOODS.map((mood) => {
              const active = activeMood === mood.id;
              const MoodIcon = mood.icon;
              return (
                <button
                  key={mood.id}
                  onClick={() => filterPlacesByMood(mood.id)}
                  className={`px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-2 ${
                    active
                      ? 'bg-[#3D5238] text-white shadow-xs'
                      : 'bg-[#FEFCF3] hover:bg-[#F9DFDF]/40 text-stone-700 border border-stone-200/80'
                  }`}
                >
                  <MoodIcon size={14} className={active ? 'text-white' : 'text-[#3D5238]'} />
                  <span>{mood.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filtered Mood Places Result */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMoodPlaces.map((place) => (
              <PlaceCard key={place.id} place={place} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              to={`/explore?q=${encodeURIComponent(
                MOODS.find((m) => m.id === activeMood)?.query || ''
              )}`}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#3D5238] hover:text-[#32432E] py-2 px-4 rounded-full hover:bg-[#EBF1EA] transition-colors"
            >
              <span>Eksplor lebih banyak untuk "{MOODS.find((m) => m.id === activeMood)?.label}"</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* HIDDEN GEM SECTION */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF1EA] text-[#3D5238] text-xs font-semibold mb-2 border border-[#3D5238]/20">
              <Compass size={13} />
              Tempat Tenang & Unik
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              Hidden Gem di Sudut Jakarta
            </h2>
            <p className="text-sm text-stone-500 mt-1 max-w-xl">
              Perpustakaan estetik, ruang seni independen, dan kedai intim yang adem di tengah kesibukan kota.
            </p>
          </div>
          <Link
            to="/explore?category=Hidden+Gem"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-stone-200 bg-white text-xs font-semibold text-stone-800 hover:bg-[#F9DFDF]/30 transition-colors w-fit shadow-2xs"
          >
            Lihat Semua Hidden Gem
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {hiddenGems.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      </section>

      {/* JAKARTA TRAVEL COMPANION TOOLS SUITE */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-2">
            <Compass size={13} />
            Panduan & Alat Perjalanan Terpadu
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Eksplorasi Jakarta Lebih Mudah & Praktis
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 mt-2">
            Dari rute transportasi publik anti-macet, pencarian radius GPS sekitarmu, kalkulator budget harian, hingga
            rekomendasi terpercaya warga lokal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card 1: Transportasi Publik */}
          <Link
            to="/transport"
            className="group bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                <Train size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-[#3D5238] transition-colors">
                Panduan Transportasi Publik
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                Peta stasiun MRT Ratangga, rute 14 koridor TransJakarta, KRL Commuter Line, dan LRT tanpa masinis
                beserta simulasi tarif tiket dan waktu tempuh.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D5238] pt-2 border-t border-stone-100">
              <span>Cek Rute & Stasiun</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 2: Ada Apa di Sekitarku */}
          <Link
            to="/nearby"
            className="group bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                <LocateFixed size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-[#3D5238] transition-colors">
                Ada Apa di Sekitarku?
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                Gunakan GPS langsung untuk menghitung jarak presisi ke cafe terdekat, museum, taman sejuk, dan spot foto
                dalam radius 2 km hingga 10 km.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D5238] pt-2 border-t border-stone-100">
              <span>Deteksi Tempat Terdekat</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 3: Kalkulator Budget */}
          <Link
            to="/budget"
            className="group bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                <Wallet size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-[#3D5238] transition-colors">
                Kalkulator Budget Wisata
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                Atur total uang sakumu (mulai Rp 50.000/hari). LOKA otomatis membagi alokasi tiket masuk, kuliner, dan
                transportasi umum yang cocok.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D5238] pt-2 border-t border-stone-100">
              <span>Hitung Anggaran Trip</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 4: Panduan 5 Wilayah */}
          <Link
            to="/areas"
            className="group bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#F9DFDF] text-[#3D5238] flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                <Landmark size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-[#3D5238] transition-colors">
                Panduan 5 Wilayah Jakarta
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                Pahami karakter setiap sudut ibu kota: Jakarta Pusat yang bersejarah, Selatan yang sarat cafe kreatif, Barat
                dengan Pecinan kuno, hingga pesisir Utara.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D5238] pt-2 border-t border-stone-100">
              <span>Jelajahi Profil Wilayah</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 5: Bandingkan Tempat */}
          <Link
            to="/compare"
            className="group bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                <GitCompare size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-[#3D5238] transition-colors">
                Bandingkan Destinasi
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                Bandingkan 2 hingga 3 tempat secara berdampingan: harga tiket masuk, rating, stasiun terdekat, dan kelengkapan
                fasilitas WiFi/Musholla.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D5238] pt-2 border-t border-stone-100">
              <span>Mulai Komparasi</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 6: Komunitas & Tips Warga */}
          <Link
            to="/community"
            className="group bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                <MessageSquare size={24} />
              </div>
              <h3 className="text-lg font-bold text-stone-900 mb-2 group-hover:text-[#3D5238] transition-colors">
                Tips & Cerita Komunitas
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4">
                Baca dan bagikan trik perjalanan langsung dari warga lokal: cara transit cepat di Manggarai, spot sunset
                gratis di Halte HI, dan kuliner tersembunyi.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#3D5238] pt-2 border-t border-stone-100">
              <span>Buka Forum Komunitas</span>
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </section>

      {/* INTERACTIVE MAP TEASER BANNER — MINIMAL & CLEAN */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="relative rounded-3xl sm:rounded-[36px] overflow-hidden bg-white p-8 sm:p-12 border border-[#EFE9DF] shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04)] flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF1EA] text-[#3D5238] text-xs font-semibold border border-[#3D5238]/20">
              <MapPin size={13} />
              Peta Interaktif
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight text-stone-900">
              Lihat Sebaran Tempat di Seluruh Wilayah Jakarta
            </h2>
            <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
              Jelajahi Jakarta Selatan, Pusat, Barat, Utara, hingga Timur langsung dari peta interaktif. Cek rute, klik marker, dan temukan spot seru terdekat dari lokasimu.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/map"
                className="px-6 py-3 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white font-semibold text-xs sm:text-sm shadow-xs transition-colors flex items-center gap-2"
              >
                <Navigation size={15} />
                Buka Peta Jakarta
              </Link>
              <Link
                to="/itinerary"
                className="px-6 py-3 rounded-full bg-white text-stone-800 border border-stone-200 font-semibold text-xs sm:text-sm shadow-2xs hover:bg-[#F9DFDF]/40 transition-colors"
              >
                Rencanakan Itinerary
              </Link>
            </div>
          </div>

          <div className="w-full md:w-80 h-56 rounded-2xl overflow-hidden border border-[#EFE9DF] shadow-sm relative z-10 shrink-0">
            <img
              src="https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80"
              alt="Map Preview"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-stone-900/20 flex items-center justify-center p-4 text-center">
              <div className="bg-white/95 text-stone-900 rounded-2xl p-3 shadow-md border border-stone-100">
                <p className="text-xs font-bold">20+ Titik Destinasi Terverifikasi</p>
                <p className="text-[10px] text-stone-500 mt-0.5">Semua wilayah Jakarta</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LOKA AI PROMO CARD */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl sm:rounded-[36px] bg-white p-8 sm:p-12 border border-[#EFE9DF] shadow-[0_4px_24px_-4px_rgba(0,0,0,0.04)] flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F9DFDF] text-[#3D5238] text-xs font-semibold border border-[#F3C5C5]/50">
              <Sparkles size={13} />
              Asisten Wisata
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">
              Butuh Rekomendasi? Tanya LOKA AI
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Tanyakan preferensi destinasi secara langsung. Dari cafe tenang di Jakarta Selatan, spot santai saat hujan, hingga ide itinerary singkat sebelum penerbangan pulang.
            </p>
            <div className="pt-2">
              <Link
                to="/ai"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white font-semibold text-xs sm:text-sm shadow-xs transition-colors"
              >
                <Sparkles size={15} />
                Mulai Tanya LOKA AI
              </Link>
            </div>
          </div>

          <div className="bg-[#FEFCF3] rounded-2xl p-4 sm:p-5 border border-[#EFE9DF] shadow-2xs w-full max-w-md space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-stone-200/60">
              <div className="w-7 h-7 rounded-full bg-[#F9DFDF] flex items-center justify-center text-xs font-bold text-[#3D5238]">
                L
              </div>
              <span className="text-xs font-semibold text-stone-800">Contoh Pertanyaan yang Bisa Kamu Tanyakan:</span>
            </div>
            {[
              'Ada cafe di Jakarta Selatan yang tenang untuk bekerja?',
              'Rekomendasi tempat wisata seru untuk keluarga dan anak?',
              'Rencana rute jalan-jalan 4 jam di Jakarta Pusat?',
            ].map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => navigate(`/ai?ask=${encodeURIComponent(q)}`)}
                className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-[#F9DFDF]/40 text-xs font-medium text-stone-700 transition-colors flex items-center justify-between group border border-stone-200/60"
              >
                <span className="line-clamp-1">{q}</span>
                <ArrowRight size={13} className="text-stone-400 group-hover:text-stone-800 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
