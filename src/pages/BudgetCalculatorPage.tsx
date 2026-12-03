import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wallet,
  Users,
  Calendar,
  Sparkles,
  CheckCircle2,
  BookmarkPlus,
  Trash2,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Utensils,
  Train,
  Ticket,
  AlertCircle,
} from 'lucide-react';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { Place, BudgetPlan, District } from '../types';

export const BudgetCalculatorPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [planTitle, setPlanTitle] = useState('Trip Hemat Jakarta');
  const [totalBudget, setTotalBudget] = useState<number>(200000);
  const [durationDays, setDurationDays] = useState<number>(1);
  const [travelerCount, setTravelerCount] = useState<number>(1);
  const [targetCategory, setTargetCategory] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');

  // Firestore places
  const [places, setPlaces] = useState<Place[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [selectedPlaceIds, setSelectedPlaceIds] = useState<string[]>([]);

  // Saved plans state
  const [savedPlans, setSavedPlans] = useState<BudgetPlan[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Load all authentic places from Firestore
  useEffect(() => {
    async function loadPlaces() {
      try {
        setLoadingPlaces(true);
        const snap = await getDocs(collection(db, 'places'));
        const loaded: Place[] = [];
        snap.forEach((d) => {
          loaded.push({ id: d.id, ...d.data() } as Place);
        });
        setPlaces(loaded);
      } catch (err) {
        console.error('Error fetching places:', err);
      } finally {
        setLoadingPlaces(false);
      }
    }
    loadPlaces();
  }, []);

  // Load user's saved budget plans if logged in
  useEffect(() => {
    async function loadSavedPlans() {
      if (!user) {
        setSavedPlans([]);
        return;
      }
      try {
        setLoadingSaved(true);
        const q = query(collection(db, 'budgetPlans'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const plans: BudgetPlan[] = [];
        snap.forEach((d) => {
          plans.push({ id: d.id, ...d.data() } as BudgetPlan);
        });
        setSavedPlans(plans);
      } catch (err) {
        console.error('Error loading saved budget plans:', err);
      } finally {
        setLoadingSaved(false);
      }
    }
    loadSavedPlans();
  }, [user]);

  // Calculations
  const dailyBudgetPerPerson = Math.round(totalBudget / (travelerCount * durationDays));

  // Smart allocation recommendation
  // Transportation: ~15% (TransJakarta + MRT)
  // Food & Coffee: ~50%
  // Ticket / HTM: ~20%
  // Leisure / Emergency reserve: ~15%
  const transportEstimate = Math.round(totalBudget * 0.15);
  const foodEstimate = Math.round(totalBudget * 0.50);
  const ticketEstimate = Math.round(totalBudget * 0.20);
  const leisureEstimate = totalBudget - (transportEstimate + foodEstimate + ticketEstimate);

  // Filter matching places based on budget tier
  const filteredPlaces = places.filter((p) => {
    if (selectedDistrict !== 'all' && p.district !== selectedDistrict) return false;
    if (targetCategory !== 'all' && p.category !== targetCategory) return false;

    // Filter by price range
    if (dailyBudgetPerPerson < 75000) {
      return p.priceRange === 'Gratis' || p.priceRange === 'Rp (< 50rb)';
    } else if (dailyBudgetPerPerson < 150000) {
      return p.priceRange !== 'RpRpRp (> 100rb)';
    }
    return true;
  });

  const handleTogglePlace = (placeId: string) => {
    setSelectedPlaceIds((prev) =>
      prev.includes(placeId) ? prev.filter((id) => id !== placeId) : [...prev, placeId]
    );
  };

  // Save budget plan to Firestore
  const handleSavePlan = async () => {
    if (!user) {
      setSaveError('Silakan login terlebih dahulu untuk menyimpan rencana budget.');
      return;
    }

    try {
      setSaveSuccess(null);
      setSaveError(null);

      const newPlan: Omit<BudgetPlan, 'id'> = {
        userId: user.uid,
        title: planTitle.trim() || 'Rencana Budget Jakarta',
        totalBudget,
        durationDays,
        travelerCount,
        dailyBudgetPerPerson,
        targetCategory,
        transportEstimate,
        foodEstimate,
        ticketEstimate,
        leisureEstimate,
        selectedPlaceIds,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'budgetPlans'), newPlan);
      const createdPlan: BudgetPlan = { id: docRef.id, ...newPlan };

      setSavedPlans((prev) => [createdPlan, ...prev]);
      setSaveSuccess('Rencana budget berhasil disimpan ke akunmu!');
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err: any) {
      console.error('Failed to save budget plan:', err);
      setSaveError(err.message || 'Gagal menyimpan rencana budget.');
    }
  };

  // Delete saved plan
  const handleDeletePlan = async (planId: string) => {
    try {
      await deleteDoc(doc(db, 'budgetPlans', planId));
      setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
    } catch (err) {
      console.error('Failed to delete budget plan:', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-3">
          <Wallet size={14} />
          <span>Kalkulator Cerdas Wisata Jakarta</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
          Kalkulator Budget Jalan-Jalan Jakarta
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          Rencanakan pengeluaran wisata secara realistis. Hitung alokasi biaya transportasi publik, kuliner, dan tiket
          destinasi otentik di Jakarta sesuai anggaranmu.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        {/* Left Form: Parameters */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/70 shadow-xs space-y-5">
            <h2 className="text-lg font-bold text-stone-900 pb-3 border-b border-stone-100 flex items-center gap-2">
              <CreditCard size={18} className="text-[#3D5238]" />
              <span>Pengaturan Anggaran</span>
            </h2>

            {/* Plan Title */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Nama Rencana Budget
              </label>
              <input
                type="text"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
                placeholder="Contoh: Weekend Explorer Jakarta"
              />
            </div>

            {/* Total Budget Slider / Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-stone-700">Total Anggaran (IDR)</label>
                <span className="text-base font-bold text-[#3D5238]">
                  Rp {totalBudget.toLocaleString('id-ID')}
                </span>
              </div>
              <input
                type="range"
                min={50000}
                max={2500000}
                step={25000}
                value={totalBudget}
                onChange={(e) => setTotalBudget(Number(e.target.value))}
                className="w-full accent-[#3D5238] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-stone-400 mt-1">
                <span>Rp 50rb (Hemat)</span>
                <span>Rp 500rb</span>
                <span>Rp 2.5jt (Sultan)</span>
              </div>

              {/* Quick Presets */}
              <div className="grid grid-cols-3 gap-2 mt-3">
                {[
                  { label: 'Backpacker', amount: 100000 },
                  { label: 'Standard', amount: 300000 },
                  { label: 'Comfort', amount: 750000 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setTotalBudget(p.amount)}
                    className={`py-1.5 px-2 text-xs rounded-lg border transition-colors ${
                      totalBudget === p.amount
                        ? 'bg-[#3D5238] text-white border-[#3D5238]'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Travelers & Duration */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5 flex items-center gap-1.5">
                  <Users size={14} />
                  <span>Jumlah Orang</span>
                </label>
                <select
                  value={travelerCount}
                  onChange={(e) => setTravelerCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-medium bg-stone-50"
                >
                  <option value={1}>1 Orang (Solo)</option>
                  <option value={2}>2 Orang (Pasangan)</option>
                  <option value={3}>3 Orang</option>
                  <option value={4}>4 Orang (Keluarga)</option>
                  <option value={6}>6 Orang (Rombongan)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5 flex items-center gap-1.5">
                  <Calendar size={14} />
                  <span>Durasi Wisata</span>
                </label>
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-medium bg-stone-50"
                >
                  <option value={1}>1 Hari (One Day Trip)</option>
                  <option value={2}>2 Hari (Weekend)</option>
                  <option value={3}>3 Hari (Long Weekend)</option>
                  <option value={5}>5 Hari (Full Week)</option>
                </select>
              </div>
            </div>

            {/* Filter by Category & District */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Kategori Utama</label>
                <select
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-medium bg-stone-50"
                >
                  <option value="all">Semua Kategori</option>
                  <option value="Kuliner">Kuliner</option>
                  <option value="Cafe">Cafe</option>
                  <option value="Museum">Museum & Sejarah</option>
                  <option value="Taman">Taman & Terbuka</option>
                  <option value="Hidden Gem">Hidden Gem</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1.5">Wilayah</label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-medium bg-stone-50"
                >
                  <option value="all">Seluruh Jakarta</option>
                  <option value="Jakarta Pusat">Jakarta Pusat</option>
                  <option value="Jakarta Selatan">Jakarta Selatan</option>
                  <option value="Jakarta Barat">Jakarta Barat</option>
                  <option value="Jakarta Utara">Jakarta Utara</option>
                  <option value="Jakarta Timur">Jakarta Timur</option>
                </select>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleSavePlan}
                className="w-full py-3 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors shadow-xs flex items-center justify-center gap-2"
              >
                <BookmarkPlus size={16} />
                <span>Simpan Rencana Budget Ini</span>
              </button>

              {saveSuccess && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2 border border-emerald-200">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{saveSuccess}</span>
                </div>
              )}
              {saveError && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-rose-50 text-rose-800 text-xs flex items-center gap-2 border border-rose-200">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Output: Breakdown & Recommendations */}
        <div className="lg:col-span-7 space-y-6">
          {/* Summary Card */}
          <div className="bg-[#FEFCF3] rounded-3xl p-6 sm:p-7 border border-[#EFE9DF] shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-stone-200/60">
              <div>
                <span className="text-xs font-semibold text-stone-500">Anggaran Rata-rata per Orang:</span>
                <div className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                  Rp {dailyBudgetPerPerson.toLocaleString('id-ID')}{' '}
                  <span className="text-xs font-medium text-stone-500">/ orang / hari</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-stone-500">Total Durasi & Peserta:</span>
                <div className="text-sm font-bold text-[#3D5238]">
                  {travelerCount} Orang • {durationDays} Hari
                </div>
              </div>
            </div>

            {/* Smart Breakdown Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
              <div className="bg-white p-3.5 rounded-2xl border border-stone-200/70 shadow-xs">
                <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1 font-medium">
                  <Train size={14} className="text-blue-600" />
                  <span>Transportasi</span>
                </div>
                <div className="text-sm sm:text-base font-bold text-stone-900">
                  Rp {transportEstimate.toLocaleString('id-ID')}
                </div>
                <div className="text-[10px] text-stone-400 mt-0.5">TJ / MRT / JakLingko</div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-stone-200/70 shadow-xs">
                <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1 font-medium">
                  <Utensils size={14} className="text-amber-600" />
                  <span>Makan & Kopi</span>
                </div>
                <div className="text-sm sm:text-base font-bold text-stone-900">
                  Rp {foodEstimate.toLocaleString('id-ID')}
                </div>
                <div className="text-[10px] text-stone-400 mt-0.5">Kuliner & Cafe</div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-stone-200/70 shadow-xs">
                <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1 font-medium">
                  <Ticket size={14} className="text-emerald-600" />
                  <span>Tiket Masuk</span>
                </div>
                <div className="text-sm sm:text-base font-bold text-stone-900">
                  Rp {ticketEstimate.toLocaleString('id-ID')}
                </div>
                <div className="text-[10px] text-stone-400 mt-0.5">Museum / Wahana</div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-stone-200/70 shadow-xs">
                <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1 font-medium">
                  <TrendingUp size={14} className="text-purple-600" />
                  <span>Cadangan</span>
                </div>
                <div className="text-sm sm:text-base font-bold text-stone-900">
                  Rp {leisureEstimate.toLocaleString('id-ID')}
                </div>
                <div className="text-[10px] text-stone-400 mt-0.5">Oleh-oleh & Belanja</div>
              </div>
            </div>

            {/* Travel Strategy Tips based on Budget */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200/70 text-xs text-stone-600 space-y-1.5">
              <div className="font-bold text-stone-800 flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#3D5238]" />
                <span>Rekomendasi Strategi untuk Anggaranmu:</span>
              </div>
              {dailyBudgetPerPerson < 75000 ? (
                <p>
                  Gunakan kartu JakLingko (Mikrotrans Rp 0) dan TransJakarta (Rp 3.500). Kunjungi destinasi gratis seperti
                  Kota Tua, Monas, Hutan Kota GBK, atau Taman Suropati. Makan di warung legendaris atau kaki lima.
                </p>
              ) : dailyBudgetPerPerson < 200000 ? (
                <p>
                  Kombinasikan MRT Jakarta dan TransJakarta untuk mobilitas cepat. Masuk museum berbayar murah (Museum
                  Nasional / Ragunan), serta santai sore di cafe lokal Cipete atau M Bloc Space.
                </p>
              ) : (
                <p>
                  Anggaranmu sangat leluasa. Nikmati specialty coffee di Senopati / Blok M, santap malam di restoran rooftop
                  menghadap gedung pencakar langit Sudirman, dan belanja santai di Grand Indonesia.
                </p>
              )}
            </div>
          </div>

          {/* Authentic Destinasi Sesuai Budget */}
          <div className="bg-white rounded-3xl p-6 border border-stone-200/70 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-stone-900 text-base">
                Destinasi yang Cocok dengan Anggaranmu ({filteredPlaces.length})
              </h3>
              <span className="text-xs text-stone-500">Pilih tempat untuk dimasukkan ke rencana</span>
            </div>

            {loadingPlaces ? (
              <div className="py-8 text-center text-xs text-stone-400">Memuat destinasi...</div>
            ) : filteredPlaces.length === 0 ? (
              <div className="text-center py-6 text-xs text-stone-500">
                Tidak ada tempat yang sesuai filter. Coba pilih 'Seluruh Jakarta' atau tambah anggaran.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {filteredPlaces.slice(0, 10).map((place) => {
                  const isChecked = selectedPlaceIds.includes(place.id);
                  return (
                    <div
                      key={place.id}
                      onClick={() => handleTogglePlace(place.id)}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        isChecked
                          ? 'bg-[#F9DFDF]/20 border-[#3D5238]'
                          : 'bg-white border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center text-white text-xs ${
                            isChecked ? 'bg-[#3D5238]' : 'border border-stone-300 bg-white'
                          }`}
                        >
                          {isChecked && <CheckCircle2 size={14} />}
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-stone-900 line-clamp-1">
                            {place.name}
                          </h4>
                          <div className="text-[11px] text-stone-500 flex items-center gap-2">
                            <span>{place.district}</span>
                            <span>•</span>
                            <span className="font-semibold text-[#3D5238]">
                              {place.priceEstimate || place.priceRange}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
                          {place.category}
                        </span>
                        <Link
                          to={`/place/${place.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-stone-400 hover:text-stone-700 text-xs"
                        >
                          Detail
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedPlaceIds.length > 0 && (
              <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
                <span className="text-xs text-stone-600 font-medium">
                  {selectedPlaceIds.length} destinasi terpilih
                </span>
                <Link
                  to="/itinerary"
                  className="px-4 py-2 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs font-semibold rounded-full flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <span>Buka di Itinerary Builder</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User's Saved Budget Plans from Firestore */}
      {user && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/70 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-stone-900">Rencana Budget Tersimpan Milikmu</h2>
              <p className="text-xs sm:text-sm text-stone-500">Tersimpan aman di akun cloud LOKA.</p>
            </div>
            <span className="text-xs bg-[#F9DFDF] text-[#3D5238] font-bold px-3 py-1 rounded-full">
              {savedPlans.length} Rencana
            </span>
          </div>

          {loadingSaved ? (
            <div className="text-center py-8 text-xs text-stone-400">Memuat rencana tersimpan...</div>
          ) : savedPlans.length === 0 ? (
            <div className="text-center py-8 text-stone-500 text-xs">
              Belum ada rencana budget yang disimpan. Klik tombol 'Simpan Rencana Budget Ini' di atas untuk menyimpan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-4 rounded-2xl border border-stone-200 hover:border-[#3D5238]/30 transition-all bg-[#FEFCF3] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-[#3D5238]">
                        Rp {plan.totalBudget.toLocaleString('id-ID')}
                      </span>
                      <button
                        onClick={() => handleDeletePlan(plan.id)}
                        className="text-stone-400 hover:text-rose-600 p-1"
                        title="Hapus Rencana"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <h4 className="text-sm font-bold text-stone-900 mb-1">{plan.title}</h4>
                    <div className="text-xs text-stone-500 mb-3">
                      {plan.travelerCount} orang • {plan.durationDays} hari • ~Rp{' '}
                      {plan.dailyBudgetPerPerson.toLocaleString('id-ID')}/org/hari
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-600 bg-white p-2.5 rounded-xl border border-stone-100">
                      <div>Transport: Rp {plan.transportEstimate.toLocaleString('id-ID')}</div>
                      <div>Makan: Rp {plan.foodEstimate.toLocaleString('id-ID')}</div>
                      <div>Tiket: Rp {plan.ticketEstimate.toLocaleString('id-ID')}</div>
                      <div>Cadangan: Rp {plan.leisureEstimate.toLocaleString('id-ID')}</div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-200/60 flex items-center justify-between text-[11px]">
                    <span className="text-stone-400">
                      {new Date(plan.createdAt).toLocaleDateString('id-ID')}
                    </span>
                    <button
                      onClick={() => {
                        setTotalBudget(plan.totalBudget);
                        setTravelerCount(plan.travelerCount);
                        setDurationDays(plan.durationDays);
                        setPlanTitle(plan.title);
                        if (plan.selectedPlaceIds) setSelectedPlaceIds(plan.selectedPlaceIds);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="font-semibold text-[#3D5238] hover:underline"
                    >
                      Gunakan Konfigurasi Ini
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
