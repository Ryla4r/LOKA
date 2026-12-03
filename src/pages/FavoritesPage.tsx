import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import { Place } from '../types';
import { PlaceCard } from '../components/common/PlaceCard';
import { SkeletonCard } from '../components/common/SkeletonCard';
import { Heart, Compass, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';

export const FavoritesPage: React.FC = () => {
  const { user } = useAuth();
  const { favorites, loading: favsLoading } = useFavorites();
  const [favoritePlaces, setFavoritePlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFavoritePlaces = async () => {
      if (favorites.length === 0) {
        setFavoritePlaces([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const placePromises = favorites.map(async (placeId) => {
          const snap = await getDoc(doc(db, 'places', placeId));
          if (snap.exists()) {
            return { id: snap.id, ...(snap.data() as Omit<Place, 'id'>) };
          }
          return null;
        });

        const results = await Promise.all(placePromises);
        setFavoritePlaces(results.filter((p): p is Place => p !== null));
      } catch (err) {
        console.error('Error fetching favorite places:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFavoritePlaces();
  }, [favorites]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red-500 flex items-center gap-1.5">
          <Heart size={14} className="fill-red-500" />
          Koleksi Pribadi
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-stone-900 mt-1">
          Tempat Favoritku
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Daftar tempat yang telah kamu tandai untuk dikunjungi kapan saja.
        </p>
      </div>

      {!user && (
        <div className="bg-[#FEFCF3] border border-stone-200 rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F9DFDF] flex items-center justify-center text-red-500 shrink-0">
              <Heart size={18} />
            </div>
            <div>
              <p className="text-xs font-bold text-stone-900">
                Kamu sedang menjelajah sebagai Tamu
              </p>
              <p className="text-[11px] text-stone-500">
                Masuk ke akunmu agar daftar favorit tersimpan permanen di cloud dan bisa dibuka di semua perangkat.
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="px-4 py-2 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <LogIn size={13} />
            Masuk
          </Link>
        </div>
      )}

      {loading || favsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : favoritePlaces.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-[#EFE9DF] shadow-xs max-w-md mx-auto my-12 space-y-4">
          <div className="w-14 h-14 bg-[#FEFCF3] border border-[#EFE9DF] rounded-2xl flex items-center justify-center mx-auto text-stone-400">
            <Heart size={22} />
          </div>
          <h3 className="text-lg font-bold text-stone-900">
            Belum Ada Tempat Favorit
          </h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Kamu belum menandai tempat apa pun. Klik ikon hati pada tempat yang kamu sukai di halaman Explore atau Home.
          </p>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white font-bold text-xs shadow-xs transition-colors"
          >
            <Compass size={14} />
            Eksplor Tempat Sekarang
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoritePlaces.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      )}
    </div>
  );
};
