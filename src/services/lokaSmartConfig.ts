import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { CategoryType, District } from '../types';

export type TransportMode = 'MRT' | 'KRL' | 'TransJakarta' | 'LRT' | 'walking';

export type LokaIntent =
  | 'recommendation'
  | 'budget_recommendation'
  | 'nearby'
  | 'transportation'
  | 'itinerary'
  | 'comparison'
  | 'destination_information'
  | 'area_exploration'
  | 'newcomer_help'
  | 'follow_up_clarification';

export interface ScoringWeights {
  categoryMatch: number;
  preferenceMatch: number;
  budgetMatch: number;
  locationMatch: number;
  transportMatch: number;
  keywordMatch: number;
  popularityBonus: number;
}

export interface LokaSmartConfig {
  synonyms: Record<string, string>;
  categoryKeywords: Record<CategoryType, string[]>;
  preferenceKeywords: Record<string, string[]>;
  areaAliases: Record<District, string[]>;
  transportationTags: Record<TransportMode, string[]>;
  scoringWeights: ScoringWeights;
  responseTemplates: {
    recommendation: string[];
    budget_recommendation: string[];
    area_exploration: string[];
    newcomer_help: string[];
    nearby: string[];
    itinerary: string[];
    no_results: string[];
  };
  updatedAt?: string;
}

