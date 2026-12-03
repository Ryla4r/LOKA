import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Navigation,
  Compass,
  Star,
  Clock,
  ExternalLink,
  CalendarDays,
  Filter,
  RefreshCw,
  LocateFixed,
  Train,
  SlidersHorizontal,
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Place, CategoryType, District } from '../types';
import { calculateHaversineDistance, findNearestTransit } from '../data/transitData';
import { useFavorites } from '../context/FavoritesContext';

interface PresetLocation {
  id: string;
  name: string;
  district: District;
  lat: number;
  lng: number;
}

const PRESET_JAKARTA_HUBS: PresetLocation[] = [
  { id: 'hi', name: 'Bundaran HI (Pusat)', district: 'Jakarta Pusat', lat: -6.1932, lng: 106.8231 },
  { id: 'blokm', name: 'Blok M Hub (Selatan)', district: 'Jakarta Selatan', lat: -6.2443, lng: 106.7984 },
  { id: 'monas', name: 'Monas / Gambir (Pusat)', district: 'Jakarta Pusat', lat: -6.1754, lng: 106.8272 },
  { id: 'senayan', name: 'GBK Senayan (Selatan)', district: 'Jakarta Selatan', lat: -6.2208, lng: 106.8083 },
  { id: 'kotatua', name: 'Kota Tua (Barat)', district: 'Jakarta Barat', lat: -6.1376, lng: 106.8146 },
  { id: 'tebet', name: 'Tebet Eco Park (Selatan)', district: 'Jakarta Selatan', lat: -6.2366, lng: 106.8522 },
  { id: 'pik', name: 'Pantai Indah Kapuk (Utara)', district: 'Jakarta Utara', lat: -6.1088, lng: 106.7402 },
  { id: 'tmii', name: 'TMII (Timur)', district: 'Jakarta Timur', lat: -6.3024, lng: 106.8952 },
];

/**
 * Mengubah koordinat GPS menjadi nama wilayah yang mudah dibaca.
 * Koordinat hanya digunakan di belakang layar dan tidak ditampilkan ke user.
 */
