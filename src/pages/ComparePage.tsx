import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  GitCompare,
  Star,
  MapPin,
  Clock,
  Train,
  Check,
  X,
  ExternalLink,
  CalendarDays,
  Plus,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Place } from '../types';
import { findNearestTransit } from '../data/transitData';

export const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected place IDs to compare (max 3)
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadPlaces() {
      try {
        setLoading(true);
        const snap = await getDocs(collection(db, 'places'));
        const loaded: Place[] = [];
        snap.forEach((d) => {
          loaded.push({ id: d.id, ...d.data() } as Place);
        });
        setPlaces(loaded);

        // Check URL params for preselected places
        const paramPlaces = searchParams.get('places');
        if (paramPlaces) {
          const ids = paramPlaces.split(',').filter((id) => loaded.some((p) => p.id === id));
          if (ids.length > 0) {
            setSelectedIds(ids.slice(0, 3));
            return;
          }
        }

        // Default to first 2 places if available
        if (loaded.length >= 2) {
          setSelectedIds([loaded[0].id, loaded[1].id]);
        } else if (loaded.length === 1) {
          setSelectedIds([loaded[0].id]);
        }
      } catch (err) {
        console.error('Error fetching places:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPlaces();
  }, []);

  const handleAddSlot = (placeId: string) => {
    if (selectedIds.length >= 3) return;
    if (selectedIds.includes(placeId)) return;
    const updated = [...selectedIds, placeId];
    setSelectedIds(updated);
    setSearchParams({ places: updated.join(',') });
  };

  const handleRemoveSlot = (index: number) => {
    const updated = selectedIds.filter((_, idx) => idx !== index);
    setSelectedIds(updated);
    setSearchParams({ places: updated.join(',') });
  };

  const handleChangePlace = (index: number, newPlaceId: string) => {
    const updated = [...selectedIds];
    updated[index] = newPlaceId;
    setSelectedIds(updated);
    setSearchParams({ places: updated.join(',') });
  };

  const selectedPlaces = selectedIds
    .map((id) => places.find((p) => p.id === id))
    .filter(Boolean) as Place[];

  // Common facility comparison checklist
  const allFacilities = [
    'WiFi',
    'Musholla',
    'Toilet Bersih',
    'Area Parkir',
    'Stop Kontak',
    'Outdoor Area',
    'Indoor Ber-AC',
    'Ramah Anak / Keluarga',
    'Spot Foto Estetik',
    'Akses Kursi Roda',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-3">
          <GitCompare size={14} />
          <span>Komparasi Destinasi Berdampingan</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
          Bandingkan Destinasi Jakarta
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          Bingung memilih tujuan nongkrong atau wisata? Bandingkan estimasi biaya tiket, suasana, stasiun transit
          terdekat, fasilitas, dan rating hingga 3 tempat sekaligus.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-[#3D5238] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-stone-500">Memuat data destinasi...</p>
        </div>
      ) : places.length === 0 ? (
        <div className="text-center py-12 text-stone-500 text-xs">Belum ada destinasi di database.</div>
      ) : (
        <div className="space-y-8">
          {/* Top Place Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {selectedIds.map((id, index) => {
              const place = places.find((p) => p.id === id);
              return (
                <div
                  key={index}
                  className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                      Destinasi #{index + 1}
                    </span>
                    {selectedIds.length > 1 && (
                      <button
                        onClick={() => handleRemoveSlot(index)}
                        className="text-stone-400 hover:text-rose-600 p-1"
                        title="Hapus dari perbandingan"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <select
                    value={id}
                    onChange={(e) => handleChangePlace(index, e.target.value)}
                    className="w-full py-2 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
                  >
                    {places.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.district})
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}

            {selectedIds.length < 3 && (
              <div className="bg-[#FEFCF3] border-2 border-dashed border-stone-300 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                <p className="text-xs text-stone-500 mb-2 font-medium">Tambah 1 tempat lagi:</p>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) handleAddSlot(e.target.value);
                  }}
                  className="py-1.5 px-3 text-xs rounded-xl border border-stone-300 bg-white"
                >
                  <option value="" disabled>
                    Pilih Tempat...
                  </option>
                  {places
                    .filter((p) => !selectedIds.includes(p.id))
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {/* Comparison Cards / Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {selectedPlaces.map((place) => {
              const nearestTransit = findNearestTransit(place.lat, place.lng);

              return (
                <div
                  key={place.id}
                  className="bg-white rounded-3xl overflow-hidden border border-stone-200/80 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    {/* Photo Header */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                      <img
                        src={place.photos[0] || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'}
                        alt={place.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-[#3D5238] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {place.category}
                      </div>
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-stone-800 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                        {place.district}
                      </div>
                    </div>

                    {/* Details Table */}
                    <div className="p-5 space-y-4">
                      {/* Name & Rating */}
                      <div>
                        <h3 className="text-lg font-bold text-stone-900 mb-1">{place.name}</h3>
                        <div className="flex items-center gap-1.5 text-xs text-amber-500 font-semibold">
                          <Star size={14} fill="currentColor" />
                          <span>{place.rating.toFixed(1)}</span>
                          <span className="text-stone-400">({place.reviewCount} ulasan)</span>
                        </div>
                      </div>

                      {/* Price / HTM */}
                      <div className="bg-[#FEFCF3] p-3 rounded-xl border border-[#EFE9DF]">
                        <div className="text-[11px] text-stone-500 font-medium">Estimasi Biaya / HTM:</div>
                        <div className="text-sm font-bold text-[#3D5238]">
                          {place.priceEstimate || place.priceRange}
                        </div>
                      </div>

                      {/* Jam Buka */}
                      <div className="space-y-1 text-xs">
                        <div className="text-stone-500 font-medium flex items-center gap-1.5">
                          <Clock size={13} className="text-stone-400" />
                          <span>Jam Operasional:</span>
                        </div>
                        <div className="font-semibold text-stone-800 pl-4">{place.openingHours}</div>
                      </div>

                      {/* Nearest Transit Hub */}
                      <div className="space-y-1 text-xs">
                        <div className="text-stone-500 font-medium flex items-center gap-1.5">
                          <Train size={13} className="text-[#3D5238]" />
                          <span>Stasiun Transit Terdekat:</span>
                        </div>
                        <div className="font-semibold text-stone-800 pl-4">
                          {nearestTransit.station.name} ({nearestTransit.distanceKm} km • ~
                          {nearestTransit.walkMinutes} menit jalan)
                        </div>
                      </div>

                      {/* Best time */}
                      {place.bestTimeToVisit && (
                        <div className="space-y-1 text-xs">
                          <div className="text-stone-500 font-medium">Waktu Kunjungan Terbaik:</div>
                          <div className="text-stone-700 pl-4 italic">{place.bestTimeToVisit}</div>
                        </div>
                      )}

                      {/* Facilities Comparison Checklist */}
                      <div className="pt-2 border-t border-stone-100">
                        <div className="text-xs font-bold text-stone-800 mb-2">Fasilitas Tersedia:</div>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          {allFacilities.map((fac) => {
                            const hasFacility = place.facilities?.some(
                              (f) => f.toLowerCase() === fac.toLowerCase()
                            );
                            return (
                              <div
                                key={fac}
                                className={`flex items-center gap-1.5 ${
                                  hasFacility ? 'text-stone-800 font-medium' : 'text-stone-300'
                                }`}
                              >
                                {hasFacility ? (
                                  <Check size={12} className="text-emerald-600 shrink-0" />
                                ) : (
                                  <X size={12} className="text-stone-300 shrink-0" />
                                )}
                                <span className="line-clamp-1">{fac}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-5 pt-0 space-y-2 border-t border-stone-100 mt-2">
                    <Link
                      to={`/place/${place.id}`}
                      className="block w-full py-2.5 text-center text-xs font-semibold bg-[#3D5238] hover:bg-[#2F402B] text-white rounded-xl transition-colors shadow-xs"
                    >
                      Buka Profil Lengkap
                    </Link>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 text-center text-xs font-medium bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition-colors flex items-center justify-center gap-1"
                      >
                        <ExternalLink size={13} />
                        <span>Google Maps</span>
                      </a>

                      <Link
                        to={`/itinerary?addPlaceId=${place.id}`}
                        className="py-2 text-center text-xs font-medium bg-[#F9DFDF]/50 hover:bg-[#F9DFDF] text-[#3D5238] rounded-xl transition-colors flex items-center justify-center gap-1"
                      >
                        <CalendarDays size={13} />
                        <span>Ke Itinerary</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