export const DEFAULT_LOKA_SMART_CONFIG: LokaSmartConfig = {
  synonyms: {
    murah: 'budget_low',
    hemat: 'budget_low',
    terjangkau: 'budget_low',
    irit: 'budget_low',
    ekonomis: 'budget_low',
    'kaki lima': 'budget_low',
    gratis: 'budget_free',
    free: 'budget_free',
    mahal: 'budget_high',
    mewah: 'budget_high',
    premium: 'budget_high',
    sultan: 'budget_high',
    estetik: 'aesthetic',
    aesthetic: 'aesthetic',
    aestetic: 'aesthetic',
    cantik: 'aesthetic',
    bagus: 'aesthetic',
    kece: 'aesthetic',
    hits: 'trending',
    foto: 'photography',
    'spot foto': 'photography',
    instagramable: 'photography',
    instagenic: 'photography',
    ootd: 'photography',
    fotogenik: 'photography',
    ngopi: 'cafe',
    kopi: 'cafe',
    coffeeshop: 'cafe',
    kafe: 'cafe',
    cafe: 'cafe',
    nongkrong: 'hangout',
    hangout: 'hangout',
    kongkow: 'hangout',
    santuy: 'hangout',
    makan: 'culinary',
    kuliner: 'culinary',
    culinary: 'culinary',
    jajanan: 'culinary',
    jajan: 'culinary',
    'street food': 'culinary',
    keluarga: 'family',
    anak: 'family',
    'anak-anak': 'family',
    family: 'family',
    'ramah anak': 'family',
    alam: 'outdoor',
    taman: 'outdoor',
    outdoor: 'outdoor',
    piknik: 'outdoor',
    hijau: 'outdoor',
    sejuk: 'outdoor',
    museum: 'museum',
    sejarah: 'museum',
    galeri: 'museum',
    seni: 'museum',
    budaya: 'museum',
    viral: 'trending',
    trending: 'trending',
    populer: 'trending',
    ramai: 'trending',
    'hidden gem': 'hidden_gem',
    tersembunyi: 'hidden_gem',
    unik: 'hidden_gem',
    tenang: 'quiet',
    adem: 'quiet',
    hening: 'quiet',
    wfc: 'work_friendly',
    kerja: 'work_friendly',
    laptop: 'work_friendly',
    belajar: 'work_friendly',
    indoor: 'indoor',
    hujan: 'indoor',
    berac: 'indoor',
    'ber-ac': 'indoor',
    malam: 'night',
    malem: 'night',
    night: 'night',
    belanja: 'shopping',
    mall: 'shopping',
    thrifting: 'shopping',
    'dekat mrt': 'mrt_access',
    mrt: 'mrt_access',
    'dekat krl': 'krl_access',
    krl: 'krl_access',
    commuter: 'krl_access',
    transjakarta: 'transjakarta_access',
    busway: 'transjakarta_access',
    tj: 'transjakarta_access',
    lrt: 'lrt_access',
    'jalan kaki': 'walking_access',
    walking: 'walking_access',
  },
  categoryKeywords: {
    Cafe: ['cafe', 'kafe', 'kopi', 'coffee', 'ngopi', 'coffeeshop', 'wfc', 'nongkrong'],
    Kuliner: ['kuliner', 'makan', 'makanan', 'jajanan', 'jajan', 'street food', 'gultik', 'resto', 'pecinan', 'kenyang'],
    'Hidden Gem': ['hidden gem', 'tersembunyi', 'unik', 'jarang tahu', 'artspace', 'perpustakaan', 'indie', 'vintage'],
    'Tempat Foto': ['foto', 'spot foto', 'instagramable', 'ootd', 'skywalk', 'skydeck', 'sunset', 'pemandangan', 'fotogenik'],
    Taman: ['taman', 'park', 'alam', 'hijau', 'piknik', 'jogging', 'hutan kota', 'ruang terbuka', 'outdoor'],
    Museum: ['museum', 'sejarah', 'galeri', 'seni', 'art', 'budaya', 'pameran', 'heritage', 'kolonial'],
    Belanja: ['belanja', 'mall', 'shopping', 'thrifting', 'umkm', 'batik', 'pasar', 'boutique'],
    Hiburan: ['hiburan', 'wahana', 'dufan', 'roller coaster', 'main', 'game', 'rekreasi', 'taman bermain'],
    Keluarga: ['keluarga', 'anak', 'anak-anak', 'family', 'ramah anak', 'playground', 'orang tua'],
    'Night Spot': ['malam', 'malem', 'night', 'larut malam', 'dini hari', 'begadang', 'lampu kota'],
  },
  preferenceKeywords: {
    aesthetic: ['estetik', 'aesthetic', 'arsitektur', 'instagramable', 'desain', 'cantik', 'modern', 'vintage', 'lampion', 'skyline'],
    photography: ['foto', 'spot foto', 'instagramable', 'ootd', 'fotogenik', 'skywalk', 'skydeck', 'photobox', 'jembatan'],
    cafe: ['kopi', 'cafe', 'kafe', 'coffeeshop', 'ngopi', 'gelato'],
    hangout: ['nongkrong', 'hangout', 'kreatif', 'live house', 'lesehan', 'santai'],
    culinary: ['kuliner', 'makan', 'jajanan', 'street food', 'food court', 'gulai', 'kopi'],
    family: ['keluarga', 'ramah anak', 'playground', 'anak', 'sepeda', 'kereta gantung', 'edukasi'],
    outdoor: ['taman', 'outdoor', 'hijau', 'rumput', 'piknik', 'danau', 'rth', 'jogging', 'terbuka', 'sejuk'],
    indoor: ['indoor', 'ber ac', 'ber-ac', 'museum', 'galeri', 'mall', 'perpustakaan', 'grand hall'],
    museum: ['museum', 'sejarah', 'galeri', 'seni', 'pameran', 'diorama', 'kolonial'],
    quiet: ['tenang', 'cozy', 'wfc', 'belajar', 'baca', 'intim', 'adem', 'wi-fi', 'wifi'],
    work_friendly: ['wfc', 'wi-fi', 'wifi', 'stopkontak', 'tenang', 'meja', 'belajar'],
    trending: ['viral', 'trending', 'populer', 'hits', 'terkenal', 'legendaris', 'ikonik'],
    hidden_gem: ['hidden gem', 'unik', 'indie', 'vintage', 'artspace', 'tersembunyi'],
    night: ['malam', 'sunset', 'senja', 'lampu', 'dini hari', '22:00', '23:00', '03:00'],
    shopping: ['belanja', 'mall', 'boutique', 'umkm', 'thrifting', 'art shop', 'souvenir'],
  },
  areaAliases: {
    'Jakarta Selatan': [
      'jakarta selatan',
      'jaksel',
      'selatan',
      'blok m',
      'melawai',
      'kemang',
      'cipete',
      'cilandak',
      'fatmawati',
      'scbd',
      'senopati',
      'tebet',
      'kebayoran',
      'pasar santa',
      'mampang',
      'petogogan',
    ],
    'Jakarta Pusat': [
      'jakarta pusat',
      'jakpus',
      'pusat',
      'monas',
      'gambir',
      'thamrin',
      'sudirman',
      'menteng',
      'cikini',
      'pasar baru',
      'sawah besar',
      'senayan',
      'gbk',
      'gelora',
      'sarinah',
      'tanah abang',
      'bundaran hi',
    ],
    'Jakarta Barat': [
      'jakarta barat',
      'jakbar',
      'barat',
      'kota tua',
      'fatahillah',
      'glodok',
      'tamansari',
      'kebon jeruk',
      'pinangsia',
      'pancoran glodok',
    ],
    'Jakarta Utara': [
      'jakarta utara',
      'jakut',
      'utara',
      'pik',
      'pantai indah kapuk',
      'kamal muara',
      'ancol',
      'dufan',
      'pademangan',
      'kelapa gading',
      'pluit',
    ],
    'Jakarta Timur': [
      'jakarta timur',
      'jaktim',
      'timur',
      'tmii',
      'taman mini',
      'cipayung',
      'ceger',
      'rawamangun',
      'velodrome',
    ],
  },
  transportationTags: {
    MRT: ['mrt', 'ratangga', 'stasiun mrt', 'dekat mrt', 'lebak bulus', 'cipete raya', 'blok m bca', 'istora', 'dukuh atas', 'bundaran hi'],
    KRL: ['krl', 'commuter line', 'commuter', 'kereta', 'stasiun krl', 'dekat krl', 'manggarai', 'jakarta kota', 'sudirman', 'tanah abang'],
    TransJakarta: ['transjakarta', 'busway', 'tj', 'halte', 'koridor', 'jaklingko', 'mikrotrans'],
    LRT: ['lrt', 'jabodebek', 'velodrome'],
    walking: ['jalan kaki', 'walking', 'jalan santai', 'trotoar', 'pejalan kaki'],
  },
  scoringWeights: {
    categoryMatch: 30,
    preferenceMatch: 25,
    budgetMatch: 20,
    locationMatch: 15,
    transportMatch: 10,
    keywordMatch: 15,
    popularityBonus: 10,
  },
  responseTemplates: {
    recommendation: [
      'Berdasarkan preferensimu{criteriaSummary}, ini beberapa pilihan destinasi dari database LOKA yang paling sesuai:',
      'Kalau kamu mencari tempat{criteriaSummary}, berikut rekomendasi terbaik yang tersedia di LOKA:',
      'LOKA Smart sudah mencocokkan kriteriamu{criteriaSummary} dengan data destinasi Jakarta. Ini urutan pilihan paling pas:',
    ],
    budget_recommendation: [
      'Untuk pilihan ramah kantong{budgetText}{areaText}, berikut destinasi di LOKA yang paling cocok dengan anggaranmu:',
      'Tenang, jalan-jalan di Jakarta tetap bisa hemat! Ini daftar tempat{budgetText}{areaText} dari data LOKA:',
    ],
    area_exploration: [
      'Di kawasan **{area}**, ada banyak spot menarik yang bisa kamu kunjungi. Ini rekomendasi teratas di database LOKA:',
      'Kalau ingin menjelajahi **{area}**, berikut destinasi unggulan yang paling direkomendasikan di LOKA:',
    ],
    newcomer_help: [
      'Selamat datang di Jakarta! Untuk kunjungan pertamamu, LOKA Smart memprioritaskan destinasi ikonik, ramah pemula, dan mudah dijangkau transportasi umum:',
      'Karena ini pertama kalinya kamu ke Jakarta, ini daftar destinasi wajib dan mudah diakses yang cocok untuk memulai eksplorasimu:',
    ],
    nearby: [
      'Berikut destinasi di database LOKA yang lokasinya paling dekat dengan **{anchorName}** (diurutkan berdasarkan jarak GPS nyata):',
      'Di sekitar **{anchorName}**, kamu bisa mampir ke beberapa tempat berikut berdasarkan data lokasi LOKA:',
    ],
    itinerary: [
      'Berikut rancangan itinerary algoritmik dari data real LOKA{areaText}{budgetText}, disusun berdasarkan jam buka, kategori, dan jarak terdekat agar tidak bolak-balik:',
      'LOKA Smart telah menyusun rencana perjalanan bertahap{areaText}{budgetText} lengkap dengan estimasi biaya dan jarak antar titik:',
    ],
    no_results: [
      'Maaf, saat ini belum ada destinasi di database LOKA yang memenuhi semua kriteria spesifik tersebut. Coba perluas wilayah atau ubah batas budgetmu.',
    ],
  },
};

