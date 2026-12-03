import { District, TransitStation } from '../types';

export const JAKARTA_TRANSIT_STATIONS: TransitStation[] = [
  // MRT Jakarta North-South Line (13 Stations)
  {
    id: 'mrt-lebak-bulus',
    name: 'Lebak Bulus Grab',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2891,
    lng: 106.7749,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['TransJakarta Koridor 8', 'JakLingko'],
    tips: 'Stasiun ujung selatan. Park & Ride tersedia untuk mobil & motor.'
  },
  {
    id: 'mrt-fatmawati',
    name: 'Fatmawati Indomaret',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2925,
    lng: 106.7937,
    district: 'Jakarta Selatan',
    isInterchange: false,
    transfersTo: ['TransJakarta Koridor 1E', 'JakLingko'],
    tips: 'Akses cepat ke RS Fatmawati dan area Cilandak.'
  },
  {
    id: 'mrt-cipete-raya',
    name: 'Cipete Raya',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2779,
    lng: 106.7972,
    district: 'Jakarta Selatan',
    isInterchange: false,
    transfersTo: ['JakLingko'],
    tips: 'Pusat cafe hits Cipete (Toko Kopi Tuku, Twin House, dll).'
  },
  {
    id: 'mrt-haji-nawi',
    name: 'Haji Nawi',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2666,
    lng: 106.7974,
    district: 'Jakarta Selatan',
    isInterchange: false,
    tips: 'Akses dekat ke kawasan Radio Dalam dan Pondok Indah Mall.'
  },
  {
    id: 'mrt-blok-a',
    name: 'Blok A',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2558,
    lng: 106.7971,
    district: 'Jakarta Selatan',
    isInterchange: false,
    tips: 'Dekat pasar tradisional Blok A dan pusat perkantoran Panglima Polim.'
  },
  {
    id: 'mrt-blok-m',
    name: 'Blok M BCA',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2443,
    lng: 106.7984,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['TransJakarta Terminal Blok M (Koridor 1)', 'Taman Literasi Martha Christina Tiahahu', 'M Bloc Space'],
    tips: 'Pusat nongkrong hits Jakarta Selatan! Akses langsung ke M Bloc Space & Blok M Square.'
  },
  {
    id: 'mrt-asean',
    name: 'ASEAN',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2386,
    lng: 106.7987,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['Skybridge CSW TransJakarta Koridor 13 & Koridor 1'],
    tips: 'Terhubung langsung dengan Skybridge CSW yang megah dan instagramable.'
  },
  {
    id: 'mrt-senayan',
    name: 'Senayan Mastercard',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2253,
    lng: 106.8021,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['TransJakarta Koridor 1', 'Senayan City', 'Plaza Senayan'],
    tips: 'Stasiun terdekat menuju mall Senayan City dan Gelora Bung Karno pintu selatan.'
  },
  {
    id: 'mrt-istora',
    name: 'Istora Mandiri',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2208,
    lng: 106.8083,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['GBK Senayan', 'Hutan Kota GBK', 'SCBD'],
    tips: 'Akses utama ke Gelora Bung Karno (GBK), konser, lari pagi, dan Hutan Kota Plataran.'
  },
  {
    id: 'mrt-bendungan-hilir',
    name: 'Bendungan Hilir',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2155,
    lng: 106.8184,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['TransJakarta Koridor 9 (Semanggi)', 'Pusat Kuliner Benhil'],
    tips: 'Pintu gerbang surga takjil Ramadan dan kuliner legendaris Benhil.'
  },
  {
    id: 'mrt-setiabudi-astra',
    name: 'Setiabudi Astra',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2089,
    lng: 106.8208,
    district: 'Jakarta Selatan',
    isInterchange: false,
    tips: 'Kawasan bisnis Sudirman dan kuliner Setiabudi One.'
  },
  {
    id: 'mrt-dukuh-atas',
    name: 'Dukuh Atas BNI',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.2008,
    lng: 106.8227,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['KRL Stasiun Sudirman', 'KA Bandara BNI City', 'LRT Jabodebek Dukuh Atas', 'TransJakarta Dukuh Atas'],
    tips: 'Mega Hub Transit terbesar Jakarta! Sambungan ke 5 moda transportasi modern.'
  },
  {
    id: 'mrt-bundaran-hi',
    name: 'Bundaran HI Astra',
    type: 'MRT',
    line: 'MRT Lin Utara–Selatan',
    lat: -6.1932,
    lng: 106.8231,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['TransJakarta Halte Bundaran HI', 'Grand Indonesia', 'Plaza Indonesia'],
    tips: 'Stasiun ujung utara saat ini. Akses ke Monumen Selamat Datang, rooftop Halte HI, GI & PI.'
  },

  // TransJakarta Major Interchange Hubs
  {
    id: 'tj-csw',
    name: 'Halte CSW / Kejaksaan Agung',
    type: 'TransJakarta',
    line: 'Koridor 1 & Koridor 13',
    lat: -6.2394,
    lng: 106.7985,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['MRT ASEAN', 'TransJakarta Koridor 1, 13, 6V, 10H'],
    tips: 'Hub melingkar 5 lantai dengan eskalator & lift modern.'
  },
  {
    id: 'tj-tosari',
    name: 'Halte Tosari (Rooftop Kapal Pesiar)',
    type: 'TransJakarta',
    line: 'Koridor 1 (Blok M - Kota)',
    lat: -6.1979,
    lng: 106.8229,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['MRT Dukuh Atas', 'KRL Sudirman'],
    tips: 'Halte berdesain anjungan kapal pesiar megah menghadap patung Selamat Datang.'
  },
  {
    id: 'tj-harmoni',
    name: 'Halte Monas / Harmoni Reborn',
    type: 'TransJakarta',
    line: 'Koridor 1, 2, 3',
    lat: -6.1754,
    lng: 106.8224,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['Kawasan Monumen Nasional', 'Museum Nasional'],
    tips: 'Pusat transit utama Jakarta Pusat.'
  },
  {
    id: 'tj-semanggi',
    name: 'Halte Semanggi',
    type: 'TransJakarta',
    line: 'Koridor 9 (Pinang Ranti - Pluit)',
    lat: -6.2198,
    lng: 106.8155,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['Halte Bendungan Hilir (Jembatan panjang Semanggi)'],
    tips: 'Menghubungkan Jakarta Timur, Selatan, dan Barat melintasi Gatot Subroto.'
  },

  // KRL Commuter Line Key Hubs
  {
    id: 'krl-manggarai',
    name: 'Stasiun Manggarai (Sentral Hub)',
    type: 'KRL',
    line: 'Bogor Line & Cikarang Loop Line',
    lat: -6.2099,
    lng: 106.8501,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['KA Bandara Soekarno-Hatta', 'TransJakarta Manggarai'],
    tips: 'Stasiun sentral transit KRL terbesar se-Jabodetabek. Perhatikan petunjuk peron layang.'
  },
  {
    id: 'krl-jakarta-kota',
    name: 'Stasiun Jakarta Kota (Beos)',
    type: 'KRL',
    line: 'Bogor Line & Tanjung Priok Line',
    lat: -6.1376,
    lng: 106.8146,
    district: 'Jakarta Barat',
    isInterchange: true,
    transfersTo: ['Kawasan Kota Tua', 'TransJakarta Halte Kota'],
    tips: 'Bangunan cagar budaya Art Deco 1929. Langsung di depan pintu masuk Kota Tua.'
  },
  {
    id: 'krl-sudirman',
    name: 'Stasiun Sudirman',
    type: 'KRL',
    line: 'Cikarang Loop Line',
    lat: -6.2023,
    lng: 106.8236,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['MRT Dukuh Atas', 'LRT Jabodebek', 'KA Bandara BNI City'],
    tips: 'Akses terpadu ke kawasan terowongan Kendal yang ramah pejalan kaki.'
  },
  {
    id: 'krl-tanah-abang',
    name: 'Stasiun Tanah Abang',
    type: 'KRL',
    line: 'Rangkasbitung Line & Cikarang Line',
    lat: -6.1857,
    lng: 106.8110,
    district: 'Jakarta Pusat',
    isInterchange: true,
    transfersTo: ['Pasar Tanah Abang (Blok A, B, F)', 'JakLingko'],
    tips: 'Transit utama penumpang dari arah Serpong, Tangerang Selatan, dan Banten.'
  },

  // LRT Hubs
  {
    id: 'lrt-dukuh-atas',
    name: 'Stasiun LRT Jabodebek Dukuh Atas',
    type: 'LRT',
    line: 'Lin Cibubur & Lin Bekasi',
    lat: -6.2014,
    lng: 106.8245,
    district: 'Jakarta Selatan',
    isInterchange: true,
    transfersTo: ['MRT Dukuh Atas', 'KRL Sudirman', 'TransJakarta'],
    tips: 'Stasiun terminus LRT Jabodebek tanpa masinis dengan jembatan multiguna megah.'
  },
  {
    id: 'lrt-velodrome',
    name: 'Stasiun LRT Jakarta Velodrome',
    type: 'LRT',
    line: 'LRT Jakarta Fase 1 (Kelapa Gading - Rawamangun)',
    lat: -6.1936,
    lng: 106.8927,
    district: 'Jakarta Timur',
    isInterchange: true,
    transfersTo: ['Jakarta International Velodrome', 'TransJakarta Koridor 4'],
    tips: 'Akses ke venue olahraga kelas dunia Velodrome dan Mall Arion.'
  }
];

