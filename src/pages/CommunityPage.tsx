import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  Heart,
  Share2,
  Plus,
  Send,
  User as UserIcon,
  Sparkles,
  MapPin,
  Train,
  CheckCircle2,
  Trash2,
  Search,
  Filter,
} from 'lucide-react';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { CommunityPost, District } from '../types';

const INITIAL_COMMUNITY_TIPS: Omit<CommunityPost, 'id'>[] = [
  {
    userId: 'system-tip-1',
    userName: 'Dimas Wicaksono',
    userPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    title: 'Trik Nyaman Transit KRL di Stasiun Sentral Manggarai',
    category: 'Tips Transportasi',
    district: 'Jakarta Selatan',
    relatedPlaceName: 'Stasiun Manggarai',
    content:
      'Kalau mau transit di Manggarai pas jam sibuk (17.30 - 19.00), jangan buru-buru naik lift tengah. Gunakan tangga manual sisi selatan yang jauh lebih sepi. Untuk arah Cikarang/Bekasi, langsung standby di peron layang 1 & 2.',
    likes: ['user-sample-1', 'user-sample-2', 'user-sample-3'],
    likesCount: 24,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    userId: 'system-tip-2',
    userName: 'Rara Pradipta',
    userPhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    title: 'Spot Foto Sunset Gratis & Aesthetic di Bundaran HI',
    category: 'Spot Foto',
    district: 'Jakarta Pusat',
    relatedPlaceName: 'Halte Bundaran HI Astra',
    content:
      'Gak perlu bayar tiket mahal ke rooftop hotel mewah! Cukup tap-in ke Halte TransJakarta Bundaran HI (cuma Rp 3.500) lalu naik ke lantai 2 anjungan sky deck. Paling bagus datang pukul 17.15 WIB saat lampu patung Selamat Datang mulai menyala.',
    likes: ['user-sample-1', 'user-sample-4'],
    likesCount: 38,
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
  {
    userId: 'system-tip-3',
    userName: 'Bagus Pratama',
    userPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    title: 'One Day Culinary Trip di Blok M Cuma Modal 70 Ribu',
    category: 'Panduan Hemat',
    district: 'Jakarta Selatan',
    relatedPlaceName: 'Blok M Hub',
    content:
      'Mulai jam 15.00: Baca buku gratis di Taman Literasi, lanjut sore jajan Gultik Tikungan Rp 15.000 (dapet seporsi gurih). Malamnya hunting es kopi susu di M Bloc Space Rp 22.000, lalu pulang naik MRT Ratangga Rp 8.000. Super hemat dan kenyang!',
    likes: ['user-sample-2'],
    likesCount: 45,
    createdAt: new Date(Date.now() - 3600000 * 72).toISOString(),
  },
];

export const CommunityPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, profile, isAdmin } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // New post modal state
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CommunityPost['category']>('Tips Transportasi');
  const [district, setDistrict] = useState<District>('Jakarta Pusat');
  const [relatedPlaceName, setRelatedPlaceName] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch posts from Firestore
  const loadPosts = async () => {
    try {
      setLoading(true);
      const snap = await getDocs(collection(db, 'communityPosts'));
      const loaded: CommunityPost[] = [];
      snap.forEach((d) => {
        loaded.push({ id: d.id, ...d.data() } as CommunityPost);
      });

      if (loaded.length === 0) {
        // Seed initial tips so the board is immediately useful
        for (const tip of INITIAL_COMMUNITY_TIPS) {
          const docRef = await addDoc(collection(db, 'communityPosts'), tip);
          loaded.push({ id: docRef.id, ...tip });
        }
      }

      // Sort by newest
      loaded.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setPosts(loaded);
    } catch (err) {
      console.error('Failed to load community posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  // Handle post submit
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMessage('Silakan login terlebih dahulu untuk berbagi tips.');
      return;
    }

    if (!title.trim() || !content.trim()) {
      setErrorMessage('Judul dan konten tips wajib diisi.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const newPost: Omit<CommunityPost, 'id'> = {
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Warga Jakarta',
        userPhoto: profile?.photoURL || user.photoURL || undefined,
        title: title.trim(),
        category,
        district,
        relatedPlaceName: relatedPlaceName.trim() || undefined,
        content: content.trim(),
        likes: [],
        likesCount: 0,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'communityPosts'), newPost);
      setPosts((prev) => [{ id: docRef.id, ...newPost }, ...prev]);

      // Reset form
      setTitle('');
      setContent('');
      setRelatedPlaceName('');
      setShowModal(false);
    } catch (err: any) {
      console.error('Failed to submit community post:', err);
      setErrorMessage(err.message || 'Gagal menerbitkan tips.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Like / Unlike post
  const handleToggleLike = async (post: CommunityPost) => {
    if (!user) {
      alert('Silakan login untuk menyukai tips ini.');
      return;
    }

    const hasLiked = post.likes?.includes(user.uid);
    const updatedLikes = hasLiked
      ? post.likes.filter((id) => id !== user.uid)
      : [...(post.likes || []), user.uid];
    const updatedCount = updatedLikes.length;

    // Optimistic UI update
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, likes: updatedLikes, likesCount: updatedCount } : p))
    );

    try {
      await updateDoc(doc(db, 'communityPosts', post.id), {
        likes: updatedLikes,
        likesCount: updatedCount,
      });
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  // Delete post
  const handleDeletePost = async (postId: string) => {
    if (!confirm('Apakah kamu yakin ingin menghapus tips ini?')) return;
    try {
      await deleteDoc(doc(db, 'communityPosts', postId));
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  const categories = [
    'all',
    'Tips Transportasi',
    'Rekomendasi Kuliner',
    'Hidden Gem',
    'Spot Foto',
    'Panduan Hemat',
    'Info Event',
  ];

  const filteredPosts = posts.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.relatedPlaceName && p.relatedPlaceName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-3">
          <MessageSquare size={14} />
          <span>Forum & Tips Warga Jakarta</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
          Tips & Cerita Komunitas LOKA
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          Temukan rekomendasi jujur dari warga lokal, hack transportasi publik anti-macet, serta spot foto tersembunyi
          yang jarang diketahui wisatawan biasa.
        </p>
      </div>

      {/* Control Bar: Search, Category Pills, & Create Button */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200/70 shadow-xs mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Cari tips seputar transit, gultik, spot foto..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
          />
          <Search size={16} className="absolute left-3 top-2.5 text-stone-400" />
        </div>

        {/* Action button */}
        <button
          onClick={() => {
            if (!user) {
              navigate('/login', { state: { from: location } });
              return;
            }
            setShowModal(true);
          }}
          className="px-5 py-2.5 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs sm:text-sm font-semibold rounded-full transition-colors flex items-center justify-center gap-2 shadow-xs shrink-0"
        >
          <Plus size={16} />
          <span>Bagikan Tips Wisata</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-[#3D5238] text-white'
                : 'bg-white text-stone-600 hover:text-stone-900 border border-stone-200'
            }`}
          >
            {cat === 'all' ? 'Semua Tips' : cat}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-[#3D5238] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-stone-500">Memuat cerita & tips komunitas...</p>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-stone-200 max-w-md mx-auto">
          <div className="w-12 h-12 rounded-full bg-[#F9DFDF] text-[#3D5238] flex items-center justify-center mx-auto mb-3">
            <MessageSquare size={22} />
          </div>
          <h3 className="font-bold text-stone-900 text-base mb-1">Belum Ada Tips di Kategori Ini</h3>
          <p className="text-xs text-stone-500 mb-4">
            Jadilah yang pertama membagikan cerita dan tips menarik untuk wisatawan Jakarta!
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-[#3D5238] text-white text-xs font-semibold rounded-full"
          >
            Tulis Tips Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post) => {
            const hasLiked = user && post.likes?.includes(user.uid);
            const isAuthor = user && post.userId === user.uid;

            return (
              <div
                key={post.id}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Author Header */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      {post.userPhoto ? (
                        <img
                          src={post.userPhoto}
                          alt={post.userName}
                          className="w-8 h-8 rounded-full object-cover border border-stone-200"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#F9DFDF] text-[#3D5238] flex items-center justify-center text-xs font-bold">
                          {post.userName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <div className="text-xs font-bold text-stone-900">{post.userName}</div>
                        <div className="text-[10px] text-stone-400">
                          {new Date(post.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>

                    <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F9DFDF]/50 text-[#3D5238]">
                      {post.category}
                    </span>
                  </div>

                  {/* Title & Content */}
                  <h3 className="text-base font-bold text-stone-900 mb-2 leading-snug">{post.title}</h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4 whitespace-pre-line">
                    {post.content}
                  </p>

                  {/* Related Place Badge */}
                  {post.relatedPlaceName && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-50 border border-stone-100 text-[11px] text-stone-600 mb-4">
                      <MapPin size={12} className="text-[#3D5238]" />
                      <span>{post.relatedPlaceName}</span>
                      {post.district && <span className="text-stone-400">({post.district})</span>}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <button
                    onClick={() => handleToggleLike(post)}
                    className={`flex items-center gap-1.5 text-xs font-medium py-1 px-2.5 rounded-full transition-colors ${
                      hasLiked
                        ? 'text-rose-600 bg-rose-50'
                        : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <Heart size={14} className={hasLiked ? 'fill-rose-500' : ''} />
                    <span>{post.likesCount || 0} Bermanfaat</span>
                  </button>

                  {(isAuthor || isAdmin) && (
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="text-stone-400 hover:text-rose-600 p-1"
                      title="Hapus Tips"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Post Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-xl border border-stone-200">
            <h2 className="text-lg font-bold text-stone-900 mb-1">Bagikan Tips atau Cerita Jakarta</h2>
            <p className="text-xs text-stone-500 mb-4">
              Bantu sesama wisatawan & warga menemukan tempat terbaik dan rute ternyaman.
            </p>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Judul Tips
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Cara Menghindari Antrean Tiket Monas"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 bg-stone-50"
                  >
                    <option value="Tips Transportasi">Tips Transportasi</option>
                    <option value="Rekomendasi Kuliner">Rekomendasi Kuliner</option>
                    <option value="Hidden Gem">Hidden Gem</option>
                    <option value="Spot Foto">Spot Foto</option>
                    <option value="Panduan Hemat">Panduan Hemat</option>
                    <option value="Info Event">Info Event</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Wilayah</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-stone-300 bg-stone-50"
                  >
                    <option value="Jakarta Pusat">Jakarta Pusat</option>
                    <option value="Jakarta Selatan">Jakarta Selatan</option>
                    <option value="Jakarta Barat">Jakarta Barat</option>
                    <option value="Jakarta Utara">Jakarta Utara</option>
                    <option value="Jakarta Timur">Jakarta Timur</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Nama Tempat / Hub Terkait (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Halte Tosari / Taman Suropati"
                  value={relatedPlaceName}
                  onChange={(e) => setRelatedPlaceName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-stone-300 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Isi Cerita / Panduan Lengkap
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Tuliskan pengalamanmu, tips jam kunjungan, estimasi biaya, atau trik transportasi..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
                />
              </div>

              {errorMessage && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
                  {errorMessage}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 rounded-full"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs font-semibold rounded-full shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Menerbitkan...' : 'Terbitkan Tips'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
