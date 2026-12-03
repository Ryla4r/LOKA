import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { seedInitialPlacesIfEmpty } from '../firebase/seed';
import { Place, CategoryType } from '../types';
import { JakartaMap } from '../components/map/JakartaMap';
import { MapPin, Star, Eye, ExternalLink, ChevronUp, ChevronDown, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const MAP_CATEGORIES: ('Semua' | CategoryType)[] = [
  'Semua',
  'Kuliner',
  'Cafe',
  'Hidden Gem',
  'Tempat Foto',
  'Taman',
  'Museum',
  'Belanja',
  'Hiburan',
  'Keluarga',
];

export const MapPage: React.FC = () => {
  const [places, setPlaces] = useState<Place[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | CategoryType>('Semua');
  const [searchFilter, setSearchFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    const fetchPlaces = async () => {
      setLoading(true);
      try {
        await seedInitialPlacesIfEmpty();
        const snap = await getDocs(collection(db, 'places'));
        const list: Place[] = [];
        snap.forEach((docItem) => {
          list.push({ id: docItem.id, ...(docItem.data() as Omit<Place, 'id'>) });
        });
        setPlaces(list);
        if (list.length > 0) {
          setSelectedPlaceId(list[0].id);
        }
      } catch (err) {
        console.error('Error fetching places for map:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlaces();
  }, []);

  const filteredPlaces = places.filter((p) => {
    const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
    const matchSearch =
      !searchFilter.trim() ||
      p.name.toLowerCase().includes(searchFilter.toLowerCase().trim()) ||
      p.district.toLowerCase().includes(searchFilter.toLowerCase().trim());
    return matchCat && matchSearch;
  });

  const activePlace = places.find((p) => p.id === selectedPlaceId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header & Category Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#3D5238] flex items-center gap-1.5">
              <MapPin size={14} />
              Peta Interaktif OpenStreetMap
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-0.5">
              Jelajahi Jakarta di Peta
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Klik marker pada peta untuk melihat profil singkat, petunjuk rute, dan detail tempat.
            </p>
          </div>

          {/* Quick Name Search on Map */}
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Cari nama tempat di peta..."
              className="w-full bg-white border border-[#EEE6E1] rounded-2xl py-2 pl-9 pr-8 text-xs font-medium text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30 shadow-2xs"
            />
            <Search size={14} className="absolute left-3 top-2.5 text-stone-400" />
            {searchFilter && (
              <button
                onClick={() => setSearchFilter('')}
                className="absolute right-2.5 top-2 text-stone-400 hover:text-stone-700"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Filter Badges Row */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {MAP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-[#3D5238] text-white shadow-xs'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-[#F9DFDF]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Map View: Responsive Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
        {/* Desktop Sidebar: Places List */}
        <aside className="hidden lg:block lg:col-span-4 h-[650px] overflow-y-auto space-y-3 pr-2 custom-scroll">
          <p className="text-xs font-bold text-stone-400 uppercase tracking-wider">
            {filteredPlaces.length} Tempat Ditampilkan
          </p>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-white rounded-2xl animate-pulse border border-stone-100" />
              ))}
            </div>
          ) : filteredPlaces.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-stone-200 text-xs text-stone-500">
              Tidak ada tempat yang cocok dengan kata kunci di peta.
            </div>
          ) : (
            filteredPlaces.map((place) => {
              const isSelected = place.id === selectedPlaceId;
              return (
                <div
                  key={place.id}
                  onClick={() => setSelectedPlaceId(place.id)}
                  className={`cursor-pointer bg-white rounded-2xl p-3.5 border transition-all duration-200 flex gap-3.5 items-center ${
                    isSelected
                      ? 'border-[#3D5238] ring-2 ring-[#3D5238]/20 shadow-md bg-[#FEFCF3]'
                      : 'border-[#EEE6E1] hover:border-stone-300 shadow-xs'
                  }`}
                >
                  <img
                    src={place.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=200&q=80'}
                    alt={place.name}
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                        {place.category}
                      </span>
                      <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500">
                        <Star size={11} className="fill-amber-500" />
                        <span>{place.rating.toFixed(1)}</span>
                      </div>
                    </div>
                    <h4 className="text-sm font-bold text-stone-900 truncate">
                      {place.name}
                    </h4>
                    <p className="text-xs text-stone-500 truncate mt-0.5 flex items-center gap-1">
                      <MapPin size={11} className="text-[#3D5238]" />
                      {place.district}
                    </p>
                    <p className="text-[11px] text-stone-400 mt-1">
                      {place.priceRange}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </aside>

        {/* Map Container */}
        <div className="lg:col-span-8 h-[520px] sm:h-[600px] lg:h-[650px] relative">
          <JakartaMap
            places={filteredPlaces}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={(p) => {
              setSelectedPlaceId(p.id);
              setMobileDrawerOpen(true);
            }}
          />

          {/* Floating Selected Place Card on Desktop bottom */}
          {activePlace && (
            <div className="hidden sm:flex absolute bottom-5 left-5 right-5 z-[500] bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-stone-200/90 items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={activePlace.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=200&q=80'}
                  alt={activePlace.name}
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-[#EBF1EA] text-[#3D5238]">
                      {activePlace.category}
                    </span>
                    <span className="text-xs font-bold text-amber-500 flex items-center gap-0.5">
                      <Star size={11} className="fill-amber-500" />
                      {activePlace.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-stone-900 truncate">
                    {activePlace.name}
                  </h3>
                  <p className="text-xs text-stone-500 truncate flex items-center gap-1">
                    <MapPin size={11} className="text-[#3D5238]" />
                    {activePlace.district} — {activePlace.address}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activePlace.lat},${activePlace.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors flex items-center gap-1.5"
                >
                  <ExternalLink size={13} />
                  Petunjuk Arah
                </a>
                <Link
                  to={`/place/${activePlace.id}`}
                  className="px-4 py-2 rounded-xl bg-[#3D5238] hover:bg-[#32432E] text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Eye size={13} />
                  Lihat Detail
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer when place marker is selected */}
      {mobileDrawerOpen && activePlace && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl p-5 shadow-2xl border-t border-stone-200 animate-in slide-in-from-bottom duration-200">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <img
                src={activePlace.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=150&q=80'}
                alt={activePlace.name}
                className="w-14 h-14 rounded-2xl object-cover shrink-0"
              />
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBF1EA] text-[#3D5238]">
                  {activePlace.category}
                </span>
                <h3 className="text-sm font-bold text-stone-900 line-clamp-1 mt-0.5">
                  {activePlace.name}
                </h3>
                <p className="text-xs text-stone-500 line-clamp-1">
                  {activePlace.district}
                </p>
              </div>
            </div>
            <button
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1 rounded-full text-stone-400 hover:text-stone-700"
            >
              <ChevronDown size={20} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${activePlace.lat},${activePlace.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 rounded-xl border border-stone-200 text-stone-800 text-xs font-bold flex items-center justify-center gap-1.5 text-center"
            >
              <ExternalLink size={13} />
              Petunjuk Arah
            </a>
            <Link
              to={`/place/${activePlace.id}`}
              className="py-2.5 rounded-xl bg-[#3D5238] text-white text-xs font-bold flex items-center justify-center gap-1.5 text-center"
            >
              <Eye size={13} />
              Detail Tempat
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