const LOCAL_CACHE_KEY = 'loka_smart_config_cache_v1';

let inMemoryConfig: LokaSmartConfig | null = null;

function mergeConfig(partial?: Partial<LokaSmartConfig> | null): LokaSmartConfig {
  if (!partial) return structuredClone(DEFAULT_LOKA_SMART_CONFIG);
  return {
    synonyms: { ...DEFAULT_LOKA_SMART_CONFIG.synonyms, ...(partial.synonyms || {}) },
    categoryKeywords: { ...DEFAULT_LOKA_SMART_CONFIG.categoryKeywords, ...(partial.categoryKeywords || {}) },
    preferenceKeywords: { ...DEFAULT_LOKA_SMART_CONFIG.preferenceKeywords, ...(partial.preferenceKeywords || {}) },
    areaAliases: { ...DEFAULT_LOKA_SMART_CONFIG.areaAliases, ...(partial.areaAliases || {}) },
    transportationTags: { ...DEFAULT_LOKA_SMART_CONFIG.transportationTags, ...(partial.transportationTags || {}) },
    scoringWeights: { ...DEFAULT_LOKA_SMART_CONFIG.scoringWeights, ...(partial.scoringWeights || {}) },
    responseTemplates: { ...DEFAULT_LOKA_SMART_CONFIG.responseTemplates, ...(partial.responseTemplates || {}) },
    updatedAt: partial.updatedAt,
  };
}

