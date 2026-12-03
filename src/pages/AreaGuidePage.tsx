import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Compass,
  Train,
  Utensils,
  Camera,
  Star,
  Clock,
  ArrowRight,
  Sparkles,
  Building2,
  TreePine,
  Ship,
  Landmark,
} from 'lucide-react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { District, Place } from '../types';

interface DistrictGuideInfo {
  id: District;
  name: string;
  badge: string;
  tagline: string;
  summary: string;
  character: string[];
  transportHubs: string[];
  foodHighlights: string[];
  bestTime: string;
  coverImage: string;
}

const DISTRICT_GUIDES: DistrictGuideInfo[] = [
  {
    id: 'Jakarta Pusat',
    name: 'Jakarta Pusat',
    badge: 'Pusat Sejarah & Pemerintahan',
    tagline: 'Jantung Bersejarah, Monumen Ikonik & Titik Temu Nusantara',
    summary:
      'Pusat dari segala denyut nadi Jakarta. Di sini berdiri Monumen Nasional, museum nasional, gedung pemerintahan bersejarah, jalur pejalan kaki ramah di Thamrin-Sudirman, serta kawasan legendaris Menteng dan Pasar Baru.',
    character: [
      'Ramah pejalan kaki dengan trotoar lebar di sepanjang poros Bundaran HI dan Medan Merdeka.',
      'Akses transportasi publik paling lengkap: Hub MRT, KRL, dan Halte Integrasi TransJakarta.',
      'Pusat museum, perpustakaan nasional, dan pameran cagar budaya berkelas.',
    ],
    transportHubs: ['MRT Bundaran HI', 'MRT Dukuh Atas BNI', 'Stasiun Gambir', 'Stasiun Gondangdia', 'Halte Monas'],
    foodHighlights: [
      'Es Krim Ragusa Italia (sejak 1932)',
      'Nasi Uduk Gondangdia',
      'Kuliner Malam Jalan Sabang',
      'Bakmi Gang Kelinci Pasar Baru',
    ],
    bestTime: 'Pagi hari saat Car Free Day (Minggu 06:00-11:00) atau sore hari di Bundaran HI.',
    coverImage:
      'https://images.unsplash.com/photo-1555899434-94d1368aa7af?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'Jakarta Selatan',
    name: 'Jakarta Selatan',
    badge: 'Pusat Gaya Hidup & Komunitas Kreatif',
    tagline: 'Pusat Nongkrong, Specialty Coffee, dan Ruang Publik Asri',
    summary:
      'Kawasan paling dinamis bagi pencinta kopi, kuliner kreatif, dan ruang terbuka hijau. Mulai dari keasrian Tebet Eco Park, pusat hangout Blok M & M Bloc Space, hingga deretan cafe estetik di Senopati dan Cipete.',
    character: [
      'Pusat budaya kopi Indonesia dengan ratusan roastery lokal & kedai estetik.',
      'Kawasan pedestrian ramah muda di Blok M (Taman Literasi & M Bloc).',
      'Kombinasi ruang terbuka hijau rindang dan jalur utama MRT Lin Selatan.',
    ],
    transportHubs: ['MRT Blok M BCA', 'Skybridge CSW ASEAN', 'MRT Lebak Bulus', 'Stasiun Tebet', 'Stasiun Manggarai'],
    foodHighlights: [
      'Gulai Tikungan (Gultik) Blok M',
      'Kopi Tuku Cipete',
      'Sate RSPP Kyai Maja',
      'Bakmi Piring Tebet',
    ],
    bestTime: 'Sore hingga malam hari (16:00 - 22:00) saat udara teduh dan suasana nongkrong hidup.',
    coverImage:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'Jakarta Barat',
    name: 'Jakarta Barat',
    badge: 'Pecinan & Cagar Budaya Kolonial',
    tagline: 'Kota Tua Batavia, Glodok Chinatown, dan Warisan Peranakan',
    summary:
      'Pintu gerbang sejarah masa lampau Jakarta. Nikmati kemegahan arsitektur kolonial abad ke-17 di Taman Fatahillah Kota Tua, telusuri aroma rempah dan teh tradisi di Pecinan Glodok Petak Sembilan, serta nikmati seni modern di Museum MACAN.',
    character: [
      'Bangunan bersejarah peninggalan era VOC dengan bata merah dan jendela tinggi.',
      'Pecinan tertua dengan pasar teh, obat herbal, kelenteng kuno Jin De Yuan.',
      'Destinasi seni kontemporer dan belanja modern di Central Park & Neo Soho.',
    ],
    transportHubs: ['Stasiun Jakarta Kota (Beos)', 'Halte Busway Kota', 'Stasiun Grogol', 'Stasiun Duri'],
    foodHighlights: [
      'Pantjoran Tea House Glodok',
      'Kopi Es Tak Kie (1927)',
      'Laksa Glodok & Rujak Shanghai',
      'Soto Tangkar Hayam Wuruk',
    ],
    bestTime: 'Pagi hari (08:00 - 11:00) saat Glodok ramai pasar pagi atau sore di Lapangan Fatahillah.',
    coverImage:
      'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'Jakarta Utara',
    name: 'Jakarta Utara',
    badge: 'Pesisir Bahari & Wisata Waterfront',
    tagline: 'Garis Pantai, Modernitas PIK, dan Pelabuhan Bersejarah',
    summary:
      'Destinasi utama wisata pesisir bahari Jakarta. Dari gemerlap tepi laut modern Pantai Indah Kapuk (PIK), wisata keluarga terpadu di Taman Impian Jaya Ancol, hingga keaslian kapal phinisi kayu di Pelabuhan Sunda Kelapa kuno.',
    character: [
      'Satu-satunya kawasan Jakarta dengan akses langsung ke Laut Jawa dan Kepulauan Seribu.',
      'Pusat gaya hidup waterfront modern di Pantjoran PIK dan San Antonio Promenade.',
      'Kawasan konservasi mangrove hijau di Taman Wisata Alam Angke Kapuk.',
    ],
    transportHubs: ['TransJakarta Koridor 5 (Ancol)', 'TransJakarta Koridor 12', 'Stasiun Tanjung Priok'],
    foodHighlights: [
      'Seafood Muara Karang & Pluit',
      'Kuliner Pantjoran PIK',
      'Bandar Djakarta Ancol',
      'Bakmi Pluit Sakti',
    ],
    bestTime: 'Sore hari menjelang matahari terbenam (16:30 - 18:30) di tepi pantai PIK atau Ancol.',
    coverImage:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'Jakarta Timur',
    name: 'Jakarta Timur',
    badge: 'Kekayaan Budaya Nusantara & Wahana Olahraga',
    tagline: 'Taman Mini Indonesia Indah, Ruang Terbuka Hijau & Nilai Tradisi',
    summary:
      'Wilayah terluas di daratan Jakarta dengan keanekaragaman budaya nusantara. Taman Mini Indonesia Indah (TMII) hadir dengan wajah baru ramah pejalan kaki dan kendaraan listrik. Dilengkapi venue olahraga kelas dunia seperti Velodrome Rawamangun.',
    character: [
      'Pusat edukasi budaya 38 provinsi Indonesia dalam satu kawasan terpadu TMII.',
      'Sarana olahraga berstandar internasional ramah komunitas lari & sepeda.',
      'Suasana pemukiman yang hangat, ramah kantong, dan sarat kuliner legendaris.',
    ],
    transportHubs: ['LRT Jabodebek TMII & Cawang', 'LRT Jakarta Velodrome', 'Stasiun KRL Jatinegara', 'Terminal Kampung Rambutan'],
    foodHighlights: [
      'Soto Betawi Haji Ma\'ruf',
      'Ketan Susu Kemayoran / Rawamangun',
      'Nasi Ulam Baso Jatinegara',
      'Kuliner Malam Balai Pustaka',
    ],
    bestTime: 'Pagi hari pukul 06:30 - 10:00 untuk eksplorasi anjungan TMII atau joging di Velodrome.',
    coverImage:
      'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1200&q=80',
  },
];