export interface NearestTransitInfo {
  station: TransitStation;
  distanceKm: number;
  walkMinutes: number;
  rideMinutes: number;
}

// Haversine distance calculator in KM
export function calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 10) / 10;
}

// Find nearest transit station for any coordinate
export function findNearestTransit(lat: number, lng: number): NearestTransitInfo {
  let nearestStation = JAKARTA_TRANSIT_STATIONS[0];
  let minDistance = calculateHaversineDistance(lat, lng, nearestStation.lat, nearestStation.lng);

  for (let i = 1; i < JAKARTA_TRANSIT_STATIONS.length; i++) {
    const station = JAKARTA_TRANSIT_STATIONS[i];
    const dist = calculateHaversineDistance(lat, lng, station.lat, station.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearestStation = station;
    }
  }

  const walkMinutes = Math.max(1, Math.round(minDistance * 12)); // ~5 km/h walk speed
  const rideMinutes = Math.max(1, Math.round(minDistance * 3)); // ~20 km/h ojol speed

  return {
    station: nearestStation,
    distanceKm: minDistance,
    walkMinutes,
    rideMinutes
  };
}

// Detailed Transit Systems Overview for Tourists & Residents
export const TRANSIT_SYSTEMS_INFO = [
  {
    id: 'mrt',
    name: 'MRT Jakarta (Ratangga)',
    tagline: 'Cepat, Tepat Waktu, Bebas Macet',
    type: 'MRT',
    hours: 'Senin - Jumat: 05:00 - 24:00 | Sabtu - Minggu: 06:00 - 24:00 (Headway 5-10 menit)',
    fare: 'Rp 3.000 s/d Rp 14.000 (tergantung jarak stasiun)',
    paymentMethods: [
      'Kartu Uang Elektronik (Flazz, e-Money, Brizzi, TapCash, JakCard)',
      'Kartu Jelajah Berganda (Multi Trip MRT)',
      'Aplikasi MRT Jakarta (QRIS, AstraPay, i.saku, blu by BCA, Dana)',
      'JakLingko Card'
    ],
    tips: [
      'Gunakan gerbong khusus wanita di jam sibuk pagi (07:00-09:00) dan sore (17:00-19:00).',
      'Stasiun Dukuh Atas BNI dan Blok M BCA adalah hub paling strategis untuk eksplorasi.',
      'Dilarang makan & minum di dalam kereta dan area berbayar stasiun demi menjaga kebersihan kelas dunia.'
    ]
  },
  {
    id: 'tj',
    name: 'TransJakarta (Busway)',
    tagline: 'Jaringan BRT Terpanjang di Dunia',
    type: 'TransJakarta',
    hours: 'Layanan 24 Jam (Koridor Utama) | 05:00 - 22:00 (Rute feeder)',
    fare: 'Rp 3.500 flat | Rp 2.000 (Tarif khusus jam pagi 05:00 - 07:00)',
    paymentMethods: [
      'Kartu Uang Elektronik (Tap-in & Tap-out wajib di halte/bus)',
      'JakLingko Card',
      'Aplikasi TJ: Transjakarta (Tiket QR)'
    ],
    tips: [
      'Halte Bundaran HI dan Halte Tosari memiliki sky deck rooftop gratis menghadap Monumen Selamat Datang.',
      'Gunakan Skybridge CSW untuk pindah antarmoda antara Koridor 1, Koridor 13 (jalur layang khusus), dan MRT ASEAN.',
      'Satu tarif berlaku selama tidak keluar dari sistem halte transit.'
    ]
  },
  {
    id: 'krl',
    name: 'KRL Commuter Line',
    tagline: 'Koneksi Lengkap Jakarta & Bodetabek',
    type: 'KRL',
    hours: '04:00 - 24:00 (Setiap 5 - 15 menit)',
    fare: 'Mulai Rp 3.000 (25 km pertama) + Rp 1.000 setiap 10 km berikutnya',
    paymentMethods: [
      'Kartu Multi Trip (KMT) KAI Commuter',
      'Kartu Uang Elektronik Bank (e-Money, Flazz, Brizzi, TapCash)',
      'Aplikasi Gojek (GoTransit QR tiket)',
      'Aplikasi Access by KAI'
    ],
    tips: [
      'Stasiun Manggarai adalah stasiun sentral: peron 6-8 untuk Bogor/Depok, peron 1-2 untuk Bekasi/Cikarang via Pasar Senen.',
      'Turun di Stasiun Jakarta Kota untuk langsung masuk ke kawasan cagar budaya Kota Tua Jakarta tanpa perlu ojol.',
      'Hindari puncak jam pulang kantor (17:30 - 19:30) di Manggarai jika membawa anak kecil atau lansia.'
    ]
  },
  {
    id: 'lrt',
    name: 'LRT Jabodebek & LRT Jakarta',
    tagline: 'Kereta Ringan Modern Tanpa Masinis',
    type: 'LRT',
    hours: '05:30 - 23:00 WIB',
    fare: 'Mulai Rp 3.000 s/d Rp 20.000 (LRT Jabodebek) | Rp 5.000 flat (LRT Jakarta Kelapa Gading)',
    paymentMethods: [
      'Kartu Uang Elektronik (KMT, e-Money, Flazz, Brizzi, TapCash, JakCard)',
      'LinkAja & QRIS Bank'
    ],
    tips: [
      'LRT Jabodebek menghubungkan Cibubur & Bekasi langsung ke jantung Sudirman Dukuh Atas.',
      'LRT Jakarta (Kelapa Gading - Velodrome) sangat ramah keluarga dan nyaman untuk wisata kuliner Kelapa Gading.'
    ]
  },
  {
    id: 'jaklingko',
    name: 'Mikrotrans / JakLingko',
    tagline: 'Angkutan Lingkungan Gratis & Ber-AC',
    type: 'JakLingko',
    hours: '05:00 - 22:00 WIB',
    fare: 'Rp 0 (GRATIS) — Hanya perlu tap kartu JakLingko',
    paymentMethods: [
      'Kartu JakLingko (Wajib tap-in dan tap-out di mesin dalam Mikrotrans)'
    ],
    tips: [
      'Mikrotrans berlogo JakLingko adalah angkot ber-AC, kamera CCTV, dan pengemudi profesional berseragam.',
      'Sangat efektif menjangkau gang-gang, perumahan, dan tempat hidden gem yang tidak dilewati bus besar.'
    ]
  }
];

