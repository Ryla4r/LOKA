import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { seedInitialPlacesIfEmpty, INITIAL_JAKARTA_PLACES } from '../firebase/seed';
import { useAuth } from '../context/AuthContext';
import { Place, District, CategoryType, PriceRange, Review } from '../types';
import {
  ShieldCheck,
  Plus,
  Trash2,
  Edit,
  Star,
  MapPin,
  RefreshCw,
  Database,
  Users,
  MessageSquare,
  Heart,
  TrendingUp,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { LokaSmartConfigPanel } from '../components/admin/LokaSmartConfigPanel';

const DISTRICTS: District[] = [
  'Jakarta Pusat',
  'Jakarta Selatan',
  'Jakarta Barat',
  'Jakarta Timur',
  'Jakarta Utara',
];

const CATEGORIES: CategoryType[] = [
  'Kuliner',
  'Cafe',
  'Hidden Gem',
  'Tempat Foto',
  'Taman',
  'Museum',
  'Belanja',
  'Hiburan',
  'Keluarga',
  'Night Spot',
];

const PRICE_RANGES: PriceRange[] = [
  'Gratis',
  'Rp (< 50rb)',
  'RpRp (50rb - 100rb)',
  'RpRpRp (> 100rb)',
];

export const AdminDashboard: React.FC = () => {
  const { user, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<'places' | 'reviews' | 'seed' | 'smart'>('places');
  const [places, setPlaces] = useState<Place[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [usersCount, setUsersCount] = useState<number>(1);
  const [favoritesCount, setFavoritesCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Modal State for Create / Edit Place
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);

  // Form Fields
  const [formData, setFormData] = useState<Omit<Place, 'id'>>({
    name: '',
    category: 'Cafe',
    district: 'Jakarta Selatan',
    address: '',
    lat: -6.2088,
    lng: 106.8456,
    priceRange: 'RpRp (50rb - 100rb)',
    priceEstimate: '',
    openingHours: '10:00 - 22:00 WIB',
    phone: '',
    website: '',
    instagram: '',
    tags: [],
    facilities: [],
    photos: [],
    rating: 4.8,
    reviewCount: 1,
    popularityScore: 90,
    isHiddenGem: false,
    isViral: false,
    isTrending: false,
    description: '',
    bestTimeToVisit: '',
  });

  const [tagsInput, setTagsInput] = useState('');
  const [facilitiesInput, setFacilitiesInput] = useState('');
  const [photosInput, setPhotosInput] = useState('');
  const [savingPlace, setSavingPlace] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Places
      const placesSnap = await getDocs(collection(db, 'places'));
      const pList: Place[] = [];
      placesSnap.forEach((d) => pList.push({ id: d.id, ...(d.data() as Omit<Place, 'id'>) }));
      setPlaces(pList);

      // 2. Fetch Reviews
      const revSnap = await getDocs(collection(db, 'reviews'));
      const rList: Review[] = [];
      revSnap.forEach((d) => rList.push({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
      setReviews(rList);

      // 3. Fetch Users count
      const usersSnap = await getDocs(collection(db, 'users'));
      setUsersCount(usersSnap.size || 1);

      // 4. Fetch Favorites count
      const favsSnap = await getDocs(collection(db, 'favorites'));
      setFavoritesCount(favsSnap.size);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingPlaceId(null);
    setFormData({
      name: '',
      category: 'Cafe',
      district: 'Jakarta Selatan',
      address: '',
      lat: -6.2088,
      lng: 106.8456,
      priceRange: 'RpRp (50rb - 100rb)',
      priceEstimate: 'Rp 50.000 / orang',
      openingHours: '10:00 - 22:00 WIB',
      phone: '',
      website: '',
      instagram: '',
      tags: ['Kekinian', 'Estetik'],
      facilities: ['Wi-Fi', 'Toilet', 'Parkir'],
      photos: ['https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80'],
      rating: 4.8,
      reviewCount: 1,
      popularityScore: 90,
      isHiddenGem: false,
      isViral: true,
      isTrending: true,
      description: '',
      bestTimeToVisit: 'Sore hari menjelang sunset',
    });
    setTagsInput('Kekinian, Estetik');
    setFacilitiesInput('Wi-Fi, Toilet, Parkir');
    setPhotosInput('https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80');
    setIsModalOpen(true);
  };

  const openEditModal = (place: Place) => {
    setEditingPlaceId(place.id);
    setFormData(place);
    setTagsInput(place.tags.join(', '));
    setFacilitiesInput(place.facilities.join(', '));
    setPhotosInput(place.photos.join('\n'));
    setIsModalOpen(true);
  };

  const handleSavePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlace(true);
    try {
      const parsedTags = tagsInput.split(',').map((s) => s.trim()).filter(Boolean);
      const parsedFacilities = facilitiesInput.split(',').map((s) => s.trim()).filter(Boolean);
      const parsedPhotos = photosInput.split('\n').map((s) => s.trim()).filter(Boolean);

      const payload = {
        ...formData,
        tags: parsedTags,
        facilities: parsedFacilities,
        photos: parsedPhotos.length > 0 ? parsedPhotos : ['https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1200&q=80'],
        lat: Number(formData.lat),
        lng: Number(formData.lng),
        rating: Number(formData.rating),
        popularityScore: Number(formData.popularityScore),
        updatedAt: new Date().toISOString(),
      };

      if (editingPlaceId) {
        await updateDoc(doc(db, 'places', editingPlaceId), payload);
        setToastMsg('Tempat berhasil diperbarui di Firestore!');
      } else {
        const docRef = await addDoc(collection(db, 'places'), {
          ...payload,
          createdAt: new Date().toISOString(),
        });
        setToastMsg('Tempat baru berhasil ditambahkan ke Firestore!');
      }

      setIsModalOpen(false);
      await loadData();
      setTimeout(() => setToastMsg(''), 4000);
    } catch (err) {
      console.error('Failed to save place:', err);
      alert('Gagal menyimpan tempat. Pastikan semua field telah diisi dengan benar.');
    } finally {
      setSavingPlace(false);
    }
  };

  const handleDeletePlace = async (placeId: string, placeName: string) => {
    if (!window.confirm(`Yakin ingin menghapus "${placeName}" dari database LOKA?`)) return;
    try {
      await deleteDoc(doc(db, 'places', placeId));
      setToastMsg(`"${placeName}" berhasil dihapus.`);
      await loadData();
      setTimeout(() => setToastMsg(''), 3000);
    } catch (err) {
      console.error('Error deleting place:', err);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm('Yakin ingin menghapus review ini?')) return;
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      setToastMsg('Review berhasil dihapus.');
      await loadData();
      setTimeout(() => setToastMsg(''), 3000);
    } catch (err) {
      console.error('Error deleting review:', err);
    }
  };

  const handleSeedDatabase = async () => {
    if (!window.confirm('Aksi ini akan menyuntikkan 20+ tempat autentik Jakarta ke Firestore. Lanjutkan?')) return;
    setLoading(true);
    try {
      for (let i = 0; i < INITIAL_JAKARTA_PLACES.length; i++) {
        const p = INITIAL_JAKARTA_PLACES[i];
        const pId = `jkt-seed-${i + 1}`;
        await setDoc(doc(db, 'places', pId), {
          ...p,
          id: pId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      setToastMsg('Berhasil menyuntikkan data tempat Jakarta ke Firestore!');
      await loadData();
      setTimeout(() => setToastMsg(''), 4000);
    } catch (err) {
      console.error('Seed error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-[#F9DFDF] flex items-center justify-center text-[#3D5238] mx-auto shadow-xs">
          <ShieldCheck size={32} />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-stone-900">Portal Khusus Administrator</h1>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            Halaman ini khusus untuk pengelola LOKA guna mengelola data tempat, moderasi ulasan, dan sinkronisasi Firestore.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
          <Link
            to="/login"
            className="px-6 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold shadow-xs transition-colors"
          >
            Masuk Akun Admin
          </Link>
          <Link
            to="/"
            className="px-6 py-2.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF1EA] text-[#3D5238] text-xs font-bold mb-2">
            <ShieldCheck size={14} />
            Administrator Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            Kelola Konten & Database LOKA
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Semua perubahan langsung tersimpan dan tersinkronisasi secara real-time ke Firebase Firestore.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus size={16} />
            Tambah Tempat Baru
          </button>
          <button
            onClick={loadData}
            className="p-2.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors"
            title="Refresh Data"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="bg-[#EBF1EA] text-[#3D5238] text-xs font-bold px-4 py-3 rounded-2xl border border-[#3D5238]/30 flex items-center gap-2 animate-in fade-in">
          <Check size={16} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Tempat</span>
            <MapPin size={18} className="text-[#3D5238]" />
          </div>
          <span className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            {places.length}
          </span>
          <span className="text-[11px] text-stone-400 block mt-1">Destinasi di Firestore</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Review</span>
            <MessageSquare size={18} className="text-amber-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            {reviews.length}
          </span>
          <span className="text-[11px] text-stone-400 block mt-1">Ulasan pengguna</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Warga</span>
            <Users size={18} className="text-blue-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            {usersCount}
          </span>
          <span className="text-[11px] text-stone-400 block mt-1">Pengguna terdaftar</span>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Favorit</span>
            <Heart size={18} className="text-red-500 fill-red-500" />
          </div>
          <span className="text-2xl sm:text-3xl font-extrabold text-stone-900">
            {favoritesCount}
          </span>
          <span className="text-[11px] text-stone-400 block mt-1">Bookmarked tempat</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-2">
        <button
          onClick={() => setActiveTab('places')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'places'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Kelola Tempat ({places.length})
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'reviews'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Moderasi Ulasan ({reviews.length})
        </button>
        <button
          onClick={() => setActiveTab('seed')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'seed'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Seed & Database Sync
        </button>
        <button
          onClick={() => setActiveTab('smart')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'smart'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          LOKA Smart Config
        </button>
      </div>

      {/* TAB 1: PLACES TABLE */}
      {activeTab === 'places' && (
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FEFCF3] border-b border-stone-200 text-stone-600 font-bold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Tempat</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Wilayah</th>
                  <th className="py-3.5 px-4">Rating</th>
                  <th className="py-3.5 px-4">Harga</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {places.map((place) => (
                  <tr key={place.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="py-3 px-4 font-bold text-stone-900 flex items-center gap-3">
                      <img
                        src={place.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=100&q=80'}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover shrink-0"
                      />
                      <div>
                        <span className="block">{place.name}</span>
                        <span className="text-[10px] text-stone-400 font-normal truncate max-w-xs block">
                          {place.address}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-stone-100 font-bold text-stone-700">
                        {place.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-600">{place.district}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star size={12} className="fill-amber-500" />
                        {place.rating.toFixed(1)} ({place.reviewCount})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-stone-500">{place.priceRange}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditModal(place)}
                          className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors"
                          title="Edit"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => handleDeletePlace(place.id, place.name)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: REVIEWS MODERATION */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
          <h2 className="text-base font-bold text-stone-900">Ulasan Pengguna di Database</h2>
          {reviews.length === 0 ? (
            <p className="text-xs text-stone-500 text-center py-8">
              Belum ada ulasan yang masuk di Firestore.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-[#FEFCF3] border border-stone-200 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-stone-900">{rev.userName}</span>
                      <div className="flex items-center text-amber-500 text-xs font-bold">
                        <Star size={12} className="fill-amber-500" />
                        <span>{rev.rating}</span>
                      </div>
                      <span className="text-[10px] text-stone-400">ID Tempat: {rev.placeId}</span>
                    </div>
                    <p className="text-xs text-stone-700">{rev.comment}</p>
                    <span className="text-[10px] text-stone-400 block">{rev.createdAt}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteReview(rev.id)}
                    className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                    title="Hapus Review"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SEED & REFRESH */}
      {activeTab === 'seed' && (
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 sm:p-8 space-y-6 max-w-2xl">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F9DFDF] flex items-center justify-center text-[#3D5238] shrink-0">
              <Database size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900">Suntikkan Data Awal Autentik Jakarta</h2>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Fitur ini akan menyuntikkan 20+ destinasi nyata dan viral di Jakarta (Monas, Tebet Eco Park, M Bloc, Pantjoran PIK, Kota Tua, Pos Bloc, Sarinah, Dufan, TMII, dll) dengan koordinat GPS asli, alamat lengkap, fasilitas, foto resolusi tinggi, dan jam operasional.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#FEFCF3] border border-stone-200 text-xs text-stone-700 space-y-2">
            <p className="font-bold">Status Database Saat Ini:</p>
            <p>• {places.length} tempat tersimpan di Firestore</p>
            <p>• {reviews.length} ulasan terverifikasi</p>
          </div>

          <button
            onClick={handleSeedDatabase}
            disabled={loading}
            className="px-6 py-3 rounded-2xl bg-[#3D5238] hover:bg-[#2D3E2A] text-white font-bold text-xs shadow-md transition-colors flex items-center gap-2"
          >
            <Database size={15} />
            {loading ? 'Menyuntikkan Data...' : 'Suntikkan / Sinkronkan Data Jakarta Sekarang'}
          </button>
        </div>
      )}

      {/* TAB 4: LOKA SMART ENGINE CONFIG */}
      {activeTab === 'smart' && (
        <LokaSmartConfigPanel
          onToast={(msg) => {
            setToastMsg(msg);
            setTimeout(() => setToastMsg(''), 4000);
          }}
        />
      )}

      {/* MODAL CREATE / EDIT PLACE */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-3xl p-6 sm:p-8 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <h3 className="text-base font-bold text-stone-900">
                {editingPlaceId ? 'Edit Tempat' : 'Tambah Tempat Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePlace} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Nama Tempat *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Kategori *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as CategoryType })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Wilayah Jakarta *</label>
                  <select
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value as District })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Kisaran Harga *</label>
                  <select
                    value={formData.priceRange}
                    onChange={(e) => setFormData({ ...formData, priceRange: e.target.value as PriceRange })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  >
                    {PRICE_RANGES.map((pr) => (
                      <option key={pr} value={pr}>{pr}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Alamat Lengkap *</label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Jl. Thamrin No..."
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Latitude (GPS) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lat}
                    onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Longitude (GPS) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.lng}
                    onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Deskripsi Lengkap *</label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Jam Buka</label>
                  <input
                    type="text"
                    value={formData.openingHours}
                    onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">Instagram</label>
                  <input
                    type="text"
                    value={formData.instagram || ''}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    placeholder="@nama_akun"
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Fasilitas (Pisahkan koma)</label>
                <input
                  type="text"
                  value={facilitiesInput}
                  onChange={(e) => setFacilitiesInput(e.target.value)}
                  placeholder="Wi-Fi, Parkir, Musholla, Toilet Bersih"
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">Tags (Pisahkan koma)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Spot Foto, Estetik, Ramah Anak"
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">URL Foto (1 baris per URL)</label>
                <textarea
                  rows={2}
                  value={photosInput}
                  onChange={(e) => setPhotosInput(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={formData.isHiddenGem}
                    onChange={(e) => setFormData({ ...formData, isHiddenGem: e.target.checked })}
                    className="rounded text-[#3D5238]"
                  />
                  <span>Tandai Hidden Gem</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-stone-700">
                  <input
                    type="checkbox"
                    checked={formData.isViral}
                    onChange={(e) => setFormData({ ...formData, isViral: e.target.checked })}
                    className="rounded text-[#3D5238]"
                  />
                  <span>Tandai Lagi Viral</span>
                </label>
              </div>

              <div className="pt-4 border-t border-stone-100 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 text-xs font-bold bg-stone-100 text-stone-700 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPlace}
                  className="flex-1 py-2.5 text-xs font-bold bg-[#3D5238] hover:bg-[#2D3E2A] text-white rounded-xl shadow-xs transition-colors"
                >
                  {savingPlace ? 'Menyimpan...' : 'Simpan Tempat ke Firestore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
