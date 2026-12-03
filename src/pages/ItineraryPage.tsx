import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { seedInitialPlacesIfEmpty } from '../firebase/seed';
import { Place, District, Itinerary, ItineraryItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import {
  CalendarDays,
  Sparkles,
  Clock,
  Wallet,
  MapPin,
  Users,
  Compass,
  Bookmark,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Plus,
  Trash2,
  X,
  Search,
} from 'lucide-react';

const DURATIONS = ['4 Jam (Quick Trip)', '6-8 Jam (Setengah Hari)', '1 Hari Penuh (Full Day)'];
const BUDGETS = ['Hemat (< Rp 100rb)', 'Menengah (Rp 100rb - 300rb)', 'Sultan (> Rp 300rb)', 'Bebas / Fleksibel'];
const AREAS: (District | 'Bebas (Keliling Jakarta)')[] = [
  'Jakarta Selatan',
  'Jakarta Pusat',
  'Jakarta Barat',
  'Jakarta Utara',
  'Jakarta Timur',
  'Bebas (Keliling Jakarta)',
];
const INTERESTS = ['Kuliner Otentik', 'Cafe Estetik', 'Tempat Foto / OOTD', 'Taman & Udara Terbuka', 'Museum & Budaya', 'Hidden Gem'];

export const ItineraryPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(true);

  // Form Inputs
  const [selectedDuration, setSelectedDuration] = useState(DURATIONS[0]);
  const [selectedBudget, setSelectedBudget] = useState(BUDGETS[1]);
  const [selectedArea, setSelectedArea] = useState<string>(AREAS[0]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([INTERESTS[0], INTERESTS[1]]);
  const [paxCount, setPaxCount] = useState<string>('Berdua (2 Orang)');

  // Generated Plan State
  const [generatedItems, setGeneratedItems] = useState<ItineraryItem[] | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Add Stop Modal State
  const [isAddStopModalOpen, setIsAddStopModalOpen] = useState(false);
  const [addStopSearch, setAddStopSearch] = useState('');

  // Saved user itineraries from Firestore
  const [savedItineraries, setSavedItineraries] = useState<Itinerary[]>([]);

  useEffect(() => {
    const fetchPlaces = async () => {
      setLoadingPlaces(true);
      try {
        await seedInitialPlacesIfEmpty();
        const snap = await getDocs(collection(db, 'places'));
        const list: Place[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Place, 'id'>) }));
        setPlaces(list);

        // Check if an incoming placeId was passed via URL to add
        const incomingPlaceId = searchParams.get('addPlaceId');
        if (incomingPlaceId) {
          const matchedPlace = list.find((p) => p.id === incomingPlaceId);
          if (matchedPlace) {
            const initialItem: ItineraryItem = {
              time: '10:00 WIB',
              placeId: matchedPlace.id,
              placeName: matchedPlace.name,
              category: matchedPlace.category,
              activity: `Eksplorasi dan menikmati ${matchedPlace.category}`,
              estimatedCost: matchedPlace.priceRange === 'Gratis' ? 'Gratis' : 'Rp 30.000 - Rp 60.000',
              note: matchedPlace.address,
            };
            setGeneratedItems([initialItem]);
            setPlanTitle(`Rencana Jalan Spesial: ${matchedPlace.name}`);
            setToastMsg(`"${matchedPlace.name}" telah ditambahkan ke rencana perjalanan.`);
            setTimeout(() => setToastMsg(''), 4000);
          }
        }
      } catch (err) {
        console.error('Error fetching places for itinerary:', err);
      } finally {
        setLoadingPlaces(false);
      }
    };

    fetchPlaces();
  }, [searchParams]);

  useEffect(() => {
    if (!user) return;
    const fetchSavedItineraries = async () => {
      try {
        const q = query(collection(db, 'itineraries'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const list: Itinerary[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Itinerary, 'id'>) }));
        setSavedItineraries(list);
      } catch (err) {
        console.warn('Error fetching saved itineraries:', err);
      }
    };
    fetchSavedItineraries();
  }, [user]);

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleGenerateItinerary = () => {
    setGenerating(true);
    setSavedSuccess(false);

    setTimeout(() => {
      let candidates = places;
      if (selectedArea !== 'Bebas (Keliling Jakarta)') {
        candidates = places.filter((p) => p.district === selectedArea);
        if (candidates.length < 3) {
          candidates = places;
        }
      }

      const shuffled = [...candidates].sort(() => 0.5 - Math.random());

      let stepsCount = 3;
      let times = ['10:00 WIB', '12:30 WIB', '15:30 WIB'];

      if (selectedDuration.includes('6-8 Jam')) {
        stepsCount = 4;
        times = ['09:30 WIB', '12:00 WIB', '15:00 WIB', '18:00 WIB'];
      } else if (selectedDuration.includes('1 Hari')) {
        stepsCount = 5;
        times = ['08:30 WIB', '11:00 WIB', '13:30 WIB', '16:30 WIB', '19:30 WIB'];
      }

      const selectedPlaces = shuffled.slice(0, stepsCount);

      const items: ItineraryItem[] = selectedPlaces.map((p, idx) => {
        let act = 'Menikmati suasana dan eksplorasi';
        let estCost = 'Rp 25.000 - Rp 50.000';

        if (p.category === 'Kuliner') {
          act = 'Makan siang / santap kuliner khas';
          estCost = p.priceRange === 'Gratis' ? 'Rp 20.000' : 'Rp 35.000 - Rp 75.000';
        } else if (p.category === 'Cafe') {
          act = 'Ngopi santai, chill & recharge energi';
          estCost = 'Rp 30.000 - Rp 60.000';
        } else if (p.category === 'Taman') {
          act = 'Jalan santai di ruang terbuka hijau & piknik';
          estCost = 'Gratis';
        } else if (p.category === 'Museum') {
          act = 'Tur edukasi seni & koleksi sejarah';
          estCost = 'Rp 10.000 - Rp 25.000';
        } else if (p.category === 'Tempat Foto') {
          act = 'Hunting foto OOTD & panorama kota';
          estCost = 'Gratis - Rp 20.000';
        }

        return {
          time: times[idx] || '17:00 WIB',
          placeId: p.id,
          placeName: p.name,
          category: p.category,
          activity: act,
          estimatedCost: estCost,
          note: p.bestTimeToVisit || p.address,
        };
      });

      setPlanTitle(`Jelajah ${selectedArea.replace(' (Keliling Jakarta)', '')} (${selectedDuration.split(' ')[0]})`);
      setGeneratedItems(items);
      setGenerating(false);
    }, 500);
  };

  const handleRemoveItem = (index: number) => {
    if (!generatedItems) return;
    const updated = generatedItems.filter((_, idx) => idx !== index);
    setGeneratedItems(updated);
    setSavedSuccess(false);
    setToastMsg('Destinasi berhasil dihapus dari daftar rute.');
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleAddStopToPlan = (place: Place) => {
    const defaultTimes = ['09:00 WIB', '11:30 WIB', '14:00 WIB', '16:30 WIB', '19:00 WIB', '21:00 WIB'];
    const currentLength = generatedItems?.length || 0;
    const assignedTime = defaultTimes[currentLength] || '20:00 WIB';

    const newItem: ItineraryItem = {
      time: assignedTime,
      placeId: place.id,
      placeName: place.name,
      category: place.category,
      activity: `Kunjungan ke ${place.name}`,
      estimatedCost: place.priceRange === 'Gratis' ? 'Gratis' : 'Rp 30.000 - Rp 60.000',
      note: place.address,
    };

    setGeneratedItems((prev) => (prev ? [...prev, newItem] : [newItem]));
    if (!planTitle) {
      setPlanTitle(`Rencana Jalan Jakarta Kustom`);
    }
    setIsAddStopModalOpen(false);
    setAddStopSearch('');
    setSavedSuccess(false);
    setToastMsg(`"${place.name}" berhasil ditambahkan ke rute jalan.`);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const handleSaveItinerary = async () => {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!generatedItems || generatedItems.length === 0) return;

    setSaving(true);
    try {
      const payload: Omit<Itinerary, 'id'> = {
        userId: user.uid,
        title: planTitle || 'Rencana Jalan Jakarta',
        duration: selectedDuration,
        budget: selectedBudget,
        district: selectedArea,
        interests: selectedInterests,
        items: generatedItems,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'itineraries'), payload);
      setSavedItineraries((prev) => [{ id: docRef.id, ...payload }, ...prev]);
      setSavedSuccess(true);
      setToastMsg('Rencana perjalanan berhasil disimpan ke profilmu!');
      setTimeout(() => setToastMsg(''), 4000);
    } catch (err) {
      console.error('Failed to save itinerary:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSavedItinerary = async (itineraryId: string) => {
    if (!window.confirm('Yakin ingin menghapus rencana perjalanan ini dari akunmu?')) return;
    try {
      await deleteDoc(doc(db, 'itineraries', itineraryId));
      setSavedItineraries((prev) => prev.filter((itn) => itn.id !== itineraryId));
      setToastMsg('Rencana perjalanan tersimpan berhasil dihapus.');
      setTimeout(() => setToastMsg(''), 3000);
    } catch (err) {
      console.error('Error deleting itinerary:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast */}
      {toastMsg && (
        <div className="bg-[#EBF1EA] text-[#3D5238] text-xs font-bold px-4 py-3 rounded-2xl border border-[#3D5238]/30 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 size={16} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Page Title */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#3D5238] flex items-center gap-1.5">
          <CalendarDays size={14} />
          Smart Trip Planner
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-stone-900 mt-1">
          Rencanakan Jalan-Jalan di Jakarta
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Tentukan durasi, budget, dan preferensimu. LOKA akan meracik rute jalan-jalan yang saling terhubung menggunakan tempat nyata di database.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Input Preferences (Col 5) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/80 shadow-xs space-y-6">
          <h2 className="text-base font-bold text-stone-900 pb-3 border-b border-stone-100 flex items-center gap-2">
            <Compass size={17} className="text-[#3D5238]" />
            Atur Rencana Perjalanan
          </h2>

          {/* Durasi */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <Clock size={13} className="text-[#3D5238]" />
              Durasi Trip
            </label>
            <div className="grid grid-cols-1 gap-2">
              {DURATIONS.map((dur) => (
                <button
                  key={dur}
                  type="button"
                  onClick={() => setSelectedDuration(dur)}
                  className={`py-2.5 px-3.5 rounded-xl text-xs font-semibold text-left transition-all border ${
                    selectedDuration === dur
                      ? 'bg-[#3D5238] text-white border-[#3D5238] shadow-xs'
                      : 'bg-[#FEFCF3] text-stone-700 border-stone-200/80 hover:bg-[#F9DFDF]/30'
                  }`}
                >
                  {dur}
                </button>
              ))}
            </div>
          </div>

          {/* Wilayah */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <MapPin size={13} className="text-[#3D5238]" />
              Kawasan Jakarta
            </label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          {/* Budget */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <Wallet size={13} className="text-[#3D5238]" />
              Estimasi Budget per Orang
            </label>
            <select
              value={selectedBudget}
              onChange={(e) => setSelectedBudget(e.target.value)}
              className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
            >
              {BUDGETS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Preferensi Minat */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#3D5238]" />
              Fokus Kegiatan (Pilih Bebas)
            </label>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((interest) => {
                const active = selectedInterests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                      active
                        ? 'bg-[#3D5238] text-white border-[#3D5238]'
                        : 'bg-[#FEFCF3] text-stone-700 border-stone-200/80 hover:bg-[#F9DFDF]/30'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Button Generate CTA */}
          <button
            onClick={handleGenerateItinerary}
            disabled={generating || loadingPlaces}
            className="w-full py-3.5 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles size={16} />
            {generating ? 'Meracik Rute Terbaik...' : 'Buatkan Rencana Sekarang'}
          </button>
        </div>

        {/* Results Timeline (Col 7) */}
        <div className="lg:col-span-7 space-y-6">
          {generatedItems && generatedItems.length > 0 ? (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6 animate-in fade-in">
              {/* Header result */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-100 gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF1EA] text-[#3D5238] text-xs font-bold mb-1">
                    <CheckCircle2 size={13} />
                    Rute Terkurasi Siap Jalan
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-stone-900">
                    {planTitle}
                  </h3>
                  <p className="text-xs text-stone-500">
                    {generatedItems.length} destinasi • {selectedBudget}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsAddStopModalOpen(true)}
                    className="px-3 py-2 rounded-full border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold flex items-center gap-1 transition-colors"
                    title="Tambah Destinasi Baru"
                  >
                    <Plus size={14} />
                    Tambah Stop
                  </button>
                  <button
                    onClick={handleSaveItinerary}
                    disabled={saving || savedSuccess}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs ${
                      savedSuccess
                        ? 'bg-[#EBF1EA] text-[#3D5238]'
                        : 'bg-[#3D5238] hover:bg-[#2D3E2A] text-white'
                    }`}
                  >
                    {savedSuccess ? (
                      <>
                        <CheckCircle2 size={13} />
                        Tersimpan di Profil
                      </>
                    ) : (
                      <>
                        <Bookmark size={13} />
                        {saving ? 'Menyimpan...' : 'Simpan Rencana'}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Timeline Steps */}
              <div className="space-y-6 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-stone-200">
                {generatedItems.map((item, idx) => (
                  <div key={idx} className="relative flex items-start gap-4">
                    {/* Step Icon */}
                    <div className="w-7 h-7 rounded-full bg-[#3D5238] text-white flex items-center justify-center text-xs font-bold shrink-0 z-10 shadow-xs">
                      {idx + 1}
                    </div>

                    {/* Step Card */}
                    <div className="flex-1 bg-[#FEFCF3] rounded-2xl p-4 border border-stone-200 space-y-2 group">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#3D5238] flex items-center gap-1">
                          <Clock size={12} />
                          {item.time}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-stone-700 border border-stone-200">
                            {item.category}
                          </span>
                          <button
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 rounded-lg text-stone-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                            title="Hapus destinasi ini"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-stone-900">
                          {item.placeName}
                        </h4>
                        <Link
                          to={`/place/${item.placeId}`}
                          className="text-[11px] font-bold text-[#3D5238] hover:underline shrink-0"
                        >
                          Cek Tempat →
                        </Link>
                      </div>

                      <p className="text-xs text-stone-600 font-medium">
                        {item.activity}
                      </p>

                      <div className="pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px] text-stone-500">
                        <span>Estimasi: <strong className="text-stone-800">{item.estimatedCost}</strong></span>
                        <span className="truncate max-w-[150px]">{item.note}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-12 text-center border border-[#EFE9DF] shadow-xs space-y-4">
              <div className="w-14 h-14 bg-[#FEFCF3] border border-[#EFE9DF] rounded-2xl flex items-center justify-center mx-auto text-[#3D5238]">
                <CalendarDays size={22} />
              </div>
              <h3 className="text-lg font-bold text-stone-900">
                Belum Ada Rencana yang Dibuat
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto">
                Pilih preferensimu di sebelah kiri dan klik <strong>"Buatkan Rencana Sekarang"</strong> untuk melihat rute jalan-jalan yang pas di Jakarta.
              </p>
            </div>
          )}

          {/* Saved Itineraries History for logged in users */}
          {user && savedItineraries.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <Bookmark size={15} className="text-[#3D5238]" />
                Rencana Tersimpanmu ({savedItineraries.length})
              </h3>
              <div className="space-y-3">
                {savedItineraries.map((itn) => (
                  <div
                    key={itn.id}
                    className="p-3.5 rounded-2xl bg-[#FEFCF3] border border-stone-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-stone-900">{itn.title}</h4>
                      <p className="text-[11px] text-stone-500">
                        {itn.items?.length || 0} destinasi • {itn.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setPlanTitle(itn.title);
                          setGeneratedItems(itn.items);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-bold text-[#3D5238] hover:bg-[#EBF1EA] px-3 py-1.5 rounded-xl transition-colors"
                      >
                        Buka Rute
                      </button>
                      <button
                        onClick={() => handleDeleteSavedItinerary(itn.id)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Hapus Rencana dari Firestore"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODAL TAMBAH TEMPAT SINGGAH */}
      {isAddStopModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-xl max-h-[85vh] rounded-3xl p-6 overflow-y-auto space-y-5 shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-base font-bold text-stone-900">Tambah Destinasi ke Rute</h3>
                <p className="text-xs text-stone-500 mt-0.5">Pilih tempat dari database Jakarta untuk ditambahkan ke rencana jalanmu.</p>
              </div>
              <button
                onClick={() => setIsAddStopModalOpen(false)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Cari nama tempat, kategori, atau wilayah..."
                value={addStopSearch}
                onChange={(e) => setAddStopSearch(e.target.value)}
                className="w-full bg-[#FEFCF3] border border-stone-200 rounded-2xl py-2.5 pl-9 pr-4 text-xs font-medium text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
              />
              <Search size={14} className="absolute left-3 top-3 text-stone-400" />
            </div>

            {/* Places List */}
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {places
                .filter((p) => {
                  if (!addStopSearch.trim()) return true;
                  const q = addStopSearch.toLowerCase().trim();
                  return (
                    p.name.toLowerCase().includes(q) ||
                    p.category.toLowerCase().includes(q) ||
                    p.district.toLowerCase().includes(q)
                  );
                })
                .slice(0, 10)
                .map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-[#FEFCF3] border border-stone-200 flex items-center justify-between gap-3 hover:bg-stone-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={p.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=100&q=80'}
                        alt={p.name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div>
                        <h4 className="text-xs font-bold text-stone-900">{p.name}</h4>
                        <p className="text-[10px] text-stone-500">
                          {p.category} • {p.district} • {p.priceRange}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAddStopToPlan(p)}
                      className="px-3 py-1.5 bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold rounded-xl flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <Plus size={13} />
                      Pilih
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
