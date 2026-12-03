import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { useNavigate, Link } from 'react-router-dom';
import { collection, query, where, getDocs, doc, deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { db } from '../firebase/config';
import { Itinerary, District, CategoryType, Place } from '../types';
import {
  Heart,
  CalendarDays,
  ShieldCheck,
  LogOut,
  Edit2,
  Check,
  Compass,
  Camera,
  Trash2,
  X,
  Sliders,
  CheckCircle2,
  MapPin,
  Star,
  ChevronDown,
} from 'lucide-react';

const DISTRICTS: District[] = [
  'Jakarta Selatan',
  'Jakarta Pusat',
  'Jakarta Barat',
  'Jakarta Utara',
  'Jakarta Timur',
];

const CATEGORIES: CategoryType[] = [
  'Cafe',
  'Kuliner',
  'Hidden Gem',
  'Tempat Foto',
  'Taman',
  'Museum',
  'Belanja',
  'Hiburan',
  'Keluarga',
  'Night Spot',
];

const AVATAR_SIZE = 256; // px, hasil akhir foto profil (persegi)
const MAX_AVATAR_FILE_MB = 10;

// Membaca gambar, memotong jadi persegi (center-crop), mengecilkan ke 256x256,
// lalu mengubahnya menjadi string base64 JPEG (~20-40 KB) yang aman disimpan di Firestore.
async function fileToAvatarDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Gambar tidak bisa dibaca. Coba gunakan format JPG, PNG, atau WEBP.'));
      image.src = objectUrl;
    });

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

    // Latar putih agar PNG transparan tidak jadi hitam saat jadi JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const PlaceMini: React.FC<{
  place: Place;
  isFav: boolean;
  onToggle: (id: string) => void;
}> = ({ place, isFav, onToggle }) => {
  const cover = place.photos?.[0];
  return (
    <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#FEFCF3] border border-stone-200">
      <Link to={`/place/${place.id}`} className="shrink-0">
        {cover ? (
          <img
            src={cover}
            alt={place.name}
            loading="lazy"
            className="w-14 h-14 rounded-xl object-cover bg-stone-200"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden'; }}
          />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-[#EBF1EA] text-[#3D5238] flex items-center justify-center">
            <MapPin size={18} />
          </div>
        )}
      </Link>
      <Link to={`/place/${place.id}`} className="min-w-0 flex-1">
        <h4 className="text-xs font-bold text-stone-900 truncate hover:underline">{place.name}</h4>
        <p className="text-[11px] text-stone-500 truncate">{place.category} • {place.district}</p>
        {place.rating > 0 && (
          <p className="text-[11px] font-semibold text-stone-700 flex items-center gap-1 mt-0.5">
            <Star size={11} className="text-amber-500 fill-amber-500" />
            {place.rating.toFixed(1)}
          </p>
        )}
      </Link>
      <button
        onClick={() => onToggle(place.id)}
        className="p-2 rounded-full hover:bg-red-50 transition-colors shrink-0"
        title={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
        aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
      >
        <Heart size={16} className={isFav ? 'text-red-500 fill-red-500' : 'text-stone-400'} />
      </button>
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, isAdmin, logout, refreshProfile } = useAuth();
  const { favorites, isFavorite, toggleFavorite } = useFavorites();

  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [expandedItinerary, setExpandedItinerary] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [savingName, setSavingName] = useState(false);

  // Avatar Modal State
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 3000);
  };

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // Preview foto: dibuat sekali per file & dibersihkan, bukan setiap render
  const avatarPreview = useMemo(() => (avatarFile ? URL.createObjectURL(avatarFile) : ''), [avatarFile]);
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);

  const closeAvatarModal = () => {
    setIsAvatarModalOpen(false);
    setAvatarFile(null);
    setAvatarError('');
  };

  // User Preference State
  const [preferredDistrict, setPreferredDistrict] = useState<string>('Jakarta Selatan');
  const [preferredCategory, setPreferredCategory] = useState<string>('Cafe');
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setNewName(profile?.displayName || user.displayName || '');

    // Fetch user profile preferences and itineraries from Firestore
    const fetchUserData = async () => {
      try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          if (data.preferredDistrict) setPreferredDistrict(data.preferredDistrict);
          if (data.preferredCategory) setPreferredCategory(data.preferredCategory);
        }

        const q = query(collection(db, 'itineraries'), where('userId', '==', user.uid));
        const snap = await getDocs(q);
        const list: Itinerary[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Itinerary, 'id'>) }));
        setItineraries(list);
      } catch (err) {
        console.warn('Error fetching user profile data:', err);
      }
    };

    fetchUserData();
  }, [user]);

  // Ambil data tempat dari koleksi 'places' (sama seperti FavoritesPage) untuk favorit & rekomendasi
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const fetchPlaces = async () => {
      try {
        const snap = await getDocs(collection(db, 'places'));
        const list: Place[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Place, 'id'>) }));
        if (!cancelled) setPlaces(list);
      } catch (err) {
        console.warn('Error fetching places for profile:', err);
      } finally {
        if (!cancelled) setPlacesLoading(false);
      }
    };
    fetchPlaces();
    return () => { cancelled = true; };
  }, [user]);

  const favoritePlaces = useMemo(
    () => favorites.map((id) => places.find((p) => p.id === id)).filter((p): p is Place => Boolean(p)),
    [favorites, places]
  );

  // Rekomendasi mengikuti pilihan dropdown secara langsung (sebelum disimpan sekalipun)
  const recommendations = useMemo(() => {
    const exact = places.filter((p) => p.district === preferredDistrict && p.category === preferredCategory);
    const pool = exact.length > 0
      ? exact
      : places.filter((p) => p.district === preferredDistrict || p.category === preferredCategory);
    return {
      isExact: exact.length > 0,
      items: [...pool].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4),
    };
  }, [places, preferredDistrict, preferredCategory]);

  const sortedItineraries = useMemo(
    () => [...itineraries].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [itineraries]
  );

  const handleToggleFavorite = async (placeId: string) => {
    const nowFavorite = await toggleFavorite(placeId);
    showToast(nowFavorite ? 'Ditambahkan ke favorit.' : 'Dihapus dari favorit.');
  };

  const handleUpdateName = async () => {
    if (!user || !newName.trim()) return;
    setSavingName(true);
    try {
      await updateProfile(user, { displayName: newName.trim() });
      // merge: true penting! Tanpa ini seluruh dokumen user (role, email, foto, preferensi) tertimpa.
      await setDoc(doc(db, 'users', user.uid), {
        displayName: newName.trim(),
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      await refreshProfile();
      setEditingName(false);
      showToast('Nama profil berhasil diperbarui.');
    } catch (err) {
      console.error('Error updating name:', err);
      showToast('Gagal memperbarui nama. Coba lagi.');
    } finally {
      setSavingName(false);
    }
  };

  const handleSelectAvatar = async () => {
    if (!user || !avatarFile) return;
    setAvatarError('');

    if (!avatarFile.type.startsWith('image/')) {
      setAvatarError('File yang dipilih bukan gambar.');
      return;
    }
    if (avatarFile.size > MAX_AVATAR_FILE_MB * 1024 * 1024) {
      setAvatarError(`Ukuran foto maksimal ${MAX_AVATAR_FILE_MB} MB.`);
      return;
    }

    setSavingAvatar(true);
    try {
      // Foto dikecilkan di browser lalu disimpan sebagai teks di Firestore (tanpa Firebase Storage).
      const photoURL = await fileToAvatarDataUrl(avatarFile);

      // Catatan: sengaja TIDAK memakai updateProfile() dari Firebase Auth,
      // karena photoURL di Auth tidak cocok untuk data base64 yang panjang.
      await setDoc(doc(db, 'users', user.uid), {
        photoURL,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      await refreshProfile();

      closeAvatarModal();
      showToast('Foto profil berhasil diperbarui.');
    } catch (err: any) {
      console.error('Error saving profile photo:', err);
      setAvatarError(err?.message || 'Foto gagal disimpan. Coba lagi.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setSavingAvatar(true);
    setAvatarError('');
    try {
      await setDoc(doc(db, 'users', user.uid), {
        photoURL: '',
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      await refreshProfile();
      closeAvatarModal();
      showToast('Foto profil dihapus.');
    } catch (err: any) {
      console.error('Error removing profile photo:', err);
      setAvatarError('Foto gagal dihapus. Coba lagi.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleSavePreferences = async () => {
    if (!user) return;
    setSavingPreferences(true);
    try {
      await setDoc(doc(db, 'users', user.uid), {
        preferredDistrict,
        preferredCategory,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      showToast('Preferensi jelajah Jakarta berhasil disimpan.');
    } catch (err) {
      console.error('Error saving preferences:', err);
      showToast('Gagal menyimpan preferensi. Coba lagi.');
    } finally {
      setSavingPreferences(false);
    }
  };

  const handleDeleteItinerary = async (itineraryId: string) => {
    if (!window.confirm('Yakin ingin menghapus rencana perjalanan ini dari akunmu?')) return;
    try {
      const itineraryRef = doc(db, 'itineraries', itineraryId);
      const itinerarySnap = await getDoc(itineraryRef);
      if (!itinerarySnap.exists() || itinerarySnap.data().userId !== user?.uid) {
        alert('Rencana tidak ditemukan atau bukan milik akunmu.'); return;
      }
      await deleteDoc(itineraryRef);
      setItineraries((prev) => prev.filter((itn) => itn.id !== itineraryId));
      showToast('Rencana perjalanan berhasil dihapus.');
    } catch (err) {
      console.error('Error deleting itinerary:', err);
      showToast('Gagal menghapus rencana. Coba lagi.');
    }
  };

  if (!user) return null;

  // Foto buatan sendiri (Firestore) diprioritaskan; '' berarti foto sengaja dihapus.
  const currentPhoto = (profile?.photoURL ?? user.photoURL) || '';
  const profileInitial = (profile?.displayName || user.displayName || user.email || 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="bg-[#EBF1EA] text-[#3D5238] text-xs font-bold px-4 py-3 rounded-2xl border border-[#3D5238]/30 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 size={16} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-md flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          {/* Avatar with Click-to-Edit Trigger */}
          <div className="relative group">
            {currentPhoto ? (
              <img src={currentPhoto} alt="Foto Profil" className="w-24 h-24 rounded-full object-cover border-4 border-[#F9DFDF] shadow-sm" />
            ) : (
              <div aria-label="Inisial profil" className="w-24 h-24 rounded-full border-4 border-[#F9DFDF] shadow-sm bg-[#EBF1EA] text-[#3D5238] flex items-center justify-center text-3xl font-bold">{profileInitial}</div>
            )}
            <button
              onClick={() => setIsAvatarModalOpen(true)}
              className="absolute inset-0 rounded-full bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              title="Ubah Foto Profil Baru"
            >
              <Camera size={18} />
              <span className="text-[9px] font-bold mt-0.5">Ubah</span>
            </button>
            {isAdmin && (
              <span className="absolute -bottom-1 -right-1 bg-[#3D5238] text-white p-1 rounded-full shadow-xs" title="Akun Administrator">
                <ShieldCheck size={16} />
              </span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              {editingName ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleUpdateName();
                      if (e.key === 'Escape') { setEditingName(false); setNewName(profile?.displayName || user.displayName || ''); }
                    }}
                    maxLength={40}
                    autoFocus
                    className="bg-[#FEFCF3] border border-stone-300 rounded-xl px-2.5 py-1 text-sm font-bold text-stone-900 focus:outline-none"
                  />
                  <button
                    onClick={handleUpdateName}
                    disabled={savingName || !newName.trim()}
                    className="p-1.5 bg-[#3D5238] hover:bg-[#2D3E2A] text-white rounded-xl transition-colors disabled:opacity-50"
                    title="Simpan nama"
                  >
                    <Check size={14} />
                  </button>
                  <button
                    onClick={() => { setEditingName(false); setNewName(profile?.displayName || user.displayName || ''); }}
                    className="p-1.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-xl transition-colors"
                    title="Batal"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-bold text-stone-900">
                    {profile?.displayName || user.displayName || 'Warga LOKA'}
                  </h1>
                  <button
                    onClick={() => setEditingName(true)}
                    className="text-stone-400 hover:text-stone-700 p-1"
                    title="Ubah Nama"
                  >
                    <Edit2 size={14} />
                  </button>
                </>
              )}
            </div>

            <p className="text-xs text-stone-500">{user.email}</p>
            <div className="pt-2 flex flex-wrap gap-2 justify-center sm:justify-start">
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#FEFCF3] text-stone-700 border border-[#EFE9DF] flex items-center gap-1.5">
                <Heart size={12} className="text-red-500 fill-red-500" />
                <span>{favorites.length} Tempat Favorit</span>
              </span>
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#FEFCF3] text-stone-700 border border-[#EFE9DF] flex items-center gap-1.5">
                <CalendarDays size={12} className="text-[#3D5238]" />
                <span>{itineraries.length} Rencana Jalan</span>
              </span>
              {isAdmin && (
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#EBF1EA] text-[#3D5238] border border-[#3D5238]/20">
                  Administrator
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
          <button
            onClick={() => setIsAvatarModalOpen(true)}
            className="px-4 py-2 rounded-full border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
          >
            <Camera size={14} />
            Ubah Foto Profil
          </button>
          {isAdmin && (
            <Link
              to="/admin"
              className="px-5 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold text-center flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <ShieldCheck size={15} />
              Admin Portal
            </Link>
          )}
          <button
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="px-5 py-2.5 rounded-full bg-stone-100 hover:bg-red-50 text-stone-700 hover:text-red-600 text-xs font-bold text-center flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut size={15} />
            Keluar
          </button>
        </div>
      </div>

      {/* User Preferences Card */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <Sliders size={16} className="text-[#3D5238]" />
            <h2 className="text-sm font-bold text-stone-900">Preferensi Jelajah Jakarta</h2>
          </div>
          <button
            onClick={handleSavePreferences}
            disabled={savingPreferences}
            className="text-xs font-bold text-white bg-[#3D5238] hover:bg-[#2D3E2A] px-4 py-1.5 rounded-full shadow-2xs transition-colors disabled:opacity-50"
          >
            {savingPreferences ? 'Menyimpan...' : 'Simpan Preferensi'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-700">Wilayah Favorit Utama:</label>
            <select
              value={preferredDistrict}
              onChange={(e) => setPreferredDistrict(e.target.value)}
              className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-700">Kategori Tempat Favorit:</label>
            <select
              value={preferredCategory}
              onChange={(e) => setPreferredCategory(e.target.value)}
              className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100 space-y-3">
          <h3 className="text-xs font-bold text-stone-900">
            Rekomendasi untukmu: {preferredCategory} di {preferredDistrict}
          </h3>

          {placesLoading ? (
            <p className="text-xs text-stone-500">Memuat rekomendasi...</p>
          ) : recommendations.items.length === 0 ? (
            <p className="text-xs text-stone-500">
              Belum ada tempat yang cocok dengan preferensi ini. Coba pilihan lain atau cari langsung di Explore.
            </p>
          ) : (
            <>
              {!recommendations.isExact && (
                <p className="text-[11px] text-stone-500">
                  Belum ada yang cocok persis, jadi ini tempat terdekat dengan preferensimu.
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recommendations.items.map((place) => (
                  <PlaceMini
                    key={place.id}
                    place={place}
                    isFav={isFavorite(place.id)}
                    onToggle={handleToggleFavorite}
                  />
                ))}
              </div>
            </>
          )}

          <Link
            to="/explore"
            className="w-full py-2.5 rounded-xl bg-[#EBF1EA] hover:bg-[#DCE7DA] text-[#3D5238] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Compass size={14} />
            Cari lebih banyak di Explore
          </Link>
        </div>
      </div>

      {/* Profile Sections: Itineraries & Favorites */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Saved Itineraries */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <CalendarDays size={16} className="text-[#3D5238]" />
              Rencana Perjalanan ({itineraries.length})
            </h2>
            <Link
              to="/itinerary"
              className="text-xs font-bold text-[#3D5238] hover:underline"
            >
              + Buat Baru
            </Link>
          </div>

          {itineraries.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-xs text-stone-500">
                Kamu belum memiliki itinerary yang tersimpan di Firestore.
              </p>
              <Link
                to="/itinerary"
                className="inline-block text-xs font-bold px-4 py-2 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white shadow-xs transition-colors"
              >
                Rancang Rute Sekarang
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedItineraries.map((itn) => {
                const isOpen = expandedItinerary === itn.id;
                return (
                  <div
                    key={itn.id}
                    className="p-4 rounded-2xl bg-[#FEFCF3] border border-stone-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-stone-900">{itn.title}</h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-stone-600 border border-stone-200 shrink-0">
                        {itn.duration}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Area: {itn.district} • Budget: {itn.budget}
                      {itn.createdAt && ` • Dibuat ${new Date(itn.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                    </p>

                    {isOpen && (
                      <ol className="space-y-1.5 pt-2">
                        {(itn.items || []).map((item, idx) => (
                          <li key={`${item.placeId}-${idx}`} className="flex items-start gap-2 text-[11px]">
                            <span className="shrink-0 font-bold text-[#3D5238] w-16">{item.time}</span>
                            <div className="min-w-0">
                              <Link to={`/place/${item.placeId}`} className="font-bold text-stone-900 hover:underline">
                                {item.placeName}
                              </Link>
                              <p className="text-stone-500">{item.activity}</p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-stone-200/60">
                      <button
                        onClick={() => setExpandedItinerary(isOpen ? null : itn.id)}
                        className="text-[11px] text-stone-600 font-medium flex items-center gap-1 hover:text-stone-900"
                        aria-expanded={isOpen}
                      >
                        {itn.items?.length || 0} Tempat Terjadwal
                        <ChevronDown size={13} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      <div className="flex items-center gap-2">
                        <Link
                          to="/itinerary"
                          className="text-xs font-bold text-[#3D5238] hover:underline"
                        >
                          Buka Rencana →
                        </Link>
                        <button
                          onClick={() => handleDeleteItinerary(itn.id)}
                          className="p-1 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                          title="Hapus Rencana"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Favorite places summary */}
        <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Heart size={16} className="text-red-500 fill-red-500" />
              Tempat Favorit ({favorites.length})
            </h2>
            <Link
              to="/favorites"
              className="text-xs font-bold text-stone-700 hover:text-stone-950"
            >
              Lihat Semua
            </Link>
          </div>

          {favorites.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-xs text-stone-500">
                Belum ada tempat yang disimpan ke favorit.
              </p>
              <Link
                to="/explore"
                className="inline-block text-xs font-bold px-4 py-2 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white shadow-xs transition-colors"
              >
                Cari Tempat Seru
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {placesLoading ? (
                <p className="text-xs text-stone-500">Memuat tempat favoritmu...</p>
              ) : favoritePlaces.length === 0 ? (
                <p className="text-xs text-stone-500">
                  Kamu punya {favorites.length} favorit, tapi detail tempatnya belum bisa dimuat.
                </p>
              ) : (
                favoritePlaces.slice(0, 4).map((place) => (
                  <PlaceMini
                    key={place.id}
                    place={place}
                    isFav={isFavorite(place.id)}
                    onToggle={handleToggleFavorite}
                  />
                ))
              )}
              <div className="pt-1">
                <Link
                  to="/favorites"
                  className="w-full py-2.5 rounded-xl bg-stone-100 hover:bg-[#F9DFDF]/50 text-stone-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Compass size={14} />
                  {favoritePlaces.length > 4
                    ? `Lihat ${favoritePlaces.length - 4} favorit lainnya`
                    : 'Buka Halaman Koleksi Favorit'}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Profile photo upload modal */}
      {isAvatarModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs" onClick={() => !savingAvatar && closeAvatarModal()}>
          <div className="bg-white w-full max-w-md rounded-3xl p-6 space-y-5 shadow-2xl border border-stone-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-stone-900">Ubah Foto Profil</h3>
                <p className="text-xs text-stone-500 mt-1">Pilih gambar dari galeri atau file di perangkatmu.</p>
              </div>
              <button onClick={closeAvatarModal} disabled={savingAvatar} className="p-1 rounded-full text-stone-400 hover:text-stone-700" aria-label="Tutup"><X size={18}/></button>
            </div>
            <label className="block border-2 border-dashed border-stone-300 rounded-2xl p-6 text-center cursor-pointer hover:border-[#3D5238] transition-colors">
              <Camera size={28} className="mx-auto text-[#3D5238] mb-2"/>
              <span className="block text-sm font-bold text-stone-800">Pilih foto</span>
              <span className="block text-xs text-stone-500 mt-1">PNG, JPG, WEBP • maksimal {MAX_AVATAR_FILE_MB} MB</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => { setAvatarFile(e.target.files?.[0] || null); setAvatarError(''); e.target.value = ''; }}
              />
            </label>
            {avatarFile && <p className="text-xs text-stone-700 text-center">File dipilih: <strong>{avatarFile.name}</strong></p>}
            {avatarPreview && <div className="flex justify-center"><img src={avatarPreview} alt="Preview foto" className="w-24 h-24 rounded-full object-cover border-4 border-[#F9DFDF]"/></div>}
            {avatarError && <p className="text-xs font-semibold text-red-600 text-center" role="alert">{avatarError}</p>}
            <div className="flex gap-2">
              <button onClick={closeAvatarModal} disabled={savingAvatar} className="flex-1 px-4 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs disabled:opacity-50">Batal</button>
              <button onClick={handleSelectAvatar} disabled={!avatarFile || savingAvatar} className="flex-1 px-4 py-2 rounded-xl bg-[#3D5238] text-white font-bold text-xs disabled:opacity-50">{savingAvatar ? 'Menyimpan...' : 'Simpan Foto'}</button>
            </div>
            {currentPhoto && (
              <button onClick={handleRemoveAvatar} disabled={savingAvatar} className="w-full text-xs font-bold text-red-500 hover:text-red-600 disabled:opacity-50">
                Hapus foto profil saat ini
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};