export function getCachedLokaSmartConfig(): LokaSmartConfig {
  if (inMemoryConfig) return inMemoryConfig;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_KEY);
      if (raw) {
        inMemoryConfig = mergeConfig(JSON.parse(raw));
        return inMemoryConfig;
      }
    } catch {
      // Ignore localStorage parse error
    }
  }
  inMemoryConfig = structuredClone(DEFAULT_LOKA_SMART_CONFIG);
  return inMemoryConfig;
}

export async function loadLokaSmartConfig(): Promise<LokaSmartConfig> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('app_config')
        .select('value')
        .eq('key', 'loka-smart-config')
        .maybeSingle();

      if (!error && data?.value) {
        const merged = mergeConfig(data.value as Partial<LokaSmartConfig>);
        inMemoryConfig = merged;
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(merged));
          } catch {
            // Ignore storage quota error
          }
        }
        return merged;
      }
    } catch (err) {
      console.warn('Could not load LOKA Smart config from Supabase, using default config:', err);
    }
  }
  return getCachedLokaSmartConfig();
}

export async function saveLokaSmartConfig(config: LokaSmartConfig): Promise<LokaSmartConfig> {
  const payload: LokaSmartConfig = {
    ...mergeConfig(config),
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('app_config')
      .upsert({ key: 'loka-smart-config', value: payload }, { onConflict: 'key' });
    if (error) {
      console.warn('Could not persist LOKA Smart config to Supabase:', error);
    }
  }

  inMemoryConfig = payload;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota error
    }
  }
  return payload;
}

export async function resetLokaSmartConfig(): Promise<LokaSmartConfig> {
  const fresh = structuredClone(DEFAULT_LOKA_SMART_CONFIG);
  return saveLokaSmartConfig(fresh);
}