const getLocationNameFromCoords = async (
  latitude: number,
  longitude: number
): Promise<string> => {
  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=id`
    );

    if (!response.ok) {
      throw new Error('Reverse geocoding gagal');
    }

    const data = await response.json();

    const locality =
      data.locality ||
      data.city ||
      data.localityInfo?.administrative?.find(
        (item: any) =>
          item.adminLevel === 8 ||
          item.adminLevel === 7 ||
          item.name
      )?.name;

    const city =
      data.city ||
      data.principalSubdivision ||
      data.localityInfo?.administrative?.find(
        (item: any) =>
          item.name?.toLowerCase()?.includes('jakarta')
      )?.name;

    if (locality && city && locality.toLowerCase() !== city.toLowerCase()) {
      return `${locality}, ${city}`;
    }

    if (locality) {
      return locality;
    }

    if (city) {
      return city;
    }

    return 'Lokasi Jakarta';
  } catch (error) {
    console.warn('Gagal mendapatkan nama lokasi:', error);
    return 'Lokasi Jakarta';
  }
};

export const NearbyPage: React.FC = () => {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationName, setLocationName] = useState<string>('Mendeteksi lokasi...');
  const [isGpsActive, setIsGpsActive] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Menyimpan posisi terakhir yang sudah diproses
  const lastProcessedCoords = useRef<{ lat: number; lng: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Filters
  const [selectedRadius, setSelectedRadius] = useState<number>(5);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'popularity'>('distance');

  const { isFavorite, toggleFavorite } = useFavorites();

  // Load places from Firestore
  useEffect(() => {
    async function loadPlaces() {
      try {
        setLoading(true);

        const snap = await getDocs(collection(db, 'places'));
        const loaded: Place[] = [];

        snap.forEach((doc) => {
          loaded.push({ id: doc.id, ...doc.data() } as Place);
        });

        setPlaces(loaded);
      } catch (err) {
        console.error('Error fetching places:', err);
      } finally {
        setLoading(false);
      }
    }

    loadPlaces();
  }, []);

  /**
   * Memproses posisi GPS.
   * GPS tetap digunakan untuk perhitungan jarak,
   * tetapi koordinat tidak pernah ditampilkan ke pengguna.
   */
  const processGpsPosition = async (
    latitude: number,
    longitude: number
  ) => {
    setUserCoords({
      lat: latitude,
      lng: longitude,
    });

    setIsGpsActive(true);
    setGpsError(null);

    // Tampilkan status sementara saat nama wilayah sedang dicari
    setLocationName('Mendeteksi wilayah...');

    const detectedLocation = await getLocationNameFromCoords(
      latitude,
      longitude
    );

    setLocationName(detectedLocation);

    lastProcessedCoords.current = {
      lat: latitude,
      lng: longitude,
    };
  };

  /**
   * Meminta dan memantau lokasi GPS pengguna.
   * Ketika pengguna berpindah cukup jauh, nama wilayah diperbarui otomatis.
   */
  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      setGpsError('Browser tidak mendukung pendeteksi lokasi GPS.');
      setFallbackPreset(PRESET_JAKARTA_HUBS[0]);
      return;
    }

    setGpsError(null);
    setLocationName('Mendeteksi lokasi...');

    // Hentikan watcher sebelumnya jika ada
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        // Kalau sudah pernah diproses, cek apakah pengguna
        // benar-benar berpindah cukup jauh sebelum reverse geocoding lagi.
        if (lastProcessedCoords.current) {
          const movedDistance = calculateHaversineDistance(
            lastProcessedCoords.current.lat,
            lastProcessedCoords.current.lng,
            latitude,
            longitude
          );

          // Kurang dari 0.2 km tidak perlu request nama lokasi lagi.
          if (movedDistance < 0.2) {
            setUserCoords({
              lat: latitude,
              lng: longitude,
            });

            setIsGpsActive(true);
            return;
          }
        }

        await processGpsPosition(latitude, longitude);
      },
      (error) => {
        console.warn('Geolocation error:', error.message);

        setGpsError(
          'Izin GPS tidak diberikan atau GPS belum aktif. Menggunakan pusat Jakarta.'
        );

        setFallbackPreset(PRESET_JAKARTA_HUBS[0]);
      },
      {
        timeout: 10000,
        enableHighAccuracy: true,
        maximumAge: 30000,
      }
    );
  };

  const setFallbackPreset = (preset: PresetLocation) => {
    setUserCoords({
      lat: preset.lat,
      lng: preset.lng,
    });

    setLocationName(preset.name);
    setIsGpsActive(false);

    lastProcessedCoords.current = {
      lat: preset.lat,
      lng: preset.lng,
    };
  };

  // Aktifkan GPS saat halaman pertama kali dibuka
  useEffect(() => {
    requestGpsLocation();

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Compute distances and sort
  const placesWithDistance = places.map((place) => {
    const distanceKm = userCoords
      ? calculateHaversineDistance(
          userCoords.lat,
          userCoords.lng,
          place.lat,
          place.lng
        )
      : 0;

    const nearestTransit = findNearestTransit(place.lat, place.lng);

    return {
      ...place,
      distanceKm,
      nearestTransit,
    };
  });

  // Apply filters
  const filteredPlaces = placesWithDistance
    .filter((p) => {
      if (selectedRadius !== 999 && p.distanceKm > selectedRadius) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'popularity') return b.popularityScore - a.popularityScore;
      return 0;
    });

  const categories = [
    'all',
    'Kuliner',
    'Cafe',
    'Hidden Gem',
    'Tempat Foto',
    'Taman',
    'Museum',
    'Belanja',
    'Hiburan',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-3">
          <LocateFixed size={14} />
          <span>Eksplorasi Radius Berbasis Jarak Riil</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
          Ada Apa di Sekitarku?
        </h1>

        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          Temukan cafe, spot foto, museum, kuliner legendaris, dan hidden gem
          terdekat dari posisimu saat ini dengan perhitungan jarak presisi.
        </p>
      </div>

      {/* Current Location Status Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/70 shadow-xs mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
              isGpsActive
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-[#F9DFDF] text-[#3D5238]'
            }`}
          >
            <Navigation size={18} />
          </div>

          <div>
            <div className="text-xs text-stone-500 font-medium">
              Lokasi Kamu Saat Ini:
            </div>

            <div className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
              <span>{locationName}</span>

              {isGpsActive && (
                <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">
                  Akurasi GPS Aktif
                </span>
              )}
            </div>

            {gpsError && (
              <div className="text-[11px] text-stone-400 mt-0.5">
                {gpsError}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={requestGpsLocation}
            className="px-3 py-1.5 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs font-semibold rounded-full transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <RefreshCw size={12} />
            <span>Deteksi GPS Ulang</span>
          </button>
        </div>
      </div>

      {/* Preset Location Quick Switcher */}
      <div className="mb-8">
        <div className="text-xs font-semibold text-stone-500 mb-2.5">
          Atau pilih pusat kawasan Jakarta untuk simulasi:
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_JAKARTA_HUBS.map((hub) => (
            <button
              key={hub.id}
              onClick={() => setFallbackPreset(hub)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                locationName.includes(hub.name)
                  ? 'bg-[#3D5238] text-white border-[#3D5238]'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-[#F9DFDF]/20'
              }`}
            >
              {hub.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/70 shadow-xs mb-8 space-y-4">
        {/* Radius filter buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-700">
            <SlidersHorizontal size={14} className="text-[#3D5238]" />
            <span>Radius Maksimal:</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: '< 2 km (Jalan Kaki)', val: 2 },
              { label: '< 5 km (Dekat)', val: 5 },
              { label: '< 10 km (Sedang)', val: 10 },
              { label: 'Semua Radius', val: 999 },
            ].map((r) => (
              <button
                key={r.val}
                onClick={() => setSelectedRadius(r.val)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  selectedRadius === r.val
                    ? 'bg-[#3D5238] text-white font-semibold'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Categories & Sorting */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-stone-100">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#F9DFDF] text-stone-900 font-bold border border-[#EFE9DF]'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                {cat === 'all' ? 'Semua Kategori' : cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-stone-500 font-medium">
              Urutkan:
            </span>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 text-stone-700 focus:outline-none"
            >
              <option value="distance">Paling Dekat (KM)</option>
              <option value="rating">Rating Tertinggi</option>
              <option value="popularity">Paling Populer</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-bold text-stone-900">
          Ditemukan {filteredPlaces.length} Tempat Wisata
        </h2>

        <span className="text-xs text-stone-500">
          {selectedRadius === 999
            ? 'Semua Jarak'
            : `Dalam radius ${selectedRadius} km`}
        </span>
      </div>

      {/* Destination Grid */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-[#3D5238] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-stone-500">
            Menghitung jarak destinasi terdekat...
          </p>
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-stone-200/70 max-w-md mx-auto">
          <div className="w-12 h-12 rounded-full bg-[#F9DFDF] text-[#3D5238] flex items-center justify-center mx-auto mb-3">
            <MapPin size={22} />
          </div>

          <h3 className="font-bold text-stone-900 text-base mb-1">
            Belum Ada Tempat Dalam Radius Ini
          </h3>

          <p className="text-xs text-stone-500 mb-4">
            Coba perbesar radius pencarian menjadi 10 km atau pilih preset
            kawasan Jakarta lainnya.
          </p>

          <button
            onClick={() => setSelectedRadius(10)}
            className="px-4 py-2 bg-[#3D5238] text-white text-xs font-semibold rounded-full"
          >
            Ubah ke Radius 10 km
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlaces.map((place) => (
            <div
              key={place.id}
              className="bg-white rounded-2xl overflow-hidden border border-stone-200/70 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Photo & Distance Overlay */}
                <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                  <img
                    src={
                      place.photos[0] ||
                      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={place.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                  {/* Distance Badge */}
                  <div className="absolute top-3 left-3 bg-[#3D5238] text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                    <Navigation size={11} />
                    <span>{place.distanceKm.toFixed(1)} km</span>
                  </div>

                  {/* Category Badge */}
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-stone-800 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                    {place.category}
                  </div>

                  {/* Name and Rating overlay */}
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold mb-0.5">
                      <Star size={13} fill="currentColor" />
                      <span>{place.rating.toFixed(1)}</span>
                      <span className="text-white/80">
                        ({place.reviewCount} ulasan)
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white line-clamp-1 drop-shadow-xs">
                      {place.name}
                    </h3>
                  </div>
                </div>

                {/* Content details */}
                <div className="p-4 space-y-3">
                  <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                    {place.description}
                  </p>

                  <div className="text-[11px] text-stone-500 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin
                        size={13}
                        className="text-stone-400 shrink-0"
                      />
                      <span className="line-clamp-1">{place.address}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Clock
                        size={13}
                        className="text-stone-400 shrink-0"
                      />
                      <span>{place.openingHours}</span>
                    </div>
                  </div>

                  {/* Nearest Transit Badge */}
                  {place.nearestTransit && (
                    <div className="bg-stone-50 rounded-xl p-2.5 border border-stone-100 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 text-stone-700">
                        <Train
                          size={13}
                          className="text-[#3D5238] shrink-0"
                        />
                        <span className="font-semibold">
                          {place.nearestTransit.station.name}
                        </span>
                      </div>

                      <span className="text-stone-400 font-medium">
                        ~{place.nearestTransit.walkMinutes} mnt jalan
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action Footer */}
              <div className="p-4 pt-0 flex items-center justify-between gap-2 border-t border-stone-100 mt-2">
                <Link
                  to={`/place/${place.id}`}
                  className="flex-1 py-2 text-center text-xs font-semibold bg-[#3D5238] hover:bg-[#2F402B] text-white rounded-xl transition-colors"
                >
                  Lihat Detail
                </Link>

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
                  title="Buka Navigasi Rute Google Maps"
                >
                  <ExternalLink size={16} />
                </a>

                <Link
                  to={`/itinerary?addPlaceId=${place.id}`}
                  className="p-2 text-stone-600 hover:text-[#3D5238] bg-stone-100 hover:bg-[#F9DFDF]/40 rounded-xl transition-colors"
                  title="Tambah ke Rencana Perjalanan"
                >
                  <CalendarDays size={16} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};