// Popular Jakarta Transit Routes / Shortcuts
export interface TransitRouteGuide {
  title: string;
  from: string;
  to: string;
  bestMode: string;
  steps: string[];
  durationMinutes: number;
  estimatedFare: string;
}

export const POPULAR_TRANSIT_ROUTES: TransitRouteGuide[] = [
  {
    title: 'Monas ke Blok M (Pusat Budaya ke Pusat Gaul)',
    from: 'Monas / Bundaran HI',
    to: 'Blok M Hub',
    bestMode: 'MRT Jakarta',
    steps: [
      'Masuk ke Stasiun MRT Bundaran HI Astra.',
      'Naik MRT arah Lebak Bulus Grab.',
      'Turun di Stasiun Blok M BCA (hanya 12 menit perjalanan).',
      'Keluar via Pintu B ke M Bloc Space atau Pintu C ke Taman Literasi.'
    ],
    durationMinutes: 15,
    estimatedFare: 'Rp 8.000'
  },
  {
    title: 'Bandara Soekarno-Hatta ke Jantung Kota Sudirman',
    from: 'Bandara Soetta (Terminal 1/2/3)',
    to: 'Dukuh Atas / Sudirman',
    bestMode: 'KA Bandara (Railink)',
    steps: [
      'Naik Kalayang (Skytrain) ke Stasiun Kereta Bandara.',
      'Naik KA Bandara express menuju Stasiun BNI City / Sudirman Baru.',
      'Tiba di pusat Jakarta dalam 45 menit tanpa kena macet jalan tol.',
      'Sambung jalan kaki 2 menit ke MRT Dukuh Atas atau KRL Sudirman.'
    ],
    durationMinutes: 48,
    estimatedFare: 'Rp 70.000'
  },
  {
    title: 'Sudirman ke Kota Tua Jakarta',
    from: 'Bundaran HI / Sudirman',
    to: 'Kota Tua (Fatahillah)',
    bestMode: 'TransJakarta Koridor 1 atau KRL',
    steps: [
      'Opsi 1 (Paling santai): Naik TransJakarta Koridor 1 (Blok M - Kota) langsung turun di Halte Kota.',
      'Opsi 2 (Paling cepat): Naik KRL dari Stasiun Sudirman ke Manggarai, lalu oper peron arah Jakarta Kota.'
    ],
    durationMinutes: 30,
    estimatedFare: 'Rp 3.500 - Rp 5.000'
  },
  {
    title: 'Blok M ke Ragunan (Wisata Kebun Binatang)',
    from: 'Blok M',
    to: 'Taman Margasatwa Ragunan',
    bestMode: 'TransJakarta Feeder 6N / Koridor 6',
    steps: [
      'Naik TransJakarta Rute 6N (Blok M - Ragunan via Kemang).',
      'Turun tepat di pintu gerbang utama Taman Margasatwa Ragunan.',
      'Masuk Ragunan hanya Rp 4.000 menggunakan JakCard.'
    ],
    durationMinutes: 35,
    estimatedFare: 'Rp 3.500'
  }
];