export const AreaGuidePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const districtParam = searchParams.get('district') as District | null;

  const [activeDistrict, setActiveDistrict] = useState<District>(
    districtParam || 'Jakarta Pusat'
  );

  const [placesInDistrict, setPlacesInDistrict] = useState<Place[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);

  // Sync state if URL changes
  useEffect(() => {
    if (districtParam && districtParam !== activeDistrict) {
      setActiveDistrict(districtParam);
    }
  }, [districtParam]);

  // Load authentic places for active district
  useEffect(() => {
    async function loadDistrictPlaces() {
      try {
        setLoadingPlaces(true);
        const q = query(collection(db, 'places'), where('district', '==', activeDistrict));
        const snap = await getDocs(q);
        const loaded: Place[] = [];
        snap.forEach((d) => {
          loaded.push({ id: d.id, ...d.data() } as Place);
        });
        setPlacesInDistrict(loaded);
      } catch (err) {
        console.error('Error fetching district places:', err);
      } finally {
        setLoadingPlaces(false);
      }
    }
    loadDistrictPlaces();
  }, [activeDistrict]);

  const currentGuide =
    DISTRICT_GUIDES.find((d) => d.id === activeDistrict) || DISTRICT_GUIDES[0];

  const handleSelectDistrict = (district: District) => {
    setActiveDistrict(district);
    setSearchParams({ district });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-semibold mb-3">
          <Landmark size={14} />
          <span>Eksplorasi Karakter Wilayah Ibu Kota</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight mb-3">
          Panduan 5 Wilayah Jakarta
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          Setiap sudut Jakarta memiliki jiwa, sejarah, dan pesona unik. Pilih wilayah di bawah untuk melihat karakter,
          rekomendasi kuliner legendaris, akses transit, dan destinasi pilihan.
        </p>
      </div>

      {/* District Selector Tabs */}
      <div className="flex items-center justify-start sm:justify-center gap-2 sm:gap-3 overflow-x-auto pb-4 mb-8 scrollbar-none">
        {DISTRICT_GUIDES.map((d) => {
          const isSelected = activeDistrict === d.id;
          return (
            <button
              key={d.id}
              onClick={() => handleSelectDistrict(d.id)}
              className={`px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 shrink-0 flex items-center gap-2 ${
                isSelected
                  ? 'bg-[#3D5238] text-white shadow-xs scale-102'
                  : 'bg-white text-stone-600 hover:text-stone-900 border border-stone-200/80 hover:bg-[#F9DFDF]/30'
              }`}
            >
              <MapPin size={14} className={isSelected ? 'text-white' : 'text-stone-400'} />
              <span>{d.name}</span>
            </button>
          );
        })}
      </div>

      {/* Featured District Profile Hero */}
      <div className="bg-white rounded-3xl overflow-hidden border border-stone-200/70 shadow-xs mb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Content */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F9DFDF]/60 text-[#3D5238] text-xs font-bold mb-3">
                <Sparkles size={12} />
                <span>{currentGuide.badge}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-2">
                {currentGuide.name}
              </h2>
              <p className="text-sm sm:text-base font-semibold text-[#3D5238] mb-4">
                "{currentGuide.tagline}"
              </p>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-6">
                {currentGuide.summary}
              </p>

              {/* Karakteristik Kunci */}
              <div className="space-y-2 mb-6">
                <div className="text-xs font-bold text-stone-800">Ciri Khas & Suasana Kawasan:</div>
                <ul className="space-y-1.5 text-xs text-stone-600">
                  {currentGuide.character.map((char, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#3D5238] shrink-0 mt-1.5" />
                      <span>{char}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Best time to visit */}
              <div className="bg-[#FEFCF3] p-3.5 rounded-2xl border border-[#EFE9DF] text-xs text-stone-600 mb-6 flex items-start gap-2">
                <Clock size={16} className="text-[#3D5238] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-800">Waktu Kunjungan Terbaik:</strong> {currentGuide.bestTime}
                </div>
              </div>
            </div>

            {/* Quick stats / Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-stone-100">
              <div className="bg-stone-50 p-3 rounded-xl border border-stone-100">
                <div className="text-xs font-bold text-stone-800 mb-1 flex items-center gap-1.5">
                  <Train size={13} className="text-[#3D5238]" />
                  <span>Hub Transit Utama</span>
                </div>
                <div className="text-[11px] text-stone-600 space-y-0.5">
                  {currentGuide.transportHubs.slice(0, 3).map((hub, idx) => (
                    <div key={idx}>• {hub}</div>
                  ))}
                </div>
              </div>

              <div className="bg-stone-50 p-3 rounded-xl border border-stone-100">
                <div className="text-xs font-bold text-stone-800 mb-1 flex items-center gap-1.5">
                  <Utensils size={13} className="text-[#3D5238]" />
                  <span>Ikon Kuliner Legendaris</span>
                </div>
                <div className="text-[11px] text-stone-600 space-y-0.5">
                  {currentGuide.foodHighlights.slice(0, 3).map((food, idx) => (
                    <div key={idx}>• {food}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Cover Photo */}
          <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-full overflow-hidden bg-stone-100">
            <img
              src={currentGuide.coverImage}
              alt={currentGuide.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:hidden" />
            <div className="absolute bottom-4 left-4 right-4 text-white lg:hidden">
              <span className="text-xs font-bold uppercase tracking-wider bg-[#3D5238]/90 px-2.5 py-1 rounded-full">
                {currentGuide.name}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Destinations from Firestore in this District */}
      <div className="mb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-stone-900">
              Destinasi Pilihan di {currentGuide.name} ({placesInDistrict.length})
            </h3>
            <p className="text-xs sm:text-sm text-stone-500">
              Tempat wisata, kuliner, dan spot estetik terverifikasi di wilayah ini.
            </p>
          </div>

          <Link
            to={`/explore?district=${encodeURIComponent(currentGuide.name)}`}
            className="text-xs font-semibold text-[#3D5238] hover:underline flex items-center gap-1"
          >
            <span>Buka di Katalog Explore</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {loadingPlaces ? (
          <div className="py-16 text-center text-xs text-stone-400">
            Memuat destinasi {currentGuide.name}...
          </div>
        ) : placesInDistrict.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-stone-200">
            <p className="text-xs text-stone-500">
              Belum ada destinasi tersimpan di wilayah ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {placesInDistrict.map((place) => (
              <div
                key={place.id}
                className="bg-white rounded-2xl overflow-hidden border border-stone-200/70 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden bg-stone-100">
                    <img
                      src={place.photos[0] || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'}
                      alt={place.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-xs text-stone-800 text-[11px] font-semibold px-2 py-0.5 rounded-full">
                      {place.category}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-amber-500 font-semibold">
                      <Star size={13} fill="currentColor" />
                      <span>{place.rating.toFixed(1)}</span>
                      <span className="text-stone-400">({place.reviewCount} ulasan)</span>
                    </div>

                    <h4 className="font-bold text-stone-900 text-sm line-clamp-1">{place.name}</h4>
                    <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                      {place.description}
                    </p>

                    <div className="text-[11px] text-stone-500 flex items-center justify-between pt-1">
                      <span>{place.priceEstimate || place.priceRange}</span>
                      <span>{place.openingHours}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <Link
                    to={`/place/${place.id}`}
                    className="block w-full py-2 text-center text-xs font-semibold bg-[#3D5238] hover:bg-[#2F402B] text-white rounded-xl transition-colors"
                  >
                    Lihat Selengkapnya
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom call to action */}
      <div className="bg-[#FEFCF3] rounded-3xl p-6 sm:p-8 border border-[#EFE9DF] text-center max-w-3xl mx-auto">
        <h3 className="text-lg sm:text-xl font-bold text-stone-900 mb-2">
          Ingin Menjelajahi Seluruh Jakarta?
        </h3>
        <p className="text-xs sm:text-sm text-stone-600 mb-5 leading-relaxed">
          Gunakan fitur Peta Interaktif atau tanyakan rekomendasi khusus rute kepada asisten cerdas LOKA AI.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/map"
            className="px-5 py-2.5 bg-[#3D5238] hover:bg-[#2F402B] text-white text-xs sm:text-sm font-semibold rounded-full transition-colors shadow-xs"
          >
            Buka Peta Interaktif
          </Link>
          <Link
            to="/ai"
            className="px-5 py-2.5 bg-white hover:bg-stone-50 text-stone-800 text-xs sm:text-sm font-semibold rounded-full border border-stone-200 transition-colors shadow-xs"
          >
            Tanya LOKA AI
          </Link>
        </div>
      </div>
    </div>
  );
};
