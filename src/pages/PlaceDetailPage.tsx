import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  updateDoc,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { Place, Review } from '../types';
import { useAuth } from '../context/AuthContext';
import { useFavorites } from '../context/FavoritesContext';
import {
  Star,
  MapPin,
  Heart,
  Share2,
  Sparkles,
  ExternalLink,
  Clock,
  Phone,
  Instagram,
  Globe,
  CheckCircle2,
  MessageSquare,
  ArrowLeft,
  Send,
  AlertCircle,
  Compass,
  CalendarDays,
  Train,
  GitCompare,
  Wallet,
} from 'lucide-react';
import { findNearestTransit } from '../data/transitData';

export const PlaceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [place, setPlace] = useState<Place | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Add review form state
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchPlaceAndReviews = async () => {
      setLoading(true);
      try {
        const placeRef = doc(db, 'places', id);
        const placeSnap = await getDoc(placeRef);

        if (placeSnap.exists()) {
          setPlace({ id: placeSnap.id, ...(placeSnap.data() as Omit<Place, 'id'>) });
        }

        // Fetch reviews for this place from Firestore
        const revQuery = query(
          collection(db, 'reviews'),
          where('placeId', '==', id)
        );
        const revSnap = await getDocs(revQuery);
        const revList: Review[] = [];
        revSnap.forEach((d) => {
          revList.push({ id: d.id, ...(d.data() as Omit<Review, 'id'>) });
        });

        // Sort client-side by date descending
        revList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setReviews(revList);
      } catch (err) {
        console.error('Error fetching place details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPlaceAndReviews();
  }, [id]);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: place?.name || 'LOKA',
          text: `Cek tempat menarik di Jakarta ini: ${place?.name} (${place?.district})`,
          url: window.location.href,
        });
      } catch {
        // Fallback to clipboard
        navigator.clipboard.writeText(window.location.href);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (!newComment.trim() || !place) return;

    setSubmittingReview(true);
    try {
      const reviewPayload: Omit<Review, 'id'> = {
        placeId: place.id,
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Warga LOKA',
        userPhoto: profile?.photoURL || user.photoURL || undefined,
        rating: Number(newRating),
        comment: newComment.trim(),
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'reviews'), reviewPayload);
      const createdReview: Review = { id: docRef.id, ...reviewPayload };

      const updatedReviews = [createdReview, ...reviews];
      setReviews(updatedReviews);

      // Recompute real average rating for this place
      const totalRatings = updatedReviews.reduce((sum, r) => sum + r.rating, 0);
      const calculatedRating = Number((totalRatings / updatedReviews.length).toFixed(1));
      const calculatedReviewCount = updatedReviews.length;

      // Update place document in Firestore
      await updateDoc(doc(db, 'places', place.id), {
        rating: calculatedRating,
        reviewCount: calculatedReviewCount,
        updatedAt: new Date().toISOString(),
      });

      setPlace((prev) =>
        prev
          ? {
              ...prev,
              rating: calculatedRating,
              reviewCount: calculatedReviewCount,
            }
          : null
      );

      setNewComment('');
      setReviewSuccessMsg('Ulasanmu berhasil dikirim dan rating tempat telah diperbarui!');
      setTimeout(() => setReviewSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-6">
        <div className="h-8 bg-stone-200 rounded-full w-1/3" />
        <div className="h-96 bg-stone-200 rounded-3xl w-full" />
        <div className="grid grid-cols-3 gap-6">
          <div className="h-32 bg-stone-200 rounded-2xl col-span-2" />
          <div className="h-32 bg-stone-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 bg-[#FEFCF3] border border-[#EFE9DF] rounded-2xl flex items-center justify-center mx-auto text-[#3D5238]">
          <Compass size={24} />
        </div>
        <h2 className="text-2xl font-bold text-stone-900">Tempat Tidak Ditemukan</h2>
        <p className="text-sm text-stone-500">
          Destinasi yang kamu cari mungkin telah dihapus atau URL salah.
        </p>
        <Link
          to="/explore"
          className="inline-block px-6 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white font-semibold text-xs transition-colors shadow-xs"
        >
          Kembali ke Explore
        </Link>
      </div>
    );
  }

  const fav = isFavorite(place.id);
  const photos = place.photos && place.photos.length > 0 ? place.photos : ['https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1200&q=80'];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 pb-20">
      {/* Top Navigation & Action Buttons */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-stone-900 px-3 py-1.5 rounded-full bg-white border border-stone-200 transition-colors shadow-xs"
        >
          <ArrowLeft size={14} />
          Kembali
        </button>

        <div className="flex items-center gap-2">
          {/* Share Button */}
          <button
            onClick={handleShare}
            className="p-2.5 rounded-full bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 transition-colors shadow-xs"
            title="Bagikan Tempat"
          >
            <Share2 size={16} />
          </button>

          {/* Favorite Button */}
          <button
            onClick={() => toggleFavorite(place.id)}
            className={`p-2.5 rounded-full border transition-all shadow-xs ${
              fav
                ? 'bg-red-500 text-white border-red-500'
                : 'bg-white text-stone-700 border-stone-200 hover:text-red-500'
            }`}
            title={fav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          >
            <Heart size={16} className={fav ? 'fill-white' : ''} />
          </button>

          {/* Tanya LOKA AI CTA */}
          <Link
            to={`/ai?ask=${encodeURIComponent(`Ceritakan lebih lengkap tentang ${place.name} di ${place.district}, apa yang menarik di sana?`)}`}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F9DFDF] hover:bg-[#f6d0d0] text-stone-900 text-xs font-semibold shadow-xs transition-colors"
          >
            <Sparkles size={14} className="text-[#3D5238]" />
            Tanya LOKA AI
          </Link>
        </div>
      </div>

      {copiedLink && (
        <div className="bg-[#EBF1EA] text-[#3D5238] text-xs font-semibold px-4 py-2 rounded-2xl border border-[#3D5238]/20 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 size={15} />
          Link berhasil disalin ke clipboard!
        </div>
      )}

      {/* PHOTO GALLERY */}
      <div className="space-y-3">
        <div className="relative h-72 sm:h-96 md:h-[480px] rounded-3xl overflow-hidden bg-stone-100 shadow-lg border border-stone-200/80">
          <img
            src={photos[activePhotoIdx]}
            alt={place.name}
            className="w-full h-full object-cover transition-all duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Overlay Place Title & Category */}
          <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                <span className="bg-white/95 text-stone-900 text-xs font-semibold px-3 py-1 rounded-full shadow-xs">
                  {place.category}
                </span>
                {place.isHiddenGem && (
                  <span className="bg-[#3D5238] text-white text-xs font-medium px-3 py-1 rounded-full shadow-xs flex items-center gap-1">
                    <Sparkles size={12} />
                    Hidden Gem
                  </span>
                )}
                {place.isViral && (
                  <span className="bg-[#F9DFDF] text-[#3D5238] text-xs font-semibold px-3 py-1 rounded-full shadow-xs border border-[#F3C5C5]/40">
                    Viral di Jakarta
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                {place.name}
              </h1>
              <p className="text-xs sm:text-sm text-stone-200 flex items-center gap-1.5 mt-1">
                <MapPin size={14} className="text-[#F9DFDF]" />
                {place.district} — {place.address}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold shadow-md transition-colors flex items-center gap-1.5"
              >
                <ExternalLink size={14} />
                Petunjuk Arah
              </a>
              <Link
                to={`/itinerary?addPlaceId=${place.id}`}
                className="px-4 py-2.5 rounded-full bg-white/95 hover:bg-white text-stone-800 text-xs font-bold shadow-md transition-colors flex items-center gap-1.5"
              >
                <CalendarDays size={14} className="text-[#3D5238]" />
                Rencanakan Trip
              </Link>
            </div>
          </div>
        </div>

        {/* Thumbnail Selector if multiple photos */}
        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {photos.map((pUrl, idx) => (
              <button
                key={idx}
                onClick={() => setActivePhotoIdx(idx)}
                className={`relative w-20 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                  activePhotoIdx === idx ? 'border-[#4E6548] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={pUrl} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* DETAIL CONTENT & SIDEBAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Details (Col 2) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Quick Metrics Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/80 shadow-xs grid grid-cols-3 gap-2 text-center">
            <div className="border-r border-stone-100">
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block">
                Rating
              </span>
              <div className="mt-1 flex items-center justify-center gap-1 text-base sm:text-lg font-extrabold text-stone-900">
                <Star size={17} className="fill-amber-500 text-amber-500" />
                <span>{place.rating.toFixed(1)}</span>
                <span className="text-xs text-stone-400 font-normal">({place.reviewCount})</span>
              </div>
            </div>

            <div className="border-r border-stone-100">
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block">
                Harga
              </span>
              <span className="mt-1 text-sm sm:text-base font-bold text-stone-900 block truncate px-1">
                {place.priceRange}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block">
                Jam Buka
              </span>
              <span className="mt-1 text-xs sm:text-sm font-bold text-stone-900 block truncate px-1">
                {place.openingHours.split('(')[0].trim()}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-stone-900">Tentang Tempat Ini</h2>
            <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
              {place.description}
            </p>

            {place.bestTimeToVisit && (
              <div className="mt-4 p-4 rounded-2xl bg-[#FEFCF3] border border-stone-200 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-[#F9DFDF] text-[#4E6548] shrink-0">
                  <Clock size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-900">Waktu Terbaik Berkunjung</h4>
                  <p className="text-xs text-stone-600 mt-0.5">{place.bestTimeToVisit}</p>
                </div>
              </div>
            )}
          </div>

          {/* Facilities & Tags */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-5">
            <div>
              <h2 className="text-lg font-bold text-stone-900 mb-3">Fasilitas Tersedia</h2>
              <div className="flex flex-wrap gap-2">
                {place.facilities.map((fac, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 bg-[#EBF1EA] text-[#4E6548] text-xs font-semibold px-3 py-1.5 rounded-full"
                  >
                    <CheckCircle2 size={13} />
                    {fac}
                  </span>
                ))}
              </div>
            </div>

            {place.tags && place.tags.length > 0 && (
              <div className="pt-4 border-t border-stone-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
                  Tags & Karakteristik
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {place.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-xs bg-stone-100 text-stone-700 px-3 py-1 rounded-xl font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* REVIEWS SECTION */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <MessageSquare size={18} className="text-[#4E6548]" />
                <h2 className="text-lg font-bold text-stone-900">Ulasan Pengunjung ({reviews.length})</h2>
              </div>
              <div className="flex items-center gap-1 text-sm font-bold text-stone-900">
                <Star size={16} className="fill-amber-500 text-amber-500" />
                <span>{place.rating.toFixed(1)} / 5.0</span>
              </div>
            </div>

            {reviewSuccessMsg && (
              <div className="bg-[#EBF1EA] text-[#4E6548] text-xs font-bold p-3.5 rounded-2xl flex items-center gap-2">
                <CheckCircle2 size={16} />
                {reviewSuccessMsg}
              </div>
            )}

            {/* Add Review Form */}
            <form onSubmit={handleAddReview} className="bg-[#FEFCF3] rounded-2xl p-4 sm:p-5 border border-stone-200 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                Tulis Ulasan & Beri Rating
              </h3>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-700">Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        size={20}
                        className={
                          star <= newRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300'
                        }
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-amber-600 ml-1">
                  {newRating} dari 5 Bintang
                </span>
              </div>

              <div>
                <textarea
                  rows={3}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={
                    user
                      ? 'Ceritakan pengalamanmu saat berkunjung ke tempat ini...'
                      : 'Silakan masuk terlebih dahulu untuk menulis ulasan.'
                  }
                  disabled={!user || submittingReview}
                  className="w-full bg-white border border-stone-200 rounded-xl p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#4E6548]/30"
                />
              </div>

              <div className="flex items-center justify-between">
                {!user ? (
                  <p className="text-xs text-stone-500">
                    <Link to="/login" className="font-bold text-[#4E6548] underline">
                      Masuk sekarang
                    </Link>{' '}
                    untuk memberikan ulasan.
                  </p>
                ) : (
                  <span className="text-xs text-stone-500">
                    Posting sebagai <strong>{profile?.displayName || user.displayName || 'Warga'}</strong>
                  </span>
                )}

                <button
                  type="submit"
                  disabled={!user || submittingReview || !newComment.trim()}
                  className="px-5 py-2.5 rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white text-xs font-bold transition-colors disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
                >
                  <Send size={13} />
                  {submittingReview ? 'Mengirim...' : 'Kirim Ulasan'}
                </button>
              </div>
            </form>

            {/* Reviews List */}
            {reviews.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-6">
                Belum ada ulasan untuk tempat ini. Jadilah yang pertama memberikan ulasan!
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-white border border-stone-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img
                          src={rev.userPhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                          alt={rev.userName}
                          className="w-7 h-7 rounded-full object-cover border border-stone-200"
                        />
                        <span className="text-xs font-bold text-stone-900">{rev.userName}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                        <Star size={12} className="fill-amber-500" />
                        <span>{rev.rating}</span>
                      </div>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed pl-9">
                      {rev.comment}
                    </p>
                    <p className="text-[10px] text-stone-400 pl-9">
                      {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' }) : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info Card (Col 1) */}
        <aside className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-5 sticky top-24">
            <h3 className="text-sm font-bold text-stone-900 pb-3 border-b border-stone-100">
              Informasi Praktis
            </h3>

            {/* Address */}
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block">
                Alamat Lengkap
              </span>
              <p className="text-xs text-stone-700 leading-relaxed font-medium">
                {place.address}
              </p>
            </div>

            {/* Estimasi Biaya */}
            {place.priceEstimate && (
              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block">
                  Estimasi Biaya
                </span>
                <p className="text-xs text-stone-700 font-medium">
                  {place.priceEstimate}
                </p>
              </div>
            )}

            {/* Social & Contact */}
            <div className="space-y-2 pt-2 border-t border-stone-100">
              {place.instagram && (
                <div className="flex items-center gap-2 text-xs text-stone-600">
                  <Instagram size={14} className="text-pink-600 shrink-0" />
                  <span className="font-medium">{place.instagram}</span>
                </div>
              )}
              {place.phone && (
                <div className="flex items-center gap-2 text-xs text-stone-600">
                  <Phone size={14} className="text-[#3D5238] shrink-0" />
                  <span className="font-medium">{place.phone}</span>
                </div>
              )}
              {place.website && (
                <div className="flex items-center gap-2 text-xs text-stone-600 truncate">
                  <Globe size={14} className="text-blue-600 shrink-0" />
                  <a
                    href={place.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-stone-700 hover:text-stone-950 underline truncate"
                  >
                    {place.website.replace('https://', '')}
                  </a>
                </div>
              )}
            </div>

            {/* Nearest Transit Hub */}
            {(() => {
              const transit = findNearestTransit(place.lat, place.lng);
              return (
                <div className="bg-[#FEFCF3] rounded-2xl p-3.5 border border-[#EFE9DF] space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
                    <Train size={14} className="text-[#3D5238]" />
                    <span>Akses Transit Terdekat</span>
                  </div>
                  <div className="text-xs font-semibold text-[#3D5238]">
                    {transit.station.name} ({transit.station.type})
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Jarak: {transit.distanceKm} km • Sekitar {transit.walkMinutes} menit jalan kaki ({transit.rideMinutes} menit ojol)
                  </div>
                  <Link
                    to="/transport"
                    className="inline-block text-[10px] font-semibold text-[#3D5238] hover:underline pt-0.5"
                  >
                    Buka Panduan Rute & Tiket &rarr;
                  </Link>
                </div>
              );
            })()}

            {/* Petunjuk Arah Navigation CTA & Itinerary */}
            <div className="pt-2 space-y-2">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-2xl bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <ExternalLink size={14} />
                Buka Petunjuk Arah (GPS)
              </a>
              <Link
                to={`/itinerary?addPlaceId=${place.id}`}
                className="w-full py-2.5 rounded-2xl bg-[#FEFCF3] hover:bg-[#F9DFDF]/50 text-stone-800 border border-stone-200 text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <CalendarDays size={14} className="text-[#3D5238]" />
                Tambah ke Rencana Jalan
              </Link>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to={`/compare?places=${place.id}`}
                  className="py-2 text-center text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition-colors flex items-center justify-center gap-1"
                >
                  <GitCompare size={13} />
                  <span>Bandingkan</span>
                </Link>
                <Link
                  to="/budget"
                  className="py-2 text-center text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition-colors flex items-center justify-center gap-1"
                >
                  <Wallet size={13} />
                  <span>Cek Budget</span>
                </Link>
              </div>
            </div>

            {/* Tanya AI Box */}
            <div className="p-4 rounded-2xl bg-[#F9DFDF]/30 border border-[#F3C5C5]/60 space-y-2">
              <span className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#3D5238]" />
                Butuh Info Tambahan?
              </span>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Tanyakan tips berkunjung, menu rekomendasi, atau rute transportasi umum terbaik ke LOKA AI.
              </p>
              <Link
                to={`/ai?ask=${encodeURIComponent(`Apa tips penting, menu favorit, dan waktu paling pas berkunjung ke ${place.name} di ${place.district}?`)}`}
                className="block text-center py-2 px-3 rounded-xl bg-white hover:bg-stone-50 text-[#3D5238] font-semibold text-xs shadow-xs transition-colors"
              >
                Tanya LOKA AI
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
